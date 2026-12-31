// Render-only batching. One main batch for all ordinary wood (its vertex colour
// carries the assigned palette), plus the individually rendered selected wood.
// Original exact per-cell proxies and collision data are untouched.
import * as T from './core/three.js';
export function createWoodBatch(groups,materials,texture,ghostMaterial){
 const entries=[];
 let total=0,vertices=0;
 for(let i=0;i<groups.length;i++){
  const visual=groups[i].children.find(o=>o.userData.wood);
  if(!visual)throw Error('missing wood visual');
  const geo=visual.geometry,count=geo.attributes.position.count;
  entries.push({visual,geo,start:total,count:count*3,last:null});total+=count*3;vertices+=count;
 }
 const pos=new Float32Array(total),normal=new Float32Array(total),color=new Float32Array(total),uv=new Float32Array(vertices*2);
 let u=0;
 for(let i=0;i<entries.length;i++){
   const {visual,geo,start,count}=entries[i];
   const c=materials[i].color,colors=geo.attributes.color.array;
   normal.set(geo.attributes.normal.array,start);uv.set(geo.attributes.uv.array,u);u+=count/3*2;
   for(let j=0;j<count;j+=3){color[start+j]=colors[j]*c.r;color[start+j+1]=colors[j+1]*c.g;color[start+j+2]=colors[j+2]*c.b}
   // Initial position array is populated by sync so every piece begins correctly.
   visual.visible=false;
 }
 const geometry=new T.BufferGeometry(),position=new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage);
 for(const [name,attr]of [['position',position],['normal',new T.BufferAttribute(normal,3)],['uv',new T.BufferAttribute(uv,2)],['color',new T.BufferAttribute(color,3)]])geometry.setAttribute(name,attr);
 const normalMaterial=new T.MeshStandardMaterial({color:0xffffff,map:texture,roughness:.78,metalness:0,vertexColors:true});
 const mesh=new T.Mesh(geometry,normalMaterial);mesh.frustumCulled=false;mesh.userData={noPick:true,woodBatch:true};
 function sync(positions,selected,focus){
  let changed=0;
  for(let i=0;i<entries.length;i++){
   const e=entries[i],{visual,geo,start,count}=e,active=positions[i],solo=!!active&&i===selected;
   visual.visible=solo;const translation=active&&!solo?active:null,key=translation?translation.join(','):'removed-or-solo';
   if(e.last===key)continue;e.last=key;changed++;
   if(!translation){pos.fill(0,start,start+count)}
   else{const base=geo.attributes.position.array,off=visual.position;for(let j=0;j<count;j+=3){pos[start+j]=base[j]+off.x+translation[0];pos[start+j+1]=base[j+1]+off.y+translation[1];pos[start+j+2]=base[j+2]+off.z+translation[2]}}
   position.addUpdateRange(start,count);
  }
  if(changed)position.needsUpdate=true;
  mesh.material=focus?ghostMaterial:normalMaterial;mesh.layers.set(focus?1:0);
  return changed;
 }
 function dispose(){normalMaterial.dispose();geometry.dispose()}
 return{mesh,sync,dispose,byteLength:pos.byteLength+normal.byteLength+color.byteLength+uv.byteLength,vertices};
}
