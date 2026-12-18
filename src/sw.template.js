'use strict';

const cacheName = 'rota-flashcards-shell-__BUILD_ID__';
const poseCache = cacheName + '-poses';
const packCache = cacheName + '-packs';
const packFiles = __PACK_FILES__;
const packBytes = __PACK_BYTES__;
const assetHashes = __ASSET_HASHES__;
const assetCache = 'rota-flashcards-assets-v1';
const pinCache = 'rota-flashcards-pack-pins-v1';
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
    await Promise.all(keys.filter(key => key.startsWith('rota-flashcards-shell-') && !key.endsWith('-poses') && !key.endsWith('-packs') && key !== cacheName)
      .map(key => caches.delete(key)));
    await cleanupAssets();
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

self.addEventListener('message',event=>{
  const {action,pack}=event.data??{},port=event.ports?.[0];
  if(!port||!Object.hasOwn(packFiles,pack))return;
  event.waitUntil((async()=>{
    const cache=await caches.open(assetCache),files=packFiles[pack];
    const pins=await caches.open(pinCache),pinKey=new URL('pack-pin/'+pack,self.registration.scope).href;
    if(action==='pack-info'){
      const cached=await Promise.all(files.map(p=>cache.match(assetKey(p))));
      port.postMessage({done:true,bytes:packBytes[pack],cached:cached.filter(Boolean).length,total:files.length,pinned:!!await pins.match(pinKey)});return;
    }
    if(action==='remove-pack'){
      await Promise.all(files.map(p=>cache.delete(assetKey(p))));
      await pins.delete(pinKey);
      port.postMessage({done:true});return;
    }
    if(action!=='download-pack')return;
    let cancelled=false;
    port.onmessage=message=>{if(message.data?.action==='cancel')cancelled=true;};
    try{
      await pins.put(pinKey,new Response('1'));
      let current=0;
      for(let i=0;i<files.length;i+=8){
        if(cancelled){port.postMessage({done:true,cancelled:true});return;}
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
