const Campaign=(()=>{
  function tree(profile){
    const exam=profile.atlas.rpg?.exams?.activeId??null;
    return {world:exam??'geral',territories:profile.decks.filter(r=>!r.archived).map(row=>{
      const groups=new Map();
      for(const c of row.deck.cards){
        if(!groups.has(c.module))groups.set(c.module,new Set());
        groups.get(c.module).add(c.topic);
      }
      return {id:row.deck.deckId,name:row.deck.subject||row.deck.title,modules:[...groups].map(([name,topics])=>({name,topics:[...topics]}))};
    })};
  }
  function missions(profile,time=Date.now()){
    const a=profile.atlas,day=Atlas.currentDay(a,time),week=Math.floor(day/7);
    const rows=profile.attempts.filter(r=>Atlas.day(r.at)===day);
    const distinct=new Set(rows.filter(r=>r.outcome!=='skip').map(r=>r.deckId+'/'+r.cardId)).size;
    const reviews=rows.filter(r=>r.outcome==='hit'||r.recalled===true).filter(r=>a.recovered[r.deckId+'/'+r.cardId]).length;
    const goal=Worlds.preferences(a).goalCards;
    return [{id:'daily:'+day,title:'Estudo diário',count:Math.min(goal,distinct),goal},
      {id:'recovery:'+day,title:'Recuperação',count:Math.min(3,reviews),goal:3},
      {id:'weekly:'+week,title:'Revisão semanal',count:Math.min(10,profile.attempts.filter(r=>Atlas.day(r.at)>=week*7&&r.outcome==='hit').length),goal:10}];
  }
  function claim(profile,id){
    const m=missions(profile).find(x=>x.id===id);
    if(!m||m.count<m.goal)throw Error('Missão ainda incompleta.');
    return Economy.credit(profile.atlas,'mission:'+id,{gold:20},m.title);
  }
  return {tree,missions,claim};
})();
