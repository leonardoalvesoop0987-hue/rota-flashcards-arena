'use strict';

const cacheName = 'rota-flashcards-shell-__BUILD_ID__';
const poseCache = cacheName + '-poses';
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
    await Promise.all(keys.filter(key => key.startsWith('rota-flashcards-shell-') && key !== cacheName && key !== poseCache)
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
  if (url.pathname.startsWith(scopePath + 'poses/')) {
    event.respondWith((async () => {
      const cache = await caches.open(poseCache);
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
