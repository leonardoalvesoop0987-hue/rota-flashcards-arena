import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {webcrypto} from 'node:crypto';
const files=['model.js','atlas/rules.js','atlas/worlds.js','atlas/learning.js','atlas/combat.js','atlas/economy.js','atlas/exams.js','atlas/campaign.js','atlas/boss.js','atlas/saga.js','atlas/backup.js'];
const code=(await Promise.all(files.map(p=>readFile(new URL('../src/'+p,import.meta.url),'utf8')))).join('\n');
const api=runInNewContext(code+'\n({Atlas,Worlds,Learning,Combat,Economy,Exams,Campaign,blank,applyDeck,begin,reveal,grade,makeAtlasBackup,readAtlasBackup})',{crypto:webcrypto,TextEncoder,structuredClone,Date});
function profile(){
  const d=api.blank();d.atlas=api.Atlas.blankAtlas();d.atlas.migrated=true;api.Worlds.ensure(d.atlas);api.Learning.migrate(d.atlas,d);
  const cards=Array.from({length:12},(_,i)=>({id:'c'+i,module:'Módulo',topic:'Tema',kind:'Aplicação',prompt:'Pergunta '+i,answer:'Resposta '+i,source:'Teste',options:['A','B','C','D','E'],correct:0}));
  api.applyDeck(d,{format:'rota-flashcards.deck',schemaVersion:1,deckId:'teste',revision:1,title:'Teste',subject:'Tema',source:'Teste',cards});
  return d;
}
test('universos preservam classes, carreira e variantes independentes',()=>{
  const d=profile(),a=d.atlas;
  api.Worlds.select(a,{universeId:'operacao',career:{id:'fiscal'},variant:{id:'pc',value:'f'}});
  assert.equal(api.Worlds.pack(a).avatars.length,5);
  assert.equal(api.Worlds.hero(a,'guara').asset,'pc-f');
  api.Worlds.select(a,{universeId:'fiscal'});
  assert.equal(api.Worlds.pack(a).avatars.length,3);
  api.Worlds.select(a,{universeId:'operacao'});
  assert.equal(api.Worlds.hero(a,'guara').asset,'pc-f');
  assert.equal(a.rpg.career.id,'fiscal');
});
test('cinco alternativas, aprendizagem e recibos de combate',()=>{
  const d=profile();api.begin(d,'teste',{mode:'game'});api.Combat.start(d,d.active,{mode:'duel'});
  api.reveal(d,d.active.id,0,0);
  const result=api.Combat.resolve(d,d.active,1);
  assert.equal(api.Combat.resolve(d,d.active,1),result);
  api.grade(d,d.active.id,0,1);
  api.Learning.record(d.atlas,d.attempts[0],d.decks[0].deck.cards[0]);
  assert.equal(api.Learning.queue(d,{limit:10}).length,10);
  assert.equal(d.atlas.rpg.learning.byCard['teste/c0'].stage,1);
});
test('compras, melhorias e provas mantêm saldos e recibos',async()=>{
  const d=profile(),a=d.atlas;
  api.Economy.credit(a,'test',{gold:100,fragments:5},'Teste');
  assert.equal(api.Economy.buy(a,'focus-0','buy1'),true);
  assert.equal(api.Economy.buy(a,'focus-0','buy1'),false);
  api.Economy.equip(a,'focus-0');api.Economy.upgrade(a,'focus-0','upgrade1');
  assert.equal(a.rpg.economy.balances.gold,70);
  const id=api.Exams.save(a,d,{name:'Concurso',date:'2027-12-01',deckIds:['teste'],weights:{teste:2}});
  assert.equal(api.Exams.status(d,id).total,12);
  const copy=await api.readAtlasBackup(await api.makeAtlasBackup(d));
  assert.equal(copy.atlas.rpg.economy.balances.gold,70);
  assert.equal(copy.atlas.rpg.exams.byId[id].weights.teste,2);
});

test('simulado conserva respostas sem correção até a entrega',async()=>{
  const d=profile();api.begin(d,'teste',{mode:'normal'});
  const session=d.active;session.examBlind={answers:[],ready:false};
  api.Exams.answer(session,0);api.Exams.answer(session,null);
  assert.equal(d.attempts.length,0);assert.equal(session.pos,2);
  api.Exams.back(session);assert.equal(session.pos,1);
  assert.equal(api.Exams.validateBlind(session),true);
  const restored=await api.readAtlasBackup(await api.makeAtlasBackup(d));
  assert.equal(restored.active.examBlind.answers.length,1);
  for(let i=1;i<session.order.length;i++)api.Exams.answer(session,0);
  assert.equal(session.examBlind.ready,true);
  api.Exams.back(session);assert.equal(session.examBlind.ready,false);
  assert.equal(api.Exams.validateBlind(session),true);
});

test('entrega corrige o simulado e grava pontos uma vez',()=>{
  const d=profile(),id=api.Exams.save(d.atlas,d,{name:'Concurso',date:'2027-12-01',deckIds:['teste'],weights:{teste:2},penalty:0.5});
  api.begin(d,'teste',{mode:'normal',type:'exam',cardIds:d.decks[0].deck.cards.map(c=>c.id)});const s=d.active;
  s.examId=id;s.penalty=0.5;s.examBlind={answers:[],ready:false};
  for(let i=0;i<s.order.length;i++)api.Exams.answer(s,i===0?0:i===1?1:null);
  const result=api.Exams.submit(d);
  assert.equal(result,s.id);assert.equal(d.active,null);assert.equal(d.attempts.length,12);
  assert.equal(d.atlas.rpg.exams.byId[id].history[0].score,1);
  assert.throws(()=>api.Exams.submit(d));
});

test('edital inclui tópicos sem material na prontidão ponderada',()=>{
  const d=profile(),rows=api.Exams.parseSyllabus('disciplina;modulo;topico;peso;baralho\nTema;Módulo;Tema;1;teste\nTema;Módulo;Ausente;3;');
  const id=api.Exams.save(d.atlas,d,{name:'Concurso',date:'2027-12-01',deckIds:['teste'],syllabus:rows});
  const status=api.Exams.status(d,id);
  assert.equal(status.syllabus.coverage,50);
  assert.equal(status.syllabus.topics[1].matched,0);
  assert.equal(status.readiness,0);
  assert.throws(()=>api.Exams.parseSyllabus('[{"disciplina":"Tema"}]'));
});

test('blindado exige sequência e regenerador limita recuperação',()=>{
  const d=profile();api.begin(d,'teste',{mode:'game'});api.Combat.start(d,d.active,{mode:'duel'});
  const c=d.active.combat;c.enemy='blindado';c.enemyHp=c.enemyMax=10;
  api.reveal(d,d.active.id,0,0);api.Combat.resolve(d,d.active,2);
  assert.equal(c.shieldHits,1);assert.equal(c.enemyHp,9);
  api.grade(d,d.active.id,0,2);api.reveal(d,d.active.id,1,0);api.Combat.resolve(d,d.active,2);
  assert.equal(c.shieldHits,2);
});
