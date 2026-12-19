// Contratos e sessões de atividades, independentes dos baralhos.
const Activities=(()=>{
  const types=['simulado','mini_simulado','pratica_intercalada'];
  const coverage={simulado:'all_disciplines',mini_simulado:'subset_disciplines',pratica_intercalada:'single_discipline'};
  const labels={simulado:'Simulado',mini_simulado:'Minissimulado',pratica_intercalada:'Prática intercalada'};
  const norm=v=>String(v).normalize('NFD').replace(/\p{M}/gu,'').trim().toLocaleLowerCase('pt-BR').replace(/\s+/g,' ');
  const text=v=>typeof v==='string'&&!!v.trim();
  const id=v=>typeof v==='string'&&/^[a-z0-9][a-z0-9-]{0,95}$/.test(v)&&!['constructor','prototype','toString'].includes(v);
  const number=v=>typeof v==='number'&&Number.isFinite(v);
  function check(ok,msg){if(!ok)throw Error(msg);}
  function indexed(list,label){
    check(Array.isArray(list)&&list.length<=3000,label+' inválido.');
    const m=new Map();
    for(const x of list){check(x&&id(x.id)&&!m.has(x.id),label+': ID inválido ou repetido.');m.set(x.id,x);}
    return m;
  }
  function depth(v,n=0){
    check(n<=32,'JSON muito profundo.');
    if(v&&typeof v==='object')for(const [k,x] of Object.entries(v)){
      check(!['__proto__','prototype','constructor'].includes(k),'Propriedade inválida no JSON.');
      depth(x,n+1);
    }
  }
  function validate(d){
    depth(d);
    check(d&&d.format==='rota-arena.activity'&&d.schemaVersion===1&&id(d.activityId)&&
      Number.isSafeInteger(d.revision)&&d.revision>0&&text(d.title)&&types.includes(d.activityType)&&
      ['ready','draft'].includes(d.status),'Cabeçalho da atividade inválido.');
    check(d.scope?.coverage===coverage[d.activityType],'Cobertura incompatível com a modalidade.');
    check(['pdf','authored'].includes(d.source?.kind)&&text(d.source?.title),'Origem inválida.');
    const ds=indexed(d.disciplines,'Disciplinas'),topics=new Map();
    check(ds.size,'Informe disciplinas.');
    for(const [key,disc] of ds){
      check(text(disc.name),'Disciplina sem nome.');
      for(const [tid,t] of indexed(disc.topics,'Tópicos')){
        check(!topics.has(tid)&&text(t.name),'Tópico duplicado ou sem nome.');topics.set(tid,key);
      }
    }
    const assets=indexed(d.assets??[],'Imagens'),stimuli=indexed(d.stimuli??[],'Estímulos');
    for(const [key,a] of assets){
      check(['image/png','image/jpeg','image/webp'].includes(a.mimeType)&&text(a.alt)&&typeof a.dataBase64==='string'&&
        a.dataBase64.length<=11184812&&/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(a.dataBase64),'Imagem inválida: '+key);
      let b;try{b=atob(a.dataBase64.slice(0,32));}catch{throw Error('Imagem inválida: '+key);}
      check(a.mimeType==='image/png'&&b.startsWith('\x89PNG\r\n\x1a\n')||
        a.mimeType==='image/jpeg'&&b.startsWith('\xff\xd8\xff')||
        a.mimeType==='image/webp'&&b.startsWith('RIFF')&&b.slice(8,12)==='WEBP','MIME da imagem inválido.');
      activityImageSize(a.mimeType,a.dataBase64);
    }
    const refs=(obj,field,map)=>check(obj[field]===undefined||Array.isArray(obj[field])&&obj[field].every(x=>map.has(x)),'Referência inválida: '+field);
    for(const st of stimuli.values()){
      const t=st.table;
      if(t!==undefined)check(t&&Array.isArray(t.headers)&&t.headers.length&&t.headers.every(text)&&Array.isArray(t.rows)&&
        t.rows.length&&t.rows.every(r=>Array.isArray(r)&&r.length===t.headers.length&&r.every(x=>typeof x==='string')),'Tabela inválida.');
      check(['text','table','figure','mixed'].includes(st.kind)&&(text(st.text)||st.assetRefs?.length||t),'Estímulo inválido.');
      refs(st,'assetRefs',assets);
    }
    const qs=indexed(d.questions,'Questões'),used=new Set(),primary=new Set();let scored=0;
    check(qs.size,'Atividade sem questões.');
    for(const [key,q] of qs){
      check(text(q.originalNumber)&&text(q.prompt)&&ds.has(q.disciplineId)&&Array.isArray(q.topicIds)&&q.topicIds.length&&
        new Set(q.topicIds).size===q.topicIds.length&&q.topicIds.every(t=>topics.get(t)===q.disciplineId),'Questão ou tópico inválido: '+key);
      check(q.groupId===undefined||id(q.groupId),'Grupo inválido.');
      check(q.dependsOn===undefined||Array.isArray(q.dependsOn)&&new Set(q.dependsOn).size===q.dependsOn.length&&
        q.dependsOn.every(other=>other!==key&&qs.has(other)),'Dependência inválida: '+key);
      check(!/<\s*script\b|javascript\s*:|<[^>]+\bon\w+\s*=/i.test(q.prompt)&&
        q.options?.every(o=>!/<\s*script\b|javascript\s*:|<[^>]+\bon\w+\s*=/i.test(o.text)),'Conteúdo executável não permitido.');
      check(!['difficulty','level','banca'].some(k=>Object.hasOwn(q,k)),'Dificuldade e banca não pertencem à questão.');
      used.add(q.disciplineId);primary.add(q.topicIds[0]);refs(q,'stimulusIds',stimuli);refs(q,'assetRefs',assets);
      check(Array.isArray(q.options)&&q.options.every(o=>o&&text(o.text))&&new Set(q.options.map(o=>o.text)).size===q.options.length,'Alternativas inválidas: '+key);
      const keys=q.options.map(o=>o.key);
      const exact=expected=>keys.length===expected.length&&keys.every((key,i)=>key===expected[i]);
      check(q.type==='multiple_choice'&&(exact(['A','B','C','D'])||exact(['A','B','C','D','E']))||q.type==='true_false'&&exact(['C','E'])&&
        q.options[0].text==='Certo'&&q.options[1].text==='Errado','Formato de alternativas inválido: '+key);
      check(q.voided===undefined||typeof q.voided==='boolean','Anulação inválida.');
      if(q.voided)check(q.answerKey===null&&q.source,'Anulação exige origem.');
      else {check(q.options.some(o=>o.key===q.answerKey)||d.status==='draft'&&q.answerKey===null,'Gabarito inválido: '+key);if(q.answerKey!==null)scored++;}
      if(q.explanation!==undefined)check(text(q.explanation)&&['source','authored','user'].includes(q.explanationOrigin),'Comentário sem origem.');
    }
    if(d.status==='ready')check(scored>0&&used.size===ds.size,'Atividade pronta exige questões válidas em todas as disciplinas.');
    else check(Array.isArray(d.reviewIssues)&&d.reviewIssues.length&&d.reviewIssues.every(i=>text(i.code)&&text(i.message)),'Rascunho exige pendências.');
    if(d.activityType==='pratica_intercalada')check(ds.size===1&&primary.size>=2,'PI exige uma disciplina e dois tópicos.');
    if(d.activityType==='mini_simulado')check(ds.size>=2,'Minissimulado exige ao menos duas disciplinas.');
    const expected=d.scope.expectedDisciplineNames;
    if(expected!==undefined){
      check(Array.isArray(expected)&&expected.length&&expected.every(text),'Edital declarado inválido.');
      const full=new Set(expected.map(norm)),actual=new Set([...ds.values()].map(x=>norm(x.name)));
      check([...actual].every(x=>full.has(x)),'Disciplina fora do edital declarado.');
      if(d.activityType==='simulado')check(actual.size===full.size,'Simulado não cobre o edital declarado.');
      if(d.activityType==='mini_simulado')check(actual.size<full.size,'Mini deve ser subconjunto do edital.');
    }
    const r=d.rules??{};
    check(r.minimumPercent==null||number(r.minimumPercent)&&r.minimumPercent>=0&&r.minimumPercent<=100,'Nota mínima inválida.');
    check(r.durationMinutes==null||Number.isSafeInteger(r.durationMinutes)&&r.durationMinutes>0&&r.durationMinutes<=10080,'Duração inválida.');
    for(const [key,def,pos] of [['correctPoints',1,true],['incorrectPoints',0,false],['blankPoints',0,false]]){
      const v=r[key]??def;check(number(v)&&(pos?v>0:v<=0),'Pontuação inválida.');
    }
    check(r.disciplineWeights===undefined||r.disciplineWeights&&typeof r.disciplineWeights==='object'&&
      !Array.isArray(r.disciplineWeights)&&Object.entries(r.disciplineWeights).every(([k,v])=>ds.has(k)&&number(v)&&v>0),'Pesos inválidos.');
    check([...ds.keys()].every(k=>[r.correctPoints??1,r.incorrectPoints??0,r.blankPoints??0]
      .every(p=>Number.isFinite(p*(r.disciplineWeights?.[k]??1))&&Math.abs(p*(r.disciplineWeights?.[k]??1))<=Number.MAX_SAFE_INTEGER/d.questions.length)),
      'A pontuação excede o limite seguro.');
    return d;
  }
  function state(profile){return profile.activities??={version:1,documents:{},sessions:{},activeId:null};}
  function canonical(v){
    if(Array.isArray(v))return '['+v.map(canonical).join(',')+']';
    if(v&&typeof v==='object')return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';
    return JSON.stringify(v);
  }
  function preview(profile,d){
    validate(d);
    const row=profile.activities?.documents?.[d.activityId],old=row?.revisions?.[d.revision];
    if(old)return canonical(old.document)===canonical(d)?'same':'conflict';
    if(row&&d.revision<=row.activeRevision)return 'older';
    return row?'update':'new';
  }
  function importDoc(profile,d){
    const kind=preview(profile,d);
    check(!['conflict','older'].includes(kind),'Conflito de revisão. Corrija o ID ou aumente a revisão.');
    if(kind==='same')return false;
    const s=state(profile),row=s.documents[d.activityId]??={activeRevision:d.revision,archived:false,alias:null,revisions:{}};
    row.revisions[d.revision]={document:structuredClone(d),imported:Date.now()};
    row.activeRevision=d.revision;return true;
  }
  function reviseDraft(profile,activityId,{questionId,answerKey,disciplineId,topicIds,source,resolved=[],ready=false}){
    const row=profile.activities?.documents?.[activityId],old=row?.revisions?.[row.activeRevision]?.document;
    check(old?.status==='draft','Rascunho indisponível.');
    const doc=structuredClone(old),q=doc.questions.find(x=>x.id===questionId);
    check(q&&!q.voided&&text(source),'Informe a questão e a fonte verificada do gabarito.');
    check(q.options.some(o=>o.key===answerKey),'Gabarito inválido.');
    Object.assign(q,{answerKey,disciplineId,topicIds,source});
    doc.reviewIssues=(doc.reviewIssues??[]).filter((_,i)=>!resolved.includes(i));
    doc.revision=old.revision+1;
    if(ready){check(!doc.reviewIssues.length,'Ainda há pendências para revisar.');doc.status='ready';}
    else if(!doc.reviewIssues.length)doc.reviewIssues=[{code:'final-review',message:'Confirme a revisão final antes de iniciar.'}];
    validate(doc);importDoc(profile,doc);return doc.revision;
  }
  const examSubjects=exam=>[...new Set((exam?.syllabus??[]).map(x=>x.subject))];
  function linkExam(profile,activityId,examId,mapping,topicMapping=null){
    const row=profile.activities?.documents?.[activityId],exam=profile.atlas.rpg?.exams?.byId?.[examId];
    check(row&&exam&&!exam.archived,'Edital indisponível.');
    const doc=row.revisions[row.activeRevision].document,subjects=examSubjects(exam),values=Object.values(mapping);
    check(Object.keys(mapping).length===doc.disciplines.length&&doc.disciplines.every(d=>subjects.includes(mapping[d.id]))&&new Set(values).size===values.length,'Associe cada disciplina a um nome distinto do edital.');
    if(doc.activityType==='simulado')check(values.length===subjects.length,'O simulado deve cobrir todas as disciplinas do edital.');
    if(doc.activityType==='mini_simulado')check(values.length<subjects.length,'O mini deve cobrir parte do edital.');
    if(topicMapping)check(Object.keys(topicMapping).every(id=>doc.disciplines.some(d=>d.topics.some(t=>t.id===id))),
      'Tópico de origem inválido.');
    const topics=[];
    for(const disc of doc.disciplines)for(const topic of disc.topics){
      const matches=(exam.syllabus??[]).filter(x=>x.subject===mapping[disc.id]&&
        (topicMapping?x.topicId===topicMapping[topic.id]:norm(x.topic)===norm(topic.name)));
      if(topicMapping?.[topic.id])check(matches.length===1,'Tópico do edital inválido.');
      if(matches.length===1)topics.push({topicId:topic.id,examTopicId:matches[0].topicId??null,
        subject:matches[0].subject,module:matches[0].module,topic:matches[0].topic});
    }
    row.links=(row.links??[]).filter(x=>x.examId!==examId||x.revision!==doc.revision);
    row.links.push({examId,revision:doc.revision,mapping:structuredClone(mapping),topics,verifiedAt:Date.now()});
  }
  function documentFor(profile,s){
    return profile.activities?.documents?.[s.activityId]?.revisions?.[s.revision]?.document;
  }
  function interleave(doc){
    const parent=new Map(doc.questions.map(q=>[q.id,q.id]));
    const root=id=>{let p=id;while(parent.get(p)!==p)p=parent.get(p);return p;};
    const join=(a,b)=>{if(parent.has(b))parent.set(root(a),root(b));};
    const refs=new Map();
    for(const q of doc.questions){
      for(const ref of [q.groupId&&'group:'+q.groupId,...(q.stimulusIds??[]).map(x=>'stimulus:'+x)].filter(Boolean)){
        if(refs.has(ref))join(q.id,refs.get(ref));else refs.set(ref,q.id);
      }
      for(const other of q.dependsOn??[])join(q.id,other);
    }
    const groups=[],byGroup=new Map();
    for(const q of doc.questions){
      const key=root(q.id);let g=byGroup.get(key);
      if(!g){g={topic:q.topicIds[0],ids:[]};byGroup.set(key,g);groups.push(g);}
      g.ids.push(q.id);
    }
    const out=[];let last=null;
    while(groups.length){
      let i=groups.findIndex(g=>g.topic!==last);if(i<0)i=0;
      const g=groups.splice(i,1)[0];out.push(...g.ids);last=g.topic;
    }
    return out;
  }
  function recoveryIds(s){
    return s.order.filter(id=>s.corrections[id]?.outcome!=='void'&&
      (['miss','skip'].includes(s.corrections[id]?.outcome)||s.answers[id]?.flag||s.answers[id]?.difficulty>=3));
  }
  function start(profile,activityId,{interleaved=false,feedback='immediate',blockSize=5,recoveryFrom=null,durationMinutes=undefined,pauseAllowed=false,minimumPercent=undefined,experience=undefined}={}){
    const st=state(profile),row=st.documents[activityId];
    check(row&&!row.archived,'Atividade indisponível.');
    const previous=recoveryFrom?st.sessions[recoveryFrom]:null;
    const doc=row.revisions[previous?.revision??row.activeRevision]?.document;
    check(doc,'Revisão indisponível.');
    check(doc.status==='ready','Rascunhos não podem iniciar.');
    let order=interleaved&&doc.activityType==='pratica_intercalada'?interleave(doc):doc.questions.map(q=>q.id);
    if(recoveryFrom){
      const prev=st.sessions[recoveryFrom];
      check(prev?.status==='completed'&&prev.activityId===activityId&&prev.revision===doc.revision,'Tentativa de origem indisponível.');
      const eligible=new Set(recoveryIds(prev));order=order.filter(id=>eligible.has(id));
      check(order.length,'Sem questões para revisar.');
    }
    if(st.activeId){
      const active=st.sessions[st.activeId];
      if(active?.status==='in_progress'&&active.deadlineAt&&!active.pausedAt&&Date.now()>=active.deadlineAt)submit(profile,active.id);
      else if(active?.status==='in_progress')throw Error('Há uma atividade em andamento. Retome ou encerre a sessão antes de iniciar outra.');
    }
    const id=crypto.randomUUID(),now=Date.now(),minutes=durationMinutes===undefined?doc.rules?.durationMinutes:durationMinutes;
    experience??=Worlds.preferences(profile.atlas).experience;
    check(Worlds.experiences.includes(experience),'Experiência inválida.');
    check(minutes==null||Number.isSafeInteger(minutes)&&minutes>0&&minutes<=10080,'Duração inválida.');
    const s={version:2,experience,id,activityId,revision:doc.revision,type:doc.activityType,status:'in_progress',
      origin:recoveryFrom?'recovery':'full',parentSessionId:recoveryFrom,order, cursor:0,answers:{},corrections:{},
      started:now,deadlineAt:minutes&&doc.activityType!=='pratica_intercalada'&&!recoveryFrom?now+minutes*60000:null,
      feedback:doc.activityType==='pratica_intercalada'&&feedback==='block'?'block':'immediate',blockSize:[2,3,5,10].includes(blockSize)?blockSize:5,
      rules:{...structuredClone(doc.rules??{}),...(minimumPercent===undefined?{}:{minimumPercent})},
      pauseAllowed:!!pauseAllowed,pausedAt:null,pausedMs:0,revisionToken:0,released:0};
    check(s.rules.minimumPercent==null||number(s.rules.minimumPercent)&&s.rules.minimumPercent>=0&&s.rules.minimumPercent<=100,'Nota mínima inválida.');
    if(experience==='full'&&(s.type==='pratica_intercalada'||s.origin==='recovery'))startBattle(profile,s,doc,0);
    st.sessions[id]=s;st.activeId=id;return id;
  }
  function current(profile,id){
    const s=profile.activities?.sessions?.[id];
    check(s&&s.status==='in_progress','Sessão indisponível.');return s;
  }
  function answer(profile,id,qid,{choice=null,difficulty=null,flag=false}={}){
    const s=current(profile,id),doc=documentFor(profile,s),q=doc?.questions.find(x=>x.id===qid);
    check(!s.pausedAt&&(!s.deadlineAt||Date.now()<s.deadlineAt),'Sessão pausada ou tempo encerrado.');
    check(q&&s.order.includes(qid)&&!s.answers[qid]?.confirmed,'Questão indisponível.');
    check(choice===null||q.options.some(o=>o.key===choice),'Alternativa inválida.');
    check(difficulty===null||Number.isInteger(difficulty)&&difficulty>=0&&difficulty<=4,'Dificuldade inválida.');
    s.answers[qid]={choice,difficulty,flag:!!flag,updated:Date.now(),confirmed:false};
    s.revisionToken=(s.revisionToken??0)+1;
  }
  function pause(profile,id){
    const s=current(profile,id),now=Date.now();
    check(s.pauseAllowed&&s.deadlineAt,'Pausa indisponível.');
    if(s.pausedAt){const elapsed=Math.max(0,now-s.pausedAt);s.deadlineAt+=elapsed;s.pausedMs=(s.pausedMs??0)+elapsed;s.pausedAt=null;}
    else {check(now<s.deadlineAt,'Tempo encerrado.');s.pausedAt=now;}
    s.revisionToken=(s.revisionToken??0)+1;
  }
  function navigate(profile,id,index){
    const s=current(profile,id);
    check(Number.isInteger(index)&&index>=0&&index<s.order.length,'Posição inválida.');
    if(s.type==='pratica_intercalada'||s.origin==='recovery')check(index===s.cursor,'Avance pela prática.');
    s.cursor=index;
  }
  function startBattle(profile,s,doc,from){
    const ids=s.order.slice(from).filter(id=>!doc.questions.find(q=>q.id===id)?.voided);
    if(!ids.length){s.battleSession=null;return;}
    const order=ids.map(id=>({id,topic:doc.questions.find(q=>q.id===id).topicIds[0]}));
    const battle={id:s.id+':'+from,order,options:order.map(()=>[]),pos:0,type:s.origin==='recovery'?'review':'practice'};
    Combat.start(profile,battle,{mode:'duel'});s.battleSession=battle;
  }
  function battleTurn(profile,s,doc,q,outcome,difficulty){
    const b=s.battleSession;if(!b)return;
    b.order[b.pos].topic=q.topicIds[0];b.pending={outcome};
    const receipt=Combat.resolve(profile,b,difficulty??5);
    s.battleLast={state:b.combat.state,hp:b.combat.hp,maxHp:b.combat.maxHp,enemyHp:b.combat.enemyHp,enemyMax:b.combat.enemyMax,
      damage:receipt?.damage??0,action:receipt?.action??'basic',questionId:q.id,outcome,combat:structuredClone(b.combat)};
    if(b.combat.state!=='awaitingAnswer'||b.pos===b.order.length-1){
      Combat.finish(profile,b);startBattle(profile,s,doc,s.order.indexOf(q.id)+1);
    }else {b.pos++;delete b.pending;}
  }
  function correct(profile,s,q){
    if(s.corrections[q.id])return;
    const a=s.answers[q.id]??{choice:null,difficulty:null};
    const outcome=q.voided?'void':a.choice===null?'skip':a.choice===q.answerKey?'hit':'miss';
    const weight=s.rules.disciplineWeights?.[q.disciplineId]??1;
    const value=outcome==='void'?0:weight*(outcome==='hit'?(s.rules.correctPoints??1):
      outcome==='miss'?(s.rules.incorrectPoints??0):(s.rules.blankPoints??0));
    s.corrections[q.id]={outcome,points:value};
    if(outcome==='void')return;
    if(s.type==='pratica_intercalada'||s.origin==='recovery')battleTurn(profile,s,documentFor(profile,s),q,outcome,a.difficulty);
    const at=Date.now();
    Learning.recordObjective(profile,s,documentFor(profile,s),q,a,outcome,at);
    Economy.activityReward(profile.atlas,s,q,outcome,at);
  }
  function confirmPI(profile,id){
    const s=current(profile,id),doc=documentFor(profile,s),qid=s.order[s.cursor],a=s.answers[qid];
    check(s.type==='pratica_intercalada'||s.origin==='recovery','Confirmação indisponível.');
    check(a&&!a.confirmed,'Selecione uma resposta ou deixe em branco.');
    a.confirmed=true;a.confirmedAt=Date.now();
    const count=s.order.filter(k=>s.answers[k]?.confirmed).length;
    if(s.feedback==='immediate'||count%(s.blockSize??5)===0||count===s.order.length){
      for(const qid of s.order.slice(s.released,count))correct(profile,s,doc.questions.find(q=>q.id===qid));
      s.released=count;
    }
  }
  function nextPI(profile,id){
    const s=current(profile,id);
    check(s.answers[s.order[s.cursor]]?.confirmed,'Confirme a resposta.');
    if(s.cursor<s.order.length-1)s.cursor++;
    else return submit(profile,id);
  }
  function submit(profile,id){
    const st=state(profile),existing=st.sessions[id];
    if(existing?.status==='completed')return existing.id;
    const s=current(profile,id),doc=documentFor(profile,s);
    check(!s.pausedAt,'Retome a sessão antes de entregar.');
    if(s.type==='pratica_intercalada'||s.origin==='recovery')check(s.order.every(k=>s.answers[k]?.confirmed),'Conclua a prática primeiro.');
    for(const qid of s.order)correct(profile,s,doc.questions.find(q=>q.id===qid));
    const now=Date.now();
    s.status='completed';s.submittedAt=now;
    s.ended=s.deadlineAt&&now>=s.deadlineAt?s.deadlineAt:now;s.released=s.order.length;
    const summary=stats(profile,s);s.summary=summary;
    const answered=s.order.filter(id=>['hit','miss'].includes(s.corrections[id]?.outcome)).map(id=>doc.questions.find(q=>q.id===id));
    Economy.activityComplete(profile.atlas,s,answered,now);
    const earned=StudyPlan.settle(profile,now),receipt=profile.atlas.rpg?.economy?.receipts['activity-complete:'+s.id];
    s.earned=[...(receipt?[{id:'activity-complete:'+s.id,...receipt}]:[]),...earned];
    if(st.activeId===id)st.activeId=null;
    return id;
  }
  function abandon(profile,id){
    const st=state(profile),s=current(profile,id);
    s.status='abandoned';s.ended=Date.now();s.submittedAt=s.ended;s.summary=stats(profile,s);
    if(st.activeId===id)st.activeId=null;
    return id;
  }
  function stats(profile,s){
    const doc=documentFor(profile,s),byId=new Map(doc.questions.map(q=>[q.id,q]));
    const totals={hit:0,miss:0,skip:0,void:0,points:0,max:0,byDiscipline:{},byTopic:{},answered:0};
    for(const id of s.order){
      const c=s.corrections[id],q=byId.get(id);if(!c||!q)continue;
      totals[c.outcome]++;totals.points+=c.points;
      if(c.outcome==='hit'||c.outcome==='miss')totals.answered++;
      const max=c.outcome==='void'?0:(s.rules.correctPoints??1)*(s.rules.disciplineWeights?.[q.disciplineId]??1);
      totals.max+=max;
      for(const [map,keys] of [[totals.byDiscipline,[q.disciplineId]],[totals.byTopic,q.topicIds]])for(const k of keys){
        const x=map[k]??={hit:0,miss:0,skip:0,void:0,points:0};x[c.outcome]++;x.points+=c.points;
      }
    }
    totals.rawPercent=totals.hit+totals.miss+totals.skip?100*totals.hit/(totals.hit+totals.miss+totals.skip):null;
    totals.pointsPercent=totals.max?100*totals.points/totals.max:null;
    totals.durationMs=Math.max(0,(s.ended??Date.now())-s.started-(s.pausedMs??0));
    totals.minimumPercent=s.rules.minimumPercent??null;
    return totals;
  }
  function validateStore(st){
    if(st===undefined)return true;
    const object=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
    const time=v=>Number.isSafeInteger(v)&&v>0&&v<=8640000000000000;
    check(object(st)&&st.version===1&&object(st.documents)&&object(st.sessions),'Dados de atividades inválidos.');
    for(const [key,row] of Object.entries(st.documents)){
      check(row.studyOrder===undefined||Number.isSafeInteger(row.studyOrder)&&row.studyOrder>=0,'Ordem de estudo inválida.');
      check(id(key)&&object(row)&&typeof row.archived==='boolean'&&(row.alias==null||text(row.alias))&&
        object(row.revisions)&&row.revisions[row.activeRevision],'Documento inválido.');
      for(const [rev,v] of Object.entries(row.revisions)){validate(v.document);check(time(v.imported)&&v.document.activityId===key&&
        String(v.document.revision)===rev&&v.document.revision<=row.activeRevision,'Revisão inválida.');}
      if(row.links!==undefined)check(Array.isArray(row.links)&&row.links.every(l=>object(l)&&
        row.revisions[l.revision]&&typeof l.examId==='string'&&object(l.mapping)&&Array.isArray(l.topics)&&time(l.verifiedAt)),
        'Vínculo de edital inválido.');
    }
    for(const [key,s] of Object.entries(st.sessions)){
      const doc=documentFor({activities:st},s),known=new Set(doc?.questions.map(q=>q.id));
      check(s.id===key&&doc&&['in_progress','completed','abandoned'].includes(s.status)&&Array.isArray(s.order)&&s.order.length&&
        new Set(s.order).size===s.order.length&&s.order.every(q=>known.has(q))&&Number.isInteger(s.cursor)&&s.cursor>=0&&s.cursor<s.order.length&&
        object(s.answers)&&object(s.corrections)&&object(s.rules)&&time(s.started)&&
        (s.deadlineAt===null||time(s.deadlineAt)&&s.deadlineAt>=s.started)&&
        (s.status==='in_progress'||time(s.ended)&&s.ended>=s.started)&&
        (s.pausedAt==null||s.pauseAllowed===true&&time(s.pausedAt)),'Sessão de atividade inválida.');
      check(!s.battleSession||Combat.validate(s.battleSession.combat)&&Array.isArray(s.battleSession.order)&&Number.isInteger(s.battleSession.pos)&&s.battleSession.pos>=0&&s.battleSession.pos<s.battleSession.order.length,'Encontro de atividade inválido.');
      check(!s.battleLast?.combat||known.has(s.battleLast.questionId)&&Combat.validate(s.battleLast.combat),'Resultado de encontro inválido.');
      for(const [qid,a] of Object.entries(s.answers)){
        const q=doc.questions.find(x=>x.id===qid);
        check(s.order.includes(qid)&&q&&(a.choice===null||q.options.some(o=>o.key===a.choice))&&
          (a.difficulty===null||Number.isInteger(a.difficulty)&&a.difficulty>=0&&a.difficulty<=4)&&
          typeof a.flag==='boolean'&&typeof a.confirmed==='boolean'&&time(a.updated),'Resposta inválida.');
      }
      for(const [qid,c] of Object.entries(s.corrections)){
        const q=doc.questions.find(x=>x.id===qid),a=s.answers[qid];
        const expected=q?.voided?'void':a?.choice==null?'skip':a.choice===q?.answerKey?'hit':'miss';
        const weight=s.rules.disciplineWeights?.[q?.disciplineId]??1;
        const points=expected==='void'?0:weight*(expected==='hit'?(s.rules.correctPoints??1):
          expected==='miss'?(s.rules.incorrectPoints??0):(s.rules.blankPoints??0));
        check(s.order.includes(qid)&&q&&object(c)&&c.outcome===expected&&c.points===points,'Correção inválida.');
      }
      if(s.status==='completed'){
        if(s.earned!==undefined)check(Array.isArray(s.earned)&&s.earned.every(r=>object(r)&&typeof r.id==='string'&&
          object(r.amount)&&Object.values(r.amount).every(n=>Number.isSafeInteger(n)&&n>=0)&&time(r.at)),
          'Os prêmios da atividade são inválidos.');
        check(s.order.every(q=>s.corrections[q]),'Resultado sem todas as correções.');
        if(s.submittedAt!==undefined)check(time(s.submittedAt)&&s.submittedAt>=s.ended&&
          (!s.deadlineAt||s.ended<=s.deadlineAt),'Horário de entrega inválido.');
        const expected=stats({activities:st},s);
        if(s.summary===undefined&&s.version===undefined){s.summary=expected;s.summaryMigration='legacy-recomputed-v1';}
        else check(object(s.summary)&&Object.keys(expected).every(k=>canonical(s.summary[k])===canonical(expected[k])),
          'Resumo da atividade incompatível com as correções.');
      }
      if(s.status==='abandoned')check(object(s.summary)&&Object.keys(stats({activities:st},s)).every(k=>
        canonical(s.summary[k])===canonical(stats({activities:st},s)[k])),'Resumo de abandono inválido.');
    }
    check(st.activeId===null||st.sessions[st.activeId]?.status==='in_progress','Sessão ativa inválida.');return true;
  }
  return {types,labels,normalize:norm,validate,state,preview,importDoc,reviseDraft,examSubjects,linkExam,documentFor,interleave,recoveryIds,start,current,answer,pause,navigate,confirmPI,nextPI,submit,abandon,stats,validateStore};
})();
