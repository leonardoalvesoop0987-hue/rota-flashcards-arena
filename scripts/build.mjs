import {createHash} from 'node:crypto';
import {cp, mkdir, readFile, readdir, writeFile} from 'node:fs/promises';

const source = new URL('../src/', import.meta.url);
const output = new URL('../dist/', import.meta.url);
const assets = new URL('../assets/', import.meta.url);
const read = name => readFile(new URL(name, source), 'utf8');
const parts = ['model.js','storage.js','atlas/rules.js','atlas/worlds.js','atlas/learning.js','atlas/combat.js','atlas/economy.js','atlas/exams.js','atlas/campaign.js','atlas/boss.js','atlas/saga.js','atlas/backup.js','activities.js','app-state.js','effects.js','atlas/views.js','atlas/menus.js','atlas/saga-views.js','atlas/preview.js','atlas/rpg-views.js','atlas/rpg-actions.js','atlas/actions.js','activity-views.js','activity-actions.js','views.js','actions.js'];
const modules = await Promise.all(parts.map(read));
const [shell, theme, training, arena, atlas, menuStyles, rpgStyles, activityStyles, worker] = await Promise.all(
  ['shell.html','theme.css','training.css','arena.css','atlas/atlas.css','atlas/menus.css','atlas/rpg.css','activities.css','sw.template.js'].map(read)
);
const preview = process.env.ROTA_PREVIEW==='1'||process.env.VERCEL_ENV==='preview';
const poseFiles = await readdir(new URL('poses/', assets)).catch(()=>[]);
const poses = poseFiles.filter(name=>name.endsWith('.webp')).map(name=>name.slice(0,-5));
const inline = "'use strict';\n(async()=>{\nconst ATLAS_PREVIEW="+preview+";\nconst ATLAS_POSES="+JSON.stringify(poses)+";\n"+modules.join('\n\n')+'\n})();\n';

if (/<\/script/i.test(inline)) throw new Error('O script contém um fechamento de tag inesperado.');
if (!shell.includes('<!-- STYLES -->') || !shell.includes('<!-- APP -->')) throw new Error('Marcadores do HTML ausentes.');
await mkdir(output, {recursive:true});
await cp(assets, output, {recursive:true});
await writeFile(new URL('index.html', output), shell
  .replace('<!-- STYLES -->', '<style>\n'+theme+'\n'+training+'\n'+arena+'\n'+atlas+'\n'+menuStyles+'\n'+rpgStyles+'\n'+activityStyles+'</style>')
  .replace('<!-- APP -->','<script>\n'+inline+'</script>'));

const atlasFiles = (await readdir(new URL('atlas/',output))).sort().map(name=>'atlas/'+name);
const paths = [...atlasFiles,'index.html','install.js','manifest.webmanifest',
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
const assetBytes={};
for(const path of allAssets){const bytes=await readFile(new URL(path,assets));assetBytes[path]=bytes.length;hash.update(path).update(bytes);}
for(const path of paths)hash.update(path).update(await readFile(new URL(path,output)));
const packFiles=Object.fromEntries(['operacao','fiscal'].map(id=>[id,allAssets.filter(p=>p.startsWith('universes/'+id+'/')&&!p.includes('/sources/'))]));
const packBytes=Object.fromEntries(Object.entries(packFiles).map(([id,files])=>[id,files.reduce((n,p)=>n+assetBytes[p],0)]));
const buildId = hash.digest('hex').slice(0,16);
await writeFile(new URL('sw.js', output), worker.replace('__BUILD_ID__',buildId)
  .replace('__SHELL_FILES__',JSON.stringify(paths)).replace('__PACK_FILES__',JSON.stringify(packFiles)).replace('__PACK_BYTES__',JSON.stringify(packBytes)));
console.log('PWA pronta em dist ('+buildId+').');
