const {openDatabase,snapshot,change} = (() => {


function openDatabase(factory=globalThis.indexedDB) {
  return new Promise((resolve,reject)=>{
    if (!factory) {reject(new Error('O armazenamento local deste navegador está indisponível.'));return;}
    const request=factory.open('rota-flashcards',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('profile');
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
    const request=db.transaction('profile').objectStore('profile').get('data');
    request.onsuccess=()=>resolve(request.result??blank());
    request.onerror=()=>reject(request.error);
  });
}
function change(db,fn) {
  return new Promise((resolve,reject)=>{
    let data,result,failure;
    const transaction=db.transaction('profile','readwrite');
    const store=transaction.objectStore('profile');
    const request=store.get('data');
    request.onsuccess=()=>{
      data=request.result??blank();
      try {
        result=fn(data);
        data.revision++;
        store.put(data,'data');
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
  } catch {
    db?.close();
    return openFallback();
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
    const result = update(data);
    data.revision++;
    profile.storage.setItem(localKey, JSON.stringify(data));
    return {data, result};
  };
  return navigator.locks?.request ? navigator.locks.request(lockName, commit) : commit();
}
