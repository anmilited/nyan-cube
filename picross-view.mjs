// Picross viewport only. No game state, storage, solution or bomb access.
export const CELL=40;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// One run = one chip. Keep dimension math and rendered geometry in sync.
export const HINT_CHIP={single:24,double:34,height:22,gap:3,padding:5,border:2};
export function hintChipWidth(value){return String(value).length>1?HINT_CHIP.double:HINT_CHIP.single}
export function hintRunExtent(values,vertical=false){
 const count=values.length,c=HINT_CHIP;
 return (vertical?count*c.height:values.reduce((sum,v)=>sum+hintChipWidth(v),0))+Math.max(0,count-1)*c.gap+2*c.padding+c.border;
}
export function metrics(n,hints){
 return {n,left:Math.max(hintRunExtent([0]),...hints.rows.map(v=>hintRunExtent(v))),top:Math.max(hintRunExtent([0],true),...hints.cols.map(v=>hintRunExtent(v,true))),side:n*CELL};
}
export function appendHintChips(parent,values,create=()=>document.createElement('span')){
 for(const v of values){
  const chip=create();chip.className='smart-hint-chip';chip.textContent=String(v);
  chip.style.width=hintChipWidth(v)+'px';chip.style.height=HINT_CHIP.height+'px';parent.append(chip);
 }
}
export function limits(m,w,h){
 const fit=Math.max(.0001,Math.min(w/(m.left+m.side),h/(m.top+m.side),1.6));
 // Keep both hint strips readable and leave room for at least two cells.
 const max=Math.max(fit,Math.min(Math.max(fit*3,1.2),w/(m.left+2*CELL),h/(m.top+2*CELL),3));
 return {fit,max};
}
export function layout(m,w,h,z,x=0,y=0){
 const left=m.left*z,top=m.top*z,side=m.side*z;
 const bw=Math.max(0,Math.min(side,w-left)),bh=Math.max(0,Math.min(side,h-top));
 return {left,top,side,bw,bh,ox:Math.max(0,(w-left-side)/2),oy:Math.max(0,(h-top-side)/2),x:clamp(x,0,Math.max(0,side-bw)),y:clamp(y,0,Math.max(0,side-bh)),z};
}
export function reanchor(m,w,h,old,z,from,to){
 const next=layout(m,w,h,z);
 const cx=clamp(from.x-old.ox-old.left,0,old.bw),cy=clamp(from.y-old.oy-old.top,0,old.bh);
 return layout(m,w,h,z,(old.x+cx)*z/old.z-(to.x-next.ox-next.left),(old.y+cy)*z/old.z-(to.y-next.oy-next.top));
}
export function createGesture({tap,change,pan,now=()=>performance.now()}){
 const points=new Map();let candidate=null,blocked=false,previous=null,drag=null;
 const pair=()=>{const [a,b]=points.values();return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}};
 return {
  down(id,p,cell,mousePan=false){if(points.has(id))return;points.set(id,p);
   if(points.size===1){candidate=cell===null||mousePan?null:{id,p,cell,t:now()};drag=mousePan?{id,p}:null;blocked=mousePan}
   else{candidate=null;drag=null;blocked=true;previous=points.size===2?pair():null}
  },
  move(id,p){if(!points.has(id))return;points.set(id,p);
   if(points.size===2){const q=pair();if(previous)change(q.d/previous.d,previous,q);previous=q;return}
   if(points.size!==1)return;
   if(candidate&&Math.hypot(p.x-candidate.p.x,p.y-candidate.p.y)>7){candidate=null;blocked=true}
   if(drag?.id===id){pan(p.x-drag.p.x,p.y-drag.p.y);drag.p=p}
  },
  up(id,p,cell,cancel=false){if(!points.has(id))return false;
   const c=candidate,valid=!cancel&&!blocked&&points.size===1&&c?.id===id&&c.cell===cell&&now()-c.t<=600&&Math.hypot(p.x-c.p.x,p.y-c.p.y)<=7;
   points.delete(id);candidate=null;drag=null;if(points.size>=2)previous=pair();else previous=null;
   if(!points.size)blocked=false;else blocked=true;
   if(valid)tap(c.cell);return valid;
  },
  invalidate(){candidate=null;drag=null;previous=null;blocked=points.size>0},
  reset(){points.clear();candidate=null;drag=null;previous=null;blocked=false},
  has:id=>points.has(id),get active(){return points.size>0}
 };
}
export function createPicrossView({dialog,viewport,grid,rowTrack,colTrack,corner,rowsPane,colsPane,cellsPane,fitButton,minus,plus,zoomLabel,onTap,onClose,canTap}){
 let model=null,geo=null,fitMode=true,raf=0,resizeRaf=0,observer=null,opened=false,key=null,buttons=[],lastPointer=-Infinity,focusBefore=null,controlBlocked=false,controlUntil=-Infinity;const controlIds=new Set();
 const pos=e=>{const b=viewport.getBoundingClientRect();return {x:e.clientX-b.left,y:e.clientY-b.top}};
 const cellOf=target=>{const b=target?.closest?.('[data-pic-cell]');return b&&grid.contains(b)?Number(b.dataset.picCell):null};
 const active=()=>opened&&dialog.open&&canTap();
 const w=()=>Math.max(1,viewport.clientWidth-2),h=()=>Math.max(1,viewport.clientHeight-2);
 const setRect=(e,x,y,width,height)=>Object.assign(e.style,{left:x+'px',top:y+'px',width:width+'px',height:height+'px'});
 function draw(){
  if(!opened||!geo)return;const a=geo;
  setRect(corner,a.ox,a.oy,a.left,a.top);
  setRect(colsPane,a.ox+a.left,a.oy,a.bw,a.top);
  setRect(rowsPane,a.ox,a.oy+a.top,a.left,a.bh);
  setRect(cellsPane,a.ox+a.left,a.oy+a.top,a.bw,a.bh);
  grid.style.transform='translate('+(-a.x)+'px,'+(-a.y)+'px) scale('+a.z+')';
  rowTrack.style.transform='translateY('+(-a.y)+'px) scale('+a.z+')';
  colTrack.style.transform='translateX('+(-a.x)+'px) scale('+a.z+')';
  const {fit,max}=limits(model,w(),h());zoomLabel.textContent=Math.round(a.z/fit*100)+'%';fitButton.setAttribute('aria-pressed',String(fitMode));minus.disabled=a.z<=fit+.0001;plus.disabled=a.z>=max-.0001;
 }
 function schedule(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;draw()})}
 function center(a=geo){return {x:a.ox+a.left+a.bw/2,y:a.oy+a.top+a.bh/2}}
 function fit(){if(!model||!opened)return;fitMode=true;geo=layout(model,w(),h(),limits(model,w(),h()).fit);schedule()}
 function zoom(factor,from=center(),to=from){if(!geo||!active())return;const l=limits(model,w(),h()),z=clamp(geo.z*factor,l.fit,l.max);fitMode=Math.abs(z-l.fit)<.0001;geo=fitMode?layout(model,w(),h(),l.fit):reanchor(model,w(),h(),geo,z,from,to);schedule()}
 function pan(dx,dy){if(!geo||!active()||fitMode)return;geo=layout(model,w(),h(),geo.z,geo.x-dx,geo.y-dy);schedule()}
 const gesture=createGesture({tap:i=>{if(active())onTap(i)},change:(f,a,b)=>zoom(f,a,b),pan});
 function invalidate(){gesture.invalidate()}
 function measure(){
  if(!opened||!model)return;invalidate();
  const vv=window.visualViewport;
  if(vv&&Math.abs(vv.scale-1)<.01){dialog.style.setProperty('--pic-vw',vv.width+'px');dialog.style.setProperty('--pic-vh',vv.height+'px');dialog.style.setProperty('--pic-vx',vv.offsetLeft+'px');dialog.style.setProperty('--pic-vy',vv.offsetTop+'px')}
  else for(const k of ['--pic-vw','--pic-vh','--pic-vx','--pic-vy'])dialog.style.removeProperty(k);
  if(fitMode||!geo){fit();return}
  const old=geo,l=limits(model,w(),h()),z=clamp(old.z,l.fit,l.max),next=layout(model,w(),h(),z);
  geo=reanchor(model,w(),h(),old,z,center(old),center(next));fitMode=Math.abs(z-l.fit)<.0001;schedule();
 }
 function resize(){if(!resizeRaf)resizeRaf=requestAnimationFrame(()=>{resizeRaf=0;measure()})}
 function releaseAll(){gesture.reset();controlIds.clear();controlBlocked=false;controlUntil=-Infinity;lastPointer=-Infinity}
 function build(n,hints){
  model=metrics(n,hints);const m=model;grid.replaceChildren();rowTrack.replaceChildren();colTrack.replaceChildren();buttons=[];
  grid.style.width=m.side+'px';grid.style.height=m.side+'px';grid.style.gridTemplateColumns='repeat('+n+','+CELL+'px)';grid.style.gridTemplateRows='repeat('+n+','+CELL+'px)';
  rowTrack.style.width=m.left+'px';rowTrack.style.height=m.side+'px';colTrack.style.width=m.side+'px';colTrack.style.height=m.top+'px';
  for(const track of [rowTrack,colTrack]){track.style.setProperty('--hint-gap',HINT_CHIP.gap+'px');track.style.setProperty('--hint-padding',HINT_CHIP.padding+'px')}
  const clue=(values,vertical,i)=>{const e=document.createElement('div');e.className='smart-clue '+(vertical?'smart-col':'smart-row')+(n>=10&&(i+1)%5===0?' major':'');e.style[vertical?'width':'height']=CELL+'px';e.style[vertical?'height':'width']=(vertical?m.top:m.left)+'px';appendHintChips(e,values);return e};
  hints.rows.forEach((v,i)=>rowTrack.append(clue(v,false,i)));hints.cols.forEach((v,i)=>colTrack.append(clue(v,true,i)));
  for(let i=0;i<n*n;i++){const b=document.createElement('button');b.type='button';b.dataset.picCell=String(i);b.className='smart-cell'+(n>=10&&(i%n+1)%5===0?' major-r':'')+(n>=10&&(Math.floor(i/n)+1)%5===0?' major-b':'');b.setAttribute('aria-label',(Math.floor(i/n)+1)+'行 '+(i%n+1)+'列');grid.append(b);buttons.push(b)}
  corner.textContent=n+'×'+n;
 }
 function render({id,n,hints,filled,marked}){
  if(id!==key||!model){key=id;build(n,hints);fitMode=true;geo=null;measure()}
  buttons.forEach((b,i)=>{const f=!!filled[i],m=!!marked?.has(i);b.classList.toggle('filled',f);b.classList.toggle('tentative',m);b.textContent=f?'●':m?'＋':'';b.setAttribute('aria-pressed',String(marked?m:f))});
 }
 function open(){if(opened)return;focusBefore=document.activeElement;dialog.hidden=false;dialog.showModal();opened=true;key=null;geo=null;model=null;fitMode=true;releaseAll();document.documentElement.classList.add('picross-open');window.addEventListener('resize',resize);window.visualViewport?.addEventListener('resize',resize);window.visualViewport?.addEventListener('scroll',resize);if(typeof ResizeObserver!=='undefined'){observer=new ResizeObserver(resize);observer.observe(viewport)}}
 function close(){if(!opened)return;opened=false;releaseAll();if(raf)cancelAnimationFrame(raf);if(resizeRaf)cancelAnimationFrame(resizeRaf);raf=resizeRaf=0;observer?.disconnect();observer=null;window.removeEventListener('resize',resize);window.visualViewport?.removeEventListener('resize',resize);window.visualViewport?.removeEventListener('scroll',resize);document.documentElement.classList.remove('picross-open');dialog.close();dialog.hidden=true;key=null;geo=null;model=null;if(focusBefore?.isConnected)focusBefore.focus({preventScroll:true});focusBefore=null}
 // Capture a second finger even when it lands outside the board. All fingers
 // must be released before another tap. Only deliberate mouse shift/middle drag pans.
 dialog.addEventListener('pointerdown',e=>{
  if(!active())return;
  if(e.pointerType==='mouse'&&![0,1].includes(e.button))return;
  if(!viewport.contains(e.target)&&!gesture.active){controlIds.add(e.pointerId);if(controlIds.size>1){controlBlocked=true;controlUntil=performance.now()+450;e.preventDefault()}return}
  if(gesture.active||controlIds.size){controlBlocked=true;controlUntil=performance.now()+450}
  e.preventDefault();e.stopPropagation();lastPointer=performance.now();const cell=cellOf(e.target);
  gesture.down(e.pointerId,pos(e),cell,e.pointerType==='mouse'&&(e.shiftKey||e.button===1));if(controlIds.size)gesture.invalidate();
  try{viewport.setPointerCapture(e.pointerId)}catch{}
 },true);
 viewport.addEventListener('pointermove',e=>{if(!gesture.has(e.pointerId))return;e.preventDefault();gesture.move(e.pointerId,pos(e))});
 function finishControl(e){if(!controlIds.delete(e.pointerId))return;if(controlBlocked){controlUntil=performance.now()+450;e.preventDefault()}if(!controlIds.size&&!gesture.active)controlBlocked=false}
 for(const event of ['pointerup','pointercancel','lostpointercapture'])dialog.addEventListener(event,finishControl,true);
 function end(e){if(!gesture.has(e.pointerId))return;e.preventDefault();lastPointer=performance.now();if(controlBlocked)controlUntil=performance.now()+450;gesture.up(e.pointerId,pos(e),cellOf(document.elementFromPoint(e.clientX,e.clientY)),e.type!=='pointerup'||!active()||controlIds.size>0);if(!gesture.active&&!controlIds.size)controlBlocked=false}
 for(const name of ['pointerup','pointercancel','lostpointercapture'])viewport.addEventListener(name,end);
 dialog.addEventListener('click',e=>{
  if(!viewport.contains(e.target)&&(gesture.active||controlBlocked||performance.now()<controlUntil)&&e.detail!==0){e.preventDefault();e.stopImmediatePropagation();return}
  if(gesture.active||viewport.contains(e.target)){e.preventDefault();e.stopImmediatePropagation();const i=cellOf(e.target);if(!gesture.active&&active()&&i!==null&&e.detail===0&&!e.pointerType&&performance.now()-lastPointer>500)onTap(i)}
 },true);
 viewport.addEventListener('keydown',e=>{if(!active()||gesture.active)return;const i=cellOf(e.target);if(i!==null&&(e.key==='Enter'||e.key===' ')){e.preventDefault();if(!e.repeat)onTap(i)}});
 viewport.addEventListener('wheel',e=>{if(!active())return;e.preventDefault();gesture.invalidate();zoom(Math.exp(-e.deltaY*.002),pos(e))},{passive:false});
 dialog.addEventListener('cancel',e=>{e.preventDefault();if(active()&&!gesture.active)onClose()});
 fitButton.onclick=()=>{if(active()&&!gesture.active)fit()};minus.onclick=()=>{if(active()&&!gesture.active)zoom(1/1.25)};plus.onclick=()=>{if(active()&&!gesture.active)zoom(1.25)};
 return {open,close,render,get gesturing(){return gesture.active||controlBlocked}};
}
