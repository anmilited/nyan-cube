import {metrics,limits,layout,reanchor,createGesture} from '../picross-view.mjs';
function assert(ok,label){if(!ok)throw Error(label)}
export function testPicrossView(){
 let fitCases=0,anchorCases=0;
 for(const n of [3,5,7,10,12,15])for(const [w,h] of [[304,370],[359,590],[414,660],[650,165],[780,230],[1200,660]]){
  // Worst-case number of clue runs, plus a two-digit clue.
  const runs=Array(Math.ceil(n/2)).fill(1),hints={rows:Array.from({length:n},(_,i)=>i===0?[n]:runs),cols:Array.from({length:n},(_,i)=>i===0?[n]:runs)};
  const m=metrics(n,hints),l=limits(m,w,h),g=layout(m,w,h,l.fit);
  assert(g.left+g.side<=w+1e-7&&g.top+g.side<=h+1e-7&&g.x===0&&g.y===0,'fit '+n);fitCases++;
  const z=layout(m,w,h,l.max,1e6,1e6);
  assert(z.left<w&&z.top<h&&z.x===Math.max(0,z.side-z.bw)&&z.y===Math.max(0,z.side-z.bh),'pan bounds');
  // When not constrained by the edge, the world point under the pinch center stays fixed.
  const mid={x:g.ox+g.left+g.bw/2,y:g.oy+g.top+g.bh/2},q=reanchor(m,w,h,g,l.max,mid,mid);
  assert(q.x>=0&&q.y>=0&&q.x<=Math.max(0,q.side-q.bw)+1e-7&&q.y<=Math.max(0,q.side-q.bh)+1e-7,'anchor bounds');
  const a=(g.x+mid.x-g.ox-g.left)/g.z,b=(q.x+mid.x-q.ox-q.left)/q.z;
  if(q.x>1e-6&&q.x<q.side-q.bw-1e-6){assert(Math.abs(a-b)<1e-7,'anchor x');anchorCases++}
  const ay=(g.y+mid.y-g.oy-g.top)/g.z,by=(q.y+mid.y-q.oy-q.top)/q.z;
  if(q.y>1e-6&&q.y<q.side-q.bh-1e-6){assert(Math.abs(ay-by)<1e-7,'anchor y');anchorCases++}
 }
 let t=0,taps=[],changes=[],pans=[];
 const g=createGesture({tap:i=>taps.push(i),change:(...a)=>changes.push(a),pan:(...a)=>pans.push(a),now:()=>t}),p=(x,y)=>({x,y});
 g.down(1,p(0,0),3);g.up(1,p(1,1),3);assert(taps.join()==='3','tap');
 g.down(1,p(0,0),4);g.move(1,p(8,0));g.move(1,p(0,0));g.up(1,p(0,0),4);assert(taps.length===1,'drag back');
 g.down(1,p(0,0),4);g.down(2,p(50,0),5);g.move(2,p(80,10));g.up(2,p(80,10),5);g.up(1,p(0,0),4);assert(changes.length===1&&taps.length===1,'pinch leak');
 g.down(1,p(0,0),4);g.down(2,p(50,0),5);g.down(3,p(60,20),6);g.up(3,p(60,20),6);g.move(2,p(60,0));g.up(1,p(0,0),4);g.up(2,p(60,0),5);assert(taps.length===1,'three fingers');
 g.down(3,p(0,0),8);g.up(3,p(0,0),8,true);g.down(4,p(0,0),9);g.invalidate();g.up(4,p(0,0),9);g.down(5,p(0,0),10,true);g.move(5,p(8,2));g.up(5,p(8,2),10);assert(taps.length===1&&pans.length===1,'cancel and mouse pan');
 g.down(6,p(0,0),7);t=700;g.up(6,p(0,0),7);assert(taps.length===1,'long press');
 g.down(6,p(0,0),7);g.up(6,p(0,0),8);assert(taps.length===1,'wrong cell');
 g.down(6,p(0,0),7);g.up(6,p(0,0),7);assert(taps.join()==='3,7','fresh tap');
 return {fitCases,anchorCases,gestureTests:true};
}
console.log(testPicrossView());
