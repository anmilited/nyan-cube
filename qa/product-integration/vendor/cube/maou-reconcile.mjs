import {createClearVault,compareMaouCandidates,forwardMaou,quarantine,durableWrite} from './maou-clear-vault.mjs';
export const MAOU_LOCK='nyan-cube-maou-slot-v1';
export const maouScopedKey=uid=>'nyan-advanced-v1:cube:'+uid+':maou';
export function snapshotMaou({storage,uid,key='nyan-cube-v01-maou'}){return {uid,key,legacy:storage.getItem(key),scoped:storage.getItem(maouScopedKey(uid)),at:Date.now()}}
export function assertSnapshot({storage,snapshot}){if(storage.getItem(snapshot.key)!==snapshot.legacy||storage.getItem(maouScopedKey(snapshot.uid))!==snapshot.scoped)throw Error('ACTIVE_CHANGED')}
// A durable exact snapshot must precede any SDK method that can update its journal.
export function preserveSnapshot({storage,snapshot}){
 const raw=JSON.stringify(snapshot),key='nyan-cube-maou-snapshot-v1:'+crypto.randomUUID();durableWrite(storage,key,raw);return key;
}
export async function inspectMaou({uid,storage,local,remote,decode,validate,prepare=async()=>{},key='nyan-cube-v01-maou',snapshot=null,preserve=true,onReport=()=>{}}){
 const candidates=[{source:'legacy',raw:snapshot?snapshot.legacy:storage.getItem(key)},{source:'scoped',raw:local?.data?.[key]??null}];
 let reason=null;
 try{
  if(remote.record)candidates.push({source:'cloud',raw:decode(remote.record.payload)[key]??null,revision:remote.record.revision});
  else candidates.push({source:'cloud',raw:null});
  // Pending is never the confirmed remote record. Retain and validate it separately.
  for(const [source,record] of [['journal-base',remote.base],['journal-pending',remote.pendingRecord]])if(record)candidates.push({source,raw:decode(record.payload)[key]??null});
  const states=[];
  for(const c of candidates){if(c.raw===null)continue;if(typeof c.raw!=='string'||c.raw.length>12000000)throw Error('INVALID_CANDIDATE');const s=JSON.parse(c.raw);await prepare(s);if(validate(s)!==true)throw Error('INVALID_CANDIDATE');states.push(s)}
  // Warm and validate history too; a corrupted old archive must not be hidden.
  const prefix='nyan-cube-clear-v1:'+(uid===null?'guest':'uid:'+encodeURIComponent(uid))+':';
  for(let i=0;i<storage.length;i++){const k=storage.key(i);if(k?.startsWith(prefix))await prepare(JSON.parse(storage.getItem(k)))}
  const owned=candidates.filter(c=>c.raw!==null&&JSON.parse(c.raw).uid===uid);
  if(owned.length!==states.length)reason='OWNER_REVIEW';
  const groups=compareMaouCandidates(owned,{uid,validate}),vault=createClearVault({storage,uid,validate});
  vault.list();
  // Preserve independently valid clears even if other candidates conflict.
  for(const g of groups)if(g.clear&&preserve)vault.preserve(g.clear.raw);
  if(groups.length>1){
   let selected=false;const rawSelection=storage.getItem('nyan-cube-maou-selection-v1:'+encodeURIComponent(uid??'guest'));
   if(rawSelection){const selection=JSON.parse(rawSelection),previous=selection.before===null?null:JSON.parse(selection.before),active=owned.filter(c=>['scoped','cloud'].includes(c.source));
    selected=selection.version===1&&selection.uid===uid&&previous?.done===true&&vault.read(previous.resultId)!==null&&owned.filter(c=>c.source==='legacy').every(c=>c.raw===selection.before)&&active.length>0&&active.every(c=>c.state?.resultId===selection.id||JSON.parse(c.raw).resultId===selection.id)&&active.every(c=>{const v=JSON.parse(c.raw);return v.seed===selection.seed&&(v.generator??1)===selection.generator});
   }
   if(!selected)reason='CHALLENGE_SELECTION_REQUIRED';
  }
  for(const g of groups){
   if(g.clear&&g.candidates.some(c=>!c.state.done))reason='CLEAR_REGRESSION';
   if(g.candidates.some(c=>!c.state.done&&vault.read(g.id)!==null))reason='ARCHIVED_CHALLENGE';
   for(const a of g.candidates)for(const b of g.candidates)if(!forwardMaou(a.state,b.state)&&!forwardMaou(b.state,a.state))reason='DIVERGENT_PROGRESS';
  }
  // Adoption goes from legacy/scoped to confirmed cloud, never backwards even
  // when the candidates form a comparable progression.
  const cloud=owned.find(c=>c.source==='cloud');
  if(cloud)for(const c of owned.filter(c=>['legacy','scoped'].includes(c.source)))if(!forwardMaou(JSON.parse(c.raw),JSON.parse(cloud.raw)))reason='OLDER_REMOTE';
  if(!['synced','unchanged','checked'].includes(remote.status)||remote.pending||remote.pendingRecord||local?.barriers?.length||local?.dirty)reason=reason??'SYNC_UNCONFIRMED';
  if(snapshot)assertSnapshot({storage,snapshot});
  const rows=candidates.map(c=>{if(c.raw===null)return {source:c.source,missing:true};const s=JSON.parse(c.raw);return {source:c.source,id:s.resultId,seed:s.seed,generator:s.generator??1,failed:!!s.failed,done:!!s.done,floor:s.floor,removed:s.pos?.filter(p=>p===null).length,total:s.pos?.length,moves:s.moves,ms:s.ms}});
  onReport({status:reason?'blocked':'checked',reason,rows,candidates});return !reason;
 }catch(e){
  // Append-only quarantine keeps bytes for subsequent offline diagnosis.
  for(const c of candidates)if(preserve&&c.raw!==null&&typeof c.raw==='string')quarantine(storage,c.raw,'comparison');
  onReport({status:'blocked',reason:e.message,rows:[],candidates});return false;
 }
}
