const atlasAsset = name=>'./atlas/'+name+'.webp';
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
const atlasImg=(name,cls='',alt='')=>'<img class="'+cls+'" src="'+atlasAsset(name)+'" alt="'+e(alt)+'" draggable="false">';
const rotaImg=(stage,cls='',alt='')=>atlasImg('rota-'+(stage+1),cls,alt);
const atlasStageForm=()=>Atlas.actor(data.atlas)?Atlas.settingsForm(data.atlas):0;
const atlasFighter=(cls='',alt='',fusionId=null)=>atlasImg(
  Saga.fusion(fusionId)?.id??(Atlas.actor(data.atlas)??'rota')+'-'+(atlasStageForm()+1),cls,alt);

const atlasProgress=(x,n,label)=>'<progress class="ax-progress" max="'+Math.max(n,1)+'" value="'+x+'" aria-label="'+e(label)+'"></progress>';
const atlasNav=active=>'<nav class="ax-nav" aria-label="Atlas">'+
  [['atlas','Mapa','map'],['baralhos','Baralhos','book'],['personagens/rota','Rota','face'],['conquistas','Conquistas','star'],['ajustes','Ajustes','gear']]
  .map(([url,label,glyph])=>'<a href="#'+appRoute(url,true)+'"'+(active===url?' aria-current="page"':'')+'>'+atlasIcon(glyph)+'<span>'+label+'</span></a>').join('')+'</nav>';
const atlasTop=(name,back='inicio')=>'<header class="ax-top"><a class="ax-icon-link" href="#'+(back==='inicio'?back:appRoute(back,true))+'" aria-label="'+(back==='inicio'?'Sair do Atlas':'Voltar')+'">'+atlasIcon('arrow')+'</a>'+
  '<div><span class="ax-caption">'+(testProfile?'ATLAS · SIMULAÇÃO':'ATLAS DA AURORA')+'</span><strong>'+e(name)+'</strong></div>'+
  '<a class="ax-level" href="#nivel" aria-label="Nível '+Atlas.levelFor(data.atlas)+'">'+atlasIcon('star')+'<b>'+Atlas.levelFor(data.atlas)+'</b></a></header>';
const atlasShell=(inside,name,active='atlas',back='inicio')=>'<div class="ax-shell">'+atlasTop(name,back)+inside+atlasNav(active)+'</div>';
const atlasScene=(content,cls='')=>'<section class="ax-scene '+cls+'"><div class="ax-backdrop" aria-hidden="true"></div><div class="ax-mist" aria-hidden="true"></div>'+content+'</section>';

function atlasGoalRing(a) {
  const goal=Atlas.dailyGoal(a);
  return '<div class="ax-daily-goal'+(goal===20?' complete':'')+'"><span class="ax-daily-ring" style="--goal:'+goal*5+'%" aria-hidden="true"></span>'+
    '<span>Hoje: <b>'+goal+'/20</b></span></div>';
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
function atlasMap(detail=false) {
  const a=data.atlas;
  const t=Atlas.territory(a,data);
  const has=t.size>0;
  const active=data.active&&data.decks.some(r=>r.deck.deckId===data.active.deckId&&Atlas.matches(r));
  const run=ValeBoss.live(a);
  const boss=ValeBoss.obstacle(a,data);
  const key=run?'Retomar desafio':a.claimed['boss:vale']?'Guardião vencido':t.open?'Guardião disponível':atlasGuardLabel(t);
  const chest=a.claimed['chest:vale'];
  const metrics='<div class="ax-territory-metrics"><div><span>Cobertura</span><b>'+t.coverage+'%</b>'+atlasProgress(t.covered,t.size,'Cobertura')+'</div>'+
    '<div><span>Domínio</span><b>'+t.mastery+'%</b>'+atlasProgress(t.mastered,t.size,'Domínio')+'</div></div>';
  const node=(name,glyph,cls,route)=>'<a href="#'+route+'" class="ax-node '+cls+'"><i aria-hidden="true">'+atlasIcon(glyph)+'</i><span>'+e(name)+'</span></a>';
  const panel=detail?
    '<section class="ax-territory" aria-labelledby="ax-territory-title"><a class="ax-icon-link ax-close" href="#atlas" aria-label="Fechar território">×</a>'+
    '<div class="ax-grabber"></div><p class="ax-caption">VALE DA AURORA</p><h1 id="ax-territory-title">Contabilidade Pública</h1>'+
    (has?metrics:'<p>Importe um baralho de Contabilidade Pública para abrir a trilha.</p>')+
    (has?'<div class="ax-encounters"><a href="#territorio/vale-decks">'+atlasIcon('book')+'<span><b>Baralhos</b><small>'+t.size+' cartões</small></span></a>'+
    '<a href="#territorio/vale-review">'+atlasIcon('loop')+'<span><b>Revisão</b><small>'+t.due.length+' pendentes</small></span></a>'+
    '<a href="#desafio">'+atlasIcon('boss')+'<span><b>Guardião</b><small>'+e(key)+'</small></span></a>'+
    '<a href="#territorio/vale-chest">'+atlasIcon(chest?'chest':'lock')+'<span><b>Baú do Vale</b><small>'+(chest?.opened?'Aberto':chest?'Disponível':'Requer domínio')+'</small></span></a></div>'+
    (active?atlasLink('estudo','Continuar treino','ax-main'):atlasLink('territorio/vale-decks','Escolher baralho','ax-main')):
    atlasButton('example','Experimentar Contabilidade Pública','','ax-main')+atlasButton('import','Importar baralho','','ax-sub'))+'</section>':'';
  const map=atlasScene('<div class="ax-map-lead">'+atlasGoalRing(a)+'<h1>Vale da Aurora</h1>'+
    '<p>'+(!has?'Sua primeira trilha espera por um baralho.':t.dominated?'O farol do Vale está aceso.':t.due.length?'Há cartões esperando revisão.':'Explore a trilha da Contabilidade Pública.')+'</p></div>'+
    '<div class="ax-trail">'+node('Balanço de Bronze','boss','ax-node-boss '+(!t.open?'locked':''),run?'desafio/'+run.id:'desafio')+
    node('Baú do Vale',chest?'chest':'lock','ax-node-chest '+(!chest?'locked':''),'territorio/vale-chest')+
    node('Revisar','loop','ax-node-review','territorio/vale-review')+
    node('Contabilidade Pública','book','ax-node-decks','territorio/vale')+
    atlasFighter('ax-map-fox')+'</div>'+
    (detail?'': '<div class="ax-map-foot"><div class="saga-links">'+atlasLink('procurados','Procurados','ax-sub')+atlasLink('chefao','Chefão da prova','ax-sub')+atlasLink('certeza','Achei que sabia','ax-sub')+atlasLink('fusoes','Fusões','ax-sub')+(previewAtlas?atlasLink('teste-atlas','Painel de teste','ax-sub'):'')+'</div>'+atlasExamSummary()+(active?atlasLink('estudo','Continuar treino','ax-main'):atlasLink('territorio/vale','Entrar no Vale','ax-main'))+
    '<small>'+((t.size>0?t.coverage+'% de cobertura': 'Primeiro território')+(boss.reason?'': ' · Desafio aberto'))+'</small></div>'),'ax-map');
  return atlasShell('<div class="ax-map-layout'+(detail?' ax-open':'')+'">'+map+panel+'</div>','Mapa','atlas',detail?'atlas':'inicio');
}
function atlasTerritory(id){
  if(!['vale-decks','vale-review','vale-chest'].includes(id))return atlasMap(true);
  const rows=data.decks.filter(Atlas.matches);
  const a=data.atlas;
  const t=Atlas.territory(a,data);
  if(id==='vale-chest'){
    const chest=a.claimed['chest:vale'];
    const body='<div class="ax-vault">'+atlasIcon(chest?'chest':'lock')+'<h1>Baú do Vale</h1><p>'+
      (chest?.opened?'Moldura de Bronze conquistada.':chest?'O Vale está dominado. Sua moldura de Bronze está no baú.':'Alcance 90% de cobertura e 80% de domínio para abrir o baú.')+'</p>'+
      (chest&&!chest.opened?atlasButton('chest','Abrir baú','','ax-main'):atlasLink('territorio/vale','Voltar ao Vale','ax-main'))+'</div>';
    return atlasShell(atlasScene(body,'ax-small-scene'),'Baú do Vale','atlas','territorio/vale');
  }
  const reviewing=id==='vale-review';
  const list=rows.map(r=>{
    const id=r.deck.deckId;
    const due=t.due.filter(q=>q.deckId===id).length;
    if(reviewing&&!due)return '';
    return '<article class="ax-row">'+atlasIcon(reviewing?'loop':'book')+'<div><strong>'+e(title(r))+'</strong><small>'+
      (reviewing?due+' pendentes':e(countText(r.deck.cards.length)))+'</small></div>'+
      atlasButton(reviewing?'review':'study',reviewing?'Revisar':'Iniciar',id,'ax-main')+'</article>';
  }).join('');
  return atlasShell('<div class="ax-screen"><h1>'+(reviewing?'Revisão do Vale':'Baralhos do Vale')+'</h1>'+
    (list||'<p>'+(reviewing?'A fila está em dia.':'O Vale ainda está sem baralhos.')+'</p>')+
    (reviewing?'':atlasButton('import','Importar baralho','','ax-sub')+atlasButton('example','Experimentar baralho','','ax-sub'))+'</div>',
    'Contabilidade Pública','atlas','territorio/vale');
}
function atlasNext() {
  const {main,side}=Atlas.missing(data.atlas);
  return '<aside class="ax-next">'+atlasIcon('star')+'<div><h2>Próximo desbloqueio</h2><b>'+e(main)+'</b>'+
    (side?'<small>'+e(side)+'</small>':'')+'<small>'+atlasSealHint(data.atlas)+' para o próximo baú.</small></div>'+atlasLink('personagens/rota','Ver Rota','ax-sub')+'</aside>';
}
function atlasBossView(id){
  const a=data.atlas;
  const run=id?a.runs[id]:ValeBoss.live(a);
  const gate=ValeBoss.obstacle(a,data);
  if(!run || run.status!=='in-progress'){
    if(run)return atlasBossResult(run);
    return atlasShell(atlasScene('<div class="ax-boss-intro">'+atlasImg('balanco','ax-guardian','Balanço de Bronze')+
      '<div class="ax-boss-copy"><span class="ax-caption">GUARDIÃO DO VALE</span><h1>Balanço de Bronze</h1><p>'+
      e(gate.reason||'8 perguntas, 3 corações. Acerte pelo menos 6 para vencer.')+'</p>'+
      (gate.reason?atlasLink('territorio/vale-decks','Treinar cartões objetivos','ax-main'):atlasButton('boss-start','Enfrentar guardião','','ax-main'))+
      '</div></div>','ax-boss-stage'),'Desafio','atlas','territorio/vale');
  }
  const item=run.questions[run.cursor];
  const response=run.responses[run.cursor];
  const result=response?'<div class="ax-feedback '+(response.outcome==='hit'?'right':'wrong')+'"><strong>'+
    (response.outcome==='hit'?'Resposta correta':'Resposta incorreta')+'</strong><div class="answer">'+answer(item.card)+'</div><small>'+e(item.card.source)+'</small></div>':'';
  const buttons=item.options.map((option,i)=>{
    const status=response?(option===item.card.correct?' right':option===response.choice?' wrong':''):'';
    return '<button class="ax-option'+status+'" type="button" data-act="atlas-boss-answer" data-value="'+option+'"'+(response?' disabled':'')+
      '><i>'+(i+1)+'</i><span>'+e(item.card.options[option])+(status?'<small>'+(status===' right'?'Correta':'Incorreta')+'</small>':'')+'</span></button>';
  }).join('');
  return atlasShell('<div class="ax-duel">'+atlasScene('<div class="ax-duel-hud"><div><b>Corações</b><span aria-label="'+run.hearts+' de 3">'+
    '♥'.repeat(run.hearts)+'<i>'+'♥'.repeat(3-run.hearts)+'</i></span></div><div><b>Balanço</b>'+atlasProgress(run.hp,6,'Vida do guardião')+
    '<small>'+run.hp+'/6</small></div></div><div class="ax-combatants '+(response?(response.outcome==='hit'?'ax-strike':'ax-stagger'):'')+'">'+
    atlasFighter('ax-duel-rota',Atlas.character(Atlas.actor(a)).name)+atlasImg('balanco','ax-guardian','Balanço de Bronze')+
    '</div>','ax-duel-stage')+'<article class="ax-duel-card" aria-labelledby="ax-prompt"><div class="ax-duel-reading"><span class="ax-caption">PERGUNTA '+
    (run.cursor+1)+' / 8</span><h1 id="ax-prompt" tabindex="-1">'+e(item.card.prompt)+'</h1><div class="ax-options">'+buttons+'</div>'+result+'</div>'+
    '<footer>'+(response?atlasButton('boss-next',run.hearts===0||run.cursor+1===8?'Ver resultado':'Próxima','','ax-main'):
      atlasButton('boss-answer','Revelar sem responder','null','ax-sub'))+atlasButton('boss-abandon','Abandonar','','ax-sub')+'</footer></article></div>',
    'Desafio','atlas','territorio/vale');
}
function atlasBossResult(run){
  const won=run.status==='won';
  const hits=run.responses.filter(r=>r.outcome==='hit').length;
  const errors=new Set(run.responses.filter(r=>r.outcome!=='hit').map(r=>r.deckId+'/'+r.cardId));
  return atlasShell(atlasScene('<div class="ax-result-art">'+atlasImg('balanco','ax-guardian','Balanço de Bronze')+'</div>'+
    '<div class="ax-boss-copy"><span class="ax-caption">'+(won?'VITÓRIA':'DESAFIO DO VALE')+'</span><h1>'+(won?'Desafio concluído':'O guardião aguarda')+
    '</h1><div class="ax-territory-metrics"><div><b>'+hits+'/8</b><span>Acertos</span></div><div><b>'+run.hearts+
    '/3</b><span>Corações</span></div></div>'+
    (won?'<p>Brasão de Balanço de Bronze conquistado. A primeira vitória concede 3 Selos.</p>':'<p>Treine até 2 cartões errados ou retente no próximo dia.</p>')+
    (errors.size?atlasButton('boss-review','Treinar os erros',run.id,'ax-main'):'')+atlasLink('territorio/vale','Voltar ao território','ax-sub')+
    '</div>','ax-boss-stage')+atlasNext(),'Resultado do desafio','atlas','territorio/vale');
}
function atlasCharacters(id) {
  const a=data.atlas,hero=Atlas.character(id);
  const selected=Atlas.actor(a)===hero.id;
  const fig=selected?Atlas.settingsForm(a):Atlas.reached(a,hero.id);
  const owned=Atlas.owns(a,hero.id);
  const roster='<div class="saga-roster">'+Atlas.roster.map(item=>atlasLink('personagens/'+item.id,item.name,
    item.id===hero.id?'ax-main':'ax-sub')).join('')+'</div>';
  const forms=hero.names.map((name,i)=>{
    const open=owned&&i<=Atlas.reached(a,hero.id);
    return '<article>'+atlasImg(hero.id+'-'+(i+1),'',hero.name+', '+name)+'<strong>'+e(name)+'</strong><small>'+
      (open?'Conquistada':i===0?Atlas.dayLabel(hero.days):Math.min(Atlas.actorHits(a,hero.id),Atlas.thresholds[i])+'/'+Atlas.thresholds[i]+' acertos')+'</small>'+
      (open?atlasButton('equip-hero',selected&&i===fig?'Equipada':'Equipar',hero.id+':'+i,'ax-sub'):'')+'</article>';
  }).join('');
  return atlasShell(atlasScene('<div class="ax-character-hero">'+atlasImg(hero.id+'-'+(fig+1),'',hero.name)+
    '<div><span class="ax-caption">ELENCO DO ATLAS</span><h1>'+e(hero.name)+'</h1><p>'+e(hero.attack)+'</p></div></div>','ax-profile')+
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

function atlasArenaCharacter(fusionId=null,enemy=null) {
  const equipped=data.atlas.cosmetics??{};
  const style=equipped.aura?' style="--energy-bright:hsl('+Atlas.cosmetic(equipped.aura).hue+' 90% 70%)"':'';
  const stance=equipped.pose?' ax-cosmetic-pose':'';
  const opponent=enemy?'<div class="study-enemy'+(enemy.hp===0?' fallen':'')+'"><div class="study-enemy-art saga-villain" data-rank="'+enemy.rank+
    '" style="--col:'+enemy.portrait%4*100/3+'%;--row:'+Math.floor(enemy.portrait/4)*50+'%"></div>'+
    '<div class="study-enemy-hud"><strong title="'+e(enemy.name)+'">'+e(enemy.name)+'</strong><div>'+
    atlasProgress(enemy.hp,enemy.max,'Vida de '+enemy.name)+'<span>'+enemy.hp+'/'+enemy.max+'</span></div></div></div>':'';
  return '<div class="arena-scene ax-arena'+(enemy?' ax-duel-study':'')+stance+'"'+(enemy?'':' aria-hidden="true"')+style+'>'+
    '<div class="arena-ground"></div><div class="arena-aura"><div class="arena-glow"></div><div class="arena-flames">'+'<i></i>'.repeat(7)+'</div>'+
    '<div class="arena-sparks">'+'<i></i>'.repeat(12)+'</div></div><div class="arena-character">'+atlasFighter('ax-arena-fox','',fusionId)+
    '</div>'+opponent+'<div class="arena-shock"></div><div class="arena-burst"></div></div>';
}
