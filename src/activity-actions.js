function activityFilter(){
  const term=$('act-search')?.value.trim().toLocaleLowerCase('pt-BR')??'',type=$('act-type')?.value??'',status=$('act-status')?.value??'',discipline=$('act-discipline')?.value??'',exam=$('act-exam')?.value??'';
  let count=0;
  for(const card of document.querySelectorAll('[data-act-card]')){
    card.hidden=!!(term&&!card.dataset.search.includes(term)||type&&card.dataset.type!==type||status&&card.dataset.status!==status||exam&&!JSON.parse(card.dataset.exams).includes(exam)||discipline&&!JSON.parse(card.dataset.disciplines).includes(discipline));
    if(!card.hidden)count++;
  }
  for(const area of document.querySelectorAll('[data-act-area]'))area.querySelector('[data-act-area-empty]').hidden=!!area.querySelector('[data-act-card]:not([hidden])');
  if($('act-empty'))$('act-empty').hidden=count>0;
  if($('act-result-count'))$('act-result-count').textContent=count+' '+(count===1?'atividade':'atividades');
  const active=[term,type,status,discipline,exam].filter(Boolean).length;
  if($('act-filter-count'))$('act-filter-count').textContent=active?'('+active+' ativos)':'';
  for(const button of document.querySelectorAll('[data-act="act-filter-type"]'))
    button.setAttribute('aria-pressed',String(button.dataset.value===type));
}
function activityForm(){
  const form=main.querySelector('[data-activity-answer]');
  if(!form)return null;
  const id=form.dataset.session,qid=form.dataset.question,choice=form.querySelector('[name="act-choice"]:checked')?.value??'';
  const difficulty=form.querySelector('#act-difficulty')?.value??'';
  return {id,qid,previous:JSON.stringify(data.activities?.sessions?.[id]?.answers[qid]??null),
    answer:{choice:choice||null,difficulty:difficulty===''?null:Number(difficulty),flag:!!form.querySelector('#act-flag')?.checked}};
}
function saveActivityForm(d,form){
  if(!form)return;
  const s=d.activities?.sessions?.[form.id];
  if(s?.status!=='in_progress'||s.answers[form.qid]?.confirmed)return;
  const old=s.answers[form.qid];
  if(old&&['choice','difficulty','flag'].every(k=>old[k]===form.answer[k]))return;
  if(JSON.stringify(old??null)!==form.previous)throw Error('Esta resposta mudou em outra aba. Reabra a questão.');
  Activities.answer(d,form.id,form.qid,form.answer);
}
function activityLinkFields(id){
  const exam=data.atlas.rpg?.exams?.byId?.[$('act-link-exam')?.value],doc=activityDoc(activityRow(id)),host=$('act-link-fields');
  if(!host)return;
  const subjects=Activities.examSubjects(exam);
  host.innerHTML=doc.disciplines.map(d=>{
    const norm=Activities.normalize;
    const matches=subjects.filter(s=>norm(s)===norm(d.name)),selected=matches.length===1?matches[0]:'';
    return '<label class="filter">'+e(d.name)+'<select class="field" data-act-map="'+e(d.id)+'">'+options([['','Selecione'],...subjects.map(s=>[s,s])],selected)+'</select></label>';
  }).join('')+'<div id="act-topic-links"></div>';
  activityTopicLinks(id);
}
function activityTopicLinks(id){
  const exam=data.atlas.rpg?.exams?.byId?.[$('act-link-exam')?.value],doc=activityDoc(activityRow(id)),host=$('act-topic-links');
  if(!host||!doc)return;
  const fields=[...$('act-link-fields').querySelectorAll('[data-act-map]')];
  host.innerHTML=doc.disciplines.flatMap(d=>d.topics.map(t=>{
    const subject=fields.find(f=>f.dataset.actMap===d.id)?.value,rows=(exam?.syllabus??[]).filter(x=>x.subject===subject);
    const match=rows.filter(x=>Activities.normalize(x.topic)===Activities.normalize(t.name));
    return '<label class="filter">Tópico: '+e(t.name)+'<select class="field" data-act-topic-map="'+e(t.id)+'">'+
      options([['','Sem vínculo'],...rows.map(x=>[x.topicId,x.module+' · '+x.topic])],match.length===1?match[0].topicId:'')+'</select></label>';
  })).join('');
}
function draftFields(id,qid){
  const doc=activityDoc(activityRow(id)),q=doc?.questions.find(x=>x.id===qid)??doc?.questions.find(x=>!x.voided);
  const host=$('act-draft-fields');if(!q||!host)return;
  host.innerHTML='<label class="filter">Questão<select id="act-draft-question" class="field" data-draft-id="'+e(id)+'">'+
    options(doc.questions.filter(x=>!x.voided).map(x=>[x.id,x.originalNumber]),q.id)+'</select></label>'+
    '<p class="act-text">'+e(q.prompt)+'</p><label class="filter">Gabarito verificado<select id="act-draft-key" class="field">'+
    options([['','Selecione'],...q.options.map(o=>[o.key,o.key+'. '+o.text])],q.answerKey??'')+'</select></label>'+
    '<label class="filter">Disciplina<select id="act-draft-disc" class="field" data-draft-id="'+e(id)+'">'+
    options(doc.disciplines.map(d=>[d.id,d.name]),q.disciplineId)+'</select></label><div id="act-draft-topics"></div>'+
    '<label class="filter">Fonte do gabarito<input id="act-draft-source" class="field" value="'+e(typeof q.source==='string'?q.source:'')+'"></label>';
  draftTopics(id,q.topicIds);
}
function draftTopics(id,selected=[]){
  const doc=activityDoc(activityRow(id)),disc=doc?.disciplines.find(d=>d.id===$('act-draft-disc')?.value),host=$('act-draft-topics');
  if(host)host.innerHTML=(disc?.topics??[]).map(t=>'<label><input type="checkbox" data-draft-topic value="'+e(t.id)+'"'+
    (selected.includes(t.id)?' checked':'')+'> '+e(t.name)+'</label>').join('');
}
async function activityAction(key,value){
  if(key==='filter-type'){$('act-type').value=value;activityFilter();return;}
  if(key==='filter-clear'){
    for(const id of ['act-search','act-type','act-discipline','act-exam','act-status'])if($(id))$(id).value='';
    activityFilter();return;
  }
  if(key==='import'){$('deck-file')?.click();return;}
  if(key==='resume'){go('atividade-sessao/'+value);return;}
  if(key==='export'){const d=activityDoc(activityRow(value));if(d)download(value+'.activity.json',d);return;}
  if(key==='zoom'){
    const [id,rev,asset]=JSON.parse(value),a=activityRow(id)?.revisions?.[rev]?.document.assets?.find(x=>x.id===asset);
    if(!a)throw Error('Imagem indisponível.');
    openDialog('Visualizar imagem','<div class="actions"><button type="button" class="button" id="zoom-out">Reduzir</button>'+
      '<button type="button" class="button" id="zoom-in">Ampliar</button><span id="zoom-level" role="status">100%</span></div>'+
      '<div class="act-zoom" tabindex="0" aria-label="Imagem ampliada"><img src="data:'+e(a.mimeType)+';base64,'+e(a.dataBase64)+'" alt="'+e(a.alt)+'"></div>',null,null);
    let scale=100;const update=()=>{dialog.querySelector('.act-zoom img').style.width=scale+'%';$('zoom-level').textContent=scale+'%';};
    $('zoom-in').onclick=()=>{scale=Math.min(400,scale+50);update();};
    $('zoom-out').onclick=()=>{scale=Math.max(50,scale-50);update();};return;
  }
  if(key==='edit-draft'){
    const doc=activityDoc(activityRow(value));if(!doc||doc.status!=='draft')return;
    openDialog('Revisar rascunho','<div id="act-draft-fields"></div><fieldset><legend>Pendências verificadas</legend>'+
      (doc.reviewIssues??[]).map((x,i)=>'<label><input type="checkbox" data-draft-issue value="'+i+'"> '+e(x.message)+'</label>').join('')+
      '</fieldset><label><input id="act-draft-ready" type="checkbox"> Marcar como pronta após validar todas as questões</label>',
      'Salvar nova revisão',async()=>{
        const edit={questionId:$('act-draft-question').value,answerKey:$('act-draft-key').value,
          disciplineId:$('act-draft-disc').value,topicIds:[...dialog.querySelectorAll('[data-draft-topic]:checked')].map(x=>x.value),
          source:$('act-draft-source').value.trim(),resolved:[...dialog.querySelectorAll('[data-draft-issue]:checked')].map(x=>Number(x.value)),
          ready:$('act-draft-ready').checked};
        const revision=await mutate(d=>Activities.reviseDraft(d,value,edit));render();notify('Revisão '+revision+' salva.');
      });draftFields(value);return;
  }
  if(key==='link'){
    const exams=Object.values(data.atlas.rpg?.exams?.byId??{}).filter(x=>!x.archived&&Activities.examSubjects(x).length);
    if(!exams.length){openDialog('Associar edital','<p>Cadastre um edital com disciplinas e tópicos em Concursos antes de associar.</p>',null,null);return;}
    openDialog('Associar edital','<label class="filter">Edital<select id="act-link-exam" class="field">'+options(exams.map(x=>[x.id,x.name]),exams[0].id)+'</select></label><div id="act-link-fields"></div><p class="fine">Confirme as correspondências. O JSON original permanece intacto.</p>',
      'Salvar vínculo',async()=>{
        const examId=$('act-link-exam').value,mapping=Object.fromEntries([...$('act-link-fields').querySelectorAll('[data-act-map]')].map(x=>[x.dataset.actMap,x.value]));
        const topics=Object.fromEntries([...$('act-link-fields').querySelectorAll('[data-act-topic-map]')].filter(x=>x.value).map(x=>[x.dataset.actTopicMap,x.value]));
        await mutate(d=>Activities.linkExam(d,value,examId,mapping,topics));render();notify('Edital associado.');
      });activityLinkFields(value);$('act-link-exam').dataset.activity=value;return;
  }
  if(key==='rename'){
    const row=activityRow(value);if(!row)return;
    openDialog('Renomear atividade','<label class="filter">Nome local<input id="act-alias" class="field" maxlength="160" value="'+e(activityName(row))+'"></label>',
      'Salvar',async()=>{const name=$('act-alias').value.trim();if(!name)throw Error('Informe um nome.');
        await mutate(d=>{d.activities.documents[value].alias=name;});render();});return;
  }
  if(key==='archive'){
    await mutate(d=>{
      const row=d.activities?.documents?.[value];if(!row)throw Error('Atividade indisponível.');
      if(d.activities.sessions[d.activities.activeId]?.activityId===value)throw Error('Conclua a sessão antes de arquivar.');
      row.archived=!row.archived;
    });render();return;
  }
  if(key==='start'||key==='recover'){
    const prev=key==='recover'?data.activities?.sessions?.[value]:null,id=prev?.activityId??value;
    const current=data.activities?.sessions?.[data.activities?.activeId];
    if(current?.status==='in_progress'&&current.deadlineAt&&!current.pausedAt&&Date.now()>=current.deadlineAt)
      await mutate(d=>Activities.submit(d,current.id));
    const active=data.activities?.activeId;
    if(active){openDialog('Sessão em andamento','<p>Retome a sessão atual para continuar.</p>','Retomar',()=>go('atividade-sessao/'+active));return;}
    if(data.active){catalogConflict();return;}
    const duration=$('act-duration');
    if(duration&&!duration.reportValidity())return;
    const settings={interleaved:$('act-order')?.value==='interleaved',feedback:$('act-feedback')?.value??'immediate',recoveryFrom:prev?.id??null,
      experience:$('act-experience')?.value,
      blockSize:Number($('act-block')?.value??5),durationMinutes:duration?(duration.value===''?null:Number(duration.value)):undefined,
      pauseAllowed:!!$('act-pause-allowed')?.checked,minimumPercent:$('act-minimum')?.value?Number($('act-minimum').value):undefined};
    openDialog(key==='recover'?'Revisar questões':'Iniciar atividade','<p>'+e(activityName(activityRow(id)))+'</p>'+
      (prev?'<p>'+Activities.recoveryIds(prev).length+' questões erradas, em branco, marcadas ou consideradas difíceis. Questões anuladas ficam fora da fila.</p>':'')+
      '<p>As respostas serão salvas neste navegador.</p>','Iniciar',async()=>{
        const session=await mutate(d=>{if(d.active)throw Error('Há um treino de flashcards em andamento.');return Activities.start(d,id,settings);});go('atividade-sessao/'+session);
      });return;
  }
  if(key==='nav'){
    const [id,index]=JSON.parse(value),form=activityForm();
    await mutate(d=>{saveActivityForm(d,form);Activities.navigate(d,id,index);});render();return;
  }
  if(key==='pause'){
    const form=activityForm();
    await mutate(d=>{if(!d.activities.sessions[value].pausedAt)saveActivityForm(d,form);Activities.pause(d,value);});
    render();return;
  }
  if(key==='confirm'){
    const form=activityForm();
    await mutate(d=>{saveActivityForm(d,form);Activities.confirmPI(d,value);});render();
    const s=data.activities?.sessions?.[value],last=s?.battleLast;
    if(s?.experience==='full'&&last?.questionId===form?.qid&&page()[1]===value)
      atlasFightEffect(last.outcome,{action:last.action,damage:last.damage});
    return;
  }
  if(key==='battle-action'){
    const id=page()[1];
    await mutate(d=>{
      const s=d.activities?.sessions?.[id];
      if(s?.status!=='in_progress'||s.answers[s.order[s.cursor]]?.confirmed||!s.battleSession)throw Error('Ação indisponível.');
      Combat.choose(s.battleSession,value);
    });render();return;
  }
  if(key==='next'){
    const result=await mutate(d=>Activities.nextPI(d,value));
    if(result)go('atividade-resultado/'+value);else render();return;
  }
  if(key==='submit'){
    const form=activityForm(),s=data.activities?.sessions?.[value];
    const answered=s?.order.filter(q=>s.answers[q]?.choice!=null||form?.qid===q&&form.answer.choice!=null).length??0;
    openDialog('Entregar prova','<p>Após a entrega, suas respostas serão corrigidas.</p><p>'+answered+' respondidas · '+((s?.order.length??0)-answered)+' em branco.</p>',
      'Entregar',async()=>{
        await mutate(d=>{saveActivityForm(d,form);Activities.submit(d,value);});go('atividade-resultado/'+value);
      });return;
  }
  if(key==='abandon'){
    openDialog('Abandonar sessão','<p>As correções já liberadas da prática permanecem no histórico. A prova aberta fica sem correção e não recebe prêmio de conclusão.</p>',
      'Abandonar',async()=>{await mutate(d=>Activities.abandon(d,value));go('atividade/'+data.activities.sessions[value].activityId);});return;
  }
}
document.addEventListener('change',event=>{
  const field=event.target;
  if(field.id==='act-draft-question')draftFields(field.dataset.draftId,field.value);
  if(field.id==='act-draft-disc')draftTopics(field.dataset.draftId);
  if(field.id==='act-link-exam')activityLinkFields(field.dataset.activity);
  if(field.matches('[data-act-map]'))activityTopicLinks($('act-link-exam').dataset.activity);
  if(['act-type','act-status','act-discipline','act-exam'].includes(field.id))activityFilter();
  if(field.closest('[data-activity-answer]')){
    const form=activityForm();actionEvent(async()=>{
      await mutate(d=>saveActivityForm(d,{...form,previous:JSON.stringify(data.activities?.sessions?.[form.id]?.answers[form.qid]??null)}));
      const s=data.activities?.sessions?.[form.id];
      if(!s||!main.querySelector('[data-activity-answer][data-session="'+CSS.escape(form.id)+'"]'))return;
      const answer=s.answers[form.qid],state=answer?.flag?'Marcada para revisar':answer?.choice?'Respondida':'Em branco';
      for(const button of main.querySelectorAll('[data-act="act-nav"]')){
        const [id,index]=JSON.parse(button.dataset.value);
        if(id===form.id&&index===s.cursor)button.textContent=(index+1)+' · '+state+' · Atual';
      }
      const submit=main.querySelector('[data-act="act-submit"]');
      if(submit)submit.textContent='Entregar prova · '+s.order.filter(q=>s.answers[q]?.choice).length+' respondidas de '+s.order.length;
    });
  }
});
document.addEventListener('input',event=>{if(event.target.id==='act-search')activityFilter();});
function updateActivityClock(){
  const node=main.querySelector('[data-act-clock]');if(!node)return;
  const s=data.activities?.sessions?.[page()[1]];
  if(s?.pausedAt){node.textContent='Tempo pausado';return;}
  const ms=Math.max(0,Number(node.dataset.actClock)-Date.now()),sec=Math.ceil(ms/1000);
  node.textContent='Tempo restante '+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
  if(!ms&&!activityExpiring){
    const id=page()[1];activityExpiring=true;
    actionEvent(async()=>{
      await mutate(d=>Activities.submit(d,id));
      if(page()[0]==='atividade-sessao'&&page()[1]===id)go('atividade-resultado/'+id);
    }).finally(()=>{activityExpiring=false;});
  }
}
let activityExpiring=false;
setInterval(updateActivityClock,1000);
