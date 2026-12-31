import{GATES,REGION_NAMES}from './catalog.mjs';
import {World} from '../phase4/world.mjs';
import {generatePicrossV2,cluesFor} from '../phase4/picross.mjs';
const k=f=>f.cell.join(',')+'/'+f.dir,cl=['赤','青','黄'],idfig=['月','星','環'];
function h(s){let a=2166136261;for(let c of s)a=Math.imul(a^c.charCodeAt(0),16777619);return a>>>0}
// Discard mathematically easy boards rather than dressing up a simple nonogram as HARD.
export function makePicture(n,key){let p;const bombs=n>=10?5:2;for(let retry=0;retry<48;retry++){p=generatePicrossV2(n,key+(retry?'#'+retry:''),bombs,{tier:4});if(n===5||p.difficulty==='HARD')return {size:n,...cluesFor(p.solution,n),bombs:p.bombs,difficulty:p.difficulty,retry};}throw Error('hard nonogram selection budget');}
function trace(board,ops){const w=new World(board),faces=[],first=[],end=[],hops=[],cum=0;let n=0,m=0;for(let [i,d,l]of ops){if(faces[i]===undefined){faces[i]=w.faces(i);first[i]=n}if(w.apply(i,d,l))end[i]=n;hops[n]=m+=l;n++}if(w.left)throw Error('incomplete witness');return{faces,first,end,hops}}
export function compile(result,key){
 if(!result.qualified)throw Error('phase31 acceptance gate');
 const {board,ops,alternate}=result,A=trace(board,ops),B=trace(board,alternate),origin=new World(board);
 const seed=board.seed;let pools=board.cells.map((c,i)=>{let bf=new Set(B.faces[i].map(k)),init=new Set(origin.faces(i).map(k)),both=A.faces[i].filter(f=>bf.has(k(f)));both.sort((a,b)=>(+init.has(k(a)))-(+init.has(k(b)))||h(seed+k(a))-h(seed+k(b)));return{i,both,hidden:both.filter(f=>!init.has(k(f))),ra:A.first[i]/ops.length,rb:B.first[i]/alternate.length,ea:A.end[i]/ops.length,eb:B.end[i]/alternate.length}}).filter(q=>q.both.length);
 let used=new Set,decorations=[],drops={},problems={};
 function pick(filter,n=1,deep=true){let q=pools.filter(q=>!used.has(q.i)&&(!deep||q.hidden.length)&&filter(q)).sort((a,b)=>h(seed+'/'+a.i)-h(seed+'/'+b.i));if(q.length<n)throw Error('insufficient jointly available faces '+[key,q.length,n,deep]);q=q.slice(0,n);for(let x of q)used.add(x.i);return q}
 const label={screw:'真鍮の肉球ネジ',color:'三色の封印盤',inscription:'木裏の刻印',picross:'魔王の絵解き',tool:'ひび割れた黒曜石',rune:'月星の刻印台'};
 function add(q,kind,n,extra={},f=q.both[0]){const id=key+'-'+kind+'-'+n,entry={id,piece:q.i,cell:f.cell,dir:f.dir,kind,label:label[kind],hidden:q.hidden.some(t=>k(t)===k(f)),...extra};decorations.push(entry);return id}
 // Starter: visible anchor(s) near the outside; deep plates must be reachable before the carrier's FIRST motion in BOTH certified routes.
 let starter=pick(q=>q.both.some(f=>origin.sight(q.i,f.cell,f.dir)),1,false)[0];add(starter,'screw','entry',{label:'城口の真鍮ネジ'},starter.both.find(f=>origin.sight(starter.i,f.cell,f.dir)));
 let early=pick(q=>Math.max(q.ea,q.eb)<.48,2);
 let pat=[0,1,2].map((s)=>cl[h(seed+s)%3]);let glyphs=[0,1,2].map(s=>idfig[h(key+seed+s)%3]);let cid=add(early[0],'inscription','color',{message:'三色の並び：'+pat.join('・'),symbols:pat});
 let rid=add(early[1],'inscription','rune',{message:'梁の刻印：'+glyphs.join('・'),symbols:glyphs});
 let candidates=pick(q=>Math.min(q.ra,q.rb)>.5&&q.both.length>=2,2);let color=add(candidates[0],'color',1,{requiresDiscovery:cid,pattern:pat});add(candidates[0],'screw','color',{requires:[color]},candidates[0].both[1]);add(candidates[1],'rune',1,{requiresDiscovery:rid,pattern:glyphs});
 // The graph mirrors the canonical p0 ledger. Prerequisites constrain individual hidden fasteners, never entry.
 let inbound=GATES.filter(g=>g.to===key),outbound=GATES.filter(g=>g.from===key),barriers=[],gateEdges=[];
 const physical={moat:'潮見の堰',wall_n:'北の見張り台',wall_s:'落とし格子',wall_w:'控え壁裏の梁',gate:'跳ね橋の閂',tower_e:'螺旋昇降梁',workshop:'採工具架',chapel:'祭壇の交差梁',barracks:'武具庫の床下',library:'双子の回転書架',inner:'二重回廊',keep:'玉座の王冠庫',under_water:'水車の分流弁',under_engine:'交差軸受'}[key]??REGION_NAMES[key];
 const candidatesForGate=pick(q=>Math.min(q.ra,q.rb)>.42&&Math.max(q.ea,q.eb)<.91,inbound.length);
 for(let j=0;j<inbound.length;j++){let gate=inbound[j],q=candidatesForGate[j],keeps=gate.kind==='tool'?'tool':'rune';
 let extra=gate.kind==='tool'?{tool:gate.key}:{requiresAward:gate.key,requiresDiscovery:rid,pattern:glyphs};
 let lock=add(q,keeps,'link-'+gate.key,{...extra,linkKey:gate.key,label:physical+'・'+gate.label+'の封印'});barriers.push(lock);gateEdges.push({key:gate.key,id:lock,carrier:q.i});}
 for(let j=0;j<outbound.length;j++){let gate=outbound[j],latestA=Math.max(.50,...candidatesForGate.map(q=>q.ra)),latestB=Math.max(.50,...candidatesForGate.map(q=>q.rb));
 // Choose a carrier encountered AFTER all its provider's own prerequisite fasteners on BOTH routes.
 let q=pick(q=>q.ra>latestA&&q.rb>latestB,1)[0];
 add(q,'screw','supply-'+gate.key,{label:physical+'・隠し留め具',requires:barriers.slice()});drops[q.i]={key:gate.key,kind:gate.kind,label:gate.label}}
 let sizes=[5,7,10,12,15],pcs=pick(q=>q.both.length>=2,sizes.length);pcs.forEach((q,n)=>{let id=add(q,'picross',n,{size:sizes[n]});problems[id]=makePicture(sizes[n],seed+'/'+key+'/'+n);if(n===0)add(q,'screw','pic-linked',{requires:[id]},q.both[1])});
 let extra=pick(q=>true,Math.min(32,Math.floor(board.cells.length/70)));for(let j=0;j<extra.length;j++)add(extra[j],'screw',j);
 let order=[...Array(board.cells.length).keys()].sort((i,j)=>A.end[i]-A.end[j]),milestones={};for(let f of [.25,.5,.75,1]){let total=Math.ceil(board.cells.length*f);let i=order[total-1],t=A.hops[A.end[i]],prev=Object.values(milestones).reduce((a,b)=>a+b,0);milestones[total]=Math.max(1,t-prev+Math.ceil(decorations.length/4))} 
 // A face may be individually visible in both witnesses and still rely on a later clue. Check
 // actual first access order before admitting any edition, including randomly generated castles.
 const byID=new Map(decorations.map(d=>[d.id,d]));for(const R of [A,B])for(const d of decorations){for(const ref of [...(d.requires??[]),...(d.requiresDiscovery?[d.requiresDiscovery]:[])]){let prior=byID.get(ref);if(!prior||R.first[prior.piece]>R.first[d.piece])throw Error('clue order on certified route '+d.id+' / '+ref)}}
 return{region:key,board,decorations,drops,problems,milestones,origin:seed,gateEdges,routes:{ops,alternate},quality:{accepted:true,initialDirect:result.stats.direct,firstFloor:result.stats.screen.projection.min,realSeams:result.stats.geom.links,components:result.stats.geom.components,fill:result.stats.screen.fill}}}

