const Combat=(()=>{
  const modes=['duel','campaign','survival','tower','rematch','duo','exam','tournament','review'];
  const classes={
    rota:{name:'Combatente',passive:'Sequências ampliam o dano.'},lume:{name:'Especialista',passive:'Revisões elegíveis recebem bônus.'},
    dorso:{name:'Tanque',passive:'Reduz o impacto recebido.'},vertice:{name:'Velocista',passive:'Ganha foco adicional por acerto.'},
    guara:{name:'Ofensivo',passive:'Críticos mais fortes.'},bento:{name:'Defensor',passive:'Recuperação ampliada.'},nara:{name:'Suporte',passive:'Proteção compartilhada.'}
  };
  const actions={basic:'Básica',special:'Especial',defend:'Defesa',recover:'Recuperação',form:'Forma',team:'Dupla'};
  function start(profile,session,{mode='duel',seed=session.id}={}){
    if(session.combat)return session.combat;
    if(!modes.includes(mode))throw Error('Modalidade inválida.');
    const a=profile.atlas,hero=Atlas.actor(a)??'rota',n=session.order.length;
    const waveSize=['survival','tower','tournament','campaign'].includes(mode)?Math.min(8,Math.max(3,Math.ceil(n/3))):n;
    const stats=Economy.attributes(a);
    const maxHp=Math.max(3,Math.min(12,Math.ceil(n*.7)+2+Math.min(2,Math.floor(stats.vitality/3))));
    const maxEnemy=Math.max(1,Math.ceil(Math.min(n,waveSize)*.65));
    return session.combat={version:1,mode,seed:String(seed),hero,ally:profile.atlas.rpg?.team?.ally??null,
      equipment:structuredClone(profile.atlas.rpg?.economy?.equipped??{}),stats,state:'awaitingAnswer',phase:1,turn:0,
      maxHp,hp:maxHp,enemyMax:maxEnemy,enemyHp:maxEnemy,waveSize,energy:2,shield:0,combo:0,action:'basic',receipts:{},
      enemy:['sentinela','regenerador','blindado','ilusionista','revivente','guardiao'][Saga.hash(String(seed))%6]};
  }
  function choose(session,action){
    const c=session.combat;
    if(!c||session.pending||c.state!=='awaitingAnswer'||!Object.hasOwn(actions,action))throw Error('Ação indisponível.');
    if(action==='special'&&c.energy<3||action==='team'&&(!c.ally||c.energy<3)||action==='recover'&&c.energy<2||action==='form'&&c.energy<3)throw Error('Energia insuficiente.');
    c.action=action;delete c.item;
  }
  function chooseItem(profile,session,id){
    const c=session.combat;
    if(!c||session.pending||c.state!=='awaitingAnswer'||!Economy.consumables.some(i=>i.id===id)||!profile.atlas.rpg?.economy?.inventory[id]?.quantity)throw Error('Consumível indisponível.');
    c.item=id;c.action='basic';
  }
  function resolve(profile,session,difficulty){
    const c=session.combat;if(!c)return null;
    const id=session.id+':'+session.pos;if(c.receipts[id])return c.receipts[id];
    const p=session.pending;if(!p||c.state!=='awaitingAnswer')return null;
    const hit=p.outcome==='hit'||p.outcome==='recall'&&p.recalled===true;
    if(c.item){
      if(Economy.consume(profile.atlas,c.item,'combat:'+id)){
        if(c.item==='restore')c.hp=Math.min(c.maxHp,c.hp+Math.max(1,Math.ceil(c.maxHp*.2)));
        if(c.item==='focus')c.energy=Math.min(6,c.energy+2);
        if(c.item==='shield')c.shield=1;
      }
      delete c.item;
    }
    const action=c.action,spend={special:3,recover:2,form:3,team:3}[action]??0;
    c.energy=Math.max(0,c.energy-spend);
    if(action==='defend')c.shield=1;
    if(action==='recover')c.hp=Math.min(c.maxHp,c.hp+Math.max(1,Math.ceil(c.maxHp*(c.hero==='bento'?.2:.15))));
    c.combo=hit?c.combo+1:0;
    const review=session.type==='review'||session.type==='hunt';
    let damage=hit?1:0;
    if(hit&&c.stats?.attack>=3)damage+=.5;
    if(hit&&c.combo%3===0)damage+=c.hero==='guara'||c.hero==='rota'?1:0.5;
    if(hit&&c.hero==='lume'&&review)damage+=.5;
    if(hit&&['special','team'].includes(action))damage*=2;
    if(hit&&action==='form')damage+=.5;
    if(hit&&c.enemy==='blindado'&&c.combo%2!==0)damage*=.5;
    damage=hit?Math.max(1,Math.min(4,Math.round(damage))):0;
    c.enemyHp=Math.max(0,c.enemyHp-damage);
    if(hit)c.energy=Math.min(6,c.energy+1+Number(c.hero==='vertice')+Number(review&&difficulty<=2));
    if(!hit){
      let harm=c.shield?1:2;
      if(['dorso','nara'].includes(c.hero)||c.stats?.defense>=3)harm=Math.max(1,harm-1);
      c.hp=Math.max(0,c.hp-harm);c.shield=0;
      if(c.enemy==='regenerador')c.enemyHp=Math.min(c.enemyMax,c.enemyHp+1);
    }
    c.turn++;
    if(c.hp===0)c.state='lost';
    else if(c.enemyHp===0){
      if(c.turn<session.order.length&&['survival','tower','tournament','campaign'].includes(c.mode)){
        c.phase++;c.enemyHp=c.enemyMax=Math.max(1,Math.min(10,Math.ceil((session.order.length-c.turn>c.waveSize?c.waveSize:session.order.length-c.turn)*.65)+(c.mode==='tower'?Math.floor(c.phase/3):0)));
        c.hp=Math.min(c.maxHp,c.hp+1);
      }else c.state='won';
    }
    if(c.turn>=session.order.length&&c.state==='awaitingAnswer')c.state='completed';
    c.action='basic';
    return c.receipts[id]={hit,damage,action,state:c.state,phase:c.phase};
  }
  function validate(c){
    return !!c&&c.version===1&&modes.includes(c.mode)&&Object.hasOwn(classes,c.hero)&&
      ['awaitingAnswer','won','lost','completed','paused'].includes(c.state)&&
      [c.hp,c.maxHp,c.enemyHp,c.enemyMax,c.energy,c.turn,c.phase].every(n=>Number.isSafeInteger(n)&&n>=0)&&
      c.hp<=c.maxHp&&c.enemyHp<=c.enemyMax&&c.energy<=6&&Object.hasOwn(actions,c.action)&&!!c.receipts;
  }
  return {modes,classes,actions,start,choose,chooseItem,resolve,validate};
})();
