// QA-only realm capabilities. No product source imports or guard modifications.
(()=>{
 const PREFIX='mcp-product-qa:v1:',HEAD=PREFIX+'head',GEN=PREFIX+'generation:',AUDIT=PREFIX+'audit';
 const nativeStorage=window.localStorage,nativeFetch=window.fetch.bind(window),nativeIDB=window.indexedDB,nativeLocks=navigator.locks;
 let closed=false,closing=false;const leases=new Set(),subscribers=new Set(),pagehide=new Set();
 const assertOpen=()=>{if(closed)throw Error('QA_REALM_CLOSED')};
 const codec=globalThis.__PRODUCT_QA_CODEC__;if(!codec)throw Error('QA_CODEC_REQUIRED');const PACK='~MCP-QA-LZUTF16-1~',decoded=new Map();
 const encode=value=>{if(value.startsWith(PACK))return PACK+codec.pack({raw:value});if(value.length<32768)return value;const packed=codec.pack({raw:value});return packed.length<value.length*.9?PACK+packed:value};
 const decode=(physical,value)=>{if(value===null)return null;const prior=decoded.get(physical);if(prior?.encoded===value)return prior.raw;const raw=value.startsWith(PACK)?codec.unpack(value.slice(PACK.length)).raw:value;if(typeof raw!=='string')throw Error('QA_VALUE_FORMAT');decoded.set(physical,{encoded:value,raw});return raw};
 const nativeKeys=()=>Array.from({length:nativeStorage.length},(_,i)=>nativeStorage.key(i)).filter(Boolean);
 const head=()=>{const raw=nativeStorage.getItem(HEAD);return raw===null?null:{...JSON.parse(raw),raw}};
 const prefix=h=>GEN+h.id+':',slot=(h,k)=>prefix(h)+encodeURIComponent(k);
 function keys(){for(let i=0;i<3;i++){const h=head();if(!h)return [];const p=prefix(h),out=nativeKeys().filter(k=>k.startsWith(p)).map(k=>decodeURIComponent(k.slice(p.length))).sort();if(nativeStorage.getItem(HEAD)===h.raw)return out}throw Error('QA_STATE_CHANGED')}
 function read(k){for(let i=0;i<3;i++){const h=head();if(!h)return null;const physical=slot(h,k),value=nativeStorage.getItem(physical);if(nativeStorage.getItem(HEAD)===h.raw)return decode(physical,value)}throw Error('QA_STATE_CHANGED')}
 function get(selected=null){for(let i=0;i<3;i++){const h=head();if(!h)return {schema:1,revision:0,data:{}};const data=Object.fromEntries((selected??keys()).map(k=>{const physical=slot(h,k);return [k,decode(physical,nativeStorage.getItem(physical))]}).filter(([,v])=>v!==null));if(nativeStorage.getItem(HEAD)===h.raw)return {schema:1,revision:h.revision,data}}throw Error('QA_STATE_CHANGED')}
 const raw=()=>head()===null?null:JSON.stringify(get());
 function replace(expected,next){
  assertOpen();
  if(next.schema!==1||!next.data||Object.values(next.data).some(v=>typeof v!=='string'))throw Error('QA_STATE_SHAPE');
  if(raw()!==expected)throw Error('QA_STATE_CHANGED');const before=head(),h={id:crypto.randomUUID(),revision:(before?.revision??0)+1,checkpoint:next.checkpoint??null},prepared=[];
  // Immutable staging generation; one small durable pointer activates all keys.
  try{for(const [k,v]of Object.entries(next.data)){const physical=slot(h,k),stored=encode(v);nativeStorage.setItem(physical,stored);prepared.push(physical);if(nativeStorage.getItem(physical)!==stored)throw Error('QA_WRITE_UNCONFIRMED')}
   if(raw()!==expected)throw Error('QA_STATE_CHANGED');const pointer=JSON.stringify(h);nativeStorage.setItem(HEAD,pointer);if(nativeStorage.getItem(HEAD)!==pointer)throw Error('QA_HEAD_UNCONFIRMED');
  }catch(e){if(head()?.id!==h.id)for(const k of prepared)nativeStorage.removeItem(k);throw e}
  for(const k of nativeKeys())if(k.startsWith(GEN)&&!k.startsWith(prefix(h)))nativeStorage.removeItem(k);
  decoded.clear();
 }
 const log=(kind,detail={})=>{if(closed)return;const rows=JSON.parse(nativeStorage.getItem(AUDIT)||'[]');rows.push({at:new Date().toISOString(),kind,...detail});nativeStorage.setItem(AUDIT,JSON.stringify(rows.slice(-1500)))};
 const storage={get length(){return keys().length},key:i=>keys()[i]??null,getItem:read,setItem:(k,v)=>{assertOpen();const h=head();if(!h)throw Error('QA_INITIALIZE_IN_HOST');const physical=slot(h,k);nativeStorage.setItem(physical,encode(String(v)));decoded.delete(physical);if(nativeStorage.getItem(HEAD)!==h.raw)throw Error('QA_STATE_CHANGED')},removeItem:k=>{assertOpen();const h=head();if(!h)return;const physical=slot(h,k);nativeStorage.removeItem(physical);decoded.delete(physical);if(nativeStorage.getItem(HEAD)!==h.raw)throw Error('QA_STATE_CHANGED')}};
 Object.defineProperty(window,'localStorage',{value:storage});
 const dbName=PREFIX+'sdk:nyan-cloud-save-v1';
 Object.defineProperty(window,'indexedDB',{value:{open:(name,version)=>{assertOpen();if(name!=='nyan-cloud-save-v1')throw Error('QA_DB_NOT_ALLOWED');return nativeIDB.open(dbName,version)}}});
 if(nativeLocks)Object.defineProperty(navigator,'locks',{value:{request:(name,...args)=>{assertOpen();const fn=args.pop();return nativeLocks.request(PREFIX+'lock:'+name,...args,async lock=>{assertOpen();let release;const stopped=new Promise((_,reject)=>release=()=>reject(Error('QA_REALM_CLOSED')));leases.add(release);try{return await Promise.race([Promise.resolve().then(()=>{assertOpen();return fn(lock)}),stopped])}finally{leases.delete(release)}})},query:()=>nativeLocks.query()}});
 const deny=(kind,url)=>{log('blocked-'+kind,{url:String(url)});throw Error('QA_EXTERNAL_SERVICE_DENIED')};
 const UID='mcp-synthetic-owner',LEGACY='nyan-cube-v01-maou';
 window.fetch=async(input,options={})=>{
  assertOpen();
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
 window.addEventListener('storage',e=>{const h=head();if(e.key===HEAD){decoded.clear();window.dispatchEvent(new StorageEvent('storage',{key:'nyan-cube-v01-maou',newValue:read('nyan-cube-v01-maou')}));return}if(h&&e.key?.startsWith(prefix(h)))window.dispatchEvent(new StorageEvent('storage',{key:decodeURIComponent(e.key.slice(prefix(h).length)),oldValue:decode(e.key,e.oldValue),newValue:decode(e.key,e.newValue)}))});
 const owner={uid:UID,getIdToken:async()=>'qa-fictional-token'};
 const session={auth:{currentUser:owner},firebaseConfig:{databaseURL:'https://mcp-product-cloud.invalid'},api:{onAuthStateChanged:(_,fn)=>{assertOpen();subscribers.add(fn);fn(owner);return ()=>subscribers.delete(fn)}}};
 const nativeAdd=window.addEventListener.bind(window),nativeRemove=window.removeEventListener?.bind(window);
 window.addEventListener=(type,fn,options)=>{if(type==='pagehide'){pagehide.add(fn);return}return nativeAdd(type,fn,options)};
 window.removeEventListener=(type,fn,options)=>{if(type==='pagehide'){pagehide.delete(fn);return}return nativeRemove?.(type,fn,options)};
 function shutdown(event){if(closed||closing)return;console.info('[MCP-QA] shutdown:'+location.pathname+':'+(event?.type??'explicit'));closing=true;
  // Finish the product's own synchronous pagehide saves first. Then revoke
  // this realm's capabilities before releasing ONLY its own QA lock leases.
  for(const fn of pagehide){try{typeof fn==='function'?fn.call(window,event??new Event('pagehide')):fn.handleEvent(event??new Event('pagehide'))}catch(e){log('qa-close-callback-error',{error:e.message})}}
  closed=true;session.auth.currentUser=null;for(const fn of [...subscribers]){try{fn(null)}catch{}}for(const release of [...leases])release();closing=false;
 }
 const realmNonce=location.hash??'';const announce=()=>{if(window.parent&&window.parent!==window)window.parent.postMessage({channel:'mcp-product-qa-frame-v1',nonce:realmNonce,closed,productMockFlag:!!window.__NYAN_MCP_MOCK__},location.origin)};
 if(window.parent&&window.parent!==window){announce();document.addEventListener('DOMContentLoaded',announce);setInterval(announce,1000)}
 nativeAdd('pagehide',shutdown);nativeAdd('pageshow',e=>{if(e.persisted&&closed)location.reload()});
 window.__PRODUCT_QA__=Object.freeze({PREFIX,UID,LEGACY,storage,getState:()=>get(),selectState:names=>get(names),raw,checkpoint:()=>head()?.checkpoint??null,audit:()=>JSON.parse(nativeStorage.getItem(AUDIT)||'[]'),log,
  session,shutdown,isClosed:()=>closed,
  replace,
  resetDB:()=>{assertOpen();return new Promise((resolve,reject)=>{const r=nativeIDB.deleteDatabase(dbName);r.onsuccess=resolve;r.onerror=r.onblocked=()=>reject(Error('QA_DB_RESET_BLOCKED'))})},
  meta:()=>JSON.parse(nativeStorage.getItem(PREFIX+'meta')||'{}'),setMeta:value=>{assertOpen();nativeStorage.setItem(PREFIX+'meta',JSON.stringify(value))},
  reset:()=>{assertOpen();for(const k of nativeKeys())if(k.startsWith(PREFIX))nativeStorage.removeItem(k)},
  nativeKeys,nativeDBs:()=>nativeIDB.databases?.()??Promise.resolve([])
 });
})();
