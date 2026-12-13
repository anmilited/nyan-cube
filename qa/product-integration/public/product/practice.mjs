import {generatePicrossV2} from './picross-generation-v2.mjs?v=0.6.0';
import {parsePracticeSeed,validGenerator} from './generation-version.mjs?v=0.6.0';
import {STAGES,DIRS,setPractice,fresh,step,turnColor,unscrew,tapPicross,picrossClues} from './puzzle.mjs?v=0.2.6';
const N=10,K=c=>c.join(','),A=(a,b,t=1)=>a.map((x,i)=>x+b[i]*t),inside=c=>c.every(x=>x>=0&&x<N);
const rng=seed=>{let h=2166136261;for(let c of seed)h=Math.imul(h^c.charCodeAt(0),16777619);return n=>{h=(Math.imul(h,1664525)+1013904223)>>>0;return Math.floor(h/4294967296*n)}};
const shuffle=(a,r)=>{a=a.slice();for(let i=a.length-1;i>0;i--){let j=r(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
export function seedCode(level,seed,generator=1){return 'C'+generator+'-'+level+'-'+seed.toUpperCase()}
export const parseSeed=parsePracticeSeed;
function coreCell(c){return c.every(x=>x>=3&&x<=6)}
function makePic(r,n){ // random unique Ferrers pattern, with rows/columns permuted by rotations/reflections
 let counts=Array.from({length:n},()=>1+r(n)).sort((a,b)=>b-a);if(counts.every(v=>v===n))counts[n-1]=n-1;
 let a=Array.from({length:n*n},(_,i)=>+(i%n<counts[Math.floor(i/n)]));if(r(2))a=Array.from({length:n*n},(_,i)=>a[(i%n)*n+Math.floor(i/n)]);if(r(2))a=Array.from({length:n*n},(_,i)=>a[Math.floor(i/n)*n+n-1-i%n]);if(r(2))a=Array.from({length:n*n},(_,i)=>a[(n-1-Math.floor(i/n))*n+i%n]);return a
}
function accessible(c,d,occ){for(let t=1;t<=32;t++)if(occ.has(K(A(c,d,t))))return false;return true}
function occupancy(st,s){let occ=new Set;st.cells.forEach((p,i)=>{if(s.pos[i])p.forEach(c=>occ.add(K(A(c,s.pos[i]))))});return occ}
function faces(st,s,i){const occ=occupancy(st,s);return st.cells[i].flatMap(c=>DIRS.filter(d=>accessible(A(c,s.pos[i]),d,occ)).map(d=>({cell:c,normal:d})))}
const fkey=f=>K(f.cell)+'/'+K(f.normal);
function addLocks(st,s,i,dir,at,r,level,used,oldFaces,actions,desired){
 const fs=shuffle(faces(st,s,i).filter(f=>!used.has(fkey(f))),r),hidden=fs.filter(f=>!oldFaces.has(fkey(f))),pool=at>0?hidden:fs;if(!pool.length)return false;
 const gate={dir,at};let kind=desired;
 if(kind==='color'){
  const own=new Set(st.cells[i].map(K)),faceSet=new Set(fs.map(fkey));let pick=null;
  for(const f of pool){for(const d of shuffle(DIRS,r)){if(d.some((v,j)=>v&&f.normal[j]))continue;let cells=[f.cell,A(f.cell,d),A(f.cell,d,2)];if(!cells.every(c=>own.has(K(c))&&faceSet.has(fkey({cell:c,normal:f.normal}))))continue;let keys=cells.map(c=>fkey({cell:c,normal:f.normal}));let free=fs.filter(z=>!keys.includes(fkey(z)));if(free.length<2)continue;pick={f,cells,keys,clue:free[0],screw:free[1]};break}if(pick)break}
  if(pick){const target=Array.from({length:3},()=>r(3)),initial=target.slice(),scramble=Array.from({length:3+Math.floor(level/2)},()=>r(3));for(const j of scramble)for(let k=0;k<3;k++)if(Math.abs(j-k)<=1)initial[k]=(initial[k]+1)%3;if(initial.every((v,j)=>v===target[j])){scramble.push(0);initial[0]=(initial[0]+1)%3;initial[1]=(initial[1]+1)%3}
   const screw=st.screws.length,k=st.colorLocks.length;st.screws.push({...pick.screw,piece:i,locks:[i],color:'#e4a34c',gate});st.colorLocks.push({piece:i,cells:pick.cells,normal:pick.f.normal,clueCell:pick.clue.cell,clueNormal:pick.clue.normal,initial,target,screw});[...pick.keys,fkey(pick.clue),fkey(pick.screw)].forEach(x=>used.add(x));for(const j of scramble.slice().reverse())actions.push(['color',k,j],['color',k,j]);actions.push(['screw',screw]);return true}
  kind='picross';
 }
 const f=pool[0];used.add(fkey(f));if(kind==='picross'){const n=level>=8?7:level>=4?5:3,legacy=makePic(r,n),empty=shuffle(legacy.map((v,j)=>v?-1:j).filter(j=>j>=0),r),k=st.picrossLocks.length,bombCount=Math.min(empty.length,1+Math.floor(level/4)),v2=st.generator===2?generatePicrossV2(n,st.code+'/'+k,bombCount,{tier:level>=8?2:0}):null,solution=v2?.solution??legacy,bombs=v2?.bombs??empty.slice(0,bombCount);st.picrossLocks.push({...f,piece:i,size:n,solution,bombs,gate});solution.forEach((v,j)=>{if(v)actions.push(['pic',k,j])});return true}
 const k=st.screws.length;st.screws.push({...f,piece:i,locks:[i],color:'#a8aeba',gate});actions.push(['screw',k]);return true
}
export function generatePractice(level,seed,{verify=true,generator=1}={}){
 if(!validGenerator(generator)||!Number.isInteger(level)||level<1||level>10||!/^[A-Z0-9]{4,16}$/.test(seed))throw Error('invalid seed');
 const r=rng(seedCode(level,seed)),left=new Map(),cells=[],directions=[];const corners=[[0,0,0],[0,6,6],[6,0,6],[6,6,0]].map(c=>c.map((v,j)=>v));const flip=[r(2),r(2),r(2)];const origins=level<4?[[3,3,3]]:level<8?[[0,0,0],[6,6,6]].map(c=>c.map((v,j)=>flip[j]?6-v:v)):corners.map(c=>c.map((v,j)=>flip[j]?6-v:v));const protectedCell=c=>origins.some(o=>c.every((v,j)=>v>=o[j]&&v<o[j]+4));
 for(let x=0;x<N;x++)for(let y=0;y<N;y++)for(let z=0;z<N;z++){let c=[x,y,z];left.set(K(c),c)}
 let count=1000-origins.length*64;while(count>0){
  let opts=[];for(let d of shuffle(DIRS,r)){let axis=d.findIndex(Boolean),front=new Map;for(let c of left.values()){let ray=c.filter((_,j)=>j!==axis).join(',');let prev=front.get(ray);if(!prev||c[axis]*d[axis]>prev[axis]*d[axis])front.set(ray,c)}let candidates=[...front.values()].filter(c=>!protectedCell(c));if(candidates.length)opts.push({d,candidates})}
  if(!opts.length)throw Error('shell stuck');let {d,candidates}=opts[r(opts.length)],start=candidates[r(candidates.length)],part=[start],chosen=new Set([K(start)]),target=Math.max(5,Math.round(34-level*2.1)+r(7)-3);
  function eligible(c){if(!inside(c)||!left.has(K(c))||protectedCell(c)||chosen.has(K(c)))return false;for(let t=1;t<=N;t++){let q=A(c,d,t);if(left.has(K(q))&&!chosen.has(K(q)))return false}return true}
  while(part.length<target){let next=new Map;for(const c of part)for(const v of DIRS){let q=A(c,v);if(eligible(q))next.set(K(q),q)}if(!next.size)break;let q=[...next.values()][r(next.size)];part.push(q);chosen.add(K(q))}
  for(const c of part)left.delete(K(c));count-=part.length;cells.push(part);directions.push(d)
 }
 // Fixed interlocking core is transformed by the seed. All shell pieces are reverse-extractable.
 const shellCount=cells.length,cores=origins.map(o=>{const perm=shuffle([0,1,2],r),sign=perm.map((v,j)=>o[j]===3?(r(2)?1:-1):(o[j]===0?-1:1)*(v===0?1:-1)),transform=c=>perm.map((v,j)=>o[j]+(sign[j]>0?c[v]:3-c[v])),dirTransform=d=>perm.map((v,j)=>d[v]*sign[j]),start=cells.length;STAGES[4].cells.forEach(p=>cells.push(p.map(transform)));return {start,dirTransform}});
 const st={name:'実践 Lv.'+level,size:N,practice:true,level,seed,code:seedCode(level,seed,generator),...(generator===2?{generator}:{}),shellCount,cells,screws:[],colorLocks:[],picrossLocks:[]};
 setPractice(st);const s=fresh(5),plan=[];const doMove=(i,d)=>{const v=step(s,i,d);if(!v.ok)throw Error('geometry '+i+' '+v.why);plan.push(['move',i,d]);return v};
 // Use a geometry-only temporary state; locks are added after the route is laid out.
 const specs=[];
 for(let i=0;i<shellCount;i++){const d=directions[i],used=new Set,initialFaces=new Set(faces(st,s,i).map(fkey));let at=0,done=false,limit=level>=7?3:level>=3?2:1;while(!done){let before=plan.length, actions=[];if((at===0&&r(100)<(35+level*5))||(at>0&&at<=limit&&r(100)<(20+level*7))){let kind=['screw','color','picross'][r(3)];if(addLocks(st,s,i,d,at,r,level,used,initialFaces,actions,kind)){specs.push({before,actions}); // unlock only for geometry planning
 s.screws=st.screws.map(()=>true);s.colorStates=st.colorLocks.map(l=>l.target.slice());s.picrossStates=st.picrossLocks.map(l=>({open:true,grid:l.solution.slice(),blasts:0}));
 }}done=doMove(i,d).out;at++;if(at>12)throw Error('shell route')}}
 const corePath=[[1,3],[3,0],[0,0],[0,0],[0,0],[2,0],[2,3],[2,0],[2,0],[2,0],[4,0],[4,0],[5,5],[5,5],[6,0],[6,0],[6,0],[7,0],[7,0],[7,0],[7,0]];
 const exits=new Set([0,1,4,9,11,13,16,20]);for(const core of cores)for(let k=0;k<corePath.length;k++){let [j,di]=corePath[k],i=core.start+j,d=core.dirTransform(DIRS[di]);if(!s.pos[i])continue;let v=doMove(i,d);if(exits.has(k))for(let t=0;!v.out&&t<10;t++)v=doMove(i,d);if(exits.has(k)&&!v.out)throw Error('core exit')}
 if(!s.done)throw Error('geometry incomplete');
 if(verify){const replay=fresh(5),by=new Map(specs.map(x=>[x.before,x.actions]));for(let k=0;k<plan.length;k++){for(const a of by.get(k)??[]){if(a[0]==='color'&&!turnColor(replay,a[2],a[1]))throw Error('color route');if(a[0]==='pic'&&tapPicross(replay,a[2],a[1])==='ignored')throw Error('pic route');if(a[0]==='screw'&&!unscrew(replay,a[1]))throw Error('screw route')}let [,i,d]=plan[k];if(!step(replay,i,d).ok)throw Error('locked route '+i+' '+k)}if(!replay.done)throw Error('verify incomplete')}
 return st
}
