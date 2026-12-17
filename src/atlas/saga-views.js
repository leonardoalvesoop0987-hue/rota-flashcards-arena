function atlasWanted() {
  const hunted=Saga.wanted(data);
  const cards=hunted.map(v=>'<article class="saga-poster" data-rank="'+v.rank+'"><div class="saga-villain" aria-hidden="true" style="--col:'+
    (v.portrait%4)*100/3+'%;--row:'+Math.floor(v.portrait/4)*50+'%"></div><div class="saga-poster-copy"><p class="ax-caption">NÍVEL '+v.rank+
    '</p><h2>'+e(v.name)+'</h2><p>'+v.errors+' erros · '+v.left+(v.left===1?' dia de acerto faltando':' dias de acerto faltando')+
    '</p></div></article>').join('');
  return atlasShell('<section class="ax-screen saga-screen"><header class="saga-head"><p class="ax-caption">QUADRO DO ATLAS</p><h1>Procurados</h1><p>'+
    (hunted.length?'Acerte o cartão em três dias diferentes para derrubar seu vilão.':'Quando você errar o mesmo cartão objetivo três vezes, ele vai aparecer aqui.')+
    '</p></header>'+(hunted.length?atlasButton('hunt','Caçar · '+countText(hunted.length),'','ax-main')+
    '<div class="saga-posters">'+cards+'</div>':atlasLink('baralhos','Estudar cartões','ax-main'))+'</section>','Procurados','atlas','atlas');
}
