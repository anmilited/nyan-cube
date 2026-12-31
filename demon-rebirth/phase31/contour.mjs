// Phase 3 nominal architectural masks, defined from design parameters, not cropped to occupancy.
// Seam tongues can slightly protrude. Report these separately, never count them as in-mask fill.
export function contour(board,s){let core=s.core,pr=core.id==='Q78'?['cube',10,10,10]:core.id==='G12W-12-23'?['wall',30,10,5]:['spire',5,25,5],set=new Set,add=(x,y,z)=>set.add([x,y,z].join(','));
for(let g of s.groups)for(let x=0;x<5;x++)for(let y=0;y<5;y++)for(let z=0;z<5;z++)add(g.x*5+x,g.y*5+y,g.z*5+z);
let [type,X,Y,Z]=pr,[a,b,c]=core.offset;for(let x=0;x<X;x++)for(let y=0;y<Y;y++)for(let z=0;z<Z;z++)add(a+x,b+y,c+z);if(type==='wall')for(let x=0;x<X;x++){if(Math.floor(x/3)%2===0)for(let z=0;z<Z;z++)add(a+x,b+Y,c+z);if(x%8<2)for(let y=0;y<Y-1;y++)add(a+x,b+y,c+Z)}
if(type==='spire')for(let x=0;x<X;x++)for(let z=0;z<Z;z++){let R=Math.max(Math.abs(x-(X-1)/2)/Math.max(1,(X-1)/2),Math.abs(z-(Z-1)/2)/Math.max(1,(Z-1)/2)),h=Math.floor((1-R)*Math.min(6,Math.floor(Y*.32))+.51);for(let j=1;j<=h;j++)add(a+x,b+Y-1+j,c+z)}
let outside=[];for(let i=0;i<board.cells.length;i++)for(let v of board.cells[i])if(!set.has(v.join(',')))outside.push([i,v]);if(set.size!==s.maskCells)throw Error('design mask denominator mismatch');return{maskCells:set.size,occupiedInMask:s.voxels-outside.length,outside,fill:(s.voxels-outside.length)/set.size,boxFill:s.voxels/board.bounds.reduce((a,b)=>a*b,1)}}
