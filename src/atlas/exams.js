const Exams=(()=>{
  function state(a){return Worlds.ensure(a).exams??={version:1,byId:{},activeId:null};}
  const dateOK=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T00:00:00Z'))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
  function save(a,profile,exam){
    const s=state(a),name=String(exam.name??'').trim().slice(0,120);
    if(!name||!dateOK(exam.date))throw Error('Informe nome e data válidos.');
    const deckIds=[...new Set(exam.deckIds??[])].filter(id=>profile.decks.some(d=>!d.archived&&d.deck.deckId===id));
    if(!deckIds.length)throw Error('Associe ao menos um baralho ativo.');
    const weights={};
    for(const id of deckIds){const n=Number(exam.weights?.[id]??1);if(!Number.isFinite(n)||n<=0||n>100)throw Error('Peso inválido.');weights[id]=n;}
    const id=exam.id??crypto.randomUUID();
    if(exam.id&&!s.byId[id])throw Error('Concurso não encontrado.');
    const old=s.byId[id];
    s.byId[id]={id,name,date:exam.date,board:String(exam.board??'').trim().slice(0,100),deckIds,weights,
      syllabus:exam.syllabus??old?.syllabus??{},history:old?.history??[],wonAt:old?.wonAt??null};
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
        const m=mem[deckId+'/'+card.id],valid=m?.edition===identity.edition;
        items.push({card,seen:valid,mastered:valid&&m.stage>=2&&today-m.due<8});
      }
      const n=items.length,v=items.filter(i=>i.seen).length,d=items.filter(i=>i.mastered).length,w=exam.weights[deckId]??1;
      total+=n;seen+=v;mastered+=d;if(n){weight+=w;weighted+=w*d/n;}
      subjects.push({deckId,total:n,seen:v,mastered:d,modules:[...new Set(items.map(i=>i.card.module))].map(module=>({module,topics:[...new Set(items.filter(i=>i.card.module===module).map(i=>i.card.topic))]}))});
    }
    return {exam,total,seen,mastered,readiness:weight?Math.round(weighted/weight*100):null,subjects};
  }
  function score(responses,weights={},penalty=0){
    return responses.reduce((sum,r)=>sum+(r.outcome==='hit'?Number(weights[r.deckId]??1):r.outcome==='miss'?-Number(weights[r.deckId]??1)*penalty:0),0);
  }
  function record(profile,id,session){
    const exam=state(profile.atlas).byId[id];if(!exam||exam.history.some(h=>h.id===session.id))return;
    const rows=profile.attempts.filter(r=>r.sessionId===session.id);
    const points=score(rows,exam.weights,session.penalty??0),max=rows.reduce((sum,r)=>sum+(exam.weights[r.deckId]??1),0);
    exam.history.push({id:session.id,at:Date.now(),score:points,count:rows.length});
    if(max&&points/max>=.7&&status(profile,id)?.readiness>=80&&!exam.wonAt){
      exam.wonAt=Date.now();Economy.credit(profile.atlas,'exam:'+id,{gold:50,medals:1},'Concurso concluído');
    }
  }
  function validate(a){
    const s=a.rpg?.exams;if(!s)return true;
    return s.version===1&&!!s.byId&&Object.entries(s.byId).every(([id,e])=>e.id===id&&typeof e.name==='string'&&dateOK(e.date)&&
      Array.isArray(e.deckIds)&&e.deckIds.length>0&&e.deckIds.every(d=>Number.isFinite(e.weights?.[d])&&e.weights[d]>0&&e.weights[d]<=100)&&Array.isArray(e.history));
  }
  return {state,save,status,score,record,validate,dateOK};
})();
