import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';

const source=await readFile(new URL('../src/atlas/views.js',import.meta.url),'utf8');
const sprites=source.slice(source.indexOf('const duelPoses='),source.indexOf('function atlasDuelHeroId'));
const hash='a'.repeat(64);
function resolve(paths,combat){
  const manifest=Object.fromEntries(paths.map(path=>[path,{sha256:hash}]));
  const result=runInNewContext(sprites+'\nJSON.stringify(atlasPoseCandidates(id,pose));',{
    id:'rota-3',pose:'special',ATLAS_WORLD_ART:{operacao:manifest},
    data:{active:{combat},atlas:{}},page:()=>['estudo'],
    Worlds:{preferences:()=>({universeId:'fiscal'}),hero:()=>({asset:'pc-m'})},
    document:{addEventListener(){}},encodeURIComponent
  });
  return JSON.parse(result);
}

test('pose ausente usa guarda do avatar do encontro sem repetir URLs',()=>{
  const paths=resolve(['heroes/pf-f/form-3-guard.webp','heroes/pf-f/form-1-guard.webp',
    'heroes/pc-m/form-3-special.webp'],{universeId:'operacao',hero:'rota',heroAsset:'pf-f'});
  assert.equal(paths.length,2);
  assert.match(paths[0],/heroes\/pf-f\/form-3-guard\.webp\?v=/);
  assert.match(paths[1],/heroes\/pf-f\/form-1-guard\.webp\?v=/);
});

test('catálogo sem arte retorna candidatos vazios para a representação local',()=>{
  assert.equal(resolve([],{universeId:'operacao',hero:'rota',heroAsset:'pf-f'}).length,0);
});
