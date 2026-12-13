// MCP 1.0: isolated, append-only local clear vault. No network or ranking dependency.
const fail=code=>{throw Error(code)};
const idOK=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{8,100}$/.test(x);
const gen=x=>x.generator??1;
export const semantic=x=>JSON.stringify(x,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
export const sameState=(a,b)=>semantic(a)===semantic(b);
export function durableWrite(storage,key,raw){storage.setItem(key,raw);if(storage.getItem(key)!==raw)fail('WRITE_UNCONFIRMED')}
export function quarantine(storage,raw,scope='candidate'){
 const base='nyan-cube-quarantine-v1:'+scope+':';
 for(let i=0;i<storage.length;i++){const k=storage.key(i);if(k?.startsWith(base)&&storage.getItem(k)===raw)return k}
 const key=base+crypto.randomUUID();durableWrite(storage,key,raw);return key;
}

export function forwardMaou(a,b){
 if(!a)return true;
 if(!b)return !a.done;
 if(a.resultId!==b.resultId)return true;
 if(a.seed!==b.seed||gen(a)!==gen(b)||a.uid!==b.uid)return false;
 if(a.done)return b.done===true&&sameState(a,b);
 if(a.failed)return sameState(a,b);
 if(b.failed)return true;
 if(b.floor<a.floor||b.moves<a.moves||b.ms<a.ms)return false;
 if(!Array.isArray(a.pos)||!Array.isArray(b.pos)||a.pos.length!==b.pos.length)return false;
 if(!a.pos.every((p,i)=>p!==null||b.pos[i]===null))return false;
 if(a.screws&&(!b.screws||a.screws.some((v,i)=>v&&!b.screws[i])))return false;
 if(a.picrossStates&&(!b.picrossStates||a.picrossStates.some((v,i)=>v.open&&!b.picrossStates[i]?.open)))return false;
 const p=a.miraclePaw,q=b.miraclePaw;
 if(p&&(!q||q.revision<p.revision||q.revision===p.revision&&!sameState(p,q)))return false;
 return true;
}
export function createClearVault({storage,uid,validate,prefix='nyan-cube-clear-v1:'}){
 if(typeof validate!=='function'||(uid!==null&&(typeof uid!=='string'||!uid)))fail('VAULT_OWNER_REQUIRED');
 const base=prefix+(uid===null?'guest':'uid:'+encodeURIComponent(uid))+':';
 function check(raw){const s=JSON.parse(raw);if(!idOK(s.resultId)||s.uid!==uid||s.stage!==6||s.done!==true||s.failed!==false||s.floor!==5||!Array.isArray(s.pos)||!s.pos.length||!s.pos.every(p=>p===null)||validate(s)!==true)fail('INVALID_CLEAR');return s}
 function preserve(raw){const s=check(raw),key=base+s.resultId,old=storage.getItem(key);
 if(old!==null){check(old);if(!sameState(JSON.parse(old),s)){quarantine(storage,raw);fail('CLEAR_HISTORY_CONFLICT')}}
 if(old===null)storage.setItem(key,raw);
 if(storage.getItem(key)!==(old??raw))fail('CLEAR_HISTORY_UNCONFIRMED');
 return s.resultId}
 function read(id){if(!idOK(id))fail('INVALID_ID');const raw=storage.getItem(base+id);return raw===null?null:check(raw)}
 function list(){const out=[];for(let i=0;i<storage.length;i++){const key=storage.key(i);if(key?.startsWith(base))out.push(read(key.slice(base.length)))}return out}
 function authorizeReplacement(raw){if(raw===null)return true;const s=JSON.parse(raw);if(s.done)preserve(raw);return true}
 return {preserve,read,list,authorizeReplacement};
}
// Comparison only: no selection based on cloud revision, no automatic upload.
export function compareMaouCandidates(candidates,{uid,validate}){
 const rows=candidates.filter(x=>x.raw!==null).map(x=>{const s=JSON.parse(x.raw);if(s.uid!==uid||!idOK(s.resultId)||validate(s)!==true)fail('INVALID_CANDIDATE');return {...x,state:s}});
 const groups=new Map();for(const row of rows){const s=row.state,group=groups.get(s.resultId)??[];if(group.some(x=>x.state.seed!==s.seed||gen(x.state)!==gen(s)))fail('IDENTITY_CONFLICT');group.push(row);groups.set(s.resultId,group)}
 return [...groups].map(([id,group])=>{const clears=group.filter(x=>x.state.done);if(clears.some(x=>!sameState(x.state,clears[0].state)))fail('CLEAR_HISTORY_CONFLICT');return {id,clear:clears[0]??null,candidates:group}})
}

// Recovery writes only an independent history entry. Active save and network are not dependencies.
export function recoverClear({vault,candidates,uid,validate,id}){
 const group=compareMaouCandidates(candidates,{uid,validate}).find(g=>g.id===id);
 if(!group?.clear)fail('NO_CLEAR_CANDIDATE');
 vault.preserve(group.clear.raw);
 return vault.read(id);
}
// The checkpoint prototype cannot safely authorize active writes. Callers must
// use createRecoveryTransaction with scoped identity, lock, validation and CAS.
export function createRecoveryCheckpoint(){fail('USE_RECOVERY_TRANSACTION')}
