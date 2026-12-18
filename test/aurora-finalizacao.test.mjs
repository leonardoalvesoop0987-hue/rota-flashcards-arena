import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {webcrypto} from 'node:crypto';

const files=['model.js','atlas/rules.js','atlas/worlds.js','atlas/learning.js','atlas/combat.js',
  'atlas/economy.js','atlas/exams.js','atlas/campaign.js','atlas/study-plan.js','atlas/boss.js',
  'atlas/saga.js','atlas/backup.js','activities-images.js','activities.js','import-batch.js'];
const code=(await Promise.all(files.map(f=>readFile(new URL('../src/'+f,import.meta.url),'utf8')))).join('\n');
const {Atlas,Worlds,Learning,StudyPlan,Campaign,Activities,Economy,blank,applyDeck,beginMixed,
  makeAtlasBackup,readAtlasBackup}=runInNewContext(code+'\n({Atlas,Worlds,Learning,StudyPlan,Campaign,Activities,Economy,blank,applyDeck,beginMixed,makeAtlasBackup,readAtlasBackup})',
  {Date,crypto:webcrypto,structuredClone,TextEncoder,atob});
const start=Date.UTC(2026,5,10,15),day=86400000;
const card={id:'c',module:'M',topic:'T',kind:'Aplicação',prompt:'Pergunta',answer:'A',source:'Teste',options:['A','B'],correct:0};
function profile(){
  const p=blank();p.atlas=Atlas.blankAtlas();p.atlas.migrated=true;Worlds.ensure(p.atlas);return p;
}
function deck(p,id,subject,cards=[card]){
  applyDeck(p,{format:'rota-flashcards.deck',schemaVersion:1,deckId:id,revision:1,
    title:id,subject,source:'Teste',cards:structuredClone(cards)});
  return p.decks.find(r=>r.deck.deckId===id);
}
let sequence=0;
function record(p,id,c,time,outcome='hit',difficulty=1){
  Learning.record(p.atlas,{id:'e'+(++sequence),deckId:id,cardId:c.id,at:time,outcome,
    recalled:outcome==='recall'?true:null,difficulty},c);
}
function answer(p,id,c,time,outcome='hit',difficulty=1){
  const n=++sequence,r={id:'answer'+n,sessionId:'session'+n,deckId:id,cardId:c.id,module:c.module,
    topic:c.topic,at:time,outcome,recalled:outcome==='recall'?true:null,difficulty,xp:0};
  p.attempts.push(r);Atlas.apply(p.atlas,p,r,c);return r;
}
test('recuperação diária exige tentativa válida, edição e identidade distintas',async()=>{
  const p=profile(),cards=[0,1,2].map(i=>({...card,id:'c'+i,prompt:'Pergunta '+i}));
  const row=deck(p,'a','Direito',cards),copy=deck(p,'copia','Contabilidade Pública',[cards[0]]);
  const mission=t=>Campaign.missions(p,t).find(m=>m.id.startsWith('recovery:'));
  for(const c of row.deck.cards)answer(p,'a',c,start,'miss');
  for(const c of row.deck.cards)answer(p,'a',c,start+day);
  assert.equal(mission(start+day).count,3);
  for(const c of row.deck.cards)answer(p,'a',c,start+2*day,'miss');
  answer(p,'copia',copy.deck.cards[0],start+2*day,'miss');
  assert.equal(mission(start+2*day).count,0);
  StudyPlan.settle(p,start+2*day);
  assert.equal(p.atlas.rpg.economy?.receipts?.['mission:'+mission(start+2*day).id],undefined);
  for(const c of row.deck.cards)answer(p,'a',c,start+3*day);
  answer(p,'copia',copy.deck.cards[0],start+3*day);
  answer(p,'a',row.deck.cards[0],start+3*day);
  assert.equal(mission(start+3*day).count,3);
  StudyPlan.settle(p,start+3*day);
  const receipt='mission:'+mission(start+3*day).id,gold=Economy.state(p.atlas).balances.gold;
  assert.ok(p.atlas.rpg.economy.receipts[receipt]);
  StudyPlan.settle(p,start+3*day);assert.equal(Economy.state(p.atlas).balances.gold,gold);
  const restored=await readAtlasBackup(await makeAtlasBackup(p));
  StudyPlan.settle(restored,start+3*day);assert.equal(Economy.state(restored.atlas).balances.gold,gold);
  const invalid=structuredClone(p),evidence=Object.values(invalid.atlas.recoveryEvidence)[0];evidence.day++;
  await assert.rejects(()=>makeAtlasBackup(invalid).then(readAtlasBackup),/recuperação inválida/);
  const changed={...row.deck.cards[0],options:['A','C']};
  answer(p,'a',changed,start+4*day);
  assert.equal(mission(start+4*day).count,0);
});
test('sem evidência datada não há recuperação e dez primeiros acertos contam na semana',()=>{
  const p=profile(),cards=Array.from({length:10},(_,i)=>({...card,id:'c'+i,prompt:'Item '+i}));
  const row=deck(p,'a','Direito',cards);
  for(const c of row.deck.cards){p.atlas.recovered[Atlas.identity(c).rewardKey]=true;answer(p,'a',c,start);}
  const missions=Campaign.missions(p,start);
  assert.equal(missions.find(m=>m.id.startsWith('recovery:')).count,0);
  const weekly=missions.find(m=>m.id.startsWith('weekly:'));
  assert.equal(weekly.count,10);assert.match(weekly.title,/Acertos distintos/);assert.ok(weekly.description);
});
test('continuação preserva disciplina, tópico, vencimento e origem arquivada',()=>{
  const p=profile(),a=deck(p,'a','Contabilidade Pública',[{...card,prompt:'Vale'}]);
  const b=deck(p,'b','Direito',[0,1,2].map(i=>({...card,id:'c'+i,prompt:'Direito '+i})));
  const ctx={origin:{kind:'scope',scope:'direito'},sources:[{deckId:'b',cardId:'c0',edition:Atlas.identity(b.deck.cards[0]).edition}]};
  const session={studyContext:ctx};
  assert.equal(StudyPlan.continuationLabel(p,session),'Continuar em Direito');
  assert.ok(StudyPlan.continuation(p,session,start).items.every(i=>i.deckId==='b'&&i.card.id!=='c0'));
  ctx.origin={kind:'topic',deckId:'b',module:'M',topic:'T',preset:'review'};
  record(p,'b',b.deck.cards[1],start);record(p,'b',b.deck.cards[2],start+day);
  const due=StudyPlan.continuation(p,session,start+day).items;
  assert.equal(due.length,1);assert.equal(due[0].card.id,'c1');
  b.archived=true;assert.equal(StudyPlan.continuation(p,session,start+day).items.length,0);
  assert.equal(StudyPlan.continuation(p,{},start).origin.kind,'home');
  const visited=b.deck.cards.map(c=>({deckId:'b',cardId:c.id,edition:Atlas.identity(c).edition}));
  ctx.origin={kind:'scope',scope:'direito'};ctx.visited=visited;b.archived=false;
  assert.equal(StudyPlan.continuation(p,session,start).items.length,0);
  assert.equal(StudyPlan.continuation(p,{studyContext:{origin:{kind:'scope',scope:'contabilidade publica'},sources:[]}},start).items[0].deckId,'a');
});
test('fila escolhe a origem vencida nas duas ordens e respeita recortes e edição',()=>{
  for(const order of [['original','copia'],['copia','original']]){
    const p=profile();
    for(const id of order)deck(p,id,id==='original'?'Contabilidade Pública':'Direito');
    const original=p.decks.find(r=>r.deck.deckId==='original').deck.cards[0];
    record(p,'original',original,start);
    const q=StudyPlan.queue(p,{time:start+day,preset:'review'});
    assert.equal(q.length,1);assert.equal(q[0].deckId,'original');
    assert.equal(StudyPlan.queue(p,{time:start+day,scope:'Direito',preset:'review'}).length,0);
    const copy=p.decks.find(r=>r.deck.deckId==='copia');
    copy.deck.cards[0]={...copy.deck.cards[0],options:['A','C']};
    p.atlas.rpg.exams={version:1,activeId:null,byId:{x:{id:'x',deckIds:['copia'],weights:{}}}};
    assert.equal(StudyPlan.queue(p,{time:start+day,examId:'x',preset:'review'}).length,0);
    p.decks.find(r=>r.deck.deckId==='original').archived=true;
    assert.equal(StudyPlan.queue(p,{time:start+day,preset:'review'}).length,0);
    assert.equal(StudyPlan.queue(p,{time:start+day,examId:'missing'}).length,0);
  }
});
test('domínio ativo vence no dia, histórico preservado e revisão antecipada conserva prazo ao acertar',()=>{
  const p=profile(),r=deck(p,'a','Contabilidade Pública'),c=r.deck.cards[0];
  record(p,'a',c,start);record(p,'a',c,start+day);
  const due=Learning.memory(p.atlas,'a',c).due;
  record(p,'a',c,start+2*day,'hit',3);
  assert.equal(Learning.memory(p.atlas,'a',c).due,due);
  for(const offset of [2,4,5,12]){
    const time=start+offset*day,summary=StudyPlan.summary(p,{time}),territory=Atlas.territory(p.atlas,p,time,'vale');
    const heat=Campaign.heat(p,'a','M','T',time);
    assert.equal(summary.mastered,territory.activeMastered);assert.equal(heat.mastered,summary.mastered);
    assert.equal(heat.due,summary.due);
    if(offset===4){assert.equal(summary.mastered,0);assert.equal(summary.due,1);assert.equal(territory.mastered,1);}
  }
  record(p,'a',c,start+3*day,'miss',4);
  assert.equal(Learning.memory(p.atlas,'a',c).due,Atlas.day(start+4*day));
});
test('recordação exige três revisões elegíveis e baralho legado pertence ao Vale',()=>{
  const p=profile(),r=deck(p,'rota-contabilidade-publica-consolidado-30-v1','Revisão para concursos',
    [{...card,correct:null,options:[]}]),c=r.deck.cards[0];
  assert.equal(StudyPlan.scopes(p)[0].id,'contabilidade publica');
  record(p,r.deck.deckId,c,start,'recall');
  for(const [offset,expected] of [[1,0],[4,1]]){
    assert.equal(StudyPlan.summary(p,{time:start+offset*day}).mastered,0);
    Learning.record(p.atlas,{id:'r'+offset,deckId:r.deck.deckId,cardId:c.id,at:start+offset*day,
      outcome:'recall',recalled:true,difficulty:1},c);
    assert.equal(StudyPlan.summary(p,{time:start+offset*day}).mastered,expected);
  }
  assert.equal(StudyPlan.summary(p,{time:start+4*day}).mastered,1);
});
test('resultado guarda fontes, delta e impede revisão de edição alterada ou arquivada',async()=>{
  const p=profile(),a=deck(p,'a','Contabilidade Pública'),b=deck(p,'b','Direito',[{...card,prompt:'Outra'}]);
  beginMixed(p,[{deckId:'a',card:a.deck.cards[0]},{deckId:'b',card:b.deck.cards[0]}],{type:'review'});
  const ctx=StudyPlan.context(p,p.active,{kind:'home'});p.active.studyContext=ctx;
  ctx.added.push(Atlas.identity(a.deck.cards[0]).rewardKey);
  const attempts=[{deckId:'a',cardId:'c'},{deckId:'b',cardId:'c'}];
  assert.equal(ctx.territories.length,2);assert.equal(StudyPlan.recovery(p,attempts,ctx).items.length,2);
  b.deck.cards[0]={...b.deck.cards[0],options:['A','C']};a.archived=true;
  assert.equal(StudyPlan.recovery(p,attempts,ctx).unavailable.length,2);
  const restored=await readAtlasBackup(await makeAtlasBackup(p));
  assert.equal(restored.active.studyContext.added.length,1);
});
test('atividade em branco nunca paga missão e participação válida paga uma vez na entrega',async()=>{
  const p=profile(),doc=JSON.parse(await readFile(new URL('./fixtures/activities/mini-exemplo.arena-activity.json',import.meta.url),'utf8'));
  Activities.importDoc(p,doc);
  const empty=Activities.start(p,doc.activityId);Activities.submit(p,empty);StudyPlan.settle(p);
  assert.equal(Economy.state(p.atlas).balances.gold,0);
  const id=Activities.start(p,doc.activityId);Activities.answer(p,id,'q1',{choice:'B'});Activities.submit(p,id);
  assert.equal(Economy.state(p.atlas).balances.gold,21);
  assert.ok(p.activities.sessions[id].earned.some(r=>r.id.startsWith('mission:mini_simulado:')));
  Activities.submit(p,id);StudyPlan.settle(p);assert.equal(Economy.state(p.atlas).balances.gold,21);
  const restored=await readAtlasBackup(await makeAtlasBackup(p));StudyPlan.settle(restored);
  assert.equal(Economy.state(restored.atlas).balances.gold,21);
});
test('meta pessoal e prêmio de vinte cartões são independentes',()=>{
  const p=profile(),today=Atlas.currentDay(p.atlas,start);
  Worlds.preferences(p.atlas).goalCards=5;
  const answered={};p.atlas.used[today]={answered};
  for(let i=0;i<5;i++)answered['c'+i]=true;
  const m=Campaign.missions(p,start).find(x=>x.id.startsWith('daily:'));
  assert.equal(m.count,5);assert.equal(m.rewardGoal,20);
  StudyPlan.settle(p,start);assert.equal(Economy.state(p.atlas).balances.gold,0);
  for(let i=5;i<20;i++)answered['c'+i]=true;
  StudyPlan.settle(p,start);assert.equal(Economy.state(p.atlas).balances.gold,20);
  StudyPlan.settle(p,start);assert.equal(Economy.state(p.atlas).balances.gold,20);
});
test('campanha conserva a conquista quando o domínio ativo vence',()=>{
  const p=profile(),r=deck(p,'a','Contabilidade Pública'),c=r.deck.cards[0];
  for(const offset of [0,1]){
    const event={id:'historico'+offset,deckId:'a',cardId:c.id,at:start+offset*day,
      outcome:'hit',recalled:null,difficulty:1};
    Learning.record(p.atlas,event,c,p);
  }
  const h=Campaign.heat(p,'a','M','T',start+4*day);
  assert.equal(h.mastered,0);assert.equal(h.status,'Reconquista');
  assert.equal(h.historical,true);assert.ok(h.history.some(x=>x.type==='mastered'));
});
