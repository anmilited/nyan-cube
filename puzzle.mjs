export const VERSION='0.1.2';
export const COLORS=['#dc927b','#77b9c6','#e8bd68','#9db989','#b5a0d0','#d6a27c'];
export const STAGES=[
 {name:'はじめての組み木',cells:[[[0,2,0],[0,2,1],[1,2,0],[1,2,1],[2,2,0],[2,2,1],[2,1,1],[2,1,0],[2,1,2],[2,0,2]],[[0,1,1],[0,1,0],[0,0,1],[1,0,1],[1,0,0],[1,1,0],[2,0,1],[0,1,2],[0,0,2],[0,0,0],[1,0,2],[2,0,0]],[[0,2,2],[1,2,2],[1,1,2],[2,2,2]]],screws:[]},
 {name:'ねじねじ組み木',cells:[[[0,0,1],[0,0,0],[0,1,1],[0,0,2],[0,1,0],[1,0,2],[1,0,1],[1,0,0]],[[2,2,1],[2,2,0],[2,1,0],[1,2,1],[2,2,2],[1,2,2],[0,2,2],[0,2,1]],[[2,1,1],[2,1,2],[2,0,1],[1,1,2],[2,0,2],[0,1,2],[2,0,0]],[[1,1,0],[1,2,0],[0,2,0]]],screws:[{cell:[1,1,0],normal:[0,0,-1],locks:[3],color:'#df9d66'},{cell:[0,0,0],normal:[-1,0,0],locks:[0],color:'#a8aeba'}]},
 {name:'いろいろ組み木',cells:[[[2,1,0],[2,2,0],[2,0,0],[2,0,1],[1,0,1],[2,1,1],[1,2,0]],[[0,2,2],[0,2,1],[1,2,1],[0,2,0],[1,2,2]],[[0,0,1],[0,1,1],[0,1,2]],[[1,1,0],[0,1,0],[0,0,0],[1,0,0]],[[2,0,2],[2,1,2],[1,1,2],[1,0,2],[0,0,2],[2,2,2],[2,2,1]]],screws:[{cell:[1,2,1],normal:[0,1,0],locks:[1],color:'#e4a34c',combo:true},{cell:[0,0,1],normal:[-1,0,0],locks:[2],color:'#9db5cc'}],combo:[0,0,0],colorLock:{piece:1,cells:[[0,2,0],[0,2,1],[0,2,2]],normal:[0,1,0],clueCell:[1,2,2],clueNormal:[0,0,1],initial:[0,1,2]}},
 {name:'ひみつの組み木',cells:[[[2,1,2],[2,2,2],[2,0,2],[1,0,2],[1,0,1],[1,1,2],[2,2,1]],[[0,2,0],[1,2,0],[1,2,1],[2,2,0],[0,2,1]],[[1,0,0],[1,1,0],[0,1,0]],[[2,1,1],[2,1,0],[2,0,0],[2,0,1]],[[0,0,2],[0,1,2],[0,1,1],[0,0,1],[0,0,0]],[[0,2,2],[1,2,2]]],screws:[{cell:[1,0,0],normal:[0,-1,0],locks:[2],color:'#a8aeba'}],picross:{piece:1,cell:[1,2,1],normal:[0,1,0],solution:[1,0,1,1,1,1,0,1,0],bomb:1}}
];
export const DIRS=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const add=(a,b)=>a.map((v,i)=>v+b[i]), key=a=>a.join(',');
export function fresh(i){return {stage:i,pos:STAGES[i].cells.map(()=>[0,0,0]),screws:STAGES[i].screws.map(()=>false),colors:STAGES[i].colorLock?.initial.slice()??[0,0,0],colorVersion:2,picross:{grid:Array(9).fill(0),open:false,blasts:0},moves:0,ms:0,done:false}}
export function step(s,i,d){
 const stage=STAGES[s.stage];if(s.done||!s.pos[i]||!DIRS.some(v=>key(v)===key(d)))return {ok:false,why:'動かせないよ'};
 if(stage.picross?.piece===i&&!s.picross.open)return {ok:false,why:'ピクロスのロックがかかっているよ'};
 if(stage.screws.some((v,j)=>!s.screws[j]&&v.locks.includes(i)))return {ok:false,why:'ネジが固定しているよ'};
 const other=new Set();stage.cells.forEach((p,j)=>{if(j!==i&&s.pos[j])p.forEach(c=>other.add(key(add(c,s.pos[j]))))});
 const next=add(s.pos[i],d),cells=stage.cells[i].map(c=>add(c,next));
 if(cells.some(c=>other.has(key(c))))return {ok:false,why:'ほかのピースに引っかかった！'};
 const axis=d.findIndex(Boolean),sign=d[axis];
 let out=cells.every(c=>sign>0?c[axis]>=3:c[axis]<0);
 if(out)for(let l=1;l<=9;l++)if(cells.some(c=>other.has(key(add(c,d.map(v=>v*l)))))){out=false;break}
 if(!out&&next.some(v=>Math.abs(v)>3))return {ok:false,why:'これ以上は動かせないよ'};
 s.pos[i]=out?null:next;s.moves++;s.done=s.pos.every(v=>!v);return {ok:true,out,next};
}
export function turnColor(s,i){if(!STAGES[s.stage].colorLock||s.done||s.screws[0]||!Number.isInteger(i)||i<0||i>=3)return false;s.colors=s.colors.map((v,j)=>Math.abs(i-j)<=1?(v+1)%3:v);s.moves++;return true}
export function migrate(s){if(s.colorVersion!==2){if(s.stage===2)s.colors=s.screws[0]?[0,0,0]:STAGES[2].colorLock.initial.slice();s.colorVersion=2}if(!s.picross)s.picross={grid:Array(9).fill(0),open:false,blasts:0};return s}
export function unscrew(s,i){const v=STAGES[s.stage].screws[i];if(!v||s.done||s.screws[i])return false;if(v.combo&&!STAGES[s.stage].combo.every((x,j)=>x===s.colors[j]))return false;s.screws[i]=true;s.moves++;return true}
export function clues(line){const runs=[];let count=0;for(const v of [...line,0]){if(v)count++;else if(count){runs.push(count);count=0}}return runs.length?runs:[0]}
export function picrossClues(solution){return {rows:[0,1,2].map(i=>clues(solution.slice(i*3,i*3+3))),cols:[0,1,2].map(i=>clues([solution[i],solution[i+3],solution[i+6]]))}}
export function tapPicross(s,i){const p=STAGES[s.stage].picross;if(!p||s.done||s.picross.open||!Number.isInteger(i)||i<0||i>8)return 'ignored';s.moves++;if(i===p.bomb){s.picross.grid=Array(9).fill(0);s.picross.blasts=(s.picross.blasts||0)+1;return 'bomb'}s.picross.grid[i]=1-s.picross.grid[i];if(p.solution.every((v,j)=>v===s.picross.grid[j])){s.picross.open=true;return 'clear'}return 'changed'}
export function selfTest(){
 const paths=[[[2,4],[0,0],[0,0],[0,0],[1,0],[1,0],[1,0]],[[3,5],[0,1],[0,1],[1,0],[1,0],[1,0],[2,0],[2,0],[2,0]],[[1,2],[2,1],[3,5],[0,0],[0,0],[4,0],[4,0],[4,0]],[[1,2],[2,5],[3,0],[4,1],[5,2],[0,0],[0,0]]];
 for(let i=0;i<STAGES.length;i++){let s=fresh(i);if(i===3){if(step(s,1,DIRS[2]).ok)throw Error('picross lock');tapPicross(s,0);if(tapPicross(s,1)!=='bomb'||s.picross.grid.some(Boolean))throw Error('bomb reset');for(const j of [0,2,3,4,5,7])tapPicross(s,j);if(!s.picross.open)throw Error('picross clear');}if(i===2){if(unscrew(s,0))throw Error('color lock');for(const j of [0,1,1,2,2])if(!turnColor(s,j))throw Error('tap');if(!s.colors.every(v=>v===0))throw Error('color solution')}for(let j=0;j<s.screws.length;j++){if(!unscrew(s,j))throw Error('screw')};for(const [p,d] of paths[i])if(!step(s,p,DIRS[d]).ok)throw Error('path '+i);if(!s.done)throw Error('clear '+i)}return true
}
