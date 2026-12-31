// A relaxed local assembly can only be easier than the whole. Keep each home subset's baseline
// blocking observations and a depth-certified first release. This is a synthesis gate, not game physics.
import {world,NIL,bfs,direct} from './local-search.mjs';
export function gateContext(b,sequences){let g=b.groups.map(v=>v[0]),ng=1+Math.max(...g),members=Array.from({length:ng},()=>[]);g.forEach((a,i)=>members[a].push(i));let idx=new Map;members.forEach(q=>q.forEach((i,j)=>idx.set(i,j)));let records=members.map(()=>[]);
function frame(cells,ids,poses){let b={bounds:[8,8,8],cells:ids.map(i=>cells[i])},e=world(b),js=ids.map((_,i)=>i);return{e,js,state:poses.map(p=>p===null?NIL:e.point(p))}}
function initial(cells,ids){let cs=ids.map(i=>cells[i]),mn=[0,1,2].map(a=>Math.min(...cs.flat().map(c=>c[a]))),norm=cs.map(q=>q.map(c=>c.map((x,a)=>x-mn[a]))),bd=mn.map((_,a)=>1+Math.max(...norm.flat().map(c=>c[a]))),e=world({bounds:bd,cells:norm}),js=ids.map((_,i)=>i),v=bfs(e,e.init(),js,700,6);if(v.ops)return v.ops.length;return v.status==='closed'?99:(v.lower??0)}
let minima=members.map(ids=>initial(b.cells,ids));for(let seq of sequences){let poses=b.cells.map(()=>[0,0,0]);function snap(a){let ids=members[a],p=ids.map(i=>poses[i]?.slice()??null);if(p.every(z=>!z))return;let {e,js,state}=frame(b.cells,ids,p);if(!direct(e,state,js))records[a].push(p)}for(let a=0;a<ng;a++)snap(a);
for(let [i,d,n,end]of seq){if(end){poses[i]=null;snap(g[i])}else poses[i][d>>1]+=(d%2?-1:1)*n}}
function test(cells,a){let ids=members[a],cs=ids.map(i=>cells[i]),e=world({bounds:b.bounds,cells:cs}),js=ids.map((_,i)=>i);for(let p of records[a])if(direct(e,p.map(x=>x===null?NIL:e.point(x)),js))return false;
return initial(cells,ids)>=Math.min(7,minima[a])}
return{test,home:g,members,records,minima}}
