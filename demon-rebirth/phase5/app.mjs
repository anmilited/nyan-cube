import {diagnostic} from './diagnostic.mjs';
import {mount} from './core/mount.mjs';
import {loadGame,loadModels} from './game.mjs';
import {KEY,LOCK,openStore} from './browser-store.mjs';
import {REGIONS,REGION_NAMES,GATES} from './catalog.mjs';
import {setupMap} from './map-ui.mjs';
const $=id=>document.getElementById(id);
const DIRS=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],D_NAMES=['X＋','X−','Y＋','Y−','Z＋','Z−'];
const areaName=REGION_NAMES,kindName={screw:'真鍮の肉球ネジ',color:'三色の封印盤',inscription:'木裏の刻印',picross:'魔王ピクロス',tool:'道具の解除',rune:'刻印台'};
let game,store,slotKey='default',writable=false,failed=false,recovery=false,core=null,alt=false,selected=-1,stage=[],state={stage:0,pos:[],ms:0,done:false,screws:[],picrossStates:[],colorStates:[]},pose=null,viewTimer,generationWorker=null,generationTimeout,openGimmick=null,tentative=new Set,crossMode=false,colorInput=null,runeInput=null,ceremony=false,fallbackDrag=false,transition=false,critical=false,cityCelebrated=false;
let lastSaved=null,slotModels=null,playingSince=null,saveFlight=null,pendingSave=null,moveSaveTimer=null;const rep=t=>{$('report').textContent=String(t??'')};const act=()=>game?.region(game.active);
function reportError(e){const t=String(e?.message??e);failed=true;writable=false;$('status').textContent='保存保護・読み取り専用：'+t;$('boot').hidden=false;$('boot').textContent='保存を保護しています：'+t;rep('保存できなかった操作は確定しません。');$('generate').disabled=true;$('original').disabled=true}
function value(r,k,f){return r?.[k]??f}
const count=r=>r?.count??r?.board?.cells?.length??0,removed=r=>r?.gone??r?.positions?.().filter(x=>x===null).length??0,activeCount=()=>count(act()),activeGone=()=>removed(act());
function lockUI(){return !writable||failed||recovery||critical||transition||!!generationWorker||$('guide').open||$('journal').open||$('master-dialog').open||$('castle-clear-dialog').open||$('gimmick-dialog').open||$('reset-dialog').open||$('bomb-dialog').open||!!act()?.pending||!$('map-screen').hidden}
function actionBlocked(){return !writable||failed||recovery||critical||transition||!!generationWorker}
function showDialog(id){if(!$(id).open){captureTime();playingSince=null;$(id).showModal()}}
function closeDialog(id){if($(id).open)$(id).close()}
function getPositions(r){return r.positions().map(p=>p?.slice()??null)}
function syncState(){const r=act();if(!r)return;state.pos=getPositions(r);state.done=activeGone()===activeCount();state.moves=r.moves??0;state.ms=r.elapsedMs??0}
function cameraPose(){return core?.cameraState?.()??pose??act()?.view??{yaw:.68,pitch:.40,zoom:1,panX:0,panY:0}}
function captureTime(){const now=performance.now();if(playingSince!==null&&game){game.tick(Math.max(0,Math.min(86400000,Math.round(now-playingSince))));state.ms=act()?.elapsedMs??0}playingSince=game&&!document.hidden&&!lockUI()&&!state.done?now:null}
// Coalesce queued noncritical snapshots: newest state contains the full replay log.
async function pump(){
 if(saveFlight)return saveFlight;
 saveFlight=(async()=>{
  while(pendingSave){
   const work=pendingSave;pendingSave=null;
   if(failed){for(const done of work.waiters)done(false);continue}
   try{await store.saveDelta(work.key,work.next,work.models);lastSaved=store.active.save;for(const done of work.waiters)done(true)}
   catch(e){reportError(e);for(const done of work.waiters)done(false);if(pendingSave){for(const done of pendingSave.waiters)done(false);pendingSave=null}
    if(lastSaved){recovery=true;try{game=await loadGame({save:lastSaved,models:slotModels??undefined});if(!$('game-screen').hidden)prepareRegion();updateMap()}catch{}finally{recovery=false}}
   }
  }
 })();
 try{await saveFlight}finally{saveFlight=null;if(pendingSave)void pump();status()}
}
function persist({view=true}={}){
 if(!writable||failed||!game||recovery)return Promise.resolve(false);
 if(moveSaveTimer){clearTimeout(moveSaveTimer);moveSaveTimer=null}
 captureTime();if(view&&!$('game-screen').hidden&&core)game.setView(cameraPose());
 let next;try{const from=store.active?.key===slotKey?store.active.save.eventCount:0;next=game.checkpoint?game.checkpoint(from):{...game.snapshot(),from:0}}catch(e){reportError(e);return Promise.resolve(false)}
 return new Promise(resolve=>{
  if(pendingSave&&pendingSave.key!==slotKey)throw Error('保存切替処理の競合');
  const waiters=pendingSave?.waiters??[];waiters.push(resolve);pendingSave={key:slotKey,next,models:slotModels,waiters};status();void pump()
 });
}
async function flushSaves(){while(saveFlight||pendingSave){if(saveFlight)await saveFlight;else await pump()}return !failed}
function duration(ms){const t=Math.floor(Math.max(0,ms)/1000),h=Math.floor(t/3600),m=Math.floor(t/60)%60;return h+'時間'+m+'分'+(t%60)+'秒'}
function globalStats(){let gone=0,counted=0,cleared=0,moves=0,ms=0;for(const q of REGIONS){const r=game.region(q.id),n=count(r),g=removed(r);gone+=g;counted+=n;cleared+=n>0&&g===n?1:0;moves+=r.moves??0;ms+=r.elapsedMs??0}
 return {gone,count:counted,cleared,moves,ms,complete:counted>0&&cleared===REGIONS.length}}
function updateCityClear(show=false){if(!game)return;const g=globalStats();$('castle-clear').hidden=!g.complete;
 const summary=g.gone.toLocaleString()+'材・16区域　'+g.moves.toLocaleString()+'手　'+duration(g.ms);$('castle-clear-summary').textContent=summary;$('castle-record').textContent=summary;
 if(!g.complete){cityCelebrated=false;return}if(show&&!cityCelebrated&&!critical&&!failed&&!transition){cityCelebrated=true;showDialog('castle-clear-dialog')}
}
function status(){
 if(!game)return;
 if(!document.hidden&&!lockUI()&&!state.done)playingSince??=performance.now();const a=act();if(!a)return;
 $('status').textContent=(failed?'読み取り専用：保存保護':writable?(saveFlight||pendingSave||moveSaveTimer?'端末内へ保存中…':'端末内に保存済み'):'保存確認中')+' ｜ 残り '+(activeCount()-activeGone())+'材';
 $('paw-count').textContent='🐾 '+value(a,'paws',value(game.shared,'paws',0))+'/3';
 $('undo').disabled=lockUI()||!a.canUndo;$('show-gimmicks').disabled=failed;
 $('stats').textContent=activeGone()+'/'+activeCount()+' 個　'+(a.moves??0)+' 手　'+duration(a.elapsedMs??0);
 $('title').textContent=areaName[game.active]+'・'+activeCount()+'材';$('reset-request').disabled=actionBlocked()||$('game-screen').hidden;
 if(!$('game-screen').hidden&&state.done&&!ceremony&&!critical&&!transition&&!saveFlight&&!pendingSave&&!moveSaveTimer&&!failed){ceremony=true;$('medal').hidden=false;$('fallback-medal').hidden=false;$('clear-msg').textContent=areaName[game.active]+' '+activeCount()+'材 全離脱';updateCityClear(true)}
 if(!state.done){ceremony=false;$('medal').hidden=true;$('fallback-medal').hidden=true}
 if(a.pending&&!critical&&!transition){closeDialog('gimmick-dialog');showDialog('bomb-dialog');$('revive').disabled=actionBlocked()||value(a,'paws',value(game.shared,'paws',0))<=0}
}
function refreshSelector(reset=false){const r=act(),nav=$('piece-nav');if(reset||nav.options.length!==activeCount()+1){const options=document.createDocumentFragment();options.append(new Option('木片を選ぶ（中も可）','-1'));r.board.cells.forEach((_,i)=>options.append(new Option((i+1)+' ｜ 木片 '+(i+1),String(i))));nav.replaceChildren(options)}
 for(let i=0;i<state.pos.length;i++)nav.options[i+1].disabled=state.pos[i]===null;
 if(selected>=0&&!state.pos[selected])selected=-1;nav.value=String(selected)}
function pieceVisible(id){const r=act();return !!r&&r.visible(id)&&!r.solved(id)}
function decorationList(){const r=act(),dst=$('gimmicks');dst.replaceChildren();const visible=r.decorations.filter(d=>pieceVisible(d.id)&&(selected<0||d.piece===selected));if(!visible.length){let p=document.createElement('span');p.className='note';p.textContent=selected<0?'見つけた面はここに表示されます。木片の奥も見回そう。':'選んだ木片には、まだ露出している未解除の面がありません。';dst.append(p);return}for(const d of visible){let button=document.createElement('button');button.textContent=(d.piece+1)+' ｜ '+(d.label||kindName[d.kind]||'刻印');button.dataset.plate=d.id;button.onclick=()=>inspect(d.id);dst.append(button)}}
function selection(i){selected=i;const nav=$('piece-nav');if(nav.value!==String(i))nav.value=String(i);if(alt){$('selected-label').textContent=i<0?'木片を選択':'選択ピース '+(i+1)}if($('exposure').open)decorationList()}
function prepareRegion(){
 const a=act(),b=a.board;
 pose=a.view??{yaw:.68,pitch:.4,zoom:1,panX:0,panY:0};selected=-1;ceremony=false;fallbackDrag=false;$('fallback-drag').setAttribute('aria-pressed','false');$('fallback-drag').textContent='引き抜き OFF';
 stage[0]={...b,name:areaName[game.active]+'・'+count(a)+'材',size:Math.max(...b.bounds),screws:[],colorLocks:[],picrossLocks:[],decorations:a.decorations,practice:true};
 syncState();refreshSelector(true);status();decorationList();if(core)core.load(pose);if(alt){$('slice').value=String(Math.floor(b.bounds[2]/2));drawFallback()}
}
const mapUI=setupMap(document,REGIONS,key=>void enter(key));
for(const r of REGIONS)$('gen-region').append(new Option(r.name+'だけ',r.id));
$('under-water-entry').onclick=()=>void enter('under_water');$('under-engine-entry').onclick=()=>void enter('under_engine');
function updateMap(){
 if(!game||!store)return;
 const g=globalStats();$('map-progress').textContent=g.gone.toLocaleString()+' / '+g.count.toLocaleString()+' 材　'+(100*g.gone/g.count).toFixed(1)+'%　('+g.cleared+'/16区域)';
 $('map-total-stats').textContent=g.moves.toLocaleString()+' 手 ｜ '+duration(g.ms);
 for(const q of REGIONS){const a=game.region(q.id),n=count(a),r=removed(a),card=mapUI.cards.get(q.id);card.p.textContent=r.toLocaleString()+'/'+n.toLocaleString()+' 材　'+(100*r/n).toFixed(1)+'%'+(r===n?' ✓':'');card.b.classList.toggle('complete',r===n);card.b.classList.toggle('visited',(game.shared.visited??[]).includes(q.id))}
 $('original').disabled=slotKey==='default'||actionBlocked();$('seed').disabled=actionBlocked();$('gen-region').disabled=actionBlocked();const list=$('saved-seeds');list.replaceChildren(new Option('既定探索','default'));for(const e of store.state.slots.filter(s=>s.key!=='default'))list.append(new Option(e.key.startsWith('seed:C:')?e.key.slice(7):e.key.slice(7).replace(':',' / '),e.key));list.value=slotKey;$('resume-seed').disabled=actionBlocked();updateCityClear();
}
async function enter(key){
 if(actionBlocked()||!REGIONS.some(x=>x.id===key))return;
 transition=true;
 try{
  if(!await persist())return;playingSince=null;let x=game.enter(key);if(x===false||x?.ok===false){rep(x?.reason||'区域を開けません');return}
  if(!await persist({view:false}))return;
  closeDialog('journal');$('map-screen').hidden=true;$('game-screen').hidden=false;prepareRegion();if(!core&&!alt)initRenderer();window.scrollTo({top:0,behavior:'auto'})
 }finally{transition=false;status()}
}
async function backMap(){
 if(!game||transition||critical||act()?.pending)return;transition=true;
 try{clearTimeout(viewTimer);if(!await persist()&&!failed)return;playingSince=null;core?.suspend?.();stage[0]=null;state.pos=[];selected=-1;$('game-screen').hidden=true;$('map-screen').hidden=false;closeDialog('gimmick-dialog');updateMap();window.scrollTo({top:0,behavior:'auto'})}
 finally{transition=false;updateMap()}
}
function pureMove(i,d,drag){if(lockUI())return {ok:false,why:'保存または操作状態を確認してね'};const di=DIRS.findIndex(q=>q.every((x,j)=>x===d[j]));if(di<0)return {ok:false,why:'移動方向が不明'};captureTime();const r=game.move(i,di,1,drag?(alt?'pull':'drag'):'axis');if(!r?.moved&&!r?.detached)return {ok:false,why:r?.reason??'他の木片か仕掛けに止められています'};syncState();refreshSelector();if(r.detached)selected=-1;decorationList();return {ok:true,out:!!r.detached}}
const adapter={
 rules:{STAGES:stage,DIRS,colorLocks:()=>[],picrossLocks:()=>[],canUsePicross:()=>false,canUseScrew:()=>false,canOpenColor:()=>false,colorReady:()=>false},
 state:()=>state,theme:()=>'citadel',maxZoom:()=>15,initialDrag:'move',pose:()=>pose,locked:lockUI,ghost:()=>false,assistAllowed:()=>false,canUndo:()=>!!act()?.canUndo&&!lockUI(),
 recordUndo(){},discardUndo(){},save(){scheduleMoveSave()},tryStep:pureMove,selectionChanged:selection,markerVisible:pieceVisible,markerColors:id=>pieceVisible(id)?game.inspect(id).colors:null,onMarker:inspect,onViewChange:()=>scheduleViewSave()
};
function initRenderer(){
 try{core=mount(adapter);$('view').dataset.render='webgl'}
 catch(e){console.warn('3D initialization',e.message);$('view').querySelectorAll('canvas').forEach(c=>c.remove());fallback()}
}
function updateAfterAction(){syncState();refreshSelector();status();decorationList();if(core)core.refresh();if(alt)drawFallback();return persist()}
function select(i){if(!Number.isInteger(i)||i<0||i>=state.pos.length||!state.pos[i])return;selection(i);if(core)core.select(i);else drawFallback()}
function actionResult(x,def){if(x===true||x?.ok){void updateAfterAction();rep(x?.message||def);return true}if(act()?.pending){updateAfterAction();rep('爆弾が発動しました');return false}rep(x?.reason||'現在の状態では操作できません');return false}
function drawFallback(){
 const r=act(),b=r.board,xs=new Map,values=[];let old=Number($('slice').value)||0,lo=0,hi=b.bounds[2]-1;
 state.pos.forEach((p,i)=>{if(!p)return;for(const c of b.cells[i]){let q=c.map((v,k)=>v+p[k]);values.push([...q,i]);lo=Math.min(lo,q[2]);hi=Math.max(hi,q[2])}});
 const z=Math.max(lo,Math.min(hi,old));$('slice').min=lo;$('slice').max=hi;$('slice').value=z;
 let minx=0,maxx=b.bounds[0]-1,miny=0,maxy=b.bounds[1]-1;for(const [x,y,w,i]of values)if(w===z){xs.set(x+','+y,i);minx=Math.min(minx,x);maxx=Math.max(maxx,x);miny=Math.min(miny,y);maxy=Math.max(maxy,y)}
 const grid=$('layer-grid'),w=maxx-minx+1,h=maxy-miny+1;grid.replaceChildren();
 if(w*h<=450&&w<=14&&h<=32){grid.style.gridTemplateColumns='repeat('+w+',minmax(0,1fr))';for(let y=maxy;y>=miny;y--)for(let x=minx;x<=maxx;x++){const i=xs.get(x+','+y),b=document.createElement(i===undefined?'span':'button');b.textContent=i===undefined?'·':i+1;b.classList.toggle('active',i!==undefined&&i===selected);if(i!==undefined){b.setAttribute('aria-label','木片 '+(i+1));b.onclick=()=>select(i)}grid.append(b)}}
 else{grid.style.gridTemplateColumns='repeat(6,minmax(0,1fr))';for(const i of new Set(xs.values())){const b=document.createElement('button');b.textContent=i+1;b.classList.toggle('active',i===selected);b.onclick=()=>select(i);grid.append(b)}}
 $('selected-label').textContent=selected<0?'木片を選択':'選択ピース '+(selected+1);$('piece-nav').value=String(selected);status()
}
function fallback(){
 alt=true;$('view').hidden=true;$('view').dataset.render='fallback';$('fallback').hidden=false;
 for(const id of ['orbit','pan-mode','plus','minus','focus-mode','rotate-mode'])$(id).hidden=true;
 $('slice').oninput=drawFallback;$('axes').querySelectorAll('button').forEach(b=>b.remove());
 DIRS.forEach((d,k)=>{const btn=document.createElement('button');btn.textContent=D_NAMES[k];btn.onclick=()=>{if(selected<0)return;const force=fallbackDrag,r=pureMove(selected,d,force);if(r.ok){persist();drawFallback();rep(r.out?'木片が離脱したよ！':'1セル移動しました')}else rep(r.why)};$('axes').append(btn)});
 $('fallback-drag').onclick=()=>{fallbackDrag=!fallbackDrag;$('fallback-drag').setAttribute('aria-pressed',String(fallbackDrag));$('fallback-drag').textContent='引き抜き '+(fallbackDrag?'ON':'OFF');rep(fallbackDrag?'方向ボタンで手動引き抜き操作を行うよ。':'通常の軸操作に戻したよ')};$('slice').value=Math.floor(act().board.bounds[2]/2);drawFallback();rep('この環境では断面表示で探索します')
}
// Keep drag immediate; coalesce cell-by-cell render moves into at most one pending snapshot per 120ms.
function scheduleMoveSave(){if(!moveSaveTimer)moveSaveTimer=setTimeout(()=>{moveSaveTimer=null;void persist()},120);status()}
function scheduleViewSave(){if(!core||lockUI())return;clearTimeout(viewTimer);viewTimer=setTimeout(()=>{if(!lockUI())persist()},220)}
// The control core calls this for axis motion/pan/zoom; native text and scrolling elsewhere stay available.
for(const e of ['pointerup','pointercancel','wheel'])$('view').addEventListener(e,()=>{if(moveSaveTimer)void persist();scheduleViewSave()},{passive:true});
document.querySelectorAll('.camera-rail button,#axis-nav button').forEach(b=>b.addEventListener('click',scheduleViewSave));
function colorButton(host,val,idx,set,labels,cls){
 let b=document.createElement('button');b.className='color-cycle '+cls(idx);b.textContent=val[idx];b.setAttribute('aria-label','位置 '+(idx+1)+' '+val[idx]);b.onclick=()=>{val[idx]=labels[(labels.indexOf(val[idx])+1)%labels.length];b.textContent=val[idx];b.setAttribute('aria-label','位置 '+(idx+1)+' '+val[idx]);b.className='color-cycle '+cls(idx);set()};host.append(b)
}
function appendButton(host,label,fn){let b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;host.append(b);return b}
function showPuzzleMessage(t){$('gimmick-msg').textContent=String(t??'')}
async function interact(id,val){
 if(actionBlocked())return false;captureTime();critical=true;
 let x,success,pending,committed=true;
 try{
  x=game.interact(id,val);success=x===true||x?.ok===true;pending=act()?.pending;
  if(success||pending||x?.changed)committed=await persist();
 }finally{critical=false}
 if(!committed)return false;
 if(success||pending||x?.changed){syncState();refreshSelector();status();decorationList();if(core)core.refresh();if(alt)drawFallback()}
 showPuzzleMessage(x?.message||x?.reason||(success?'操作を記録しました。':'操作できません。露出・手がかり・道具を確認してね。'));
 if(pending){closeDialog('gimmick-dialog');showDialog('bomb-dialog');return false}
 if(success&&act().solved(id)){closeDialog('gimmick-dialog');rep('仕掛けを解除しました。木片の物理拘束はそのまま！');return true}
 return success
}
async function inspect(id){
 if(actionBlocked()||!pieceVisible(id))return;const x=game.inspect(id);if(!x?.ok){rep(x?.reason||'この面はまだ露出していません');return}
 if(game.discover){critical=true;try{const d=game.discover(id);if(d?.ok===false)return;if(!await persist())return}finally{critical=false}}
 openGimmick=id;tentative.clear();crossMode=false;colorInput=null;runeInput=null;
 $('gimmick-title').textContent=x.label||kindName[x.kind]||'見つけたもの';$('gimmick-text').textContent=x.text??'';$('gimmick-actions').replaceChildren();showPuzzleMessage('');showDialog('gimmick-dialog');renderGimmick(x)
}
function renderGimmick(x){
 let host=$('gimmick-actions');host.replaceChildren();const id=openGimmick;if(!id||!x?.ok)return;
 if(x.requires?.length||x.requiresDiscovery||x.requiresAward){const p=document.createElement('p');p.className='note';p.textContent='関連する印・仕掛け・道具を探索してください。';host.append(p)}
 if(x.kind==='screw'){appendButton(host,'ネジを外す',()=>interact(id,null))}
 else if(x.kind==='inscription'){appendButton(host,'刻印を探索ノートに記録',()=>interact(id,null))}
 else if(x.kind==='tool'){const p=document.createElement('p');p.className='note';p.textContent='探索ノートで取得した道具を選択して使う。';host.append(p);appendButton(host,(game.shared.labels?.[x.tool]??x.tool??'道具')+'を使う',()=>interact(id,x.tool))}
 else if(x.kind==='color'){
  const labels=['赤','青','黄'],colors=x.colors;
  const p=document.createElement('p');p.className='note';p.textContent='押した色と両隣が一緒に 赤→青→黄→赤 と変わるよ。手帳の刻印と同じ並びにしよう。';host.append(p);
  const row=document.createElement('div');row.className='rack';if(!Array.isArray(colors)||colors.length!==3){showPuzzleMessage('三色盤を読み込めません');return}
  colors.forEach((val,i)=>{const b=appendButton(row,val,async()=>{await interact(id,{turn:i});if($('gimmick-dialog').open&&!act().pending)renderGimmick(game.inspect(id))});b.className='color-cycle color'+labels.indexOf(val);b.setAttribute('aria-label','位置 '+(i+1)+' '+val+'を回す')});host.append(row)
 }else if(x.kind==='rune'){
  const labels=x.choices??['月','星','環'],v=runeInput??=[...labels];const row=document.createElement('div');row.className='rack';
  v.forEach((_,k)=>colorButton(row,v,k,()=>{},labels,()=>''));host.append(row);appendButton(host,'並びを確定',()=>interact(id,v.slice()))
 }else if(x.kind==='picross')renderPicross(x);
 else appendButton(host,'調べる',()=>interact(id,null))
}
function renderPicross(x){const host=$('gimmick-actions'),id=openGimmick,n=x.size;if(!Number.isInteger(n)||n<1||n>15||!Array.isArray(x.rows)||!Array.isArray(x.cols)){showPuzzleMessage('数の封印を準備できません');return}
 const rows=x.rows,cols=x.cols,grid=x.grid??[],marks=new Set(x.marks??[]);
 const rowLabel=Math.max(2,...rows.map(a=>Array.isArray(a)?a.length:1)),board=document.createElement('div');board.className='pic-board';
 const table=document.createElement('div');table.className='pic-grid';table.style.setProperty('--n',n);table.style.setProperty('--row-h',Math.min(82,11*rowLabel+12)+'px');table.style.setProperty('--cell',Math.min(34,Math.max(25,Math.floor((innerWidth-90)/n)))+'px');
 table.append(document.createElement('span'));
 for(let j=0;j<n;j++){const t=document.createElement('span');t.className='col-clue';t.textContent=cols[j].join('\n');table.append(t)}
 for(let i=0;i<n;i++){const t=document.createElement('span');t.className='row-clue';t.textContent=rows[i].join(' ');table.append(t);
 for(let j=0;j<n;j++){const k=i*n+j,b=document.createElement('button'),filled=grid[k]===1||grid[k]===true;
 b.type='button';b.className=(filled?'piece-fill ':'')+(tentative.has(k)?'tentative':marks.has(k)?'cross':'');b.textContent=tentative.has(k)?(filled?'−':'＋'):filled?'●':marks.has(k)?'×':'';b.disabled=false;b.setAttribute('aria-label',(i+1)+'行 '+(j+1)+'列'+(filled?' 塗済':marks.has(k)?' ×印':tentative.has(k)?' 仮選択':' 空欄'));b.setAttribute('aria-pressed',String(tentative.has(k)));b.onclick=async()=>{if(actionBlocked())return;if(crossMode){if(filled)return;tentative.delete(k);await interact(id,{mark:k});if(!act().pending&&$('gimmick-dialog').open)renderGimmick(game.inspect(id));return}if(marks.has(k)&&!filled)return;tentative.has(k)?tentative.delete(k):tentative.add(k);b.classList.toggle('tentative',tentative.has(k));b.textContent=tentative.has(k)?(filled?'−':'＋'):filled?'●':'';b.setAttribute('aria-pressed',String(tentative.has(k)));$('pic-submit-dynamic').disabled=!tentative.size};table.append(b)}}
 board.append(table);host.append(board);let row=document.createElement('div');row.className='rack';
 appendButton(row,crossMode?'仮選択モードへ':'×印モードへ',()=>{crossMode=!crossMode;renderGimmick(game.inspect(id))});
 appendButton(row,'仮選択を消す',()=>{tentative.clear();renderGimmick(game.inspect(id))});
 let commit=appendButton(row,'選択を確定',async()=>{if(!tentative.size||actionBlocked())return;const list=[...tentative];tentative.clear();await interact(id,{select:list});if(!act().pending&&$('gimmick-dialog').open)renderGimmick(game.inspect(id))});commit.id='pic-submit-dynamic';commit.disabled=!tentative.size;host.append(row)
}
function journal(){if(!game||transition||critical)return;const tools=$('tools-list'),clues=$('clue-list'),visits=$('visit-list'),discovered=$('discovery-list'),related=$('related-list');tools.replaceChildren();clues.replaceChildren();visits.replaceChildren();discovered.replaceChildren();related.replaceChildren();
 for(const t of game.shared.tools??[]){const id=typeof t==='object'?t.id:t,label=(game.shared.labels?.[id]??(id==='PICKAXE'?'つるはし':String(id)))+'を選ぶ';
  const b=appendButton(tools,label,async()=>{if(actionBlocked())return;critical=true;try{const r=game.chooseTool(id);if(r?.ok&&await persist()){tools.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));rep('道具を選択しました')}else rep(r?.reason||'道具を選べません')}finally{critical=false;status()}});b.setAttribute('aria-label',label);b.setAttribute('aria-pressed',String(game.shared.chosen===id))}
 if(!(game.shared.tools??[]).length){let p=document.createElement('span');p.className='note';p.textContent='まだ道具を発見していません';tools.append(p)}
 for(const m of game.shared.marks??[]){let li=document.createElement('li');li.textContent=game.shared.labels?.[m]??String(m);clues.append(li)}
 for(const c of game.shared.notes??[]){let li=document.createElement('li');li.textContent=typeof c==='string'?c:c.text??String(c);clues.append(li)}
 for(const id of game.shared.visited??[]){if(!areaName[id])continue;const li=document.createElement('li');appendButton(li,areaName[id]+'へ',async()=>{if(actionBlocked())return;if(!$('game-screen').hidden)await backMap();if($('game-screen').hidden)await enter(id)});visits.append(li)}
 const acquired=new Set([...(game.shared.tools??[]),...(game.shared.marks??[])]);
 for(const gate of GATES){if(!acquired.has(gate.key))continue;const li=document.createElement('li');appendButton(li,(game.shared.labels?.[gate.key]??gate.label)+' → '+areaName[gate.to],async()=>{if(actionBlocked())return;if(!$('game-screen').hidden)await backMap();if($('game-screen').hidden)await enter(gate.to)});related.append(li)}
 for(const d of game.shared.discoveries??[]){const li=document.createElement('li');li.textContent=(areaName[d.region]??'')+'：'+String(d.label??'発見した仕掛け');discovered.append(li)}
 $('memo').value=game.shared.memo??'';$('reset-request').disabled=$('game-screen').hidden||actionBlocked();showDialog('journal')
}
$('show-note').onclick=journal;$('save-memo').onclick=async()=>{if(actionBlocked())return;critical=true;try{game.note($('memo').value);if(await persist())$('save-memo').textContent='保存しました'}finally{critical=false;status()}};$('journal').addEventListener('close',()=>{$('save-memo').textContent='メモを保存'});
$('reset-request').onclick=()=>{closeDialog('journal');showDialog('reset-dialog')};
async function performCritical(action,dialog,msg,reset=false){if(actionBlocked())return;critical=true;playingSince=null;let x,done=false;try{x=action();if(x===true||x?.ok)done=await persist({view:!reset})}finally{critical=false}
 if(!done){if(!failed)rep(x?.reason||'処理できません');return}closeDialog(dialog);if(reset)prepareRegion();else{syncState();refreshSelector();status();decorationList();if(core)core.refresh();if(alt)drawFallback()}rep(msg);updateCityClear();status()
}
$('confirm-reset').onclick=()=>performCritical(()=>game.reset(),'reset-dialog','この建築物だけを最初に戻しました',true);
$('revive').onclick=()=>performCritical(()=>game.revive(),'bomb-dialog','復活の肉球を使いました。');
$('bomb-reset').onclick=()=>performCritical(()=>game.bomb(),'bomb-dialog','この建築物をリセットしました。',true);
$('bomb-dialog').addEventListener('cancel',e=>{if(act()?.pending)e.preventDefault()});
$('undo').onclick=()=>{if(!lockUI()&&actionResult(game.undo(),'一手戻しました')){if(core)core.refresh();if(alt)drawFallback()}};
$('show-gimmicks').onclick=()=>{$('exposure').open=!$('exposure').open;if($('exposure').open){decorationList();$('exposure').scrollIntoView({block:'nearest'})}};
$('exposure').addEventListener('toggle',()=>{if($('exposure').open)decorationList()});$('piece-nav').onchange=()=>select(Number($('piece-nav').value));
$('close').onclick=()=>{$('medal').hidden=true};$('clear-map').onclick=backMap;$('fallback-clear-map').onclick=backMap;$('show-castle-clear').onclick=()=>showDialog('castle-clear-dialog');$('castle-clear-close').onclick=async()=>{closeDialog('castle-clear-dialog');if(!$('game-screen').hidden)await backMap()};$('back-map').onclick=backMap;$('map-guide').onclick=()=>showDialog('guide');$('how').onclick=()=>showDialog('guide');$('master-detail').onclick=()=>showDialog('master-dialog');
$('diag-export').onclick=()=>{if(!game)return;const url=URL.createObjectURL(new Blob([JSON.stringify(diagnostic(game,{slot:slotKey,includeSeed:$('diag-seed').checked,allOperations:$('diag-history').checked}),null,1)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download='nyan-cube-demon-rebirth-diagnostic.json';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)};
$('journal').addEventListener('close',()=>{$('diag-seed').checked=false;$('diag-history').checked=false});
function finishGeneration(t){if(generationWorker)generationWorker.terminate();generationWorker=null;clearTimeout(generationTimeout);$('cancel-generate').hidden=true;$('generate').disabled=failed||!writable;$('gen-status').textContent=t??''}
$('cancel-generate').onclick=()=>finishGeneration('中止しました。現在の探索は保全されました。');
$('generate').onclick=async()=>{if(actionBlocked())return;const seed=$('seed').value.trim()||'royal-'+Array.from(crypto.getRandomValues(new Uint32Array(2)),x=>x.toString(36)).join(''),region=$('gen-region').value,key=region?'seed:R:'+region+':'+seed:'seed:C:'+seed;
 if(store.state.slots.some(s=>s.key===key)){void openSlot(key);return}
 if(store.state.slots.length>=24){$('gen-status').textContent='保存枠は24件までです。既存の探索は引き続き遊べます。';return}
 transition=true;
 try{if(!await persist()||!await flushSaves())return;
 let w=new Worker('./gen-worker.mjs',{type:'module'});generationWorker=w;$('generate').disabled=true;$('cancel-generate').hidden=false;$('gen-status').textContent=(region?areaName[region]:'全16区域')+'を生成・解放経路を検証中…';generationTimeout=setTimeout(()=>{$('gen-status').textContent='品質検査を継続しています（時間のかかる端末があります）。中止しても元の探索はそのままです。'},180000);
 w.onerror=()=>{if(w===generationWorker)finishGeneration('生成中にエラーが発生しました。元の探索はそのままです。')};w.onmessage=async({data})=>{if(w!==generationWorker)return;if(data.progress){$('gen-status').textContent=String(data.progress);return}
 if(!data.ok){finishGeneration('品質基準未達：'+String(data.reason||'不採用').slice(0,180)+'。元の探索はそのままです。');return}
 try{const models=region?{...await loadModels(),[region]:data.model}:data.models;if(region&&data.region!==region)throw Error('生成区域の応答不一致');const candidate=await loadGame({models});if(w!==generationWorker)return;transition=true;finishGeneration('生成と検証が完了。別探索として保存中…');if(await commitGame(candidate,key,models))$('gen-status').textContent='新しい魔王城を開きました！';}
 catch(e){if(w===generationWorker)finishGeneration('生成結果を開けません。元の探索はそのままです：'+e.message)}
 finally{transition=false;updateMap()}};
 w.postMessage({seed,...(region?{region}:{})})
 }catch(e){finishGeneration('生成を開始できません。元の探索はそのままです：'+e.message)}finally{transition=false;updateMap()}
};
async function commitGame(candidate,key,models){
 try{if(!await flushSaves())return false;const snap=candidate.snapshot();await store.save(key,snap,models);game=candidate;slotKey=key;slotModels=models??null;lastSaved=snap;cityCelebrated=false;state.done=false;return true}catch(e){reportError(e);return false}
}
async function openSlot(key){if(actionBlocked())return;transition=true;try{if(!await persist()||!await flushSaves())return;const entry=await store.get(key);const tmp=await loadGame(entry?{save:entry.save,models:entry.models}:{});if(await commitGame(tmp,key,entry?.models))$('gen-status').textContent='探索の保存を切り替えました。'}catch(e){$('gen-status').textContent='探索を開けませんでした：'+e.message}finally{transition=false;updateMap()}}
$('original').onclick=()=>openSlot('default');$('resume-seed').onclick=()=>openSlot($('saved-seeds').value);
async function acquire(){if(!navigator.locks)return false;return new Promise(resolve=>{navigator.locks.request(LOCK,{ifAvailable:true},l=>{resolve(!!l);if(l)return new Promise(()=>{})}).catch(()=>resolve(false))})}
async function boot(){try{writable=await acquire();store=await openStore();game=await loadGame(store.active?{save:store.active.save,models:store.active.models}:{});slotKey=store.state.active;slotModels=store.active?.models??null;lastSaved=game.snapshot();$('boot').hidden=true;$('map-screen').hidden=false;updateMap();$('generate').disabled=!writable;
 if(!writable){reportError(Error('他のタブで遊んでいるか Web Locks 非対応です。既存保存は変更しません。'));return}
 if(!await persist({view:false}))return
 if(act()?.pending)await enter(game.active)
 }catch(e){reportError(e)}}
addEventListener('pagehide',()=>{if(generationWorker)finishGeneration('');if(game&&writable&&!failed&&!transition&&!critical)void persist()});
document.addEventListener('visibilitychange',()=>{if(game&&writable&&!failed&&!transition&&!critical){void persist();if(document.hidden)playingSince=null}});
for(const d of document.querySelectorAll('dialog'))d.addEventListener('close',()=>{if(game&&writable&&!failed&&!lockUI()&&!state.done)playingSince??=performance.now()});
setInterval(()=>{if(game&&writable&&!failed&&!saveFlight&&!$('game-screen').hidden&&!document.hidden&&!lockUI())void persist()},20000);
boot();
