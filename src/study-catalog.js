// A mesma projeção alimenta os destinos, as listas e o próximo passo.
const StudyCatalog=(()=>{
  const methods=[
    {id:'pratica-intercalada',type:'pratica_intercalada',name:'Prática intercalada',art:'lodge'},
    {id:'simulados',type:'simulado',name:'Simulados',art:'castle'},
    {id:'mini-simulados',type:'mini_simulado',name:'Mini simulados',art:'mural'},
    {id:'flashcards',type:'deck',name:'Flashcards',art:'observatory'}
  ];
  const method=id=>methods.find(m=>m.id===id||m.type===id);
  const doc=row=>row.revisions[row.activeRevision].document;
  const rowId=(row,type)=>type==='deck'?row.deck.deckId:doc(row).activityId;
  function ordered(rows,type){
    return [...rows].sort((a,b)=>(a.studyOrder??Number.MAX_SAFE_INTEGER)-(b.studyOrder??Number.MAX_SAFE_INTEGER)||
      rowId(a,type).localeCompare(rowId(b,type)));
  }
  function move(profile,type,id,direction){
    const rows=type==='deck'?profile.decks:Object.values(profile.activities?.documents??{}).filter(r=>doc(r).activityType===type);
    const list=ordered(rows,type),i=list.findIndex(r=>rowId(r,type)===id),j=i+direction;
    if(i<0||j<0||j>=list.length)return false;
    [list[i],list[j]]=[list[j],list[i]];
    list.forEach((r,n)=>r.studyOrder=n);return true;
  }
  function reconcile(profile,now=Date.now()){
    const st=profile.activities,s=st?.sessions?.[st.activeId];
    if(s?.status==='in_progress'&&s.deadlineAt&&!s.pausedAt&&now>=s.deadlineAt)Activities.submit(profile,s.id);
  }
  function fullResult(profile,s,d){
    return s.status==='completed'&&s.origin==='full'&&s.order.length===d.questions.length&&
      new Set(s.order).size===d.questions.length&&s.order.every(id=>!!s.corrections[id])&&
      (s.type!=='pratica_intercalada'||s.order.every(id=>s.answers[id]?.confirmed));
  }
  function question(profile,row,type){
    const d=doc(row),sessions=Object.values(profile.activities?.sessions??{}).filter(s=>s.activityId===d.activityId&&s.origin==='full')
      .sort((a,b)=>b.started-a.started);
    const live=sessions.find(s=>s.status==='in_progress');
    const result=sessions.find(s=>s.revision===d.revision&&fullResult(profile,s,d));
    const history=sessions.filter(s=>s.status==='completed'&&fullResult(profile,s,Activities.documentFor(profile,s)));
    return {id:d.activityId,row,method:method(type).id,name:row.alias||d.title,revision:d.revision,
      state:live?'in_progress':result?'completed':'available',live,result,history,
      ready:!row.archived&&d.status==='ready',type,disciplines:d.disciplines.map(x=>x.name),
      topics:d.disciplines.flatMap(x=>x.topics.map(t=>t.name)),count:d.questions.length,
      exam:d.scope?.examTitle||d.source?.board||(d.source?.kind==='pdf'?d.source.title:null),duration:d.rules?.durationMinutes??null};
  }
  function deck(profile,row,now){
    const d=row.deck;
    const memories=d.cards.map(card=>({card,mem:Learning.memory(profile.atlas,d.deckId,card)}));
    const selected={...profile,decks:[row]};
    const due=Learning.queue(selected,{preset:'review',all:true,time:now}).length;
    const fresh=Learning.queue(selected,{preset:'new',all:true,time:now}).length;
    const studied=memories.filter(x=>x.mem).length,active=profile.active;
    const live=active&&(active.sources??active.order.map(()=>active.deckId)).includes(d.deckId)?active:null;
    return {id:d.deckId,row,method:'flashcards',type:'deck',name:row.alias||d.title,revision:d.revision,
      ready:!row.archived,state:live?'in_progress':due?'pending':studied?'completed':'new',live,due,fresh,studied,
      count:d.cards.length,disciplines:[d.subject||'Sem disciplina']};
  }
  function project(profile,now=Date.now()){
    const groups={};
    for(const m of methods){
      const rows=m.type==='deck'?profile.decks:Object.values(profile.activities?.documents??{}).filter(r=>doc(r).activityType===m.type);
      groups[m.id]=ordered(rows,m.type).map(r=>m.type==='deck'?deck(profile,r,now):question(profile,r,m.type));
    }
    const ready=Object.values(groups).flat().filter(r=>r.ready),active=ready.filter(r=>r.live).sort((a,b)=>b.live.started-a.live.started);
    const due=Learning.queue(profile,{preset:'review',all:true,time:now}).length;
    const next=active[0]?{kind:'continue',item:active[0]}:due?{kind:'review',count:due}:
      ready.find(r=>r.type!=='deck'&&r.state==='available')?{kind:'activity',item:ready.find(r=>r.type!=='deck'&&r.state==='available')}:
      ready.some(r=>r.type==='deck'&&r.fresh)?{kind:'new',item:ready.find(r=>r.type==='deck'&&r.fresh)}:
      {kind:ready.length?'studies':'import'};
    return {groups,ready,next,counts:Object.fromEntries(methods.map(m=>[m.id,groups[m.id].filter(r=>r.ready).length]))};
  }
  function flashQueue(profile,deckId,preset,limit=20,now=Date.now()){
    const rows=profile.decks.filter(r=>!r.archived&&(!deckId||r.deck.deckId===deckId));
    return Learning.queue({...profile,decks:rows},{preset,limit,time:now});
  }
  return {methods,method,ordered,move,reconcile,fullResult,project,flashQueue};
})();
