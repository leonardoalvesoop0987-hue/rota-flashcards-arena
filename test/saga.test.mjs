import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {runInNewContext} from 'node:vm';

const src=new URL('../src/',import.meta.url);
const files=['model.js','atlas/rules.js','atlas/boss.js','atlas/saga.js'];
const source=(await Promise.all(files.map(file=>readFile(new URL(file,src),'utf8')))).join('\n');
const api=runInNewContext(source+'\n({Saga,Atlas,blank,beginMixed,makeBackup,validateBackup})');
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
