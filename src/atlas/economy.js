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
  function credit(a,id,amount,reason,at=Date.now()){
    const s=state(a);if(s.receipts[id])return false;
    for(const [key,n] of Object.entries(amount)){
      if(!Object.hasOwn(s.balances,key)||!Number.isSafeInteger(n)||s.balances[key]+n<0)throw Error('Saldo inválido.');
    }
    for(const [key,n] of Object.entries(amount))s.balances[key]+=n;
    s.receipts[id]={amount,reason,at};return true;
  }
  function rewards(a,attempt,receipt,card){
    if(!receipt?.eligible)return;
    const day=receipt.day;
    if(a.daily[day]?.answers>=20)credit(a,'daily:'+day,{gold:20},'Meta diária',attempt.at);
    const key=card?Atlas.identity(card).rewardKey:attempt.deckId+'/'+attempt.cardId;
    if(a.recovered[key])credit(a,'recover:'+key,{gold:2,fragments:1},'Recuperação',attempt.at);
  }
  function unlocked(a,item){
    return !item.unlock||item.unlock==='guardian'&&Object.keys(a.claimed).some(k=>k.startsWith('boss:'))||
      item.unlock==='exam'&&!!a.exam?.wonAt||item.unlock==='exam'&&Object.values(a.rpg?.exams?.byId??{}).some(e=>e.wonAt);
  }
  function buy(a,id,receipt){
    const s=state(a);if(s.receipts[receipt])return false;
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
    if(s.receipts[receipt])return false;
    if(!item||!entry||entry.level>=3)throw Error('Melhoria indisponível.');
    const cost=entry.level*3;
    if(s.balances.fragments<cost)throw Error('Fragmentos insuficientes.');
    credit(a,receipt,{fragments:-cost},'Melhoria: '+id);entry.level++;return true;
  }
  function consume(a,id,receipt){
    const s=state(a);
    if(s.receipts[receipt])return false;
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
    p.history.push({rank:p.rank,at:Date.now()});
    credit(a,'prestige:'+p.rank,{medals:1,fragments:5},'Prestígio');
  }
  function validate(a){
    const s=a.rpg?.economy;if(!s)return true;
    const b=a.rpg?.base,p=a.rpg?.prestige;
    if(b&&!(b.version===1&&Number.isInteger(b.level)&&b.level>=0&&b.level<=5&&Number.isInteger(b.vehicle)&&b.vehicle>=0&&b.vehicle<=5))return false;
    if(p&&!(p.version===1&&Number.isInteger(p.rank)&&p.rank>=0&&p.rank<=3&&Array.isArray(p.history)))return false;
    return s.version===1&&['gold','fragments','medals'].every(k=>Number.isSafeInteger(s.balances?.[k])&&s.balances[k]>=0)&&
      Object.entries(s.inventory??{}).every(([id,v])=>[...catalog,...consumables].some(i=>i.id===id)&&Number.isInteger(v.level)&&v.level>=1&&v.level<=3&&Number.isInteger(v.quantity)&&v.quantity>0)&&
      Object.entries(s.equipped??{}).every(([slot,id])=>catalog.some(i=>i.id===id&&i.slot===slot)&&!!s.inventory[id])&&!!s.receipts;
  }
  return {slots,rarities,catalog,consumables,state,credit,rewards,unlocked,buy,equip,upgrade,consume,attributes,base,upgradeBase,vehicle,prestigeStatus,prestige,validate};
})();
