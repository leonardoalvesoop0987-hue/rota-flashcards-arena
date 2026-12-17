// A prévia não altera o perfil. A gravação repete a validação em cada transação.
const ImportBatch=(()=>{
  function canonical(v){
    if(Array.isArray(v))return '['+v.map(canonical).join(',')+']';
    if(v&&typeof v==='object')return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';
    return JSON.stringify(v);
  }
  function local(profile,row){
    if(row.type==='deck'){
      const old=profile.decks.find(r=>r.deck.deckId===row.doc.deckId)?.deck;
      if(old&&canonical(old)===canonical(row.doc))return 'same';
      if(old&&row.doc.revision<old.revision)return 'older';
      if(old&&row.doc.revision===old.revision)return 'conflict';
      return old?'update':'new';
    }
    return Activities.preview(profile,row.doc);
  }
  function prepare(profile,files){
    const rows=files.map((f,index)=>{
      const row={index,name:f.name};
      try{
        if(f.error)throw Error(f.error);
        const raw=f.document;
        if(raw?.format==='rota-flashcards.deck'){
          row.type='deck';row.doc=validateDeck(raw);row.id=row.doc.deckId;
        }else if(raw?.format==='rota-arena.activity'){
          row.type=raw.activityType;row.doc=Activities.validate(raw);row.id=row.doc.activityId;
        }else throw Error('Formato desconhecido. Para backups, use Restaurar backup.');
        row.kind=local(profile,row);
        row.reason=({conflict:'O mesmo ID e revisão já têm conteúdo diferente no perfil. Corrija a revisão ou escolha uma cópia.',
          older:'Uma revisão mais recente já está no perfil.',same:'Conteúdo idêntico ao perfil.'})[row.kind]??'';
        row.selected=['new','update'].includes(row.kind);
      }catch(error){row.kind='invalid';row.reason=error.message;row.selected=false;}
      return row;
    });
    const groups=new Map();
    for(const row of rows.filter(r=>r.doc)){
      const key=(row.type==='deck'?'deck:':'activity:')+row.id;
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(row);
    }
    for(const group of groups.values()){
      const revisions=new Map();
      for(const row of group){
        const rev=row.doc.revision;
        if(!revisions.has(rev))revisions.set(rev,[]);
        revisions.get(rev).push(row);
      }
      const newest=Math.max(...[...revisions].filter(([,items])=>
        new Set(items.map(r=>canonical(r.doc))).size===1&&items.some(r=>['new','update','same'].includes(r.kind)))
        .map(([rev])=>rev));
      for(const [rev,items] of revisions){
        const contents=new Set(items.map(r=>canonical(r.doc)));
        if(contents.size>1){
          for(const r of items){r.kind='conflict';r.reason='Mesmo ID e revisão com conteúdos diferentes no lote. Corrija a revisão ou escolha uma cópia.';r.selected=false;}
          continue;
        }
        for(const [i,r] of items.entries()){
          if(i){r.kind='duplicate';r.reason='Cópia idêntica de '+items[0].name+'.';r.selected=false;}
          else if(rev<newest&&['new','update'].includes(r.kind)){
            r.kind='superseded';r.reason='Revisão '+newest+' presente no lote.';r.selected=false;
          }
        }
      }
    }
    return rows;
  }
  function save(profile,row){
    const kind=local(profile,row);
    if(kind==='same')return 'ignored';
    if(!['new','update'].includes(kind))throw Error('Conflito ou revisão antiga no perfil atual.');
    if(row.type==='deck')applyDeck(profile,row.doc);
    else Activities.importDoc(profile,row.doc);
    return kind==='update'?'updated':'saved';
  }
  return {prepare,save,local};
})();
