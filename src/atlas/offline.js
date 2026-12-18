// A confirmação depende dos bytes verificados no cache do service worker.
function offlinePackButton(kind,id){
  return atlasButton('offline-pack','Preparar para uso offline',JSON.stringify([kind,id]),'ax-sub');
}
async function prepareAtlasOffline(value){
  const [kind,id]=JSON.parse(value);
  let paths=[];
  if(kind==='territory'){
    const art=Saga.terrain(id);
    paths=['atlas/'+art.scene+'.webp','desktop/'+art.scene+'.webp','atlas/'+art.art+'.webp'];
  }else if(kind==='hero'&&Atlas.roster.some(h=>h.id===id)){
    paths=Array.from({length:4},(_,i)=>'atlas/'+id+'-'+(i+1)+'.webp');
  }else throw Error('Pacote indisponível.');
  if(!('serviceWorker' in navigator))throw Error('O modo offline não está disponível neste navegador.');
  const registration=await navigator.serviceWorker.ready;
  if(!registration.active)throw Error('O aplicativo ainda não está pronto para uso offline.');
  notify('Preparando arquivos para uso offline…');
  const result=await new Promise((resolve,reject)=>{
    const channel=new MessageChannel();
    const timer=setTimeout(()=>{channel.port1.close();reject(Error('A preparação demorou demais. Tente novamente.'));},60000);
    channel.port1.onmessage=event=>{clearTimeout(timer);channel.port1.close();resolve(event.data);};
    registration.active.postMessage({type:'prepare-atlas',paths},[channel.port2]);
  });
  if(!result.ok)throw Error('Não foi possível guardar todos os arquivos. Confira a conexão e o espaço disponível.');
  notify('Arquivos disponíveis offline.');
}
