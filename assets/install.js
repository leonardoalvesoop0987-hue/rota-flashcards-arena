'use strict';

let installPrompt;
const status = document.getElementById('pwa-status');
const install = document.getElementById('pwa-install');
const tip = document.getElementById('pwa-manual');

window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installPrompt = event;
  install.hidden = false;
});

install.addEventListener('click', async () => {
  if (!installPrompt) {
    tip.open = true;
    return;
  }
  const event = installPrompt;
  installPrompt = undefined;
  install.hidden = true;
  try {
    await event.prompt();
  } catch {
    tip.open = true;
  }
});

window.addEventListener('appinstalled', () => {
  installPrompt = undefined;
  install.hidden = true;
});

if ('serviceWorker' in navigator && window.isSecureContext) {
  let hadController=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(!hadController){hadController=true;return;}
    if(document.getElementById('pwa-update'))return;
    const notice=document.createElement('aside');
    notice.id='pwa-update';notice.className='pwa-update';notice.setAttribute('role','status');
    const label=document.createElement('span');label.textContent='Nova versão disponível.';
    const button=document.createElement('button');button.type='button';button.className='button compact';
    button.textContent='Atualizar tela';
    button.addEventListener('click',async()=>{
      button.disabled=true;
      try{await window.rotaWaitForSave?.();location.reload();}
      catch{button.disabled=false;}
    });
    notice.append(label,button);document.body.append(notice);
  });
  navigator.serviceWorker.register('./sw.js').then(async registration => {
    const updateNotice=()=>{
      if(registration.waiting)status.textContent='Atualização pronta. Seus estudos estão salvos. Feche todas as abas do app para ativá-la.';
    };
    updateNotice();
    registration.addEventListener('updatefound',()=>{
      const worker=registration.installing;
      worker?.addEventListener('statechange',updateNotice);
    });
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise(resolve => navigator.serviceWorker.addEventListener('controllerchange', resolve, {once:true}));
    }
    document.documentElement.dataset.offlineReady = 'true';
    if(registration.waiting)updateNotice();else status.textContent = 'Disponível offline neste aparelho.';
  }).catch(() => {
    status.textContent = 'Abra o app novamente com internet para preparar o uso offline.';
  });
}
