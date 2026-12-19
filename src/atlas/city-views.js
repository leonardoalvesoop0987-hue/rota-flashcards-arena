const cityNames=['Academia Arcana','Caça aos Inimigos','Salão dos Heróis','Arena','Observatório','Tesouro'];
let studyMapReturn=null;
function sceneCameraMarkup(id,plane){
  return '<section class="scene-camera" data-scene="'+e(id)+'" aria-label="Mapa interativo"><div class="camera-viewport" tabindex="0" aria-label="Mapa">'+plane+'</div>'+
    '<div class="camera-tools"><button type="button" data-camera="expand" aria-expanded="false">Ampliar mapa</button><button type="button" data-camera="out" aria-label="Diminuir zoom">−</button>'+
    '<button type="button" data-camera="in" aria-label="Aumentar zoom">+</button><button type="button" data-camera="center">Centralizar</button></div>'+
    '<p class="camera-help">No mapa ampliado, arraste ou use as setas. Use + e − para ajustar o zoom.</p></section>';
}
function cityEntry(){
  const next=StudyCatalog.project(data).next;
  let title,label,route,action;
  if(next.kind==='continue'){
    title=next.item.name;label='Continuar';
    route=next.item.type==='deck'?'atlas/estudo':'atividade-sessao/'+next.item.live.id;
  }else if(next.kind==='review'){title=next.count+' flashcards para revisar';label='Revisar flashcards';action='catalog-review';}
  else if(next.kind==='activity'){
    title=next.item.name;
    label=({pratica_intercalada:'Preparar prática',simulado:'Preparar simulado',mini_simulado:'Preparar mini simulado'})[next.item.type]??'Preparar atividade';
    route='atividade/'+next.item.id;
  }
  else if(next.kind==='new'){title='Flashcards novos';label='Estudar novos';action='catalog-new';}
  else if(next.kind==='studies'){title='Seus estudos';label='Abrir estudos';route='estudos';}
  else {title='Adicione seu primeiro material';label='Importar material';action='act-import';}
  return '<section class="study-entry" aria-label="Próximo estudo"><div><h1>'+e(title)+'</h1></div><div class="study-entry-actions">'+
    (route?link(route,label,true):btn(action,label,{primary:true}))+'</div></section>';
}
function studyEntryHome(){
  return '<div class="stack study-entry-home">'+(previewAtlas?'<p class="ax-caption">Atlas · Preview</p>':'')+cityEntry()+'<div class="actions">'+link('atlas','Abrir cidade')+
    link('baralhos','Biblioteca')+link('estatisticas','Estatísticas')+link('ajustes','Ajustes e dados')+'</div></div>';
}
function atlasCity(){
  const catalog=StudyCatalog.project(data);
  // As bases dos edifícios acompanham as plataformas nas duas artes do mapa.
  const positions=[[9,51,50,28],[35,50,28,47],[65,50,72,47],[91,51,50,75]];
  const ordered=StudyCatalog.methods;
  const nodes=ordered.map((m,i)=>'<a class="study-destination" href="#estudos/'+m.id+'" style="--study-x:'+positions[i][0]+'%;--study-y:'+positions[i][1]+'%;--study-mx:'+positions[i][2]+'%;--study-my:'+positions[i][3]+'%">'+
    '<img src="./atlas/landmark-'+m.art+'.webp" alt=""><span><strong>'+e(m.name)+'</strong><small>'+catalog.counts[m.id]+(catalog.counts[m.id]===1?' material':' materiais')+'</small></span></a>').join('');
  return atlasShell('<div class="city-layout">'+cityEntry()+
    '<section class="study-city" aria-label="Destinos de estudo" style="--study-city-art:url('+atlasDesktop('vale')+');--study-city-mobile:url('+atlasAsset('vale')+')">'+
    '<div class="study-destinations">'+nodes+'</div></section>'+
    '<div class="city-summary"><a class="study-resources" href="#rpg-hub">Recursos do RPG</a></div></div>','Mapa');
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
