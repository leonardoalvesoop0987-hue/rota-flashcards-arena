import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';

const read=name=>readFile(new URL('../src/'+name,import.meta.url),'utf8');
const model=await read('model.js');
const state=await read('app-state.js');
const actions=await read('actions.js');
const between=(source,start,end)=>source.slice(source.indexOf(start),source.indexOf(end,source.indexOf(start)));

test('gravações concorrentes são serializadas e revelação livre avança após uma gravação',async()=>{
  const context=runInNewContext(model+'\n'+
    between(state,'function mutate(update)','async function refreshProfile()')+'\n'+
    between(actions,'function sessionSnapshot(s)','async function studyAction')+'\n'+
    between(actions,'async function studyAction','async function handle(')+`
    let data=blank(), busy=false, studyWriting=false, refreshPending=false;
    let writeQueue=Promise.resolve(), pendingWrites=0, testProfile=true, database, channel;
    const $=()=>null, main={setAttribute(){},removeAttribute(){}};
    const page=()=>['estudo','',true], powerDialog={open:false}, location={hash:'#atlas/estudo'};
    const render=()=>{}, focusNode=()=>{}, animateAnswer=()=>{}, play=()=>{}, atlasFightEffect=()=>{}, motionOK=()=>false;
    ({mutate,studyAction,getData:()=>data,isBusy:()=>busy,setup(){
      const deck={format:'rota-flashcards.deck',schemaVersion:1,deckId:'teste',revision:1,title:'Teste',subject:'',source:'',
        cards:[{id:'c1',module:'Módulo',topic:'Tema',kind:'Recordação livre',prompt:'Pergunta?',answer:'Resposta',source:'Fonte',options:[],correct:null}]};
      applyDeck(data,validateDeck(deck));begin(data,'teste',{mode:'game'});data.active.atlasOrigin=true;
    }})
  `,{structuredClone,queueMicrotask,Date,Math,globalThis:{crypto:globalThis.crypto}});
  context.setup();
  const first=context.mutate(d=>{d.prefs.font=25;});
  const reveal=context.studyAction('choose','null');
  await Promise.all([first,reveal]);
  assert.equal(context.getData().active.pending.outcome,'recall');
  assert.equal(context.getData().prefs.font,25);
  assert.equal(context.isBusy(),false);
  await assert.rejects(context.mutate(()=>{throw Error('falha');}));
  await context.mutate(d=>{d.prefs.font=26;});
  assert.equal(context.getData().prefs.font,26);
});
