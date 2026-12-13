import {generateMaou} from '../maou.mjs';
import {migratePaw,settleFloor} from '../miracle-paw.mjs';
import {createMaouValidator} from '../maou-save-validation.mjs';
export const uid='mcp-synthetic-owner',key='nyan-cube-v01-maou';
export class MemoryStorage{
 map=new Map();fault=null;writes=[];
 get length(){return this.map.size}key(i){return [...this.map.keys()][i]??null}
 getItem(k){return this.map.get(k)??null}
 setItem(k,v){this.writes.push(k);if(this.fault==='quota')throw Error('quota');if(this.fault==='noop')return;this.map.set(k,this.fault==='mismatch'?'tampered':String(v))}
 removeItem(k){this.map.delete(k)}
}
export function fixture(generator=1){
 let prior=0;const refs=[],snapshots=[];
 const st=generateMaou('MCPTEST'+generator,()=>{},(_,s)=>{snapshots.push(structuredClone(s));if(s.floor>0){refs[s.floor-1]=s.moves-prior;prior=s.moves}},generator);st.referenceFloorMoves=refs;
 const own=s=>({...s,uid,resultId:'mcp-synthetic-run-'+generator});
 const fresh=migratePaw(own(snapshots[0]),refs,{fresh:true}),mid=own(snapshots[1]),clear=own(snapshots.at(-1));
 const validator=createMaouValidator({uid,loadDefinition:()=>st});validator.register(st);
 let withPaw=structuredClone(fresh);for(const snapshot of snapshots.slice(1)){const oldFloor=withPaw.floor;withPaw={...own(snapshot),miraclePaw:structuredClone(withPaw.miraclePaw)};settleFloor(withPaw,oldFloor,refs)}
 return {st,validator,fresh,mid,clear,clearWithPaw:withPaw,raw:JSON.stringify(clear),snapshots:snapshots.map(own)};
}
export const locks={request:async(name,options,fn)=>fn({name})};
