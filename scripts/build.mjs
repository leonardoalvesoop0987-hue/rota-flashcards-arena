import {createHash} from 'node:crypto';
import {cp, mkdir, readFile, readdir, writeFile} from 'node:fs/promises';

const source = new URL('../src/', import.meta.url);
const output = new URL('../dist/', import.meta.url);
const assets = new URL('../assets/', import.meta.url);
const read = name => readFile(new URL(name, source), 'utf8');
const parts = ['model.js','storage.js','atlas/rules.js','atlas/worlds.js','atlas/learning.js','atlas/combat.js','atlas/economy.js','atlas/exams.js','atlas/campaign.js','atlas/boss.js','atlas/saga.js','atlas/backup.js','activities-images.js','activities.js','import-batch.js','app-state.js','effects.js','atlas/views.js','atlas/menus.js','atlas/saga-views.js','atlas/preview.js','atlas/rpg-views.js','atlas/rpg-actions.js','atlas/actions.js','activity-views.js','import-actions.js','activity-actions.js','views.js','actions.js'];
const modules = await Promise.all(parts.map(read));
const [shell, theme, training, arena, atlas, menuStyles, rpgStyles, activityStyles, worker] = await Promise.all(
  ['shell.html','theme.css','training.css','arena.css','atlas/atlas.css','atlas/menus.css','atlas/rpg.css','activities.css','sw.template.js'].map(read)
);
const preview = process.env.ROTA_PREVIEW==='1'||process.env.VERCEL_ENV==='preview';
const poseFiles = await readdir(new URL('poses/', assets)).catch(()=>[]);
const poses = poseFiles.filter(name=>name.endsWith('.webp')).map(name=>name.slice(0,-5));
const worldArt={};
function webpSize(b){
  if(b.toString('ascii',0,4)!=='RIFF'||b.toString('ascii',8,12)!=='WEBP')throw Error('WebP inválido.');
  const kind=b.toString('ascii',12,16);
  if(kind==='VP8X')return [1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)];
  if(kind==='VP8 ')return [b.readUInt16LE(26)&0x3fff,b.readUInt16LE(28)&0x3fff];
  if(kind==='VP8L'){const n=b.readUInt32LE(21);return [(n&0x3fff)+1,((n>>>14)&0x3fff)+1];}
  throw Error('Cabeçalho WebP desconhecido.');
}
for(const pack of ['operacao','fiscal']){
  const manifest=JSON.parse(await readFile(new URL('universes/'+pack+'/manifest.json',assets),'utf8'));
  if(manifest.pack!==pack||manifest.version!==1)throw Error('Manifesto inválido: '+pack);
  worldArt[pack]={};
  for(const entry of manifest.assets){
    if(!/^[a-z0-9/-]+\.webp$/.test(entry.path)||entry.path.includes('..'))throw Error('Caminho de arte inválido.');
    const b=await readFile(new URL('universes/'+pack+'/'+entry.path,assets));
    const [width,height]=webpSize(b),hash=createHash('sha256').update(b).digest('hex');
    if(b.length!==entry.bytes||hash!==entry.sha256||width!==entry.width||height!==entry.height)throw Error('Arte divergente: '+pack+'/'+entry.path);
    if(!entry.path.startsWith('sources/'))worldArt[pack][entry.path]={anchor:entry.anchor,origin:entry.origin,sha256:entry.sha256};
  }
}
const inline = "'use strict';\n(async()=>{\nconst ATLAS_PREVIEW="+preview+";\nconst ATLAS_POSES="+JSON.stringify(poses)+";\nconst ATLAS_WORLD_ART="+JSON.stringify(worldArt)+";\n"+modules.join('\n\n')+'\n})();\n';

if (/<\/script/i.test(inline)) throw new Error('O script contém um fechamento de tag inesperado.');
if (!shell.includes('<!-- STYLES -->') || !shell.includes('<!-- APP -->')) throw new Error('Marcadores do HTML ausentes.');
await mkdir(output, {recursive:true});
await cp(assets, output, {recursive:true,filter:path=>!/[\\/]sources(?:[\\/]|$)/.test(String(path))});
await writeFile(new URL('index.html', output), shell
  .replace('<!-- STYLES -->', '<style>\n'+theme+'\n'+training+'\n'+arena+'\n'+atlas+'\n'+menuStyles+'\n'+rpgStyles+'\n'+activityStyles+'</style>')
  .replace('<!-- APP -->','<script>\n'+inline+'</script>'));

const atlasFiles = (await readdir(new URL('atlas/',output))).sort().map(name=>'atlas/'+name);
const desktopFiles = (await readdir(new URL('desktop/',output)).catch(()=>[])).sort().map(name=>'desktop/'+name);
const paths = [...atlasFiles,...desktopFiles,'index.html','install.js','manifest.webmanifest',
  ...(await readdir(new URL('icons/',output))).sort().map(name=>'icons/'+name)];
const hash = createHash('sha256').update(worker);
async function walk(dir=''){
  const entries=await readdir(new URL(dir,assets),{withFileTypes:true});
  const files=[];
  for(const entry of entries){
    const path=dir+entry.name;
    if(entry.isDirectory())files.push(...await walk(path+'/'));
    else if(entry.isFile())files.push(path);
  }
  return files;
}
const allAssets=(await walk()).sort();
const assetBytes={},assetHashes={};
for(const path of allAssets){
  const bytes=await readFile(new URL(path,assets));assetBytes[path]=bytes.length;
  assetHashes[path]=createHash('sha256').update(bytes).digest('hex');
  hash.update(path).update(bytes);
}
for(const path of paths)hash.update(path).update(await readFile(new URL(path,output)));
const packFiles=Object.fromEntries(['operacao','fiscal'].map(id=>[id,allAssets.filter(p=>p.startsWith('universes/'+id+'/')&&!p.includes('/sources/'))]));
const runtimeHashes=Object.fromEntries(Object.entries(assetHashes).filter(([p])=>/^(poses|universes)\//.test(p)&&!p.includes('/sources/')));
const packBytes=Object.fromEntries(Object.entries(packFiles).map(([id,files])=>[id,files.reduce((n,p)=>n+assetBytes[p],0)]));
const buildId = hash.digest('hex').slice(0,16);
await writeFile(new URL('sw.js', output), worker.replace('__BUILD_ID__',buildId)
  .replace('__SHELL_FILES__',JSON.stringify(paths)).replace('__PACK_FILES__',JSON.stringify(packFiles)).replace('__PACK_BYTES__',JSON.stringify(packBytes))
  .replace('__ASSET_HASHES__',JSON.stringify(runtimeHashes)));
console.log('PWA pronta em dist ('+buildId+').');
