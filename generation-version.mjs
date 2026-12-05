// Version 1 is the absence of a field in legacy saves. Unknown versions fail closed.
export const savedGenerator=v=>v?.generator===undefined?1:v.generator;
export const validGenerator=v=>v===1||v===2;
export const nextGenerator=v=>v?.nextGenerator===undefined?1:v.nextGenerator;
export function validFailedMarker(v){return !!v&&validGenerator(savedGenerator(v))&&validGenerator(nextGenerator(v))&&(savedGenerator(v)!==2||v.nextGenerator!==undefined)}
export function parsePracticeSeed(value){const m=/^C([12])-(10|[1-9])-([A-Z0-9]{4,16})$/.exec(value.trim().toUpperCase());return m?{generator:+m[1],level:+m[2],seed:m[3]}:null}
export function parseMaouSeed(value){const m=/^M([12])-([A-Z0-9]{4,16})$/.exec(value.trim().toUpperCase());return m?{generator:+m[1],seed:m[2]}:null}
