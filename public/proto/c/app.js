import { animate, stagger, utils, svg } from '../vendor/anime.esm.min.js';
import * as THREE from '../vendor/three.min.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
const lerp = (a, b, t) => a + (b - a) * t;

/* ================= screens and chrome ================= */
const scr = $$('.scr');
const steps = $$('#steps li');
const THEME = [
  { fg: '#efeadf', mut: 'rgba(239,234,223,.5)', line: 'rgba(239,234,223,.2)', tick: '#3ee38f', bg: '#0b0c10' },
  { fg: '#0b0c10', mut: 'rgba(11,12,16,.5)', line: 'rgba(11,12,16,.2)', tick: '#0b8f4d', bg: '#efeadf' },
  { fg: '#f4f3ff', mut: 'rgba(244,243,255,.62)', line: 'rgba(244,243,255,.28)', tick: '#d6ff3d', bg: '#2a3bff' },
  { fg: '#0b0c10', mut: 'rgba(11,12,16,.58)', line: 'rgba(11,12,16,.24)', tick: '#0b0c10', bg: '#d6ff3d' },
  { fg: '#ebf1e6', mut: 'rgba(235,241,230,.55)', line: 'rgba(235,241,230,.2)', tick: '#3ee38f', bg: '#0d2a20' },
  { fg: '#0b0c10', mut: 'rgba(11,12,16,.62)', line: 'rgba(11,12,16,.26)', tick: '#0b0c10', bg: '#ff4a1c' },
];
const NAMES = ['ask()', 'search_projects()', 'open("switchboard")', 'run_eval()', 'read_experience()', 'final_answer()'];
let cur = 0, busy = false, seen = 0;

function chrome(i) {
  const t = THEME[i], r = document.documentElement.style;
  r.setProperty('--cfg', t.fg); r.setProperty('--cmut', t.mut); r.setProperty('--cline', t.line);
  r.setProperty('--ctick', t.tick); r.setProperty('--cbg', t.bg);
  document.body.dataset.s = i;
  $('meta[name="theme-color"]').content = t.bg;
  seen = Math.max(seen, i);
  steps.forEach((li, j) => { li.classList.toggle('cur', j === i); li.classList.toggle('done', j < i || (j <= seen && j !== i)); });
  $('#rcur').innerHTML = `<b>${String(i + 1).padStart(2, '0')}/06</b> <span>${NAMES[i]}</span>`;
  $('#rnum').textContent = `step ${i + 1} of 6`;
}

/* clip-path card: a rect in percent of the screen, with a radius */
const clip = (el, t, r, b, l, rad) => {
  const v = `inset(${t}% ${r}% ${b}% ${l}% round ${rad}px)`;
  el.style.clipPath = v; el.style.webkitClipPath = v;
};
const unclip = el => { el.style.clipPath = ''; el.style.webkitClipPath = ''; };
const narrow = () => innerWidth < 760;

function go(to) {
  to = Math.max(0, Math.min(scr.length - 1, to));
  if (busy || to === cur || ovOpen) return;
  const from = cur, A = scr[from], B = scr[to], fwd = to > from;
  cur = to;
  if (reduce || !fwd) chrome(to);
  SECT[from].leave?.();
  if (reduce) {
    A.classList.remove('on'); B.classList.add('on'); SECT[to].show(); return;
  }
  busy = true;
  const side = narrow() ? 7 : 18, cardH = narrow() ? 26 : 30;
  const shadeA = $('.shade', A), shadeB = $('.shade', B);
  B.classList.add('on');
  if (fwd) {
    SECT[to].prep();
    const chip = $('.chip', B); chip.classList.remove('ok');
    A.style.zIndex = 1; B.style.zIndex = 2;
    const p = { t: 0 };
    utils.set(chip, { opacity: 1 });
    // phase 1: a card rises from below with the tool call on it
    animate(p, {
      t: [0, 1], duration: 380, ease: 'outCubic',
      onUpdate: () => {
        const top = lerp(104, 100 - cardH - 14, p.t), bot = lerp(-cardH - 4, 14, p.t);
        clip(B, top, side, bot, side, 26);
        chip.style.top = (top + (100 - bot)) / 2 + '%';
      },
    });
    animate(A, { scale: [1, .93], duration: 1000, ease: 'inOutQuart' });
    if (shadeA) animate(shadeA, { opacity: [0, .5], duration: 1000, ease: 'inOutQuart' });
    if (A === scr[0]) animate($('.in', A), { opacity: [1, .35], duration: 900, ease: 'inOutQuart' });
    setTimeout(() => {
      chip.classList.add('ok');
      setTimeout(() => { if (cur === to) chrome(to); }, 240);
      // phase 2: the card expands to fill the screen
      const q = { t: 0 }, top0 = 100 - cardH - 14;
      animate(q, {
        t: [0, 1], duration: 620, ease: 'inOutQuart',
        onUpdate: () => {
          const top = lerp(top0, 0, q.t), bot = lerp(14, 0, q.t), s = lerp(side, 0, q.t);
          clip(B, top, s, bot, s, lerp(26, 0, q.t));
          chip.style.top = (top + (100 - bot)) / 2 + '%';
        },
        onComplete: done,
      });
      animate(chip, { opacity: [1, 0], scale: [1, .9], delay: 260, duration: 300, ease: 'outQuad' });
      setTimeout(() => SECT[to].play(), 330);
    }, 470);
  } else {
    B.style.zIndex = 1; A.style.zIndex = 2;
    SECT[to].show();
    const p = { t: 0 };
    animate(p, {
      t: [0, 1], duration: 720, ease: 'inOutQuart',
      onUpdate: () => {
        const e = p.t, top = lerp(0, 104, e), bot = lerp(0, -cardH, e), s = lerp(0, side, Math.min(1, e * 2));
        clip(A, top, s, bot, s, lerp(0, 26, Math.min(1, e * 3)));
      },
      onComplete: done,
    });
    animate(B, { scale: [.93, 1], duration: 720, ease: 'inOutQuart' });
    if (shadeB) animate(shadeB, { opacity: [.5, 0], duration: 720, ease: 'inOutQuart' });
    if (B === scr[0]) animate($('.in', B), { opacity: [.35, 1], duration: 720, ease: 'inOutQuart' });
  }
  function done() {
    A.classList.remove('on'); unclip(A); unclip(B);
    utils.set(A, { scale: 1 }); if (shadeA) utils.set(shadeA, { opacity: 0 });
    if (A === scr[0]) utils.set($('.in', A), { opacity: 1 });
    A.style.zIndex = B.style.zIndex = '';
    setTimeout(() => {
      busy = false;
      if (pend) { const d = pend; pend = 0; go(cur + d); }
    }, 120);
  }
}
window.__deck = { go, get cur() { return cur; }, get busy() { return busy; } };

/* ---- input: one screen per gesture ---- */
let lastWheel = 0, acc = 0, locked = false, pend = 0;
addEventListener('wheel', e => {
  if (ovOpen) return;
  e.preventDefault();
  const now = performance.now(), gap = now - lastWheel; lastWheel = now;
  // a mouse notch after a pause is a new gesture: queue it if a move is running
  const notch = Math.abs(e.deltaY) >= 50 && gap > 90;
  if (notch && busy) { pend = Math.sign(e.deltaY); locked = true; return; }
  // ignore the inertia tail of a gesture until the wheel goes quiet
  if (locked && !notch && (busy || gap < 200)) return;
  locked = false;
  if (gap > 220) acc = 0;
  acc += e.deltaY;
  if (Math.abs(acc) > 28) { const dir = Math.sign(acc); acc = 0; locked = true; go(cur + dir); }
}, { passive: false });

let ty = null, tx = null;
addEventListener('touchstart', e => { if (ovOpen) return; ty = e.touches[0].clientY; tx = e.touches[0].clientX; }, { passive: true });
addEventListener('touchend', e => {
  if (ovOpen || ty === null) return;
  const dy = ty - e.changedTouches[0].clientY, dx = tx - e.changedTouches[0].clientX; ty = null;
  if (Math.abs(dy) > 44 && Math.abs(dy) > Math.abs(dx)) go(cur + Math.sign(dy));
}, { passive: true });
addEventListener('keydown', e => {
  const typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName);
  if (ovOpen) { if (e.key === 'Escape') closeOv(); return; }
  if (e.key === '/' && !typing) { e.preventDefault(); openOv(); return; }
  if (typing) { if (e.key === 'Escape') document.activeElement.blur(); return; }
  if (['ArrowDown', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); go(cur + 1); }
  else if (['ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); go(cur - 1); }
  else if (e.key === 'Home') go(0); else if (e.key === 'End') go(scr.length - 1);
});
$$('[data-go]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); go(+b.dataset.go); }));

/* ================= helpers ================= */
function count(el, dur = 1500) {
  const to = +el.dataset.count, from = +(el.dataset.from || 0), dec = +el.dataset.dec, o = { v: from };
  if (reduce) { el.textContent = to.toFixed(dec); return; }
  el.textContent = from.toFixed(dec);
  animate(o, { v: to, duration: dur, ease: 'outExpo', onUpdate: () => el.textContent = o.v.toFixed(dec) });
}
function fills(list, delay = 0, dur = 1300) {
  if (reduce) { list.forEach(f => utils.set(f, { scaleX: +f.dataset.w })); return; }
  animate(list, { scaleX: el => [0, +el.dataset.w], duration: dur, delay: stagger(110, { start: delay }), ease: 'outExpo' });
}
function rise(list, start = 0, step = 70) {
  if (reduce || !list.length) return;
  animate(list, { opacity: [0, 1], y: [36, 0], duration: 900, delay: stagger(step, { start }), ease: 'outExpo' });
}
function splitLetters(el) {
  const nodes = [...el.childNodes]; el.textContent = '';
  for (const n of nodes) {
    const cls = n.nodeType === 1 ? n.className : '';
    for (const word of n.textContent.split(/(\s+)/)) {
      if (!word) continue;
      if (/^\s+$/.test(word)) { el.append(' '); continue; }
      const w = document.createElement('span'); w.className = 'w' + (cls ? ' ' + cls : '');
      w.innerHTML = [...word].map(c => `<span class="c">${c}</span>`).join('');
      el.append(w);
    }
  }
  return $$('.c', el);
}
function assemble(cs, start = 0, step = 30) {
  if (reduce) return;
  animate(cs, {
    opacity: [0, 1], y: () => [utils.random(-70, 70) + '%', '0%'], x: () => [utils.random(-30, 30) + '%', '0%'],
    rotate: () => [utils.random(-30, 30), 0], scale: [.6, 1], duration: 820, delay: stagger(step, { start }), ease: 'outExpo',
  });
}

/* ================= 1 · projects ================= */
const rows = $$('#plist .row');
/* ================= 2 · switchboard ================= */
const s2 = scr[2], lp = $('#lp'), dot = $('#dot'), nds = $$('.nd', s2), lcap = $('#lcap');
const CAPS = ['Read the customer, pick the next tool call.', 'A second model call re-reads the policy.', 'Code around every tool call catches invented IDs.', 'Hand over only when no policy step is left open.'];
const L = lp.getTotalLength(), NODE_AT = [0, 380, 380 + Math.PI * 125, 760 + Math.PI * 125];
let loopAnim = null, lastNode = -1;
function placeDot(t) {
  const d = t * L, pt = lp.getPointAtLength(d);
  dot.setAttribute('cx', pt.x); dot.setAttribute('cy', pt.y);
  let n = -1; NODE_AT.forEach((a, i) => { if (Math.abs(d - a) < 46 || Math.abs(d - L - a) < 46) n = i; });
  if (n !== -1 && n !== lastNode) { lastNode = n; lcap.textContent = CAPS[n]; }
  nds.forEach((g, i) => g.classList.toggle('on', i === n));
}
/* ================= 3 · race ================= */
const race = $$('#race .rr');
let sortTimer = 0;
function raceOrder(sorted) {
  const order = race.map((r, i) => i);
  if (sorted) order.sort((a, b) => +race[b].dataset.v - +race[a].dataset.v);
  order.forEach((ri, pos) => {
    const r = race[ri], shift = (pos - ri) * 100;
    $('.rk', r).textContent = String(pos + 1).padStart(2, '0');
    if (reduce || !sorted) utils.set(r, { y: shift + '%' });
    else animate(r, { y: shift + '%', duration: 900, delay: pos * 40, ease: 'inOutQuart' });
  });
}

/* ================= 5 · hire ================= */
const hireC = splitLetters($('#hireH'));

const SECT = [
  { prep() {}, play() {}, show() {} },
  {
    prep() { if (!reduce) utils.set(rows, { opacity: 0, y: 40 }); },
    play() { rise(rows, 0, 65); $$('[data-count]', scr[1]).forEach(el => count(el, 1600)); },
    show() { utils.set(rows, { opacity: 1, y: 0 }); },
  },
  {
    prep() {
      if (reduce) return;
      utils.set($$('[data-in]', s2), { opacity: 0 }); utils.set($('.big', s2), { opacity: 0 });
      utils.set($$('.f', s2), { scaleX: 0 });
      loopAnim?.pause();
    },
    play() {
      if (!reduce) animate($('.big', s2), { opacity: [0, 1], scale: [.85, 1], duration: 1000, ease: 'outExpo' });
      $$('[data-count]', s2).forEach(el => count(el, 1700));
      rise($$('[data-in]', s2), 60, 60);
      fills($$('.f', s2), 400);
      if (reduce) { placeDot(0); return; }
      const dr = svg.createDrawable(lp);
      animate(dr, { draw: ['0 0', '0 1'], duration: 1100, delay: 200, ease: 'inOutQuad' });
      const o = { t: 0 };
      loopAnim?.pause();
      loopAnim = animate(o, { t: [0, 1], duration: 6400, loop: true, ease: 'linear', delay: 900, onUpdate: () => placeDot(o.t) });
    },
    show() { if (!reduce) loopAnim?.play(); },
    leave() { loopAnim?.pause(); },
  },
  {
    prep() {
      clearTimeout(sortTimer); raceOrder(false);
      if (reduce) return;
      utils.set($$('.f', scr[3]), { scaleX: 0 }); utils.set($$('[data-in]', scr[3]), { opacity: 0 });
      utils.set(race, { opacity: 0 });
    },
    play() {
      rise($$('[data-in]', scr[3]), 0, 90);
      if (!reduce) animate(race, { opacity: [0, 1], duration: 500, delay: stagger(60), ease: 'outQuad' });
      fills($$('.f', scr[3]), 150, 1500);
      $$('[data-count]', scr[3]).forEach(el => count(el, 1500));
      if (reduce) { raceOrder(true); return; }
      sortTimer = setTimeout(() => raceOrder(true), 1750);
    },
    show() {},
  },
  {
    prep() { if (!reduce) utils.set($$('[data-in]', scr[4]), { opacity: 0 }); },
    play() { rise($$('[data-in]', scr[4]), 0, 80); $$('[data-count]', scr[4]).forEach(el => count(el, 1700)); },
    show() {},
  },
  {
    prep() { if (!reduce) { utils.set(hireC, { opacity: 0 }); utils.set($$('[data-in]', scr[5]), { opacity: 0 }); } },
    play() { assemble(hireC, 0, 55); rise($$('[data-in]', scr[5]), 520, 110); },
    show() {},
  },
];
// first paint of the later screens: final state, so a jump backwards always has content
if (reduce) { fills($$('.f')); raceOrder(true); placeDot(0); $$('[data-count]').forEach(el => count(el)); }

/* ================= 0 · three.js: projects and skills in an embedding space ================= */
const PROJ = [
  { n: 'Switchboard', f: '83.2%', sk: ['LangGraph', 'LoRA', 'GRPO', 'Go', 'Qwen3.5-4B', 'τ²-bench', 'Kafka', 'Kubernetes', 'Python', 'FastAPI'] },
  { n: 'Loopwise', f: '0 / 953', sk: ['TypeScript', 'Postgres', 'Promptfoo', 'MCP', 'OpenTelemetry'] },
  { n: 'Knowing When to Look', f: '57.1%', sk: ['scikit-learn', 'pandas', 'Python', 'LangGraph'] },
  { n: 'Rootline', f: '77.8%', sk: ['Go', 'Kafka', 'MCP', 'gRPC', 'Neo4j', 'Kubernetes', 'LangGraph'] },
  { n: 'Kist', f: '93%', sk: ['LiveKit', 'WebRTC', 'Sarvam', 'Postgres', 'OpenTelemetry', 'Python'] },
  { n: 'AgentProof', f: '50 / 64', sk: ['Qwen3.5-4B', 'MLX', 'LangGraph', 'FastAPI', 'Sentence Transformers'] },
];
const s0 = scr[0], canvas = $('#gl'), labelsEl = $('#labels');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0x000000, 0);
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(40, 1, .1, 100); cam.position.set(0, 0, 10);
const grp = new THREE.Group(); scene.add(grp);

function dotTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.32, 'rgba(255,255,255,.95)'); gr.addColorStop(.45, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const TEX = dotTex();
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const gauss = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

// project centres on a loose shell; skills sit between the projects that use them
const centres = PROJ.map((p, i) => {
  const a = i / PROJ.length * Math.PI * 2 + .4, y = (i % 2 ? .9 : -.8) + gauss() * .25;
  return new THREE.Vector3(Math.cos(a) * 2.5, y, Math.sin(a) * 1.6);
});
const skillNames = [...new Set(PROJ.flatMap(p => p.sk))];
const skillBase = skillNames.map(s => {
  const owners = PROJ.map((p, i) => p.sk.includes(s) ? i : -1).filter(i => i >= 0);
  const v = new THREE.Vector3(); owners.forEach(i => v.add(centres[i])); v.divideScalar(owners.length);
  const k = owners.length > 1 ? .55 : 1.05; v.multiplyScalar(owners.length > 1 ? .72 : 1);
  return v.add(new THREE.Vector3(gauss() * k * .5, gauss() * k * .55, gauss() * k * .5));
});

// the field: many small vectors clustered around the projects
const N = innerWidth < 760 ? 1300 : 2600;
const fp = new Float32Array(N * 3), fc = new Float32Array(N * 3);
const cPaper = new THREE.Color('#efeadf'), cCob = new THREE.Color('#5d6bff'), cAcid = new THREE.Color('#d6ff3d'), cVerm = new THREE.Color('#ff4a1c');
for (let i = 0; i < N; i++) {
  const free = i % 4 === 0, c = centres[i % centres.length], s = free ? 2.6 : .62;
  fp[i * 3] = (free ? 0 : c.x) + gauss() * s; fp[i * 3 + 1] = (free ? 0 : c.y) + gauss() * s * .8; fp[i * 3 + 2] = (free ? 0 : c.z) + gauss() * s;
  const col = i % 9 === 0 ? cCob : cPaper, k = .25 + rnd() * .45;
  fc[i * 3] = col.r * k; fc[i * 3 + 1] = col.g * k; fc[i * 3 + 2] = col.b * k;
}
const fg = new THREE.BufferGeometry();
fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); fg.setAttribute('color', new THREE.BufferAttribute(fc, 3));
const field = new THREE.Points(fg, new THREE.PointsMaterial({ size: .05, map: TEX, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
grp.add(field);

const base = [new THREE.Vector3(0, 0, 0), ...centres, ...skillBase];
const live = base.map(v => v.clone());
const NN = base.length, nPos = new Float32Array(NN * 3), nCol = new Float32Array(NN * 3), nSize = new Float32Array(NN);
const baseSize = base.map((v, i) => i === 0 ? .62 : i <= PROJ.length ? .3 : .15);
const setCol = (i, c) => { nCol[i * 3] = c.r; nCol[i * 3 + 1] = c.g; nCol[i * 3 + 2] = c.b; ng.attributes.ncol.needsUpdate = true; };
const ng = new THREE.BufferGeometry();
ng.setAttribute('position', new THREE.BufferAttribute(nPos, 3));
ng.setAttribute('ncol', new THREE.BufferAttribute(nCol, 3));
ng.setAttribute('size', new THREE.BufferAttribute(nSize, 1));
const nodeMat = new THREE.ShaderMaterial({
  uniforms: { map: { value: TEX }, scale: { value: 1 } },
  vertexShader: 'attribute float size; attribute vec3 ncol; uniform float scale; varying vec3 vC;' +
    'void main(){ vC = ncol; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * scale / -mv.z; gl_Position = projectionMatrix * mv; }',
  fragmentShader: 'uniform sampler2D map; varying vec3 vC;' +
    'void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vC * t.rgb, t.a);\n#include <colorspace_fragment>\n}',
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
});
const nodePts = new THREE.Points(ng, nodeMat); nodePts.frustumCulled = false; grp.add(nodePts);
base.forEach((v, i) => { nSize[i] = baseSize[i]; setCol(i, i === 0 ? cVerm : i <= PROJ.length ? cPaper : cCob); });
const nsx = new Float32Array(NN), nsy = new Float32Array(NN);

// edges: query to each project, then each project to its skills
const edges = [];
PROJ.forEach((p, i) => edges.push({ a: 0, b: 1 + i, c: cVerm, k: .95, p: 0 }));
PROJ.forEach((p, i) => p.sk.forEach(s => edges.push({ a: 1 + i, b: 1 + PROJ.length + skillNames.indexOf(s), c: cPaper, k: .34, p: 0 })));
const ep = new Float32Array(edges.length * 6), ec = new Float32Array(edges.length * 6);
const eg = new THREE.BufferGeometry();
eg.setAttribute('position', new THREE.BufferAttribute(ep, 3)); eg.setAttribute('color', new THREE.BufferAttribute(ec, 3));
const lines = new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
grp.add(lines);

// HTML labels for the projects, plus one for whichever skill the pointer is near
const plabels = PROJ.map((p, i) => { const d = document.createElement('div'); d.className = 'nl'; d.innerHTML = `${String(i + 1).padStart(2, '0')} ${p.n} <b>${p.f}</b>`; labelsEl.append(d); return d; });
const hover = document.createElement('div'); hover.className = 'nl sk'; labelsEl.append(hover);
const retrieved = PROJ.map(() => false);

const ptr = { x: 0, y: 0, nx: 0, ny: 0, on: false, world: new THREE.Vector3(0, 0, 0), local: new THREE.Vector3(99, 99, 99) };
s0.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  const b = s0.getBoundingClientRect();
  ptr.x = e.clientX - b.left; ptr.y = e.clientY - b.top; ptr.on = true;
  ptr.nx = ptr.x / b.width * 2 - 1; ptr.ny = -(ptr.y / b.height) * 2 + 1;
});
s0.addEventListener('pointerleave', () => { ptr.on = false; });
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), ndc = new THREE.Vector2();

let W = 1, H = 1, wide = true, nodeR = 6;
// how far the graph reaches from its centre, in its own units, at any turn
const LIT = base.slice(0, PROJ.length + 1);
const RH = Math.max(...LIT.map(v => Math.hypot(v.x, v.z))) * 1.12, RV = Math.max(...LIT.map(v => Math.abs(v.y))) * 1.12 + RH * Math.sin(.3);
function size() {
  W = s0.clientWidth; H = s0.clientHeight; wide = W >= 760;
  renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix();
  const sb = s0.getBoundingClientRect();
  const R = q => { const r = $(q).getBoundingClientRect(); return { l: r.left - sb.left, r: r.right - sb.left, t: r.top - sb.top, b: r.bottom - sb.top }; };
  const st = R('#status'), h = R('#h1');
  let l, r, t, b, cy;
  if (wide) {
    const ld = R('#lead'), cu = R('.s0 .cue');
    l = Math.max(h.r, ld.r, W * .55) + 48; r = W - 48 - Math.min(110, W * .07); t = st.b + 48; b = Math.min(cu.t - 24, H - 48);
    cy = (h.t + h.b) / 2;
  } else {
    l = 14; r = W - 14; t = st.b + 16; b = R('#ansTag').t - 18; cy = (t + b) / 2;
  }
  const bw = Math.max(40, r - l), bh = Math.max(40, b - t);
  const ppu = H / (2 * cam.position.z * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)));
  let k = Math.min(bw / 2 / RH, bh / 2 / RV) / ppu;
  k *= 1 / (1 + RH * k / cam.position.z) * .94; // nearer nodes project larger
  const half = RV * k * ppu * 1.06;
  cy = Math.min(Math.max(cy, t + half), b - half);
  if (bh < 2 * half) cy = (t + b) / 2;
  grp.scale.setScalar(k);
  grp.position.set(((l + r) / 2 - W / 2) / ppu, (H / 2 - cy) / ppu, 0);
  nodeMat.uniforms.scale.value = H * renderer.getPixelRatio() / 2 / Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * k;
  nodeR = Math.max(5, .3 * k * ppu * .5);
  blocks = ['#h1', '#heroForm', '#status', '#lead', '#ansTag', '.s0 .cue'].map(q => { const r = $(q).getBoundingClientRect(); return { left: r.left - sb.left - 8, right: r.right - sb.left + 8, top: r.top - sb.top - 6, bottom: r.bottom - sb.top + 6 }; });
  plabels.forEach(l => { l._w = 0; });
  if (reduce) draw(0);
}
addEventListener('resize', () => { size(); });

// labels stay on screen and hide where they would sit on the headline or the prompt
let blocks = [], placed = [];
const hits = (r, x, y, w) => x + w > r.left && x < r.right && y + 8 > r.top && y - 8 < r.bottom;
function placeLabel(el, sx, sy, self) {
  const w = el._w || (el._w = el.offsetWidth || 120), gap = 12 + nodeR;
  const clear = (x, y) => x >= 8 && x + w <= W - 8 && !blocks.some(r => hits(r, x, y, w)) && !placed.some(r => hits(r, x, y, w)) &&
    !nodeBoxes.some((r, j) => j !== self && hits(r, x, y, w));
  let x = null;
  for (const dy of [0, -18, 18, -34, 34]) {
    for (const cx of [sx + gap, sx - gap - w]) if (clear(cx, sy + dy)) { x = cx; sy += dy; break; }
    if (x !== null) break;
  }
  const hid = x === null;
  if (!hid) el.style.transform = `translate3d(${x.toFixed(1)}px,${(sy - 8).toFixed(1)}px,0)`;
  el.classList.toggle('hid', hid);
  if (!hid && el.classList.contains('on')) placed.push({ left: x - 6, right: x + w + 6, top: sy - 9, bottom: sy + 9 });
}
let nodeBoxes = [];
const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
let rotY = 0, rotX = 0, hovered = -1;
const popping = new Uint8Array(NN);
function draw(t) {
  // pointer pulls nearby nodes toward it
  if (ptr.on) {
    ndc.set(ptr.nx, ptr.ny); ray.setFromCamera(ndc, cam);
    if (ray.ray.intersectPlane(plane, ptr.world)) { ptr.local.copy(ptr.world); grp.worldToLocal(ptr.local); }
  }
  for (let i = 0; i < base.length; i++) {
    const b = base[i], l = live[i];
    l.set(b.x + Math.sin(t * .7 + i) * .05, b.y + Math.cos(t * .9 + i * 1.3) * .05, b.z);
    if (ptr.on && i > 0) {
      const d2 = tmp.copy(ptr.local).sub(l).lengthSq(), f = Math.exp(-d2 / 1.1) * .42;
      l.addScaledVector(tmp, f);
    }
    nPos[i * 3] = l.x; nPos[i * 3 + 1] = l.y; nPos[i * 3 + 2] = l.z;
  }
  ng.attributes.position.needsUpdate = true;
  // edges grow from their start node by p
  for (let e = 0; e < edges.length; e++) {
    const E = edges[e], A = live[E.a], B = live[E.b], k = E.p;
    const hot = hovered >= 0 && (E.a === hovered || E.b === hovered) ? 2.2 : 1;
    ep[e * 6] = A.x; ep[e * 6 + 1] = A.y; ep[e * 6 + 2] = A.z;
    ep[e * 6 + 3] = lerp(A.x, B.x, k); ep[e * 6 + 4] = lerp(A.y, B.y, k); ep[e * 6 + 5] = lerp(A.z, B.z, k);
    const w = E.k * Math.min(1, k * 3) * hot;
    ec[e * 6] = E.c.r * w; ec[e * 6 + 1] = E.c.g * w; ec[e * 6 + 2] = E.c.b * w;
    ec[e * 6 + 3] = E.c.r * w * .55; ec[e * 6 + 4] = E.c.g * w * .55; ec[e * 6 + 5] = E.c.b * w * .55;
  }
  eg.attributes.position.needsUpdate = true; eg.attributes.color.needsUpdate = true;
  // camera-ish motion: slow turn plus pointer parallax
  rotY += ((t * .06 + (ptr.on ? ptr.nx * .5 : 0)) - rotY) * .05;
  rotX += (((ptr.on ? -ptr.ny * .25 : 0) + .18) - rotX) * .05;
  grp.rotation.set(rotX, rotY, 0);
  nSize[0] = baseSize[0] * (1 + Math.sin(t * 2.4) * .08);
  grp.updateMatrixWorld();
  // labels and hover
  let best = -1, bd = wide ? 46 : 0;
  for (let i = 0; i < NN; i++) {
    tmp2.copy(live[i]); grp.localToWorld(tmp2); tmp2.project(cam);
    nsx[i] = (tmp2.x * .5 + .5) * W; nsy[i] = (-tmp2.y * .5 + .5) * H;
    if (ptr.on && i > 0) { const d = Math.hypot(nsx[i] - ptr.x, nsy[i] - ptr.y); if (d < bd) { bd = d; best = i; } }
  }
  // the lit nodes (query and projects) are kept clear of every label
  nodeBoxes = [];
  for (let i = 0; i <= PROJ.length; i++) { const r = i ? nodeR : nodeR * 1.8; nodeBoxes.push({ left: nsx[i] - r, right: nsx[i] + r, top: nsy[i] - r, bottom: nsy[i] + r }); }
  placed = [];
  for (let i = 1; i <= PROJ.length; i++) placeLabel(plabels[i - 1], nsx[i], nsy[i], i);
  if (best !== hovered) {
    hovered = best;
    for (let i = 1; i < NN; i++) if (!popping[i]) nSize[i] = baseSize[i] * (i === best ? 1.9 : 1);
    if (best > PROJ.length) { hover.textContent = skillNames[best - 1 - PROJ.length]; hover.classList.add('on'); } else hover.classList.remove('on');
  }
  ng.attributes.size.needsUpdate = true;
  if (best > PROJ.length) placeLabel(hover, nsx[best], nsy[best], best);
  renderer.render(scene, cam);
}

const t0 = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const need = (cur === 0 || (busy && scr[0].classList.contains('on'))) && !ovOpen;
  if (!need) return;
  draw((now - t0) / 1000);
}
size();

/* retrieval: lines form from the query to each project, then to their skills */
function retrieve(start) {
  edges.forEach((E, i) => {
    const pj = E.a === 0 ? E.b - 1 : E.a - 1;
    const delay = E.a === 0 ? start + pj * 230 : start + 420 + pj * 230 + (i % 7) * 60;
    if (reduce) { E.p = 1; return; }
    animate(E, { p: [0, 1], duration: E.a === 0 ? 650 : 520, delay, ease: 'outCubic' });
  });
  PROJ.forEach((p, i) => {
    const on = () => {
      retrieved[i] = true; plabels[i].classList.add('on');
      setCol(i + 1, cAcid);
      if (!reduce) {
        const o = { s: 1.9 }; popping[i + 1] = 1;
        animate(o, { s: 1, duration: 700, ease: 'outElastic(1,.6)', onUpdate: () => { nSize[i + 1] = baseSize[i + 1] * o.s * (hovered === i + 1 ? 1.9 : 1); }, onComplete: () => { popping[i + 1] = 0; } });
      }
    };
    reduce ? on() : setTimeout(on, start + i * 230 + 520);
  });
}

/* ================= 0 · the scripted run ================= */
const heroQ = $('#heroQ'), status = $('#status'), stText = $('#stText'), planEms = $$('#plan em');
const h1 = $('#h1'), h1c = splitLetters(h1), QUESTION = heroQ.value;
let typing = false;
async function intro() {
  if (reduce) { planEms.forEach(e => e.classList.add('ok')); retrieve(0); draw(0); return; }
  requestAnimationFrame(frame);
  utils.set(h1c, { opacity: 0 }); utils.set(['#lead', '.cue', '#ansTag'], { opacity: 0 });
  heroQ.value = ''; heroQ.classList.add('typing'); typing = true;
  stText.textContent = 'waiting for a question';
  await wait(120);
  for (let i = 1; i <= QUESTION.length && typing; i++) { heroQ.value = QUESTION.slice(0, i); await wait(14); }
  typing = false; heroQ.classList.remove('typing'); heroQ.value = QUESTION;
  await wait(60);
  const run = $('#heroForm .run'); run.classList.add('press'); await wait(120); run.classList.remove('press');
  status.classList.add('busy'); stText.textContent = 'running · plan';
  retrieve(0);
  animate('#ansTag', { opacity: [0, 1], x: [-10, 0], duration: 450, ease: 'outQuad' });
  assemble(h1c, 0, 18);
  const caret = document.createElement('span'); caret.className = 'caret'; $$('.w', h1).at(-1).append(caret);
  for (const em of planEms) { await wait(90); em.classList.add('ok'); }
  stText.textContent = 'retrieved 6 projects · ' + skillNames.length + ' skills';
  await wait(Math.max(0, h1c.length * 18 + 300 - planEms.length * 90));
  status.classList.remove('busy'); stText.textContent = 'done · 5 tool calls planned';
  rise(['#lead', '.cue'], 0, 120);
}
heroQ.addEventListener('focus', () => { if (typing) { typing = false; heroQ.classList.remove('typing'); heroQ.value = QUESTION; } heroQ.select(); });
heroQ.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#heroForm').requestSubmit(); } });
$('#heroForm').addEventListener('submit', e => { e.preventDefault(); const v = heroQ.value.trim(); if (!v) return; heroQ.blur(); openOv(v, v === QUESTION ? QA[0] : null); });

/* ================= ask the agent (scripted against Hari's own answers) ================= */
const QA = [
  { q: 'Why should we hire you?', k: ['hire', 'hiring', 'worth', 'stand out', 'why you', 'pick you'], g: ['why', 'should', 'best', 'strong', 'good'],
    t: ['search projects for "baseline"', 'open switchboard results', 'open loopwise evals', 'compare each result with its baseline'],
    a: 'I ship agents that beat their baselines, and I show the file that proves it. My support agent solves 83.2% of unseen τ²-bench tasks against 70.0%. Of 953 numbers my CRM agent wrote, 0 lacked a source. I fine-tune Qwen3.5-4B for Switchboard too.' },
  { q: 'Who is Hari?', k: ['who is', 'who are', 'yourself', 'introduce', 'background', 'about you', 'about him', 'about hari'], g: ['who', 'about', 'intro', 'summary'],
    t: ['open about', 'open experience', 'open switchboard results'],
    a: "I'm Hari, an AI engineer in Chennai. I build agents that take actions, and I fine-tune open models for them. My support agent solves 83.2% of unseen τ²-bench tasks, where a single agent solves 70.0%. I'm open to full-time roles." },
  { q: 'How would you fit a forward-deployed role?', k: ['forward deployed', 'fde', 'clients', 'client work', 'customer facing'], g: ['client', 'customer', 'fit', 'role', 'deployed'],
    t: ['open experience', 'search about for "client"', 'open switchboard'],
    a: "I've done the forward-deployed job: client integrations and loyalty microsites for retail brands, about 177 PRs across 12 repos. I ask what the client needs, because clients often ask for one thing and need another. I build the agent and put a number on it." },
  { q: "What's the hardest bug you've fixed?", k: ['bug', 'bugs', 'hardest', 'debug*'], g: ['fix', 'fixed', 'broke', 'difficult', 'challenge*', 'problem'],
    t: ['open rootline', 'read the problem section', 'compare 0 of 6 with 77.8%'],
    a: "Rootline's first multi-agent version got 0 of 6 incidents right. The agents reasoned well. My tools reported when an edit was noticed instead of when it happened. I fixed the timestamps, and now it names the right root cause in 77.8% of runs." },
  { q: "What's a decision you would defend?", k: ['decision', 'defend', 'tradeoff', 'trade off', 'logistic', 'cve ranking'], g: ['choice', 'chose', 'simple', 'cve'],
    t: ['open knowing-when-to-look', 'open models/results/all.txt', 'compare the four models'],
    a: 'For CVE ranking I kept logistic regression. I tested it against sentence embeddings, gradient-boosted trees and a fine-tuned SecureBERT. At a 5% budget it caught 59.8% of attacks; the next best caught 47.4%. The simplest model won, so it ranks every day\'s new CVEs.' },
  { q: 'How do you evaluate an agent?', k: ['eval', 'evals', 'evaluate', 'evaluation', 'benchmark*', 'baseline*', 'know it works', 'metric*', 'test agents', 'test an agent', 'testing agents'], g: ['measure', 'score'],
    t: ['search projects for "evaluation"', 'open switchboard results', 'compare with baseline', 'open the checks-removed row'],
    a: 'I use the official split, hold back a dev set and write my targets before the test. The test runs once on a tagged commit, against a single agent with the same model and tools. Removing my code checks dropped Switchboard from 83.2% to 67%.' },
  { q: 'What did you fine-tune, and why?', k: ['fine tune', 'fine tuned', 'fine tuning', 'finetun*', 'lora', 'grpo', 'reinforcement', 'rl', 'a100', 'qwen*', 'train*'], g: ['model', 'gpu', 'tune'],
    t: ['open switchboard build notes', 'read the LoRA and GRPO setup', 'compare 98 of 100 with 71'],
    a: 'I fine-tune Qwen3.5-4B with LoRA on an A100, distilled from an open-weight teacher so the weights stay Apache 2.0. Untuned, it solved 98 of 100 tasks at least once but 71 every time. So I wrote a GRPO loop rewarded by the benchmark\'s database check.' },
  { q: 'How fast do you ship?', k: ['how fast', 'ship fast', 'speed', 'velocity', 'how long', 'how quickly'], g: ['fast', 'ship', 'quick*', 'deliver'],
    t: ['open rootline history', 'open kist history', 'count merged PRs'],
    a: "Fast. Rootline and Kist each went from first commit to merged PRs with green CI in one night. Switchboard's benchmark run, Go gateway, Kafka loop and Kubernetes setup took three working days." },
  { q: 'How do you stop an agent from making things up?', k: ['hallucinat*', 'made up', 'make things up', 'making things up', 'invent*', 'ground*', 'cite*', 'citation*'], g: ['source*', 'accura*', 'wrong', 'facts'],
    t: ['search projects for "source"', 'open loopwise checker', 'open agentproof results'],
    a: "I check it in code. Loopwise traces every number to a tool result or the user's words, and gives the agent one rewrite when one fails: 0 of 953 unsourced. AgentProof checks every quotation word for word. Rootline's short evidence IDs ended invented citations." },
  { q: 'Can your agents run in production?', k: ['production', 'prod', 'latency', 'reliab*', 'at scale', 'kubernetes'], g: ['scale', 'deploy*'],
    t: ['open conduit latency result', 'open kubernetes rollout result', 'open loopwise send path'],
    a: 'Yes. Conduit, my Go gateway, adds 1.7 ms at p50 with 64 users, against 76.7 ms for my Python version. Switchboard saw 0 of 8,142 requests fail during a Kubernetes rollout. Loopwise locks each campaign, so a retried batch sends each message once.' },
  { q: 'How do you handle prompt injection?', k: ['inject*', 'security', 'attack*', 'privacy', 'guardrail*', 'leak*'], g: ['safe*', 'guard*'],
    t: ['open rootline attack results', 'compare before and after', 'open kist privacy result'],
    a: 'I put the guarantee in code. In Rootline, planted log text changed 9 of 45 answers; with my defence, 0 of 45. Kist\'s model never hears about the loan until the caller proves identity, so 0 of 36 wrong-person calls leaked it.' },
  { q: 'What is Switchboard?', k: ['switchboard', 'support agent', 'tau', 'τ²', 'tau2'], g: [], w: 3,
    t: ['open switchboard', 'open bench/results/test.json'],
    a: 'Switchboard is my support agent that finishes the job: 83.2% of unseen τ²-bench tasks solved, against 70.0% for a single agent with the same model and tools. Telecom went from 63.1% to 89.4%, and my Go gateway adds 1.7 ms at p50 with 64 users.' },
  { q: 'What is Loopwise?', k: ['loopwise', 'crm', 'campaign*', 'marketing'], g: [], w: 3,
    t: ['open loopwise', 'open the live eval history'],
    a: 'Loopwise is a CRM agent that proposes campaigns, checks every number, and sends only after a person approves. 0 of 953 numbers lacked a source across 126 live runs, against 11 in the model\'s raw drafts. 126 of 126 live eval runs passed, at $0.0019 a request.' },
  { q: 'What is Rootline?', k: ['rootline', 'incident*', 'root cause', 'itbench', 'alert*'], g: [], w: 3,
    t: ['open rootline', 'open the ITBench results'],
    a: 'Rootline is an incident agent that names the cause: a Go tool server over MCP and gRPC, a Kafka correlator and a LangGraph investigator. It finds the right root cause on 77.8% of ITBench incidents, against 41.7% for a constant guess. 0 of 45 injection attacks worked.' },
  { q: 'What is Kist?', k: ['kist', 'voice', 'hinglish', 'loan*'], g: [], w: 3,
    t: ['open kist', 'open the call results'],
    a: 'Kist runs Hinglish loan calls. The model hears about the loan only after identity is confirmed, so 0 of 36 wrong-person calls leaked the debt. It handles 93% of the held-back simulated calls, against 73% for a prompt-only agent.' },
  { q: 'What is AgentProof?', k: ['agentproof', 'mlx', 'local model', 'quote*', 'quotation*'], g: [], w: 3,
    t: ['open agentproof', 'open reports/ANSWER_FINDINGS.md'],
    a: 'AgentProof answers with a local model and checks every quote. Qwen3.5-4B on MLX drafts, code checks every quotation, and hard cases escalate: 50 of 64 QA and extraction cases correct, against 38 of 64 for the local model alone.' },
  { q: 'What is Knowing When to Look?', k: ['knowing when to look', 'kwtl', 'cvss', 'epss', 'cve', 'cves', 'vulnerab*', 'exploit*'], g: [], w: 3,
    t: ['open knowing-when-to-look', 'open the day-one results'],
    a: 'Knowing When to Look ranks new CVEs on day one by who gets attacked first. It puts 57.1% of later-attacked CVEs in its top 5%, where CVSS gets 39.1% and EPSS 25.7%. AUC 0.909 against 0.797 for CVSS.' },
  { q: 'What is Conduit?', k: ['conduit', 'gateway', 'llm gateway'], g: ['golang'], w: 3,
    t: ['open conduit', 'open docs/adr/0009-go-data-plane.md'],
    a: 'Conduit is my Go gateway. It sits in front of the model and handles fallback, budgets that parallel requests cannot overspend, streaming and traces, and asks a smaller model first. At 64 users it adds 1.7 ms at p50 and 6.0 ms at p95, against 76.7 and 188.8 ms for my Python version.' },
  { q: "What's your stack?", k: ['stack', 'skills', 'skill', 'languages', 'tech', 'technologies', 'tools', 'frameworks', 'tooling', 'golang'], g: ['go', 'python', 'typescript', 'java', 'sql', 'pytorch', 'langgraph', 'use'],
    t: ['open résumé skills', 'group by languages, AI, backend and data'],
    a: 'Python, TypeScript, Go, Java and SQL. For agents: LangGraph, MCP, tool calling, RAG, and evals with Promptfoo and LLM judges. For models: LoRA fine-tuning, GRPO and PyTorch. On the backend: FastAPI, Kafka, gRPC, Kubernetes, PostgreSQL and Redis.' },
  { q: 'Where are you, and when can you start?', k: ['location', 'located', 'based', 'live', 'chennai', 'india', 'available', 'availability', 'when can', 'start date', 'join', 'notice period', 'graduat*', 'full time', 'open to'], g: ['where', 'when', 'city', 'start'],
    t: ['open about', 'open education'],
    a: "I'm in Chennai, India. I finish my B.Tech in computer science at SRM in 2027, and I'm looking for a full-time AI engineering role from 2027. Email me at hari.dharmaraj18@gmail.com." },
  { q: 'Where have you worked?', k: ['experience', 'internship*', 'intern', 'interned', 'worked', 'companies', 'work history', 'jobs'], g: ['where', 'work'],
    t: ['open experience', 'list roles, newest first'],
    a: "I've interned at four companies: Xeno as a forward-deployed engineer, TalbotIQ on an AI-assisted performance review platform, Apollo Tyres on a CAD workbench, and Tata Electronics, where I automated the weekly procurement report." },
  { q: 'What did you do at Xeno?', k: ['xeno'], g: [], w: 3,
    t: ['open experience/xeno', 'count merged PRs'],
    a: 'At Xeno I was a forward-deployed engineering intern. I shipped loyalty microsites and customer-data integrations for retail clients, about 177 PRs across 12 repos. I fixed a race condition with Redis locks tested under 100 concurrent operations, and shipped a call-consent channel with 5 zero-downtime schema migrations.' },
  { q: 'What did you do at TalbotIQ?', k: ['talbotiq', 'talbot*', 'performance review'], g: [], w: 3,
    t: ['open experience/talbotiq', 'open the pre-deployment checks'],
    a: 'At TalbotIQ I owned an AI-assisted performance review platform, from client requirements to deployment on GCP Cloud Run. Every AI output waits for a person to approve it. All 39 replay-eval cases stayed in scope, and 18 of 18 pre-deployment checks passed, including a prompt-injection role override.' },
  { q: 'What did you do at Apollo Tyres?', k: ['apollo', 'tyre*', 'tire*', 'cad', 'tread'], g: [], w: 3,
    t: ['open experience/apollo-tyres'],
    a: 'At Apollo Tyres I built a CAD workbench in Python, with FastAPI, ezdxf and Shapely, for designing and tuning tyre tread patterns.' },
  { q: 'What did you do at Tata Electronics?', k: ['tata', 'procurement', 'tableau', 'power bi', 'dashboard*'], g: [], w: 3,
    t: ['open experience/tata-electronics'],
    a: 'At Tata Electronics I automated the weekly procurement report in Python and built Tableau and Power BI dashboards.' },
];
const CHIPS = [0, 6, 5, 3, 9, 2];
const ov = $('#ov'), ovQ = $('#ovQ'), trace = $('#trace'), ans = $('#ans'), chipsEl = $('#chips');
let ovOpen = false, tok = 0, lastFocus = null;
CHIPS.forEach(i => { const b = document.createElement('button'); b.type = 'button'; b.textContent = QA[i].q; b.onclick = () => ask(QA[i].q, QA[i]); chipsEl.append(b); QA[i].chip = b; });

// whole words only; a key ending in * matches any word that starts with it
const norm = v => ' ' + v.toLowerCase().replace(/[^a-z0-9τ²]+/g, ' ').trim() + ' ';
const has = (s, k) => { const n = norm(k.replace('*', '')).slice(0, k.endsWith('*') ? -1 : undefined); return s.includes(n); };
function match(v) {
  const s = norm(v);
  let best = null, score = 0;
  for (const x of QA) {
    const sc = x.k.reduce((n, k) => n + (has(s, k) ? 2 * (x.w || 1) : 0), 0) + x.g.reduce((n, k) => n + (has(s, k) ? 1 : 0), 0);
    if (sc > score) { score = sc; best = x; }
  }
  // one generic word is not enough to answer on
  return score >= 2 ? best : null;
}
function openOv(q, hit) {
  if (ovOpen) { if (q) ask(q, hit); return; }
  ovOpen = true; lastFocus = document.activeElement; ov.hidden = false;
  if (!reduce) animate('#ovin', { opacity: [0, 1], y: [24, 0], duration: 500, ease: 'outExpo' });
  if (q) ask(q, hit); else { trace.innerHTML = ''; ans.innerHTML = ''; ovQ.value = ''; QA.forEach(x => x.chip?.classList.remove('on')); }
  setTimeout(() => { if (!q) ovQ.focus(); }, 30);
}
function closeOv() { ovOpen = false; ov.hidden = true; tok++; lastFocus?.focus?.({ preventScroll: true }); }
$('#ovx').onclick = closeOv;
ov.addEventListener('click', e => { if (e.target === ov) closeOv(); });
$('#askBtn').onclick = () => openOv();
$('#again').onclick = () => openOv();
$('#ovForm').addEventListener('submit', e => { e.preventDefault(); const v = ovQ.value.trim(); if (v) ask(v); });

async function ask(q, hit) {
  const my = ++tok, x = hit || match(q);
  ovQ.value = q;
  QA.forEach(y => y.chip?.classList.toggle('on', y === x));
  trace.innerHTML = ''; ans.innerHTML = '';
  const qd = document.createElement('div'); qd.className = 'q'; qd.textContent = '› ' + q; trace.append(qd);
  const steps = x ? x.t : ['search every project, result and role'];
  for (const s of steps) {
    if (my !== tok) return;
    const d = document.createElement('div'); d.className = 's'; d.innerHTML = `<i></i><span><b>tool</b> ${s}</span>`; trace.append(d);
    if (!reduce) animate(d, { opacity: [0, 1], x: [-10, 0], duration: 300, ease: 'outQuad' });
    await wait(420); if (my !== tok) return; d.classList.add('ok');
  }
  if (!x) {
    ans.innerHTML = '<span class="nomatch">That\'s outside what this run indexes. Try:</span>';
    const box = document.createElement('div'); box.className = 'chips nmchips';
    CHIPS.forEach(i => { const b = document.createElement('button'); b.type = 'button'; b.textContent = QA[i].q; b.onclick = () => ask(QA[i].q, QA[i]); box.append(b); });
    ans.append(box);
    return;
  }
  const words = x.a.split(' ');
  for (let i = 0; i < words.length; i++) {
    if (my !== tok) return;
    ans.innerHTML = words.slice(0, i + 1).join(' ') + '<span class="cur"></span>';
    await wait(26 + (i % 5) * 8);
  }
  ans.innerHTML = words.join(' ') + '<span class="src mono">Answered from his repos · <a href="https://github.com/HXRIkumar">GitHub ↗</a> · <a href="mailto:hari.dharmaraj18@gmail.com">email him ↗</a></span>';
}

/* ================= boot ================= */
chrome(0);
document.fonts.ready.then(() => { size(); intro(); });
