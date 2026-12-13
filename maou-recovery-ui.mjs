import {createMaouValidator} from './maou-save-validation.mjs';
import {createClearVault,recoverClear} from './maou-clear-vault.mjs';
import {snapshotMaou,assertSnapshot,inspectMaou,MAOU_LOCK,maouScopedKey} from './maou-reconcile.mjs';
import {unpackLocalEnvelope,packLocalEnvelope} from './cloud-advanced-preview.mjs';
import {isSyntheticContext,createRecoveryTransaction} from './maou-recovery-transaction.mjs';
import {readRecoveryBackup,recoveryBackup,MAX_BACKUP} from './maou-recovery-backup.mjs';
import {freshMaou} from './maou.mjs?v=0.6.0';
import {migratePaw} from './miracle-paw.mjs?v=0.5.0';
import {createMaouProtection} from './maou-protection.mjs';
const $=id=>document.getElementById(id),mock=isSyntheticContext(),harness=mock?globalThis.__NYAN_MCP_MOCK__:null;
let player=null,uid=null,validator=null,vault=null,report=null,snapshot=null,working=false,imported=[],confirmedClear=null,canNew=false;
if(mock){const saved=localStorage.getItem('nyan-mcp-synthetic-remote-v1');if(saved)harness.remote=JSON.parse(saved)}
const assertMockOwner=()=>{if(!mock||harness.uid!==uid)throw Error('AUTH_CHANGED')};
const say=text=>$('status').textContent=text;
const card=(parent,text,warn=false)=>{const p=document.createElement('p');p.className='card'+(warn?' warning':'');p.textContent=text;parent.append(p)};
const mask=id=>typeof id==='string'?id.slice(0,3)+'…'+id.slice(-3):'不明';
const info=s=>'M'+(s.generator??1)+'-'+s.seed+' ／ '+(s.failed?'失敗記録':s.done?'完全クリア':'B'+(s.floor+1)+'F')+' ／ '+(s.pos?s.pos.filter(p=>p===null).length+'/'+s.pos.length+' 個 ／ ':'')+(s.moves??'不明')+' 手 ／ '+(s.ms??'不明')+' ms ／ 肉球 '+(s.miraclePaw?.remaining??'旧形式・記録なし')+' ／ 挑戦 '+mask(s.resultId);
async function withBusy(fn){if(working)return;working=true;for(const id of ['compare','preserve','reconcile','new-run'])$(id).disabled=true;try{await fn()}catch{say('確認できない項目があります。元の保存は保持しています。バックアップを書き出して確認してください。')}finally{working=false;$('compare').disabled=false;$('reconcile').disabled=!mock||!confirmedClear;$('new-run').disabled=!canNew;$('preserve').disabled=!mock||!report?.candidates?.some(c=>{try{return JSON.parse(c.raw)?.done}catch{return false}})}}
async function history(){const parent=$('history');parent.replaceChildren();const prefix='nyan-cube-clear-v1:'+(uid===null?'guest':'uid:'+encodeURIComponent(uid))+':';let count=0;
 for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!k?.startsWith(prefix))continue;count++;try{const raw=localStorage.getItem(k),s=JSON.parse(raw);await validator.prepare(s);vault.read(s.resultId);card(parent,info(s)+' ／ 完了日時：記録なし');const b=document.createElement('button');b.textContent='この履歴を書き出す';b.onclick=()=>download(recoveryBackup({uid,candidates:[{source:'history',raw}]}));parent.append(b)}catch{card(parent,'確認が必要な履歴があります。削除せず保持しています。',true)}}
 if(!count)card(parent,'保存された完全クリア履歴はまだありません。');
}
function download(text){const u=URL.createObjectURL(new Blob([text],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='nyan-maou-synthetic-or-local-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
async function compare(){
 snapshot=snapshotMaou({storage:localStorage,uid});const scoped=snapshot.scoped===null?{data:{},dirty:false}:unpackLocalEnvelope(snapshot.scoped);
 let remote={status:'unavailable',record:null};
 if(mock)remote=harness.remote??remote;
 else if(uid!==null){try{const sdk=await import('https://anmilited.github.io/nyan-portal/cloud-save-sdk.js'),client=await sdk.openCloudSave({game:'cube'});if(client?.uid===uid&&client.inspect)remote=await client.inspect('maou');client?.close()}catch{}}
 if(!mock&&uid!==null){const sdk=await import('https://anmilited.github.io/nyan-portal/portal-sdk.js'),p=await sdk.getPortalPlayer();if(p?.uid!==uid)throw Error('AUTH_CHANGED')}
 await inspectMaou({uid,storage:localStorage,local:scoped,remote,decode:JSON.parse,validate:validator.validate,prepare:validator.prepare,snapshot,preserve:false,onReport:r=>report=r});
 if(imported.length){for(const c of imported)if(c.raw!==null)await validator.prepare(JSON.parse(c.raw));report.candidates.push(...imported)}
 $('sources').replaceChildren();$('candidates').replaceChildren();
 for(const source of ['legacy','scoped','cloud']){const c=report.candidates.find(c=>c.source===source);try{card($('sources'),({legacy:'端末の旧保存',scoped:'このIDの端末保存',cloud:'確認済みクラウド'})[source]+'：'+(c?.raw?info(JSON.parse(c.raw)):'未確認・記録なし'))}catch{card($('sources'),source+'：形式を確認できません',true)}}
 const clears=report.candidates.filter(c=>{try{return c.raw!==null&&JSON.parse(c.raw).done&&validator.validate(JSON.parse(c.raw))}catch{return false}});
 for(const c of clears)card($('candidates'),info(JSON.parse(c.raw))+' ／ '+c.source);
 if(!clears.length)card($('candidates'),'完全クリアの候補は確認できていません。');
 const ids=new Set(report.candidates.filter(c=>c.raw).map(c=>{try{return JSON.parse(c.raw).resultId}catch{return null}}));
 say((ids.size>1?'異なる挑戦が含まれています。自動で選びません。 ':'')+(report.status==='checked'?'比較しました。現行保存は変更していません。':'保存を保護して停止しています。同期状態や候補の違いを確認してください。'));
 confirmedClear=mock&&remote.status==='checked'&&!remote.pending&&clears.length&&ids.size===1?clears[0]:null;
 canNew=!!(confirmedClear&&report.status==='checked'&&vault.read(JSON.parse(confirmedClear.raw).resultId));$('reconcile').disabled=!confirmedClear;await history();await interrupted();
}
async function interrupted(){
 $('operations').replaceChildren();$('interrupted').hidden=true;
 const prefix='nyan-cube-recovery-v1:'+encodeURIComponent(uid)+':';
 for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!k?.startsWith(prefix))continue;
  try{const x=JSON.parse(localStorage.getItem(k));if(['VERIFIED','ROLLED_BACK'].includes(x.stage))continue;$('interrupted').hidden=false;card($('operations'),'途中の操作があります。元の保存と履歴を照合して再確認します。');
   if(mock){const b=document.createElement('button');b.textContent='途中の保全を再確認（模擬）';b.onclick=()=>withBusy(async()=>{assertMockOwner();const tx=createRecoveryTransaction({storage:localStorage,uid,target:x.target,operationId:x.operationId,validator,vault,locks:navigator.locks,mock:true,assertOwner:assertMockOwner,...(x.target===maouScopedKey(uid)?{decodeActive:r=>JSON.parse(unpackLocalEnvelope(r).data['nyan-cube-v01-maou'])}:{})});await tx.resume();await compare()});$('operations').append(b)}
  }catch{$('interrupted').hidden=false;card($('operations'),'操作記録を確認できません。削除せず保持しています。',true)}
 }
}
$('compare').onclick=()=>withBusy(compare);
$('preserve').onclick=()=>withBusy(async()=>{
 if(!mock||!snapshot||!report)throw Error('RECOVERY_WRITES_DISABLED');
 await navigator.locks.request(MAOU_LOCK,{ifAvailable:true},async lock=>{if(!lock)throw Error('MAOU_TAB_BUSY');assertSnapshot({storage:localStorage,snapshot});
  for(const c of report.candidates){if(c.raw===null)continue;await validator.prepare(JSON.parse(c.raw))}
  const ids=[...new Set(report.candidates.filter(c=>c.raw&&JSON.parse(c.raw).done).map(c=>JSON.parse(c.raw).resultId))];
  for(const id of ids)recoverClear({vault,candidates:report.candidates,uid,validate:validator.validate,id});
  assertSnapshot({storage:localStorage,snapshot});
 });say('履歴だけを保全し、再読しました。現行保存と送信待ちは未変更です。引き継ぎの保留は解消していません。');await history();
});
$('export').onclick=()=>{const candidates=report?.candidates??[{source:'legacy',raw:localStorage.getItem('nyan-cube-v01-maou')}],history=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k?.startsWith('nyan-cube-clear-v1:'+(uid===null?'guest':'uid:'+encodeURIComponent(uid))+':'))history.push({key:k,raw:localStorage.getItem(k)})}download(recoveryBackup({uid,candidates,history,snapshots:snapshot?[snapshot]:[]}))};
$('backup').onchange=()=>withBusy(async()=>{const f=$('backup').files?.[0];if(!f)return;if(f.size>MAX_BACKUP)throw Error('BACKUP_FILE_LIMIT');imported=readRecoveryBackup(await f.text(),{uid});await compare()});
$('reconcile').onclick=()=>withBusy(async()=>{if(!mock||!confirmedClear)throw Error('RECOVERY_WRITES_DISABLED');assertSnapshot({storage:localStorage,snapshot});
 const candidates=report.candidates.filter(c=>c.raw!==null),beforeRemote=JSON.stringify(harness.remote);
 // Synthetic transport CAS only; never import a write-capable real client here.
 if(harness.uid!==uid||harness.remote.pending)throw Error('SYNC_UNCONFIRMED');
 vault.preserve(confirmedClear.raw);
 const target=maouScopedKey(uid),beforeScoped=localStorage.getItem(target),env=beforeScoped===null?{data:{},token:null,dirty:false}:unpackLocalEnvelope(beforeScoped);
 const legacyTx=createRecoveryTransaction({storage:localStorage,uid,target:'nyan-cube-v01-maou',operationId:crypto.randomUUID(),validator,vault,locks:navigator.locks,mock:true,assertOwner:assertMockOwner});
 await legacyTx.prepare({before:snapshot.legacy,after:confirmedClear.raw,candidates});await legacyTx.resume();
 const scopedTx=createRecoveryTransaction({storage:localStorage,uid,target,operationId:crypto.randomUUID(),validator,vault,locks:navigator.locks,mock:true,assertOwner:assertMockOwner,decodeActive:r=>JSON.parse(unpackLocalEnvelope(r).data['nyan-cube-v01-maou'])});
 const afterScoped=packLocalEnvelope({...env,data:{'nyan-cube-v01-maou':confirmedClear.raw},dirty:false,barriers:[]});
 await scopedTx.prepare({before:beforeScoped,after:afterScoped,candidates,token:env.token});await scopedTx.resume();
 if(JSON.stringify(harness.remote)!==beforeRemote)throw Error('REMOTE_CHANGED');
 const record=harness.remote.record;harness.remote={...harness.remote,record:{...record,revision:(record?.revision??0)+1,payload:JSON.stringify({'nyan-cube-v01-maou':confirmedClear.raw})},status:'checked',pending:false};
 localStorage.setItem('nyan-mcp-synthetic-remote-v1',JSON.stringify(harness.remote));canNew=true;say('模擬の3領域を整合し再読しました。新規挑戦を試せます。');await history();
});
$('new-run').onclick=()=>withBusy(async()=>{if(!mock||!confirmedClear)throw Error('RECOVERY_WRITES_DISABLED');await navigator.locks.request(MAOU_LOCK,{ifAvailable:true},async lock=>{if(!lock)throw Error('MAOU_TAB_BUSY');const before=localStorage.getItem('nyan-cube-v01-maou'),old=JSON.parse(before),st=validator.definition(old),next=migratePaw({...freshMaou(st),uid,resultId:crypto.randomUUID()},st.referenceFloorMoves,{fresh:true});
 const gate=createMaouProtection({storage:localStorage,uid,validator,hasLock:()=>!!lock,assertOwner:assertMockOwner,readActive:()=>localStorage.getItem('nyan-cube-v01-maou'),writeActive:r=>localStorage.setItem('nyan-cube-v01-maou',r)});gate.authorize(before,next);gate.commit(before,JSON.stringify(next));const scoped=maouScopedKey(uid),env=unpackLocalEnvelope(localStorage.getItem(scoped));localStorage.setItem(scoped,packLocalEnvelope({...env,data:{'nyan-cube-v01-maou':JSON.stringify(next)},dirty:false}));harness.remote={...harness.remote,record:{...harness.remote.record,revision:harness.remote.record.revision+1,payload:JSON.stringify({'nyan-cube-v01-maou':JSON.stringify(next)})}};localStorage.setItem('nyan-mcp-synthetic-remote-v1',JSON.stringify(harness.remote));canNew=false;say('別IDの新しい挑戦を保存し再読しました。完全クリア履歴はそのままです。');await history()})});
try{if(mock)player={uid:harness.uid,nickname:'模擬プレイヤー'};else{const sdk=await import('https://anmilited.github.io/nyan-portal/portal-sdk.js');player=await sdk.getPortalPlayer()}
 uid=player?.uid??null;validator=createMaouValidator({uid});vault=createClearVault({storage:localStorage,uid,validate:validator.validate});$('owner').textContent=player?'現在の共通IDで確認します。':'ゲストの記録として確認します。';$('mock-tools').hidden=!mock;if(mock)$('write-policy').textContent='ループバック上の模擬環境：実サービスへの通信なし';await withBusy(compare);
}catch{say('本人確認または保存の読み取りができません。データは変更していません。');$('compare').disabled=true}
