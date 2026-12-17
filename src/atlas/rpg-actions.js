async function rpgAction(key,value){
  switch(key){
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
    case 'exam-edit': {
      const exam=data.atlas.rpg?.exams?.byId[value],rows=kept().map(row=>{
        const id=row.deck.deckId;return '<div class="row"><label><input type="checkbox" name="rpg-exam-deck" value="'+e(id)+'"'+(exam?.deckIds.includes(id)?' checked':'')+'> '+e(title(row))+'</label>'+
          '<input class="field rpg-weight" type="number" min="1" max="100" value="'+(exam?.weights[id]??1)+'" data-weight="'+e(id)+'" aria-label="Peso de '+e(title(row))+'"></div>';
      }).join('');
      openDialog(exam?'Editar concurso':'Cadastrar concurso','<div class="stack"><label>Nome<input class="field" id="rpg-exam-name" maxlength="120" value="'+e(exam?.name??'')+'"></label>'+
        '<label>Data<input class="field" type="date" id="rpg-exam-date" value="'+e(exam?.date??'')+'"></label>'+
        '<label>Banca<input class="field" id="rpg-exam-board" value="'+e(exam?.board??'')+'"></label><fieldset><legend>Baralhos e pesos</legend>'+rows+'</fieldset></div>','Salvar',async()=>{
        const ids=[...dialog.querySelectorAll('[name="rpg-exam-deck"]:checked')].map(x=>x.value);
        const weights=Object.fromEntries([...dialog.querySelectorAll('[data-weight]')].map(x=>[x.dataset.weight,Number(x.value)]));
        await mutate(d=>Exams.save(d.atlas,d,{id:exam?.id,name:$('rpg-exam-name').value,date:$('rpg-exam-date').value,
          board:$('rpg-exam-board').value,deckIds:ids,weights}));
        render();
      });return;
    }
    case 'exam-start': {
      const exam=data.atlas.rpg?.exams?.byId[value];if(!exam)throw Error('Concurso indisponível.');
      return startSagaSession(d=>{
        const pool=d.decks.filter(r=>!r.archived&&exam.deckIds.includes(r.deck.deckId)).flatMap(r=>r.deck.cards.map(card=>({deckId:r.deck.deckId,card})));
        return pool.filter(i=>i.card.correct!==null).slice(0,50);
      },{type:'exam',combatMode:'exam',examId:exam.id,penalty:0});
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
