import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {access} from 'node:fs/promises';

test('Aurora conserva os cenários do Vale nas duas orientações do mapa',async()=>{
  for(const directory of ['atlas','desktop']){
    const art=await readFile(new URL('../assets/'+directory+'/vale.webp',import.meta.url));
    assert.equal(art.toString('ascii',0,4),'RIFF');
    assert.equal(art.toString('ascii',8,12),'WEBP');
  }
});

test('distribuição publica somente a arte da Aurora',async()=>{
  const dist=new URL('../dist/',import.meta.url);
  await access(new URL('atlas/vale.webp',dist));
  await assert.rejects(access(new URL('universes/',dist)),{code:'ENOENT'});
});
