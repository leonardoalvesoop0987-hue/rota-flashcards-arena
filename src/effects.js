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
function motionOK(){return !!data?.prefs.motion&&!reduce.matches;}
function runMotion(node,frames,options){
  if(!motionOK()||typeof node?.animate!=='function')return null;
  return node.animate(frames,options);
}
function animateAdvance(xp) {
  if(!motionOK())return;
  runMotion(main.querySelector('.study-card'),[
    {transform:'translateY(6px)',opacity:.74},{transform:'none',opacity:1},
  ],{duration:210,easing:'ease-out'});
  if(!xp)return;
  const combo=xp===15;
  const score=main.querySelector('.coach-xp');
  if(!score)return;
  runMotion(score,[
    {transform:'scale(1)'},{transform:'scale('+(combo?1.10:1.05)+')',offset:.48},{transform:'scale(1)'},
  ],{duration:combo?380:200,easing:'ease-out'});
  const gain=document.createElement('span');
  gain.className='coach-xp-gain';
  gain.setAttribute('aria-hidden','true');
  gain.textContent='+'+xp+' XP';
  score.append(gain);
  const animation=runMotion(gain,[
    {transform:'translateY(4px)',opacity:0},{opacity:1,offset:.16},
    {opacity:1,offset:.74},{transform:'translateY(-9px)',opacity:0},
  ],{duration:880,easing:'ease-out'});
  if(animation)animation.onfinish=animation.oncancel=()=>gain.remove();
  else gain.remove();
}
function animateAnswer(outcome) {
  if(!motionOK())return;
  const form=equipped(data);
  const stage=main.querySelector('.coach .hero-art');
  const pose=stage?.querySelector('.pose-'+form+' .motion-body');
  const feedback=main.querySelector('.feedback');
  const hit=outcome==='hit';
  runMotion(feedback,[{opacity:.45,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],{duration:225,easing:'ease-out'});
  if(outcome==='hit'||outcome==='miss')runMotion(pose,[
    {transform:'none'},{transform:hit?'translateY(-8px) rotate(-4deg) scale(1.05)':'translateY(3px) rotate(-5deg)',offset:.47},{transform:'none'},
  ],{duration:hit?360:290,easing:'ease-out'});
  if(hit&&stage){
    runMotion(stage.querySelector('.impact-ring'),[
      {opacity:.75,transform:'scale(.28)'},{opacity:0,transform:'scale(1.1)'},
    ],{duration:540,easing:'ease-out'});
    energyBurst(stage,form);
  }
}
const powerDialog=$('power-dialog');
let powerTimer, powerReady, powerFlow;
function energyBurst(stage,i) {
  const layer=stage.querySelector('.burst-layer');
  const bounds=stage.getBoundingClientRect();
  const count=[8,13,18,24][i];
  for(let n=0;n<count;n++){
    const dot=document.createElement('i');
    const angle=2*Math.PI*n/count + Math.random()*.29;
    const radius=(.22+Math.random()*.24)*Math.min(bounds.width,bounds.height*1.5);
    const x=Math.cos(angle)*radius, y=Math.sin(angle)*radius*.67-13;
    layer.append(dot);
    const animation=runMotion(dot,[{opacity:0,transform:'translate(0,0) scale(.65)'},{opacity:.9,offset:.23},
      {opacity:0,transform:'translate('+x+'px,'+y+'px) rotate('+Math.round(angle*57)+'deg) scale(.45)'}],
    {duration:570+i*94,delay:Math.random()*105,easing:'cubic-bezier(.11,.72,.26,1)'});
    if(animation) animation.onfinish=animation.oncancel=()=>dot.remove();
    else dot.remove();
  }
}
const powerMotion = [
  {charge:180,arrival:475,wave:480,reach:1.15},
  {charge:310,arrival:570,wave:660,reach:1.45},
  {charge:365,arrival:600,wave:750,reach:1.25},
  {charge:425,arrival:670,wave:860,reach:1.63},
];
function showPower(i,{earned=false,previous=0,onClose=null}={}) {
  const form=forms[i];
  if(!form)return;
  const copy=$('power-content');
  clearTimeout(powerTimer);
  clearTimeout(powerReady);
  powerFlow={onClose,returnFocus:document.activeElement};
  copy.innerHTML=art(i)+'<div class="power-copy"><p class="eyebrow">'+(earned?'Transformação conquistada':'Prévia da transformação')+
    '</p><h2 id="power-title">'+e(form.name)+'</h2><p>'+e(form.detail)+'</p>'+
    btn('power-close',earned?'Pular cena':'Fechar prévia',{primary:true})+'</div>';
  hydrateFoxes(copy);
  if(!powerDialog.open)powerDialog.showModal();
  play('power-'+i);
  const stage=copy.querySelector('.hero-art');
  const fox=stage.querySelector('.fox');
  if(!motionOK())return;
  if(i!==previous)fox.dataset.form=String(previous);
  const {charge,arrival,wave,reach}=powerMotion[i];
  const energy=stage.querySelector('.energy');
  runMotion(energy,[{opacity:.32,transform:'translate(-50%,-50%) scale(.54)'},
    {opacity:.85,transform:'translate(-50%,-50%) scale(.76)'}],
  {duration:charge,easing:'ease-in'});
  powerTimer=setTimeout(()=>{
    if(!powerDialog.open)return;
    fox.dataset.form=String(i);
    runMotion(fox.querySelector('.pose-'+i+' .motion-body'),[
      {opacity:.56,transform:'translateY(8px) scale(.86)'},{opacity:1,transform:'translateY(-7px) scale(1.07)',offset:.52},{opacity:1,transform:'none'},
    ],{duration:arrival,easing:'cubic-bezier(.18,.73,.22,1)'});
    runMotion(energy,[{opacity:.9,transform:'translate(-50%,-50%) scale(.72)'},
      {opacity:1,transform:'translate(-50%,-53%) scale(1.18)',offset:.40},{opacity:.82,transform:'translate(-50%,-50%) scale(1)'}],
    {duration:wave,easing:'ease-out'});
    runMotion(stage.querySelector('.impact-ring'),[
      {opacity:.72,transform:'scale(.18)'},{opacity:.52,offset:.33},{opacity:0,transform:'scale('+reach+')'},
    ],{duration:wave,easing:'ease-out'});
    if(i===2)runMotion(stage.querySelector('.energy-lightning'),[
      {opacity:.25},{opacity:.92,offset:.3},{opacity:.62},
    ],{duration:520,easing:'ease-out'});
    if(i===3)runMotion(stage.querySelector('.energy-second'),[
      {opacity:.1,transform:'scale(.76)'},{opacity:1,transform:'scale(1.08)',offset:.5},{opacity:.7,transform:'scale(1)'},
    ],{duration:wave,easing:'ease-out'});
    energyBurst(stage,i);
  },charge);
  if(earned)powerReady=setTimeout(()=>{
    const action=copy.querySelector('[data-act="power-close"]');
    if(action&&powerDialog.open)action.textContent='Continuar treino';
  },charge+arrival);
}
function cancelPower() {
  powerFlow=null;
  if(powerDialog.open)powerDialog.close();
}
powerDialog.addEventListener('close',()=>{
  clearTimeout(powerTimer);
  clearTimeout(powerReady);
  $('power-content').replaceChildren();
  const flow=powerFlow;
  powerFlow=null;
  if(flow?.onClose)flow.onClose();
  else if(flow?.returnFocus?.isConnected)focusNode(flow.returnFocus);
});
