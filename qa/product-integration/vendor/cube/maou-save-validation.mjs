// Storage-layer validation. The generator and game rules remain unchanged.
import {validMaou,generateMaou,maouReady} from './maou.mjs?v=0.6.0';
import {validPaw} from './miracle-paw.mjs?v=0.5.0';
import {savedGenerator,validFailedMarker} from './generation-version.mjs?v=0.6.0';
import {cubeSlots} from './cloud-save-slots.mjs?v=0.6.0';
export function generateDefinition(seed,generator){
 let prior=0;const refs=[];
 const st=generateMaou(seed,()=>{},(_,s)=>{if(s.floor>0){refs[s.floor-1]=s.moves-prior;prior=s.moves}},generator);
 if(refs.length!==5||!refs.every(x=>Number.isSafeInteger(x)&&x>0))throw Error('PAW_REFERENCE');
 st.referenceFloorMoves=refs;return st;
}
export function workerDefinition(seed,generator){return new Promise((resolve,reject)=>{
 const w=new Worker('./maou-worker.mjs?v=0.6.0',{type:'module'}),timer=setTimeout(()=>{w.terminate();reject(Error('VALIDATION_TIMEOUT'))},120000);
 const end=()=>{clearTimeout(timer);w.terminate()};
 w.onmessage=({data})=>{if(data.progress!==undefined)return;end();data.st?resolve(data.st):reject(Error('VALIDATION_GENERATION'))};
 w.onerror=()=>{end();reject(Error('VALIDATION_WORKER'))};w.postMessage({seed,generator});
})}
export function createMaouValidator({uid,loadDefinition=typeof Worker==='function'?workerDefinition:generateDefinition}={}){
 const definitions=new Map(),pending=new Map(),slot=cubeSlots('nyan-cube-v01').maou;
 const key=s=>savedGenerator(s)+':'+s.seed;
 const shape=s=>{if(!s||typeof s!=='object'||Array.isArray(s))throw Error('INVALID_MAOU');slot.validate({'nyan-cube-v01-maou':JSON.stringify(s)},uid);
  // A uid-less failure marker is retained only as an owner-unknown tombstone.
  if(s.failed){if(!validFailedMarker(s)||s.uid!=null&&s.uid!==uid)throw Error('INVALID_FAILURE');return}
  if((s.uid??null)!==uid)throw Error('OWNER_REVIEW');
 };
 const register=st=>{if(!Array.isArray(st.referenceFloorMoves)||st.referenceFloorMoves.length!==5)throw Error('PAW_REFERENCE');definitions.set(key(st),st)};
 function validate(s){try{shape(s);if(s.failed)return true;const st=definitions.get(key(s));if(!st||!validMaou(st,s)||!validPaw(s,st)||s.moves<0||s.ms<0||!s.screws.every(x=>typeof x==='boolean'))return false;
  if(st.colorLocks.some((l,i)=>s.screws[l.screw]&&!maouReady(st,s,i))||s.picrossStates.some((p,i)=>p.open&&p.grid.some((x,j)=>x!==st.picrossLocks[i].solution[j])))return false;
  if(s.done&&(!s.screws.every(Boolean)||s.picrossStates.some((p,i)=>!p.open||p.grid.some((x,j)=>x!==st.picrossLocks[i].solution[j]))))return false;
  return true}catch{return false}}
 async function prepare(s){shape(s);if(!s.failed&&!definitions.has(key(s))){if(!pending.has(key(s)))pending.set(key(s),Promise.resolve().then(()=>loadDefinition(s.seed,savedGenerator(s))).then(register).finally(()=>pending.delete(key(s))));await pending.get(key(s))}if(!validate(s))throw Error('INVALID_MAOU');return s}
 return {validate,prepare,register,definition:s=>definitions.get(key(s))};
}
