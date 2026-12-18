import assert from 'node:assert/strict';
import {access, readFile, readdir} from 'node:fs/promises';
import test from 'node:test';
import {runInNewContext} from 'node:vm';

const dist = new URL('../dist/',import.meta.url);
const read = name => readFile(new URL(name,dist),'utf8');
const origin = 'https://arena.example';

test('manifesto, ícones e baralho da Arena', async () => {
  const manifest = JSON.parse(await read('manifest.webmanifest'));
  const html = await read('index.html');
  assert.equal(manifest.display,'standalone');
  assert.match(html,/rel="manifest"/);
  const sizes = new Set();
  for(const icon of manifest.icons){
    const png = await readFile(new URL(icon.src,dist));
    assert.equal(png.subarray(1,4).toString(),'PNG');
    const size = png.readUInt32BE(16);
    assert.equal(size,png.readUInt32BE(20));
    assert.equal(icon.sizes,size+'x'+size);
    sizes.add(size);
  }
  assert(sizes.has(192) && sizes.has(512));
  assert(manifest.icons.some(icon=>icon.purpose==='maskable'));
  const deck = html.match(/<script type="application\/json" id="example-data">([\s\S]*?)<\/script>/);
  assert.equal(JSON.parse(deck[1]).cards.length,30);
  assert.match(html,/factory=globalThis.indexedDB/);
});

test('cache inclui o app, abre offline e ignora solicitações fora do escopo', async () => {
  const handlers = new Map();
  const responses = new Map();
  const deleted = [];
  let claimed = false;
  const cache = {
    addAll:async requests=>{
      for(const request of requests){
        const path=new URL(request.url).pathname;
        await access(new URL('.'+path,dist));
        responses.set(request.url,new Response(path));
      }
    },
    match:async request=>responses.get(typeof request==='string'?request:request.url)?.clone(),
  };
  let offline = false;
  runInNewContext(await read('sw.js'),{
    Request,Response,URL,
    fetch:async ()=>{
      if(offline)throw Error('offline');
      return new Response('online');
    },
    caches:{open:async ()=>cache,keys:async ()=>['rota-flashcards-shell-old','rota-flashcards-pack-pins-v1','another-app'],delete:async name=>deleted.push(name)},
    self:{location:{origin},registration:{scope:origin+'/'},addEventListener:(type,fn)=>handlers.set(type,fn),
      skipWaiting:async ()=>{},clients:{claim:async ()=>{claimed=true;},matchAll:async ()=>[]}},
  });
  const lifecycle=type=>new Promise(resolve=>handlers.get(type)({waitUntil:value=>resolve(value)}));
  await lifecycle('install');
  await lifecycle('activate');
  assert(claimed);
  assert.deepEqual(deleted,['rota-flashcards-shell-old','rota-flashcards-pack-pins-v1']);
  const atlasFiles=await readdir(new URL('atlas/',dist));
  const desktopFiles=await readdir(new URL('desktop/',dist)).catch(()=>[]);
  assert(atlasFiles.includes('vale.webp') && atlasFiles.includes('balanco.webp'));
  for(const name of ['vale.webp','landmark-lodge.webp','rota-1.webp','sentinel-fight-hit.webp'])
    assert(responses.has(origin+'/atlas/'+name));
  assert(desktopFiles.includes('vale.webp') && responses.has(origin+'/desktop/vale.webp'));
  assert(atlasFiles.includes('terrain-1.webp') && !responses.has(origin+'/atlas/terrain-1.webp'));
  assert(!responses.has(origin+'/desktop/terrain-1.webp'));
  const navigate=(url,method='GET')=>{
    let answer;
    handlers.get('fetch')({request:{url,mode:'navigate',method},respondWith:r=>{answer=r;}});
    return answer;
  };
  assert.equal(await (await navigate(origin+'/')).text(),'/index.html');
  offline=true;
  assert.equal(await (await navigate(origin+'/?from=home')).text(),'/index.html');
  assert.equal(navigate('https://other.example/'),undefined);
  assert.equal(navigate(origin+'/','POST'),undefined);
  assert.equal(navigate(origin+'/api/backup'),undefined);
});
