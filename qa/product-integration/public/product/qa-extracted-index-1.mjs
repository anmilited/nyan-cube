
import {createMaouValidator} from './maou-save-validation.mjs';
import {createMaouProtection} from './maou-protection.mjs';
import {MAOU_LOCK} from './maou-reconcile.mjs';
import {createClearVault} from './maou-clear-vault.mjs';
import {openAdvancedPreview} from "./cloud-advanced-preview.mjs?v=0.5.0";
import {cubeSlots} from "./cloud-save-slots.mjs?v=0.6.0";
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js';
import {STAGES,COLORS,DIRS,fresh,step as normalStep,turnColor,unscrew as normalScrew,selfTest,migrate,picrossClues,tapPicross as normalPic,colorLocks,picrossLocks,setPractice,canUsePicross as normalCanPic,canUseScrew as normalCanScrew,canUseColor,HELP_LIMIT,helpExit,useHelp,canOpenColor as normalCanColor,colorReady as normalReady,turnColorPanel as normalColor} from './puzzle.mjs?v=0.2.6';
import {parseSeed} from './practice.mjs?v=0.6.0';
import {savedGenerator,validGenerator,nextGenerator,validFailedMarker} from './generation-version.mjs?v=0.6.0';
import {buildWoodSurface,assignWoodColors} from './wood-visual.mjs?v=0.3.1';
import {FLOORS,QUOTES,parseMaou,setMaou,freshMaou,validMaou,maouStep,maouFace,maouCanScrew,maouCanPic,maouCanColor,maouReady,maouColor,maouScrew,maouPic} from './maou.mjs?v=0.6.0';
import {migratePaw,stageBomb,revivePaw,acknowledgeGift,settleFloor} from './miracle-paw.mjs?v=0.5.0';
import {createPicrossView} from './picross-view.mjs?v=0.5.2';
if(new URLSearchParams(location.search).has('watch')){location.replace('./maou-watch.html'+location.search);await new Promise(()=>{})}
const debugMaou=new URLSearchParams(location.search).get('debug')==='maou';
const $=id=>document.getElementById(id), view=$('view'), store=debugMaou?'nyan-cube-debug-maou-v01':'nyan-cube-v01', portalURL='https://anmilited.github.io/nyan-portal/portal-sdk.js';
let sharedRelease=null;
if(!debugMaou&&navigator.locks?.request){const locked=await new Promise(resolve=>navigator.locks.request(MAOU_LOCK,{ifAvailable:true},async l=>{if(!l){resolve(false);return}globalThis.__nyanMaouLock=true;resolve(true);try{await new Promise(r=>sharedRelease=r)}finally{globalThis.__nyanMaouLock=false}}).catch(()=>{globalThis.__nyanMaouLock=false;resolve(false)}));if(!locked){$('status').textContent='別タブの保存確認が終わってから再読み込みしてください。';await new Promise(()=>{})}}
const bootSDK=debugMaou?null:await import(portalURL).catch(()=>null),bootPlayer=await bootSDK?.getPortalPlayer().catch(()=>null);
let runtimeReady=false,recoveryView=false,readonlyNavigation=false;
const cloudStore=debugMaou?null:await openAdvancedPreview({game:'cube',slots:cubeSlots(store),anchor:$('status')});
const saveStorage=cloudStore||localStorage;
let maouRaw=saveStorage.getItem(store+'-maou'),pawJob=null,pawDialogKind='',pawAction=null,pawSecondary=null,pawConflict=false,localRelease=null;
// A same-origin exclusive session prevents two updated local tabs from saving one run.
if(!cloudStore&&navigator.locks){const ok=await new Promise(resolve=>{navigator.locks.request('nyan-cube-session:'+store,{ifAvailable:true},async lock=>{if(!lock){resolve(false);return}resolve(true);await new Promise(r=>localRelease=r)}).catch(()=>resolve(false))});if(!ok){$('status').textContent='別タブでにゃんキューブが起動中です。先に閉じてから再読み込みしてください。';throw Error('CUBE_TAB_BUSY')}}
const safeRead=(k,f)=>{try{return JSON.parse(saveStorage.getItem(k))??f}catch{return f}},safeWrite=(k,v)=>{try{saveStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
let sdk=bootSDK,player=bootPlayer,s=null,selected=-1,unlocked=Math.min(4,Math.max(0,Number(safeRead(store+'-unlocked',0))||0)),pending=safeRead(store+'-pending',[]),sending=false;
let practicePanel=false,maouPanel=false,busy=false,orbitOnly=true;
const isMaou=()=>s?.stage===6,def=()=>STAGES[s.stage];
const maouOwner=cloudStore?.uid??bootPlayer?.uid??null;
const maouValidator=cloudStore?.maouValidator??createMaouValidator({uid:maouOwner});
const maouProtection=createMaouProtection({storage:localStorage,uid:maouOwner,validator:maouValidator,readActive:()=>saveStorage.getItem(store+'-maou'),writeActive:raw=>saveStorage.setItem(store+'-maou',raw),hasLock:()=>!!globalThis.__nyanMaouLock,assertOwner:()=>{if(sdk?.assertPortalOwner)sdk.assertPortalOwner(maouOwner);else if(maouOwner!==null)throw Error('OWNER_CHECK_UNAVAILABLE');if((player?.uid??null)!==maouOwner)throw Error('AUTH_CHANGED')}});
if(!debugMaou&&maouRaw!==null){try{const v=JSON.parse(maouRaw);await maouValidator.prepare(v);maouProtection.inspect(maouRaw);recoveryView=v.done===true&&JSON.parse(saveStorage.getItem(store+'-active')??'null')?.mode==='maou'}catch{const a=document.createElement('a');a.href='./maou-recovery.html';a.textContent='保存を比較して確認する';$('status').after(a);$('status').textContent='保存を変更せず停止しています。';await new Promise(()=>{})}}

const step=(v,i,d)=>v.stage===6?maouStep(STAGES[6],v,i,d):normalStep(v,i,d),unscrew=(v,i)=>v.stage===6?maouScrew(STAGES[6],v,i):normalScrew(v,i),tapPicross=(v,i,k)=>v.stage===6?maouPic(STAGES[6],v,i,k):normalPic(v,i,k),canUsePicross=(v,k)=>v.stage===6?maouCanPic(STAGES[6],v,k):normalCanPic(v,k),canUseScrew=(v,k)=>v.stage===6?maouCanScrew(STAGES[6],v,k):normalCanScrew(v,k),canOpenColor=(v,k)=>v.stage===6?maouCanColor(STAGES[6],v,k):normalCanColor(v,k),colorReady=(v,k)=>v.stage===6?maouReady(STAGES[6],v,k):normalReady(v,k),turnColorPanel=(v,i,k)=>v.stage===6?maouColor(STAGES[6],v,i,k):normalColor(v,i,k);
const maxZoom=()=>isMaou()?7:2.3;
const pawLocked=()=>!!pawJob||pawConflict||!!(isMaou()&&s.miraclePaw?.pendingRevive)||pawDialogKind==='gift';
let focusMode=false;
let yaw=.72,pitch=.52,zoom=1,panX=0,panY=0,panMode=false,mesh=[],screwMeshes=[],tiles=[],cluePlate=null,puzzlePlates=[],activePic=0,activeColor=-1,medal,celebration=null,dirty=true,tipTimer=0,previous=performance.now(),lastSave=0;
const colorSet=['#d84d54','#428ac9','#e7b92c','#64b45e'];
$('help-link').onclick=()=>{$('play-guide').open=true};
const scene=new T.Scene(),camera=new T.PerspectiveCamera(37,1,.1,350),renderer=new T.WebGLRenderer({antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=T.SRGBColorSpace;view.prepend(renderer.domElement);
scene.add(new T.HemisphereLight(0xfff7e9,0xb29a8a,1.55));const sun=new T.DirectionalLight(0xffecd3,2.05);sun.position.set(4,8,5);scene.add(sun);const fill=new T.DirectionalLight(0xddeaff,.85);fill.position.set(-4,1,-3);scene.add(fill);const rim=new T.DirectionalLight(0xffddb0,.45);rim.position.set(-2,5,-7);scene.add(rim);
const root=new T.Group();scene.add(root);
// Render-only inspection. Layer 1 = ghost wood; layer 2 = suppressed details.
const focusGhost=new T.MeshBasicMaterial({color:0x9a91ae,transparent:true,opacity:.055,depthWrite:false});const ray=new T.Raycaster(),vec=new T.Vector2(),geom=new T.BoxGeometry(.982,.982,.982),pickMat=new T.MeshBasicMaterial({visible:false});
// A shared seamless grain; piece UVs provide direction and offset variation.
const grain=document.createElement('canvas');grain.width=grain.height=512;const gc=grain.getContext('2d'),pixels=gc.createImageData(512,512);let grainSeed=7;
for(let y=0;y<512;y++)for(let x=0;x<512;x++){const u=x/512,v=y/512,t=2*Math.PI,warp=.020*Math.sin(t*(u*2+v))+.008*Math.sin(t*(u*5-v*2)),q=v+warp;
 grainSeed=(grainSeed*16807)%2147483647;const noise=(grainSeed/2147483647-.5)*3;
 const broad=3.6*Math.sin(t*q*5)+2.2*Math.sin(t*(q*13+Math.sin(t*u)*.25));
 const fibers=Math.pow(.5+.5*Math.sin(t*q*89),10)*5.5+Math.pow(.5+.5*Math.sin(t*(q*137+u*2)),12)*2;
 const light=249+broad-fibers+noise,k=(y*512+x)*4;pixels.data[k]=Math.min(255,light+3);pixels.data[k+1]=light;pixels.data[k+2]=light-5;pixels.data[k+3]=255;
}gc.putImageData(pixels,0,0);const tex=new T.CanvasTexture(grain);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
const stampGeom=new T.PlaneGeometry(.70,.70),stampMats=[];
for(const type of ['paw','cat']){
 const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.fillStyle='rgba(100,53,32,.67)';x.shadowColor='rgba(87,44,24,.23)';x.shadowBlur=2;
 if(type==='paw'){for(const [a,b,w,h] of [[64,83,26,19],[30,48,11,15],[51,31,11,15],[77,31,11,15],[98,48,11,15]]){x.beginPath();x.ellipse(a,b,w,h,0,0,Math.PI*2);x.fill()}}
 else{x.beginPath();x.moveTo(24,61);x.lineTo(23,22);x.quadraticCurveTo(23,16,30,20);x.lineTo(51,38);x.quadraticCurveTo(64,34,78,38);x.lineTo(99,20);x.quadraticCurveTo(106,16,105,23);x.lineTo(104,61);x.quadraticCurveTo(126,104,64,108);x.quadraticCurveTo(2,104,24,61);x.fill();x.globalCompositeOperation='destination-out';for(const a of [47,81]){x.beginPath();x.ellipse(a,73,4,5,0,0,Math.PI*2);x.fill()}x.beginPath();x.moveTo(60,83);x.lineTo(68,83);x.lineTo(64,87);x.closePath();x.fill()}
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;stampMats.push(new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.95,polygonOffset:true,polygonOffsetFactor:-1}));
}
function decoratePieces(st){
 const used=new Set(),occ=new Set(st.cells.flat().map(c=>c.join(','))),key=(c,n)=>c.join(',')+'/'+n.join(',');
 colorLocks(st).forEach(l=>{l.cells.forEach(c=>used.add(key(c,l.normal)));used.add(key(l.clueCell,l.clueNormal))});
 picrossLocks(st).forEach(l=>used.add(key(l.cell,l.normal)));st.screws.forEach(l=>used.add(key(l.cell,l.normal)));
 st.cells.forEach((cells,i)=>{if(st.practice&&i%2!==0)return;let added=0;const faces=[];for(const c of cells)for(const n of DIRS){if(!occ.has(c.map((v,j)=>v+n[j]).join(','))&&!used.has(key(c,n)))faces.push({c,n})}
 for(const f of faces){if(added>=1+(cells.length>18?1:0))break;if(added&&faces.length>5&&f.n.join(',')===faces[0].n.join(','))continue;const m=new T.Mesh(stampGeom,stampMats[(i+added)%2]);m.position.copy(pos(f.c)).addScaledVector(new T.Vector3(...f.n),.493);m.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(...f.n));m.userData={decoration:true,noPick:true};mesh[i].add(m);added++}
 });
}
const mats=[],selMats=[],woodMaterials=new Map(),maouMaterials=new Map();
const darkPalette=['#81719b','#9b667d','#746b85','#ae8968','#655d88','#a65e78','#687a91','#b5a16d','#a88abb','#76677c','#8f8098','#c08e9d'];
const maouBox=new T.BoxGeometry(.962,.962,.962);
function ensureMaterials(st){const colors=st.maou?st.cells.map((_,i)=>darkPalette[(i*7+st.floors[i]*3)%darkPalette.length]):assignWoodColors(st.cells);mats.length=0;selMats.length=0;for(const color of colors){const cache=st.maou?maouMaterials:woodMaterials;if(!cache.has(color)){const props={color,map:tex,roughness:.78,metalness:0,vertexColors:!st.maou};cache.set(color,[new T.MeshStandardMaterial(props),new T.MeshStandardMaterial({...props,roughness:.72,emissive:st.maou?0xdb8cff:0xffbd65,emissiveIntensity:.40})])}const [m,selected]=cache.get(color);mats.push(m);selMats.push(selected)}}
function woodGeometry(cells,size,index){const data=buildWoodSurface(cells,size,index),g=new T.BufferGeometry();for(const [name,arr,n] of [['position',data.positions,3],['normal',data.normals,3],['uv',data.uvs,2],['color',data.colors,3]])g.setAttribute(name,new T.BufferAttribute(arr,n));g.computeBoundingSphere();return g}

let axisMotion=null;
const axisTargets={'X+':[Math.PI/2,0],'X-':[-Math.PI/2,0],'Y+':[0,Math.PI/2],'Y-':[0,-Math.PI/2],'Z+':[0,0],'Z-':[Math.PI,0]};
const axisAllowed=()=>!!s&&!busy&&!s.done&&!s.failed&&!pawLocked()&&activeColor<0&&$('picross').hidden&&$('maou-transition').hidden&&$('medal').hidden;
function axisClose(){ $('axis-options').hidden=true;$('axis-toggle').setAttribute('aria-expanded','false')}
function cancelAxis(){axisMotion=null;axisClose()}
function axisDraw(){
 const inv=camera.quaternion.clone().invert(),colors=['#dc515b','#42a66d','#4f91e5'],axes=[];
 for(let i=0;i<3;i++)for(const sign of [1,-1]){const v=new T.Vector3(i===0?sign:0,i===1?sign:0,i===2?sign:0).applyQuaternion(inv);axes.push({x:50+v.x*32,y:50-v.y*32,z:v.z,label:'XYZ'[i]+(sign>0?'+':'−'),key:'XYZ'[i]+(sign>0?'+':'-'),color:colors[i],sign})}
 axes.sort((a,b)=>a.z-b.z);
 $('axis-svg').innerHTML='<circle cx="50" cy="50" r="3" fill="#b0a09c"/>'+axes.map(a=>'<g '+(Math.hypot(a.x-50,a.y-50)>17?'data-axis="'+a.key+'"':'')+' opacity="'+(a.sign>0?1:.65)+'"><path d="M50 50L'+a.x.toFixed(2)+' '+a.y.toFixed(2)+'" stroke="'+a.color+'" stroke-width="2.4" '+(a.sign<0?'stroke-dasharray="3 2"':'')+'/><circle cx="'+a.x.toFixed(2)+'" cy="'+a.y.toFixed(2)+'" r="9" fill="'+a.color+'"/><text x="'+a.x.toFixed(2)+'" y="'+(a.y+3).toFixed(2)+'" text-anchor="middle" font-size="9" font-weight="900" fill="white">'+a.label+'</text></g>').join('');
}
function axisStart(key){if(!axisAllowed()||!axisTargets[key])return;let [y,p]=axisTargets[key];if(key[0]==='Y')y=yaw;else y=yaw+Math.atan2(Math.sin(y-yaw),Math.cos(y-yaw));axisClose();
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||isMaou()&&$('maou-low').checked){axisMotion=null;yaw=y;pitch=p;updateCam();return}
 axisMotion={y0:yaw,p0:pitch,y,p,t:performance.now()};
}
function axisTick(now){if(!axisMotion)return;if(!axisAllowed()){cancelAxis();return}const a=axisMotion,t=Math.max(0,Math.min(1,(now-a.t)/300)),e=t*t*(3-2*t);yaw=a.y0+(a.y-a.y0)*e;pitch=a.p0+(a.p-a.p0)*e;updateCam();if(t===1)axisMotion=null}
$('axis-toggle').onclick=e=>{if(!axisAllowed())return;const key=e.target.closest?.('[data-axis]')?.dataset.axis;if(key){axisStart(key);return}const b=$('axis-options');b.hidden=!b.hidden;$('axis-toggle').setAttribute('aria-expanded',String(!b.hidden))};
$('axis-options').querySelectorAll('button').forEach(b=>b.onclick=()=>axisStart(b.dataset.axis));
for(const event of ['pointerdown','pointerup','pointermove','click','wheel','contextmenu'])$('axis-nav').addEventListener(event,e=>e.stopPropagation());

function updateCam(){let size=isMaou()?Math.max(4,20-4*Math.min(4,s.floor)):(STAGES[s?.stage]?.size??3),r=8.4*(size/3)/zoom;if(s?.stage>=5)r*=Math.max(1,1/Math.max(.5,camera.aspect))*.98;camera.position.set(r*Math.cos(pitch)*Math.sin(yaw),r*Math.sin(pitch),r*Math.cos(pitch)*Math.cos(yaw));camera.up.set(-Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),-Math.cos(yaw)*Math.sin(pitch));camera.lookAt(0,0,0);const height=2*r*Math.tan(camera.fov*Math.PI/360);camera.translateX(-panX*height*camera.aspect);camera.translateY(panY*height);camera.updateMatrixWorld();axisDraw();dirty=true}
function setPan(x,y){panX=Math.max(-1.1,Math.min(1.1,x));panY=Math.max(-1.1,Math.min(1.1,y))}
function panBy(dx,dy){setPan(panX+dx/Math.max(1,c.clientWidth),panY+dy/Math.max(1,c.clientHeight));updateCam()}
new ResizeObserver(()=>{let w=view.clientWidth,h=view.clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();updateCam();dirty=true}).observe(view);
function pos(c){const k=((STAGES[s.stage].size??3)-1)/2;return new T.Vector3(c[0]-k,c[1]-k,c[2]-k)}
function rebuild(){focusMode=false;const shared=new Set([geom,stampGeom,maouBox]),sharedM=new Set([pickMat,focusGhost,...[...woodMaterials.values(),...maouMaterials.values()].flat(),...stampMats]);root.traverse(o=>{if(o.geometry&&!shared.has(o.geometry))o.geometry.dispose();if(o.material&&!sharedM.has(o.material)){if(o.material.map&&o.material.map!==tex)o.material.map.dispose();o.material.dispose()}});while(root.children.length)root.remove(root.children[0]);mesh=[];screwMeshes=[];tiles=[];cluePlate=null;puzzlePlates=[];const st=STAGES[s.stage];ensureMaterials(st);view.classList.toggle('practice-view',!!st.practice);document.body.classList.toggle('maou-theme',!!st.maou);view.dataset.floor=st.maou?String(Math.min(4,s.floor)):'';const floor=Math.min(4,s.floor??0);sun.color.set(st.maou?[0xffd5b4,0xe5c5ff,0xffd599,0xffb7c9,0xffdc94][floor]:0xffecd3);fill.color.set(st.maou?[0xb9bbff,0xc5b0ff,0xa4d5e3,0xc8a1ff,0xc4b4ff][floor]:0xddeaff);rim.color.set(st.maou?0xc79dfc:0xffddb0);renderer.setPixelRatio(Math.min(devicePixelRatio,st.maou?($('maou-low').checked?1:1.5):2));
st.cells.forEach((cells,i)=>{
 const g=new T.Group();if(st.maou){if(s.pos[i]&&st.floors[i]<=s.floor+1){const v=new T.InstancedMesh(maouBox,mats[i],cells.length),matrix=new T.Matrix4();cells.forEach((c,j)=>{const p=pos(c);matrix.makeTranslation(p.x,p.y,p.z);v.setMatrixAt(j,matrix)});v.instanceMatrix.needsUpdate=true;v.computeBoundingSphere();v.userData={piece:i,wood:true,decoration:true};g.add(v)}root.add(g);mesh.push(g);return}const visual=new T.Mesh(woodGeometry(cells,st.size??3,i),mats[i]);visual.userData={wood:true,decoration:true,noPick:true};g.add(visual);
 // Original .982 boxes remain the raycast targets, independent of visual chamfer.
 const proxy=new T.InstancedMesh(geom,pickMat,cells.length),matrix=new T.Matrix4();cells.forEach((c,j)=>{const p=pos(c);matrix.makeTranslation(p.x,p.y,p.z);proxy.setMatrixAt(j,matrix)});proxy.instanceMatrix.needsUpdate=true;proxy.computeBoundingSphere();proxy.userData={piece:i,decoration:true};g.add(proxy);root.add(g);mesh.push(g);
});
if(!st.maou)decoratePieces(st);
colorLocks(st).forEach((lock,k)=>{if(st.maou&&(st.floors[lock.piece]!==s.floor||!s.pos[lock.piece]))return;const g=mesh[lock.piece];lock.cells.forEach((c,i)=>{const normal=lock.normals?.[i]??lock.normal;const backing=new T.Mesh(new T.BoxGeometry(.92,.04,.92),new T.MeshStandardMaterial({color:0x95653f,roughness:.83}));backing.position.copy(pos(c)).addScaledVector(new T.Vector3(...normal),.505);backing.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(...normal));g.add(backing);backing.userData={piece:lock.piece,colorTile:i,colorLock:k,decoration:true};const tile=new T.Mesh(new T.BoxGeometry(.80,.045,.80),new T.MeshStandardMaterial({color:colorSet[s.colorStates[k][i]],roughness:.46,emissive:colorSet[s.colorStates[k][i]],emissiveIntensity:.14}));if(st.practice){const tc=document.createElement('canvas');tc.width=tc.height=64;const tctx=tc.getContext('2d');const glaze=tctx.createLinearGradient(0,0,0,64);glaze.addColorStop(0,'#ffffff');glaze.addColorStop(.2,'#fffdf9');glaze.addColorStop(1,'#e0d5c9');tctx.fillStyle=glaze;tctx.fillRect(0,0,64,64);tctx.strokeStyle='#ffffff';tctx.lineWidth=2;tctx.strokeRect(3,3,58,58);tctx.fillStyle='#3d2b23';tctx.font='bold 18px sans-serif';tctx.textAlign='center';tctx.textBaseline='middle';tctx.fillText((st.maou?'C':'')+String(k+1),32,19);tctx.font='bold 24px sans-serif';tctx.fillText(String(i+1),32,44);const tt=new T.CanvasTexture(tc);tt.colorSpace=T.SRGBColorSpace;tile.material.map=tt;}tile.position.copy(pos(c)).addScaledVector(new T.Vector3(...normal),.546);tile.quaternion.copy(backing.quaternion);tile.userData={piece:lock.piece,colorTile:i,colorLock:k,decoration:true};g.add(tile);tiles.push({tile,k,i})});const cv=document.createElement('canvas');cv.width=256;cv.height=128;const cc=cv.getContext('2d');const glaze=cc.createLinearGradient(0,0,0,128);glaze.addColorStop(0,'#fffaf0');glaze.addColorStop(1,'#ead4ac');cc.fillStyle=glaze;cc.fillRect(0,0,256,128);cc.strokeStyle='#9c683e';cc.lineWidth=7;cc.strokeRect(5,5,246,118);cc.fillStyle='#6c4834';cc.textAlign='center';cc.font='bold 25px sans-serif';cc.fillText(st.maou?'C'+(k+1)+' → S'+(lock.screw+1):st.practice?'LOCK '+(k+1):'LOCK',128,34);lock.target.forEach((v,i)=>{cc.fillStyle=colorSet[v];cc.beginPath();cc.arc(st.maou?28+i*50:64+i*64,79,st.maou?17:23,0,Math.PI*2);cc.fill()});const ct=new T.CanvasTexture(cv);ct.colorSpace=T.SRGBColorSpace;cluePlate=new T.Mesh(new T.PlaneGeometry(.91,.46),new T.MeshBasicMaterial({map:ct}));cluePlate.position.copy(pos(lock.clueCell)).addScaledVector(new T.Vector3(...lock.clueNormal),.499);cluePlate.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(...lock.clueNormal));cluePlate.userData={piece:lock.piece,decoration:true,colorClue:k};g.add(cluePlate)});
picrossLocks(st).forEach((lock,k)=>{if(st.maou&&(st.floors[lock.piece]!==s.floor||!s.pos[lock.piece]))return;const cv=document.createElement('canvas');cv.width=cv.height=128;const cc=cv.getContext('2d');cc.fillStyle='#795034';cc.fillRect(0,0,128,128);const frame=cc.createLinearGradient(0,0,128,128);frame.addColorStop(0,'#f8deb0');frame.addColorStop(1,'#ac7647');cc.fillStyle=frame;cc.fillRect(4,4,120,120);cc.fillStyle='#fff0d8';cc.fillRect(11,11,106,106);for(let i=0;i<9;i++){cc.fillStyle=[0,2,4,6,8].includes(i)?'#896144':'#fffaf0';cc.fillRect(17+(i%3)*32,17+Math.floor(i/3)*(st.maou?23:32),29,st.maou?20:29)}if(st.maou){cc.fillStyle='#442d36';cc.font='bold 20px sans-serif';cc.textAlign='center';cc.fillText('P'+(k+1),64,111)}const ct=new T.CanvasTexture(cv);ct.colorSpace=T.SRGBColorSpace;const puzzlePlate=new T.Mesh(new T.PlaneGeometry(.83,.83),new T.MeshBasicMaterial({map:ct}));puzzlePlate.position.copy(pos(lock.cell)).addScaledVector(new T.Vector3(...lock.normal),.505);puzzlePlate.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(...lock.normal));puzzlePlate.userData={piece:lock.piece,decoration:true,picross:true,picrossIndex:k};mesh[lock.piece].add(puzzlePlate);puzzlePlates[k]=puzzlePlate});
st.screws.forEach((v,i)=>{if(st.maou&&(st.floors[v.piece]!==s.floor||!s.pos[v.piece]||s.screws[i]))return;const g=new T.Group(),normal=new T.Vector3(...v.normal);g.position.copy(pos(v.cell)).addScaledVector(normal,.535);g.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),normal);const m=new T.Mesh(new T.CylinderGeometry(.235,.235,.09,28),new T.MeshStandardMaterial({color:v.color,metalness:.36,roughness:.43}));m.userData={screw:i};g.add(m);g.userData.head=m;if(st.maou){const cv=document.createElement('canvas');cv.width=128;cv.height=128;const x=cv.getContext('2d');x.fillStyle='#53343f';x.beginPath();x.arc(64,64,62,0,Math.PI*2);x.fill();x.strokeStyle='#e1ba77';x.lineWidth=5;x.stroke();x.fillStyle='#ffeac0';x.textAlign='center';x.font='bold 29px sans-serif';x.fillText('S'+(i+1),64,61);x.font='bold 20px sans-serif';x.fillText(v.deps?.length?depLabel(v.deps):'✦',64,89);const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;const label=new T.Mesh(new T.PlaneGeometry(.43,.43),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));label.rotation.x=-Math.PI/2;label.position.y=.052;label.userData={screw:i};g.add(label)}else for(let j=0;j<2;j++){const slot=new T.Mesh(new T.BoxGeometry(j===0?.29:.065,.012,j===0?.065:.29),new T.MeshStandardMaterial({color:0x48372e,roughness:.76}));slot.position.y=.052;slot.userData={screw:i};g.add(slot)}g.userData={...g.userData,decoration:true,noPick:true};if(v.piece!==undefined)mesh[v.piece].add(g);else root.add(g);screwMeshes[i]=g});
medal=new T.Group();const coin=new T.Mesh(new T.CylinderGeometry(.37,.37,.13,40),new T.MeshStandardMaterial({color:0xeebd48,metalness:.65,roughness:.25}));coin.rotation.x=Math.PI/2;medal.add(coin);const paw=document.createElement('canvas');paw.width=paw.height=128;const ctx=paw.getContext('2d');ctx.fillStyle='#915221';for(const [x,y,a,b] of [[64,78,26,19],[31,48,10,13],[51,33,10,14],[77,33,10,14],[97,48,10,13]]){ctx.beginPath();ctx.ellipse(x,y,a,b,0,0,7);ctx.fill()}const pm=new T.Mesh(new T.PlaneGeometry(.65,.65),new T.MeshBasicMaterial({map:new T.CanvasTexture(paw),transparent:true,depthWrite:false}));pm.position.z=.071;medal.add(pm);root.add(medal);updateCam();sync();}

function focusAllowed(){return !!s&&!s.done&&!s.failed&&selected>=0&&!!s.pos[selected]&&(!isMaou()||def().floors[selected]===s.floor)}
function focusActive(){return focusMode&&focusAllowed()}
function focusButton(){const b=$('focus-mode');b.disabled=busy||!focusAllowed();b.classList.toggle('active',focusActive());b.setAttribute('aria-pressed',String(focusActive()));b.textContent=focusActive()?'◈ 透視 ON':'◈ 透視 OFF'}
function focusOccupancy(st,state){
 const occ=new Set();st.cells.forEach((cells,i)=>{const p=state.pos[i];if(p)for(const c of cells)occ.add(c.map((v,j)=>v+p[j]).join(','))});return occ;
}
function exposedFocusFace(occ,state,piece,cell,normal,fixed=false){
 const p=state.pos[piece];if(!p||!cell||!normal)return false;
 return !occ.has(cell.map((v,j)=>v+(fixed?0:p[j])+normal[j]).join(','));
}
function applyFocus(){
 if(!s)return;if(!focusAllowed())focusMode=false;
 const on=focusActive(),st=def(),occ=on?focusOccupancy(st,s):null;
 // Always restore ordinary materials/layers before assigning focus layers.
 for(let i=0;i<mesh.length;i++){
  for(const o of mesh[i].children){
   o.layers.set(0);
   const u=o.userData;
   if(u.wood){o.material=selected===i?selMats[i]:mats[i];if(on&&i!==selected){o.material=focusGhost;o.layers.set(1)}continue}
   if(!on)continue;
   if(i!==selected){o.layers.set(2);continue}
   // Preserve the real adjacent-voxel exposure rule; never show covered markings.
   if(u.colorClue!==undefined){const l=colorLocks(st)[u.colorClue];if(!exposedFocusFace(occ,s,i,l.clueCell,l.clueNormal))o.layers.set(2)}
   else if(u.colorTile!==undefined){const l=colorLocks(st)[u.colorLock];if(!exposedFocusFace(occ,s,i,l.cells[u.colorTile],l.normals?.[u.colorTile]??l.normal))o.layers.set(2)}
   else if(u.picrossIndex!==undefined){const l=picrossLocks(st)[u.picrossIndex];if(!exposedFocusFace(occ,s,i,l.cell,l.normal))o.layers.set(2)}
  }
 }
 // Tutorial screws may be anchored to root. Do not change their real position.
 screwMeshes.forEach((g,k)=>{const l=st.screws[k],owner=l.piece??st.cells.findIndex(cells=>cells.some(c=>c.every((v,j)=>v===l.cell[j]))),visible=!on||(owner===selected&&exposedFocusFace(occ,s,owner,l.cell,l.normal,l.piece===undefined));g.layers.set(visible?0:2);g.children.forEach(o=>o.layers.set(visible?0:2))});
 focusButton();dirty=true;
}
function drawPuzzle(){
 if(!focusActive()){renderer.render(scene,camera);return}
 // Draw the ghost surroundings first, then the selected piece with its own
 // depth buffer. Its own geometry still occludes rear-facing markings.
 const mask=camera.layers.mask,auto=renderer.autoClear;
 try{camera.layers.set(1);renderer.autoClear=true;renderer.render(scene,camera);renderer.autoClear=false;renderer.clearDepth();camera.layers.set(0);renderer.render(scene,camera)}
 finally{camera.layers.mask=mask;renderer.autoClear=auto}
}
$('focus-mode').onclick=()=>{if(busy||!focusAllowed())return;focusMode=!focusMode;applyFocus();msg(focusMode?'透視 ON：回転・拡大で露出した刻印を確認 ／ 他ピースの選択はOFFにしてね':'透視 OFF：通常の表示に戻ったよ')};

function sync(){mesh.forEach((g,i)=>{g.visible=!!s.pos[i]&&(!isMaou()||def().floors[i]<=s.floor+1);if(s.pos[i])g.position.set(...s.pos[i]);g.children.forEach(m=>{if(m.userData.wood)m.material=selected===i?selMats[i]:mats[i]})});screwMeshes.forEach((g,i)=>{const st=STAGES[s.stage],v=st.screws[i];g.visible=!s.screws[i]&&(v.piece===undefined||!!s.pos[v.piece]);const k=colorLocks(st).findIndex(l=>l.screw===i),ready=k>=0&&colorReady(s,k);g.userData.head.material.color.set(ready?'#6acf8a':v.color);g.userData.head.material.emissive.set(ready?'#41b76b':'#000000');g.userData.head.material.emissiveIntensity=ready?.65:0});tiles.forEach(({tile:m,k,i})=>{m.material.color.set(colorSet[s.colorStates[k][i]]);m.material.emissive.set(colorSet[s.colorStates[k][i]]);m.material.emissiveIntensity=s.screws[colorLocks(STAGES[s.stage])[k].screw]?.05:.22});puzzlePlates.forEach((p,k)=>p.visible=!s.picrossStates[k].open);medal.visible=s.done;applyFocus();dirty=true;ui();if(isMaou())updateBroadcast()}
function msg(t){$('tip').textContent=t;clearTimeout(tipTimer);tipTimer=setTimeout(()=>{$('tip').textContent=focusActive()?'透視 ON：露出済みの刻印を確認 ／ 選択変更はOFF':panMode?'ドラッグ：画面移動 ／ タップ：選択':orbitOnly?'ドラッグ：回転 ／ タップ：選択 ／ ピンチ：拡大縮小':'背景：回転 ／ ピース：移動 ／ ピンチ：拡大縮小'},2800)}
function playSound(high=false){try{const ac=new (window.AudioContext||window.webkitAudioContext)(),o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=high?880:380;g.gain.setValueAtTime(.065,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.13);o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+.14);o.onended=()=>ac.close()}catch{}}
function save(){if(readonlyNavigation||!s||recoveryView&&isMaou())return;if(isMaou()){if(!pawJob&&!pawConflict&&!persistMaou()){if(pawConflict)pawSaveError();else commitPaw(s,()=>sync())}return}if(s.stage===5){if(s.history?.length>20)s.history.splice(0,s.history.length-20);if(!safeWrite(store+'-practice-'+s.level,s))$('status').textContent='端末の保存容量不足：現在の進捗を保存できません';safeWrite(store+'-active',{mode:'practice',level:s.level})}else{safeWrite(store+'-run',s);safeWrite(store+'-active',{mode:'tutorial'})}}
const tutorialReady=()=>!!safeRead(store+'-tutorial-clear',false);
function resetView(){cancelAxis();focusMode=false;hideTransition();celebration=null;$('fx').replaceChildren();closePicross();closeColor();selected=-1;orbitOnly=true;$('medal').hidden=true;previous=performance.now();yaw=.72;pitch=.52;zoom=1;panX=panY=0;panMode=false;}
function randomSeed(){return Array.from(crypto.getRandomValues(new Uint8Array(8)),v=>'0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'[v%36]).join('')}
function practiceStateValid(v,st){return v&&v.stage===5&&validGenerator(savedGenerator(st))&&savedGenerator(v)===savedGenerator(st)&&v.seed===st.seed&&v.level===st.level&&Array.isArray(v.pos)&&v.pos.length===st.cells.length&&v.pos.every(p=>p===null||Array.isArray(p)&&p.length===3&&p.every(Number.isInteger))&&Array.isArray(v.screws)&&v.screws.length===st.screws.length&&Array.isArray(v.colorStates)&&v.colorStates.length===st.colorLocks.length&&Array.isArray(v.picrossStates)&&v.picrossStates.length===st.picrossLocks.length&&v.picrossStates.every((p,i)=>p&&Array.isArray(p.grid)&&p.grid.length===st.picrossLocks[i].solution.length&&p.grid.every(x=>x===0||x===1))&&Number.isFinite(v.ms)&&typeof v.resultId==='string'}
function getPracticeDefinition(level,seed,generator){return new Promise((resolve,reject)=>{const w=new Worker('./practice-worker.mjs?v=0.6.0',{type:'module'});w.onmessage=e=>{w.terminate();e.data.st?resolve(e.data.st):reject(Error(e.data.error||'generation failed'))};w.onerror=e=>{w.terminate();reject(Error(e.message||'worker error'))};w.postMessage({level,seed,generator})})}
async function startPractice(level,seed,restore=false,generator=2){if(!tutorialReady()||busy||pawLocked()||!validGenerator(generator))return;busy=true;practicePanel=true;maouPanel=false;stopBroadcast();stopMusic();$('new-practice').disabled=true;$('load-seed').disabled=true;$('resume-practice').disabled=true;const old=s,oldDef=STAGES[5];save();if(pawJob||pawConflict){busy=false;ui();return}$('practice-info').textContent='組み木を生成・解答検証中…';await new Promise(r=>setTimeout(r,50));try{const st=await getPracticeDefinition(level,seed,generator);const saved=restore?safeRead(store+'-practice-'+level,null):null;if(savedGenerator(st)!==generator||st.seed!==seed||st.level!==level||restore&&!practiceStateValid(saved,st))throw Error('セーブが読み込めません');setPractice(st);resetView();practicePanel=true;recoveryView=false;s=restore?migrate(saved):{...fresh(5),level,seed,generator,undoLeft:20,history:[],uid:player?.uid??null,resultId:sdk?.newResultId?.()??crypto.randomUUID()};s.history??=[];s.undoLeft??=20;$('level').value=String(level);$('seed-input').value=st.code;rebuild();if(!safeWrite(store+'-practice-'+level,s))throw Error('セーブ保存に失敗しました');safeWrite(store+'-active',{mode:'practice',level});if(s.done)finish(false);else msg('巨大組み木に挑戦！ まずは動くピースを探そう')}catch(err){if(oldDef)setPractice(oldDef);else delete STAGES[5];s=old;if(s)rebuild();$('practice-info').textContent='生成・復元に失敗しました。保存データは保持しています。';console.error(err);msg('生成・復元に失敗しました。保存データは保持しています。')}finally{busy=false;ui()}}
function recordUndo(field,i){if(s?.stage!==5||s.undoLeft<=0)return;s.history.push({field,i,value:JSON.parse(JSON.stringify(s[field][i]))})}
function discardUndo(){if(s?.stage===5&&s.undoLeft>0)s.history.pop()}
function undo(){if(busy||s.stage!==5||s.done||s.undoLeft<=0||!s.history.length)return;const snap=s.history.pop();if(!['pos','screws','colorStates','picrossStates'].includes(snap.field))return;s[snap.field][snap.i]=snap.value;s.undoLeft--;s.moves++;migrate(s);selected=-1;closePicross();closeColor();save();sync();msg('1手戻したよ')}
function assist(){
 if(activeColor>=0)return;
 if(busy||s?.stage!==5||s.done)return;
 if(!(s.helpLeft>0)){msg('お助け回数を使い切ったよ');return}
 if(selected<0||!s.pos[selected]){msg('取り除きたいピースをタップして選んでね');return}
 const i=selected,check=helpExit(s,i);if(!check.ok){msg(check.why);return}
 if(!confirm('お助けモードを使いますか？\n選択中のピースを1個取り除きます。\n残り '+s.helpLeft+' 回 → '+(s.helpLeft-1)+' 回'))return;
 recordUndo('pos',i);const r=useHelp(s,i);if(!r.ok){discardUndo();msg(r.why);return}
 selected=-1;playSound(true);save();sync();msg('お助け成功！ 残り '+s.helpLeft+' 回');if(s.done)finish();
}
function chosenLevel(){return Number($('level').value)||1}
function practiceInfo(){if(!practicePanel)return;let l=chosenLevel(),saved=safeRead(store+'-practice-'+l,null);$('resume-practice').disabled=busy||!saved;$('new-practice').disabled=busy;$('load-seed').disabled=busy;$('copy-seed').disabled=s?.stage!==5;$('practice-info').textContent=s?.stage===5&&s.level===l?STAGES[5].code+' ／ '+STAGES[5].cells.length+'ピース ／ リターン残り '+s.undoLeft+' 回 ／ お助け '+s.helpLeft+' 回':saved?'Lv.'+l+' のセーブあり（'+(saved.done?'クリア済み':saved.moves+'手')+'）':'Lv.'+l+' ／ 新しいシードを生成できます'}
for(let i=1;i<=10;i++){const o=document.createElement('option');o.value=String(i);o.textContent='Lv.'+i;$('level').append(o)}
$('level').onchange=practiceInfo;
$('practice-mode').onclick=()=>{if(!tutorialReady()||busy)return;maouPanel=false;practicePanel=true;if(s?.stage!==5&&safeRead(store+'-practice-'+chosenLevel(),null)){const v=safeRead(store+'-practice-'+chosenLevel(),null);startPractice(v.level,v.seed,true,savedGenerator(v))}else ui()};
$('tutorial-mode').onclick=()=>{if(busy)return;maouPanel=false;practicePanel=false;if(s?.stage>=5){save();stopBroadcast();stopMusic();const v=safeRead(store+'-run',null);resetView();if(valid(v)){recoveryView=false;s=migrate(v);save();rebuild();if(s.done)finish(false)}else begin(0)}else ui()};
$('new-practice').onclick=()=>{let l=chosenLevel();if(saveStorage.getItem(store+'-practice-'+l)!==null&&!confirm('このレベルの保存データを新しい問題に置き換えますか？'))return;startPractice(l,randomSeed())};
$('resume-practice').onclick=()=>{let v=safeRead(store+'-practice-'+chosenLevel(),null);if(v)startPractice(v.level,v.seed,true,savedGenerator(v))};
$('load-seed').onclick=()=>{const v=parseSeed($('seed-input').value);if(!v){$('practice-info').textContent='C1/C2-レベル-シード の形式で入力してね';return}let old=safeRead(store+'-practice-'+v.level,null);if(old?.seed===v.seed&&savedGenerator(old)===v.generator){startPractice(v.level,v.seed,true,v.generator);return}if(saveStorage.getItem(store+'-practice-'+v.level)!==null&&!confirm('このレベルの保存データを置き換えますか？'))return;startPractice(v.level,v.seed,false,v.generator)};
$('copy-seed').onclick=async()=>{if(s?.stage!==5)return;const v=STAGES[5].code;try{await navigator.clipboard.writeText(v);msg('シードをコピーしました')}catch{$('seed-input').value=v;$('seed-input').select()}};
$('undo').onclick=undo;$('help').onclick=assist;$('rotate-mode').onclick=()=>{if(panMode){panMode=false;orbitOnly=true}else orbitOnly=!orbitOnly;ui();msg(orbitOnly?'ドラッグで回転、タップでピース選択':'ピースをドラッグして移動、背景で回転')};$('pan-mode').onclick=()=>{panMode=!panMode;ui();msg(panMode?'ドラッグでキューブ全体を上下左右へ移動':'通常のドラッグ操作に戻ったよ')};
function begin(i){if(busy||pawLocked())return;cancelAxis();if(s?.stage>=5)save();maouPanel=false;stopBroadcast();stopMusic();practicePanel=false;orbitOnly=true;panMode=false;panX=panY=0;celebration=null;$('fx').replaceChildren();closePicross();closeColor();recoveryView=false;s={...fresh(i),uid:player?.uid??null,resultId:sdk?.newResultId?.()??crypto.randomUUID()};selected=-1;$('medal').hidden=true;previous=performance.now();save();rebuild();msg(i===4?'これまでの仕掛けを組み合わせよう':i===3?'格子の刻印がついたピースをタップしてみよう':i===2?'色のついたマスをタップしてみよう':'ピースをタップして方向ボタンで動かそう')}
function ui(){if(!s)return;focusButton();const st=STAGES[s.stage];$('practice-mode').disabled=!tutorialReady();$('practice-mode').textContent=tutorialReady()?'実践モード':'実践モード 🔒';$('practice-mode').className=practicePanel?'active':'';$('tutorial-mode').className=practicePanel||maouPanel?'':'active';$('practice-panel').hidden=!practicePanel;$('stages').hidden=practicePanel||maouPanel||st.maou;maouUI();$('undo').hidden=!st.practice||st.maou;$('undo').disabled=!st.practice||s.done||!s.undoLeft||!s.history?.length;$('undo').textContent='↶ 戻す '+(s.undoLeft??0);$('help').hidden=!st.practice||st.maou;$('help').disabled=busy||!st.practice||s.done||!s.helpLeft;$('help').textContent='🐾 お助け '+(s.helpLeft??HELP_LIMIT);$('color-open').hidden=!colorLocks(st).length;$('color-open').disabled=busy||s.done||selected<0||!availableColors(selected).length;const pics=picrossLocks(st);$('pic-open').hidden=!pics.length;$('pic-open').disabled=busy||s.done||selected<0||!pics.some((p,k)=>p.piece===selected&&!s.picrossStates[k].open&&canUsePicross(s,k));$('selected-chip').style.background=selected>=0&&s.pos[selected]?mats[selected].color.getStyle():'#bc9b76';$('selected-label').textContent=selected>=0&&s.pos[selected]?'選択ピース '+(selected+1):'ピースを選択';$('rotate-mode').hidden=false;$('rotate-mode').className=orbitOnly&&!panMode?'active':'';$('pan-mode').className=panMode?'active':'';$('pan-mode').setAttribute('aria-pressed',String(panMode));$('rotate-mode').textContent=orbitOnly?'ドラッグ：回転':'ドラッグ：移動';$('rotate-mode').setAttribute('aria-pressed',String(orbitOnly&&!panMode));practiceInfo();$('title').textContent=st.name;$('stats').textContent=st.cells.length-s.pos.filter(Boolean).length+'/'+st.cells.length+' 個　'+s.moves+' 手　'+Math.floor(s.ms/1000)+' 秒';$('stages').replaceChildren();STAGES.slice(0,5).forEach((v,i)=>{const b=document.createElement('button');b.textContent='STAGE '+(i+1)+(i>unlocked?' 🔒':'');b.disabled=i>unlocked;b.className=i===s.stage?'active':'';b.onclick=()=>{if(i===s.stage)return;if(!s.done&&!confirm('今のプレイを終了してステージを変更しますか？'))return;begin(i)};$('stages').append(b)});Array.from($('axes').querySelectorAll('button')).forEach(b=>b.disabled=selected<0||s.done);}
function availableColors(piece){return colorLocks(STAGES[s.stage]).map((l,k)=>l.piece===piece&&canOpenColor(s,k)?k:-1).filter(k=>k>=0)}
function closeColor(){$('color-panel').hidden=true;activeColor=-1}
function openColor(k){if(pawLocked()||busy||s.done||!canOpenColor(s,k)){msg(isMaou()?'C'+(k+1)+'：'+depLabel(def().colorLocks[k]?.deps)+' の封印か、色プレートの露出を確認するにゃ':'色プレートが見えるところまで動かしてね');return}closePicross();activeColor=k;selected=colorLocks(STAGES[s.stage])[k].piece;$('color-panel').hidden=false;sync();renderColor()}
function renderColor(){const k=activeColor;if(k<0)return;const lock=colorLocks(STAGES[s.stage])[k];$('color-title').textContent=isMaou()?'C'+(k+1)+' 色封印 → S'+(lock.screw+1):'🎨 カラーロック '+(k+1);const list=$('color-select');list.replaceChildren();const ks=availableColors(lock.piece);if(ks.length>1)ks.forEach(j=>{const b=document.createElement('button');b.textContent='LOCK '+(j+1);b.className=j===k?'active':'';b.onclick=()=>openColor(j);list.append(b)});const buttons=$('color-buttons'),names=['赤','青','黄','緑'];buttons.replaceChildren();s.colorStates[k].forEach((v,i)=>{const b=document.createElement('button');b.style.background=colorSet[v];b.setAttribute('aria-label','プレート '+(i+1)+' '+names[v]);const number=document.createElement('span');number.textContent=String(i+1);const label=document.createElement('small');label.textContent=names[v];b.append(number,label);b.onclick=()=>{if(pawLocked()||busy||activeColor!==k)return;recordUndo('colorStates',k);if(!turnColorPanel(s,i,k)){discardUndo();closeColor();msg('色ロックを操作できないよ');return}save();sync();playSound(colorReady(s,k));renderColor()};buttons.append(b)});const ready=colorReady(s,k);$('color-msg').className=ready?'ready':'';$('color-msg').textContent=ready?'✓ 配色一致！ 対応する金ネジが緑に光ったよ':'刻印の色と順番を確認してね'}
$('color-close').onclick=closeColor;
$('pic-open').onclick=()=>{if(!s||busy||s.done||selected<0)return;const k=picrossLocks(STAGES[s.stage]).findIndex((p,j)=>p.piece===selected&&!s.picrossStates[j].open&&canUsePicross(s,j));if(k>=0)openPicross(k)};
$('color-open').onclick=()=>{if(selected<0)return;const ks=availableColors(selected);if(ks.length)openColor(ks[0])};
function showMaouClear(){recoveryView=true;stopMusic();$('medal').hidden=false;$('medal').querySelector('h2').textContent='完全クリアの記録';$('result').textContent=s.moves+' 手 / '+s.ms+' ms（閲覧のみ・再送しません）';$('next').hidden=true;sync()}
function finish(animate=true){if(isMaou()){if(!animate){showMaouClear();return}if(!persistMaou()){commitPaw(s,()=>finish(animate));return}}if(s.stage===5&&s.level===10&&s.done)safeWrite(store+'-maou-unlocked',true);if(isMaou()){stopMusic();queueMaouProgress(true);$('medal').querySelector('h2').textContent='魔王の肉球メダル GET！';$('medal').querySelector('.clear-cat').src='./assets/maou-cat.svg';}else{$('medal').querySelector('h2').textContent='クリア！ 肉球メダル GET！';$('medal').querySelector('.clear-cat').src='./assets/nyan-cat.svg'}if(s.stage<5){unlocked=Math.max(unlocked,Math.min(4,s.stage+1));safeWrite(store+'-unlocked',unlocked)}save();if(animate){celebration={id:s.resultId,start:performance.now()};medal.scale.setScalar(0);spawnSmoke();}else{$('medal').hidden=false;}$('result').textContent=s.moves+' 手 / '+Math.max(1,Math.ceil(s.ms/1000))+' 秒'+(s.stage===4?' ／ 基本ギミック制覇！':'');if(s.stage===4){safeWrite(store+'-tutorial-clear',true);ui()}if(s.stage===5&&s.level===10)ui();if(isMaou()){updateBroadcast();stopBroadcast()}$('next').hidden=s.stage>=5;$('next').textContent=s.stage===4?'実践モードへ':'次のステージへ';if(animate)playSound(true);if(!debugMaou&&s.uid&&(!isMaou()||animate)&&!pending.some(x=>x.id===s.resultId)){pending.push({uid:s.uid,id:s.resultId,stage:s.stage,level:s.level,ms:s.ms,moves:s.moves});safeWrite(store+'-pending',pending);flush()}}
function spawnSmoke(){const fx=$('fx');fx.replaceChildren();for(let i=0;i<12;i++){const p=document.createElement('div');p.className='puff';const a=i*Math.PI/6,dist=42+Math.random()*39;p.style.setProperty('--dx',Math.cos(a)*dist+'px');p.style.setProperty('--dy',Math.sin(a)*dist-12+'px');p.style.setProperty('--scale',(1.5+Math.random()*.8).toFixed(2));p.style.animationDelay=(i%3)*25+'ms';fx.append(p);p.addEventListener('animationend',()=>p.remove(),{once:true})}for(let i=0;i<4;i++){const p=document.createElement('span');p.className='spark';p.textContent='✦';const a=i*Math.PI/2+.4;p.style.setProperty('--dx',Math.cos(a)*86+'px');p.style.setProperty('--dy',Math.sin(a)*86-20+'px');p.style.animationDelay='260ms';fx.append(p);p.addEventListener('animationend',()=>p.remove(),{once:true})}}
function closePicross(){picView.close();maouMarks.clear();$('maou-pic-tools').hidden=true}
function openPicross(k=0){if(pawLocked())return;closeColor();if(busy||!picrossLocks(STAGES[s.stage])[k]||s.picrossStates[k].open||s.done)return;if(!canUsePicross(s,k)){msg(isMaou()?'P'+(k+1)+'：'+depLabel(picrossLocks(def())[k].deps)+' の封印か、面の露出を確認するにゃ':'刻印に接しているピースをずらしてね');return;}activePic=k;maouMarks.clear();cancelAxis();picView.open();renderPicross('数字と爆弾に気をつけて！')}
function renderPicross(message){if(isMaou()){renderMaouPic(message);return}renderSmartPic(message,false)}
function renderSmartPic(message,maou){
 const lock=picrossLocks(STAGES[s.stage])[activePic],state=s.picrossStates[activePic],n=lock.size??3;
 $('pic-title').textContent=maou?'P'+(activePic+1)+' 魔王ピクロス '+n+'×'+n:'ピクロスロック '+n+'×'+n;
 $('pic-paw').hidden=!maou||!s.miraclePaw;$('pic-paw').textContent=maou&&s.miraclePaw?'復活の肉球 '+s.miraclePaw.remaining+' / 3':'';
 $('maou-pic-tools').hidden=!maou;
 picView.render({id:s.resultId+':'+activePic,n,hints:picrossClues(lock.solution),filled:state.grid,marked:maou?maouMarks:null});
 $('pic-msg').textContent=message+(maou?' ／ 仮選択 '+maouMarks.size+'マス':'');
 if(maou)$('pic-commit').disabled=!maouMarks.size;
}
function handleSmartPicTap(i){
 if($('picross').hidden||busy||pawLocked()||s.done||s.failed||!canUsePicross(s,activePic))return;
 if(isMaou()){const b=$('pic-grid').querySelector('[data-pic-cell="'+i+'"]');toggleMark(i,b,s.picrossStates[activePic]);b.setAttribute('aria-pressed',String(maouMarks.has(i)));return}
 if(busy)return;recordUndo('picrossStates',activePic);const r=tapPicross(s,i,activePic);if(r==='ignored'){discardUndo();return;}save();sync();if(r==='bomb'){playSound();renderPicross('💥 爆弾！ ピクロスだけやり直し');const panel=document.querySelector('.pic-panel');panel.classList.remove('shake');void panel.offsetWidth;panel.classList.add('shake')}else if(r==='clear'){playSound(true);closePicross();msg('ピクロス解除！ ピースが動くようになったよ')}else{playSound();renderPicross('数字をヒントにマスを塗ろう')}
}
const picView=createPicrossView({dialog:$('picross'),viewport:$('pic-viewport'),grid:$('pic-grid'),rowTrack:$('pic-row-track'),colTrack:$('pic-col-track'),corner:$('pic-corner'),rowsPane:$('pic-rows'),colsPane:$('pic-cols'),cellsPane:$('pic-cells'),fitButton:$('pic-fit'),minus:$('pic-minus'),plus:$('pic-plus'),zoomLabel:$('pic-zoom-label'),onTap:handleSmartPicTap,onClose:closePicross,canTap:()=>!!s&&!busy&&!s.done&&!s.failed&&!pawLocked()});
$('pic-close').onclick=()=>{if(!picView.gesturing&&!pawLocked())closePicross()};
function move(i,d){if(s.done||s.failed||pawLocked()||busy||activeColor>=0||!$('picross').hidden||!$('maou-transition').hidden)return;const oldFloor=s.floor;recordUndo('pos',i);const r=step(s,i,d);if(!r.ok){discardUndo();msg(r.why);return false}if(r.out){selected=-1;msg('ピースが外れた！');playSound(true)}else playSound();if(isMaou()&&s.floor!==oldFloor){const reward=settleFloor(s,oldFloor,def().referenceFloorMoves);commitPaw(s,()=>{if(s.done){sync();finish()}else{resetView();rebuild();floorTransition(reward);queueMaouProgress(false)}});return true}save();sync();if(s.done)finish();return true}
function screw(i){if(pawLocked()||busy||s.screws[i])return;if(!canUseScrew(s,i)){msg(isMaou()?'S'+(i+1)+'：'+depLabel(def().screws[i].deps)+' の封印か、面の露出を確認するにゃ':'もう少しピースを動かしてね');return;}recordUndo('screws',i);if(unscrew(s,i)){playSound(true);save();sync();msg('ネジが外れた！')}else{discardUndo();const k=colorLocks(STAGES[s.stage]).findIndex((l,j)=>l.screw===i&&!colorReady(s,j));if(k>=0&&canOpenColor(s,k))openColor(k);else msg(isMaou()?'S'+(i+1)+'：色封印または '+depLabel(def().screws[i].deps)+' を確認するにゃ':'組み木の色を刻印と揃えてね')}}
function pick(x,y){const rect=renderer.domElement.getBoundingClientRect();vec.set((x-rect.left)/rect.width*2-1,-(y-rect.top)/rect.height*2+1);ray.setFromCamera(vec,camera);scene.updateMatrixWorld(true);const list=[...mesh.filter((g,i)=>g.visible&&(!focusActive()||i===selected)).flatMap(g=>g.children.filter(m=>m.visible&&!m.userData.noPick)),...screwMeshes.filter(g=>g.visible&&(!focusActive()||g.layers.isEnabled(0))).flatMap(g=>g.children)];return ray.intersectObjects(list,false)[0]?.object.userData??null}
const axisLabels=['X＋','X−','Y＋','Y−','Z＋','Z−'];DIRS.forEach((d,i)=>{const b=document.createElement('button');b.textContent=axisLabels[i];b.title='選択ピースを '+axisLabels[i]+' 方向へ';b.onclick=()=>{if(selected>=0)move(selected,d)};$('axes').append(b)});
function projected(i,dx,dy){const p=mesh[i].position.clone().project(camera);let best=null,score=-Infinity;for(const d of DIRS){const q=mesh[i].position.clone().add(new T.Vector3(...d)).project(camera);const x=(q.x-p.x)*view.clientWidth/2,y=-(q.y-p.y)*view.clientHeight/2,l=Math.hypot(x,y);if(l<8)continue;const k=(x*dx+y*dy)/(l*Math.hypot(dx,dy));if(k>score){score=k;best=d}}return best}
let pointers=new Map(),gesture=null,pinch=null;const c=renderer.domElement;
// Do not cancel touchstart/touchmove, native scrolling or input focus.
function selectionInput(target){return !!target?.closest?.('input:not([type="checkbox"]):not([type="range"]):not([type="radio"]),textarea,[contenteditable="true"]')}
function gameSelectionGuard(e){if(!selectionInput(e.target))e.preventDefault()}
document.addEventListener('selectstart',gameSelectionGuard,true);
document.addEventListener('contextmenu',gameSelectionGuard,true);
document.addEventListener('dragstart',gameSelectionGuard,true);
function clearGameSelection(){const selection=window.getSelection();if(selection&&!selection.isCollapsed&&!selectionInput(selection.anchorNode?.parentElement))selection.removeAllRanges()}

c.addEventListener('contextmenu',e=>e.preventDefault());
c.addEventListener('pointerdown',e=>{
 if(!s||s.done||s.failed||pawLocked()||busy||activeColor>=0||!$('picross').hidden||!$('maou-transition').hidden)return;
 if(e.pointerType==='mouse'&&![0,1,2].includes(e.button))return;cancelAxis();
 if(e.button===1)e.preventDefault();
 if(e.cancelable)e.preventDefault();clearGameSelection();
 c.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pointers.size===2){const [a,b]=pointers.values();const rect=c.getBoundingClientRect();pinch={dist:Math.hypot(a.x-b.x,a.y-b.y),zoom,x:panX,y:panY,cx:(a.x+b.x)/2,cy:(a.y+b.y)/2,rect};gesture=null;return}
 if(pointers.size!==1)return;
 const right=e.button===2,forcedPan=e.button===1||!!e.shiftKey,hit=right||forcedPan?null:pick(e.clientX,e.clientY);
 gesture={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,hit,kind:null,right,forcedPan,pan:forcedPan||panMode,rotate:orbitOnly};
});
c.addEventListener('pointermove',e=>{
 if(!pointers.has(e.pointerId)||!$('picross').hidden)return;
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(pinch){if(pointers.size===2){const [a,b]=pointers.values();zoom=Math.max(.65,Math.min(maxZoom(),pinch.zoom*Math.hypot(a.x-b.x,a.y-b.y)/Math.max(1,pinch.dist)));const {rect}=pinch,w=Math.max(1,rect.width),ht=Math.max(1,rect.height),ratio=zoom/pinch.zoom,cx=(a.x+b.x)/2,cy=(a.y+b.y)/2;const x0=(pinch.cx-rect.left)/w-.5,y0=(pinch.cy-rect.top)/ht-.5;setPan((cx-rect.left)/w-.5+ratio*(pinch.x-x0),(cy-rect.top)/ht-.5+ratio*(pinch.y-y0));updateCam()}return}
 if(!gesture||gesture.id!==e.pointerId||busy||s.done||pawLocked()||!$('picross').hidden)return;
 const g=gesture,dx=e.clientX-g.x,dy=e.clientY-g.y;
 if(!g.kind){if(Math.hypot(e.clientX-g.startX,e.clientY-g.startY)<7)return;
 g.kind=g.pan?'pan':!g.rotate&&!g.right&&g.hit?.piece!==undefined?'move':'orbit';
 }
 if(g.kind==='pan'){panBy(dx,dy);g.x=e.clientX;g.y=e.clientY;return}
 if(g.kind==='orbit'){yaw-=dx*.009;pitch=Math.max(-1.48,Math.min(1.48,pitch+dy*.009));g.x=e.clientX;g.y=e.clientY;updateCam();return}
 if(Math.hypot(dx,dy)<32)return;
 const i=g.hit.piece;if(s.pos[i]){if(selected!==i){selected=i;sync()}const d=projected(i,dx,dy);if(d)move(i,d)}
 g.x=e.clientX;g.y=e.clientY;
});
function end(e){
 if(!pointers.has(e.pointerId))return;
 const g=gesture;
 if(e.type==='pointerup'&&g?.id===e.pointerId&&!g.kind&&!g.right&&!g.forcedPan&&!busy&&!s.done&&!pawLocked()&&$('picross').hidden&&Math.hypot(e.clientX-g.startX,e.clientY-g.startY)<7){
 const hit=g.hit;
 if(hit?.piece!==undefined&&s.pos[hit.piece]){selected=hit.piece;sync()}
 if(hit?.screw!==undefined)screw(hit.screw);
 else if(hit?.colorTile!==undefined)openColor(hit.colorLock);
 else if(hit?.colorClue!==undefined)openColor(hit.colorClue);
 else if(hit?.picrossIndex!==undefined)openPicross(hit.picrossIndex);
 else if(hit?.piece!==undefined){const k=picrossLocks(STAGES[s.stage]).findIndex((p,j)=>p.piece===hit.piece&&!s.picrossStates[j].open&&canUsePicross(s,j));if(k>=0)openPicross(k)}
 }
 pointers.delete(e.pointerId);gesture=null;if(!pointers.size)pinch=null;
}
c.addEventListener('pointerup',end);c.addEventListener('pointercancel',end);c.addEventListener('lostpointercapture',end);
c.addEventListener('wheel',e=>{e.preventDefault();if(pawLocked()||!$('picross').hidden)return;cancelAxis();zoom=Math.max(.65,Math.min(maxZoom(),zoom*Math.exp(-e.deltaY*.001)));updateCam()},{passive:false});
$('orbit').onclick=()=>{cancelAxis();yaw=.72;pitch=.52;zoom=1;panX=panY=0;panMode=false;updateCam();ui();msg('視点を中央に戻したよ')};$('plus').onclick=()=>{cancelAxis();zoom=Math.min(maxZoom(),zoom*1.17);updateCam()};$('minus').onclick=()=>{cancelAxis();zoom=Math.max(.65,zoom/1.17);updateCam()};$('restart').onclick=()=>{if(confirm('このステージを最初から遊びますか？')){if(isMaou())startMaou(randomSeed());else if(s.stage===5)startPractice(s.level,s.seed,false,savedGenerator(s));else begin(s.stage)}};$('next').onclick=()=>{if(s.stage===4){$('medal').hidden=true;practicePanel=true;ui()}else if(s.stage<4)begin(s.stage+1)};$('close').onclick=()=>$('medal').hidden=true;
async function flush(){if(!runtimeReady||recoveryView||pawJob||pawConflict||busy||debugMaou||sending||!sdk||!player)return;if(isMaou()&&!globalThis.__nyanMaouLock)return;sending=true;try{for(const item of [...pending]){if(item.uid!==player.uid)continue;let ok=true;for(const [metric,value] of (item.metric?[[item.metric,item.value]]:item.stage===6?[['maou_clears',1]]:item.stage===5?[['practice_clears',1],['practice_level',item.level],['practice_clears_'+item.level,1]]:[['time_'+(item.stage+1),Math.max(1,Math.ceil(item.ms/1000))],['moves_'+(item.stage+1),item.moves]])){try{if(isMaou()&&!globalThis.__nyanMaouLock)return;const r=await sdk.submitResult({game:'cube',metric,value,resultId:item.id,playerUid:item.uid});if(!['saved','duplicate'].includes(r.status))ok=false}catch{ok=false}}if(ok){pending=pending.filter(x=>x.id!==item.id);safeWrite(store+'-pending',pending);$('status').textContent='ランキングに記録しました'}else $('status').textContent='ランキング連携待ち（結果は端末に保存済み）'}}finally{sending=false}}
async function auth(){if(debugMaou){$('player').textContent='DEBUG / 戦績送信なし';return}try{sdk??=await import(portalURL);player=await sdk.getPortalPlayer();if((player?.uid??null)!==maouOwner){location.reload();return}}catch{player=null} if(live&&(!player||player.uid!==s?.uid))stopBroadcast();if(s)maouUI();$('player').textContent=player?(typeof player.nickname==='string'&&player.nickname.trim()?player.nickname+' さん':'名前を確認できません'):'ゲスト';$('status').textContent=player?'共通プレイヤーID連携済み':'ゲストで遊べます。ランキング登録はポータルから。';flush()}
function valid(v){return v&&Number.isInteger(v.stage)&&STAGES[v.stage]&&Array.isArray(v.pos)&&v.pos.length===STAGES[v.stage].cells.length&&Array.isArray(v.screws)&&v.screws.length===STAGES[v.stage].screws.length&&Array.isArray(v.colors)&&typeof v.resultId==='string'&&v.pos.every(p=>p===null||(Array.isArray(p)&&p.length===3&&p.every(Number.isInteger)))&&Number.isFinite(v.ms)&&Number.isInteger(v.moves)}

// Dedicated M1 runtime; never writes normal practice/tutorial saves.
const maouMarks=new Set();let maouWorker=null,maouAbort=null,transitionTimer=0,live=null,liveEpoch=0,liveStarting=false,audio=null,musicTimer=0,musicBeat=0;
const maouUnlocked=()=>debugMaou||!!safeRead(store+'-maou-unlocked',false)||safeRead(store+'-practice-10',null)?.done===true||pending.some(x=>x.stage===5&&x.level===10);
const depLabel=deps=>(deps??[]).map(d=>(d.type==='pic'?'P':'S')+(d.id+1)).join('・')||'露出面';

// Archive before replacing any completed challenge, including restart and seed routes.
function preserveMaouClear(raw,definition){
 if(debugMaou||raw===null)return;
 const v=JSON.parse(raw);if(!v.done)return;
 if(cloudStore&&v.uid!==cloudStore.uid)throw Error('CLEAR_OWNER_MISMATCH');
 const vault=createClearVault({storage:localStorage,uid:v.uid??null,validate:x=>validMaou(definition,x)});
 vault.preserve(raw);
}
async function protectExistingMaou(){
 if(debugMaou)return;
 const raw=saveStorage.getItem(store+'-maou');if(raw===null)return;
 const v=JSON.parse(raw);await maouValidator.prepare(v);maouProtection.inspect(raw);
 const st=STAGES[6];const definition=st&&st.seed===v.seed&&savedGenerator(st)===savedGenerator(v)?st:(await getMaouDefinition(v.seed,null,savedGenerator(v))).st;
 if(saveStorage.getItem(store+'-maou')!==raw)throw Error('CLEAR_CHANGED');
 preserveMaouClear(raw,definition);
 if(cloudStore&&!await cloudStore.flushSlot('maou'))throw Error('CLEAR_SYNC_UNCONFIRMED');
}
$('maou-history').onclick=()=>{if(sending||live||liveStarting||cloudStore&& !cloudStore.suspend()){msg('保存・観戦の終了後に履歴を開いてね');return}readonlyNavigation=true;recoveryView=true;runtimeReady=false;location.href='./maou-recovery.html?history=1'};
function persistMaou(state=s){
 if(!state||state.stage!==6)return true;
 if(recoveryView)return false;
 const k=store+'-maou';
 try{
  if(saveStorage.getItem(k)!==maouRaw){pawConflict=true;return false}
  const v=state.failed?{uid:state.uid??null,failed:true,seed:state.seed,nextSeed:state.nextSeed,resultId:state.resultId,generator:savedGenerator(state),...(state.nextGenerator===undefined?{}:{nextGenerator:state.nextGenerator})}:state,raw=JSON.stringify(v);
  if(!debugMaou){maouValidator.register(STAGES[6]);maouProtection.commit(maouRaw,raw)}else{saveStorage.setItem(k,raw);if(saveStorage.getItem(k)!==raw)throw Error('WRITE_UNCONFIRMED')}maouRaw=raw;
 }catch(e){$('status').textContent='魔王セーブ保存失敗：保存容量・競合を確認してください';return false}
 safeWrite(store+'-active',{mode:'maou'});return true;
}
function pawDialog(kind,title,message,primary,action,secondary=null){
 pawDialogKind=kind;pawAction=action;pawSecondary=secondary;const d=$('paw-dialog');$('paw-title').textContent=title;$('paw-message').textContent=message;$('paw-dialog-count').textContent=isMaou()&&s.miraclePaw?'復活の肉球 '+s.miraclePaw.remaining+' / 3':'';$('paw-primary').textContent=primary;$('paw-primary').disabled=!action;$('paw-secondary').hidden=!secondary;$('paw-reload').hidden=kind!=='save-error';$('paw-export').hidden=kind!=='save-error';if(!d.open)d.showModal();
}
function closePawDialog(){pawDialogKind='';pawAction=pawSecondary=null;if($('paw-dialog').open)$('paw-dialog').close()}
$('paw-export').onclick=()=>{const state=s?.done?s:(pawJob?.next??s);if(!state)return;const url=URL.createObjectURL(new Blob([JSON.stringify({format:'nyan-maou-recovery-backup',version:1,game:'cube',uid:state.uid??null,candidates:[{source:'memory',raw:JSON.stringify(state)}]})],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='nyan-maou-unsaved-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$('paw-dialog').addEventListener('cancel',e=>e.preventDefault());
$('paw-primary').onclick=()=>pawAction?.();$('paw-secondary').onclick=()=>pawSecondary?.();$('paw-reload').onclick=()=>location.reload();
function pawSaveError(){
 pawDialog('save-error','保存確認が必要です',pawConflict?'別の保存状態が検出されました。上書きせず停止しています。再読み込みして保存状態を確認してください。':'進捗は保持しています。保存容量またはクラウド同期を確認し、保存を再試行してください。確認できるまで操作できません。','保存を再試行',pawConflict?null:retryPawCommit);
}
function commitPaw(next,after){
 if(pawJob||pawConflict)return;
 pawJob={next,after,local:false,running:false};void retryPawCommit();
}
async function retryPawCommit(){
 const j=pawJob;if(!j||j.running||pawConflict)return;j.running=true;
 try{
  if(!j.local){if(!persistMaou(j.next)){pawSaveError();return}j.local=true;s=j.next}
  if(cloudStore){
   pawDialog('saving','奇跡を記録中','クラウドの保存確認後に再開します。','保存確認中',null);
   if(!await cloudStore.flushSlot('maou')){pawSaveError();return}
  }
  pawJob=null;closePawDialog();
 }catch(e){console.error(e);pawSaveError();return}finally{j.running=false}
 if(!pawJob){try{j.after?.()}catch(e){console.error(e);$('status').textContent='保存済み。表示の再確認のため再読み込みしてください。'}}
}
function showPawChoice(){
 if(!isMaou()||!s.miraclePaw?.pendingRevive)return;
 closeColor();closePicross();hideTransition();stopMusic();
 pawDialog('revive','魔王の爆弾が発動したにゃ！','復活の肉球を1個使えば、ここから再開できるにゃ。','肉球を使って復活する',()=>{
  if(pawJob)return;const pic=s.miraclePaw.pendingRevive.picrossId,next=revivePaw(s);if(!next)return;
  commitPaw(next,()=>{previous=performance.now();sync();openPicross(pic);renderMaouPic('奇跡の復活！ 仮選択は解除したにゃ');startMusic()});
 },()=>{if(pawJob||!confirm('全階層の進捗を失います。新しいシードで最初からやり直しますか？'))return;
  const next={...s,failed:true,nextSeed:randomSeed(),nextGenerator:2,miraclePaw:{...s.miraclePaw,pendingRevive:null}};
  commitPaw(next,()=>{queueMaouProgress(false);stopBroadcast();startMaou(s.nextSeed,false,null,nextGenerator(s))});
 });
}
function showGift(){
 if(!isMaou()||s.done||s.failed||!s.miraclePaw||s.miraclePaw.giftNoticeSeen)return;
 pawDialog('gift','天使からの贈り物','魔王に挑み続ける勇敢なにゃんこへ。\n小さな奇跡を3つ授けましょう！\n復活の肉球 × 3','ありがとうにゃ！',()=>{if(!pawJob)commitPaw(acknowledgeGift(s),()=>{sync();startMusic()})});
}
function pawUI(){
 const p=isMaou()?s.miraclePaw:null;$('paw-meter').hidden=!p;if(!p)return;
 const icons=$('paw-icons');if(icons.dataset.count!==String(p.remaining)){icons.dataset.count=String(p.remaining);icons.innerHTML=Array.from({length:3},(_,i)=>'<svg viewBox="0 0 32 32" class="'+(i<p.remaining?'':'spent')+'"><ellipse cx="16" cy="22" rx="9" ry="6"/><ellipse cx="5" cy="12" rx="3.5" ry="4.5"/><ellipse cx="12" cy="6" rx="3.5" ry="4.5"/><ellipse cx="20" cy="6" rx="3.5" ry="4.5"/><ellipse cx="27" cy="12" rx="3.5" ry="4.5"/></svg>').join('')}
 $('paw-count').textContent='復活の肉球 '+p.remaining+' / 3';
 const actual=s.moves-p.floorStartMoves,limit=p.limits[Math.min(s.floor,4)];
 $('paw-condition').textContent=s.done?'完全クリア！':s.floor===4?'階層手数：'+(p.floorRewardEligible?actual.toLocaleString():'計測対象外')+' ／ 最終階層は補充なし':!p.floorRewardEligible?'現在の階層手数は計測対象外。次の階層から手数報酬が有効':('階層手数 '+actual.toLocaleString()+' / '+limit.toLocaleString()+' 手以内で肉球 +1 ／ '+(actual>limit?'今回の手数報酬は対象外':'残り '+(limit-actual).toLocaleString()+' 手'));
 $('paw-summary').disabled=!p.summaries.length;
}
$('paw-summary').onclick=async()=>{if(!isMaou()||!s.miraclePaw)return;const text=JSON.stringify({seed:def().code,ratio:s.miraclePaw.ratio,floors:s.miraclePaw.summaries},null,2);try{await navigator.clipboard.writeText(text);msg('階層記録をコピーしたよ')}catch{prompt('階層記録をコピー',text)}};
window.addEventListener('storage',e=>{if(!cloudStore&&e.key===store+'-maou'&&e.newValue!==maouRaw){pawConflict=true;if(isMaou())pawSaveError()}});
function maouUI(){pawUI();$('debug-jump').disabled=busy;$('debug-floor').disabled=busy;const unlock=maouUnlocked(),v=safeRead(store+'-maou',null);$('maou-mode').disabled=!unlock||busy;$('maou-mode').textContent=unlock?'魔王モード':'魔王モード 🔒';$('maou-mode').className=maouPanel?'active':'';$('maou-panel').hidden=!maouPanel;$('maou-progress').hidden=!isMaou();$('maou-new').disabled=busy;$('maou-load').disabled=busy;$('maou-resume').disabled=busy||!v;$('maou-copy').disabled=!isMaou();$('maou-cancel').hidden=!maouWorker;
 if(!busy&&maouPanel)$('maou-info').textContent=isMaou()?(s.failed?'挑戦失敗。新しい封印箱を生成してください':def().code+' ／ '+def().cells.length+'ピース ／ 特殊組み木 '+def().cores+'組'):v?'保存された挑戦があります':'魔王城への挑戦を開始できます';
 if(!isMaou())return;const st=def(),floor=Math.min(4,s.floor),total=st.cells.length,removed=s.pos.filter(p=>!p).length,ids=st.floors.map((f,i)=>f===floor?i:-1).filter(i=>i>=0),done=ids.filter(i=>!s.pos[i]).length;
 $('floor-name').textContent='B'+(floor+1)+'F '+FLOORS[floor];$('floor-count').textContent='階層 '+done+' / '+ids.length;$('floor-progress').value=100*done/Math.max(1,ids.length);$('total-count').textContent='全体 '+removed+'/'+total+' 解体 ／ 残り '+(total-removed)+'個 ／ '+Math.floor(s.ms/3600000)+'時間 '+Math.floor(s.ms/60000)%60+'分';$('total-progress').value=100*removed/total;$('maou-seals').textContent=selected>=0&&s.pos[selected]&&st.floors[selected]===s.floor?visibleSealSummary(st,selected):'';$('maou-quote').textContent=s.done?'……もう魔王やめるにゃ。':s.failed?'ざんねん！ 地下1階からやり直しにゃ♡':QUOTES[floor];
 $('maou-live').disabled=debugMaou||!player||player.uid!==s.uid||s.done||s.failed;
}
function visibleSealSummary(st,i){const seen=[];const status=l=>l.deps?.length?' → '+depLabel(l.deps):'';for(const k of st.byPiece[i].screw){const l=st.screws[k];if(maouFace(st,s,i,l.cell,l.normal))seen.push('S'+(k+1)+(s.screws[k]?' 済':status(l)))}for(const k of st.byPiece[i].pic){const l=st.picrossLocks[k];if(maouFace(st,s,i,l.cell,l.normal))seen.push('P'+(k+1)+(s.picrossStates[k].open?' 済':status(l)))}return seen.length?'選択ピースの露出封印：'+seen.join(' ／ '):'選択ピースの露出封印：なし'}
function getMaouDefinition(seed,debugFloor=null,generator=2){return new Promise((resolve,reject)=>{const w=new Worker('./maou-worker.mjs?v=0.6.0',{type:'module'});maouWorker=w;maouAbort=()=>{w.terminate();maouWorker=null;maouAbort=null;reject(Error('cancelled'))};const end=()=>{w.terminate();maouWorker=null;maouAbort=null};w.onmessage=e=>{if(e.data.progress!==undefined){$('maou-info').textContent='生成・解答検証 '+e.data.progress+'%';return}end();e.data.st?resolve(e.data):reject(Error(e.data.error||'generation failed'))};w.onerror=e=>{end();reject(Error(e.message||'worker error'))};w.postMessage({seed,generator,debugFloor:debugMaou?debugFloor:null});$('maou-cancel').hidden=false})}
async function startMaou(seed,restore=false,debugFloor=null,generator=2){if(!maouUnlocked()||busy||pawJob||pawConflict||pawDialogKind==='gift'||!validGenerator(generator)||!parseMaou('M'+generator+'-'+seed))return;const old=s,oldDef=STAGES[6],oldPanel=practicePanel;save();if(pawJob||pawConflict)return;busy=true;maouPanel=true;practicePanel=false;stopBroadcast();stopMusic();$('maou-info').textContent='魔王城を建設・解答検証中…';maouUI();
 try{const before=saveStorage.getItem(store+'-maou');if(!debugMaou){if(cloudStore&&!cloudStore.isConfirmed('maou'))throw Error('SYNC_UNCONFIRMED');await protectExistingMaou()}const {st,checkpoint}=await getMaouDefinition(seed,debugFloor,generator);if(!st||st.seed!==seed||savedGenerator(st)!==generator)throw Error('generation mismatch');if(!debugMaou)maouValidator.register(st);if(saveStorage.getItem(store+'-maou')!==before)throw Error('ACTIVE_CHANGED');const saved=restore?safeRead(store+'-maou',null):null;if(restore&&!validMaou(st,saved))throw Error('魔王セーブが一致しません');resetView();setMaou(st);s=restore?saved:{...(debugMaou&&checkpoint?checkpoint:freshMaou(st)),uid:debugMaou?null:player?.uid??null,resultId:sdk?.newResultId?.()??crypto.randomUUID()};if(debugMaou){s.uid=null;if(!restore){s.ms=0;s.moves=0}if(!validMaou(st,s))throw Error('デバッグ状態の検証に失敗しました');$('debug-floor').value=String(Math.min(4,s.floor))}const next=migratePaw(s,st.referenceFloorMoves,{fresh:!restore});if(!validMaou(st,next))throw Error('肉球セーブ検証失敗');if(!debugMaou){await maouValidator.prepare(next);if(!restore){maouProtection.authorize(before,next);cloudStore?.authorizeMaouReplacement(before,next)}}
recoveryView=restore&&next.done;runtimeReady=true;$('maou-seed').value=st.code;rebuild();if(recoveryView){if(!debugMaou)maouProtection.inspect(before);showMaouClear();return}commitPaw(next,()=>{if(s.done)showMaouClear();else if(s.miraclePaw?.pendingRevive)showPawChoice();else if(!s.miraclePaw?.giftNoticeSeen)showGift();else{msg(QUOTES[s.floor]);floorTransition()}})}
 catch(e){if(oldDef)setMaou(oldDef);else delete STAGES[6];s=old;practicePanel=oldPanel;console.error(e);if(s)rebuild();$('maou-info').textContent=e.message==='cancelled'?'生成を中止しました':'生成・復元に失敗しました：'+e.message;msg($('maou-info').textContent);$('status').textContent=$('maou-info').textContent}
 finally{busy=false;maouUI();ui();startMusic();if(isMaou()&&!s.failed&&!s.done&&$('maou-live').checked)startBroadcast()}
}
$('debug-jump').onclick=()=>{if(!debugMaou||busy)return;const floor=Number($('debug-floor').value),choice=isMaou()?{seed:s.seed,generator:savedGenerator(s)}:parseMaou($('maou-seed').value)||{seed:randomSeed(),generator:2};if(!Number.isInteger(floor)||floor<0||floor>4)return;if(isMaou()&&!confirm('デバッグセーブをB'+(floor+1)+'Fの開始状態に置き換えますか？'))return;startMaou(choice.seed,false,floor,choice.generator)};
$('maou-mode').onclick=()=>{if(!maouUnlocked()||busy)return;maouPanel=true;practicePanel=false;ui()};
$('maou-new').onclick=()=>{if(saveStorage.getItem(store+'-maou')!==null&&!confirm('保存済みの魔王挑戦を置き換えます。リターン・お助けなし、復活の肉球3個。開始しますか？'))return;if(saveStorage.getItem(store+'-maou')===null&&!confirm('魔王モード：復活の肉球3個。残数0で爆弾を確定すると全階層やり直し。挑戦しますか？'))return;startMaou(randomSeed())};
function resumeMaou(v){if(!v||!validGenerator(savedGenerator(v))||v.failed&&!validFailedMarker(v)){msg('保存された再開情報の版が不明です。データは保持しています');return}return startMaou(v.failed?v.nextSeed:v.seed,!v.failed,null,v.failed?nextGenerator(v):savedGenerator(v))}
$('maou-resume').onclick=()=>{const v=safeRead(store+'-maou',null);if(v)resumeMaou(v)};
$('maou-load').onclick=()=>{const choice=parseMaou($('maou-seed').value);if(!choice){$('maou-info').textContent='M1/M2-英数字4〜16文字を入力';return}const v=safeRead(store+'-maou',null);if(v&&!v.failed&&v.seed===choice.seed&&savedGenerator(v)===choice.generator){startMaou(choice.seed,true,null,choice.generator);return}if(saveStorage.getItem(store+'-maou')!==null&&!confirm('保存済み挑戦を置き換えますか？'))return;startMaou(choice.seed,false,null,choice.generator)};
$('maou-copy').onclick=async()=>{if(!isMaou())return;try{await navigator.clipboard.writeText(def().code);msg('魔王シードをコピーしたよ')}catch{$('maou-seed').select()}};
$('maou-cancel').onclick=()=>maouAbort?.();
$('maou-low').checked=!!safeRead(store+'-maou-low',false);$('maou-low').onchange=()=>{safeWrite(store+'-maou-low',$('maou-low').checked);if(isMaou()){renderer.setPixelRatio(Math.min(devicePixelRatio,$('maou-low').checked?1:1.5));dirty=true;hideTransition()}};
function hideTransition(){clearTimeout(transitionTimer);$('maou-transition').hidden=true}
$('transition-skip').onclick=hideTransition;
function floorTransition(reward=''){if(!isMaou()||s.done||s.failed)return;hideTransition();stopMusic();if(!$('maou-low').checked&&!matchMedia('(prefers-reduced-motion: reduce)').matches){$('transition-title').textContent='B'+(s.floor+1)+'F '+FLOORS[s.floor];$('transition-quote').textContent=QUOTES[s.floor]+(reward?' ／ '+reward:'');$('maou-transition').hidden=false;transitionTimer=setTimeout(hideTransition,2300)}if(reward)msg(reward);startMusic()}
function renderMaouPic(message){renderSmartPic(message,true)}
function toggleMark(i,b,state){if(pawLocked()||busy||s.failed)return;if(maouMarks.has(i))maouMarks.delete(i);else maouMarks.add(i);b.classList.toggle('tentative',maouMarks.has(i));b.textContent=state.grid[i]?'●':maouMarks.has(i)?'＋':'';$('pic-msg').textContent='仮選択 '+maouMarks.size+'マス。確定すると爆弾判定。';$('pic-commit').disabled=!maouMarks.size}
$('pic-mark-clear').onclick=()=>{if($('picross').hidden||picView.gesturing||busy||pawLocked())return;maouMarks.clear();renderMaouPic('仮選択を解除したよ')};
$('pic-commit').onclick=()=>{if($('picross').hidden||picView.gesturing||!isMaou()||busy||s.failed||pawLocked()||!maouMarks.size||!canUsePicross(s,activePic))return;const lock=def().picrossLocks[activePic],cells=[...maouMarks];maouMarks.clear();const bomb=cells.find(i=>lock.bombs.includes(i));if(bomb!==undefined){const next=stageBomb(s,activePic);if(next){closePicross();stopMusic();commitPaw(next,showPawChoice)}else{tapPicross(s,bomb,activePic);failMaou()}return}let result='changed';// Unpaint wrong marks first; once solved no further operations.
 cells.sort((a,b)=>Number(s.picrossStates[activePic].grid[b])-Number(s.picrossStates[activePic].grid[a]));for(const i of cells){result=tapPicross(s,i,activePic);if(result==='clear')break}save();sync();if(result==='clear'){closePicross();playSound(true);msg('ピクロス封印解除！')}else renderMaouPic('確定済み。数字を確認してね')};
function failMaou(){if(!isMaou()||!s.failed)return;s.nextSeed=randomSeed();s.nextGenerator=2;closePicross();closeColor();stopMusic();commitPaw(s,()=>{queueMaouProgress(false);updateBroadcast();stopBroadcast();alert('魔王の爆弾！ 全階層の進捗が消失しました。新しいシードで地下1階から再開します。');startMaou(s.nextSeed,false,null,nextGenerator(s))})}
function queueMaouProgress(clear){if(!runtimeReady||recoveryView||debugMaou||!isMaou()||!s.uid)return;const floor=Math.min(5,s.floor+1),pct=Math.floor(100*s.pos.filter(p=>!p).length/def().cells.length);for(const [metric,value] of [['maou_floor',floor],['maou_progress',pct]]){const id=s.resultId+'-'+metric+'-'+value;if(!pending.some(p=>p.id===id))pending.push({uid:s.uid,id,stage:6,metric,value})}safeWrite(store+'-pending',pending);queueMicrotask(()=>flush())}
function publicFrame(){const st=def(),total=st.cells.length,removed=s.pos.filter(p=>!p).length;return {version:1,mode:'maou',floor:Math.min(5,s.floor+1),total,removed,seconds:Math.floor(s.ms/1000),status:s.failed?'failed':s.done?'clear':'playing'}}
function updateBroadcast(){if(recoveryView||!runtimeReady||pawLocked()||busy||!live||!isMaou())return;try{const f=publicFrame();live.update(f,'B'+f.floor+'F / '+f.removed+'/'+f.total)}catch{}}
async function stopBroadcast(){liveEpoch++;liveStarting=false;const b=live;live=null;try{await b?.stop()}catch{}}
async function startBroadcast(){if(recoveryView||!runtimeReady||pawLocked()||busy||debugMaou||live||liveStarting||!isMaou()||s.failed||s.done||!player||player.uid!==s.uid||!$('maou-live').checked)return;const epoch=++liveEpoch,id=s.resultId;liveStarting=true;try{const sdk=await import('https://anmilited.github.io/nyan-portal/spectate-sdk.js');const f=publicFrame(),b=await sdk.startBroadcast({game:'cube',mode:'魔王モード',detail:'B'+f.floor+'F',playerUid:s.uid,state:f});if(epoch!==liveEpoch||!isMaou()||s.resultId!==id||s.failed||s.done||!$('maou-live').checked){await b.stop();return}live=b;msg('観戦公開を開始したよ')}catch(e){if(epoch===liveEpoch){$('maou-live').checked=false;msg('観戦公開できません。ポータルの対応を確認してね')}}finally{if(epoch===liveEpoch)liveStarting=false}}
$('maou-live').onchange=()=>{$('maou-live').checked?startBroadcast():stopBroadcast()};
function stopMusic(){clearInterval(musicTimer);musicTimer=0;if(audio){audio.close().catch(()=>{});audio=null}}
function startMusic(){if(!isMaou()||s.done||s.failed||pawLocked()||$('maou-mute').checked||document.hidden)return;if(musicTimer)return;try{audio=new (window.AudioContext||window.webkitAudioContext)();audio.resume().catch(()=>{});musicBeat=0;const tick=()=>{if(!audio||!isMaou()||s.done||s.failed||pawLocked()||document.hidden)return;const scales=[[0,3,7,10],[0,2,5,8],[0,3,6,9],[0,1,6,8],[0,3,7,11]],f=Math.min(4,s.floor),notes=scales[f],t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();o.type='triangle';o.frequency.value=110*Math.pow(2,(notes[musicBeat++%notes.length]+(musicBeat%4===0?12:0))/12);g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.022,t+.045);g.gain.exponentialRampToValueAtTime(.001,t+.45);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.48)};tick();musicTimer=setInterval(tick,520)}catch{}}
if(cloudStore)$('maou-mute').checked=!!safeRead(store+'-maou-mute',false);$('maou-mute').onchange=()=>{if(cloudStore)safeWrite(store+'-maou-mute',$('maou-mute').checked);$('maou-mute').checked?stopMusic():startMusic()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopMusic();else startMusic()});

if(cloudStore){await auth();if(player?.uid!==cloudStore.uid)throw Error('共通ID確認失敗');}selfTest();updateCam();if(debugMaou){maouPanel=true;practicePanel=false;$('maou-debug').hidden=false;$('tutorial-mode').hidden=true;$('practice-mode').hidden=true;$('stages').hidden=true;$('maou-live').closest('label').hidden=true;$('status').textContent='デバッグ専用：通常セーブやランキングに影響しません';maouUI();const v=safeRead(store+'-maou',null);if(v)await resumeMaou(v);else if(saveStorage.getItem(store+'-maou')===null)await startMaou(randomSeed());else $('status').textContent='保存データを読み込めません。削除せず保持しています。'}else{const saved=safeRead(store+'-run',null),active=safeRead(store+'-active',null);const mv=safeRead(store+'-maou',null);if(mv&&(active?.mode==='maou'||mv.miraclePaw?.pendingRevive)&&maouUnlocked()){await Promise.race([auth(),new Promise(r=>setTimeout(r,1800))]);await resumeMaou(mv)}else{if(valid(saved)){s=migrate(saved);rebuild();if(s.done)finish(false)}else{await Promise.race([auth(),new Promise(r=>setTimeout(r,1800))]);begin(0)}if(active?.mode==='practice'&&tutorialReady()){const v=safeRead(store+'-practice-'+active.level,null);if(v)await startPractice(v.level,v.seed,true,savedGenerator(v))}}}
auth();window.addEventListener('focus',auth);document.addEventListener('visibilitychange',()=>{previous=performance.now();save();if(!document.hidden)auth()});window.addEventListener('pagehide',()=>{save();stopBroadcast();stopMusic();localRelease?.()});window.addEventListener('pageshow',e=>{if(e.persisted&&!cloudStore)location.reload()});
runtimeReady=true;if(!recoveryView)void flush();
function frame(now){requestAnimationFrame(frame);axisTick(now);if(s&&!s.done&&!s.failed&&!pawLocked()&&!document.hidden&&!busy){s.ms+=Math.max(0,Math.min(1000,now-previous));if(now-lastSave>1000){save();lastSave=now;$('stats').textContent=STAGES[s.stage].cells.length-s.pos.filter(Boolean).length+'/'+STAGES[s.stage].cells.length+' 個　'+s.moves+' 手　'+Math.floor(s.ms/1000)+' 秒';if(isMaou()){maouUI();updateBroadcast()}}}previous=now;if(s?.done){if(celebration&&celebration.id===s.resultId){const t=(now-celebration.start)/1000, reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;const u=Math.max(0,Math.min(1,(t-.15)/.65));medal.scale.setScalar(t<.15?0:(1+u*.7)*(s.stage===5?3:1));medal.position.y=reduced?0:Math.sin(Math.PI*u)*.95*(s.stage===5?3:1)+(u===1?0:Math.sin(3*Math.PI*u)*.08);medal.quaternion.copy(camera.quaternion);medal.rotateY(reduced?0:Math.sin(u*Math.PI*2)*.5);if(t>1.12||reduced&&t>.25){celebration=null;$('medal').hidden=false;medal.position.y=0;medal.scale.setScalar(s.stage===5?3:1)}}else{medal.rotation.y=now*.001}dirty=true}if(dirty){drawPuzzle();dirty=false}}requestAnimationFrame(frame);
