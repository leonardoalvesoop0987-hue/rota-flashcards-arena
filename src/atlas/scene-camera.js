// A câmera guarda apenas enquadramento de interface durante a navegação.
const SceneCamera=(()=>{
  const positions=new Map(),returns=new Map();
  let labelObservers=[],focusListeners=null;
  function fitLabels(plane){
    const nodes=[...plane.querySelectorAll('.city-node')];if(!nodes.length)return;
    let signature='',frame=0;
    function check(){
      cancelAnimationFrame(frame);
      frame=requestAnimationFrame(()=>{
        const next=plane.offsetWidth+'/'+getComputedStyle(nodes[0]).fontSize;
        if(next===signature)return;
        signature=next;delete plane.dataset.labelLayout;
        const outer=plane.getBoundingClientRect(),boxes=nodes.map(n=>n.getBoundingClientRect());
        const outside=boxes.some(r=>r.left<outer.left-1||r.right>outer.right+1||r.top<outer.top-1||r.bottom>outer.bottom+1);
        const overlap=boxes.some((a,i)=>boxes.slice(i+1).some(b=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top));
        if(outside||overlap)plane.dataset.labelLayout='flow';
      });
    }
    if(typeof ResizeObserver!=='undefined'){
      const observer=new ResizeObserver(check);observer.observe(plane);nodes.forEach(n=>observer.observe(n));labelObservers.push(observer);
    }
    for(const image of plane.querySelectorAll('img'))if(!image.complete)
      image.addEventListener('load',()=>{signature='';check();},{once:true});
    check();
  }
  function targetKey(node){
    const item=node?.closest('a[data-detail-title],button[data-act="city-destination"]');
    return item?(item.getAttribute('href')??'city:'+item.dataset.value):null;
  }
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
    focusListeners?.abort();
    labelObservers.forEach(o=>o.disconnect());labelObservers=[];
    const scenes=root.querySelectorAll('.scene-camera');if(!scenes.length)return;
    focusListeners=new AbortController();
    for(const scene of scenes){
      const viewport=scene.querySelector('.camera-viewport'),plane=scene.querySelector('.camera-plane');
      if(plane.matches('.city-scene'))fitLabels(plane);
      const id=scene.dataset.scene,tools=scene.querySelector('.camera-tools');
      const saved=positions.get(id);
      let state={scale:1,x:0,y:0,...saved},expanded=!!saved?.expanded,gesture=null,dragged=false;
      delete state.expanded;
      const pointers=new Map();
      const remember=()=>positions.set(id,{...state,expanded});
      function paint(){
        if(!expanded){plane.style.transform='';remember();return;}
        state=bounds(state,plane.offsetWidth,plane.offsetHeight,viewport.clientWidth,viewport.clientHeight);
        plane.style.transform='translate('+state.x+'px,'+state.y+'px) scale('+state.scale+')';remember();
      }
      function setExpanded(next,focus=true){
        expanded=next;scene.classList.toggle('camera-expanded',next);
        const toggle=tools.querySelector('[data-camera="expand"]');
        toggle.textContent=next?'Fechar mapa ampliado':'Ampliar mapa';
        toggle.setAttribute('aria-expanded',String(next));
        if(next){scene.setAttribute('role','dialog');scene.setAttribute('aria-modal','true');}
        else {scene.removeAttribute('role');scene.removeAttribute('aria-modal');}
        if(!next){pointers.clear();gesture=null;plane.style.transform='';}
        remember();
        requestAnimationFrame(()=>{if(!scene.isConnected)return;paint();if(focus){if(next)viewport.focus();else tools.querySelector('[data-camera="expand"]').focus();}});
      }
      const controls=()=>[viewport,...viewport.querySelectorAll('a[href],button,[tabindex]'),...tools.querySelectorAll('button')]
        .filter(n=>!n.disabled&&n.tabIndex>=0&&n.getClientRects().length);
      const modalAbove=()=>!!document.querySelector('dialog[open]');
      document.addEventListener('keydown',ev=>{
        if(!expanded||!scene.isConnected||modalAbove())return;
        if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();setExpanded(false);return;}
        if(ev.key!=='Tab')return;
        const list=controls(),index=list.indexOf(document.activeElement);
        if(index<0||ev.shiftKey&&index===0||!ev.shiftKey&&index===list.length-1){
          ev.preventDefault();(ev.shiftKey?list.at(-1):list[0])?.focus();
        }
      },{capture:true,signal:focusListeners.signal});
      document.addEventListener('focusin',ev=>{
        if(expanded&&scene.isConnected&&!modalAbove()&&!scene.contains(ev.target))viewport.focus();
      },{signal:focusListeners.signal});
      const restore=returns.get(id);
      if(expanded)setExpanded(true,false);
      if(restore){
        const item=[...viewport.querySelectorAll('a[data-detail-title],button[data-act="city-destination"]')].find(n=>targetKey(n)===restore);
        if(item)requestAnimationFrame(()=>{
          if(!item.isConnected)return;
          item.focus({preventScroll:false});
          if(document.activeElement===item)returns.delete(id);
        });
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
      viewport.addEventListener('wheel',ev=>{
        if(!expanded&&!ev.ctrlKey)return;ev.preventDefault();if(!expanded)setExpanded(true);
        const p=point(ev.clientX,ev.clientY);change(state.scale*Math.exp(-ev.deltaY*.002),p.x,p.y);
      },{passive:false});
      viewport.addEventListener('pointerdown',ev=>{
        if(!expanded)return;
        if(!pointers.size)dragged=false;
        pointers.set(ev.pointerId,point(ev.clientX,ev.clientY));
        if(!ev.target.closest('button,a'))viewport.setPointerCapture(ev.pointerId);
        gesture=measure();
      });
      viewport.addEventListener('click',ev=>{
        if(dragged){ev.preventDefault();ev.stopImmediatePropagation();dragged=false;return;}
        const target=targetKey(ev.target);if(target)returns.set(id,target);
      },true);
      viewport.addEventListener('focusin',ev=>{
        if(!expanded||ev.target===viewport)return;
        const v=viewport.getBoundingClientRect(),r=ev.target.getBoundingClientRect();
        if(r.left<v.left||r.right>v.right||r.top<v.top||r.bottom>v.bottom){
          state.x+=v.left+v.width/2-r.left-r.width/2;
          state.y+=v.top+v.height/2-r.top-r.height/2;paint();
        }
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
        if(Math.hypot(next.x-prev.x,next.y-prev.y)>3||pointers.size>1||dragged){
          dragged=true;if(!viewport.hasPointerCapture(ev.pointerId))viewport.setPointerCapture(ev.pointerId);
        }else return;
        if(prev.d&&next.d)state=zoomAt(state,state.scale*next.d/prev.d,prev.x,prev.y);
        state.x+=next.x-prev.x;state.y+=next.y-prev.y;gesture=next;paint();
      });
      const end=ev=>{pointers.delete(ev.pointerId);gesture=measure();};
      viewport.addEventListener('pointerup',end);viewport.addEventListener('pointercancel',end);
    }
  }
  return {init,zoomAt,bounds};
})();
