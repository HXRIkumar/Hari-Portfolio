import fs from 'node:fs';
const path=process.argv[2];const buf=fs.readFileSync(path);
let off=12,g=null;while(off<buf.length){const len=buf.readUInt32LE(off),t=buf.readUInt32LE(off+4),ds=off+8;if(t===0x4e4f534a)g=JSON.parse(Buffer.from(buf.subarray(ds,ds+len)).toString('utf8'));off=ds+len+((4-(len%4))%4);}
function mul(a,b){const o=new Array(16).fill(0);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s;}return o;}
function fromTRS(t,r,s){t=t||[0,0,0];r=r||[0,0,0,1];s=s||[1,1,1];const[x,y,z,w]=r;const x2=x+x,y2=y+y,z2=z+z;const xx=x*x2,xy=x*y2,xz=x*z2,yy=y*y2,yz=y*z2,zz=z*z2,wx=w*x2,wy=w*y2,wz=w*z2;const[sx,sy,sz]=s;return[(1-(yy+zz))*sx,(xy+wz)*sx,(xz-wy)*sx,0,(xy-wz)*sy,(1-(xx+zz))*sy,(yz+wx)*sy,0,(xz+wy)*sz,(yz-wx)*sz,(1-(xx+yy))*sz,0,t[0],t[1],t[2],1];}
function loc(n){return n.matrix?n.matrix:fromTRS(n.translation,n.rotation,n.scale);}
const par={};g.nodes.forEach((n,i)=>(n.children||[]).forEach(c=>par[c]=i));
const W=[];function wo(i){if(W[i])return W[i];W[i]=par[i]!=null?mul(wo(par[i]),loc(g.nodes[i])):loc(g.nodes[i]);return W[i];}g.nodes.forEach((_,i)=>wo(i));
function xf(m,p){const[x,y,z]=p;return[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];}
function meshYC(i){const n=g.nodes[i];if(n.mesh==null)return null;const a=g.accessors[g.meshes[n.mesh].primitives[0].attributes.POSITION];if(!a||!a.min)return null;const c1=xf(wo(i),[(a.min[0]+a.max[0])/2,a.min[1],(a.min[2]+a.max[2])/2]),c2=xf(wo(i),[(a.min[0]+a.max[0])/2,a.max[1],(a.min[2]+a.max[2])/2]);return(c1[1]+c2[1])/2;}
function bands(i){let lid=0,base=0;const st=[i];while(st.length){const c=st.pop();const y=meshYC(c);if(y!=null){if(y>0.04)lid++;else base++;}(g.nodes[c].children||[]).forEach(ch=>st.push(ch));}return{lid,base};}
// walk down the single chain until a node has >1 child (the split), print that and its children
function walk(i){
  let cur=i;
  while(true){
    const ch=g.nodes[cur].children||[];
    const b=bands(cur);
    if(ch.length!==1){ // branch or leaf
      console.log(`SPLIT NODE [${cur}] "${g.nodes[cur].name}" children=${ch.length} lid=${b.lid} base=${b.base}`);
      ch.forEach(c=>{const cb=bands(c);console.log(`   child [${c}] "${g.nodes[c].name}" lid=${cb.lid} base=${cb.base} ${cb.lid>0&&cb.base===0?'<== PURE LID SUBTREE':(cb.base>0&&cb.lid===0?'<== pure base':'<= MIXED')}`);});
      return ch;
    }
    cur=ch[0];
  }
}
// find first root
const root=g.nodes.map((_,i)=>i).find(i=>par[i]==null);
const kids=walk(root);
// For any MIXED child, walk further
kids.forEach(k=>{const b=bands(k); if(b.lid>0&&b.base>0){console.log('\n-- descend MIXED child',k,'--');walk(k);}});
