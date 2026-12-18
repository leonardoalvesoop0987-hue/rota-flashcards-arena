const Atlas = (() => {
  const thresholds = [0,10,100,300];
  const formNames = ['Base','Chama Dourada','Tempestade Dourada','Juba da Aurora'];
  const roster = [
    ['rota','Rota',0,'Rajada de fogo',['Base','Chama Dourada','Tempestade Dourada','Juba da Aurora']],
    ['lume','Lume',2,'Tempestade de penas de metal',['Capuz improvisado','Vigia Mascarada','Operação Noturna','Asa Mecânica']],
    ['dorso','Dorso',4,'Míssil de dorso',['Sucata','Armadura','Propulsores','Mecha']],
    ['vertice','Vértice',7,'Mil golpes num piscar',['Largada','Linha de Luz','Relâmpago','Cometa Vivo']],
    ['guara','Guará',10,'Garras de energia verde',['Treino','Vórtice Roxo','Raio de Prata','Supremo Jade']],
    ['bento','Bento',14,'Chinelada sísmica',['Zen','Marombada','Gigante','Colosso']],
    ['nara','Nara',18,'Anéis de luz',['Lanterna','Baliza de Jade','Órbita Dupla','Aurora de Seda']],
  ].map(([id,name,days,attack,names])=>({id,name,days,attack,names}));
  const character=id=>roster.find(hero=>hero.id===id)??roster[0];
  const catalog = [
    ['E01','Primeiro passo',1,'Primeiro cartão avaliado'],
    ['E02','Patrulha',1,'10 cartões diferentes avaliados'],
    ['E03','Mapa traçado',3,'60% de cobertura em um território com 8 cartões ativos'],
    ['R01','Primeiro retorno',1,'Primeira revisão agendada satisfatória'],
    ['R02','Virada',1,'Recupere 3 cartões diferentes em revisões agendadas'],
    ['C01','Dois amanheceres',1,'2 dias de estudo acumulados'],
    ['D01','Pedra firme',1,'Domine um cartão'],
    ['D02','Portal aceso',3,'Domine um território com 8 cartões ativos'],
    ['B01','Portão aberto',3,'Primeira vitória contra um guardião'],
    ['S01','Depois do erro',1,'Conquista secreta'],
  ];
  const zone = new Intl.DateTimeFormat('en-CA',{timeZone:'America/Fortaleza',year:'numeric',month:'2-digit',day:'2-digit'});
  const day = time => {
    const parts = Object.fromEntries(zone.formatToParts(time).map(p=>[p.type,p.value]));
    return Math.floor(Date.UTC(parts.year,parts.month-1,parts.day)/86400000);
  };
  const text = value => value.normalize('NFC').replace(/\r\n?/g,'\n').trim();
  const normalize = value => text(value).normalize('NFKD').toLowerCase().replace(/\p{M}|\p{P}/gu,'').replace(/\s+/g,' ');
  const matches = row => !row.archived && /contabil|contas publicas|mcasp|pcasp|afo|cas p/.test(normalize([row.deck.subject,row.deck.title].join(' ')));
  const subjectKey=value=>value.normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('pt-BR').trim().replace(/\s+/g,' ');
  function territoryKey(row) {
    if(!row||row.archived)return null;
    const subject=row.deck.subject.trim();
    const legacyExample=row.deck.deckId==='rota-contabilidade-publica-consolidado-30-v1'&&subjectKey(subject)==='revisao para concursos';
    if(legacyExample||(subject?subjectKey(subject)==='contabilidade publica':matches(row)))return 'vale';
    return 'subject:'+subjectKey(subject||row.deck.title);
  }
  const territoryKeys=data=>[...new Set(['vale',...data.decks.map(territoryKey).filter(Boolean)])];
  const stringify = JSON.stringify;
  const mapAnswer=(answer,map)=>typeof answer==='string'?map(answer):[
    map(answer.intro??''),answer.headers.map(map),answer.rows.map(row=>row.map(map)),map(answer.extra??''),
  ];
  const cards = new WeakMap();
  function identity(card) {
    if(cards.has(card))return cards.get(card);
    const correct=card.correct===null?'':text(card.options[card.correct]);
    const info={
      rewardKey:stringify([card.correct===null?'recall':'objective',normalize(card.prompt),mapAnswer(card.answer,normalize),normalize(correct)]),
      edition:stringify([card.kind,text(card.prompt),mapAnswer(card.answer,text),card.options.map(text).sort(),correct]),
    };
    cards.set(card,info);
    return info;
  }
  function blankAtlas() {
    return {version:2,dayMax:0,pendingClock:0,ledger:{},memory:{},used:{},daily:{},claimed:{},
      distinct:{},revised:{},recovered:{},retainedLegacy:{},hits:0,xp:0,validDays:0,form:0,formSelected:null,
      runs:{},activeRun:null,sessionChains:{},sessionXp:{},legacyUnknown:0,migrated:false};
  }
  const check=(ok,message)=>{if(!ok)throw new Error(message);};
  const owns=(a,id)=>roster.some(hero=>hero.id===id&&(a.validDays>=hero.days||!!a.claimed['char:'+id]));
  const dayLabel=n=>n+(n===1?' dia de estudo':' dias de estudo');
  const meritTargets=[0,20,40,70,100,140,180];
  function meritScore(a,id=null){
    const m=id?a.merit?.actors?.[id]:a.merit;
    return Object.keys(m?.cards??{}).length+2*Object.keys(m?.recalls??{}).length+Object.keys(m?.reviews??{}).length;
  }
  function recordMerit(a,id,key,day,recall,scheduled,at){
    const all=a.merit??={cards:{},recalls:{},reviews:{},actors:{}};
    const actor=all.actors[id]??={cards:{},recalls:{},reviews:{}};
    for(const m of [all,actor]){
      m.cards[key]=true;
      if(recall)m.recalls[key]=true;
      if(scheduled)m.reviews[JSON.stringify([key,day])]=true;
    }
    const score=meritScore(a);
    for(const [i,hero] of roster.entries())if(score>=meritTargets[i])grant(a,'char:'+hero.id,at);
  }
  const nextHero=a=>roster.find(hero=>!owns(a,hero.id));
  const heroGoal=a=>{
    const hero=nextHero(a);
    if(!hero)return 'Elenco completo.';
    const n=hero.days-a.validDays;
    return (n===1?'Falta ':'Faltam ')+dayLabel(Math.max(0,n))+' para liberar '+hero.name+'. Mérito '+
      meritScore(a)+'/'+meritTargets[roster.indexOf(hero)]+'.';
  };
  const actor=a=>a.equippedActor&&owns(a,a.equippedActor)?a.equippedActor:owns(a,'rota')?'rota':null;
  const reached=(a,id)=>id==='rota'?a.form:a.characterProgress?.[id]?.form??0;
  const actorHits=(a,id)=>id==='rota'?a.hits:a.characterProgress?.[id]?.hits??0;
  const settingsForm=(a,id=actor(a)??'rota')=>id==='rota'?a.formSelected??a.form:
    a.characterProgress?.[id]?.selected??reached(a,id);
  function grant(a,id,at,seals=0) {
    if(a.claimed[id]||a.replayClaims?.[id])return false;
    a.claimed[id]={at,seals};
    return true;
  }
  function claimForms(a,id,at) {
    let current=reached(a,id);
    let unlocked=null;
    while(current+1<thresholds.length&&Math.max(actorHits(a,id),meritScore(a,id))>=thresholds[current+1]){
      unlocked=++current;
      grant(a,'form:'+id+':'+current,at);
    }
    if(unlocked===null)return null;
    if(id==='rota'){a.form=current;a.formSelected=null;}
    else{a.characterProgress[id].form=current;a.characterProgress[id].selected=null;}
    return unlocked;
  }
  function equip(a,id,form) {
    check(roster.some(item=>item.id===id)&&owns(a,id)&&Number.isInteger(form)&&form>=0&&form<=reached(a,id),'Forma ainda bloqueada.');
    a.equippedActor=id;
    if(id==='rota')a.formSelected=form;
    else {
      a.characterProgress??={};
      (a.characterProgress[id]??={hits:0,form:0}).selected=form;
    }
  }
  function observeClock(a,at) {
    const current=day(at);
    if(a.dayMax===0 || current<=a.dayMax+2)a.dayMax=Math.max(current,a.dayMax);
    else a.pendingClock=current;
    return a.dayMax;
  }
  const currentDay=(a,time=Date.now())=>a.dayMax && day(time)>a.dayMax+2?a.dayMax:Math.max(a.dayMax,day(time));
  const memoryFor=(a,deckId,card)=>typeof Learning!=='undefined'?Learning.memory(a,deckId,card):a.memory?.[deckId+'/'+card.id];
  function ordered(a,data,key) {
    const results=[];
    for(const row of data.decks.filter(row=>territoryKey(row)===key)){
      for(const card of row.deck.cards){
        const {edition,rewardKey}=identity(card);
        const mem=memoryFor(a,row.deck.deckId,card);
        results.push({deckId:row.deck.deckId,card,rewardKey,mem:mem?.edition===edition?mem:null});
      }
    }
    return results;
  }
  // Projeção de leitura por conteúdo canônico, com memória da edição de origem.
  function project(a,items,time=Date.now()){
    const today=currentDay(a,time),unique=new Map();
    for(const item of items){
      const {card,deckId}=item,{rewardKey}=identity(card),mem=memoryFor(a,deckId,card);
      const due=!!mem&&mem.due<=today;
      const weak=!!mem&&(mem.outcome==='miss'||mem.outcome==='skip'||mem.recalled===false||mem.difficulty>=3);
      const active=!!mem&&!due&&mem.good>=(card.correct===null?3:2);
      const legacy=!!mem&&today-mem.due<8&&mem.good>=(card.correct===null?3:2);
      const rank=due?3:weak?2:mem?1:0;
      const next={deckId,card,mem,due,weak,active,legacy,rank};
      const old=unique.get(rewardKey);
      if(!old||rank>old.rank||rank===old.rank&&(
        (mem?.due??Infinity)<(old.mem?.due??Infinity)||
        (mem?.due??Infinity)===(old.mem?.due??Infinity)&&
          (deckId+'/'+card.id).localeCompare(old.deckId+'/'+old.card.id)<0))unique.set(rewardKey,next);
    }
    const values=[...unique.values()],count=fn=>values.filter(fn).length;
    return {total:values.length,seen:count(x=>!!x.mem),mastered:count(x=>x.active),
      historical:count(x=>x.legacy),due:count(x=>x.due),weak:count(x=>x.weak),
      objectives:count(x=>x.card.correct!==null),objectiveSeen:count(x=>x.card.correct!==null&&!!x.mem),items:values};
  }
  function territory(a,data,time=Date.now(),key='vale') {
    const now=currentDay(a,time);
    const unique=new Map();
    const pool=new Map();
    const due=new Map();
    const objectives=new Set();
    for(const item of ordered(a,data,key)){
      const {mem,rewardKey,card}=item;
      if(card.correct!==null)objectives.add(rewardKey);
      const flags=unique.get(rewardKey)??{seen:false,mastered:false};
      if(mem){
        flags.seen=true;
        flags.mastered ||= now-mem.due<8 && mem.good>=(card.correct===null?3:2);
        if(!pool.has(rewardKey))pool.set(rewardKey,item);
        if(mem.due<=now && (!due.has(rewardKey)||due.get(rewardKey).mem.due>mem.due))due.set(rewardKey,item);
      }
      unique.set(rewardKey,flags);
    }
    let covered=0,mastered=0;
    for(const flag of unique.values()){
      covered+=Number(flag.seen);
      mastered+=Number(flag.mastered);
    }
    const size=unique.size;
    const projection=project(a,ordered(a,data,key),time);
    return {size,covered,mastered,activeMastered:projection.mastered,
      activeMastery:size?Math.round(projection.mastered*100/size):0,
      activeDominated:size>0&&covered*10>=size*9&&projection.mastered*5>=size*4,
      coverage:size?Math.round(covered*100/size):0,mastery:size?Math.round(mastered*100/size):0,
      open:size>0 && covered*5>=size*3 && pool.size>=Math.min(8,Math.max(3,size)),
      dominated:size>0 && covered*10>=size*9 && mastered*5>=size*4,
      objectives:objectives.size,pool:[...pool.values()],due:[...due.values()]};
  }
  function giveRotaHistory(a,profile) {
    if(a.rotaCreditVersion===1)return;
    const lookup=new Map(profile.decks.map(row=>[row.deck.deckId,new Map(row.deck.cards.map(card=>[card.id,card]))]));
    const events=[...profile.attempts,...Object.values(a.runs).flatMap(run=>run.responses.map((event,i)=>({...event,id:'boss:'+run.id+':'+i})))];
    const dates=new Map();
    for(const event of events.sort((x,y)=>x.at-y.at)){
      if(event.outcome!=='hit')continue;
      const receipt=a.ledger[event.id];
      const date=receipt?.day??day(event.at);
      const card=lookup.get(event.deckId)?.get(event.cardId);
      const rewardKey=card?identity(card).rewardKey:'legacy:'+event.deckId+'/'+event.cardId;
      if(!dates.has(date))dates.set(date,new Map());
      const keys=dates.get(date);
      if(!keys.has(rewardKey)||!keys.get(rewardKey))keys.set(rewardKey,receipt?.actor??null);
    }
    let hits=0;
    for(const [date,keys] of dates){
      const used=a.used[date]??={xp:{},answered:{},form:{}};
      for(const [key,who] of keys){
        if(who&&who!=='rota')continue;
        hits++;
        used.form[key]=true;
      }
    }
    a.hits=Math.max(a.hits,hits);
    const chosen=a.formSelected;
    claimForms(a,'rota',Date.now());
    if(chosen!==null)a.formSelected=chosen;
    a.rotaCreditVersion=1;
  }
  function creditTerms(a,deckId,card,today,boss=false) {
    const cardKey=deckId+'/'+card.id;
    const {rewardKey,edition}=identity(card);
    const mem=memoryFor(a,deckId,card);
    const prev=mem?.edition===edition?mem:null;
    const eligible=!boss&&!a.used[today]?.xp?.[rewardKey]&&(!prev||today>=prev.due);
    const first=!a.distinct[rewardKey];
    const daily=a.daily[today];
    const cap=eligible&&(daily?.positive??0)<40?Math.max(0,300-(daily?.xp??0)):0;
    return {prev,eligible,first,cap};
  }
  function riskQuote(a,deckId,card,time=Date.now()) {
    const {cap,first}=creditTerms(a,deckId,card,currentDay(a,time));
    const hit=Math.min(first?10:6,cap);
    const miss=Math.min(first?2:1,cap);
    return {hit:2*hit,miss:Math.max(-a.xp,miss-3*hit),eligible:hit>0};
  }
  const dailyGoal=(a,time=Date.now())=>Math.min(20,a.daily[currentDay(a,time)]?.answers??0);
  function apply(a,data,r,card,{boss=false,legacy=false}={}) {
    if(Object.hasOwn(a.ledger,r.id))return a.ledger[r.id];
    const today=legacy?day(r.at):observeClock(a,r.at);
    if(a.replayLedger?.[r.id])return {xp:0,form:null,actor:null,eligible:false,day:today};
    if(legacy)a.dayMax=Math.max(a.dayMax,today);
    const equipped=legacy?null:actor(a);
    const cardKey=r.deckId+'/'+r.cardId;
    const {rewardKey,edition}=card?identity(card):{rewardKey:'legacy:'+cardKey,edition:null};
    const use=a.used[today]??= {xp:{},answered:{},form:{}};
    const daily=a.daily[today]??={answers:0,hits:0,positive:0,xp:0};
    if(r.outcome!=='skip' && !use.answered[rewardKey]){
      use.answered[rewardKey]=true;
      if(++daily.answers===20){
        a.validDays++;
        grant(a,'day:'+today,r.at,1);
        for(const hero of roster)if(a.validDays>=hero.days)grant(a,'char:'+hero.id,r.at);
      }
    }
    let form=null;
    const formEvidence=r.outcome==='hit'||r.outcome==='recall'&&r.recalled===true&&r.difficulty<=2&&card&&
      creditTerms(a,r.deckId,card,today,boss).eligible;
    if(equipped && formEvidence && !use.form[rewardKey]){
      use.form[rewardKey]=true;
      daily.hits++;
      const previous=card?memoryFor(a,r.deckId,card):null;
      if(!legacy&&card&&!boss)recordMerit(a,equipped,rewardKey,today,r.outcome==='recall',!!previous&&today>=previous.due,r.at);
      if(equipped==='rota')a.hits++;
      else {
        a.characterProgress??={};
        (a.characterProgress[equipped]??={hits:0,form:0,selected:null}).hits++;
      }
      form=claimForms(a,equipped,r.at);
    }
    const satisfied=(r.outcome==='hit'||r.recalled===true)&&r.difficulty<=2;
    const {prev,first,eligible,cap}=card?creditTerms(a,r.deckId,card,today,boss):{
      prev:null,first:!a.distinct[rewardKey],eligible:!boss&&!use.xp[rewardKey],
      cap:daily.positive<40?300-daily.xp:0,
    };
    let xp=0;
    if(eligible){
      use.xp[rewardKey]=true;
      a.distinct[rewardKey]=true;
      const values={hit:first?10:6,miss:first?2:1,skip:0,recall:r.recalled?(first?5:3):1};
      const base=Math.min(values[r.outcome],cap);
      const rightCredit=Math.min(values.hit,cap);
      if(base){daily.positive++;daily.xp+=base;}
      const before=a.xp;
      const riskDelta=!r.risk?0:r.outcome==='hit'?rightCredit:r.outcome==='miss'?-3*rightCredit:0;
      a.xp=Math.max(0,before+base+riskDelta);
      a.peakXp=Math.max(a.peakXp??before,a.xp);
      xp=a.xp-before;
      if(prev && satisfied){
        a.revised[rewardKey]=true;
        if(!prev.satisfied && prev.lastDay<today){
          a.recovered[rewardKey]=true;
          if(!legacy&&!boss){
            a.recoveryEvidence??={};
            a.recoveryEvidence[r.id]={day:today,key:rewardKey,edition};
          }
        }
      }
      if(card&&(legacy||typeof Learning==='undefined')){
        const stage=prev?.stage??0;
        a.memory[cardKey]={edition,due:today+(satisfied?[1,3,7,14,30,60,90][Math.min(stage,6)]:1),
          stage:satisfied?Math.min(stage+1,6):0,good:satisfied?(prev?.good??0)+1:0,
          satisfied,needed:card.correct===null?3:2,lastDay:today,difficulty:r.difficulty};
      }
    }
    if(!boss){
      const session='id:'+r.sessionId;
      a.sessionXp[session]=(a.sessionXp[session]??0)+xp;
      const chain=a.sessionChains[session]??={afterMiss:false,hits:0};
      if(r.outcome==='miss'){chain.afterMiss=true;chain.hits=0;}
      else if(r.outcome==='hit'&&chain.afterMiss){
        if(++chain.hits===3)grant(a,'S01',r.at,1);
      }else{chain.afterMiss=false;chain.hits=0;}
    }
    const receipt={xp,form,actor:equipped,eligible,day:today};
    a.ledger[r.id]=receipt;
    if(!legacy){
      if(card&&typeof Learning!=='undefined')Learning.record(a,r,card,data);
      else evaluate(a,data,r.at,territoryKey(data.decks.find(row=>row.deck.deckId===r.deckId)));
    }
    return receipt;
  }
  function evaluate(a,data,at=Date.now(),key=null) {
    const keys=key?[key]:territoryKeys(data);
    const territories=keys.map(key=>({key,...territory(a,data,at,key)}));
    const count=map=>Object.keys(map).length;
    const knowsCard=data.decks.some(row=>row.deck.cards.some(card=>{
      const m=memoryFor(a,row.deck.deckId,card);return m&&m.good>=m.needed&&currentDay(a,at)-m.due<8;
    }));
    const checks=[count(a.distinct)>=1,count(a.distinct)>=10,territories.some(t=>t.size>=8&&t.covered*5>=t.size*3),
      count(a.revised)>=1,count(a.recovered)>=3,a.validDays>=2,knowsCard,territories.some(t=>t.size>=8&&t.dominated),
      Object.values(a.runs).some(r=>r.status==='won')];
    checks.forEach((ready,i)=>{if(ready)grant(a,catalog[i][0],at,catalog[i][2]);});
    for(const t of territories)if(t.dominated)grant(a,'chest:'+t.key,at);
    settleChests(a,at);
  }
  function legacyState(data) {
    const a=blankAtlas();
    const deckIndex=new Map(data.decks.map(r=>[r.deck.deckId,r.deck]));
    const ordered=[...data.attempts].sort((p,q)=>p.at-q.at||p.id.localeCompare(q.id));
    for(const r of ordered){
      const deck=deckIndex.get(r.deckId);
      const card=deck?.revision===1?deck.cards.find(c=>c.id===r.cardId):null;
      if(!card)a.legacyUnknown++;
      apply(a,data,r,card,{legacy:true});
    }
    const legacyRank=rank(data).form;
    if(legacyRank>0){
      a.form=legacyRank;
      for(let i=1;i<=legacyRank;i++)grant(a,'form:rota:'+i,ordered.at(-1)?.at??Date.now());
    }
    a.migrated=true;
    if(ordered.length)evaluate(a,data,ordered.at(-1).at);
    giveRotaHistory(a,data);
    reconcileSeals(a);
    return a;
  }
  function missing(a) {
    const id=actor(a);
    const from=reached(a,id)+1,hits=Math.max(actorHits(a,id),meritScore(a,id));
    const nextCharacter=nextHero(a)?heroGoal(a):'';
    if(from>=thresholds.length)return {main:nextCharacter||'Todas as formas do personagem conquistadas.',side:''};
    const n=thresholds[from]-hits;
    return {main:(n===1?'Falta 1 ponto':'Faltam '+n+' pontos')+' para '+character(id).names[from]+'.',
      side:hits+'/'+thresholds[from]+' acertos ou mérito · '+character(id).name};
  }
  const sealCount=a=>Object.values(a.claimed).reduce((sum,item)=>sum+item.seals,0);
  const sealsLeft=a=>5-sealCount(a)%5;
  const cosmeticTypes=['aura','pose','scene'];
  const cosmeticNames=['Aura Boreal','Pose de Investida','Cenário do Crepúsculo'];
  function cosmetic(index) {
    const slot=(index-1)%3, edition=Math.ceil(index/3);
    return {index,type:cosmeticTypes[slot],name:cosmeticNames[slot]+(edition>1?' '+edition:''),
      hue:(165+39*(index-1))%360};
  }
  function settleChests(a,at=Date.now()) {
    const total=Math.floor(sealCount(a)/5);
    for(let i=1;i<=total;i++)grant(a,'cosmetic:'+i,at);
  }
  function reconcileSeals(a,at=Date.now()) {
    if(a.sealVersion!==1){
      for(const [date,log] of Object.entries(a.daily)){
        if(log.answers>=20)grant(a,'day:'+date,at,1);
      }
      a.sealVersion=1;
    }
    settleChests(a,at);
  }
  function equipCosmetic(a,type,index) {
    check(cosmeticTypes.includes(type)&&(index===0||
      Number.isSafeInteger(index)&&index>0&&a.claimed['cosmetic:'+index]&&cosmetic(index).type===type),
      'Cosmético ainda bloqueado.');
    a.cosmetics??={};
    a.cosmetics[type]=index;
  }
  function guardMissing(t) {
    return Math.max(0,Math.ceil(t.size*.6)-t.covered,Math.min(8,Math.max(3,t.size))-t.pool.length);
  }
  function achievementProgress(a,data,at=Date.now()) {
    const territories=territoryKeys(data).map(key=>territory(a,data,at,key));
    const closest=score=>territories.map(score).sort((x,y)=>y[0]/y[1]-x[0]/x[1])[0];
    const explored=closest(t=>[t.size>=8?t.covered:Math.min(t.covered,4),Math.ceil(Math.max(8,t.size)*.6)]);
    const mastered=closest(t=>[Math.min(t.covered,Math.floor(t.mastered*9/8)),Math.ceil(Math.max(8,t.size)*.9)]);
    const count=map=>Object.keys(map).length;
    const known=data.decks.some(row=>row.deck.cards.some(card=>{
      const m=memoryFor(a,row.deck.deckId,card);return m&&m.good>=m.needed&&currentDay(a,at)-m.due<8;
    }));
    const values=[[count(a.distinct),1],[count(a.distinct),10],explored,
      [count(a.revised),1],[count(a.recovered),3],[a.validDays,2],[Number(known),1],
      mastered,
      [0,1],[0,1]];
    return catalog.map(([id,name,seals,rule],i)=>{
      const done=!!a.claimed[id];
      const [count,goal]=values[i];
      return {id,name,seals,rule,done,total:goal,current:done?goal:Math.min(count,goal)};
    }).sort((x,y)=>Number(x.done)-Number(y.done)||y.current/y.total-x.current/x.total);
  }
  function level(xp) {
    let result=1;
    for(let n=2;n<=50 && Math.round(14*(n-1)*(n-1)+36*(n-1))<=xp;n++)result=n;
    return result;
  }
  const levelFor=a=>level(Math.max(a.xp,a.peakXp??0));
  return {thresholds,formNames,catalog,day,currentDay,observeClock,blankAtlas,identity,memoryFor,project,matches,territory,apply,evaluate,
    legacyState,settingsForm,actor,missing,grant,level,levelFor,check,roster,character,owns,reached,equip,giveRotaHistory,riskQuote,dailyGoal,dayLabel,heroGoal,actorHits,meritScore,meritTargets,sealCount,sealsLeft,cosmeticTypes,cosmetic,settleChests,reconcileSeals,equipCosmetic,guardMissing,achievementProgress,territoryKey,territoryKeys};
})();
