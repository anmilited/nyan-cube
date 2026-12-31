// Shared Phase 4 touch intent rule. Classify the FIRST meaningful drag only.
// No timer callback, no wait inserted into the existing 7px intent / 32px cell drag.
export const HOLD_MS=250;
export const INTENT_SLOP_PX=7;
export function gestureStamp(e){return Number.isFinite(e.timeStamp)?e.timeStamp:performance.now()}
function onTouchWood(g){return g.touch===true&&!g.pan&&!g.rotate&&!g.right&&g.hit?.piece!==undefined}
function held(g,now){return Number.isFinite(g.beganAt)&&Number.isFinite(now)&&now-g.beganAt>=HOLD_MS}
export function classifyDrag(g,x,y,now){
 if(g.kind)return g.kind;
 if(Math.hypot(x-g.startX,y-g.startY)<INTENT_SLOP_PX)return null;
 if(g.pan)return 'pan';
 if(g.rotate||g.right||g.hit?.piece===undefined)return 'orbit';
 return onTouchWood(g)&&held(g,now)?'orbit':'move';
}
export function isTapGesture(g,x,y,now){
 // A stationary long-press then release is not a tap on a screw/wood/plaque.
 // Desktop/explicit legacy modes retain their existing tap behavior.
 return !g.kind&&Math.hypot(x-g.startX,y-g.startY)<INTENT_SLOP_PX&&!(onTouchWood(g)&&held(g,now));
}
