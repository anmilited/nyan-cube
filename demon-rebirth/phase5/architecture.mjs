// Distinct atlas silhouettes in 5-cell structural volumes. These volumes do NOT delimit gameplay.
// Their boundaries are stitched by the original physical bilateral transfer, graft and qualification gates.
const xspec={
moat:[2.5,.58,2.1],wall_n:[3.25,1.2,1.05],wall_s:[3.15,1.45,1.14],wall_w:[1.12,1.42,3.1],gate:[2.5,2,1.14],tower_e:[1.2,3.8,1.15],workshop:[1.8,1.3,1.55],chapel:[1.7,2.3,1.15],barracks:[2.85,1.15,1.35],library:[1.66,1.75,1.35],inner:[2.25,.96,2.15],keep:[1.82,2.7,1.6],under_water:[2.9,.75,1.7],under_engine:[2.2,1.25,1.85]};
function mask(k,x,y,z,nx,ny,nz){
let a=(x+.5)/nx,b=(y+.5)/ny,c=(z+.5)/nz,X=Math.abs(a-.5)*2,Z=Math.abs(c-.5)*2,top=y===ny-1,mid=y>=Math.floor(ny/2);
switch(k){
case 'moat':return X>.5||Z>.5||a<.26&&c<.7;
case 'wall_n':return !(top&&x%3===1&&z!==Math.floor(nz/2))&&!(z===nz-1&&x%4!==0&&mid);
case 'wall_s':return !(top&&x%4===2&&z===0)&&!(X<.18&&b<.46&&nz>=3);
case 'wall_w':return !(top&&z%4===2&&x!==Math.floor(nx/2))&&!(x===nx-1&&z%3!==1&&b>.55);
case 'gate':return !(X<.36&&b<.56)&&!((X<.54&&X>=.36)&&b<.28)&&!(top&&X<.40);
case 'tower_e':return Math.max(X,Z)<(b>.81?.46:b>.58?.70:1.01)&&X+Z<(b>.75?1.05:1.65);
case 'workshop':return b<.62||((a<.31&&c<.66)||(X<.7&&Z<.5));
case 'chapel':return b<.52&&(X<.46||Z<.45)||X<.49&&Z<(b>.9?.26:.52)||a>.72&&Z<.42&&b<.78;
case 'barracks':return !((b>.52&&Z>.51)||(b>.74&&a>.34&&a<.48));
case 'library':return !(X>.57&&Z>.52&&b>.52)&&!(a>.25&&a<.62&&c>.62&&b<.5);
case 'inner':return X>.53||Z>.53||X<.22&&c<.53;
case 'keep':return X<(b>.8?.46:b>.57?.67:1.03)&&Z<(b>.8?.46:b>.57?.67:1.03)&&!(X>.72&&Z>.69&&b>.30);
case 'under_water':return (X>.50&&Z>.10)||(Z<.44)||(a<.26&&c>.44);
case 'under_engine':return X<.41||Z<.48||(X<.89&&Z<.8&&b<.45);
default:throw Error(k)}}
function structure(target,kind,keys){
const p=keys[kind==='inner'?1:2],ratio=xspec[kind];if(!ratio)throw Error('unknown building silhouette');let g=Math.max(32,(target-p.board.cells.length)/10),best=null,f=Math.cbrt(g/(ratio[0]*ratio[1]*ratio[2]));for(let nx=Math.max(3,Math.floor(f*ratio[0]*.74));nx<=Math.ceil(f*ratio[0]*1.64);nx++)for(let ny=Math.max(2,Math.floor(f*ratio[1]*.74));ny<=Math.ceil(f*ratio[1]*1.64);ny++)for(let nz=Math.max(3,Math.floor(f*ratio[2]*.74));nz<=Math.ceil(f*ratio[2]*1.64);nz++){let B=[];for(let y=0;y<ny;y++)for(let z=0;z<nz;z++)for(let x=0;x<nx;x++)if(mask(kind,x,y,z,nx,ny,nz))B.push([x,y,z]);if(!B.length)continue;let ar=Math.abs(Math.log(nx/nz*ratio[2]/ratio[0]))+Math.abs(Math.log(ny/nz*ratio[2]/ratio[1]));let score=12*Math.abs(B.length-g)/g+ar*.65;if(!best||score<best.score)best={nx,ny,nz,B,score}}
const {B,nx,ny,nz}=best,bestY=Math.max(...B.map(c=>c[1])),top=B.filter(c=>c[1]===bestY).sort((a,b)=>Math.hypot(a[0]+.5-nx/2,a[2]+.5-nz/2)-Math.hypot(b[0]+.5-nx/2,b[2]+.5-nz/2)||a[0]-b[0]||a[2]-b[2])[0];// The courtyard's thin central walkway left its single-tile spire detached on the
// rejected 2,406-piece candidate. Seat the approved 111-piece rampart keystone on the
// longest connected six-tile crest instead; the unchanged two-route seam gate still decides.
if(kind==='inner'){let S=new Set(B.filter(c=>c[1]===bestY).map(c=>c[0]+','+c[2])),sites=[];for(let z=0;z<nz;z++)for(let x=0;x<=nx-6;x++){let support=Array.from({length:6},(_,j)=>S.has((x+j)+','+z)?1:0).reduce((a,b)=>a+b,0);sites.push({x,z,support,near:Math.abs(x+3-nx/2)+Math.abs(z+.5-nz/2)})}sites.sort((a,b)=>b.support-a.support||a.near-b.near||a.z-b.z||a.x-b.x);if(!sites.length)throw Error('courtyard crest too short');let v=sites[0];return{...best,core:p,coreOffset:[v.x*5,(bestY+1)*5,v.z*5]}}
return{...best,core:p,coreOffset:[top[0]*5,(bestY+1)*5,top[2]*5]}}
export {structure};
