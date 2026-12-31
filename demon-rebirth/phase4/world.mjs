// Single authority for six-way integer translation, independent of face discovery, camera and rendering.
// Signed string keys avoid coordinate aliases. Swept front cells cover *every* crossed cell in a run.
export const DIRS=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const ck=(c,a)=>c[(a+1)%3]+','+c[(a+2)%3],key=c=>c.join(','),plus=(x,y)=>x.map((v,k)=>v+y[k]);
export class World{
 constructor(board){this.b=board;this.p=board.cells.map(()=>[0,0,0]);this.occ=new Map;this.cols=[new Map,new Map,new Map];this.box=board.cells.map(cs=>[0,1,2].map(k=>[Math.min(...cs.map(c=>c[k])),Math.max(...cs.map(c=>c[k]))]));this.front=board.cells.map(cs=>{let S=new Set(cs.map(key));return DIRS.map(d=>cs.filter(c=>!S.has(key(plus(c,d)))))});
 this.left=this.p.length;for(let i=0;i<this.p.length;i++)this._idx(i,true)}
 _idx(i,add){const p=this.p[i];if(!p)return;for(const c of this.b.cells[i]){let t=plus(c,p),s=key(t);if(add){if(this.occ.has(s))throw Error('overlap '+s);this.occ.set(s,i)}else this.occ.delete(s);for(let a=0;a<3;a++){let k=ck(t,a),cols=this.cols[a],m=cols.get(k);if(add){if(!m)cols.set(k,m=new Map);m.set(t[a],i)}else{m.delete(t[a]);if(!m.size)cols.delete(k)}}}}
 // Includes even the same wood's remote protrusions when deciding if its face can be touched.
 sight(i,c,d){if(!this.p[i])return false;let t=plus(c,this.p[i]),a=d>>1,sg=d%2?-1:1;for(let [j] of this.cols[a].get(ck(t,a))??[]){if((j-t[a])*sg>0)return false}return true}
 faces(i){let arr=[];for(let d=0;d<6;d++)for(let c of this.front[i][d])if(this.sight(i,c,d))arr.push({cell:c,dir:d});return arr}
 limit(i,d){if(!this.p[i]||!Number.isInteger(d)||d<0||d>5)return[0,false];let a=d>>1,sg=d%2?-1:1,p=this.p[i],min=Infinity;for(let c of this.front[i][d]){let t=plus(c,p);for(let [j,owner] of this.cols[a].get(ck(t,a))??[]){let n=(j-t[a])*sg;if(owner!==i&&n>0&&n<min){min=n;if(n===1)return[0,false]}}}return min<Infinity?[min-1,false]:[Math.max(1,sg>0?this.b.bounds[a]-this.box[i][a][0]-p[a]:this.box[i][a][1]+p[a]+1),true]}
 apply(i,d,n){let [lim,out]=this.limit(i,d);if(!Number.isInteger(n)||n<=0||n>lim)throw Error('blocked '+[i,d,n,lim]);this._idx(i,false);if(out&&n===lim){this.p[i]=null;this.left--;return true}this.p[i][d>>1]+=(d%2?-1:1)*n;this._idx(i,true);return false}
}

