const activityRow=id=>data.activities?.documents?.[id];
const activityDoc=row=>row?.revisions?.[row.activeRevision]?.document;
const activitySessions=id=>Object.values(data.activities?.sessions??{}).filter(s=>s.activityId===id).sort((a,b)=>b.started-a.started);
const activityName=row=>row?.alias||activityDoc(row)?.title||'Atividade';
const activityType=type=>Activities.labels[type]??type;
const actButton=(key,label,opts={})=>btn('act-'+key,label,opts);
function activityLibrary(scopeId=""){
  const scope=scopeId?atlasDecode(scopeId):'',region=scope?atlasRegion(scope):null;
  const decks=scope?kept().filter(row=>Atlas.territoryKey(row)===scope):kept();
  const scopedDecks=new Set(decks.map(row=>row.deck.deckId));
  const rows=Object.values(data.activities?.documents??{}).filter(row=>{
    if(!scope)return true;
    const doc=activityDoc(row);
    return (row.links??[]).some(link=>{
      const exam=data.atlas.rpg?.exams?.byId?.[link.examId];
      return link.revision===doc.revision&&exam?.deckIds?.some(id=>scopedDecks.has(id));
    });
  }),active=data.activities?.activeId;
  const examRows=Object.values(data.atlas.rpg?.exams?.byId??{}).filter(x=>!x.archived);
  const declared=[...new Set(rows.map(r=>activityDoc(r).scope?.examTitle).filter(Boolean))].sort();
  const disciplines=[...new Set(rows.flatMap(r=>activityDoc(r).disciplines.map(d=>d.name)))].sort();
  const areas=Activities.types.map(type=>{
    const cards=rows.filter(r=>activityDoc(r).activityType===type).map(row=>{
      const d=activityDoc(row),sessions=activitySessions(d.activityId),done=sessions.filter(s=>s.status==='completed');
      const live=active&&data.activities.sessions[active]?.activityId===d.activityId;
      const status=row.archived?'archived':d.status==='draft'?'draft':live?'in_progress':done.length?'completed':'new';
      const search=[activityName(row),...d.disciplines.map(x=>x.name)].join(' ').toLocaleLowerCase('pt-BR');
      const last=done[0],best=done.length?Math.max(...done.map(s=>s.summary?.points??0)):null;
      const links=(row.links??[]).filter(l=>l.revision===d.revision).map(l=>l.examId);
      const exams=[...links,...(!links.length?['unlinked']:[]),...(d.scope?.examTitle?['declared:'+d.scope.examTitle]:[])];
      return '<article class="panel act-card" data-act-card data-type="'+e(type)+'" data-status="'+status+'" data-exams="'+e(JSON.stringify(exams))+'" data-disciplines="'+e(JSON.stringify(d.disciplines.map(x=>x.name)))+'" data-search="'+e(search)+'">'+
        '<p class="ax-caption">'+e(activityType(type))+' · '+e(({archived:'Arquivada',draft:'Rascunho',in_progress:'Em andamento',completed:'Concluída',new:'Nova'})[status])+'</p>'+
        '<h3>'+e(activityName(row))+'</h3><p class="fine">'+e(d.scope?.examTitle??d.source.title)+'</p>'+
        '<p class="fine">'+d.questions.length+' questões · '+d.disciplines.length+' disciplinas</p>'+
        '<p class="fine">'+d.disciplines.map(x=>e(x.name)).join(' · ')+'</p>'+
        (type==='pratica_intercalada'?'<p class="fine">'+d.disciplines[0].topics.map(x=>e(x.name)).join(' · ')+'</p>':'')+
        (last?'<p class="fine">Última: '+e(String(last.summary?.points??0))+' · Melhor: '+e(String(best))+' pontos</p>':'')+
        '<div class="actions">'+(live?actButton('resume','Retomar',{value:active,primary:true}):'')+
        link('atividade/'+d.activityId,'Detalhes')+'</div></article>';
    }).join('');
    return '<section class="act-area" data-act-area><h3>'+e(({simulado:'Simulados',mini_simulado:'Minissimulados',pratica_intercalada:'Práticas intercaladas'})[type])+'</h3>'+
      '<div class="act-grid">'+cards+'</div><p class="fine" data-act-area-empty'+(cards?' hidden':'')+'>Nenhuma atividade nesta área.</p></section>';
  }).join('');
  return header('Estudos',region?region.name:'Seus baralhos e atividades de questões.',actButton('import','Importar JSONs',{primary:true}))+
    '<div class="ax-menu-content act-layout"><div id="batch-drop" class="drop act-drop"><strong>Arraste arquivos JSON para cá</strong><p class="fine">Práticas, provas e flashcards podem entrar no mesmo lote.</p></div>'+
    (data.active&&(scope?[data.active.deckId,...(data.active.sources??[])].some(id=>scopedDecks.has(id)):true)?
      '<section class="panel"><h2>Treino em andamento</h2><div class="actions">'+link('estudo','Continuar treino',true)+'</div></section>':'')+
    (active?'<section class="panel"><h2>Sessão em andamento</h2><div class="actions">'+actButton('resume','Retomar atividade',{value:active,primary:true})+'</div></section>':'')+
    '<section class="panel"><h2>Flashcards</h2><p class="fine">'+decks.length+' baralhos ativos</p><div class="actions">'+
      link(scope?atlasTerritoryRoute(scope,'decks'):'baralhos','Abrir biblioteca')+'</div></section>'+
    '<section><h2>Atividades de questões</h2><div class="act-modes" aria-label="Modalidades">'+
      actButton('filter-type','Todas',{value:''})+Activities.types.map(t=>actButton('filter-type',activityType(t),{value:t})).join('')+'</div>'+
      '<div class="act-filters"><label>Buscar<input class="field" id="act-search" type="search" placeholder="Título ou disciplina"></label></div>'+
      '<details class="act-advanced"><summary>Filtros avançados <span id="act-filter-count"></span></summary><div class="act-filters">'+
      '<label>Modalidade<select class="field" id="act-type">'+options([['','Todas'],...Activities.types.map(t=>[t,activityType(t)])],'')+'</select></label>'+
      '<label>Disciplina<select class="field" id="act-discipline">'+options([['','Todas'],...disciplines.map(x=>[x,x])],'')+'</select></label>'+
      '<label>Edital<select class="field" id="act-exam">'+options([['','Todos'],['unlinked','Sem vínculo confirmado'],
      ...examRows.map(x=>[x.id,'Vinculado: '+x.name]),...declared.map(x=>['declared:'+x,'Declarado: '+x])],'')+'</select></label>'+
      '<label>Estado<select class="field" id="act-status">'+options([['','Todos'],['new','Novas'],['in_progress','Em andamento'],['completed','Concluídas'],['draft','Rascunhos'],['archived','Arquivadas']],'')+'</select></label>'+
      actButton('filter-clear','Limpar filtros')+'</div></details>'+
      '<p id="act-result-count" class="fine" role="status">'+rows.length+' atividades</p>'+
      areas+'<p id="act-empty" class="fine" hidden>Nenhuma atividade encontrada.</p></section></div>';

}
function activityDetail(id){
  const row=activityRow(id),d=activityDoc(row);
  if(!d)return header('Atividade indisponível','',link('estudos','Voltar aos estudos'));
  const sessions=activitySessions(id),pi=d.activityType==='pratica_intercalada';
  const history=sessions.filter(s=>s.status==='completed').map(s=>'<div class="row"><div><strong>'+date.format(s.ended)+'</strong>'+
    '<p class="fine">'+e(String(s.summary?.points??0))+' pontos</p></div>'+link('atividade-resultado/'+s.id,'Resultado')+'</div>').join('');
  return header(activityName(row),activityType(d.activityType)+' · revisão '+d.revision,link('estudos/'+StudyCatalog.method(d.activityType).id,'Voltar aos estudos'))+
    '<div class="ax-menu-content act-layout"><section class="panel"><h2>Preparação</h2><p>'+d.questions.length+' questões · '+e(d.source.title)+'</p>'+
    '<p class="fine">'+d.disciplines.map(x=>e(x.name)).join(' · ')+'</p>'+
    (d.rules?.durationMinutes?'<p>Tempo previsto: '+d.rules.durationMinutes+' minutos</p>':'')+
    '<p>Pontuação por questão: '+e(String(d.rules?.correctPoints??1))+' por acerto, '+e(String(d.rules?.incorrectPoints??0))+' por erro e '+e(String(d.rules?.blankPoints??0))+' em branco. Pesos por disciplina são aplicados.</p>'+
    '<label class="filter">Experiência nesta sessão<select id="act-experience" class="field">'+options([['full','RPG completo'],['light','Gamificação leve'],['conventional','Estudo convencional']],Worlds.preferences(data.atlas).experience)+'</select></label>'+
    (!pi?'<label class="filter">Tempo limite em minutos, vazio para sem limite<input id="act-duration" class="field" type="number" min="1" max="10080" value="'+e(d.rules?.durationMinutes??'')+'"></label>'+
      '<label><input id="act-pause-allowed" type="checkbox"> Permitir pausa do cronômetro</label>'+
      '<label class="filter">Nota mínima de referência (%)<input id="act-minimum" class="field" type="number" min="0" max="100" value="'+e(d.rules?.minimumPercent??'')+'"></label>':'')+
    (d.status==='draft'?'<p class="notice">Rascunho com pendências.</p>'+actButton('edit-draft','Revisar gabarito e classificação',{value:id}):'')+
    (pi?'<label class="filter">Ordem<select id="act-order" class="field">'+options([['original','Original'],['interleaved','Intercalada por tópico']],'interleaved')+'</select></label>'+
      '<label class="filter">Correção<select id="act-feedback" class="field">'+options([['immediate','Imediata'],['block','Ao fim do bloco']],'immediate')+'</select></label>'+
      '<label class="filter">Questões por bloco<select id="act-block" class="field">'+options([['2','2'],['3','3'],['5','5'],['10','10']],'5')+'</select></label>':'')+
    '<div class="actions">'+(row.archived?actButton('archive','Reativar',{value:id,primary:true}):
      actButton('start','Iniciar atividade',{value:id,primary:true,disabled:d.status!=='ready'}))+'</div></section>'+
    '<section class="panel"><h2>Edital</h2><p class="fine">'+e((row.links??[]).filter(x=>x.revision===d.revision).length?'Vínculo confirmado nesta revisão.':'Cobertura do edital ainda não verificada.')+'</p><div class="actions">'+actButton('link','Associar edital',{value:id})+'</div></section>'+
    '<section class="panel"><h2>Arquivo</h2><div class="actions">'+actButton('rename','Renomear',{value:id})+
    actButton('export','Baixar JSON original',{value:id})+actButton('archive',row.archived?'Reativar':'Arquivar',{value:id})+'</div>'+
    '<p class="fine">O nome local preserva o conteúdo original. Revisões anteriores permanecem disponíveis no histórico.</p></section>'+
    '<section class="panel"><h2>Histórico</h2>'+(history||'<p class="fine">Nenhuma tentativa concluída.</p>')+'</section></div>';
}
function activityStimulus(doc,q){
  const image=id=>{const a=doc.assets?.find(x=>x.id===id);return a?'<figure><img class="act-image" src="data:'+e(a.mimeType)+';base64,'+e(a.dataBase64)+'" alt="'+e(a.alt)+'">'+
    actButton('zoom','Ampliar imagem',{value:JSON.stringify([doc.activityId,doc.revision,id])})+'</figure>':'';};
  const table=t=>t?'<div class="act-table"><table><thead><tr>'+t.headers.map(h=>'<th scope="col">'+e(h)+'</th>').join('')+
    '</tr></thead><tbody>'+t.rows.map(r=>'<tr>'+r.map(c=>'<td>'+e(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'';
  return (q.stimulusIds??[]).map(id=>{const s=doc.stimuli.find(x=>x.id===id);return s?'<div class="act-stimulus">'+
    (s.text?'<p class="act-text">'+e(s.text)+'</p>':'')+table(s.table)+(s.assetRefs??[]).map(image).join('')+'</div>':'';}).join('')+
    (q.assetRefs??[]).map(image).join('');
}
function activityBattleStage(s){
  if(s.experience!=='full')return '';
  const c=atlasCurrentCombat();if(!c)return '';
  const enemy={name:atlasEnemyName(c.enemy),art:c.enemy,portrait:0,hp:c.enemyHp,max:c.enemyMax};
  const backdrop=atlasAsset('vale');
  const hero=Atlas.character(c.hero);
  return '<section class="act-battle-stage" aria-label="Arena da prática" style="--act-battle-bg:url('+backdrop+')">'+
    atlasArenaCharacter(null,enemy)+'<div class="act-battle-hud"><strong>'+e(hero.name)+' · '+e(hero.names[c.heroForm])+'</strong>'+
    '<span>Vida '+c.hp+'/'+c.maxHp+' · Ki '+c.energy+'/6</span></div></section>';
}
function activityBattleControls(s){
  const c=s.battleSession?.combat;
  if(s.experience!=='full'||!c||c.state!=='awaitingAnswer'||s.answers[s.order[s.cursor]]?.confirmed)return '';
  const topic=s.battleSession.order[s.battleSession.pos]?.topic;
  return '<details class="rpg-combat-note"><summary>Ação · '+e(Combat.actions[c.action])+'</summary><div class="actions">'+
    Object.entries(Combat.actions).map(([key,label])=>{
      const disabled=key==='special'&&c.energy<3||key==='recover'&&c.energy<2||
        ['form','team','link'].includes(key)&&c.energy<3||key==='form'&&(!c.heroForm||!!c.formCooldown||!!c.formTurns)||
        key==='team'&&!c.ally||key==='link'&&(!c.ally||!c.lastHitTopic||c.lastHitTopic===topic);
      return actButton('battle-action',label,{value:key,disabled,primary:c.action===key});
    }).join('')+'</div></details>';
}
function activitySession(id){
  const s=data.activities?.sessions?.[id],doc=s&&Activities.documentFor(data,s);
  if(!s||!doc)return header('Sessão indisponível','',link('estudos','Voltar aos estudos'));
  if(s.status==='completed')return activityResult(id);
  if(s.pausedAt)return header('Sessão pausada','O cronômetro está pausado.',actButton('pause','Retomar',{value:id,primary:true}));
  const q=doc.questions.find(x=>x.id===s.order[s.cursor]),a=s.answers[q.id]??{},c=s.corrections[q.id];
  const pi=s.type==='pratica_intercalada'||s.origin==='recovery',disc=doc.disciplines.find(x=>x.id===q.disciplineId);
  const choices=q.options.map(o=>'<label class="act-choice"><input type="radio" name="act-choice" value="'+e(o.key)+'"'+
    (a.choice===o.key?' checked':'')+(a.confirmed?' disabled':'')+'><span><b>'+e(o.key)+'.</b> '+e(o.text)+'</span></label>').join('');
  const navigation=pi?'':'<div class="act-nav" aria-label="Navegar pelas questões">'+s.order.map((qid,i)=>{
    const answer=s.answers[qid],state=answer?.flag?'Marcada para revisar':answer?.choice?'Respondida':answer?'Em branco':'Pendente';
    return actButton('nav',String(i+1)+' · '+state+(i===s.cursor?' · Atual':''),{value:JSON.stringify([id,i]),primary:i===s.cursor,ghost:!answer});
  }).join('')+'</div>';
  const correction=c?'<div class="act-feedback"><strong>'+e(({hit:'Correta',miss:'Incorreta',skip:'Em branco',void:'Anulada'})[c.outcome])+'</strong>'+
    '<p>Gabarito: '+e(q.voided?'Questão anulada':q.answerKey)+'</p>'+(q.explanation?'<p class="act-text">'+e(q.explanation)+'</p>':'')+
    (q.source?'<p class="fine">'+e(typeof q.source==='string'?q.source:JSON.stringify(q.source))+'</p>':'')+'</div>':
    a.confirmed?'<p class="fine">Resposta registrada. A correção será exibida ao final do bloco.</p>':'';
  const released=pi&&s.feedback==='block'?s.order.filter(k=>s.corrections[k]).map(k=>{
    const item=doc.questions.find(x=>x.id===k),result=s.corrections[k],answer=s.answers[k];
    return '<details><summary>Questão '+e(item.originalNumber)+' · '+e(({hit:'Correta',miss:'Incorreta',skip:'Em branco',void:'Anulada'})[result.outcome])+
      '</summary><p>'+e(item.prompt)+'</p><p>Resposta: '+e(answer?.choice??'Em branco')+' · Gabarito: '+e(item.answerKey??'Anulada')+'</p>'+
      (item.explanation?'<p>'+e(item.explanation)+'</p>':'')+'</details>';
  }).join(''):'';
  return '<header class="act-session-head"><div><p class="ax-caption">Questão '+(s.cursor+1)+' de '+s.order.length+'</p><h1>'+e(s.origin==='recovery'?'Treino de recuperação':activityRow(s.activityId)?.alias||doc.title)+'</h1></div>'+
    '<div class="actions">'+link('atividade/'+s.activityId,'Voltar à atividade')+
    btn('font','Texto menor',{value:-2,disabled:data.prefs.font===17})+btn('font','Texto maior',{value:2,disabled:data.prefs.font===34})+'</div></header>'+
    '<div class="ax-menu-content act-layout">'+activityBattleStage(s)+'<section class="panel">'+activityBattleControls(s)+'<p class="fine">'+e(disc?.name??'')+' · '+e(q.originalNumber)+'</p>'+
    (s.deadlineAt?'<p data-act-clock="'+s.deadlineAt+'" role="timer">Tempo restante</p>':'')+meter(s.cursor+1,s.order.length,'Questão atual')+
    activityStimulus(doc,q)+'<h2 class="act-text">'+e(q.prompt)+'</h2>'+
    '<div data-activity-answer data-session="'+e(id)+'" data-question="'+e(q.id)+'">'+choices+
    '<label class="act-choice"><input type="radio" name="act-choice" value=""'+(a.choice===null?' checked':'')+(a.confirmed?' disabled':'')+'>Deixar em branco</label>'+
    '<label class="filter">Dificuldade percebida<select id="act-difficulty" class="field"'+(a.confirmed?' disabled':'')+'>'+
    options([['','Sem avaliação'],['0','Muito fácil'],['1','Fácil'],['2','Mediano'],['3','Difícil'],['4','Muito difícil']],a.difficulty==null?'':String(a.difficulty))+'</select></label>'+
    '<label><input type="checkbox" id="act-flag"'+(a.flag?' checked':'')+(a.confirmed?' disabled':'')+'> Marcar para revisar</label></div>'+
    correction+(s.experience==='light'&&c?'<p role="status">Progresso · '+Object.keys(s.corrections).length+' de '+s.order.length+' questões corrigidas</p>':'')+
    (c&&s.battleLast?'<p class="fine">Encontro RPG · HP '+s.battleLast.hp+'/'+s.battleLast.maxHp+' · Oponente '+s.battleLast.enemyHp+'/'+s.battleLast.enemyMax+(s.battleLast.state==='lost'?' · Encontro encerrado, continue a prática.':'')+'</p>':'')+
    '<div class="actions">'+actButton('abandon','Abandonar',{value:id})+(s.pauseAllowed&&s.deadlineAt?actButton('pause','Pausar',{value:id}):'')+(pi?(a.confirmed?actButton('next',s.cursor===s.order.length-1?'Concluir':'Próxima questão',{value:id,primary:true}):
      actButton('confirm','Confirmar e corrigir',{value:id,primary:true})):
      actButton('nav','Anterior',{value:JSON.stringify([id,s.cursor-1]),disabled:s.cursor===0})+
      actButton('nav','Próxima',{value:JSON.stringify([id,s.cursor+1]),disabled:s.cursor===s.order.length-1})+
      actButton('submit','Entregar prova · '+s.order.filter(k=>s.answers[k]?.choice).length+' respondidas de '+s.order.length,{value:id,primary:true}))+'</div></section>'+navigation+
    (released?'<section class="panel"><h2>Correções liberadas</h2>'+released+'</section>':'')+'</div>';
}
function activityResult(id){
  const s=data.activities?.sessions?.[id],doc=s&&Activities.documentFor(data,s);
  if(!s||!doc||s.status!=='completed')return header('Resultado indisponível','',link('estudos','Voltar aos estudos'));
  const t=s.summary??Activities.stats(data,s);
  const details=s.order.map((qid,i)=>{
    const q=doc.questions.find(x=>x.id===qid),a=s.answers[qid],c=s.corrections[qid];
    return '<details class="panel"><summary>'+String(i+1)+'. '+e(({hit:'Correta',miss:'Incorreta',skip:'Em branco',void:'Anulada'})[c?.outcome]??'')+'</summary>'+
      activityStimulus(doc,q)+'<h3 class="act-text">'+e(q.prompt)+'</h3><ul>'+q.options.map(o=>'<li>'+e(o.key+'. '+o.text)+'</li>').join('')+'</ul>'+
      '<p>Sua resposta: '+e(a?.choice??'Em branco')+' · Gabarito: '+e(q.voided?'Anulada':q.answerKey)+'</p>'+
      (q.explanation?'<p class="act-text">'+e(q.explanation)+'</p>':'')+'</details>';
  }).join('');
  const breakdown=doc.disciplines.filter(d=>t.byDiscipline[d.id]).map(d=>'<p>'+e(d.name)+' · '+e(String(t.byDiscipline[d.id].points))+' pontos</p>').join('');
  const eligible=Activities.recoveryIds(s);
  return header(s.origin==='recovery'?'Resultado da recuperação':'Resultado da atividade',doc.title,link('estudos/'+StudyCatalog.method(doc.activityType).id,'Voltar aos estudos')+link('atividade/'+s.activityId,'Voltar à atividade'))+
    '<div class="ax-menu-content act-layout"><section class="panel"><h2>'+e(String(t.points))+' / '+e(String(t.max))+' pontos</h2>'+
    '<p>'+t.hit+' acertos · '+t.miss+' erros · '+t.skip+' em branco · '+t.void+' anuladas</p>'+
    '<p>Acerto bruto: '+e(t.rawPercent==null?'Indisponível':t.rawPercent.toFixed(1)+'%')+' · Pontos: '+e(t.pointsPercent==null?'Indisponível':t.pointsPercent.toFixed(1)+'%')+'</p>'+
    '<p>Duração: '+Math.round((t.durationMs??0)/1000)+' segundos</p>'+
    (s.earned?.length?'<p>Prêmios recebidos · '+s.earned.reduce((n,r)=>n+(r.amount.gold??0),0)+' moedas</p>':'')+
    (t.minimumPercent!=null?'<p>Referência: '+e(t.minimumPercent)+'%</p>':'')+breakdown+
    '<div class="actions">'+(eligible.length?actButton('recover','Revisar erros',{value:id,primary:true}):'')+'</div></section>'+
    '<h2>Correção das questões</h2>'+details+'</div>';
}
