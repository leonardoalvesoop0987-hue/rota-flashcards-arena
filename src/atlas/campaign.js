const Campaign=(()=>{
  const topicKey=(deckId,module,topic)=>JSON.stringify([deckId,module,topic]);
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
    const p=Atlas.project(profile.atlas,cards.map(card=>({deckId,card})),time);
    const {seen,mastered,due}=p;
    const history=profile.atlas.rpg?.campaign?.topics?.[topicKey(deckId,module,topic)];
    const status=due?(history?.everMastered?'Reconquista':'Revisão pendente'):mastered===p.total&&p.total?'Dominado':seen?'Em curso':'Novo';
    return {total:p.total,seen,mastered,due,weak:p.weak,objectiveSeen:p.objectiveSeen,
      historical:!!history?.everMastered,status,history:history?.history??[]};
  }
  function observe(profile,deckId,card,time){
    const r=Worlds.ensure(profile.atlas),campaign=r.campaign??={version:1,events:{}};
    const topics=campaign.topics??={},key=topicKey(deckId,card.module,card.topic);
    const entry=topics[key]??={everMastered:false,lost:false,history:[]};
    const h=heat(profile,deckId,card.module,card.topic,time);
    if(h.status==='Dominado'&&!entry.everMastered){entry.everMastered=true;entry.history.push({type:'mastered',at:time});}
    else if(entry.everMastered&&h.status!=='Dominado'&&!entry.lost){entry.lost=true;entry.history.push({type:'review',at:time});}
    else if(entry.lost&&h.status==='Dominado'){entry.lost=false;entry.history.push({type:'reconquered',at:time});}
  }
  function events(profile,time=Date.now()){
    const day=Atlas.currentDay(profile.atlas,time),list=[];
    for(const t of tree(profile).territories)for(const m of t.modules)for(const topic of m.topics){
      const h=heat(profile,t.id,m.name,topic,time);
      if(h.total)list.push({deckId:t.id,module:m.name,topic,recovery:h.status==='Reconquista'});
    }
    list.sort((a,b)=>Saga.hash(day+JSON.stringify([a.deckId,a.module,a.topic]))-Saga.hash(day+JSON.stringify([b.deckId,b.module,b.topic])));
    return list.slice(0,3).map((item,i)=>{
      const id='event:'+day+':'+Saga.hash(JSON.stringify([item.deckId,item.module,item.topic])).toString(16);
      const accepted=profile.atlas.rpg?.campaign?.events?.[id];
      const cards=profile.decks.find(r=>r.deck.deckId===item.deckId)?.deck.cards.filter(c=>c.module===item.module&&c.topic===item.topic)??[];
      const ids=new Set(cards.map(c=>c.id));
      const done=new Set(profile.attempts.filter(r=>accepted&&r.at>=accepted.at&&Atlas.day(r.at)===day&&r.deckId===item.deckId&&ids.has(r.cardId)&&(r.outcome==='hit'||r.recalled===true)).map(r=>r.cardId)).size;
      return {...item,id,title:item.recovery?'Reconquista':'Ronda de estudo',goal:Math.min(3,cards.length),done,accepted:!!accepted,claimed:!!profile.atlas.rpg?.economy?.receipts[id]};
    });
  }
  function accept(profile,id){
    const event=events(profile).find(x=>x.id===id);if(!event)throw Error('Evento indisponível.');
    const r=Worlds.ensure(profile.atlas);r.campaign??={version:1,events:{}};
    r.campaign.events[id]??={at:Date.now()};return event;
  }
  function missions(profile,time=Date.now()){
    const a=profile.atlas,day=Atlas.currentDay(a,time),week=Math.floor(day/7);
    const rows=profile.attempts.filter(r=>Atlas.day(r.at)===day);
    // O registro diário usa a identidade canônica no momento da resposta.
    const distinct=Object.keys(a.used[day]?.answered??{}).length;
    const lookup=new Map(profile.decks.flatMap(row=>row.deck.cards.map(c=>[row.deck.deckId+'/'+c.id,Atlas.identity(c).rewardKey])));
    const reviews=new Set(Object.values(a.recoveryEvidence??{}).filter(r=>r.day===day).map(r=>r.key)).size;
    const weekly=new Set(profile.attempts.filter(r=>Atlas.day(r.at)>=week*7&&Atlas.day(r.at)<=day&&r.outcome==='hit').map(r=>lookup.get(r.deckId+'/'+r.cardId)).filter(Boolean)).size;
    const goal=Worlds.preferences(a).goalCards;
    const activities=Object.values(profile.activities?.sessions??{}).filter(s=>s.status==='completed');
    const participated=s=>Object.values(s.corrections??{}).some(c=>['hit','miss'].includes(c.outcome));
    const modules=new Set(rows.filter(r=>r.outcome==='hit'||r.recalled===true).map(r=>{
      const c=profile.decks.find(d=>d.deck.deckId===r.deckId)?.deck.cards.find(c=>c.id===r.cardId);return c?JSON.stringify([r.deckId,c.module]):null;
    }).filter(Boolean));
    return [{id:'daily:'+day,title:'Estudo diário',count:Math.min(goal,distinct),goal,
      rewardGoal:20,economicCount:Math.min(20,distinct)},
      {id:'recovery:'+day,title:'Recuperação',description:'Recupere três cartões distintos após uma resposta anterior insatisfatória.',count:Math.min(3,reviews),goal:3},
      {id:'weekly:'+week,title:'Acertos distintos na semana',description:'Acerte dez cartões distintos durante a semana.',count:Math.min(10,weekly),goal:10},
      {id:'diversity:'+day,title:'Diversidade de módulos',count:Math.min(3,modules.size),goal:3},
      {id:'fusion:'+week,title:'Concluir uma fusão na semana',count:Number(profile.sessions.some(s=>s.type==='fusion'&&Atlas.day(s.ended)>=week*7&&Atlas.day(s.ended)<=day&&
        profile.attempts.some(r=>r.sessionId===s.id&&(['hit','miss'].includes(r.outcome)||r.outcome==='recall'&&typeof r.recalled==='boolean')))),goal:1},
      ...['simulado','mini_simulado','pratica_intercalada'].map(type=>({id:type+':'+week,title:'Concluir '+ActivitiesLabel(type)+' na semana',
        count:Number(activities.some(s=>s.type===type&&participated(s)&&Atlas.day(s.ended)>=week*7&&Atlas.day(s.ended)<=day)),goal:1}))];
  }
  const ActivitiesLabel=type=>({simulado:'simulado',mini_simulado:'minissimulado',pratica_intercalada:'prática intercalada'})[type];
  function timeline(profile){
    const a=profile.atlas,items=[];
    for(const [id,r] of Object.entries(a.claimed))items.push({id,title:'Conquista · '+(Atlas.catalog.find(x=>x[0]===id)?.[1]??id),at:r.at});
    for(const [id,r] of Object.entries(a.rpg?.economy?.receipts??{}))items.push({id,title:r.reason,at:r.at});
    for(const [key,t] of Object.entries(a.rpg?.campaign?.topics??{}))for(const h of t.history)
      items.push({id:key+':'+h.at,title:({mastered:'Domínio',review:'Revisão',reconquered:'Reconquista'})[h.type]+' · '+JSON.parse(key)[2],at:h.at});
    for(const r of a.rpg?.combat?.history??[])items.push({id:r.id,title:'Encontro · '+r.mode+' · '+r.state,at:r.at});
    for(const exam of Object.values(a.rpg?.exams?.byId??{}))for(const r of exam.history??[])
      if(r.ended||r.at)items.push({id:r.id??exam.id,title:'Concurso · '+exam.name,at:r.ended??r.at});
    return items.sort((a,b)=>b.at-a.at);
  }
  function claim(profile,id,time=Date.now()){
    const event=events(profile,time).find(x=>x.id===id);
    if(event){
      if(!event.accepted||event.done<event.goal)throw Error('Evento ainda incompleto.');
      return Economy.credit(profile.atlas,id,{gold:15,fragments:1},event.title,time);
    }
    const m=missions(profile,time).find(x=>x.id===id);
    if(!m||(!m.rewardGoal&&m.count<m.goal))throw Error('Missão ainda incompleta.');
    if(id.startsWith('daily:')){
      if(m.economicCount<20)throw Error('O prêmio principal exige 20 unidades diferentes.');
      return Economy.credit(profile.atlas,id,{gold:20},'Meta diária',time);
    }
    return Economy.credit(profile.atlas,'mission:'+id,{gold:20},m.title,time);
  }
  function claimMilestone(profile,threshold,time=Date.now()){
    const a=profile.atlas,day=Atlas.currentDay(a,time);
    if(![5,10,15].includes(threshold)||Object.keys(a.used[day]?.answered??{}).length<threshold)
      throw Error('Etapa diária ainda incompleta.');
    return Economy.credit(a,'daily-part:'+day+':'+threshold,{gold:5},'Etapa diária');
  }
  function contract(profile,minutes){
    if(![5,10,20].includes(minutes))throw Error('Duração inválida.');
    return Learning.queue(profile,{limit:minutes*2});
  }
  return {tree,heat,observe,timeline,events,accept,missions,claim,claimMilestone,contract};
})();
