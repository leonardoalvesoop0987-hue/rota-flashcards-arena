function activityFilter(){
  const term=$('act-search')?.value.trim().toLocaleLowerCase('pt-BR')??'',type=$('act-type')?.value??'',status=$('act-status')?.value??'',discipline=$('act-discipline')?.value??'',exam=$('act-exam')?.value??'';
  let count=0;
  for(const card of document.querySelectorAll('[data-act-card]')){
    card.hidden=!!(term&&!card.dataset.search.includes(term)||type&&card.dataset.type!==type||status&&card.dataset.status!==status||exam&&card.dataset.exam!==exam||discipline&&!JSON.parse(card.dataset.disciplines).includes(discipline));
    if(!card.hidden)count++;
  }
  for(const area of document.querySelectorAll('[data-act-area]'))area.querySelector('[data-act-area-empty]').hidden=!!area.querySelector('[data-act-card]:not([hidden])');
  if($('act-empty'))$('act-empty').hidden=count>0;
}
async function previewActivities(files){
  const rows=files.map(({name,document:d})=>{
    try{return {name,document:d,kind:Activities.preview(data,d)};}
    catch(error){return {name,kind:'invalid',error:error.message};}
  });
  const allowed=rows.filter(r=>['new','update','same'].includes(r.kind));
  const labels={new:'Nova',update:'Nova revisão',same:'Já importada',conflict:'Conflito de revisão',older:'Revisão antiga',invalid:'Inválida'};
  const content='<p>Confira os arquivos antes de salvar.</p><ul>'+rows.map(r=>'<li><strong>'+e(r.name)+'</strong> · '+e(labels[r.kind])+
    (r.error?' · '+e(r.error):'')+'</li>').join('')+'</ul>';
  openDialog('Importar atividades',content,allowed.length?'Salvar atividades':null,allowed.length?async()=>{
    const result=await mutate(d=>{
      let added=0,skipped=0;const errors=[];
      for(const r of allowed){
        try{if(Activities.importDoc(d,r.document))added++;else skipped++;}
        catch(error){errors.push(r.name+': '+error.message);}
      }
      return {added,skipped,errors};
    });
    go('estudos');notify(result.added+' atividades salvas'+(result.skipped?' · '+result.skipped+' já existentes':'')+
      (result.errors.length?' · '+result.errors.join(' / '):'')+'.');
  }:null);
}
async function readActivityFiles(files){
  const rows=[];
  for(const file of files){
    try{
      if(file.size>40*1024*1024)throw Error('Arquivo maior que 40 MiB.');
      rows.push({name:file.name,document:JSON.parse(await file.text())});
    }catch(error){rows.push({name:file.name,document:null,error:'Arquivo ilegível ou acima do limite.'});}
  }
  if(!rows.length)return;
  if(rows.length===1&&rows[0].document?.format==='rota-flashcards.deck')return importDeck(rows[0].document);
  if(!rows.some(r=>r.document?.format==='rota-flashcards.deck'))return previewActivities(rows);
  const checked=rows.map(r=>{
    try{
      if(r.document?.format==='rota-flashcards.deck'){
        const deck=validateDeck(r.document),old=entry(deck.deckId),kind=compareDeck(old?.deck,deck).kind;
        return {...r,document:deck,kind,deck:true};
      }
      return {...r,kind:Activities.preview(data,r.document)};
    }catch(error){return {...r,kind:'invalid',error:error.message};}
  });
  const valid=checked.filter(r=>['new','update','same'].includes(r.kind));
  openDialog('Importar arquivos','<ul>'+checked.map(r=>'<li>'+e(r.name)+' · '+e(({new:'Novo',update:'Atualização',same:'Já importado',conflict:'Conflito',older:'Revisão antiga',invalid:'Inválido'})[r.kind])+
    (r.error?' · '+e(r.error):'')+'</li>').join('')+'</ul>',valid.length?'Salvar arquivos':null,valid.length?async()=>{
      const result=await mutate(d=>{
        let saved=0;const errors=[];
        for(const r of valid)try{if(r.deck?applyDeck(d,r.document):Activities.importDoc(d,r.document))saved++;}
        catch(error){errors.push(r.name+': '+error.message);}
        return {saved,errors};
      });
      go('estudos');notify(result.saved+' arquivos salvos'+(result.errors.length?' · '+result.errors.join(' / '):'')+'.');
    }:null);
}
function activityForm(){
  const form=main.querySelector('[data-activity-answer]');
  if(!form)return null;
  const id=form.dataset.session,qid=form.dataset.question,choice=form.querySelector('[name="act-choice"]:checked')?.value??'';
  const difficulty=form.querySelector('#act-difficulty')?.value??'';
  return {id,qid,answer:{choice:choice||null,difficulty:difficulty===''?null:Number(difficulty),flag:!!form.querySelector('#act-flag')?.checked}};
}
function saveActivityForm(d,form){
  if(!form)return;
  const s=d.activities?.sessions?.[form.id];
  if(s?.status==='in_progress'&&!s.answers[form.qid]?.confirmed)Activities.answer(d,form.id,form.qid,form.answer);
}
function activityLinkFields(id){
  const exam=data.atlas.rpg?.exams?.byId?.[$('act-link-exam')?.value],doc=activityDoc(activityRow(id)),host=$('act-link-fields');
  if(!host)return;
  const subjects=Activities.examSubjects(exam);
  host.innerHTML=doc.disciplines.map(d=>{
    const norm=Activities.normalize;
    const matches=subjects.filter(s=>norm(s)===norm(d.name)),selected=matches.length===1?matches[0]:'';
    return '<label class="filter">'+e(d.name)+'<select class="field" data-act-map="'+e(d.id)+'">'+options([['','Selecione'],...subjects.map(s=>[s,s])],selected)+'</select></label>';
  }).join('');
}
async function activityAction(key,value){
  if(key==='import'){$('activity-file')?.click();return;}
  if(key==='resume'){go('atividade-sessao/'+value);return;}
  if(key==='export'){const d=activityDoc(activityRow(value));if(d)download(value+'.activity.json',d);return;}
  if(key==='link'){
    const exams=Object.values(data.atlas.rpg?.exams?.byId??{}).filter(x=>!x.archived&&Activities.examSubjects(x).length);
    if(!exams.length){openDialog('Associar edital','<p>Cadastre um edital com disciplinas e tópicos em Concursos antes de associar.</p>',null,null);return;}
    openDialog('Associar edital','<label class="filter">Edital<select id="act-link-exam" class="field">'+options(exams.map(x=>[x.id,x.name]),exams[0].id)+'</select></label><div id="act-link-fields"></div><p class="fine">Confirme as correspondências. O JSON original permanece intacto.</p>',
      'Salvar vínculo',async()=>{
        const examId=$('act-link-exam').value,mapping=Object.fromEntries([...$('act-link-fields').querySelectorAll('[data-act-map]')].map(x=>[x.dataset.actMap,x.value]));
        await mutate(d=>Activities.linkExam(d,value,examId,mapping));render();notify('Edital associado.');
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
    const active=data.activities?.activeId;
    if(active){openDialog('Sessão em andamento','<p>Retome a sessão atual para continuar.</p>','Retomar',()=>go('atividade-sessao/'+active));return;}
    const duration=$('act-duration');
    if(duration&&!duration.reportValidity())return;
    const settings={interleaved:$('act-order')?.value==='interleaved',feedback:$('act-feedback')?.value??'immediate',recoveryFrom:prev?.id??null,
      blockSize:Number($('act-block')?.value??5),durationMinutes:duration?(duration.value===''?null:Number(duration.value)):undefined};
    openDialog(key==='recover'?'Revisar questões':'Iniciar atividade','<p>'+e(activityName(activityRow(id)))+'</p>'+
      '<p>As respostas serão salvas neste navegador.</p>','Iniciar',async()=>{
        const session=await mutate(d=>Activities.start(d,id,settings));go('atividade-sessao/'+session);
      });return;
  }
  if(key==='nav'){
    const [id,index]=JSON.parse(value),form=activityForm();
    await mutate(d=>{saveActivityForm(d,form);Activities.navigate(d,id,index);});render();return;
  }
  if(key==='confirm'){
    const form=activityForm();
    await mutate(d=>{saveActivityForm(d,form);Activities.confirmPI(d,value);});render();return;
  }
  if(key==='next'){
    const result=await mutate(d=>Activities.nextPI(d,value));
    if(result)go('atividade-resultado/'+value);else render();return;
  }
  if(key==='submit'){
    const form=activityForm();
    openDialog('Entregar prova','<p>Após a entrega, suas respostas serão corrigidas. Questões sem resposta serão consideradas em branco.</p>',
      'Entregar',async()=>{
        await mutate(d=>{saveActivityForm(d,form);Activities.submit(d,value);});go('atividade-resultado/'+value);
      });return;
  }
}
document.addEventListener('change',event=>{
  const field=event.target;
  if(field.id==='act-link-exam')activityLinkFields(field.dataset.activity);
  if(field.id==='activity-file'){
    const files=[...field.files];field.value='';actionEvent(()=>readActivityFiles(files));return;
  }
  if(['act-type','act-status','act-discipline','act-exam'].includes(field.id))activityFilter();
  if(field.closest('[data-activity-answer]')){
    const form=activityForm();actionEvent(()=>mutate(d=>saveActivityForm(d,form)));
  }
});
document.addEventListener('input',event=>{if(event.target.id==='act-search')activityFilter();});
function updateActivityClock(){
  const node=main.querySelector('[data-act-clock]');if(!node)return;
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
