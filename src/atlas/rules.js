const Atlas = (() => {
  const thresholds = [0,20,100,300];
  const formNames = ['Base','Chama Dourada','Tempestade Dourada','Juba da Aurora'];
  const catalog = [
    ['E01','Primeiro passo',1,'Primeiro cartão avaliado'],
    ['E02','Patrulha',1,'10 cartões diferentes avaliados'],
    ['E03','Mapa traçado',3,'60% de cobertura em um território com 8 cartões ativos'],
    ['R01','Primeiro retorno',1,'Primeira revisão agendada satisfatória'],
    ['R02','Virada',1,'Recupere 3 cartões diferentes em revisões agendadas'],
    ['C01','Dois amanheceres',1,'2 dias de estudo acumulados'],
    ['D01','Pedra firme',1,'Domine um cartão'],
    ['D02','Portal aceso',3,'Domine um território com 8 cartões ativos'],
    ['B01','Portão aberto',3,'Primeira vitória contra Balanço de Bronze'],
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
  const settingsForm=a=>a.formSelected??a.form;
  const actor=a=>a.claimed['char:rota']?'rota':null;
  function grant(a,id,at,seals=0) {
    if(a.claimed[id])return false;
    a.claimed[id]={at,seals};
    return true;
  }
  function claimForms(a,at) {
    let reached=null;
    for(let index=a.form+1;index<thresholds.length;index++){
      if(a.hits<thresholds[index])break;
      a.form=index;
      a.formSelected=null;
      grant(a,'form:rota:'+index,at);
      reached=index;
    }
    return reached;
  }
  function observeClock(a,at) {
    const current=day(at);
    if(a.dayMax===0 || current<=a.dayMax+2)a.dayMax=Math.max(current,a.dayMax);
    else a.pendingClock=current;
    return a.dayMax;
  }
  const currentDay=(a,time=Date.now())=>a.dayMax && day(time)>a.dayMax+2?a.dayMax:Math.max(a.dayMax,day(time));
  function ordered(a,data) {
    const results=[];
    for(const row of data.decks.filter(matches)){
      for(const card of row.deck.cards){
        const {edition,rewardKey}=identity(card);
        const mem=a.memory[row.deck.deckId+'/'+card.id];
        results.push({deckId:row.deck.deckId,card,rewardKey,mem:mem?.edition===edition?mem:null});
      }
    }
    return results;
  }
  function territory(a,data,time=Date.now()) {
    const now=currentDay(a,time);
    const unique=new Map();
    const pool=new Map();
    const due=new Map();
    for(const item of ordered(a,data)){
      const {mem,rewardKey,card}=item;
      const flags=unique.get(rewardKey)??{seen:false,mastered:false};
      if(mem){
        flags.seen=true;
        flags.mastered ||= now-mem.due<8 && mem.good>=(card.correct===null?3:2);
        if(card.correct!==null && !pool.has(rewardKey))pool.set(rewardKey,item);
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
    return {size,covered,mastered,coverage:size?Math.round(covered*100/size):0,mastery:size?Math.round(mastered*100/size):0,
      open:size>0 && covered*5>=size*3 && pool.size>=8,
      dominated:size>0 && covered*10>=size*9 && mastered*5>=size*4,
      pool:[...pool.values()],due:[...due.values()]};
  }
  function apply(a,data,r,card,{boss=false,legacy=false}={}) {
    if(Object.hasOwn(a.ledger,r.id))return a.ledger[r.id];
    const today=legacy?day(r.at):observeClock(a,r.at);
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
        grant(a,'char:rota',r.at);
      }
    }
    let form=null;
    if(equipped && r.outcome==='hit' && !use.form[rewardKey]){
      use.form[rewardKey]=true;
      daily.hits++;
      a.hits++;
      form=claimForms(a,r.at);
    }
    const satisfied=(r.outcome==='hit'||r.recalled===true)&&r.difficulty<=2;
    const source=a.memory[cardKey];
    const prev=source?.edition===edition?source:null;
    const first=!a.distinct[rewardKey];
    const eligible=!boss && !use.xp[rewardKey] && (!prev || today>=prev.due);
    let xp=0;
    if(eligible){
      use.xp[rewardKey]=true;
      a.distinct[rewardKey]=true;
      const values={hit:first?10:6,miss:first?2:1,skip:0,recall:r.recalled?(first?5:3):1};
      xp=daily.positive<40?Math.min(values[r.outcome],300-daily.xp):0;
      if(xp){daily.positive++;daily.xp+=xp;a.xp+=xp;}
      if(prev && satisfied){
        a.revised[rewardKey]=true;
        if(!prev.satisfied && prev.lastDay<today)a.recovered[rewardKey]=true;
      }
      if(card){
        const stage=prev?.stage??0;
        a.memory[cardKey]={edition,due:today+(satisfied?[1,3,7,14,30][stage]:1),
          stage:satisfied?Math.min(stage+1,4):0,good:satisfied?(prev?.good??0)+1:0,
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
    if(!legacy)evaluate(a,data,r.at);
    return receipt;
  }
  function evaluate(a,data,at=Date.now()) {
    const t=territory(a,data,at);
    const count=map=>Object.keys(map).length;
    const knowsCard=Object.values(a.memory).some(m=>m.good>=m.needed && currentDay(a,at)-m.due<8);
    const checks=[count(a.distinct)>=1,count(a.distinct)>=10,t.size>=8 && t.covered*5>=t.size*3,
      count(a.revised)>=1,count(a.recovered)>=3,a.validDays>=2,knowsCard,t.size>=8&&t.dominated,
      Object.values(a.runs).some(r=>r.status==='won')];
    checks.forEach((ready,i)=>{if(ready)grant(a,catalog[i][0],at,catalog[i][2]);});
    if(t.dominated)grant(a,'chest:vale',at);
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
    return a;
  }
  function missing(a) {
    const today=currentDay(a);
    if(!actor(a))return {main:'Faltam '+Math.max(0,20-(a.daily[today]?.answers??0))+' cartões hoje para liberar a Rota.',side:''};
    const from=Math.max(a.form+1,1);
    if(from>=thresholds.length)return {main:'Todas as formas da Rota conquistadas.',side:'Veja suas conquistas no Atlas.'};
    const n=Math.max(0,thresholds[from]-a.hits);
    return {main:(n===1?'Falta 1 acerto':'Faltam '+n+' acertos')+' para '+formNames[from]+'.',side:a.hits+' de '+thresholds[from]+' acertos com a Rota'};
  }
  function level(xp) {
    let result=1;
    for(let n=2;n<=50 && Math.round(14*(n-1)*(n-1)+36*(n-1))<=xp;n++)result=n;
    return result;
  }
  return {thresholds,formNames,catalog,day,currentDay,observeClock,blankAtlas,identity,matches,territory,apply,evaluate,
    legacyState,settingsForm,actor,missing,grant,level,check};
})();
