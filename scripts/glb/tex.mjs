// Default target is the optimized GLB; the original 8.3 MB `macbook.glb` was
// removed from the repo (it shipped to production unreferenced). Pass a path as argv[2].
import fs from 'node:fs';
const buf=fs.readFileSync(process.argv[2] || 'public/models/macbook-opt.glb');
let off=12,g=null;
while(off<buf.length){const len=buf.readUInt32LE(off),type=buf.readUInt32LE(off+4),ds=off+8;
  if(type===0x4e4f534a)g=JSON.parse(Buffer.from(buf.subarray(ds,ds+len)).toString('utf8'));
  off=ds+len+((4-(len%4))%4);}
const sizes={0:'512x512',1:'512x512',2:'256x256',3:'256x256',4:'256x256',5:'256x256',6:'512x512',7:'256x256',8:'256x256',9:'256x256'};
console.log('=== TEXTURE -> IMAGE -> RES ===');
(g.textures||[]).forEach((t,i)=>{
  console.log(`texture ${i} -> image ${t.source} (${g.images[t.source].name}) ${sizes[t.source]||'?'} mime=${g.images[t.source].mimeType||'png'}`);
});
console.log('\n=== sampler ===',JSON.stringify(g.samplers,null,0));
// total image bytes
let tot=0;(g.images||[]).forEach(im=>{if(im.bufferView!=null)tot+=g.bufferViews[im.bufferView].byteLength;});
console.log('\ntotal embedded image bytes:',(tot/1024/1024).toFixed(2),'MB');
// estimate geometry bytes = total bin - images
console.log('approx geometry+index bytes:', ((8283856-tot)/1024/1024).toFixed(2),'MB');
// count meshes with >1 UV set
let multi=0,uvbytes=0;
(g.meshes||[]).forEach(m=>m.primitives.forEach(p=>{
  const extra=['TEXCOORD_1','TEXCOORD_2','TEXCOORD_3'].filter(k=>p.attributes[k]!=null).length;
  if(extra>0){multi++; const v=g.accessors[p.attributes.POSITION].count; uvbytes+=v*extra*8;}
}));
console.log(`meshes with extra UV sets (TEXCOORD_1..3): ${multi}, wasted ~${(uvbytes/1024/1024).toFixed(2)}MB of UV data`);
