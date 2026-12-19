const $=id=>document.getElementById(id);
const main=$('main'),dialog=$('dialog');
const e=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const fmt=new Intl.NumberFormat('pt-BR');
const date=new Intl.DateTimeFormat('pt-BR',{dateStyle:'short'});

const systemTheme=matchMedia('(prefers-color-scheme: light)');
const systemMotion=matchMedia('(prefers-reduced-motion: reduce)');
const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('rota-flashcards-data'):null;
const sharedViews=new Set(['baralhos','baralho','estudo','resultado','estatisticas','colecao','ajustes']);
const atlasViews=new Set(['atlas','mapa','territorio','desafio','personagens','conquistas','nivel','procurados','chefao','vitoria-prova','episodio','certeza','fusoes','teste-atlas','rpg-hub','rpg-study','rpg-combat','rpg-shop','rpg-exams','rpg-campaign','rpg-team','rpg-rival','rpg-base','rpg-hall','estudos','atividade','atividade-sessao','atividade-resultado']);
for(const route of ['gerenciar-atividades','editar-material'])atlasViews.add(route);
let database,data,busy=false,noticeTimer,modalAction,modalDownload, audio, master;
let atlasImportOrigin='';
let nextFusionIntro=null,nextTestBurst=null;
let testProfile=false;
let studyWriting=false, refreshPending=false;
let writeQueue=Promise.resolve(), pendingWrites=0;
globalThis.rotaWaitForSave=async()=>{
  while(studyWriting)await new Promise(resolve=>setTimeout(resolve,50));
  await writeQueue;
};
let query='',archived=false,filters={period:'30',deck:'',module:''};
function page(hash=location.hash) {
  const [name='',value='',id='']=hash.slice(1).split('/');
  if(name==='atlas'&&value) return sharedViews.has(value)?[value,id,true]:['atlas','',true];
  if(atlasViews.has(name)) return [name,value,true];
  return [sharedViews.has(name)?name:'inicio',value,false];
}
function appRoute(route,inAtlas=page()[2]) {
  if(!inAtlas) return route;
  if(route==='inicio') return 'atlas';
  return sharedViews.has(route.split('/')[0])?'atlas/'+route:route;
}
function resumeAtlasRoute() {
  const [view,id,inAtlas]=page();
  if(inAtlas) return;
  if(view==='estudo'&&data.active?.atlasOrigin) {
    history.replaceState(history.state,'','#atlas/estudo');
  } else if(view==='resultado'&&data.sessions.some(session=>session.id===id&&session.atlasOrigin)) {
    history.replaceState(history.state,'','#atlas/resultado/'+id);
  }
}
function go(route) {
  const target=appRoute(route);
  if(location.hash==='#'+target) render(true);
  else location.hash=target;
}
const entry=id=>data.decks.find(row=>row.deck.deckId===id);
const title=row=>row.alias||row.deck.title;
const kept=()=>data.decks.filter(row=>!row.archived);
const allRows=id=>data.attempts.filter(record=>record.deckId===id);
const cardsStudied=row=>{const seen=new Set(allRows(row.deck.deckId).map(record=>record.cardId));return row.deck.cards.filter(c=>seen.has(c.id)).length;};
const countText=(count,word='cartão',plural='cartões')=>fmt.format(count)+' '+(count===1?word:plural);
const percent=value=>value===null?'—':value+'%';
const options=(values,selected)=>values.map(([id,label])=>'<option value="'+e(id)+'"'+(id===selected?' selected':'')+'>'+e(label)+'</option>').join('');
const btn=(id,label,{value='',primary=false,ghost=false,disabled=false,type='button'}={})=>'<button class="button'+(primary?' primary':'')+(ghost?' ghost':'')+'" type="'+type+'" data-act="'+e(id)+'" data-value="'+e(value)+'"'+(disabled?' disabled':'')+'>'+e(label)+'</button>';
const link=(route,label,primary=false)=>'<a class="button'+(primary?' primary':'')+'" href="#'+e(appRoute(route))+'">'+e(label)+'</a>';
const header=(name,note='',actions='')=>page()[2]?atlasMenuHeading(name,note,actions):'<div class="page-head"><div><h1>'+e(name)+'</h1>'+(note?'<p>'+e(note)+'</p>':'')+'</div>'+(actions?'<div class="actions">'+actions+'</div>':'')+'</div>';
const meter=(value,max,label)=>'<progress class="progress" value="'+value+'" max="'+Math.max(1,max)+'" aria-label="'+e(label)+'"></progress>';
const stat=(value,label)=>'<div class="number"><b>'+e(value)+'</b><span>'+e(label)+'</span></div>';
const missionRows=list=>list.map(m=>'<div class="row"><div class="label"><strong>'+e(m.title)+'</strong><span class="fine">'+(m.count===m.goal?'Concluída':m.count+' de '+m.goal)+'</span></div><mark>'+m.count+'/'+m.goal+'</mark></div>').join('');
const art=(index,mood='',caption='')=>'<div class="hero-art" data-stage="'+index+'">'+energyArt+'<div data-fox="'+index+'" data-mood="'+e(mood)+'"></div>'+
  '<div class="impact-ring" aria-hidden="true"></div><div class="burst-layer" aria-hidden="true"></div>'+
  (caption?'<span class="art-caption">'+e(caption)+'</span>':'')+'</div>';
const queueCount=id=>reviewQueue(data,id).length;

function notify(message) {
  clearTimeout(noticeTimer);
  const node=$('notification');
  node.hidden=false;
  node.textContent=message;
  noticeTimer=setTimeout(()=>{node.hidden=true;},4700);
}
function mutate(update) {
  pendingWrites++;
  busy=true;
  const status=$('save-status');
  if(status)status.hidden=false;
  const operation=writeQueue.then(async()=>{
    if(testProfile){
      const draft=structuredClone(data);
      const result=update(draft);
      draft.revision++;
      data=draft;
      return result;
    }
    const response=await localChange(database,update);
    data=response.data;
    channel?.postMessage({revision:data.revision});
    return response.result;
  });
  // Uma falha não interrompe as gravações seguintes.
  writeQueue=operation.catch(()=>{});
  return operation.finally(()=>{
    pendingWrites--;
    busy=pendingWrites>0;
    if(status)status.hidden=!busy;
    if(!busy&&!studyWriting&&refreshPending)queueMicrotask(refreshProfile);
  });
}
async function refreshProfile() {
  if(!database||testProfile)return;
  if(busy||studyWriting){
    refreshPending=true;
    return;
  }
  refreshPending=false;
  const fresh=await localSnapshot(database).catch(()=>null);
  if(fresh&&fresh.revision>data.revision){
    if(busy||studyWriting){refreshPending=true;return;}
    const old=data.active, next=fresh.active;
    const moved=old?.id!==next?.id||old?.pos!==next?.pos||
      JSON.stringify(old?.pending)!==JSON.stringify(next?.pending)||old?.mode!==next?.mode;
    data=fresh;
    if(powerDialog.open&&moved)powerDialog.close();
    const focused=document.activeElement;
    if(page()[0]==='estudo'&&moved){
      render();
      focusNode($('feedback-title')||$('question')||main);
    }else if(!dialog.open&&!powerDialog.open&&!focused?.matches?.('input, select, textarea, button, a')){
      render();
    }
  }
}
function announce(message){$('study-status').textContent=message;}

function applyPrefs() {
  const p=data.prefs;
  const theme=p.theme==='system'?(systemTheme.matches?'light':'dark'):p.theme;
  document.documentElement.dataset.theme=theme;
  const [view,,inAtlas]=page();
  const studying=view==='estudo'&&data.active;
  document.querySelector('meta[name="theme-color"]').content=studying?'#100b23':inAtlas?'#1a1428':theme==='light'?'#f3f4f9':'#090d1d';
  document.documentElement.style.setProperty('--study-font',p.font+'px');
  document.documentElement.dataset.motion=motionOK()?'on':'off';
  document.documentElement.dataset.visible=String(!document.hidden);
}
