import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {runInNewContext} from 'node:vm';

const src=new URL('../src/',import.meta.url);
const files=['model.js','atlas/rules.js','atlas/boss.js','atlas/saga.js','atlas/preview.js'];
const source=(await Promise.all(files.map(file=>readFile(new URL(file,src),'utf8')))).join('\n');
const api=runInNewContext(source+'\n({Saga,Atlas,blank,beginMixed,makeBackup,validateBackup,testAttemptTime})',{location:{hostname:'test.local'}});
const dayMs=86400000;
const now=Date.parse('2026-12-16T15:00:00Z');
function profile(){
  const d=api.blank();
  d.atlas=api.Atlas.blankAtlas();
  const deckId='drogas';
  const card={id:'c1',topic:'Lei de Drogas',module:'Legislação',kind:'Aplicação',prompt:'Pergunta?',
    answer:'Certo',options:['Certo','Errado'],correct:0,source:'Treino'};
  d.decks=[{added:now,archived:false,alias:null,deck:{format:'rota-flashcards.deck',schemaVersion:1,revision:1,
    deckId,title:'Legislação',subject:'Direito Penal',source:'Treino',cards:[card]}}];
  const event=(outcome,day)=>d.attempts.push({deckId,cardId:card.id,at:now+day*dayMs,outcome});
  return {d,event,card};
}
test('vilão sobe em 3, 5, 8 erros e cai após três dias distintos de acerto',()=>{
  const {d,event}=profile();
  event('miss',0);event('miss',0);
  assert.equal(api.Saga.wanted(d).length,0);
  event('miss',0);assert.equal(api.Saga.wanted(d)[0].rank,1);
  event('miss',0);event('miss',0);assert.equal(api.Saga.wanted(d)[0].rank,2);
  event('miss',0);event('miss',0);event('miss',0);assert.equal(api.Saga.wanted(d)[0].rank,3);
  event('hit',1);event('hit',1);assert.equal(api.Saga.wanted(d)[0].left,2);
  event('miss',2);assert.equal(api.Saga.wanted(d)[0].left,3);
  event('hit',2);event('hit',3);event('hit',4);
  assert.equal(api.Saga.wanted(d).length,0);
  assert.equal(api.Saga.wanted(d,true)[0].left,0);
});
test('caçada conserva a posição e a origem dos cartões no backup',()=>{
  const {d,card}=profile();
  const other=structuredClone(d.decks[0]);
  other.deck.deckId='outro';
  d.decks.push(other);
  api.beginMixed(d,[{deckId:'drogas',card},{deckId:'outro',card}],{type:'hunt'});
  const restored=api.validateBackup(api.makeBackup(d));
  assert.deepEqual(Array.from(restored.active.sources),['drogas','outro']);
});
test('vida do chefão usa cartões dominados, volta a subir com atraso e trata a data passada',()=>{
  const {d,card}=profile();
  const deck=d.decks[0].deck;
  deck.cards=Array.from({length:500},(_,i)=>({...card,id:'c'+i,prompt:'Pergunta '+i+'?'}));
  const today=api.Atlas.day(now);
  for(const c of deck.cards.slice(0,190))d.atlas.memory['drogas/'+c.id]={
    edition:api.Atlas.identity(c).edition,good:2,due:today,
  };
  d.atlas.exam={name:'PCPE',date:'2026-12-30',territories:['subject:direito penal'],wonAt:null};
  const first=api.Saga.examStatus(d,now);
  assert.equal(first.life,62);
  assert.equal(first.weekly,155);
  assert.equal(api.Saga.examStatus(d,now+dayMs).life,100);
  assert.equal(api.Saga.examStatus(d,now+15*dayMs).weekly,null);
});
test('ataque arriscado dobra crédito, desconta três acertos e preserva o nível recorde',()=>{
  const {d,card}=profile();
  const record=(id,outcome,risk,at=now)=>({id,deckId:'drogas',cardId:'c1',sessionId:'test',
    at,outcome,recalled:null,difficulty:1,risk});
  d.atlas.xp=100;
  const hit=api.Atlas.apply(d.atlas,d,record('a','hit',true),card);
  assert.equal(hit.xp,20);
  const early=api.Atlas.apply(d.atlas,d,record('b','miss',true),card);
  assert.equal(early.xp,0);
  const miss=api.Atlas.apply(d.atlas,d,record('c','miss',true,now+dayMs),card);
  assert.equal(miss.xp,1-3*6);
  assert.equal(d.atlas.xp,103);
  assert.equal(d.atlas.peakXp,120);
  assert.equal(api.Atlas.levelFor(d.atlas),api.Atlas.level(120));
  const p=.75;
  assert.equal(p*(hit.xp/2)+(1-p)*(-3*hit.xp/2),0);
});
test('fusão exige o par e 60% de domínio em dois territórios e alterna vinte cartões',()=>{
  const {d,card}=profile();
  const other=structuredClone(d.decks[0]);
  other.deck.deckId='outro';
  other.deck.subject='Português';
  d.decks.push(other);
  for(const {deck} of d.decks){
    deck.cards=Array.from({length:10},(_,i)=>({...card,id:'c'+i,prompt:deck.deckId+' pergunta '+i+'?'}));
    for(const item of deck.cards.slice(0,6)){
      d.atlas.memory[deck.deckId+'/'+item.id]={edition:api.Atlas.identity(item).edition,good:2,due:api.Atlas.day(Date.now())+2};
    }
  }
  const pair=['subject:direito penal','subject:portugues'];
  assert.throws(()=>api.Saga.fusionCards(d,'rotara',pair),/dois personagens/);
  d.atlas.validDays=10;
  delete d.atlas.memory['outro/c0'];
  assert.throws(()=>api.Saga.fusionCards(d,'rotara',pair),/60%/);
  d.atlas.memory['outro/c0']={edition:api.Atlas.identity(other.deck.cards[0]).edition,good:2,due:api.Atlas.day(Date.now())+2};
  api.Saga.unlockFusions(d);
  assert(d.atlas.fusions.rotara);
  const run=api.Saga.fusionCards(d,'rotara',pair);
  assert.equal(run.length,20);
  assert(run.every((item,i)=>item.deckId===(i%2?'outro':'drogas')));
  api.beginMixed(d,run,{type:'fusion',fusion:'rotara'});
  assert.equal(api.validateBackup(api.makeBackup(d)).active.fusion,'rotara');
});
test('relógio do laboratório respeita a mudança de data em Fortaleza',()=>{
  const {d}=profile();
  const late=Date.parse('2026-12-17T02:30:00Z');
  const civil=api.Atlas.day(late);
  assert.equal(api.testAttemptTime(d,late),late);
  d.atlas.dayMax=civil+1;
  const first=api.testAttemptTime(d,late);
  assert.equal(api.Atlas.day(first),civil+1);
  d.attempts.push({atlasDay:civil+1,at:first});
  assert.equal(api.testAttemptTime(d,late),first+1);
});

test('vida do inimigo conta 70% da sessão, acertos e recordações confirmadas',()=>{
  const {d,card}=profile();
  const session={id:'duelo',order:Array(30).fill(card),pending:null};
  assert.equal(api.Saga.fight(d,session).hp,21);
  for(let i=0;i<19;i++)d.attempts.push({sessionId:session.id,outcome:'hit'});
  d.attempts.push({sessionId:session.id,outcome:'recall',recalled:true});
  d.attempts.push({sessionId:session.id,outcome:'recall',recalled:false});
  d.attempts.push({sessionId:'outro',outcome:'hit'});
  assert.equal(api.Saga.fight(d,session).hp,1);
  session.pending={outcome:'skip'};
  assert.equal(api.Saga.fight(d,session,{pending:true}).hp,1);
  session.pending={outcome:'hit'};
  assert.equal(api.Saga.fight(d,session,{pending:true}).hp,0);
  assert.equal(api.Saga.fight(d,{id:session.id,pos:30}).errors.length,1);
});
