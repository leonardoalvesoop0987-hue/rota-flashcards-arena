// Composições compartilhadas dos menus do Atlas.
const menuMeta={
  baralhos:['Biblioteca do Atlas','book'],baralho:['Missão de estudo','book'],
  estatisticas:['Central de desempenho','star'],ajustes:['Configuração da Arena','gear'],
  colecao:['Coleção','face'],resultado:['Relatório da sessão','star']
};
function atlasMenuScene(row) {
  const key=Atlas.territoryKey(row)||'vale';
  return Saga.terrain(key).scene;
}
function atlasMenuStyle(scene) {
  return '--menu-scene:url('+atlasAsset(scene)+');--menu-desktop:url('+atlasDesktop(scene)+')';
}
function atlasMenuHeading(name,note='',actions='',scene='vale') {
  const [caption,icon]=menuMeta[page()[0]]||[Worlds.name,'map'];
  return '<header class="ax-menu-heading" style="'+atlasMenuStyle(scene)+'"><div class="ax-menu-heading-copy">'+
    '<p class="ax-caption">'+atlasIcon(icon)+e(caption)+'</p><h1>'+e(name)+'</h1>'+
    (note?'<p class="ax-menu-note">'+e(note)+'</p>':'')+
    (actions?'<div class="actions">'+actions+'</div>':'')+'</div></header>';
}
function atlasDeckCard(row,match,hidden) {
  const deck=row.deck, total=deck.cards.length, seen=cardsStudied(row), percent=total?Math.round(seen*100/total):0;
  const scene=atlasMenuScene(row), modules=new Set(deck.cards.map(c=>c.module)).size;
  const territory=Atlas.territoryKey(row);
  const region=territory==='vale'?'Vale da Aurora':deck.subject||'Território de estudo';
  return '<article class="ax-deck-card" data-search="'+e(match)+'" style="'+atlasMenuStyle(scene)+'"'+(hidden?' hidden':'')+'>'+
    '<a class="ax-deck-cover" href="#'+e(appRoute('baralho/'+deck.deckId))+'" aria-label="Detalhes de '+e(title(row))+'">'+
    '<span class="ax-cover-mark">'+atlasIcon('book')+'</span><span class="ax-cover-label">'+e(region)+'</span></a>'+
    '<div class="ax-deck-body"><h2><a href="#'+e(appRoute('baralho/'+deck.deckId))+'">'+e(title(row))+'</a></h2>'+
    '<p class="ax-menu-note">'+e(countText(total))+' · '+modules+' '+(modules===1?'módulo':'módulos')+'</p>'+
    '<div class="ax-meter-label"><span>Cartões avaliados</span><b>'+seen+'/'+total+'</b></div>'+
    '<progress class="ax-progress" max="100" value="'+percent+'" aria-label="Cartões avaliados"></progress>'+
    '<div class="actions">'+(row.archived?btn('archive','Reativar',{value:deck.deckId}):
      btn('start','Estudar',{value:deck.deckId,primary:true}))+link('baralho/'+deck.deckId,'Detalhes')+'</div></div></article>';
}
function atlasLibraryView() {
  return atlasMenuHeading('Baralhos','Seus materiais e trilhas de estudo em um só lugar.',link('gerenciar-atividades','Gerenciar atividades',true))+
    '<div class="ax-menu-content"><section id="drop" class="ax-import-strip"><div class="ax-import-icon">'+atlasIcon('book')+
    '</div><div><strong>Adicionar material</strong><p>Selecione ou arraste um arquivo .flashcards.json.</p></div>'+
    '<div class="actions">'+link('gerenciar-atividades','Gerenciar importação')+btn('example','Baralho de exemplo',{ghost:true})+'</div></section>'+
    '<div class="ax-library-tools"><label class="sr-only" for="search">Buscar baralho ou módulo</label>'+
    '<input class="field" type="search" id="search" placeholder="Buscar baralho ou módulo" value="'+e(query)+'">'+
    '<div class="actions">'+btn('show-active','Ativos',{primary:!archived})+btn('show-archived','Arquivados',{primary:archived})+'</div>'+
    link('estatisticas','Estatísticas')+'</div>'+
    '<div id="deck-grid" class="ax-deck-grid">'+deckCards()+'</div>'+
    '<p id="no-decks" class="ax-empty" hidden>Nenhum baralho encontrado. Importe um arquivo ou altere a busca.</p></div>';
}
function atlasDeckDetail(row) {
  const deck=row.deck, id=deck.deckId, studied=new Set(allRows(id).map(r=>r.cardId));
  const groups=deck.cards.reduce((m,c)=>(m.set(c.module,[...(m.get(c.module)??[]),c]),m),new Map());
  const seen=cardsStudied(row), total=deck.cards.length, due=queueCount(id);
  const modules=[...groups].map(([name,cards],i)=>{
    const done=cards.filter(c=>studied.has(c.id)).length;
    return '<article class="ax-module-card"><span class="ax-module-number">'+String(i+1).padStart(2,'0')+'</span>'+
      '<div><h3>'+e(name)+'</h3><p>'+done+' de '+cards.length+' avaliados</p>'+
      '<progress class="ax-progress" max="'+cards.length+'" value="'+done+'" aria-label="Progresso de '+e(name)+'"></progress></div>'+
      (row.archived?'':btn('module','Estudar',{value:JSON.stringify([id,name])}))+'</article>';
  }).join('');
  return atlasMenuHeading(title(row),deck.subject,link('baralhos','Voltar aos baralhos'),atlasMenuScene(row))+
    '<div class="ax-menu-content ax-detail-layout"><div class="ax-menu-stack">'+
    '<section class="ax-console-panel"><p class="ax-caption">Preparação</p><h2>Trilha de estudo</h2>'+
    '<div class="ax-meter-label"><span>Cartões avaliados</span><b>'+seen+'/'+total+'</b></div>'+
    '<progress class="ax-progress" max="'+total+'" value="'+seen+'" aria-label="Cartões avaliados"></progress>'+
    '<div class="actions">'+(row.archived?btn('archive','Reativar',{value:id,primary:true}):
      btn('start','Estudar',{value:id,primary:true})+btn('review','Revisar '+due,{value:id,disabled:!due}))+'</div></section>'+
    '<section class="ax-console-panel"><p class="ax-caption">Percurso</p><h2>Módulos</h2><div class="ax-menu-stack">'+modules+'</div></section></div>'+
    '<aside class="ax-console-panel"><p class="ax-caption">Biblioteca</p><h2>Gerenciar baralho</h2>'+
    '<p class="ax-menu-note">'+e(deck.source)+'</p><p class="ax-menu-note">Revisão '+deck.revision+'</p>'+
    '<div class="actions">'+btn('export','Exportar',{value:id})+btn('rename','Renomear',{value:id})+btn('archive',row.archived?'Reativar':'Arquivar',{value:id})+'</div></aside></div>';
}
