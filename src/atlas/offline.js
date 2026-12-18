// A confirmação depende dos bytes verificados no cache do service worker.
function offlinePackButton(kind,id){
  return atlasButton('offline-pack',kind==='hero'?'Preparar retratos e poses offline':'Preparar cenário e guardião offline',JSON.stringify([kind,id]),'ax-sub');
}
function atlasOfflinePaths(kind,id){
  let paths=[];
  if(kind==='territory'){
    const art=Saga.terrain(id);
    paths=['atlas/'+art.scene+'.webp','desktop/'+art.scene+'.webp','atlas/'+art.art+'.webp'];
  }else if(kind==='hero'&&Atlas.roster.some(h=>h.id===id)){
    for(let form=1;form<=4;form++){
      paths.push('atlas/'+id+'-'+form+'.webp');
      for(const pose of ['guard','punch','kick','special','hit','win'])
        for(const path of atlasPoseCandidates(id+'-'+form,pose))paths.push(path.replace(/^\.\//,''));
    }
  }else throw Error('Pacote indisponível.');
  return [...new Set(paths)];
}
async function prepareAtlasOffline(value){
  const [kind,id]=JSON.parse(value),paths=atlasOfflinePaths(kind,id);
  if(!('serviceWorker' in navigator))throw Error('O modo offline não está disponível neste navegador.');
  const timeout=(promise,ms)=>new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('A preparação demorou demais. Tente novamente.')),ms);
    promise.then(v=>{clearTimeout(timer);resolve(v);},e=>{clearTimeout(timer);reject(e);});
  });
  const registration=await timeout(navigator.serviceWorker.ready,15000);
  if(!registration.active)throw Error('O aplicativo ainda não está pronto para uso offline.');
  notify('Preparando arquivos para uso offline…');
  const result=await new Promise((resolve,reject)=>{
    const channel=new MessageChannel();
    const timer=setTimeout(()=>{channel.port1.close();reject(Error('A preparação demorou demais. Tente novamente.'));},120000);
    channel.port1.onmessage=event=>{clearTimeout(timer);channel.port1.close();resolve(event.data);};
    registration.active.postMessage({type:'prepare-atlas',paths},[channel.port2]);
  });
  if(!result.ok)throw Error('Preparação parcial ('+(result.completed??0)+'/'+paths.length+'). Confira a conexão e o espaço disponível e tente novamente.');
  notify('Pacote disponível offline · '+paths.length+' arquivos verificados.');
}
