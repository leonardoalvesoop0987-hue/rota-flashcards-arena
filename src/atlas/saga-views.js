function atlasWanted(id='') {
  const scope=id?atlasDecode(id):'';
  const hunted=Saga.wanted(data).filter(v=>!scope||Atlas.territoryKey(entry(v.deckId))===scope);
  const cards=hunted.map(v=>'<article class="saga-poster" data-rank="'+v.rank+'"><div class="saga-villain" aria-hidden="true" style="--col:'+
    (v.portrait%4)*100/3+'%;--row:'+Math.floor(v.portrait/4)*50+'%"></div><div class="saga-poster-copy"><p class="ax-caption">NÍVEL '+v.rank+
    '</p><h2>'+e(v.name)+'</h2><p>'+v.errors+' erros · '+v.left+(v.left===1?' dia de acerto faltando':' dias de acerto faltando')+
    '</p></div></article>').join('');
  return atlasShell('<section class="ax-screen saga-screen"><header class="saga-head"><p class="ax-caption">QUADRO DO ATLAS</p><h1>Procurados</h1><p>'+
    (hunted.length?'Acerte o cartão em três dias diferentes para derrubar seu vilão.':'Quando você errar o mesmo cartão objetivo três vezes, ele vai aparecer aqui.')+
    '</p></header>'+(hunted.length?atlasButton('hunt','Caçar · '+countText(hunted.length),scope,'ax-main')+
    '<div class="saga-posters">'+cards+'</div>':atlasLink(scope?atlasTerritoryRoute(scope,'decks'):'baralhos','Estudar cartões','ax-main'))+
    '</section>','Procurados','atlas',scope?atlasMapRoute(scope):'atlas');
}

function examPercent(value) {
  return fmt.format(Math.round(value*10)/10)+'%';
}
function atlasExamSummary() {
  const stats=Saga.examStatus(data);
  if(!stats)return '';
  const {exam,days,life,weekly}=stats;
  return '<a class="saga-exam-summary" href="#chefao"><strong>'+e(exam.name)+'</strong><span>'+
    (days<0?'Data da prova passou · Cadastrar próxima':(days===0?'Prova hoje':days+(days===1?' dia':' dias'))+
    ' · '+examPercent(life)+' de vida'+(weekly===null?'':' · Meta '+weekly+'/semana'))+'</span></a>';
}
function atlasExam() {
  const stats=Saga.examStatus(data);
  const text=stats?(stats.days<0?'A data da prova passou. Cadastre a próxima para acompanhar seu avanço.':
    stats.total===0?'Adicione cartões aos territórios da prova.':'Domine os cartões da prova e mantenha as revisões em dia.'):
    'Informe o nome, a data e os territórios que fazem parte da próxima prova.';
  const details=stats?'<div class="saga-meter"><div><b>Vida do chefão</b><strong>'+examPercent(stats.life)+'</strong></div>'+
    '<progress max="100" value="'+stats.life+'" aria-label="Vida do chefão"></progress><p>'+
    stats.dominated+' de '+stats.total+' cartões dominados</p></div><div class="ax-territory-metrics"><div>'+
    '<span>Dias restantes</span><b>'+Math.max(0,stats.days)+'</b></div><div><span>Meta por semana</span><b>'+
    (stats.weekly??'—')+'</b></div></div>':'';
  return atlasShell(atlasScene('<div class="saga-exam-stage">'+atlasImg('balanco','saga-exam-art')+
    '<section class="saga-exam-card"><p class="ax-caption">CHEFÃO FINAL</p><h1>'+e(stats?.exam.name??'Chefão da prova')+'</h1><p>'+e(text)+
    '</p>'+details+'<div class="actions">'+atlasButton('exam-edit',stats?(stats.days<0?'Cadastrar próxima prova':'Editar prova'):'Cadastrar prova','','ax-main')+
    (stats?.exam.wonAt?atlasLink('vitoria-prova','Ver vitória','ax-sub'):'')+'</div></section></div>'),'Chefão da prova','atlas','atlas');
}
function atlasExamVictory(id) {
  const exam=data.atlas.exam;
  if(!exam?.wonAt)return atlasExam();
  return atlasShell(atlasScene('<section class="saga-episode"><p class="ax-caption">CHEFÃO FINAL</p><h1>Prova dominada</h1>'+
    atlasFighter('saga-episode-actor')+'<p>Você zerou a vida do chefão de '+e(exam.name)+'.</p>'+
    atlasLink(id?'resultado/'+id:'chefao','Continuar','ax-main')+'</section>'),'Vitória','atlas','chefao');
}

function atlasEpisode(id) {
  const run=data.atlas.runs[id];
  const session=data.sessions.find(item=>item.id===id);
  if(!session&&(!run||run.status==='in-progress'))return atlasMap();
  const lines=Saga.episode(data,id);
  const wonExam=data.atlas.exam?.victorySession===id;
  const title=wonExam?'Chefão derrotado':'No próximo episódio';
  const destination=run?'desafio/'+id:'resultado/'+id;
  return atlasShell(atlasScene('<section class="saga-episode">'+
    '<p class="ax-caption">'+(wonExam?'NO PRÓXIMO EPISÓDIO':'SESSÃO CONCLUÍDA')+'</p><h1>'+title+'</h1>'+
    atlasFighter('saga-episode-actor','',session?.fusion)+
    (lines.length?'<ol class="saga-episode-lines">'+lines.map(line=>'<li>'+e(line)+'</li>').join('')+'</ol>':'<p>Seu resultado está pronto.</p>')+
    atlasLink(destination,'Ver resultado','ax-main')+'</section>'),'Encerramento','atlas',destination);
}

function atlasRiskReport() {
  const topics=Saga.riskyTopics(data),confidence=Learning.confidence(data);
  return atlasShell('<section class="ax-screen saga-screen"><header class="saga-head"><p class="ax-caption">ATAQUE ARRISCADO</p>'+
    '<h1>Achei que sabia</h1><p>'+(!topics.length?'Erros em cartões marcados com “Tenho certeza” aparecem aqui.':
      'Revise os assuntos em que a confiança ficou acima do desempenho.')+'</p></header>'+
    '<p>Acerto com certeza declarada · '+(confidence.samples?confidence.accuracy+'% em '+confidence.samples+' respostas':'sem amostras')+
      '. As demais respostas ficam sem classificação de confiança.</p>'+
    topics.map(item=>'<article class="ax-row">'+atlasIcon('loop')+'<div><strong>'+e(item.topic)+'</strong><small>'+item.errors+
      (item.errors===1?' erro':' erros')+' com certeza · '+e(countText(item.items.size))+'</small></div>'+
      atlasButton('review-risk','Estudar',item.key,'ax-main')+'</article>').join('')+
    '</section>','Achei que sabia','atlas','atlas');
}

function atlasFusions(id) {
  const fusion=worldFusion(id);
  const all=Saga.fusionTerritories(data);
  const qualified=all.filter(Saga.qualifies);
  if(!fusion){
    return atlasShell('<section class="ax-screen saga-screen"><header class="saga-head"><p class="ax-caption">TREINO EM DUPLA</p><h1>Fusões</h1>'+
      '<p>Conquiste dois personagens do mesmo universo e alcance 60% de domínio em dois territórios.</p></header><div class="saga-fusions">'+
      Saga.fusions.map(item=>worldFusion(item.id)).map(item=>'<article>'+atlasImg(item.id,'',item.name)+'<div><h2>'+e(item.name)+'</h2><p>'+
        e(item.displayHeroes?item.displayHeroes.map(hero=>Worlds.hero(data.atlas,hero).name).join(' + '):
          item.heroes.map(hero=>Atlas.character(hero).name).join(' + '))+'</p>'+
        atlasLink('fusoes/'+item.id,'Ver fusão','ax-main')+'</div></article>').join('')+'</div></section>','Fusões','atlas','atlas');
  }
  const owned=fusion.heroes.every(hero=>Atlas.owns(data.atlas,hero));
  const pool=(data.atlas.fusions?.[id]?all:qualified).filter(t=>t.total>=1);
  const select=pool.map(t=>[t.key,t.name+' · '+Math.round(t.dominated*100/t.total)+'%']);
  return atlasShell('<section class="ax-screen saga-screen"><header class="saga-head"><p class="ax-caption">FUSÃO</p><h1>'+e(fusion.name)+'</h1></header>'+
    '<figure class="saga-fusion-art">'+atlasImg(id,'',fusion.name)+'</figure>'+
    (owned&&pool.length>=2?'<div class="saga-form"><label>Primeiro território<select id="fusion-territory-a" class="field">'+
      options(select,pool[0].key)+'</select></label><label>Segundo território<select id="fusion-territory-b" class="field">'+
      options(select,pool[1].key)+'</select></label>'+
      atlasButton('fusion-start','Iniciar fusão · até 20 cartões',id,'ax-main')+atlasButton('fusion-simple','Dupla simplificada',id,'ax-sub')+'</div>':
      '<p>'+(!owned?'Conquiste '+e(fusion.heroes.map(hero=>Atlas.character(hero).name).join(' e '))+'.':
        'Alcance 60% de domínio em dois territórios, com pelo menos cinco cartões distintos em cada.')+'</p>')+
    '</section>','Fusões','atlas','fusoes');
}
