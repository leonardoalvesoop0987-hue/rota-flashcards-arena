function worldFusion(id){
  const f=Saga.fusion(id),w=Worlds.preferences(data.atlas).universeId;
  if(!f||w==='aurora')return f;
  const index=Saga.fusions.findIndex(x=>x.id===id),suffix=['Alfa','Beta','Gama'][index];
  return {...f,name:(w==='operacao'?'Força-tarefa ':'Auditoria integrada ')+suffix};
}
function worldCharacter(id){
  const base=Atlas.character(id),w=Worlds.pack(data.atlas);
  if(w===Worlds.packs.aurora)return base;
  const h=Worlds.hero(data.atlas,id);
  return {...base,name:h.name,names:w===Worlds.packs.operacao?['Inicial','Intermediária','Avançada','Sênior']:['Base','Pulso','Fluxo','Plenitude'],
    attack:Combat.classes[id]?.name+' · '+Combat.classes[id]?.passive};
}
function worldSettings(){
  const r=Worlds.ensure(data.atlas),p=r.preferences;
  const select=(id,values,current)=>'<select class="field" id="'+id+'">'+options(values,current)+'</select>';
  const variants=p.universeId==='operacao'?Worlds.packs.operacao.avatars.map(h=>'<div class="row"><label for="rpg-variant-'+h.id+'">'+e(h.name)+'</label>'+
    select('rpg-variant-'+h.id,[['m','Masculina'],['f','Feminina']],p.policeAvatarVariantByCareer[h.id])+'</div>').join(''):'';
  return '<section class="panel rpg-settings"><div class="panel-heading"><h2>Universo e estudo</h2></div>'+
    '<div class="row"><label for="rpg-universe">Universo de jogo</label>'+select('rpg-universe',Object.entries(Worlds.packs).map(([id,w])=>[id,w.name]),p.universeId)+'</div>'+
    '<div class="row"><label for="rpg-career">Carreira acadêmica</label>'+select('rpg-career',Worlds.careers,r.career.id)+'</div>'+
    (r.career.id==='outras'?'<div class="row"><label for="rpg-career-label">Nome da carreira</label><input class="field" id="rpg-career-label" maxlength="120" value="'+e(r.career.label)+'"></div>':'')+
    '<div class="row"><label for="rpg-experience">Experiência</label>'+select('rpg-experience',[['full','RPG completo'],['light','Gamificação leve'],['conventional','Estudo convencional']],p.experience)+'</div>'+
    '<div class="row"><label for="rpg-goal">Meta pessoal de cartões</label><input class="field" id="rpg-goal" type="number" min="5" max="100" value="'+p.goalCards+'"></div>'+
    variants+'<div class="actions">'+link('rpg-hub','Central do RPG',true)+'</div>'+
    (p.universeId==='aurora'?'':'<div class="actions">'+btn('rpg-offline','Baixar universo offline',{value:'download-pack:'+p.universeId})+btn('rpg-offline','Remover cache',{value:'remove-pack:'+p.universeId})+'</div>')+'</section>';
}
function rpgPanel(name,note,body){
  return atlasShell('<section class="ax-screen rpg-screen"><header class="saga-head"><p class="ax-caption">'+e(Worlds.pack(data.atlas).name)+'</p><h1>'+e(name)+'</h1><p>'+e(note)+'</p></header>'+body+'</section>',name,'atlas','atlas');
}
function rpgHub(){
  const a=data.atlas,bal=Economy.state(a).balances;
  return rpgPanel('Central do RPG','Escolha sua próxima atividade.',
    '<div class="rpg-grid">'+[['rpg-rival','Rival pessoal','Lacunas recorrentes'],['rpg-study','Revisão inteligente','Fila adaptativa e pontos fracos'],['rpg-combat','Encontros','Duelo, campanha e desafios'],['rpg-shop','Loja e inventário','Equipamentos e recursos'],['rpg-exams','Concursos','Editais, pesos e simulados'],['rpg-campaign','Mapa de estudo','Módulos, tópicos e missões'],['rpg-team','Equipe','Principal, suporte e afinidade']].map(([id,n,d])=>
      '<article class="ax-console-panel"><h2>'+e(n)+'</h2><p>'+e(d)+'</p>'+link(id,'Abrir')+'</article>').join('')+'</div>'+
    '<p class="fine">Créditos '+bal.gold+' · Fragmentos '+bal.fragments+' · Medalhas '+bal.medals+'</p>');
}
function rpgStudy(){
  const queue=Learning.queue(data,{limit:20}),rows=queue.slice(0,8).map(i=>'<div class="row"><span>'+e(i.card.topic)+'</span><small>'+e({due:'Vencido',weak:'Ponto fraco',new:'Novo'}[i.bucket])+'</small></div>').join('');
  return rpgPanel('Revisão inteligente','A fila considera vencimento, dificuldade e cartões novos.',
    '<section class="ax-console-panel"><label>Seleção<select class="field" id="rpg-preset">'+options([['mixed','Mista'],['review','Vencidos'],['weak','Pontos fracos'],['new','Novos']],'mixed')+'</select></label>'+
    '<label>Quantidade<input class="field" type="number" id="rpg-limit" min="1" max="100" value="20"></label>'+
    
    btn('rpg-start-study','Iniciar revisão',{primary:true,disabled:!queue.length})+rows+
    (!queue.length?'<p>Importe um baralho ou volte quando houver revisões.</p>':'')+'</section>');
}
function rpgCombat(){
  return rpgPanel('Encontros','As regras de combate preservam a correção acadêmica.',
    '<section class="ax-console-panel"><label>Modalidade<select class="field" id="rpg-mode">'+options([
      ['duel','Duelo rápido'],['campaign','Campanha'],['survival','Sobrevivência'],['tower','Torre'],['rematch','Revanche'],['duo','Dupla'],['tournament','Torneio']],'duel')+'</select></label>'+
    btn('rpg-start-combat','Iniciar encontro',{primary:true,disabled:!kept().length})+'</section>');
}
function rpgShop(){
  const a=data.atlas,s=Economy.state(a);
  const items=[...Economy.catalog,...Economy.consumables].map(item=>{
    const own=s.inventory[item.id],equipped=!!item.slot&&s.equipped[item.slot]===item.id;
    return '<article class="ax-console-panel"><h3>'+e(item.name)+'</h3><p>'+e(item.rarity??'Consumível')+(item.bonus?' · +'+item.bonus:' · '+e(item.effect))+'</p>'+
      (own?'<small>Nível '+own.level+' · '+own.quantity+' un.</small>':'')+
      '<div class="actions">'+(!own||!item.slot?btn('rpg-buy','Comprar · '+item.price,{value:item.id,disabled:s.balances.gold<item.price||!Economy.unlocked(a,item)}):'')+
      (own&&item.slot?btn('rpg-equip',equipped?'Equipado':'Equipar',{value:item.id,disabled:equipped})+
        btn('rpg-upgrade','Melhorar',{value:item.id,disabled:own.level>=3||s.balances.fragments<own.level*3}):'')+'</div></article>';
  }).join('');
  return rpgPanel('Loja e inventário','Créditos '+s.balances.gold+' · Fragmentos '+s.balances.fragments+' · Medalhas '+s.balances.medals,'<div class="rpg-grid">'+items+'</div>');
}
function rpgExams(){
  const a=data.atlas.rpg?.exams,rows=Object.values(a?.byId??{}).map(exam=>{
    const st=Exams.status(data,exam.id);
    return '<article class="ax-console-panel"><h2>'+e(exam.name)+'</h2><p>'+e(exam.date)+' · '+e(exam.board)+'</p>'+
      '<p>'+e(exam.position??'')+(a.activeId===exam.id?' · Ativo':'')+(exam.archived?' · Arquivado':'')+'</p>'+
      '<p>Cobertura de edital '+(st.syllabus?st.syllabus.coverage+'%':st.seen+'/'+st.total)+' · Prontidão '+(st.readiness===null?'Indisponível':st.readiness+'%')+'</p>'+
      (st.syllabus?'<p>Retenção em dia '+(st.syllabus.retention===null?'Sem evidência':st.syllabus.retention+'%')+'</p>'+
        '<details><summary>Tópicos do edital</summary><ul>'+st.syllabus.topics.map(t=>'<li>'+e(t.subject+' · '+t.module+' · '+t.topic)+
          (t.matched?' · '+Math.round(t.mastery*100)+'%':' · Sem material')+'</li>').join('')+'</ul></details>':'')+
      '<div class="actions">'+btn('rpg-exam-edit','Editar',{value:exam.id})+
      (!exam.archived?btn('rpg-exam-select','Ativar',{value:exam.id,disabled:a.activeId===exam.id})+btn('rpg-exam-start','Simulado',{value:exam.id,primary:true}):'')+
      btn('rpg-exam-archive',exam.archived?'Reativar':'Arquivar',{value:exam.id,ghost:true})+'</div></article>';
  }).join('');
  return rpgPanel('Concursos','Cadastre provas e associe os baralhos com seus pesos.',btn('rpg-exam-edit','Cadastrar concurso',{primary:true})+'<div class="rpg-grid">'+rows+'</div>');
}
function rpgCampaign(){
  const tree=Campaign.tree(data),exams=data.atlas.rpg?.exams;
  const selector='<label class="filter">Mundo<select class="field" id="rpg-map-world">'+
    options([['geral','Geral'],...Object.values(exams?.byId??{}).filter(x=>!x.archived).map(x=>[x.id,x.name])],tree.world)+'</select></label>';
  const missions=Campaign.missions(data).map(m=>'<div class="row"><span>'+e(m.title)+' · '+m.count+'/'+m.goal+'</span>'+
    btn('rpg-claim','Receber',{value:m.id,disabled:m.count<m.goal||!!data.atlas.rpg?.economy?.receipts['mission:'+m.id]})+'</div>').join('');
  const territories=tree.territories.map(t=>'<article class="ax-console-panel"><h2>'+e(t.name)+'</h2>'+
    t.modules.map(m=>'<details><summary>'+e(m.name)+'</summary>'+m.topics.map(topic=>{
      const h=Campaign.heat(data,t.id,m.name,topic);
      return '<div class="rpg-topic"><strong>'+e(topic)+'</strong><small>'+e(h.status)+' · Cobertura '+h.seen+'/'+h.total+
        ' · Domínio '+h.mastered+'/'+h.total+'</small><div class="actions">'+
        btn('rpg-topic','Estudar',{value:JSON.stringify([t.id,m.name,topic,'all'])})+
        (h.due?btn('rpg-topic','Revisar vencidos',{value:JSON.stringify([t.id,m.name,topic,'due']),ghost:true}):'')+'</div></div>';
    }).join('')+'</details>').join('')+link('baralho/'+t.id,'Abrir baralho')+'</article>').join('');
  return rpgPanel('Mapa de estudo','Territórios, módulos, tópicos e missões.',
    selector+'<section class="ax-console-panel"><h2>Missões</h2>'+missions+'</section><div class="rpg-grid">'+territories+'</div>');
}
function rpgTeam(){
  const a=data.atlas,team=a.rpg?.team??{},hero=Atlas.actor(a);
  const optionsHtml=Atlas.roster.filter(h=>Atlas.owns(a,h.id)&&Worlds.hero(a,h.id).id!==Worlds.hero(a,hero).id).map(h=>[h.id,worldCharacter(h.id).name+' · '+Combat.classes[h.id].name]);
  return rpgPanel('Equipe','Escolha um suporte de avatar distinto do principal.',
    '<section class="ax-console-panel"><label>Suporte<select class="field" id="rpg-ally">'+options([['','Sem suporte'],...optionsHtml],team.ally??'')+'</select></label>'+
    '<p>Afinidade: '+(team.affinity??0)+'</p>'+btn('rpg-team-save','Salvar equipe',{primary:true})+'</section>');
}
function rpgCombatControls(session){
  const c=session.combat;if(!c)return '';
  if(c.state!=='awaitingAnswer')return '<p class="rpg-combat-note">Encontro '+({won:'vencido',lost:'encerrado por revés',completed:'concluído'}[c.state]??'pausado')+'. O estudo pode continuar.</p>';
  return '<details class="rpg-combat-note"><summary>Ação · '+e(Combat.actions[c.action])+' · '+c.energy+'/6 '+e(Worlds.pack(data.atlas).terms.energy)+'</summary>'+
    '<p>Vida '+c.hp+'/'+c.maxHp+' · Fase '+c.phase+' · '+e(c.enemy)+'</p><div class="actions">'+Object.entries(Combat.actions).map(([id,label])=>
      btn('rpg-action',label,{value:id,disabled:!!session.pending||id==='special'&&c.energy<3||id==='recover'&&c.energy<2||['form','team'].includes(id)&&c.energy<3||id==='form'&&!c.heroForm||id==='team'&&!c.ally})).join('')+
    Economy.consumables.filter(i=>data.atlas.rpg?.economy?.inventory[i.id]).map(i=>btn('rpg-action','Usar '+i.name,{value:'item:'+i.id,disabled:!!session.pending})).join('')+'</div></details>';
}

function worldCharacters(id){
  const a=data.atlas,hero=worldCharacter(id),pack=Worlds.pack(a),active=Atlas.actor(a);
  const roster=pack.avatars.map(avatar=>{
    const ids=Worlds.classes.filter(k=>Worlds.hero(a,k).id===avatar.id);
    const canonical=ids.find(k=>k===id)??ids[0];
    return '<a class="ax-hero-choice" href="#personagens/'+canonical+'">'+atlasImg(canonical+'-1')+
      '<strong>'+e(avatar.name)+'</strong><small>'+e(avatar.id.toUpperCase())+'</small></a>';
  }).join('');
  const specs=Worlds.classes.filter(k=>Worlds.hero(a,k).id===Worlds.hero(a,hero.id).id).map(k=>
    atlasLink('personagens/'+k,Combat.classes[k].name,k===hero.id?'ax-main':'ax-sub')).join('');
  const forms=hero.names.map((name,i)=>'<article class="'+(Atlas.owns(a,hero.id)&&i<=Atlas.reached(a,hero.id)?'unlocked':'locked')+'">'+
    atlasImg(hero.id+'-'+(i+1),'',name)+'<strong>'+e(name)+'</strong>'+
    (Atlas.owns(a,hero.id)&&i<=Atlas.reached(a,hero.id)?atlasButton('equip-hero',active===hero.id&&Atlas.settingsForm(a)===i?'Equipada':'Equipar',hero.id+':'+i,'ax-sub'):'<small>Bloqueada</small>')+'</article>').join('');
  return atlasShell('<section class="ax-screen rpg-screen"><header class="saga-head"><p class="ax-caption">'+e(pack.name)+'</p><h1>'+e(hero.name)+'</h1><p>'+e(hero.attack)+'</p></header>'+
    '<div class="saga-roster">'+roster+'</div><h2>Especializações</h2><div class="actions">'+specs+'</div><h2>'+e(pack.terms.form)+'</h2>'+
    '<div class="ax-form-grid">'+forms+'</div></section>','Personagens','personagens/'+hero.id,'atlas');
}

function rpgRival(){
  const rows=Learning.rival(data);
  return rpgPanel('Rival pessoal','As lacunas refletem erros e recordações falhas do seu histórico.',
    '<div class="rpg-grid">'+rows.map(r=>'<article class="ax-console-panel"><h2>'+e(r.topic)+'</h2><p>'+e(r.gap)+' · '+r.errors+' registros</p>'+
      btn('rpg-rival-start','Revisar',{value:r.id,primary:true})+'</article>').join('')+'</div>'+
    (!rows.length?'<p>Sem lacunas registradas até agora.</p>':''));
}
