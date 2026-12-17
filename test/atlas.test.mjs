import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {webcrypto} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import test from 'node:test';

const source=new URL('../src/',import.meta.url);
const files=['model.js','atlas/rules.js','atlas/worlds.js','atlas/learning.js','atlas/combat.js','atlas/economy.js','atlas/exams.js','atlas/saga.js','atlas/boss.js','atlas/saga.js','atlas/backup.js'];
const scripts=await Promise.all(files.map(file=>readFile(new URL(file,source),'utf8')));
const html=await readFile(new URL('shell.html',source),'utf8');
const example=JSON.parse(html.match(/id="example-data">([\s\S]*?)<\/script>/)[1]);
const vm=runInNewContext(scripts.join('\n')+'\n({Atlas,ValeBoss,blank,begin,reveal,grade,applyDeck,rank,makeBackup,validateBackup,makeAtlasBackup,readAtlasBackup,mergeAtlasRewards})',
  {Date,TextEncoder,crypto:webcrypto});
const {Atlas,ValeBoss,blank,begin,reveal,grade,applyDeck,rank,makeBackup,validateBackup,makeAtlasBackup,readAtlasBackup,mergeAtlasRewards}=vm;
const time=Date.parse('2026-12-14T15:00:00-03:00');
const tick=86400000;
const card=(n,correct=0)=>({id:'c'+n,module:'Vale',topic:'Vale',kind:'Aplicação',prompt:'Qual o orçamento do item '+n+'?',
  answer:'Orçamento '+n,options:correct===null?[]:['Orçamento '+n,'Outro'],correct,source:'Demonstração'});
function entries(cards){
  const d=blank();
  const deck={...example,deckId:'vale-teste',subject:'Contabilidade Pública',cards};
  applyDeck(d,deck);
  return {d,deck};
}
function event(n,index,at=time,outcome='hit',extra={}){
  return {id:'a'+n,deckId:'vale-teste',cardId:'c'+index,sessionId:'sessao',at,outcome,recalled:null,difficulty:1,xp:10,...extra};
}

test('fuso de estudo, dia válido, acertos por forma e deduplicação',()=>{
  const a=Atlas.blankAtlas();
  const {d}=entries(Array.from({length:25},(_,i)=>card(i)));
  assert.equal(Atlas.day(Date.parse('2026-12-16T02:59:00Z'))+1,Atlas.day(Date.parse('2026-12-16T03:01:00Z')));
  for(let i=0;i<19;i++)Atlas.apply(a,d,event(i,i),card(i));
  Atlas.apply(a,d,event(91,0),card(0));
  Atlas.apply(a,d,event(92,19,time,'skip'),card(19));
  assert.equal(a.validDays,0);
  const unlock=Atlas.apply(a,d,event(19,19),card(19));
  assert.equal(unlock.actor,'rota');
  assert.equal(Atlas.actor(a),'rota');
  assert.equal(a.hits,20);
  for(let i=0;i<20;i++)Atlas.apply(a,d,event(100+i,i,time+tick),card(i));
  assert.equal(a.validDays,2);
  assert.equal(a.hits,40);
  assert.equal(a.form,1);
  assert.equal(a.xp,19*10+20*6);
  const repeated=Atlas.apply(a,d,event(998,0,time+tick),card(0));
  assert.equal(repeated.xp,0);
  Atlas.apply(a,d,event(998,2,time+tick),card(2));
  assert.equal(a.hits,40);
  assert.equal(a.claimed.C01.seals,1);
});

test('domínio, XP de recordação e tempo de revisão',()=>{
  const a=Atlas.blankAtlas();
  const {d}=entries([card(0),card(1,null)]);
  Atlas.apply(a,d,event(1,0),card(0));
  Atlas.apply(a,d,event(2,1,time,'recall',{recalled:true,xp:0}),card(1,null));
  assert.equal(a.xp,15);
  Atlas.apply(a,d,event(3,0,time+tick),card(0));
  Atlas.apply(a,d,event(4,1,time+tick,'recall',{recalled:true,xp:0}),card(1,null));
  assert.equal(Atlas.territory(a,d,time+tick).mastered,1);
  assert.equal(Atlas.territory(a,d,time+tick).covered,2);
  assert.equal(a.claimed.R01.seals,1);
  assert.equal(a.claimed.D01.seals,1);
});

test('chefe congela oito cartões, pausa, perde ou vence e não premia duas vezes',()=>{
  const {d}=entries(Array.from({length:10},(_,i)=>card(i)));
  const a=Atlas.blankAtlas(),now=Date.now();
  assert.throws(()=>ValeBoss.beginRun(a,d),/60%/);
  for(let i=0;i<10;i++)Atlas.apply(a,d,event(i,i,now),card(i));
  const id=ValeBoss.beginRun(a,d);
  assert.equal(ValeBoss.beginRun(a,d),id);
  const run=ValeBoss.live(a);
  assert.equal(run.questions.length,8);
  assert.equal(new Set(run.questions.map(r=>r.card.id)).size,8);
  const total=a.xp;
  for(let i=0;i<8;i++){
    ValeBoss.respond(a,d,id,i,run.questions[i].card.correct);
    if(i===0)assert.throws(()=>ValeBoss.respond(a,d,id,i,0),/já foi registrada/);
    ValeBoss.step(a,d,id,i);
  }
  assert.equal(run.status,'won');
  assert.equal(a.xp,total);
  assert.equal(a.claimed['boss:vale'].seals,3);
  assert.equal(a.claimed.B01.seals,3);
  const id2=ValeBoss.beginRun(a,d);
  const second=ValeBoss.live(a);
  for(let i=0;i<3;i++){
    ValeBoss.respond(a,d,id2,i,1);
    ValeBoss.step(a,d,id2,i);
  }
  assert.equal(second.status,'lost');
  assert.throws(()=>ValeBoss.beginRun(a,d),/Recupere 2/);
});

function fixture(){
  const d=blank();
  const first={...example,deckId:'vale-teste',cards:example.cards.slice(0,18)};
  const archived={...example,deckId:'vale-arquivado',cards:example.cards.slice(18,20)};
  applyDeck(d,first);
  applyDeck(d,archived);
  d.decks[1].archived=true;
  for(let pass=0;pass<2;pass++){
    const length=pass===0?16:6;
    begin(d,'vale-teste',{cardIds:first.cards.slice(0,length).map(c=>c.id)});
    for(let i=0;i<length;i++){
      const s=d.active,c=s.order[s.pos];
      reveal(d,s.id,s.pos,c.correct);
      if(c.correct===null)s.pending.recalled=true;
      grade(d,s.id,s.pos,1);
      d.attempts.at(-1).at=Date.now()-tick;
    }
  }
  begin(d,'vale-teste',{cardIds:[first.cards[0].id]});
  reveal(d,d.active.id,0,d.active.order[0].correct);
  return makeBackup(d);
}
test('uma cópia real de v1 mantém dados, história e sessão e restaura também como v2',async()=>{
  const original=fixture();
  const copy=JSON.parse(JSON.stringify(original));
  const same=validateBackup(original);
  const restored=await readAtlasBackup(copy);
  assert.equal(restored.decks.length,2);
  assert.equal(restored.attempts.length,22);
  assert.equal(restored.decks[1].archived,true);
  assert.equal(restored.active.id,same.active.id);
  assert.equal(restored.active.pending.choice,same.active.pending.choice);
  assert.equal(rank(restored).form,restored.atlas.form);
  assert.deepEqual(JSON.stringify(restored.prefs),JSON.stringify(same.prefs));
  const v2=await makeAtlasBackup(restored);
  const reread=await readAtlasBackup(JSON.parse(JSON.stringify(v2)));
  assert.equal(reread.atlas.xp,restored.atlas.xp);
  assert.equal(JSON.stringify(reread.decks),JSON.stringify(restored.decks));
  assert.equal(JSON.stringify(reread.atlas.claimed),JSON.stringify(restored.atlas.claimed));
  assert.equal(mergeAtlasRewards(restored.atlas,reread.atlas).form,restored.atlas.form);
  await assert.rejects(()=>readAtlasBackup({...v2,checksum:'invalid'}),/alterado/);
});
if(process.env.ATLAS_QA_FIXTURE) await writeFile(process.env.ATLAS_QA_FIXTURE,JSON.stringify(fixture()));

test('primeira forma nasce no décimo acerto, antes de completar o primeiro dia',()=>{
  const {d}=entries(Array.from({length:10},(_,i)=>card(i)));
  const a=Atlas.blankAtlas();
  for(let i=0;i<9;i++)assert.equal(Atlas.apply(a,d,event(i,i),card(i)).form,null);
  assert.equal(Atlas.apply(a,d,event(12,9),card(9)).form,1);
  assert.equal(a.form,1);
  assert.equal(a.validDays,0);
  assert.equal(Atlas.actor(a),'rota');
});

test('crédito retroativo conserva autoria, deduplica dias e pode ser repetido sem efeito',()=>{
  const {d}=entries(Array.from({length:11},(_,i)=>card(i)));
  const a=Atlas.blankAtlas();
  d.attempts=[...Array.from({length:10},(_,i)=>event(i,i)),event(20,0),event(21,0,time+tick),event(22,10)];
  a.ledger.a22={actor:'lume',day:Atlas.day(time)};
  a.ledger.a2={actor:'rota',day:Atlas.day(time)};
  a.hits=1;
  Atlas.giveRotaHistory(a,d);
  assert.equal(a.hits,11);
  assert.equal(a.form,1);
  assert.equal(a.used[Atlas.day(time)].form[Atlas.identity(card(0)).rewardKey],true);
  Atlas.giveRotaHistory(a,d);
  assert.equal(a.hits,11);
});

test('estimativa do ataque corresponde à regra e ao piso do saldo',()=>{
  const {d}=entries([card(0)]);
  const a=Atlas.blankAtlas();
  a.xp=50;
  const quote=Atlas.riskQuote(a,'vale-teste',card(0),time);
  assert.equal(quote.hit,20);
  assert.equal(quote.miss,-28);
  const actual=Atlas.apply(a,d,event(1,0,time,'miss',{risk:true}),card(0));
  assert.equal(actual.xp,quote.miss);
  assert.equal(Atlas.riskQuote(a,'vale-teste',card(0),time).eligible,false);
});

test('um selo por dia, baú a cada cinco selos e cosmético único após restaurar',async()=>{
  const {d,deck}=entries(Array.from({length:20},(_,i)=>card(i)));
  d.atlas=Atlas.blankAtlas();
  d.atlas.migrated=true;
  for(let n=0;n<5;n++){
    for(const [i,c] of deck.cards.entries()){
      const id=n+'-'+i;
      const r={id,deckId:deck.deckId,cardId:c.id,at:time+n*tick,outcome:'miss',difficulty:3,sessionId:'train'};
      Atlas.apply(d.atlas,d,r,c);
      Atlas.apply(d.atlas,d,r,c);
    }
  }
  assert.equal(d.atlas.validDays,5);
  assert.equal(Object.keys(d.atlas.claimed).filter(id=>id.startsWith('day:')).length,5);
  assert.equal(Atlas.sealCount(d.atlas),11);
  assert.equal(Atlas.sealsLeft(d.atlas),4);
  const first=d.atlas.claimed['cosmetic:1'];
  Atlas.equipCosmetic(d.atlas,'aura',1);
  const restored=await readAtlasBackup(await makeAtlasBackup(d));
  Atlas.reconcileSeals(restored.atlas);
  assert.equal(restored.atlas.cosmetics.aura,1);
  assert.equal(restored.atlas.claimed['cosmetic:1'].at,first.at);
  const isolated=Atlas.blankAtlas();
  for(let n=1;n<=10;n++){
    Atlas.grant(isolated,'day:'+n,time,1);
    Atlas.settleChests(isolated,time);
    assert.equal(Object.keys(isolated.claimed).filter(id=>id.startsWith('cosmetic:')).length,Math.floor(n/5));
  }
  assert.equal(isolated.claimed['cosmetic:2'].at,time);
  assert.equal(Atlas.cosmetic(2).type,'pose');
});

test('disciplina importada ganha território, guardião e baú estáveis sem deslocar o Vale',async()=>{
  const {d,deck}=entries(Array.from({length:12},(_,i)=>card(i)));
  d.atlas=Atlas.blankAtlas();
  d.atlas.migrated=true;
  const imported={...deck,deckId:'tax',subject:'Direito Tributário',title:'Crédito tributário',cards:
    deck.cards.map(item=>({...item,prompt:'Tributário: '+item.prompt}))};
  applyDeck(d,imported);
  applyDeck(d,{...imported,deckId:'tax-2',subject:' direito  tributario '});
  const key='subject:direito tributario';
  assert.equal(Atlas.territoryKey(d.decks.find(row=>row.deck.deckId==='tax-2')),key);
  assert.equal(Atlas.territoryKey({archived:false,deck:{title:'Introdução ao MCASP',subject:''}}),'vale');
  assert.equal(Atlas.territoryKey({archived:false,deck:{title:'Contabilidade Aplicada',subject:'Orçamento'}}),'subject:orcamento');
  assert.equal(Atlas.territory(d.atlas,d,time,key).size,12);
  assert.equal(Atlas.territory(d.atlas,d,time,key).open,false);
  for(let day=0;day<2;day++){
    for(const [i,c] of imported.cards.entries()){
      Atlas.apply(d.atlas,d,{id:'trib-'+day+'-'+i,deckId:'tax',cardId:c.id,at:time+day*tick,
        outcome:'hit',difficulty:1,sessionId:'tributo'},c);
    }
  }
  assert.equal(Atlas.territory(d.atlas,d,time+tick,key).open,true);
  assert.equal(Atlas.territory(d.atlas,d,time+tick).covered,0);
  assert.ok(d.atlas.claimed['chest:'+key]);
  const id=ValeBoss.beginRun(d.atlas,d,key);
  assert.equal(d.atlas.runs[id].territory,key);
  assert.ok(d.atlas.runs[id].questions.every(q=>q.deckId==='tax'));
  const restored=await readAtlasBackup(await makeAtlasBackup(d));
  assert.equal(restored.atlas.runs[id].territory,key);
  assert.ok(restored.atlas.claimed['chest:'+key]);
});
