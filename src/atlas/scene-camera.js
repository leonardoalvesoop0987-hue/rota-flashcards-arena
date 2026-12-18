// A câmera guarda apenas enquadramento de interface durante a navegação.
const SceneCamera=(()=>{
  const positions=new Map();
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  function zoomAt(state,scale,x=0,y=0){
    const next=clamp(scale,1,3),ratio=next/state.scale;
    return {...state,scale:next,x:x-(x-state.x)*ratio,y:y-(y-state.y)*ratio};
  }
  function bounds(state,pw,ph,vw,vh){
    const x=Math.max(0,(pw*state.scale-vw)/2),y=Math.max(0,(ph*state.scale-vh)/2);
    return {...state,x:clamp(state.x,-x,x),y:clamp(state.y,-y,y)};
  }
  function init(root){
    for(const scene of root.querySelectorAll('.scene-camera')){
      const viewport=scene.querySelector('.camera-viewport'),plane=scene.querySelector('.camera-plane');
      const id=scene.dataset.scene,tools=scene.querySelector('.camera-tools');
      let state={scale:1,x:0,y:0,...positions.get(id)},expanded=false,gesture=null;
      const pointers=new Map();
      function paint(){
        if(!expanded){plane.style.transform='';return;}
        state=bounds(state,plane.offsetWidth,plane.offsetHeight,viewport.clientWidth,viewport.clientHeight);
        plane.style.transform='translate('+state.x+'px,'+state.y+'px) scale('+state.scale+')';positions.set(id,{...state});
      }
      function setExpanded(next){
        expanded=next;scene.classList.toggle('camera-expanded',next);
        tools.querySelector('[data-camera="expand"]').textContent=next?'Fechar mapa ampliado':'Ampliar mapa';
        if(!next){pointers.clear();gesture=null;plane.style.transform='';}
        requestAnimationFrame(()=>{paint();if(next)viewport.focus();else tools.querySelector('[data-camera="expand"]').focus();});
      }
      function change(scale,x=0,y=0){state=zoomAt(state,scale,x,y);paint();}
      const point=(x,y)=>{const r=viewport.getBoundingClientRect();return {x:x-r.left-r.width/2,y:y-r.top-r.height/2};};
      function measure(){
        const p=[...pointers.values()];
        return p.length>1?{x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2,d:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)}:p.length?{...p[0],d:0}:null;
      }
      tools.addEventListener('click',ev=>{
        const action=ev.target.closest('[data-camera]')?.dataset.camera;if(!action)return;
        if(action==='expand')return setExpanded(!expanded);
        if(!expanded)setExpanded(true);
        if(action==='center'){state={scale:1,x:0,y:0};paint();}
        else change(state.scale*(action==='in'?1.35:1/1.35));
      });
      viewport.addEventListener('keydown',ev=>{
        if(!expanded||ev.target!==viewport)return;
        const delta={ArrowLeft:[32,0],ArrowRight:[-32,0],ArrowUp:[0,32],ArrowDown:[0,-32]}[ev.key];
        if(delta){ev.preventDefault();state.x+=delta[0];state.y+=delta[1];paint();}
        else if(['+','=','-','Home'].includes(ev.key)){ev.preventDefault();
          if(ev.key==='Home'){state={scale:1,x:0,y:0};paint();}else change(state.scale*(ev.key==='-'?1/1.35:1.35));}
      });
      scene.addEventListener('keydown',ev=>{if(expanded&&ev.key==='Escape'){ev.preventDefault();setExpanded(false);}});
      viewport.addEventListener('wheel',ev=>{
        if(!expanded&&!ev.ctrlKey)return;ev.preventDefault();if(!expanded)setExpanded(true);
        const p=point(ev.clientX,ev.clientY);change(state.scale*Math.exp(-ev.deltaY*.002),p.x,p.y);
      },{passive:false});
      viewport.addEventListener('pointerdown',ev=>{
        if(!expanded||ev.target.closest('button,a'))return;
        pointers.set(ev.pointerId,point(ev.clientX,ev.clientY));viewport.setPointerCapture(ev.pointerId);gesture=measure();
      });
      viewport.addEventListener('click',ev=>{
        const link=ev.target.closest('a[data-detail-title]');
        if(!link||ev.ctrlKey||ev.metaKey||ev.shiftKey||ev.altKey)return;
        ev.preventDefault();actionEvent(()=>cityAction('map-preview',JSON.stringify([
          link.getAttribute('href').slice(1),link.dataset.detailTitle,link.dataset.detailNote])));
      });
      viewport.addEventListener('pointermove',ev=>{
        if(!pointers.has(ev.pointerId))return;
        const prev=gesture;pointers.set(ev.pointerId,point(ev.clientX,ev.clientY));const next=measure();
        if(!prev||!next)return;
        if(prev.d&&next.d)state=zoomAt(state,state.scale*next.d/prev.d,prev.x,prev.y);
        state.x+=next.x-prev.x;state.y+=next.y-prev.y;gesture=next;paint();
      });
      const end=ev=>{pointers.delete(ev.pointerId);gesture=measure();};
      viewport.addEventListener('pointerup',end);viewport.addEventListener('pointercancel',end);
    }
  }
  return {init,zoomAt,bounds};
})();
