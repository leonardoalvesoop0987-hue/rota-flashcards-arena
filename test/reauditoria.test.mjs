import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {webcrypto} from 'node:crypto';

const files=['model.js','atlas/rules.js','atlas/worlds.js','atlas/learning.js','atlas/combat.js','atlas/economy.js',
  'atlas/exams.js','atlas/campaign.js','atlas/boss.js','atlas/saga.js','atlas/backup.js','activities-images.js','activities.js','import-batch.js'];
const code=(await Promise.all(files.map(f=>readFile(new URL('../src/'+f,import.meta.url),'utf8')))).join('\n');
const api=runInNewContext(code+'\n({Atlas,Activities,Economy,Learning,Combat,Worlds,ImportBatch,blank,makeAtlasBackup,readAtlasBackup,advanceProfileLineage,restoreEconomyChoice,mergeAtlasRewards,activityImageSize})',
  {crypto:webcrypto,TextEncoder,structuredClone,Date,atob});
const fixture=async name=>JSON.parse(await readFile(new URL('./fixtures/activities/'+name+'-exemplo.arena-activity.json',import.meta.url),'utf8'));
function profile(){const p=api.blank();p.atlas=api.Atlas.blankAtlas();p.atlas.migrated=true;return p;}

test('economia divergente preserva o estado escolhido inteiro e separa replay',()=>{
  const local=profile(),incoming=profile();
  api.Economy.credit(local.atlas,'local-seed',{gold:10},'Crédito');
  api.Economy.credit(incoming.atlas,'seed',{gold:100},'Crédito');
  api.Economy.buy(incoming.atlas,'attack-0','purchase');
  const selected=api.mergeAtlasRewards(local.atlas,incoming.atlas,'incoming'),s=selected.rpg.economy;
  assert.equal(s.balances.gold,70);assert.equal(s.inventory['attack-0'].quantity,1);
  assert(s.receipts.purchase);assert.equal(s.receipts['local-seed'],undefined);assert.equal(s.replay['local-seed'],true);
  assert.equal(api.Economy.credit(selected,'local-seed',{gold:10},'Repetição'),false);
});

test('linhagem comprovada escolhe o descendente e origens desconhecidas exigem escolha',()=>{
  const p=profile();p.revision=1;p.atlas.xp=1;api.advanceProfileLineage(p);
  const old=structuredClone(p),prior=p.backupLineage;api.advanceProfileLineage(p,prior);
  assert.equal(api.restoreEconomyChoice(p,old),'local');assert.equal(api.restoreEconomyChoice(old,p),'incoming');
  assert.equal(api.restoreEconomyChoice(p,profile()),'choose');
  const empty=profile();empty.revision=12;api.advanceProfileLineage(empty);
  assert.equal(api.restoreEconomyChoice(empty,p),'incoming');
});

test('forma temporária mantém duração e recarga no snapshot',()=>{
  const p=profile(),card={id:'c',topic:'Soma',options:['1','2'],correct:1};p.atlas.form=1;
  const s={id:'fight',order:Array(8).fill(card),options:Array(8).fill([0,1]),pos:0};
  const c=api.Combat.start(p,s,{mode:'campaign'});
  c.energy=6;
  api.Combat.choose(s,'form');
  s.pending={outcome:'hit'};api.Combat.resolve(p,s,1);
  assert.equal(c.formTurns,2);assert.equal(c.formCooldown,4);
  s.pos=1;delete s.pending;
  assert.throws(()=>api.Combat.choose(s,'form'),/recarga/);
  assert.equal(api.Combat.validate(structuredClone(c)),true);
});

test('duplas fiscais usam três pares distintos e torneio reserva o campeão',()=>{
  const p=profile();api.Worlds.select(p.atlas,{universeId:'fiscal'});
  const pairs=['rotara','beijaruja','capitatu'].map(id=>api.Worlds.fusionPair(p.atlas,id,[])
    .map(h=>api.Worlds.hero(p.atlas,h).id).join('+'));
  assert.deepEqual(pairs,['fiscal-1+fiscal-2','fiscal-1+fiscal-3','fiscal-2+fiscal-3']);
  const s={id:'final',order:[{id:'c',topic:'Soma'}],options:[[0,1]],pos:0};
  assert.equal(api.Combat.start(p,s,{mode:'tournament'}).enemy,'campeao');
});

test('mérito por cartões distintos libera personagem sem exigir dias adicionais',async()=>{
  const p=profile(),deck=JSON.parse(await readFile(new URL('./fixtures/deck-exemplo.json',import.meta.url),'utf8'));
  deck.cards=Array.from({length:20},(_,i)=>({...deck.cards[0],id:'c-'+i,prompt:'Pergunta '+i}));
  p.decks=[{deck,archived:false}];
  for(const [i,card] of deck.cards.entries())api.Atlas.apply(p.atlas,p,{id:'r-'+i,deckId:deck.deckId,cardId:card.id,
    sessionId:'session',outcome:'hit',recalled:null,difficulty:1,at:Date.now()},card);
  assert.equal(api.Atlas.meritScore(p.atlas),20);
  assert.equal(api.Atlas.owns(p.atlas,'lume'),true);
  assert.equal(p.atlas.validDays,1);
});

test('confiança usa apenas respostas com certeza declarada',()=>{
  const p=profile();p.attempts=[{risk:true,outcome:'hit'},{risk:true,outcome:'miss'},{outcome:'hit'}];
  const c=api.Learning.confidence(p);
  assert.equal(c.samples,2);assert.equal(c.accuracy,50);
});

test('prova em branco não paga e cópias não repetem a conclusão',async()=>{
  const p=profile(),doc=await fixture('mini');api.Activities.importDoc(p,doc);
  const blank=api.Activities.start(p,doc.activityId);api.Activities.submit(p,blank);
  assert.equal(p.atlas.rpg.economy.balances.gold,0);
  for(const id of [doc.activityId,'copia']){
    if(id==='copia')api.Activities.importDoc(p,{...doc,activityId:id});
    const s=api.Activities.start(p,id);api.Activities.answer(p,s,'q1',{choice:'B'});api.Activities.submit(p,s);
  }
  assert.equal(p.atlas.rpg.economy.balances.gold,1);
});

test('expiração usa o prazo e resumo adulterado é recusado',async()=>{
  const p=profile(),doc=await fixture('mini');api.Activities.importDoc(p,doc);
  const id=api.Activities.start(p,doc.activityId,{durationMinutes:1}),s=p.activities.sessions[id];
  api.Activities.answer(p,id,'q1',{choice:'B'});s.started-=125000;s.deadlineAt=s.started+60000;
  api.Activities.submit(p,id);assert.equal(s.summary.durationMs,60000);assert(s.submittedAt>s.ended);
  s.summary={points:500};await assert.rejects(()=>api.makeAtlasBackup(p).then(api.readAtlasBackup),/Resumo/);
});

test('chaves por posição, limite de tempo e imagens truncadas são recusados',async()=>{
  const doc=await fixture('mini');doc.questions[0].options[0].key='AB';doc.questions[0].options[1].key='';
  assert.throws(()=>api.Activities.validate(doc));
  const timed=await fixture('mini');timed.rules={durationMinutes:10081};assert.throws(()=>api.Activities.validate(timed));
  assert.throws(()=>api.activityImageSize('image/png','iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB'));
});

test('conflito na revisão mais nova permite escolher a anterior válida',async()=>{
  const p=profile(),doc=await fixture('mini');
  const rows=api.ImportBatch.prepare(p,[doc,{...doc,revision:2},{...doc,revision:2,title:'Outra versão'}]
    .map((document,i)=>({name:String(i),document})));
  assert.equal(rows[0].selected,true);assert.equal(rows[1].kind,'conflict');assert.equal(rows[2].kind,'conflict');
});

test('rascunho corrigido gera revisão e sessão expirada preserva resposta',async()=>{
  const p=profile(),doc=await fixture('mini');doc.status='draft';doc.questions[0].answerKey=null;
  doc.reviewIssues=[{code:'gabarito',message:'Confirmar gabarito'}];api.Activities.importDoc(p,doc);
  assert.throws(()=>api.Activities.start(p,doc.activityId));
  const q=doc.questions[0];
  assert.equal(api.Activities.reviseDraft(p,doc.activityId,{questionId:q.id,answerKey:'B',disciplineId:q.disciplineId,
    topicIds:q.topicIds,source:'Fonte conferida',resolved:[0],ready:true}),2);
  assert.equal(p.activities.documents[doc.activityId].revisions[1].document.status,'draft');
  const id=api.Activities.start(p,doc.activityId);api.Activities.answer(p,id,q.id,{choice:'B'});
  api.Activities.abandon(p,id);assert.equal(p.activities.sessions[id].status,'abandoned');
  assert.equal(api.Activities.validateStore(p.activities),true);
});
