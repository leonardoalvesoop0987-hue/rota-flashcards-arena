'use strict';

const cacheName = 'rota-flashcards-shell-__BUILD_ID__';
const assetHashes = __ASSET_HASHES__;
const assetCache = 'rota-flashcards-assets-v1';
const shell = __SHELL_FILES__.map(path => new URL(path, self.registration.scope).href);
const scopePath = new URL(self.registration.scope).pathname;
const indexUrl = new URL('index.html', self.registration.scope).href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache=await caches.open(cacheName);
    await cache.addAll(shell.map(url => new Request(url, {cache:'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    // Caches antigos de poses e packs ficam disponíveis para reaproveitamento
    // após conferência do hash dos bytes.
    try{
      await cleanupAssets();
      await Promise.all(keys.filter(key => key.startsWith('rota-flashcards-shell-') && !key.endsWith('-poses') && !key.endsWith('-packs') && key !== cacheName)
        .map(key => caches.delete(key)));
    }catch{ /* O shell anterior permanece disponível se a limpeza falhar. */ }
    await caches.delete('rota-flashcards-pack-pins-v1');
    await self.clients.claim();
  })());
});

async function cleanupAssets(){
  const cache=await caches.open(assetCache);
  if(typeof cache.keys!=='function')return;
  // A ativação normal do worker espera o fechamento das abas da versão anterior.
  // Hashes from an earlier shell can still be used by an open tab.
  for(const request of await cache.keys()){
    const url=new URL(request.url),path=decodeURIComponent(url.pathname.slice(scopePath.length));
    if(!Object.hasOwn(assetHashes,path))await cache.delete(request);
  }
  for(const name of await caches.keys()){
    if(!name.startsWith('rota-flashcards-shell-')||!/(?:-poses|-packs)$/.test(name))continue;
    const old=await caches.open(name);
    for(const request of await old.keys()){
      const url=new URL(request.url),path=decodeURIComponent(url.pathname.slice(scopePath.length));
      if(!Object.hasOwn(assetHashes,path))continue;
      const response=await old.match(request);if(!response)continue;
      const digest=await crypto.subtle.digest('SHA-256',await response.clone().arrayBuffer());
      const hash=[...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join('');
      if(hash===assetHashes[path])await cache.put(assetKey(path),response);
    }
    await caches.delete(name);
  }
}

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
  if (!shell.includes(url.href)) {
    if (['poses/','atlas/','desktop/'].some(path=>url.pathname.startsWith(scopePath+path)))
      event.respondWith(loadAsset(url.href));
    return;
  }
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return await cache.match(request) || fetch(request);
  })());
});

self.addEventListener('message',event=>{
  if(event.data?.type!=='prepare-atlas'||!event.ports?.[0])return;
  event.waitUntil((async()=>{
    const paths=event.data.paths;
    let completed=0;
    let ok=Array.isArray(paths)&&paths.length>0&&paths.length<=64&&paths.every(p=>typeof p==='string'&&Object.hasOwn(assetHashes,p));
    if(ok)try{
      const shellCache=await caches.open(cacheName),assets=await caches.open(assetCache);
      for(const path of paths){
        const href=new URL(path,self.registration.scope).href;
        let saved;
        if(shell.includes(href))saved=await shellCache.match(href);
        else{
          const response=await loadAsset(href);
          if(response.ok)saved=await assets.match(assetKey(path));
        }
        if(!saved){ok=false;continue;}
        const digest=await crypto.subtle.digest('SHA-256',await saved.arrayBuffer());
        const hash=[...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join('');
        if(hash===assetHashes[path])completed++;else ok=false;
      }
    }catch{ok=false;}
    event.ports[0].postMessage({ok,completed});
  })());
});

function assetKey(path,hash=assetHashes[path]){
  const url=new URL(path,self.registration.scope);
  url.searchParams.set('rota-hash',hash);
  return url.href;
}
async function loadAsset(href){
  const url=new URL(href),path=decodeURIComponent(url.pathname.slice(scopePath.length));
  if(!Object.hasOwn(assetHashes,path))return fetch(href);
  const requested=url.searchParams.get('v')??assetHashes[path];
  if(!/^[a-f0-9]{64}$/.test(requested))throw Error('Revisão de arte inválida.');
  const cache=await caches.open(assetCache),key=assetKey(path,requested);
  const saved=await cache.match(key);
  if(saved)return saved;
  // Uma cópia antiga só serve quando os bytes correspondem ao manifesto atual.
  for(const name of await caches.keys()){
    if(!name.startsWith('rota-flashcards-shell-')||!/(?:-poses|-packs)$/.test(name))continue;
    const old=await (await caches.open(name)).match(new URL(path,self.registration.scope).href);
    if(!old)continue;
    const digest=await crypto.subtle.digest('SHA-256',await old.clone().arrayBuffer());
    const hash=[...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join('');
    if(hash===requested){await cache.put(key,old.clone()).catch(()=>{});return old;}
  }
  const response=await fetch(href,{cache:'reload'});
  if(response.ok){
    const digest=await crypto.subtle.digest('SHA-256',await response.clone().arrayBuffer());
    const hash=[...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join('');
    if(hash!==requested)throw Error('Recurso de outra versão. Tente novamente após atualizar.');
    await cache.put(key,response.clone()).catch(()=>{});
  }
  return response;
}
