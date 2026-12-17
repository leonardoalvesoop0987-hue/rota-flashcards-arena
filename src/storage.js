const {openDatabase,snapshot,change} = (() => {


function openDatabase(factory=globalThis.indexedDB) {
  return new Promise((resolve,reject)=>{
    if (!factory) {reject(new Error('O armazenamento local deste navegador está indisponível.'));return;}
    const request=factory.open('rota-flashcards',2);
    request.onupgradeneeded=()=>{
      if(!request.result.objectStoreNames.contains('profile')) request.result.createObjectStore('profile');
      if(!request.result.objectStoreNames.contains('atlasMeta')) request.result.createObjectStore('atlasMeta');
    };
    request.onsuccess=()=>{
      const db=request.result;
      db.onversionchange=()=>db.close();
      resolve(db);
    };
    request.onerror=()=>reject(request.error);
    request.onblocked=()=>reject(new Error('Feche outras abas do app para acessar seus dados.'));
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
        result=fn(data);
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
  }
  return {type:'fallback', storage};
}

async function openLocalProfile() {
  let db;
  try {
    db = await openDatabase();
    const current = await snapshot(db);
    if (current.revision === 0) {
      let saved;
      try { saved = window.localStorage.getItem(localKey); } catch { /* O IndexedDB já está disponível. */ }
      if (saved !== null && saved !== undefined) {
        const fallback = openFallback();
        db.close();
        return fallback;
      }
    }
    return {type:'indexed', db};
  } catch (error) {
    db?.close();
    if(!globalThis.indexedDB||['SecurityError','InvalidStateError','NotSupportedError'].includes(error?.name))return openFallback();
    throw error;
  }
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
    const result = update(data);
    data.revision++;
    profile.storage.setItem(localKey, JSON.stringify(data));
    return {data, result};
  };
  return navigator.locks?.request ? navigator.locks.request(lockName, commit) : commit();
}
