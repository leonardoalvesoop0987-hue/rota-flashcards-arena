const Learning=(()=>{
  const intervals=[1,3,7,14,30,60,90], dimensions=['recognition','recall','contrast','application'];
  const key=(deckId,cardId)=>deckId+'/'+cardId;
  function dimension(card){
    if(card.correct===null)return 'recall';
    const label=[card.kind,card.cognitiveLevel??''].join(' ').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
    if(/contraste|diferenci|comparac/.test(label))return 'contrast';
    if(/aplicacao|caso pratico|calculo|interpretacao/.test(label))return 'application';
    return 'recognition';
  }
  function state(a){
    const r=Worlds.ensure(a);
    return r.learning??={version:1,byCard:{},receipts:{}};
  }
  function record(a,event,card){
    const s=state(a);if(s.receipts[event.id]||!card)return;
    const id=key(event.deckId,event.cardId),edition=Atlas.identity(card).edition,day=Atlas.currentDay(a,event.at);
    const old=s.byCard[id],prev=old?.edition===edition?old:null;
    const good=event.outcome==='hit'||event.outcome==='recall'&&event.recalled===true;
    const eligible=!prev||day>=prev.due;
    const stage=good&&event.difficulty<=2?(eligible?Math.min((prev?.stage??0)+1,intervals.length):prev.stage):good?(prev?.stage??0):0;
    const due=good&&event.difficulty<=2?(eligible?day+intervals[Math.max(0,stage-1)]:prev.due):day+1;
    const dims={...(prev?.dimensions??{})},dim=dimension(card);
    const evidence=dims[dim]??={days:[],positive:0,negative:0};
    if(good){evidence.positive++;if(!evidence.days.includes(day))evidence.days.push(day);}else evidence.negative++;
    s.byCard[id]={edition,stage,due,lastDay:day,difficulty:event.difficulty,outcome:event.outcome,
      recalled:event.recalled,risk:!!event.risk,dimensions:dims};
    s.receipts[event.id]=true;
  }
  function migrate(a,profile){
    const s=state(a);if(s.migrated)return;
    const cards=new Map(profile.decks.map(row=>[row.deck.deckId,new Map(row.deck.cards.map(c=>[c.id,c]))]));
    for(const event of [...profile.attempts].sort((x,y)=>x.at-y.at)){
      const card=cards.get(event.deckId)?.get(event.cardId);
      if(card&&profile.decks.find(row=>row.deck.deckId===event.deckId)?.deck.revision===1)record(a,event,card);
    }
    s.migrated=true;
  }
  function queue(profile,{preset='mixed',limit=20,time=Date.now(),weights={},examDays=null}={}){
    const a=profile.atlas,s=a.rpg?.learning??{byCard:{}},today=Atlas.currentDay(a,time);
    const pools={due:[],weak:[],new:[]},seen=new Set();
    for(const row of profile.decks.filter(r=>!r.archived))for(const card of row.deck.cards){
      const identity=Atlas.identity(card),id=key(row.deck.deckId,card.id);
      if(seen.has(identity.rewardKey))continue;seen.add(identity.rewardKey);
      const mem=s.byCard[id]?.edition===identity.edition?s.byCard[id]:null;
      const weight=Math.max(0,Math.min(10,Number(weights[card.module]??1)||0));
      const overdue=mem?today-mem.due:0;
      const bucket=!mem?'new':overdue>=0?'due':mem.outcome==='miss'||mem.outcome==='skip'||mem.recalled===false||mem.difficulty>=3?'weak':null;
      if(!bucket)continue;
      const score=(bucket==='due'?100+overdue*3:bucket==='weak'?60:10)+weight*3+(mem?.difficulty??0)*2+(examDays!==null&&examDays<30?5:0);
      pools[bucket].push({deckId:row.deck.deckId,card,score,bucket});
    }
    for(const list of Object.values(pools))list.sort((a,b)=>b.score-a.score||key(a.deckId,a.card.id).localeCompare(key(b.deckId,b.card.id)));
    limit=Math.max(1,Math.min(100,Number(limit)||20));
    if(preset!=='mixed'){
      const name={review:'due',weak:'weak',new:'new'}[preset];
      return name?pools[name].slice(0,limit):[];
    }
    const out=[];
    for(const [name,fraction] of [['due',.6],['weak',.25],['new',.15]])out.push(...pools[name].splice(0,Math.floor(limit*fraction)));
    out.push(...Object.values(pools).flat().sort((a,b)=>b.score-a.score).slice(0,limit-out.length));
    return out;
  }
  function rival(profile){
    const groups=new Map(),cards=new Map();
    for(const row of profile.decks.filter(r=>!r.archived))for(const card of row.deck.cards)cards.set(key(row.deck.deckId,card.id),{deckId:row.deck.deckId,card});
    for(const event of profile.attempts){
      if(event.outcome!=='miss'&&event.outcome!=='skip'&&event.recalled!==false)continue;
      const item=cards.get(key(event.deckId,event.cardId));if(!item)continue;
      const topic=item.card.topic.trim().toLocaleLowerCase('pt-BR');
      const g=groups.get(topic)??{topic:item.card.topic,errors:0,items:new Map(),gap:'Retenção'};
      g.errors++;g.items.set(key(event.deckId,event.cardId),item);
      if(event.risk)g.gap='Certeza indevida';
      else if(dimension(item.card)==='contrast')g.gap='Diferenciação';
      else if(dimension(item.card)==='application')g.gap='Aplicação';
      groups.set(topic,g);
    }
    return [...groups.entries()].sort((x,y)=>y[1].errors-x[1].errors||x[0].localeCompare(y[0])).slice(0,3)
      .map(([id,g])=>({...g,id,seed:Saga.hash(id)}));
  }
  function reviewRecords(profile,deckId){
    const a=profile.atlas,today=Atlas.currentDay(a),memory=a.rpg?.learning?.byCard??{};
    const valid=new Map();
    for(const row of profile.decks.filter(r=>!r.archived&&(!deckId||r.deck.deckId===deckId)))for(const card of row.deck.cards)
      valid.set(key(row.deck.deckId,card.id),card);
    const latest=new Map();
    for(const r of profile.attempts)if(valid.has(key(r.deckId,r.cardId)))latest.set(key(r.deckId,r.cardId),r);
    return [...latest.entries()].filter(([id,r])=>{
      const m=memory[id],card=valid.get(id);
      return m&&m.edition===Atlas.identity(card).edition&&(m.due<=today||m.outcome==='miss'||m.outcome==='skip'||m.recalled===false||m.difficulty>=3);
    }).map(([,r])=>r);
  }
  return {intervals,dimensions,dimension,state,record,migrate,queue,reviewRecords,rival};
})();
