import {structure} from './architecture.mjs';
// Offline certificate-frontier scale engine, no storage/render/game imports. All constraint metadata
// below is discarded by the actual mover. An unresolved geometric intersection rejects the candidate.
import{decide}from '../phase31/qualify.mjs';import{graft}from '../phase31/graft.mjs';import bank from '../phase31/bank3.mjs';import keys from '../phase31/keystones.mjs';import{VoxWorld}from '../phase31/occupancy.mjs';
import{replayGlobal}from '../phase31/certify.mjs';import{polish}from '../phase31/polish.mjs';
export function rng(seed){let h=2166136261;for(let c of String(seed))h=Math.imul(h^c.charCodeAt(0),16777619);return()=>{h^=h<<13;h^=h>>>17;h^=h<<5;return(h>>>0)/4294967296}}
const permutations=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
function shape(target,kind,r){let id=kind==='wall'?1:kind==='spire'?2:0,p=keys[id],g=Math.max(5,Math.round((target-p.board.cells.length)/10)),best=null;
for(let nx=2;nx<=Math.max(8,Math.ceil(Math.cbrt(g)*4));nx++){for(let ny=2;ny<=Math.max(14,Math.ceil(Math.cbrt(g)*5));ny++){for(let nz=2;nz<=Math.max(6,Math.ceil(Math.cbrt(g)*1.8));nz++){let B=[],m=0;for(let y=0;y<ny;y++)for(let z=0;z<nz;z++)for(let x=0;x<nx;x++){
if(kind==='spire'){let width=1-(y>=Math.floor(ny*.80)?.38:y>=Math.floor(ny*.48)?.18:0),u=Math.abs((2*x+1)/nx-1),v=Math.abs((2*z+1)/nz-1);if(u>width||v>width||u+v>width*1.56)continue}
if(kind==='wall'&&ny>=3&&y===ny-1&&x%4===2&&z!==Math.floor(nz/2))continue;
if(kind==='cube'&&x>=nx-2&&y>=ny-2&&z>=nz-2)continue;
B.push([x,y,z]);m++}if(!m)continue;let ratio=kind==='wall'?[3.4,1.35,1]:kind==='spire'?[1,2.6,1]:[1,1,1],ar=Math.abs(Math.log(nx/nz*ratio[2]/ratio[0]))+Math.abs(Math.log(ny/nz*ratio[2]/ratio[1]));
let score=Math.abs(m-g)/Math.max(g,8)*7+ar*.53+(kind==='wall'&&nx*5<30?.4:0);if(!best||score<best.score)best={nx,ny,nz,B,m,score}}}}
let {nx,ny,nz,B}=best,coreOffset=kind==='cube'?[(nx-2)*5,(ny-2)*5,(nz-2)*5]:kind==='wall'?[Math.max(0,Math.floor((nx*5-30)/2)),ny*5,Math.max(0,Math.floor((nz*5-6)/2))]:[Math.max(0,Math.floor((nx*5-5)/2)),ny*5,Math.max(0,Math.floor((nz*5-5)/2))];return{...best,core:p,coreOffset}}
function occupancyGraph(board,home,masks,keyRegion){let members=Array.from({length:masks.length+1},()=>new Set),links=new Map,maskMap=new Map(masks.map((p,i)=>[p.join(','),i])),E=keyRegion,kg=masks.length;
function reg(c){if(c.every((x,a)=>x>=E[0][a]&&x<E[0][a]+E[1][a]))return kg;return maskMap.get(c.map(n=>Math.floor(n/5)).join(','))}
let crosses=0,maxSpan=0,kind={x:0,y:0,z:0,keystone:0};board.cells.forEach((p,i)=>{let seen=new Set(p.map(reg).filter(x=>x!==undefined)),pos=new Map(p.map(c=>[c.join(','),c]));if(seen.size>1)crosses++;maxSpan=Math.max(maxSpan,seen.size);for(let c of p){let j=reg(c);if(j===undefined)continue;for(let a=0;a<3;a++){let n=c.slice();n[a]++;if(!pos.has(n.join(',')))continue;let k=reg(n);if(k===undefined||k===j)continue;members[j].add(k);members[k].add(j);let int=[j,k].sort((a,b)=>a-b).join('-');if(!links.has(int)){links.set(int,i);kind[['x','y','z'][a]]++;if(j===kg||k===kg)kind.keystone++}}}});
let visited=new Set,components=[],regionLists=[];for(let j=0;j<members.length;j++){if(visited.has(j))continue;let q=[j];visited.add(j);for(let k=0;k<q.length;k++)for(let h of members[q[k]])if(!visited.has(h)){q.push(h);visited.add(h)}components.push(q.length);regionLists.push(q)}regionLists.sort((a,b)=>b.length-a.length);return{repairRegions:regionLists.slice(1).flat(),components:components.sort((a,b)=>b-a),crosses,maxSpan,links:links.size,axes:kind}}
function build({seed='FIRST',kind='wall',target=160,edits=true,swaps={}}={}){if(!Number.isSafeInteger(target)||target<140||target>4500)return{rejected:true,reason:'unsupported shape/target'};
let r=rng(String(seed)+'|'+kind+'|'+target),sh=['cube','wall','spire'].includes(kind)?shape(target,kind,r):structure(target,kind,keys),{B,core,coreOffset}=sh,tiles=[],blocks=[],groups=[],ids=[],bodyN=B.length,maskMap=new Map(B.map((p,i)=>[p.join(','),i])),src=[];
for(let g=0;g<B.length;g++){let bi=Math.floor(r()*bank.length),pi=Math.floor(r()*6);if(swaps[g]){let rr=rng(String(seed)+'|repair|'+g+'|'+swaps[g]);bi=Math.floor(rr()*bank.length);pi=Math.floor(rr()*6)}let p=bank[bi],perm=permutations[pi],v=B[g], off=v.map(x=>x*5),hi=perm.indexOf(0);let neigh=v.slice();neigh[hi]++;let border=!maskMap.has(neigh.join(',')),worldDir=d=>perm.indexOf(d>>1)*2+d%2;
let q=p.cells.map(cs=>cs.filter(c=>!border||!(c[0]===5&&c[1]===2&&c[2]===2)).map(c=>perm.map((j,a)=>off[a]+c[j])));
let index=blocks.length;let cv=rr=>rr.map(([i,d,n,end])=>[index+i,worldDir(d),n,end]);tiles.push({sol:cv(p.sol),alt:cv(p.alt)});for(let cs of q){blocks.push(cs);groups.push([g])}src.push([p.seed,perm])}
// Resolve transformed port compatibility: receiver's local ingress can be on another signed
// axis. Any donor tab colliding with occupied wood must be withdrawn before planning; empty
// pockets remain physical fingers. Do not delete any core cell to fake assembly.
let fill=new Set;for(let i=0;i<blocks.length;i++){let g=groups[i][0];for(let c of blocks[i])if(c.every((x,a)=>Math.floor(x/5)===B[g][a]))fill.add(c.join(','))}
for(let i=0;i<blocks.length;i++){let g=groups[i][0];blocks[i]=blocks[i].filter(c=>c.every((x,a)=>Math.floor(x/5)===B[g][a])||!fill.has(c.join(',')))}
let idx=blocks.length,kg=B.length,cv=rr=>rr.map(([i,d,n,end])=>[idx+i,d,n,end]);tiles.push({sol:cv(core.sol),alt:cv(core.alt)});for(let cs of core.board.cells){blocks.push(cs.map(c=>c.map((v,a)=>v+coreOffset[a])));groups.push([kg])}
let bounds=[0,1,2].map(a=>1+Math.max(...blocks.flat().map(c=>c[a]))),board={bounds,cells:blocks,groups,seed:String(seed),kind,method:'solid-angle frontier with swept bilateral boundary transfer'},seq=(which,order)=>[...order,kg].flatMap(g=>tiles[g][which]),ord=B.map((_,i)=>i),o1=ord.slice().sort((i,j)=>B[i][1]-B[j][1]||B[i][2]-B[j][2]||B[i][0]-B[j][0]),o2=ord.slice().sort((i,j)=>B[i][0]-B[j][0]||B[i][2]-B[j][2]||B[i][1]-B[j][1]),sequence=seq('sol',o1),sequenceB=seq('alt',o2);
let x=replayGlobal(board,sequence),y=replayGlobal(board,sequenceB);if(!x.clear||!y.clear)return{rejected:true,reason:'full replay blocked before boundary refinement',error:x.error||y.error};
let z={board,sequence,sequenceB,ops:x.ops,alternate:y.ops,stats:{a:x.stats,b:y.stats}};
let allowed=new Set(core.sol.filter(o=>o[3]).slice(0,Math.floor(core.board.cells.length*.39)).map(o=>o[0]));let keyed=new Set(core.alt.filter(o=>o[3]).slice(0,Math.floor(core.board.cells.length*.39)).filter(o=>allowed.has(o[0])).map(o=>o[0]+idx));
if(edits){z=polish(z,r,{fixedGroups:new Set([kg]),keystoneMutable:new Set(core.board.cells.map((_,i)=>idx+i)),keyEarly:keyed});const region=c=>c.every((x,a)=>x>=coreOffset[a]&&x<coreOffset[a]+core.board.bounds[a])?kg:maskMap.get(c.map(n=>Math.floor(n/5)).join(','));z=graft(z,region,kg+1,r)}
let geom=occupancyGraph(z.board,groups,B,[coreOffset,core.board.bounds]),ww=new VoxWorld(z.board),opening=ww.straight().length;
let result={board:z.board,ops:z.ops,alternate:z.alternate,stats:{...z.stats,polish:z.metrics,graft:z.graft,groups:B.map(([x,y,z])=>({x,y,z})),homeCount:B.length+1,core:{id:core.id,offset:coreOffset,bounds:core.board.bounds,start:idx,size:core.board.cells.length},geom,direct:opening,wood:z.board.cells.length,voxels:z.board.cells.flat().length,maskCells:125*B.length+core.mask,source:src,bankSize:bank.length},qualified:false,tier:'engineering'};if(edits){let q=decide(result);result.stats.screen=q;result.qualified=q.qualified;result.tier=q.qualified?'trial':'engineering'}return result;}

// An unsuccessful architecture is not replaced with a preselected easy board. Resynthesize only
// the disconnected components and a narrow physical contact neighborhood, then reprove BOTH
// complete routes and the entire qualification screen. The same input and budget replay identically.
export function generate(options={}){let first=build(options),best=first,swaps={},history=[];
if(!first.board)return first;const limit=options.edits===false?0:Math.max(0,Math.min(3,options.repairBudget??2));
const rec=z=>({qualified:z.qualified===true,why:z.stats?.screen?.fail??z.reason??[],components:z.stats?.geom?.components??[],firstFloor:z.stats?.screen?.projection?.min??null});
history.push({...rec(first),resynthesized:[]});
for(let n=1;n<=limit&&!best.qualified;n++){let s=best.stats,weak=s.geom.repairRegions;if(!weak?.length||!s.screen?.fail.some(x=>x.includes('disconnected')))break;
let targets=new Set(weak.filter(i=>i<s.groups.length)),w=new VoxWorld(best.board),W=new Set(weak),near=new Map;
for(let i=0;i<w.n;i++){let g=best.board.groups[i][0];if(!W.has(g))continue;for(let c of w.cs[i])for(let d of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){let p=c.map((v,k)=>v+d[k]),j=w.occ.get((p[0]*32768+p[1])*32768+p[2]);if(j===undefined)continue;let h=best.board.groups[j][0];if(h>=s.groups.length||W.has(h))continue;near.set(h,(near.get(h)||0)+1)}}
for(let [j]of [...near].sort((a,b)=>b[1]-a[1]).slice(0,Math.max(2,Math.min(8,weak.length*2))))targets.add(j);
if(!targets.size)break;let trial={...swaps};for(let t of targets)trial[t]=n;let z=build({...options,swaps:trial});history.push({...rec(z),resynthesized:[...targets]});if(!z.board)continue;
let weight=x=>x.stats.geom.repairRegions.length*100+x.stats.screen.fail.length;if(z.qualified||weight(z)<weight(best)){best=z;swaps=trial}}
best.stats.repairAttempts=history;return best}
