const Campaign=(()=>{
  function tree(profile){
    const exams=profile.atlas.rpg?.exams,exam=exams?.byId[exams.activeId]??null;
    return {world:exam?.id??'geral',territories:profile.decks.filter(r=>!r.archived&&(!exam||exam.deckIds.includes(r.deck.deckId))).map(row=>{
      const groups=new Map();
      for(const c of row.deck.cards){
        if(!groups.has(c.module))groups.set(c.module,new Set());
        groups.get(c.module).add(c.topic);
      }
      return {id:row.deck.deckId,name:row.deck.subject||row.deck.title,modules:[...groups].map(([name,topics])=>({name,topics:[...topics]}))};
    })};
  }
  function heat(profile,deckId,module,topic,time=Date.now()){
    const row=profile.decks.find(r=>r.deck.deckId===deckId&&!r.archived);
    const cards=row?.deck.cards.filter(c=>c.module===module&&c.topic===topic)??[];
    const memory=profile.atlas.rpg?.learning?.byCard??{},today=Atlas.currentDay(profile.atlas,time);
    const items=cards.map(c=>memory[deckId+'/'+c.id]).filter((m,i)=>m&&m.edition===Atlas.identity(cards[i]).edition);
    const seen=items.length,mastered=items.filter(m=>m.stage>=2&&today-m.due<8).length,due=items.filter(m=>m.due<=today).length;
    const status=due?(mastered?'Reconquista':'Revisão pendente'):mastered===cards.length&&cards.length?'Dominado':seen?'Em curso':'Novo';
    return {total:cards.length,seen,mastered,due,status};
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
  return {tree,heat,missions,claim};
})();
