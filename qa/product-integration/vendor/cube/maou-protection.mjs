import {assertRecoverySettled} from './maou-recovery-state.mjs';
import {createClearVault,forwardMaou,durableWrite} from './maou-clear-vault.mjs';
// Synchronous final-write gate. Definitions must have been prepared in advance.
// A replacement permit is bound to exact before bytes and one fresh result ID.
export function createMaouProtection({storage,uid,validator,readActive,writeActive,assertOwner=()=>{},hasLock=()=>false}){
 const vault=createClearVault({storage,uid,validate:validator.validate});let permit=null;
 const check=s=>{assertRecoverySettled(storage,uid);assertOwner();if(!hasLock())throw Error('MAOU_LOCK_REQUIRED');if(!validator.validate(s))throw Error('INVALID_MAOU');if(s.failed&&s.uid==null)throw Error('FAILURE_OWNER_UNKNOWN')};
 function inspect(raw){assertRecoverySettled(storage,uid);assertOwner();if(raw===null)return null;const s=JSON.parse(raw);if(!validator.validate(s))throw Error('INVALID_MAOU');if(s.failed&&s.uid==null)throw Error('FAILURE_OWNER_UNKNOWN');if(s.done)vault.preserve(raw);else if(vault.read(s.resultId))throw Error('ARCHIVED_CHALLENGE');return s}
 function authorize(before,next){check(next);const old=inspect(before);if(readActive()!==before)throw Error('ACTIVE_CHANGED');if(old&&next.resultId===old.resultId)throw Error('NEW_ID_REQUIRED');if(next.failed||next.done||next.floor!==0||next.moves!==0||next.ms!==0||next.pos.some(p=>p===null)||next.miraclePaw?.remaining!==3)throw Error('FRESH_RUN_REQUIRED');durableWrite(storage,'nyan-cube-maou-selection-v1:'+encodeURIComponent(uid??'guest'),JSON.stringify({version:1,uid,before,id:next.resultId,seed:next.seed,generator:next.generator??1}));permit={before,id:next.resultId};}
 function gate(before,after){assertOwner();if(!hasLock())throw Error('MAOU_LOCK_REQUIRED');if(readActive()!==before)throw Error('ACTIVE_CHANGED');const a=inspect(before),b=after===null?null:JSON.parse(after);if(!b)throw Error('MAOU_DELETE_BLOCKED');check(b);
  if(vault.read(b.resultId)&&!b.done)throw Error('ARCHIVED_CHALLENGE');
  if(a&&a.resultId!==b.resultId){if(!permit||permit.before!==before||permit.id!==b.resultId)throw Error('REPLACEMENT_NOT_AUTHORIZED')}
  else if(a&&!forwardMaou(a,b))throw Error('MAOU_REGRESSION');
  if(b.done)vault.preserve(after);
  if(readActive()!==before)throw Error('ACTIVE_CHANGED');return true;
 }
 function commit(before,after){gate(before,after);writeActive(after);if(readActive()!==after)throw Error('WRITE_UNCONFIRMED');permit=null;return true}
 return {inspect,authorize,gate,commit,vault,assertSettled:()=>assertRecoverySettled(storage,uid)};
}
