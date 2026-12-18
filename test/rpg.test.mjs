import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {webcrypto} from 'node:crypto';
const files=['model.js','atlas/rules.js','atlas/worlds.js','atlas/learning.js','atlas/combat.js','atlas/economy.js','atlas/exams.js','atlas/campaign.js','atlas/study-plan.js','atlas/boss.js','atlas/saga.js','atlas/backup.js','activities.js'];
const code=(await Promise.all(files.map(p=>readFile(new URL('../src/'+p,import.meta.url),'utf8')))).join('\n');
const api=runInNewContext(code+'\n({Atlas,Worlds,Learning,Combat,Economy,Exams,Campaign,Saga,blank,applyDeck,begin,reveal,grade,makeAtlasBackup,readAtlasBackup})',{crypto:webcrypto,TextEncoder,structuredClone,Date});
function profile(){
  const d=api.blank();d.atlas=api.Atlas.blankAtlas();d.atlas.migrated=true;api.Worlds.ensure(d.atlas);api.Learning.migrate(d.atlas,d);
  const cards=Array.from({length:12},(_,i)=>({id:'c'+i,module:'Módulo',topic:'Tema',kind:'Aplicação',prompt:'Pergunta '+i,answer:'Resposta '+i,source:'Teste',options:['A','B','C','D','E'],correct:0}));
  api.applyDeck(d,{format:'rota-flashcards.deck',schemaVersion:1,deckId:'teste',revision:1,title:'Teste',subject:'Tema',source:'Teste',cards});
  return d;
}
test('backups dos universos antigos abrem no Aurora e conservam carreira, sessão e economia',async()=>{
  for(const universeId of ['fiscal','operacao']){
    const d=profile(),a=d.atlas;
    api.Worlds.select(a,{career:{id:'fiscal'},experience:'light',goalCards:35});
    api.Economy.credit(a,'seed',{gold:50},'Teste');
    a.rpg.base={version:1,level:2,vehicle:4};
    api.begin(d,'teste',{mode:'game'});api.Combat.start(d,d.active,{mode:'duel'});
    api.reveal(d,d.active.id,0,0);
    a.rpg.preferences.universeId=universeId;
    a.rpg.preferences.policeAvatarVariantByCareer={pc:'f'};
    Object.assign(d.active.combat,{universeId,heroAsset:'legacy-avatar',variants:{pc:'f'}});
    const restored=await api.readAtlasBackup(await api.makeAtlasBackup(d));
    assert.equal(restored.atlas.rpg.preferences.universeId,'aurora');
    assert.equal(restored.atlas.rpg.preferences.experience,'light');
    assert.equal(restored.atlas.rpg.preferences.goalCards,35);
    assert.equal(restored.atlas.rpg.career.id,'fiscal');
    assert.equal(restored.atlas.rpg.base.vehicle,4);
    assert.equal(restored.atlas.rpg.economy.balances.gold,50);
    assert.equal(restored.decks[0].deck.deckId,'teste');
    assert.equal(restored.active.id,d.active.id);
    assert.equal(restored.active.pending.outcome,d.active.pending.outcome);
    assert.equal(restored.active.combat.hero,d.active.combat.hero);
    assert.equal(restored.active.combat.heroAsset,'legacy-avatar');
    api.Worlds.ensure(restored.atlas);
    assert.equal(restored.atlas.rpg.preferences.universeId,'aurora');
    assert.ok(api.Combat.resolve(restored,restored.active,1));
  }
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

test('migração de concurso legado preserva vitória e é idempotente',()=>{
  const d=profile();d.atlas.exam={name:'Antigo',date:'2027-12-01',territories:['subject:tema'],scopeVersion:1,wonAt:1700000000000};
  api.Exams.migrate(d.atlas,d);const exams=d.atlas.rpg.exams;
  const id=exams.activeId;assert.ok(id);assert.equal(exams.byId[id].wonAt,1700000000000);
  assert.equal(exams.byId[id].deckIds[0],'teste');
  api.Exams.migrate(d.atlas,d);assert.equal(Object.keys(exams.byId).length,1);
});
test('pausa, troca entre fases e sequência exigem estado válido',()=>{
  const d=profile();api.begin(d,'teste',{mode:'game'});const s=d.active,c=api.Combat.start(d,s,{mode:'campaign'});
  api.Combat.pause(s);assert.equal(c.state,'paused');assert.equal(s.mode,'normal');
  api.Combat.pause(s);assert.equal(c.state,'awaitingAnswer');
  assert.throws(()=>api.Combat.choose(s,'link'));
  assert.throws(()=>api.Combat.swap(d,s,'lume'));
  c.swapWindow=true;assert.throws(()=>api.Combat.swap(d,s,'rota'));
  c.swapWindow=false;
});
test('pontuação personalizada valida valores e conserva branco',()=>{
  const d=profile();assert.throws(()=>api.Exams.scoring({hit:0}));
  const id=api.Exams.save(d.atlas,d,{name:'Prova',date:'2027-12-01',deckIds:['teste'],
    scoring:{hit:2,miss:-1,blank:.5,cut:8,minutes:60}});
  api.begin(d,'teste',{mode:'normal',type:'exam',cardIds:d.decks[0].deck.cards.map(c=>c.id)});
  const s=d.active;s.examId=id;s.examBlind={answers:[],ready:false};
  for(let i=0;i<s.order.length;i++)api.Exams.answer(s,i===0?0:i===1?1:null);
  api.Exams.submit(d);const h=d.atlas.rpg.exams.byId[id].history[0];
  assert.equal(h.score,6);assert.equal(h.max,24);
});
test('eventos e missões pagam uma vez e contratos respeitam limites',()=>{
  const d=profile(),event=api.Campaign.events(d)[0];
  api.Campaign.accept(d,event.id);
  assert.throws(()=>api.Campaign.claim(d,event.id));
  assert.ok(api.Campaign.contract(d,5).length<=10);
  assert.throws(()=>api.Campaign.contract(d,7));
});
test('classificação manual e prestígio preservam histórico',()=>{
  const d=profile();api.Learning.mark(d.atlas,'teste','c0','contrast');
  assert.equal(d.atlas.rpg.learning.tags['teste/c0'],'contrast');
  assert.equal(api.Learning.dimension(d.decks[0].deck.cards[0],'contrast'),'contrast');
  assert.throws(()=>api.Economy.prestige(d));

});
test('fusão distribui cartões únicos e permite treino simplificado',()=>{
  const d=profile();const row=d.decks[0];const second=structuredClone(row);
  second.deck.deckId='outro';second.deck.subject='Outro';second.deck.cards=second.deck.cards.map((c,i)=>({...c,prompt:'Outra '+i,answer:'Outra resposta '+i}));
  d.decks.push(second);d.atlas.fusions={rotara:1700000000000};d.atlas.claimed['char:guara']={at:1700000000000,seals:0};
  const keys=api.Saga.territories(d).map(t=>t.key);
  const cards=api.Saga.fusionCards(d,'rotara',keys,true);
  assert.equal(new Set(cards.map(x=>api.Atlas.identity(x.card).rewardKey)).size,cards.length);
});
