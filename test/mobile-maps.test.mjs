import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';

const root=new URL('../assets/universes/',import.meta.url);
const worlds=await readFile(new URL('../src/atlas/worlds.js',import.meta.url),'utf8');
const layoutSource=worlds.slice(worlds.indexOf('const mobileMapLayout='),worlds.indexOf('  const mapLayouts='));
const mobile=runInNewContext(layoutSource+';mobileMapLayout');

for(const pack of ['fiscal','operacao']){
  test('mapas verticais de '+pack+' têm dimensões e hashes válidos',async()=>{
    const manifest=JSON.parse(await readFile(new URL(pack+'/manifest.json',root),'utf8'));
    for(const path of ['maps/world-mobile.webp',...Array.from({length:6},(_,i)=>'maps/scene-'+i+'-map-mobile.webp')]){
      const entry=manifest.assets.find(a=>a.path===path);
      assert.ok(entry,path);
      assert.equal(entry.width*3,entry.height*2,path);
      const bytes=await readFile(new URL(pack+'/'+path,root));
      assert.equal(bytes.length,entry.bytes,path);
      assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256,path);
    }
  });
}

test('marcos verticais mantêm áreas de toque separadas em 360 px',()=>{
  assert.equal(mobile.points.length,7);
  const boxes=mobile.points.map(([x,y])=>({x:x*3.6,y:y*5.4,w:162,h:64}));
  for(const a of boxes){
    assert.ok(a.x-a.w/2>=0&&a.x+a.w/2<=360);
    assert.ok(a.y-a.h/2>=0&&a.y+a.h/2<=540);
    for(const b of boxes)if(a!==b)assert.ok(Math.abs(a.x-b.x)>=a.w||Math.abs(a.y-b.y)>=a.h);
  }
});
