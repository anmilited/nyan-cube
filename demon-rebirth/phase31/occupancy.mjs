// Fully dynamic sparse world columns. No region id, goal, witness or guard participates.
export const DIR=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const rk=(x,y)=>x*32768+y;const k3=c=>(c[0]*32768+c[1])*32768+c[2];
export class VoxWorld{
constructor(board){this.board=board;this.cs=board.cells;this.bounds=board.bounds;this.n=this.cs.length;this.cols=[new Map(),new Map(),new Map()];this.occ=new Map();this.poses=this.cs.map(()=>[0,0,0]);this.ext=this.cs.map(q=>[0,1,2].map(a=>[Math.min(...q.map(c=>c[a])),Math.max(...q.map(c=>c[a]))]));this.alive=this.n;
this.front=this.cs.map(q=>{let ks=new Set(q.map(k3));return DIR.map(v=>q.filter(c=>!ks.has(k3(c.map((x,j)=>x+v[j])))))});
for(let i=0;i<this.n;i++)this.install(i,1)}
install(i,add){let p=this.poses[i],cs=this.cs[i];for(let h of cs){let c=[h[0]+p[0],h[1]+p[1],h[2]+p[2]],k=k3(c);if(add){if(this.occ.has(k))throw Error('overlap '+c);this.occ.set(k,i)}else this.occ.delete(k);for(let a=0;a<3;a++){let r=rk(c[(a+1)%3],c[(a+2)%3]),m=this.cols[a].get(r);if(add){if(!m)this.cols[a].set(r,m=new Map);m.set(c[a],i)}else{m.delete(c[a]);if(!m.size)this.cols[a].delete(r)}}}}
limit(i,d){let p=this.poses[i];if(p===null)return null;let a=d>>1,u=(a+1)%3,v=(a+2)%3,sg=d%2?-1:1,min=Infinity;
for(let h of this.front[i][d]){let j=this.occ.get(k3([h[0]+p[0]+DIR[d][0],h[1]+p[1]+DIR[d][1],h[2]+p[2]+DIR[d][2]]));if(j!==undefined&&j!==i)return[0,false]}
for(let h of this.front[i][d]){let x=h[a]+p[a],col=this.cols[a].get(rk(h[u]+p[u],h[v]+p[v]));for(let [j,owner]of col??[]){if(owner===i)continue;let l=(j-x)*sg;if(l>0&&l<min)min=l}}
if(min!==Infinity)return[min-1,false];return[Math.max(1,sg===1?this.bounds[a]-p[a]-this.ext[i][a][0]:p[a]+this.ext[i][a][1]+1),true]}
move(i,d,l,lim=this.limit(i,d)){if(!lim||!Number.isSafeInteger(l)||l<1||l>lim[0])throw Error('invalid '+[i,d,l,lim]);this.install(i,0);let end=lim[1]&&l===lim[0];if(end){this.poses[i]=null;this.alive--}else{this.poses[i][d>>1]+=(d%2?-1:1)*l;this.install(i,1)}return end}
straight(){let ids=[];for(let i=0;i<this.n;i++)if(this.poses[i])for(let d=0;d<6;d++)if(this.limit(i,d)[1]){ids.push(i);break}return ids}
}
