const Saga = (() => {
  function hash(value) {
    let n=2166136261;
    for(const char of value)n=Math.imul(n^char.codePointAt(0),16777619);
    return n>>>0;
  }
  function wanted(profile,withDefeated=false) {
    const atlas=profile.atlas;
    const runs=Object.values(atlas.runs).flatMap(run=>run.responses);
    const events=[...profile.attempts,...runs].sort((a,b)=>a.at-b.at);
    const records=new Map();
    for(const event of events){
      if(event.outcome!=='hit'&&event.outcome!=='miss')continue;
      const key=event.deckId+'/'+event.cardId;
      const item=records.get(key)??{errors:0,days:new Set(),defeatedOn:null};
      if(event.outcome==='miss'){
        item.errors++;
        item.days.clear();
        item.defeatedOn=null;
      }else if(item.errors>=3){
        const day=event.atlasDay??Atlas.day(event.at);
        item.days.add(day);
        if(item.days.size===3)item.defeatedOn??=event.at;
      }
      records.set(key,item);
    }
    const results=[];
    for(const row of profile.decks){
      if(row.archived)continue;
      for(const card of row.deck.cards){
        if(card.correct===null)continue;
        const deckId=row.deck.deckId,key=deckId+'/'+card.id;
        const record=records.get(key);
        if(!record||record.errors<3||(!withDefeated&&record.defeatedOn))continue;
        const portrait=hash(key)%12;
        const prefix=['O Terror de ','O Barão de ','A Sombra de ','O Espectro de '][portrait%4];
        results.push({key,deckId,card,name:prefix+card.topic,portrait,errors:record.errors,
          rank:record.errors>=8?3:record.errors>=5?2:1,left:Math.max(0,3-record.days.size),defeatedOn:record.defeatedOn});
      }
    }
    return results.sort((a,b)=>a.left-b.left||b.errors-a.errors||a.key.localeCompare(b.key));
  }
  return {hash,wanted};
})();
