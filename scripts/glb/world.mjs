// Default target is the optimized GLB; the original 8.3 MB `macbook.glb` was
// removed from the repo (it shipped to production unreferenced). Pass a path as argv[2].
import fs from 'node:fs';
const buf = fs.readFileSync(process.argv[2] || 'public/models/macbook-opt.glb');
let off=12, g=null;
while(off<buf.length){const len=buf.readUInt32LE(off),type=buf.readUInt32LE(off+4),ds=off+8;
  if(type===0x4e4f534a) g=JSON.parse(Buffer.from(buf.subarray(ds,ds+len)).toString('utf8'));
  off=ds+len+((4-(len%4))%4);}

// ---- mat4 helpers (column-major like glTF) ----
const I=()=>[1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
function mul(a,b){const o=new Array(16).fill(0);
  for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s;}return o;}
function fromTRS(t,r,s){
  t=t||[0,0,0]; r=r||[0,0,0,1]; s=s||[1,1,1];
  const[x,y,z,w]=r; const x2=x+x,y2=y+y,z2=z+z;
  const xx=x*x2,xy=x*y2,xz=x*z2,yy=y*y2,yz=y*z2,zz=z*z2,wx=w*x2,wy=w*y2,wz=w*z2;
  const[sx,sy,sz]=s;
  return [
    (1-(yy+zz))*sx,(xy+wz)*sx,(xz-wy)*sx,0,
    (xy-wz)*sy,(1-(xx+zz))*sy,(yz+wx)*sy,0,
    (xz+wy)*sz,(yz-wx)*sz,(1-(xx+yy))*sz,0,
    t[0],t[1],t[2],1];
}
function nodeLocal(n){ if(n.matrix) return n.matrix; return fromTRS(n.translation,n.rotation,n.scale); }
function xform(m,p){const[x,y,z]=p;return[
  m[0]*x+m[4]*y+m[8]*z+m[12],
  m[1]*x+m[5]*y+m[9]*z+m[13],
  m[2]*x+m[6]*y+m[10]*z+m[14]];}

// build parent map + world matrices
const parent={}; (g.nodes||[]).forEach((n,i)=>(n.children||[]).forEach(ch=>parent[ch]=i));
const world=new Array(g.nodes.length);
function worldOf(i){ if(world[i])return world[i];
  const local=nodeLocal(g.nodes[i]);
  world[i]= parent[i]!=null? mul(worldOf(parent[i]),local) : local;
  return world[i];}
g.nodes.forEach((_,i)=>worldOf(i));

// texture -> image resolution map
function imgRes(idx){const im=g.images[idx]; if(!im||im.bufferView==null)return '?';
  // we already know sizes from prior run; just label index
  return 'img'+idx;}

// per-mesh world AABB
const rows=[];
g.nodes.forEach((n,i)=>{
  if(n.mesh==null)return;
  const m=g.meshes[n.mesh];
  m.primitives.forEach(p=>{
    const a=g.accessors[p.attributes.POSITION];
    if(!a||!a.min||!a.max)return;
    const[mnx,mny,mnz]=a.min,[mxx,mxy,mxz]=a.max;
    const corners=[[mnx,mny,mnz],[mxx,mny,mnz],[mnx,mxy,mnz],[mnx,mny,mxz],
      [mxx,mxy,mnz],[mxx,mny,mxz],[mnx,mxy,mxz],[mxx,mxy,mxz]];
    let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
    const W=worldOf(i);
    corners.forEach(c=>{const w=xform(W,c);for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],w[k]);hi[k]=Math.max(hi[k],w[k]);}});
    const tris=p.indices!=null?Math.floor(g.accessors[p.indices].count/3):Math.floor(a.count/3);
    const matName=p.material!=null?g.materials[p.material].name:'';
    rows.push({node:i,mesh:n.mesh,tris,lo,hi,mat:matName,matIdx:p.material});
  });
});

// overall world bbox
let LO=[1e9,1e9,1e9],HI=[-1e9,-1e9,-1e9];
rows.forEach(r=>{for(let k=0;k<3;k++){LO[k]=Math.min(LO[k],r.lo[k]);HI[k]=Math.max(HI[k],r.hi[k]);}});
console.log('=== WORLD BBOX (after all node transforms, meters) ===');
console.log('min:',LO.map(v=>v.toFixed(4)));
console.log('max:',HI.map(v=>v.toFixed(4)));
console.log('size:',HI.map((v,k)=>(v-LO[k]).toFixed(4)),' (X=width Y=up Z=depth typically)');
console.log('center:',HI.map((v,k)=>((v+LO[k])/2).toFixed(4)));

// classify by Y height: lid assembly sits high, base sits low
const midY=(LO[1]+HI[1])/2;
console.log('\nmidY =',midY.toFixed(4));

console.log('\n=== PER-MESH WORLD AABB (sorted by min-Y, then size) ===');
console.log('node mesh   tris    Yc      |  Xrange            Yrange            Zrange         | thin? | mat');
rows.sort((a,b)=>((a.lo[1]+a.hi[1])/2)-((b.lo[1]+b.hi[1])/2));
rows.forEach(r=>{
  const size=r.hi.map((v,k)=>v-r.lo[k]);
  const yc=((r.lo[1]+r.hi[1])/2);
  const minDim=Math.min(...size);
  const thinAxis=size.indexOf(minDim);
  const thin=minDim<0.01?('THIN/'+['X','Y','Z'][thinAxis]):'';
  const f=(v)=>v.toFixed(3).padStart(7);
  console.log(
    String(r.node).padStart(3),String(r.mesh).padStart(3),String(r.tris).padStart(6),
    yc.toFixed(3).padStart(7),' | ',
    `${f(r.lo[0])}..${f(r.hi[0])}`,`${f(r.lo[1])}..${f(r.hi[1])}`,`${f(r.lo[2])}..${f(r.hi[2])}`,'|',
    thin.padEnd(6),'|',r.mat,'('+r.matIdx+')');
});

// Identify candidate SCREEN: thin in Z or Y, large area, high Y
console.log('\n=== SCREEN DISPLAY CANDIDATES (large thin panels in upper half) ===');
rows.filter(r=>{
  const size=r.hi.map((v,k)=>v-r.lo[k]);
  const area=size[0]*size[1];
  const minDim=Math.min(...size);
  const yc=(r.lo[1]+r.hi[1])/2;
  return minDim<0.02 && area>0.02 && yc>midY;
}).forEach(r=>{
  const size=r.hi.map((v,k)=>(v-r.lo[k]).toFixed(3));
  console.log(`node${r.node} mesh${r.mesh} tris=${r.tris} size=[${size}] mat="${r.mat}"(${r.matIdx})`);
});

// Hinge estimate: lowest Y of the lid cluster (upper meshes) ~ the hinge axis line
console.log('\n=== HINGE AXIS ESTIMATE ===');
const upper=rows.filter(r=>((r.lo[1]+r.hi[1])/2)>midY);
const lower=rows.filter(r=>((r.lo[1]+r.hi[1])/2)<=midY);
const lidMinY=Math.min(...upper.map(r=>r.lo[1]));
const baseMaxY=Math.max(...lower.map(r=>r.hi[1]));
console.log('upper(lid) meshes:',upper.length,' lower(base) meshes:',lower.length);
console.log('lid cluster min-Y:',lidMinY.toFixed(4),' base cluster max-Y:',baseMaxY.toFixed(4));
console.log('=> hinge likely near Y ≈',((lidMinY+baseMaxY)/2).toFixed(4),' along X axis (width).');
