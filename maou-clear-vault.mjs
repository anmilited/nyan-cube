// MCP 1.0: isolated, append-only local clear vault. No network or ranking dependency.
const fail=code=>{throw Error(code)};
const idOK=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{8,100}$/.test(x);
const gen=x=>x.generator??1;
export function forwardMaou(a,b){
 if(!a)return true;
 if(!b)return !a.done;
 if(a.resultId!==b.resultId)return true;
 if(a.seed!==b.seed||gen(a)!==gen(b)||a.uid!==b.uid)return false;
 if(a.done)return b.done===true&&JSON.stringify(a)===JSON.stringify(b);
 if(a.failed)return JSON.stringify(a)===JSON.stringify(b);
 if(b.failed)return true;
 if(b.floor<a.floor||b.moves<a.moves||b.ms<a.ms)return false;
 if(!Array.isArray(a.pos)||!Array.isArray(b.pos)||a.pos.length!==b.pos.length)return false;
 return a.pos.every((p,i)=>p!==null||b.pos[i]===null);
}
export function createClearVault({storage,uid,validate,prefix='nyan-cube-clear-v1:'}){
 if(typeof validate!=='function'||!uid)fail('VAULT_OWNER_REQUIRED');
 const base=prefix+encodeURIComponent(uid)+':';
 function check(raw){const s=JSON.parse(raw);if(!idOK(s.resultId)||s.uid!==uid||s.stage!==6||s.done!==true||s.failed!==false||s.floor!==5||!Array.isArray(s.pos)||!s.pos.length||!s.pos.every(p=>p===null)||!validate(s))fail('INVALID_CLEAR');return s}
 function preserve(raw){const s=check(raw),key=base+s.resultId,old=storage.getItem(key);
 if(old!==null&&old!==raw)fail('CLEAR_HISTORY_CONFLICT');
 if(old===null)storage.setItem(key,raw);
 if(storage.getItem(key)!==raw)fail('CLEAR_HISTORY_UNCONFIRMED');
 return s.resultId}
 function read(id){if(!idOK(id))fail('INVALID_ID');const raw=storage.getItem(base+id);return raw===null?null:check(raw)}
 function list(){const out=[];for(let i=0;i<storage.length;i++){const key=storage.key(i);if(key?.startsWith(base))out.push(read(key.slice(base.length)))}return out}
 function authorizeReplacement(raw){if(raw===null)return true;const s=JSON.parse(raw);if(s.done)preserve(raw);return true}
 return {preserve,read,list,authorizeReplacement};
}
// Comparison only: no selection based on cloud revision, no automatic upload.
export function compareMaouCandidates(candidates,{uid,validate}){
 const rows=candidates.filter(x=>x.raw!==null).map(x=>{const s=JSON.parse(x.raw);if(s.uid!==uid||!idOK(s.resultId)||!validate(s))fail('INVALID_CANDIDATE');return {...x,state:s}});
 const groups=new Map();for(const row of rows){const s=row.state,group=groups.get(s.resultId)??[];if(group.some(x=>x.state.seed!==s.seed||gen(x.state)!==gen(s)))fail('IDENTITY_CONFLICT');group.push(row);groups.set(s.resultId,group)}
 return [...groups].map(([id,group])=>{const clears=group.filter(x=>x.state.done);if(clears.some(x=>x.raw!==clears[0].raw))fail('CLEAR_HISTORY_CONFLICT');return {id,clear:clears[0]??null,candidates:group}})
}
