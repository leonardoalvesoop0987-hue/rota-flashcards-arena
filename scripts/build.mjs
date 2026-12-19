import {createHash} from 'node:crypto';
import {cp, mkdir, readFile, readdir, rm, writeFile} from 'node:fs/promises';

const source = new URL('../src/', import.meta.url);
const output = new URL('../dist/', import.meta.url);
const assets = new URL('../assets/', import.meta.url);
const read = name => readFile(new URL(name, source), 'utf8');
const parts = ['model.js','storage.js','atlas/rules.js','atlas/worlds.js','atlas/learning.js','atlas/combat.js','atlas/economy.js','atlas/exams.js','atlas/campaign.js','atlas/study-plan.js','atlas/scene-camera.js','atlas/offline.js','atlas/boss.js','atlas/saga.js','atlas/backup.js','activities-images.js','activities.js','import-batch.js','app-state.js','effects.js','atlas/views.js','atlas/menus.js','atlas/saga-views.js','atlas/preview.js','atlas/rpg-views.js','atlas/city-views.js','atlas/rpg-actions.js','atlas/actions.js','activity-views.js','import-actions.js','activity-actions.js','views.js','actions.js'];
parts.splice(parts.indexOf('app-state.js')+1,0,'study-catalog.js','study-catalog-views.js','study-catalog-actions.js','material-editor.js');
const modules = await Promise.all(parts.map(read));
const [shell, theme, training, arena, atlas, menuStyles, rpgStyles, cityStyles, activityStyles, auroraStyles, worker] = await Promise.all(
  ['shell.html','theme.css','training.css','arena.css','atlas/atlas.css','atlas/menus.css','atlas/rpg.css','atlas/city.css','activities.css','atlas/aurora.css','sw.template.js'].map(read)
);
const preview = process.env.ROTA_PREVIEW==='1'||process.env.VERCEL_ENV==='preview';
const poseFiles = await readdir(new URL('poses/', assets)).catch(()=>[]);
const poses = poseFiles.filter(name=>name.endsWith('.webp')).map(name=>name.slice(0,-5));
const inline = "'use strict';\n(async()=>{\nconst ATLAS_PREVIEW="+preview+";\nconst ATLAS_POSES="+JSON.stringify(poses)+";\n"+modules.join('\n\n')+'\n})();\n';

if (/<\/script/i.test(inline)) throw new Error('O script contém um fechamento de tag inesperado.');
if (!shell.includes('<!-- STYLES -->') || !shell.includes('<!-- APP -->')) throw new Error('Marcadores do HTML ausentes.');
await mkdir(output, {recursive:true});
// dist/ may still contain generated packs from an earlier build.
await rm(new URL('universes/', output), {recursive:true, force:true});
const runtimeEntries = ['atlas','desktop','fonts','icons','poses','install.js','manifest.webmanifest'];
for(const name of runtimeEntries){
  await cp(new URL(name,assets),new URL(name,output),{recursive:true});
}
await writeFile(new URL('index.html', output), shell
  .replace('<!-- STYLES -->', '<style>\n'+theme+'\n'+training+'\n'+arena+'\n'+atlas+'\n'+menuStyles+'\n'+rpgStyles+'\n'+cityStyles+'\n'+activityStyles+'\n'+auroraStyles+'</style>')
  .replace('<!-- APP -->','<script>\n'+inline+'</script>'));

const atlasFiles = (await readdir(new URL('atlas/',output))).sort().map(name=>'atlas/'+name);
const desktopFiles = (await readdir(new URL('desktop/',output)).catch(()=>[])).sort().map(name=>'desktop/'+name);
// O Vale e os controles básicos abrem offline. As demais artes entram no cache quando abertas.
const coreArt = path=>path==='desktop/vale.webp'||/^atlas\/(?:vale|landmark-[\w-]+|rota-1|guardian-1|rota-fight-[\w-]+|sentinel-fight-[\w-]+)\.webp$/.test(path);
const allArt = [...atlasFiles,...desktopFiles];
const paths = [...allArt.filter(coreArt),'index.html','install.js','manifest.webmanifest',
  'fonts/baskervville.ttf','fonts/source-sans-3.ttf',
  ...(await readdir(new URL('icons/',output))).sort().map(name=>'icons/'+name)];
const hash = createHash('sha256').update(worker);
const assetHashes={};
for(const name of poseFiles.sort()){
  const path='poses/'+name;
  const bytes=await readFile(new URL(path,assets));
  assetHashes[path]=createHash('sha256').update(bytes).digest('hex');
  hash.update(path).update(bytes);
}
for(const path of allArt){
  const bytes=await readFile(new URL(path,output));
  assetHashes[path]=createHash('sha256').update(bytes).digest('hex');
  hash.update(path).update(bytes);
}
for(const path of paths.filter(path=>!allArt.includes(path)))hash.update(path).update(await readFile(new URL(path,output)));
const buildId = hash.digest('hex').slice(0,16);
await writeFile(new URL('sw.js', output), worker.replace('__BUILD_ID__',buildId)
  .replace('__SHELL_FILES__',JSON.stringify(paths))
  .replace('__ASSET_HASHES__',JSON.stringify(assetHashes)));
console.log('PWA pronta em dist ('+buildId+').');
