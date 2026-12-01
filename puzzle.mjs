export const VERSION='0.2.6';
export const COLORS=['#dc927b','#77b9c6','#e8bd68','#9db989','#b5a0d0','#d6a27c','#83a59e','#d9a5b2'];
export const STAGES=[
 {name:'はじめての組み木',cells:[[[0,2,0],[0,2,1],[1,2,0],[1,2,1],[2,2,0],[2,2,1],[2,1,1],[2,1,0],[2,1,2],[2,0,2]],[[0,1,1],[0,1,0],[0,0,1],[1,0,1],[1,0,0],[1,1,0],[2,0,1],[0,1,2],[0,0,2],[0,0,0],[1,0,2],[2,0,0]],[[0,2,2],[1,2,2],[1,1,2],[2,2,2]]],screws:[]},
 {name:'ねじねじ組み木',cells:[[[0,0,1],[0,0,0],[0,1,1],[0,0,2],[0,1,0],[1,0,2],[1,0,1],[1,0,0]],[[2,2,1],[2,2,0],[2,1,0],[1,2,1],[2,2,2],[1,2,2],[0,2,2],[0,2,1]],[[2,1,1],[2,1,2],[2,0,1],[1,1,2],[2,0,2],[0,1,2],[2,0,0]],[[1,1,0],[1,2,0],[0,2,0]]],screws:[{cell:[1,1,0],normal:[0,0,-1],locks:[3],color:'#df9d66'},{cell:[0,0,0],normal:[-1,0,0],locks:[0],color:'#a8aeba'}]},
 {name:'いろいろ組み木',cells:[[[2,1,0],[2,2,0],[2,0,0],[2,0,1],[1,0,1],[2,1,1],[1,2,0]],[[0,2,2],[0,2,1],[1,2,1],[0,2,0],[1,2,2]],[[0,0,1],[0,1,1],[0,1,2]],[[1,1,0],[0,1,0],[0,0,0],[1,0,0]],[[2,0,2],[2,1,2],[1,1,2],[1,0,2],[0,0,2],[2,2,2],[2,2,1]]],screws:[{cell:[1,2,1],normal:[0,1,0],locks:[1],color:'#e4a34c',combo:true},{cell:[0,0,1],normal:[-1,0,0],locks:[2],color:'#9db5cc'}],combo:[0,0,0],colorLock:{piece:1,cells:[[0,2,0],[0,2,1],[0,2,2]],normal:[0,1,0],clueCell:[1,2,2],clueNormal:[0,0,1],initial:[0,1,2]}},
 {name:'ひみつの組み木',cells:[[[2,1,2],[2,2,2],[2,0,2],[1,0,2],[1,0,1],[1,1,2],[2,2,1]],[[0,2,0],[1,2,0],[1,2,1],[2,2,0],[0,2,1]],[[1,0,0],[1,1,0],[0,1,0]],[[2,1,1],[2,1,0],[2,0,0],[2,0,1]],[[0,0,2],[0,1,2],[0,1,1],[0,0,1],[0,0,0]],[[0,2,2],[1,2,2]]],screws:[{cell:[1,0,0],normal:[0,-1,0],locks:[2],color:'#a8aeba'}],picross:{piece:1,cell:[1,2,1],normal:[0,1,0],solution:[1,0,1,1,1,1,0,1,0],bomb:1}},
 {"name":"さいごの組み木","size":4,"cells":[[[3,0,2],[2,0,2],[2,0,3],[1,0,3],[3,0,3],[3,1,3]],[[2,0,1],[3,0,1],[3,0,0]],[[1,0,1],[0,0,1],[0,0,0],[0,1,1],[1,0,0],[1,1,0],[2,1,0],[2,0,0],[3,1,0],[3,2,0]],[[3,2,2],[3,2,1],[3,2,3],[3,3,3]],[[3,1,1],[2,1,1],[3,1,2]],[[0,2,0],[0,1,0],[1,2,0],[0,2,1],[2,2,0],[2,3,0],[2,3,1],[3,3,0]],[[1,2,2],[1,1,2],[1,2,1],[2,1,2],[2,2,2],[2,2,1],[1,0,2],[2,1,3],[1,3,1],[2,2,3],[1,1,3],[2,3,2],[2,3,3],[1,3,0],[3,3,2],[3,3,1]],[[0,1,2],[0,0,2],[0,1,3],[0,2,2],[0,2,3],[1,2,3],[1,3,3],[0,3,3],[0,3,2],[0,3,1],[0,3,0],[0,0,3],[1,3,2]]],"screws":[{"cell":[0,3,3],"normal":[0,1,0],"locks":[7],"color":"#e4a34c","colorIndex":0},{"cell":[3,1,0],"normal":[0,-1,0],"locks":[2],"color":"#a8aeba"}],"colorLocks":[{"piece":7,"cells":[[0,3,0],[0,3,1],[0,3,2]],"normal":[0,1,0],"clueCell":[0,0,2],"clueNormal":[1,0,0],"initial":[0,1,2],"target":[2,2,2],"screw":0}],"picrossLocks":[{"piece":3,"cell":[3,2,2],"normal":[1,0,0],"solution":[1,1,1,0,1,0,1,1,0],"bomb":3}]}
];
export const DIRS=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const add=(a,b)=>a.map((v,i)=>v+b[i]), key=a=>a.join(',');
export const colorLocks=st=>st.colorLocks??(st.colorLock?[{...st.colorLock,target:st.combo,screw:0}]:[]);
export const picrossLocks=st=>st.picrossLocks??(st.picross?[st.picross]:[]);
const newPic=(n=3)=>({grid:Array(n*n).fill(0),open:false,blasts:0});
export function setPractice(st){STAGES[5]=st}
export const HELP_LIMIT=5;
export const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0);
// A surface is accessible when its adjacent voxel is empty. A distant
// obstacle along the normal does not cover the plate when viewed obliquely.
export function faceVisible(s,piece,cell,normal){if(!s.pos[piece])return false;const st=STAGES[s.stage],at=add(cell,s.pos[piece]),front=key(add(at,normal));return !st.cells.some((p,i)=>s.pos[i]&&p.some(c=>key(add(c,s.pos[i]))===front))}
function gateStops(g,next,out){return !g||out||dot(next,g.dir)>g.at}
export function canUseScrew(s,i){const v=STAGES[s.stage].screws[i];return !!v&&(v.piece===undefined||faceVisible(s,v.piece,v.cell,v.normal))}
export function canUseColor(s,k,i){const v=colorLocks(STAGES[s.stage])[k];return !!v&&(!STAGES[s.stage].practice||faceVisible(s,v.piece,v.cells[i],v.normal))}
export function canOpenColor(s,k){const l=colorLocks(STAGES[s.stage])[k];return !!l&&!!s.pos[l.piece]&&!s.done&&!s.screws[l.screw]&&l.cells.some((_,i)=>canUseColor(s,k,i))}
export function colorReady(s,k){const l=colorLocks(STAGES[s.stage])[k];return !!l&&l.target.every((v,i)=>v===s.colorStates[k][i])}
export function turnColorPanel(s,i,k=0){if(!canOpenColor(s,k)||!Number.isInteger(i)||i<0||i>=colorLocks(STAGES[s.stage])[k].cells.length)return false;return cycleColor(s,i,k)}
export function canUsePicross(s,k){const v=picrossLocks(STAGES[s.stage])[k];return !!v&&(!STAGES[s.stage].practice||faceVisible(s,v.piece,v.cell,v.normal))}
export function fresh(i){return migrate({stage:i,pos:STAGES[i].cells.map(()=>[0,0,0]),screws:STAGES[i].screws.map(()=>false),colors:STAGES[i].colorLock?.initial.slice()??[0,0,0],colorVersion:2,picross:{grid:Array(9).fill(0),open:false,blasts:0},moves:0,ms:0,done:false})}
export function step(s,i,d){
 const stage=STAGES[s.stage];if(s.done||!s.pos[i]||!DIRS.some(v=>key(v)===key(d)))return {ok:false,why:'動かせないよ'};
 
 const other=new Set();stage.cells.forEach((p,j)=>{if(j!==i&&s.pos[j])p.forEach(c=>other.add(key(add(c,s.pos[j]))))});
 const next=add(s.pos[i],d),cells=stage.cells[i].map(c=>add(c,next));
 if(cells.some(c=>other.has(key(c))))return {ok:false,why:'ほかのピースに引っかかった！'};
 const axis=d.findIndex(Boolean),sign=d[axis],size=stage.size??3;
 let out=cells.every(c=>sign>0?c[axis]>=size:c[axis]<0);
 if(out)for(let l=1;l<=size*3;l++)if(cells.some(c=>other.has(key(add(c,d.map(v=>v*l)))))){out=false;break}
 if(picrossLocks(stage).some((p,j)=>p.piece===i&&!s.picrossStates[j].open&&gateStops(p.gate,next,out)))return {ok:false,why:'ピクロスのロックがかかっているよ'};
 if(stage.screws.some((v,j)=>!s.screws[j]&&v.locks.includes(i)&&gateStops(v.gate,next,out)))return {ok:false,why:'ネジが固定しているよ'};
 if(!out&&next.some(v=>Math.abs(v)>size))return {ok:false,why:'これ以上は動かせないよ'};
 s.pos[i]=out?null:next;s.moves++;s.done=s.pos.every(v=>!v);return {ok:true,out,next};
}
// Assistance never bypasses a lock or the normal collision / extraction test.
export function helpExit(s,i){
 const st=STAGES[s.stage];
 if(!st?.practice||s.done||!Number.isInteger(i)||!s.pos[i]||!(s.helpLeft>0))return {ok:false,why:'お助けを使えないよ'};
 if(i>=st.shellCount||s.pos.filter(Boolean).length<=1)return {ok:false,why:'最深部の組み木は自力で解こう！'};
 if(st.screws.some((v,j)=>!s.screws[j]&&(v.locks.includes(i)||v.piece===i))||picrossLocks(st).some((v,j)=>v.piece===i&&!s.picrossStates[j].open)||colorLocks(st).some((v,j)=>v.piece===i&&(!s.screws[v.screw]||!v.target.every((x,k)=>x===s.colorStates[j][k]))))return {ok:false,why:'先にこのピースのギミックを解除してね'};
 for(const d of DIRS){const trial={...s,pos:s.pos.slice()};const r=step(trial,i,d);if(r.ok&&r.out)return {ok:true,dir:d.slice()}}
 return {ok:false,why:'あと1手で安全に抜けるピースだけ使えるよ'};
}
export function useHelp(s,i){const check=helpExit(s,i);if(!check.ok)return check;const r=step(s,i,check.dir);if(!r.ok||!r.out)return {ok:false,why:'今は取り除けないよ'};s.helpLeft--;return r}
export function turnColor(s,i,k=0){const lock=colorLocks(STAGES[s.stage])[k];if(!lock||s.done||s.screws[lock.screw]||!Number.isInteger(i)||i<0||i>=lock.cells.length||!canUseColor(s,k,i))return false;return cycleColor(s,i,k)}
function cycleColor(s,i,k){s.colorStates[k]=s.colorStates[k].map((v,j)=>Math.abs(i-j)<=1?(v+1)%3:v);if(k===0)s.colors=s.colorStates[0];s.moves++;return true}
export function migrate(s){if(s.colorVersion!==2){if(s.stage===2)s.colors=s.screws[0]?[0,0,0]:STAGES[2].colorLock.initial.slice();s.colorVersion=2}if(!s.picross)s.picross=newPic();const st=STAGES[s.stage];if(st.practice)s.helpLeft=Number.isInteger(s.helpLeft)?Math.max(0,Math.min(HELP_LIMIT,s.helpLeft)):HELP_LIMIT;if(!Array.isArray(s.colorStates))s.colorStates=colorLocks(st).map((l,k)=>st.colorLock&&k===0?s.colors.slice():l.initial.slice());if(!Array.isArray(s.picrossStates))s.picrossStates=picrossLocks(st).map((l,k)=>st.picross&&k===0?s.picross:newPic(l.size??3));if(s.colorStates.length)s.colors=s.colorStates[0];if(s.picrossStates.length)s.picross=s.picrossStates[0];return s}
export function unscrew(s,i){const st=STAGES[s.stage],v=st.screws[i];if(!v||s.done||s.screws[i]||!canUseScrew(s,i))return false;const locks=colorLocks(st);if(locks.some((l,k)=>l.screw===i&&!l.target.every((x,j)=>x===s.colorStates[k][j])))return false;s.screws[i]=true;s.moves++;return true}
export function clues(line){const runs=[];let count=0;for(const v of [...line,0]){if(v)count++;else if(count){runs.push(count);count=0}}return runs.length?runs:[0]}
export function picrossClues(solution){const n=Math.sqrt(solution.length),idx=Array.from({length:n},(_,i)=>i);return {rows:idx.map(i=>clues(solution.slice(i*n,i*n+n))),cols:idx.map(i=>clues(idx.map(j=>solution[i+j*n])))}}
export function tapPicross(s,i,k=0){const p=picrossLocks(STAGES[s.stage])[k],state=s.picrossStates[k];if(!p||!state||s.done||state.open||!Number.isInteger(i)||i<0||i>=p.solution.length||!canUsePicross(s,k))return 'ignored';s.moves++;if((p.bombs??[p.bomb]).includes(i)){state.grid=Array(p.solution.length).fill(0);state.blasts=(state.blasts||0)+1;return 'bomb'}state.grid[i]=1-state.grid[i];if(p.solution.every((v,j)=>v===state.grid[j])){state.open=true;return 'clear'}return 'changed'}
export function selfTest(){
 const paths=[[[2,4],[0,0],[0,0],[0,0],[1,0],[1,0],[1,0]],[[3,5],[0,1],[0,1],[1,0],[1,0],[1,0],[2,0],[2,0],[2,0]],[[1,2],[2,1],[3,5],[0,0],[0,0],[4,0],[4,0],[4,0]],[[1,2],[2,5],[3,0],[4,1],[5,2],[0,0],[0,0]],[[1,3],[3,0],[0,0],[0,0],[0,0],[2,0],[2,3],[2,0],[2,0],[2,0],[4,0],[4,0],[5,5],[5,5],[6,0],[6,0],[6,0],[7,0],[7,0],[7,0],[7,0]]];
 for(let i=0;i<paths.length;i++){let s=fresh(i);if(i===4){if(step(s,3,DIRS[0]).ok)throw Error('stage5 picross');if(unscrew(s,0))throw Error('stage5 color');tapPicross(s,0);if(tapPicross(s,3)!=='bomb'||s.picrossStates[0].grid.some(Boolean))throw Error('stage5 bomb');for(let j of [0,1,2,4,6,7])tapPicross(s,j);if(!s.picrossStates[0].open)throw Error('stage5 picross clear');for(let j of [0,1,2,2])turnColor(s,j);if(!s.colorStates[0].every(v=>v===2))throw Error('stage5 color clear');}if(i===3){if(step(s,1,DIRS[2]).ok)throw Error('picross lock');tapPicross(s,0);if(tapPicross(s,1)!=='bomb'||s.picross.grid.some(Boolean))throw Error('bomb reset');for(const j of [0,2,3,4,5,7])tapPicross(s,j);if(!s.picross.open)throw Error('picross clear');}if(i===2){if(unscrew(s,0))throw Error('color lock');for(const j of [0,1,1,2,2])if(!turnColor(s,j))throw Error('tap');if(!s.colors.every(v=>v===0))throw Error('color solution')}for(let j=0;j<s.screws.length;j++){if(!unscrew(s,j))throw Error('screw')};for(const [p,d] of paths[i])if(!step(s,p,DIRS[d]).ok)throw Error('path '+i);if(!s.done)throw Error('clear '+i)}return true
}
