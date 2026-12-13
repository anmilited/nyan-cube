// QA-only Node adapter. Public product recovery guard remains unchanged.
import {readFileSync} from 'node:fs';import {createMaouValidator} from '../vendor/cube/maou-save-validation.mjs';
import {createClearVault} from '../vendor/cube/maou-clear-vault.mjs';
import {createRecoveryCoordinator,createSyntheticRecoveryCloud} from '../vendor/cube/maou-recovery-coordinator.mjs';
import {maouScopedKey} from '../vendor/cube/maou-reconcile.mjs';
import {unpackLocalEnvelope} from '../vendor/cube/cloud-advanced-preview.mjs';
const fixture=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url))),uid='mcp-synthetic-owner',legacy='nyan-cube-v01-maou',cloudKey='nyan-mcp-synthetic-remote-v1';
const validator=createMaouValidator({uid});let ready;
export const actions=['plan','resume','interrupt-legacy','interrupt-scoped','interrupt-cloud','new-run'];
class Memory{constructor(data){this.data={...data};this.writes=[]}get length(){return Object.keys(this.data).length}key(i){return Object.keys(this.data)[i]??null}getItem(k){return this.data[k]??null}setItem(k,v){this.data[k]=String(v);this.writes.push(k)}removeItem(k){delete this.data[k]}}
function synthetic(value,depth=0){if(depth>16)throw Error('QA_DATA_DEPTH');if(typeof value==='string'&&value.startsWith('~NYAN-LZ1~'))return synthetic(unpackLocalEnvelope(value),depth+1);if(typeof value==='string'&&/^[{[]/.test(value)){let parsed;try{parsed=JSON.parse(value)}catch{return}synthetic(parsed,depth+1)}else if(value&&typeof value==='object')for(const [k,v]of Object.entries(value)){if(k==='uid'&&v!==null&&v!==uid)throw Error('QA_FICTIONAL_UID_REQUIRED');if(k==='seed'&&v!=='MCPTEST1')throw Error('QA_FIXTURE_SEED_REQUIRED');synthetic(v,depth+1)}}
export function validateInput(input){
 if(!input||Object.keys(input).some(k=>!['action','state','operationId'].includes(k))||!actions.includes(input.action)||!/^[A-Za-z0-9_-]{8,90}$/.test(input.operationId))throw Error('QA_REQUEST_SHAPE');
 const s=input.state;if(s?.schema!==1||!s.data||typeof s.data!=='object'||Array.isArray(s.data)||Object.keys(s.data).length>1500)throw Error('QA_STATE_SHAPE');
 const prefixes=['nyan-cube-v01-','nyan-advanced-v1:cube:'+uid+':','nyan-cube-clear-v1:uid:'+uid+':','nyan-cube-recovery-operation-v1:'+uid+':','nyan-cube-recovery-v1:'+uid+':','nyan-cube-maou-selection-v1:'+uid,'nyan-cube-maou-snapshot-v1:','nyan-cube-quarantine-v1:','nyan-cloud-usage-v1:'+uid+':','nyan-cloud-history-error-v1:','qa-cloud-slot:'];
 for(const [k,v]of Object.entries(s.data)){if((k!==cloudKey&&!prefixes.some(p=>k.startsWith(p)))||typeof v!=='string'||v.length>1500000)throw Error('QA_KEY_OR_VALUE');synthetic(v)}
}
export async function operate(input){
 validateInput(input);ready??=validator.prepare(fixture.clearWithPaw);await ready;
 const {action,operationId}=input,storage=new Memory(input.state.data),vault=createClearVault({storage,uid,validate:validator.validate});
 const harness={uid,remote:JSON.parse(storage.getItem(cloudKey)||'null')};if(!harness.remote)throw Error('QA_CLOUD_REQUIRED');
 const requests={read:0,write:0},base=createSyntheticRecoveryCloud({storage,harness}),cloud={...base,read:async()=>{requests.read++;return base.read()},compareAndSwap:async x=>{const r=await base.compareAndSwap(x);requests.write++;return r}},events=[];
 const op=id=>createRecoveryCoordinator({storage,uid,operationId:id,validator,vault,locks:{request:async(n,o,fn)=>fn({name:n})},cloud,mock:true,boundary:at=>{events.push(at);if(action==='interrupt-'+at.split(':')[0]&&at.endsWith(':write'))throw Error('QA_FORCED_TERMINATION')}});
 const original=JSON.stringify(fixture.clearWithPaw),current=[storage.getItem(legacy),unpackLocalEnvelope(storage.getItem(maouScopedKey(uid))||'{"data":{}}').data?.[legacy],harness.remote.record?JSON.parse(harness.remote.record.payload)[legacy]:null];
 for(const raw of current)if(raw!==null&&raw!==undefined)await validator.prepare(JSON.parse(raw));
 let t=op(operationId),interrupted=false;
 if(action==='plan'){
  if(!current.includes(original))throw Error('QA_CLEAR_FIXTURE_REQUIRED');await t.prepareReconcile({clearRaw:original,candidates:current.filter(Boolean).map(raw=>({source:'QA synthetic region',raw}))});
 }else if(action==='new-run'){
  const parent=storage.getItem('nyan-cube-recovery-operation-v1:'+uid+':'+operationId);if(!parent||JSON.parse(parent).stage!=='VERIFIED'||!await t.canStartNew())throw Error('RECOVERY_INCOMPLETE');
  const child=crypto.randomUUID(),next={...fixture.fresh,resultId:crypto.randomUUID()};t=op(child);await t.prepareNew({clearRaw:original,nextRaw:JSON.stringify(next),parent:operationId});await t.resume();
 }else{try{await t.resume()}catch(e){if(e.message!=='QA_FORCED_TERMINATION')throw e;interrupted=true}}
 const journal=t.read();let canStart=false;if(journal.kind==='reconcile')canStart=await t.canStartNew();
 const history=vault.list();if(history.length&&storage.getItem('nyan-cube-clear-v1:uid:'+uid+':'+fixture.clear.resultId)!==original)throw Error('QA_ORIGINAL_CHANGED');
 return {state:{schema:1,revision:input.state.revision,data:storage.data},operationId:journal.operationId,evidence:{action,status:interrupted?'INTERRUPTED':'PASS',scope:'fixed product coordinator / isolated Node / synthetic snapshot',operationState:journal.stage,operationId:journal.operationId,kind:journal.kind,canStartNew:canStart,originalEqual:history.length?storage.getItem('nyan-cube-clear-v1:uid:'+uid+':'+fixture.clear.resultId)===original:current.includes(original),historyCount:history.length,mockRequests:requests,events,regionWrites:{legacy:storage.writes.filter(k=>k===legacy).length,scoped:storage.writes.filter(k=>k===maouScopedKey(uid)).length,cloud:requests.write}}};
}
