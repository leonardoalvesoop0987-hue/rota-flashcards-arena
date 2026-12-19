// A edição fica em memória até a validação e a gravação da nova revisão.
let materialEdit=null;
function editorSource(type,id){
  return type==='deck'?entry(id)?.deck:activityDoc(activityRow(id));
}
function editKey(value){const [type,id]=String(value??'').split('~');return {type,id};}
function materialEditorView(value){
  const {type,id}=editKey(value),source=editorSource(type,id);
  if(!source)return header('Material indisponível','',link('gerenciar-atividades','Voltar ao gerenciamento'));
  if(materialEdit?.key!==value)materialEdit={key:value,type,id,revision:source.revision,doc:structuredClone(source),index:0,raw:{},ready:false};
  const s=materialEdit,d=s.doc,deck=type==='deck',items=deck?d.cards:d.questions,i=s.index,item=items[i];
  const field=(label,path,value,kind='text',multiline=false)=>{
    const key=JSON.stringify(path),shown=s.raw[key]??(kind==='json'?JSON.stringify(value,null,2):value??'');
    const attrs=' class="field" data-edit-path="'+e(key)+'" data-edit-kind="'+kind+'"';
    return '<label class="filter">'+e(label)+(multiline?'<textarea'+attrs+' rows="4">'+e(shown)+'</textarea>':
      '<input'+attrs+' value="'+e(shown)+'">')+'</label>';
  };
  const select=(label,path,values,current,kind='text')=>'<label class="filter">'+e(label)+'<select class="field" data-edit-path="'+e(JSON.stringify(path))+'" data-edit-kind="'+kind+'">'+options(values,current)+'</select></label>';
  const base=deck?['cards',i]:['questions',i];
  let fields=field('Título do material',['title'],d.title);
  if(deck)fields+=field('Disciplina do baralho',['subject'],d.subject);
  else{
    fields+=field('Duração em minutos (vazio para sem limite)',['rules','durationMinutes'],d.rules?.durationMinutes,'nullable');
    fields+='<details><summary>Disciplinas e tópicos</summary>'+d.disciplines.map((disc,j)=>
      field('Disciplina '+(j+1),['disciplines',j,'name'],disc.name)+disc.topics.map((t,k)=>
        field('Tópico '+(k+1),['disciplines',j,'topics',k,'name'],t.name)).join('')).join('')+'</details>';
  }
  fields+='<section class="panel"><h2>'+(deck?'Cartões':'Questões')+' · '+(i+1)+' de '+items.length+'</h2>'+
    '<div class="actions">'+btn('editor-select','Anterior',{value:String(i-1),disabled:i===0})+
    btn('editor-select','Próximo',{value:String(i+1),disabled:i===items.length-1})+
    btn('editor-move','Mover para cima',{value:'-1',disabled:i===0})+btn('editor-move','Mover para baixo',{value:'1',disabled:i===items.length-1})+'</div>'+
    field(deck?'Pergunta':'Enunciado',[...base,deck?'prompt':'prompt'],item.prompt,'text',true);
  if(deck){
    fields+=field('Módulo',[...base,'module'],item.module)+field('Tópico',[...base,'topic'],item.topic);
    const table=typeof item.answer==='object';
    fields+=select('Formato da resposta',['_answerFormat'],[['text','Texto'],['table','Tabela JSON']],table?'table':'text')+
      field('Resposta',[...base,'answer'],item.answer,table?'json':'text',true);
    fields+=field('Alternativas, uma por linha',[...base,'options'],item.options.join('\n'),'lines',true)+
      field('Índice do gabarito, a partir de zero (vazio para recordação livre)',[...base,'correct'],item.correct,'nullable');
  }else{
    fields+=select('Disciplina',[...base,'disciplineId'],d.disciplines.map(x=>[x.id,x.name]),item.disciplineId);
    const disc=d.disciplines.find(x=>x.id===item.disciplineId);
    fields+='<fieldset><legend>Tópicos da questão</legend>'+(disc?.topics??[]).map(t=>'<label><input type="checkbox" data-edit-topic="'+e(t.id)+'"'+(item.topicIds.includes(t.id)?' checked':'')+'> '+e(t.name)+'</label>').join('')+'</fieldset>';
    fields+=item.options.map((o,j)=>field('Alternativa '+o.key,[...base,'options',j,'text'],o.text)).join('')+
      select('Gabarito',[...base,'answerKey'],[['','Sem gabarito'],...item.options.map(o=>[o.key,o.key])],item.answerKey??'','emptyNull')+
      field('Comentário',[...base,'explanation'],item.explanation??'','text',true);
  }
  fields+='</section>';
  if(!deck&&d.status==='draft')fields+='<fieldset><legend>Pendências do rascunho</legend>'+
    (d.reviewIssues??[]).map(x=>'<p>'+e(x.message)+'</p>').join('')+
    '<label><input type="checkbox" id="editor-ready"'+(s.ready?' checked':'')+'> Conferi todas as pendências e quero publicar como pronta</label></fieldset>';
  return header('Editar material','Salvar cria uma nova revisão. Sessões abertas conservam a edição anterior.',link('gerenciar-atividades','Cancelar'))+
    '<div class="ax-menu-content material-editor">'+fields+'<div class="actions">'+btn('editor-save','Salvar nova revisão',{primary:true})+
    btn('editor-reopen','Abrir edição atual')+'</div></div>';
}
function editSet(doc,path,value){
  let target=doc;
  for(const part of path.slice(0,-1))target=target[part]??={};
  target[path.at(-1)]=value;
}
document.addEventListener('input',event=>{
  if(!materialEdit)return;
  const el=event.target;
  if(el.id==='editor-ready'){materialEdit.ready=el.checked;return;}
  if(el.dataset.editTopic!==undefined){
    const q=materialEdit.doc.questions[materialEdit.index];
    q.topicIds=el.checked?[...new Set([...q.topicIds,el.dataset.editTopic])]:q.topicIds.filter(t=>t!==el.dataset.editTopic);return;
  }
  if(el.dataset.editPath===undefined)return;
  const path=JSON.parse(el.dataset.editPath),kind=el.dataset.editKind,value=el.value,s=materialEdit;
  if(path[0]==='_answerFormat'){
    const card=s.doc.cards[s.index];
    card.answer=value==='table'?{headers:['Coluna'],rows:[[typeof card.answer==='string'?card.answer:'']]}:
      typeof card.answer==='string'?card.answer:JSON.stringify(card.answer);
    delete s.raw[JSON.stringify(['cards',s.index,'answer'])];materialEditorView(s.key);render();return;
  }
  if(kind==='json'||kind==='nullable'){s.raw[el.dataset.editPath]=value;return;}
  const parsed=kind==='lines'?(value?value.split(/\r?\n/):[]):kind==='emptyNull'?(value||null):value;
  editSet(s.doc,path,parsed);
  if(path[0]==='questions'&&path[2]==='disciplineId'){
    const q=s.doc.questions[path[1]];q.topicIds=[s.doc.disciplines.find(d=>d.id===value).topics[0].id];render();
  }
});
async function editorAction(key,value){
  const s=materialEdit;if(!s)return;
  if(key==='select'){s.index=Number(value);render();return;}
  if(key==='move'){
    const list=s.type==='deck'?s.doc.cards:s.doc.questions,j=s.index+Number(value);
    if(j<0||j>=list.length)return;
    // Os valores digitados que exigem conversão acompanham o item ao mudar a ordem.
    materializeEditor(s);
    s.raw={};[list[s.index],list[j]]=[list[j],list[s.index]];s.index=j;render();return;
  }
  if(key==='reopen'){
    openDialog('Abrir edição atual','<p>As alterações ainda não salvas serão descartadas.</p>','Abrir',()=>{materialEdit=null;render();});return;
  }
  if(key==='save'){
    materializeEditor(s);
    const next=structuredClone(s.doc);next.revision=s.revision+1;
    if(s.type!=='deck')for(const q of next.questions){
      if(q.explanation)q.explanationOrigin??='user';
      else {delete q.explanation;delete q.explanationOrigin;}
    }
    if(s.type!=='deck'&&next.status==='draft'&&s.ready){next.status='ready';delete next.reviewIssues;}
    if(s.type==='deck')validateDeck(next);else Activities.validate(next);
    await mutate(d=>{
      const current=s.type==='deck'?d.decks.find(r=>r.deck.deckId===s.id)?.deck:
        d.activities?.documents?.[s.id]?.revisions?.[d.activities.documents[s.id].activeRevision]?.document;
      if(current?.revision!==s.revision)throw Error('Outra aba salvou uma edição. Use Abrir edição atual para conferir a nova revisão.');
      if(s.type==='deck')applyDeck(d,next);else Activities.importDoc(d,next);
    });
    materialEdit=null;go('gerenciar-atividades');notify('Nova revisão salva.');
  }
}
function materializeEditor(s){
  for(const [key,value] of Object.entries(s.raw)){
    const el=main.querySelector('[data-edit-path]')&&[...main.querySelectorAll('[data-edit-path]')].find(x=>x.dataset.editPath===key);
    const path=JSON.parse(key),kind=el?.dataset.editKind??(path.at(-1)==='answer'?'json':'nullable');
    let parsed;
    if(kind==='json'){try{parsed=JSON.parse(value);}catch{throw Error('A tabela precisa conter JSON válido.');}}
    else {parsed=value.trim()===''?null:Number(value);if(parsed!==null&&!Number.isFinite(parsed))throw Error('Informe um número válido.');}
    editSet(s.doc,path,parsed);
  }
}
