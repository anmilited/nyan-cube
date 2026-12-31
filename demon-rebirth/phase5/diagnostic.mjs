// Output exists only after local user action. Omits notes, identity, clock, URL, user agent and free text.
// Manifests identify exact region boards without disclosing a user-entered seed; seed is separate opt-in.
export const RELEASE='demon-rebirth-1.0.0';
export function diagnostic(game,{slot='default',includeSeed=false,allOperations=false}={}){
 const state=game.progress,active=game.active,r=game.region(active),allowed=new Set(Object.keys(state.regions)),plates=new Map;
 const mechanism=(region,id)=>{if(!plates.has(region))plates.set(region,new Map(game.region(region).decorations.map(x=>[x.id,x])));return plates.get(region).get(id)};
 const changed=[],detached=[];
 for(let i=0;i<r.count;i++){const p=r.offset(i);if(p===null)detached.push(i);else if(p.some(c=>c!==0))changed.push([i,...p])}
 const first=game.checkpoint(allOperations?0:Math.max(0,game.eventCount-128)),events=[];
 const toolKeys=new Set([...game.shared.tools,null]),runes=new Set(['月','星','環']);
 for(const a of first.history){if(!Array.isArray(a)||!allowed.has(a[1]))continue;const [op,region,i,d,count,origin]=a;
 if(op==='move'&&Number.isSafeInteger(i)&&Number.isSafeInteger(d)&&Number.isSafeInteger(count)&&['drag','axis','pull'].includes(origin))events.push([op,region,i,d,count,origin]);
 else if(op==='choose'&&toolKeys.has(i))events.push([op,region,i]);
 else if(['interact','discover'].includes(op)){const def=mechanism(region,i);if(!def)continue;if(op==='discover'){events.push([op,region,i]);continue}
 let v=null;if(d===null)v=null;else if(typeof d==='string'&&toolKeys.has(d))v=d;else if(Array.isArray(d)&&d.every(v=>runes.has(v)))v=d.slice();else if(d&&Number.isInteger(d.mark))v={mark:d.mark};else if(d&&Number.isInteger(d.turn))v={turn:d.turn};else if(Array.isArray(d?.select)&&d.select.every(Number.isInteger))v={select:d.select.slice()};else continue;
 events.push([op,region,i,v])}else if(['visit','manual','bomb','revive','undo'].includes(op))events.push([op,region])}
 const visiblePuzzleStates=r.decorations.filter(x=>['picross','color'].includes(x.kind)&&!r.solved(x.id)&&r.visible(x.id)).map(x=>{const v=game.inspect(x.id);return v.kind==='color'?{id:x.id,colors:v.colors}:{id:x.id,grid:v.grid,marks:v.marks}});
 return{format:1,release:RELEASE,active,edition:slot==='default'?'standard':'generated',...(includeSeed&&slot.startsWith('seed:')?{generationKey:slot.slice(5)}:{}),boardManifests:first.manifests,progress:state,activeBoard:{detached,changed,solved:r.decorations.filter(x=>r.solved(x.id)).map(x=>x.id),visiblePuzzleStates,revivePaws:r.paws,pendingBomb:!!r.pending},eventCount:first.eventCount,from:first.from,operations:events,historyScope:allOperations?'all accepted game operations':'last 128 accepted game operations'}
}
