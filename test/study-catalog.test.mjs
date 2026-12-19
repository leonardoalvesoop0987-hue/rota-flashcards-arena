import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {webcrypto} from 'node:crypto';
const files=['model.js','atlas/rules.js','atlas/worlds.js','atlas/learning.js','atlas/combat.js','atlas/economy.js',
  'atlas/exams.js','atlas/campaign.js','atlas/boss.js','atlas/saga.js','atlas/study-plan.js','atlas/backup.js','activities.js','study-catalog.js'];
const code=(await Promise.all(files.map(f=>readFile(new URL('../src/'+f,import.meta.url),'utf8')))).join('\n');
const {Atlas,Worlds,Learning,Activities,StudyCatalog:C,blank,applyDeck,begin,reveal,grade,makeAtlasBackup,readAtlasBackup}=runInNewContext(
  code+'\n({Atlas,Worlds,Learning,Activities,StudyCatalog,blank,applyDeck,begin,reveal,grade,makeAtlasBackup,readAtlasBackup})',
  {crypto:webcrypto,Date,TextEncoder,structuredClone,atob});
const fixture=async n=>JSON.parse(await readFile(new URL('./fixtures/activities/'+n+'-exemplo.arena-activity.json',import.meta.url),'utf8'));
function profile(){const p=blank();p.atlas=Atlas.blankAtlas();p.atlas.migrated=true;Worlds.ensure(p.atlas);Learning.migrate(p.atlas,p);return p;}
test('mapa conta materiais prontos e abrir a projeção não cria resultados',async()=>{
  const p=profile();for(const n of ['pi','mini','simulado'])Activities.importDoc(p,await fixture(n));
  const before=JSON.stringify(p),catalog=C.project(p);
  assert.equal(catalog.counts['pratica-intercalada'],1);assert.equal(catalog.counts['mini-simulados'],1);
  assert.equal(catalog.next.kind,'activity');assert.equal(JSON.stringify(p),before);
  const row=Object.values(p.activities.documents)[0];row.archived=true;
  assert.equal(C.project(p).counts['pratica-intercalada'],0);
});
test('conclusão exige tentativa completa da revisão atual e ignora recuperação e abandono',async()=>{
  const p=profile(),d=await fixture('pi');Activities.importDoc(p,d);
  const row=()=>C.project(p).groups['pratica-intercalada'][0];
  const abandoned=Activities.start(p,d.activityId,{experience:'conventional'});Activities.abandon(p,abandoned);
  assert.equal(row().state,'available');
  const id=Activities.start(p,d.activityId,{experience:'conventional'}),s=p.activities.sessions[id];
  for(const q of s.order){Activities.answer(p,id,q,{choice:null});Activities.confirmPI(p,id);Activities.nextPI(p,id);}
  assert.equal(row().state,'completed');
  const recovery=Activities.start(p,d.activityId,{recoveryFrom:id,experience:'conventional'});
  assert.equal(row().state,'completed');Activities.abandon(p,recovery);
  const next=structuredClone(d);next.revision++;Activities.importDoc(p,next);
  assert.equal(row().state,'available');assert.equal(row().history.length,1);
  const live=Activities.start(p,d.activityId,{experience:'conventional'});assert.equal(row().state,'in_progress');
  assert.equal(p.activities.sessions[live].revision,2);
});
test('prova vencida é conciliada uma vez e prova pausada conserva tempo',async()=>{
  const p=profile(),d=await fixture('mini');Activities.importDoc(p,d);
  const id=Activities.start(p,d.activityId,{durationMinutes:1,pauseAllowed:true,experience:'conventional'}),s=p.activities.sessions[id];
  Activities.pause(p,id);C.reconcile(p,s.deadlineAt+1);assert.equal(s.status,'in_progress');
  Activities.pause(p,id);s.deadlineAt=Date.now()-1;C.reconcile(p);assert.equal(s.status,'completed');
  const before=JSON.stringify(p);C.reconcile(p);assert.equal(JSON.stringify(p),before);
});
test('fila usa edição e dia lógico, conserva ordem e metadados no backup',async()=>{
  const p=profile(),d=JSON.parse(await readFile(new URL('./fixtures/deck-cinco.flashcards.json',import.meta.url),'utf8'));
  applyDeck(p,d);const other=structuredClone(d);other.deckId='outro';other.title='Outro';applyDeck(p,other);
  const row=()=>C.project(p).groups.flashcards.find(r=>r.id===d.deckId);
  assert.equal(row().state,'new');assert.equal(C.flashQueue(p,d.deckId,'new').length,1);
  const id=begin(p,d.deckId);reveal(p,id,0,0);grade(p,id,0,1);
  Learning.record(p.atlas,p.attempts.at(-1),d.cards[0],p);
  assert.equal(row().state,'completed');
  p.atlas.rpg.learning.byCard[d.deckId+'/'+d.cards[0].id].due=Atlas.currentDay(p.atlas);
  assert.equal(row().state,'pending');assert.equal(row().due,1);assert.equal(C.flashQueue(p,d.deckId,'review').length,1);
  C.move(p,'deck',d.deckId,1);C.move(p,'deck',d.deckId,-1);
  const restored=await readAtlasBackup(await makeAtlasBackup(p));
  assert.equal(restored.decks.find(r=>r.deck.deckId===d.deckId).studyOrder,0);
  const edited=structuredClone(d);edited.revision++;edited.cards[0].prompt+=' nova';applyDeck(p,edited);
  assert.equal(row().state,'new');assert.equal(row().fresh,1);
});
test('edição durante sessão mantém revisão e recuperação usa a seleção exibida',async()=>{
  const p=profile(),d=await fixture('simulado');Activities.importDoc(p,d);
  const id=Activities.start(p,d.activityId,{experience:'conventional'}),s=p.activities.sessions[id];
  Activities.answer(p,id,s.order[0],{choice:null,flag:true});
  const next=structuredClone(d);next.revision++;Activities.importDoc(p,next);
  assert.equal(s.revision,1);Activities.submit(p,id);
  const ids=Activities.recoveryIds(s),recovery=Activities.start(p,d.activityId,{recoveryFrom:id,experience:'conventional'});
  assert.deepEqual([...p.activities.sessions[recovery].order],[...ids]);assert.equal(p.activities.sessions[recovery].revision,1);
  assert.equal(C.project(p).groups.simulados[0].state,'available');
});
test('backup anterior conserva a resposta revelada após nova exportação',async()=>{
  const legacy=JSON.parse(await readFile(new URL('./fixtures/backup-legado-teste.json',import.meta.url),'utf8'));
  const restored=await readAtlasBackup(legacy);
  assert.equal(restored.active.pending.cardId,'soma-1');
  const again=await readAtlasBackup(await makeAtlasBackup(restored));
  assert.equal(again.active.id,restored.active.id);
  assert.equal(again.active.pending.choice,restored.active.pending.choice);
});
