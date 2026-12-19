function catalogConflict(){
  const activity=data.activities?.sessions?.[data.activities?.activeId],flash=data.active;
  const current=activity&&(!flash||activity.started>=flash.started)?{route:'atividade-sessao/'+activity.id}:flash?{route:'atlas/estudo'}:null;
  if(!current)return false;
  openDialog('Sessão em andamento','<p>Retome o estudo atual antes de iniciar outro.</p>','Retomar',()=>go(current.route));
  return true;
}
async function catalogFlash(deckId,preset){
  if(catalogConflict())return;
  const id=await mutate(d=>{
    if(d.active||d.activities?.activeId)throw Error('Há uma sessão em andamento em outra aba.');
    const items=StudyCatalog.flashQueue(d,deckId,preset);
    if(!items.length)throw Error('Esta fila ficou vazia. Atualize os estudos.');
    const id=beginMixed(d,items,{type:preset==='review'?'review':'train'});
    d.active.mode=Worlds.preferences(d.atlas).experience==='full'?'game':'normal';
    d.active.studyFlow=true;
    d.active.studyContext=StudyPlan.context(d,d.active,{kind:'deck',deckId:deckId||'',preset,
      revision:deckId?d.decks.find(r=>r.deck.deckId===deckId)?.deck.revision:null});
    return id;
  });
  if(id)go('atlas/estudo');
}
async function catalogAction(key,value){
  if(key==='review')return catalogFlash('','review');
  if(key==='new'){
    const next=StudyCatalog.project(data).next;
    if(next.kind==='new')return catalogFlash(next.item.id,'new');
    render();return;
  }
  if(key==='deck'){const [id,preset]=JSON.parse(value);return catalogFlash(id,preset);}
  const [type,id,direction]=JSON.parse(value);
  const find=d=>type==='deck'?d.decks.find(r=>r.deck.deckId===id):d.activities?.documents?.[id];
  if(key==='move'){
    await mutate(d=>StudyCatalog.move(d,type,id,direction));render();return;
  }
  if(key==='export'){
    const row=find(data);if(!row)throw Error('Material indisponível.');
    download(id+(type==='deck'?'.flashcards.json':'.activity.json'),type==='deck'?row.deck:activityDoc(row));return;
  }
  if(key==='rename'){
    const row=find(data);if(!row)return;
    openDialog('Nome local','<label class="filter">Nome na lista<input class="field" id="catalog-name" maxlength="160" value="'+e(row.alias||(type==='deck'?row.deck.title:activityDoc(row).title))+'"></label>',
      'Salvar',async()=>{const name=$('catalog-name').value.trim();if(!name)throw Error('Informe um nome.');
        await mutate(d=>{const r=find(d);if(!r)throw Error('Material indisponível.');r.alias=name;});render();});return;
  }
  if(key==='archive'){
    await mutate(d=>{
      const row=find(d);if(!row)throw Error('Material indisponível.');
      if(!row.archived&&(type==='deck'?[d.active?.deckId,...(d.active?.sources??[])].includes(id):
        d.activities?.sessions?.[d.activities.activeId]?.activityId===id))throw Error('Conclua a sessão antes de arquivar.');
      row.archived=!row.archived;
    });render();return;
  }
}
let catalogReconcilePending=false,catalogDay=0;
function checkCatalogRefresh(){
  if(!data)return;
  const s=data.activities?.sessions?.[data.activities?.activeId];
  const expired=s?.status==='in_progress'&&s.deadlineAt&&!s.pausedAt&&Date.now()>=s.deadlineAt;
  if(!expired||catalogReconcilePending)return;
  catalogReconcilePending=true;
  actionEvent(async()=>{
    await mutate(d=>StudyCatalog.reconcile(d));
    if(['atlas','estudos','atividade','atividade-sessao'].includes(page()[0])){
      if(page()[0]==='atividade-sessao'&&data.activities?.sessions?.[page()[1]]?.status==='completed')go('atividade-resultado/'+page()[1]);
      else render();
    }
  }).finally(()=>{catalogReconcilePending=false;});
}
setInterval(()=>{
  if(!data||document.hidden)return;
  checkCatalogRefresh();
  const today=Atlas.currentDay(data.atlas);
  if(catalogDay&&today!==catalogDay&&['atlas','estudos'].includes(page()[0]))render();
  catalogDay=today;
},30000);
