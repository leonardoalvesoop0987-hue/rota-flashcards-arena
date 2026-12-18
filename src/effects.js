const energyArt = '<svg class="energy" viewBox="0 0 220 188" aria-hidden="true">'+
  '<ellipse class="energy-glow" cx="110" cy="103" rx="65" ry="71"/>'+
  '<path class="energy-flame" d="M37 154 27 117 39 127 28 81 47 97 50 54 65 76 66 32 85 65 94 35 103 57 115 15 125 59 140 42 144 65 168 31 163 81 181 68 180 103 196 84 188 130 204 117 185 155Q116 179 37 154Z"/>'+
  '<path class="energy-core" d="M45 148 41 114 56 127 51 94 62 102 66 61 80 92 89 67 98 76 114 35 122 77 136 61 139 95 157 64 154 104 173 87 164 132 183 116 176 146"/>'+
  '<ellipse class="energy-ring" cx="110" cy="152" rx="88" ry="14"/>'+
  '<path class="energy-second" d="M25 135q-8-49 19-72l7 13 4-38 14 15 7-28 17 16 21-30 13 31 18-17 6 31 12-17 7 34 15-14q23 31 12 74"/>'+
  '<path class="energy-lightning" d="m42 52-18 20 19-6-12 20m147-28 16 18-18-5 16 24M61 26l15 12-6 6 12 9m72-29-12 12 7 6-9 7m-91 84-13 11 16-3m123-8 15 9-15-3"/>'+
  '</svg>';

function hydrateFoxes(parent=main) {
  for (const slot of parent.querySelectorAll('[data-fox]')) {
    const svg=$('fox-template').content.firstElementChild.cloneNode(true);
    svg.dataset.form=slot.dataset.fox;
    svg.dataset.mood=slot.dataset.mood||'';
    slot.replaceWith(svg);
  }
}

function volume() {return (data.prefs.volume??DEFAULT_VOLUME)/100;}
function primeSound(force=false) {
  if(!data || (!force&&!data.prefs.sound))return false;
  try {
    const Engine=window.AudioContext||window.webkitAudioContext;
    if(!Engine)return false;
    if(!audio){
      audio=new Engine();
      master=audio.createGain();
      master.gain.value=audioEnabledVolume();
      master.connect(audio.destination);
    }
    if(audio.state==='suspended')audio.resume().catch(()=>{});
    master.gain.setTargetAtTime(audioEnabledVolume(),audio.currentTime,.035);
    return true;
  }catch{return false;}
}
function audioEnabledVolume(){return data.prefs.sound ? volume()*.45 : 0;}

const scores = {
  hit:[[523,659,0,.15,'sine',.23],[784,880,.072,.16,'triangle',.18]],
  miss:[[267,157,0,.21,'triangle',.19]],
  combo:[[392,523,0,.14,'triangle',.23],[587,784,.095,.19,'sine',.24],[880,988,.185,.22,'sine',.19]],
  finish:[[262,330,0,.26,'triangle',.24],[392,440,.115,.25,'sine',.22],[523,659,.22,.42,'triangle',.22],[784,784,.31,.43,'sine',.14]],
  'power-0':[[330,440,0,.2,'sine',.2],[587,659,.14,.27,'sine',.19]],
  'power-1':[[84,255,0,.36,'triangle',.24],[330,440,.15,.35,'sine',.21],[523,659,.33,.32,'triangle',.22],[784,988,.44,.29,'sine',.20]],
  'power-2':[[65,264,0,.43,'triangle',.24],[250,90,.20,.13,'sawtooth',.08],[88,310,.27,.16,'sawtooth',.07],[420,660,.32,.31,'triangle',.2],[587,880,.43,.33,'sine',.25],[1047,1174,.53,.25,'sine',.14]],
  'power-3':[[49,94,0,.58,'triangle',.25],[96,244,.11,.54,'triangle',.17],[205,112,.31,.16,'sawtooth',.07],[294,392,.34,.42,'triangle',.19],[440,587,.47,.41,'triangle',.21],[659,880,.57,.47,'sine',.21],[988,1174,.72,.4,'sine',.16]],
};
function play(effect) {
  if(!scores[effect]||!primeSound())return;
  try{
    const now=audio.currentTime;
    for(const [from,to,delay,duration,wave,strength] of scores[effect]){
      const start=now+delay;
      const oscillator=audio.createOscillator(), envelope=audio.createGain();
      oscillator.type=wave;
      oscillator.frequency.setValueAtTime(from,start);
      oscillator.frequency.exponentialRampToValueAtTime(to,start+duration*.86);
      envelope.gain.setValueAtTime(.001,start);
      envelope.gain.exponentialRampToValueAtTime(strength,start+.023);
      envelope.gain.exponentialRampToValueAtTime(.001,start+duration);
      oscillator.connect(envelope).connect(master);
      oscillator.onended=()=>{oscillator.disconnect();envelope.disconnect();};
      oscillator.start(start);
      oscillator.stop(start+duration+.01);
    }
  }catch{ /* Os efeitos visuais continuam ativos. */ }
}
function motionOK(){return !!data?.prefs.motion&&!globalThis.document?.hidden&&
  !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;}
let motionObserver=null;
function watchMotion(root){
  motionObserver?.disconnect();
  if(typeof IntersectionObserver==='undefined')return;
  motionObserver=new IntersectionObserver(entries=>{
    for(const entry of entries)entry.target.dataset.inViewport=String(entry.isIntersecting);
  });
  root.querySelectorAll('.arena-session,.scene-camera,.atlas-return-banner').forEach(node=>motionObserver.observe(node));
}
function runMotion(node,frames,options){
  if(!motionOK()||typeof node?.animate!=='function')return null;
  const r=node.getBoundingClientRect();
  if(r.bottom<0||r.right<0||r.top>innerHeight||r.left>innerWidth)return null;
  return node.animate(frames,options);
}
function arenaCharacter(form,mood='') {
  const flames='<i></i>'.repeat(7), sparks='<i></i>'.repeat(12);
  return '<div class="arena-scene" aria-hidden="true"><div class="arena-ground"></div>'+
    '<div class="arena-aura"><div class="arena-glow"></div><div class="arena-flames">'+flames+'</div>'+
    '<div class="arena-sparks">'+sparks+'</div>'+
    '<svg class="arena-lightning" viewBox="0 0 240 220" fill="none"><path d="M43 45 21 77l19-5-19 36M201 41l22 35-19-3 19 35M41 117l-20 24 17-3-20 29m182-53 18 22-15-3 18 29"/></svg></div>'+
    '<div class="arena-character"><div data-fox="'+form+'" data-mood="'+e(mood)+'"></div></div>'+
    '<div class="arena-shock"></div><div class="arena-burst"></div></div>';
}
function arenaParticles(scene,count,fromX=0,fromY=0){
  const layer=scene?.querySelector('.arena-burst');
  if(!layer||!motionOK())return;
  for(let i=0;i<count;i++){
    const particle=document.createElement('i');
    const angle=i/count*Math.PI*2;
    const reach=54+i%5*20;
    layer.append(particle);
    const animation=runMotion(particle,[
      {opacity:0,transform:'translate('+fromX+'px,'+fromY+'px) scale(.65)'},
      {opacity:1,offset:.18},
      {opacity:0,transform:'translate('+Math.cos(angle)*reach+'px,'+Math.sin(angle)*reach+'px) scale(.3)'},
    ],{duration:460+i%4*65,easing:'ease-out'});
    if(animation)animation.onfinish=animation.oncancel=()=>particle.remove();
    else particle.remove();
  }
}
function animateArenaXp(stage,xp) {
  const scene=stage.querySelector('.arena-scene');
  const score=stage.querySelector('.arena-xp');
  const from=scene.getBoundingClientRect(), to=score.getBoundingClientRect();
  const x=to.left+to.width/2-from.left-from.width/2;
  const y=to.top+to.height/2-from.top-from.height*.55;
  const reward=document.createElement('span');
  reward.className='arena-xp-flight';
  reward.setAttribute('aria-hidden','true');
  reward.textContent='+'+xp+' XP';
  scene.append(reward);
  const flight=runMotion(reward,[
    {transform:'translate(-50%,-50%) scale(.72)',opacity:0},
    {transform:'translate(-60%,-85%) scale(1)',opacity:1,offset:.22},
    {transform:'translate(calc(-50% + '+x+'px),calc(-50% + '+y+'px)) scale(.64)',opacity:0},
  ],{duration:790,easing:'cubic-bezier(.25,.6,.33,1)'});
  if(flight)flight.onfinish=flight.oncancel=()=>reward.remove();
  else reward.remove();
}
function animateAdvance(xp) {
  if(!motionOK())return;
  runMotion(main.querySelector('.arena-reading'),[
    {opacity:.56,transform:'translateY(6px)'},{opacity:1,transform:'none'},
  ],{duration:190,easing:'ease-out'});
  if(!xp)return;
  const stage=main.querySelector('.arena-stage');
  const segment=stage ? Array.from(stage.querySelectorAll('.arena-ki .lit')).at(-1) : null;
  runMotion(segment,[{transform:'scaleY(1)'},{transform:'scaleY(1.55)',offset:.34},{transform:'scaleY(1)'}],
    {duration:410,easing:'ease-out'});
  runMotion(stage?.querySelector('.arena-xp'),[{transform:'scale(.94)'},{transform:'scale(1.13)',offset:.4},{transform:'none'}],
    {duration:380,easing:'ease-out'});
  if(segment&&stage){
    const scene=stage.querySelector('.arena-scene'), box=scene.getBoundingClientRect(), lit=segment.getBoundingClientRect();
    arenaParticles(scene,xp===15?16:8,lit.left+lit.width/2-box.left-box.width/2,lit.top-box.top-box.height*.56);
  }
  runMotion(stage?.querySelector('.arena-combo'),[{opacity:0,transform:'scale(.76)'},{opacity:1,transform:'scale(1.08)',offset:.62},{transform:'none'}],
    {duration:410,easing:'ease-out'});
}
function animateAnswer(outcome) {
  if(!motionOK())return;
  const stage=main.querySelector('.arena-stage');
  const scene=stage?.querySelector('.arena-scene');
  const fox=scene?.querySelector('.fox, .ax-arena-fox');
  const aura=scene?.querySelector('.arena-aura');
  const feedback=main.querySelector('.arena-feedback');
  const hit=outcome==='hit';
  runMotion(feedback,outcome==='recall'?[
    {opacity:0,transform:'perspective(620px) rotateX(-82deg)'},
    {opacity:1,transform:'perspective(620px) rotateX(8deg)',offset:.72},
    {transform:'none'},
  ]:[
    {opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'},
  ],{duration:outcome==='recall'?440:270,easing:'ease-out'});
  if(outcome==='hit'||outcome==='miss'){
    runMotion(fox,hit?[
      {transform:'none'},{transform:'translateY(-25px) scale(1.06)',offset:.35},{transform:'none'},
    ]:[
      {transform:'none'},{transform:'translateX(-8px) rotate(-4deg)',offset:.22},
      {transform:'translateX(6px) rotate(4deg)',offset:.46},{transform:'translateX(-3px)',offset:.66},{transform:'none'},
    ],{duration:hit?540:365,easing:'ease-out'});
    runMotion(aura,hit?[
      {opacity:.55,transform:'scale(.88)'},{opacity:1,transform:'scale(1.38)',offset:.31},{opacity:.86,transform:'none'},
    ]:[
      {opacity:.82},{opacity:.09,offset:.29},{opacity:.52},
    ],{duration:hit?615:620,easing:'ease-out'});
  }
  if(hit&&scene){
    const xp=xpFor(outcome,data.active.streak+1);
    runMotion(scene.querySelector('.arena-shock'),[
      {opacity:.84,transform:'scale(.25)'},{opacity:0,transform:'scale(1.35)'},
    ],{duration:610,easing:'ease-out'});
    arenaParticles(scene,[10,13,16,22][equipped(data)]);
    animateArenaXp(stage,xp);
  }
}
function animateRecall(recalled) {
  const fox=main.querySelector('.arena-character .fox, .arena-character .ax-arena-fox');
  if(fox)fox.dataset.mood=recalled?'hit':'miss';
  runMotion(fox,recalled?[
    {transform:'none'},{transform:'translateY(-13px) rotate(-2deg)',offset:.45},{transform:'none'},
  ]:[
    {transform:'none'},{transform:'translateY(5px) rotate(5deg)',offset:.43},{transform:'none'},
  ],{duration:360,easing:'ease-out'});
}

const powerDialog=$('power-dialog');
let powerTimer, powerEnd, powerFlow;
function showPower(i,{earned=false,previous=0,onClose=null}={}) {
  const form=forms[i];
  if(!form)return;
  const copy=$('power-content');
  clearTimeout(powerTimer);
  clearTimeout(powerEnd);
  powerFlow={onClose};
  const motion=motionOK();
  const initial=motion?previous:i;
  copy.innerHTML='<div class="arena-evolution" data-form="'+initial+'" data-phase="'+(motion?'charge':'arrive')+'">'+
    arenaCharacter(initial)+'<div class="arena-flash" aria-hidden="true"></div>'+
    '<div class="arena-evolution-copy"><p class="arena-kind">'+(earned?'Forma conquistada':'Prévia da transformação')+
    '</p><h2 id="power-title">'+e(form.name)+'</h2>'+
    btn('power-close',earned?'Pular cena':'Fechar prévia',{primary:true})+'</div></div>';
  hydrateFoxes(copy);
  if(!powerDialog.open)powerDialog.showModal();
  play('power-'+i);
  if(!motion)return;
  const stage=copy.querySelector('.arena-evolution');
  const scene=stage.querySelector('.arena-scene');
  powerTimer=setTimeout(()=>{
    if(!powerDialog.open)return;
    stage.dataset.form=String(i);
    stage.dataset.phase='arrive';
    scene.querySelector('.fox').dataset.form=String(i);
    arenaParticles(scene,[10,15,19,25][i]);
  },890);
  if(earned)powerEnd=setTimeout(()=>powerDialog.close(),2500);
}
function cancelPower() {
  powerFlow=null;
  if(powerDialog.open)powerDialog.close();
}
powerDialog.addEventListener('close',()=>{
  clearTimeout(powerTimer);
  clearTimeout(powerEnd);
  $('power-content').replaceChildren();
  const flow=powerFlow;
  powerFlow=null;
  flow?.onClose?.();
});

function atlasSpecial(counter=false) {
  const scene=main.querySelector('.arena-stage .ax-arena');
  if(!scene)return;
  const hero=Atlas.character(Atlas.actor(data.atlas));
  const burst=document.createElement('div');
  burst.className='saga-special';
  burst.dataset.hero=counter?'counter':hero.id;
  const label=document.createElement('strong');
  label.textContent=counter?'Contra-ataque':hero.attack;
  burst.append(label);
  scene.append(burst);
  announce(label.textContent);
  if(!counter){
    play('combo');

  }
  if(motionOK())runMotion(burst,[{opacity:.25,transform:'scale(.75)'},{opacity:1,transform:'scale(1)',offset:.2},{opacity:1,offset:.68},{opacity:0,transform:'scale(1.08)'}],
    {duration:760,easing:'ease-out'});
  setTimeout(()=>burst.remove(),780);
}

function watchStudyScroll() {
  const reading=main.querySelector('.arena-reading');
  const note=main.querySelector('.arena-scroll-note');
  if(!reading||!note)return;
  const update=()=>{note.hidden=reading.scrollHeight-reading.clientHeight-reading.scrollTop<6;};
  reading.addEventListener('scroll',update,{passive:true});
  reading.parentElement.addEventListener('toggle',update,true);
  update();
  if(typeof requestAnimationFrame==='function')requestAnimationFrame(update);
}
let atlasMomentTimer;
function atlasMoment(message) {
  announce(message);
  let node=$('atlas-moment');
  if(!node){
    node=document.createElement('div');
    node.id='atlas-moment';
    document.body.append(node);
  }
  node.textContent=message;
  clearTimeout(atlasMomentTimer);
  atlasMomentTimer=setTimeout(()=>node.remove(),780);
  runMotion(node,[{opacity:.35,transform:'translate(-50%,-6px)'},{opacity:1,transform:'translate(-50%,0)'}],
    {duration:260,easing:'ease-out'});
}

const duelPreloads=new Map();
let preloadKey="";
function preloadDuelPoses(scene) {
  const nodes=[...scene.querySelectorAll('[data-pose-id]')];
  const key=JSON.stringify([data.active?.id,nodes.map(node=>[
    node.dataset.poseId,atlasPoseCandidates(node.dataset.poseId,'guard')])]);
  if(key!==preloadKey){duelPreloads.clear();preloadKey=key;}
  for(const node of nodes){
    const id=node.dataset.poseId;
    for(const pose of node.matches('.ax-fight-hero, .ax-fight-support')?duelPoses:enemyPoses){
      const src=atlasPoseSrc(id,pose);
      if(src&&!duelPreloads.has(src)){
        const image=new Image();image.src=src;duelPreloads.set(src,image);
      }
    }
  }
}
let lastDuelSession=null;
function studyDuelIntro(sessionId=data.active?.id) {
  const scene=main.querySelector('.ax-duel-study');
  if(!scene){lastDuelSession=null;duelPreloads.clear();preloadKey='';return;}
  preloadDuelPoses(scene);
  if(lastDuelSession===sessionId)return;
  lastDuelSession=sessionId;
  if(!motionOK())return;
  runMotion(scene.querySelector('.arena-character'),[{transform:'translateX(-90%)',opacity:0},{transform:'none',opacity:1}],{duration:600,easing:'ease-out'});
  runMotion(scene.querySelector('.study-enemy-art'),[{transform:'translateX(90%)',opacity:0},{transform:'none',opacity:1}],{duration:600,easing:'ease-out'});
  duelLabel(scene,'VS',650);
}
function duelLabel(scene,text,duration,kind='') {
  const label=document.createElement('span');
  label.className='study-impact '+kind;
  label.textContent=text;
  scene.append(label);
  setTimeout(()=>label.remove(),duration);
}
function atlasFightEffect(kind,{action,damage}={}) {
  const scene=main.querySelector('.ax-duel-study');
  if(!scene||!motionOK())return;
  const actor=scene.querySelector('.arena-character'), hero=scene.querySelector('.ax-fight-hero');
  const foe=scene.querySelector('.study-enemy-art'), hp=Number(scene.querySelector('.study-enemy progress').value);
  const support=scene.querySelector('.ax-fight-support');
  const heroPose=name=>{
    if(hero)atlasSetSprite(hero,hero.dataset.poseId,name);
  };
  const foePose=name=>{
    if(!foe)return;
    const img=foe.querySelector('img');
    if(img)atlasSetSprite(img,foe.dataset.poseId,name);
    else foe.innerHTML=atlasEnemyVisual(foe.dataset.poseId,Number(foe.dataset.portrait),name);
  };
  const later=(ms,fn)=>setTimeout(()=>{if(scene.isConnected)fn();},ms);
  if(kind==='skip'||kind==='recall'){
    foePose('laugh');duelLabel(scene,'Ha!',500);
    later(500,()=>foePose(hp?'guard':'fall'));return;
  }
  const hit=kind==='hit', critical=hit&&!!data.active?.pending?.risk;
  const strike=hit?actor:foe, victim=hit?foe:actor;
  if(hit){
    const chain=((data.active?.streak??atlasCurrentCombat()?.combo??0)+1)%3;
    heroPose(action&&['special','form','team','link'].includes(action)?'special':chain===0?'special':chain===2?'kick':'punch');
    if(support)atlasSetSprite(support,support.dataset.poseId,'special');
  }
  else foePose('attack');
  const dir=hit?1:-1;
  runMotion(strike,[{transform:'none'},{transform:'translateX('+(-dir*9)+'%)',offset:.133},
    {transform:'translateX('+(dir*35)+'%)',offset:.32},{transform:'translateX('+(dir*35)+'%)',offset:.413},
    {transform:'none'}],{duration:750,easing:'linear'});
  later(240,()=>{
    if(hit)foePose('hit');else heroPose('hit');
    duelLabel(scene,critical?'CRÍTICO':hit?'✦ −'+(damage??1):'✦',450,critical?'critical':'');
    scene.classList.add('duel-flash');
    runMotion(scene,[{transform:'translateX(0)'},{transform:'translateX(-'+(critical?9:4)+'px)'},{transform:'translateX(4px)'},{transform:'none'}],{duration:220});
    runMotion(victim,[{transform:'none',filter:hit?'none':'sepia(1) saturate(6)'},{transform:'translateX('+(dir*16)+'%) rotate('+(dir*9)+'deg)',offset:.4},{transform:'none'}],{duration:440,easing:'ease-out'});
  });
  later(310,()=>scene.classList.remove('duel-flash'));
  later(750,()=>{
    heroPose('guard');
    if(support)atlasSetSprite(support,support.dataset.poseId,'guard');
    if(!hp){foePose('fall');heroPose('win');duelLabel(scene,'K.O.',900);
      later(900,()=>heroPose('guard'));}
    else foePose('guard');
  });
}
