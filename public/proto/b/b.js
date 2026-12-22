import { animate, createTimeline, stagger, utils, svg } from '../vendor/anime.esm.min.js';
import * as THREE from '../vendor/three.min.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const secs = $$('.ch'), N = secs.length;
const meta = secs.map(s => ({ label: s.dataset.label, bg: s.dataset.bg, ink: s.dataset.ink, acc: s.dataset.acc, obj: !!$('.objslot', s) }));
const pad2 = n => String(n).padStart(2, '0');

/* ================= charts, built from the numbers ================= */
const NS = 'http://www.w3.org/2000/svg';
function svgEl(box, paths) {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '0 0 100 100'); s.setAttribute('preserveAspectRatio', 'none'); s.setAttribute('aria-hidden', 'true');
  paths.forEach(([d, cls]) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('class', cls); s.append(p); });
  box.append(s); return s;
}
function tag(box, cls, x, y, html, extra = '') {
  const e = document.createElement('span'); e.className = 'vz ' + cls; e.style.left = x + '%'; e.style.top = y + '%';
  if (extra) e.style.cssText += extra; e.innerHTML = html; box.append(e); return e;
}

// Switchboard: slope chart, single agent -> Switchboard
{
  const box = $('#vizSlope'); box.classList.add('slope');
  const Y = v => 12 + (92 - v) / 32 * 84, L = 22, R = 70;
  const rows = [
    { k: 'Telecom', a: 63.1, b: 89.4, c: 'mid', dy: 8 },
    { k: 'Airline', a: 65.0, b: 72.5, c: 'base', dy: -8 },
    { k: 'All tasks', a: 70.0, b: 83.2, c: 'hi', dy: 0 },
  ];
  svgEl(box, [[`M${L} 9V100M${R} 9V100`, 'rule'], ...rows.map(r => [`M${L} ${Y(r.a)}L${R} ${Y(r.b)}`, 'draw ' + r.c])]);
  tag(box, 'vz-ax mono', L, 0, 'Single agent'); tag(box, 'vz-ax mono', R, 0, 'Switchboard');
  rows.forEach(r => {
    const hi = r.c === 'hi' ? ' hi' : '';
    tag(box, 'vz-dot vz-in' + hi, L, Y(r.a), ''); tag(box, 'vz-dot vz-in' + hi, R, Y(r.b), '');
    tag(box, 'vz-l vz-in' + hi, L, Y(r.a), r.a.toFixed(1), `margin-top:${r.dy}px`);
    tag(box, 'vz-r vz-in' + hi, R, Y(r.b), `<b>${r.b.toFixed(1)}</b>${r.k}`);
  });
}
// Loopwise: how an answer ships
{
  const box = $('#vizFlow'); box.classList.add('flow');
  const A = [24, 26], B = [76, 26], C = [76, 80], D = [24, 80];
  svgEl(box, [
    [`M${A[0]} ${A[1]}H${B[0]}`, 'draw e'],
    [`M${B[0]} ${B[1]}V${C[1]}`, 'draw e'],
    [`M${C[0]} ${C[1]}H${D[0]}`, 'draw e'],
    [`M${B[0]} ${B[1] - 6}C${B[0]} -4 ${A[0]} -4 ${A[0]} ${A[1] - 6}`, 'draw loop'],
  ]);
  const arr = (x, y, deg) => tag(box, 'vz-arr vz-in', x, y, '', `--a:${deg}deg`);
  tag(box, 'vz-node vz-in', A[0], A[1], '<b>Agent drafts</b><span>from live CRM data</span>');
  arr(50, A[1], 0);
  tag(box, 'vz-node hi vz-in', B[0], B[1], '<b>Checker</b><span>traces every number</span>');
  arr(36, 3.2, 180); tag(box, 'vz-tag vz-in', 50, 10, 'fails → one rewrite, tools off');
  arr(B[0], 41, 90); tag(box, 'vz-tag k vz-in', 76, 59, '11 caught in drafts');
  tag(box, 'vz-node vz-in', C[0], C[1], '<b>A person</b><span>approves the campaign</span>');
  arr(50, C[1], 180);
  tag(box, 'vz-node vz-in', D[0], D[1], '<b>Send</b><span>once per message</span>');
}
// Knowing When to Look: share caught at a 5% budget
{
  const box = $('#vizBars'); box.classList.add('bars');
  const X = v => v / 62 * 82, rows = [{ k: 'This model', v: 57.1, hi: 1 }, { k: 'CVSS severity', v: 39.1 }, { k: 'EPSS forecast', v: 25.7 }];
  const ys = [26, 58, 90];
  svgEl(box, [['M0 0V100', 'rule'], ...rows.map((r, i) => [`M0 ${ys[i]}H${X(r.v)}`, 'draw bar' + (r.hi ? '' : ' dim')])]);
  rows.forEach((r, i) => {
    tag(box, 'vz-bl vz-in', 0, ys[i], r.k);
    tag(box, 'vz-bv vz-in' + (r.hi ? ' hi' : ''), X(r.v), ys[i], r.v.toFixed(1) + '%');
  });
}
const draws = secs.map(s => { const p = $$('.viz path.draw', s); return p.length ? svg.createDrawable(p) : []; });

/* ================= chrome ================= */
const prog = $('#prog');
secs.forEach((s, i) => {
  const b = document.createElement('button'); b.type = 'button';
  b.setAttribute('aria-label', `Chapter ${i + 1}: ${meta[i].label}`); b.onclick = () => go(i); prog.append(b);
});
function chrome(i) {
  document.documentElement.style.setProperty('--cink', meta[i].ink);
  $('meta[name="theme-color"]').content = meta[i].bg;
  document.documentElement.style.background = meta[i].bg;
  [...prog.children].forEach((b, j) => { b.classList.toggle('on', j === i); b.classList.toggle('past', j < i); b.toggleAttribute('aria-current', j === i); });
  const lab = $('#chLabel'), num = $('#chNum');
  lab.textContent = meta[i].label; num.textContent = pad2(i + 1);
  if (!reduce) animate([lab, num], { y: ['100%', '0%'], duration: 520, ease: 'outExpo', delay: stagger(40) });
}

/* ================= hero name: fit to the width ================= */
const nameEl = $('#name');
nameEl.innerHTML = [...nameEl.textContent].map(c => c === ' ' ? '<span class="c">&nbsp;</span>' : `<span class="c">${c}</span>`).join('');
function fitName() {
  const box = nameEl.parentElement;
  nameEl.style.fontSize = '100px';
  const w = nameEl.getBoundingClientRect().width;
  const cap = innerHeight * (innerWidth < 821 || innerWidth / innerHeight < .8 ? .2 : .36) / .78;
  nameEl.style.fontSize = Math.min(100 * box.clientWidth / w * .995, cap) + 'px';
}

/* ================= three.js: a lit cluster of connected nodes ================= */
const G = { ok: false };
try {
  const canvas = $('#gl');
  const dpr = Math.min(devicePixelRatio, 2);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: dpr < 2, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(32, 1, .1, 100); cam.position.z = 12;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x404040, 1.6));
  const key = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(-4, 6, 8); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 1.4); rim.position.set(5, -2, -6); scene.add(rim);

  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const P = [new THREE.Vector3()], size = [.34];
  const NN = 30;
  for (let i = 0; i < NN - 1; i++) {
    const y = 1 - (i + .5) / (NN - 1) * 2, r = Math.sqrt(1 - y * y), th = i * 2.39996;
    const rad = 1.25 + rnd() * .75;
    P.push(new THREE.Vector3(Math.cos(th) * r * rad, y * rad, Math.sin(th) * r * rad));
    size.push(i % 7 === 0 ? .2 : .07 + rnd() * .07);
  }
  const E = [], seen = new Set();
  const link = (a, b) => { const k = a < b ? a + '-' + b : b + '-' + a; if (a !== b && !seen.has(k)) { seen.add(k); E.push([a, b]); } };
  for (let i = 1; i < NN; i++) {
    P.map((p, j) => [p.distanceTo(P[i]), j]).sort((a, b) => a[0] - b[0]).slice(1, 3).forEach(([, j]) => link(i, j));
    if (i % 4 === 1) link(0, i);
  }
  const accIdx = new Set([0, 4, 11, 17, 23, 27]);
  const nodeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .26, metalness: .08 });
  const nodes = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), nodeMat, NN);
  const edgeMat = new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: .4, metalness: .05 });
  const edges = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true), edgeMat, E.length);
  const pulseMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const NP = 9, pulses = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), pulseMat, NP);
  const grp = new THREE.Group(); grp.add(nodes, edges, pulses); scene.add(grp);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sc = new THREE.Vector3();
  const Pc = P.map(p => p.clone());
  // closing state: the same nodes laid flat on a ring, so the edges read as chords
  const Rg = P.map((p, i) => i ? new THREE.Vector3(Math.cos(i / (NN - 1) * Math.PI * 2) * 2.05, 0, Math.sin(i / (NN - 1) * Math.PI * 2) * 2.05) : new THREE.Vector3());
  function layout(spread, ring = 0) {
    P.forEach((p, i) => { Pc[i].lerpVectors(p, Rg[i], ring).multiplyScalar(1 + spread); m4.compose(Pc[i], q.identity(), sc.setScalar(size[i])); nodes.setMatrixAt(i, m4); });
    E.forEach(([a, b], k) => {
      v.subVectors(Pc[b], Pc[a]); const len = v.length();
      q.setFromUnitVectors(up, v.normalize());
      m4.compose(new THREE.Vector3().addVectors(Pc[a], Pc[b]).multiplyScalar(.5), q, sc.set(.022, len, .022)); edges.setMatrixAt(k, m4);
    });
    nodes.instanceMatrix.needsUpdate = true; edges.instanceMatrix.needsUpdate = true;
  }
  layout(0, 0);
  const nbr = P.map(() => []); E.forEach(([a, b]) => { nbr[a].push(b); nbr[b].push(a); });
  const pul = Array.from({ length: NP }, (_, i) => ({ a: E[i * 3 % E.length][0], b: E[i * 3 % E.length][1], t: rnd() }));

  const cInk = new THREE.Color(), cAcc = new THREE.Color(), tmp = new THREE.Color();
  function paint(ink, acc) {
    cInk.set(ink); cAcc.set(acc); sig = '';
    for (let i = 0; i < NN; i++) nodes.setColorAt(i, accIdx.has(i) ? cAcc : cInk);
    nodes.instanceColor.needsUpdate = true; edgeMat.color.copy(cInk); pulseMat.color.copy(cAcc);
  }
  // S is the live state; anime tweens it during chapter changes
  const S = { x: 0, y: 0, s: 1, vis: 0, spread: 0, ring: 0, spin: 0, boost: 0 };
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  function visH() { return 2 * cam.position.z * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)); }
  function slot(i) {
    const el = $('.objslot', secs[i]); if (!el) return null;
    const r = el.getBoundingClientRect(), W = innerWidth, H = innerHeight, vh = visH();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    return { x: (cx / W - .5) * vh * cam.aspect, y: -(cy / H - .5) * vh, s: Math.min(r.width, r.height) / H * vh / 4.6 };
  }
  function resize() {
    sig = ''; renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
  }
  addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; tilt.tx = (e.clientX / innerWidth - .5); tilt.ty = (e.clientY / innerHeight - .5); });
  let lastSpread = 0, lastRing = 0, lastOp = -1, active = false, last = performance.now(), cleared = true, sig = '';
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (S.vis < .002 && !active) { if (!cleared) { renderer.clear(); cleared = true; } return; }
    cleared = false;
    const op = Math.min(1, S.vis * 1.4);
    if (Math.abs(op - lastOp) > .004) { canvas.style.opacity = op; lastOp = op; }
    if (reduce) { // nothing moves: draw only when the state changes
      const k = [S.x, S.y, S.s, S.vis, S.spread, S.ring, innerWidth, innerHeight].join();
      if (k === sig) return; sig = k;
    } else {
      tilt.x += (tilt.tx - tilt.x) * .06; tilt.y += (tilt.ty - tilt.y) * .06;
      S.spin *= Math.pow(.04, dt); S.boost *= Math.pow(.25, dt);
      grp.rotation.y += dt * (.16 + S.spin);
      grp.rotation.x = .25 + S.ring * .72 + tilt.y * .6; grp.rotation.z = -tilt.x * .25;
      pul.forEach((p, i) => {
        p.t += dt * (.55 + (i % 3) * .2) * (1 + S.boost * 3);
        if (p.t >= 1) { p.t = 0; const nx = nbr[p.b]; const n = nx[Math.floor(rnd() * nx.length)]; p.a = p.b; p.b = n; }
      });
    }
    pul.forEach((p, i) => { v.lerpVectors(Pc[p.a], Pc[p.b], p.t); m4.compose(v, q.identity(), sc.setScalar(.055)); pulses.setMatrixAt(i, m4); });
    pulses.instanceMatrix.needsUpdate = true;
    if (Math.abs(S.spread - lastSpread) > .0005 || Math.abs(S.ring - lastRing) > .0005) { layout(S.spread, S.ring); lastSpread = S.spread; lastRing = S.ring; }
    if (reduce) grp.rotation.x = .25 + S.ring * .72;
    grp.position.set(S.x + tilt.x * .25 * S.s, S.y - tilt.y * .2 * S.s, 0);
    grp.scale.setScalar(S.s * (.35 + .65 * S.vis));
    renderer.render(scene, cam);
  }
  Object.assign(G, { ok: true, S, slot, resize, paint, visH, setActive: a => active = a, frame });
} catch (err) { $('#gl').remove(); }

/* ================= entrances ================= */
function counters(s, fin) {
  $$('[data-count]', s).forEach(el => {
    const to = +el.dataset.count, from = +(el.dataset.from || 0), dec = +el.dataset.dec;
    if (fin) { el.textContent = to.toFixed(dec); return; }
    const o = { v: from }; el.textContent = from.toFixed(dec);
    animate(o, { v: to, duration: 1700, delay: 250, ease: 'outExpo', onUpdate: () => el.textContent = o.v.toFixed(dec) });
  });
}
function bits(s) { return { R: $$('[data-r]', s), L: $$('.ln>span', s), V: $$('.vz-in', s), C: s.id === 'c1' ? $$('#name .c') : [] }; }
function reset(i) {
  if (reduce) return;
  const s = secs[i], { R, L, V, C } = bits(s);
  const all = [...R, ...L, ...V, ...C]; if (all.length) utils.remove(all);
  if (R.length) utils.set(R, { opacity: 0 }); if (L.length) utils.set(L, { y: '105%' });
  if (V.length) utils.set(V, { opacity: 0 }); if (C.length) utils.set(C, { y: '100%' });
  if (draws[i].length) utils.set(draws[i], { draw: '0 0' });
}
function enter(i) {
  const s = secs[i], { R, L, V, C } = bits(s);
  if (s.id === 'c6' && !asked) setTimeout(() => cur === 5 && !asked && seed(), reduce ? 0 : 700);
  if (reduce) { counters(s, true); if (draws[i].length) utils.set(draws[i], { draw: '0 1' }); return; }
  if (L.length) animate(L, { y: ['105%', '0%'], duration: 950, delay: stagger(80), ease: 'outExpo' });
  if (C.length) animate(C, { y: ['100%', '0%'], duration: 1100, delay: stagger(45, { start: 120 }), ease: 'outExpo' });
  if (R.length) animate(R, { opacity: [0, 1], y: [22, 0], duration: 800, delay: stagger(55, { start: 140 }), ease: 'outExpo' });
  counters(s, false);
  if (draws[i].length) animate(draws[i], { draw: ['0 0', '0 1'], duration: 1100, delay: stagger(140, { start: 380 }), ease: 'inOutQuart' });
  if (V.length) animate(V, { opacity: [0, 1], duration: 500, delay: stagger(45, { start: 700 }), ease: 'outQuad' });
}

/* ================= the pager ================= */
let cur = 0, busy = false, quiet = 0;
const slab = $('#slab');
function show(i, on) { secs[i].classList.toggle('on', on); secs[i].inert = !on; secs[i].setAttribute('aria-hidden', on ? 'false' : 'true'); }
secs.forEach((s, i) => { show(i, i === 0); if (i) reset(i); });

function objTo(j, dir, tl, at) {
  if (!G.ok) return;
  const S = G.S, from = meta[cur], to = meta[j];
  if (to.obj) {
    const t = G.slot(j);
    const ring = secs[j].id === 'c7' ? 1 : 0;
    if (!from.obj || S.vis < .01) { S.x = t.x; S.y = t.y - dir * G.visH() * .75; S.s = t.s; S.vis = 0; S.ring = ring; }
    G.paint(to.ink, to.acc);
    tl.add(S, { x: t.x, y: t.y, s: t.s, duration: 1100, ease: 'outExpo' }, at + 160);
    tl.add(S, { vis: 1, duration: 700, ease: 'outQuad' }, at + 380);
    tl.add(S, { ring, duration: 1300, ease: 'inOutCubic' }, at + 100);
    tl.add(S, { spread: [0, .45, 0], duration: 1100, ease: 'inOutSine' }, at + 60);
  } else if (from.obj) {
    tl.add(S, { y: S.y + dir * G.visH() * .8, duration: 760, ease: 'inQuart' }, at);
    tl.add(S, { vis: 0, duration: 260, ease: 'outQuad' }, at);
    tl.add(S, { spread: .6, duration: 760, ease: 'inQuad' }, at);
  }
  S.spin += 2.4;
}

function go(j) {
  j = Math.max(0, Math.min(N - 1, j));
  if (j === cur || busy) return;
  const from = cur, dir = j > cur ? 1 : -1, a = secs[from], b = secs[j];
  if (reduce) {
    show(from, false); show(j, true); cur = j; chrome(j); enter(j);
    if (G.ok) { const t = G.slot(j); Object.assign(G.S, t ? { ...t, vis: 1, ring: secs[j].id === 'c7' ? 1 : 0 } : { vis: 0 }); if (t) G.paint(meta[j].ink, meta[j].acc); G.S.spread = 0; }
    mark(j);
    return;
  }
  busy = true; quiet = performance.now() + 99999;
  reset(j); show(j, true);
  b.style.zIndex = 3; a.style.zIndex = 1; slab.style.background = meta[j].acc; slab.style.visibility = 'visible';
  const clip = (el, p) => el.style.clipPath = dir > 0 ? `inset(${p}% 0 0 0)` : `inset(0 0 ${p}% 0)`;
  clip(b, 100); clip(slab, 100);
  const w1 = { p: 100 }, w2 = { p: 100 };
  G.ok && G.setActive(true);
  const tl = createTimeline({
    onComplete: () => {
      show(from, false); a.style.cssText = ''; b.style.cssText = ''; slab.style.cssText = '';
      reset(from); busy = false; quiet = performance.now() + 180; G.ok && G.setActive(false);
    }
  });
  tl.add(w1, { p: 0, duration: 620, ease: 'inOutQuart', onUpdate: () => clip(slab, w1.p) }, 0)
    .add(w2, { p: 0, duration: 680, ease: 'inOutQuart', onUpdate: () => clip(b, w2.p) }, 130)
    .add(a, { y: ['0%', (-9 * dir) + '%'], duration: 800, ease: 'inOutQuart' }, 0)
    .call(() => chrome(j), 420)
    .call(() => enter(j), 520);
  objTo(j, dir, tl, 0);
  // keep the timeline long enough for the object's tween
  tl.add({ t: 0 }, { t: 1, duration: 1400 }, 0);
  cur = j; mark(j);
}
/* the address bar follows the chapter, and a changed hash moves the pager */
function mark(j) { if (location.hash !== '#' + secs[j].id) history.replaceState(null, '', '#' + secs[j].id); }
const idx = h => secs.findIndex(s => '#' + s.id === h);
addEventListener('hashchange', () => {
  const i = idx(location.hash); if (i < 0 || i === cur) return;
  if (busy) setTimeout(() => { const k = idx(location.hash); if (k >= 0 && k !== cur) go(k); }, 1500); else go(i);
});

/* wheel: one gesture, one chapter */
let acc = 0, lastWheel = 0;
function scrollsInside(el, dy) {
  const o = el && el.closest('.out'); if (!o) return false;
  return dy > 0 ? o.scrollTop + o.clientHeight < o.scrollHeight - 1 : o.scrollTop > 0;
}
addEventListener('wheel', e => {
  if (e.ctrlKey) return;
  if (scrollsInside(e.target, e.deltaY)) return;
  e.preventDefault();
  const now = performance.now(), gap = now - lastWheel; lastWheel = now;
  if (G.ok && meta[cur].obj && !reduce) G.S.spin += Math.sign(e.deltaY) * .08;
  if (busy) return;
  if (now < quiet) { quiet = now + 180; return; } // trackpad inertia tail: wait for a pause
  if (gap > 220) acc = 0;
  acc += e.deltaY;
  if (Math.abs(acc) > 34) { const d = Math.sign(acc); acc = 0; go(cur + d); }
}, { passive: false });

/* touch: swipe */
let ty0 = null, tx0 = 0;
addEventListener('touchstart', e => { ty0 = e.touches[0].clientY; tx0 = e.touches[0].clientX; }, { passive: true });
addEventListener('touchmove', e => {
  if (e.target.closest('.out')) return;
  e.preventDefault();
}, { passive: false });
addEventListener('touchend', e => {
  if (ty0 === null) return;
  const t = e.changedTouches[0], dy = ty0 - t.clientY, dx = tx0 - t.clientX; ty0 = null;
  if (Math.abs(dy) < 46 || Math.abs(dy) < Math.abs(dx)) return;
  if (scrollsInside(e.target, dy)) return;
  go(cur + Math.sign(dy));
});

/* keys */
addEventListener('keydown', e => {
  if (e.target.matches('input')) return;
  const k = e.key;
  if ((k === ' ' || k === 'Enter') && e.target.closest('button,a,[role=button]')) return;
  if (['ArrowDown', 'PageDown', ' '].includes(k)) { e.preventDefault(); go(cur + (e.shiftKey && k === ' ' ? -1 : 1)); }
  else if (['ArrowUp', 'PageUp'].includes(k)) { e.preventDefault(); go(cur - 1); }
  else if (k === 'Home') { e.preventDefault(); go(0); }
  else if (k === 'End') { e.preventDefault(); go(N - 1); }
});

/* in-page links */
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#c"]'); if (!a) return;
  const i = secs.findIndex(s => '#' + s.id === a.getAttribute('href')); if (i < 0) return;
  e.preventDefault(); go(i);
});
/* focus moving into a hidden chapter (keyboard users) */
document.addEventListener('focusin', e => { const s = e.target.closest('.ch'); if (s) { const i = secs.indexOf(s); if (i !== cur && !busy) go(i); } });

/* ================= ask my agent ================= */
// c: chip label (shown as a button), k: words that route a typed question here, p: project-specific (wins a tie)
const QA = [
  { c: 'Why hire you?', q: 'Why should we hire you?', k: ['hire', 'hiring', 'strength', 'strong', 'stand', 'choose', 'pitch', 'about'],
    steps: ['search projects for "baseline"', 'open switchboard results', 'open loopwise evals', 'compare each result with its baseline'],
    a: "I ship agents that beat their baselines, and I show the file that proves it. My support agent solves 83.2% of unseen τ²-bench tasks against 70.0%. Of 953 numbers my CRM agent wrote, 0 lacked a source. I fine-tune Qwen3.5-4B for Switchboard too." },
  { c: 'How do you evaluate?', q: 'How do you evaluate an agent?', k: ['eval', 'measure', 'test', 'benchmark', 'metric', 'baseline', 'score', 'accura'],
    steps: ['search projects for "evaluation"', 'open switchboard results', 'compare with baseline', 'open the checks-removed row'],
    a: "I use the official split, hold back a dev set and write my targets before the test. The test runs once on a tagged commit, against a single agent with the same model and tools. Removing my code checks dropped Switchboard from 83.2% to 67%." },
  { c: 'Forward-deployed fit?', q: 'How would you fit a forward-deployed or AI engineer role?', k: ['forward', 'deployed', 'fde', 'client', 'role', 'fit', 'customer', 'job', 'team', 'work', 'experience', 'intern'],
    steps: ['open experience', 'search about for "client"', 'open switchboard'],
    a: "I've done the forward-deployed job: client integrations and loyalty microsites for retail brands, about 177 PRs across 12 repos. I ask what the client needs, because clients often ask for one thing and need another. I build the agent and put a number on it." },
  { c: 'What did you fine-tune?', q: 'What did you fine-tune, and why?', k: ['fine', 'tune', 'tuning', 'lora', 'grpo', 'train', 'rl', 'reinforcement', 'qwen', 'weights'],
    steps: ['open switchboard build notes', 'read the LoRA and GRPO setup', 'compare 98 of 100 with 71'],
    a: "I fine-tune Qwen3.5-4B with LoRA on an A100, distilled from an open-weight teacher so the weights stay Apache 2.0. Untuned, it solved 98 of 100 tasks at least once but 71 every time. So I wrote a GRPO loop rewarded by the benchmark's database check." },
  { c: 'Hallucinations?', q: 'How do you stop an agent from making things up?', k: ['halluc', 'invent', 'wrong', 'fabricat', 'source', 'ground', 'cite', 'citation', 'truth', 'fact'],
    steps: ['search projects for "source"', 'open loopwise checker', 'open agentproof results'],
    a: "I check it in code. Loopwise traces every number to a tool result or the user's words, and gives the agent one rewrite when one fails: 0 of 953 unsourced. AgentProof checks every quotation word for word. Rootline's short evidence IDs ended invented citations." },
  { c: 'Hardest bug?', q: "What's the hardest bug you've fixed?", k: ['bug', 'hard', 'debug', 'fix', 'broke', 'challeng', 'difficult', 'problem'],
    steps: ['open rootline', 'read the problem section', 'compare 0 of 6 with 77.8%'],
    a: "Rootline's first multi-agent version got 0 of 6 incidents right. The agents reasoned well. My tools reported when an edit was noticed instead of when it happened. I fixed the timestamps, and now it names the right root cause in 77.8% of runs." },
  { c: 'Prompt injection?', q: 'How do you handle prompt injection and safety?', k: ['inject', 'safe', 'security', 'attack', 'jailbreak', 'privacy', 'guard'],
    steps: ['open rootline attack results', 'compare before and after', 'open kist privacy result'],
    a: "I put the guarantee in code. In Rootline, planted log text changed 9 of 45 answers; with my defence, 0 of 45. Kist's model never hears about the loan until the caller proves identity, so 0 of 36 wrong-person calls leaked it." },
  { q: "What's a decision you would defend?", k: ['decision', 'defend', 'choice', 'chose', 'tradeoff', 'trade', 'simple', 'logistic', 'regression', 'cve', 'knowing', 'ranking', 'rank'], p: 1,
    steps: ['open knowing-when-to-look', 'open models/results/all.txt', 'compare the four models'],
    a: "For CVE ranking I kept logistic regression. I tested it against sentence embeddings, gradient-boosted trees and a fine-tuned SecureBERT. At a 5% budget it caught 59.8% of attacks; the next best caught 47.4%. The simplest model won, so it ranks every day's new CVEs." },
  { q: 'How fast do you ship?', k: ['fast', 'speed', 'ship', 'quick', 'deliver', 'velocity', 'deadline', 'long', 'time'],
    steps: ['open rootline history', 'open kist history', 'count merged PRs'],
    a: "Fast. Rootline and Kist each went from first commit to merged PRs with green CI in one night. Switchboard's benchmark run, Go gateway, Kafka loop and Kubernetes setup took three working days." },
  { q: 'Can your agents run in production?', k: ['production', 'prod', 'scale', 'scaling', 'latency', 'deploy', 'kubernetes', 'k8s', 'reliab', 'gateway', 'conduit', 'golang', 'infra', 'kafka'], p: 1,
    steps: ['open conduit latency result', 'open kubernetes rollout result', 'open loopwise send path'],
    a: "Yes. Conduit, my Go gateway, adds 1.7 ms at p50 with 64 users, against 76.7 ms for my Python version. Switchboard saw 0 of 8,142 requests fail during a Kubernetes rollout. Loopwise locks each campaign, so a retried batch sends each message once." },
  { q: 'Tell me about Kist.', k: ['kist', 'voice', 'hinglish', 'call', 'loan', 'livekit', 'speech', 'phone', 'debt'], p: 1,
    steps: ['open kist', 'open the 15 held-back scenarios', 'open kist privacy result'],
    a: "Kist is my Hinglish voice agent for loan reminder calls, built on LiveKit. It handled 93% of 15 simulated calls, against 73% for a prompt-only agent. Its model hears about the loan only after the caller proves identity, so 0 of 36 wrong-person calls revealed the debt. Model cost is $0.0003 a call." },
  { q: 'Tell me about Rootline.', k: ['rootline', 'incident', 'root', 'cause', 'alert', 'sre', 'itbench', 'outage', 'oncall'], p: 1,
    steps: ['open rootline', 'open results/final/summary.json', 'open rootline attack results'],
    a: "Rootline is my incident agent for Kubernetes, in Go and LangGraph. One failure fires twenty alerts and nineteen are consequences; Rootline names the one that caused them. It gets the right root cause in 77.8% of runs on 12 ITBench incidents, against 41.7% for a constant guess. It named 4 of 4 faults on a live cluster, and 0 of 45 injection attacks worked." },
  { q: 'Tell me about AgentProof.', k: ['agentproof', 'proof', 'quote', 'quotation', 'local', 'mlx', 'extraction', 'document', 'escalat'], p: 1,
    steps: ['open agentproof', 'open the 64 QA and extraction cases', 'compare with the local model alone'],
    a: "AgentProof gives cited answers from a local Qwen3.5-4B on MLX. Code checks every quotation word for word, and hard cases escalate to a hosted critic. It got 50 of 64 QA and extraction cases right, against 38 of 64 for the local model alone." },
  { q: 'Tell me about Switchboard.', k: ['switchboard', 'support', 'τ²', 'tau', 'telecom', 'airline', 'handover'], p: 1,
    steps: ['open switchboard', 'open the τ²-bench results', 'compare with the single agent'],
    a: "Switchboard is my support agent. Support agents hand customers to a person too early, so Switchboard checks every open policy step before a hand-over. It solves 83.2% of unseen τ²-bench tasks against 70.0% for a single agent with the same model and tools, and 89.4% on telecom. I fine-tune Qwen3.5-4B with LoRA and GRPO to run it." },
  { q: 'Tell me about Loopwise.', k: ['loopwise', 'crm', 'campaign', 'marketing', 'approve', 'approval', 'human'], p: 1,
    steps: ['open loopwise', 'open loopwise checker', 'open the 42 eval cases'],
    a: "Loopwise is a CRM agent that proposes campaigns from live data. A checker traces every number it writes and nothing sends until a person approves. 0 of 953 numbers shipped without a source; the checker caught 11 made-up numbers in the drafts. 126 of 126 live eval runs passed, at $0.0019 a request." },
];
const MISS = { steps: ['search projects and results', 'no file answers this one'], a: "That one's best asked directly. Here's what I can show you now:", alt: [0, 1] };
const out = $('#out'), chips = $('#chips'); let asked = false, token = 0, live = null;
QA.filter(x => x.c).forEach(x => { const b = document.createElement('button'); b.type = 'button'; b.textContent = x.c; b.onclick = () => run(x); chips.append(b); x.b = b; });
const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
const div = (cls, html = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; return d; };
const stepHTML = (s, done) => `<span>→ ${s}</span><b>${done ? '✓ done' : '…'}</b>`;
function extras(a, x) {
  if (!x.alt) return;
  const box = div('alt');
  x.alt.forEach(n => { const b = document.createElement('button'); b.type = 'button'; b.textContent = QA[n].c; b.onclick = () => run(QA[n]); box.append(b); });
  const m = document.createElement('a'); m.href = 'mailto:hari.dharmaraj18@gmail.com'; m.textContent = 'Email me ↗'; box.append(m);
  a.append(box);
}
// each answer is a new turn in the log; the last three stay
async function run(x, asText) {
  asked = true; const my = ++token;
  if (live) live(); live = null;
  QA.forEach(y => y.b && y.b.classList.toggle('on', y === x));
  [...out.children].forEach(t => t.classList.add('old'));
  while (out.children.length > 2) out.firstElementChild.remove();
  const turn = div('turn'), qd = div('q'), st = div('steps'), a = div('ans');
  qd.textContent = asText || x.q; turn.append(qd, st, a); out.append(turn);
  const fin = () => { st.innerHTML = x.steps.map(s => `<div class="step">${stepHTML(s, true)}</div>`).join(''); a.textContent = x.a; extras(a, x); out.scrollTop = out.scrollHeight; };
  if (reduce) { fin(); return true; }
  live = fin;
  out.scrollTop = out.scrollHeight;
  for (const s of x.steps) {
    if (my !== token) return false;
    const d = div('step', stepHTML(s, false)); st.append(d);
    animate(d, { opacity: [0, 1], x: [-10, 0], duration: 320, ease: 'outQuad' });
    out.scrollTop = out.scrollHeight;
    await wait(480); if (my !== token) return false; d.querySelector('b').textContent = '✓ done';
  }
  const words = x.a.split(' ');
  for (let i = 0; i < words.length; i++) {
    if (my !== token) return false;
    a.textContent = words.slice(0, i + 1).join(' ') + ' '; a.append(div('cur'));
    out.scrollTop = out.scrollHeight;
    await wait(30 + (i % 5) * 8);
  }
  if (my !== token) return false;
  live = null; fin(); return true;
}
// first visit: two answered turns, so it reads as a conversation
async function seed() {
  if (await run(QA[0]) && cur === 5) { await wait(900); if (token === 1 && cur === 5) run(QA[1]); }
}
function route(v) {
  const words = v.toLowerCase().split(/[^a-z0-9τ²]+/).filter(Boolean);
  const hit = k => words.some(w => k.length < 4 ? w === k : w.startsWith(k));
  let best = null, top = 0;
  QA.forEach(x => { const n = x.k.filter(hit).length + (x.p ? .5 : 0) * (x.k.some(hit) ? 1 : 0); if (n > top) { top = n; best = x; } });
  return best;
}
$('#ask').addEventListener('submit', e => {
  e.preventDefault(); const raw = $('#q').value.trim(); if (!raw) return;
  run(route(raw) || MISS, raw); $('#q').value = '';
});

/* ================= boot ================= */
function layoutAll() {
  fitName();
  if (G.ok) {
    G.resize();
    const t = G.slot(cur);
    if (t && !busy) { Object.assign(G.S, t); }
  }
}
await document.fonts.ready;
layoutAll();
addEventListener('resize', () => { layoutAll(); });
chrome(0);
if (G.ok) {
  const t = G.slot(0); G.paint(meta[0].ink, meta[0].acc);
  Object.assign(G.S, t, { vis: reduce ? 1 : 0, y: reduce ? t.y : t.y - .6, spread: reduce ? 0 : .5 });
  if (!reduce) animate(G.S, { vis: 1, y: t.y, spread: 0, duration: 1600, delay: 200, ease: 'outExpo' });
  requestAnimationFrame(G.frame);
}
enter(0);
const h = idx(location.hash); if (h > 0) go(h);
// the closing links send a pulse through the ring
$$('#c7 .big-links a').forEach(a => a.addEventListener('pointerenter', () => { if (G.ok && !reduce) { G.S.boost = 1; G.S.spin += .9; } }));
