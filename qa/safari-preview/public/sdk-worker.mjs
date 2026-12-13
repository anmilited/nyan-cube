// QA capability boundary. Product SDK bytes are unchanged; real native IDB/locks
// receive only QA-prefixed names. Fetch is an in-memory mock, never native fetch.
const PREFIX='mcp-safari-qa:v1:';
onmessage=async({data:{id,run,payload}})=>{
 const counts={read:0,write:0,blockedExternal:0},physical={databases:[],locks:[]};
 let client,release=()=>{},releaseStolen=()=>{},stolenRequest;
 const nativeIDB=globalThis.indexedDB,nativeLocks=navigator.locks;
 const dbName=PREFIX+run+':'+id;
 const result={id,scope:'Safari/browser native IndexedDB + Web Locks / pinned SDK v2',status:'PASS',mockRequests:counts,physical,originalEqual:false};
 const assert=(ok,error)=>{if(!ok)throw Error(error)};
 try{
  if(!isSecureContext||!nativeIDB||!nativeLocks?.request||!crypto.randomUUID){postMessage({...result,status:'UNVERIFIED',error:'SECURE_CONTEXT_IDB_LOCKS_REQUIRED'});return}
  assert(/^[a-f0-9-]{36}$/.test(run),'QA_RUN_ID');
  assert(payload.uid==='mcp-synthetic-owner'&&payload.seed==='MCPTEST1','QA_FIXTURE_REQUIRED');
  const memory=new Map();
  Object.defineProperty(globalThis,'localStorage',{value:{getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,String(v)),removeItem:k=>memory.delete(k)}});
  Object.defineProperty(globalThis,'indexedDB',{value:{open:(name,version)=>{assert(name==='nyan-cloud-save-v1','QA_DATABASE_NOT_ALLOWED');physical.databases.push(dbName);return nativeIDB.open(dbName,version)}}});
  const lockName=name=>PREFIX+run+':'+id+':'+name;
  Object.defineProperty(navigator,'locks',{value:{request:(name,...args)=>{physical.locks.push(lockName(name));return nativeLocks.request(lockName(name),...args)}}});
  let listener=()=>{},held=true,activeRaw=JSON.stringify(payload),remote=null,tokens=0,lose=true,atToken;
  const reached=new Promise(r=>atToken=r),tokenGate=new Promise(r=>release=r);
  const kind=id.slice(4),guardKinds=['auth','lock','native-lock','data'];
  const owner={uid:'mcp-synthetic-owner',async getIdToken(){tokens++;if(guardKinds.includes(kind)&&tokens===3){atToken();await tokenGate}return 'qa-fictional-token'}};
  const auth={currentUser:owner};globalThis.__qaSession={auth,firebaseConfig:{databaseURL:'https://mcp-safari-qa.invalid'},api:{onAuthStateChanged:(_,fn)=>{listener=fn;return ()=>{}}}};
  globalThis.fetch=async(url,options={})=>{
   const u=new URL(url);if(u.origin!=='https://mcp-safari-qa.invalid'){counts.blockedExternal++;throw Error('QA_EXTERNAL_NETWORK_DENIED')}
   if(options.method==='PUT'){
    counts.write++;remote=JSON.parse(options.body);if(kind==='lost-ack'&&lose){lose=false;throw Error('QA_LOST_ACK')}return {ok:true};
   }
   counts.read++;if(kind==='offline')throw Error('QA_OFFLINE');
   return {ok:true,text:async()=>JSON.stringify(u.pathname.endsWith('/meta.json')?remote?.meta??null:remote?.body??null)};
  };
  // Prove the mock's deny path; native networking is never called.
  try{await fetch('https://firebase.invalid/forbidden')}catch(e){assert(e.message==='QA_EXTERNAL_NETWORK_DENIED','QA_DENY_GUARD')}
  const {openCloudSave}=await import('./vendor/portal/cloud-save-sdk.js');
  // Offline is armed after hydration so an operation already exists before failure.
  const mockFetch=globalThis.fetch;
  if(kind==='offline')globalThis.fetch=async(url,opt)=>{if(opt?.method==='PUT')throw Error('QA_UNEXPECTED_PUT');counts.read++;return {ok:true,text:async()=>'null'}};
  client=await openCloudSave({game:'cube'});assert(client.safetyVersion===2,'SDK_V2_REQUIRED');
  const initial=await client.hydrate('maou');assert(!initial.record&&!initial.pending,'QA_FRESH_DATABASE_REQUIRED');
  const sample=JSON.stringify(payload),staged=await client.stage('maou',{expectedToken:initial.token,payload:JSON.stringify({'nyan-cube-v01-maou':sample})});
  const original=JSON.stringify(payload);let outcome;
  if(kind==='offline')globalThis.fetch=mockFetch;
  if(kind==='conflict')remote={meta:{revision:1,schemaVersion:1,operationId:'qa-foreign-operation-001',status:'active'},body:{revision:1,schemaVersion:1,operationId:'qa-foreign-operation-001',status:'active',payload:JSON.stringify({'nyan-cube-v01-maou':sample})}};
  if(guardKinds.includes(kind)){
   const guard=()=>{if(!held)throw Error('LOCK_LOST');if(activeRaw!==sample)throw Error('LOCAL_STALE')};
   const sending=client.flush('maou',{critical:true,guard}).then(r=>({ok:true,status:r.status}),e=>({ok:false,error:e.message,errorName:e.name}));
   let timer;try{await Promise.race([reached,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('QA_TOKEN_GATE_TIMEOUT')),12000)})])}finally{clearTimeout(timer)}
   if(kind==='native-lock'){
    const acquired=new Promise(resolve=>{stolenRequest=nativeLocks.request(lockName('nyan-cloud-save-v1:'+JSON.stringify([owner.uid,'cube','maou'])),{steal:true},async()=>{resolve();await new Promise(r=>releaseStolen=r)})});await Promise.race([acquired,stolenRequest.then(()=>{throw Error('QA_STEAL_NOT_ACQUIRED')})]);
   }else if(kind==='auth'){auth.currentUser={uid:'mcp-synthetic-other-owner'};listener(auth.currentUser)}else if(kind==='lock')held=false;else activeRaw=JSON.stringify({...payload,ms:payload.ms+1});
   release();outcome=await sending;await new Promise(r=>setTimeout(r,0));releaseStolen();if(stolenRequest)await stolenRequest;
   result.outcome=outcome;
   assert(outcome.ok===false,'UNSAFE_CONFIRMATION');assert(/AUTH_CHANGED|LOCK_LOST|LOCAL_STALE|[Ll]ock.*broken/.test(outcome.error)||kind==='native-lock'&&outcome.errorName==='AbortError','WRONG_SAFETY_ERROR');assert(counts.write===0,'UNSAFE_WRITE');
  }else{
   const first=await client.flush('maou',{critical:true});outcome={status:first.status};
   if(kind==='lost-ack'){
    const second=await client.flush('maou',{critical:true});assert(first.status==='synced'&&second.status==='unchanged','LOST_ACK_NOT_CONFIRMED');assert(first.record.operationId===second.record.operationId,'OPERATION_DUPLICATED');assert(counts.write===1,'DUPLICATE_WRITE');
   }else if(kind==='offline'){assert(first.status!=='synced'&&first.status!=='unchanged','OFFLINE_FALSE_CONFIRMATION');assert(counts.write===0,'OFFLINE_WRITE')}
   else if(kind==='conflict'){assert(first.status==='conflict','CONFLICT_FALSE_CONFIRMATION');assert(counts.write===0,'CONFLICT_OVERWRITTEN')}
   else throw Error('QA_CASE_NOT_ALLOWED');
  }
  client.close();client=null;
  const record=await new Promise((resolve,reject)=>{const req=nativeIDB.open(dbName,1);req.onsuccess=()=>{const db=req.result,tx=db.transaction('journal','readonly'),get=tx.objectStore('journal').get(JSON.stringify([owner.uid,'cube','maou']));tx.oncomplete=()=>{resolve(get.result);db.close()};tx.onerror=()=>{db.close();reject(Error('QA_JOURNAL_READ'))}};req.onerror=()=>reject(Error('QA_JOURNAL_OPEN'))});
  if(kind!=='lost-ack')assert(!!record.pending,'PENDING_LOST');else assert(!record.pending,'CONFIRMED_PENDING_REMAINS');
  assert((record.pending??record.base).payload===staged.record.payload,'STAGED_ORIGINAL_CHANGED');
  assert(JSON.stringify(payload)===original,'ORIGINAL_CHANGED');assert(physical.databases.every(x=>x.startsWith(PREFIX))&&physical.locks.every(x=>x.startsWith(PREFIX)),'PHYSICAL_NAMESPACE_LEAK');
  Object.assign(result,{operationState:record.pending?'PENDING':'CONFIRMED',operationId:staged.record.operationId,pending:!!record.pending,safetyVersion:2,originalEqual:true,outcome});
 }catch(e){result.status='FAIL';result.error=e.message}
 finally{
  release();releaseStolen();client?.close();if(stolenRequest)await stolenRequest.catch(()=>{});
  await new Promise(resolve=>{const req=nativeIDB.deleteDatabase(dbName);req.onsuccess=req.onerror=req.onblocked=resolve});
 }
 postMessage(result);
};
