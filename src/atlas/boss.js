const ValeBoss = (() => {
  const id = ()=>crypto.randomUUID?.()??'val-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
  const live = a=>a.activeRun?a.runs[a.activeRun]:null;
  const Q=8, HP=6, HEARTS=3;
  function randomFor(key){
    let value=2166136261;
    for(const char of key)value=Math.imul(value^char.codePointAt(0),16777619);
    if(!value)value=1;
    return max=>{
      value^=value<<13;value^=value>>>17;value^=value<<5;
      return (value>>>0)%max;
    };
  }
  function shuffle(list,random) {
    for(let i=list.length-1;i>0;i--){
      const j=random(i+1);
      [list[i],list[j]]=[list[j],list[i]];
    }
    return list;
  }
  function last(a,key='vale'){
    return Object.values(a.runs).filter(run=>run.status!=='in-progress'&&(run.territory??'vale')===key).at(-1);
  }
  function obstacle(a,data,time=Date.now(),key='vale') {
    const t=Atlas.territory(a,data,time,key);
    const prev=last(a,key);
    if(t.coverage<60)return {reason:'Alcance 60% de cobertura do território.',t};
    const needed=Math.min(8,Math.max(3,t.size));
    if(t.pool.length<needed)return {reason:'Faltam '+(needed-t.pool.length)+' cartões avaliados no território.',t};
    if(!t.open)return {reason:'Alcance 60% de cobertura do território.',t};
    if(!prev || prev.status==='won' || Atlas.currentDay(a,time)>prev.day)return {reason:'',t};
    const errors=prev.responses.filter(r=>r.outcome!=='hit');
    const active=new Map(t.pool.map(r=>[r.rewardKey,r]));
    const pending=errors.filter(r=>active.has(r.rewardKey));
    const need=Math.min(2,pending.length);
    const recovered=pending.filter(r=>data.attempts.some(p=>p.deckId===r.deckId&&p.cardId===r.cardId&&
      p.at>prev.ended&&p.outcome==='hit'&&p.difficulty<=2)).length;
    return {reason:recovered<need?'Recupere '+(need-recovered)+' cartões do desafio ou volte amanhã.':'',pending,t};
  }
  function beginRun(a,data,territory='vale') {
    if(live(a)){
      Atlas.check((live(a).territory??'vale')===territory,'Conclua ou abandone o desafio em andamento.');
      return live(a).id;
    }
    const now=Date.now();
    const {reason,t}=obstacle(a,data,now,territory);
    Atlas.check(!reason,reason);
    const key=id();
    const random=randomFor(key+'|'+territory);
    const bad=new Set(last(a,territory)?.responses.filter(r=>r.outcome!=='hit').map(r=>r.rewardKey)??[]);
    const groups=new Map();
    const today=Atlas.currentDay(a,now);
    const order=(x,y)=>Number(bad.has(y.rewardKey))-Number(bad.has(x.rewardKey))||
      Number(y.mem.due<=today)-Number(x.mem.due<=today)||y.mem.difficulty-x.mem.difficulty||
      (x.deckId+'/'+x.card.id).localeCompare(y.deckId+'/'+y.card.id);
    for(const item of t.pool.sort(order)){
      const module=item.card.module.trim().toLocaleLowerCase('pt-BR');
      if(!groups.has(module))groups.set(module,[]);
      groups.get(module).push(item);
    }
    const chosen=[];
    const count=Math.min(Q,t.pool.length);
    while(chosen.length<count){
      const round=[...groups].filter(([,items])=>items.length).sort((x,y)=>order(x[1][0],y[1][0])||x[0].localeCompare(y[0]));
      for(const [,items] of round){
        chosen.push(items.shift());
        if(chosen.length===count)break;
      }
    }
    const questions=chosen.map(({deckId,card,rewardKey})=>({deckId,card,rewardKey,
      options:shuffle(card.options.map((_,i)=>i),random)}));
    a.runs[key]={version:2,id:key,territory,questions,started:now,day:Atlas.observeClock(a,now),cursor:0,responses:[],
      hearts:HEARTS,hp:Math.ceil(count*.7),maxHp:Math.ceil(count*.7),actor:Atlas.actor(a),status:'in-progress'};
    a.activeRun=key;
    return key;
  }
  function respond(a,data,key,cursor,choice){
    const run=live(a);
    Atlas.check(run?.id===key && run.cursor===cursor && run.responses.length===cursor,'Esta pergunta de chefe já foi registrada.');
    const item=run.questions[cursor];
    const recall=item.card.correct===null;
    Atlas.check(recall?run.revealed===cursor&&typeof choice==='boolean':choice===null||item.options.includes(choice),'Alternativa inválida.');
    const outcome=recall?(choice?'hit':'miss'):choice===null?'skip':choice===item.card.correct?'hit':'miss';
    if(outcome==='hit')run.hp=Math.max(0,run.hp-1);
    else run.hearts--;
    const at=Date.now();
    run.responses.push({choice,outcome,at,cardId:item.card.id,deckId:item.deckId,rewardKey:item.rewardKey});
    const event={id:'boss:'+key+':'+cursor,sessionId:key,deckId:item.deckId,cardId:item.card.id,
      outcome:recall?'recall':outcome,recalled:recall?choice:null,difficulty:0,at};
    const receipt=Atlas.apply(a,data,event,item.card,{boss:true});
    Learning.record(a,event,item.card,data);return receipt;
  }
  function reveal(a,key,cursor){
    const run=live(a);
    Atlas.check(run?.id===key&&run.cursor===cursor&&!run.responses[cursor]&&run.questions[cursor].card.correct===null,'Recordação indisponível.');
    run.revealed=cursor;
  }
  function step(a,data,key,cursor,abandon=false){
    const run=live(a);
    Atlas.check(run?.id===key && run.cursor===cursor,'O desafio mudou em outra aba.');
    if(!abandon)Atlas.check(run.responses.length===cursor+1,'Responda antes de avançar.');
    if(!abandon && run.hearts>0 && cursor+1<run.questions.length){
      run.cursor++;
      delete run.revealed;
      return 'in-progress';
    }
    const at=Date.now();
    run.status=abandon?'abandoned':run.hearts>0&&run.hp===0?'won':'lost';
    run.ended=at;
    run.day=Atlas.observeClock(a,at);
    a.activeRun=null;
    const territory=run.territory??'vale';
    if(run.status==='won')Atlas.grant(a,'boss:'+territory,at,3);
    Atlas.evaluate(a,data,at,territory);
    return run.status;
  }
  return {Q,HP,HEARTS,live,last,obstacle,beginRun,respond,reveal,step};
})();
