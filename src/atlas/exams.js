const Exams=(()=>{
  function state(a){return Worlds.ensure(a).exams??={version:1,byId:{},activeId:null};}
  function migrate(a,profile){
    const existing=a.rpg?.exams;
    if(existing&&existing.academicVersion!==1){
      for(const exam of Object.values(existing.byId)){
        const subjects=new Map(),modules=new Map();
        for(const t of exam.syllabus??[]){
          const sk=norm(t.subject),mk=sk+'|'+norm(t.module);
          t.subjectId??=subjects.get(sk)??crypto.randomUUID();subjects.set(sk,t.subjectId);
          t.moduleId??=modules.get(mk)??crypto.randomUUID();modules.set(mk,t.moduleId);
          t.topicId??=crypto.randomUUID();
        }
      }
      existing.academicVersion=1;
    }
    const legacy=a.exam;
    if(!legacy||a.rpg?.examMigration===1)return;
    const st=state(a),keys=new Set(legacy.territories??[]);
    const ids=profile.decks.filter(row=>keys.has(Atlas.territoryKey(row))||keys.has('vale')&&!legacy.scopeVersion&&Atlas.matches(row)).map(row=>row.deck.deckId);
    if(ids.length){
      const id='legacy-'+Saga.hash(JSON.stringify([legacy.name,legacy.date,legacy.territories])).toString(16);
      st.byId[id]??={id,name:legacy.name,date:legacy.date,board:'',position:'',archived:false,deckIds:ids,
        weights:Object.fromEntries(ids.map(d=>[d,1])),syllabus:suggest(profile,ids),penalty:0,history:[],wonAt:legacy.wonAt??null};
      st.activeId??=id;
    }
    a.rpg.examMigration=1;
  }
  const templates={
    basic:{hit:1,miss:0,blank:0,cut:null,minutes:null},
    penalized:{hit:1,miss:-1,blank:0,cut:null,minutes:null},
    partial:{hit:1,miss:-0.5,blank:0,cut:null,minutes:null}
  };
  function scoring(raw={},penalty=0){
    const v={...templates.basic,miss:-penalty,...raw};
    for(const k of ['hit','miss','blank'])if(!Number.isFinite(v[k])||Math.abs(v[k])>100)throw Error('Pontuação inválida.');
    if(v.hit<=0||v.miss>v.hit||v.blank>v.hit)throw Error('Confira os valores de pontuação.');
    for(const k of ['cut','minutes'])if(v[k]!==null&&(!Number.isFinite(v[k])||v[k]<0||v[k]>10000))throw Error('Limite inválido.');
    return {hit:v.hit,miss:v.miss,blank:v.blank,cut:v.cut,minutes:v.minutes};
  }
  const dateOK=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T00:00:00Z'))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
  const norm=v=>String(v??'').normalize('NFD').replace(/\p{M}/gu,'').trim().toLocaleLowerCase('pt-BR');
  function suggest(profile,ids){
    const result=[],seen=new Set();
    for(const row of profile.decks.filter(r=>!r.archived&&ids.includes(r.deck.deckId))){
      for(const card of row.deck.cards){
        const item={subject:row.deck.subject||row.deck.title,module:card.module,topic:card.topic,weight:1,deckId:row.deck.deckId};
        const key=[item.subject,item.module,item.topic,item.deckId].map(norm).join('|');
        if(!seen.has(key)){seen.add(key);result.push(item);}
      }
    }
    return result;
  }
  function parseSyllabus(input){
    const raw=String(input??'').trim();if(!raw)return [];
    let rows;
    if(raw.startsWith('[')){try{rows=JSON.parse(raw);}catch{throw Error('JSON do edital inválido.');}}
    else {
      const sep=raw.split(/\r?\n/)[0].includes(';')?';':',';
      const lines=[];let row=[],cell='',quoted=false;
      for(let i=0;i<raw.length;i++){
        const ch=raw[i];
        if(ch==='"'){if(quoted&&raw[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}
        else if(!quoted&&ch===sep){row.push(cell.trim());cell='';}
        else if(!quoted&&(ch==='\n'||ch==='\r')){if(ch==='\r'&&raw[i+1]==='\n')i++;row.push(cell.trim());if(row.some(Boolean))lines.push(row);row=[];cell='';}
        else cell+=ch;
      }
      if(quoted)throw Error('CSV do edital inválido.');
      row.push(cell.trim());if(row.some(Boolean))lines.push(row);
      const headers=(lines.shift()??[]).map(norm);
      rows=lines.map(values=>Object.fromEntries(headers.map((h,i)=>[h,values[i]??''])));
    }
    if(!Array.isArray(rows)||rows.length>1000)throw Error('Informe até 1.000 tópicos.');
    const seen=new Set();
    return rows.map(r=>{
      if(!r||typeof r!=='object')throw Error('Linha do edital inválida.');
      const v=Object.fromEntries(Object.entries(r).map(([k,x])=>[norm(k),x]));
      const subject=String(v.subject??v.disciplina??'').trim(),module=String(v.module??v.modulo??'').trim(),topic=String(v.topic??v.topico??'').trim();
      const weight=Number(v.weight??v.peso??1),deckId=String(v.deckid??v.baralho??'').trim()||null;
      if(!subject||!module||!topic||![subject,module,topic].every(x=>x.length<=200)||!Number.isFinite(weight)||weight<=0||weight>100)throw Error('Confira disciplina, módulo, tópico e peso.');
      const key=[subject,module,topic].map(norm).join('|');
      if(seen.has(key))throw Error('Há tópicos duplicados no edital.');seen.add(key);
      const ids={};
      for(const k of ['subjectId','moduleId','topicId'])if(v[k.toLowerCase()]!==undefined){
        const id=v[k.toLowerCase()];
        if(typeof id!=='string'||!/^[a-z0-9][a-z0-9-]{0,95}$/.test(id))throw Error('ID acadêmico inválido.');
        ids[k]=id;
      }
      return {subject,module,topic,weight,deckId,...ids};
    });
  }
  function syllabusStatus(profile,exam,time){
    if(!Array.isArray(exam.syllabus)||!exam.syllabus.length)return null;
    const mem=profile.atlas.rpg?.learning?.byCard??{},today=Atlas.currentDay(profile.atlas,time);
    let totalWeight=0,credit=0,mapped=0,retained=0,evidence=0;
    const objective=Object.values(profile.atlas.rpg?.learning?.objective?.events??{});
    const index=new Map();
    for(const row of profile.decks.filter(r=>!r.archived&&exam.deckIds.includes(r.deck.deckId))){
      for(const card of row.deck.cards){
        const m=Atlas.memoryFor(profile.atlas,row.deck.deckId,card),valid=!!m;
        const item={seen:valid,mastered:valid&&m.stage>=2&&today-m.due<8,onTime:valid&&m.due>=today};
        for(const prefix of ['id:'+row.deck.deckId,'subject:'+norm(row.deck.subject||row.deck.title)]){
          const key=JSON.stringify([prefix,norm(card.module),norm(card.topic)]);
          if(!index.has(key))index.set(key,[]);index.get(key).push(item);
        }
      }
    }
    const topics=exam.syllabus.map(t=>{
      const key=JSON.stringify([t.deckId?'id:'+t.deckId:'subject:'+norm(t.subject),norm(t.module),norm(t.topic)]);
      const matches=index.get(key)??[];
      const events=objective.filter(e=>{
        if(!['hit','miss','skip'].includes(e.outcome))return false;
        const row=profile.activities?.documents?.[e.activityId];
        return row?.links?.some(l=>l.examId===exam.id&&l.revision===e.revision&&l.topics?.some(x=>
          e.topicIds.includes(x.topicId)&&(x.examTopicId&&t.topicId?x.examTopicId===t.topicId:
            norm(x.subject)===norm(t.subject)&&norm(x.module)===norm(t.module)&&norm(x.topic)===norm(t.topic))));
      });
      const distinct=new Map();
      for(const e of events){
        const q=profile.activities.documents[e.activityId]?.revisions[e.revision]?.document.questions.find(q=>q.id===e.questionId);
        distinct.set(q?Economy.questionKey(q):e.activityId+':'+e.questionId,e);
      }
      const sample=[...distinct.values()],objectiveRate=sample.length?sample.filter(e=>e.outcome==='hit').length/sample.length:0;
      const recallMastery=matches.length?matches.filter(m=>m.mastered).length/matches.length:0;
      const mastery=Math.max(recallMastery,objectiveRate*Math.min(1,sample.length/3));
      const material=Object.values(profile.activities?.documents??{}).some(row=>!row.archived&&row.links?.some(l=>
        l.examId===exam.id&&l.revision===row.activeRevision&&l.topics.some(x=>x.examTopicId&&x.examTopicId===t.topicId)));
      if(matches.length||material||sample.length)mapped++;
      if(matches.some(m=>m.seen)||sample.length)evidence++;
      if(matches.length&&matches.every(m=>m.onTime))retained++;
      totalWeight+=t.weight;credit+=t.weight*mastery;
      return {...t,matched:matches.length+sample.length,mastery,objectiveSample:sample.length,objectiveRate:sample.length?objectiveRate:null,
        recallMastery:matches.length?recallMastery:null};
    });
    return {topics,mapped,total:topics.length,coverage:Math.round(100*mapped/topics.length),readiness:totalWeight?Math.round(100*credit/totalWeight):null,
      retention:evidence?Math.round(100*retained/evidence):null};
  }
  function save(a,profile,exam){
    const s=state(a),name=String(exam.name??'').trim().slice(0,120);
    if(!name||!dateOK(exam.date))throw Error('Informe nome e data válidos.');
    const deckIds=[...new Set(exam.deckIds??[])].filter(id=>profile.decks.some(d=>!d.archived&&d.deck.deckId===id));
    const syllabus=exam.syllabus===undefined?(s.byId[exam.id]?.syllabus??suggest(profile,deckIds)):parseSyllabus(JSON.stringify(exam.syllabus));
    if(!deckIds.length&&!syllabus.length)throw Error('Cadastre tópicos ou associe um baralho.');
    const weights={};
    for(const id of deckIds){const n=Number(exam.weights?.[id]??1);if(!Number.isFinite(n)||n<=0||n>100)throw Error('Peso inválido.');weights[id]=n;}
    const id=exam.id??crypto.randomUUID();
    if(exam.id&&!s.byId[id])throw Error('Concurso não encontrado.');
    const old=s.byId[id];
    const rules=scoring(exam.scoring??old?.scoring??{},exam.penalty??old?.penalty??0);
    const previous=old?.syllabus??[],subjects=new Map(),modules=new Map();
    for(const t of syllabus){
      const prior=previous.find(p=>t.topicId?p.topicId===t.topicId:
        norm(p.subject)===norm(t.subject)&&norm(p.module)===norm(t.module)&&norm(p.topic)===norm(t.topic));
      const subjectKey=norm(t.subject),moduleKey=subjectKey+'|'+norm(t.module);
      t.subjectId??=prior?.subjectId??subjects.get(subjectKey)??crypto.randomUUID();
      subjects.set(subjectKey,t.subjectId);
      t.moduleId??=prior?.moduleId??modules.get(moduleKey)??crypto.randomUUID();
      modules.set(moduleKey,t.moduleId);
      t.topicId??=prior?.topicId??crypto.randomUUID();
    }
    if(new Set(syllabus.map(t=>t.topicId)).size!==syllabus.length)throw Error('IDs de tópico repetidos.');
    s.byId[id]={id,name,date:exam.date,board:String(exam.board??'').trim().slice(0,100),position:String(exam.position??'').trim().slice(0,120),archived:old?.archived??false,deckIds,weights,
      scoring:rules,syllabus,penalty:exam.penalty??old?.penalty??0,history:old?.history??[],wonAt:old?.wonAt??null};
    if(!Number.isFinite(s.byId[id].penalty)||s.byId[id].penalty<0||s.byId[id].penalty>5)throw Error('Penalidade inválida.');
    s.activeId??=id;return id;
  }
  function status(profile,id,time=Date.now()){
    const exam=profile.atlas.rpg?.exams?.byId[id];if(!exam)return null;
    let total=0,seen=0,mastered=0,weight=0,weighted=0;
    const cards=new Set(),today=Atlas.currentDay(profile.atlas,time),mem=profile.atlas.rpg?.learning?.byCard??{};
    const subjects=[];
    for(const deckId of exam.deckIds){
      const row=profile.decks.find(r=>r.deck.deckId===deckId);const items=[];
      for(const card of row?.deck.cards??[]){
        const identity=Atlas.identity(card);if(cards.has(identity.rewardKey))continue;cards.add(identity.rewardKey);
        const m=Atlas.memoryFor(profile.atlas,deckId,card),valid=!!m;
        items.push({card,seen:valid,mastered:valid&&m.stage>=2&&today-m.due<8});
      }
      const n=items.length,v=items.filter(i=>i.seen).length,d=items.filter(i=>i.mastered).length,w=exam.weights[deckId]??1;
      total+=n;seen+=v;mastered+=d;if(n){weight+=w;weighted+=w*d/n;}
      subjects.push({deckId,total:n,seen:v,mastered:d,modules:[...new Set(items.map(i=>i.card.module))].map(module=>({module,topics:[...new Set(items.filter(i=>i.card.module===module).map(i=>i.card.topic))]}))});
    }
    const syllabus=syllabusStatus(profile,exam,time);
    return {exam,total,seen,mastered,readiness:syllabus?.readiness??(weight?Math.round(weighted/weight*100):null),subjects,syllabus};
  }
  function answer(session,choice){
    const b=session?.examBlind;
    if(!b||b.ready||session.pending||b.answers.length!==session.pos)throw Error('Simulado indisponível.');
    const card=session.order[session.pos];
    if(choice!==null&&(!Number.isInteger(choice)||choice<0||choice>=card.options.length))throw Error('Alternativa inválida.');
    b.answers.push(choice);
    if(session.pos+1===session.order.length)b.ready=true;
    else session.pos++;
  }
  function back(session){
    const b=session?.examBlind;
    if(!b||!b.answers.length)throw Error('Nenhuma resposta anterior.');
    if(b.ready)b.ready=false;
    else session.pos--;
    b.answers.pop();
  }
  function validateBlind(session){
    const b=session.examBlind;if(!b)return true;
    return Array.isArray(b.answers)&&typeof b.ready==='boolean'&&
      b.answers.length===session.pos+Number(b.ready)&&(!b.ready||session.pos===session.order.length-1)&&
      b.answers.every((v,i)=>v===null||Number.isInteger(v)&&v>=0&&v<session.order[i]?.options.length);
  }
  function submit(profile){
    const session=profile.active,b=session?.examBlind;
    if(!b?.ready||!validateBlind(session))throw Error('Simulado indisponível.');
    const answers=[...b.answers],id=session.id,examId=session.examId;
    session.examResponses=answers.map((choice,i)=>({deckId:session.sources?.[i]??session.deckId,cardId:session.order[i].id,choice,card:structuredClone(session.order[i])}));
    session.pos=0;delete session.examBlind;
    for(let pos=0;pos<answers.length;pos++){
      const card=session.order[pos];
      reveal(profile,id,pos,answers[pos]);grade(profile,id,pos,2);
      const attempt=profile.attempts.at(-1);
      const receipt=Atlas.apply(profile.atlas,profile,attempt,card);
      Learning.record(profile.atlas,attempt,card,profile);
      Economy.rewards(profile.atlas,attempt,receipt,card);
    }
    record(profile,examId,session);return id;
  }
  function syllabusTopic(profile,exam,deckId,card){
    const row=profile.decks.find(r=>r.deck.deckId===deckId);
    return Array.isArray(exam.syllabus)?exam.syllabus.find(t=>(t.deckId?t.deckId===deckId:norm(t.subject)===norm(row?.deck.subject||row?.deck.title))&&
      norm(t.module)===norm(card.module)&&norm(t.topic)===norm(card.topic)):null;
  }
  function topicWeight(profile,exam,deckId,card){
    return (exam.weights[deckId]??1)*(syllabusTopic(profile,exam,deckId,card)?.weight??1);
  }
  function questions(profile,exam,limit=50){
    const groups=new Map(),seen=new Set();
    for(const row of profile.decks.filter(r=>!r.archived&&exam.deckIds.includes(r.deck.deckId))){
      for(const card of row.deck.cards){
        if(card.correct===null||Array.isArray(exam.syllabus)&&exam.syllabus.length&&!syllabusTopic(profile,exam,row.deck.deckId,card))continue;
        const identity=Atlas.identity(card).rewardKey;if(seen.has(identity))continue;seen.add(identity);
        const key=JSON.stringify([row.deck.deckId,card.module,card.topic]);
        const group=groups.get(key)??{weight:topicWeight(profile,exam,row.deck.deckId,card),items:[],used:0};
        group.items.push({deckId:row.deck.deckId,card});groups.set(key,group);
      }
    }
    const out=[];
    while(out.length<limit){
      const next=[...groups.values()].filter(g=>g.items.length).sort((a,b)=>a.used/a.weight-b.used/b.weight)[0];
      if(!next)break;
      out.push(next.items.shift());next.used++;
    }
    return out;
  }
  function score(responses,weights={},penalty=0){
    return responses.reduce((sum,r)=>sum+(r.outcome==='hit'?Number(weights[r.deckId]??1):r.outcome==='miss'?-Number(weights[r.deckId]??1)*penalty:0),0);
  }
  function record(profile,id,session){
    const exam=state(profile.atlas).byId[id];if(!exam||exam.history.some(h=>h.id===session.id))return;
    const rows=profile.attempts.filter(r=>r.sessionId===session.id);
    const weighted=rows.map(r=>({...r,weight:topicWeight(profile,exam,r.deckId,r)}));
    const rules=scoring(exam.scoring??{},exam.penalty??0);
    const points=weighted.reduce((sum,r)=>sum+r.weight*(r.outcome==='hit'?rules.hit:r.outcome==='miss'?rules.miss:rules.blank),0);
    const max=weighted.reduce((sum,r)=>sum+r.weight*rules.hit,0);
    const breakdown={};
    for(const r of weighted){
      const key=r.deckId+' / '+(r.topic??'');
      const entry=breakdown[key]??={count:0,hits:0,points:0};
      entry.count++;entry.hits+=Number(r.outcome==='hit');
      entry.points+=r.weight*(r.outcome==='hit'?rules.hit:r.outcome==='miss'?rules.miss:rules.blank);
    }
    exam.history.push({id:session.id,at:Date.now(),score:points,max,count:rows.length,breakdown});
    if(max&&points>=(rules.cut??max*.7)&&status(profile,id)?.readiness>=80&&!exam.wonAt){
      exam.wonAt=Date.now();Economy.credit(profile.atlas,'exam:'+id,{gold:50,medals:1},'Concurso concluído');
    }
  }
  function finishBoss(profile,id,session){
    const exam=state(profile.atlas).byId[id];
    if(!exam||session.combat?.state!=='won'||(status(profile,id)?.readiness??0)<80||exam.wonAt)return false;
    exam.wonAt=Date.now();Economy.credit(profile.atlas,'exam:'+id,{gold:50,medals:1},'Concurso concluído');return true;
  }
  function validate(a){
    const s=a.rpg?.exams;if(!s)return true;
    return s.version===1&&!!s.byId&&Object.entries(s.byId).every(([id,e])=>e.id===id&&typeof e.name==='string'&&dateOK(e.date)&&
      (!e.scoring||(()=>{try{scoring(e.scoring);return true;}catch{return false;}})())&&(e.penalty===undefined||Number.isFinite(e.penalty)&&e.penalty>=0&&e.penalty<=5)&&Array.isArray(e.deckIds)&&(e.deckIds.length>0||Array.isArray(e.syllabus)&&e.syllabus.length>0)&&e.deckIds.every(d=>Number.isFinite(e.weights?.[d])&&e.weights[d]>0&&e.weights[d]<=100)&&Array.isArray(e.history)&&(e.syllabus===undefined||Array.isArray(e.syllabus)&&(()=>{try{parseSyllabus(JSON.stringify(e.syllabus));return true;}catch{return false;}})()));
  }
  return {state,migrate,templates,scoring,ordinal:v=>Saga.ordinal(v),topicWeight,finishBoss,save,status,score,record,validate,dateOK,answer,back,validateBlind,submit,suggest,parseSyllabus,questions};
})();
