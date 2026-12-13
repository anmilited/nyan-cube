// ANN-02: one durable operation owns ALL three synthetic recovery regions.
// This adapter has no real service or ranking dependency. Production writes stay disabled.
import {durableWrite,semantic,forwardMaou} from './maou-clear-vault.mjs';
import {unpackLocalEnvelope,packLocalEnvelope} from './cloud-advanced-preview.mjs';
import {MAOU_LOCK,maouScopedKey} from './maou-reconcile.mjs';
import {isSyntheticContext} from './maou-recovery-transaction.mjs';
import {fingerprint,recoveryPrefix as prefix,idOK,checkedOperation,recoveryOperations,assertNoOtherPending} from './maou-recovery-state.mjs';
export {recoveryOperations} from './maou-recovery-state.mjs';
const LEGACY='nyan-cube-v01-maou',REGIONS=['legacy','scoped','cloud'];
export const syntheticCloudToken=raw=>{const r=JSON.parse(raw).record;return JSON.stringify([r?.revision??0,r?.operationId??null,null])};
// The synthetic remote is durable across reload; its token + raw CAS are both checked.
export function createSyntheticRecoveryCloud({storage,harness,assertOwner=()=>{}}){
 const key='nyan-mcp-synthetic-remote-v1';
 if(storage.getItem(key)===null)durableWrite(storage,key,JSON.stringify(harness.remote));
 return {mock:true,async read(){assertOwner();const raw=storage.getItem(key);if(raw===null)throw Error('REMOTE_UNAVAILABLE');harness.remote=JSON.parse(raw);return {raw,token:syntheticCloudToken(raw)}},async compareAndSwap({expectedRaw,expectedToken,raw,guard}){guard();assertOwner();const actual=storage.getItem(key);if(actual!==expectedRaw||syntheticCloudToken(actual)!==expectedToken)throw Error('REMOTE_CHANGED');durableWrite(storage,key,raw);harness.remote=JSON.parse(raw);guard();return {raw,token:syntheticCloudToken(raw)}}};
}
export function createRecoveryCoordinator({storage,uid,operationId,validator,vault,locks,cloud,mock=false,assertOwner=()=>{},hasLock=()=>true,boundary=()=>{}}){
 if(typeof uid!=='string'||!uid||!idOK(operationId)||cloud?.mock!==true)throw Error('OPERATION_SCOPE');
 const key=prefix(uid)+operationId,scopedKey=maouScopedKey(uid);let held=false,expectedJournal=null;
 const assert=()=>{assertOwner();if(!held||!hasLock())throw Error('MAOU_LOCK_LOST')};
 const locked=fn=>{if(mock!==true||typeof location!=='undefined'&&!isSyntheticContext())throw Error('RECOVERY_WRITES_DISABLED');if(!locks?.request)throw Error('MAOU_LOCK_REQUIRED');let acquired=false;const request=locks.request(MAOU_LOCK,{ifAvailable:true},async lock=>{if(!lock)throw Error('MAOU_TAB_BUSY');acquired=true;held=true;try{assert();return await fn()}finally{held=false}});return Promise.resolve(request).catch(e=>{if(acquired)held=false;throw e})};
 function read(){const raw=storage.getItem(key);if(raw===null)throw Error('OPERATION_MISSING');const x=checkedOperation(raw,uid);if(x.operationId!==operationId)throw Error('OPERATION_SCOPE');expectedJournal=raw;return x}
 function assertPlan(){if(storage.getItem(key)!==expectedJournal)throw Error('OPERATION_CHANGED')}
 function put(x){assert();assertPlan();x={...x,checksum:undefined};x.checksum=fingerprint(semantic(x));const raw=JSON.stringify(x);durableWrite(storage,key,raw);expectedJournal=raw;checkedOperation(storage.getItem(key),uid);boundary('journal:'+x.stage);return x}
 async function readAll(){assert();const legacy=storage.getItem(LEGACY),scoped=storage.getItem(scopedKey),remote=await cloud.read();assert();if(storage.getItem(LEGACY)!==legacy||storage.getItem(scopedKey)!==scoped)throw Error('ACTIVE_CHANGED');if(typeof remote.raw!=='string'||typeof remote.token!=='string')throw Error('REMOTE_UNAVAILABLE');return {raw:{legacy,scoped,cloud:remote.raw},token:remote.token}}
 const equal=(a,b)=>REGIONS.every(r=>a[r]===b[r]);
 function state(region,raw){if(raw===null)return null;if(region==='legacy')return raw;if(region==='scoped'){const env=unpackLocalEnvelope(raw);if(!env?.data||Array.isArray(env.data)||Object.keys(env.data).some(k=>k!==LEGACY)||typeof env.dirty!=='boolean'||env.barriers!==undefined&&(!Array.isArray(env.barriers)||env.barriers.length))throw Error('SYNC_UNCONFIRMED');return env.data[LEGACY]??null}const r=JSON.parse(raw);if(!['checked','synced','unchanged'].includes(r.status)||r.pending||r.pendingRecord)throw Error('SYNC_UNCONFIRMED');if(r.record&&(!Number.isSafeInteger(r.record.revision)||r.record.revision<1||r.record.schemaVersion!==1||typeof r.record.payload!=='string'||r.record.status!=='active'))throw Error('REMOTE_INVALID');if(!r.record)return null;const data=JSON.parse(r.record.payload);if(!data||Array.isArray(data)||typeof data!=='object'||Object.keys(data).some(k=>k!==LEGACY)||Object.hasOwn(data,LEGACY)&&typeof data[LEGACY]!=='string')throw Error('REMOTE_INVALID');return data[LEGACY]??null}
 async function validateAll(raw){const rows=[];for(const region of REGIONS){const value=state(region,raw[region]);if(value!==null){await validator.prepare(JSON.parse(value));assert();rows.push({source:region,raw:value})}}return rows}
 async function archive(x){const rows=[...x.candidates,...await validateAll(x.before),...await validateAll(x.after)];for(const c of rows){await validator.prepare(JSON.parse(c.raw));assert();if(JSON.parse(c.raw).done)vault.preserve(c.raw)}assert()}
 async function prepare({kind,clearRaw,nextRaw=null,candidates=[],parent=null}){return locked(async()=>{
  assertNoOtherPending(storage,uid,operationId);
  if(storage.getItem(key)!==null){const x=read();if(x.kind!==kind||x.clearRaw!==clearRaw||x.nextRaw!==nextRaw||x.parent!==parent)throw Error('OPERATION_EXISTS');return x}
  const before=await readAll();const oldRows=await validateAll(before.raw);await validator.prepare(JSON.parse(clearRaw));assert();const clear=JSON.parse(clearRaw);if(!clear.done)throw Error('NO_CLEAR_CANDIDATE');
  if(oldRows.some(c=>{const s=JSON.parse(c.raw);return s.resultId!==clear.resultId||!forwardMaou(s,clear)}))throw Error('RECOVERY_REGRESSION');
  let activeRaw=clearRaw;
  if(kind==='new-run'){
   if(!idOK(parent))throw Error('RECOVERY_INCOMPLETE');const previous=checkedOperation(storage.getItem(prefix(uid)+parent),uid);
   if(previous.kind!=='reconcile'||previous.stage!=='VERIFIED'||!equal(before.raw,previous.after)||before.token!==previous.tokens.after)throw Error('RECOVERY_INCOMPLETE');
   if(!vault.read(clear.resultId))throw Error('CLEAR_NOT_ARCHIVED');await validator.prepare(JSON.parse(nextRaw));assert();const next=JSON.parse(nextRaw);
   if(next.resultId===clear.resultId||next.done||next.failed||next.floor!==0||next.moves!==0||next.ms!==0||next.miraclePaw?.remaining!==3||next.pos.some(p=>p===null))throw Error('FRESH_RUN_REQUIRED');activeRaw=nextRaw;
  }
  const remote=JSON.parse(before.raw.cloud),record={...remote.record,revision:(remote.record?.revision??0)+1,operationId:operationId+'-cloud',schemaVersion:1,status:'active',payload:JSON.stringify({[LEGACY]:activeRaw})};
  const token=JSON.stringify([record.revision,record.operationId,null]);const afterCloud=JSON.stringify({...remote,status:'checked',record,pending:false,pendingRecord:null,base:record,token});
  const env=before.raw.scoped===null?{data:{},dirty:false,token:null,stamp:null}:unpackLocalEnvelope(before.raw.scoped);
  const after={legacy:activeRaw,scoped:packLocalEnvelope({...env,data:{[LEGACY]:activeRaw},dirty:false,barriers:[],token,stamp:operationId+'-scoped'}),cloud:afterCloud};
  await validateAll(after);const latest=await readAll();if(!equal(latest.raw,before.raw)||latest.token!==before.token)throw Error('ACTIVE_CHANGED');
  return put({version:1,uid,operationId,kind,parent,clearRaw,nextRaw,before:before.raw,after,tokens:{before:before.token,after:token},candidates:[...candidates,...oldRows,{source:'clear',raw:clearRaw}],stage:'PREPARED'});
 })}
 function match(x,current){for(const r of REGIONS)if(current.raw[r]!==x.before[r]&&current.raw[r]!==x.after[r])throw Error('ACTIVE_CHANGED');if(current.token!==(current.raw.cloud===x.after.cloud?x.tokens.after:x.tokens.before))throw Error('REMOTE_CHANGED')}
 async function resume(){return locked(async()=>{
  assertNoOtherPending(storage,uid,operationId);let x=read();let current=await readAll();match(x,current);await archive(x);current=await readAll();match(x,current);
  if(x.stage==='VERIFIED'){if(!equal(current.raw,x.after)||current.token!==x.tokens.after)throw Error('ACTIVE_CHANGED');return x}
  x=put({...x,stage:'ARCHIVED'});
  for(const region of REGIONS){
   current=await readAll();match(x,current);
   if(current.raw[region]!==x.after[region]){
    if(region==='cloud'){
     const localGuard=()=>{assert();assertPlan();if(storage.getItem(LEGACY)!==x.after.legacy||storage.getItem(scopedKey)!==x.after.scoped)throw Error('ACTIVE_CHANGED')};localGuard();
     await cloud.compareAndSwap({expectedRaw:x.before.cloud,expectedToken:x.tokens.before,raw:x.after.cloud,operationId:x.operationId,guard:localGuard});assert();
    }else{assert();const k=region==='legacy'?LEGACY:scopedKey;if(storage.getItem(k)!==x.before[region])throw Error('ACTIVE_CHANGED');durableWrite(storage,k,x.after[region])}
    boundary(region+':write');
   }
   current=await readAll();match(x,current);if(current.raw[region]!==x.after[region])throw Error('WRITE_UNCONFIRMED');
   x=put({...x,stage:region.toUpperCase()+'_APPLIED'});
  }
  await archive(x);current=await readAll();if(!equal(current.raw,x.after)||current.token!==x.tokens.after)throw Error('SYNC_UNCONFIRMED');return put({...x,stage:'VERIFIED'});
 })}
 async function canStartNew(){return locked(async()=>{assertNoOtherPending(storage,uid,operationId);const x=read();if(x.kind!=='reconcile'||x.stage!=='VERIFIED')return false;const current=await readAll();assertPlan();return equal(current.raw,x.after)&&current.token===x.tokens.after&&!!vault.read(JSON.parse(x.clearRaw).resultId)})}
 return {key,read,prepareReconcile:input=>prepare({...input,kind:'reconcile'}),prepareNew:input=>prepare({...input,kind:'new-run'}),resume,canStartNew};
}
