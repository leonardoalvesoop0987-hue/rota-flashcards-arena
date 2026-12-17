function worldFusion(id){
  const f=Saga.fusion(id),w=Worlds.preferences(data.atlas).universeId;
  if(!f||w==='aurora')return f;
  const index=Saga.fusions.findIndex(x=>x.id===id),suffix=['Alfa','Beta','Gama'][index];
  return {...f,displayHeroes:Worlds.fusionPair(data.atlas,id,f.heroes),name:(w==='operacao'?'Força-tarefa ':'Auditoria integrada ')+suffix};
}
function worldCharacter(id,packId=Worlds.preferences(data.atlas).universeId,variants){
  const base=Atlas.character(id),w=Worlds.packs[packId]??Worlds.pack(data.atlas);
  if(w===Worlds.packs.aurora)return base;
  const h=Worlds.hero(data.atlas,id,packId,variants);
  return {...base,name:h.name,names:w===Worlds.packs.operacao?['Recruta','Operacional','Especialista','Elite']:['Base','Pulso','Fluxo','Plenitude'],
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
    '<div class="rpg-world-previews">'+Object.entries(Worlds.packs).map(([id,w])=>'<figure><img src="'+(id==='aurora'?'./atlas/vale.webp':'./universes/'+id+'/maps/world.webp')+'" alt=""><figcaption>'+e(w.name)+(id===p.universeId?' · Atual':'')+'</figcaption></figure>').join('')+'</div>'+
    variants+'<div class="actions">'+link('rpg-hub','Central do RPG',true)+'</div>'+
    (p.universeId==='aurora'?'':'<div class="actions">'+btn('rpg-offline','Baixar universo offline',{value:'download-pack:'+p.universeId})+btn('rpg-offline','Remover cache',{value:'remove-pack:'+p.universeId})+'</div>')+'</section>';
}
function rpgPanel(name,note,body){
  return atlasShell('<section class="ax-screen rpg-screen"><header class="saga-head"><p class="ax-caption">'+e(Worlds.pack(data.atlas).name)+'</p><h1>'+e(name)+'</h1><p>'+e(note)+'</p></header>'+body+'</section>',name,'atlas','atlas');
}
function rpgHub(){
  const a=data.atlas,bal=Economy.state(a).balances;
  return rpgPanel('Central do RPG','Escolha sua próxima atividade.',
    '<div class="rpg-grid">'+[['rpg-rival','Rival pessoal','Lacunas recorrentes'],['rpg-study','Revisão inteligente','Fila adaptativa e pontos fracos'],['rpg-combat','Encontros','Duelo, campanha e desafios'],['rpg-shop','Loja e inventário','Equipamentos e recursos'],['rpg-exams','Concursos','Editais, pesos e simulados'],['rpg-campaign','Mapa de estudo','Módulos, tópicos e missões'],['rpg-team','Equipe','Principal, suporte e afinidade'],['rpg-hall','Hall','Histórico e prestígio'],...(Worlds.pack(a).capabilities.baseUpgrades?[['rpg-base','Base e garagem','Melhorias e veículos']]:[])].map(([id,n,d])=>
      '<article class="ax-console-panel"><h2>'+e(n)+'</h2><p>'+e(d)+'</p>'+link(id,'Abrir')+'</article>').join('')+'</div>'+
    '<p class="fine">Créditos '+bal.gold+' · Fragmentos '+bal.fragments+' · Medalhas '+bal.medals+'</p>');
}
function rpgStudy(){
  const queue=Learning.queue(data,{limit:20}),rows=queue.slice(0,8).map(i=>'<div class="rpg-topic"><strong>'+e(i.card.topic)+'</strong><small>'+e({due:'Vencido',weak:'Ponto fraco',new:'Novo'}[i.bucket])+' · '+e(i.card.prompt)+'</small>'+
    btn('rpg-mark','Classificar dimensão',{value:JSON.stringify([i.deckId,i.card.id])})+'</div>').join('');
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
    '<label>Território<select class="field" id="rpg-combat-scope">'+options([['geral','Todos'],...Saga.territories(data).map(t=>[t.key,t.name])],'geral')+'</select></label>'+
    '<details><summary>Regras das modalidades</summary><ul><li>Duelo: encontro curto.</li><li>Campanha: etapas com recuperação.</li><li>Sobrevivência: ondas variadas.</li><li>Torre: fases progressivas e recorde.</li><li>Revanche: erros anteriores e revisões.</li><li>Dupla: alternância entre tópicos.</li><li>Torneio: sequência de fases.</li></ul></details>'+
    btn('rpg-start-combat','Iniciar encontro',{primary:true,disabled:!kept().length})+'</section>');
}
function rpgItemArt(id){
  const w=Worlds.preferences(data.atlas).universeId,index=[...Economy.catalog,...Economy.consumables].findIndex(i=>i.id===id);
  if(w==='aurora'||index<0)return '<span class="rpg-item-glyph" aria-hidden="true">◇</span>';
    if(index>=Economy.catalog.length){
    const icon=({restore:'loop',focus:'star',shield:'lock'})[id]??'gear';
    return '<span class="rpg-item-glyph" aria-hidden="true">'+atlasIcon(icon)+'</span>';
  }
  return '<img class="rpg-item-art" src="./universes/'+w+'/items/'+Math.floor(index/12)+'-'+index%12+'.webp" alt="">';
}
function rpgBase(){
  const a=data.atlas,b=Economy.base(a),w=Worlds.preferences(a).universeId;
  if(!Worlds.pack(a).capabilities.baseUpgrades)return rpgPanel('Base','Este universo não dispõe de base evolutiva.',link('rpg-hub','Central'));
  return rpgPanel('Base e garagem','Melhorias visuais e transporte para destinos de estudo.',
    '<section class="ax-console-panel"><h2>Base · nível '+(b.level+1)+'</h2><img class="rpg-base-art" src="./universes/'+w+'/base/0-'+b.level+'.webp" alt="Base no nível '+(b.level+1)+'">'+
      btn('rpg-base-upgrade','Melhorar · '+(b.level+1)*30+' créditos',{disabled:b.level>=5||Economy.state(a).balances.gold<(b.level+1)*30})+'</section>'+
    '<section class="ax-console-panel"><h2>Garagem</h2><div class="rpg-grid">'+Array.from({length:6},(_,i)=>
      '<article><img class="rpg-base-art" src="./universes/'+w+'/base/1-'+i+'.webp" alt="Veículo '+(i+1)+'">'+
      btn('rpg-vehicle',b.vehicle===i?'Selecionado':'Selecionar veículo '+(i+1),{value:String(i),disabled:b.vehicle===i})+'</article>').join('')+
      '</div><div class="actions">'+link('rpg-campaign','Escolher destino')+'</div></section>');
}
function rpgHall(){
  const a=data.atlas,p=Economy.prestigeStatus(data),s=Economy.state(a);
  const history=Object.entries(s.receipts).sort((x,y)=>(y[1].at??0)-(x[1].at??0)).slice(0,30);
    const timeline=Campaign.timeline(data).slice(0,100),prestige=a.rpg?.prestige?.history??[];
  return rpgPanel('Hall','Histórico de recompensas e progresso de prestígio.',
    '<section class="ax-console-panel"><h2>Prestígio '+p.rank+'/3</h2><p>Forma '+(p.form+1)+'/4 · '+p.retained+' cartões com retenção · '+p.days+' dias com acertos.</p>'+
      '<p>Próximo nível exige forma 4, '+3*(p.rank+1)+' cartões retidos e '+3*(p.rank+1)+' dias distintos.</p>'+
        (prestige.length?'<p>Título atual · '+e(prestige.at(-1).title??'Prestígio '+p.rank)+'</p>':'')+
        btn('rpg-prestige','Registrar prestígio',{disabled:!p.ready})+'</section>'+
      '<section class="ax-console-panel"><h2>Linha do tempo</h2>'+ (timeline.length?timeline.map(r=>
        '<div class="row"><span>'+e(r.title)+'</span><small>'+e(date.format(r.at))+' · '+e(r.id)+'</small></div>').join(''):'<p>Sem registros até agora.</p>')+'</section>'+
    '<section class="ax-console-panel"><h2>Histórico de recursos</h2>'+history.map(([id,r])=>
      '<div class="row"><span>'+e(r.reason)+'</span><small>'+e(date.format(r.at))+' · '+e(Object.entries(r.amount).map(([k,v])=>v+' '+k).join(', '))+'</small></div>').join('')+
      (!history.length?'<p>Sem registros de recursos.</p>':'')+'</section>');
}
function rpgShop(){
  const a=data.atlas,s=Economy.state(a);
  const items=[...Economy.catalog,...Economy.consumables].map(item=>{
    const own=s.inventory[item.id],equipped=!!item.slot&&s.equipped[item.slot]===item.id;
    const current=item.slot?s.equipped[item.slot]:null,old=Economy.catalog.find(i=>i.id===current);
    return '<article class="ax-console-panel rpg-item" data-rarity="'+e(item.rarity??'consumível')+'">'+rpgItemArt(item.id)+'<h3>'+e(item.name)+'</h3><p>'+e(item.rarity??'Consumível')+(item.bonus?' · +'+item.bonus:' · '+e(item.effect))+'</p>'+
      (old?'<small>Equipado no slot: '+e(old.name)+' · +'+(old.bonus+(s.inventory[old.id]?.level??1)-1)+'</small>':'')+
      (own?'<small>Nível '+own.level+' · '+own.quantity+' un.</small>':'')+
      '<div class="actions">'+(!own||!item.slot?btn('rpg-buy','Comprar · '+item.price,{value:item.id,disabled:s.balances.gold<item.price||!Economy.unlocked(a,item)}):'')+
      (own&&item.slot?btn('rpg-equip',equipped?'Equipado':'Equipar',{value:item.id,disabled:equipped})+
        btn('rpg-upgrade','Melhorar',{value:item.id,disabled:own.level>=3||s.balances.fragments<own.level*3}):'')+'</div></article>';
  }).join('');
  return rpgPanel('Loja e inventário','Créditos '+s.balances.gold+' · Fragmentos '+s.balances.fragments+' · Medalhas '+s.balances.medals,'<label>Raridade<select class="field" id="rpg-shop-filter">'+options([['','Todas'],...Economy.rarities.map(x=>[x,x]),['consumível','Consumíveis']],'')+'</select></label><div class="rpg-grid" id="rpg-shop-grid">'+items+'</div>');
}
function rpgExams(){
  const a=data.atlas.rpg?.exams,rows=Object.values(a?.byId??{}).map(exam=>{
    const st=Exams.status(data,exam.id);
    return '<article class="ax-console-panel"><h2>'+e(exam.name)+'</h2><p>'+e(exam.date)+' · '+e(exam.board)+'</p>'+
      '<p>'+e(exam.position??'')+(a.activeId===exam.id?' · Ativo':'')+(exam.archived?' · Arquivado':'')+'</p>'+
      '<p>'+(Saga.ordinal(exam.date)-Atlas.currentDay(data.atlas))+' dias até a prova'+(exam.wonAt?' · Concluído':'')+'</p><p>Cobertura de edital '+(st.syllabus?st.syllabus.coverage+'%':st.seen+'/'+st.total)+' · Prontidão '+(st.readiness===null?'Indisponível':st.readiness+'%')+'</p>'+
      (st.syllabus?'<p>Retenção em dia '+(st.syllabus.retention===null?'Sem evidência':st.syllabus.retention+'%')+'</p>'+
        '<details><summary>Tópicos do edital</summary><ul>'+st.syllabus.topics.map(t=>'<li>'+e(t.subject+' · '+t.module+' · '+t.topic)+
          (t.matched?' · '+Math.round(t.mastery*100)+'%':' · Sem material')+'</li>').join('')+'</ul></details>':'')+
      '<div class="actions">'+btn('rpg-exam-edit','Editar',{value:exam.id})+
      (!exam.archived?btn('rpg-exam-select','Ativar',{value:exam.id,disabled:a.activeId===exam.id})+btn('rpg-exam-start','Simulado',{value:exam.id,primary:true})+btn('rpg-exam-boss','Chefão de prontidão',{value:exam.id,disabled:st.total<6}):'')+
      btn('rpg-exam-archive',exam.archived?'Reativar':'Arquivar',{value:exam.id,ghost:true})+'</div></article>';
  }).join('');
  return rpgPanel('Concursos','Cadastre provas e associe os baralhos com seus pesos.',btn('rpg-exam-edit','Cadastrar concurso',{primary:true})+'<div class="rpg-grid">'+rows+'</div>');
}
let campaignDeckFilter='';
function rpgCampaign(){
  const tree=Campaign.tree(data),exams=data.atlas.rpg?.exams;
  const pack=Worlds.preferences(data.atlas).universeId,transport=Worlds.pack(data.atlas).capabilities.vehicles;
  const trip=data.atlas.rpg?.base?.lastTrip;
  const destination=trip&&tree.territories.find(t=>t.id===trip.deckId);
  const travel=transport&&destination?'<section class="ax-console-panel"><h2>Chegada a '+e(destination.name)+'</h2>'+
    '<img class="rpg-base-art" src="./universes/'+pack+'/base/1-'+trip.vehicle+'.webp" alt="Veículo da viagem">'+
      (trip.topic?btn('rpg-topic','Retomar tópico',{value:JSON.stringify([trip.deckId,trip.module,trip.topic,'all'])}):'')+
      link('baralho/'+destination.id,'Abrir baralho')+'</section>':'';
  const selector='<label class="filter">Mundo<select class="field" id="rpg-map-world">'+
    options([['geral','Geral'],...Object.values(exams?.byId??{}).filter(x=>!x.archived).map(x=>[x.id,x.name])],tree.world)+'</select></label>';
  const missions=Campaign.missions(data).map(m=>{
    const receipt=m.rewardGoal?m.id:'mission:'+m.id,paid=!!data.atlas.rpg?.economy?.receipts[receipt];
    return '<div class="row"><span>'+e(m.title)+' · '+m.count+'/'+m.goal+
      (m.rewardGoal?' · Prêmio '+m.economicCount+'/'+m.rewardGoal:'')+'</span>'+
      btn('rpg-claim',paid?'Recebido':'Receber',{value:m.id,disabled:paid||m.count<m.goal||!!m.rewardGoal&&m.economicCount<m.rewardGoal})+'</div>';
  }).join('');
  const events=Campaign.events(data).map(v=>'<div class="rpg-topic"><strong>'+e(v.title)+' · '+e(v.topic)+'</strong><small>'+v.done+'/'+v.goal+' acertos distintos</small><div class="actions">'+
    (!v.accepted?btn('rpg-event-accept','Aceitar',{value:v.id}):btn('rpg-topic','Estudar',{value:JSON.stringify([v.deckId,v.module,v.topic,'all'])})+
      btn('rpg-claim',v.claimed?'Recebido':'Receber',{value:v.id,disabled:v.claimed||v.done<v.goal}))+'</div></div>').join('');
    const topics=tree.territories.filter(t=>!campaignDeckFilter||t.id===campaignDeckFilter).flatMap(t=>t.modules.flatMap(m=>
      m.topics.map(topic=>({value:JSON.stringify([t.id,m.name,topic,'all']),label:t.name+' · '+m.name+' · '+topic,
        due:Campaign.heat(data,t.id,m.name,topic).due}))));
    const quick=topics.length?'<section class="ax-console-panel"><h2>Acesso rápido</h2><label class="filter">Tópico<select class="field" id="rpg-quick-topic">'+
      options(topics.sort((a,b)=>b.due-a.due).map(t=>[t.value,t.label+(t.due?' · '+t.due+' vencidos':'')]),topics[0]?.value)+'</select></label>'+
      '<div class="actions">'+btn('rpg-quick-topic','Estudar tópico',{primary:true})+(transport?btn('rpg-quick-travel','Viajar para tópico'):'')+'</div></section>':'';
    const deckFilter='<label class="filter">Baralho<select class="field" id="rpg-map-deck">'+options([['','Todos'],...tree.territories.map(t=>[t.id,t.name])],campaignDeckFilter)+'</select></label>';
    const territories=tree.territories.filter(t=>!campaignDeckFilter||t.id===campaignDeckFilter).map(t=>'<article class="ax-console-panel"><h2>'+e(t.name)+'</h2>'+
    t.modules.map(m=>'<details><summary>'+e(m.name)+'</summary>'+m.topics.map(topic=>{
      const h=Campaign.heat(data,t.id,m.name,topic);
      return '<div class="rpg-topic"><strong>'+e(topic)+'</strong><small>'+e(h.status)+' · Cobertura '+h.seen+'/'+h.total+
          ' · Domínio '+h.mastered+'/'+h.total+(h.history.some(x=>x.type==='reconquered')?' · Reconquista registrada':'')+'</small><div class="actions">'+
        btn('rpg-topic','Estudar',{value:JSON.stringify([t.id,m.name,topic,'all'])})+
        (h.due?btn('rpg-topic','Revisar vencidos',{value:JSON.stringify([t.id,m.name,topic,'due']),ghost:true}):'')+'</div></div>';
    }).join('')+'</details>').join('')+link('baralho/'+t.id,'Abrir baralho')+
    (transport?btn('rpg-travel','Viajar para cá',{value:t.id}):'')+'</article>').join('');
  return rpgPanel('Mapa de estudo','Territórios, módulos, tópicos e missões.',
      selector+deckFilter+travel+quick+'<section class="ax-console-panel"><h2>Missões</h2>'+missions+'</section>'+
    '<section class="ax-console-panel"><h2>Eventos do dia</h2>'+events+'</section>'+
    '<section class="ax-console-panel"><h2>Contratos de estudo</h2><p>Selecione a duração aproximada.</p><div class="actions">'+[5,10,20].map(n=>btn('rpg-contract',n+' minutos',{value:String(n),disabled:!kept().length})).join('')+
    '</div></section><div class="rpg-grid">'+territories+'</div>');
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
    const pack=Worlds.packs[c.universeId]??Worlds.pack(data.atlas);
  if(c.state!=='awaitingAnswer')return '<p class="rpg-combat-note">Encontro '+({won:'vencido',lost:'encerrado por revés',completed:'concluído'}[c.state]??'pausado')+'. O estudo pode continuar.</p>';
    const avatar=id=>Worlds.hero(data.atlas,id,c.universeId,c.variants);
    const swap=c.swapWindow?'<div class="actions">'+Atlas.roster.filter(h=>Atlas.owns(data.atlas,h.id)&&avatar(h.id).id!==avatar(c.hero).id).map(h=>btn('rpg-swap',avatar(h.id).name,{value:h.id,disabled:!!session.pending})).join('')+'</div>':'';
    return '<details class="rpg-combat-note"><summary>Ação · '+e(!pack.capabilities.supernaturalEffects&&c.action==='special'?'Sequência':Combat.actions[c.action])+' · '+c.energy+'/6 '+e(pack.terms.energy)+'</summary>'+
    '<p>Vida '+c.hp+'/'+c.maxHp+' · Fase '+c.phase+' · '+e(atlasEnemyName(c.enemy,c.universeId))+'</p>'+
      (c.formTurns?'<p>Forma ativa · '+c.formTurns+' turnos</p>':c.formCooldown?'<p>Forma em recarga · '+c.formCooldown+' turnos</p>':'')+
    (c.objective?'<p class="fine">'+e(c.objective)+'</p>':'')+'<div class="actions">'+Object.entries(Combat.actions).map(([id,label])=>
        btn('rpg-action',!pack.capabilities.supernaturalEffects&&id==='special'?'Sequência':label,{value:id,disabled:!!session.pending||id==='special'&&c.energy<3||id==='recover'&&c.energy<2||['form','team','link'].includes(id)&&c.energy<3||id==='form'&&(!c.heroForm||!!c.formCooldown||!!c.formTurns)||id==='team'&&!c.ally||id==='link'&&(!c.ally||!c.lastHitTopic||c.lastHitTopic===session.order[session.pos]?.topic)})).join('')+
    Economy.consumables.filter(i=>data.atlas.rpg?.economy?.inventory[i.id]).map(i=>btn('rpg-action','Usar '+i.name,{value:'item:'+i.id,disabled:!!session.pending})).join('')+
    btn('rpg-pause','Pausar encontro',{disabled:!!session.pending})+'</div>'+swap+'</details>';
}

function worldCharacters(id){
  const a=data.atlas,hero=worldCharacter(id),pack=Worlds.pack(a),active=Atlas.actor(a);
    const avatar=Worlds.hero(a,hero.id),stats=Economy.attributes(a);
    const variant=pack.capabilities.avatarVariants?'<label class="filter">Aparência<select class="field" id="rpg-variant-'+e(avatar.id)+'">'+
      options([['m','Masculina'],['f','Feminina']],Worlds.preferences(a).policeAvatarVariantByCareer[avatar.id])+'</select></label>':'';
  const roster=pack.avatars.map(avatar=>{
    const ids=Worlds.classes.filter(k=>Worlds.hero(a,k).id===avatar.id);
    const canonical=ids.find(k=>k===id)??ids[0];
    return '<a class="ax-hero-choice" href="#personagens/'+canonical+'">'+atlasImg(canonical+'-1')+
      '<strong>'+e(avatar.name)+'</strong><small>'+e(avatar.id.toUpperCase())+'</small></a>';
  }).join('');
  const specs=Worlds.classes.filter(k=>Worlds.hero(a,k).id===Worlds.hero(a,hero.id).id).map(k=>
    atlasLink('personagens/'+k,Combat.classes[k].name,k===hero.id?'ax-main':'ax-sub')).join('');
  const forms=hero.names.map((name,i)=>'<article class="'+(Atlas.owns(a,hero.id)&&i<=Atlas.reached(a,hero.id)?'unlocked':'locked')+'">'+
      atlasImg(hero.id+'-'+(i+1),'',name)+'<strong>'+e(name)+'</strong><small>'+Math.max(Atlas.actorHits(a,hero.id),Atlas.meritScore(a,hero.id))+'/'+Atlas.thresholds[i]+' acertos ou mérito</small>'+
    (Atlas.owns(a,hero.id)&&i<=Atlas.reached(a,hero.id)?atlasButton('equip-hero',active===hero.id&&Atlas.settingsForm(a)===i?'Equipada':'Equipar',hero.id+':'+i,'ax-sub'):'<small>Bloqueada</small>')+'</article>').join('');
  return atlasShell('<section class="ax-screen rpg-screen"><header class="saga-head"><p class="ax-caption">'+e(pack.name)+'</p><h1>'+e(hero.name)+'</h1><p>'+e(hero.attack)+'</p></header>'+
      '<p class="fine">Forma alcançada '+(Atlas.reached(a,hero.id)+1)+'/4 · '+e(Combat.classes[hero.id].passive)+'</p>'+variant+
      '<p>Especial · 3 de '+e(pack.terms.energy)+' · dano ampliado em acertos.</p>'+
      (active===hero.id?'<div class="ax-console-panel"><h2>Equipamento atual</h2>'+worldEquipment(a.rpg?.economy?.equipped,Worlds.preferences(a).universeId)+
        '<p class="fine">'+Object.entries(stats).map(([k,v])=>e(({attack:'Ataque',defense:'Defesa',vitality:'Vitalidade',mobility:'Mobilidade',focus:'Foco'})[k])+': +'+v).join(' · ')+'</p></div>':'')+
      '<div class="saga-roster">'+roster+'</div><h2>Especializações</h2><div class="actions">'+specs+'</div><h2>'+e(pack.terms.form)+'</h2>'+
      '<div class="ax-form-grid">'+forms+'</div></section>','Personagens','personagens/'+hero.id,'atlas');
}

function rpgRival(){
  const active=new Set(Learning.rival(data).map(r=>r.id));
  const rows=Learning.rival(data,{history:true}).filter(r=>r.recovered||active.has(r.id)),confidence=Learning.confidence(data);
  return rpgPanel('Rival pessoal','As lacunas refletem erros e recordações falhas do seu histórico.',
    '<p>Confiança declarada · '+(confidence.samples?confidence.accuracy+'% de acerto em '+confidence.samples+' respostas':'sem amostras')+'</p>'+
    '<div class="rpg-grid">'+rows.map(r=>'<article class="ax-console-panel"><h2>'+e(r.topic)+'</h2><p>'+e(r.gap)+' · '+r.errors+' registros</p>'+
      '<p>'+ (r.recovered?'Superado em três dias de revisão':r.remaining+' dias de recuperação restantes')+'</p>'+
      (r.recovered?'':btn('rpg-rival-start','Revisar',{value:r.id,primary:true}))+'</article>').join('')+'</div>'+
    (!rows.length?'<p>Sem lacunas registradas até agora.</p>':''));
}
