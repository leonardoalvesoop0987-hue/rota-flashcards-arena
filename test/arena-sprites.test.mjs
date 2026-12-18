import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';

const source=await readFile(new URL('../src/atlas/views.js',import.meta.url),'utf8');
const sprites=source.slice(source.indexOf('const duelPoses='),source.indexOf('function atlasDuelHeroId'));
function resolve(poses,pose){
  const result=runInNewContext(sprites+'\nJSON.stringify(atlasPoseCandidates(id,pose));',{
    id:'rota-3',pose,ATLAS_POSES:poses,document:{addEventListener(){}},encodeURIComponent
  });
  return JSON.parse(result);
}

test('poses do Aurora usam a guarda como fallback sem repetir URLs',()=>{
  assert.deepEqual(resolve(['rota-3-special','rota-3-guard'],'special'),
    ['./poses/rota-3-special.webp','./poses/rota-3-guard.webp']);
  assert.deepEqual(resolve(['rota-3-guard'],'guard'),['./poses/rota-3-guard.webp']);
  assert.deepEqual(resolve(['rota-3-guard'],'special'),['./poses/rota-3-guard.webp']);
});

test('catálogo sem arte retorna candidatos vazios para a representação local',()=>{
  assert.deepEqual(resolve([],'special'),[]);
});

test('a direção acompanha o arquivo de cada pose, inclusive a guarda alternativa',()=>{
  const facing=source.slice(source.indexOf('function atlasSpriteFacesRight'),source.indexOf('function atlasSpriteAttrs'));
  const matches=runInNewContext(facing+'\n[...paths].map(atlasSpriteFacesRight)',{paths:[
    './poses/vilao-4-guard.webp','./poses/vilao-4-attack.webp','./poses/vilao-4-laugh.webp',
    './poses/vilao-4-hit.webp','./poses/vilao-4-fall.webp','./poses/vilao-5-attack.webp',
    './poses/vilao-5-guard.webp','./atlas/sentinel-fight-guard.webp',null
  ]});
  assert.deepEqual(Array.from(matches),[true,true,true,false,false,true,false,false,false]);
});
