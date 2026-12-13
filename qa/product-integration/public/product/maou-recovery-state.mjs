// Pure recovery journal inspection shared by normal play, sync and diagnosis.
import {semantic} from './maou-clear-vault.mjs';
export const recoveryPrefix=uid=>'nyan-cube-recovery-operation-v1:'+encodeURIComponent(uid)+':';
export const idOK=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{8,90}$/.test(s);
export const fingerprint=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0).toString(16)};
const terminal=x=>['VERIFIED','ROLLED_BACK'].includes(x.stage);
export function checkedOperation(raw,uid){
 const x=JSON.parse(raw);if(!x||x.version!==1||x.uid!==uid||!idOK(x.operationId)||!['reconcile','new-run'].includes(x.kind)||!['PREPARED','ARCHIVED','LEGACY_APPLIED','SCOPED_APPLIED','CLOUD_APPLIED','VERIFIED'].includes(x.stage)||fingerprint(semantic({...x,checksum:undefined}))!==x.checksum)throw Error('OPERATION_INVALID');
 for(const region of ['legacy','scoped','cloud'])if(x.before?.[region]!==null&&typeof x.before?.[region]!=='string'||typeof x.after?.[region]!=='string'||!x.after[region])throw Error('DELETE_NOT_ALLOWED');
 if(!Array.isArray(x.candidates)||typeof x.tokens?.before!=='string'||typeof x.tokens?.after!=='string')throw Error('OPERATION_INVALID');return x;
}
export function recoveryOperations(storage,uid){const out=[];for(let i=0;i<storage.length;i++){const key=storage.key(i);if(!key?.startsWith(recoveryPrefix(uid)))continue;try{const operation=checkedOperation(storage.getItem(key),uid);if(key!==recoveryPrefix(uid)+operation.operationId)throw Error('OPERATION_INVALID');out.push({key,operation})}catch{out.push({key,error:'OPERATION_INVALID'})}}return out}
export function assertNoOtherPending(storage,uid,id=null){
 if(recoveryOperations(storage,uid).some(row=>row.error||row.operation.operationId!==id&&!terminal(row.operation)))throw Error('RECOVERY_INCOMPLETE');
 const oldPrefix='nyan-cube-recovery-v1:'+encodeURIComponent(uid)+':';
 for(let i=0;i<storage.length;i++){const key=storage.key(i);if(!key?.startsWith(oldPrefix))continue;const x=JSON.parse(storage.getItem(key));if(x.uid!==uid||x.version!==2||typeof x.after!=='string'||!terminal(x)||fingerprint(semantic({...x,checksum:undefined}))!==x.checksum)throw Error('RECOVERY_INCOMPLETE')}
}
export const assertRecoverySettled=(storage,uid)=>assertNoOtherPending(storage,uid);
