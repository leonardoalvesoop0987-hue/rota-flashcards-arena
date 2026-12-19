import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {runInNewContext} from 'node:vm';

const source=new URL('../src/',import.meta.url);
const files=['model.js','atlas/rules.js','atlas/worlds.js','atlas/learning.js','atlas/combat.js','atlas/economy.js','atlas/exams.js','atlas/campaign.js','atlas/study-plan.js','atlas/scene-camera.js','atlas/offline.js','atlas/rpg-views.js','atlas/boss.js','atlas/saga.js','app-state.js','effects.js','atlas/views.js','atlas/menus.js','atlas/saga-views.js','atlas/preview.js','atlas/city-views.js','activities.js','study-catalog.js','study-catalog-views.js','study-catalog-actions.js','material-editor.js','activity-views.js','views.js'];
const code=await Promise.all(files.map(name=>readFile(new URL(name,source),'utf8')));
const html=await readFile(new URL('shell.html',source),'utf8');
const example=JSON.parse(html.match(/id="example-data">([\s\S]*?)<\/script>/)[1]);

function createApp(){
  const classes=new Set();
  const location=new URL('https://arena.example/#atlas');
  const history={state:null,replaceState(_state,_title,hash){location.hash=hash;}};
  const node=()=>({classList:{add(){}},insertAdjacentHTML(){},addEventListener(){}});
  const main={innerHTML:'',firstElementChild:node()};
  const nodes=new Map([['main',main],['no-decks',{}]]);
  const document={
    addEventListener(){},
    body:{dataset:{},classList:{toggle:(name,on)=>on?classes.add(name):classes.delete(name)}},
    documentElement:{dataset:{},style:{setProperty(){}}},
    getElementById:id=>nodes.get(id)??node(),
    querySelector:()=>({content:''}),
    querySelectorAll:()=>[],
  };
  main.querySelectorAll=()=>[];
  main.querySelector=()=>null;
  const api=runInNewContext(code.join('\n')+`
    data=blank();
    applyDeck(data,deck);
    data.atlas=Atlas.blankAtlas();
    ({page,appRoute,render,go,data,begin,grade,reveal})
  `,{deck:example,document,location,history,setInterval(){},matchMedia:()=>({matches:false})});
  const render=hash=>{
    location.hash=hash;api.render();return main.innerHTML;
  };
  return {api,render,classes,location};
}

test('biblioteca, detalhes, estatísticas, ajustes e coleção mantêm a navegação do Atlas',()=>{
  const {render,classes}=createApp();
  const map=render('#atlas');
  assert.match(map,/href="#estudos"/);
  assert.match(map,/href="#atlas\/ajustes"/);
  assert.match(map,/href="#inicio" aria-label="Sair do Atlas"/);
  const library=render('#atlas/baralhos');
  assert.match(library,/class="ax-shell"/);
  assert.match(library,/href="#atlas\/baralho\//);
  assert.match(library,/href="#atlas\/estatisticas"/);
  assert.match(library,/href="#estudos" aria-current="page"/);
  const deckId=example.deckId;
  assert.match(render('#atlas/baralho/'+deckId),/href="#atlas\/baralhos"/);
  assert.match(render('#atlas/estatisticas'),/class="ax-shell"/);
  assert.match(render('#atlas/ajustes'),/Restaurar backup/);
  assert.match(render('#personagens/rota'),/href="#atlas\/colecao"/);
  assert.match(render('#atlas/colecao'),/href="#personagens\/rota" aria-current="page"/);
  assert(classes.has('atlas-mode'));
  assert.doesNotMatch(render('#baralhos'),/class="ax-shell"/);
  assert(!classes.has('atlas-mode'));
});

test('uma sessão existente mantém o Atlas no treino e no resultado ao usar as rotas do Atlas',()=>{
  const {api,render,classes,location}=createApp();
  const card=example.cards.find(c=>c.correct!==null);
  const id=api.begin(api.data,example.deckId,{cardIds:[card.id]});
  assert.equal(api.data.active.atlasOrigin,undefined);
  const study=render('#atlas/estudo');
  assert.match(study,/class="ax-arena-fox ax-fight-hero"[^>]* src=".\/atlas\/rota-fight-guard.webp"/);
  assert.match(study,/Rota · Base/);
  assert.equal(api.data.atlas.validDays,0);
  assert.match(study,/href="#territorio\/vale" aria-label="Voltar"/);
  assert(classes.has('atlas-mode')&&classes.has('study-mode'));
  api.reveal(api.data,id,0,card.correct);
  api.grade(api.data,id,0,0);
  api.go('resultado/'+id);
  assert.equal(location.hash,'#atlas/resultado/'+id);
  const result=render('#atlas/resultado/'+id);
  assert.match(result,/class="ax-shell"/);
  assert.match(result,/XP Atlas/);
  assert.match(result,/href="#territorio\/vale"/);
  assert.doesNotMatch(render('#resultado/'+id),/class="ax-shell"/);
});

test('restauração e imports resolvem o destino no contexto da rota',()=>{
  const {api,render}=createApp();
  render('#atlas/ajustes');
  assert.equal(api.appRoute('inicio'),'atlas');
  assert.equal(api.appRoute('baralho/deck'),'atlas/baralho/deck');
  assert.equal(api.appRoute('territorio/vale-decks'),'territorio/vale-decks');
  assert.deepEqual([...api.page('#atlas/pagina-invalida')],['atlas','',true]);
  render('#ajustes');
  assert.equal(api.appRoute('inicio'),'inicio');
  assert.equal(api.appRoute('baralho/deck'),'baralho/deck');
});

test('endereços antigos retomam as sessões do Atlas com Rota visível desde o primeiro cartão',()=>{
  const {api,render,location}=createApp();
  const card=example.cards.find(c=>c.correct!==null);
  const id=api.begin(api.data,example.deckId,{cardIds:[card.id]});
  api.data.active.atlasOrigin=true;
  const study=render('#estudo');
  assert.equal(location.hash,'#atlas/estudo');
  assert.match(study,/Rota · Base/);
  assert.doesNotMatch(study,/Sem personagem equipado/);
  api.reveal(api.data,id,0,card.correct);
  api.grade(api.data,id,0,0);
  assert.match(render('#resultado/'+id),/class="ax-shell"/);
  assert.equal(location.hash,'#atlas/resultado/'+id);
  assert(!api.data.atlas.claimed['char:rota']);
});
