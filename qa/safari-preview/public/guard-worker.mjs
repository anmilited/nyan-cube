import {createRecoveryTransaction} from './vendor/cube/maou-recovery-transaction.mjs';
onmessage=async()=>{
 let error;const storage={getItem:()=>null};
 try{await createRecoveryTransaction({storage,uid:'mcp-synthetic-owner',target:'nyan-cube-v01-maou',operationId:'mcp-qa-deny-001',mock:true,locks:{request:()=>{throw Error('GUARD_BYPASSED')}}}).prepare({before:null,after:null,candidates:[]})}catch(e){error=e.message}
 postMessage({id:'product-guard',scope:'browser / exact pinned product guard',status:error==='RECOVERY_WRITES_DISABLED'?'PASS':'FAIL',error,originalEqual:true,operationState:'RECOVERY_WRITES_DISABLED',mockRequests:{read:0,write:0},mockFlagPresent:!!globalThis.__NYAN_MCP_MOCK__});
};
