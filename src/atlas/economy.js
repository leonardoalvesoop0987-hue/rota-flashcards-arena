const Economy=(()=>{
  const slots=['attack','protection','accessory','mobility','focus'],rarities=['comum','incomum','rara','épica','lendária'];
  const names={
    attack:['Técnica básica','Técnica precisa','Técnica firme','Técnica avançada','Técnica mestre'],
    protection:['Proteção leve','Proteção reforçada','Proteção tática','Proteção superior','Proteção de elite'],
    accessory:['Acessório simples','Acessório útil','Acessório raro','Acessório avançado','Acessório mestre'],
    mobility:['Calçado leve','Calçado firme','Calçado ágil','Calçado superior','Calçado mestre'],
    focus:['Foco básico','Foco estável','Foco preciso','Foco avançado','Foco mestre']
  };
  const catalog=slots.flatMap((slot,j)=>rarities.map((rarity,i)=>({id:slot+'-'+i,slot,rarity,name:names[slot][i],
    price:[30,45,75,120,180][i],unlock:i<3?null:i===3?'guardian':'exam',
    stat:['attack','defense','vitality','mobility','focus'][j],bonus:i+1})));
  const consumables=[{id:'restore',name:'Recuperação',price:20,effect:'Restaura até 20% da vida.'},
    {id:'focus',name:'Reserva de foco',price:25,effect:'Recupera 2 de energia.'},{id:'shield',name:'Proteção',price:25,effect:'Protege o próximo turno.'}];
  function state(a){
    const r=Worlds.ensure(a);
    return r.economy??={version:1,balances:{gold:0,fragments:0,medals:0},inventory:{},equipped:{},receipts:{}};
  }
  const seen=(s,id)=>!!(s.receipts[id]||s.replay?.[id]);
  function credit(a,id,amount,reason,at=Date.now()){
    const s=state(a);if(seen(s,id))return false;
    for(const [key,n] of Object.entries(amount)){
      if(!Object.hasOwn(s.balances,key)||!Number.isSafeInteger(n)||s.balances[key]+n<0)throw Error('Saldo inválido.');
    }
    for(const [key,n] of Object.entries(amount))s.balances[key]+=n;
    s.receipts[id]={amount,reason,at};return true;
  }
  function rewards(a,attempt,receipt,card){
    if(!receipt)return;
    const day=receipt.day;
    const count=Object.keys(a.used[day]?.answered??{}).length;
    for(const threshold of [5,10,15])if(count>=threshold)
      credit(a,'daily-part:'+day+':'+threshold,{gold:5},'Etapa diária',attempt.at);
    if(a.daily[day]?.answers>=20)credit(a,'daily:'+day,{gold:20},'Meta diária',attempt.at);
    if(!receipt.eligible)return;
    const key=card?Atlas.identity(card).rewardKey:attempt.deckId+'/'+attempt.cardId;
    if(a.recovered[key])credit(a,'recover:'+key,{gold:2,fragments:1},'Recuperação',attempt.at);
  }
  function questionKey(q){
    const normalize=s=>s.normalize('NFC').trim().toLocaleLowerCase('pt-BR').replace(/\s+/g,' ');
    return JSON.stringify([normalize(q.prompt),q.options.map(o=>normalize(o.text)).sort(),
      normalize(q.options.find(o=>o.key===q.answerKey)?.text??'')]);
  }
  function activityComplete(a,session,questions,at){
    const s=state(a),id='activity-complete:'+session.id;
    if(seen(s,id))return 0;
    const day=Atlas.observeClock(a,at),usage=s.activityUsage??={seen:{},days:{}};
    const daily=usage.days[day]??={xp:0,keys:{}};
    daily.completionKeys??={};daily.completionGold??=0;
    const keys=[...new Set(questions.map(questionKey))].filter(key=>!daily.completionKeys[key]);
    for(const key of keys)daily.completionKeys[key]=true;
    const gold=Math.min(Math.ceil(keys.length/5),Math.max(0,20-daily.completionGold));
    daily.completionGold+=gold;
    credit(a,id,{gold},'Conclusão com estudo');
    return gold;
  }
  const activityBalance={firstHit:4,firstMiss:2,repeat:1,dailyXp:80};
  function activityReward(a,session,q,outcome,at){
    const s=state(a),id='activity-q:'+session.id+':'+q.id;
    if(seen(s,id))return false;
    const day=Atlas.observeClock(a,at);
    const usage=s.activityUsage??={seen:{},days:{}};
    const daily=usage.days[day]??={xp:0,keys:{}};
    const key=questionKey(q);
    const value=outcome==='hit'||outcome==='miss'?
      (daily.keys[key]?0:usage.seen[key]?activityBalance.repeat:outcome==='hit'?activityBalance.firstHit:activityBalance.firstMiss):0;
    const xp=Math.min(value,Math.max(0,activityBalance.dailyXp-daily.xp));
    if(outcome==='hit'||outcome==='miss'){daily.keys[key]=true;usage.seen[key]=true;}
    daily.xp+=xp;a.xp+=xp;a.peakXp=Math.max(a.peakXp??0,a.xp);
    s.receipts[id]={amount:{},reason:'Questão de atividade',at,xp};
    return xp;
  }
  function unlocked(a,item){
    return !item.unlock||item.unlock==='guardian'&&Object.keys(a.claimed).some(k=>k.startsWith('boss:'))||
      item.unlock==='exam'&&!!a.exam?.wonAt||item.unlock==='exam'&&Object.values(a.rpg?.exams?.byId??{}).some(e=>e.wonAt);
  }
  function buy(a,id,receipt){
    const s=state(a);if(seen(s,receipt))return false;
    const item=[...catalog,...consumables].find(x=>x.id===id);
    if(!item||item.slot&&!unlocked(a,item)||s.balances.gold<item.price)throw Error('Item indisponível ou saldo insuficiente.');
    if(item.slot&&s.inventory[id])throw Error('Este equipamento já está na coleção.');
    credit(a,receipt,{gold:-item.price},'Compra: '+id);
    if(s.inventory[id]&&!item.slot)s.inventory[id].quantity++;
    else s.inventory[id]={level:1,quantity:1};return true;
  }
  function equip(a,id){
    const s=state(a),item=catalog.find(x=>x.id===id);
    if(!item||!s.inventory[id])throw Error('Equipamento indisponível.');
    s.equipped[item.slot]=id;
  }
  function upgrade(a,id,receipt){
    const s=state(a),entry=s.inventory[id],item=catalog.find(x=>x.id===id);
    if(seen(s,receipt))return false;
    if(!item||!entry||entry.level>=3)throw Error('Melhoria indisponível.');
    const cost=entry.level*3;
    if(s.balances.fragments<cost)throw Error('Fragmentos insuficientes.');
    credit(a,receipt,{fragments:-cost},'Melhoria: '+id);entry.level++;return true;
  }
  function consume(a,id,receipt){
    const s=state(a);
    if(seen(s,receipt))return false;
    if(!consumables.some(i=>i.id===id)||!s.inventory[id]?.quantity)throw Error('Consumível indisponível.');
    if(--s.inventory[id].quantity===0)delete s.inventory[id];
    s.receipts[receipt]={amount:{},reason:'Uso: '+id,at:Date.now()};return true;
  }
  function attributes(a){
    const s=state(a),out={attack:0,defense:0,vitality:0,mobility:0,focus:0};
    for(const id of Object.values(s.equipped)){
      const item=catalog.find(x=>x.id===id),entry=s.inventory[id];
      if(item&&entry)out[item.stat]+=Math.min(7,item.bonus+entry.level-1);
    }
    return out;
  }
  function base(a){return Worlds.ensure(a).base??={version:1,level:0,vehicle:0};}
  function upgradeBase(a){
    const b=base(a);
    if(!Worlds.pack(a).capabilities.baseUpgrades||b.level>=5)throw Error('Base indisponível.');
    const level=b.level+1,cost=level*30;
    if(state(a).balances.gold<cost)throw Error('Créditos insuficientes.');
    if(credit(a,'base:'+level,{gold:-cost},'Melhoria da base'))b.level=level;
  }
  function vehicle(a,index){
    if(!Worlds.pack(a).capabilities.vehicles||!Number.isInteger(index)||index<0||index>5)throw Error('Veículo indisponível.');
    base(a).vehicle=index;
  }
  function travel(profile,deckId,location=null){
    const a=profile.atlas;
    const row=profile.decks.find(r=>!r.archived&&r.deck.deckId===deckId);
    if(!Worlds.pack(a).capabilities.vehicles||!row||location&&!row.deck.cards.some(c=>c.module===location.module&&c.topic===location.topic))
      throw Error('Destino indisponível.');
    const b=base(a);
    b.lastTrip={deckId,vehicle:b.vehicle,at:Date.now(),...(location?{module:location.module,topic:location.topic}:{})};
    return b.lastTrip;
  }
  function prestigeStatus(profile){
    const a=profile.atlas,p=Worlds.ensure(a).prestige??={version:1,rank:0,history:[]};
    const memory=Object.values(a.rpg?.learning?.byCard??{});
    const retained=memory.filter(m=>m.stage>=3&&Atlas.currentDay(a)-m.due<8).length;
    const days=new Set(profile.attempts.filter(r=>r.outcome==='hit'||r.recalled===true).map(r=>Atlas.day(r.at))).size;
    const form=Atlas.reached(a,Atlas.actor(a)??'rota');
    return {rank:p.rank,retained,days,form,ready:p.rank<3&&form===3&&retained>=3*(p.rank+1)&&days>=3*(p.rank+1)};
  }
  function prestige(profile){
    const a=profile.atlas,status=prestigeStatus(profile);
    if(!status.ready)throw Error('Requisitos de prestígio ainda pendentes.');
    const p=a.rpg.prestige;p.rank++;
    const title=['Observador','Analista','Referência'][p.rank-1];
    let cosmetic=1;while(a.claimed['cosmetic:'+cosmetic]||a.replayClaims?.['cosmetic:'+cosmetic])cosmetic++;
    Atlas.grant(a,'cosmetic:'+cosmetic,Date.now());
    p.history.push({rank:p.rank,at:Date.now(),title,cosmetic});
    credit(a,'prestige:'+p.rank,{medals:1,fragments:5},'Prestígio');
  }
  function validate(a){
    const object=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
    const time=v=>Number.isSafeInteger(v)&&v>0&&v<=8640000000000000;
    const s=a.rpg?.economy;if(s===undefined)return true;
    if(!object(s)||!['balances','inventory','equipped','receipts'].every(k=>object(s[k])))return false;
    if(s.replay!==undefined&&(!object(s.replay)||Object.entries(s.replay).some(([k,v])=>!k||k.length>2048||v!==true)))return false;
    const b=a.rpg?.base,p=a.rpg?.prestige;
    if(b&&!(b.version===1&&Number.isInteger(b.level)&&b.level>=0&&b.level<=5&&Number.isInteger(b.vehicle)&&b.vehicle>=0&&b.vehicle<=5&&
      (!b.lastTrip||typeof b.lastTrip.deckId==='string'&&Number.isInteger(b.lastTrip.vehicle)&&b.lastTrip.vehicle>=0&&b.lastTrip.vehicle<=5&&time(b.lastTrip.at))))return false;
    if(p&&!(p.version===1&&Number.isInteger(p.rank)&&p.rank>=0&&p.rank<=3&&Array.isArray(p.history)))return false;
    return s.version===1&&Object.keys(s.balances).length===3&&['gold','fragments','medals'].every(k=>Number.isSafeInteger(s.balances?.[k])&&s.balances[k]>=0)&&
      Object.entries(s.inventory??{}).every(([id,v])=>[...catalog,...consumables].some(i=>i.id===id)&&Number.isInteger(v.level)&&v.level>=1&&v.level<=3&&Number.isInteger(v.quantity)&&v.quantity>0)&&
      Object.entries(s.equipped).every(([slot,id])=>catalog.some(i=>i.id===id&&i.slot===slot)&&!!s.inventory[id])&&
      Object.entries(s.receipts).every(([id,r])=>id.length>0&&id.length<=2048&&object(r)&&object(r.amount)&&
        typeof r.reason==='string'&&r.reason.length>0&&time(r.at)&&
        Object.entries(r.amount).every(([k,n])=>['gold','fragments','medals'].includes(k)&&Number.isSafeInteger(n)));
  }
  return {slots,rarities,catalog,consumables,activityBalance,state,credit,rewards,questionKey,activityComplete,activityReward,unlocked,buy,equip,upgrade,consume,attributes,base,upgradeBase,vehicle,travel,prestigeStatus,prestige,validate};
})();
