// Rendering only. All true voxels remain in the independent physics and picking model.
// For large views emit only per-material external surfaces, retaining all newly exposable faces.
// A 3% local rim gap at inter-piece edges preserves visual separation even between neighboring palette colors. Collision cells remain unchanged.
// Geometry is centered in the same max side cube as the inherited chamfered mesher.
const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const key=c=>c.join(',');
export function buildFastWoodSurface(cells,size,index=0){
 const occ=new Set(cells.map(key)),p=[],n=[],uv=[],col=[],center=(size-1)/2;
 const angle=(index%4)*Math.PI/2+(index%3-1)*.12,cs=Math.cos(angle),sn=Math.sin(angle),ox=index*.381966%1,oy=index*.618034%1;
 for(const c of cells)for(const d of dirs){
  if(occ.has(key(c.map((v,k)=>v+d[k]))))continue;
  const axis=d.findIndex(v=>v!==0),sign=d[axis],a=(axis+1)%3,b=(axis+2)%3;
  const corners=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([u,v])=>{
   const q=c.slice();q[axis]+=.49*sign;const sideA=c.slice(),sideB=c.slice();sideA[a]+=Math.sign(u);sideB[b]+=Math.sign(v);q[a]+=occ.has(key(sideA))?u:u*.97;q[b]+=occ.has(key(sideB))?v:v*.97;return q;
  });
  for(const j of sign>0?[0,1,2,0,2,3]:[0,2,1,0,3,2]){
   const q=corners[j];p.push(...q.map(v=>v-center));n.push(...d);
   const u=q[a]/3.2,v=q[b]/3.2;uv.push(u*cs-v*sn+ox,u*sn+v*cs+oy);
   col.push(1,1,1);
  }
 }
 return {positions:new Float32Array(p),normals:new Float32Array(n),uvs:new Float32Array(uv),colors:new Float32Array(col)};
}

