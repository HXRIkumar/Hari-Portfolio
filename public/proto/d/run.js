/* The footer game: the bracket bot runs along the ground line and jumps failed checks.
   Loaded by d.js only when the footer is near. */
(function () {
  'use strict';
  var box = document.getElementById('run');
  if (!box || box.dataset.ready) return;
  box.dataset.ready = '1';

  var strip = box.querySelector('.ground'), btn = box.querySelector('.run-btn');
  var scoreEl = box.querySelector('.run-score'), said = box.querySelector('.run-said');
  var reduced = matchMedia('(prefers-reduced-motion: reduce)');
  var KEY = 'hxri-run-best';

  var cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  strip.insertBefore(cv, strip.firstChild);
  strip.tabIndex = 0;
  strip.setAttribute('aria-label', 'Game strip. Press Space or Arrow Up to jump.');
  var cx = cv.getContext('2d');

  // the bracket bot, in its own 32-unit box: brackets are the body, eyes and legs are drawn per frame
  var BODY = new Path2D('M10 6H6v17h4M22 6h4v17h-4');

  var W = 0, H = 0, dpr = 1, B = 40, u = 1.25, home = 0, ink = '#000';
  var state = 'idle';            // idle · play · pause · over
  var gx = 0, y = 0, vy = 0, phase = 0, buffered = 0, look = 0, blink = false;
  var t = 0, speed = 0, gap = 0, obs = [], score = 0, endedAt = 0, btnAt = 0;
  var best = 0, raf = 0, last = 0, walkIn = false, seen = false, visible = false, idleTimer = 0;
  try { best = parseInt(localStorage.getItem(KEY), 10) || 0; } catch (e) {}

  /* ── sizes (all motion is in bot-heights, so phone and desktop feel the same) ── */
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function size() {
    var cs = getComputedStyle(strip);
    W = strip.clientWidth; H = strip.clientHeight;
    B = parseFloat(cs.getPropertyValue('--bot')) || 40; u = B / 32;
    ink = cs.color;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    home = -6 * u;               // the left bracket lines up with the text column
    if (!walkIn) gx = seen || reduced.matches ? home : -1.2 * B;   // off stage until it walks on
    draw();
  }
  var G = function () { return 44 * B; }, V0 = function () { return 13.2 * B; };

  /* ── obstacles: a failed check (a square with a cross), two in a row, or a taller timeout bar ── */
  function spawn() {
    var r = Math.random(), s = 0.62 * B, o;
    if (score >= 3 && r < 0.3) o = { kind: 'timeout', w: 0.34 * B, h: 1.05 * B, n: 1 };
    else if (score >= 6 && r < 0.5) o = { kind: 'pair', w: 2 * s + 0.45 * B, h: s, n: 2 };
    else o = { kind: 'check', w: s, h: s, n: 1 };
    o.x = W + 2; o.done = false;
    obs.push(o);
    gap = o.w + speed * rnd(0.85, 1.7);
  }

  /* ── one step of the run ── */
  function step(dt) {
    t += dt;
    speed = Math.min(14 * B, 7 * B + 0.12 * B * t);
    var dx = speed * dt;
    phase += dx / (1.1 * B);
    if (buffered > 0) buffered -= dt;
    if (y > 0 || vy > 0) {
      vy -= G() * dt; y += vy * dt;
      if (y <= 0) { y = 0; vy = 0; if (buffered > 0) jump(); }
    }
    gap -= dx;
    if (gap <= 0) spawn();
    var left = gx + 8 * u, right = gx + 24 * u, feet = y + u;
    for (var i = obs.length - 1; i >= 0; i--) {
      var o = obs[i];
      o.x -= dx;
      if (!o.done && o.x + o.w < left) { o.done = true; score += o.n; label(); }
      if (o.x + o.w < -B) { obs.splice(i, 1); continue; }
      if (o.x + 2 < right && o.x + o.w - 2 > left && feet < o.h - 2 * u) { crash(o); return; }
    }
  }
  function jump() {
    if (y === 0 && vy === 0) { vy = V0(); buffered = 0; }
    else buffered = 0.12;        // pressed just before landing: jump as soon as the feet touch
  }

  /* ── drawing ── */
  function fade(o) {
    var a = Math.min(1, (W - o.x) / (1.5 * B), (o.x + o.w) / (0.6 * B));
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
  function drawObstacle(o, lw) {
    if (o.kind === 'timeout') {
      cx.strokeRect(o.x + lw / 2, H - o.h + lw / 2, o.w - lw, o.h - lw);
      cx.fillRect(o.x, H - o.h * 0.32, o.w, o.h * 0.32);
    } else if (o.kind === 'pair') {
      var s = o.h;
      square(o.x, s, lw); square(o.x + o.w - s, s, lw);
    } else square(o.x, o.h, lw);
  }
  function drawBot() {
    var running = state === 'play' || walkIn, air = y > 0;
    var bob = running && !air ? Math.abs(Math.sin(phase * Math.PI)) * 0.8 : 0;
    cx.save();
    cx.translate(gx, H - 29.1 * u - y - bob * u);
    cx.scale(u, u);
    cx.lineWidth = 2.2;
    cx.stroke(BODY);
    cx.beginPath();
    if (state === 'over') {
      cx.lineWidth = 2;
      [13, 19].forEach(function (ex) {
        cx.moveTo(ex - 1.6, 12.8); cx.lineTo(ex + 1.6, 16.2);
        cx.moveTo(ex + 1.6, 12.8); cx.lineTo(ex - 1.6, 16.2);
      });
    } else {
      cx.lineWidth = 2.8;
      [13, 19].forEach(function (ex) {
        if (blink) { cx.moveTo(ex + look, 14.4); cx.lineTo(ex + look, 14.6); }
        else { cx.moveTo(ex + look, 12.5); cx.lineTo(ex + look, 16.5); }
      });
    }
    cx.stroke();
    cx.lineWidth = 2.2;
    cx.beginPath();
    if (air) {
      cx.moveTo(11, 23); cx.lineTo(9.6, 26.6);
      cx.moveTo(21, 23); cx.lineTo(22.4, 26.6);
    } else if (running) {
      var a = Math.sin(phase * Math.PI * 2);
      cx.moveTo(11, 23); cx.lineTo(11 + 2.6 * a, 28 - 1.8 * Math.max(0, a));
      cx.moveTo(21, 23); cx.lineTo(21 - 2.6 * a, 28 - 1.8 * Math.max(0, -a));
    } else {
      cx.moveTo(11, 23); cx.lineTo(11, 28);
      cx.moveTo(21, 23); cx.lineTo(21, 28);
    }
    cx.stroke();
    cx.restore();
  }
  function draw() {
    if (!W || !H) return;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.clearRect(0, 0, W, H);
    cx.strokeStyle = cx.fillStyle = ink;
    cx.lineCap = 'round'; cx.lineJoin = 'round';
    var lw = 2.2 * u;
    cx.lineWidth = lw;
    obs.forEach(function (o) { cx.globalAlpha = fade(o); drawObstacle(o, lw); });
    cx.globalAlpha = 1;
    drawBot();
  }

  /* ── one rAF loop, only while something moves ── */
  function frame(ts) {
    raf = 0;
    var dt = last ? Math.min((ts - last) / 1000, 1 / 30) : 1 / 60;
    last = ts;
    if (state === 'play') step(dt);
    else if (walkIn) {
      gx += 3.4 * B * dt; phase += 3.4 * B * dt / (1.1 * B);
      if (gx >= home) { gx = home; walkIn = false; idle(); }
    }
    draw();
    if (state === 'play' || walkIn) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
  function halt() { if (raf) cancelAnimationFrame(raf); raf = 0; }

  /* ── states ── */
  function setState(s) {
    state = s;
    box.dataset.state = s;
    btn.textContent = s === 'play' ? 'Jump' : s === 'pause' ? 'Resume' : s === 'over' ? 'Run again' : 'Run';
    label();
  }
  function label() {
    var txt = score + (score === 1 ? ' check passed' : ' checks passed');
    if (best > 0) txt += ' · best ' + best;
    if (state === 'pause') txt = 'Paused · ' + txt;
    if (state === 'idle' && score === 0) txt = best > 0 ? 'Best ' + best : '';
    if (scoreEl.textContent !== txt) scoreEl.textContent = txt;
  }
  function keepBest() {
    if (score <= best) return;
    best = score;
    try { localStorage.setItem(KEY, String(best)); } catch (e) {}
  }
  function start() {
    clearTimeout(idleTimer);
    walkIn = false; gx = home; y = 0; vy = 0; phase = 0; buffered = 0; look = 0; blink = false;
    t = 0; speed = 7 * B; obs = []; score = 0;
    gap = speed * 1.1;
    setState('play');
    kick();
    var r = strip.getBoundingClientRect();     // a run starts where it can be seen
    if (r.top < 0 || r.bottom > innerHeight) strip.scrollIntoView({ block: 'nearest', behavior: reduced.matches ? 'auto' : 'smooth' });
  }
  function crash(o) {
    endedAt = Date.now();
    keepBest();
    setState('over');
    halt(); draw();
    said.textContent = 'Crashed on a ' + (o.kind === 'timeout' ? 'timeout' : 'failed check') + '. ' +
      score + (score === 1 ? ' check' : ' checks') + ' passed. Best ' + best + '.';
  }
  function stop() {                // Escape: back to the start line
    keepBest();
    obs = []; y = 0; vy = 0;
    setState('idle');
    halt(); draw(); idle();
    said.textContent = 'Stopped.';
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

  /* ── idle life: a blink, a glance; nothing moves with reduced motion ── */
  function idle() {
    clearTimeout(idleTimer);
    if (reduced.matches || state !== 'idle' || !visible) return;
    idleTimer = setTimeout(function () {
      if (state !== 'idle' || walkIn) return;
      if (Math.random() < 0.5) {
        blink = true; draw();
        setTimeout(function () { blink = false; draw(); idle(); }, 130);
      } else {
        look = Math.random() < 0.5 ? -1.3 : 1.3; draw();
        setTimeout(function () { look = 0; draw(); idle(); }, 900);
      }
    }, rnd(2200, 4200));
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
    if (k === 'Escape') { if (state === 'play' || state === 'pause') stop(); return; }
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

  /* ── pause when off screen or the tab is hidden; walk on when first seen ── */
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      var was = visible;
      visible = es[0].isIntersecting;
      if (!visible) { if (was) pause(); clearTimeout(idleTimer); return; }
      if (!seen && es[0].intersectionRatio >= 0.5) {
        seen = true;
        if (!reduced.matches && state === 'idle') { walkIn = true; gx = -1.2 * B; kick(); return; }
      }
      idle();
    }, { threshold: [0, 0.5] }).observe(strip);
  } else visible = seen = true;
  document.addEventListener('visibilitychange', function () { if (document.hidden) pause(); });

  if ('ResizeObserver' in window) new ResizeObserver(size).observe(strip);
  else addEventListener('resize', size);
  new MutationObserver(function () { ink = getComputedStyle(strip).color; draw(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  size();
  setState('idle');
  if (box.dataset.go) start();     // Run was pressed before this file arrived
})();
