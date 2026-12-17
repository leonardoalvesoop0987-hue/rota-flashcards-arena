const Combat=(()=>{
  const modes=['duel','campaign','survival','tower','rematch','duo','exam','tournament','review'];
  const classes={
    rota:{name:'Combatente',passive:'Sequências ampliam o dano.'},lume:{name:'Especialista',passive:'Revisões elegíveis recebem bônus.'},
    dorso:{name:'Tanque',passive:'Reduz o impacto recebido.'},vertice:{name:'Velocista',passive:'Ganha foco adicional por acerto.'},
    guara:{name:'Ofensivo',passive:'Críticos mais fortes.'},bento:{name:'Defensor',passive:'Recuperação ampliada.'},nara:{name:'Suporte',passive:'Proteção compartilhada.'}
  };
  const actions={basic:'Básica',special:'Especial',defend:'Defesa',recover:'Recuperação',form:'Forma',team:'Dupla',link:'Sequência em dupla'};
  const opponents=['sentinela','regenerador','blindado','ilusionista','revivente','guardiao','campeao'];
  const goals={sentinela:'Responda para avançar',regenerador:'Evite erros que recuperam a vida rival',
    blindado:'Mantenha uma sequência para romper a proteção',ilusionista:'Alterne tópicos para ampliar o impacto',
    revivente:'Reserve turnos para a segunda etapa',guardiao:'Esgote a vida do guardião',campeao:'Conclua a etapa final do torneio'};
  const rules={
    duel:{waves:false,scale:0},campaign:{waves:true,scale:1},survival:{waves:true,scale:0},
    tower:{waves:true,scale:2},rematch:{waves:false,scale:1},duo:{waves:false,scale:0},
    exam:{waves:true,scale:1},tournament:{waves:true,scale:1},review:{waves:false,scale:0}
  };
  function pool(profile,mode,scope='geral'){
    const rows=profile.decks.filter(r=>!r.archived&&(!scope||scope==='geral'||Atlas.territoryKey(r)===scope));
    const eligible=new Set(rows.map(r=>r.deck.deckId));
    const all=Learning.queue(profile,{limit:100}).filter(i=>eligible.has(i.deckId));
    const seen=new Set(all.map(i=>Atlas.identity(i.card).rewardKey));
    for(const row of rows)for(const card of row.deck.cards){
      const key=Atlas.identity(card).rewardKey;if(seen.has(key))continue;
      seen.add(key);all.push({deckId:row.deck.deckId,card,bucket:'practice',score:0});
    }
    let list=all;
    if(mode==='rematch'){
      const runs=Object.values(profile.atlas.runs).filter(r=>r.status==='lost'||r.status==='won').sort((a,b)=>(b.ended??0)-(a.ended??0));
      const last=runs[0],misses=new Set(profile.atlas.rpg?.combat?.lastFailures??
        (last?.responses??[]).filter(r=>r.outcome!=='hit').map(r=>r.deckId+'/'+r.cardId));
      list=all.filter(i=>misses.has(i.deckId+'/'+i.card.id));
      if(!list.length)list=all.filter(i=>i.bucket==='weak'||i.bucket==='due');
    }
    if(mode==='duo'||mode==='tournament'||mode==='survival'){
      const groups=new Map();
      for(const item of list){const key=item.deckId+'/'+item.card.module+'/'+item.card.topic;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(item);}
      list=[];while([...groups.values()].some(g=>g.length))for(const group of groups.values())if(group.length)list.push(group.shift());
    }
    const limit={duel:8,campaign:30,survival:50,tower:list.length,rematch:12,duo:20,tournament:30}[mode]??20;
    return list.slice(0,limit);
  }
  function finish(profile,session){
    const c=session.combat;if(!c)return;
    const a=profile.atlas,r=Worlds.ensure(a);r.combat??={version:1,records:{},receipts:{}};
    if(r.combat.receipts[session.id])return;
    r.combat.receipts[session.id]=true;
    const key=c.mode+':'+(c.scope??'geral'),old=r.combat.records[key]??={bestPhase:0,completed:0,wins:0};
    old.bestPhase=Math.max(old.bestPhase,c.phase);old.completed++;old.wins+=Number(c.state==='won');
    (r.combat.history??=[]).push({id:session.id,mode:c.mode,state:c.state,phase:c.phase,at:Date.now()});
    if(c.misses)r.combat.lastFailures=[...new Set(c.misses)];
    if(c.state==='won'&&['campaign','survival','tower','tournament','rematch'].includes(c.mode)){
      const day=Atlas.currentDay(a);Economy.credit(a,'encounter:'+key+':'+day,{gold:15,fragments:1},'Encontro concluído');
    }
  }
  function start(profile,session,{mode='duel',seed=session.id}={}){
    if(session.combat)return session.combat;
    if(!modes.includes(mode))throw Error('Modalidade inválida.');
    const a=profile.atlas,hero=Atlas.actor(a)??'rota',n=session.order.length;
    const waveSize=({survival:6,tower:5,tournament:4,campaign:6,exam:6})[mode]??n;
    const stats=Economy.attributes(a);
    const maxHp=Math.max(3,Math.min(12,Math.ceil(n*.7)+2+Math.min(2,Math.floor(stats.vitality/3))));
    const maxEnemy=Math.max(1,Math.ceil(Math.min(n,waveSize)*.65));
    const enemy=mode==='tournament'&&n<=waveSize?'campeao':
      ['campaign','tower','exam'].includes(mode)?'guardiao':opponents[Saga.hash(String(seed))%6];
    if(enemy==='ilusionista'&&n>1){
      const groups=new Map(),order=[];
      session.order.forEach((card,i)=>{const key=card.topic;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(i);});
      while(order.length<n)for(const group of groups.values())if(group.length)order.push(group.shift());
      const cards=session.order,options=session.options,sources=session.sources;
      session.order=order.map(i=>cards[i]);session.options=order.map(i=>options[i]);if(sources)session.sources=order.map(i=>sources[i]);
    }
    const selected=profile.atlas.rpg?.team?.ally;
    const ally=selected&&Atlas.owns(a,selected)&&Worlds.hero(a,selected).id!==Worlds.hero(a,hero).id?selected:null;
    return session.combat={version:1,rulesVersion:3,mode,seed:String(seed),hero,heroForm:Atlas.settingsForm(a,hero),
      universeId:Worlds.preferences(a).universeId,heroAsset:Worlds.hero(a,hero).asset,
      ally,allyForm:ally?Atlas.reached(a,ally):null,allyAsset:ally?Worlds.hero(a,ally).asset:null,swapWindow:false,
      variants:structuredClone(Worlds.preferences(a).policeAvatarVariantByCareer),misses:[],
      reviewEligible:session.order.map((card,i)=>{
        const deckId=session.sources?.[i]??session.deckId;if(!card?.options||!deckId)return false;
        const m=Atlas.memoryFor(a,deckId,card);return !!m&&(m.due<=Atlas.currentDay(a)||m.outcome==='miss'||m.difficulty>=3);
      }),equipment:structuredClone(profile.atlas.rpg?.economy?.equipped??{}),cosmetics:structuredClone(a.cosmetics??{}),stats,state:'awaitingAnswer',phase:1,turn:0,
      maxHp,hp:maxHp,enemyMax:maxEnemy,enemyHp:maxEnemy,waveSize,energy:Math.min(6,2+Math.floor(stats.focus/3)),shield:0,combo:0,action:'basic',receipts:{},
      enemy,objective:goals[enemy],shieldHits:0,regens:0,revived:false,formTurns:0,formCooldown:0};
  }
  function choose(session,action){
    const c=session.combat;
    if(!c||session.pending||c.state!=='awaitingAnswer'||!Object.hasOwn(actions,action))throw Error('Ação indisponível.');
    if(action==='special'&&c.energy<3||action==='team'&&(!c.ally||c.energy<3)||action==='recover'&&c.energy<2||action==='form'&&c.energy<3)throw Error('Energia insuficiente.');
    if(action==='link'&&(!c.ally||c.energy<3||!c.lastHitTopic||c.lastHitTopic===session.order[session.pos]?.topic))throw Error('A sequência exige dois tópicos diferentes.');
    if(action==='form'&&!c.heroForm)throw Error('Forma ainda bloqueada.');
    if(action==='form'&&c.rulesVersion>=3&&(c.formTurns||c.formCooldown))throw Error('A forma ainda está em recarga.');
    c.action=action;delete c.item;
  }
  function swap(profile,session,ally){
    const c=session.combat;
    if(!c||session.pending||c.state!=='awaitingAnswer'||!c.swapWindow)throw Error('Troca disponível entre fases.');
    const avatar=id=>Worlds.hero(profile.atlas,id,c.universeId,c.variants);
    if(!Atlas.owns(profile.atlas,ally)||avatar(ally).id===avatar(c.hero).id)throw Error('Suporte inválido.');
    c.ally=ally;c.allyForm=Atlas.reached(profile.atlas,ally);c.allyAsset=avatar(ally).asset;c.swapWindow=false;c.action='basic';
  }
  function pause(session){
    const c=session.combat;if(!c||session.pending||!['awaitingAnswer','paused'].includes(c.state))throw Error('Encontro indisponível.');
    c.state=c.state==='paused'?'awaitingAnswer':'paused';
    session.mode=c.state==='paused'?'normal':'game';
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
    const action=c.action,spend={special:3,recover:2,form:3,team:3,link:3}[action]??0;
    c.swapWindow=false;
    c.energy=Math.max(0,c.energy-spend);
    if(action==='defend')c.shield=1;
    if(action==='recover')c.hp=Math.min(c.maxHp,c.hp+Math.max(1,Math.ceil(c.maxHp*(c.hero==='bento'?.2:.15))));
    c.combo=hit?c.combo+1:0;
    const review=c.rulesVersion>=3?c.reviewEligible?.[session.pos]===true:session.type==='review'||session.type==='hunt';
    if(!hit){const card=session.order[session.pos],deckId=session.sources?.[session.pos]??session.deckId;
      if(card?.id&&deckId)(c.misses??=[]).push(deckId+'/'+card.id);}
    let damage=hit?1:0;
    if(hit&&c.stats?.attack>=3)damage+=.5;
    if(hit&&c.combo%3===0)damage+=c.hero==='guara'||c.hero==='rota'?1:0.5;
    if(hit&&c.hero==='lume'&&review)damage+=.5;
    if(hit&&['special','team','link'].includes(action))damage*=2;
    if(c.rulesVersion>=3){
      if(action==='form'){c.formTurns=3;c.formCooldown=5;}
      if(hit&&c.formTurns>0)damage+=.5;
    }else if(hit&&action==='form')damage+=.5;
    if(hit&&['team','link'].includes(action)){
      const team=Worlds.ensure(profile.atlas).team??={affinity:0};
      team.affinity=Math.min(100,(team.affinity??0)+1);
      if(c.ally==='guara'||c.ally==='rota')damage+=.5;
      if(c.ally==='bento')c.hp=Math.min(c.maxHp,c.hp+1);
      if(c.ally==='nara'||c.ally==='dorso')c.shield=1;
      if(c.ally==='vertice')c.energy=Math.min(6,c.energy+1);
    }
    if(c.enemy==='blindado'){
      c.shieldHits=hit?(c.shieldHits??0)+1:0;
      if(hit&&c.shieldHits<2)damage=Math.min(1,damage);
    }
    if(hit&&c.enemy==='ilusionista'&&c.lastTopic===session.order[session.pos].topic)damage=Math.min(1,damage);
    c.lastTopic=session.order[session.pos].topic;
    c.lastHitTopic=hit?c.lastTopic:null;
    damage=hit?Math.max(1,Math.min(4,Math.round(damage))):0;
    c.enemyHp=Math.max(0,c.enemyHp-damage);
    if(hit)c.energy=Math.min(6,c.energy+1+Number(c.hero==='vertice')+Number(review&&difficulty<=2));
    if(!hit){
      let harm=c.shield?1:2;
      if(c.stats?.mobility>=3&&c.turn%3===2)harm=Math.max(1,harm-1);
      if(['dorso','nara'].includes(c.hero)||c.stats?.defense>=3)harm=Math.max(1,harm-1);
      c.hp=Math.max(0,c.hp-harm);c.shield=0;
      if(c.enemy==='regenerador'&&(c.regens??0)<3){c.enemyHp=Math.min(c.enemyMax,c.enemyHp+1);c.regens=(c.regens??0)+1;}
    }
    c.turn++;
    if(c.rulesVersion>=3){c.formTurns=Math.max(0,c.formTurns-1);c.formCooldown=Math.max(0,c.formCooldown-1);}
    if(c.hp===0)c.state='lost';
    else if(c.enemyHp===0){
      if(c.enemy==='revivente'&&!c.revived&&c.turn<session.order.length){
        c.revived=true;c.enemyHp=Math.max(1,Math.ceil(c.enemyMax*.35));
      }else if(c.turn<session.order.length&&rules[c.mode].waves){
        c.phase++;c.enemyHp=c.enemyMax=Math.max(1,Math.min(10,Math.ceil((session.order.length-c.turn>c.waveSize?c.waveSize:session.order.length-c.turn)*.65)+(c.mode==='tower'?Math.floor(c.phase/3)*2:rules[c.mode].scale)));
        if(c.rulesVersion>=2){
          const choices=opponents.filter(x=>x!==c.enemy);
          c.enemy=c.mode==='tournament'&&session.order.length-c.turn<=c.waveSize?'campeao':choices[Saga.hash(c.seed+':'+c.phase)%choices.length];
          c.objective=goals[c.enemy];c.shieldHits=0;c.regens=0;c.revived=false;
        }
        c.swapWindow=true;
        c.hp=Math.min(c.maxHp,c.hp+(c.mode==='survival'?2:1));
      }else c.state='won';
    }
    if(c.turn>=session.order.length&&c.state==='awaitingAnswer')c.state='completed';
    c.action='basic';
    return c.receipts[id]={hit,damage,action,state:c.state,phase:c.phase};
  }
  function validate(c){
    return !!c&&c.version===1&&(c.rulesVersion===undefined||[2,3].includes(c.rulesVersion)&&opponents.includes(c.enemy)&&c.objective===goals[c.enemy])&&
      (c.rulesVersion!==3||Number.isInteger(c.formTurns)&&c.formTurns>=0&&c.formTurns<=3&&Number.isInteger(c.formCooldown)&&c.formCooldown>=0&&c.formCooldown<=5)&&modes.includes(c.mode)&&Object.hasOwn(classes,c.hero)&&
      ['awaitingAnswer','won','lost','completed','paused'].includes(c.state)&&
      [c.hp,c.maxHp,c.enemyHp,c.enemyMax,c.energy,c.turn,c.phase].every(n=>Number.isSafeInteger(n)&&n>=0)&&
      c.hp<=c.maxHp&&c.enemyHp<=c.enemyMax&&c.energy<=6&&Object.hasOwn(actions,c.action)&&!!c.receipts;
  }
  return {modes,rules,classes,actions,pool,finish,start,choose,swap,pause,chooseItem,resolve,validate};
})();
