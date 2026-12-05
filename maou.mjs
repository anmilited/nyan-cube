import {generatePicrossV2} from './picross-generation-v2.mjs?v=0.6.0';
import {parseMaouSeed,savedGenerator,validGenerator} from './generation-version.mjs?v=0.6.0';
import {validPaw} from './miracle-paw.mjs?v=0.5.0';
import {STAGES,DIRS,picrossClues} from './puzzle.mjs?v=0.2.6';
export const FLOORS=['魔王城の門','呪われた書庫','封印の機関室','絶望の回廊','魔王の玉座'];
export const QUOTES=['よく来たにゃ。帰れると思うにゃよ？','まだ入口みたいなものにゃ。','そろそろ後悔してきたかにゃ？','ここからが本番にゃ♡','……ちょっと待つにゃ。本当にここまで来たのかにゃ？'];
const N=20, K=c=>c.join(','), A=(a,b,t=1)=>a.map((x,i)=>x+b[i]*t), dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0), eq=(a,b)=>K(a)===K(b);
const corePath=[[1,3],[3,0],[0,0],[0,0],[0,0],[2,0],[2,3],[2,0],[2,0],[2,0],[4,0],[4,0],[5,5],[5,5],[6,0],[6,0],[6,0],[7,0],[7,0],[7,0],[7,0]];
const exits=new Set([0,1,4,9,11,13,16,20]);
const rng=seed=>{let h=2166136261;for(const c of seed)h=Math.imul(h^c.charCodeAt(0),16777619);return n=>{h=(Math.imul(h,1664525)+1013904223)>>>0;return Math.floor(h/4294967296*n)}};
const shuffle=(a,r)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=r(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
export const parseMaou=parseMaouSeed;
export const setMaou=st=>STAGES[6]=st;
export const maouFloor=(st,s)=>{for(let f=0;f<5;f++)if(st.floors.some((v,i)=>v===f&&s.pos[i]))return f;return 5};
const indexes=new WeakMap();
function index(st,s){let ix=indexes.get(s);if(!ix||ix.st!==st){const occ=new Map();st.cells.forEach((p,i)=>{if(s.pos[i])for(const c of p){const k=K(A(c,s.pos[i]));if(occ.has(k))throw Error('overlap');occ.set(k,i)}});ix={st,occ};indexes.set(s,ix)}return ix.occ}
export function freshMaou(st){return {stage:6,seed:st.seed,generator:savedGenerator(st),pos:st.cells.map(()=>[0,0,0]),screws:st.screws.map(()=>false),colorStates:st.colorLocks.map(l=>l.initial.slice()),picrossStates:st.picrossLocks.map(l=>({grid:Array(l.size*l.size).fill(0),open:false,blasts:0})),moves:0,ms:0,done:false,failed:false,undoLeft:0,helpLeft:0,floor:0}}
function active(st,s,i){return !s.failed&&!s.done&&!!s.pos[i]&&st.floors[i]===s.floor}
export function maouFace(st,s,i,c,n){return active(st,s,i)&&!index(st,s).has(K(A(A(c,s.pos[i]),n)))}
const depOK=(s,deps=[])=>deps.every(d=>d.type==='pic'?s.picrossStates[d.id]?.open:s.screws[d.id]);
export function maouCanScrew(st,s,k){const l=st.screws[k];return !!l&&!s.screws[k]&&maouFace(st,s,l.piece,l.cell,l.normal)&&depOK(s,l.deps)}
export function maouCanPic(st,s,k){const l=st.picrossLocks[k];return !!l&&!s.picrossStates[k].open&&maouFace(st,s,l.piece,l.cell,l.normal)&&depOK(s,l.deps)}
export function maouCanColor(st,s,k){const l=st.colorLocks[k];return !!l&&!s.screws[l.screw]&&l.cells.some((c,i)=>maouFace(st,s,l.piece,c,l.normals[i]))&&depOK(s,l.deps)}
export function maouReady(st,s,k){const l=st.colorLocks[k];return !!l&&l.target.every((v,i)=>v===s.colorStates[k][i])}
export function maouColor(st,s,i,k){if(!maouCanColor(st,s,k)||!Number.isInteger(i)||i<0||i>=5)return false;s.colorStates[k]=s.colorStates[k].map((v,j)=>Math.abs(i-j)<=1?(v+1)%4:v);s.moves++;return true}
export function maouScrew(st,s,k){if(!maouCanScrew(st,s,k)||st.colorLocks.some((l,i)=>l.screw===k&&!maouReady(st,s,i)))return false;s.screws[k]=true;s.moves++;return true}
export function maouPic(st,s,i,k){const l=st.picrossLocks[k],p=s.picrossStates[k];if(!maouCanPic(st,s,k)||!Number.isInteger(i)||i<0||i>=p.grid.length)return 'ignored';s.moves++;if(l.bombs.includes(i)){s.failed=true;return 'bomb'}p.grid[i]=1-p.grid[i];if(l.solution.every((v,j)=>v===p.grid[j])){p.open=true;return 'clear'}return 'changed'}
export function maouStep(st,s,i,d){
 if(!active(st,s,i)||!DIRS.some(v=>eq(v,d)))return {ok:false,why:'今の階層の封印を解体するにゃ'};
 const meta=st.meta[i],old=s.pos[i],next=A(old,d),occ=index(st,s),cells=st.cells[i].map(c=>A(c,next));
 if(meta.dir){const t=dot(next,meta.dir);if(t<0||!eq(next,meta.dir.map(v=>v*t)))return {ok:false,why:'組み木の溝に沿って動かすにゃ'}}
 if(meta.core&&st.meta.some((m,j)=>!m.core&&st.floors[j]===s.floor&&s.pos[j]))return {ok:false,why:'外殻の封印が魔王核を固定しているにゃ'};
 const axis=d.findIndex(Boolean),sign=d[axis],bounds=meta.bounds;
 let out=cells.every(c=>sign>0?c[axis]>bounds[1][axis]:c[axis]<bounds[0][axis]);
 const blocked=c=>occ.has(K(c))&&occ.get(K(c))!==i;
 if(cells.some(blocked))return {ok:false,why:'ほかのピースに引っかかった！'};
 if(out){for(let t=1;t<=N*3;t++)if(cells.some(c=>blocked(A(c,d,t)))){out=false;break}}
 const gate=(l)=>out||!meta.dir||dot(next,meta.dir)>l.at;
 if((st.byPiece[i]?.pic??[]).some(k=>!s.picrossStates[k].open&&gate(st.picrossLocks[k])))return {ok:false,why:'ピクロスの封印を解除するにゃ'};
 if((st.byPiece[i]?.screw??[]).some(k=>!s.screws[k]&&gate(st.screws[k])))return {ok:false,why:'呪いのネジが固定しているにゃ'};
 if(!out&&next.some(v=>Math.abs(v)>N))return {ok:false,why:'これ以上は動かせないにゃ'};
 for(const c of st.cells[i])occ.delete(K(A(c,old)));s.pos[i]=out?null:next;if(!out)for(const c of cells)occ.set(K(c),i);s.moves++;
 if(out){s.floor=maouFloor(st,s);s.done=s.floor===5}return {ok:true,out,next};
}
function faces(st,s,i){const o=index(st,s);return st.cells[i].flatMap(c=>DIRS.filter(n=>!o.has(K(A(A(c,s.pos[i]),n)))).map(n=>({cell:c,normal:n})))}
const fk=f=>K(f.cell)+'/'+K(f.normal);
function pic(r,n){const counts=Array.from({length:n},()=>1+r(n));if(counts.every(v=>v===n))counts[0]=n-1;
 // Nested row sets have uniquely determined binary margins, even after row/column permutations.
 const cols=shuffle(Array.from({length:n},(_,i)=>i),r);const solution=counts.flatMap(v=>cols.map(x=>+(x<v)));return solution}
export function generateMaou(seed,progress=()=>{},checkpoint=()=>{},generator=1){
 if(!validGenerator(generator)||!/^[A-Z0-9]{4,16}$/.test(seed))throw Error('invalid seed');
 const r=rng('M1-'+seed),st={name:'魔王の封印箱',size:N,practice:true,maou:true,seed,code:'M'+generator+'-'+seed,...(generator===2?{generator}:{}),cells:[],floors:[],meta:[],screws:[],colorLocks:[],picrossLocks:[],byPiece:[],cores:0},plan=[],groups=[],reserved=new Map(),left=new Map();
 const depth=c=>Math.min(4,Math.floor(Math.min(...c,...c.map(v=>19-v))/2));
 for(let x=0;x<N;x++)for(let y=0;y<N;y++)for(let z=0;z<N;z++){const c=[x,y,z];left.set(K(c),c)}
 const base=STAGES[4].cells;
 // Eight corner cores on B1 and B3, plus one central core on B5.
 for(const f of [0,2,4]){const lo=2*f,hi=N-4-2*f,origins=f===4?[[8,8,8]]:Array.from({length:8},(_,i)=>[i&1?hi:lo,i&2?hi:lo,i&4?hi:lo]);
 for(const o of origins){const sign=[o[0]===lo?-1:1,o[1]===lo?1:-1,o[2]===lo?1:-1],transform=c=>c.map((v,j)=>o[j]+(sign[j]>0?v:3-v)),dir=d=>d.map((v,j)=>v*sign[j]),cells=base.map(p=>p.map(transform));const group={floor:f,cells,dir,bounds:[o,o.map(v=>v+3)]};groups.push(group);for(let x=o[0];x<o[0]+4;x++)for(let y=o[1];y<o[1]+4;y++)for(let z=o[2];z<o[2]+4;z++)reserved.set(K([x,y,z]),group);}}
 function add(p,f,m){const i=st.cells.length;st.cells.push(p);st.floors.push(f);st.meta.push(m);st.byPiece.push({pic:[],screw:[]});return i}
 for(let f=0;f<5;f++){
  const lo=2*f,hi=19-2*f,bounds=[[lo,lo,lo],[hi,hi,hi]];
  const targetCells=new Set([...left.values()].filter(c=>depth(c)===f&&!reserved.has(K(c))).map(K));
  const visible=(c,d,chosen)=>{for(let t=1;t<=N;t++){const k=K(A(c,d,t));if(left.has(k)&&!chosen.has(k))return false}return true};
  while(targetCells.size){
   let d,start;for(const v of shuffle(DIRS,r)){const pool=[];for(const k of targetCells){const c=left.get(k);if(visible(c,v,new Set()))pool.push(c)}if(pool.length){d=v;start=pool[r(pool.length)];break}}
   if(!start)throw Error('shell stuck floor '+f);
   const p=[start],chosen=new Set([K(start)]),target=25+r(12);
   while(p.length<target){const opts=new Map();for(const c of p)for(const v of DIRS){const q=A(c,v),k=K(q);if(targetCells.has(k)&&!chosen.has(k)&&visible(q,d,chosen))opts.set(k,q)}if(!opts.size)break;const q=[...opts.values()][r(opts.size)];p.push(q);chosen.add(K(q))}
   for(const c of p){left.delete(K(c));targetCells.delete(K(c))}
   const i=add(p,f,{dir:d,bounds});plan.push({i,d,shell:true});
  }
  for(const group of groups.filter(g=>g.floor===f)){const start=st.cells.length;group.cells.forEach(p=>add(p,f,{core:true,bounds:group.bounds}));st.cores++;for(const [k,v] of reserved)if(v===group)left.delete(k);plan.push({start,group})}
  progress(10+f*9);
 }
 if(left.size)throw Error('unassigned cells');
 const all=new Set();for(const p of st.cells){const seen=new Set([K(p[0])]),stack=[p[0]],own=new Set(p.map(K));while(stack.length){const c=stack.pop();for(const d of DIRS){const q=A(c,d),k=K(q);if(own.has(k)&&!seen.has(k)){seen.add(k);stack.push(q)}}}if(seen.size!==p.length)throw Error('disconnected piece');for(const c of p){const k=K(c);if(all.has(k)||c.some(v=>v<0||v>=N))throw Error('invalid cells');all.add(k)}}
 // The original interlocking core contains one intentional internal void.
 st.voxels=all.size;if(st.voxels!==8000-st.cores)throw Error('unexpected void');
 setMaou(st);const s=freshMaou(st),actions=[],used=new Set();let last=null,chain=0;const initialFaces=new Map();
 const move=(i,d)=>{const v=maouStep(st,s,i,d);if(!v.ok)throw Error('route '+i+' '+K(d)+' '+v.why);actions.push(['move',i,d]);return v};
 const screw=(k)=>{if(!maouScrew(st,s,k))throw Error('screw route '+k);actions.push(['screw',k]);last={type:'screw',id:k};};
 const addSeal=(i,at,kind,f)=>{
  const pool=shuffle(faces(st,s,i).filter(v=>!used.has(i+'/'+fk(v))&&(at===0||!initialFaces.get(i)?.has(fk(v)))),r);if(!pool.length)return false;
  const deps=last&&chain<4&&(f>=1&&r(100)<65)?[last]:[];chain=deps.length?chain+1:0;
  const take=()=>{const a=pool.shift();if(a)used.add(i+'/'+fk(a));return a};
  if(kind==='color'&&pool.length>=7){const marks=Array.from({length:5},take),clue=take(),sf=take(),k=st.colorLocks.length,j=st.screws.length,target=Array.from({length:5},()=>r(4)),initial=target.slice(),scramble=Array.from({length:5+f*2},()=>r(5));
   for(const a of scramble)for(let b=0;b<5;b++)if(Math.abs(a-b)<=1)initial[b]=(initial[b]+1)%4;if(eq(initial,target)){scramble.push(0);initial[0]=(initial[0]+1)%4;initial[1]=(initial[1]+1)%4}
   st.screws.push({...sf,piece:i,locks:[i],color:'#e4a34c',at,deps});st.byPiece[i].screw.push(j);
   st.colorLocks.push({piece:i,cells:marks.map(v=>v.cell),normals:marks.map(v=>v.normal),normal:marks[0].normal,clueCell:clue.cell,clueNormal:clue.normal,target,initial,screw:j,deps});s.screws.push(false);s.colorStates.push(initial.slice());
   for(const a of scramble.slice().reverse())for(let b=0;b<3;b++){if(!maouColor(st,s,a,k))throw Error('color route');actions.push(['color',k,a])}screw(j);return true;
  }
  const face=take();if(kind==='pic'){const n=[10,10,12,15,15][f],legacy=pic(r,n),legacyBombs=shuffle(legacy.map((v,j)=>v?-1:j).filter(j=>j>=0),r).slice(0,2+f*2),k=st.picrossLocks.length,v2=generator===2?generatePicrossV2(n,st.code+'/'+k,legacyBombs.length,{tier:f>=3?3:2}):null,solution=v2?.solution??legacy,bombs=v2?.bombs??legacyBombs;st.picrossLocks.push({...face,piece:i,size:n,solution,bombs,at,deps});st.byPiece[i].pic.push(k);s.picrossStates.push({grid:Array(n*n).fill(0),open:false,blasts:0});
   for(let j=0;j<solution.length;j++)if(solution[j]){if(maouPic(st,s,j,k)==='ignored')throw Error('pic route');actions.push(['pic',k,j])}last={type:'pic',id:k};return true;
  }
  const k=st.screws.length;st.screws.push({...face,piece:i,locks:[i],color:'#c2b0a0',at,deps});st.byPiece[i].screw.push(k);s.screws.push(false);screw(k);return true;
 };
 for(const a of plan){if(a.shell){const f=st.floors[a.i];initialFaces.set(a.i,new Set(faces(st,s,a.i).map(fk)));let t=0,done=false;
  while(!done){if(t===0||t<=2&&r(100)<20+f*10){const kind=f===0?(r(5)===0?'pic':'screw'):['screw','color','pic','screw'][r(4)];addSeal(a.i,t,kind,f);if(f>=2&&r(100)<35+f*7)addSeal(a.i,t,['color','pic','screw'][r(3)],f)}
   done=move(a.i,a.d).out;if(++t>40)throw Error('shell exit')}
 }else{const {group,start}=a;for(let k=0;k<corePath.length;k++){const [j,di]=corePath[k],i=start+j,d=group.dir(DIRS[di]);if(!s.pos[i])continue;if(!st.byPiece[i].screw.length&&!st.byPiece[i].pic.length){addSeal(i,0,group.floor===0?'screw':['pic','color','screw'][r(3)],group.floor);if(group.floor===4){for(let q=1;q<4;q++)addSeal(i,0,['pic','color','screw'][r(3)],4)}}
  let v=move(i,d);if(exits.has(k))for(let t=0;!v.out&&t<24;t++)v=move(i,d);if(exits.has(k)&&!v.out)throw Error('core exit '+i)}
 } }
 if(!s.done)throw Error('planning incomplete');progress(80);
 const replay=freshMaou(st);checkpoint(st,replay);let priorFloor=0;for(const a of actions){let ok;if(a[0]==='move')ok=maouStep(st,replay,a[1],a[2]).ok;else if(a[0]==='screw')ok=maouScrew(st,replay,a[1]);else if(a[0]==='color')ok=maouColor(st,replay,a[2],a[1]);else ok=maouPic(st,replay,a[2],a[1])!=='ignored';if(!ok||replay.failed)throw Error('verified path rejected '+a[0]+' '+a[1]);if(replay.floor!==priorFloor){priorFloor=replay.floor;checkpoint(st,replay)}}
 if(!replay.done)throw Error('replay incomplete');progress(100);return st;
}
export function validMaou(st,s){if(!s||s.stage!==6||!validGenerator(savedGenerator(st))||savedGenerator(s)!==savedGenerator(st)||s.seed!==st.seed||s.failed||!Number.isFinite(s.ms)||!Number.isInteger(s.moves)||typeof s.resultId!=='string'||!Array.isArray(s.pos)||s.pos.length!==st.cells.length||!s.pos.every(p=>p===null||Array.isArray(p)&&p.length===3&&p.every(v=>Number.isInteger(v)&&Math.abs(v)<=20))||!Array.isArray(s.screws)||s.screws.length!==st.screws.length||!Array.isArray(s.colorStates)||s.colorStates.length!==st.colorLocks.length||!Array.isArray(s.picrossStates)||s.picrossStates.length!==st.picrossLocks.length)return false;
 if(!s.colorStates.every(v=>Array.isArray(v)&&v.length===5&&v.every(x=>Number.isInteger(x)&&x>=0&&x<4))||!s.picrossStates.every((v,i)=>v&&typeof v.open==='boolean'&&Array.isArray(v.grid)&&v.grid.length===st.picrossLocks[i].solution.length&&v.grid.every(x=>x===0||x===1)))return false;
 try{index(st,s);if(!validPaw(s,st))return false}catch{return false}return s.floor===maouFloor(st,s)&&s.done===(s.floor===5)}
