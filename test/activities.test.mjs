import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext,Script} from 'node:vm';
import {webcrypto} from 'node:crypto';
const modules=['model.js','atlas/rules.js','atlas/worlds.js','atlas/learning.js','atlas/combat.js','atlas/economy.js','atlas/exams.js','atlas/campaign.js','atlas/study-plan.js','atlas/boss.js','atlas/saga.js','atlas/backup.js','activities-images.js','activities.js','import-batch.js'];
const code=(await Promise.all(modules.map(p=>readFile(new URL('../src/'+p,import.meta.url),'utf8')))).join('\n');
const api=runInNewContext(code+'\n({Activities,Atlas,Worlds,Learning,Economy,ImportBatch,blank,makeAtlasBackup,readAtlasBackup,mergeAtlasRewards})',{crypto:webcrypto,TextEncoder,structuredClone,Date,atob});
const {Activities:A}=api;
const fixture=async name=>JSON.parse(await readFile(new URL('./fixtures/activities/'+name+'-exemplo.arena-activity.json',import.meta.url),'utf8'));
function profile(){
  const p=api.blank();p.atlas=api.Atlas.blankAtlas();p.atlas.migrated=true;api.Worlds.ensure(p.atlas);api.Learning.migrate(p.atlas,p);return p;
}
test('arquivos do plugin são válidos nas três modalidades',async()=>{
  for(const name of ['simulado','mini','pi'])assert.equal(A.validate(await fixture(name)).schemaVersion,1);
});
test('revisões preservam originais e conflitos são recusados',async()=>{
  const p=profile(),d=await fixture('mini');
  assert.equal(A.importDoc(p,d),true);assert.equal(A.importDoc(p,d),false);
  const changed=structuredClone(d);changed.title+=' alterado';
  assert.equal(A.preview(p,changed),'conflict');assert.throws(()=>A.importDoc(p,changed));
  changed.revision++;assert.equal(A.importDoc(p,changed),true);
  assert.equal(p.activities.documents[d.activityId].revisions[1].document.title,d.title);
});
test('prova mantém correção e recompensas ocultas até entrega',async()=>{
  const p=profile(),d=await fixture('simulado');d.rules={correctPoints:2,incorrectPoints:-1,blankPoints:0,disciplineWeights:{mat:2}};
  A.importDoc(p,d);const id=A.start(p,d.activityId),s=p.activities.sessions[id];
  A.answer(p,id,'q1',{choice:'B',difficulty:4,flag:true});A.answer(p,id,'q2',{choice:'E'});
  assert.equal(Object.keys(s.corrections).length,0);assert.equal(Object.keys(p.atlas.ledger).length,0);
  A.submit(p,id);assert.equal(s.summary.points,2);assert.equal(s.summary.hit,1);assert.equal(s.summary.miss,1);
  assert.equal(s.summary.skip,2);const count=Object.keys(p.atlas.ledger).length;A.submit(p,id);
  assert.equal(Object.keys(p.atlas.ledger).length,count);
});
test('prática corrige em blocos e recuperação mantém revisão original',async()=>{
  const p=profile(),d=await fixture('pi');A.importDoc(p,d);
  const id=A.start(p,d.activityId,{feedback:'block',blockSize:2}),s=p.activities.sessions[id];
  A.answer(p,id,'q1',{choice:'A'});A.confirmPI(p,id);assert.equal(Object.keys(s.corrections).length,0);
  A.nextPI(p,id);A.answer(p,id,'q2',{choice:'C',difficulty:4});A.confirmPI(p,id);
  assert.equal(Object.keys(s.corrections).length,2);A.nextPI(p,id);
  const newer=structuredClone(d);newer.revision=2;A.importDoc(p,newer);
  const r=A.start(p,d.activityId,{recoveryFrom:id});assert.equal(p.activities.sessions[r].revision,1);
  assert.equal(p.activities.sessions[r].order.length,2);
});
test('validação rejeita gabaritos e escopos inválidos',async()=>{
  const d=await fixture('mini');d.questions[0].answerKey='Z';assert.throws(()=>A.validate(d));
  const pi=await fixture('pi');pi.questions[1].topicIds=pi.questions[0].topicIds;assert.throws(()=>A.validate(pi));
});
test('backup conserva atividades, sessão e revisões',async()=>{
  const p=profile(),d=await fixture('mini');A.importDoc(p,d);const id=A.start(p,d.activityId);
  A.answer(p,id,'q1',{choice:'B'});const backup=await api.makeAtlasBackup(p),restored=await api.readAtlasBackup(backup);
  assert.equal(restored.activities.activeId,id);assert.equal(restored.activities.sessions[id].answers.q1.choice,'B');
  assert.equal(A.validateStore(restored.activities),true);
});
test('vínculo exige cobertura correta e conserva documento',async()=>{
  const p=profile(),d=await fixture('mini');A.importDoc(p,d);
  p.atlas.rpg.exams={byId:{exam:{id:'exam',syllabus:[{subject:'Matemática',module:'M',topic:'Frações'},
    {subject:'Português',module:'P',topic:'Substantivos'},{subject:'Lógica',module:'L',topic:'Paridade'}]}}};
  assert.throws(()=>A.linkExam(p,d.activityId,'exam',{mat:'Matemática',port:'Matemática'}));
  A.linkExam(p,d.activityId,'exam',{mat:'Matemática',port:'Português'});
  assert.equal(p.activities.documents[d.activityId].links[0].topics.length,2);
  assert.equal(p.activities.documents[d.activityId].revisions[1].document.title,d.title);
});
test('script final da PWA é sintaticamente válido',async()=>{
  const html=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');
  const code=html.match(/<script>\s*([\s\S]*?)<\/script>/)?.[1];
  assert(code);assert.doesNotThrow(()=>new Script(code));
});
test('prática usa turnos RPG e restaura o histórico corrigido',async()=>{
  const p=profile(),d=await fixture('pi');A.importDoc(p,d);const id=A.start(p,d.activityId);
  A.answer(p,id,'q1',{choice:'B'});A.confirmPI(p,id);A.nextPI(p,id);
  A.answer(p,id,'q2',{choice:'E'});A.confirmPI(p,id);A.nextPI(p,id);
  assert(p.activities.sessions[id].battleLast);
  const last=p.activities.sessions[id].battleLast;
  assert.equal(last.questionId,'q2');
  assert.equal(last.outcome,'miss');
  assert.equal(last.combat.hp,last.hp);
  assert.equal(last.combat.enemyHp,last.enemyHp);
  const restored=await api.readAtlasBackup(await api.makeAtlasBackup(p));
  assert.equal(restored.activities.sessions[id].summary.hit,1);
  assert.equal(A.validateStore(restored.activities),true);
});

test('correção em bloco preserva o combate até a liberação',async()=>{
  const p=profile(),d=await fixture('pi');A.importDoc(p,d);
  const id=A.start(p,d.activityId,{experience:'full',feedback:'block',blockSize:2});
  const s=p.activities.sessions[id],before=structuredClone(s.battleSession.combat);
  A.answer(p,id,'q1',{choice:'B'});A.confirmPI(p,id);
  assert.equal(s.battleLast,undefined);
  assert.equal(JSON.stringify(s.battleSession.combat),JSON.stringify(before));
  A.nextPI(p,id);A.answer(p,id,'q2',{choice:'E'});A.confirmPI(p,id);
  assert.equal(s.battleLast.questionId,'q2');
  assert.equal(s.battleLast.outcome,'miss');
  assert.equal(A.validateStore(p.activities),true);
});

test('restauração rejeita recibo incompleto e conserva compra e consumo locais',async()=>{
  const p=profile(),a=p.atlas;
  api.Economy.credit(a,'seed',{gold:100},'Crédito');
  const old=structuredClone(a);
  api.Economy.buy(a,'restore','purchase');api.Economy.consume(a,'restore','consume');
  const merged=api.mergeAtlasRewards(a,old);
  assert.equal(merged.rpg.economy.balances.gold,80);
  assert.equal(merged.rpg.economy.inventory.restore,undefined);
  assert(merged.rpg.economy.receipts.purchase&&merged.rpg.economy.receipts.consume);
  p.atlas.rpg.economy.receipts.purchase={reason:'Inválido',at:Date.now()};
  const broken=await api.makeAtlasBackup(p);
  await assert.rejects(()=>api.readAtlasBackup(broken),/economia|jogo/i);
});

test('prova pausada preserva prazo e evidência objetiva separada da memória',async()=>{
  const p=profile(),d=await fixture('mini');A.importDoc(p,d);
  const id=A.start(p,d.activityId,{durationMinutes:5,pauseAllowed:true}),s=p.activities.sessions[id],deadline=s.deadlineAt;
  A.answer(p,id,'q1',{choice:'B',difficulty:4});A.pause(p,id);
  assert.throws(()=>A.answer(p,id,'q2',{choice:'A'}));A.pause(p,id);
  assert(s.deadlineAt>=deadline);A.submit(p,id);
  assert(Object.keys(p.atlas.rpg.learning.objective.events).length>0);
  assert.equal(Object.keys(p.atlas.rpg.learning.byCard).length,0);
  await api.readAtlasBackup(await api.makeAtlasBackup(p));
});

test('lote misto identifica conflitos, revisões e grava documentos independentes',async()=>{
  const p=profile(),pi=await fixture('pi'),next=structuredClone(pi);next.revision=2;
  const clash=structuredClone(pi);clash.title+=' diferente';
  const deck={format:'rota-flashcards.deck',schemaVersion:1,deckId:'deck-lote',revision:1,title:'Deck',subject:'Matemática',source:'Autoral',
    cards:[{id:'c1',module:'M',topic:'T',kind:'conceito',prompt:'Pergunta',answer:'Resposta',source:'Autoral',options:[],correct:null}]};
  const rows=api.ImportBatch.prepare(p,[pi,clash,next,structuredClone(next),deck,{format:'outro'}].map((document,i)=>({name:'arquivo'+i,document})));
  assert.deepEqual(Array.from(rows,r=>r.kind),['conflict','conflict','new','duplicate','new','invalid']);
  assert.equal(api.ImportBatch.save(p,rows[2]),'saved');
  assert.equal(api.ImportBatch.save(p,rows[4]),'saved');
  assert.equal(api.ImportBatch.save(p,rows[2]),'ignored');
  assert.equal(p.decks.length,1);assert.equal(Object.keys(p.activities.documents).length,1);
});

test('lote sintético de 21 práticas preserva 270 questões',async()=>{
  const p=profile(),base=await fixture('pi');
  const files=Array.from({length:21},(_,i)=>{
    const d=structuredClone(base);d.activityId='pratica-'+i;
    d.questions=Array.from({length:i<18?13:12},(_,j)=>({...structuredClone(base.questions[j%2]),id:'q'+j,originalNumber:String(j+1)}));
    return {name:i+'.json',document:d};
  });
  const rows=api.ImportBatch.prepare(p,files);
  for(const r of rows)assert.equal(api.ImportBatch.save(p,r),'saved');
  const docs=Object.values(p.activities.documents);
  assert.equal(docs.length,21);
  assert.equal(docs.reduce((n,r)=>n+r.revisions[1].document.questions.length,0),270);
});
