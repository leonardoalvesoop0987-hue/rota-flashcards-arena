async function rpgAction(key,value){
  switch(key){
    case 'quick-topic': return rpgAction('topic',$('rpg-quick-topic').value);
    case 'quick-travel': {
      const [deckId,module,topic]=JSON.parse($('rpg-quick-topic').value);
      await mutate(d=>Economy.travel(d,deckId,{module,topic}));render();return;
    }
    case 'topic': {
      const [deckId,module,topic,kind]=JSON.parse(value);
      return startSagaSession(d=>{
        const row=d.decks.find(r=>r.deck.deckId===deckId&&!r.archived);
        const cards=(row?.deck.cards??[]).filter(c=>c.module===module&&c.topic===topic);
        const today=Atlas.currentDay(d.atlas);
        return cards.filter(c=>kind!=='due'||Atlas.memoryFor(d.atlas,deckId,c)?.due<=today).map(card=>({deckId,card}));
      },{type:'review',combatMode:'review'});
    }
    case 'map-world': {
      await mutate(d=>{const exams=Exams.state(d.atlas);if(value!=='geral'&&(!exams.byId[value]||exams.byId[value].archived))throw Error('Concurso indisponível.');exams.activeId=value==='geral'?null:value;});render();return;
    }
    case 'rival-start':
      return startSagaSession(d=>[...(Learning.rival(d).find(r=>r.id===value)?.items.values()??[])],{type:'hunt',combatMode:'rematch'});
    case 'start-study': {
      const preset=$('rpg-preset').value,limit=Number($('rpg-limit').value);
      return startSagaSession(d=>Learning.queue(d,{preset,limit}),{type:'review',combatMode:'review'});
    }
    case 'start-combat': {
      const mode=$('rpg-mode').value,scope=$('rpg-combat-scope').value;
      return startSagaSession(d=>{
        const pool=Combat.pool(d,mode,scope);
        if(!pool.length)throw Error('Nenhum cartão elegível para esta modalidade.');
        return pool;
      },{type:mode,combatMode:mode,scope});
    }
    case 'pause':
      await mutate(d=>{if(!d.active)throw Error('Sessão indisponível.');Combat.pause(d.active);});render();return;
    case 'swap':
      await mutate(d=>Combat.swap(d,d.active,value));render();return;
    case 'action':
      await mutate(d=>{if(!d.active)throw Error('Sessão indisponível.');if(value.startsWith('item:'))Combat.chooseItem(d,d.active,value.slice(5));else Combat.choose(d.active,value);});
      render();return;
    case 'buy': case 'upgrade': {
      const id=crypto.randomUUID(),buy=key==='buy';
      openDialog(buy?'Confirmar compra?':'Confirmar melhoria?','<p>'+e(value)+'</p>','Confirmar',async()=>{
        await mutate(d=>buy?Economy.buy(d.atlas,value,id):Economy.upgrade(d.atlas,value,id));
        render();notify(buy?'Compra registrada.':'Melhoria registrada.');
      });return;
    }
    case 'equip':
      await mutate(d=>Economy.equip(d.atlas,value));render();return;
    case 'offline': {
      if(!('serviceWorker' in navigator))throw Error('O cache offline exige HTTPS.');
      const registration=await navigator.serviceWorker.ready;
      const [action,pack]=value.split(':');
      const send=op=>new Promise((resolve,reject)=>{
        const channel=new MessageChannel();
        channel.port1.onmessage=event=>{
          const m=event.data;
          if(m.error){channel.port1.close();reject(Error(m.error));}
          else if(m.done){channel.port1.close();resolve(m);}
          else notify('Download '+m.current+'/'+m.total);
        };
        registration.active.postMessage({action:op,pack},[channel.port2]);
      });
      if(action==='download-pack'){
        const info=await send('pack-info');
          const storage=await navigator.storage?.estimate?.().catch(()=>null);
          openDialog('Baixar universo offline','<p>'+Math.ceil(info.bytes/1048576)+' MB · '+info.cached+'/'+info.total+' arquivos em cache.</p>'+
            (storage?.quota?'<p class="fine">Espaço estimado disponível · '+Math.floor((storage.quota-storage.usage)/1048576)+' MB.</p>':'')+
            '<p>Feche a janela de progresso para cancelar. Os arquivos válidos ficam disponíveis para retomada.</p>',
            info.cached?'Retomar download':'Baixar',()=>{setTimeout(()=>actionEvent(()=>downloadWorldPack(registration,pack)),0);});return;
      }
      await send(action);notify('Cache atualizado.');return;
    }
    case 'base-upgrade':
      await mutate(d=>Economy.upgradeBase(d.atlas));render();return;
    case 'vehicle':
      await mutate(d=>Economy.vehicle(d.atlas,Number(value)));render();return;
    case 'travel':
      await mutate(d=>Economy.travel(d,value));go('rpg-campaign');render();return;
    case 'prestige':
      openDialog('Confirmar prestígio','<p>Seu progresso e sua coleção serão preservados.</p>','Confirmar',async()=>{
        await mutate(d=>Economy.prestige(d));render();notify('Prestígio registrado.');
      });return;
    case 'mark': {
      const [deckId,cardId]=JSON.parse(value);
      const card=data.decks.find(r=>r.deck.deckId===deckId)?.deck.cards.find(c=>c.id===cardId);
      if(!card)throw Error('Cartão indisponível.');
      openDialog('Dimensão de estudo','<p>'+e(card.prompt)+'</p><label>Dimensão<select class="field" id="rpg-dimension">'+
        options([['','Automática'],...Learning.dimensions.map((k,i)=>[k,['Reconhecimento','Recordação','Diferenciação','Aplicação'][i]])],data.atlas.rpg?.learning?.tags?.[deckId+'/'+cardId]??'')+'</select></label>',
        'Salvar',async()=>{await mutate(d=>Learning.mark(d.atlas,deckId,cardId,$('rpg-dimension').value));render();});return;
    }
    case 'contract':
      return startSagaSession(d=>Campaign.contract(d,Number(value)),{type:'review',combatMode:'review'});
    case 'event-accept':
      await mutate(d=>Campaign.accept(d,value));render();return;
    case 'claim':
      await mutate(d=>Campaign.claim(d,value));render();notify('Recompensa recebida.');return;
    case 'team-save': {
      const ally=$('rpg-ally').value;
      await mutate(d=>{
        const hero=Atlas.actor(d.atlas);
        if(ally&&(!Atlas.owns(d.atlas,ally)||Worlds.hero(d.atlas,ally).id===Worlds.hero(d.atlas,hero).id))throw Error('Escolha outro avatar.');
        const r=Worlds.ensure(d.atlas);r.team??={affinity:0};r.team.ally=ally||null;
      });render();return;
    }
    case 'syllabus-suggest': {
      const ids=[...dialog.querySelectorAll('[name="rpg-exam-deck"]:checked')].map(x=>x.value);
      $('rpg-syllabus').value=JSON.stringify(Exams.suggest(data,ids),null,2);return;
    }
    case 'exam-select': case 'exam-archive': {
      await mutate(d=>{
        const state=Exams.state(d.atlas),exam=state.byId[value];if(!exam)throw Error('Concurso indisponível.');
        if(key==='exam-select'){if(exam.archived)throw Error('Concurso arquivado.');state.activeId=value;}
        else {exam.archived=!exam.archived;if(exam.archived&&state.activeId===value)state.activeId=Object.values(state.byId).find(x=>!x.archived)?.id??null;}
      });render();return;
    }
    case 'exam-edit': {
      const exam=data.atlas.rpg?.exams?.byId[value],rows=kept().map(row=>{
        const id=row.deck.deckId;return '<div class="row"><label><input type="checkbox" name="rpg-exam-deck" value="'+e(id)+'"'+(exam?.deckIds.includes(id)?' checked':'')+'> '+e(title(row))+'</label>'+
          '<input class="field rpg-weight" type="number" min="1" max="100" value="'+(exam?.weights[id]??1)+'" data-weight="'+e(id)+'" aria-label="Peso de '+e(title(row))+'"></div>';
      }).join('');
      openDialog(exam?'Editar concurso':'Cadastrar concurso','<div class="stack"><label>Nome<input class="field" id="rpg-exam-name" maxlength="120" value="'+e(exam?.name??'')+'"></label>'+
        '<label>Data<input class="field" type="date" id="rpg-exam-date" value="'+e(exam?.date??'')+'"></label>'+
        '<label>Banca<input class="field" id="rpg-exam-board" value="'+e(exam?.board??'')+'"></label>'+
        '<label>Cargo<input class="field" id="rpg-exam-position" value="'+e(exam?.position??'')+'"></label>'+
        '<fieldset><legend>Pontuação por peso</legend><label>Modelo<select class="field" id="rpg-exam-template"><option value="custom">Personalizado</option>'+options([['basic','Sem desconto'],['penalized','Erro desconta 1'],['partial','Erro desconta 0,5']],'')+'</select></label>'+
        [['hit','Acerto'],['miss','Erro'],['blank','Em branco'],['cut','Nota de corte'],['minutes','Tempo em minutos']].map(([k,label])=>
          '<label>'+label+'<input class="field" type="number" step="any" id="rpg-score-'+k+'" value="'+e((exam?.scoring??Exams.scoring({},exam?.penalty??0))[k]??'')+'"></label>').join('')+
        '</fieldset><fieldset><legend>Baralhos e pesos</legend>'+rows+'</fieldset>'+
        '<fieldset><legend>Edital por tópico</legend><p>Informe JSON ou CSV com disciplina, módulo, tópico, peso e baralho (ID). Tópicos sem material podem ficar sem baralho.</p>'+
        '<input type="file" id="rpg-syllabus-file" accept=".json,.csv">'+btn('rpg-syllabus-suggest','Sugerir pelos baralhos',{ghost:true})+
        '<textarea class="field" id="rpg-syllabus" rows="6" aria-label="Edital em JSON ou CSV">'+e(Array.isArray(exam?.syllabus)?JSON.stringify(exam.syllabus,null,2):'')+'</textarea></fieldset></div>','Salvar',async()=>{
        const ids=[...dialog.querySelectorAll('[name="rpg-exam-deck"]:checked')].map(x=>x.value);
        const weights=Object.fromEntries([...dialog.querySelectorAll('[data-weight]')].map(x=>[x.dataset.weight,Number(x.value)]));
        await mutate(d=>Exams.save(d.atlas,d,{id:exam?.id,name:$('rpg-exam-name').value,date:$('rpg-exam-date').value,
          board:$('rpg-exam-board').value,position:$('rpg-exam-position').value,
          scoring:Object.fromEntries(['hit','miss','blank','cut','minutes'].map(k=>[k,$('rpg-score-'+k).value===''?null:Number($('rpg-score-'+k).value)])),deckIds:ids,weights,
          ...($('rpg-syllabus').value.trim()?{syllabus:Exams.parseSyllabus($('rpg-syllabus').value)}:{})}));
        render();
      });return;
    }
    case 'exam-answer': case 'exam-back': {
      const expected=JSON.stringify(data.active?.examBlind);
      await mutate(d=>{
        if(JSON.stringify(d.active?.examBlind)!==expected)throw Error('O simulado mudou em outra aba.');
        if(key==='exam-back')Exams.back(d.active);
        else Exams.answer(d.active,value==='null'?null:Number(value));
      });render();return;
    }
    case 'exam-submit': {
      const expected=JSON.stringify(data.active?.examBlind);
      const id=await mutate(d=>{
        if(JSON.stringify(d.active?.examBlind)!==expected)throw Error('O simulado mudou em outra aba.');
        return Exams.submit(d);
      });
      go('resultado/'+id);return;
    }
    case 'exam-boss': {
      const exam=data.atlas.rpg?.exams?.byId[value];if(!exam||exam.archived)throw Error('Concurso indisponível.');
      return startSagaSession(d=>{
        const q=Exams.questions(d,exam,24);
        if(q.length<6)throw Error('O desafio exige pelo menos seis questões objetivas.');
        return q;
      },{type:'exam-boss',combatMode:'exam',examId:exam.id});
    }
    case 'exam-start': {
      const exam=data.atlas.rpg?.exams?.byId[value];if(!exam)throw Error('Concurso indisponível.');
      return startSagaSession(d=>Exams.questions(d,exam),{type:'exam',combatMode:'exam',examId:exam.id,penalty:exam.penalty??0,blind:true});
    }
  }
}
async function rpgPreference(field){
  const id=field.id,value=field.value;
  if(id==='rpg-exam-template'){
    const rules=Exams.templates[value];if(rules)for(const [k,v] of Object.entries(rules))$('rpg-score-'+k).value=v??'';
    return;
  }
  await mutate(d=>{
    if(id==='rpg-exam-template')return;
    if(id==='rpg-universe')Worlds.select(d.atlas,{universeId:value});
    else if(id==='rpg-experience')Worlds.select(d.atlas,{experience:value});
    else if(id==='rpg-goal')Worlds.select(d.atlas,{goalCards:Number(value)});
    else if(id==='rpg-career')Worlds.select(d.atlas,{career:{id:value,label:value==='outras'?'Outra carreira':''}});
    else if(id==='rpg-career-label')Worlds.select(d.atlas,{career:{id:'outras',label:value}});
    else if(id.startsWith('rpg-variant-'))Worlds.select(d.atlas,{variant:{id:id.slice(12),value}});
  });
  render();focusNode($(id));
}
async function downloadWorldPack(registration,pack){
  const channel=new MessageChannel();let finished=false;
  openDialog('Download do universo','<p id="pack-progress" role="status">Preparando download…</p>'+
    '<progress id="pack-meter" max="1" value="0"></progress>',null,null);
  const cancel=()=>{if(!finished)channel.port1.postMessage({action:'cancel'});};
  dialog.addEventListener('close',cancel,{once:true});
  await new Promise((resolve,reject)=>{
    channel.port1.onmessage=event=>{
      const m=event.data;
      if(m.error||m.done){finished=true;channel.port1.close();m.error?reject(Error(m.error)):resolve(m);return;}
      if($('pack-progress'))$('pack-progress').textContent='Baixando '+m.current+' de '+m.total+' arquivos.';
      if($('pack-meter')){$('pack-meter').max=m.total;$('pack-meter').value=m.current;}
    };
    registration.active.postMessage({action:'download-pack',pack},[channel.port2]);
  }).then(result=>{
    if(dialog.open)dialog.close();
    notify(result.cancelled?'Download pausado. Os arquivos válidos foram mantidos.':'Universo disponível offline.');
  },error=>{if(dialog.open)dialog.close();throw error;});
}
