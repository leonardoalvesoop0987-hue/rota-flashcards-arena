// Projeções de leitura. A fila e a memória continuam sob responsabilidade de Learning.
const StudyPlan=(()=>{
  const normalize=s=>String(s??'').normalize('NFD').replace(/\p{M}/gu,'').trim().toLocaleLowerCase('pt-BR').replace(/\s+/g,' ');
  function rows(profile,scope=''){
    return profile.decks.filter(r=>!r.archived&&(!scope||normalize(r.deck.subject||r.deck.title)===scope));
  }
  function scopes(profile){
    const groups=new Map();
    for(const row of rows(profile)){
      const name=row.deck.subject||row.deck.title,key=normalize(name);
      const group=groups.get(key)??{id:key,name,decks:[]};group.decks.push(row.deck.deckId);groups.set(key,group);
    }
    return [...groups.values()].sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
  }
  function queue(profile,{scope='',limit=20,time=Date.now(),topic=null}={}){
    const selected=rows(profile,scope).filter(r=>!topic||r.deck.deckId===topic.deckId);
    const filtered={...profile,decks:selected.map(r=>topic?{...r,deck:{...r.deck,cards:r.deck.cards.filter(c=>c.module===topic.module&&c.topic===topic.topic)}}:r)};
    const out=Learning.queue(filtered,{limit,time});
    const seen=new Set(out.map(i=>Atlas.identity(i.card).rewardKey));
    // Se a agenda estiver em dia, oferecer revisão antecipada sem alterar o vencimento.
    const extra=[];
    for(const row of filtered.decks)for(const card of row.deck.cards){
      const key=Atlas.identity(card).rewardKey;if(seen.has(key))continue;seen.add(key);
      const mem=Learning.memory(profile.atlas,row.deck.deckId,card);
      extra.push({deckId:row.deck.deckId,card,bucket:'early',due:mem?.due??0});
    }
    return [...out,...extra.sort((a,b)=>a.due-b.due)].slice(0,Math.max(1,Math.min(100,Number(limit)||20)));
  }
  function summary(profile,{scope='',time=Date.now()}={}){
    const today=Atlas.currentDay(profile.atlas,time),items=new Map();
    for(const row of rows(profile,scope))for(const card of row.deck.cards){
      const key=Atlas.identity(card).rewardKey,mem=Learning.memory(profile.atlas,row.deck.deckId,card);
      const old=items.get(key)??{seen:false,mastered:false,due:false,weak:false};
      if(mem){old.seen=true;old.mastered ||= mem.good>=(card.correct===null?3:2)&&mem.due>today;
        old.due ||= mem.due<=today;old.weak ||= mem.outcome==='miss'||mem.outcome==='skip'||mem.recalled===false||mem.difficulty>=3;}
      items.set(key,old);
    }
    const count=field=>[...items.values()].filter(x=>x[field]).length;
    return {total:items.size,seen:count('seen'),mastered:count('mastered'),due:count('due'),weak:count('weak')};
  }
  function settle(profile){
    // Os mesmos IDs de recibo usados pela coleta manual impedem pagamentos repetidos.
    for(const m of Campaign.missions(profile)){
      if(m.count<m.goal||m.rewardGoal&&m.economicCount<m.rewardGoal)continue;
      Campaign.claim(profile,m.id);
    }
    for(const event of Campaign.events(profile))if(event.accepted&&event.done>=event.goal)Campaign.claim(profile,event.id);
  }
  return {scopes,queue,summary,settle};
})();
