function sagaStudyItems(profile,attempts) {
  const decks=new Map(profile.decks.filter(r=>!r.archived).map(r=>[r.deck.deckId,new Map(r.deck.cards.map(card=>[card.id,card]))]));
  return attempts.flatMap(({deckId,cardId})=>{
    const card=decks.get(deckId)?.get(cardId);
    return card?[{deckId,card}]:[];
  });
}
function showFusionIntro(id) {
  const fusion=Saga.fusion(id);
  if(!fusion)return;
  announce('Fusão '+fusion.name);
  if(!motionOK())return;
  $('power-content').innerHTML='<div class="ax-power" data-phase="arrive">'+atlasImg(id,'ax-power-image',fusion.name)+
    '<div class="ax-power-copy"><p class="ax-caption">FUSÃO</p><h2 id="power-title">'+e(fusion.name)+'</h2>'+
    btn('power-close','Pular cena',{primary:true})+'</div></div>';
  powerFlow={onClose:()=>focusNode($('question'))};
  powerDialog.showModal();
  play('power-2');
  powerEnd=setTimeout(()=>powerDialog.close(),2600);
}
function startSagaSession(pick,details) {
  if(data.activities?.activeId){catalogConflict();return;}
  const prior=sessionSnapshot(data.active);
  const start=async()=>{
    const id=await mutate(d=>{
      if(d.activities?.activeId)throw Error('Há uma atividade em andamento em outra aba.');
      Atlas.check(sessionSnapshot(d.active)===prior,'A sessão mudou em outra aba.');
      const id=beginMixed(d,pick(d),details);
      d.active.atlasOrigin=true;
      d.active.studyContext=StudyPlan.context(d,d.active,details.studyOrigin??{kind:'mixed'},details.studyVisited??[]);
      if(details.automatic)d.active.studyFlow=true;
      d.active.mode=Worlds.preferences(d.atlas).experience==='full'?'game':'normal';
      if(details.examId)d.active.examId=details.examId;
      if(details.penalty!==undefined)d.active.penalty=details.penalty;
      if(details.blind){d.active.examBlind={answers:[],ready:false};d.active.mode='normal';}
      if(d.active.mode==='game'&&!details.automatic){Combat.start(d,d.active,{mode:details.combatMode??'duo'});d.active.combat.scope=details.scope??'geral';}
      if(details.fusion)Saga.unlockFusions(d);
      return id;
    });
    if(details.fusion)nextFusionIntro=id;
    go('atlas/estudo');
  };
  if(!prior)return start();
  openDialog('Substituir sessão?','<p>As respostas gravadas ficam no histórico.</p>','Iniciar treino',start);
}
function showAtlasPower(form,{previous=0,earned=false,onClose=null}={}) {
  const motion=motionOK();
  const current=motion?previous:form;
  const content=$('power-content');
  powerFlow={onClose};
  content.innerHTML='<div class="ax-power" data-phase="'+(motion?'charge':'arrive')+'"><div class="ax-power-halo"></div>'+
    '<div class="ax-power-ring"></div>'+rotaImg(current,'ax-power-image','Rota')+
    '<div class="ax-power-copy"><p class="ax-caption">'+(earned?'FORMA CONQUISTADA':'PRÉVIA DA TRANSFORMAÇÃO')+
    '</p><h2 id="power-title">'+e(Atlas.formNames[form])+'</h2>'+btn('power-close',motion?'Pular cena':'Continuar',{primary:true})+'</div></div>';
  if(!powerDialog.open)powerDialog.showModal();
  play('power-'+form);
  if(!motion)return;
  powerTimer=setTimeout(()=>{
    if(!powerDialog.open)return;
    const stage=content.firstElementChild;
    stage.querySelector('img').src=atlasAsset('rota-'+(form+1));
    stage.dataset.phase='arrive';
  },1050);
  powerEnd=setTimeout(()=>powerDialog.close(),2400);
}
function atlasFanfare(message,tone='finish'){
  notify(message);
  play(tone);
  const target=main.querySelector('.ax-vault, .ax-boss-copy, .ax-next')??main;
  runMotion(target,[{transform:'scale(.97)',opacity:.8},{transform:'scale(1.015)',opacity:1},{transform:'scale(1)'}],
    {duration:420,easing:'ease-out'});
}
async function atlasAction(key,value) {
  if(key.startsWith('test-'))return atlasTestAction(key);
  const run=ValeBoss.live(data.atlas);
  switch(key){
    case 'offline-pack': return prepareAtlasOffline(value);
    case 'fusion-start': case 'fusion-simple': {
      const keys=[$('fusion-territory-a').value,$('fusion-territory-b').value];
      return startSagaSession(d=>Saga.fusionCards(d,value,keys,key==='fusion-simple'),{type:'fusion',fusion:value,combatMode:'duo'});
    }
    case 'exam-edit': {
      const exam=data.atlas.exam;
      const territories=Saga.territories(data);
      if(!territories.length){
        openDialog('Cadastre um baralho','<p>Importe primeiro os cartões da sua prova.</p>'+link('baralhos','Abrir biblioteca',true));
        return;
      }
      const fields=territories.map(t=>'<label class="saga-check"><input type="checkbox" name="saga-territory" value="'+e(t.key)+
        '"'+(exam?.territories.includes(t.key)?' checked':'')+'><span>'+e(t.name)+'</span></label>').join('');
      openDialog('Cadastrar prova','<div class="saga-form"><label>Nome da prova<input class="field" id="exam-name" maxlength="120" value="'+
        e(exam?.name??'')+'"></label><label>Data da prova<input class="field" type="date" id="exam-date" value="'+e(exam?.date??'')+'"></label>'+
        '<fieldset><legend>Territórios</legend>'+fields+'</fieldset></div>','Salvar prova',async()=>{
        const next={name:$('exam-name').value,date:$('exam-date').value,
          territories:[...dialog.querySelectorAll('input[name="saga-territory"]:checked')].map(input=>input.value)};
        const won=await mutate(d=>{Saga.saveExam(d,next);return Saga.finishExam(d);});
        go(won?'vitoria-prova':'chefao');
      });
      return;
    }
    case 'review-risk': return startSagaSession(d=>[...(Saga.riskyTopics(d).find(item=>item.key===value)?.items.values()??[])],{type:'review'});
    case 'hunt': return startSagaSession(d=>Saga.wanted(d).filter(v=>!value||Atlas.territoryKey(d.decks.find(r=>r.deck.deckId===v.deckId))===value),{type:'hunt'});
    case 'example':
      await importDeck(JSON.parse($('example-data').textContent), 'territorio/vale-decks');
      return;
    case 'import':
      atlasImportOrigin=value||'territorio/vale-decks';
      $('deck-file').click();
      return;
    case 'study':
      return startStudy(value);
    case 'review': {
      const ids=Atlas.territory(data.atlas,data,Date.now(),Atlas.territoryKey(entry(value))).due.filter(x=>x.deckId===value).map(x=>x.card.id);
      Atlas.check(ids.length,'A fila está em dia.');
      return startStudy(value,{type:'review',cardIds:ids});
    }
    case 'clock':
      await mutate(d=>{
        if(d.atlas.pendingClock>d.atlas.dayMax)d.atlas.dayMax=d.atlas.pendingClock;
        d.atlas.pendingClock=0;
      });
      render();notify('Data do Atlas atualizada.');
      return;
    case 'boss-start': {
      const id=await mutate(d=>ValeBoss.beginRun(d.atlas,d,value||'vale'));
      go('desafio/'+id);
      return;
    }
    case 'boss-reveal': {
      await mutate(d=>ValeBoss.reveal(d.atlas,run.id,run.cursor));render();return;
    }
    case 'boss-answer': {
      if(!run || run.responses[run.cursor])return;
      const choice=value==='null'?null:value==='true'||value==='false'?value==='true':Number(value);
      const receipt=await mutate(d=>ValeBoss.respond(d.atlas,d,run.id,run.cursor,choice));
      render();
      const response=ValeBoss.live(data.atlas).responses[run.cursor];
      play(response.outcome==='hit'?'hit':'miss');
      if(receipt.form!==null)announce('Nova forma conquistada.');
      focusNode(main.querySelector('.ax-feedback strong')?.closest('.ax-feedback')??main);
      return;
    }
    case 'boss-next': {
      if(!run)return;
      const state=await mutate(d=>{
        const result=ValeBoss.step(d.atlas,d,run.id,run.cursor);
        if(result==='won')Economy.credit(d.atlas,'guardian:'+(run.territory??'vale'),{gold:50,medals:1},'Guardião vencido');
        return result;
      });
      if(state==='in-progress'){render();focusNode($('ax-prompt'));}
      else {go('episodio/'+run.id);if(state==='won')setTimeout(()=>atlasFanfare('Desafio concluído'),0);}
      return;
    }
    case 'boss-abandon':
      if(!run)return;
      openDialog('Abandonar desafio?','<p>O guardião guarda o placar. Se preferir, volte ao mapa para pausar.</p>','Abandonar',async()=>{
        await mutate(d=>ValeBoss.step(d.atlas,d,run.id,run.cursor,true));
        go(atlasTerritoryRoute(run.territory??'vale'));
      });
      return;
    case 'boss-review': {
      const past=data.atlas.runs[value];
      if(!past)return;
      const pool=past.responses.filter(r=>r.outcome!=='hit'&&entry(r.deckId)?.deck.cards.some(c=>c.id===r.cardId));
      const deckId=pool.find(r=>!entry(r.deckId)?.archived)?.deckId;
      if(!deckId){notify('Nenhum cartão ativo disponível para revisão.');return;}
      return startStudy(deckId,{type:'review',cardIds:pool.filter(r=>r.deckId===deckId).map(r=>r.cardId)});
    }
    case 'equip-cosmetic': {
      const [type,index]=value.split(':');
      await mutate(d=>Atlas.equipCosmetic(d.atlas,type,Number(index)));
      render();
      return;
    }
    case 'equip-hero': {
      const [id,form]=value.split(':');
      await mutate(d=>Atlas.equip(d.atlas,id,Number(form)));
      render();
      return;
    }
    case 'form-preview':
      showAtlasPower(Number(value),{previous:Atlas.settingsForm(data.atlas)});
      return;
    case 'chest':
      await mutate(d=>{
        const reward=d.atlas.claimed['chest:'+(value||'vale')];
        Atlas.check(reward,'Baú ainda bloqueado.');
        reward.opened??=Date.now();
      });
      render();atlasFanfare(value&&value!=='vale'?'Brasão do território conquistado.':'Moldura de Bronze conquistada.','power-1');
      return;
  }
}

for(const type of ['pointerover','focusin']){
  main.addEventListener(type,event=>{
    const landmark=event.target.closest('.ax-landmark[data-detail-title]');
    const context=main.querySelector('.ax-context');
    if(!landmark||!context)return;
    context.querySelector('h2').textContent=landmark.dataset.detailTitle;
    context.querySelector('p').textContent=landmark.dataset.detailNote;
  });
}
