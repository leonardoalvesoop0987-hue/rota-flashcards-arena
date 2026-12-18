function atlasChecksum(value) {
  const bytes=new TextEncoder().encode(JSON.stringify(value));
  return crypto.subtle.digest('SHA-256',bytes).then(hash=>
    [...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,'0')).join(''));
}
// A linhagem acompanha cada gravação. Ausência de metadados significa origem desconhecida.
function validBackupLineage(v){
  const uuid=s=>typeof s==='string'&&/^[a-f0-9-]{36}$/.test(s);
  return !!v&&v.version===1&&uuid(v.origin)&&uuid(v.snapshot)&&Array.isArray(v.ancestors)&&
    v.ancestors.length<=256&&v.ancestors.every(uuid)&&new Set(v.ancestors).size===v.ancestors.length&&!v.ancestors.includes(v.snapshot);
}
function advanceProfileLineage(data,previous){
  const adopt=data._adoptBackupLineage===true;
  delete data._adoptBackupLineage;
  const base=adopt&&validBackupLineage(data.backupLineage)?data.backupLineage:
    validBackupLineage(previous)?previous:validBackupLineage(data.backupLineage)?data.backupLineage:null;
  data.backupLineage={version:1,origin:base?.origin??crypto.randomUUID(),snapshot:crypto.randomUUID(),
    ancestors:base?[...base.ancestors,base.snapshot].slice(-256):[]};
}
function emptyStudyProfile(p){
  const a=p.atlas,r=a?.rpg,e=r?.economy;
  return !p.decks.length&&!p.sessions.length&&!p.attempts.length&&!p.active&&
    !Object.keys(p.activities?.documents??{}).length&&!Object.keys(a?.ledger??{}).length&&
    !Object.keys(a?.claimed??{}).length&&!Object.keys(e?.receipts??{}).length&&
    !Object.keys(e?.inventory??{}).length&&!Object.values(e?.balances??{}).some(Boolean)&&
    !(p.xp||a?.xp||a?.validDays||r?.base?.level||Object.keys(r?.exams?.byId??{}).length);
}
function restoreEconomyChoice(current,incoming){
  if(emptyStudyProfile(current))return 'incoming';
  const a=current.backupLineage,b=incoming.backupLineage;
  if(!validBackupLineage(a)||!validBackupLineage(b)||a.origin!==b.origin)return 'choose';
  if(a.snapshot===b.snapshot||a.ancestors.includes(b.snapshot))return 'local';
  if(b.ancestors.includes(a.snapshot))return 'incoming';
  return 'choose';
}
function preserveEconomicState(previous,next,choice){
  const chosen=choice==='local'?previous:next,other=choice==='local'?next:previous;
  const r=Worlds.ensure(next),source=chosen.rpg??{};
  for(const key of ['economy','base','prestige']){
    if(source[key]===undefined)delete r[key];else r[key]=structuredClone(source[key]);
  }
  next.xp=chosen.xp;next.peakXp=chosen.peakXp??chosen.xp;
  // Chaves de replay são bloqueios técnicos e não representam compras aplicadas.
  const economy=Economy.state(next);
  economy.replay={...economy.replay};
  for(const key of [...Object.keys(other.rpg?.economy?.receipts??{}),...Object.keys(other.rpg?.economy?.replay??{})])
    if(!economy.receipts[key])economy.replay[key]=true;
  next.replayLedger={...next.replayLedger};
  for(const key of [...Object.keys(other.ledger??{}),...Object.keys(other.replayLedger??{})])
    if(!next.ledger[key])next.replayLedger[key]=true;
  next.replayClaims={...next.replayClaims};
  for(const key of [...Object.keys(other.claimed??{}),...Object.keys(other.replayClaims??{})])
    if(!next.claimed[key])next.replayClaims[key]=true;
  return next;
}
async function makeAtlasBackup(profile) {
  const {atlas,...original}=profile;
  const payload={...makeBackup(original),schemaVersion:3,algorithmVersion:1,atlas};
  return {...payload,checksum:await atlasChecksum(payload)};
}
async function readAtlasBackup(raw) {
  const lineage=raw?.data?.backupLineage;
  Atlas.check(lineage===undefined||validBackupLineage(lineage),'A origem do backup é inválida.');
  const attach=data=>lineage?{...data,backupLineage:structuredClone(lineage)}:data;
  if(raw?.schemaVersion===1){
    const replacement=validateBackup(raw);
    const atlas=Atlas.legacyState(replacement);
    Worlds.ensure(atlas);
    Exams.migrate(atlas,replacement);
    Learning.migrate(atlas,replacement);
    return attach({...replacement,atlas,activities:undefined});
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
  Atlas.check(a.recoveryEvidence===undefined||object(a.recoveryEvidence)&&Object.entries(a.recoveryEvidence).every(([id,r])=>
    object(r)&&nat(r.day)&&typeof r.key==='string'&&r.key.length>0&&typeof r.edition==='string'&&r.edition.length>0&&
    a.ledger[id]?.eligible===true&&a.ledger[id].day===r.day),'Evidência de recuperação inválida.');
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
  for(const ledger of [a.replayLedger,a.replayClaims,a.rpg?.economy?.replay])
    Atlas.check(ledger===undefined||object(ledger)&&Object.values(ledger).every(v=>v===true),'Bloqueio de repetição inválido.');
  const validMerit=m=>object(m)&&['cards','recalls','reviews'].every(k=>object(m[k])&&Object.values(m[k]).every(v=>v===true));
  Atlas.check(a.merit===undefined||validMerit(a.merit)&&object(a.merit.actors)&&
    Object.entries(a.merit.actors).every(([id,m])=>Atlas.roster.some(h=>h.id===id)&&validMerit(m)),'Mérito do Atlas inválido.');
  const topics=a.rpg?.campaign?.topics;
  Atlas.check(topics===undefined||object(topics)&&Object.entries(topics).every(([key,t])=>{
    let parts;try{parts=JSON.parse(key);}catch{return false;}
    return Array.isArray(parts)&&parts.length===3&&parts.every(x=>typeof x==='string')&&object(t)&&
      typeof t.everMastered==='boolean'&&typeof t.lost==='boolean'&&Array.isArray(t.history)&&
      t.history.every(h=>object(h)&&['mastered','review','reconquered'].includes(h.type)&&stamp(h.at));
  }),'Histórico de campanha inválido.');
  const history=a.rpg?.combat?.history;
  Atlas.check(history===undefined||Array.isArray(history)&&history.every(h=>object(h)&&typeof h.id==='string'&&
    Combat.modes.includes(h.mode)&&['won','lost','completed','paused','awaitingAnswer'].includes(h.state)&&
    nat(h.phase)&&stamp(h.at)),'Histórico de encontros inválido.');
  if(replacement.active?.combat)Atlas.check(Combat.validate(replacement.active.combat),'O encontro em andamento é inválido.');
  Activities.validateStore(raw.data.activities);
  for(const row of Object.values(raw.data.activities?.documents??{}))
    for(const revision of Object.values(row.revisions))await decodeActivityImages(revision.document);
  const restored={...replacement,atlas:a,activities:raw.data.activities};
  Atlas.check(Learning.validate(a,restored),'Evidência acadêmica inválida.');
  Learning.migrate(a,restored);
  return attach(restored);
}
function mergeAtlasRewards(previous,next,choice='local'){
  return preserveEconomicState(previous,next,choice);
}
