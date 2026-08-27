import fs from 'node:fs';
const path = process.argv[2];
const buf=fs.readFileSync(path);
let off=12,g=null;
while(off<buf.length){const len=buf.readUInt32LE(off),type=buf.readUInt32LE(off+4),ds=off+8;
  if(type===0x4e4f534a)g=JSON.parse(Buffer.from(buf.subarray(ds,ds+len)).toString('utf8'));
  off=ds+len+((4-(len%4))%4);}
console.log('FILE:',path,(buf.length/1024/1024).toFixed(2)+'MB');
console.log('ext used:',g.extensionsUsed,'required:',g.extensionsRequired);
const c=(k)=>g[k]?g[k].length:0;
console.log('nodes',c('nodes'),'meshes',c('meshes'),'materials',c('materials'),'textures',c('textures'),'images',c('images'),'accessors',c('accessors'));
let tris=0,prims=0,uvExtra=0;
(g.meshes||[]).forEach(m=>m.primitives.forEach(p=>{prims++;
  if(p.indices!=null)tris+=Math.floor(g.accessors[p.indices].count/3);
  ['TEXCOORD_1','TEXCOORD_2','TEXCOORD_3'].forEach(k=>{if(p.attributes[k]!=null)uvExtra++;});
}));
console.log('primitives(draw calls)=',prims,'tris=',tris,'extra-UV-attrs remaining=',uvExtra);
// Is there still a tall (lid) cluster vs flat (base)? Use accessor min/max in world via node transforms.
function fromTRS(t,r,s){t=t||[0,0,0];r=r||[0,0,0,1];s=s||[1,1,1];const[x,y,z,w]=r;const x2=x+x,y2=y+y,z2=z+z;const xx=x*x2,xy=x*y2,xz=x*z2,yy=y*y2,yz=y*z2,zz=z*z2,wx=w*x2,wy=w*y2,wz=w*z2;const[sx,sy,sz]=s;return[(1-(yy+zz))*sx,(xy+wz)*sx,(xz-wy)*sx,0,(xy-wz)*sy,(1-(xx+zz))*sy,(yz+wx)*sy,0,(xz+wy)*sz,(yz-wx)*sz,(1-(xx+yy))*sz,0,t[0],t[1],t[2],1];}
function mul(a,b){const o=new Array(16).fill(0);for(let cc=0;cc<4;cc++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[cc*4+k];o[cc*4+r]=s;}return o;}
function loc(n){return n.matrix?n.matrix:fromTRS(n.translation,n.rotation,n.scale);}
const par={};(g.nodes||[]).forEach((n,i)=>(n.children||[]).forEach(ch=>par[ch]=i));
const W=new Array(g.nodes.length);
function wo(i){if(W[i])return W[i];W[i]=par[i]!=null?mul(wo(par[i]),loc(g.nodes[i])):loc(g.nodes[i]);return W[i];}
g.nodes.forEach((_,i)=>wo(i));
function xf(m,p){const[x,y,z]=p;return[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];}
let bands={base:0,lid:0,cam:0};
g.nodes.forEach((n,i)=>{if(n.mesh==null)return;const m=g.meshes[n.mesh];m.primitives.forEach(p=>{const a=g.accessors[p.attributes.POSITION];if(!a||!a.min)return;const cy=( xf(wo(i),[(a.min[0]+a.max[0])/2,a.min[1],(a.min[2]+a.max[2])/2])[1] + xf(wo(i),[(a.min[0]+a.max[0])/2,a.max[1],(a.min[2]+a.max[2])/2])[1])/2;
  // approximate world Y center
  const yc=cy;
  if(yc>0.15)bands.cam++;else if(yc>0.05)bands.lid++;else bands.base++;});});
console.log('approx world-Y bands -> base(<0.05):',bands.base,' lid(0.05-0.15):',bands.lid,' cam(>0.15):',bands.cam);
console.log('(For the hinge we need lid meshes to remain SEPARATE primitives from base.)');
