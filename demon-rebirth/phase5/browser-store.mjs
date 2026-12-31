// Phase 5 local-only durable bank. Immutable boards, metadata and append-only history chunks
// are separate. One revision-checked transaction validates/commits every affected record.
// Web Locks remains the outer one-writer guard. IDB also rejects stale writers.
export const KEY='NYAN-CUBE-DEMON-REBIRTH-RELEASE/1';
export const LOCK=KEY+'/exclusive';
const SCHEMA=['meta','saves','models','history'], MAX_SLOTS=24, CHUNK=512;
const request=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error??Error('保存要求失敗'))});
function complete(tx){return new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error??Error('保存を中止'));tx.onerror=()=>reject(tx.error??Error('保存処理失敗'))})}
function transaction(db,mode='readonly'){try{return db.transaction(SCHEMA,mode,{durability:'strict'})}catch{return db.transaction(SCHEMA,mode)}}
function validKey(key){return typeof key==='string'&&key.length>0&&key.length<=120&&!key.includes('\0')}
const chunkKey=(key,start)=>key+'\0'+start;
function validateMeta(meta){
 if(meta===undefined)return {v:1,revision:0,active:'default',slots:[]};
 if(!meta||meta.v!==1||!Number.isSafeInteger(meta.revision)||meta.revision<0||!validKey(meta.active)||!Array.isArray(meta.slots)||meta.slots.length>MAX_SLOTS||meta.slots.some(x=>!x||!validKey(x.key)||typeof x.generated!=='boolean'||typeof x.edition!=='string'||!Number.isSafeInteger(x.events)||x.events<0)||new Set(meta.slots.map(x=>x.key)).size!==meta.slots.length||!meta.slots.some(x=>x.key===meta.active))throw Error('保存台帳不正');
 return meta
}
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const edition=s=>JSON.stringify([s.world,s.manifests,s.origins]);
function sameEvent(a,b){
 if(a===b)return true;if(!Array.isArray(a)||!Array.isArray(b)||a.length!==b.length)return equal(a,b);
 for(let i=0;i<a.length;i++){if(a[i]===b[i])continue;if(typeof a[i]==='object'&&typeof b[i]==='object'&&equal(a[i],b[i]))continue;return false}return true
}
function validateDelta(key,s,models){
 if(!validKey(key)||!s||typeof s!=='object'||!Number.isSafeInteger(s.eventCount)||!Number.isSafeInteger(s.from)||s.from<0||s.from>s.eventCount||!Array.isArray(s.history)||s.history.length!==s.eventCount-s.from||key==='default'&&models)throw Error('探索保存不正')
}
export async function openStore(idb=globalThis.indexedDB){
 if(!idb)throw Error('この環境は IndexedDB 非対応です');
 const opening=idb.open(KEY,1);opening.onupgradeneeded=()=>{const db=opening.result;for(const n of SCHEMA)if(!db.objectStoreNames.contains(n))db.createObjectStore(n)};
 const db=await request(opening);db.onversionchange=()=>db.close();
 async function read(key){
  const tx=transaction(db),done=complete(tx);done.catch(()=>{});const meta=validateMeta(await request(tx.objectStore('meta').get('bank'))),id=key??meta.active,entry=meta.slots.find(s=>s.key===id);
  if(!entry){await done;return {meta,entry:null}}
  const log=tx.objectStore('history'),chunks=[];const available=await request(log.count());if(Math.ceil(entry.events/CHUNK)>available)throw Error('保存履歴の件数不一致');
  for(let i=0;i<entry.events;i+=CHUNK)chunks.push(request(log.get(chunkKey(id,i))));
  const [recorded,models,historyChunks]=await Promise.all([request(tx.objectStore('saves').get(id)),request(tx.objectStore('models').get(id)),Promise.all(chunks)]);await done;
  if(!recorded||typeof recorded!=='object'||entry.generated!==!!models||entry.edition!==edition(recorded)||entry.events!==recorded.eventCount||historyChunks.some((c,i)=>!Array.isArray(c)||c.length!==Math.min(CHUNK,entry.events-i*CHUNK)))throw Error('探索保存と盤面・履歴資料が不一致');
  return {meta,entry:{key:id,save:{...recorded,history:historyChunks.flat()},models}}
 }
 let loaded=await read(),bank=loaded.meta,active=loaded.entry;
 const knownModels=new Map(active?.models?[[active.key,active.models]]:[]),knownSaves=new Map(active?[[active.key,active.save]]:[]);
 async function saveDelta(key,delta,models){
  validateDelta(key,delta,models);const tx=transaction(db,'readwrite'),done=complete(tx);done.catch(()=>{});
  let next,save;
  try{
   const metaStore=tx.objectStore('meta'),saves=tx.objectStore('saves'),modelStore=tx.objectStore('models'),log=tx.objectStore('history');
   const old=validateMeta(await request(metaStore.get('bank')));
   if(old.revision!==bank.revision)throw Error('他のタブとの保存競合');
   const exists=old.slots.find(x=>x.key===key),generated=!!models,prior=knownSaves.get(key),used=exists?.events??0;
   if(exists&&(!prior||prior.eventCount!==used||exists.generated!==generated))throw Error('既存の探索を再取得してください');
   if(delta.from>used||delta.eventCount<used)throw Error('探索履歴の欠落・進捗逆行を拒否します');
   const fingerprint=edition(delta);
   if(exists&&(exists.edition!==fingerprint||generated&&knownModels.get(key)!==models))throw Error('既存の探索盤面を上書き・差し替えできません');
   for(let i=delta.from;i<used;i++)if(!sameEvent(prior.history[i],delta.history[i-delta.from]))throw Error('既存履歴の改変を拒否します');
   const tail=delta.history.slice(used-delta.from),history=tail.length?[...(prior?.history??[]),...tail]:(prior?.history??[]);
   const {history:_diff,from:_from,...body}=delta;save={...body,history};
   const item={key,generated,edition:fingerprint,events:body.eventCount};next={v:1,revision:old.revision+1,active:key,slots:exists?old.slots.map(x=>x.key===key?item:x):[...old.slots,item]};
   validateMeta(next);
   if(!exists&&generated){await request(modelStore.put(models,key));const stored=await request(modelStore.get(key));if(!equal(stored,models))throw Error('生成盤面の再読が一致しない')}
   // Only affected history chunks; all complete earlier chunks remain untouched.
   const changed=[];if(tail.length){
    for(let start=Math.floor(used/CHUNK)*CHUNK;start<body.eventCount;start+=CHUNK){const id=chunkKey(key,start),part=history.slice(start,start+CHUNK);changed.push([id,part]);}
   }
   await Promise.all([request(saves.put(body,key)),request(metaStore.put(next,'bank')),...changed.map(([id,c])=>request(log.put(c,id)))]);
   const [c,m,...parts]=await Promise.all([request(saves.get(key)),request(metaStore.get('bank')),...changed.map(([id])=>request(log.get(id)))]);
   if(!equal(c,body)||!equal(m,next)||parts.some((p,i)=>!equal(p,changed[i][1])))throw Error('保存後の再読が一致しない');
  }catch(e){try{tx.abort()}catch{}try{await done}catch{}throw e}
  await done;bank=next;active={key,save,models};knownModels.clear();knownSaves.clear();if(models)knownModels.set(key,models);knownSaves.set(key,save);return true
 }
 return {
  get state(){return bank},get active(){return active},
  async get(key){const found=await read(key);if(found.meta.revision!==bank.revision)throw Error('他のタブとの保存競合');if(found.entry){knownSaves.set(key,found.entry.save);if(found.entry.models)knownModels.set(key,found.entry.models)}return found.entry},
  saveDelta,
  save(key,save,models){return saveDelta(key,{...save,from:0},models)},
  close(){db.close()}
 }
}
