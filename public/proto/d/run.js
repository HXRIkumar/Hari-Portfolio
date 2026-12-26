/* The footer game: a small pixel T-rex of its own runs along the line and jumps failed checks.
   Loaded by d.js only when the footer is near. It starts only when Play Dino is pressed. */
(function () {
  'use strict';
  var box = document.getElementById('run');
  if (!box || box.dataset.ready) return;
  box.dataset.ready = '1';

  var root = document.documentElement;
  var strip = box.querySelector('.ground'), btn = box.querySelector('.run-btn');
  var scoreEl = box.querySelector('.run-score'), bestEl = box.querySelector('.run-best'), said = box.querySelector('.run-said');
  var msg = box.querySelector('.run-msg');
  var reduced = matchMedia('(prefers-reduced-motion: reduce)');
  var KEY = 'hxri-run-best';

  var cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  strip.insertBefore(cv, strip.firstChild);
  var cx = cv.getContext('2d');

  /* the runner, drawn by hand on a pixel grid: a T-rex that runs level, with a square snout, two small forearms,
     a striped back and a long straight tail. o is the eye */
  var BODY = [
    '.....................########.',
    '....................##########',
    '....................##o#######',
    '....................##########',
    '....................##########',
    '...................#####......',
    '..................#########...',
    '..........#.##.##.#######.....',
    '......###.##.##.########......',
    '#############.##.#######.#....',
    '...######################.#...',
    '........###############.......',
    '...........##########.........',
    '............########..........'
  ];
  var LEGS = {
    stand: ['.............###.###..........', '..............##..##..........', '..............##..##..........', '..............###.###.........'],
    a:     ['............###...###.........', '...........###......##........', '...........##........#........', '...........###................'],
    b:     ['.............###.###..........', '..............####............', '..............##.##...........', '...............###............'],
    air:   ['............####.####.........', '...........##.......##........', '...........###.......###......', '..............................']
  };
  var GW = 30, GH = BODY.length + 4;

  /* all game units are B (the --bot size), so phone and desktop play the same */
  var STEP = 1 / 120;                 // fixed physics step; drawing interpolates between steps
  var X0 = 1.5, HALF = 0.3;            // the runner's centre and half its body width
  var GU = 44.4, GD = 64, V0 = 13.3;   // up 2 B in 0.3 s, down faster, so the arc reads as a hop
  var W = 0, H = 0, dpr = 1, B = 40, ink = '#fff', cell = 2.5;
  var state = 'idle';                  // idle · play · pause · over
  var y = 0, vy = 0, py = 0, dist = 0, pdist = 0, phase = 0, pphase = 0;
  var t = 0, speed = 7, gap = 0, obs = [], score = 0, buffered = 0;
  var best = 0, newBest = false, raf = 0, last = 0, acc = 0, endedAt = 0, btnAt = 0, visible = false;
  try { best = parseInt(localStorage.getItem(KEY), 10) || 0; } catch (e) {}

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function size() {
    W = strip.clientWidth; H = strip.clientHeight;
    B = W < 560 ? 28 : 40;
    ink = getComputedStyle(strip).color;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cell = Math.max(1, Math.round(1.15 * B / GH * dpr)) / dpr;      // whole device pixels, so the blocks stay crisp
    draw(1);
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
    if (y > 0 || vy > 0) {
      var g = vy > 0 ? GU : GD;
      if (Math.abs(vy) < 2) g *= 0.55;       // a short hang at the top of the arc
      vy -= g * dt; y += vy * dt;
      if (y <= 0) { y = 0; vy = 0; if (buffered > 0) jump(); }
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
    if (y === 0 && vy === 0) { vy = V0; buffered = 0; }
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
  function drawDino(al) {
    var ry = py + (y - py) * al, ph = pphase + (phase - pphase) * al;
    var legs = state === 'idle' || state === 'over' ? LEGS.stand : ry > 0 || vy > 0 ? LEGS.air : reduced.matches ? LEGS.stand : Math.floor(ph * 2) % 2 ? LEGS.a : LEGS.b;
    var x0 = Math.round((X0 * B - GW * cell / 2) * dpr) / dpr, y0 = Math.round((H - 1 - ry * B - GH * cell) * dpr) / dpr;
    BODY.concat(legs).forEach(function (row, j) {
      for (var i = 0, from = -1; i <= GW; i++) {
        var on = row[i] === '#' || (row[i] === 'o' && state === 'over');
        if (on && from < 0) from = i;
        if (!on && from >= 0) { cx.fillRect(x0 + from * cell, y0 + j * cell, (i - from) * cell, cell); from = -1; }
      }
    });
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
    drawDino(al);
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
    }
    draw(state === 'play' ? acc / STEP : 1);
    if (state === 'play') raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
  function halt() { if (raf) cancelAnimationFrame(raf); raf = 0; }

  /* ── states ── */
  function setState(s) {
    state = s;
    box.dataset.state = s;
    btn.textContent = s === 'play' ? 'Jump' : s === 'pause' ? 'Resume' : s === 'over' ? 'Play again' : 'Play Dino';
    label();
  }
  function passed(n) { return n + (n === 1 ? ' check passed' : ' checks passed'); }
  function put(el, v) { if (el.textContent !== v) el.textContent = v; }
  // the line on the strip; the live region reads the same words
  function shown() {
    return state === 'pause' ? 'Paused. Tap or press Space to go on.' : state === 'over' ? passed(score) + (newBest ? '. A new best.' : '.') : '';
  }
  function label() {
    put(scoreEl, String(score)); put(bestEl, 'Best ' + Math.max(best, score)); put(msg, shown());
    msg.hidden = !msg.textContent;
  }
  function keepBest() {
    if (score <= best) return;
    best = score;
    try { localStorage.setItem(KEY, String(best)); } catch (e) {}
  }
  function start() {
    vy = 0; buffered = 0; phase = pphase = 0; y = py = 0;
    t = 0; speed = 7; obs = []; score = 0; dist = pdist = 0; acc = 0;
    gap = speed * 1.4;
    setState('play');
    said.textContent = 'Playing.';
    kick();
    var r = strip.getBoundingClientRect();     // a run starts where it can be seen
    if (r.top < 0 || r.bottom > innerHeight) strip.scrollIntoView({ block: 'nearest', behavior: reduced.matches ? 'auto' : 'smooth' });
  }
  function crash(o) {
    endedAt = Date.now();
    newBest = score > best;
    keepBest();
    obs = [o];                       // keep only the check it ran into
    y = py = 0; vy = 0; pdist = dist;
    setState('over');
    halt(); draw(1);
    said.textContent = shown();
  }
  function stop(quiet) {             // Escape, or the strip left the screen after a game: back to the start
    keepBest();
    obs = []; y = py = 0; vy = 0; score = 0;
    setState('idle');
    halt(); draw(1);
    if (!quiet) said.textContent = 'Stopped.';
  }
  function pause() {
    if (state !== 'play') return;
    setState('pause');
    halt();
    said.textContent = shown();
  }
  function act(fromButton) {
    if (state === 'play') jump();
    else if (state === 'pause') { setState('play'); kick(); }
    else if (fromButton && Date.now() - endedAt > 350) start();
  }

  /* ── input ── */
  // while running, the button jumps on touch-down; the click that follows is not a second jump
  btn.addEventListener('pointerdown', function (e) {
    if (e.button > 0 || state !== 'play') return;
    btnAt = Date.now(); act(false);
  });
  btn.addEventListener('click', function () { if (Date.now() - btnAt > 600) act(true); });
  // a tap on the strip jumps, or goes on after a pause. It never starts a game
  strip.addEventListener('pointerdown', function (e) {
    if (e.button > 0 || state !== 'play') return;
    act(false);
  });
  strip.addEventListener('click', function () { if (state === 'pause') act(false); });

  var swallow = false;
  document.addEventListener('keydown', function (e) {
    var k = e.key, tgt = e.target;
    if (k === 'Escape') { if (state !== 'idle') stop(); return; }
    if (k !== ' ' && k !== 'Spacebar' && k !== 'ArrowUp') return;
    if (tgt && (tgt.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tgt.tagName))) return;
    // Space and Arrow Up belong to the page unless a game is on
    if (state !== 'play' && state !== 'pause') return;
    e.preventDefault();
    swallow = tgt === btn;          // the button would also click on keyup
    if (!e.repeat) act(false);
  });
  document.addEventListener('keyup', function (e) {
    if (swallow && (e.key === ' ' || e.key === 'Spacebar')) { e.preventDefault(); swallow = false; }
  });

  /* ── pause when off screen, or the window or tab is left ── */
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      var was = visible;
      visible = es[0].isIntersecting;
      if (!visible && was) { if (state === 'over') stop(true); else pause(); }
    }, { threshold: 0 }).observe(strip);
  } else visible = true;
  document.addEventListener('visibilitychange', function () { if (document.hidden) pause(); });
  addEventListener('blur', pause);

  if ('ResizeObserver' in window) new ResizeObserver(size).observe(strip);
  else addEventListener('resize', size);
  new MutationObserver(function () { ink = getComputedStyle(strip).color; draw(1); })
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
  if (box.dataset.go) start();     // Play Dino was pressed before this file arrived
})();
