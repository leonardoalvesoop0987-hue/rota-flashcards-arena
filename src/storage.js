const {openDatabase,snapshot,change} = (() => {


function openDatabase(factory=globalThis.indexedDB) {
  return new Promise((resolve,reject)=>{
    if (!factory) {reject(new Error('O armazenamento local deste navegador está indisponível.'));return;}
    const request=factory.open('rota-flashcards',2);
    request.onupgradeneeded=()=>{
      if(!request.result.objectStoreNames.contains('profile')) request.result.createObjectStore('profile');
      if(!request.result.objectStoreNames.contains('atlasMeta')) request.result.createObjectStore('atlasMeta');
    };
    let blocked=false;
    request.onsuccess=()=>{
      const db=request.result;
      if(blocked){db.close();return;}
      db.onversionchange=()=>db.close();
      resolve(db);
    };
    request.onerror=()=>reject(request.error);
    request.onblocked=()=>{blocked=true;const error=new Error('Feche outras abas do app para acessar seus dados.');
      error.name='StorageBlockedError';reject(error);};
  });
}
function snapshot(db) {
  return new Promise((resolve,reject)=>{
    const transaction=db.transaction(['profile','atlasMeta']);
    const profile=transaction.objectStore('profile').get('data');
    const atlas=transaction.objectStore('atlasMeta').get('state');
    transaction.oncomplete=()=>resolve({...profile.result??blank(),atlas:atlas.result});
    transaction.onabort=()=>reject(transaction.error);
  });
}
function change(db,fn) {
  return new Promise((resolve,reject)=>{
    let data,result,failure;
    const transaction=db.transaction(['profile','atlasMeta'],'readwrite');
    const store=transaction.objectStore('profile');
    const atlasStore=transaction.objectStore('atlasMeta');
    const profileRequest=store.get('data');
    const atlasRequest=atlasStore.get('state');
    atlasRequest.onsuccess=()=>{
      data=profileRequest.result??blank();
      try {
        data.atlas=atlasRequest.result??Atlas.legacyState(data);
        Worlds.ensure(data.atlas);
        Exams.migrate(data.atlas,data);
        const lineage=data.backupLineage;
        result=fn(data);
        advanceProfileLineage(data,lineage);
        data.revision++;
        const {atlas,...original}=data;
        store.put(original,'data');
        atlasStore.put(atlas,'state');
      } catch (error) {
        failure=error;
        transaction.abort();
      }
    };
    transaction.oncomplete=()=>resolve({data,result});
    transaction.onabort=()=>reject(failure??transaction.error??new Error('A alteração não foi gravada.'));
  });
}

return {openDatabase,snapshot,change};
})();
// O IndexedDB mantém o modelo e as transações do app original.
// Alguns navegadores restringem IndexedDB em arquivos locais.
const localKey = 'rota-flashcards-portatil-v1';
const lockName = 'rota-flashcards-portatil';
function openFallback() {
  const storage = window.localStorage;
  const probe = localKey + '-probe';
  storage.setItem(probe, '1');
  storage.removeItem(probe);
  if (storage.getItem(localKey) !== null) {
    const value = JSON.parse(storage.getItem(localKey));
    validateBackup(makeBackup(value));
    if(value.atlas) {
      if(!Economy.validate(value.atlas))throw Error('Economia portátil inválida. Preserve o arquivo original para recuperação.');
      Activities.validateStore(value.activities);
    }
  }
  return {type:'fallback', storage};
}

async function openLocalProfile() {
  let db;
  try {
    db = await openDatabase();
    const current = await snapshot(db);
    let saved,choice;
    try { saved=window.localStorage.getItem(localKey);choice=window.localStorage.getItem(localKey+'-choice'); }
    catch { /* O IndexedDB já está disponível. */ }
    if(saved!=null){
      if(choice==='indexed')return {type:'indexed',db};
      const fallback=openFallback();
      if(choice==='portable'){db.close();return fallback;}
      return {type:'choice',db,fallback,canTransfer:current.revision===0};
    }
    return {type:'indexed', db};
  } catch (error) {
    db?.close();
    if(!globalThis.indexedDB||['SecurityError','InvalidStateError','NotSupportedError'].includes(error?.name))return openFallback();
    throw error;
  }
}

async function transferPortable(profile) {
  let original=await localSnapshot(profile.fallback);
  if(!original.atlas){
    const atlas=Atlas.legacyState(original);Worlds.ensure(atlas);Exams.migrate(atlas,original);Learning.migrate(atlas,original);
    original={...original,atlas};
  }
  const checked=await readAtlasBackup(await makeAtlasBackup(original));
  await change(profile.db,data=>{
    if(data.revision!==0)throw Error('O perfil de destino mudou em outra aba.');
    Object.assign(data,checked);
  });
  const saved=await snapshot(profile.db);
  if(saved.revision!==1)throw Error('Não foi possível confirmar a transferência. O original foi preservado.');
  for(const key of ['decks','sessions','attempts','active','prefs','atlas','activities'])
    if(await atlasChecksum(saved[key]??null)!==await atlasChecksum(checked[key]??null))
      throw Error('A transferência divergiu do original. O original foi preservado.');
  await readAtlasBackup(await makeAtlasBackup(saved));
  try{profile.fallback.storage.setItem(localKey+'-choice','indexed');}catch{}
  return {type:'indexed',db:profile.db};
}

function choosePortableProfile(profile) {
  return new Promise(resolve=>{
    main.innerHTML=header('Perfil portátil encontrado','Escolha como abrir seus dados locais.')+
      '<section class="panel"><p>O original será preservado durante a transferência.</p>'+
      '<div class="actions"><button class="button" id="portable-open">Abrir portátil</button>'+
      '<button class="button" id="indexed-open">Abrir IndexedDB</button>'+
      (profile.canTransfer?'<button class="button primary" id="portable-transfer">Transferir com verificação</button>':'')+'</div>'+
      '<p id="portable-status" role="status"></p></section>';
    const remember=value=>{try{profile.fallback.storage.setItem(localKey+'-choice',value);}catch{}};
    $('portable-open').onclick=()=>{remember('portable');profile.db.close();resolve(profile.fallback);};
    $('indexed-open').onclick=()=>{remember('indexed');resolve({type:'indexed',db:profile.db});};
    if(profile.canTransfer)$('portable-transfer').onclick=async()=>{
      $('portable-open').disabled=$('portable-transfer').disabled=true;
      $('indexed-open').disabled=true;
      try{resolve(await transferPortable(profile));}
      catch(error){$('portable-status').textContent=storageErrorMessage(error)+' O original foi preservado.';
        $('portable-open').disabled=$('portable-transfer').disabled=$('indexed-open').disabled=false;}
    };
  });
}

function storageErrorMessage(error) {
  if(error?.name==='QuotaExceededError')return 'O armazenamento está cheio.';
  if(error?.name==='StorageBlockedError')return 'Outra aba está bloqueando a abertura.';
  return error?.message||'Falha de leitura ou gravação do armazenamento.';
}

async function localSnapshot(profile) {
  if (profile.type === 'indexed') return snapshot(profile.db);
  const value = profile.storage.getItem(localKey);
  return value === null ? blank() : JSON.parse(value);
}

async function localChange(profile, update) {
  if (profile.type === 'indexed') return change(profile.db, update);
  const commit = () => {
    const value = profile.storage.getItem(localKey);
    const data = value === null ? blank() : JSON.parse(value);
    data.atlas??=Atlas.legacyState(data);
    Worlds.ensure(data.atlas);Exams.migrate(data.atlas,data);
    const lineage=data.backupLineage;
    const result = update(data);
    advanceProfileLineage(data,lineage);
    data.revision++;
    profile.storage.setItem(localKey, JSON.stringify(data));
    return {data, result};
  };
  if(!navigator.locks?.request)throw Error('Este navegador não oferece gravação portátil segura entre abas. Exporte seus dados em um navegador compatível.');
  return navigator.locks.request(lockName, commit);
}
