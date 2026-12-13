// QA-only host: exact pinned product modules, memory-only capabilities, no network.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createMaouValidator} from '../vendor/cube/maou-save-validation.mjs';
import {createClearVault,semantic} from '../vendor/cube/maou-clear-vault.mjs';
import {createRecoveryTransaction} from '../vendor/cube/maou-recovery-transaction.mjs';
import {createRecoveryCoordinator,createSyntheticRecoveryCloud} from '../vendor/cube/maou-recovery-coordinator.mjs';
import {maouScopedKey} from '../vendor/cube/maou-reconcile.mjs';
import {packLocalEnvelope} from '../vendor/cube/cloud-advanced-preview.mjs';
const fixture=JSON.parse(readFileSync(new URL('./fixture.json',import.meta.url)));
const uid='mcp-synthetic-owner',key='nyan-cube-v01-maou',raw=JSON.stringify(fixture.clear),mid=JSON.stringify(fixture.mid);
const validator=createMaouValidator({uid});
let ready;
class Memory {
 map=new Map(); writes=[];
 get length(){return this.map.size} key(i){return [...this.map.keys()][i]??null}
 getItem(k){return this.map.get(k)??null} setItem(k,v){this.map.set(k,String(v));this.writes.push(k)} removeItem(k){this.map.delete(k)}
}
const locks={request:async(name,options,fn)=>fn({name})};
const vault=s=>createClearVault({storage:s,uid,validate:validator.validate});
const seal=x=>{let h=2166136261;for(const c of semantic({...x,checksum:undefined}))h=Math.imul(h^c.charCodeAt(0),16777619);return {...x,checksum:(h>>>0).toString(16)}};
export const serverCases=['delete-new','delete-PREPARED','delete-ARCHIVED','delete-APPLIED','delete-VERIFIED','rollback-created',...['journal:PREPARED','journal:ARCHIVED','legacy:write','journal:LEGACY_APPLIED','scoped:write','journal:SCOPED_APPLIED','cloud:write','journal:CLOUD_APPLIED','journal:VERIFIED'].map(x=>'interrupt/'+x)];
export async function runServerCase(id){
 if(!serverCases.includes(id))throw Error('QA_CASE_NOT_ALLOWED');
 ready??=validator.prepare(fixture.clear);await ready;
 const evidence={id,scope:'fixed-product / isolated Node / memory only',status:'PASS',originalEqual:false,mockRequests:{read:0,write:0},operationState:null,events:[]};
 const s=new Memory();s.setItem(key,raw);
 const tx=()=>createRecoveryTransaction({storage:s,uid,target:key,operationId:'mcp-qa-single-001',validator,vault:vault(s),locks,mock:true});
 if(id.startsWith('delete-')){
  const t=tx();let rejected;
  if(id==='delete-new'){
   const writes=s.writes.length;try{await t.prepare({before:raw,after:null,candidates:[{raw}]})}catch(e){rejected=e.message}assert.equal(s.writes.length,writes);
  }else{
   const journal=JSON.stringify(seal({version:2,uid,target:key,operationId:'mcp-qa-single-001',before:raw,after:null,candidates:[{raw}],token:null,revision:null,stage:id.slice(7)}));s.setItem(t.key,journal);
   try{await t.resume()}catch(e){rejected=e.message}assert.equal(s.getItem(t.key),journal);
  }
  assert.equal(rejected,'DELETE_NOT_ALLOWED');assert.equal(s.getItem(key),raw);Object.assign(evidence,{originalEqual:true,operationState:'DELETE_NOT_ALLOWED',events:[rejected]});
 }else if(id==='rollback-created'){
  s.removeItem(key);const t=tx();await t.prepare({before:null,after:JSON.stringify(fixture.fresh),candidates:[]});await t.resume();await t.rollback();assert.equal(s.getItem(key),null);assert.equal(t.read().stage,'ROLLED_BACK');Object.assign(evidence,{originalEqual:true,operationState:'ROLLED_BACK',events:['separate rollback; removal of newly created target only']});
 }else{
  s.setItem(key,mid);s.setItem(maouScopedKey(uid),packLocalEnvelope({data:{[key]:mid},dirty:true,token:'[1,"mcp-qa-before",null]',stamp:'mcp-qa-before',barriers:[]}));
  const harness={uid,remote:{status:'checked',pending:false,record:{revision:1,schemaVersion:1,operationId:'mcp-qa-before',status:'active',payload:JSON.stringify({[key]:raw})}}};
  let storage=s;
  const counts=evidence.mockRequests;
  const cloud=()=>{const c=createSyntheticRecoveryCloud({storage,harness});return {...c,read:async()=>{counts.read++;return c.read()},compareAndSwap:async x=>{const result=await c.compareAndSwap(x);counts.write++;return result}}};
  const op=(boundary=()=>{})=>createRecoveryCoordinator({storage,uid,operationId:'mcp-qa-operation-001',validator,vault:vault(storage),locks,cloud:cloud(),mock:true,boundary});
  const at=id.slice(10),t=op(b=>{evidence.events.push(b);if(b===at)throw Error('QA_FORCED_TERMINATION')});
  const prior=Object.fromEntries([key,maouScopedKey(uid)].map(k=>[k,storage.writes.filter(x=>x===k).length]));
  let interrupted=false;try{await t.prepareReconcile({clearRaw:raw,candidates:[{source:'QA fixture',raw}]});await t.resume()}catch(e){assert.equal(e.message,'QA_FORCED_TERMINATION');interrupted=true}assert.equal(interrupted,true);
  // Serialize everything, discard all adapter/lock instances, then construct a restart.
  const snapshot=JSON.stringify([...storage.map]),writes=[...storage.writes];storage=new Memory();storage.map=new Map(JSON.parse(snapshot));storage.writes=writes;
  const restart=op();const stage=restart.read().stage;evidence.events.push('restart:'+stage);
  if(stage!=='VERIFIED')assert.equal(await restart.canStartNew(),false);
  // Try a child operation before every non-final boundary, including locals already equal.
  if(stage!=='VERIFIED'){
   const child=createRecoveryCoordinator({storage,uid,operationId:'mcp-qa-child-operation',validator,vault:vault(storage),locks,cloud:cloud(),mock:true});
   await assert.rejects(child.prepareNew({clearRaw:raw,nextRaw:JSON.stringify({...fixture.fresh,resultId:'mcp-qa-fresh-001'}),parent:'mcp-qa-operation-001'}),/RECOVERY_INCOMPLETE/);
  }
  await restart.resume();await restart.resume();assert.equal(await restart.canStartNew(),true);assert.equal(restart.read().stage,'VERIFIED');
  assert.equal(counts.write,1);assert.equal(storage.getItem(key),raw);
  const perRegionWrites={legacy:storage.writes.filter(x=>x===key).length-prior[key],scoped:storage.writes.filter(x=>x===maouScopedKey(uid)).length-prior[maouScopedKey(uid)],cloud:counts.write};assert.deepEqual(perRegionWrites,{legacy:1,scoped:1,cloud:1});evidence.perRegionWrites=perRegionWrites;
  assert.equal(storage.getItem('nyan-cube-clear-v1:uid:'+uid+':'+fixture.clear.resultId),raw);assert.equal(vault(storage).list().length,1);
  Object.assign(evidence,{originalEqual:true,operationState:restart.read().stage,operationId:restart.read().operationId,historyCount:1,newChallengeAllowed:true});
 }
 return evidence;
}
