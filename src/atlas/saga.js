const Saga = (() => {
  function hash(value) {
    let n=2166136261;
    for(const char of value)n=Math.imul(n^char.codePointAt(0),16777619);
    return n>>>0;
  }
  function fight(profile,session,{pending=false,damage=0}={}) {
    const max=Math.ceil((session.order?.length??session.pos)*.7);
    let hits=damage;
    const errors=[];
    for(const attempt of profile.attempts){
      if(attempt.sessionId!==session.id)continue;
      if(attempt.outcome==='hit'||attempt.recalled===true)hits++;
      else errors.push(attempt);
    }
    if(pending&&(session.pending?.outcome==='hit'||session.pending?.recalled===true))hits++;
    return {max,hp:Math.max(0,max-hits),errors};
  }
  function opponent(profile,session,deckId,card) {
    const threat=wanted(profile,false,deckId+'/'+card.id)[0];
    return threat??{name:'Sentinela',portrait:hash(session.id)%12,rank:1};
  }
  function wanted(profile,withDefeated=false,only=null) {
    const atlas=profile.atlas;
    const runs=Object.values(atlas.runs).flatMap(run=>run.responses);
    const events=[...profile.attempts,...runs].filter(event=>!only||event.deckId+'/'+event.cardId===only).sort((a,b)=>a.at-b.at);
    const records=new Map();
    for(const event of events){
      if(event.outcome!=='hit'&&event.outcome!=='miss')continue;
      const key=event.deckId+'/'+event.cardId;
      const item=records.get(key)??{errors:0,days:new Set(),defeatedOn:null};
      if(event.outcome==='miss'){
        item.errors++;
        item.days.clear();
        item.defeatedOn=null;
      }else if(item.errors>=3){
        const day=event.atlasDay??Atlas.day(event.at);
        item.days.add(day);
        if(item.days.size===3)item.defeatedOn??=event.at;
      }
      records.set(key,item);
    }
    const results=[];
    for(const row of profile.decks){
      if(row.archived)continue;
      for(const card of row.deck.cards){
        if(card.correct===null)continue;
        const deckId=row.deck.deckId,key=deckId+'/'+card.id;
        const record=records.get(key);
        if(!record||record.errors<3||(!withDefeated&&record.defeatedOn))continue;
        const portrait=hash(key)%12;
        const prefix=['O Terror de ','O Barão de ','A Sombra de ','O Espectro de '][portrait%4];
        results.push({key,deckId,card,name:prefix+card.topic,portrait,errors:record.errors,
          rank:record.errors>=8?3:record.errors>=5?2:1,left:Math.max(0,3-record.days.size),defeatedOn:record.defeatedOn});
      }
    }
    return results.sort((a,b)=>a.left-b.left||b.errors-a.errors||a.key.localeCompare(b.key));
  }
  const clean=value=>value.normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('pt-BR').trim().replace(/\s+/g,' ');
  const today=(atlas,time=Date.now())=>Math.max(Atlas.day(time),atlas.dayMax);
  function territories(profile) {
    const groups=new Map();
    for(const row of profile.decks){
      const key=Atlas.territoryKey(row);
      if(!key)continue;
      const name=key==='vale'?'Vale da Aurora · Contabilidade Pública':row.deck.subject.trim()||row.deck.title;
      const territory=groups.get(key)??{key,name,items:[]};
      territory.items.push(...row.deck.cards.map(card=>({deckId:row.deck.deckId,card})));
      groups.set(key,territory);
    }
    return [...groups.values()].sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
  }
  function mastery(profile,territoryKeys,time=Date.now(),strict=false,legacyVale=false) {
    const selected=new Set(territoryKeys);
    const day=today(profile.atlas,time);
    const cards=new Map();
    for(const row of profile.decks){
      const key=Atlas.territoryKey(row);
      if(!key||!selected.has(key)&&!(legacyVale&&selected.has('vale')&&Atlas.matches(row)))continue;
      const deckId=row.deck.deckId;
      for(const card of row.deck.cards){
        const {rewardKey,edition}=Atlas.identity(card);
        const mem=Atlas.memoryFor(profile.atlas,deckId,card);
        const mastered=mem?.edition===edition&&mem.good>=(card.correct===null?3:2)&&
          (strict?day<=mem.due:day-mem.due<8);
        cards.set(rewardKey,!!mastered||cards.get(rewardKey)===true);
      }
    }
    return {total:cards.size,dominated:[...cards.values()].filter(Boolean).length};
  }
  function ordinal(value) {
    if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;
    const stamp=Date.parse(value+'T00:00:00Z');
    return Number.isFinite(stamp)&&new Date(stamp).toISOString().slice(0,10)===value?stamp/86400000:null;
  }
  function validateExam(exam) {
    return !!exam&&typeof exam.name==='string'&&exam.name.trim()===exam.name&&exam.name.length>0&&exam.name.length<=120&&
      ordinal(exam.date)!==null&&Array.isArray(exam.territories)&&exam.territories.length>0&&exam.territories.length<=1000&&
      new Set(exam.territories).size===exam.territories.length&&exam.territories.every(key=>typeof key==='string'&&key.length>0)&&
      (exam.wonAt===null||Number.isSafeInteger(exam.wonAt)&&exam.wonAt>0);
  }
  function examStatus(profile,time=Date.now()) {
    const exam=profile.atlas.exam;
    if(!exam)return null;
    const days=ordinal(exam.date)-today(profile.atlas,time);
    const {total,dominated}=mastery(profile,exam.territories,time,true,!exam.scopeVersion);
    const unfinished=total-dominated;
    return {exam,days,total,dominated,unfinished,life:total?unfinished*100/total:100,
      weekly:days>=0&&total?Math.ceil(unfinished/Math.max(1,days/7)):null};
  }
  function saveExam(profile,exam) {
    const cleanExam={name:exam.name.trim(),date:exam.date,territories:exam.territories,wonAt:null,scopeVersion:1};
    Atlas.check(validateExam(cleanExam),'Preencha nome, data e ao menos um território.');
    const available=new Set(territories(profile).map(t=>t.key));
    Atlas.check(cleanExam.territories.every(key=>available.has(key)),'Selecione territórios disponíveis.');
    Atlas.check(ordinal(cleanExam.date)>=today(profile.atlas),'Escolha a data de uma prova futura ou de hoje.');
    profile.atlas.exam=cleanExam;
  }
  function finishExam(profile,time=Date.now()) {
    const stats=examStatus(profile,time);
    if(!stats||stats.days<0||!stats.total||stats.unfinished||stats.exam.wonAt)return false;
    stats.exam.wonAt=time;
    return true;
  }
  function episode(profile,id) {
    const calls=[];
    const threat=wanted(profile)[0];
    if(threat) calls.push(threat.left===1?'Falta 1 dia de acerto para derrubar '+threat.name+'.':
      'Faltam '+threat.left+' dias de acerto para derrubar '+threat.name+'.');
    const progress=Atlas.missing(profile.atlas).main;
    if(!progress.startsWith('Todas'))calls.push(progress);
    const stats=examStatus(profile);
    if(stats?.exam.victorySession===id)calls.push('Você zerou a vida do chefão de '+stats.exam.name+'.');
    else if(stats&&stats.days>=0&&stats.total)calls.push('O chefão de '+stats.exam.name+' está com '+Math.round(stats.life*10)/10+'% de vida.');
    return calls;
  }
  function riskyTopics(profile) {
    const groups=new Map(),decks=new Map(profile.decks.filter(r=>!r.archived).map(r=>[r.deck.deckId,new Map(r.deck.cards.map(card=>[card.id,card]))]));
    for(const attempt of profile.attempts){
      if(!attempt.risk||attempt.outcome!=='miss')continue;
      const card=decks.get(attempt.deckId)?.get(attempt.cardId);
      if(!card||card.correct===null)continue;
      const key=clean(card.topic);
      const group=groups.get(key)??{key,topic:card.topic,errors:0,items:new Map()};
      group.errors++;
      group.items.set(attempt.deckId+'/'+card.id,{deckId:attempt.deckId,card});
      groups.set(key,group);
    }
    return [...groups.values()].sort((a,b)=>b.errors-a.errors||a.topic.localeCompare(b.topic,'pt-BR'));
  }
  const fusions=[
    {id:'rotara',name:'Rotará',heroes:['rota','guara']},
    {id:'beijaruja',name:'Beijaruja',heroes:['lume','vertice']},
    {id:'capitatu',name:'Capitatu',heroes:['dorso','bento']},
  ];
  const fusion=id=>fusions.find(item=>item.id===id);
  function fusionTerritories(profile) {
    return territories(profile).map(t=>({...t,...mastery(profile,[t.key])}));
  }
  const qualifies=t=>t.total>0&&t.dominated*5>=t.total*3;
  function unlockFusions(profile,at=Date.now()) {
    const a=profile.atlas;
    const pending=fusions.filter(f=>!a.fusions?.[f.id]&&f.heroes.every(id=>Atlas.owns(a,id)));
    if(!pending.length||fusionTerritories(profile).filter(qualifies).length<2)return;
    a.fusions??={};
    for(const f of pending)a.fusions[f.id]=at;
  }
  function fusionCards(profile,id,keys,simplified=false) {
    const f=fusion(id);
    Atlas.check(f&&f.heroes.every(hero=>Atlas.owns(profile.atlas,hero)), 'Conquiste os dois personagens primeiro.');
    const valid=fusionTerritories(profile).filter(t=>profile.atlas.fusions?.[id]||qualifies(t));
    Atlas.check(keys.length===2&&new Set(keys).size===2,'Selecione dois territórios diferentes.');
    const selected=keys.map(key=>valid.find(t=>t.key===key));
    Atlas.check(selected.every(Boolean),'Atinja 60% de domínio em dois territórios para começar.');
    const memory=profile.atlas.rpg?.learning?.byCard??{},today=Atlas.currentDay(profile.atlas);
    const makePool=t=>new Map(t.items.map(item=>[Atlas.identity(item.card).rewardKey,item]));
    const pools=selected.map(makePool);
    const priority=item=>{
      const m=memory[item.deckId+'/'+item.card.id];
      return !m?5:m.due<=today?100+Math.min(50,today-m.due):m.outcome==='miss'?80:m.difficulty>=3?50:0;
    };
    const chosen=[[],[]],used=new Set(),ordered=pools.map(pool=>[...pool].sort((a,b)=>priority(b[1])-priority(a[1])||a[0].localeCompare(b[0])));
    for(let i=0;i<10;i++)for(let side=0;side<2;side++){
      const item=ordered[side].find(([key])=>!used.has(key)&&!pools[1-side].has(key))??ordered[side].find(([key])=>!used.has(key));
      if(item){used.add(item[0]);chosen[side].push(item[1]);}
    }
    const n=Math.min(...chosen.map(x=>x.length));
    Atlas.check(n>=(simplified?1:5),'Há poucos cartões distintos. Escolha o treino de dupla simplificado.');
    return Array.from({length:n},(_,i)=>[chosen[0][i],chosen[1][i]]).flat();
  }
  const guardians=['Vigia do Gelo','Mandíbula de Jade','Escaravelho de Brasa','Foice Lunar','Casco das Marés','Titã de Ametista'];
  function terrain(key) {
    if(key==='vale')return {index:0,scene:'vale',art:'balanco',guardian:'Balanço de Bronze'};
    const index=hash(key)%guardians.length+1;
    return {index,scene:'terrain-'+index,art:'guardian-'+index,guardian:guardians[index-1]};
  }
  return {terrain,hash,fight,opponent,wanted,riskyTopics,episode,fusions,fusion,fusionTerritories,qualifies,unlockFusions,fusionCards,today,territories,mastery,ordinal,validateExam,examStatus,saveExam,finishExam};
})();
