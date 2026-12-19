function openDialog(name,content,confirmLabel,run,download) {
  modalAction=run;
  modalDownload=download;
  $('dialog-content').innerHTML='<div class="dialog-body"><h2 id="dialog-title">'+e(name)+'</h2>'+content+
    '<div class="actions">'+(download?btn('modal-download','Baixar backup atual'):'')+btn('modal-cancel',run?'Cancelar':'Fechar')+
    (run?btn('modal-confirm',confirmLabel,{primary:true}):'')+'</div>'+(run?'<p class="dialog-loading" role="status" aria-live="polite" hidden>Processando, aguarde…</p>':'')+'</div>';
  if(!dialog.open)dialog.showModal();
}
function download(file,json) {
  const blob=new Blob([file.endsWith('.backup.json')?JSON.stringify(json):JSON.stringify(json,null,2)+'\n'],{type:'application/json'});
  const url=URL.createObjectURL(blob), a=document.createElement('a');
  a.href=url; a.download=file;
  document.body.append(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function downloadBackup() {
  if(testProfile)throw new Error('Saia da simulação para exportar o progresso real.');
  download('rota-flashcards.backup.json',await makeAtlasBackup(data));
}
async function importDeck(raw,origin='') {
  const deck=validateDeck(raw);
  const old=entry(deck.deckId);
  const delta=compareDeck(old?.deck,deck);
  const message='<p><strong>'+e(deck.title)+'</strong> · '+e(countText(deck.cards.length))+' · revisão '+deck.revision+'</p>';
  if(delta.kind==='same')return openDialog('Baralho já importado',message+'<p>Abra o baralho salvo para estudar.</p>','Abrir baralho',()=>go('baralho/'+deck.deckId));
  if(delta.kind==='conflict')return openDialog('Conflito de revisão',message+'<p class="muted">A revisão local é '+old.deck.revision+'. Use uma revisão mais recente com o mesmo ID para atualizar.</p>');
  const summary=delta.kind==='update'?'<p class="muted">'+delta.added+' adicionados · '+delta.changed+' alterados · '+delta.removed+' removidos. O histórico fica associado aos IDs existentes.</p>':'';
  openDialog(delta.kind==='update'?'Atualizar baralho':'Importar baralho',message+summary,delta.kind==='update'?'Aplicar atualização':'Importar',async()=>{
    await mutate(d=>applyDeck(d,deck));
    go('baralho/'+deck.deckId);
    notify('Baralho salvo.');
  });
}
async function restoreBackup(raw) {
  if(testProfile)throw new Error('Saia da simulação para restaurar um backup.');
  const replacement=await readAtlasBackup(raw);
  const expected=data.revision;
  const decision=restoreEconomyChoice(data,replacement);
  const balances=a=>a?.rpg?.economy?.balances??{gold:0,fragments:0,medals:0};
  const describe=a=>{const b=balances(a),s=a?.rpg?.economy;return b.gold+' créditos · '+b.fragments+' fragmentos · '+b.medals+
    ' medalhas · '+Object.keys(s?.inventory??{}).length+' itens · '+Object.keys(s?.receipts??{}).length+' recibos';};
  const choice=decision==='choose'?'<fieldset><legend>Escolha o estado econômico completo</legend>'+
    '<label><input type="radio" name="restore-economy" value="local"> Perfil atual · '+e(describe(data.atlas))+'</label>'+
    '<label><input type="radio" name="restore-economy" value="incoming"> Backup · '+e(describe(replacement.atlas))+'</label>'+
    '<p class="fine">A origem ou a relação entre os estados não pôde ser confirmada. Você pode baixar o perfil atual antes de continuar.</p></fieldset>':
    '<p>Economia preservada: '+e(describe(decision==='local'?data.atlas:replacement.atlas))+'.</p>';
  openDialog('Restaurar backup','<p>'+replacement.decks.length+' baralhos · '+replacement.attempts.length+' avaliações · '+replacement.sessions.length+
    ' sessões concluídas.</p><p>'+replacement.atlas.validDays+' dias válidos no Atlas · '+replacement.atlas.xp+' XP Atlas'+
    (replacement.atlas.legacyUnknown?' · '+replacement.atlas.legacyUnknown+' avaliações antigas sem edição verificável':'')+
    '.</p>'+choice+'<p class="muted">A restauração substitui os dados acadêmicos atuais neste endereço.</p>','Restaurar',async()=>{
    const selected=decision==='choose'?dialog.querySelector('[name="restore-economy"]:checked')?.value:decision;
    if(!selected)throw Error('Escolha qual estado econômico deseja preservar.');
    await mutate(d=>{
      if(d.revision!==expected)throw new Error('Os dados mudaram desde a prévia. Abra o backup novamente.');
      const adopt=emptyStudyProfile(d);
      replacement.atlas=mergeAtlasRewards(d.atlas,replacement.atlas,selected);
      Object.assign(d,replacement);
      if(adopt){d.backupLineage=replacement.backupLineage;d._adoptBackupLineage=true;}
    });
    filters={period:'30',deck:'',module:''};
    go('inicio');
    notify('Backup restaurado.');
  },downloadBackup);
}
async function readFile(file,kind) {
  if(!file)return;
  if(kind!=='backup')return readJsonBatch([file]);
  let value;
  try{value=JSON.parse(await file.text());}catch{throw new Error('Arquivo ilegível. Selecione um JSON válido.');}
  if(kind==='backup') return restoreBackup(value);
  if(value?.format===BACKUP)throw new Error('Este arquivo é um backup. Abra Ajustes e dados → Restaurar backup.');
  const origin=atlasImportOrigin;
  atlasImportOrigin='';
  return importDeck(value,origin);
}
async function startStudy(deckId,details={}) {
  if(data.activities?.activeId){catalogConflict();return;}
  const row=entry(deckId);
  if(!row || row.archived)throw new Error('Escolha um baralho ativo.');
  const prior=sessionSnapshot(data.active);
  const inAtlas=page()[2];
  const start=async()=>{
    await mutate(d=>{
      if(d.activities?.activeId)throw Error('Há uma atividade em andamento em outra aba.');
      if(sessionSnapshot(d.active)!==prior)throw new Error('A sessão mudou em outra aba. Abra este treino novamente.');
      const experience=Worlds.preferences(d.atlas).experience;
      const id=begin(d,deckId,{...details,mode:experience==='full'?'game':'normal',mix:d.prefs.shuffle===true});
      d.active.atlasOrigin=inAtlas;
      if(inAtlas&&experience==='full')Combat.start(d,d.active,{mode:'duel'});
      return id;
    });
    go('estudo');
  };
  if(!prior)return start();
  openDialog('Substituir sessão?', '<p><strong>'+e(title(row))+'</strong>'+(details.module?' · '+e(details.module):'')+'</p>'+
    '<p class="notice">Este treino substituirá a sessão em andamento. Suas avaliações já gravadas ficam no histórico.</p>',
    'Iniciar treino',start);
}
function flashInGallery(i) {
  if(!data.prefs.motion)return;
  const body=document.querySelector('.forms-grid .fox[data-form="'+i+'"] .pose-'+i+' .motion-body');
  body?.animate?.([{transform:'scale(.85)',opacity:.48},{transform:'scale(1.12)',opacity:1},{transform:'scale(1)'}],
    {duration:590,easing:'ease-out'});
}
function sessionSnapshot(s) {
  return s ? JSON.stringify([s.id,s.pos,s.mode,s.pending,s.sure??false]) : null;
}

async function studyAction(key,value) {
  const s=data.active;
  const [view,,inAtlas]=page();
  if(!s||studyWriting||powerDialog.open||view!=='estudo')return;
  const studyRoute=location.hash;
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
      if(location.hash!==studyRoute)return;
      render();
      const outcome=data.active.pending.outcome;
      if(s.mode==='game'){
        animateAnswer(outcome);
        if(outcome==='hit'||outcome==='miss')play(outcome);
        if(inAtlas)atlasFightEffect(outcome);
      }
      focusNode($('feedback-title'));
    }else if(key==='recall'){
      await work(d=>recall(d,s.id,s.pos,value==='true'));
      if(location.hash!==studyRoute)return;
      render();
      focusNode(main.querySelector('[aria-pressed="true"][data-act="recall"]'));
      if(s.mode==='game'){
        const remembered=data.active.pending.recalled;
        animateRecall(remembered);
        if(inAtlas)atlasFightEffect(remembered?'hit':'miss');
      }
    }else if(key==='toggle-risk'){
      if(!inAtlas||s.pending||s.order[s.pos].correct===null)return;
      await work(d=>{d.active.sure=!d.active.sure;});
      if(location.hash!==studyRoute)return;
      render();
      focusNode(main.querySelector('[data-act="toggle-risk"]'));
    }else if(key==='toggle-mode'){
      await work(d=>{d.active.mode=s.mode==='game'?'normal':'game';});
      if(location.hash!==studyRoute)return;
      render();
      focusNode(main.querySelector('.arena-menu summary'));
    }else {
      const reward=await work(d=>{
        const card=s.order[s.pos],wasSeen=s.studyContext?StudyPlan.wasSeen(d,card):true;
        const previousReceipts=new Set(Object.keys(d.atlas.rpg?.economy?.receipts??{}));
        const combat=d.active.combat?Combat.resolve(d,d.active,Number(value)):null;
        const base=grade(d,s.id,s.pos,Number(value));
        const beforeLevel=Atlas.levelFor(d.atlas);
        const validDays=d.atlas.validDays;
        const claimed=new Set(Object.keys(d.atlas.claimed));
        const attempt=d.attempts.at(-1);
        if(testProfile){
          attempt.atlasDay=Saga.today(d.atlas,attempt.at);
          attempt.at=testAttemptTime(d,attempt.at,attempt);
        }
        const receipt=Atlas.apply(d.atlas,d,attempt,s.order[s.pos]);
        Learning.record(d.atlas,attempt,s.order[s.pos],d);
        const target=base.done?d.sessions.at(-1):d.active;
        if(!wasSeen&&target.studyContext){
          const key=Atlas.identity(card).rewardKey;
          if(!target.studyContext.added.includes(key))target.studyContext.added.push(key);
        }
        Economy.rewards(d.atlas,attempt,receipt,s.order[s.pos]);
        StudyPlan.settle(d,attempt.at);
        const earned=Object.entries(d.atlas.rpg?.economy?.receipts??{})
          .filter(([id])=>!previousReceipts.has(id)).map(([id,r])=>({id,...r}));
        if(earned.length){
          const target=base.done?d.sessions.at(-1):d.active;
          (target.studyRewards??=[]).push(...earned);
        }
        const finished=d.sessions.at(-1);
        if(base.done&&finished.combat)Combat.finish(d,finished);
        if(base.done&&s.examId){
          if(finished.type==='exam-boss')Exams.finishBoss(d,finished.examId,finished);
          else Exams.record(d,finished.examId,finished);
        }
        if(Saga.finishExam(d))d.atlas.exam.victorySession=base.id;
        Saga.unlockFusions(d);
        return {...base,combat,atlas:receipt,atlasLevel:Atlas.levelFor(d.atlas)>beforeLevel,
          dayValidated:d.atlas.validDays>validDays,
          achievements:Atlas.catalog.filter(([id])=>!claimed.has(id)&&d.atlas.claimed[id]).map(([,name])=>name),
          chests:Object.keys(d.atlas.claimed).filter(id=>id.startsWith('cosmetic:')&&!claimed.has(id))
            .map(id=>Atlas.cosmetic(Number(id.slice(9))).name)};
      });
      if(location.hash!==studyRoute)return;
      if(inAtlas&&reward.combat){
        atlasFightEffect(reward.combat.hit?'hit':'miss');
        if(motionOK()&&reward.combat.hit&&reward.combat.action==='special')atlasSpecial();
      }
      const after=sessionSnapshot(data.active);
      const advance=()=>{
        if(location.hash!==studyRoute||after!==sessionSnapshot(data.active))return;
        if(reward.done)go(inAtlas&&!s.studyFlow?'episodio/'+reward.id:'resultado/'+reward.id);
        else {
          render();
          focusNode($('question'));
          if(s.mode==='game')animateAdvance(inAtlas?Math.max(0,reward.atlas.xp):reward.xp);
        }
        const earned=inAtlas?reward.atlas.xp:reward.xp;
        if(earned)announce((earned>0?'Mais ':'Menos ')+Math.abs(earned)+' XP.');
        if(reward.form!==null&&!motionOK())announce(forms[reward.form].name+' conquistada. '+reward.xp+' XP.');
      };
      if(reward.form!==null&&s.mode==='game'&&motionOK()&&!inAtlas){
        showPower(reward.form,{earned:true,previous,onClose:advance});
      }else {
        advance();
        const moments=[];
        if(reward.dayValidated)moments.push('Dia validado · '+Atlas.heroGoal(data.atlas));
        if(reward.atlas.form!==null)moments.push(Atlas.character(reward.atlas.actor).names[reward.atlas.form]+' conquistada.');
        if(reward.achievements.length)moments.push('Conquista · '+reward.achievements.join(', '));
        if(reward.chests.length)moments.push('Baú aberto · '+reward.chests.join(', '));
        if(inAtlas&&moments.length)atlasMoment(moments.join(' · '));
        else if(reward.atlasLevel)notify('Atlas · Nível '+Atlas.levelFor(data.atlas));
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
  if(key.startsWith('catalog-'))return catalogAction(key.slice(8),value);
  if(key.startsWith('editor-'))return editorAction(key.slice(7),value);
  if(key.startsWith('city-'))return cityAction(key.slice(5),value);
  if(key.startsWith('act-'))return activityAction(key.slice(4),value);
  if(key.startsWith('rpg-'))return rpgAction(key.slice(4),value);
  if(key.startsWith('atlas-'))return atlasAction(key.slice(6),value);
  switch(key) {
    case 'power-close': powerDialog.close();break;
    case 'preview-power': showPower(Number(value));break;
    case 'import': atlasImportOrigin=''; $('deck-file').click();break;
    case 'restore': $('backup-file').click();break;
    case 'backup': await downloadBackup();break;
    case 'modal-download': await modalDownload?.();break;
    case 'modal-cancel': dialog.close();break;
    case 'modal-confirm': {
      const button=dialog.querySelector('[data-act="modal-confirm"]');
      if(!modalAction||button.disabled)return;
      const label=button.textContent, status=dialog.querySelector('.dialog-loading');
      const cancel=dialog.querySelector('[data-act="modal-cancel"]');
      button.disabled=true;
      if(cancel)cancel.disabled=true;
      button.textContent=label==='Iniciar treino'?'Iniciando treino…':'Aguarde…';
      button.setAttribute('aria-busy','true');
      if(status)status.hidden=false;
      try {await modalAction(); if(dialog.open)dialog.close();}
      finally {
        button.disabled=false;button.textContent=label;button.removeAttribute('aria-busy');
        if(cancel)cancel.disabled=false;
        if(status)status.hidden=true;
      }
      break;
    }
    case 'example': {
      await importDeck(JSON.parse($('example-data').textContent));
      break;
    }
    case 'show-active': case 'show-archived': archived=key==='show-archived';render();break;
    case 'start': await startStudy(value);break;
    case 'review': await startStudy(value,{type:'review'});break;
    case 'mission': await startStudy(value,{type:'mission'});break;
    case 'module': {const [id,module]=JSON.parse(value);await startStudy(id,{module});break;}
    case 'topic': {
      const [id,topic]=JSON.parse(value);
      const set=new Set(selectedRows().filter(row=>row.deckId===id&&row.topic===topic).map(row=>row.cardId));
      const current=entry(id).deck.cards.filter(c=>c.topic===topic);
      const matching=current.filter(c=>set.has(c.id));
      await startStudy(id,{cardIds:(matching.length?matching:current).map(c=>c.id)});
      break;
    }
    case 'fight-review': {
      const session=data.sessions.find(s=>s.id===value);
      if(session)await startSagaSession(d=>sagaStudyItems(d,Saga.fight(d,session).errors),{type:'review'});
      break;
    }
    case 'result-review': {
      const session=data.sessions.find(s=>s.id===value);
      const here=new Set(data.attempts.filter(r=>r.sessionId===value).map(r=>r.deckId+'/'+r.cardId));
      const pending=session?.studyFlow?[...new Map(data.attempts.filter(r=>r.sessionId===value&&
        (r.outcome==='miss'||r.outcome==='skip'||r.recalled===false)).map(r=>[r.deckId+'/'+r.cardId,r])).values()]:
        reviewQueue(data).filter(r=>here.has(r.deckId+'/'+r.cardId));
      if(!pending.length){notify('Esses cartões já saíram da fila de revisão.');render();break;}
      if(page()[2]){
        const recovery=StudyPlan.recovery(data,pending,session?.studyContext);
        if(!recovery.items.length){notify('O material foi arquivado ou mudou de edição. Abra a biblioteca para revisar a versão atual.');break;}
        if(recovery.unavailable.length)notify('Parte do material mudou ou foi arquivada. Os cartões disponíveis serão revisados.');
        await startSagaSession(d=>StudyPlan.recovery(d,pending,session?.studyContext).items,
          {type:'review',automatic:!!session?.studyFlow,studyOrigin:session?.studyContext?.origin});
      }else await startStudy(session.deckId,{type:'review',cardIds:pending.map(r=>r.cardId)});
      break;
    }
    case 'repeat': {
      const session=data.sessions.find(s=>s.id===value);
      const attempts=data.attempts.filter(r=>r.sessionId===value);
      if(page()[2])await startSagaSession(d=>sagaStudyItems(d,attempts),{type:session.type,fusion:session.fusion});
      else await startStudy(session.deckId,{type:session.type,module:session.module,cardIds:attempts.map(r=>r.cardId)});
      break;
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
      if(!row.archived&&[data.active?.deckId,...(data.active?.sources??[])].includes(value))throw new Error('Conclua ou troque a sessão em andamento antes de arquivar este baralho.');
      await mutate(d=>{
        const target=d.decks.find(r=>r.deck.deckId===value);
        if(!target.archived&&[d.active?.deckId,...(d.active?.sources??[])].includes(value))throw new Error('Este baralho possui uma sessão em andamento.');
        target.archived=!target.archived;
      });
      render();notify(row.archived?'Baralho reativado.':'Baralho arquivado.');break;
    }
    case 'choose': case 'recall': case 'grade': case 'toggle-mode': case 'toggle-risk':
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
    else if(['preview-power','choose','grade','modal-confirm','atlas-boss-answer','atlas-form-preview','atlas-chest'].includes(action))primeSound();
    actionEvent(()=>handle(action,button.dataset.value));
  }
});
document.addEventListener('change',event=>{
  const field=event.target;
  if(['rpg-experience','rpg-goal','rpg-career','rpg-career-label','rpg-exam-template'].includes(field.id))actionEvent(()=>rpgPreference(field));
  if(field.id==='atlas-territory-select')go(atlasMapRoute(field.value));
  if(field.id==='rpg-shop-filter')for(const item of document.querySelectorAll('#rpg-shop-grid [data-rarity]'))item.hidden=!!field.value&&item.dataset.rarity!==field.value;
  if(field.id==='rpg-map-world')actionEvent(()=>rpgAction('map-world',field.value));
  if(field.id==='rpg-map-deck'){campaignDeckFilter=field.value;render();focusNode($(field.id));}
  if(field.id==='rpg-syllabus-file'&&field.files[0]){
    const file=field.files[0];actionEvent(async()=>{
      const rows=Exams.parseSyllabus(await file.text());$('rpg-syllabus').value=JSON.stringify(rows,null,2);
    });
  }
  if(field.id==='deck-file'||field.id==='backup-file'){
    const files=[...field.files];field.value='';
    actionEvent(()=>field.id==='backup-file'?readFile(files[0],'backup'):readJsonBatch(files));
  }
  if(field.id.startsWith('stats-')){
    const filter=field.id.slice(6);filters[filter]=field.value;
    if(filter==='deck')filters.module='';
    render();focusNode($(field.id));
  }
  if(field.id==='volume')actionEvent(async()=>{
    await mutate(d=>{d.prefs.volume=Number(field.value);});
    if(master&&audio)master.gain.setTargetAtTime(audioEnabledVolume(),audio.currentTime,.04);
  });
  if(field.id==='pref-shuffle')actionEvent(async()=>{
    await mutate(d=>{d.prefs.shuffle=field.value==='shuffle';});
  });
  if(field.id==='pref-theme')actionEvent(async()=>{
    await mutate(d=>{d.prefs.theme=field.value;});
    render();focusNode($(field.id));
  });
});
document.addEventListener('input',event=>{
  if(event.target.id==='search'){query=event.target.value;applySearch();}
  if(event.target.id==='volume'&&$('volume-label'))$('volume-label').textContent=event.target.value+'%';
});
for(const type of ['dragover','dragleave','drop'])main.addEventListener(type,event=>{
  const drop=event.target.closest('#drop,#batch-drop');
  if(type==='drop' && event.dataTransfer?.files?.length)event.preventDefault();
  if(!drop)return;
  event.preventDefault();drop.dataset.over=type==='dragover';
  if(type==='drop')actionEvent(()=>readJsonBatch([...event.dataTransfer.files]));
});
document.addEventListener('keydown',event=>{
  if(dialog.open||powerDialog.open||page()[0]!=='estudo'||!data?.active||event.repeat||event.ctrlKey||event.metaKey||event.altKey)return;
  if(event.target.closest('input,select,textarea'))return;
  const s=data.active;
  if(event.key===' '&&event.target.closest('button,a,summary'))return;
  let shortcut=null;
  if(event.key===' '&&!s.pending)shortcut=main.querySelector('[data-key="Espaço"]');
  if(s.pending?.outcome==='recall'&&/^[lp]$/i.test(event.key))
    shortcut=main.querySelector('[data-key="'+event.key.toUpperCase()+'"]');
  if(shortcut){event.preventDefault();primeSound();shortcut.click();return;}
  if(s.pending&&/^[1-5]$/.test(event.key)){
    event.preventDefault();
    if(s.pending.outcome==='recall'&&s.pending.recalled===null){focusNode(main.querySelector('[data-act="recall"]'));return;}
    primeSound();
    actionEvent(()=>handle('grade',Number(event.key)-1));
  }else if(!s.pending&&/^[1-5]$/.test(event.key)){
    const i=s.options[s.pos][Number(event.key)-1];
    if(i!==undefined){event.preventDefault();primeSound();actionEvent(()=>handle('choose',i));}
  }
});
dialog.addEventListener('close',()=>{if(!dialog.open)modalAction=modalDownload=null;});
window.addEventListener('hashchange',()=>{
  if(page()[0]!=='editar-material')materialEdit=null;
  if(dialog.open)dialog.close();
  if(powerDialog.open)cancelPower();
  render(true);
});
systemTheme.addEventListener?.('change',()=>{if(data)applyPrefs();});
systemMotion.addEventListener?.('change',()=>{if(data)applyPrefs();});

channel?.addEventListener('message',event=>{
  if(event.data?.revision>data?.revision)refreshProfile();
});
window.addEventListener('storage',event=>{if(event.key===localKey)refreshProfile();});
document.addEventListener('visibilitychange',()=>{if(data)applyPrefs();if(!document.hidden)refreshProfile();});
try {
  database=await openLocalProfile();
  if(database.type==='choice')database=await choosePortableProfile(database);
  data=await localSnapshot(database);
  if(data.atlas?.rotaCreditVersion!==1||data.atlas?.sealVersion!==1||data.atlas?.version!==3||data.atlas?.exam&&data.atlas?.rpg?.examMigration!==1||data.atlas?.rpg?.exams&&data.atlas.rpg.exams.academicVersion!==1||data.atlas?.rpg?.learning?.migrationVersion!==2)await mutate(d=>{
    Worlds.ensure(d.atlas);
    Economy.state(d.atlas);
    Learning.migrate(d.atlas,d);
    Atlas.giveRotaHistory(d.atlas,d);
    Atlas.reconcileSeals(d.atlas);
  });
  render();
} catch(error) {
  main.innerHTML=header('Armazenamento indisponível','Seus dados locais foram preservados.')+
    '<p class="notice">'+e(storageErrorMessage(error))+'</p><button class="button" id="storage-retry">Tentar novamente</button>';
  $('storage-retry').onclick=()=>location.reload();
}
