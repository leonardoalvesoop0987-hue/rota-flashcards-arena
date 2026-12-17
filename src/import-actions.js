const batchLabels={new:'Novo',update:'Atualização',same:'Já importado',conflict:'Conflito',older:'Revisão antiga',
  invalid:'Inválido',duplicate:'Duplicado',superseded:'Revisão anterior'};
const batchType=row=>row.type==='deck'?'Flashcards':Activities.labels[row.type]??'Outro arquivo';
function showImportBatch(files){
  const rows=ImportBatch.prepare(data,files);
  for(const row of rows.filter(r=>r.kind==='conflict'&&r.doc)){
    const id='copia-'+crypto.randomUUID();
    row.copyDoc={...row.doc,[row.type==='deck'?'deckId':'activityId']:id,revision:1,title:row.doc.title.slice(0,110)+' · cópia'};
  }
  const groups=[['Práticas intercaladas',r=>r.type==='pratica_intercalada'],
    ['Flashcards',r=>r.type==='deck'],['Outros arquivos',r=>!['pratica_intercalada','deck'].includes(r.type)]];
  const live=data.active?.deckId;
  const content='<p>Selecione os documentos que deseja salvar. Cada arquivo mantém seu conteúdo e sua ordem.</p>'+
    groups.map(([label,match])=>{
      const items=rows.filter(match);if(!items.length)return '';
      return '<section><h3>'+e(label)+'</h3><ul class="batch-list">'+items.map(r=>{
        const selectable=['new','update'].includes(r.kind),count=r.doc?.cards?.length??r.doc?.questions?.length;
        const dest=r.type==='deck'?'Biblioteca de flashcards':'Biblioteca de atividades';
        const warning=r.type==='deck'&&r.kind==='update'&&live===r.id?' Há uma sessão aberta deste baralho.': '';
        return '<li><label><input type="checkbox" data-batch-index="'+r.index+'"'+(r.selected?' checked':'')+
          (selectable?'':' disabled')+'> <strong>'+e(r.name)+'</strong></label>'+
          '<div class="fine">'+e(r.doc?.title??'Sem título')+' · '+e(batchType(r))+
          (count===undefined?'':' · '+count+(r.type==='deck'?' cartões':' questões'))+
          (r.doc?' · '+e(dest):'')+' · '+e(batchLabels[r.kind])+'. '+e(r.reason||warning)+'</div>'+
          (r.copyDoc?'<label><input type="checkbox" data-batch-copy="'+r.index+'"> Importar como novo documento</label>'+
            '<div class="fine">Prévia: '+e(r.copyDoc.title)+' · '+e(r.copyDoc.deckId??r.copyDoc.activityId)+' · revisão 1</div>':'')+'</li>';
      }).join('')+'</ul></section>';
    }).join('');
  const available=rows.some(r=>r.selected||r.copyDoc);
  openDialog('Importar JSONs',content,available?'Salvar selecionados':null,available?async()=>{
    const selected=new Set([...dialog.querySelectorAll('[data-batch-index]:checked')].map(x=>Number(x.dataset.batchIndex)));
    const copies=new Set([...dialog.querySelectorAll('[data-batch-copy]:checked')].map(x=>Number(x.dataset.batchCopy)));
    for(const index of copies)selected.add(index);
    const result={saved:0,updated:0,ignored:rows.length-selected.size,failed:[]};
    let completed=0;
    for(const row of rows.filter(r=>selected.has(r.index))){
      const status=dialog.querySelector('.dialog-loading');
      if(status)status.textContent='Salvando '+(++completed)+' de '+selected.size+'…';
      try{
        const candidate=copies.has(row.index)?{...row,doc:row.copyDoc,id:row.copyDoc.deckId??row.copyDoc.activityId}:row;
        const kind=await mutate(d=>ImportBatch.save(d,candidate));
        if(kind==='ignored')result.ignored++;else result[kind]++;
      }catch(error){result.failed.push({file:files[row.index],message:error.message});}
    }
    atlasImportOrigin='';
    render();
    setTimeout(()=>showBatchResult(result),0);
  }:null);
}
function showBatchResult(result){
  const failed=result.failed;
  openDialog('Resultado da importação','<p role="status">'+result.saved+' salvos · '+result.updated+
    ' atualizados · '+result.ignored+' ignorados · '+failed.length+' falhos.</p>'+
    (failed.length?'<ul>'+failed.map(r=>'<li>'+e(r.file.name)+' · '+e(r.message)+'</li>').join('')+'</ul>'+
      '<button type="button" class="button" data-batch-retry>Tentar novamente</button>':'')+
    '<p><a href="#estudos" data-batch-link>Abrir Estudos</a> · <a href="#baralhos" data-batch-link>Biblioteca de flashcards</a></p>',null,null);
  const retry=dialog.querySelector('[data-batch-retry]');
  if(retry)retry.onclick=()=>showImportBatch(failed.map(r=>r.file));
  for(const link of dialog.querySelectorAll('[data-batch-link]'))link.onclick=()=>dialog.close();
}
async function readJsonBatch(files){
  if(!files.length)return;
  openDialog('Ler arquivos','<p role="status" id="batch-reading">Preparando arquivos…</p>',null,null);
  const rows=[];
  for(const file of files){
    const status=$('batch-reading');if(status)status.textContent='Lendo '+(rows.length+1)+' de '+files.length+'…';
    try{
      if(file.size>40*1024*1024)throw Error('Arquivo maior que 40 MiB.');
      let document;try{document=JSON.parse((await file.text()).replace(/^\uFEFF/,''));}catch{throw Error('JSON ilegível.');}
      if(document?.format==='rota-arena.activity'){
        Activities.validate(document);
        await decodeActivityImages(document);
      }
      rows.push({name:file.name,document});
    }catch(error){rows.push({name:file.name,error:error.message});}
  }
  showImportBatch(rows);
}
