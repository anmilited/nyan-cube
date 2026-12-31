import {IDS as ids,REGION_NAMES as REGION,GATES} from './catalog.mjs';
import {World} from '../phase4/world.mjs';
import {cluesFor} from '../phase4/picross.mjs';
// Fast accidental-corruption / edition mismatch check; no client-side anti-tamper claim.
function manifest(m){let a=2166136261,b=0x9e3779b9;let text=JSON.stringify([m.region,m.origin,m.board.bounds,m.board.cells,m.decorations,m.problems,m.drops,m.milestones]);for(let i=0;i<text.length;i++){let n=text.charCodeAt(i);a=Math.imul(a^n,16777619);b=Math.imul(b+n+i,0x85ebca6b)^(b>>>11)}return text.length+':'+(a>>>0).toString(16)+':'+(b>>>0).toString(16)}
const VERSION='HNN/DEMON-REBIRTH/RELEASE/1', cp=structuredClone;
const bad=reason=>({ok:false,reason}),ok=(q={})=>({ok:true,...q}),integer=Number.isSafeInteger,eq=(x,y)=>JSON.stringify(x)===JSON.stringify(y),obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
function safeView(obj){let s=JSON.stringify(obj);if(s===undefined||s.length>4000||!obj||typeof obj!=='object'||Array.isArray(obj))return false;function v(x,depth){if(depth>5)return false;if(typeof x==='number')return Number.isFinite(x)&&Math.abs(x)<=1e8;if(typeof x==='boolean'||x===null)return true;if(typeof x==='string')return x.length<=80;if(Array.isArray(x))return x.length<=16&&x.every(y=>v(y,depth+1));return typeof x==='object'&&Object.entries(x).every(([k,y])=>k!=='__proto__'&&k!=='constructor'&&v(y,depth+1))}return v(obj,0)}
const COLORS=['赤','青','黄'];function turnColors(colors,i){return colors.map((x,j)=>Math.abs(i-j)<=1?COLORS[(COLORS.indexOf(x)+1)%3]:x)}
// Start by reversing a reachable sequence, never an already-solved edition. Inherited p0/demo/puzzle.mjs cycleColor.
function initialColors(target){return target.map((x,j)=>COLORS[(COLORS.indexOf(x)+[2,2,1][j])%3])}
const selectData=async(region)=>{const address=new URL((['east','west'].includes(region)?'../phase4/data/':'./data/')+region+'.json.gz',import.meta.url);let r=await fetch(address);if(!r.ok)throw Error('盤面資料 '+r.status);const b=new Uint8Array(await r.arrayBuffer());if(b[0]===31&&b[1]===139)return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).json();return JSON.parse(new TextDecoder().decode(b))};
export async function loadModels(){return Object.fromEntries(await Promise.all(ids.map(async id=>[id,await selectData(id)])))}
export async function loadGame({save,seed,models}={}){if(seed&&!models)throw Error('新規生成は専用Workerで検証してから読み込んでね');const m=models??await loadModels();return createGame(m,{save})}
export function createGame(models,{save}={}){
 let active='east',chosen=null,memo='',notes=[],awards={},read={},log=[],views=Object.fromEntries(ids.map(k=>[k,{}])),replaying=false,times=Object.fromEntries(ids.map(k=>[k,0]));
 if(!obj(models)||ids.some(k=>!models[k]?.board)||Object.keys(models).length!==ids.length)throw Error('16区域の城が揃っていません');
 for(const e of GATES){let src=models[e.from],dst=models[e.to],provider=Object.values(src.drops??{}).filter(d=>d.key===e.key&&d.kind===e.kind),lock=dst.decorations.filter(d=>d.tool===e.key||d.requiresAward===e.key);if(provider.length!==1||lock.length!==1)throw Error('区域間連動が一致しません：'+e.key)}
 const origins=Object.fromEntries(ids.map(k=>[k,models[k].origin])),labelMap=Object.fromEntries(GATES.map(g=>[g.key,g.label]));labelMap.WEST_SIGN='西尖塔の紋章';let visits=new Set,discoveries=new Map,regKeys=new Set(ids);
 const manifests=Object.fromEntries(ids.map(k=>[k,manifest(models[k])]));const r={},byId={},locks={},refs={},gates={},desc={};
 for(const key of ids){
 const m=models[key];if(!m||m.region!==key||!m.board||!Array.isArray(m.decorations))throw Error('別の建築物');
 byId[key]=new Map;locks[key]=new Map;refs[key]=new Map;for(const d of m.decorations){if(byId[key].has(d.id)||!Array.isArray(m.board.cells[d.piece])||!m.board.cells[d.piece].some(c=>eq(c,d.cell))||!integer(d.dir)||d.dir<0||d.dir>5||!['screw','color','inscription','picross','tool','rune'].includes(d.kind))throw Error('不正な機構配置');byId[key].set(d.id,d);let a=locks[key].get(d.piece)??[];a.push(d);locks[key].set(d.piece,a)}
 const visibleD=m.decorations.map(({id,piece,cell,dir,kind,label,hidden,size,requires})=>({id,piece,cell:cell.slice(),dir,kind,label,hidden,...(size?{size}:{}),...(requires?{requires:requires.slice()}:{})}));desc[key]=visibleD;
 for(const d of m.decorations){if((d.requires??[]).some(x=>!byId[key].has(x))||d.requiresDiscovery&&!byId[key].has(d.requiresDiscovery))throw Error('機構の参照不一致');if(d.kind==='picross'&&(!m.problems[d.id]||m.problems[d.id].size!==d.size))throw Error('絵解き不一致')}
 r[key]=init(key);
 }
 function init(k,old){return{world:null,parked:null,gone:0,unlocked:new Set,colors:{},pics:{},moves:0,undo:[],pending:null,paws:old?.paws??3,used:old?.used??0,awards:old?.awards??{},segment:0,epoch:(old?.epoch??-1)+1}}
 function pause(k){let q=r[k];if(!q?.world)return;q.parked=q.world.p;q.gone=q.world.p.length-q.world.left;q.world=null}
 function wood(k){let q=r[k];if(!q.world){let w=new World(models[k].board);if(q.parked){for(let i=0;i<w.p.length;i++)if(q.parked[i]===null||q.parked[i].some(c=>c!==0))w._idx(i,false);for(let i=0;i<w.p.length;i++)if(q.parked[i]===null){w.p[i]=null;w.left--}else if(q.parked[i].some(c=>c!==0)){w.p[i]=q.parked[i].slice();w._idx(i,true)}}q.world=w;q.parked=null}return q.world}
 function swap(k){if(k!==active){pause(active);active=k}}
 function enter(k){if(!regKeys.has(k))return bad('不明な区域');if(r[active].pending&&k!==active)return bad('爆弾の選択を先に完了してね');swap(k);if(!visits.has(k)){visits.add(k);rec(['visit',k])}return ok()}
 function remember(k,id){let d=byId[k].get(id);if(d&&!discoveries.has(id)){discoveries.set(id,{region:k,id,label:d.label})}}
 function discover(id){let d=inspect(id);if(!d.ok)return d;if(!discoveries.has(id)){remember(active,id);rec(['discover',active,id])}return d}
 function rec(a){if(!replaying)log.push(a)}
 function region(k=active){if(!ids.includes(k))throw Error('不明な区域');const q=()=>r[k],ww=()=>wood(k),pos=i=>i<0||i>=models[k].board.cells.length?null:q().world?q().world.p[i]:q().parked?q().parked[i]:[0,0,0];return{board:models[k].board,decorations:desc[k],get pending(){return cp(q().pending)},get paws(){return q().paws},get moves(){return q().moves},get elapsedMs(){return times[k]},get gone(){return q().world?q().world.p.length-q().world.left:q().gone},get count(){return models[k].board.cells.length},get view(){return cp(views[k])},get canUndo(){return q().undo.length>0&&!q().pending},get epoch(){return q().epoch},get history(){return {used:q().used,awards:cp(q().awards)}},offset(i){return pos(i)?.slice()??null},positions(){return models[k].board.cells.map((_,i)=>pos(i)?.slice()??null)},detached(i){return pos(i)===null},visible(id){let d=byId[k].get(id);return !!d&&ww().sight(d.piece,d.cell,d.dir)},solved(id){return q().unlocked.has(id)},get origin(){return models[k].origin}}}
 function noteOnce(t){if(!notes.includes(t))notes.push(t)}
 function grant(k,i){let x=models[k].drops?.[i],q=r[k];if(!x||awards[x.key])return;awards[x.key]={origin:k,piece:i,epoch:q.epoch,...x};noteOnce(REGION[k]+'：'+x.label+'を発見した')}
 function move(i,d,count=1,source='drag'){
 const k=active,q=r[k],w=wood(k),fail=reason=>({ok:false,moved:0,detached:false,reason});if(q.pending)return fail('復活の肉球を使うか選んでね');
 if(!integer(i)||i<0||i>=w.p.length||!w.p[i]||!integer(d)||d<0||d>5||!integer(count)||count<1||count>10000||!['drag','axis','pull'].includes(source))return fail('移動できません');
 const requirements=locks[k].get(i)??[];if(requirements.some(x=>!q.unlocked.has(x.id)))return fail('この木片に未解除の仕掛けがあるよ');
 let [lim,canExit]=w.limit(i,d),endable=source!=='axis',n=Math.min(count,lim-(canExit&&!endable?1:0));
 if(n<=0)return fail(canExit&&!endable?'最後は木片をドラッグして引き抜こう':'ほかの木片がつかえているよ');
 const before=w.p[i].slice(),out=w.apply(i,d,n);q.moves+=n;
 if(out){q.gone++;q.undo=[];grant(k,i);let gone=w.p.length-w.left,ref=models[k].milestones?.[gone];if(ref){let actual=q.moves-q.segment;q.segment=q.moves;if(!q.awards[gone]){let result=10*actual>13*ref?'over':q.paws===3?'full':'earned';q.awards[gone]={result,actual,ref,epoch:q.epoch};if(result==='earned')q.paws++}}}else{q.undo.push({i,d,n,before});if(q.undo.length>32)q.undo.shift()}
 rec(['move',k,i,d,count,source]);return ok({moved:n,detached:out,reason:out?'木片が抜けたよ！':n<count?'ここで止まったよ':''})
 }
 function inspect(id){const k=active,q=r[k],d=byId[k].get(id);if(!d||!region().visible(id))return bad('この面はまだ木片の奥にあるよ');let a={kind:d.kind,label:d.label,id,piece:d.piece,solved:q.unlocked.has(id),requires:d.requires??[],requiresDiscovery:d.requiresDiscovery,requiresAward:d.requiresAward,tool:d.tool};if(d.kind==='picross'){let p=models[k].problems[id],cur=q.pics[id]??{};Object.assign(a,{size:p.size,rows:cp(p.rows),cols:cp(p.cols),difficulty:p.difficulty,grid:cur.grid?.slice()??Array(p.size*p.size).fill(0),marks:cur.marks?.slice()??[]})}
 if(d.kind==='inscription')a.text=d.message;if(d.kind==='color'){a.choices=COLORS.slice();a.colors=(q.colors[id]??initialColors(d.pattern)).slice();}if(d.kind==='rune')a.choices=['月','星','環'];if(d.requiresDiscovery&&read[d.requiresDiscovery])a.text=read[d.requiresDiscovery];return ok(a)}
 function interact(id,value=null){let k=active,q=r[k],d=byId[k].get(id);if(q.pending)return bad('復活の選択中です');if(!d||!region().visible(id))return bad('仕掛けのある面が見えていないよ');if(q.unlocked.has(id))return bad('解除済み');
 if(d.requiresAward&&!awards[d.requiresAward])return bad('ほかの建築物で対応する刻印を探そう');if(d.requires?.some(x=>!q.unlocked.has(x)))return bad('先に連動する盤を解こう');if(d.requiresDiscovery&&!read[d.requiresDiscovery])return bad('別の木片にある刻印を先に探そう');
 let result='clear',oldColors=null;if(d.kind==='inscription'){if(value!==null)return bad('刻印を読む');read[id]=d.message;noteOnce(REGION[k]+'：'+d.message)}
 else if(d.kind==='tool'){if(value!==d.tool||chosen!==d.tool||!awards[d.tool])return bad('対応する道具を発見して手帳で選んでね')}
 else if(d.kind==='screw'){if(value!==null)return bad('ネジを外そう')}
 else if(d.kind==='color'){if(!obj(value)||Object.keys(value).length!==1||!integer(value.turn)||value.turn<0||value.turn>2)return bad('三色盤のどのマスを回すか選んでね');oldColors=(q.colors[id]??initialColors(d.pattern)).slice();q.colors[id]=turnColors(oldColors,value.turn);result=eq(q.colors[id],d.pattern)?'clear':'changed'}
 else if(d.kind==='rune'){if(!Array.isArray(value)||!eq(value,d.pattern))return bad('刻印と並びを見比べてね')}
 else if(d.kind==='picross'){
 const p=models[k].problems[id],n=p.size,n2=n*n,cur=q.pics[id]??={grid:Array(n2).fill(0),marks:[]};
 if(!obj(value))return bad('マスを選んでね');
 if(Object.keys(value).length===1&&integer(value.mark)&&value.mark>=0&&value.mark<n2){let j=value.mark;cur.marks=cur.marks.includes(j)?cur.marks.filter(v=>v!==j):[...cur.marks,j];rec(['interact',k,id,{mark:j}]);return ok({result:'marked'})}
 let sel=value.select;if(Object.keys(value).length!==1||!Array.isArray(sel)||!sel.length||new Set(sel).size!==sel.length||sel.some(j=>!integer(j)||j<0||j>=n2))return bad('確定マスを確認してね');
 if(sel.some(j=>p.bombs.includes(j))){q.moves++;q.undo=[];q.pending={id,move:q.moves,epoch:q.epoch};rec(['interact',k,id,{select:sel.slice()}]);return ok({result:'bomb',bomb:true})}
 for(let j of sel)cur.grid[j]=1-cur.grid[j];cur.marks=cur.marks.filter(j=>!sel.includes(j));let hints=cluesFor(cur.grid,n);result=eq(hints.rows,p.rows)&&eq(hints.cols,p.cols)?'clear':'changed';
 }
 remember(k,id);q.moves++;if(d.kind==='color'||d.kind==='screw'&&result==='clear'){q.undo.push({lock:id,...(oldColors?{oldColors}:{})});if(q.undo.length>32)q.undo.shift()}else q.undo=[];if(result==='clear')q.unlocked.add(id);rec(['interact',k,id,cp(value)]);return ok({result})
 }
 function undo(){let k=active,q=r[k],m=q.undo.at(-1);if(!m||q.pending)return bad('戻せる途中移動がありません');if(m.lock){let plate=byId[k].get(m.lock),pos=wood(k).p[plate.piece];if(!pos||pos.some(v=>v!==0)||!m.oldColors&&!q.unlocked.has(m.lock)||models[k].decorations.some(x=>x.requires?.includes(m.lock)&&q.unlocked.has(x.id)))return bad('既にその仕掛けを使ったため戻せません');q.unlocked.delete(m.lock);if(m.oldColors)q.colors[m.lock]=m.oldColors.slice();q.undo.pop();q.moves++;rec(['undo',k]);return ok()}let [l,out]=wood(k).limit(m.i,m.d^1);if(l<m.n||l===m.n&&out)return bad('元の位置へは戻せません');wood(k).apply(m.i,m.d^1,m.n);q.undo.pop();q.moves++;rec(['undo',k]);return ok()}
 function reset(mode){let k=active,q=r[k];if(mode==='bomb'&&!q.pending||mode==='manual'&&q.pending)return bad('現在はその復帰方法を選べません');r[k]=init(k,q);views[k]={};times[k]=0;rec([mode,k]);return ok()}
 function revive(){let k=active,q=r[k];if(!q.pending||q.paws<=0)return bad('この区域では復活できないよ');q.pending=null;q.paws--;q.used++;q.undo=[];rec(['revive',k]);return ok()}
 function chooseTool(x){if(x!==null&&awards[x]?.kind!=='tool')return bad('未取得の道具です');chosen=x;rec(['choose',active,x]);return ok()}
 function envelope(events){return {world:VERSION,manifests:{...manifests},origins:{...origins},active,memo,times:cp(times),views:cp(views),eventCount:log.length,history:events}}
 function snapshot(){return envelope(cp(log))}
 function checkpoint(from=0){if(!integer(from)||from<0||from>log.length)throw Error('保存差分の開始点が不正');return {...envelope(cp(log.slice(from))),from}}
 function restore(s){if(!obj(s)||s.world!==VERSION||!eq(s.manifests,manifests)||!eq(s.origins,origins)||!ids.includes(s.active)||typeof s.memo!=='string'||s.memo.length>8192||!Array.isArray(s.history)||s.eventCount!==s.history.length||s.times!==undefined&&(!obj(s.times)||!ids.every(k=>integer(s.times[k])&&s.times[k]>=0&&s.times[k]<1e13))||!s.views||!ids.every(k=>safeView(s.views[k]))||Object.keys(s).some(k=>!['world','manifests','origins','active','memo','times','views','eventCount','history'].includes(k)))throw Error('異なる世代または不正な記録');
 replaying=true;try{for(let a of s.history){if(!Array.isArray(a)||!ids.includes(a[1]))throw Error('不正な履歴');if(active!==a[1]&&r[active].pending)throw Error('未解決の爆弾をまたぐ履歴');swap(a[1]);const lens={visit:2,discover:3,move:6,interact:4,undo:2,manual:2,bomb:2,revive:2,choose:3};if(a.length!==lens[a[0]])throw Error('未対応の記録');let z=a[0]==='visit'?enter(a[1]):a[0]==='discover'?discover(a[2]):a[0]==='move'?move(...a.slice(2)):a[0]==='interact'?interact(a[2],a[3]):a[0]==='undo'?undo():a[0]==='revive'?revive():a[0]==='choose'?chooseTool(a[2]):reset(a[0]);if(!z.ok)throw Error('履歴の再演を拒否：'+z.reason)}}
 finally{replaying=false}if(active!==s.active&&r[active].pending)throw Error('未解決の爆弾をまたぐ保存');swap(s.active);times=cp(s.times??Object.fromEntries(ids.map(k=>[k,0])));views=cp(s.views);memo=s.memo;log=cp(s.history)}
 if(save)restore(save);
 return{get eventCount(){return log.length},get complete(){return ids.every(k=>region(k).gone===region(k).count)},get progress(){let regions=Object.fromEntries(ids.map(k=>[k,{gone:region(k).gone,count:region(k).count}]));let gone=ids.reduce((a,k)=>a+regions[k].gone,0),count=ids.reduce((a,k)=>a+regions[k].count,0);return {gone,count,complete:gone===count,regions}},get active(){return active},get shared(){return {labels:{...labelMap},visited:[...visits],discoveries:[...discoveries.values()].map(d=>({...d})),tools:Object.keys(awards).filter(k=>awards[k].kind==='tool'),chosen,marks:Object.keys(awards).filter(k=>awards[k].kind==='stamp'),notes:notes.slice(),memo,paws:r[active].paws}},region,move,inspect,interact,undo,chooseTool,revive,enter,discover,reset:()=>reset('manual'),bomb:()=>reset('bomb'),note(s){if(typeof s!=='string'||s.length>8192)return bad('メモが長すぎます');memo=s;return ok()},tick(ms){if(!integer(ms)||ms<0||ms>86400000||r[active].pending||region().gone===region().count)return false;times[active]+=ms;return true},setView(v){if(!safeView(v))return bad('視点が不正');views[active]=cp(v);return ok()},snapshot,checkpoint};
}

