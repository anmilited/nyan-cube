// Visual-only chamfered union. Nonuniform lattice concentrates geometry near voxel boundaries.
const B=.04,ISO=.62,S=512,key=(x,y,z)=>x+S*y+S*S*z;
const xyz=k=>[k%S,Math.floor(k/S)%S,Math.floor(k/(S*S))];
const coord=i=>Math.floor(i/3)-.5+(i%3-1)*B;
const corners=[[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]];
const tets=[[0,1,3,7],[0,3,2,7],[0,2,6,7],[0,6,4,7],[0,4,5,7],[0,5,1,7]];
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=v=>{const n=Math.hypot(...v);return n?v.map(x=>x/n):[0,0,0]};
const dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const occupiedKey=c=>c.join(',');
export function buildWoodSurface(cells,size,index=0){
 const occupied=new Set(cells.map(occupiedKey)),candidates=new Set(),cache=new Map();
 const positions=[],uvs=[],shades=[],normals=[],center=(size-1)/2;
 for(const [x,y,z] of cells)for(let a=3*x;a<=3*x+4;a++)for(let b=3*y;b<=3*y+4;b++)for(let c=3*z;c<=3*z+4;c++)candidates.add(key(a,b,c));
 function choices(i){const b=Math.floor(i/3),r=i%3;return r===1?[[b-1,.5],[b,.5]]:[[r===0?b-1:b,1]]}
 function field(x,y,z){const k=key(x,y,z);if(cache.has(k))return cache.get(k);let v=0;for(const [a,wa] of choices(x))for(const [b,wb] of choices(y))for(const [c,wc] of choices(z))if(occupied.has(occupiedKey([a,b,c])))v+=wa*wb*wc;cache.set(k,v);return v}
 const angle=(index%4)*Math.PI/2+(index%3-1)*.12,cs=Math.cos(angle),sn=Math.sin(angle),ox=(index*.381966)%1,oy=(index*.618034)%1;
 function emit(a,b,c,out){
  let n=cross(sub(b,a),sub(c,a));if(Math.hypot(...n)<1e-9)return;if(dot(n,out)<0){[b,c]=[c,b];n=n.map(x=>-x)}n=norm(n);
  const axis=n.reduce((best,v,i)=>Math.abs(v)>Math.abs(n[best])?i:best,0),axes=[0,1,2].filter(i=>i!==axis);
  for(const p of [a,b,c]){
   positions.push(...p.map(v=>v-center));normals.push(...n);
   const u=p[axes[0]]/3.2,v=p[axes[1]]/3.2;uvs.push(u*cs-v*sn+ox,u*sn+v*cs+oy);
   let blocked=0;for(const d of dirs){if(Math.abs(dot(n,d))>.75)continue;const q=p.map((v,i)=>Math.floor(v+n[i]*.10+d[i]*.16+.5));if(occupied.has(occupiedKey(q)))blocked++}
   const shade=Math.max(.76,1-blocked*.045);shades.push(shade,shade,shade);
  }
 }
 function edge(a,b,pts,vs){const t=(ISO-vs[a])/(vs[b]-vs[a]);return pts[a].map((v,i)=>v+(pts[b][i]-v)*t)}
 for(const k of candidates){
  const [x,y,z]=xyz(k),vs=corners.map(d=>field(x+d[0],y+d[1],z+d[2]));
  const count=vs.filter(v=>v>ISO).length;if(!count||count===8)continue;
  const pts=corners.map(d=>[coord(x+d[0]),coord(y+d[1]),coord(z+d[2])]);
  let flat=false;
  for(let axis=0;axis<3;axis++){
   const bit=1<<axis,lo=vs[0],hi=vs[bit];
   if((lo>ISO)===(hi>ISO)||!vs.every((v,j)=>v===((j&bit)?hi:lo)))continue;
   const [a,b]=[0,1,2].filter(i=>i!==axis).map(i=>1<<i),q=[0,a,a|b,b].map(j=>edge(j,j|bit,pts,vs)),out=[0,0,0];out[axis]=lo>hi?1:-1;
   emit(q[0],q[1],q[2],out);emit(q[0],q[2],q[3],out);flat=true;break;
  }if(flat)continue;
  for(const tet of tets){
   const ins=tet.filter(j=>vs[j]>ISO),outs=tet.filter(j=>vs[j]<ISO);if(!ins.length||!outs.length)continue;
   const out=sub(outs.reduce((a,j)=>a.map((v,i)=>v+pts[j][i]/outs.length),[0,0,0]),ins.reduce((a,j)=>a.map((v,i)=>v+pts[j][i]/ins.length),[0,0,0]));
   if(ins.length===1){const q=outs.map(j=>edge(ins[0],j,pts,vs));emit(q[0],q[1],q[2],out)}
   else if(outs.length===1){const q=ins.map(j=>edge(j,outs[0],pts,vs));emit(q[0],q[1],q[2],out)}
   else{const a=edge(ins[0],outs[0],pts,vs),b=edge(ins[0],outs[1],pts,vs),c=edge(ins[1],outs[1],pts,vs),d=edge(ins[1],outs[0],pts,vs);emit(a,b,c,out);emit(a,c,d,out)}
  }
 }
 return {positions:new Float32Array(positions),normals:new Float32Array(normals),uvs:new Float32Array(uvs),colors:new Float32Array(shades)};
}
export const MILK_PALETTE=['#E8A5B5','#91C6A5','#BCA8D9','#F0D99A','#94C9D8','#E8B69D','#DFC6A3','#A9B9DB','#C3D59B','#D7A4C7','#A9C9C0','#E5A480'];
export function assignWoodColors(cells,palette=MILK_PALETTE){
 const owners=new Map(),neighbors=cells.map(()=>new Set()),assigned=[],counts=palette.map(()=>0);
 cells.forEach((p,i)=>p.forEach(c=>owners.set(occupiedKey(c),i)));
 cells.forEach((p,i)=>p.forEach(c=>dirs.forEach(d=>{const j=owners.get(occupiedKey(c.map((v,k)=>v+d[k])));if(j!==undefined&&j!==i)neighbors[i].add(j)})));
 const rgb=palette.map(s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)));
 const dist=(a,b)=>Math.hypot(...rgb[a].map((v,i)=>v-rgb[b][i]));
 for(let i=0;i<cells.length;i++){
  const used=[...neighbors[i]].filter(j=>assigned[j]!==undefined).map(j=>assigned[j]);
  let best=0,score=-Infinity;for(let k=0;k<rgb.length;k++){const d=used.length?Math.min(...used.map(j=>dist(j,k))):100;const v=d-counts[k]*2+(k===i%rgb.length?2:0);if(v>score){score=v;best=k}}assigned[i]=best;counts[best]++;
 }
 return assigned.map(i=>palette[i]);
}