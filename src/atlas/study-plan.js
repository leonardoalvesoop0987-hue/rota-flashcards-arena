// Projeções de leitura. A fila e a memória continuam sob responsabilidade de Learning.
const StudyPlan=(()=>{
  const normalize=s=>String(s??'').normalize('NFD').replace(/\p{M}/gu,'').trim().toLocaleLowerCase('pt-BR').replace(/\s+/g,' ');
  const scopeName=row=>Atlas.territoryKey(row)==='vale'?'Contabilidade Pública':row.deck.subject||row.deck.title;
  function rows(profile,scope=''){
    return profile.decks.filter(r=>!r.archived&&(!scope||normalize(scopeName(r))===normalize(scope)));
  }
  function scopes(profile){
    const groups=new Map();
    for(const row of rows(profile)){
      const name=scopeName(row),key=normalize(name);
      const group=groups.get(key)??{id:key,name,decks:[]};group.decks.push(row.deck.deckId);groups.set(key,group);
    }
    return [...groups.values()].sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
  }
  function queue(profile,{scope='',limit=20,time=Date.now(),topic=null,preset='mixed',examId=null}={}){
    const exam=examId?profile.atlas.rpg?.exams?.byId[examId]:null;
    const selected=rows(profile,scope).filter(r=>(!topic||r.deck.deckId===topic.deckId)&&
      (!examId||exam&&!exam.archived&&exam.deckIds.includes(r.deck.deckId)));
    const filtered={...profile,decks:selected.map(r=>topic?{...r,deck:{...r.deck,cards:r.deck.cards.filter(c=>c.module===topic.module&&c.topic===topic.topic)}}:r)};
    return Learning.queue(filtered,{limit,time,preset,includeEarly:preset==='mixed'});
  }
  function summary(profile,{scope='',time=Date.now()}={}){
    const items=rows(profile,scope).flatMap(r=>r.deck.cards.map(card=>({deckId:r.deck.deckId,card})));
    const {items:_,...projection}=Atlas.project(profile.atlas,items,time);
    return projection;
  }
  function context(profile,active,origin={kind:'mixed'}){
    const sources=active.order.map((card,i)=>{
      const deckId=active.sources?.[i]??active.deckId;
      return {deckId,cardId:card.id,edition:Atlas.identity(card).edition,
        territory:Atlas.territoryKey(profile.decks.find(r=>r.deck.deckId===deckId))};
    });
    return {version:1,origin,territories:[...new Set(sources.map(s=>s.territory).filter(Boolean))],sources,added:[]};
  }
  function wasSeen(profile,card){
    const key=Atlas.identity(card).rewardKey;
    return rows(profile).some(r=>r.deck.cards.some(c=>Atlas.identity(c).rewardKey===key&&!!Learning.memory(profile.atlas,r.deck.deckId,c)));
  }
  function recovery(profile,attempts,context){
    const items=[],unavailable=[];
    for(const {deckId,cardId} of attempts){
      const row=profile.decks.find(r=>r.deck.deckId===deckId&&!r.archived),card=row?.deck.cards.find(c=>c.id===cardId);
      const source=context?.sources?.find(s=>s.deckId===deckId&&s.cardId===cardId);
      if(!card||source&&source.edition!==Atlas.identity(card).edition)unavailable.push({deckId,cardId});
      else items.push({deckId,card});
    }
    return {items,unavailable};
  }
  function settle(profile,time=Date.now()){
    // Os mesmos IDs de recibo usados pela coleta manual impedem pagamentos repetidos.
    const receipts=profile.atlas.rpg?.economy?.receipts??{};
    const earned=[];
    const save=id=>{const r=profile.atlas.rpg.economy.receipts[id];earned.push({id,...r});};
    for(const m of Campaign.missions(profile,time)){
      const receipt=m.rewardGoal?m.id:'mission:'+m.id;
      if(receipts[receipt]|| (m.rewardGoal?m.economicCount<m.rewardGoal:m.count<m.goal))continue;
      if(Campaign.claim(profile,m.id,time))save(receipt);
    }
    for(const event of Campaign.events(profile,time))if(event.accepted&&event.done>=event.goal&&!event.claimed&&Campaign.claim(profile,event.id,time))save(event.id);
    return earned;
  }
  return {scopes,queue,summary,context,wasSeen,recovery,settle};
})();
