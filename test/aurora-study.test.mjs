import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash,webcrypto} from 'node:crypto';
import {runInNewContext} from 'node:vm';

const files=['model.js','atlas/rules.js','atlas/worlds.js','atlas/learning.js','atlas/economy.js','atlas/exams.js','atlas/campaign.js','atlas/boss.js','atlas/saga.js','atlas/study-plan.js','atlas/scene-camera.js'];
const code=(await Promise.all(files.map(p=>readFile(new URL('../src/'+p,import.meta.url),'utf8')))).join('\n');
const {Atlas,Worlds,Learning,Economy,StudyPlan,SceneCamera,blank,applyDeck,begin,reveal,grade}=runInNewContext(code+'\n({Atlas,Worlds,Learning,Economy,StudyPlan,SceneCamera,blank,applyDeck,begin,reveal,grade})',{Date,crypto:webcrypto});
function fixture(){
  const d=blank();d.atlas=Atlas.blankAtlas();d.atlas.migrated=true;Worlds.ensure(d.atlas);Learning.migrate(d.atlas,d);
  const cards=Array.from({length:12},(_,i)=>({id:'c'+i,module:'Módulo',topic:'Tema',kind:'Aplicação',prompt:'Pergunta '+i,answer:'A',source:'Teste',options:['A','B'],correct:0}));
  for(const [deckId,subject] of [['a','Contabilidade Pública'],['b','Direito']])
    applyDeck(d,{format:'rota-flashcards.deck',schemaVersion:1,deckId,revision:1,title:subject,subject,source:'Teste',cards:cards.map(c=>({...c,prompt:subject+' '+c.prompt}))});
  return d;
}
test('fila por disciplina preserva IDs e oferece revisão antecipada sem alterar memória',()=>{
  const d=fixture();assert.equal(StudyPlan.scopes(d).length,2);
  const q=StudyPlan.queue(d,{scope:'contabilidade publica',limit:5});
  assert.equal(q.length,5);assert.ok(q.every(x=>x.deckId==='a'));
  const id=begin(d,'a',{cardIds:['c0']});reveal(d,id,0,0);grade(d,id,0,1);
  const attempt=d.attempts.at(-1);Atlas.apply(d.atlas,d,attempt,d.decks[0].deck.cards[0]);
  Learning.record(d.atlas,attempt,d.decks[0].deck.cards[0],d);
  const before=JSON.stringify(d.atlas.rpg.learning.byCard);
  assert.equal(StudyPlan.summary(d,{scope:'contabilidade publica'}).seen,1);
  assert.equal(StudyPlan.queue(d,{topic:{deckId:'a',module:'Módulo',topic:'Tema'}}).length,12);
  assert.equal(JSON.stringify(d.atlas.rpg.learning.byCard),before);
});
test('recibos automáticos são idempotentes',()=>{
  const d=fixture();StudyPlan.settle(d);const first=JSON.stringify(Economy.state(d.atlas));
  StudyPlan.settle(d);assert.equal(JSON.stringify(Economy.state(d.atlas)),first);
});

test('vinte cartões distintos creditam a meta uma única vez',()=>{
  const d=fixture();
  for(const row of d.decks){
    const ids=row.deck.cards.map(c=>c.id),id=begin(d,row.deck.deckId,{cardIds:ids});
    for(let pos=0;pos<ids.length;pos++){
      const card=row.deck.cards.find(c=>c.id===d.active.order[pos].cardId);
      reveal(d,id,pos,0);grade(d,id,pos,1);
      const attempt=d.attempts.at(-1);Atlas.apply(d.atlas,d,attempt,card);Learning.record(d.atlas,attempt,card,d);
      StudyPlan.settle(d);
    }
  }
  const daily=Object.keys(Economy.state(d.atlas).receipts).filter(k=>k.startsWith('daily:'));
  assert.equal(daily.length,1);
  const before=JSON.stringify(Economy.state(d.atlas));StudyPlan.settle(d);
  assert.equal(JSON.stringify(Economy.state(d.atlas)),before);
});
test('câmera limita zoom e deslocamento e mantém ponto focal',()=>{
  const z=SceneCamera.zoomAt({scale:1,x:0,y:0},2,20,10);
  assert.equal(z.x,-20);assert.equal(z.y,-10);assert.equal(z.scale,2);
  const b=SceneCamera.bounds({...z,x:999,y:-999},100,100,150,150);
  assert.equal(b.x,25);assert.equal(b.y,-25);assert.equal(SceneCamera.zoomAt(z,99).scale,3);
});
test('arte protegida do Aurora conserva hashes do inventário',async()=>{
  const csv=await readFile(new URL('../docs/rpg/upgrade/INVENTARIO.csv',import.meta.url),'utf8');
  const rows=csv.split(/\r?\n/).map(line=>line.split(';')).filter(r=>r[1]==='aurora'&&r[4]==='sim');
  assert.equal(rows.length,283);
  for(const row of rows){
    const path=row[0],hash=row[9];
    const bytes=await readFile(new URL('../'+path,import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'),hash,path);
  }
});
