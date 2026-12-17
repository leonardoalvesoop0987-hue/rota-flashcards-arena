function atlasChecksum(value) {
  const bytes=new TextEncoder().encode(JSON.stringify(value));
  return crypto.subtle.digest('SHA-256',bytes).then(hash=>
    [...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,'0')).join(''));
}
async function makeAtlasBackup(profile) {
  const {atlas,...original}=profile;
  const payload={...makeBackup(original),schemaVersion:3,algorithmVersion:1,atlas};
  return {...payload,checksum:await atlasChecksum(payload)};
}
async function readAtlasBackup(raw) {
  if(raw?.schemaVersion===1){
    const replacement=validateBackup(raw);
    const atlas=Atlas.legacyState(replacement);
    Worlds.ensure(atlas);
    Exams.migrate(atlas,replacement);
    Learning.migrate(atlas,replacement);
    return {...replacement,atlas,activities:undefined};
  }
  Atlas.check([2,3].includes(raw?.schemaVersion)&&raw.algorithmVersion===1,'Formato de backup incompatível.');
  const {checksum,...payload}=raw;
  Atlas.check(checksum===await atlasChecksum(payload),'O conteúdo do backup foi alterado ou está incompleto.');
  const replacement=validateBackup({...payload,schemaVersion:1});
  const a=JSON.parse(JSON.stringify(raw.atlas));
  const fallback=Atlas.blankAtlas();
  const object=v=>!!v && typeof v==='object' && !Array.isArray(v);
  Atlas.check(object(a)&&Object.keys(fallback).every(k=>Object.hasOwn(a,k))&&[2,3].includes(a.version)&&a.migrated===true,
    'A seção Atlas do backup está incompleta.');
  for(const k of ['ledger','memory','used','daily','claimed','distinct','revised','recovered','runs','sessionChains','sessionXp']){
    Atlas.check(object(a[k]),'A seção Atlas contém registros inválidos.');
  }
  for(const k of ['dayMax','pendingClock','form','hits','xp','validDays','legacyUnknown']){
    Atlas.check(Number.isSafeInteger(a[k])&&a[k]>=0,'O progresso do Atlas é inválido.');
  }
  const nat=v=>Number.isSafeInteger(v)&&v>=0;
  const stamp=v=>Number.isSafeInteger(v)&&v>0&&v<=8640000000000000;
  for(const [id,r] of Object.entries(a.ledger)){
    Atlas.check(id.length>0&&object(r)&&Number.isSafeInteger(r.xp)&&typeof r.eligible==='boolean'&&nat(r.day)&&
      (r.form===null||Number.isInteger(r.form)&&r.form>=1&&r.form<=3)&&
      (r.actor===null||Atlas.roster.some(h=>h.id===r.actor)),'Recibo do Atlas inválido.');
  }
  for(const [day,d] of Object.entries(a.daily)){
    Atlas.check(/^\d+$/.test(day)&&object(d)&&['answers','hits','positive','xp'].every(k=>nat(d[k]))&&
      d.positive<=40&&d.xp<=300,'Registro diário inválido.');
  }
  for(const [day,u] of Object.entries(a.used)){
    Atlas.check(/^\d+$/.test(day)&&object(u)&&['xp','answered','form'].every(k=>object(u[k])&&
      Object.values(u[k]).every(v=>v===true)),'Registro de elegibilidade inválido.');
  }
  for(const m of Object.values(a.memory)){
    Atlas.check(object(m)&&typeof m.edition==='string'&&nat(m.due)&&nat(m.lastDay)&&nat(m.stage)&&m.stage<=6&&
      nat(m.good)&&typeof m.satisfied==='boolean'&&[2,3].includes(m.needed)&&
      Number.isInteger(m.difficulty)&&m.difficulty>=0&&m.difficulty<=5,'Memória do Atlas inválida.');
  }
  Atlas.check(a.form<4&&(a.formSelected===null||Number.isInteger(a.formSelected)&&a.formSelected>=0&&a.formSelected<=a.form),
    'A forma equipada é inválida.');
  for(const [id,reward] of Object.entries(a.claimed)){
    Atlas.check(/^(char:(rota|lume|dorso|vertice|guara|bento|nara)|form:(rota|lume|dorso|vertice|guara|bento|nara):[1-3]|(?:chest|boss):(?:vale|subject:.+)|day:[0-9]+|cosmetic:[1-9][0-9]*|[ERCDBS][0-9]{2})$/.test(id)&&
      object(reward)&&Number.isSafeInteger(reward.at)&&reward.at>0&&Number.isInteger(reward.seals)&&reward.seals>=0&&reward.seals<=3,
      'O backup tem uma recompensa inválida.');
  }
  for(const [id,run] of Object.entries(a.runs)){
    Atlas.check(object(run)&&run.id===id&&['in-progress','won','lost','abandoned'].includes(run.status)&&
      Array.isArray(run.questions)&&(run.version===undefined?run.questions.length===8:run.questions.length>0&&run.questions.length<=100)&&
      Array.isArray(run.responses)&&run.responses.length<=run.questions.length&&
      Number.isInteger(run.cursor)&&run.cursor>=0&&run.cursor<run.questions.length&&Number.isInteger(run.hp)&&run.hp>=0&&
      (run.version===undefined?run.hp<=6:run.version===2&&Number.isInteger(run.maxHp)&&run.maxHp===Math.ceil(run.questions.length*.7)&&run.hp<=run.maxHp)&&
      Number.isInteger(run.hearts)&&run.hearts>=0&&run.hearts<=3&&
      stamp(run.started)&&(run.territory===undefined||/^(vale|subject:.+)$/.test(run.territory)),'O backup tem um desafio inválido.');
    for(const item of run.questions){
      const row=replacement.decks.find(r=>r.deck.deckId===item?.deckId);
      Atlas.check(row&&item.card&&(Number.isInteger(item.card.correct)||run.version===2&&item.card.correct===null),'O desafio contém um cartão inválido.');
      validateDeck({...row.deck,cards:[item.card]});
      Atlas.check(Array.isArray(item.options)&&item.options.length===item.card.options.length&&new Set(item.options).size===item.options.length&&
        item.options.every(i=>Number.isInteger(i)&&i>=0&&i<item.options.length),'O desafio contém opções inválidas.');
    }
    Atlas.check(run.responses.length===run.cursor||run.responses.length===run.cursor+1,
      'As respostas do desafio não correspondem ao cursor.');
    for(const [i,r] of run.responses.entries()){
      const item=run.questions[i];
      Atlas.check(object(r)&&stamp(r.at)&&r.deckId===item.deckId&&r.cardId===item.card.id&&
        ['hit','miss','skip'].includes(r.outcome)&&(item.card.correct===null&&run.version===2?
          typeof r.choice==='boolean':r.choice===null||item.options.includes(r.choice)),'Resposta do desafio inválida.');
    }
  }
  Atlas.check(a.activeRun===null||typeof a.activeRun==='string'&&a.runs[a.activeRun]?.status==='in-progress',
    'O desafio em andamento não está completo.');
  Atlas.check(a.peakXp===undefined||Number.isSafeInteger(a.peakXp)&&a.peakXp>=a.xp,'O XP máximo é inválido.');
  Atlas.check(a.fusions===undefined||object(a.fusions)&&Object.entries(a.fusions).every(([id,at])=>
    Saga.fusion(id)&&Number.isSafeInteger(at)&&at>0),'O histórico de fusões é inválido.');
  Atlas.check(!a.exam||Saga.validateExam(a.exam),'O cadastro da prova é inválido.');
  Atlas.check(a.cosmetics===undefined||object(a.cosmetics)&&Object.entries(a.cosmetics).every(([type,index])=>
    Atlas.cosmeticTypes.includes(type)&&Number.isSafeInteger(index)&&index>=0&&
    (!index||a.claimed['cosmetic:'+index]&&Atlas.cosmetic(index).type===type)),'O cosmético equipado é inválido.');
  Atlas.giveRotaHistory(a,replacement);
  Atlas.reconcileSeals(a);
  Worlds.ensure(a);
  Exams.migrate(a,replacement);
  Atlas.check(Worlds.validate(a)&&Economy.validate(a)&&Exams.validate(a),'As preferências ou os dados de jogo são inválidos.');
  if(replacement.active?.combat)Atlas.check(Combat.validate(replacement.active.combat),'O encontro em andamento é inválido.');
  Activities.validateStore(raw.data.activities);
  const restored={...replacement,atlas:a,activities:raw.data.activities};
  Atlas.check(Learning.validate(a,restored),'Evidência acadêmica inválida.');
  Learning.migrate(a,restored);
  return restored;
}
function mergeAtlasRewards(previous,next) {
  // O saldo, os itens e os recibos locais formam uma unidade. Um snapshot antigo
  // não pode desfazer uma compra nem devolver um consumível já usado.
  const localEconomy=previous.rpg?.economy;
  const incomingEconomy=next.rpg?.economy;
  if(localEconomy&&Object.keys(localEconomy.receipts).length){
    next.rpg??={};
    next.rpg.economy=structuredClone(localEconomy);
    for(const [id,receipt] of Object.entries(incomingEconomy?.receipts??{}))
      if(!Object.hasOwn(next.rpg.economy.receipts,id))next.rpg.economy.receipts[id]=structuredClone(receipt);
    if(previous.rpg.base)next.rpg.base=structuredClone(previous.rpg.base);
    if(previous.rpg.prestige)next.rpg.prestige=structuredClone(previous.rpg.prestige);
    next.xp=previous.xp;
  }
  next.ledger={...next.ledger,...previous.ledger};
  next.dayMax=Math.max(next.dayMax,previous.dayMax);
  for(const key of ['distinct','revised','recovered'])next[key]={...next[key],...previous[key]};
  for(const [day,used] of Object.entries(previous.used)){
    const target=next.used[day]??={xp:{},answered:{},form:{}};
    const before=Object.keys(target.xp).some(k=>!used.xp[k]),after=Object.keys(used.xp).some(k=>!target.xp[k]);
    for(const k of ['xp','answered','form'])target[k]={...target[k],...used[k]};
    const old=previous.daily[day],current=next.daily[day];
    if(old){
      const d=next.daily[day]??={...old};
      if(current)for(const k of ['answers','hits','positive','xp'])d[k]=Math.max(d[k],old[k]);
      d.answers=Math.max(d.answers,Object.keys(target.answered).length);
      if(before&&after){d.xp=300;d.positive=40;}
    }
  }
  for(const [id,reward] of Object.entries(previous.claimed)){
    if(!Object.hasOwn(next.claimed,id))next.claimed[id]=reward;
    else if(reward.opened)next.claimed[id].opened??=reward.opened;
  }
  next.form=Math.max(next.form,previous.form);
  if(previous.fusions)next.fusions={...previous.fusions,...next.fusions};
  next.peakXp=Math.max(next.peakXp??next.xp,previous.peakXp??previous.xp);
  for(const hero of Atlas.roster.slice(1)){
    const form=[1,2,3].filter(n=>next.claimed['form:'+hero.id+':'+n]).at(-1);
    if(!form)continue;
    next.characterProgress??={};
    const item=next.characterProgress[hero.id]??={hits:0,form:0,selected:null};
    item.form=Math.max(item.form,form);
    item.hits=Math.max(item.hits,Atlas.thresholds[item.form]);
  }
  if(previous.cosmetics)next.cosmetics={...previous.cosmetics,...next.cosmetics};
  Atlas.settleChests(next);
  return next;
}
