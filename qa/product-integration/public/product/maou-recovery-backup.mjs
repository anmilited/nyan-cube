// Export contains raw bytes. Import compares in memory only, never restores saves.
import {unpackLocalEnvelope} from './cloud-advanced-preview.mjs';
import {maouScopedKey} from './maou-reconcile.mjs';
export const MAX_BACKUP=48000000;
export function readRecoveryBackup(text,{uid}){
 if(typeof text!=='string'||text.length>MAX_BACKUP)throw Error('BACKUP_FILE_LIMIT');
 const b=JSON.parse(text);if(!b||b.version!==1||b.uid!==uid||!['nyan-maou-recovery-backup','nyan-cloud-migration-backup','nyan-bulk-migration-backup'].includes(b.format)||b.game&&b.game!=='cube')throw Error('BACKUP_OWNER_OR_FORMAT');
 const candidates=[];
 if(b.format==='nyan-maou-recovery-backup'){
  if(!Array.isArray(b.candidates)||b.candidates.length>12)throw Error('BACKUP_FORMAT');
  for(const c of b.candidates){if(typeof c.source!=='string'||c.source.length>80||c.raw!==null&&typeof c.raw!=='string'||c.raw?.length>12000000)throw Error('BACKUP_FORMAT');candidates.push({source:'backup:'+c.source,raw:c.raw})}
 }else{
  if(!b.legacy||!b.scoped||Array.isArray(b.legacy)||Array.isArray(b.scoped))throw Error('BACKUP_FORMAT');
  for(const [group,keys] of [[b.legacy,['nyan-cube-v01-maou']],[b.scoped,[maouScopedKey(uid)]]])for(const k of keys)if(Object.hasOwn(group,k)){const raw=group[k];if(typeof raw!=='string'||raw.length>12000000)throw Error('BACKUP_FORMAT');candidates.push({source:k.startsWith('nyan-advanced')?'backup:scoped':'backup:legacy',raw:k.startsWith('nyan-advanced')?unpackLocalEnvelope(raw).data?.['nyan-cube-v01-maou']??null:raw})}
 }
 for(const c of candidates)if(c.raw!==null){const s=JSON.parse(c.raw);if((s.uid??null)!==uid)throw Error('BACKUP_OWNER_OR_FORMAT')}
 return candidates;
}
export function recoveryBackup({uid,candidates,history=[],snapshots=[]}){return JSON.stringify({format:'nyan-maou-recovery-backup',version:1,game:'cube',uid,candidates,history,snapshots},null,2)}
