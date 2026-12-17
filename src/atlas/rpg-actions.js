async function rpgAction(key,value){
  switch(key){
    case 'topic': {
      const [deckId,module,topic,kind]=JSON.parse(value);
      return startSagaSession(d=>{
        const row=d.decks.find(r=>r.deck.deckId===deckId&&!r.archived);
        const cards=(row?.deck.cards??[]).filter(c=>c.module===module&&c.topic===topic);
        const mem=d.atlas.rpg?.learning?.byCard??{},today=Atlas.currentDay(d.atlas);
        return cards.filter(c=>kind!=='due'||mem[deckId+'/'+c.id]?.due<=today).map(card=>({deckId,card}));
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
      const mode=$('rpg-mode').value,limit={duel:8,campaign:30,survival:50,tower:100,rematch:12,duo:20,tournament:30}[mode]??8;
      return startSagaSession(d=>{
        let pool=Learning.queue(d,{limit});
        if(mode==='rematch')pool=pool.filter(i=>i.bucket==='weak'||i.bucket==='due');
        if(!pool.length)throw Error('Nenhum cartão elegível para esta modalidade.');
        return pool;
      },{type:mode,combatMode:mode});
    }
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
      const registration=await navigator.serviceWorker.ready,channel=new MessageChannel();
      const [action,pack]=value.split(':');
      channel.port1.onmessage=event=>{
        const m=event.data;
        if(m.error)notify(m.error);
        else if(m.done)notify('Cache atualizado.');
        else notify('Download '+m.current+'/'+m.total);
      };
      registration.active.postMessage({action,pack},[channel.port2]);return;
    }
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
        '<label>Desconto por erro (em pontos do peso)<input class="field" type="number" min="0" max="5" step="0.1" id="rpg-exam-penalty" value="'+(exam?.penalty??0)+'"></label><fieldset><legend>Baralhos e pesos</legend>'+rows+'</fieldset>'+
        '<fieldset><legend>Edital por tópico</legend><p>Informe JSON ou CSV com disciplina, módulo, tópico, peso e baralho (ID). Tópicos sem material podem ficar sem baralho.</p>'+
        '<input type="file" id="rpg-syllabus-file" accept=".json,.csv">'+btn('rpg-syllabus-suggest','Sugerir pelos baralhos',{ghost:true})+
        '<textarea class="field" id="rpg-syllabus" rows="6" aria-label="Edital em JSON ou CSV">'+e(Array.isArray(exam?.syllabus)?JSON.stringify(exam.syllabus,null,2):'')+'</textarea></fieldset></div>','Salvar',async()=>{
        const ids=[...dialog.querySelectorAll('[name="rpg-exam-deck"]:checked')].map(x=>x.value);
        const weights=Object.fromEntries([...dialog.querySelectorAll('[data-weight]')].map(x=>[x.dataset.weight,Number(x.value)]));
        await mutate(d=>Exams.save(d.atlas,d,{id:exam?.id,name:$('rpg-exam-name').value,date:$('rpg-exam-date').value,
          board:$('rpg-exam-board').value,position:$('rpg-exam-position').value,penalty:Number($('rpg-exam-penalty').value),deckIds:ids,weights,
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
    case 'exam-start': {
      const exam=data.atlas.rpg?.exams?.byId[value];if(!exam)throw Error('Concurso indisponível.');
      return startSagaSession(d=>Exams.questions(d,exam),{type:'exam',combatMode:'exam',examId:exam.id,penalty:exam.penalty??0,blind:true});
    }
  }
}
async function rpgPreference(field){
  const id=field.id,value=field.value;
  await mutate(d=>{
    if(id==='rpg-universe')Worlds.select(d.atlas,{universeId:value});
    else if(id==='rpg-experience')Worlds.select(d.atlas,{experience:value});
    else if(id==='rpg-goal')Worlds.select(d.atlas,{goalCards:Number(value)});
    else if(id==='rpg-career')Worlds.select(d.atlas,{career:{id:value,label:value==='outras'?'Outra carreira':''}});
    else if(id==='rpg-career-label')Worlds.select(d.atlas,{career:{id:'outras',label:value}});
    else if(id.startsWith('rpg-variant-'))Worlds.select(d.atlas,{variant:{id:id.slice(12),value}});
  });
  render();focusNode($(id));
}
