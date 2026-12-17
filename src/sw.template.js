'use strict';

const cacheName = 'rota-flashcards-shell-__BUILD_ID__';
const poseCache = cacheName + '-poses';
const packCache = cacheName + '-packs';
const packFiles = __PACK_FILES__;
const packBytes = __PACK_BYTES__;
const assetHashes = __ASSET_HASHES__;
const assetCache = 'rota-flashcards-assets-v1';
const shell = __SHELL_FILES__.map(path => new URL(path, self.registration.scope).href);
const scopePath = new URL(self.registration.scope).pathname;
const indexUrl = new URL('index.html', self.registration.scope).href;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => (
    cache.addAll(shell.map(url => new Request(url, {cache:'reload'})))
  )));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    // Caches antigos de poses e packs ficam disponíveis para reaproveitamento
    // após conferência do hash dos bytes.
    await Promise.all(keys.filter(key => key.startsWith('rota-flashcards-shell-') && !key.endsWith('-poses') && !key.endsWith('-packs') && key !== cacheName)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  const isStart = url.pathname === scopePath || url.href === indexUrl;
  if (request.mode === 'navigate' && isStart) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      return await cache.match(indexUrl) || fetch(request);
    })());
    return;
  }
  if (url.pathname.startsWith(scopePath + 'poses/') || url.pathname.startsWith(scopePath + 'universes/')) {
    event.respondWith(loadAsset(url.href));
    return;
  }
  if (!shell.includes(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return await cache.match(request) || fetch(request);
  })());
});

function assetKey(path){
  const url=new URL(path,self.registration.scope);
  url.searchParams.set('rota-hash',assetHashes[path]);
  return url.href;
}
async function loadAsset(href){
  const url=new URL(href),path=decodeURIComponent(url.pathname.slice(scopePath.length));
  if(!Object.hasOwn(assetHashes,path))return fetch(href);
  const cache=await caches.open(assetCache),key=assetKey(path);
  const saved=await cache.match(key);
  if(saved)return saved;
  // Uma cópia antiga só serve quando os bytes correspondem ao manifesto atual.
  for(const name of await caches.keys()){
    if(!name.startsWith('rota-flashcards-shell-')||!/(?:-poses|-packs)$/.test(name))continue;
    const old=await (await caches.open(name)).match(new URL(path,self.registration.scope).href);
    if(!old)continue;
    const digest=await crypto.subtle.digest('SHA-256',await old.clone().arrayBuffer());
    const hash=[...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join('');
    if(hash===assetHashes[path]){await cache.put(key,old.clone()).catch(()=>{});return old;}
  }
  const response=await fetch(new URL(path,self.registration.scope),{cache:'reload'});
  if(response.ok){
    const digest=await crypto.subtle.digest('SHA-256',await response.clone().arrayBuffer());
    const hash=[...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join('');
    if(hash!==assetHashes[path])throw Error('Recurso de outra versão. Tente novamente após atualizar.');
    await cache.put(key,response.clone()).catch(()=>{});
  }
  return response;
}

self.addEventListener('message',event=>{
  const {action,pack}=event.data??{},port=event.ports?.[0];
  if(!port||!Object.hasOwn(packFiles,pack))return;
  event.waitUntil((async()=>{
    const cache=await caches.open(assetCache),files=packFiles[pack];
    if(action==='pack-info'){
      const cached=await Promise.all(files.map(p=>cache.match(assetKey(p))));
      port.postMessage({done:true,bytes:packBytes[pack],cached:cached.filter(Boolean).length,total:files.length});return;
    }
    if(action==='remove-pack'){
      await Promise.all(files.map(p=>cache.delete(assetKey(p))));
      port.postMessage({done:true});return;
    }
    if(action!=='download-pack')return;
    try{
      let current=0;
      for(let i=0;i<files.length;i+=8){
        await Promise.all(files.slice(i,i+8).map(async p=>{
          const url=new URL(p,self.registration.scope).href,key=assetKey(p);
          if(!await cache.match(key)){
            const response=await loadAsset(url);
            if(!response.ok)throw Error('Falha ao baixar o pacote.');
            await cache.put(key,response);
          }
          current++;
        }));
        port.postMessage({current,total:files.length});
      }
      port.postMessage({done:true});
    }catch(error){port.postMessage({error:error.message});}
  })());
});
