import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext,Script} from 'node:vm';
import {webcrypto} from 'node:crypto';
const modules=['model.js','atlas/rules.js','atlas/worlds.js','atlas/learning.js','atlas/combat.js','atlas/economy.js','atlas/exams.js','atlas/campaign.js','atlas/boss.js','atlas/saga.js','atlas/backup.js','activities.js'];
const code=(await Promise.all(modules.map(p=>readFile(new URL('../src/'+p,import.meta.url),'utf8')))).join('\n');
const api=runInNewContext(code+'\n({Activities,Atlas,Worlds,Learning,Economy,blank,makeAtlasBackup,readAtlasBackup})',{crypto:webcrypto,TextEncoder,structuredClone,Date,atob});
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
  const restored=await api.readAtlasBackup(await api.makeAtlasBackup(p));
  assert.equal(restored.activities.sessions[id].summary.hit,1);
  assert.equal(A.validateStore(restored.activities),true);
});
