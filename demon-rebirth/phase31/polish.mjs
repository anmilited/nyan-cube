import{gateContext}from './gates.mjs';import{opportunities,sweep,pairConflicts}from './transfer.mjs';import{replayGlobal,connected}from './certify.mjs';
const key=p=>p.join(',');
const cmp=(a,b)=>a.rank-b.rank;
export function polish(base,rng,options={}){let q=base,{board}=q,groups=board.groups,n=board.cells.length;let {sequence,sequenceB}=q;
let qc=gateContext(board,[sequence,sequenceB]);let source=opportunities(board,groups,rng,{welds:!!options.allowWeld,maxPerFace:12});if(options.fixedGroups){source=source.filter(o=>(!options.fixedGroups.has(groups[o.j][0])||o.seam&&options.keyEarly?.has(o.j))&&(!options.fixedGroups.has(groups[o.i][0])||o.seam&&options.keystoneMutable?.has(o.i)))}let a=sweep(board,q.ops,source);let surviving=sweep(board,q.alternate,a);let ws=surviving.filter(x=>x.kind==='weld'),fs=surviving.filter(x=>x.kind==='finger');
let committed={weld:[],finger:[]},geoVariants=0;
function replay(pcs,skip,group,alias){let ids=new Map, cs=[],gs=[],apply=(s)=>s.filter(o=>!skip.has(o[0])).map(([i,d,l,f])=>[ids.get(i),d,l,f]);pcs.forEach((t,i)=>{if(!skip.has(i)){ids.set(i,cs.length);cs.push(t);gs.push(group[i])}});let b={...board,cells:cs,groups:gs},sa=apply(sequence),sb=apply(sequenceB),a=replayGlobal(b,sa);if(!a.clear)return null;let d=replayGlobal(b,sb);if(!d.clear)return null;return{board:b,sequence:sa,sequenceB:sb,ops:a.ops,alternate:d.ops,stats:{a:a.stats,b:d.stats}}}
let used=new Set,skip=new Set,chosen=[],seams=new Map;
for(let o of ws.sort(cmp)){let edge=[groups[o.i][0],groups[o.j][0]].sort((a,b)=>a-b).join(':');if(!seams.has(edge))seams.set(edge,[]);seams.get(edge).push(o)}
for(let j=0;j<2;j++)for(let s of seams.values()){let m=s.find(o=>!used.has(o.i)&&!used.has(o.j));if(m){chosen.push(m);used.add(m.i);used.add(m.j)}}
let chosenN=chosen.length,final=q;
function test(ws,fs){let pcs=board.cells.map(q=>q.slice()),group=groups.map(x=>x.slice()),skip=new Set;for(let o of ws){if(skip.has(o.i)||skip.has(o.j))return null;pcs[o.i].push(...pcs[o.j]);skip.add(o.j);group[o.i].push(...group[o.j])}
for(let o of fs){if(skip.has(o.i)||skip.has(o.j))return null;let idx=pcs[o.j].indexOf(o.q[0]);if(idx<0)return null;pcs[o.j].splice(idx,1);pcs[o.i].push(o.q[0])}
let touched=new Set(fs.flatMap(o=>[o.i,o.j]));for(let j of touched)if(pcs[j].length<3||!connected(pcs[j]))return null;geoVariants++;return replay(pcs,skip,group)}
let stable=[];function addWoods(xs){if(!xs.length)return;let z=test([...stable,...xs],[]);if(z){stable.push(...xs);final=z;return}if(xs.length===1)return;let m=xs.length>>1;addWoods(xs.slice(0,m));addWoods(xs.slice(m))}
/* Welds scored separately; baseline triangulation is protected before accepting arbitrary fusions. */ if(options.allowWeld)addWoods(chosen);let excluded=new Set(stable.flatMap(o=>[o.i,o.j])),ed=[],touched=new Map,ownUsed=new Set,pcs=board.cells.map(q=>q.slice()),candidates=fs.filter(o=>!excluded.has(o.i)&&!excluded.has(o.j));let se=new Set;
let add=o=>{let [p]=o.q,pk=key(p);if(ownUsed.has(pk))return;let ci=pcs[o.j].indexOf(p);if(ci<0||pcs[o.j].length<4||(touched.get(o.i)||0)>=5||(touched.get(o.j)||0)>=5)return;let before=pcs[o.j],next=before.filter(x=>x!==p);if(!connected(next))return;if(!pcs[o.i].some(c=>c.reduce((n,x,k)=>n+Math.abs(x-p[k]),0)===1))return;pcs[o.j]=next;pcs[o.i].push(p);let good=qc.test(pcs,qc.home[o.j])&&(qc.home[o.i]===qc.home[o.j]||options.fixedGroups?.has(qc.home[o.i])||qc.test(pcs,qc.home[o.i]));if(!good){pcs[o.i].pop();pcs[o.j]=before;return}ed.push(o);ownUsed.add(pk);touched.set(o.i,(touched.get(o.i)||0)+1);touched.set(o.j,(touched.get(o.j)||0)+1)};
for(let o of candidates.filter(x=>x.seam).sort(cmp)){let tag=groups[o.i][0]+'|'+groups[o.j][0];if(!se.has(tag)){add(o);se.add(tag)}}
for(let o of candidates.sort((a,b)=>(b.seam-a.seam)||cmp(a,b)))add(o);
let applied=[];function adopt(xs){if(!xs.length)return;let z=test(stable,[...applied,...xs]);if(z){applied.push(...xs);final=z;return}if(xs.length===1)return;let m=xs.length>>1;adopt(xs.slice(0,m));adopt(xs.slice(m))}
let ca=pairConflicts(board,sequence,ed),cb=pairConflicts(board,sequenceB,ed),keep=new Set,cc=0;for(let j=0;j<ed.length;j++){if([...ca[j],...cb[j]].some(i=>keep.has(i))){cc++;continue}keep.add(j)}ed=ed.filter((v,i)=>keep.has(i));adopt(ed);
// Batching/ghost conflict removal can uncouple two edits whose local lower bound was validated
// together. Roll back all changes incident on any now-weak HOME, then recheck until fixed point.
let rerolls=0;while(applied.length){let weak=new Set;for(let g=0;g<qc.members.length;g++){if(!qc.test(final.board.cells,g))weak.add(g)}if(!weak.size)break;let next=applied.filter(o=>!weak.has(qc.home[o.i])&&!weak.has(qc.home[o.j]));if(next.length===applied.length){next=[]}applied=[];final=q;adopt(next);rerolls++;if(rerolls>8){applied=[];final=q;break}}
committed.weld=stable.map(o=>[o.j,o.i]);committed.finger=applied.map(o=>[o.j,o.i,o.q[0]]);
return{...final,metrics:{nTested:source.length,projectionGroupRollbacks:rerolls,ghostPairConflictRemoved:cc,baselineMin:Math.min(...qc.minima),safeFinger:fs.length,safeWeld:ws.length,proposedWeld:chosenN,geoVariants,committed,interfaceFinger:applied.filter(x=>x.seam).length}}}
