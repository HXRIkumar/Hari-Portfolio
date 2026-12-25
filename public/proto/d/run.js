/* The footer game: the Star Agent drops into the ground strip and jumps failed checks.
   Loaded by d.js only when the footer is near. */
(function () {
  'use strict';
  var box = document.getElementById('run');
  if (!box || box.dataset.ready) return;
  box.dataset.ready = '1';

  var root = document.documentElement;
  var strip = box.querySelector('.ground'), btn = box.querySelector('.run-btn');
  var scoreEl = box.querySelector('.run-score'), said = box.querySelector('.run-said');
  var msg = box.querySelector('.run-msg'), m1 = document.createElement('span'), m2 = document.createElement('span');
  m1.className = 'run-big'; msg.appendChild(m1); msg.appendChild(m2);
  var reduced = matchMedia('(prefers-reduced-motion: reduce)');
  var KEY = 'hxri-run-best';

  var cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  strip.insertBefore(cv, strip.firstChild);
  strip.tabIndex = 0;
  strip.setAttribute('aria-label', 'Game strip. Press Space or Arrow Up to jump.');
  var cx = cv.getContext('2d');

  /* the art: file, box size, the box the figure fills (fractions), and the box height in agent units (B) */
  var ART = {
    rec:  { f: '04-recovery', w: 864, h: 864, bb: [0.035, 0.006, 0.993, 0.999], hB: 1.75 },
    fall: { f: '02-freefall', w: 864, h: 864, bb: [0.015, 0.006, 0.971, 0.997], hB: 1.8 },
    land: { f: '05-landing',  w: 864, h: 576, bb: [0.012, 0.017, 0.993, 0.986], hB: 1.25 },
    flip: { f: '03-backflip', w: 864, h: 576, bb: [0.035, 0.016, 0.983, 0.969], hB: 1.3 }
  };
  var imgs = {}, spr = {};
  Object.keys(ART).forEach(function (k) {
    var im = new Image();
    im.decoding = 'async';
    im.onload = function () { spr[k] = null; draw(1); };
    im.src = '/proto/d/agent/' + ART[k].f + '.webp';
    imgs[k] = im;
  });

  /* all game units are B (the --bot size), so phone and desktop play the same */
  var STEP = 1 / 120;                 // fixed physics step; drawing interpolates between steps
  var X0 = 1.5, HALF = 0.3;            // the runner's centre and half its body width
  var GU = 44.4, GD = 64, V0 = 13.3;   // up 2 B in 0.3 s, down faster, so the arc reads as a hop
  var W = 0, H = 0, dpr = 1, B = 40, ink = '#fff';
  var state = 'idle';                  // idle · play · pause · over
  var y = 0, vy = 0, py = 0, dist = 0, pdist = 0, phase = 0, pphase = 0;
  var t = 0, speed = 7, gap = 0, obs = [], score = 0, buffered = 0, landT = 0, hitT = 0, hitR = 0;
  var best = 0, newBest = false, raf = 0, last = 0, acc = 0, endedAt = 0, btnAt = 0, visible = false;
  try { best = parseInt(localStorage.getItem(KEY), 10) || 0; } catch (e) {}

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function size() {
    var cs = getComputedStyle(strip);
    W = strip.clientWidth; H = strip.clientHeight;
    B = parseFloat(cs.getPropertyValue('--bot')) || 40;
    ink = cs.color;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    spr = {};
    draw(1);
  }

  /* each pose is scaled once into a small bitmap, with the light edge the page gives the agent on dark */
  function shrink(im, a, w, h) {
    var b = a.bb, sx = b[0] * a.w, sy = b[1] * a.h, sw = (b[2] - b[0]) * a.w, sh = (b[3] - b[1]) * a.h;
    var src = im, tw = sw, th = sh;
    while (tw / 2 > w * dpr) {           // halve in steps, so the small bitmap stays sharp
      var c = document.createElement('canvas');
      c.width = Math.ceil(tw / 2); c.height = Math.ceil(th / 2);
      c.getContext('2d').drawImage(src, sx, sy, sw, sh, 0, 0, c.width, c.height);
      src = c; sx = sy = 0; sw = tw = c.width; sh = th = c.height;
    }
    return { src: src, sx: sx, sy: sy, sw: sw, sh: sh };
  }
  function sprite(k) {
    if (spr[k]) return spr[k];
    var im = imgs[k], a = ART[k];
    if (!im.complete || !im.naturalWidth || !B) return null;
    var s = a.hB * B / a.h, w = (a.bb[2] - a.bb[0]) * a.w * s, h = (a.bb[3] - a.bb[1]) * a.h * s, pad = 2;
    var c = document.createElement('canvas'), g = c.getContext('2d'), q = shrink(im, a, w, h);
    c.width = Math.ceil((w + 2 * pad) * dpr); c.height = Math.ceil((h + 2 * pad) * dpr);
    g.imageSmoothingQuality = 'high';
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    [[1, 1], [-1, -1]].forEach(function (o) { g.drawImage(q.src, q.sx, q.sy, q.sw, q.sh, pad + o[0], pad + o[1], w, h); });
    g.globalCompositeOperation = 'source-in';
    g.globalAlpha = 0.5; g.fillStyle = ink; g.fillRect(0, 0, w + 2 * pad, h + 2 * pad);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.drawImage(q.src, q.sx, q.sy, q.sw, q.sh, pad, pad, w, h);
    return (spr[k] = { c: c, w: w + 2 * pad, h: h + 2 * pad, pad: pad });
  }

  /* ── obstacles: a failed check (a square with a cross), two in a row, or a taller timeout bar ── */
  function spawn() {
    var r = Math.random(), s = 0.62, o;
    if (score >= 3 && r < 0.3) o = { kind: 'timeout', w: 0.34, h: 1.05, n: 1 };
    else if (score >= 6 && r < 0.5) o = { kind: 'pair', w: 2 * s + 0.45, h: s, n: 2 };
    else o = { kind: 'check', w: s, h: s, n: 1 };
    o.x = dist + W / B + 0.1; o.done = false;
    obs.push(o);
    gap = o.w + speed * rnd(0.85, 1.7);
  }

  /* ── one fixed step of the run ── */
  function step(dt) {
    pdist = dist; py = y; pphase = phase;
    t += dt;
    speed = Math.min(12.5, 7 + 0.09 * t);   // a gentle ramp, full speed after about a minute
    var dx = speed * dt;
    dist += dx;
    if (buffered > 0) buffered -= dt;
    if (landT > 0) landT -= dt;
    if (y > 0 || vy > 0) {
      var g = vy > 0 ? GU : GD;
      if (Math.abs(vy) < 2) g *= 0.55;       // a short hang at the top of the arc
      vy -= g * dt; y += vy * dt;
      if (y <= 0) { y = 0; vy = 0; if (buffered > 0) jump(); else landT = 0.14; }
    } else phase += dx / 0.9;
    gap -= dx;
    if (gap <= 0) spawn();
    var left = X0 - HALF, right = X0 + HALF;
    for (var i = obs.length - 1; i >= 0; i--) {
      var o = obs[i], ox = o.x - dist;
      if (!o.done && ox + o.w < left) { o.done = true; score += o.n; label(); }
      if (ox + o.w < -1) { obs.splice(i, 1); continue; }
      if (ox + 0.06 < right && ox + o.w - 0.06 > left && y < o.h - 0.08) { crash(o); return; }
    }
  }
  function jump() {
    if (y === 0 && vy === 0) { vy = V0; buffered = 0; landT = 0; }
    else buffered = 0.14;          // pressed just before landing: jump the moment the feet touch
  }

  /* ── drawing ── */
  function fade(ox, o) {
    var a = Math.min(1, (W / B - ox) / 1.5, (ox + o.w) / 0.6);
    return Math.max(0, a);
  }
  function square(x, s, lw) {
    var top = H - s;
    cx.strokeRect(x + lw / 2, top + lw / 2, s - lw, s - lw);
    var p = s * 0.32;
    cx.beginPath();
    cx.moveTo(x + p, top + p); cx.lineTo(x + s - p, top + s - p);
    cx.moveTo(x + s - p, top + p); cx.lineTo(x + p, top + s - p);
    cx.stroke();
  }
  function drawObstacle(o, x, lw) {
    var w = o.w * B, h = o.h * B;
    if (o.kind === 'timeout') {
      cx.strokeRect(x + lw / 2, H - h + lw / 2, w - lw, h - lw);
      cx.fillRect(x, H - h * 0.32, w, h * 0.32);
    } else if (o.kind === 'pair') {
      square(x, h, lw); square(x + w - h, h, lw);
    } else square(x, h, lw);
  }
  function ease(v) { v = Math.min(1, Math.max(0, v)); return 1 - (1 - v) * (1 - v) * (1 - v); }
  function drawAgent(al) {
    if (state === 'idle') return;
    var ry = py + (y - py) * al, ph = pphase + (phase - pphase) * al, k, r = 0, bob = 0, x = X0;
    if (state === 'over') {
      var e = reduced.matches ? 1 : ease(hitT / 0.35);
      k = 'flip'; x = X0 - 0.35 * e; r = hitR * (1 - e); ry = 0.25 * Math.sin(Math.PI * e) * (1 - e);
    } else if (ry > 0 || vy > 0) {
      k = vy > 0 ? 'rec' : 'fall'; r = vy > 0 ? -8 : -14;
    } else if (landT > 0) k = 'land';
    else {
      k = 'rec';
      if (!reduced.matches) { bob = 0.07 * Math.abs(Math.sin(ph * Math.PI)); r = 1.5 * Math.sin(ph * Math.PI * 2); }
    }
    var feet = H - (ry + bob) * B, px = x * B;
    // a soft shadow on the ground, smaller as he rises
    var sh = Math.max(0.25, 1 - ry / 3);
    cx.globalAlpha = 0.18 * sh;
    cx.beginPath(); cx.ellipse(px, H - 1, 0.42 * B * sh, 0.07 * B, 0, 0, Math.PI * 2); cx.fill();
    cx.globalAlpha = 1;
    var sp = sprite(k);
    cx.save();
    if (sp) {
      var bh = sp.h - 2 * sp.pad;
      cx.translate(px, feet - bh / 2);
      if (r) cx.rotate(r * Math.PI / 180);
      cx.drawImage(sp.c, -sp.w / 2, -bh / 2 - sp.pad, sp.w, sp.h);
    } else {
      // the art has not arrived yet: a plain figure in the same place
      cx.translate(px, feet);
      if (r) cx.rotate(r * Math.PI / 180);
      cx.fillRect(-0.22 * B, -1.35 * B, 0.44 * B, 1.0 * B);
      cx.fillRect(-0.18 * B, -0.35 * B, 0.12 * B, 0.35 * B);
      cx.fillRect(0.06 * B, -0.35 * B, 0.12 * B, 0.35 * B);
      cx.beginPath(); cx.arc(0, -1.55 * B, 0.18 * B, 0, Math.PI * 2); cx.fill();
    }
    cx.restore();
  }
  function draw(al) {
    if (!W || !H) return;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.clearRect(0, 0, W, H);
    cx.strokeStyle = cx.fillStyle = ink;
    cx.lineCap = 'round'; cx.lineJoin = 'round';
    var lw = 0.069 * B, d = pdist + (dist - pdist) * al;
    cx.lineWidth = lw;
    for (var i = 0; i < obs.length; i++) {
      var o = obs[i], ox = o.x - d;
      cx.globalAlpha = fade(ox, o);
      drawObstacle(o, ox * B, lw);
    }
    cx.globalAlpha = 1;
    drawAgent(al);
  }

  /* ── one rAF loop, only while something moves; physics in fixed steps, so 60 Hz and 120 Hz play the same ── */
  function frame(ts) {
    raf = 0;
    var dt = last ? (ts - last) / 1000 : STEP;
    last = ts;
    if (dt > 0.1) dt = 0.1;           // a stall or a tab switch never turns into a leap forward
    if (state === 'play') {
      acc += dt;
      var n = 0;
      while (acc >= STEP && state === 'play') { step(STEP); acc -= STEP; if (++n > 12) { acc = 0; break; } }
    } else if (state === 'over') hitT += dt;
    draw(state === 'play' ? acc / STEP : 1);
    if (state === 'play' || (state === 'over' && hitT < 0.35 && !reduced.matches)) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
  function halt() { if (raf) cancelAnimationFrame(raf); raf = 0; }

  /* ── states ── */
  function setState(s) {
    state = s;
    box.dataset.state = s;
    btn.textContent = s === 'play' ? 'Jump' : s === 'pause' ? 'Resume' : s === 'over' ? 'Run again' : 'Run';
    // the agent up by the heading steps aside while he is down here
    root.classList.toggle('run-on', s !== 'idle');
    label();
  }
  function passed(n) { return n + (n === 1 ? ' check passed' : ' checks passed'); }
  function put(el, v) { if (el.textContent !== v) el.textContent = v; }
  function label() {
    var top = '', a = '', b = '';
    if (state === 'play' || state === 'pause') top = passed(score) + (best > 0 ? ' · best ' + best : '');
    else if (state === 'idle' && best > 0) top = 'Best ' + best;
    if (state === 'idle') b = 'Press Run to start.';
    else if (state === 'pause') b = 'Paused. Tap or press Space to go on.';
    else if (state === 'over') { a = passed(score); b = (newBest ? 'A new best. ' : best ? 'Best ' + best + '. ' : '') + 'Run again when ready.'; }
    put(scoreEl, top); put(m1, a); put(m2, b);
    msg.hidden = !b;
  }
  function keepBest() {
    if (score <= best) return;
    best = score;
    try { localStorage.setItem(KEY, String(best)); } catch (e) {}
  }
  function start() {
    vy = 0; buffered = 0; landT = 0; phase = pphase = 0;
    // he drops in from above the strip; with reduced motion he starts on the ground
    y = py = reduced.matches ? 0 : H / B + 0.2;
    t = 0; speed = 7; obs = []; score = 0; dist = pdist = 0; acc = 0;
    gap = speed * 1.4;
    setState('play');
    said.textContent = 'Running.';
    kick();
    var r = strip.getBoundingClientRect();     // a run starts where it can be seen
    if (r.top < 0 || r.bottom > innerHeight) strip.scrollIntoView({ block: 'nearest', behavior: reduced.matches ? 'auto' : 'smooth' });
  }
  function crash(o) {
    endedAt = Date.now();
    newBest = score > best;
    keepBest();
    obs = [o];                       // keep only the check that stopped him
    y = py = 0; vy = 0; pdist = dist; hitT = 0; hitR = -16;
    setState('over');
    halt(); kick();
    said.textContent = 'Hit a ' + (o.kind === 'timeout' ? 'timeout' : 'failed check') + '. ' + passed(score) + '. Best ' + best + '.';
  }
  function stop(quiet) {             // Escape, or the strip left the screen after a game: back to the start
    keepBest();
    obs = []; y = py = 0; vy = 0;
    setState('idle');
    halt(); draw(1);
    if (!quiet) said.textContent = 'Stopped.';
  }
  function pause() {
    if (state !== 'play') return;
    setState('pause');
    halt();
    said.textContent = 'Paused.';
  }
  function act(fromButton) {
    if (state === 'play') jump();
    else if (state === 'pause') { setState('play'); kick(); }
    else if (fromButton || state === 'idle' || Date.now() - endedAt > 450) start();
  }

  /* ── input ── */
  // while running, the button jumps on touch-down; the click that follows is not a second jump
  btn.addEventListener('pointerdown', function (e) {
    if (e.button > 0 || state !== 'play') return;
    btnAt = Date.now(); act(false);
  });
  btn.addEventListener('click', function () { if (Date.now() - btnAt > 600) act(true); });
  // a tap on the strip: jump at once while running; otherwise a plain tap (never a scroll swipe) starts a run
  strip.addEventListener('pointerdown', function (e) {
    if (e.button > 0 || state !== 'play') return;
    act(false);
  });
  strip.addEventListener('click', function () { if (state !== 'play') act(false); });

  var swallow = false;
  document.addEventListener('keydown', function (e) {
    var k = e.key, tgt = e.target;
    if (k === 'Escape') { if (state !== 'idle') stop(); return; }
    if (k !== ' ' && k !== 'Spacebar' && k !== 'ArrowUp') return;
    if (tgt && (tgt.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tgt.tagName))) return;
    // Space and Arrow Up belong to the page unless the game is running or the strip has focus
    if (state !== 'play' && state !== 'pause' && document.activeElement !== strip) return;
    e.preventDefault();
    swallow = tgt === btn;          // the button would also click on keyup
    if (!e.repeat) act(false);
  });
  document.addEventListener('keyup', function (e) {
    if (swallow && (e.key === ' ' || e.key === 'Spacebar')) { e.preventDefault(); swallow = false; }
  });

  /* ── pause when off screen or the tab is hidden ── */
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      var was = visible;
      visible = es[0].isIntersecting;
      if (!visible && was) { if (state === 'over') stop(true); else pause(); }
    }, { threshold: 0 }).observe(strip);
  } else visible = true;
  document.addEventListener('visibilitychange', function () { if (document.hidden) pause(); });

  if ('ResizeObserver' in window) new ResizeObserver(size).observe(strip);
  else addEventListener('resize', size);
  new MutationObserver(function () { ink = getComputedStyle(strip).color; spr = {}; draw(1); })
    .observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  window.hxRun = {
    get state() {
      var nx = null;
      for (var i = 0; i < obs.length; i++) { var ox = obs[i].x - dist; if (ox + obs[i].w > X0 - HALF) { nx = { gap: ox - (X0 + HALF), w: obs[i].w, h: obs[i].h }; break; } }
      return { state: state, score: score, best: best, t: t, dist: dist, y: y, speed: speed, next: nx };
    }
  };

  size();
  setState('idle');
  if (box.dataset.go) start();     // Run was pressed before this file arrived
})();
