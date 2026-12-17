'use strict';

const cacheName = 'rota-flashcards-shell-__BUILD_ID__';
const poseCache = cacheName + '-poses';
const packCache = cacheName + '-packs';
const packFiles = __PACK_FILES__;
const packBytes = __PACK_BYTES__;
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
    await Promise.all(keys.filter(key => key.startsWith('rota-flashcards-shell-') && key !== cacheName && key !== poseCache && key !== packCache)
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
      try {
        const response = await fetch(request);
        if (response.status < 500) return response;
      } catch {
        // A cópia local é usada quando a rede está indisponível.
      }
      const cache = await caches.open(cacheName);
      return await cache.match(indexUrl) || Response.error();
    })());
    return;
  }
  if (url.pathname.startsWith(scopePath + 'poses/') || url.pathname.startsWith(scopePath + 'universes/')) {
    event.respondWith((async () => {
      const cache = await caches.open(url.pathname.startsWith(scopePath + 'universes/') ? packCache : poseCache);
      const saved = await cache.match(request);
      if (saved) return saved;
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    })());
    return;
  }
  if (!shell.includes(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return await cache.match(request) || fetch(request);
  })());
});

self.addEventListener('message',event=>{
  const {action,pack}=event.data??{},port=event.ports?.[0];
  if(!port||!Object.hasOwn(packFiles,pack))return;
  event.waitUntil((async()=>{
    const cache=await caches.open(packCache),files=packFiles[pack];
    if(action==='pack-info'){
      const cached=await Promise.all(files.map(p=>cache.match(new URL(p,self.registration.scope).href)));
      port.postMessage({done:true,bytes:packBytes[pack],cached:cached.filter(Boolean).length,total:files.length});return;
    }
    if(action==='remove-pack'){
      await Promise.all(files.map(p=>cache.delete(new URL(p,self.registration.scope).href)));
      port.postMessage({done:true});return;
    }
    if(action!=='download-pack')return;
    try{
      let current=0;
      for(let i=0;i<files.length;i+=8){
        await Promise.all(files.slice(i,i+8).map(async p=>{
          const url=new URL(p,self.registration.scope).href;
          if(!await cache.match(url)){
            const response=await fetch(url);
            if(!response.ok)throw Error('Falha ao baixar o pacote.');
            await cache.put(url,response);
          }
          current++;
        }));
        port.postMessage({current,total:files.length});
      }
      port.postMessage({done:true});
    }catch(error){port.postMessage({error:error.message});}
  })());
});
