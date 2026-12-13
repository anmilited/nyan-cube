import {createClearVault,compareMaouCandidates,forwardMaou} from './maou-clear-vault.mjs';
// No upload, no active-save replacement. A conflict remains blocked until an approved recovery.
export async function inspectMaou({uid,storage,local,remote,decode,validate,key='nyan-cube-v01-maou',onReport=()=>{}}){
 const legacy=storage.getItem(key),scoped=local.data[key]??null;
 const unavailable=['offline','unavailable','changed_retry','conflict'].includes(remote.status);
 const cloud=remote.record?decode(remote.record.payload)[key]??null:null;
 const candidates=[{source:'legacy',raw:legacy},{source:'scoped',raw:scoped},{source:'cloud',raw:cloud}];
 const owned=[];
 for(const c of candidates){if(c.raw===null)continue;const v=JSON.parse(c.raw);
  if(v.uid!==uid){if(c.source==='legacy'&&v.uid!==uid){if(v.done){onReport({status:'owner_review',rows:[]});return false}continue}return false}
  if(v.failed){if(v.done)return false;continue}
  if(!await validate(v))throw Error('INVALID_MAOU_CANDIDATE');owned.push(c);
 }
 const groups=compareMaouCandidates(owned,{uid,validate:()=>true});
 const vault=createClearVault({storage,uid,validate:()=>true});
 for(const g of groups)if(g.clear)vault.preserve(g.clear.raw);
 const rows=owned.map(c=>{const v=JSON.parse(c.raw);return {source:c.source,id:v.resultId,done:v.done,removed:v.pos.filter(p=>p===null).length,total:v.pos.length,moves:v.moves,ms:v.ms}});
 const regression=groups.some(g=>g.clear&&g.candidates.some(c=>c.source!=='legacy'&&!c.state.done));
 // Never allow automatic adoption of an older same-run state, including an already archived run.
 const archivedRegression=owned.some(c=>{const v=JSON.parse(c.raw);return !v.done&&vault.read(v.resultId)!==null});
 const divergent=groups.some(g=>g.candidates.some(a=>g.candidates.some(b=>!forwardMaou(a.state,b.state)&&!forwardMaou(b.state,a.state))));
 const blocked=unavailable||regression||archivedRegression||divergent;
 onReport({status:blocked?'blocked':'checked',rows});
 return !blocked;
}
