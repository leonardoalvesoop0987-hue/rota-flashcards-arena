const Learning=(()=>{
  const intervals=[1,3,7,14,30,60,90], dimensions=['recognition','recall','contrast','application'];
  const key=(deckId,cardId)=>deckId+'/'+cardId;
  function dimension(card,tag=null){
    if(dimensions.includes(tag))return tag;
    if(dimensions.includes(card.competency))return card.competency;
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
  function memory(a,deckId,card){
    const id=key(deckId,card.id),edition=Atlas.identity(card).edition;
    const current=a.rpg?.learning?.byCard?.[id];
    if(current)return current.edition===edition?{...current,good:current.good??current.stage,needed:current.needed??(card.correct===null?3:2)}:null;
    const old=a.memory?.[id];
    return old?.edition===edition?old:null;
  }
  function record(a,event,card,profile){
    const s=state(a);if(s.receipts[event.id]||!card)return;
    if(profile&&typeof Campaign!=='undefined')Campaign.observe(profile,event.deckId,card,event.at);
    const id=key(event.deckId,event.cardId),edition=Atlas.identity(card).edition,day=Atlas.currentDay(a,event.at);
    const old=s.byCard[id],prev=old?.edition===edition?{...old,good:old.good??old.stage}:null;
    if(prev?.lastAt>event.at){s.receipts[event.id]=true;return;}
    const good=event.outcome==='hit'||event.outcome==='recall'&&event.recalled===true;
    const eligible=!prev||day>=prev.due;
    const stage=good&&event.difficulty<=2?(eligible?Math.min((prev?.stage??0)+1,intervals.length):(prev?.stage??0)):good?(prev?.stage??0):0;
    // Uma tentativa antecipada correta conserva o prazo, mesmo com dificuldade alta.
    // Um erro antecipado pode aproximar a revisão, sem adiar um prazo anterior.
    const due=!eligible?(good?prev.due:Math.min(prev.due,day+1)):
      good&&event.difficulty<=2?day+intervals[Math.max(0,stage-1)]:day+1;
    const dims={...(prev?.dimensions??{})},dim=dimension(card,s.tags?.[id]);
    const evidence=dims[dim]??={days:[],positive:0,negative:0};
    if(good){evidence.positive++;if(!evidence.days.includes(day))evidence.days.push(day);}else evidence.negative++;
    const satisfied=good&&event.difficulty<=2;
    const count=satisfied?(eligible?(prev?.good??0)+1:prev?.good??1):good?(prev?.good??0):0;
    s.byCard[id]={edition,stage,due,good:count,needed:card.correct===null?3:2,satisfied,lastAt:event.at,lastDay:day,difficulty:event.difficulty,outcome:event.outcome,
      recalled:event.recalled,risk:!!event.risk,dimensions:dims};
    s.receipts[event.id]=true;
    if(profile){
      if(typeof Campaign!=='undefined')Campaign.observe(profile,event.deckId,card,event.at);
      const row=profile.decks.find(r=>r.deck.deckId===event.deckId);Atlas.evaluate(a,profile,event.at,Atlas.territoryKey(row));
    }
  }
  function recordObjective(profile,session,doc,q,answer,outcome,at){
    const s=state(profile.atlas);
    s.objective??={version:1,events:{}};
    const id=session.id+':'+q.id;
    if(s.objective.events[id])return false;
    const links=profile.activities.documents[doc.activityId].links??[];
    const mappings=links.filter(l=>l.revision===doc.revision).map(l=>({
      examId:l.examId,topics:(l.topics??[]).filter(t=>q.topicIds.includes(t.topicId))
    }));
    s.objective.events[id]={id,activityId:doc.activityId,revision:doc.revision,questionId:q.id,
      sessionId:session.id,disciplineId:q.disciplineId,topicIds:[...q.topicIds],outcome,
      difficulty:answer?.difficulty??null,at,dimension:'recognition',origin:session.origin,
      mappings};
    return true;
  }
  function migrate(a,profile){
    const s=state(a);
    const cards=new Map(profile.decks.map(row=>[row.deck.deckId,new Map(row.deck.cards.map(c=>[c.id,c]))]));
    for(const event of [...profile.attempts].sort((x,y)=>x.at-y.at)){
      if(s.receipts[event.id]||s.legacyEvidence?.[event.id])continue;
      const card=cards.get(event.deckId)?.get(event.cardId);
      if(card&&profile.decks.find(row=>row.deck.deckId===event.deckId)?.deck.revision===1)record(a,event,card);
      else {
        s.legacyEvidence??={};
        s.legacyEvidence[event.id]={...event,edition:null,reason:'Edição histórica desconhecida'};
      }
    }
    if(s.migrationVersion!==2){
      const latest=new Map();
      for(const event of [...profile.attempts].sort((x,y)=>x.at-y.at))latest.set(key(event.deckId,event.cardId),event);
      for(const [id,event] of latest){
        const legacy=a.memory?.[id],current=s.byCard[id],card=cards.get(event.deckId)?.get(event.cardId);
        if(!legacy||!card||legacy.edition!==Atlas.identity(card).edition||!current||legacy.lastDay<=current.lastDay)continue;
        delete s.receipts[event.id];record(a,event,card);
      }
      s.migrationVersion=2;
    }
    s.migrated=true;
  }
  function mark(a,deckId,cardId,dim){
    if(dim&&!dimensions.includes(dim))throw Error('Dimensão inválida.');
    const s=state(a);s.tags??={};const id=key(deckId,cardId);
    if(dim)s.tags[id]=dim;else delete s.tags[id];
  }
  function validate(a,profile){
    const s=a.rpg?.learning;if(s===undefined)return true;
    const object=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
    const nat=v=>Number.isSafeInteger(v)&&v>=0;
    const time=v=>Number.isSafeInteger(v)&&v>0&&v<=8640000000000000;
    if(!object(s)||s.version!==1||!object(s.byCard)||!object(s.receipts)||Object.values(s.receipts).some(v=>v!==true))return false;
    for(const m of Object.values(s.byCard)){
      if(!object(m)||typeof m.edition!=='string'||!nat(m.stage)||m.stage>intervals.length||!nat(m.due)||
        m.good!==undefined&&!nat(m.good)||m.needed!==undefined&&![2,3].includes(m.needed)||
        !nat(m.lastDay)||!Number.isInteger(m.difficulty)||m.difficulty<0||m.difficulty>4||
        !['hit','miss','skip','recall'].includes(m.outcome)||!object(m.dimensions))return false;
      for(const [dim,v] of Object.entries(m.dimensions))
        if(!dimensions.includes(dim)||!object(v)||!nat(v.positive)||!nat(v.negative)||!Array.isArray(v.days)||!v.days.every(nat))return false;
    }
    if(s.objective!==undefined){
      if(!object(s.objective)||s.objective.version!==1||!object(s.objective.events))return false;
      for(const [id,e] of Object.entries(s.objective.events)){
        const doc=profile.activities?.documents?.[e?.activityId]?.revisions?.[e?.revision]?.document;
        const q=doc?.questions.find(x=>x.id===e?.questionId);
        if(!object(e)||e.id!==id||!q||!time(e.at)||e.dimension!=='recognition'||
          !['hit','miss','skip','void'].includes(e.outcome)||!Array.isArray(e.topicIds)||
          !e.topicIds.every(t=>q.topicIds.includes(t))||!Array.isArray(e.mappings)||
          !(e.difficulty===null||Number.isInteger(e.difficulty)&&e.difficulty>=0&&e.difficulty<=4))return false;
      }
    }
    return true;
  }
  function queue(profile,{preset='mixed',limit=20,time=Date.now(),weights={},examDays=null,includeEarly=false,all=false}={}){
    const a=profile.atlas,s=a.rpg?.learning??{byCard:{}},today=Atlas.currentDay(a,time);
    const pools={due:[],weak:[],new:[],early:[]},representatives=new Map();
    const exams=a.rpg?.exams,exam=exams?.byId[exams.activeId];
    const days=examDays??(exam?Exams.ordinal(exam.date)-today:null);
    for(const row of profile.decks.filter(r=>!r.archived))for(const card of row.deck.cards){
      const identity=Atlas.identity(card),id=key(row.deck.deckId,card.id);
      const mem=memory(a,row.deck.deckId,card);
      const weight=Math.max(0,Math.min(10,Number(weights[card.module]??1)||0));
      const overdue=mem?today-mem.due:0;
      const bucket=!mem?'new':overdue>=0?'due':mem.outcome==='miss'||mem.outcome==='skip'||mem.recalled===false||mem.difficulty>=3?'weak':'early';
      const examWeight=exam?.deckIds.includes(row.deck.deckId)?Math.min(20,Exams.topicWeight(profile,exam,row.deck.deckId,card)):0;
      const urgency=days!==null&&days>=0?Math.max(0,30-days)/3:0;
      const score=(bucket==='due'?100+overdue*3:bucket==='weak'?60:bucket==='new'?10:0)+weight*3+(mem?.difficulty??0)*2+examWeight*(1+urgency);
      const candidate={deckId:row.deck.deckId,card,score,bucket};
      const previous=representatives.get(identity.rewardKey);
      const priority={due:3,weak:2,early:1,new:0};
      if(!previous||priority[bucket]>priority[previous.bucket]||priority[bucket]===priority[previous.bucket]&&
        (score>previous.score||score===previous.score&&key(candidate.deckId,card.id).localeCompare(key(previous.deckId,previous.card.id))<0))
        representatives.set(identity.rewardKey,candidate);
    }
    for(const item of representatives.values())if(item.bucket!=='early'||includeEarly&&preset==='mixed')pools[item.bucket].push(item);
    for(const list of Object.values(pools))list.sort((a,b)=>b.score-a.score||key(a.deckId,a.card.id).localeCompare(key(b.deckId,b.card.id)));
    limit=all?Number.MAX_SAFE_INTEGER:Math.max(1,Math.min(100,Number(limit)||20));
    if(preset!=='mixed'){
      const name={review:'due',weak:'weak',new:'new'}[preset];
      return name?pools[name].slice(0,limit):[];
    }
    const out=[];
    for(const [name,fraction] of [['due',.6],['weak',.25],['new',.15]])out.push(...pools[name].splice(0,Math.floor(limit*fraction)));
    out.push(...Object.values(pools).flat().sort((a,b)=>b.score-a.score||
      key(a.deckId,a.card.id).localeCompare(key(b.deckId,b.card.id))).slice(0,limit-out.length));
    return out;
  }
  function rival(profile,{history=false}={}){
    const groups=new Map(),cards=new Map();
    for(const row of profile.decks.filter(r=>!r.archived))for(const card of row.deck.cards)cards.set(key(row.deck.deckId,card.id),{deckId:row.deck.deckId,card});
    for(const event of [...profile.attempts].sort((a,b)=>a.at-b.at)){
      const item=cards.get(key(event.deckId,event.cardId));if(!item)continue;
      const id=JSON.stringify([item.deckId,item.card.module,item.card.topic]).toLocaleLowerCase('pt-BR');
      const g=groups.get(id)??{topic:item.card.topic,errors:0,items:new Map(),gap:'Retenção',days:new Set()};
      const bad=event.outcome==='miss'||event.outcome==='skip'||event.recalled===false;
      if(bad){
        g.errors++;g.days.clear();g.items.set(key(event.deckId,event.cardId),item);
        const label=[item.card.kind,item.card.cognitiveLevel,...(item.card.tags??[])].join(' ').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
        g.gap=event.risk?'Certeza indevida':/prazo|data/.test(label)?'Prazos':/exce[cç]/.test(label)?'Exceções':
          /calcul/.test(label)?'Cálculo':dimension(item.card)==='contrast'?'Diferenciação':dimension(item.card)==='application'?'Aplicação':'Retenção';
      }else if(event.outcome==='hit'||event.recalled===true){
        g.days.add(Atlas.day(event.at));
        if(g.days.size>=3&&g.errors>=3)g.recoveredAt??=event.at;
      }
      groups.set(id,g);
    }
    return [...groups.entries()].filter(([,g])=>g.errors>=3&&(history||g.days.size<3)).sort((x,y)=>y[1].errors-x[1].errors||x[0].localeCompare(y[0])).slice(0,history?100:3)
      .map(([id,g])=>({...g,id,seed:Saga.hash(id),remaining:Math.max(0,3-g.days.size),recovered:g.days.size>=3}));
  }
  function confidence(profile){
    const rows=profile.attempts.filter(r=>r.risk===true&&r.outcome!=='skip');
    const hits=rows.filter(r=>r.outcome==='hit'||r.recalled===true).length;
    return {samples:rows.length,hits,misses:rows.length-hits,accuracy:rows.length?Math.round(100*hits/rows.length):null};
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
  return {intervals,dimensions,dimension,state,memory,mark,record,recordObjective,validate,migrate,queue,reviewRecords,rival,confidence};
})();
