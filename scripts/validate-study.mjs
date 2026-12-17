import {readFile,stat,access} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {webcrypto} from 'node:crypto';
import {pathToFileURL} from 'node:url';

const local=new URL('../src/',import.meta.url);
const source=await access(local).then(()=>local,()=>new URL('../resources/src/',import.meta.url));
const files=['model.js','activities-images.js','activities.js'];
const code=(await Promise.all(files.map(f=>readFile(new URL(f,source),'utf8')))).join('\n');
const api=runInNewContext(code+'\n({validateDeck,Activities})',{crypto:webcrypto,TextEncoder,structuredClone,atob});
try{
  if(!process.argv[2])throw Error('Uso: node validate-study.mjs arquivo.json');
  const file=pathToFileURL(process.argv[2]);
  if((await stat(file)).size>40*1024*1024)throw Error('Arquivo acima de 40 MiB.');
  const doc=JSON.parse((await readFile(file,'utf8')).replace(/^\uFEFF/,''));
  if(doc.format==='rota-flashcards.deck')api.validateDeck(doc);
  else api.Activities.validate(doc);
  console.log('Contrato válido: '+doc.format+' v'+doc.schemaVersion);
}catch(error){console.error(error.message);process.exitCode=1;}
