import {durableWrite,semantic,forwardMaou,quarantine} from './maou-clear-vault.mjs';
import {MAOU_LOCK} from './maou-reconcile.mjs';
// No transport dependency. Active reconciliation is available ONLY on loopback
// with an explicitly injected synthetic harness, never by a query parameter.
export const isSyntheticContext=()=>!!globalThis.__NYAN_MCP_MOCK__&&['localhost','127.0.0.1','[::1]'].includes(globalThis.location?.hostname);
const hash=raw=>{let h=2166136261;for(const c of raw??'null'){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return (h>>>0).toString(16)};
export function createRecoveryTransaction({storage,uid,target,operationId,validator,vault,locks,assertOwner=()=>{},mock=false,readActive=()=>storage.getItem(target),writeActive=raw=>raw===null?storage.removeItem(target):storage.setItem(target,raw),boundary=()=>{},decodeActive=JSON.parse}){
 if(typeof uid!=='string'||!uid||typeof operationId!=='string'||! /^[A-Za-z0-9_-]{8,100}$/.test(operationId)||!target||!['nyan-cube-v01-maou','nyan-advanced-v1:cube:'+uid+':maou'].includes(target))throw Error('TRANSACTION_SCOPE');
 const key='nyan-cube-recovery-v1:'+encodeURIComponent(uid)+':'+operationId;
 const validRaw=raw=>raw===null||typeof raw==='string';
 function verify(x){if(!x||x.version!==2||x.uid!==uid||x.target!==target||x.operationId!==operationId||!validRaw(x.before)||!validRaw(x.after)||!Array.isArray(x.candidates)||!['PREPARED','ARCHIVED','APPLIED','VERIFIED','ROLLED_BACK','BLOCKED'].includes(x.stage)||hash(semantic({...x,checksum:undefined}))!==x.checksum)throw Error('CHECKPOINT_INVALID');return x}
 function read(){const raw=storage.getItem(key);if(raw===null)throw Error('CHECKPOINT_MISSING');return verify(JSON.parse(raw))}
 function put(x){x={...x,checksum:undefined};x.checksum=hash(semantic(x));durableWrite(storage,key,JSON.stringify(x));verify(JSON.parse(storage.getItem(key)));boundary(x.stage);return x}
 const locked=fn=>{if(mock!==true||typeof location!=='undefined'&&!isSyntheticContext())throw Error('RECOVERY_WRITES_DISABLED');if(!locks?.request)throw Error('MAOU_LOCK_REQUIRED');return locks.request(MAOU_LOCK,{ifAvailable:true},async lock=>{if(!lock)throw Error('MAOU_TAB_BUSY');assertOwner();return fn()})};
 async function archive(x){const candidates=[...x.candidates];for(const raw of [x.before,x.after])if(raw!==null)candidates.push({raw:target==='nyan-cube-v01-maou'?raw:JSON.stringify(decodeActive(raw))});for(const c of candidates){const s=JSON.parse(c.raw);await validator.prepare(s);assertOwner();if(s.done)vault.preserve(c.raw)}return x}
 function cas(x){assertOwner();if(readActive()!==x.before)throw Error('ACTIVE_CHANGED')}
 async function resumeUnlocked(){let x=read();await archive(x);const actual=readActive();if(actual!==x.before&&actual!==x.after)throw Error('ACTIVE_CHANGED');
  if(x.stage==='ROLLED_BACK')return x;if(x.stage==='BLOCKED')throw Error('RECOVERY_BLOCKED');
  if(actual===x.before){if(x.stage==='VERIFIED'&&x.before!==x.after)throw Error('ACTIVE_CHANGED');x=put({...x,stage:'ARCHIVED'});cas(x);if(x.after!==null){await validator.prepare(decodeActive(x.after));cas(x)}writeActive(x.after);if(readActive()!==x.after)throw Error('WRITE_UNCONFIRMED');x=put({...x,stage:'APPLIED'})}
  if(x.after!==null){await validator.prepare(decodeActive(x.after));assertOwner();if(readActive()!==x.after)throw Error('ACTIVE_CHANGED')}
  await archive(x);return put({...x,stage:'VERIFIED'});
 }
 async function prepare({before,after,candidates,token=null,revision=null}){return locked(async()=>{
  if(!validRaw(before)||!validRaw(after)||readActive()!==before)throw Error('ACTIVE_CHANGED');
  if(storage.getItem(key)!==null){const x=read();if(x.before!==before||x.after!==after||semantic(x.candidates)!==semantic(candidates))throw Error('CHECKPOINT_EXISTS');return x}
  if(before!==null)await validator.prepare(decodeActive(before));if(after!==null)await validator.prepare(decodeActive(after));
  if(before!==null&&after!==null){const a=decodeActive(before),b=decodeActive(after);if(a.resultId!==b.resultId||!forwardMaou(a,b))throw Error('RECOVERY_REGRESSION')}
  for(const c of candidates){if(typeof c.raw!=='string')throw Error('INVALID_CANDIDATE');await validator.prepare(JSON.parse(c.raw))}
  assertOwner();if(readActive()!==before)throw Error('ACTIVE_CHANGED');
  return put({version:2,uid,target,operationId,before,after,candidates,token,revision,stage:'PREPARED'});
 })}
 async function rollback(){return locked(async()=>{let x=read();await archive(x);const actual=readActive();if(actual===x.before)return put({...x,stage:'ROLLED_BACK'});if(actual!==x.after)throw Error('ACTIVE_CHANGED');
  // Preserve the after clear, and never restore backwards into an archived run.
  if(x.after!==null){const a=decodeActive(x.after);await validator.prepare(a);if(a.done)vault.preserve(JSON.stringify(a));const b=x.before===null?null:decodeActive(x.before);if(a.done||b&&a.resultId===b.resultId&&!forwardMaou(a,b)){if(x.before!==null)quarantine(storage,x.before,'rollback');return put({...x,stage:'BLOCKED'})}}
  assertOwner();if(readActive()!==x.after)throw Error('ACTIVE_CHANGED');writeActive(x.before);if(readActive()!==x.before)throw Error('ROLLBACK_UNCONFIRMED');return put({...x,stage:'ROLLED_BACK'});
 })}
 return {key,read,prepare,resume:()=>locked(resumeUnlocked),rollback};
}
