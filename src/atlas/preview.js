const previewAtlas = typeof ATLAS_PREVIEW!=='undefined'&&ATLAS_PREVIEW;

function testAttemptTime(profile,time=Date.now(),omit=null) {
  const today=Saga.today(profile.atlas,time);
  const sameDay=Atlas.day(time)===today;
  const civilNoon=today*86400000+15*3600000;
  return profile.attempts.reduce((latest,attempt)=>
    attempt!==omit&&attempt.atlasDay===today?Math.max(latest,attempt.at+1):latest,sameDay?time:civilNoon);
}

function demoDecks(profile) {
  const demo=JSON.parse($('example-data').textContent);
  const testVale={...demo,deckId:'atlas-demo-vale',title:'Contabilidade Pública · amostra',subject:'Contabilidade Pública'};
  const words=['casa','livro','rua','janela','relógio','papel','lago','rio','cidade','praça','porta','árvore'];
  const portuguese={format:demo.format,schemaVersion:1,revision:1,deckId:'atlas-demo-portugues',
    title:'Português · amostra',subject:'Português · amostra',source:'Simulação isolada do Preview',
    cards:words.map((word,i)=>({id:'demo-'+i,topic:'Classes de palavras',module:'Morfologia',kind:'Identificação',
      prompt:'A palavra “'+word+'”, sozinha, que classe representa neste exemplo?',options:['Substantivo','Verbo'],
      correct:0,answer:'Substantivo. A palavra dá nome a algo.',source:'Simulação do Atlas'}))};
  for(const deck of [testVale,portuguese])applyDeck(profile,validateDeck(deck));
}
function testTaxDeck() {
  const prompts=[
    'Em um exercício de Direito Tributário, a ficha associa a obrigação ao evento previsto em lei que a faz nascer. Qual é o nome desse evento?',
    'Imagine um quadro de estudo de Direito Tributário com três linhas. A primeira registra o pagamento, a segunda registra uma suspensão e a última registra o parcelamento. Depois de reler todas as linhas do quadro e comparar suas finalidades, marque a alternativa que repete a palavra escrita na primeira linha do quadro sem acrescentar nenhuma classificação jurídica.',
    ...Array.from({length:10},(_,i)=>'No cartão '+(i+3)+' da amostra de Direito Tributário, qual opção repete o termo em destaque: crédito tributário?')
  ];
  return {format:'rota-flashcards.deck',schemaVersion:1,revision:1,deckId:'atlas-demo-tributario',
    title:'Direito Tributário · laboratório',subject:'Direito Tributário',source:'Material sintético para testar o Atlas',
    cards:prompts.map((prompt,i)=>{
      const options=i===0?['Fato gerador','Isenção','Parcelamento','Imunidade']:
        i===1?['Pagamento','Suspensão','Parcelamento','Compensação']:
        ['Crédito tributário','Taxa judiciária','Imposto de renda','Receita patrimonial'];
      return {id:'q-'+i,kind:'Associação',module:'Amostra de teste',topic:'Obrigação e crédito tributário',
        prompt,options,correct:0,answer:'Gabarito da amostra de teste: '+options[0]+'.',source:'Material sintético'};
    })};
}
function fillTestMastery(profile,key,percentage) {
  const target=Saga.territories(profile).find(t=>t.key===key);
  Atlas.check(target,'Selecione um território de teste.');
  const day=Saga.today(profile.atlas);
  const unique=new Map();
  for(const item of target.items){
    const {rewardKey,edition}=Atlas.identity(item.card);
    const cardKey=item.deckId+'/'+item.card.id;
    profile.atlas.memory[cardKey]={edition,good:0,due:day,stage:1,satisfied:false,
      needed:item.card.correct===null?3:2,lastDay:day,difficulty:1};
    if(!unique.has(rewardKey))unique.set(rewardKey,cardKey);
  }
  for(const cardKey of [...unique.values()].slice(0,Math.ceil(unique.size*percentage/100))){
    const mem=profile.atlas.memory[cardKey];
    Object.assign(mem,{good:mem.needed,satisfied:true,stage:3});
  }
}
function atlasTestPanel() {
  if(!previewAtlas)return atlasMap();
  const available=Saga.territories(data);
  const optionsList=available.map(t=>[t.key,t.name]);
  if(!testProfile)return atlasShell('<section class="ax-screen saga-screen"><header class="saga-head"><p class="ax-caption">PREVIEW</p>'+
    '<h1>Painel de teste</h1><p>Use uma cópia temporária do perfil com dois baralhos de amostra. Ao sair, todos os dados de teste são descartados.</p></header>'+
    atlasButton('test-start','Iniciar simulação','','ax-main')+'</section>','Painel de teste','atlas','atlas');
  return atlasShell('<section class="ax-screen saga-screen"><header class="saga-head"><p class="ax-caption">SIMULAÇÃO ATIVA</p>'+
    '<h1>Painel de teste</h1><p>Dia simulado '+e(new Date(Saga.today(data.atlas)*86400000).toISOString().slice(0,10))+
    '. Os dados reais ficam separados.</p></header><div class="saga-test-grid">'+
    atlasButton('test-day','Avançar 1 dia','','ax-sub')+atlasButton('test-villain','Criar vilão','','ax-sub')+
    atlasButton('test-ki','Encher o Ki','','ax-sub')+atlasButton('test-fusion','Liberar fusões','','ax-sub')+
    atlasButton('test-layout','Treino com 4 alternativas','','ax-sub')+atlasButton('test-arena','Arena com Blindado','','ax-sub')+
    atlasButton('test-territory','Criar território','','ax-sub')+atlasButton('test-enemy','Derrubar inimigo','','ax-sub')+atlasButton('test-seals','Ganhar 5 selos','','ax-sub')+'</div>'+
    '<div class="saga-form"><label>Território<select class="field" id="test-territory">'+options(optionsList,'vale')+
    '</select></label><label>Domínio<select class="field" id="test-mastery"><option value="0">0%</option><option value="60">60%</option>'+
    '<option value="100">100%</option></select></label>'+atlasButton('test-mastery','Definir domínio do território','','ax-main')+'</div>'+
    atlasButton('test-clear','Zerar dados de teste e sair','','ax-sub')+'</section>','Painel de teste','atlas','atlas');
}
async function atlasTestAction(key) {
  if(!previewAtlas)return;
  if(key==='test-start'){
    if(!testProfile){
      const snapshot=structuredClone(data);
      demoDecks(snapshot);
      testProfile=true;
      data=snapshot;
    }
    render();
    return;
  }
  if(!testProfile)return;
  if(key==='test-clear'){
    data=await localSnapshot(database);
    testProfile=false;
    nextTestBurst=null;
    go('atlas');
    return;
  }
  const territory=$('test-territory')?.value;
  const percentage=Number($('test-mastery')?.value);
  const session=await mutate(d=>{
    if(key==='test-day'){
      d.atlas.dayMax=Saga.today(d.atlas)+1;
      d.atlas.pendingClock=0;
    } else if(key==='test-villain'){
      const deck=d.decks.find(row=>row.deck.deckId==='atlas-demo-vale').deck;
      const card=deck.cards.find(item=>item.correct!==null);
      const day=Saga.today(d.atlas);
      for(let i=0;i<3;i++){
        const id=crypto.randomUUID();
        d.attempts.push({id,deckId:deck.deckId,cardId:card.id,topic:card.topic,module:card.module,
          at:testAttemptTime(d),atlasDay:day,sessionId:id,outcome:'miss',recalled:null,difficulty:3,xp:0});
      }
    } else if(key==='test-territory'){
      applyDeck(d,validateDeck(testTaxDeck()));
    } else if(key==='test-arena'){
      const deck=testTaxDeck();
      applyDeck(d,validateDeck(deck));
      Atlas.equip(d.atlas,'rota',0);
      const id=beginMixed(d,deck.cards.map(card=>({deckId:deck.deckId,card})),{type:'train'});
      d.active.mode='game';d.active.atlasOrigin=true;
      const combat=Combat.start(d,d.active,{mode:'duel'});
      combat.enemy='blindado';combat.objective='Mantenha uma sequência para romper a proteção';
      return id;
    } else if(key==='test-layout'){
      const deck=testTaxDeck();
      applyDeck(d,validateDeck(deck));
      return beginMixed(d,deck.cards.map(card=>({deckId:deck.deckId,card})),{type:'train'});
    } else if(key==='test-seals'){
      let date=Saga.today(d.atlas);
      for(let granted=0;granted<5;date++)if(Atlas.grant(d.atlas,'day:'+date,Date.now(),1))granted++;
      Atlas.settleChests(d.atlas);
    } else if(key==='test-enemy'){
      if(!d.active){
        const deck=d.decks.find(row=>row.deck.deckId==='atlas-demo-vale').deck;
        const cards=deck.cards.slice(0,5);
        beginMixed(d,cards.map(card=>({deckId:deck.deckId,card})),{type:'train'});
      }
      d.active.testDamage=Saga.fight(d,d.active).max;
      return d.active.id;
    } else if(key==='test-ki'){
      const deck=d.decks.find(row=>row.deck.deckId==='atlas-demo-vale').deck;
      const cards=deck.cards.filter(card=>card.correct!==null).slice(0,5);
      const id=beginMixed(d,cards.map(card=>({deckId:deck.deckId,card})),{type:'train'});
      d.active.streak=3;
      d.active.best=3;
      return id;
    } else if(key==='test-mastery'&&[0,60,100].includes(percentage)){
      fillTestMastery(d,territory,percentage);
      Saga.unlockFusions(d);
      if(Saga.finishExam(d))return 'exam-victory';
    } else if(key==='test-fusion'){
      d.atlas.validDays=Math.max(18,d.atlas.validDays);
      fillTestMastery(d,'vale',100);
      fillTestMastery(d,'subject:portugues · amostra',100);
      Saga.unlockFusions(d);
    }
    return null;
  });
  if(session==='exam-victory')go('vitoria-prova');
  else if(session){
    if(key==='test-ki')nextTestBurst=session;
    go('atlas/estudo');
  }else if(key==='test-villain')go('procurados');
  else if(key==='test-fusion')go('fusoes');
  else if(key==='test-seals')go('personagens/rota');
  else if(key==='test-territory')go(atlasMapRoute('subject:direito tributario'));
  else {render();notify(key==='test-day'?'Avançou um dia no teste.':'Domínio simulado atualizado.');}
}
