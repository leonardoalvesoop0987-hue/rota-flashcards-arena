const cityNames=['Academia Arcana','Caça aos Inimigos','Salão dos Heróis','Arena','Observatório','Tesouro'];
let studyMapReturn=null;
function sceneCameraMarkup(id,plane){
  return '<section class="scene-camera" data-scene="'+e(id)+'" aria-label="Mapa interativo"><div class="camera-viewport" tabindex="0" aria-label="Mapa">'+plane+'</div>'+
    '<div class="camera-tools"><button type="button" data-camera="expand" aria-expanded="false">Ampliar mapa</button><button type="button" data-camera="out" aria-label="Diminuir zoom">−</button>'+
    '<button type="button" data-camera="in" aria-label="Aumentar zoom">+</button><button type="button" data-camera="center">Centralizar</button></div>'+
    '<p class="camera-help">No mapa ampliado, arraste ou use as setas. Use + e − para ajustar o zoom.</p></section>';
}
function cityEntry(){
  const active=data.active,summary=StudyPlan.summary(data),has=summary.total>0;
  return '<section class="study-entry" aria-label="Acesso ao estudo"><div><p class="study-entry-kicker">Estudo acadêmico</p>'+
    '<h1>'+(active?'Retome sua sessão':has?'Seu próximo estudo':'Comece a estudar')+'</h1><p>'+
    (active?'Cartão '+(active.pos+1)+' de '+active.order.length+(active.pending?' · resposta revelada':''):has?
      summary.due+' vencidos · '+summary.weak+' pontos fracos · '+summary.total+' cartões disponíveis':'Importe seu material ou experimente o baralho de demonstração.')+
    '</p></div><div class="study-entry-actions">'+
    (active?'<a class="study-entry-primary" href="#atlas/estudo">Continuar sessão</a>':has?btn('city-study','Estudar agora',{primary:true}):btn('city-demo','Experimentar baralho',{primary:true}))+
    (has?btn('city-scope','Escolher disciplina'):btn('import','Importar baralho'))+'</div></section>';
}
function studyEntryHome(){
  return '<div class="stack study-entry-home">'+(previewAtlas?'<p class="ax-caption">Atlas · Preview</p>':'')+cityEntry()+'<div class="actions">'+link('atlas','Abrir cidade')+
    link('baralhos','Biblioteca')+link('estatisticas','Estatísticas')+link('ajustes','Ajustes e dados')+'</div></div>';
}
function cityDestinations(){
  const routes=['baralhos','procurados','personagens/rota','rpg-exams','estatisticas','rpg-hall'];
  const notes=['Baralhos e estudo por disciplina','Erros recorrentes','Personagens e equipe','Concursos e simulados','Revisões vencidas e histórico','Conquistas e recursos'];
  const art=['lodge','mural','portal','castle','observatory','vault'];
  return routes.map((route,i)=>({route,name:cityNames[i],note:notes[i],art:art[i]}));
}
function atlasCity(){
  const summary=StudyPlan.summary(data);
  const desktop=[[24,45],[11,71],[67,45],[51,71],[42,28],[84,71]];
  const mobile=[[25,27],[75,33],[75,58],[25,56],[25,77],[75,86]];
  const prizes=Atlas.sealCount(data.atlas),heroes=Atlas.roster.filter(h=>Atlas.owns(data.atlas,h.id)).length;
  const nodes=cityDestinations().map((d,i)=>{
    const state=i===0?(summary.seen?'lit':'rest'):i===1?(summary.weak?'pending':'rest'):
      i===2?(heroes?'lit':'rest'):i===3?(summary.mastered?'lit':'rest'):
      i===4?(summary.due?'pending':'rest'):prizes?'earned':'rest';
    const note=i===0?(summary.seen?summary.seen+(summary.seen===1?' visto':' vistos'):''):i===1?(summary.weak?summary.weak+(summary.weak===1?' ponto fraco':' pontos fracos'):''):
      i===4?(summary.due?summary.due+(summary.due===1?' vencido':' vencidos'):''):
      i===2&&heroes?heroes+(heroes===1?' disponível':' disponíveis'):i===3&&summary.mastered?summary.mastered+' com domínio ativo':
      i===5&&prizes?prizes+(prizes===1?' selo':' selos'):'';
    return '<button type="button" class="city-node" data-state="'+state+'" data-act="city-destination" data-value="'+i+'" style="--dx:'+desktop[i][0]+'%;--dy:'+desktop[i][1]+'%;--mx:'+mobile[i][0]+'%;--my:'+mobile[i][1]+'%">'+
      '<img src="./atlas/landmark-'+d.art+'.webp" alt="" draggable="false"><span>'+e(d.name)+'</span>'+
      (note?'<small class="city-node-status">'+e(note)+'</small>':'')+'</button>';
  }).join('');
  const progress=summary.total?Math.round(100*summary.seen/summary.total):0;
  const scene=sceneCameraMarkup('city-vale','<div class="city-scene camera-plane" style="--city-wide:url('+atlasDesktop('vale')+');--city-mobile:url('+atlasAsset('vale')+')">'+nodes+'</div>');
  return atlasShell('<div class="city-layout">'+cityEntry()+
    '<div class="city-map-layout">'+scene+'<aside class="city-summary"><h2>Jornada de estudo</h2><p>'+summary.seen+' de '+summary.total+' cartões vistos · '+progress+'%</p>'+
    meter(summary.seen,summary.total,'Cobertura')+'<p>'+summary.mastered+' com domínio ativo · '+summary.due+' vencidos</p>'+
    '<p class="fine">Domínio ativo considera créditos de revisão e vencimento da edição atual.</p>'+
    '<div class="actions">'+link('mapa/vale','Mapa de territórios')+link('rpg-campaign','Campanha')+'</div></aside></div>'+
    '<details class="city-list"><summary>Lista de destinos</summary>'+cityDestinations().map((d,i)=>
      '<div class="row"><div><strong>'+e(d.name)+'</strong><p>'+e(d.note)+'</p></div>'+btn('city-destination','Ver destino',{value:String(i)})+'</div>').join('')+'</details></div>','Cidade');
}
async function cityAction(key,value){
  if(key==='review'){
    if(dialog.open)dialog.close();
    if(!StudyPlan.queue(data,{preset:'review'}).length)return notify('A fila de revisões vencidas está em dia.');
    return startSagaSession(d=>StudyPlan.queue(d,{preset:'review'}),
      {type:'review',automatic:true,studyOrigin:{kind:'review'}});
  }
  if(key==='study'){
    if(dialog.open)dialog.close();
    return startSagaSession(d=>StudyPlan.queue(d),{type:'review',automatic:true,studyOrigin:{kind:'home'}});
  }
  if(key==='continue'){
    const session=data.sessions.find(s=>s.id===value);
    if(!session)return notify('Sessão indisponível.');
    if(data.active){go('atlas/estudo');return;}
    const next=StudyPlan.continuation(data,session);
    if(!next.items.length){
      openDialog('Recorte concluído ou indisponível','<p>Não há mais cartões disponíveis neste recorte. O material pode ter sido arquivado.</p>'+
        '<div class="actions">'+btn('city-study','Abrir fila geral',{primary:true})+btn('city-go','Voltar à cidade',{value:'atlas'})+
        link('baralhos','Abrir biblioteca')+'</div>');return;
    }
    return startSagaSession(d=>{
      const items=StudyPlan.continuation(d,session).items;
      if(!items.length)throw Error('O recorte ficou indisponível. Volte à cidade.');
      return items;
    },{type:'review',automatic:true,studyOrigin:next.origin,studyVisited:next.visited});
  }
  if(key==='scope'){
    const scopes=StudyPlan.scopes(data);
    if(!scopes.length)return notify('Importe um baralho para escolher uma disciplina.');
    openDialog('Escolher disciplina','<div class="city-scope-list">'+scopes.map(s=>
      '<button type="button" class="button" data-act="city-scope-start" data-value="'+e(s.id)+'">'+e(s.name)+'</button>').join('')+'</div>');return;
  }
  if(key==='scope-start'){
    dialog.close();return startSagaSession(d=>StudyPlan.queue(d,{scope:value}),{type:'review',automatic:true,studyOrigin:{kind:'scope',scope:value}});
  }
  if(key==='demo'){
    await mutate(d=>{if(!d.decks.some(r=>!r.archived))applyDeck(d,validateDeck(JSON.parse($('example-data').textContent)));});
    return startSagaSession(d=>StudyPlan.queue(d),{type:'review',automatic:true,studyOrigin:{kind:'home'}});
  }
  if(key==='destination'){
    const d=cityDestinations()[Number(value)];if(!d)return;
    const summary=StudyPlan.summary(data);
    openDialog(d.name,'<div class="city-preview"><img src="./atlas/landmark-'+d.art+'.webp" alt=""><p>'+e(d.note)+'</p>'+
      (Number(value)===1?'<p>'+summary.weak+' pontos fracos</p>':Number(value)===4?'<p>'+summary.due+' vencidos</p>':'')+
      '<div class="actions">'+(Number(value)===0&&summary.total?btn('city-study','Estudar agora',{primary:true}):'')+
      (Number(value)===4&&summary.due?btn('city-review','Revisar vencidos',{primary:true}):'')+
      btn('city-go','Abrir destino',{value:d.route})+'</div></div>');
    dialog.classList.add('city-preview-dialog');dialog.addEventListener('close',()=>dialog.classList.remove('city-preview-dialog'),{once:true});return;
  }
  if(key==='go'){dialog.close();go(value);}
  if(key==='map-preview'){
    const [route,name,note]=JSON.parse(value);
    openDialog(name,'<p>'+e(note)+'</p>'+btn('city-go','Abrir destino',{value:route,primary:true}));
    dialog.classList.add('city-preview-dialog');dialog.addEventListener('close',()=>dialog.classList.remove('city-preview-dialog'),{once:true});return;
  }
  if(key==='stage'){
    await mutate(d=>{if(d.active?.studyFlow)d.active.stageExpanded=!d.active.stageExpanded;});render();return;
  }
  if(key==='return'){
    studyMapReturn=value;
    go(value==='geral'?'atlas':'mapa/'+encodeURIComponent(value));return;
  }
  if(key==='topic-preview'){
    const [deckId,module,topic]=JSON.parse(value);
    const row=entry(deckId),cards=row?.deck.cards.filter(c=>c.module===module&&c.topic===topic)??[];
    if(!cards.length){
      openDialog(topic,'<p>Esta missão não tem material disponível.</p>'+link('baralhos','Abrir biblioteca'));
      return;
    }
    const heat=Campaign.heat(data,deckId,module,topic);
    openDialog(topic,'<p>'+e(module)+' · '+countText(cards.length)+'</p><p>'+heat.seen+' vistos · '+heat.due+' vencidos</p>'+
      '<div class="actions">'+btn('city-topic-start','Estudar missão',{value,primary:true})+
      (heat.due?btn('city-topic-review','Revisar vencidos',{value}):'')+'</div>');
    dialog.classList.add('city-preview-dialog');dialog.addEventListener('close',()=>dialog.classList.remove('city-preview-dialog'),{once:true});return;
  }
  if(key==='topic-start'||key==='topic-review'){
    dialog.close();const [deckId,module,topic]=JSON.parse(value);
    const territory=Atlas.territoryKey(entry(deckId));
    return startSagaSession(d=>StudyPlan.queue(d,{topic:{deckId,module,topic},preset:key==='topic-review'?'review':'mixed'}),
      {type:'review',automatic:true,studyOrigin:{kind:'topic',territory,deckId,module,topic,preset:key==='topic-review'?'review':'mixed'}});
  }
}
