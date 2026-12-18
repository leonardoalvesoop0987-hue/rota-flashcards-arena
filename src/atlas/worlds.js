const Worlds=(()=>{
  const careers=[['geral','Geral'],['policial','Policial'],['fiscal','Fiscal'],['administrativa','Administrativa'],['tribunais','Tribunais'],['outras','Outras']];
  const experiences=['full','light','conventional'];
  function ensure(a){
    if(a.version!==2&&a.version!==3)throw Error('Versão Atlas incompatível.');
    a.rpg??={};const r=a.rpg;r.career??={id:'geral',label:''};r.preferences??={};
    const p=r.preferences;
    if(p.universeId===undefined||['fiscal','operacao'].includes(p.universeId))p.universeId='aurora';
    p.experience??='full';p.goalCards??=20;p.animations??=true;p.sound??=true;
    r.version??=1;a.version=3;return r;
  }
  const preferences=a=>ensure(a).preferences;
  function select(a,{experience,career,goalCards}){
    const r=ensure(a),p=r.preferences;
    if(experience!==undefined){if(!experiences.includes(experience))throw Error('Experiência inválida.');p.experience=experience;}
    if(career!==undefined){
      if(!careers.some(([id])=>id===career.id))throw Error('Carreira inválida.');
      const label=String(career.label??'').trim().slice(0,120);
      if(career.id==='outras'&&!label)throw Error('Informe o nome da carreira.');
      r.career={id:career.id,label};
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
      p?.universeId==='aurora'&&experiences.includes(p.experience)&&Number.isInteger(p.goalCards)&&p.goalCards>=5&&p.goalCards<=100&&
      typeof p.animations==='boolean'&&typeof p.sound==='boolean';
  }
  return {name:'Atlas da Aurora',careers,experiences,ensure,preferences,select,validate};
})();
