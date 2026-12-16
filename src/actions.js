function openDialog(name,content,confirmLabel,run,download) {
  modalAction=run;
  modalDownload=download;
  $('dialog-content').innerHTML='<div class="dialog-body"><h2 id="dialog-title">'+e(name)+'</h2>'+content+
    '<div class="actions">'+(download?btn('modal-download','Baixar backup atual'):'')+btn('modal-cancel',run?'Cancelar':'Fechar')+
    (run?btn('modal-confirm',confirmLabel,{primary:true}):'')+'</div></div>';
  if(!dialog.open)dialog.showModal();
}
function download(file,json) {
  const blob=new Blob([JSON.stringify(json,null,2)+'\n'],{type:'application/json'});
  const url=URL.createObjectURL(blob), a=document.createElement('a');
  a.href=url; a.download=file;
  document.body.append(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function downloadBackup() {
  download('rota-flashcards.backup.json',makeBackup(data));
}
async function importDeck(raw) {
  const deck=validateDeck(raw);
  const old=entry(deck.deckId);
  const delta=compareDeck(old?.deck,deck);
  const message='<p><strong>'+e(deck.title)+'</strong> · '+e(countText(deck.cards.length))+' · revisão '+deck.revision+'</p>';
  if(delta.kind==='same')return openDialog('Baralho já importado',message);
  if(delta.kind==='conflict')return openDialog('Conflito de revisão',message+'<p class="muted">A revisão local é '+old.deck.revision+'. Use uma revisão mais recente com o mesmo ID para atualizar.</p>');
  const summary=delta.kind==='update'?'<p class="muted">'+delta.added+' adicionados · '+delta.changed+' alterados · '+delta.removed+' removidos. O histórico fica associado aos IDs existentes.</p>':'';
  openDialog(delta.kind==='update'?'Atualizar baralho':'Importar baralho',message+summary,delta.kind==='update'?'Aplicar atualização':'Importar',async()=>{
    await mutate(d=>applyDeck(d,deck));
    go('baralho/'+deck.deckId);
    notify('Baralho salvo.');
  });
}
async function restoreBackup(raw) {
  const replacement=validateBackup(raw);
  const expected=data.revision;
  openDialog('Restaurar backup','<p>'+replacement.decks.length+' baralhos · '+replacement.attempts.length+' avaliações · '+replacement.sessions.length+
    ' sessões concluídas.</p><p class="muted">A restauração substitui os dados atuais neste navegador.</p>','Substituir e restaurar',async()=>{
    await mutate(d=>{
      if(d.revision!==expected)throw new Error('Os dados mudaram desde a prévia. Abra o backup novamente.');
      Object.assign(d,replacement);
    });
    filters={period:'30',deck:'',module:''};
    go('inicio');
    notify('Backup restaurado.');
  },downloadBackup);
}
async function readFile(file,kind) {
  if(!file)return;
  let value;
  try{value=JSON.parse(await file.text());}catch{throw new Error('Arquivo ilegível. Selecione um JSON válido.');}
  if(kind==='backup') return restoreBackup(value);
  if(value?.format===BACKUP)throw new Error('Este arquivo é um backup. Abra Ajustes e dados → Restaurar backup.');
  return importDeck(value);
}
function startDialog(deckId,details={}) {
  const row=entry(deckId);
  if(!row || row.archived)throw new Error('Escolha um baralho ativo.');
  const prior=sessionSnapshot(data.active);
  const texts={train:'Iniciar estudo',review:'Revisar dificuldades',errors:'Revisar meus erros',mission:'Iniciar missão'};
  openDialog(texts[details.type||'train'],'<p><strong>'+e(title(row))+'</strong>'+(details.module?' · '+e(details.module):'')+'</p>'+
    (prior?'<p class="notice">Este treino substituirá a sessão em andamento. Suas avaliações já gravadas ficam no histórico.</p>':'')+
    '<label class="filter">Estilo de estudo<select class="field" id="start-mode">'+options([['game','Gamificado'],['normal','Normal']],data.prefs.mode)+'</select></label>'+
    '<label><input type="checkbox" id="start-shuffle"> Embaralhar cartões</label>','Começar',async()=>{
      const mode=$('start-mode').value, mix=$('start-shuffle').checked;
      await mutate(d=>{
        if(sessionSnapshot(d.active)!==prior)throw new Error('A sessão mudou em outra aba. Abra este treino novamente.');
        return begin(d,deckId,{...details,mode,mix});
      });
      go('estudo');
    });
}
function flashInGallery(i) {
  if(!data.prefs.motion||reduce.matches)return;
  const body=document.querySelector('.forms-grid .fox[data-form="'+i+'"] .pose-'+i+' .motion-body');
  body?.animate?.([{transform:'scale(.85)',opacity:.48},{transform:'scale(1.12)',opacity:1},{transform:'scale(1)'}],
    {duration:590,easing:'ease-out'});
}
function sessionSnapshot(s) {
  return s ? JSON.stringify([s.id,s.pos,s.mode,s.pending]) : null;
}

async function studyAction(key,value) {
  const s=data.active;
  if(!s||studyWriting||busy||powerDialog.open||page()[0]!=='estudo')return;
  if((key==='grade'||key==='recall')&&!s.pending || key==='choose'&&s.pending)return;
  if(key==='grade'&&s.pending.outcome==='recall'&&s.pending.recalled===null){
    focusNode(main.querySelector('[data-act="recall"]'));
    return;
  }
  const expected=sessionSnapshot(s);
  const previous=equipped(data);
  const work=(job)=>mutate(d=>{
    if(sessionSnapshot(d.active)!==expected)throw new Error('O treino mudou em outra aba. Esta tela foi atualizada.');
    return job(d);
  });
  studyWriting=true;
  main.setAttribute('aria-busy','true');
  try {
    if(key==='choose'){
      await work(d=>reveal(d,s.id,s.pos,value==='null'?null:Number(value)));
      if(page()[0]!=='estudo')return;
      render();
      const outcome=data.active.pending.outcome;
      if(s.mode==='game'){
        animateAnswer(outcome);
        if(outcome==='hit'||outcome==='miss')play(outcome);
      }
      focusNode($('feedback-title'));
    }else if(key==='recall'){
      await work(d=>recall(d,s.id,s.pos,value==='true'));
      if(page()[0]!=='estudo')return;
      render();
      focusNode(main.querySelector('[aria-pressed="true"][data-act="recall"]'));
      if(s.mode==='game')animateRecall(data.active.pending.recalled);
    }else if(key==='toggle-mode'){
      await work(d=>{d.active.mode=s.mode==='game'?'normal':'game';});
      if(page()[0]!=='estudo')return;
      render();
      focusNode(main.querySelector('.arena-menu summary'));
    }else {
      const reward=await work(d=>grade(d,s.id,s.pos,Number(value)));
      if(page()[0]!=='estudo')return;
      const after=sessionSnapshot(data.active);
      const advance=()=>{
        if(page()[0]!=='estudo'||after!==sessionSnapshot(data.active))return;
        if(reward.done)go('resultado/'+reward.id);
        else {
          render();
          focusNode($('question'));
          if(s.mode==='game')animateAdvance(reward.xp);
        }
        if(s.mode==='game'&&reward.xp)announce((reward.xp===15?'Combo. ':'')+'Mais '+reward.xp+' XP.');
        if(reward.form!==null&&!motionOK())announce(forms[reward.form].name+' conquistada. '+reward.xp+' XP.');
      };
      if(reward.form!==null&&s.mode==='game'&&motionOK()){
        showPower(reward.form,{earned:true,previous,onClose:advance});
      }else {
        advance();
        if(s.mode==='game'&&reward.form!==null)play('power-'+reward.form);
        else if(s.mode==='game'&&reward.done)play('finish');
        else if(s.mode==='game'&&reward.xp===15)play('combo');
      }
    }
  }finally{
    studyWriting=false;
    main.removeAttribute('aria-busy');
    if(refreshPending)queueMicrotask(refreshProfile);
  }
}

async function handle(key,value) {
  switch(key) {
    case 'power-close': powerDialog.close();break;
    case 'preview-power': showPower(Number(value));break;
    case 'import': $('deck-file').click();break;
    case 'restore': $('backup-file').click();break;
    case 'backup': downloadBackup();break;
    case 'modal-download': modalDownload?.();break;
    case 'modal-cancel': dialog.close();break;
    case 'modal-confirm': {
      const button=dialog.querySelector('[data-act="modal-confirm"]');
      if(!modalAction||button.disabled)return;
      button.disabled=true;
      try {await modalAction(); if(dialog.open)dialog.close();}
      finally {button.disabled=false;}
      break;
    }
    case 'example': {
      await importDeck(JSON.parse($('example-data').textContent));
      break;
    }
    case 'show-active': case 'show-archived': archived=key==='show-archived';render();break;
    case 'start': startDialog(value);break;
    case 'review': startDialog(value,{type:'review'});break;
    case 'mission': startDialog(value,{type:'mission'});break;
    case 'module': {const [id,module]=JSON.parse(value);startDialog(id,{module});break;}
    case 'topic': {
      const [id,topic]=JSON.parse(value);
      const set=new Set(selectedRows().filter(row=>row.deckId===id&&row.topic===topic).map(row=>row.cardId));
      const current=entry(id).deck.cards.filter(c=>c.topic===topic);
      const matching=current.filter(c=>set.has(c.id));
      startDialog(id,{cardIds:(matching.length?matching:current).map(c=>c.id)});
      break;
    }
    case 'result-review': {
      const session=data.sessions.find(s=>s.id===value);
      const here=new Set(data.attempts.filter(r=>r.sessionId===value).map(r=>r.cardId));
      const ids=reviewQueue(data,session.deckId).filter(r=>here.has(r.cardId)).map(r=>r.cardId);
      if(!ids.length){notify('Esses cartões já saíram da fila de revisão.');render();break;}
      startDialog(session.deckId,{type:'review',cardIds:ids});break;
    }
    case 'repeat': {
      const session=data.sessions.find(s=>s.id===value);
      const ids=data.attempts.filter(r=>r.sessionId===value).map(r=>r.cardId);
      startDialog(session.deckId,{type:session.type,module:session.module,cardIds:ids});break;
    }
    case 'export': download(value+'.flashcards.json',entry(value).deck);break;
    case 'rename': {
      const row=entry(value);
      openDialog('Renomear baralho','<label class="filter">Nome na biblioteca<input class="field" id="alias" maxlength="160" value="'+e(title(row))+'"></label>',
        'Salvar',async()=>{
          const name=$('alias').value.trim();
          if(!name)throw new Error('Informe um nome para o baralho.');
          await mutate(d=>{d.decks.find(row=>row.deck.deckId===value).alias=name;});
          render();
        });
      focusNode($('alias'));
      break;
    }
    case 'archive': {
      const row=entry(value);
      if(!row.archived&&data.active?.deckId===value)throw new Error('Conclua ou troque a sessão em andamento antes de arquivar este baralho.');
      await mutate(d=>{
        const target=d.decks.find(r=>r.deck.deckId===value);
        if(!target.archived&&d.active?.deckId===value)throw new Error('Este baralho possui uma sessão em andamento.');
        target.archived=!target.archived;
      });
      render();notify(row.archived?'Baralho reativado.':'Baralho arquivado.');break;
    }
    case 'choose': case 'recall': case 'grade': case 'toggle-mode':
      await studyAction(key,value);break;
    case 'equip': {
      const i=Number(value);
      await mutate(d=>{
        if(i>rank(d).form)throw new Error('Forma ainda bloqueada.');
        d.prefs.form=i;
      });
      render();focusNode(main.querySelector('[data-act="preview-power"][data-value="'+i+'"]'));break;
    }
    case 'sound': case 'motion': case 'font': {
      await mutate(d=>{
        if(key==='font')d.prefs.font=Math.max(17,Math.min(34,d.prefs.font+Number(value)));
        else d.prefs[key]=!d.prefs[key];
      });
      if(key==='sound'){if(data.prefs.sound)play('hit');else if(master&&audio)master.gain.setTargetAtTime(0,audio.currentTime,.03);}
      render();focusNode(main.querySelector('[data-act="'+key+'"][data-value="'+e(value)+'"]'));break;
    }
  }
}
async function actionEvent(task) {
  try {await task();}
  catch(error) {
    notify(error?.message||'O app não conseguiu concluir esta ação.');
    await refreshProfile();
  }
}
document.addEventListener('click',event=>{
  if(event.target.closest('#skip-content')){
    event.preventDefault();
    focusNode($('question')||main);
    return;
  }
  const button=event.target.closest('[data-act]');
  if(button&&!button.disabled){
    const action=button.dataset.act;
    if(action==='sound')primeSound(true);
    else if(['preview-power','choose','grade','modal-confirm'].includes(action))primeSound();
    actionEvent(()=>handle(action,button.dataset.value));
  }
});
document.addEventListener('change',event=>{
  const field=event.target;
  if(field.id==='deck-file'||field.id==='backup-file'){
    const file=field.files[0];field.value='';
    actionEvent(()=>readFile(file,field.id==='backup-file'?'backup':'deck'));
  }
  if(field.id.startsWith('stats-')){
    const filter=field.id.slice(6);filters[filter]=field.value;
    if(filter==='deck')filters.module='';
    render();focusNode($(field.id));
  }
  if(field.id==='arena-difficulty'){
    const advance=$('arena-advance');
    advance.dataset.value=field.value;
    advance.disabled=field.value==='';
  }
  if(field.id==='volume')actionEvent(async()=>{
    await mutate(d=>{d.prefs.volume=Number(field.value);});
    if(master&&audio)master.gain.setTargetAtTime(audioEnabledVolume(),audio.currentTime,.04);
  });
  if(field.id==='pref-mode'||field.id==='pref-theme')actionEvent(async()=>{
    await mutate(d=>{d.prefs[field.id.slice(5)]=field.value;});
    render();focusNode($(field.id));
  });
});
document.addEventListener('input',event=>{
  if(event.target.id==='search'){query=event.target.value;applySearch();}
  if(event.target.id==='volume'&&$('volume-label'))$('volume-label').textContent=event.target.value+'%';
});
for(const type of ['dragover','dragleave','drop'])main.addEventListener(type,event=>{
  const drop=event.target.closest('#drop');
  if(type==='drop' && event.dataTransfer?.files?.length)event.preventDefault();
  if(!drop)return;
  event.preventDefault();drop.dataset.over=type==='dragover';
  if(type==='drop')actionEvent(()=>readFile(event.dataTransfer.files[0],'deck'));
});
document.addEventListener('keydown',event=>{
  if(dialog.open||powerDialog.open||page()[0]!=='estudo'||!data?.active||event.repeat||event.ctrlKey||event.metaKey||event.altKey)return;
  if(event.target.closest('input,select,textarea'))return;
  const s=data.active;
  if(s.pending&&/^[1-5]$/.test(event.key)){
    event.preventDefault();
    if(s.pending.outcome==='recall'&&s.pending.recalled===null){focusNode(main.querySelector('[data-act="recall"]'));return;}
    primeSound();
    actionEvent(()=>handle('grade',Number(event.key)-1));
  }else if(!s.pending&&/^[1-4]$/.test(event.key)){
    const i=s.options[s.pos][Number(event.key)-1];
    if(i!==undefined){event.preventDefault();primeSound();actionEvent(()=>handle('choose',i));}
  }
});
dialog.addEventListener('close',()=>{modalAction=modalDownload=null;});
window.addEventListener('hashchange',()=>{
  if(dialog.open)dialog.close();
  if(powerDialog.open)cancelPower();
  render(true);
});
systemTheme.addEventListener?.('change',()=>{if(data)applyPrefs();});
reduce.addEventListener?.('change',()=>{
  if(!data)return;
  applyPrefs();
  if(reduce.matches&&powerDialog.open)powerDialog.close();
  if(page()[0]==='ajustes')render();
});
channel?.addEventListener('message',event=>{
  if(event.data?.revision>data?.revision)refreshProfile();
});
window.addEventListener('storage',event=>{if(event.key===localKey)refreshProfile();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshProfile();});
try {
  database=await openLocalProfile();
  data=await localSnapshot(database);
  render();
} catch(error) {
  main.innerHTML=header('Armazenamento indisponível','Abra este arquivo em um navegador com armazenamento local habilitado para acessar a biblioteca.')+
    '<p class="notice">'+e(error?.message||'Não foi possível abrir o banco local.')+'</p>';
}
