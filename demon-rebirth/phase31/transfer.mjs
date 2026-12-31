// Counterfactual boundary design: screen thousands of cell ownership changes in ONE streaming
// actual-world sweep per known route. Candidate ghosts are design probes, never collision rules.
import{VoxWorld,DIR}from './occupancy.mjs';import{connected}from './certify.mjs';
const E=32768,k=(x,y,z)=>(x*E+y)*E+z;
export function opportunities(board,groups,rng,{welds=true,maxPerFace=16}={}){
let w=new VoxWorld(board),cs=board.cells,G=groups,can=[],pairs=new Map,ed=new Set;
for(let j=0;j<cs.length;j++){let safe=new Map;for(let ci=0;ci<cs[j].length;ci++){let p=cs[j][ci];for(let d of DIR){let i=w.occ.get(k(p[0]+d[0],p[1]+d[1],p[2]+d[2]));if(i===undefined||i===j)continue;let seam=G[i].some(h=>!G[j].includes(h));let s=i+','+j+','+ci;if(!ed.has(s)&&(seam||rng()<.28)){ed.add(s);let t=safe.get(ci);if(t===undefined){t=cs[j].length>3&&connected(cs[j].filter((_,x)=>x!==ci));safe.set(ci,t)}if(t)can.push({i,j,q:[p],seam,kind:'finger',rank:rng()})}
if(seam&&welds&&cs[j].length+cs[i].length<=65){let b=i+','+j;if(!pairs.has(b))pairs.set(b,{i,j,q:cs[j],seam,kind:'weld',rank:rng()})}
}}}
let by=new Map;for(let c of pairs.values()){let id=G[c.i]+':'+G[c.j];let set=by.get(id);if(!set)by.set(id,set=[]);set.push(c)}for(let set of by.values())can.push(...set.sort((a,b)=>a.rank-b.rank).slice(0,maxPerFace));
return can}
export function sweep(board,route,can){let w=new VoxWorld(board),own=Array.from({length:w.n},()=>[]),live=new Map;
let ghosts=[];for(let cand of can){if(cand.bad)continue;for(let p of cand.q){let g={c:cand,p,pos:null};ghosts.push(g);own[cand.i].push(g)}}
function insert(g,pp){let p=g.p,idx=k(p[0]+pp[0],p[1]+pp[1],p[2]+pp[2]);g.pos=idx;let arr=live.get(idx);if(!arr)live.set(idx,arr=new Set);arr.add(g)}
function del(g){if(g.pos===null)return;let a=live.get(g.pos);a.delete(g);if(!a.size)live.delete(g.pos);g.pos=null}
for(let g of ghosts)insert(g,[0,0,0]);
for(let [i,d,l]of route){let pos=w.poses[i],v=DIR[d],lim=w.limit(i,d),end=lim[1]&&l===lim[0];for(let g of own[i])del(g);
for(let c of board.cells[i]){let x=c[0]+pos[0],y=c[1]+pos[1],z=c[2]+pos[2];for(let h=1;h<=l;h++){x+=v[0];y+=v[1];z+=v[2];let arr=live.get(k(x,y,z));if(arr)for(let g of arr){let S=g.c;if(S.bad||S.i===i)continue;if(S.j===i&&(S.kind==='weld'||g.p===c))continue;S.bad=true}}}
// Sweep the receiver's additional material against static original bodies; final ray extends
// at least through detached board even if the enlarged shape now needs a longer last move.
for(let g of own[i]){let S=g.c;if(S.bad)continue;let p=g.p,x=p[0]+pos[0],y=p[1]+pos[1],z=p[2]+pos[2],pp=w.poses[S.j],n=l;if(end){let a=d>>1;n=Math.max(l,(d%2===0?board.bounds[a]-(p[a]+pos[a]):p[a]+pos[a]+1))}
for(let h=1;h<=n;h++){x+=v[0];y+=v[1];z+=v[2];let j=w.occ.get(k(x,y,z));if(j===undefined||j===i)continue;if(j===S.j&&(S.kind==='weld'||pp&&x===p[0]+pp[0]&&y===p[1]+pp[1]&&z===p[2]+pp[2]))continue;S.bad=true;break}}
w.move(i,d,l,lim);if(!end)for(let g of own[i])if(!g.c.bad)insert(g,w.poses[i])}
return can.filter(x=>!x.bad)}
export function pairConflicts(board,seq,ed){let own=Array.from({length:board.cells.length},()=>[]),live=new Map,poses=board.cells.map(()=>[0,0,0]),conf=Array.from({length:ed.length},()=>new Set),alive=[];
function add(v,c){let key=k(...c);alive[v]=key;let a=live.get(key);if(!a)live.set(key,a=new Set);a.add(v)}
function del(v){let a=live.get(alive[v]);a.delete(v);if(!a.size)live.delete(alive[v])}
ed.forEach((o,v)=>{own[o.i].push(v);add(v,o.q[0])});
for(let [i,d,l,end]of seq){let p=poses[i],v=DIR[d];for(let h of own[i])del(h);for(let h of own[i]){let c=ed[h].q[0].map((x,a)=>x+p[a]),a=d>>1,L=end?Math.max(l,d%2?c[a]+1:board.bounds[a]-c[a]):l;for(let j=1;j<=L;j++){for(let a=0;a<3;a++)c[a]+=v[a];let mates=live.get(k(...c));if(mates)for(let g of mates){conf[h].add(g);conf[g].add(h)}}}if(end){poses[i]=null}else{p[d>>1]+=(d%2?-1:1)*l;for(let h of own[i])add(h,ed[h].q[0].map((x,a)=>x+p[a]))}}
return conf}
