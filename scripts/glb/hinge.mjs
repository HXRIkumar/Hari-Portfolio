import fs from 'node:fs';
const path = process.argv[2] || 'public/models/macbook-opt.glb';
const buf=fs.readFileSync(path);
let off=12,g=null;
while(off<buf.length){const len=buf.readUInt32LE(off),type=buf.readUInt32LE(off+4),ds=off+8;
  if(type===0x4e4f534a)g=JSON.parse(Buffer.from(buf.subarray(ds,ds+len)).toString('utf8'));
  off=ds+len+((4-(len%4))%4);}

const I=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
function mul(a,b){const o=new Array(16).fill(0);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s;}return o;}
function fromTRS(t,r,s){t=t||[0,0,0];r=r||[0,0,0,1];s=s||[1,1,1];const[x,y,z,w]=r;const x2=x+x,y2=y+y,z2=z+z;const xx=x*x2,xy=x*y2,xz=x*z2,yy=y*y2,yz=y*z2,zz=z*z2,wx=w*x2,wy=w*y2,wz=w*z2;const[sx,sy,sz]=s;return[(1-(yy+zz))*sx,(xy+wz)*sx,(xz-wy)*sx,0,(xy-wz)*sy,(1-(xx+zz))*sy,(yz+wx)*sy,0,(xz+wy)*sz,(yz-wx)*sz,(1-(xx+yy))*sz,0,t[0],t[1],t[2],1];}
function loc(n){return n.matrix?n.matrix:fromTRS(n.translation,n.rotation,n.scale);}
const par={};(g.nodes||[]).forEach((n,i)=>(n.children||[]).forEach(ch=>par[ch]=i));
const W=new Array(g.nodes.length);
function wo(i){if(W[i])return W[i];W[i]=par[i]!=null?mul(wo(par[i]),loc(g.nodes[i])):loc(g.nodes[i]);return W[i];}
g.nodes.forEach((_,i)=>wo(i));
function xf(m,p){const[x,y,z]=p;return[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];}

// per-mesh world AABB + which node
const meshNodes=[];
g.nodes.forEach((n,i)=>{if(n.mesh==null)return;const m=g.meshes[n.mesh];m.primitives.forEach(p=>{const a=g.accessors[p.attributes.POSITION];if(!a||!a.min)return;
  const cs=[[a.min[0],a.min[1],a.min[2]],[a.max[0],a.max[1],a.max[2]],[a.min[0],a.max[1],a.min[2]],[a.max[0],a.min[1],a.max[2]],[a.min[0],a.min[1],a.max[2]],[a.max[0],a.max[1],a.min[2]],[a.min[0],a.max[1],a.max[2]],[a.max[0],a.min[1],a.min[2]]];
  let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];cs.forEach(c=>{const w=xf(wo(i),c);for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],w[k]);hi[k]=Math.max(hi[k],w[k]);}});
  meshNodes.push({node:i,name:g.nodes[i].name||'',lo,hi});});});

// ancestor helper
function ancestors(i){const out=[];let c=i;while(par[c]!=null){c=par[c];out.push(c);}return out;}
// classify mesh nodes lid vs base by world-Y center
function yc(r){return (r.lo[1]+r.hi[1])/2;}
const lidMeshes=meshNodes.filter(r=>yc(r)>0.04);
const baseMeshes=meshNodes.filter(r=>yc(r)<=0.04);

// find the deepest common ancestor that contains ALL lid meshes but NO base meshes
function subtreeNodes(root){const out=new Set([root]);const stack=[root];while(stack.length){const c=stack.pop();(g.nodes[c].children||[]).forEach(ch=>{out.add(ch);stack.push(ch);});}return out;}
// candidate lid roots = common ancestors of all lid mesh nodes
let common=null;
lidMeshes.forEach((r,idx)=>{const anc=new Set([r.node,...ancestors(r.node)]);if(idx===0)common=anc;else common=new Set([...common].filter(x=>anc.has(x)));});
// among common ancestors, pick the one whose subtree contains NO base mesh node and is deepest (max depth)
const baseSet=new Set(baseMeshes.map(r=>r.node));
let lidRoot=null,bestDepth=-1;
[...common].forEach(c=>{const st=subtreeNodes(c);const hasBase=[...baseSet].some(b=>st.has(b));if(!hasBase){const depth=ancestors(c).length;if(depth>bestDepth){bestDepth=depth;lidRoot=c;}}});

console.log('FILE:',path);
console.log('lid mesh nodes:',lidMeshes.length,' base mesh nodes:',baseMeshes.length);
console.log('\n=== LID SUBTREE ROOT ===');
console.log('node index:',lidRoot,' name:',JSON.stringify(g.nodes[lidRoot]?.name), ' parent:',par[lidRoot],'("'+(g.nodes[par[lidRoot]]?.name||'')+'")');
// base root = the sibling subtree under same parent containing base meshes
const lidParent=par[lidRoot];
const siblings=(g.nodes[lidParent].children||[]);
console.log('lid parent children:',siblings.map(s=>`${s}:"${g.nodes[s].name}"`).join(', '));

// lid world bbox
let L=[1e9,1e9,1e9],H=[-1e9,-1e9,-1e9];
lidMeshes.forEach(r=>{for(let k=0;k<3;k++){L[k]=Math.min(L[k],r.lo[k]);H[k]=Math.max(H[k],r.hi[k]);}});
console.log('\n=== LID world bbox ===','min',L.map(v=>v.toFixed(4)),'max',H.map(v=>v.toFixed(4)));
let BL=[1e9,1e9,1e9],BH=[-1e9,-1e9,-1e9];
baseMeshes.forEach(r=>{for(let k=0;k<3;k++){BL[k]=Math.min(BL[k],r.lo[k]);BH[k]=Math.max(BH[k],r.hi[k]);}});
console.log('=== BASE world bbox ===','min',BL.map(v=>v.toFixed(4)),'max',BH.map(v=>v.toFixed(4)));

console.log('\n=== HINGE estimate (world) ===');
const hingeY=(L[1]+BH[1])/2;  // between lid bottom and base top
const hingeZ=L[2];            // lid front-most (min Z) ~ where lid meets base back
console.log('hinge point ~ (0,',hingeY.toFixed(4),',',H[2].toFixed(4),'..',L[2].toFixed(4),') -> use Y≈0, Z≈ lid front edge');
console.log('lid Z range:',L[2].toFixed(4),'..',H[2].toFixed(4),' (front edge = max Z =',H[2].toFixed(4),')');

console.log('\n=== SCREEN PLANE (front glass) ===');
// screen = lid mesh that is largest-area & most forward (max Z). Approx display center:
console.log('display center ~ (0,',((L[1]+H[1])/2).toFixed(4),',',((L[2]+H[2])/2).toFixed(4),')');
console.log('display size ~ W',(H[0]-L[0]).toFixed(3),' H',(H[1]-L[1]).toFixed(3),' (aspect',((H[0]-L[0])/(H[1]-L[1])).toFixed(2),')');

// open angle from lid lean: top vs bottom Z
console.log('\n=== OPEN ANGLE estimate ===');
const dz=H[2]-L[2], dy=H[1]-L[1];
console.log('lid lean: ΔZ',dz.toFixed(3),'over ΔY',dy.toFixed(3),'-> tilt from vertical',(Math.atan2(dz,dy)*180/Math.PI).toFixed(1),'deg, open angle ~',(90+Math.atan2(dz,dy)*180/Math.PI).toFixed(1),'deg');
