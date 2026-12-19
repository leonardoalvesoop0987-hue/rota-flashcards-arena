function focusNode(node) {
  if (!node) return;
  node.focus({preventScroll:true});
  const bounds=node.getBoundingClientRect();
  const panel=node.closest('.arena-reading');
  const reading=panel&&getComputedStyle(panel).overflowY!=='visible'?panel.getBoundingClientRect():null;
  const top=reading?.top??0, bottom=reading?.bottom??innerHeight;
  if(bounds.top<top || bounds.bottom>bottom)node.scrollIntoView({block:'nearest'});
}
function formPath(progress) {
  return '<ol class="form-path" aria-label="Formas conquistáveis">'+forms.map((form,i)=>{
    const status=i<=progress.form?'Conquistada':i===progress.form+1?'Próxima':'Bloqueada';
    return '<li data-earned="'+(i<=progress.form)+'"><strong>'+e(form.name)+'</strong><small>'+e(status)+'</small></li>';
  }).join('')+'</ol>';
}
function formProgress(progress) {
  const next=forms[progress.form+1];
  if(!next)return '<p class="fine">Todas as formas foram conquistadas.</p>';
  const missing=next.at-progress.count;
  return '<p class="form-target">Falt'+(missing===1?'a':'am')+' <strong>'+missing+' '+(missing===1?'acerto':'acertos')+'</strong> para '+e(next.name)+'.</p>'+
    meter(progress.count,next.at,'Progresso para '+next.name)+
    '<p class="fine">'+progress.count+' de '+next.at+' cartões objetivos distintos acertados.</p>';
}
function home() {
  const active=data.active, pool=kept(), progress=rank(data), current=equipped(data);
  const queue=reviewQueue(data), missionList=missions(data);
  const queueCounts=new Map();
  for(const attempt of queue)queueCounts.set(attempt.deckId,(queueCounts.get(attempt.deckId)??0)+1);
  const [reviewId,reviewCount]=[...queueCounts].sort((a,b)=>b[1]-a[1])[0]??[];
  const activeDeck=active?entry(active.deckId):null;
  const heading=active?'Retome seu treino':pool.length?'Escolha seu próximo treino':'Seu treino começa aqui';
  const primary=active?link('estudo','Continuar treino',true):
    pool.length?link('baralhos','Escolher baralho',true):btn('import','Importar baralho',{primary:true});
  const secondary=active?link('baralho/'+active.deckId,'Ver baralho'):
    pool.length?'':btn('example','Experimentar baralho');
  const context=active?
    '<div class="resume-meta"><p class="resume-deck">'+e(title(activeDeck))+'</p><div class="resume-count"><span>'+e(active.order[active.pos].module)+'</span><strong>'+
    active.pos+' de '+active.order.length+' avaliados</strong></div>'+meter(active.pos,active.order.length,'Cartões avaliados na sessão')+'</div>':
    '<p class="hero-lead">'+(pool.length?'Escolha um baralho da biblioteca ou recupere cartões na fila de revisão.':'Importe um baralho ou experimente os 30 cartões de Contabilidade Pública.')+'</p>';
  const missionMain=missionList[0];
  const taskCopy=reviewId?e(title(entry(reviewId)))+' · '+countText(reviewCount)+' na fila.':
    'Os cartões errados, revelados ou avaliados como difíceis entram na fila de revisão.';
  return '<div class="stack home-stack"><section class="hero resume-hero"><div class="hero-copy"><p class="eyebrow">'+
    (active?'Sessão em andamento':'Arena de treino')+'</p><h1>'+e(heading)+'</h1>'+context+
    '<div class="actions">'+primary+secondary+link('atlas','Explorar o Atlas')+'</div><div class="hero-footer">'+
    btn('sound',data.prefs.sound?'Som ligado':'Ativar som',{ghost:true})+'</div></div>'+art(current,'','Rota · '+forms[current].name)+'</section>'+
    '<div class="home-split"><section class="panel mission-panel"><div class="panel-heading"><h2 class="section-label">Missões</h2></div>'+
    '<article class="mission-active"><div class="mission-heading"><div><h3>'+e(missionMain.title)+'</h3>'+
    '<p class="fine">'+taskCopy+'</p></div><span class="mission-badge">'+missionMain.count+'/'+missionMain.goal+'</span></div>'+
    meter(missionMain.count,missionMain.goal,'Cartões recuperados na missão')+
    (reviewId?'<div class="actions">'+btn('mission','Revisar '+countText(reviewCount),{value:reviewId,primary:true})+
      (queueCounts.size>1?link('baralhos','Outros baralhos'):'')+'</div>':'')+'</article>'+
    '<details class="other-missions"><summary>Outras missões</summary>'+missionRows(missionList.slice(1))+'</details></section>'+
    '<section class="panel evolution-panel"><div class="panel-heading"><h2 class="section-label">Evolução da Rota</h2><a class="muted-link fine" href="#colecao">Ver transformações</a></div>'+
    formProgress(progress)+formPath(progress)+'</section></div></div>';
}

function deckCards() {
  const list=data.decks.filter(row=>row.archived===archived);
  const term=query.trim().toLocaleLowerCase('pt-BR');
  return list.map(row=>{
    const deck=row.deck, total=deck.cards.length, seen=cardsStudied(row), match=(title(row)+' '+deck.subject+' '+deck.cards.map(c=>c.module).join(' ')).toLocaleLowerCase('pt-BR');
    if(page()[2])return atlasDeckCard(row,match,!!(term&&!match.includes(term)));
    return '<article class="panel deck-card" data-search="'+e(match)+'"'+(term&&!match.includes(term)?' hidden':'')+'><h2><a href="#'+e(appRoute('baralho/'+deck.deckId))+'">'+e(title(row))+'</a></h2>'+
      '<p class="fine">'+e(countText(total))+' · '+new Set(deck.cards.map(c=>c.module)).size+' módulos</p>'+meter(seen,total,'Cartões estudados')+
      '<p class="fine">'+seen+' de '+total+' estudados</p><div class="actions">'+
      (row.archived?btn('archive','Reativar',{value:deck.deckId}):btn('start','Estudar',{value:deck.deckId,primary:true}))+link('baralho/'+deck.deckId,'Detalhes')+'</div></article>';
  }).join('');
}
function library() {
  if(page()[2])return atlasLibraryView();
  return header('Baralhos','Organize seus materiais e escolha o que estudar.',link('gerenciar-atividades','Gerenciar atividades',true))+
    '<div class="stack"><div id="drop" class="drop"><strong>Importe um arquivo de baralho</strong><p class="fine">Selecione ou arraste um arquivo .flashcards.json.</p>'+
    '<div class="actions">'+btn('import','Escolher arquivo')+btn('example','Experimentar baralho de exemplo')+'</div></div>'+
    '<div class="searchbar"><input class="field" type="search" id="search" aria-label="Buscar na biblioteca" placeholder="Buscar baralho ou módulo" value="'+e(query)+'">'+
    btn('show-active','Ativos',{primary:!archived})+btn('show-archived','Arquivados',{primary:archived})+'</div>'+
    '<div id="deck-grid" class="deck-grid">'+deckCards()+'</div><p id="no-decks" class="muted empty" hidden>Nenhum baralho encontrado.</p></div>';
}
function detail(id) {
  const row=entry(id);
  if(!row) return header('Baralho indisponível','',link('baralhos','Voltar aos baralhos'));
  if(page()[2])return atlasDeckDetail(row);
  const deck=row.deck;
  const groups=Map.groupBy?Map.groupBy(deck.cards,c=>c.module):deck.cards.reduce((m,c)=>(m.set(c.module,[...(m.get(c.module)??[]),c]),m),new Map());
  const studied=new Set(allRows(id).map(r=>r.cardId));
  return header(title(row),deck.subject,link('baralhos','Voltar'))+'<div class="stack"><section class="panel"><div class="panel-heading"><h2>Estudo</h2><span class="fine">'+e(countText(deck.cards.length))+'</span></div>'+
    '<p class="muted">'+cardsStudied(row)+' avaliados · '+queueCount(id)+' para revisar</p><div class="actions" style="margin-top:10px">'+(row.archived?btn('archive','Reativar',{value:id}):
      btn('start','Estudar',{value:id,primary:true})+btn('review','Revisar dificuldades',{value:id,disabled:!queueCount(id)}))+'</div></section>'+
    '<section class="panel"><h2>Módulos</h2>'+[...groups].map(([name,cards])=>'<div class="row"><div class="label"><strong>'+e(name)+'</strong><span class="fine">'+cards.filter(c=>studied.has(c.id)).length+' de '+cards.length+' avaliados</span></div>'+
      (row.archived?'':btn('module','Estudar',{value:JSON.stringify([id,name])}))+'</div>').join('')+'</section>'+
    '<section class="panel"><div class="panel-heading"><h2>Gerenciar baralho</h2><span class="fine">Revisão '+deck.revision+'</span></div><p class="fine">'+e(deck.source)+'</p><div class="actions" style="margin-top:10px">'+
    btn('export','Exportar baralho',{value:id})+btn('rename','Renomear',{value:id})+btn('archive',row.archived?'Reativar':'Arquivar',{value:id})+'</div></section></div>';
}
function answer(card) {
  if(typeof card.answer==='string') return '<p>'+e(card.answer)+'</p>';
  const a=card.answer;
  return (a.intro?'<p>'+e(a.intro)+'</p>':'')+'<div class="answer-table" tabindex="0" role="region" aria-label="Tabela da resposta"><table><thead><tr>'+
    a.headers.map(col=>'<th scope="col">'+e(col)+'</th>').join('')+'</tr></thead><tbody>'+
    a.rows.map(row=>'<tr>'+row.map(cell=>'<td>'+e(cell)+'</td>').join('')+'</tr>').join('')+
    '</tbody></table></div>'+(a.extra?'<p>'+e(a.extra)+'</p>':'');
}
function study() {
  const s=data.active;
  if(!s)return header('Sem sessão em andamento','',link('baralhos','Escolher baralho',true));

  if(s.examBlind)return examBlindView(s);
  if(s.combat?.state==='paused')return header('Encontro pausado','Suas respostas e o estado do encontro estão salvos.',btn('rpg-pause','Retomar encontro',{primary:true})+link('rpg-campaign','Abrir mapa'));
  const card=s.order[s.pos], p=s.pending, deckId=s.sources?.[s.pos]??s.deckId, row=entry(deckId);
  const game=s.mode==='game', form=equipped(data), hasChoices=card.options.length>0;
  const inAtlas=page()[2];
  const hasActor=!!Atlas.actor(data.atlas);
  const showFight=inAtlas&&game;
  const light=inAtlas&&!game&&Worlds.preferences(data.atlas).experience==='light';
  const cosmetic=(s.combat?.cosmetics??data.atlas?.cosmetics)?.scene;
  const studyScene=Saga.terrain(Atlas.territoryKey(row)??'vale').scene;
  const scene=showFight?' style="--ax-studyscape:url('+atlasAsset(studyScene)+');--ax-desktop-scape:url('+atlasDesktop(studyScene)+');'+
    (cosmetic?'--cosmetic-scene:hsl('+Atlas.cosmetic(cosmetic).hue+' 56% 29% / .48)':'')+'"':'';
  const enemy=showFight?(s.combat?(s.combat.state==='awaitingAnswer'?{name:atlasEnemyName(s.combat.enemy),art:s.combat.enemy,portrait:0,hp:s.combat.enemyHp,max:s.combat.enemyMax}:null): {...Saga.opponent(data,s,deckId,card),...Saga.fight(data,s,{pending:true,damage:testProfile?s.testDamage??0:0})}):null;
  const back=s.studyContext?.origin?.kind==='deck'?'estudos/flashcards':s.type==='fusion'?'fusoes':s.type==='hunt'?'procurados':inAtlas&&Atlas.territoryKey(row)?atlasTerritoryRoute(Atlas.territoryKey(row)):'baralho/'+deckId;
  const ki=s.combat?s.combat.energy:s.streak%3||(s.streak>0?3:0);
  const energyMax=s.combat?6:3;
  const compact=!!p || card.prompt.length>164 || card.options.some(option=>option.length>160);
  const message=p?{hit:'Resposta correta',miss:'Resposta incorreta',skip:'Resposta revelada',recall:'Confira sua resposta'}[p.outcome]:'';
  const choices=s.options[s.pos].map((i,n)=>{
    const state=p?(i===card.correct?' correct':i===p.choice?' wrong':''):'';
    return '<button class="arena-choice'+state+'" type="button" data-act="choose" data-value="'+i+'" aria-keyshortcuts="'+(n+1)+'"'+(p?' disabled':'')+
      '><b aria-hidden="true">'+(n+1)+'</b><span>'+e(card.options[i])+
      (state?'<small>'+(state===' correct'?'Correta':'Incorreta')+'</small>':'')+'</span></button>';
  }).join('');
  const feedback=p?'<section class="arena-feedback" data-outcome="'+e(p.outcome)+'" aria-labelledby="feedback-title">'+
    '<h2 id="feedback-title" tabindex="-1">'+e(message)+'</h2><div class="answer">'+answer(card)+'</div>'+
    '<p class="arena-source">'+e(card.source)+'</p></section>':'';
  const recallChoices=p?.outcome==='recall'?'<div class="arena-recall" role="group" aria-label="Você lembrou antes de revelar?">'+
    ['Lembrei','Precisei ver'].map((label,i)=>'<button type="button" class="button" data-act="recall" data-key="'+(i===0?'L':'P')+'" aria-keyshortcuts="'+(i===0?'L':'P')+'" data-value="'+(i===0)+'" aria-pressed="'+(p.recalled===(i===0))+'">'+label+'</button>').join('')+'</div>':'';
  const canGrade=p&&(p.outcome!=='recall'||p.recalled!==null);
  const gradeControls=canGrade?'<div class="arena-grade" role="group" aria-labelledby="arena-grade-title">'+
    '<p id="arena-grade-title">Dificuldade <span>· Toque para '+(s.pos+1===s.order.length?'concluir':'avançar')+'</span></p>'+
    '<div class="arena-grade-options">'+labels.map((label,i)=>'<button type="button" class="button" data-act="grade" data-value="'+i+
      '" data-key="'+(i+1)+'" aria-keyshortcuts="'+(i+1)+'">'+e(label)+'</button>').join('')+'</div></div>':'';
  const risk=inAtlas&&hasChoices&&!p?Atlas.riskQuote(data.atlas,deckId,card):null;
  const riskButton=risk?'<button class="button saga-risk-button" type="button" data-act="toggle-risk" aria-describedby="risk-estimate" aria-pressed="'+
    !!s.sure+'">Tenho certeza</button>':'';
  const riskNote=risk&&s.sure?'<small class="saga-risk-note" id="risk-estimate">'+(risk.eligible?'Acertou: +'+risk.hit+' XP. Errou: '+risk.miss+' XP.':
    'Este cartão está sem crédito de XP agora.')+'</small>':'';
  const alternatives=hasChoices?'<div class="arena-choices" role="group" aria-label="Alternativas">'+choices+'</div>':'';
  const answerChoices=inAtlas&&p&&hasChoices?'<details class="arena-answered-choices"><summary>Ver alternativas</summary>'+
    alternatives+'</details>':alternatives;
  const reveal=!p?btn('choose',hasChoices?'Revelar sem responder':'Revelar resposta',{value:'null',primary:!hasChoices,ghost:hasChoices}).replace('<button','<button'+(!hasChoices?' data-key="Espaço" aria-keyshortcuts="Space"':'')):'';
  const floorBadge=s.streak>=3?'<span class="arena-combo">Combo ×'+s.streak+'</span>':'';

  return '<div class="arena-session'+(game?'':' arena-plain')+'" data-study-flow="'+!!s.studyFlow+'" data-stage-expanded="'+!!s.stageExpanded+'" data-compact="'+compact+'" data-answered="'+!!p+'"'+scene+'><header class="arena-top">'+
    '<a class="arena-icon arena-back" href="#'+e(appRoute(back))+'" aria-label="Voltar"><i aria-hidden="true"></i></a>'+
    meter(s.pos+1,s.order.length,'Posição na sessão')+
    '<span class="arena-count" aria-label="Cartão '+(s.pos+1)+' de '+s.order.length+'">'+(s.pos+1)+'/'+s.order.length+'</span>'+
    '<details class="arena-menu"><summary class="arena-icon" aria-label="Opções da sessão"><span aria-hidden="true">⋯</span></summary>'+
    '<div class="arena-menu-content"><strong>'+e(title(row))+'</strong>'+
    (row.deck.subject?'<p>'+e(row.deck.subject)+'</p>':'')+
    (card.module!==row.deck.subject?'<p>'+e(card.module)+'</p>':'')+
    (s.studyFlow&&game?btn('city-stage',s.stageExpanded?'Reduzir palco':'Ampliar palco',{ghost:true}):'')+
    btn('toggle-mode',game?'Modo normal':'Modo gamificado',{ghost:true})+'</div></details></header>'+
    (game?'<aside class="arena-stage" data-form="'+(inAtlas?(s.combat?.heroForm??atlasStageForm()):form)+'" data-ki="'+ki+'" data-streak="'+s.streak+'" data-outcome="'+e(p?.outcome)+'" aria-label="Mascote e placar">'+
      (inAtlas?atlasArenaCharacter(s.fusion,enemy):arenaCharacter(form,p?.outcome))+
      '<div class="arena-score"><div class="arena-scoreline"><strong>'+e(inAtlas?(Saga.fusion(s.fusion)?.name??(hasActor?Atlas.character(s.combat?.hero??Atlas.actor(data.atlas)).name+' · '+Atlas.character(s.combat?.hero??Atlas.actor(data.atlas)).names[s.combat?.heroForm??atlasStageForm()]:'Rota · Guia')):forms[form].name)+'</strong>'+
      '<span class="arena-xp">'+fmt.format(inAtlas?(data.atlas.sessionXp['id:'+s.id]??0):s.xp)+' <small>XP</small></span></div>'+
      '<div class="arena-kiline">'+floorBadge+'<div class="arena-ki" role="meter" aria-label="'+'Ki'+'" aria-valuemin="0" aria-valuemax="'+energyMax+'" aria-valuenow="'+ki+'">'+
      Array.from({length:energyMax},(_,i)=>i+1).map(n=>'<i aria-hidden="true"'+(n<=ki?' class="lit"':'')+'></i>').join('')+'</div><span>'+'Ki'+' '+ki+'/'+energyMax+'</span></div></div></aside>':'')+
    '<article class="arena-panel" aria-labelledby="question"><div class="arena-reading">'+
    (light?'<p class="arena-instruction">Progresso · '+s.streak+' acertos seguidos</p>':'')+
    (showFight?rpgCombatControls(s):'')+'<div class="arena-question">'+
    '<div class="arena-question-meta"><p class="arena-kind">'+e(card.kind)+'</p>'+riskButton+'</div>'+
    '<h1 class="question" id="question" tabindex="-1">'+e(card.prompt)+'</h1>'+riskNote+
    (!hasChoices&&!p?'<p class="arena-instruction">Responda de memória antes de revelar.</p>':'')+'</div>'+
    (inAtlas&&p?feedback+answerChoices:answerChoices+(hasChoices?reveal:'')+feedback)+
    '</div>'+(inAtlas?'<p class="arena-scroll-note" aria-hidden="true" hidden>Role para ver '+(p?'mais da resposta':'mais opções')+' <span>↓</span></p>':'')+
    '<footer class="arena-bar">'+(!hasChoices?reveal:'')+
    recallChoices+gradeControls+'</footer></article></div>';
}

function metrics(s) {
  return '<div class="strip">'+stat(percent(s.accuracy),'Acerto em objetivas')+stat(s.free?s.recalled+'/'+s.free:'—','Recordação autodeclarada')+
    stat(percent(s.mastery),'Facilidade declarada')+stat(s.xp,'XP')+'</div><p class="fine" style="margin-top:8px">'+
    (s.objective?s.hits+' corretos · '+s.missed+' incorretos · '+s.skipped+' revelados sem resposta. A taxa objetiva inclui os revelados no total.':
    'Nesta seleção, houve apenas recordação livre.')+'</p>';
}
function difficultyChart(s) {
  return '<section class="panel"><div class="panel-heading"><h2>Dificuldade percebida</h2></div><div class="chartlist">'+labels.map((label,i)=>'<div class="chartrow"><span class="label">'+e(label)+'</span>'+
    meter(s.difficulty[i],s.count,label)+'<b>'+s.difficulty[i]+'</b></div>').join('')+'</div></section>';
}
function results(id) {
  const session=data.sessions.find(s=>s.id===id);
  if(!session)return header('Sessão não encontrada','',link('inicio','Voltar ao início'));
  const rows=data.attempts.filter(r=>r.sessionId===id);
  const score=summarize(rows), row=entry(session.deckId), inAtlas=page()[2];
  if(session.examId&&session.examResponses)return examResultView(session,rows);
  const here=new Set(rows.map(r=>r.deckId+'/'+r.cardId));
  const pending=session.studyFlow?[...new Map(rows.filter(r=>r.outcome==='miss'||r.outcome==='skip'||r.recalled===false)
    .map(r=>[r.deckId+'/'+r.cardId,r])).values()]:reviewQueue(data).filter(r=>here.has(r.deckId+'/'+r.cardId));
  const {unlocked,recovered,combos}=sessionAchievements(data,id);
  const fight=inAtlas&&!session.combat?Saga.fight(data,session,{damage:testProfile?session.testDamage??0:0}):null;
  const c=session.combat;
  const territories=session.studyContext?.territories??[...new Set(rows.map(r=>Atlas.territoryKey(entry(r.deckId))).filter(Boolean))];
  const origin=session.studyContext?.origin;
  const returnKey=origin?.territory??(territories.length===1?territories[0]:'geral');
  const mixed=new Set(session.studyContext?.sources.map(s=>s.deckId)??rows.map(r=>r.deckId)).size>1;
  const resultTitle=session.studyFlow&&mixed?'Sessão mista':title(row);
  const fightLabel=c?({won:'Encontro vencido.',lost:'Encontro encerrado por revés.',completed:'Encontro concluído.'}[c.state]??''):fight?(fight.hp===0?'Inimigo derrotado.':'O inimigo fugiu com '+fight.hp+'/'+fight.max+' de vida.'):'';
  const actions=origin?.kind==='deck'?((pending.length?btn('result-review','Revisar erros',{value:id,primary:true}):'')+
    link('estudos/flashcards','Voltar aos estudos',!pending.length)):
    session.studyFlow?((pending.length?btn('result-review','Revisar erros',{value:id,primary:true}):'')+
    btn('city-return','Voltar ao mapa',{value:returnKey})+btn('city-continue',data.active?'Retomar sessão':StudyPlan.continuationLabel(data,session),{value:id,primary:!pending.length})+
    (returnKey==='geral'?territories.map(k=>link(atlasMapRoute(k),k==='vale'?'Vale da Aurora':
      Saga.territories(data).find(t=>t.key===k)?.name??k.replace(/^subject:/,''))).join(''):'')):
    (fight?.hp&&fight.errors.length?btn('fight-review','Revisar os erros',{value:id,primary:true}):'')+(row.archived?'': (pending.length?btn('result-review','Revisar '+countText(pending.length),{value:id,primary:true}):'')+
    btn('repeat','Repetir treino',{value:id,primary:!pending.length}))+(inAtlas&&Atlas.territoryKey(row)?link(atlasTerritoryRoute(Atlas.territoryKey(row)),'Voltar ao território'):link('baralho/'+session.deckId,'Voltar ao baralho'));
  const exam= session.examId?data.atlas.rpg?.exams?.byId[session.examId]:null;
  const examResult=exam?.history.find(h=>h.id===id);
  const examPanel=examResult?'<section class="panel"><h2>Resultado do simulado</h2><p>'+e(exam.name)+' · '+e(String(examResult.score))+' pontos</p><p>Desconto por erro: '+e(String(session.penalty??0))+' do peso. Questões em branco: 0.</p>'+
    [...new Set(rows.map(r=>r.deckId))].map(deckId=>{const items=rows.filter(r=>r.deckId===deckId);return '<p>'+e(title(entry(deckId)))+' · '+items.filter(r=>r.outcome==='hit').length+' acertos · '+items.filter(r=>r.outcome==='miss').length+' erros · '+items.filter(r=>r.outcome==='skip').length+' em branco</p>';}).join('')+'</section>':'';
  const rewards=(!inAtlas&&unlocked.length)||combos||recovered.length?'<section class="panel result-achievements"><div class="panel-heading"><h2>Conquistas da sessão</h2></div>'+
    '<ul class="reward-list">'+(inAtlas?'':unlocked.map(i=>'<li class="unlock-row">'+art(i)+'<div><strong>'+e(forms[i].name)+'</strong><p class="fine">Forma conquistada nesta sessão</p></div></li>').join(''))+
    (combos&&!c?'<li><strong>'+combos+' '+(combos===1?'combo':'combos')+' de acertos</strong><p class="fine">'+combos*5+' XP de bônus incluídos no total da sessão.</p></li>':'')+
    (recovered.length?'<li><details><summary>'+e(countText(recovered.length))+' '+(recovered.length===1?'recuperado':'recuperados')+'</summary><ul>'+
      recovered.map(r=>{
        const card=entry(r.deckId)?.deck.cards.find(c=>c.id===r.cardId);
        return '<li><span>'+e(card?.prompt||r.topic)+'</span><small class="fine">'+e(r.module)+'</small></li>';
      }).join('')+'</ul></details></li>':'')+'</ul></section>':'';
  return '<div class="stack"><section class="arena-result"><div class="arena-result-copy">'+
    '<p class="arena-kind">'+e(resultTitle)+'</p><h1>Sessão concluída</h1>'+
    '<p class="arena-result-count">'+e(countText(score.count,'cartão avaliado','cartões avaliados'))+'</p>'+
    (fightLabel&&!session.studyFlow?'<p class="study-fight-result">'+fightLabel+'</p>':'')+
    '<div class="arena-result-stats">'+stat(score.hits,'Acertos')+stat(inAtlas?(data.atlas.sessionXp['id:'+id]??0):score.xp,inAtlas?'XP Atlas':'XP')+
    stat(session.best>=3?'×'+session.best:'—','Melhor combo')+stat(pending.length,'Para revisar')+'</div>'+
    (session.studyFlow&&session.studyContext?'<p class="fine">Cobertura adicionada nesta sessão · '+session.studyContext.added.length+' cartões</p>':'')+
    (session.studyRewards?.length?'<p class="fine">Prêmios recebidos · '+session.studyRewards.reduce((n,r)=>n+(r.amount.gold??0),0)+' moedas</p>':'')+
    '<div class="actions">'+actions+'</div></div>'+
    '<div class="arena-result-fox" data-form="'+equipped(data)+'">'+(inAtlas?atlasArenaCharacter(session.fusion):arenaCharacter(equipped(data),'hit'))+'</div></section>'+
    examPanel+atlasNext()+'<section class="panel result-overview">'+metrics(score)+'</section>'+rewards+difficultyChart(score)+'</div>';
}

function selectedRows() {
  const after=filters.period==='all'?0:Date.now()-Number(filters.period)*86400000;
  return data.attempts.filter(r=>r.at>=after && (!filters.deck||r.deckId===filters.deck) && (!filters.module||r.module===filters.module));
}
function statistics() {
  const rows=selectedRows(), s=summarize(rows);
  const scope=data.decks.filter(row=>!filters.deck||row.deck.deckId===filters.deck);
  const modules=[...new Set([...scope.flatMap(row=>row.deck.cards.map(c=>c.module)),
    ...data.attempts.filter(r=>!filters.deck||r.deckId===filters.deck).map(r=>r.module)])].sort();
  const byTopic=new Map();
  rows.forEach(r=>{
    const key=JSON.stringify([r.deckId,r.topic]);
    if(!byTopic.has(key))byTopic.set(key,[]);
    byTopic.get(key).push(r);
  });
  const order=[...byTopic].map(([key,attempts])=>{
    const latest=new Map(attempts.map(r=>[r.cardId,r]));
    const score=summarize([...latest.values()]);
    return {key,score,trouble:score.missed+score.skipped+[...latest.values()].filter(r=>!['miss','skip'].includes(r.outcome)&&(r.difficulty>=3||r.recalled===false)).length};
  }).sort((a,b)=>b.trouble-a.trouble||b.score.count-a.score.count);
  const sessionDates=new Set(rows.map(r=>r.sessionId));
  const history=data.sessions.filter(s=>sessionDates.has(s.id)).slice().reverse();
  return header('Estatísticas','Acompanhe resultados por período, baralho e módulo.')+
    (page()[2]?'<div class="actions ax-risks">'+atlasLink('certeza','Achei que sabia','ax-sub')+'</div>':'')+
    '<div class="stack"><section class="panel"><div class="filterbar"><label class="filter">Período<select class="field" id="stats-period">'+
    options([['7','Últimos 7 dias'],['30','Últimos 30 dias'],['all','Todo o histórico']],filters.period)+'</select></label>'+
    '<label class="filter">Baralho<select class="field" id="stats-deck">'+options([['','Todos'],...data.decks.map(row=>[row.deck.deckId,title(row)])],filters.deck)+'</select></label>'+
    '<label class="filter">Módulo<select class="field" id="stats-module">'+options([['','Todos'],...modules.map(m=>[m,m])],filters.module)+'</select></label></div></section>'+
    (!rows.length?'<section class="panel empty"><h2>Sem sessões para esses filtros</h2><p class="fine">Avalie cartões ou escolha outro período.</p></section>':
      '<section class="panel"><div class="panel-heading"><h2>Indicadores</h2><span class="fine">'+s.count+' avaliações · '+history.length+' sessões concluídas</span></div>'+metrics(s)+'</section>'+
      difficultyChart(s)+'<section class="panel"><div class="panel-heading"><h2>Diagnóstico por tópico</h2></div>'+
      order.map(item=>{
        const [id,name]=JSON.parse(item.key), row=entry(id), canStudy=!row.archived&&row.deck.cards.some(card=>card.topic===name);
        return '<div class="row"><div class="label"><strong>'+e(name)+'</strong><span class="fine">'+e(title(row))+' · '+item.score.count+' cartões · '+item.trouble+' com dificuldade</span></div>'+
          (canStudy?btn('topic','Estudar',{value:item.key}):'')+'</div>';
      }).join('')+'</section><section class="panel"><div class="panel-heading"><h2>Histórico de sessões</h2></div>'+
        (history.length?history.map(s=>'<div class="row"><a class="label" href="#'+e(appRoute('resultado/'+s.id))+'">'+e(title(entry(s.deckId)))+
          '<span class="fine">'+e(s.module||'Sessão completa')+' · '+date.format(s.ended)+'</span></a><mark>'+s.xp+' XP</mark></div>').join(''):
          '<p class="fine">Há avaliações no período. As sessões ainda estão em andamento.</p>')+'</section>')+'</div>';
}
function collection() {
  const progress=rank(data), current=equipped(data), next=forms[progress.form+1];
  return header('Coleção da Rota','As formas ficam disponíveis em todos os seus baralhos.')+
    '<div class="stack"><section class="panel"><div class="panel-heading"><h2>Progresso</h2><span class="fine">'+progress.count+' questões distintas acertadas</span></div>'+
    (next?meter(progress.count,next.at,'Acertos distintos para '+next.name)+'<p class="fine">Faltam '+(next.at-progress.count)+' para '+e(next.name)+'.</p>':'<p class="fine">Todas as formas foram conquistadas.</p>')+'</section>'+
    '<div class="forms-grid">'+forms.map((form,i)=>{
      const locked=i>progress.form;
      return '<article class="panel form-card" data-form="'+i+'" data-locked="'+locked+'">'+art(i)+'<div class="form-info"><span class="state-label">'+(locked?form.at+' acertos distintos':i===current?'Equipada':'Desbloqueada')+
        '</span><h2>'+e(form.name)+'</h2><p class="fine">'+e(form.detail)+'</p>'+'<div class="actions">'+btn('preview-power',locked?'Ver prévia':'Ver animação',{value:i,ghost:true})+
      (locked||i===current?'':btn('equip','Equipar',{value:i,primary:true}))+'</div></div></article>';
    }).join('')+'</div><section class="panel"><div class="panel-heading"><h2>Missões e conquistas</h2></div>'+missionRows(missions(data))+'</section></div>';
}
function settings() {
  const p=data.prefs;
  const effectVolume=p.volume??DEFAULT_VOLUME;
  return header('Ajustes e dados','Personalize o estudo e gerencie o armazenamento local.')+
    (page()[2]&&previewAtlas?'<div class="actions ax-test-link">'+atlasLink('teste-atlas','Painel de teste','ax-sub')+'</div>':'')+
    '<div class="stack"><section class="panel"><h2>Gerenciar atividades</h2><p>Edite, ordene, importe e exporte seus materiais de estudo.</p>'+link('gerenciar-atividades','Gerenciar atividades',true)+'</section>'+worldSettings()+'<section class="panel"><div class="panel-heading"><h2>Experiência de estudo</h2></div>'+
    '<div class="row"><label for="pref-shuffle">Ordem dos cartões</label><select class="field" id="pref-shuffle">'+
    options([['deck','Do baralho'],['shuffle','Embaralhada']],p.shuffle===true?'shuffle':'deck')+'</select></div>'+
    '<div class="row"><label for="pref-theme">'+(page()[2]?'Tema da Arena':'Tema')+'</label><select class="field" id="pref-theme">'+options([['system','Sistema'],['light','Claro'],['dark','Escuro']],p.theme)+'</select></div>'+
    '<div class="row"><span>Tamanho do texto</span><div class="actions">'+btn('font','Diminuir',{value:-2,disabled:p.font===17})+
      '<span class="fine">'+p.font+' px</span>'+btn('font','Aumentar',{value:2,disabled:p.font===34})+'</div></div>'+
    '<div class="row"><span>Som</span>'+btn('sound',p.sound?'Desligar':'Ligar')+'</div>'+
    '<div class="row"><label for="volume">Volume dos efeitos</label><div class="power-volume"><input id="volume" type="range" min="0" max="100" value="'+effectVolume+'">'+
    '<output id="volume-label" for="volume">'+effectVolume+'%</output></div></div>'+
    '<div class="row"><span>Animações</span>'+btn('motion',p.motion?'Desligar':'Ligar')+'</div></section>'+
    '<section class="panel"><div class="panel-heading"><h2>Backup e restauração</h2></div><p class="muted">Baralhos e progresso ficam no perfil deste navegador. O backup é a forma de levar seus dados para outro dispositivo.</p>'+
    '<p class="fine" style="margin-top:7px">'+countText(data.decks.length,'baralho','baralhos')+' · '+data.attempts.length+' avaliações'+(data.active?' · 1 sessão em andamento':'')+'</p>'+
    '<div class="actions" style="margin-top:10px">'+btn('backup','Exportar backup',{primary:true})+btn('restore','Restaurar backup')+'</div></section></div>';
}
function applySearch() {
  const term=query.trim().toLocaleLowerCase('pt-BR');
  let visible=0;
  for(const node of main.querySelectorAll('[data-search]')) {
    node.hidden=term&&!node.dataset.search.includes(term);
    if(!node.hidden)visible++;
  }
  if($('no-decks')) $('no-decks').hidden=visible>0;
}
const atlasSections={
  estudos:['Estudos','estudos','atlas'],atividade:['Atividade','estudos','estudos'],
  'gerenciar-atividades':['Gerenciar atividades','ajustes','ajustes'],
  'editar-material':['Editar material','ajustes','gerenciar-atividades'],
  'atividade-sessao':['Sessão','estudos','estudos'],'atividade-resultado':['Resultado','estudos','estudos'],
  baralhos:['Biblioteca','baralhos','atlas'],
  baralho:['Baralho','baralhos','baralhos'],
  estatisticas:['Estatísticas','baralhos','baralhos'],
  colecao:['Formas da Arena','personagens/rota','personagens/rota'],
  ajustes:['Ajustes e dados','ajustes','atlas'],
  resultado:['Resultado','baralhos','baralhos'],
  estudo:['Treino','baralhos','atlas'],
};

function render(focus=false) {
  if(!data)return;
  checkCatalogRefresh();
  resumeAtlasRoute();
  applyPrefs();
  const [view,id,atlasPage]=page();
  if(view!=='mapa')studyMapReturn=null;
  const fullStudy=view==='estudo'&&!!data.active;
  document.body.classList.toggle('atlas-mode',atlasPage);
  document.body.classList.toggle('study-mode',fullStudy);
  document.body.classList.toggle('result-mode',view==='resultado'&&data.sessions.some(session=>session.id===id));
  document.querySelectorAll('[data-nav]').forEach(a=>{
    const selected=a.dataset.nav===view||(view==='baralho'&&a.dataset.nav==='baralhos');
    if(selected)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  });
  const content=({estudos:studyMethodsView,'gerenciar-atividades':manageMaterialsView,'editar-material':materialEditorView,atividade:activityDetail,'atividade-sessao':activitySession,'atividade-resultado':activityResult,inicio:studyEntryHome,baralhos:library,baralho:detail,estudo:study,resultado:results,
    estatisticas:statistics,colecao:collection,ajustes:settings,atlas:()=>id?atlasMap():atlasCity(),mapa:id=>atlasMap(false,atlasDecode(id)),territorio:atlasTerritory,desafio:atlasBossView,personagens:atlasCharacters,conquistas:atlasAchievements,nivel:atlasLevel,procurados:atlasWanted,chefao:atlasExam,'vitoria-prova':atlasExamVictory,episodio:atlasEpisode,certeza:atlasRiskReport,fusoes:atlasFusions,'teste-atlas':atlasTestPanel,'rpg-hub':rpgHub,'rpg-study':rpgStudy,'rpg-combat':rpgCombat,'rpg-shop':rpgShop,'rpg-exams':rpgExams,'rpg-campaign':rpgCampaign,'rpg-team':rpgTeam,'rpg-rival':rpgRival,'rpg-base':rpgHub,'rpg-hall':rpgHall})[view](id);
  const section=atlasPage&&!fullStudy&&atlasSections[view];
  main.innerHTML=section?atlasShell('<section class="ax-screen ax-shared">'+content+'</section>',...section):content;
  SceneCamera.init(main);
  watchMotion(main);
  if(atlasPage&&!fullStudy&&data.atlas.pendingClock>data.atlas.dayMax){
    main.firstElementChild.insertAdjacentHTML('afterbegin','<aside class="ax-clock">A data do aparelho avançou. Seu progresso continua na data anterior. '+
      atlasButton('clock','Usar data atual','','ax-sub')+'</aside>');
  }
  hydrateFoxes();
  if(atlasPage)atlasCheckScenes();
  if(view==='atividade-sessao'&&main.querySelector('.act-battle-stage'))studyDuelIntro('activity:'+id);
  else if(fullStudy&&atlasPage){watchStudyScroll();studyDuelIntro();}
  else lastDuelSession=null;
  if(fullStudy&&nextTestBurst===data.active.id){nextTestBurst=null;atlasSpecial();}
  if(fullStudy&&nextFusionIntro===data.active.id){
    nextFusionIntro=null;
    showFusionIntro(data.active.fusion);
  }
  if(focus)main.firstElementChild?.classList.add('view-enter');
  if(view==='baralhos')applySearch();
  if(focus) {
    window.scrollTo({top:0,behavior:'instant'});
    focusNode(view==='estudo'?$('question')||main:$('ax-prompt')||main);
  }
}

function examBlindView(s){
  const b=s.examBlind,card=s.order[s.pos],exam=data.atlas.rpg?.exams?.byId[s.examId];
  const choices=b.ready?'':s.options[s.pos].map((i,n)=>btn('rpg-exam-answer',(n+1)+' · '+card.options[i],{value:i})).join('')+
    btn('rpg-exam-answer','Deixar em branco',{value:'null',ghost:true});
  return '<div class="stack"><section class="panel"><p class="ax-caption">SIMULADO · '+e(exam?.name??'Concurso')+'</p>'+
    '<h1>'+(b.ready?'Revisar e concluir':'Questão '+(s.pos+1)+' de '+s.order.length)+'</h1>'+
    meter(b.answers.length,s.order.length,'Respostas registradas')+
    (b.ready?'<p>Todas as respostas foram registradas. A correção será exibida após a entrega.</p>':
      '<h2>'+e(card.prompt)+'</h2><div class="arena-choices">'+choices+'</div>')+
    '<div class="actions">'+(b.answers.length?btn('rpg-exam-back','Voltar à resposta anterior',{ghost:true}):'')+
    (b.ready?btn('rpg-exam-submit','Entregar simulado',{primary:true}):'')+'</div></section></div>';
}

function examResultView(session,rows){
  const exam=data.atlas.rpg?.exams?.byId[session.examId],result=exam?.history.find(h=>h.id===session.id);
  const correct=rows.filter(r=>r.outcome==='hit').length,wrong=rows.filter(r=>r.outcome==='miss').length;
  const review=reviewQueue(data).filter(r=>rows.some(x=>x.deckId===r.deckId&&x.cardId===r.cardId));
  const details=session.examResponses.map((r,i)=>{
    const card=r.card??entry(r.deckId)?.deck.cards.find(c=>c.id===r.cardId);
    if(!card)return '';
    const outcome=r.choice===null?'Em branco':r.choice===card.correct?'Correta':'Incorreta';
    return '<details class="panel"><summary>'+String(i+1)+'. '+e(outcome)+' · '+e(card.topic)+'</summary>'+
      '<h3>'+e(card.prompt)+'</h3><p>Sua resposta: '+e(r.choice===null?'Em branco':card.options[r.choice]??'Indisponível')+'</p>'+
      '<p>Gabarito: '+e(card.options[card.correct]??'Indisponível')+'</p>'+answer(card)+'<p class="fine">'+e(card.source)+'</p></details>';
  }).join('');
  return '<div class="stack"><section class="panel"><p class="ax-caption">SIMULADO CONCLUÍDO</p><h1>Resultado do simulado</h1>'+
    '<p>'+e(exam?.name??'Concurso')+' · '+e(String(result?.score??0))+' pontos</p>'+
    '<p>'+correct+' acertos · '+wrong+' erros · '+(rows.length-correct-wrong)+' em branco</p>'+
    '<p>Pontuação máxima: '+e(String(result?.max??rows.length))+' pontos.</p>'+
    '<div class="actions">'+(review.length?btn('result-review','Revisar '+countText(review.length),{value:session.id,primary:true}):'')+
    link('rpg-exams','Voltar aos concursos')+'</div></section><h2>Correção das questões</h2>'+details+'</div>';
}
