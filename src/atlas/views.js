function worldEquipment(equipped,pack){
  const entries=Object.entries(equipped??{}).filter(([slot,id])=>Economy.catalog.some(i=>i.id===id&&i.slot===slot));
  if(!entries.length)return '';
  return '<span class="world-equipment" aria-label="Equipamento equipado">'+entries.map(([slot,id])=>{
    const i=Economy.catalog.findIndex(x=>x.id===id),item=Economy.catalog[i],path='items/'+Math.floor(i/12)+'-'+i%12+'.webp';
    const available=pack!=='aurora'&&typeof ATLAS_WORLD_ART!=='undefined'&&ATLAS_WORLD_ART[pack]?.[path];
    return '<span class="world-slot world-slot-'+slot+'" title="'+e(item.name)+'">'+
      (available?'<img src="./universes/'+pack+'/'+path+'" alt="'+e(item.name)+'">':'<span>'+e(item.name)+'</span>')+'</span>';
  }).join('')+'</span>';
}
function worldArt(name,pose='guard',kind='map',packId=Worlds.preferences(data.atlas).universeId){
  if(!data?.atlas||!data.atlas.rpg)return null;
  const world=packId;
  if(world==='aurora')return null;
  const base='./universes/'+world+'/';
  const hero=name.match(/^(rota|lume|dorso|vertice|guara|bento|nara)-([1-4])$/);
  const available=path=>typeof ATLAS_WORLD_ART!=='undefined'&&!!ATLAS_WORLD_ART[world]?.[path];
  if(hero){
    const combat=page()[0]==='estudo'?data.active?.combat:null;
    const asset=combat?.universeId===world&&combat.hero===hero[1]?combat.heroAsset:
      combat?.universeId===world&&combat.ally===hero[1]?combat.allyAsset:Worlds.hero(data.atlas,hero[1]).asset;
    for(const path of ['heroes/'+asset+'/form-'+hero[2]+'-'+pose+'.webp',
      'heroes/'+asset+'/form-'+hero[2]+'-guard.webp','heroes/'+asset+'/form-1-guard.webp'])
      if(available(path))return base+path;
    return null;
  }
  const mapPath=path=>available(path)?base+path+'?v='+ATLAS_WORLD_ART[world][path].sha256:null;
  if(name==='vale')return mapPath('maps/'+(kind==='arena'?'scene-0-arena':'world')+'.webp')??mapPath('maps/world.webp');
  const terrain=name.match(/^terrain-([1-6])$/);
  if(terrain)return mapPath('maps/scene-'+(Number(terrain[1])-1)+'-'+kind+'.webp')??mapPath('maps/world.webp');
  const guardian=name.match(/^guardian-([1-6])$/);
  if(guardian)return base+'enemies/enemy-'+(Number(guardian[1])-1)+'-'+pose+'.webp';
  if(name==='balanco')return base+'enemies/boss-'+pose+'.webp';
  return null;
}
const atlasAsset=name=>worldArt(name)??'./atlas/'+name+'.webp';
const atlasDesktop=name=>worldArt(name)??'./desktop/'+name+'.webp';
function atlasMobileMap(scene){
  const pack=Worlds.preferences(data.atlas).universeId;
  if(pack==='aurora')return null;
  const match=scene.match(/^terrain-([1-6])$/);
  const path=scene==='vale'?'maps/world-mobile.webp':
    match?'maps/scene-'+(Number(match[1])-1)+'-map-mobile.webp':null;
  const entry=path&&typeof ATLAS_WORLD_ART!=='undefined'&&ATLAS_WORLD_ART[pack]?.[path];
  return entry?'./universes/'+pack+'/'+path+'?v='+entry.sha256:null;
}
const atlasGlyphs={
  map:'M2 6l6-3 8 3 6-3v15l-6 3-8-3-6 3Z M8 3v15 M16 6v15',
  book:'M3 5c4-2 6-1 9 2 3-3 5-4 9-2v13c-5-1-7 0-9 2-2-2-4-3-9-2Z M12 7v13',
  boss:'M6 18 18 4l2 2-14 14-2-2Z M16 18 6 6l-2-2 0 4 10 12Z M14 16l6 6 M9 15l-6 6',
  chest:'M3 10 5 5h14l2 5v9H3Z M3 10h18 M10 10v5h4v-5',
  loop:'M21 9a9 9 0 1 0-2 10 M21 3v6h-6',
  star:'M12 2 15 9l7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
  lock:'M6 10V8a6 6 0 0 1 12 0v2 M4 10h16v11H4Z M12 14v3',
  home:'M3 11 12 3l9 8v10H3Z M9 21v-7h6v7',
  face:'M3 4l6 3h6l6-3-1 11-8 6-8-6Z M8 12h1 M15 12h1',
  gear:'M6 7h12 M4 12h16 M8 17h8 M9 5v4 M15 10v4 M11 15v4',
  arrow:'M14 5 7 12l7 7 M7 12h13',
};
const atlasIcon=name=>'<svg class="ax-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="'+atlasGlyphs[name]+'"/></svg>';
const atlasButton=(key,label,value='',cls='')=>'<button type="button" class="ax-button '+cls+'" data-act="atlas-'+key+'" data-value="'+e(value)+'">'+e(label)+'</button>';
const atlasLink=(route,label,cls='')=>'<a class="ax-button '+cls+'" href="#'+e(appRoute(route,true))+'">'+e(label)+'</a>';
function atlasImg(name,cls='',alt=''){
  const fusion=worldFusion(name);
  if(fusion&&Worlds.preferences(data.atlas).universeId!=='aurora'){
    return '<span class="world-pair '+e(cls)+'" role="img" aria-label="'+e(alt||fusion.name)+'">'+(fusion.displayHeroes??fusion.heroes).map(id=>
      '<img src="'+atlasAsset(id+'-'+(Atlas.reached(data.atlas,id)+1))+'" alt="" draggable="false">').join('')+'</span>';
  }
  return '<img class="'+cls+'" src="'+atlasAsset(name)+'" alt="'+e(alt)+'" draggable="false">';
}
const rotaImg=(stage,cls='',alt='')=>atlasImg('rota-'+(stage+1),cls,alt);
const atlasStageForm=()=>Atlas.actor(data.atlas)?Atlas.settingsForm(data.atlas):0;
const atlasFighter=(cls='',alt='',fusionId=null)=>atlasImg(
  Saga.fusion(fusionId)?.id??(Atlas.actor(data.atlas)??'rota')+'-'+(atlasStageForm()+1),cls,alt);

const atlasProgress=(x,n,label)=>'<progress class="ax-progress" max="'+Math.max(n,1)+'" value="'+x+'" aria-label="'+e(label)+'"></progress>';
const atlasNav=active=>'<nav class="ax-nav" aria-label="Atlas">'+
  [['atlas','Mapa','map'],['estudos','Estudos','book'],['personagens/rota',Worlds.preferences(data.atlas).universeId==='aurora'?'Rota':'Personagens','face'],['conquistas','Conquistas','star'],['ajustes','Ajustes','gear']]
  .map(([url,label,glyph])=>'<a href="#'+appRoute(url,true)+'"'+((active===url||active==='baralhos'&&url==='estudos')?' aria-current="page"':'')+'>'+atlasIcon(glyph)+'<span>'+label+'</span></a>').join('')+'</nav>';
const atlasTop=(name,back='inicio')=>'<header class="ax-top"><a class="ax-icon-link" href="#'+(back==='inicio'?back:appRoute(back,true))+'" aria-label="'+(back==='inicio'?'Sair do Atlas':'Voltar')+'">'+atlasIcon('arrow')+'</a>'+
  '<div><span class="ax-caption">'+(testProfile?'ATLAS · SIMULAÇÃO':e(Worlds.pack(data.atlas).name))+'</span><strong>'+e(name)+'</strong></div>'+
  '<a class="ax-level" href="#nivel" aria-label="Nível '+Atlas.levelFor(data.atlas)+'">'+atlasIcon('star')+'<b>'+Atlas.levelFor(data.atlas)+'</b></a></header>';
const atlasShell=(inside,name,active='atlas',back='inicio')=>'<div class="ax-shell" data-screen="'+e(page()[0])+'">'+atlasTop(name,back)+inside+atlasNav(active)+'</div>';
const atlasScene=(content,cls='',scene='vale',mobileMap=null)=>'<section class="ax-scene '+cls+'" style="--ax-landscape:url('+atlasAsset(scene)+');--ax-desktop-scape:url('+atlasDesktop(scene)+')'+
  (mobileMap?';--ax-mobile-scape:url('+mobileMap+')':'')+'"><div class="ax-backdrop" aria-hidden="true"></div><div class="ax-mist" aria-hidden="true"></div>'+content+'</section>';

function atlasGoalRing(a) {
  const target=Worlds.preferences(a).goalCards,goal=Math.min(target,a.daily[Atlas.currentDay(a)]?.answers??0);
  return '<div class="ax-daily-goal'+(goal===target?' complete':'')+'"><span class="ax-daily-ring" style="--goal:'+goal*100/target+'%" aria-hidden="true"></span>'+
    '<span>Hoje: <b>'+goal+'/'+target+'</b></span></div>';
}
function atlasGuardLabel(t) {
  if(!t.size)return 'Importe um baralho';
  if(t.objectives<8)return 'Faltam '+countText(8-t.objectives,'cartão objetivo','cartões objetivos')+' no território';
  return 'Abre em '+countText(Atlas.guardMissing(t));
}
const atlasSealHint=a=>{
  const left=Atlas.sealsLeft(a);
  return (left===1?'Falta 1 selo':'Faltam '+left+' selos');
};
function atlasDecode(value) {
  try{return decodeURIComponent(value);}catch{return '';}
}
const atlasMapRoute=key=>key==='vale'?'atlas':'mapa/'+encodeURIComponent(key);
const atlasTerritoryRoute=(key,part='')=>'territorio/'+(key==='vale'?'vale'+(part?'-'+part:''):encodeURIComponent(key)+(part?'|'+part:''));
const atlasBossRoute=key=>key==='vale'?'desafio':'desafio/t-'+encodeURIComponent(key);
const atlasRegion=key=>Saga.territories(data).find(t=>t.key===key)??{key:'vale',name:'Contabilidade Pública'};
const atlasTrailmaps={
  castle:[50,12],guardian:[73,28],mural:[23,38],portal:[74,52],observatory:[22,61],vault:[71,77],lodge:[42,88],
};
const atlasPath=[[34,90],[46,76],[38,65],[54,55],[37,43],[56,30],[53,16]];
function atlasWalker(coverage,layout=null) {
  const path=layout?.path??atlasPath;
  const position=Math.max(0,Math.min(100,coverage))/100*(path.length-1);
  const edge=Math.min(Math.floor(position),path.length-2);
  const [x,y]=path[edge];
  const [nextX,nextY]=path[edge+1];
  const mix=position-edge;
  const before=main.querySelector?.('.ax-walker');
  const fromX=before?.style.getPropertyValue('--walker-x')||x+'%';
  const fromY=before?.style.getPropertyValue('--walker-y')||y+'%';
  const desktopPath=layout?.path??[[10,55],[23,58],[36,54],[50,52],[63,55],[76,53],[89,51]];
  const [dx,dy]=desktopPath[edge], [nx,ny]=desktopPath[edge+1];
  const deskX=dx+(nx-dx)*mix, deskY=dy+(ny-dy)*mix;
    const mobilePath=layout?Worlds.mobileMapLayout.path:path;
    const [mx,my]=mobilePath[edge], [mnx,mny]=mobilePath[edge+1];
    const mobileX=mx+(mnx-mx)*mix, mobileY=my+(mny-my)*mix;
    const mobileFromX=before?.style.getPropertyValue('--mobile-walker-x')||mobileX+'%';
    const mobileFromY=before?.style.getPropertyValue('--mobile-walker-y')||mobileY+'%';
  const style='--walker-x:'+(x+(nextX-x)*mix)+'%;--walker-y:'+(y+(nextY-y)*mix)+'%;--from-x:'+fromX+';--from-y:'+fromY+
      ';--desk-x:'+deskX+'%;--desk-y:'+deskY+'%;--mobile-walker-x:'+mobileX+'%;--mobile-walker-y:'+mobileY+
      '%;--mobile-from-x:'+mobileFromX+';--mobile-from-y:'+mobileFromY;
  return '<div class="ax-walker" style="'+style+'" aria-hidden="true">'+atlasFighter('ax-map-fox')+'</div>';
}
function atlasMap(detail=false,requested='vale') {
  const a=data.atlas;
  const region=atlasRegion(requested);
  const key=region.key, valley=key==='vale';
  const art=Saga.terrain(key);
  const t=Atlas.territory(a,data,Date.now(),key);
  const has=t.size>0;
  const active=data.active&&(valley||[data.active.deckId,...(data.active.sources??[])].some(id=>Atlas.territoryKey(entry(id))===key));
  const live=ValeBoss.live(a);
  const run=(live?.territory??'vale')===key?live:null;
  const gate=ValeBoss.obstacle(a,data,Date.now(),key);
  const guard=run?'Retomar desafio':a.claimed['boss:'+key]?'Guardião vencido':gate.reason||'Desafio disponível';
  const chest=a.claimed['chest:'+key];
  const exam=Saga.examStatus(data);
  const world=Worlds.preferences(a).universeId,modern=world!=='aurora';
  const chestName=modern?'Recompensas':valley?'Baú do Vale':'Baú do território';
  const mapRoute=atlasMapRoute(key), territory=atlasTerritoryRoute(key);
  const central=world==='operacao'?'Distrito central':world==='fiscal'?'Jurisdição central':'Vale da Aurora';
  const name=valley?central:region.name;
  const subject=valley?'Contabilidade Pública':region.name;
  const mainAction=active?atlasLink('estudo','Continuar treino','ax-main'):atlasLink(territory,has?'Explorar território':'Abrir território','ax-main');
  const list=[['vale',central],...Saga.territories(data).filter(item=>item.key!=='vale').map(item=>[item.key,item.name])];
  const metrics='<div class="ax-territory-metrics"><div><span>Cobertura</span><b>'+t.coverage+'%</b>'+atlasProgress(t.covered,t.size,'Cobertura')+'</div>'+
    '<div><span>Domínio</span><b>'+t.mastery+'%</b>'+atlasProgress(t.mastered,t.size,'Domínio')+'</div></div>';
  const node=(asset,label,route,note='',locked=false,bar='')=>{
    const layout=Worlds.mapLayouts[world];
    const index=['castle','guardian','mural','portal','observatory','vault','lodge'].indexOf(asset);
    const [x,y]=layout?.points[index]??atlasTrailmaps[asset];
      const [mobileX,mobileY]=Worlds.mobileMapLayout.points[index];
    return '<a href="#'+e(route)+'" data-detail-title="'+e(label)+'" data-detail-note="'+e(note||label)+'" class="ax-landmark ax-landmark-'+asset+(locked?' locked':'')+
        '" style="--map-x:'+x+'%;--map-y:'+y+'%;--mobile-map-x:'+mobileX+'%;--mobile-map-y:'+mobileY+'%">'+(modern?'<span class="world-landmark">'+atlasIcon(({castle:'home',guardian:'star',mural:'face',portal:'loop',observatory:'book',vault:'chest',lodge:'book'})[asset]??'star')+'</span>':atlasImg('landmark-'+asset))+
      '<span><strong>'+e(label)+'</strong>'+(note?'<small>'+e(note)+'</small>':'')+bar+'</span></a>';
  };
  const guardianRoute=run?'desafio/'+run.id:atlasBossRoute(key);
  const panel=detail?
    '<section class="ax-territory" aria-labelledby="ax-territory-title"><a class="ax-icon-link ax-close" href="#'+e(mapRoute)+'" aria-label="Fechar território">×</a>'+
    '<div class="ax-grabber"></div><p class="ax-caption">'+e(valley?central.toUpperCase():'TERRITÓRIO DE ESTUDO')+'</p><h1 id="ax-territory-title">'+e(subject)+'</h1>'+
    (has?metrics:'<p>Importe um baralho para abrir a trilha.</p>')+
    (has?'<div class="ax-encounters"><a href="#'+e(atlasTerritoryRoute(key,'decks'))+'">'+atlasIcon('book')+'<span><b>Baralhos</b><small>'+countText(t.size)+'</small></span></a>'+
    '<a href="#'+e(atlasTerritoryRoute(key,'review'))+'">'+atlasIcon('loop')+'<span><b>Revisão</b><small>'+t.due.length+' pendentes</small></span></a>'+
    '<a href="#'+e(guardianRoute)+'">'+atlasIcon('boss')+'<span><b>Guardião</b><small>'+e(guard)+'</small></span></a>'+
    '<a href="#'+e(atlasTerritoryRoute(key,'chest'))+'">'+atlasIcon(chest?'chest':'lock')+'<span><b>'+chestName+'</b><small>'+
    (chest?.opened?'Aberto':chest?'Disponível':'Requer domínio')+'</small></span></a></div>'+
    (active?mainAction:atlasLink(atlasTerritoryRoute(key,'decks'),'Escolher baralho','ax-main')):
    atlasButton('example','Experimentar Contabilidade Pública','','ax-main')+atlasLink('baralhos','Importar baralho','ax-sub'))+'</section>':'';
  const layout=Worlds.mapLayouts[world];
  const trailPath=layout?'M'+layout.path.map(p=>p.join(' ')).join(' L'):'M34 90 Q52 81 46 76 T38 65 Q41 58 54 55 Q62 51 37 43 Q33 36 56 30 T53 16';
    const mobileMap=modern?atlasMobileMap(art.scene):null;
    const trail='<div class="ax-trail ax-trail-world'+(mobileMap?' ax-trail-portrait':'')+'">'+
    '<svg class="ax-trail-line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="'+trailPath+'"/></svg>'+
    node('castle','Chefão da prova','chefao',exam?examPercent(exam.life)+' de vida':'Cadastrar prova',false,
      exam?atlasProgress(exam.life,100,'Vida do chefão da prova'):'')+
    node('guardian',modern?'Desafio do setor':art.guardian,guardianRoute,guard,!t.open)+
    node('mural','Procurados',valley?'procurados':'procurados/'+encodeURIComponent(key))+node('portal',modern?Worlds.pack(a).terms.fusion:'Fusões','fusoes')+
    node('observatory','Revisar',atlasTerritoryRoute(key,'review'),t.due.length?t.due.length+' pendentes':'')+
    node('vault',chestName,atlasTerritoryRoute(key,'chest'),chest?.opened?'Aberto':chest?'Disponível':'Requer domínio',!chest)+
    node('lodge','Estudos',valley?'estudos':'estudos/'+encodeURIComponent(key),countText(t.size))+atlasWalker(t.coverage,layout)+'</div>';
  const body='<div class="ax-map-lead"><div class="ax-map-tools"><label for="atlas-territory-select" class="sr-only">Selecionar território</label>'+
    '<select id="atlas-territory-select" class="field">'+options(list,key)+'</select>'+atlasGoalRing(a)+'</div><h1>'+e(name)+'</h1>'+
    '<p>'+e(has?(t.dominated?'Território dominado':t.coverage+'% de cobertura · '+t.mastery+'% de domínio'):'Importe um baralho para começar')+'</p></div>'+trail+
    (detail?'':'<div class="ax-map-foot">'+mainAction+(modern?atlasLink('rpg-hub','Central do RPG','ax-sub'):'')+'<small>'+atlasSealHint(a)+' para o próximo baú de cosmético.</small></div>');
    const map=atlasScene(body,'ax-map ax-map-world',art.scene,mobileMap);
  const next=Atlas.missing(a);
  const wanted=Saga.wanted(data);
  const desktop='<aside class="ax-desktop-panel"><p class="ax-caption">Território</p><h1>'+e(subject)+'</h1>'+metrics+
    atlasGoalRing(a)+'<div><h2>Próxima evolução</h2><p>'+e(next.main)+'</p>'+(next.side?'<small>'+e(next.side)+'</small>':'')+'</div>'+
    '<div><h2>Procurados</h2><p>'+wanted.length+' ativos</p>'+atlasLink('procurados','Ver procurados','ax-sub')+'</div>'+
    '<div class="ax-context" aria-live="polite"><h2>Estruturas</h2><p>Selecione uma estrutura no mapa para ver os detalhes.</p></div>'+
    (active?mainAction:atlasLink(territory,'Explorar território','ax-main'))+'</aside>';
  return atlasShell('<div class="ax-map-layout'+(detail?' ax-open':'')+'">'+map+panel+desktop+'</div>','Mapa','atlas',detail?mapRoute:'inicio');
}
function atlasTerritory(id) {
  const [encoded,part]=id.startsWith('vale-')?['vale',id.slice(5)]:id.split('|');
  const region=atlasRegion(atlasDecode(encoded));
  const key=region.key;
  if(!['decks','review','chest'].includes(part))return atlasMap(true,key);
  const a=data.atlas;
  const t=Atlas.territory(a,data,Date.now(),key);
  const rows=data.decks.filter(row=>Atlas.territoryKey(row)===key);
  const name=key==='vale'?'Vale da Aurora':region.name;
  const home=atlasTerritoryRoute(key);
  if(part==='chest'){
    const chest=a.claimed['chest:'+key];
    const prize=key==='vale'?'Moldura de Bronze conquistada.':'Brasão do território conquistado.';
    const note=chest?.opened?prize:chest?'O território está dominado. Sua recompensa está no baú.':
      'Alcance 90% de cobertura e 80% de domínio para abrir o baú.';
    const body='<div class="ax-vault">'+atlasImg('landmark-vault','ax-vault-art')+'<h1>Baú do território</h1><p>'+e(note)+'</p>'+
      (chest&&!chest.opened?atlasButton('chest','Abrir baú',key,'ax-main'):atlasLink(home,'Voltar ao território','ax-main'))+'</div>';
    return atlasShell(atlasScene(body,'ax-small-scene',Saga.terrain(key).scene),'Baú do território','atlas',home);
  }
  const reviewing=part==='review';
  const list=rows.map(r=>{
    const deckId=r.deck.deckId;
    const due=t.due.filter(q=>q.deckId===deckId).length;
    if(reviewing&&!due)return '';
    return '<article class="ax-row">'+atlasIcon(reviewing?'loop':'book')+'<div><strong>'+e(title(r))+'</strong><small>'+
      (reviewing?due+' pendentes':e(countText(r.deck.cards.length)))+'</small></div>'+
      atlasButton(reviewing?'review':'study',reviewing?'Revisar':'Iniciar',deckId,'ax-main')+'</article>';
  }).join('');
  return atlasShell(atlasMenuHeading(reviewing?'Revisão':'Baralhos',name,'',Saga.terrain(key).scene)+
    '<div class="ax-screen ax-territory-list">'+
    (list||'<p class="ax-empty">'+(reviewing?'A fila está em dia.':'O território ainda está sem baralhos.')+'</p>')+
    '<div class="actions">'+(reviewing?'':atlasButton('import','Importar baralho',atlasTerritoryRoute(key,'decks'),'ax-sub')+
      atlasLink('baralhos','Todos os baralhos','ax-sub'))+'</div></div>',name,'atlas',home);
}
function atlasNext() {
  const {main,side}=Atlas.missing(data.atlas);
  return '<aside class="ax-next">'+atlasIcon('star')+'<div><h2>Próximo desbloqueio</h2><b>'+e(main)+'</b>'+
    (side?'<small>'+e(side)+'</small>':'')+'<small>'+atlasSealHint(data.atlas)+' para o próximo baú.</small></div>'+atlasLink('personagens/rota','Ver Rota','ax-sub')+'</aside>';
}
function atlasBossView(id){
  const a=data.atlas;
  const requested=id.startsWith('t-')?atlasDecode(id.slice(2)):'vale';
  const run=id?a.runs[id]:ValeBoss.live(a);
  const key=run?.territory??atlasRegion(requested).key;
  const art=Saga.terrain(key);
  const home=atlasTerritoryRoute(key);
  const gate=ValeBoss.obstacle(a,data,Date.now(),key);
  const current=ValeBoss.live(a);
  if(!run || run.status!=='in-progress'){
    if(run)return atlasBossResult(run);
    return atlasShell(atlasScene('<div class="ax-boss-intro">'+atlasImg(art.art,'ax-guardian',art.guardian)+
      '<div class="ax-boss-copy"><span class="ax-caption">GUARDIÃO DO TERRITÓRIO</span><h1>'+e(art.guardian)+'</h1><p>'+
      e(gate.reason||'8 perguntas, 3 corações. Acerte pelo menos 6 para vencer.')+'</p>'+
      (current?atlasLink('desafio/'+current.id,'Retomar desafio em andamento','ax-main'):
      gate.reason?atlasLink(atlasTerritoryRoute(key,'decks'),'Treinar cartões objetivos','ax-main'):atlasButton('boss-start','Enfrentar guardião',key,'ax-main'))+
      '</div></div>','ax-boss-stage',art.scene),'Desafio','atlas',home);
  }
  const item=run.questions[run.cursor];
  const response=run.responses[run.cursor];
  const result=response?'<div class="ax-feedback '+(response.outcome==='hit'?'right':'wrong')+'"><strong>'+
    (response.outcome==='hit'?'Resposta correta':'Resposta incorreta')+'</strong><div class="answer">'+answer(item.card)+'</div><small>'+e(item.card.source)+'</small></div>':'';
  const recall=item.card.correct===null;
  const buttons=recall?(run.revealed===run.cursor&&!response?'<div class="answer">'+answer(item.card)+'</div>'+
    atlasButton('boss-answer','Lembrei','true','ax-sub')+atlasButton('boss-answer','Precisei ver','false','ax-sub'):''):item.options.map((option,i)=>{
    const status=response?(option===item.card.correct?' right':option===response.choice?' wrong':''):'';
    return '<button class="ax-option'+status+'" type="button" data-act="atlas-boss-answer" data-value="'+option+'"'+(response?' disabled':'')+
      '><i>'+(i+1)+'</i><span>'+e(item.card.options[option])+(status?'<small>'+(status===' right'?'Correta':'Incorreta')+'</small>':'')+'</span></button>';
  }).join('');
  return atlasShell('<div class="ax-duel">'+atlasScene('<div class="ax-duel-hud"><div><b>Corações</b><span aria-label="'+run.hearts+' de 3">'+
    '♥'.repeat(run.hearts)+'<i>'+'♥'.repeat(3-run.hearts)+'</i></span></div><div><b>'+e(art.guardian)+'</b>'+atlasProgress(run.hp,run.maxHp??6,'Vida do guardião')+
    '<small>'+run.hp+'/'+(run.maxHp??6)+'</small></div></div><div class="ax-combatants '+(response?(response.outcome==='hit'?'ax-strike':'ax-stagger'):'')+'">'+
    atlasFighter('ax-duel-rota',Atlas.character(Atlas.actor(a)).name)+atlasImg(art.art,'ax-guardian',art.guardian)+
    '</div>','ax-duel-stage',art.scene)+'<article class="ax-duel-card" aria-labelledby="ax-prompt"><div class="ax-duel-reading"><span class="ax-caption">PERGUNTA '+
    (run.cursor+1)+' / '+run.questions.length+'</span><h1 id="ax-prompt" tabindex="-1">'+e(item.card.prompt)+'</h1><div class="ax-options">'+buttons+'</div>'+result+'</div>'+
    '<footer>'+(response?atlasButton('boss-next',run.hearts===0||run.cursor+1===run.questions.length?'Ver resultado':'Próxima','','ax-main'):
      recall?(run.revealed===run.cursor?'':atlasButton('boss-reveal','Revelar resposta','','ax-sub')):atlasButton('boss-answer','Revelar sem responder','null','ax-sub'))+atlasButton('boss-abandon','Abandonar','','ax-sub')+'</footer></article></div>',
    'Desafio','atlas',home);
}
function atlasBossResult(run){
  const key=run.territory??'vale', art=Saga.terrain(key), home=atlasTerritoryRoute(key);
  const won=run.status==='won';
  const hits=run.responses.filter(r=>r.outcome==='hit').length;
  const errors=new Set(run.responses.filter(r=>r.outcome!=='hit').map(r=>r.deckId+'/'+r.cardId));
  return atlasShell(atlasScene('<div class="ax-result-art">'+atlasImg(art.art,'ax-guardian',art.guardian)+'</div>'+
    '<div class="ax-boss-copy"><span class="ax-caption">'+(won?'VITÓRIA':'DESAFIO DO TERRITÓRIO')+'</span><h1>'+(won?'Desafio concluído':'O guardião aguarda')+
    '</h1><div class="ax-territory-metrics"><div><b>'+hits+'/8</b><span>Acertos</span></div><div><b>'+run.hearts+
    '/3</b><span>Corações</span></div></div>'+
    (won?'<p>Brasão de '+e(art.guardian)+' conquistado. A primeira vitória concede 3 selos.</p>':'<p>Treine até 2 cartões errados ou retente no próximo dia.</p>')+
    (errors.size?atlasButton('boss-review','Treinar os erros',run.id,'ax-main'):'')+atlasLink(home,'Voltar ao território','ax-sub')+
    '</div>','ax-boss-stage',art.scene)+atlasNext(),'Resultado do desafio','atlas',home);
}
function atlasCharacters(id) {
  if(Worlds.preferences(data.atlas).universeId!=='aurora')return worldCharacters(id);
  const a=data.atlas,hero=Atlas.character(id);
  const selected=Atlas.actor(a)===hero.id;
  const fig=selected?Atlas.settingsForm(a):Atlas.reached(a,hero.id);
  const owned=Atlas.owns(a,hero.id);
  const roster='<div class="saga-roster" aria-label="Elenco">'+Atlas.roster.map(item=>{
    const ready=Atlas.owns(a,item.id);
    return '<a class="ax-hero-choice'+(ready?'':' locked')+'" href="#personagens/'+item.id+'"'+
      (item.id===hero.id?' aria-current="page"':'')+'>'+atlasImg(item.id+'-1')+'<strong>'+e(item.name)+'</strong>'+
      (ready?'<small>'+(Atlas.actor(a)===item.id?'Equipado':'Disponível')+'</small>':
      '<small>'+atlasIcon('lock')+e(Atlas.dayLabel(item.days))+' ou mérito '+Atlas.meritScore(a)+'/'+Atlas.meritTargets[Atlas.roster.indexOf(item)]+'</small>')+'</a>';
  }).join('')+'</div>';
  const forms=hero.names.map((name,i)=>{
    const open=owned&&i<=Atlas.reached(a,hero.id);
    const need=i===0?hero.days:Atlas.thresholds[i];
    const amount=Math.min(i===0?a.validDays:Math.max(Atlas.actorHits(a,hero.id),Atlas.meritScore(a,hero.id)),need);
    const unlockedLabel=selected&&i===fig?'Equipada':'Equipar';
    return '<article class="'+(open?'unlocked':'locked')+'"><div class="ax-form-art">'+atlasImg(hero.id+'-'+(i+1),'',open?hero.name+', '+name:'')+
      (open?'':'<span class="ax-form-lock" aria-label="Bloqueada">'+atlasIcon('lock')+'</span>')+'</div><strong>'+e(name)+'</strong><small>'+
      (open?'Conquistada':amount+'/'+need+(i===0?' dias de estudo':' acertos ou mérito'))+'</small>'+
      (open?atlasButton('equip-hero',unlockedLabel,hero.id+':'+i,'ax-sub'):atlasProgress(amount,need,'Progresso para '+name))+'</article>';
  }).join('');
  return atlasShell(atlasScene('<div class="ax-character-hero'+(owned?'':' locked')+'">'+atlasImg(hero.id+'-'+(fig+1),'',owned?hero.name:'')+
    '<div><span class="ax-caption">'+(owned?'ELENCO DO ATLAS':'PERSONAGEM BLOQUEADO')+'</span><h1>'+e(hero.name)+'</h1><p>'+
    e(owned?hero.attack:Atlas.dayLabel(hero.days))+'</p></div></div>','ax-profile')+
    '<section class="ax-screen">'+roster+'<h2>Formas</h2><div class="ax-form-grid">'+forms+'</div>'+
    atlasCosmetics(a)+atlasLink('colecao','Formas da Arena','ax-sub')+'</section>','Personagens','personagens/rota','atlas');
}
function atlasCosmetics(a) {
  const earned=Object.keys(a.claimed).filter(id=>id.startsWith('cosmetic:')).map(id=>Atlas.cosmetic(Number(id.slice(9))));
  const types={aura:'Aura',pose:'Pose',scene:'Cenário'};
  const items=earned.map(item=>{
    const on=a.cosmetics?.[item.type]===item.index;
    return '<article class="ax-cosmetic" style="--accent:hsl('+item.hue+' 82% 64%)">'+atlasIcon(item.type==='scene'?'map':item.type==='pose'?'face':'star')+
      '<div><strong>'+e(item.name)+'</strong><small>'+types[item.type]+' · '+item.index*5+' selos</small></div>'+
      atlasButton('equip-cosmetic',on?'Remover':'Equipar',item.type+':'+(on?0:item.index),'ax-sub')+'</article>';
  }).join('');
  return '<section class="ax-cosmetics"><h2>Galeria de selos</h2><p>'+Atlas.sealCount(a)+' selos acumulados · '+atlasSealHint(a)+
    ' para o próximo baú.</p>'+(items||'<p>O primeiro baú libera a Aura Boreal com 5 selos.</p>')+'</section>';
}
function atlasAchievements(){
  const a=data.atlas;
  const seals=Atlas.sealCount(a);
  const progress=Atlas.achievementProgress(a,data);
  const revealed=progress.filter(row=>row.done).length;
  const rows=progress.map(({id,name,seals,rule,done,current,total})=>
    '<article class="ax-row'+(done?' earned':'')+'"><img width="42" height="42" src="./atlas/ach-'+id.toLowerCase()+'.svg" alt=""><div><strong>'+
    e(!done&&id==='S01'?'Conquista secreta':name)+'</strong><small>'+e(done?'Conquistada':rule)+'</small>'+
    atlasProgress(current,total,name)+ '</div><span class="ax-reward">'+current+'/'+total+'<small>'+seals+
    (seals===1?' selo':' selos')+'</small></span></article>').join('');
  return atlasShell('<section class="ax-screen"><p class="ax-caption">'+revealed+'/'+progress.length+' CONQUISTAS · '+seals+' SELOS</p><h1>Conquistas do Atlas</h1>'+
    '<div class="ax-rewards">'+rows+'</div></section>','Conquistas','conquistas','atlas');
}
function atlasLevel(){
  const xp=data.atlas.xp,n=Atlas.levelFor(data.atlas);
  const next=14*n*n+36*n;
  return atlasShell(atlasScene('<div class="ax-vault">'+atlasIcon('star')+'<span class="ax-caption">PROGRESSO DO ATLAS</span><h1>Nível '+n+'</h1>'+
    '<p>'+xp+' XP acumulados</p>'+(n<50?atlasProgress(xp,next,'XP para o próximo nível')+'<p>'+Math.max(0,next-xp)+' XP até o nível '+(n+1)+'</p>':'')+
    atlasLink('atlas','Voltar ao mapa','ax-main')+'</div>','ax-small-scene'),'Progresso','atlas','atlas');
}

const duelPoses=['guard','punch','kick','special','hit','win'];
const enemyPoses=['guard','attack','hit','laugh','fall'];
function atlasEnemyName(id,pack){
  const name=({sentinela:'Sentinela',regenerador:'Regenerador',blindado:'Blindado',ilusionista:'Ilusionista',
    revivente:'Revivente',guardiao:'Guardião',campeao:'Campeão'})[id]??'Oponente';
  return pack&&pack!=='aurora'?name+' · '+(Worlds.packs[pack]?.name??''):name;
}
const poseList=()=>typeof ATLAS_POSES==='undefined'?[]:ATLAS_POSES;
const neutralSprite='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><g fill="#858398" stroke="#c4bed0" stroke-width="8"><circle cx="256" cy="139" r="62"/><path d="M151 480v-94l-38 31-27-34 68-115q16-37 63-40h78q47 3 63 40l68 115-27 34-38-31v94h-57l-20-107h-56l-20 107z"/></g></svg>');
function atlasCurrentCombat(){
  const [view,id]=page();
  if(view==='estudo')return data.active?.combat??null;
  if(view==='atividade-sessao'){
    const s=data.activities?.sessions?.[id];
    return (s&&s.battleLast?.questionId===s.order[s.cursor]?s.battleLast.combat:null)??s?.battleSession?.combat??null;
  }
  return null;
}
function atlasSpriteContext(){
  const combat=atlasCurrentCombat();
  return {pack:combat?.universeId??Worlds.preferences(data.atlas).universeId,combat};
}
function atlasPoseCandidates(id,pose,context=atlasSpriteContext()){
  const {pack,combat}=context,hero=id?.match(/^(rota|lume|dorso|vertice|guara|bento|nara)-([1-4])$/);
  const paths=[];
  if(pack!=='aurora'){
    const manifest=typeof ATLAS_WORLD_ART!=='undefined'?ATLAS_WORLD_ART[pack]:null;
    const add=path=>{if(manifest?.[path])paths.push('./universes/'+pack+'/'+path+'?v='+manifest[path].sha256);};
    if(hero){
      const avatar=combat?.universeId===pack&&combat.hero===hero[1]?combat.heroAsset??Worlds.hero(data.atlas,hero[1],pack,combat.variants).asset:
        combat?.universeId===pack&&combat.ally===hero[1]?combat.allyAsset:
        Worlds.hero(data.atlas,hero[1],pack,combat?.variants??Worlds.preferences(data.atlas).policeAvatarVariantByCareer).asset;
      if(avatar){
        add('heroes/'+avatar+'/form-'+hero[2]+'-'+pose+'.webp');
        add('heroes/'+avatar+'/form-'+hero[2]+'-guard.webp');
        add('heroes/'+avatar+'/form-1-guard.webp');
      }
    }else{
      const index=['sentinela','regenerador','blindado','ilusionista','revivente','guardiao','campeao'].indexOf(id);
      const mapped=({punch:'attack',kick:'attack',special:'attack',win:'fall'})[pose]??pose;
      if(index>=0){add('enemies/enemy-'+index+'-'+mapped+'.webp');add('enemies/enemy-'+index+'-guard.webp');}
      if(id==='balanco'){add('enemies/boss-'+pose+'.webp');add('enemies/boss-guard.webp');}
      const guardian=id?.match(/^guardian-([1-6])$/);
      if(guardian){add('enemies/enemy-'+(Number(guardian[1])-1)+'-'+mapped+'.webp');add('enemies/enemy-'+(Number(guardian[1])-1)+'-guard.webp');}
    }
  }else{
    for(const p of [pose,'guard']){
      const key=id+'-'+p;
      if(poseList().includes(key))paths.push('./poses/'+key+'.webp');
    }
    if(!paths.length&&id==='rota-1')paths.push('./atlas/rota-fight-'+({special:'punch'}[pose]??pose)+'.webp');
    if(!paths.length&&id==='sentinel')paths.push('./atlas/sentinel-fight-'+pose+'.webp');
  }
  return [...new Set(paths)];
}
function atlasPoseSrc(id,pose,context){return atlasPoseCandidates(id,pose,context)[0]??null;}
function atlasSpriteAttrs(id,pose,context=atlasSpriteContext()){
  const paths=atlasPoseCandidates(id,pose,context);
  return 'src="'+e(paths[0]??neutralSprite)+'" data-sprite-paths="'+e(JSON.stringify(paths))+
    '" data-sprite-index="0"'+(!paths.length?' data-sprite-neutral="true" title="Arte indisponível"':'');
}
function atlasSpriteFailure(img){
  if(!img.matches('img[data-sprite-paths]'))return;
  let paths;try{paths=JSON.parse(img.dataset.spritePaths);}catch{return;}
  const index=Number(img.dataset.spriteIndex??0)+1;
  if(index<paths.length){img.dataset.spriteIndex=String(index);img.src=paths[index];return;}
  if(img.dataset.spriteNeutral)return;
  img.dataset.spriteNeutral='true';img.title='Arte indisponível';img.src=neutralSprite;
  const scene=img.closest('.ax-arena');
  if(scene&&!scene.querySelector('.ax-art-warning')){
    const note=document.createElement('small');note.className='ax-art-warning';note.textContent='Arte temporariamente indisponível';scene.append(note);
  }
}
document.addEventListener?.('error',event=>{if(event.target instanceof HTMLImageElement)atlasSpriteFailure(event.target);},true);
function atlasCheckScenes(){
  const pack=atlasSpriteContext().pack;
  const fallback=pack==='aurora'?'./atlas/vale.webp':'./universes/'+pack+'/maps/world.webp';
  for(const el of main.querySelectorAll('[style*="--ax-landscape"],[style*="--ax-studyscape"],[style*="--menu-scene"]')){
      for(const key of ['--ax-landscape','--ax-desktop-scape','--ax-mobile-scape','--ax-studyscape','--menu-scene','--menu-desktop']){
        if(key==='--ax-mobile-scape'&&!matchMedia('(max-width:759px) and (orientation:portrait)').matches)continue;
      const value=el.style.getPropertyValue(key),match=value.match(/^url\(["']?(.*?)["']?\)$/);
      if(!match)continue;
      const check=new Image();check.src=match[1];
      check.decode().catch(async()=>{
        const local=new Image();local.src=fallback;
        let replacement='linear-gradient(160deg,#283744,#17232b)';
        try{await local.decode();replacement='url('+fallback+')';}catch{}
        if(el.isConnected&&el.style.getPropertyValue(key)===value)el.style.setProperty(key,replacement);
      });
    }
  }
  for(const img of main.querySelectorAll('.ax-arena img[data-sprite-neutral]'))atlasSpriteFailureNote(img);
}
function atlasSpriteFailureNote(img){
  const scene=img.closest('.ax-arena');
  if(scene&&!scene.querySelector('.ax-art-warning')){
    const note=document.createElement('small');note.className='ax-art-warning';note.textContent='Arte temporariamente indisponível';scene.append(note);
  }
}
const atlasSpriteTokens=new WeakMap();
function atlasSetSprite(img,id,pose,context){
  if(!img)return;
  const token=(atlasSpriteTokens.get(img)??0)+1;atlasSpriteTokens.set(img,token);
  const paths=atlasPoseCandidates(id,pose,context);
  (async()=>{
    for(const src of paths){
      const probe=new Image();probe.src=src;
      try{await probe.decode();if(!probe.naturalWidth)continue;}catch{
        if(img.complete&&img.naturalWidth)return;
        continue;
      }
      if(!img.isConnected||atlasSpriteTokens.get(img)!==token)return;
      img.dataset.spritePaths=JSON.stringify(paths);img.dataset.spriteIndex=String(paths.indexOf(src));
      delete img.dataset.spriteNeutral;img.removeAttribute('title');img.src=src;return;
    }
    if(!img.isConnected||atlasSpriteTokens.get(img)!==token)return;
    if(img.complete&&img.naturalWidth)return;
    img.dataset.spritePaths='[]';img.dataset.spriteIndex='0';atlasSpriteFailure(img);
  })();
}
function atlasDuelHeroId(fusionId=null) {
  const combat=atlasCurrentCombat();
  if(combat)return combat.hero+'-'+(combat.heroForm+1);
  const fusion=worldFusion(fusionId);
  if(fusion&&Worlds.preferences(data.atlas).universeId!=='aurora'){
    const id=(fusion.displayHeroes??fusion.heroes)[0];return id+'-'+(Atlas.reached(data.atlas,id)+1);
  }
  return fusion?.id??(Atlas.actor(data.atlas)??'rota')+'-'+(atlasStageForm()+1);
}
function atlasEnemyVisual(id,portrait,pose='guard') {
  const src=atlasPoseSrc(id,pose);
  if(src||atlasSpriteContext().pack!=='aurora')return '<img '+atlasSpriteAttrs(id,pose)+' alt="" draggable="false">';
  return '<span class="saga-villain" style="--col:'+(portrait%4*100/3)+'%;--row:'+(Math.floor(portrait/4)*50)+'%" aria-hidden="true"></span>';
}
function atlasArenaCharacter(fusionId=null,enemy=null) {
    const combat=atlasCurrentCombat(),packId=combat?.universeId??Worlds.preferences(data.atlas).universeId;
    const pack=Worlds.packs[packId],equipped=pack.capabilities.supernaturalEffects?(combat?.cosmetics??data.atlas.cosmetics??{}):{};
  const style=equipped.aura?' style="--energy-bright:hsl('+Atlas.cosmetic(equipped.aura).hue+' 90% 70%)"':'';
  const stance=equipped.pose?' ax-cosmetic-pose':'';
  const heroId=atlasDuelHeroId(fusionId);
  const hero='<img class="ax-arena-fox ax-fight-hero" data-pose-id="'+heroId+'" '+
    atlasSpriteAttrs(heroId,'guard')+' alt="" draggable="false">';
    const equipment=worldEquipment(combat?.equipment??data.atlas.rpg?.economy?.equipped,packId);
  const fusion=worldFusion(fusionId);
  const ally=(fusion?.displayHeroes??fusion?.heroes)?.[1]??(['team','link'].includes(combat?.action)?combat.ally:null);
  const allyId=ally?ally+'-'+((combat?.ally===ally?combat.allyForm??Atlas.reached(data.atlas,ally):Atlas.reached(data.atlas,ally))+1):null;
  const partner=allyId?'<img class="ax-fight-support" data-pose-id="'+allyId+'" '+atlasSpriteAttrs(allyId,'guard')+' alt="">':'';
  const foeId=enemy?(enemy.art??(packId!=='aurora'?
    ['sentinela','regenerador','blindado','ilusionista','revivente','guardiao'][enemy.portrait%6]:
    enemy.key&&enemy.portrait!==3?'vilao-'+enemy.portrait:'sentinel')):'';
  const opponent=enemy?'<div class="study-enemy'+(enemy.hp===0?' fallen':'')+'" data-rank="'+(enemy.key?enemy.rank:1)+'">'+
    '<div class="study-enemy-art" data-pose-id="'+foeId+'" data-portrait="'+enemy.portrait+'">'+
    atlasEnemyVisual(foeId,enemy.portrait,enemy.hp===0?'fall':'guard')+'</div>'+
    '<div class="study-enemy-hud"><strong title="'+e(enemy.name)+'">'+e(enemy.name)+'</strong><div>'+
    atlasProgress(enemy.hp,enemy.max,'Vida de '+enemy.name)+'<span>'+enemy.hp+'/'+enemy.max+'</span></div></div></div>':'';
  return '<div class="arena-scene ax-arena'+(enemy?' ax-duel-study':'')+stance+'"'+(enemy?'':' aria-hidden="true"')+style+'>'+
      '<div class="arena-ground"></div>'+(pack.capabilities.supernaturalEffects?
      '<div class="arena-aura"><div class="arena-glow"></div><div class="arena-flames">'+'<i></i>'.repeat(7)+'</div>'+
        '<div class="arena-sparks">'+'<i></i>'.repeat(12)+'</div></div>':'')+'<div class="arena-character">'+hero+partner+equipment+
      '</div>'+opponent+(pack.capabilities.supernaturalEffects?'<div class="arena-shock"></div><div class="arena-burst"></div>':'')+'</div>';
}

