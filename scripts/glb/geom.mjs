import fs from 'node:fs';
const buf=fs.readFileSync('public/models/macbook-opt.glb');
let off=12,g=null;while(off<buf.length){const len=buf.readUInt32LE(off),t=buf.readUInt32LE(off+4),ds=off+8;if(t===0x4e4f534a)g=JSON.parse(Buffer.from(buf.subarray(ds,ds+len)).toString('utf8'));off=ds+len+((4-(len%4))%4);}
function mul(a,b){const o=new Array(16).fill(0);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s;}return o;}
function fromTRS(t,r,s){t=t||[0,0,0];r=r||[0,0,0,1];s=s||[1,1,1];const[x,y,z,w]=r;const x2=x+x,y2=y+y,z2=z+z;const xx=x*x2,xy=x*y2,xz=x*z2,yy=y*y2,yz=y*z2,zz=z*z2,wx=w*x2,wy=w*y2,wz=w*z2;const[sx,sy,sz]=s;return[(1-(yy+zz))*sx,(xy+wz)*sx,(xz-wy)*sx,0,(xy-wz)*sy,(1-(xx+zz))*sy,(yz+wx)*sy,0,(xz+wy)*sz,(yz-wx)*sz,(1-(xx+yy))*sz,0,t[0],t[1],t[2],1];}
function loc(n){return n.matrix?n.matrix:fromTRS(n.translation,n.rotation,n.scale);}
const par={};g.nodes.forEach((n,i)=>(n.children||[]).forEach(c=>par[c]=i));
const W=[];function wo(i){if(W[i])return W[i];W[i]=par[i]!=null?mul(wo(par[i]),loc(g.nodes[i])):loc(g.nodes[i]);return W[i];}g.nodes.forEach((_,i)=>wo(i));
function xf(m,p){const[x,y,z]=p;return[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];}
function subtree(i){const out=[];const st=[i];while(st.length){const c=st.pop();out.push(c);(g.nodes[c].children||[]).forEach(ch=>st.push(ch));}return out;}
function bbox(nodes){let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];const per=[];nodes.forEach(i=>{const n=g.nodes[i];if(n.mesh==null)return;g.meshes[n.mesh].primitives.forEach(p=>{const a=g.accessors[p.attributes.POSITION];if(!a||!a.min)return;const cs=[[a.min[0],a.min[1],a.min[2]],[a.max[0],a.max[1],a.max[2]],[a.min[0],a.max[1],a.min[2]],[a.max[0],a.min[1],a.max[2]],[a.min[0],a.min[1],a.max[2]],[a.max[0],a.max[1],a.min[2]],[a.min[0],a.max[1],a.max[2]],[a.max[0],a.min[1],a.min[2]]];let l=[1e9,1e9,1e9],h=[-1e9,-1e9,-1e9];cs.forEach(c=>{const w=xf(wo(i),c);for(let k=0;k<3;k++){l[k]=Math.min(l[k],w[k]);h[k]=Math.max(h[k],w[k]);lo[k]=Math.min(lo[k],w[k]);hi[k]=Math.max(hi[k],w[k]);}});per.push({node:i,mesh:n.mesh,name:n.name,lo:l,hi:h,area:(h[0]-l[0])*(h[1]-l[1])});});});return{lo,hi,per};}
const LID=100,BASE=70;
const lid=bbox(subtree(LID)), base=bbox(subtree(BASE));
const f=a=>a.map(v=>+v.toFixed(4));
console.log('LID  bbox min',f(lid.lo),'max',f(lid.hi),'size',f(lid.hi.map((v,k)=>v-lid.lo[k])));
console.log('BASE bbox min',f(base.lo),'max',f(base.hi),'size',f(base.hi.map((v,k)=>v-base.lo[k])));
// hinge: where lid bottom meets base back. world X axis. point:
const hingeY = Math.min(lid.lo[1], base.hi[1]) + 0.0; // near 0
const hingeZ = lid.hi[2]; // lid front-most edge (max Z) = bottom of screen near base back
console.log('\nHINGE point (world) ~ ( 0,', (+ (0)).toFixed(4),',', (+hingeZ).toFixed(4),')  [axis = world X]');
console.log('  (lid.lo.y',lid.lo[1].toFixed(4),' base.hi.y',base.hi[1].toFixed(4),' lid.maxZ',lid.hi[2].toFixed(4),')');
// open angle from lid lean (front glass plane). Use largest-area lid mesh (the screen panel)
const glass = lid.per.filter(m=>m.area>0.02).sort((a,b)=>b.area-a.area)[0];
console.log('\nlargest lid panel (screen-ish): node',glass.node,'mesh',glass.mesh,'name',JSON.stringify(glass.name),'size',f([glass.hi[0]-glass.lo[0],glass.hi[1]-glass.lo[1],glass.hi[2]-glass.lo[2]]));
console.log('  Z range',glass.lo[2].toFixed(4),'..',glass.hi[2].toFixed(4),' Y range',glass.lo[1].toFixed(4),'..',glass.hi[1].toFixed(4));
const dz=glass.hi[2]-glass.lo[2], dy=glass.hi[1]-glass.lo[1];
const tilt=Math.atan2(dz,dy)*180/Math.PI;
console.log('  lid tilt from vertical ~',tilt.toFixed(1),'deg => OPEN ANGLE ~',(90+tilt).toFixed(1),'deg');
console.log('\nDISPLAY (for Html/emissive plane), world:');
console.log('  center ~ ( 0,',((lid.lo[1]+lid.hi[1])/2).toFixed(4),',',((glass.lo[2]+glass.hi[2])/2).toFixed(4),')');
console.log('  size ~ W',(lid.hi[0]-lid.lo[0]).toFixed(3),' H',(lid.hi[1]-lid.lo[1]).toFixed(3));
