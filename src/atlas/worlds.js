const Worlds=(()=>{
  const mobileMapLayout={
    points:[[74,18],[75,36],[25,39],[50,51],[25,64],[75,83],[25,83]],
    path:[[48,90],[47,75],[43,63],[50,51],[39,35],[74,18]]
  };
  const mapLayouts={
    fiscal:{points:[[72,19],[81,47],[62,62],[48,45],[29,63],[73,85],[23,84]],
      path:[[36,88],[39,76],[52,65],[48,45],[59,34],[72,19]]},
    operacao:{points:[[49,32],[80,38],[83,70],[55,60],[24,45],[47,86],[17,72]],
      path:[[31,79],[33,65],[45,58],[55,60],[80,38],[49,32]]}
  };
  const classes=['rota','lume','dorso','vertice','guara','bento','nara'];
  const police=[
    ['pf','Polícia Federal'],['prf','Polícia Rodoviária Federal'],['pp','Polícia Penal'],['pm','Polícia Militar'],['pc','Polícia Civil']
  ].map(([id,name])=>({id,name,art:id}));
  const fiscal=[{id:'fiscal-1',name:'Cifra · Paulo Nunes',art:'fiscal-1'},{id:'fiscal-2',name:'Prisma · Maya Prado',art:'fiscal-2'},{id:'fiscal-3',name:'Nexo · Augusto Reis',art:'fiscal-3'}];
  const packs={
    aurora:{name:'Atlas da Aurora',terms:{world:'Reino',territory:'Território',fight:'Duelo',form:'Transformação',energy:'Ki',fusion:'Fusão'},
      capabilities:{supernaturalEffects:true,wardrobe:true,avatarVariants:false,vehicles:false,baseUpgrades:false},
      avatars:classes.map(id=>({id,name:Atlas.character(id).name,art:id})),mapping:classes},
    operacao:{name:'Operação Rota',terms:{world:'Distrito',territory:'Setor',fight:'Operação',form:'Graduação',energy:'Foco',fusion:'Força-tarefa'},
      capabilities:{supernaturalEffects:false,wardrobe:false,avatarVariants:true,vehicles:true,baseUpgrades:true},
      avatars:police,mapping:['pf','pc','pp','prf','pm','pm','pf']},
    fiscal:{name:'Código Fiscal',terms:{world:'Jurisdição',territory:'Setor',fight:'Caso',form:'Evolução',energy:'Energia',fusion:'Auditoria integrada'},
      capabilities:{supernaturalEffects:true,wardrobe:false,avatarVariants:false,vehicles:true,baseUpgrades:true},
      avatars:fiscal,mapping:['fiscal-1','fiscal-2','fiscal-3','fiscal-3','fiscal-2','fiscal-1','fiscal-3']}
  };
  const careers=[['geral','Geral'],['policial','Policial'],['fiscal','Fiscal'],['administrativa','Administrativa'],['tribunais','Tribunais'],['outras','Outras']];
  const experiences=['full','light','conventional'];
  function ensure(a){
    if(a.version!==2&&a.version!==3)throw Error('Versão Atlas incompatível.');
    a.rpg??={};const r=a.rpg;r.career??={id:'geral',label:''};r.preferences??={};
    const p=r.preferences;
    p.universeId??='aurora';p.experience??='full';p.goalCards??=20;p.animations??=true;p.sound??=true;
    p.policeAvatarVariantByCareer??={};
    for(const h of police)p.policeAvatarVariantByCareer[h.id]??='m';
    r.version??=1;a.version=3;return r;
  }
  const preferences=a=>ensure(a).preferences;
  const pack=a=>packs[preferences(a).universeId]??packs.aurora;
  function hero(a,id,packId=preferences(a).universeId,variants=preferences(a).policeAvatarVariantByCareer){
    const w=packs[packId]??pack(a),i=classes.indexOf(id);
    const avatar=w.avatars.find(h=>h.id===w.mapping[i])??w.avatars[0];
    const variant=w.capabilities.avatarVariants?variants[avatar.id]:'';
    return {...avatar,canonical:classes[i]??classes[0],variant,asset:avatar.art+(variant?'-'+variant:'')};
  }
  function fusionPair(a,id,original){
    if(preferences(a).universeId!=='fiscal')return original;
    return ({rotara:['rota','lume'],beijaruja:['rota','vertice'],capitatu:['lume','dorso']})[id]??original;
  }
  function select(a,{universeId,experience,career,variant,goalCards}){
    const r=ensure(a),p=r.preferences;
    if(universeId!==undefined){if(!Object.hasOwn(packs,universeId))throw Error('Universo inválido.');p.universeId=universeId;}
    if(experience!==undefined){if(!experiences.includes(experience))throw Error('Experiência inválida.');p.experience=experience;}
    if(career!==undefined){
      if(!careers.some(([id])=>id===career.id))throw Error('Carreira inválida.');
      const label=String(career.label??'').trim().slice(0,120);
      if(career.id==='outras'&&!label)throw Error('Informe o nome da carreira.');
      r.career={id:career.id,label};
    }
    if(variant!==undefined){
      if(!police.some(h=>h.id===variant.id)||!['m','f'].includes(variant.value))throw Error('Aparência inválida.');
      p.policeAvatarVariantByCareer[variant.id]=variant.value;
    }
    if(goalCards!==undefined){
      if(!Number.isInteger(goalCards)||goalCards<5||goalCards>100)throw Error('Meta inválida.');
      p.goalCards=goalCards;
    }
    return p;
  }
  function validate(a){
    const r=a.rpg,p=r?.preferences;
    return !!r&&r.version===1&&careers.some(([id])=>id===r.career?.id)&&typeof r.career.label==='string'&&
      Object.hasOwn(packs,p?.universeId)&&experiences.includes(p.experience)&&Number.isInteger(p.goalCards)&&p.goalCards>=5&&p.goalCards<=100&&
      typeof p.animations==='boolean'&&typeof p.sound==='boolean'&&police.every(h=>['m','f'].includes(p.policeAvatarVariantByCareer?.[h.id]));
  }
  return {classes,packs,careers,experiences,ensure,preferences,pack,hero,fusionPair,select,validate,mapLayouts,mobileMapLayout};
})();
