// Default target is the optimized GLB; the original 8.3 MB `macbook.glb` was
// removed from the repo (it shipped to production unreferenced). Pass a path as argv[2].
import fs from 'node:fs';

const path = process.argv[2] || 'public/models/macbook-opt.glb';
const buf = fs.readFileSync(path);

// ---- GLB header ----
const magic = buf.readUInt32LE(0);
const version = buf.readUInt32LE(4);
const totalLen = buf.readUInt32LE(8);
console.log('=== GLB HEADER ===');
console.log('magic         :', magic.toString(16), magic === 0x46546c67 ? '(glTF OK)' : '(BAD)');
console.log('version       :', version);
console.log('declared len  :', totalLen, 'actual file len:', buf.length);

// ---- chunks ----
let off = 12;
let json = null;
let binLen = 0;
const chunks = [];
while (off < buf.length) {
  const len = buf.readUInt32LE(off);
  const type = buf.readUInt32LE(off + 4);
  const typeStr = Buffer.from(buf.subarray(off + 8, off + 8 + 4)).toString(); // not exact but ok
  const dataStart = off + 8;
  if (type === 0x4e4f534a) { // JSON
    json = JSON.parse(Buffer.from(buf.subarray(dataStart, dataStart + len)).toString('utf8'));
    chunks.push(['JSON', len]);
  } else if (type === 0x004e4942) { // BIN
    binLen = len;
    chunks.push(['BIN', len, dataStart]);
  } else {
    chunks.push(['0x' + type.toString(16), len]);
  }
  off = dataStart + len + ((4 - (len % 4)) % 4);
}
console.log('\n=== CHUNKS ===');
for (const c of chunks) console.log(c[0], 'bytes:', c[1], (c[1]/1024/1024).toFixed(2)+'MB');

const g = json;
console.log('\n=== ASSET ===');
console.log(JSON.stringify(g.asset, null, 2));
console.log('extensionsUsed     :', g.extensionsUsed || '(none)');
console.log('extensionsRequired :', g.extensionsRequired || '(none)');

console.log('\n=== COUNTS ===');
const c = (k) => (g[k] ? g[k].length : 0);
for (const k of ['scenes','nodes','meshes','materials','textures','images','samplers','accessors','bufferViews','buffers','animations','skins','cameras'])
  console.log(k.padEnd(12), c(k));

// ---- meshes: names, primitives, tris/verts ----
console.log('\n=== MESHES (primitives, draw calls, geometry) ===');
let totalTris = 0, totalVerts = 0, totalPrims = 0;
const compCount = { SCALAR:1, VEC2:2, VEC3:3, VEC4:4, MAT2:4, MAT3:9, MAT4:16 };
(g.meshes || []).forEach((m, mi) => {
  console.log(`\n[mesh ${mi}] name="${m.name ?? ''}" primitives=${m.primitives.length}`);
  m.primitives.forEach((p, pi) => {
    totalPrims++;
    const posAcc = g.accessors[p.attributes.POSITION];
    const verts = posAcc ? posAcc.count : 0;
    let tris = 0;
    if (p.indices != null) {
      const idxAcc = g.accessors[p.indices];
      tris = Math.floor(idxAcc.count / 3);
    } else {
      tris = Math.floor(verts / 3);
    }
    totalTris += tris; totalVerts += verts;
    const matName = p.material != null ? (g.materials[p.material].name ?? '#'+p.material) : '(none)';
    const attrs = Object.keys(p.attributes).join(',');
    const mode = p.mode ?? 4;
    console.log(`   prim${pi}: verts=${verts} tris=${tris} mode=${mode} mat="${matName}" attrs=[${attrs}]`);
  });
});
console.log(`\nTOTAL: primitives(draw calls)=${totalPrims} verts=${totalVerts} tris=${totalTris}`);

// ---- nodes: hierarchy, names, transforms ----
console.log('\n=== NODES (hierarchy + transforms) ===');
const childOf = {};
(g.nodes||[]).forEach((n,i)=>{ (n.children||[]).forEach(ch=>childOf[ch]=i); });
(g.nodes || []).forEach((n, i) => {
  const t = n.translation ? `T[${n.translation.map(x=>x.toFixed(2))}]` : '';
  const r = n.rotation ? `R[${n.rotation.map(x=>x.toFixed(3))}]` : '';
  const s = n.scale ? `S[${n.scale.map(x=>x.toFixed(3))}]` : '';
  const mat = n.matrix ? 'MATRIX' : '';
  const mesh = n.mesh != null ? `mesh=${n.mesh}("${g.meshes[n.mesh].name??''}")` : '';
  const parent = childOf[i] != null ? `parent=${childOf[i]}` : 'ROOT';
  console.log(`[node ${i}] "${n.name??''}" ${parent} ${mesh} ${t}${r}${s}${mat} children=${JSON.stringify(n.children||[])}`);
});

// ---- materials ----
console.log('\n=== MATERIALS ===');
(g.materials || []).forEach((m, i) => {
  const pbr = m.pbrMetallicRoughness || {};
  const tex = [];
  if (pbr.baseColorTexture) tex.push('baseColor#'+pbr.baseColorTexture.index);
  if (pbr.metallicRoughnessTexture) tex.push('metalRough#'+pbr.metallicRoughnessTexture.index);
  if (m.normalTexture) tex.push('normal#'+m.normalTexture.index);
  if (m.occlusionTexture) tex.push('occlusion#'+m.occlusionTexture.index);
  if (m.emissiveTexture) tex.push('emissive#'+m.emissiveTexture.index);
  console.log(`[mat ${i}] "${m.name??''}" metal=${pbr.metallicFactor??1} rough=${pbr.roughnessFactor??1} baseColor=${JSON.stringify(pbr.baseColorFactor||[1,1,1,1])} emissive=${JSON.stringify(m.emissiveFactor||[0,0,0])} alphaMode=${m.alphaMode||'OPAQUE'} doubleSided=${!!m.doubleSided} tex=[${tex.join(',')}]`);
});

// ---- animations ----
console.log('\n=== ANIMATIONS ===');
if (!g.animations || !g.animations.length) console.log('(none)');
(g.animations || []).forEach((a, i) => {
  console.log(`[anim ${i}] "${a.name??''}" channels=${a.channels.length} samplers=${a.samplers.length}`);
  a.channels.forEach(ch => {
    console.log(`   target node=${ch.target.node}("${g.nodes[ch.target.node]?.name??''}") path=${ch.target.path}`);
  });
});

// ---- images: decode dimensions from embedded bufferViews ----
console.log('\n=== IMAGES / TEXTURES ===');
const binStart = chunks.find(c=>c[0]==='BIN')?.[2];
function pngSize(b){ return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; }
function jpegSize(b){
  let i = 2;
  while (i < b.length) {
    if (b[i] !== 0xFF) { i++; continue; }
    const marker = b[i+1];
    if (marker >= 0xC0 && marker <= 0xCF && marker !== 0xC4 && marker !== 0xC8 && marker !== 0xCC) {
      return { h: b.readUInt16BE(i+5), w: b.readUInt16BE(i+7) };
    }
    const len = b.readUInt16BE(i+2);
    i += 2 + len;
  }
  return { w:'?', h:'?' };
}
function npot(n){ return (n & (n-1)) !== 0; }
(g.images || []).forEach((img, i) => {
  let dim = {w:'?',h:'?'}, mime = img.mimeType || '?', bytes = '?';
  if (img.bufferView != null) {
    const bv = g.bufferViews[img.bufferView];
    const start = binStart + (bv.byteOffset||0);
    const data = buf.subarray(start, start + bv.byteLength);
    bytes = bv.byteLength;
    const isPng = data[0]===0x89 && data[1]===0x50;
    const isJpg = data[0]===0xFF && data[1]===0xD8;
    if (isPng) { dim = pngSize(data); mime='image/png'; }
    else if (isJpg) { dim = jpegSize(data); mime='image/jpeg'; }
  }
  const flagW = typeof dim.w==='number' && npot(dim.w) ? '⚠NPOT' : '';
  const flagH = typeof dim.h==='number' && npot(dim.h) ? '⚠NPOT' : '';
  console.log(`[img ${i}] "${img.name??''}" ${mime} ${dim.w}x${dim.h} ${flagW}${flagH} bytes=${bytes} (${typeof bytes==='number'?(bytes/1024).toFixed(0)+'KB':bytes})`);
});

// ---- bounding box from scene root POSITION accessors ----
console.log('\n=== BOUNDING BOX (from POSITION accessor min/max, local space) ===');
let gmin=[Infinity,Infinity,Infinity], gmax=[-Infinity,-Infinity,-Infinity];
(g.meshes||[]).forEach(m=>m.primitives.forEach(p=>{
  const a = g.accessors[p.attributes.POSITION];
  if (a && a.min && a.max){
    for(let k=0;k<3;k++){ gmin[k]=Math.min(gmin[k],a.min[k]); gmax[k]=Math.max(gmax[k],a.max[k]); }
  }
}));
console.log('min (local, un-transformed):', gmin.map(x=>x.toFixed(3)));
console.log('max (local, un-transformed):', gmax.map(x=>x.toFixed(3)));
console.log('size:', gmax.map((x,k)=>(x-gmin[k]).toFixed(3)));
console.log('NOTE: per-mesh local; true world bbox needs node transforms applied.');
