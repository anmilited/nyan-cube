import {forwardMaou} from './maou-clear-vault.mjs';
import {savedGenerator,validGenerator,validFailedMarker} from './generation-version.mjs?v=0.6.0';
import {validPaw} from './miracle-paw.mjs?v=0.5.0';
// Explicit key allowlist, never upload debug, guest names or ranking queues.
export function cubeSlots(prefix){
 const k=s=>prefix+'-'+s, parse=(d,key)=>JSON.parse(d[k(key)]), has=(d,key)=>Object.hasOwn(d,k(key));
 const int=(x,a,b)=>Number.isSafeInteger(x)&&x>=a&&x<=b;
 const result=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{8,100}$/.test(x);
 const seed=x=>typeof x==='string'&&/^[A-Za-z0-9]{4,16}$/.test(x);
 const positions=x=>Array.isArray(x)&&x.length<=5000&&x.every(p=>p===null||Array.isArray(p)&&p.length===3&&p.every(v=>int(v,-100,100)));
 const validateRun=(v,uid,stage,level)=>{
  if(!v||!result(v.resultId)||v.uid!=null&&v.uid!==uid)throw Error('CUBE_OWNER_OR_ID');
  if(stage===6&&v.failed===true){if(!seed(v.seed)||!seed(v.nextSeed)||!validFailedMarker(v))throw Error('CUBE_FAILED_MARKER');return}
  if(!int(v.stage,stage===0?0:stage,stage===0?4:stage)||!positions(v.pos)||!Array.isArray(v.screws)||!int(v.moves,0,Number.MAX_SAFE_INTEGER)||!Number.isFinite(v.ms)||v.ms<0||typeof v.done!=='boolean')throw Error('CUBE_RUN');
  if(stage===5&&(!validGenerator(savedGenerator(v))||!seed(v.seed)||v.level!==level||!Array.isArray(v.history)||v.history.length>20))throw Error('CUBE_PRACTICE');
  if(stage===6&&(!seed(v.seed)||!validGenerator(savedGenerator(v))||!int(v.floor,0,5)||v.failed!==false||!Array.isArray(v.picrossStates)||!validPaw(v)))throw Error('CUBE_MAOU');
 };
 const pawForward=(oldData,newData)=>{if(!has(oldData,'maou'))return true;const a=parse(oldData,'maou'),p=a.miraclePaw;if(!has(newData,'maou'))return !p&&!a.done;const b=parse(newData,'maou');if(b.resultId===a.resultId&&(savedGenerator(a)!==savedGenerator(b)||a.seed!==b.seed))return false;if(a.resultId===b.resultId&&!forwardMaou(a,b))return false;if(!p)return true;if(b.resultId!==a.resultId||b.failed===true)return true;const q=b.miraclePaw;if(!q||q.revision<p.revision)return false;return q.revision!==p.revision||JSON.stringify(q)===JSON.stringify(p)};
 const versionForward=suffix=>(oldData,newData)=>{if(!has(oldData,suffix)||!has(newData,suffix))return true;const a=parse(oldData,suffix),b=parse(newData,suffix);return a.resultId!==b.resultId||(a.seed===b.seed&&savedGenerator(a)===savedGenerator(b))};
 const run=(suffix,stage,level)=>({...(stage===6?{forward:pawForward,blockConflict:true}:stage===5?{forward:versionForward(suffix),blockConflict:true}:{}),keys:[k(suffix)],validate:(d,u)=>{if(has(d,suffix))validateRun(parse(d,suffix),u,stage,level)},terminal:d=>stage===6&&has(d,suffix)&&parse(d,suffix).failed===true,critical:d=>has(d,suffix)&&(parse(d,suffix).done===true||stage===6&&!!parse(d,suffix).miraclePaw?.pendingRevive)});
 return {
  settings:{keys:[k('maou-low'),k('maou-mute')],validate:d=>{for(const v of Object.values(d))if(typeof JSON.parse(v)!=='boolean')throw Error('CUBE_SETTING')}},
  records:{keys:['unlocked','tutorial-clear','maou-unlocked','active'].map(k),validate:d=>{
   if(has(d,'unlocked')&&!int(parse(d,'unlocked'),0,4))throw Error('CUBE_UNLOCK');
   for(const key of ['tutorial-clear','maou-unlocked'])if(has(d,key)&&typeof parse(d,key)!=='boolean')throw Error('CUBE_UNLOCK');
   if(has(d,'active')){const a=parse(d,'active');if(!a||!['tutorial','practice','maou'].includes(a.mode)||a.mode==='practice'&&!int(a.level,1,10))throw Error('CUBE_ACTIVE')}
  },critical:(d,key)=>key!==k('active')},
  tutorial:run('run',0),maou:run('maou',6),...Object.fromEntries(Array.from({length:10},(_,i)=>['practice-'+(i+1),run('practice-'+(i+1),5,i+1)]))
 };
}
