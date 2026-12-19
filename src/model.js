const DEFAULT_VOLUME = 80;
const xpFor = (outcome, streak) => outcome==='hit'?10+(streak%3===0?5:0):0;

const {DECK,validateDeck} = (() => {

const DECK = 'rota-flashcards.deck';
const str = v => typeof v === 'string' && v.trim().length > 0;
const chars = /^[a-z0-9][a-z0-9-]{0,95}$/;
const idOK = v => typeof v === 'string' && chars.test(v);
const obj = v => v && typeof v === 'object' && !Array.isArray(v);
const check = (condition, message) => {if (!condition) throw new Error(message);};
const strOrEmpty = v => typeof v === 'string';
const index = (value, limit) => Number.isInteger(value) && value >= 0 && value < limit;
const unique = values => new Set(values).size === values.length;

function validateDeck(input) {
  check(obj(input) && input.format===DECK && input.schemaVersion===1,'Formato de baralho incompatível. Escolha um arquivo .flashcards.json na versão 1.');
  check(idOK(input.deckId) && Number.isSafeInteger(input.revision) && input.revision>0 &&
    str(input.title) && strOrEmpty(input.subject) && strOrEmpty(input.source),'Confira o identificador, a revisão e o título do baralho.');
  check(Array.isArray(input.cards) && input.cards.length && unique(input.cards.map(card=>card?.id)),'O baralho precisa de cartões com IDs únicos.');
  const cards = input.cards.map((card,i)=>{
    const where='Cartão '+(i+1);
    check(obj(card) && idOK(card.id) && [card.module,card.topic,card.kind,card.prompt,card.source].every(str),where+': preencha os campos do cartão.');
    let answer=card.answer;
    if (!str(answer)) {
      check(obj(answer) && Array.isArray(answer.headers) && answer.headers.length && answer.headers.every(str) &&
        Array.isArray(answer.rows) && answer.rows.length && answer.rows.every(row=>Array.isArray(row) && row.length===answer.headers.length && row.every(strOrEmpty)) &&
        (answer.intro===undefined || strOrEmpty(answer.intro)) && (answer.extra===undefined || strOrEmpty(answer.extra)),where+': tabela inválida.');
      answer={...answer,headers:answer.headers,rows:answer.rows};
    }
    const options=card.options;
    check(Array.isArray(options) && (options.length===0 && card.correct===null ||
      options.length>=2 && options.length<=5 && options.every(str) &&
      unique(options.map(value=>value.trim().toLocaleLowerCase())) && index(card.correct,options.length)),where+': alternativas ou gabarito inválidos.');
    const metadata={};
    for(const key of ['competency','cognitiveLevel','sourceVersion']){
      if(card[key]!==undefined){check(str(card[key])||key==='sourceVersion'&&Number.isSafeInteger(card[key]),where+': metadado inválido.');metadata[key]=card[key];}
    }
    for(const key of ['tags','examRefs']){
      if(card[key]!==undefined){check(Array.isArray(card[key])&&card[key].every(str),where+': lista de metadados inválida.');metadata[key]=[...card[key]];}
    }
    return {...card,id:card.id,module:card.module,topic:card.topic,kind:card.kind,prompt:card.prompt,answer,source:card.source,options,correct:card.correct,...metadata};
  });
  return {...input,format:DECK,schemaVersion:1,deckId:input.deckId,revision:input.revision,title:input.title,
    subject:input.subject,source:input.source,cards};
}

return {DECK,validateDeck};
})();
const {BACKUP,labels,forms,blank,validateBackup,makeBackup,compareDeck,applyDeck,reviewQueue,begin,beginMixed,reveal,recall,grade,rank,equipped,missions,sessionAchievements,summarize} = (() => {

const BACKUP = 'rota-flashcards.backup';
const labels = ['Muito fácil','Fácil','Mediano','Difícil','Muito difícil'];
const forms = [
  {name:'Forma base', at:0, detail:'A Rota estuda com o grimório em mãos.'},
  {name:'Sayajin 1', at:3, detail:'Cabelo dourado, aura de fogo e uma onda de energia.'},
  {name:'Sayajin 2', at:6, detail:'Picos mais altos, aura azul e descargas elétricas.'},
  {name:'Sayajin 3', at:9, detail:'Juba dourada, aura dupla e o grimório aberto como escudo.'},
];
const str = v => typeof v === 'string' && v.trim().length > 0;
const chars = /^[a-z0-9][a-z0-9-]{0,95}$/;
const idOK = v => typeof v === 'string' && chars.test(v);
const obj = v => v && typeof v === 'object' && !Array.isArray(v);
const validTime = v => typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= 8640000000000000;
const check = (condition, message) => {if (!condition) throw new Error(message);};
const index = (value, limit) => Number.isInteger(value) && value >= 0 && value < limit;
const unique = values => new Set(values).size === values.length;
const uid = () => globalThis.crypto?.randomUUID?.() ?? 'r-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const pair = (deckId,cardId) => deckId+'/'+cardId;
const day = time => {const d=new Date(time);return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');};

function blank() {
  return {revision:0,decks:[],sessions:[],attempts:[],active:null,prefs:{mode:'game',theme:'light',font:22,motion:true,sound:true,form:null,volume:DEFAULT_VOLUME}};
}
const outcomes=['hit','miss','skip','recall'];
const modes=['game','normal'];
const types=['train','review','errors','mission','hunt','fusion','duel','campaign','survival','tower','rematch','duo','exam','tournament'];
function validateRecord(record,deckIds) {
  return obj(record) && idOK(record.id) && deckIds.has(record.deckId) && idOK(record.cardId) && idOK(record.sessionId) &&
    str(record.topic) && str(record.module) && outcomes.includes(record.outcome) && index(record.difficulty,5) &&
    (record.outcome==='recall' ? typeof record.recalled==='boolean' : record.recalled===null) && validTime(record.at) &&
    Number.isInteger(record.xp) && record.xp>=0 && record.xp<=15 &&
    (record.risk===undefined||record.risk===true&&['hit','miss'].includes(record.outcome));
}
function validateSession(s,deckIds,active=false) {
  check(obj(s) && idOK(s.id) && deckIds.has(s.deckId) && modes.includes(s.mode) && types.includes(s.type) &&
    typeof s.module==='string' && validTime(s.started) && (active || validTime(s.ended) && s.ended>=s.started),'Há uma sessão inválida no backup.');
  check([s.xp,s.streak,s.best].every(n=>Number.isSafeInteger(n) && n>=0) && s.streak<=s.best,'O placar de uma sessão é inválido.');
  check(s.fusion==null||s.type==='fusion'&&['rotara','beijaruja','capitatu'].includes(s.fusion),'A fusão da sessão é inválida.');
  if(s.studyContext!==undefined){
    const c=s.studyContext;
    check(obj(c)&&c.version===1&&obj(c.origin)&&typeof c.origin.kind==='string'&&
      Array.isArray(c.territories)&&c.territories.every(k=>typeof k==='string')&&
      Array.isArray(c.sources)&&c.sources.every(x=>obj(x)&&deckIds.has(x.deckId)&&typeof x.cardId==='string'&&typeof x.edition==='string')&&
      Array.isArray(c.added)&&c.added.every(k=>typeof k==='string'),'O contexto de estudo é inválido.');
    check(c.visited===undefined||Array.isArray(c.visited)&&c.visited.every(x=>obj(x)&&deckIds.has(x.deckId)&&
      typeof x.cardId==='string'&&typeof x.edition==='string'),'O histórico do recorte é inválido.');
  }
  if(s.studyRewards!==undefined)check(Array.isArray(s.studyRewards)&&s.studyRewards.every(r=>obj(r)&&
    typeof r.id==='string'&&obj(r.amount)&&Object.values(r.amount).every(n=>Number.isSafeInteger(n)&&n>=0)&&validTime(r.at)),
    'Os prêmios da sessão são inválidos.');
  if (!active) return;
  check(Array.isArray(s.order) && s.order.length && index(s.pos,s.order.length),'A sessão em andamento está incompleta.');
  const sources=s.sources??s.order.map(()=>s.deckId);
  check(Array.isArray(sources)&&sources.length===s.order.length&&sources.every(id=>deckIds.has(id))&&
    unique(s.order.map((card,i)=>pair(sources[i],card?.id))),'A origem dos cartões da sessão é inválida.');
  const groups=new Map();
  s.order.forEach((card,i)=>{
    if(!groups.has(sources[i]))groups.set(sources[i],[]);
    groups.get(sources[i]).push(card);
  });
  for(const [deckId,cards] of groups)
    validateDeck({format:DECK,schemaVersion:1,deckId,revision:1,title:'Sessão',subject:'',source:'',cards});
  check(Array.isArray(s.options) && s.options.length===s.order.length && s.options.every((row,i)=>
    Array.isArray(row) && row.length===s.order[i].options.length && unique(row) && row.every(n=>index(n,row.length))),'O embaralhamento da sessão é inválido.');
  const card=s.order[s.pos];
  check(typeof Exams==='undefined'||Exams.validateBlind(s),'As respostas do simulado são inválidas.');
  if (s.pending!==null) {
    const p=s.pending;
    check(obj(p) && p.cardId===card.id && (p.choice===null || index(p.choice,card.options.length)) &&
      p.outcome===(card.correct===null?'recall':p.choice===null?'skip':p.choice===card.correct?'hit':'miss') &&
      (p.recalled===null || p.outcome==='recall' && typeof p.recalled==='boolean'),'A resposta em andamento é inválida.');
  }
}
function validateBackup(input) {
  check(obj(input) && input.format===BACKUP && input.schemaVersion===1 && validTime(input.exportedAt) && obj(input.data),'Formato de backup incompatível.');
  const d=input.data;
  check(Array.isArray(d.decks) && Array.isArray(d.sessions) && Array.isArray(d.attempts) && obj(d.prefs),'O backup está incompleto.');
  const decks=d.decks.map(entry=>{
    check(obj(entry) && validTime(entry.added) && typeof entry.archived==='boolean' && (entry.alias===null || str(entry.alias)),'Há um baralho inválido no backup.');
    const deck=validateDeck(entry.deck),revisions={};
    check(entry.studyOrder===undefined||Number.isSafeInteger(entry.studyOrder)&&entry.studyOrder>=0,'Ordem de estudo inválida.');
    if(entry.revisions!==undefined){
      check(obj(entry.revisions),'Edições do baralho inválidas.');
      for(const [rev,old] of Object.entries(entry.revisions)){
        const checked=validateDeck(old);
        check(checked.deckId===deck.deckId&&String(checked.revision)===rev&&checked.revision<=deck.revision,'Edição histórica inválida.');
        revisions[rev]=checked;
      }
    }
    return {deck,archived:entry.archived,alias:entry.alias,added:entry.added,
      ...(entry.revisions!==undefined?{revisions}:{}),...(entry.studyOrder!==undefined?{studyOrder:entry.studyOrder}:{})};
  });
  const deckIds=new Set(decks.map(e=>e.deck.deckId));
  check(deckIds.size===decks.length,'O backup contém baralhos duplicados.');
  d.sessions.forEach(s=>validateSession(s,deckIds));
  if (d.active!==null) validateSession(d.active,deckIds,true);
  check(unique([...d.sessions,...(d.active?[d.active]:[])].map(s=>s.id)),'Há sessões duplicadas no backup.');
  check(d.attempts.every(record=>validateRecord(record,deckIds)) && unique(d.attempts.map(record=>record.id)) &&
    unique(d.attempts.map(record=>record.sessionId+'/'+pair(record.deckId,record.cardId))),'Há tentativas inválidas ou duplicadas.');
  const p=d.prefs;
  check(modes.includes(p.mode) && ['system','light','dark'].includes(p.theme) && Number.isInteger(p.font) && p.font>=17 && p.font<=34 &&
    typeof p.sound==='boolean' && (p.volume===undefined || Number.isInteger(p.volume) && p.volume>=0 && p.volume<=100) && typeof p.motion==='boolean' && (p.form===null || index(p.form,forms.length)),'As preferências do backup são inválidas.');
  return {decks,sessions:d.sessions,attempts:d.attempts,active:d.active,prefs:p};
}
function makeBackup(data) {
  return {format:BACKUP,schemaVersion:1,exportedAt:Date.now(),data};
}

function sameDeck(a,b) {
  const stable=v=>Array.isArray(v)?v.map(stable):v&&typeof v==='object'?
    Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v;
  return JSON.stringify(stable(a))===JSON.stringify(stable(b));
}
function compareDeck(old,next) {
  if (!old) return {kind:'new',added:next.cards.length,changed:0,removed:0};
  const before=new Map(old.cards.map(c=>[c.id,c]));
  const recent=new Set(next.cards.map(c=>c.id));
  const added=next.cards.filter(c=>!before.has(c.id)).length;
  const changed=next.cards.filter(c=>before.has(c.id) && JSON.stringify(c)!==JSON.stringify(before.get(c.id))).length;
  const removed=old.cards.filter(c=>!recent.has(c.id)).length;
  return {kind:sameDeck(old,next)?'same':next.revision<=old.revision?'conflict':'update',added,changed,removed};
}
function applyDeck(data,deck) {
  const entry=data.decks.find(row=>row.deck.deckId===deck.deckId);
  const status=compareDeck(entry?.deck,deck);
  if (status.kind==='conflict') throw new Error('Este arquivo conflita com uma revisão local. Exporte uma revisão mais recente com o mesmo ID.');
  if (status.kind==='same') return false;
  if (entry) {
    entry.revisions??={};
    entry.revisions[entry.deck.revision]=JSON.parse(JSON.stringify(entry.deck));
    entry.deck=deck;
  }
  else data.decks.push({deck,archived:false,alias:null,added:Date.now()});
  return true;
}
function shuffle(values) {
  const list=[...values];
  for (let i=list.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [list[i],list[j]]=[list[j],list[i]];
  }
  return list;
}
const trouble = r => r.outcome==='skip' || r.outcome==='miss' || r.recalled===false || r.difficulty>=3;
function reviewQueue(data, deckId) {
  if(data.atlas?.rpg?.learning&&typeof Learning!=='undefined')return Learning.reviewRecords(data,deckId);
  const valid=new Set(data.decks.filter(e=>!e.archived && (!deckId || e.deck.deckId===deckId))
    .flatMap(e=>e.deck.cards.map(card=>pair(e.deck.deckId,card.id))));
  const queue=new Map();
  for (const record of data.attempts) {
    const key=pair(record.deckId,record.cardId);
    if (!valid.has(key)) continue;
    if (trouble(record)) queue.set(key,record);
    else queue.delete(key);
  }
  return [...queue.values()];
}
function begin(data, deckId,{mode=data.prefs.mode,type='train',module='',mix=false, cardIds}={}) {
  const entry=data.decks.find(e=>e.deck.deckId===deckId && !e.archived);
  check(entry,'Este baralho está arquivado ou indisponível.');
  let cards=entry.deck.cards.filter(c=>!module || c.module===module);
  if (cardIds) {
    const ids=new Set(cardIds);
    cards=cards.filter(card=>ids.has(card.id));
  } else if (type!=='train') {
    const ids=new Set(reviewQueue(data,deckId).filter(r=>type!=='errors'||['skip','miss'].includes(r.outcome)).map(r=>r.cardId));
    cards=cards.filter(card=>ids.has(card.id));
  }
  check(cards.length,'Nenhum cartão disponível para este treino.');
  const order=mix?shuffle(cards):cards;
  return startSession(data,{deckId,mode,type,module,order});
}
function startSession(data,{deckId,mode,type,module,order,...extra}) {
  const s={id:uid(),deckId,mode,type,module,started:Date.now(),order,options:order.map(card=>shuffle(card.options.map((_,i)=>i))),
    pos:0,pending:null,xp:0,streak:0,best:0,...extra};
  data.active=s;
  return s.id;
}
function beginMixed(data,items,{type, fusion=null}) {
  const active=new Map(data.decks.filter(r=>!r.archived).map(r=>[r.deck.deckId,r.deck]));
  const order=items.map(item=>active.get(item.deckId)?.cards.find(card=>card.id===item.card.id));
  const sources=items.map(item=>item.deckId);
  check(order.length&&order.every(Boolean)&&unique(order.map((card,i)=>pair(sources[i],card.id))),
    'Os cartões deste treino mudaram. Abra a seleção novamente.');
  return startSession(data,{deckId:sources[0],mode:'game',type,module:'',order,sources,atlasOrigin:true,fusion});
}
function current(data, sessionId, pos) {
  const s=data.active;
  check(s && s.id===sessionId && s.pos===pos,'A sessão mudou em outra aba. Abra o estudo novamente.');
  return s;
}
function reveal(data,sessionId,pos,choice) {
  const s=current(data,sessionId,pos);
  check(s.pending===null,'Esta resposta já foi registrada.');
  const card=s.order[pos];
  check(choice===null || index(choice,card.options.length),'Alternativa inválida.');
  const outcome=card.correct===null?'recall':choice===null?'skip':choice===card.correct?'hit':'miss';
  s.pending={cardId:card.id,choice,outcome,recalled:null,...(choice!==null&&s.sure?{risk:true}:{})};
}
function recall(data,sessionId,pos,recalled) {
  const s=current(data,sessionId,pos);
  check(s.pending?.outcome==='recall' && typeof recalled==='boolean','Revele o cartão antes de registrar a recordação.');
  s.pending.recalled=recalled;
}
function rank(data) {
  const count=new Set(data.attempts.filter(r=>r.outcome==='hit').map(r=>pair(r.deckId,r.cardId))).size;
  return {count,form:forms.reduce((level,f,i)=>count>=f.at?i:level,0)};
}
function equipped(data) {
  const {form}=rank(data);
  return data.prefs.form===null ? form : Math.min(data.prefs.form,form);
}
function grade(data,sessionId,pos,difficulty) {
  const s=current(data,sessionId,pos);
  const p=s.pending;
  check(p && index(difficulty,5) && (p.outcome!=='recall' || typeof p.recalled==='boolean'),'Registre a resposta antes de avaliar a dificuldade.');
  const before=rank(data).form;
  const card=s.order[pos];
  const outcome=p.outcome;
  if (outcome==='hit') s.streak++;
  else if (outcome!=='recall') s.streak=0;
  const xp=xpFor(outcome,s.streak);
  s.best=Math.max(s.best,s.streak);
  s.xp+=xp;
  data.attempts.push({id:uid(),deckId:s.sources?.[pos]??s.deckId,cardId:card.id,topic:card.topic,module:card.module,sessionId:s.id,
    at:Date.now(),outcome,recalled:p.recalled,difficulty,xp,...(p.risk?{risk:true}:{})});
  s.pos++;
  s.pending=null;
  delete s.sure;
  const done=s.pos===s.order.length;
  if (done) {
    const {order,options,pending,sources,...summary}=s;
    data.sessions.push({...summary,ended:Date.now()});
    data.active=null;
  }
  const after=rank(data).form;
  if (after>before) data.prefs.form=null;
  return {id:s.id,done,xp,form:after>before?after:null,streak:s.streak};
}
function sessionAchievements(data, sessionId) {
  const correct = new Set();
  const difficulties = new Set();
  const unlocked = [];
  const recovered = new Map();
  let combos = 0;
  for (const attempt of data.attempts) {
    const key = pair(attempt.deckId, attempt.cardId);
    const belongs = attempt.sessionId === sessionId;
    if (attempt.outcome === 'hit' && !correct.has(key)) {
      correct.add(key);
      const index = forms.findIndex(form => form.at === correct.size);
      if (belongs && index > 0) unlocked.push(index);
    }
    if (belongs && attempt.xp === 15) combos++;
    if (trouble(attempt)) difficulties.add(key);
    else if (difficulties.delete(key) && belongs) recovered.set(key, attempt);
  }
  return {unlocked, recovered:[...recovered.values()], combos};
}

function missions(data, now=Date.now()) {
  const failed=new Set(), recovered=new Set();
  for (const record of data.attempts) {
    const key=pair(record.deckId,record.cardId);
    if (trouble(record)) failed.add(key);
    else if (failed.delete(key)) recovered.add(key);
  }
  const studied=new Set(data.attempts.map(r=>day(r.at)));
  const reviewed=data.attempts.some(r=>day(r.at)===day(now) &&
    data.sessions.some(s=>s.id===r.sessionId && s.type!=='train') && studied.size>1) ||
    data.sessions.some(s=>s.type!=='train' && data.attempts.some(r=>r.at<s.started && day(r.at)!==day(s.started)));
  return [
    {title:'Recupere 3 cartões',count:Math.min(3,recovered.size),goal:3},
    {title:'Conclua um módulo',count:Number(data.sessions.some(s=>s.type==='train' && s.module)),goal:1},
    {title:'Volte para revisar em outro dia',count:Number(reviewed),goal:1},
  ];
}

function summarize(rows) {
  const count=rows.length;
  const hits=rows.filter(r=>r.outcome==='hit').length;
  const missed=rows.filter(r=>r.outcome==='miss').length;
  const skipped=rows.filter(r=>r.outcome==='skip').length;
  const objective=hits+missed+skipped;
  const free=count-objective;
  const recalled=rows.filter(r=>r.recalled===true).length;
  return {count,hits,missed,skipped,objective,free,recalled,accuracy:objective?Math.round(hits*100/objective):null,
    mastery:count?Math.round(rows.reduce((sum,r)=>sum+4-r.difficulty,0)*25/count):null,
    xp:rows.reduce((sum,r)=>sum+r.xp,0),difficulty:labels.map((_,i)=>rows.filter(r=>r.difficulty===i).length)};
}

return {BACKUP,labels,forms,blank,validateBackup,makeBackup,compareDeck,applyDeck,reviewQueue,begin,beginMixed,reveal,recall,grade,rank,equipped,missions,sessionAchievements,summarize};
})();
