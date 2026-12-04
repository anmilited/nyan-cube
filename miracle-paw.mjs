// PAW OF MIRACLE: pure save metadata, independent of generation and puzzle rules.
export const PAW_REWARD_RATIO=1.3, PAW_MAX=3;
const int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const clone=v=>JSON.parse(JSON.stringify(v));
export function validPaw(s,st=null){
 if(!Object.hasOwn(s,'miraclePaw'))return true;
 const p=s.miraclePaw;if(!p||p.version!==1||!int(p.remaining,0,PAW_MAX)||!Number.isFinite(p.ratio)||p.ratio<=0||p.ratio>10||!Array.isArray(p.limits)||p.limits.length!==5||!p.limits.every(v=>int(v,1,1000000))||typeof p.floorRewardEligible!=='boolean'||typeof p.giftNoticeSeen!=='boolean'||!int(p.floorStartMoves,0,s.moves)||!int(p.floorUsed,0,Number.MAX_SAFE_INTEGER)||!int(p.revision,0,Number.MAX_SAFE_INTEGER)||!Array.isArray(p.evaluatedFloors)||new Set(p.evaluatedFloors).size!==p.evaluatedFloors.length||!p.evaluatedFloors.every(f=>int(f,0,3)&&f<s.floor)||!Array.isArray(p.summaries)||p.summaries.length>5)return false;
 if(st?.referenceFloorMoves&&!p.limits.every((v,i)=>v===Math.ceil(st.referenceFloorMoves[i]*p.ratio)))return false;
 if(p.summaries.some((r,i)=>!r||!int(r.floor,0,4)||r.floor>=s.floor||p.summaries.findIndex(x=>x.floor===r.floor)!==i||!int(r.reference,1,1000000)||!int(r.limit,1,1000000)||!int(r.used,0,Number.MAX_SAFE_INTEGER)||(r.actual!==null&&!int(r.actual,0,s.moves))||!['unknown','full','earned','over','final'].includes(r.result)))return false;
 if(p.pendingRevive!==null){const q=p.pendingRevive;if(!q||s.failed||s.done||!p.remaining||q.floor!==s.floor||!int(q.picrossId,0,s.picrossStates.length-1)||typeof q.eventId!=='string'||q.eventId!==s.resultId+':'+s.moves||s.picrossStates[q.picrossId].open||st&&st.floors[st.picrossLocks[q.picrossId].piece]!==s.floor)return false}
 return true;
}
export function migratePaw(s,reference,{fresh=false}={}){
 if(s.failed||s.done||Object.hasOwn(s,'miraclePaw'))return s;
 if(!Array.isArray(reference)||reference.length!==5||!reference.every(v=>int(v,1,1000000)))throw Error('PAW_REFERENCE');
 return {...s,miraclePaw:{version:1,remaining:3,ratio:PAW_REWARD_RATIO,limits:reference.map(v=>Math.ceil(v*PAW_REWARD_RATIO)),floorStartMoves:0,floorRewardEligible:s.floor===0||fresh,giftNoticeSeen:fresh,pendingRevive:null,evaluatedFloors:[],summaries:[],floorUsed:0,revision:0}};
}
export function stageBomb(s,picrossId){
 const p=s.miraclePaw;if(!p||!p.remaining||p.pendingRevive||s.done||s.failed)return null;
 const next={...s,moves:s.moves+1,miraclePaw:clone(p)};next.miraclePaw.pendingRevive={eventId:s.resultId+':'+next.moves,floor:s.floor,picrossId};next.miraclePaw.revision++;return next;
}
export function revivePaw(s){
 const p=s.miraclePaw;if(!p?.pendingRevive||!p.remaining)return null;
 const next={...s,miraclePaw:clone(p)};const n=next.miraclePaw;n.remaining--;n.floorUsed++;n.pendingRevive=null;n.revision++;return next;
}
export function acknowledgeGift(s){if(!s.miraclePaw||s.miraclePaw.giftNoticeSeen)return s;return {...s,miraclePaw:{...s.miraclePaw,giftNoticeSeen:true,revision:s.miraclePaw.revision+1}}}
export function settleFloor(s,oldFloor,reference){
 const p=s.miraclePaw;if(!p||s.floor!==oldFloor+1||p.summaries.some(x=>x.floor===oldFloor))return '';
 const actual=p.floorRewardEligible?s.moves-p.floorStartMoves:null,limit=p.limits[oldFloor];
 let result=oldFloor===4?'final':actual===null?'unknown':actual>limit?'over':p.remaining===3?'full':'earned';
 if(result==='earned')p.remaining++;
 if(oldFloor<4)p.evaluatedFloors.push(oldFloor);
 p.summaries.push({floor:oldFloor,reference:reference[oldFloor],actual,limit,ratio:p.ratio,used:p.floorUsed,result});
 p.floorStartMoves=s.moves;p.floorRewardEligible=true;p.floorUsed=0;p.revision++;
 return ({earned:'復活の肉球 +1',full:'条件達成！ 肉球は満タンにゃ',over:'今回の手数報酬は対象外',unknown:'次の階層から手数報酬が有効',final:''})[result];
}
