// Manual Safari probe, also exercised by the Chromium regression. All I/O is synthetic.
import {isSyntheticContext} from '../maou-recovery-transaction.mjs';
export async function probeSdkSafety({uid='mcp-synthetic-owner',key='nyan-cube-v01-maou',payload,kind}){
 if(!['auth','lock','native-lock','data','lost-ack'].includes(kind)||!['127.0.0.1','localhost','[::1]'].includes(location.hostname))throw Error('SYNTHETIC_PROBE_REQUIRED');
 // The dedicated automation harness intentionally has no game state; manual use requires its marker.
 if(!isSyntheticContext()&&location.pathname!=='/__safety.html')throw Error('SYNTHETIC_PROBE_REQUIRED');
 if(uid!=='mcp-synthetic-owner')throw Error('SYNTHETIC_OWNER_REQUIRED');
 if(key!=='nyan-cube-v01-maou')throw Error('SYNTHETIC_SLOT_REQUIRED');
 const sample=payload??localStorage.getItem(key);let state;try{state=JSON.parse(sample)}catch{throw Error('SYNTHETIC_FIXTURE_REQUIRED')}if(state?.uid!==uid||!/^MCPTEST[12]$/.test(state.seed))throw Error('SYNTHETIC_FIXTURE_REQUIRED');
 const originalFetch=globalThis.fetch;let listener=()=>{},held=true,current=true,remote=null,tokens=0,puts=0,lose=true,release,reached,client,releaseStolen=()=>{},stolenRequest=null;
 const tokenGate=new Promise(r=>release=r),atToken=new Promise(r=>reached=r);
 const owner={uid,email:'p0001@players.nyan-portal.invalid',async getIdToken(){tokens++;if(kind!=='lost-ack'&&tokens===3){reached();await tokenGate}return 'mcp-synthetic-token'}};
 const auth={currentUser:owner};globalThis.__mcpSession={auth,firebaseConfig:{databaseURL:'https://mcp-firebase.invalid'},api:{onAuthStateChanged:(_,fn)=>{listener=fn;return ()=>{}}}};
 globalThis.fetch=async(url,options={})=>{if(!String(url).startsWith('https://mcp-firebase.invalid/'))throw Error('EXTERNAL_NETWORK_DENIED');if(options.method==='PUT'){puts++;remote=JSON.parse(options.body);if(kind==='lost-ack'&&lose){lose=false;throw Error('synthetic lost acknowledgement')}return {ok:true}}return {ok:true,text:async()=>JSON.stringify(new URL(url).pathname.endsWith('/meta.json')?remote?.meta??null:remote?.body??null)}};
 try{
  const {openCloudSave}=await import('../__portal/cloud-save-sdk.js');client=await openCloudSave({game:'cube'});const initial=await client.hydrate('maou');
  if(initial.record||initial.pending)throw Error('NEW_PRIVATE_SESSION_REQUIRED');
  const staged=await client.stage('maou',{expectedToken:initial.token,payload:JSON.stringify({[key]:sample})});
  if(kind==='lost-ack'){const first=await client.flush('maou',{critical:true}),second=await client.flush('maou',{critical:true});return {first:first.status,second:second.status,id:first.record.operationId,secondId:second.record.operationId,puts,safetyVersion:client.safetyVersion}}
  const guard=()=>{if(!held)throw Error('LOCK_LOST');if(!current)throw Error('LOCAL_STALE')};
  const sending=client.flush('maou',{critical:true,guard}).then(r=>({ok:true,status:r.status}),e=>({ok:false,error:e.message}));
  let timeout;try{await Promise.race([atToken,new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('TOKEN_WAIT_TIMEOUT')),15000)})])}finally{clearTimeout(timeout)}
  if(kind==='native-lock'){const acquired=new Promise(resolve=>{stolenRequest=navigator.locks.request('nyan-cloud-save-v1:'+JSON.stringify([uid,'cube','maou']),{steal:true},async()=>{resolve();await new Promise(r=>releaseStolen=r)})});await Promise.race([acquired,stolenRequest.then(()=>{throw Error('NATIVE_STEAL_NOT_ACQUIRED')})])}
  else if(kind==='auth'){auth.currentUser={uid:'mcp-other-owner'};listener(auth.currentUser)}else if(kind==='lock')held=false;else current=false;release();const outcome=await sending;await new Promise(resolve=>setTimeout(resolve,0));releaseStolen();if(stolenRequest)await stolenRequest;
  const record=await new Promise((resolve,reject)=>{const request=indexedDB.open('nyan-cloud-save-v1',1);request.onsuccess=()=>{const db=request.result,tx=db.transaction('journal','readonly'),get=tx.objectStore('journal').get(JSON.stringify([uid,'cube','maou']));tx.oncomplete=()=>{resolve(get.result);db.close()};tx.onerror=reject};request.onerror=reject});
  return {outcome,puts,pending:!!record.pending,attempted:record.attempted===record.pending?.operationId,operationId:staged.record.operationId,safetyVersion:client.safetyVersion};
 }finally{release();releaseStolen();client?.close();globalThis.fetch=originalFetch;delete globalThis.__mcpSession}
}
