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
  const a=raw.atlas;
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
  Atlas.check(a.form<4&&(a.formSelected===null||Number.isInteger(a.formSelected)&&a.formSelected>=0&&a.formSelected<=a.form),
    'A forma equipada é inválida.');
  for(const [id,reward] of Object.entries(a.claimed)){
    Atlas.check(/^(char:(rota|lume|dorso|vertice|guara|bento|nara)|form:(rota|lume|dorso|vertice|guara|bento|nara):[1-3]|(?:chest|boss):(?:vale|subject:.+)|day:[0-9]+|cosmetic:[1-9][0-9]*|[ERCDBS][0-9]{2})$/.test(id)&&
      object(reward)&&Number.isSafeInteger(reward.at)&&reward.at>0&&Number.isInteger(reward.seals)&&reward.seals>=0&&reward.seals<=3,
      'O backup tem uma recompensa inválida.');
  }
  for(const [id,run] of Object.entries(a.runs)){
    Atlas.check(object(run)&&run.id===id&&['in-progress','won','lost','abandoned'].includes(run.status)&&
      Array.isArray(run.questions)&&run.questions.length===8&&Array.isArray(run.responses)&&run.responses.length<=8&&
      Number.isInteger(run.cursor)&&run.cursor>=0&&run.cursor<8&&Number.isInteger(run.hp)&&run.hp>=0&&run.hp<=6&&
      Number.isInteger(run.hearts)&&run.hearts>=0&&run.hearts<=3&&
      (run.territory===undefined||/^(vale|subject:.+)$/.test(run.territory)),'O backup tem um desafio inválido.');
    for(const item of run.questions){
      const row=replacement.decks.find(r=>r.deck.deckId===item?.deckId);
      Atlas.check(row&&item.card&&Number.isInteger(item.card.correct),'O desafio contém um cartão inválido.');
      validateDeck({...row.deck,cards:[item.card]});
      Atlas.check(Array.isArray(item.options)&&item.options.length===item.card.options.length&&new Set(item.options).size===item.options.length&&
        item.options.every(i=>Number.isInteger(i)&&i>=0&&i<item.options.length),'O desafio contém opções inválidas.');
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
  Learning.migrate(a,replacement);
  Activities.validateStore(raw.data.activities);
  return {...replacement,atlas:a,activities:raw.data.activities};
}
function mergeAtlasRewards(previous,next) {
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
