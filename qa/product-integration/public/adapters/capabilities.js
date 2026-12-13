// QA-only realm capabilities. No product source imports or guard modifications.
(()=>{
 const PREFIX='mcp-product-qa:v1:',STATE=PREFIX+'state',AUDIT=PREFIX+'audit';
 const nativeStorage=window.localStorage,nativeFetch=window.fetch.bind(window),nativeIDB=window.indexedDB,nativeLocks=navigator.locks;
 let cachedRaw,cachedState;
 const blank=()=>({schema:1,revision:0,data:{}}),get=()=>{const raw=nativeStorage.getItem(STATE);if(raw!==cachedRaw||!cachedState){cachedState=raw===null?blank():JSON.parse(raw);cachedRaw=raw}return cachedState};
 const put=s=>{if(s.schema!==1||!s.data||typeof s.data!=='object')throw Error('QA_STATE_SHAPE');const raw=JSON.stringify(s);nativeStorage.setItem(STATE,raw);cachedState=JSON.parse(raw);cachedRaw=raw};
 const log=(kind,detail={})=>{const rows=JSON.parse(nativeStorage.getItem(AUDIT)||'[]');rows.push({at:new Date().toISOString(),kind,...detail});nativeStorage.setItem(AUDIT,JSON.stringify(rows.slice(-1500)))};
 const storage={get length(){return Object.keys(get().data).length},key:i=>Object.keys(get().data)[i]??null,getItem:k=>get().data[k]??null,setItem:(k,v)=>{const before=get(),s={...before,data:{...before.data,[k]:String(v)},revision:before.revision+1};put(s)},removeItem:k=>{const before=get(),s={...before,data:{...before.data},revision:before.revision+1};delete s.data[k];put(s)}};
 Object.defineProperty(window,'localStorage',{value:storage});
 const dbName=PREFIX+'sdk:nyan-cloud-save-v1';
 Object.defineProperty(window,'indexedDB',{value:{open:(name,version)=>{if(name!=='nyan-cloud-save-v1')throw Error('QA_DB_NOT_ALLOWED');return nativeIDB.open(dbName,version)}}});
 if(nativeLocks)Object.defineProperty(navigator,'locks',{value:{request:(name,...args)=>nativeLocks.request(PREFIX+'lock:'+name,...args),query:()=>nativeLocks.query()}});
 const deny=(kind,url)=>{log('blocked-'+kind,{url:String(url)});throw Error('QA_EXTERNAL_SERVICE_DENIED')};
 const UID='mcp-synthetic-owner',LEGACY='nyan-cube-v01-maou';
 window.fetch=async(input,options={})=>{
  const url=new URL(input,location.href),method=options.method??'GET';
  if(url.origin==='https://mcp-product-cloud.invalid'){
   const parts=url.pathname.split('/').filter(Boolean);if(parts[2]!==UID||parts[3]!=='cube')return deny('cloud-owner',url.origin+url.pathname);
   const slot=parts[4].replace(/\.json$/,''),part=parts[5]?.replace(/\.json$/,'');
   if(!['settings','records','tutorial','maou',...Array.from({length:10},(_,i)=>'practice-'+(i+1))].includes(slot))return deny('cloud-slot',slot);
   const key=slot==='maou'?'nyan-mcp-synthetic-remote-v1':'qa-cloud-slot:'+slot;let remote=JSON.parse(storage.getItem(key)||'null');
   if(method==='PUT'){
    const value=JSON.parse(options.body);if(!value.meta||!value.body||typeof value.body.payload!=='string')throw Error('QA_CLOUD_SHAPE');
    storage.setItem(key,JSON.stringify({status:'checked',pending:false,record:{...value.meta,payload:value.body.payload}}));log('mock-cloud-write',{slot,operationId:value.meta.operationId});return {ok:true,status:200};
   }
   if(method!=='GET')return deny('cloud-method',method);
   log('mock-cloud-read',{slot,part});const record=remote?.record??null;
   const value=record?part==='meta'?Object.fromEntries(Object.entries(record).filter(([k])=>k!=='payload')):record:null;
   return {ok:true,status:200,text:async()=>JSON.stringify(value)};
  }
  if(url.origin===location.origin&&((method==='GET'&&['/manifest.json','/fixture.json'].includes(url.pathname))||(method==='POST'&&url.pathname==='/api/operation'))){log('native-local-request',{origin:url.origin,path:url.pathname});return nativeFetch(url,{...options,redirect:'error'})}
  return deny('fetch',url.origin+url.pathname);
 };
 window.WebSocket=class{constructor(url){deny('websocket',url)}};window.EventSource=class{constructor(url){deny('eventsource',url)}};
 window.XMLHttpRequest=class{open(method,url){deny('xhr',url)}};
 try{Object.defineProperty(navigator,'sendBeacon',{value:url=>{deny('beacon',url)}})}catch{}
 document.addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(a&&new URL(a.href).origin!==location.origin){e.preventDefault();log('blocked-navigation',{url:new URL(a.href).origin})}},true);
 window.addEventListener('storage',e=>{if(e.key!==STATE)return;const a=JSON.parse(e.oldValue||'{"data":{}}').data,b=JSON.parse(e.newValue||'{"data":{}}').data;for(const k of new Set([...Object.keys(a),...Object.keys(b)]))if(a[k]!==b[k])window.dispatchEvent(new StorageEvent('storage',{key:k,oldValue:a[k]??null,newValue:b[k]??null}))});
 const owner={uid:UID,getIdToken:async()=>'qa-fictional-token'};
 window.__PRODUCT_QA__=Object.freeze({PREFIX,UID,LEGACY,storage,getState:()=>structuredClone(get()),raw:()=>nativeStorage.getItem(STATE),audit:()=>JSON.parse(nativeStorage.getItem(AUDIT)||'[]'),log,
  session:{auth:{currentUser:owner},firebaseConfig:{databaseURL:'https://mcp-product-cloud.invalid'},api:{onAuthStateChanged:(_,fn)=>{fn(owner);return ()=>{}}}},
  replace:(expected,next)=>{if(nativeStorage.getItem(STATE)!==expected)throw Error('QA_STATE_CHANGED');put({...next,revision:get().revision+1})},
  resetDB:()=>new Promise((resolve,reject)=>{const r=nativeIDB.deleteDatabase(dbName);r.onsuccess=resolve;r.onerror=r.onblocked=()=>reject(Error('QA_DB_RESET_BLOCKED'))}),
  meta:()=>JSON.parse(nativeStorage.getItem(PREFIX+'meta')||'{}'),setMeta:value=>nativeStorage.setItem(PREFIX+'meta',JSON.stringify(value)),
  reset:()=>{for(const k of Object.keys(nativeStorage))if(k.startsWith(PREFIX))nativeStorage.removeItem(k)},
  nativeKeys:()=>Object.keys(nativeStorage),nativeDBs:()=>nativeIDB.databases?.()??Promise.resolve([])
 });
})();
