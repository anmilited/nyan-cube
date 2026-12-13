// QA-only physical storage codec. Logical product strings are never changed.
(()=>{
 const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return (h>>>0).toString(16)};
 globalThis.__PRODUCT_QA_CODEC__=Object.freeze({
  pack:value=>{const raw=JSON.stringify(value);if(raw.length>12000000)throw Error('QA_VALUE_LIMIT');return raw.length+':'+hash(raw)+':'+LZString.compressToUTF16(raw)},
  unpack:value=>{const m=/^([0-9]{1,8}):([a-f0-9]{1,8}):/.exec(value);if(!m||Number(m[1])>12000000)throw Error('QA_VALUE_HEADER');const raw=LZString.decompressFromUTF16(value.slice(m[0].length));if(typeof raw!=='string'||raw.length!==Number(m[1])||hash(raw)!==m[2])throw Error('QA_VALUE_CHECKSUM');return JSON.parse(raw)}
 });
})();
