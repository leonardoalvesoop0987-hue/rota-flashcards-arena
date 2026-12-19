const studyStateLabels={available:'Disponível',in_progress:'Em andamento',completed:'Concluída',new:'Novo',pending:'Revisão pendente'};
function studyMethodsView(id=''){
  const m=StudyCatalog.method(id),catalog=StudyCatalog.project(data);
  if(id&&!m)return activityLibrary(id); // Links territoriais anteriores.
  if(!m)return header('Estudos','Escolha um método de estudo.',link('gerenciar-atividades','Gerenciar atividades'))+
    '<div class="ax-menu-content study-method-grid">'+StudyCatalog.methods.map(x=>'<a class="study-method" href="#estudos/'+x.id+'"><strong>'+e(x.name)+'</strong><span>'+catalog.counts[x.id]+' materiais ativos</span></a>').join('')+'</div>';
  const rows=catalog.groups[m.id].filter(r=>r.ready);
  const groups=(m.type==='deck'?['in_progress','pending','new','completed']:['in_progress','available','completed']);
  const sections=groups.map(state=>{
    const items=rows.filter(r=>r.state===state);if(!items.length)return '';
    const label=m.type==='deck'?({in_progress:'Em andamento',pending:'Revisão pendente',new:'Novos',completed:'Revisão em dia'})[state]:
      ({in_progress:'Em andamento',available:'Disponíveis',completed:'Concluídas'})[state];
    return '<section class="study-list-group"><h2>'+e(label)+'</h2>'+items.map(r=>studyMaterialRow(r,m)).join('')+'</section>';
  }).join('');
  return header(m.name,'Materiais ativos deste método.',link('estudos','Voltar aos estudos')+link('gerenciar-atividades','Gerenciar atividades'))+
    '<div class="ax-menu-content study-catalog">'+(sections||'<section class="panel"><h2>Nenhum material pronto</h2><p>Importe material ou revise os rascunhos em Gerenciar atividades.</p>'+link('gerenciar-atividades','Gerenciar atividades',true)+'</section>')+'</div>';
}
function studyMaterialRow(r,m){
  const deck=r.type==='deck',state=deck?(r.state==='completed'?'Revisão em dia':studyStateLabels[r.state]):studyStateLabels[r.state];
  const info=deck?r.disciplines.join(' · '):r.disciplines.join(' · ');
  const details=deck?'<p>'+e(info)+'</p><p>'+r.due+' para revisar hoje · '+r.fresh+' novos</p>'+
    (r.due>20?'<p class="fine">A revisão ocorre em sessões de até 20 cartões.</p>':'')+
    (r.state==='completed'&&r.fresh?'<p>Revisão em dia · '+r.fresh+' novos</p>':''):
    '<p>'+e(info)+(r.type==='pratica_intercalada'?' · '+e(r.topics.join(' · ')):'')+'</p><p>'+r.count+' questões'+
    (r.type==='pratica_intercalada'||r.type==='mini_simulado'&&!r.duration?'':' · '+(r.duration?r.duration+' min':'Sem limite de tempo'))+'</p>'+
    (r.type==='simulado'&&r.exam?'<p>'+e(r.exam)+'</p>':'');
  let actions='',history='';
  if(deck){
    actions=r.live?link('atlas/estudo','Continuar',true):
      (r.due?btn('catalog-deck','Revisar',{value:JSON.stringify([r.id,'review']),primary:true}):'')+
      (r.fresh?btn('catalog-deck','Estudar novos',{value:JSON.stringify([r.id,'new']),primary:!r.due}):'');
    const sessions=data.sessions.filter(s=>s.deckId===r.id||s.studyContext?.sources.some(x=>x.deckId===r.id)).slice().reverse();
    history=sessions.map(s=>link('atlas/resultado/'+s.id,'Resultado '+date.format(s.ended)+
      (s.studyContext?.origin?.revision&&s.studyContext.origin.revision!==r.revision?' · revisão '+s.studyContext.origin.revision:''))).join('');
  }else{
    actions=r.live?link('atividade-sessao/'+r.live.id,'Continuar',true):r.result?
      link('atividade-resultado/'+r.result.id,'Ver resultado',true)+link('atividade/'+r.id,'Refazer'):
      link('atividade/'+r.id,'Iniciar',true);
    history=r.history.filter(s=>s.id!==r.result?.id).map(s=>link('atividade-resultado/'+s.id,
      'Resultado '+date.format(s.ended)+(s.revision!==r.revision?' · revisão '+s.revision:''))).join('');
  }
  return '<article class="study-material"><div><p class="study-material-state">'+(r.state==='completed'?'<span aria-hidden="true">✓</span> ':'')+e(state)+'</p><h3>'+e(r.name)+'</h3>'+details+
    '</div><div class="actions">'+actions+'</div>'+(history?'<details><summary>Histórico</summary><div class="actions">'+history+'</div></details>':'')+'</article>';
}
function manageMaterialsView(){
  const catalog=StudyCatalog.project(data);
  const sections=StudyCatalog.methods.map(m=>{
    const rows=catalog.groups[m.id];
    return '<section class="study-list-group"><h2>'+e(m.name)+'</h2>'+(rows.length?rows.map((r,i)=>{
      const deck=r.type==='deck',value=JSON.stringify([r.type,r.id]);
      return '<article class="study-material"><div><h3>'+e(r.name)+'</h3><p>'+e(r.row.archived?'Arquivado':!deck&&activityDoc(r.row).status==='draft'?'Rascunho':'Ativo')+' · revisão '+r.revision+'</p></div>'+
        '<div class="actions">'+link('editar-material/'+(deck?'deck':r.type)+'~'+r.id,'Editar')+
        btn('catalog-rename','Renomear localmente',{value})+
        btn('catalog-move','Mover para cima',{value:JSON.stringify([r.type,r.id,-1]),disabled:i===0})+
        btn('catalog-move','Mover para baixo',{value:JSON.stringify([r.type,r.id,1]),disabled:i===rows.length-1})+
        btn('catalog-export','Exportar JSON',{value})+btn('catalog-archive',r.row.archived?'Reativar':'Arquivar',{value})+'</div></article>';
    }).join(''):'<p class="fine">Nenhum material.</p>')+'</section>';
  }).join('');
  return header('Gerenciar atividades','Materiais e ordem das listas de estudo.',link('ajustes','Voltar aos ajustes')+btn('act-import','Importar JSONs',{primary:true}))+
    '<div class="ax-menu-content study-catalog"><p>Exportar JSON leva o material. Exportar backup leva o progresso e as preferências locais.</p>'+sections+'</div>';
}
