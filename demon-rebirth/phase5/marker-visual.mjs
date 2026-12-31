// Face marker only; visibility comes from the engine's full swept-cell sight rule.
// Tap dispatches an ID, never updates state/clears a lock directly.
export function makeRoyalMarker(T,plate,pos,dir){
 const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');
 ctx.clearRect(0,0,128,128);
 const circle=(x,y,r,fill)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill()};
 if(plate.kind==='screw'){
  const metal=ctx.createLinearGradient(20,8,110,120);metal.addColorStop(0,'#fce9a5');metal.addColorStop(.28,'#d9ac61');metal.addColorStop(.62,'#9a5c32');metal.addColorStop(1,'#edd091');
  circle(64,68,48,'#482b2a');circle(64,64,45,metal);ctx.strokeStyle='#653d29';ctx.lineWidth=13;ctx.beginPath();ctx.moveTo(42,64);ctx.lineTo(86,64);ctx.moveTo(64,42);ctx.lineTo(64,86);ctx.stroke();ctx.strokeStyle='#f6d780';ctx.lineWidth=2;ctx.beginPath();ctx.arc(64,64,43,Math.PI,Math.PI*1.85);ctx.stroke()
 }else{
  ctx.fillStyle='#36243b';ctx.fillRect(9,9,110,110);ctx.strokeStyle='#f0c682';ctx.lineWidth=6;ctx.strokeRect(9,9,110,110);ctx.strokeStyle='#8e5858';ctx.lineWidth=2;ctx.strokeRect(16,16,96,96);
  if(plate.kind==='color'){const a=['#e58e97','#8db9dc','#eec673'];for(let i=0;i<3;i++){ctx.fillStyle=a[i];ctx.fillRect(22+i*29,24,24,80)}}
  else if(plate.kind==='picross'){for(let j=0;j<9;j++){ctx.fillStyle=(j===0||j===4||j===7)?'#d6a773':'#eee0d0';ctx.fillRect(23+j%3*29,23+Math.floor(j/3)*29,25,25)}}
  else if(plate.kind==='inscription'){circle(64,79,20,'#d6a673');circle(33,46,11,'#d6a673');circle(53,35,10,'#d6a673');circle(76,35,10,'#d6a673');circle(96,46,10,'#d6a673')}
  else {ctx.fillStyle='#f5d89f';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 72px system-ui';ctx.fillText(plate.kind==='tool'?'⚒':'月',64,66)}
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;const g=new T.PlaneGeometry(plate.kind==='screw'?.72:.84,plate.kind==='screw'?.72:.84),m=new T.MeshStandardMaterial({map,transparent:true,roughness:.68,depthWrite:true,alphaTest:.08,polygonOffset:true,polygonOffsetFactor:-1});
 const v=new T.Mesh(g,m),n=new T.Vector3(...dir);v.position.copy(pos).addScaledVector(n,.515);v.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),n);v.userData={piece:plate.piece,royalMarker:plate.id,decoration:true};if(plate.kind==='color'){let last='';const palette={'赤':'#e58e97','青':'#8db9dc','黄':'#eec673'};v.userData.updateColors=colors=>{if(!Array.isArray(colors)||colors.length!==3)return;const key=colors.join(',');if(last===key)return;last=key;ctx.fillStyle='#36243b';ctx.fillRect(20,20,89,88);colors.forEach((color,i)=>{ctx.fillStyle=palette[color]??'#988192';ctx.fillRect(22+i*29,24,24,80)});map.needsUpdate=true}}return v
}
