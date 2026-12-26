(function () {
  'use strict';
  var root = document.documentElement;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var reduced = matchMedia('(prefers-reduced-motion: reduce)');
  var narrow = matchMedia('(max-width: 767px)');
  function onChange(mq, fn) { if (mq.addEventListener) mq.addEventListener('change', fn); else mq.addListener(fn); }
  var IO = 'IntersectionObserver' in window;

  /* ── theme ── */
  var themeBtn = $('.theme'), themeMeta = $('meta[name="theme-color"]');
  function setTheme(t) {
    root.dataset.theme = t;
    tint();
    var other = t === 'dark' ? 'Light' : 'Dark';
    themeBtn.textContent = other;
    themeBtn.setAttribute('aria-label', 'Switch to ' + other.toLowerCase() + ' theme');
  }
  // the browser's own bars take the colour of the screen under them; the last one is dark in both themes
  function tint() { themeMeta.content = root.dataset.theme === 'dark' ? '#131417' : root.classList.contains('deep') ? '#14151a' : '#eeede8'; }
  setTheme(root.dataset.theme);
  themeBtn.addEventListener('click', function () {
    var t = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('hxri-theme', t); } catch (e) {}
    setTheme(t);
  });

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function clock() { return performance.now(); }

  /* ── in-page links ── */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    var id = a.getAttribute('href').slice(1), el = id ? document.getElementById(id) : null;
    if (!el) return;
    e.preventDefault();
    if (a.classList.contains('open-case')) { openCase(el, a, !e.detail); return; }
    // tabbing carries on from the place the link names, as it does with a native jump
    el.tabIndex = -1; el.focus({ preventScroll: true });
    go(id);
    if (history.replaceState) history.replaceState(null, '', id === 'top' ? location.pathname : '#' + id);
  });

  /* ── reveal on first sight (never for what is already on screen) ── */
  if (IO) {
    var rv = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in-view'); rv.unobserve(en.target); } });
    });
    $$('.sec .label, .sec h2, .shelf, .bio, .skills, .stop > :not(.dot), .edu, .panel').filter(function (e) { return e.getBoundingClientRect().top >= innerHeight; })
      .forEach(function (e) { e.classList.add('rv'); rv.observe(e); });
  }

  /* ── bars fill once seen ── */
  if (IO) {
    var bo = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('seen'); bo.unobserve(en.target); } });
    }, { threshold: 0.6 });
    $$('.bars').forEach(function (b) { bo.observe(b); });
  } else $$('.bars').forEach(function (b) { b.classList.add('seen'); });

  /* ── project media: one line per clip, for the cards and the case studies alike.
     Optional, for the new recordings: captions (SLUG.en.vtt), transcript (SLUG-transcript.txt), full (SLUG-full.mp4).
     below: the Play button sits under the poster, because this poster has evidence in its corner ── */
  var M = '/proto/d/media/';
  var CLIPS = {
    switchboard: { video: 'switchboard.mp4', poster: 'switchboard-poster.webp', w: 960, h: 592, alt: 'A customer says their mobile data keeps cutting out: an ordinary AI agent turns roaming on, passes them to a person and gives up at 5.5 Mbps, while Switchboard also turns data saver and the VPN off and solves it at 275 Mbps.' },
    secondpass: { video: 'secondpass.mp4', poster: 'secondpass-poster.webp', w: 960, h: 592, alt: 'One rejected invoice handled by a plain AI agent, which fills in a licence from a different company, and by Second Pass, whose checker refuses the unproven value and asks a person, ending with the scores on 248 synthetic rejected invoices.' },
    loop: { image: 'loop.webp', w: 1280, h: 800, alt: 'The Loop dashboard on simulated shop data, with two campaigns the agent suggests for a person to review and the campaign pipeline from proposed to completed.' },
    rootline: { video: 'rootline.mp4', poster: 'rootline-poster.webp', w: 960, h: 1360, below: true, alt: 'Twelve alerts fire at an online shop in under three minutes, and Rootline traces them to one broken checkout update, shows the evidence and proposes the fix for a person to approve.' },
    kist: { video: 'kist.mp4', poster: 'kist-poster.webp', w: 960, h: 600, below: true, sound: true, caption: 'Two recorded calls. Sound on.', alt: "Two recorded calls with the Kist voice agent: the borrower's wife picks up and the agent books a call back without naming the debt, then the borrower confirms his birth date and the agent passes him to a person when he says he is out of work." },
    checkmate: { video: 'checkmate.mp4', poster: 'checkmate-poster.webp', w: 800, h: 450, alt: 'Overhead phone footage of a packing table: CHECKMATE flags sticky notes and moong dal placed in the wrong boxes, tells the packer which box each belongs in, and confirms the fixes.' }
  };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function buildClip(fig) {
    var c = CLIPS[fig.dataset.clip];
    if (!c || fig.firstChild) return;
    if (c.h > c.w) fig.classList.add('tall');
    if (c.video) player(fig, c);
    else {
      var im = el('img');
      im.src = M + c.image; im.alt = c.alt; im.decoding = 'async'; im.loading = 'lazy'; im.width = c.w; im.height = c.h;
      fig.appendChild(im);
    }
    var bar = $('.clip-bar', fig), cap = el(bar ? 'span' : 'figcaption');
    if (c.caption) cap.textContent = c.caption + ' ';
    [['transcript', 'Transcript'], ['full', 'Full demo']].forEach(function (x) {
      if (!c[x[0]]) return;
      var a = el('a', '', x[1]); a.href = M + c[x[0]]; cap.appendChild(a);
    });
    if (cap.firstChild) (bar || fig).appendChild(cap);
  }
  // the poster shows until the reader presses play; nothing loads or plays before that, and a clip that fails gives the poster back
  var WAIT = 12000;                                                              // with not one byte arriving
  function player(fig, c) {
    var name = $('#ch-' + fig.dataset.clip).textContent, going = false, timer = 0, note = null;
    var box = el('div', 'media'), v = el('video'), btn = el('button', 'play');
    v.preload = 'none'; v.playsInline = true; v.setAttribute('playsinline', '');
    v.width = c.w; v.height = c.h;
    if (!c.sound) { v.muted = true; v.loop = true; v.setAttribute('muted', ''); }
    v.setAttribute('aria-label', c.alt);
    if (fig.closest('.case')) v.poster = M + c.poster; else v.dataset.poster = M + c.poster;   // the cards' posters wait their turn
    if (c.captions) { var tr = el('track'); tr.kind = 'captions'; tr.srclang = 'en'; tr.label = 'English'; tr.default = true; tr.src = M + c.captions; v.appendChild(tr); }
    btn.type = 'button';
    btn.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4.5 2.6v10.8L13 8z" fill="currentColor"/></svg><span>Play</span>';
    btn.setAttribute('aria-label', 'Play the ' + name + ' clip' + (c.sound ? ', with sound' : ''));
    function calm() { clearTimeout(timer); timer = 0; box.classList.remove('busy'); }
    function watch() { if (!going || timer) return; box.classList.add('busy'); timer = setTimeout(function () { fail('The clip is taking too long.'); }, WAIT); }
    function fail(why) {
      if (!going) return;
      var had = fig.contains(document.activeElement);
      going = false; calm();
      v.pause(); v.controls = false; v.removeAttribute('src'); v.load();       // no source: the poster is back
      note = el('div', 'clip-note'); note.setAttribute('role', 'status');
      var again = el('button', '', 'Try again'), file = el('a', '', 'Open the file');
      again.type = 'button'; again.setAttribute('aria-label', 'Try the ' + name + ' clip again'); file.href = M + c.video;
      note.appendChild(el('span', '', why)); note.appendChild(again); note.appendChild(file);
      again.addEventListener('click', start);
      fig.appendChild(note);
      if (had) again.focus({ preventScroll: true });
    }
    function start(e) {
      if (note) { note.remove(); note = null; }
      going = true; btn.hidden = true;
      if (v.canPlayType('video/mp4; codecs="avc1.42E01E"') === '') { fail('This browser cannot play the clip.'); return; }
      v.src = M + c.video; v.controls = true;
      if (!e || !e.detail) v.focus({ preventScroll: true });                     // pressed with a key: the controls are next. A tap needs no ring
      watch();
      var pr = v.play();
      if (pr && pr.catch) pr.catch(function (e) {
        if (e.name === 'AbortError') return;                                     // the reader moved on before it began
        if (e.name === 'NotAllowedError') { calm(); return; }                    // the browser wants a second press: its controls are there
        fail('The clip did not load.');
      });
    }
    btn.addEventListener('click', start);
    v.addEventListener('error', function () { fail('The clip did not load.'); });
    ['playing', 'pause', 'timeupdate', 'ended'].forEach(function (t) { v.addEventListener(t, calm); });
    v.addEventListener('waiting', watch); v.addEventListener('stalled', function () { if (!v.paused && v.readyState < 3) watch(); });
    v.addEventListener('progress', function () { if (timer) { clearTimeout(timer); timer = 0; watch(); } });
    box.appendChild(v); fig.appendChild(box);
    if (c.below) fig.appendChild(el('div', 'clip-bar')).appendChild(btn); else box.appendChild(btn);
    if (inView) inView.observe(v);
  }
  // one clip at a time, and only while it can be seen. Nothing starts again by itself
  function hush(where) { $$('video', where).forEach(function (v) { v.pause(); }); }
  var inView = IO ? new IntersectionObserver(function (es) {
    es.forEach(function (en) { if (en.intersectionRatio < 0.15 && !document.fullscreenElement) en.target.pause(); });
  }, { threshold: [0, 0.15] }) : null;
  document.addEventListener('play', function (e) { $$('video').forEach(function (v) { if (v !== e.target) v.pause(); }); }, true);
  document.addEventListener('visibilitychange', function () { if (document.hidden) hush(); });
  function posters() { $$('video[data-poster]').forEach(function (v) { v.poster = v.dataset.poster; v.removeAttribute('data-poster'); }); }

  /* ── work: six buttons, one preview. Only the reader changes it; the page never moves ── */
  var picks = $$('.pick'), pvs = picks.map(function (b) { return document.getElementById(b.getAttribute('aria-controls')); });
  var pickSaid = $('.pick-said'), picked = 0;
  pvs.forEach(function (v) {
    var c = CLIPS[$('.clip', v).dataset.clip];
    v.classList.toggle('side', c.h > c.w);
  });
  // a poster starts loading when a finger or the pointer reaches its name, and the rest once the reader starts looking around
  function warm(i) { var c = CLIPS[$('.clip', pvs[i]).dataset.clip]; if (!c.warm) { c.warm = new Image(); c.warm.src = M + (c.poster || c.image); } }
  buildClip($('.clip', pvs[0]));
  picks.forEach(function (b, i) {
    ['pointerenter', 'focus'].forEach(function (t) { b.addEventListener(t, function () { warm(i); }); });
    b.addEventListener('click', function () {
      if (i === picked) return;
      setTimeout(function () { picks.forEach(function (x, j) { warm(j); }); }, 300);
      hush(pvs[picked]);
      buildClip($('.clip', pvs[i])); posters();
      picks[picked].setAttribute('aria-pressed', 'false'); pvs[picked].classList.remove('on');
      b.setAttribute('aria-pressed', 'true'); pvs[i].classList.add('on');
      picked = i;
      pickSaid.textContent = 'Showing ' + $('.pick-name', b).textContent;
    });
  });

  /* ── the full case study, in a dialog. Escape comes with the element; the way back is kept here, because Safari does not focus a clicked link ── */
  var opener = null;
  function openCase(d, from, keys) {
    opener = from;
    $$('.clip', d).forEach(buildClip);
    pvs.forEach(hush);
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
    if (!keys) { d.tabIndex = -1; d.focus({ preventScroll: true }); }            // opened by a tap: no ring on Close
    d.scrollTop = 0;
  }
  $$('.case').forEach(function (d) {
    function shut() { if (d.close) d.close(); else d.removeAttribute('open'); hush(d); }
    d.addEventListener('close', function () { hush(d); if (opener && opener.isConnected) opener.focus({ preventScroll: true }); opener = null; });
    d.addEventListener('click', function (e) { if (e.target === d || e.target.closest('.case-x')) shut(); });
  });

  /* ── the question box and the footer game load only when the reader is near, or asks for them ── */
  function script(src) { var s = document.createElement('script'); s.src = src; s.async = true; document.head.appendChild(s); }
  function nearby(e, margin, fn) {
    if (!IO) { fn(); return; }
    var o = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { o.disconnect(); fn(); } }, { rootMargin: margin });
    o.observe(e);
  }
  var askForm = $('.askf'), askOn = false, runBox = $('#run'), runOn = false;
  function loadAsk() { if (!askOn) { askOn = true; script('/proto/d/ask.js'); } }
  function loadRun() { if (!runOn) { runOn = true; script('/proto/d/run.js'); } }
  nearby($('#ask'), '100% 0px', loadAsk);
  nearby(runBox, '0px 0px 600px 0px', loadRun);
  askForm.addEventListener('submit', function (e) { e.preventDefault(); if (!askForm.dataset.ready) { askForm.dataset.go = '1'; loadAsk(); } });
  $('.run-btn', runBox).addEventListener('click', function () {
    if (!runBox.dataset.ready) { runBox.dataset.go = '1'; loadRun(); }
  });

  /* ── one frame loop for the page: the bar, the experience line, the closing marks and the Star Agent ── */
  var BAR = 48, live = false, dirty = true, raf = 0, lastT = 0, VH = 0, VW = 0;
  function remeasure() { dirty = true; wake(); }
  function wake() { if (!raf) { lastT = 0; raf = requestAnimationFrame(frame); } }

  /* layout offsets, not screen boxes: a line that is still fading up reads as at rest */
  function offsetIn(e, anc) {
    var x = 0, y = 0;
    while (e && e !== anc) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
    return [x, y];
  }

  /* ───────── where each section opens ─────────
     One table for the links, the bar's label and the agent. A chapter that fits the screen has one place, a = b.
     A taller one is read freely from a, its opening right under the bar, to b, where its last line is on screen. */
  var RESTS = $$('.hero, [data-name]').map(function (e) { return { el: e, id: e.id, name: e.dataset.name || '', top: 0, bottom: 0, a: 0, b: 0 }; });
  function rest(id) { return RESTS.filter(function (r) { return r.id === id; })[0]; }
  var about = rest('about');
  function bounds() {
    var H = window.innerHeight, max = Math.max(0, root.scrollHeight - H), n = RESTS.length - 1;
    RESTS.forEach(function (r, i) {
      var a = i ? r.top - BAR : 0, b = r.bottom - H;
      if (i === n) { a = r.top; b = max; }      // the last screen fills the window, bar and all, and ends with the page
      r.a = clamp(a, 0, max); r.b = clamp(Math.max(a, b), 0, max);
    });
    return max;
  }

  /* ───────── the scroll ─────────
     The scroll belongs to the reader: nothing here stops it, steers it or finishes it. Only a link they press moves the page,
     and any touch, wheel or key takes over from that at once. */
  var anim = null, seen = window.scrollY, used = false, moving = false, quiet = 0;

  function jump(y) { seen = y; window.scrollTo({ top: y, behavior: 'instant' }); }
  function slide(now) {
    var a = anim, t = clamp((now - a.t0) / a.ms, 0, 1), y = a.y0 + (a.y1 - a.y0) * (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2);
    if (t === 1) anim = null;
    jump(y);
    return y;
  }
  function go(id, now) {
    var r = rest(id); if (!r) return;
    if (!now) nextUp();
    if (dirty) measure(); else bounds();
    var y = Math.round(r.a), d = Math.abs(y - window.scrollY);
    anim = null;
    if (now) { jump(y); fresh = true; }
    else if (reduced.matches || d < 1) jump(y);
    else anim = { y0: window.scrollY, y1: y, t0: clock(), ms: clamp(360 + 0.16 * d, 420, 900) };
    wake();
  }

  addEventListener('scroll', function () {
    wake();
    if (anim) return;
    if (!used) resized();                                                       // still loading: the browser may have moved to stay with a section that shifted
    seen = window.scrollY;
    moving = true; clearTimeout(quiet); quiet = setTimeout(function () { moving = false; }, 140);
  }, { passive: true });
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (t) {
    addEventListener(t, function () { anim = null; used = true; nextUp(); }, { passive: true });
  });

  /* ───────── the bar ───────── hidden means hidden: no focus and nothing read out */
  var bar = $('.bar'), where = $('.bar-where'), topBrand = $('.top .brand'), onwardB = 0, contactT = Infinity;
  function chrome(S) {
    var on = S > onwardB - BAR, deep = S >= contactT - 26, i = RESTS.length - 1;
    if (bar._on !== on) {
      if (!on && bar.contains(document.activeElement)) topBrand.focus({ preventScroll: true });
      bar._on = on; bar.classList.toggle('on', on); bar.inert = !on;
    }
    if (bar._d !== deep) { bar._d = deep; bar.classList.toggle('deep', deep); root.classList.toggle('deep', deep); tint(); }
    while (i > 1 && S < (RESTS[i - 1].b + RESTS[i].a) / 2) i--;
    if (bar._i !== i) {
      bar._i = i; where.textContent = RESTS[i].name;
      // the address names the section the reader left: drop it, or Safari goes back there on a reload
      if (used && !anim && location.hash && location.hash !== '#' + RESTS[i].id) history.replaceState(history.state, '', location.pathname + location.search);
    }
  }

  /* ───────── experience ───────── one curve through the dots, and nothing else decides where the agent goes.
     The samples are worked out from the curve's own numbers and kept until the curve changes; only its place on the page is read again. */
  var path = $('.path'), svg = $('.path-line', path), ahead = $('.ahead', svg), line = $('.done', svg);
  var lut = [], L = 0, ox = 0, oy = 0, dots = [], lastOff = -1, drawn = '';
  function readPath() {
    var pts = $$('.dot', path).map(function (d) {
      var o = offsetIn(d, path);
      return [+(o[0] + d.offsetWidth / 2).toFixed(1), +(o[1] + d.offsetHeight / 2).toFixed(1), d];
    }), po = offsetIn(path, null);
    ox = po[0]; oy = po[1];
    return { pts: pts, w: path.offsetWidth, h: path.offsetHeight };
  }
  function drawPath(q) {
    var pts = q.pts, d = 'M' + pts[0][0] + ' ' + pts[0][1], k = d + '|' + pts.map(function (p) { return p[0] + ' ' + p[1]; }) + '|' + q.w + '|' + q.h, i, j, s;
    if (k === drawn) return;
    drawn = k; s = [{ l: 0, x: pts[0][0], y: pts[0][1] }];
    for (i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i], h = +((b[1] - a[1]) / 2).toFixed(1), y1 = +(a[1] + h).toFixed(1), y2 = +(b[1] - h).toFixed(1), n = Math.max(8, Math.ceil((b[1] - a[1]) / 6));
      d += 'C' + a[0] + ' ' + y1 + ' ' + b[0] + ' ' + y2 + ' ' + b[0] + ' ' + b[1];
      for (j = 1; j <= n; j++) {
        var t = j / n, u = 1 - t, z = s[s.length - 1];
        var x = (u * u * u + 3 * u * u * t) * a[0] + (3 * u * t * t + t * t * t) * b[0], y = u * u * u * a[1] + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * b[1];
        s.push({ l: z.l + Math.sqrt((x - z.x) * (x - z.x) + (y - z.y) * (y - z.y)), x: x, y: y });
      }
    }
    svg.setAttribute('width', q.w); svg.setAttribute('height', q.h); svg.setAttribute('viewBox', '0 0 ' + q.w + ' ' + q.h);
    line.setAttribute('d', d); ahead.setAttribute('d', d);
    L = line.getTotalLength();
    var fit = L / s[s.length - 1].l;
    s.forEach(function (z) { z.l *= fit; });
    lut = s; lastOff = -1;
    dots = pts.filter(function (p) { return !p[2].closest('.next'); }).map(function (p) { return { el: p[2], l: lAt(oy + p[1]) }; });   // the open dot stays open
  }
  function lAt(y) {
    y -= oy;
    var n = lut.length - 1;
    if (n < 1 || y <= lut[0].y) return 0;
    if (y >= lut[n].y) return L;
    var lo = 0, hi = n;
    while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (lut[mid].y <= y) lo = mid; else hi = mid; }
    var A = lut[lo], C = lut[hi];
    return A.l + (C.l - A.l) * (C.y > A.y ? (y - A.y) / (C.y - A.y) : 0);
  }
  function ptAt(l) {
    var lo = 0, hi = lut.length - 1;
    l = clamp(l, 0, L);
    while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (lut[mid].l <= l) lo = mid; else hi = mid; }
    var A = lut[lo], C = lut[hi], ds = C.l - A.l || 1, t = (l - A.l) / ds;
    return { x: ox + A.x + (C.x - A.x) * t, y: oy + A.y + (C.y - A.y) * t, sx: (C.x - A.x) / ds };
  }

  /* ───────── the Star Agent ─────────
     The art: box size, the hip each pose turns on, the box the figure fills (fractions of the box),
     m, the box height that gives every pose the same body size, and top, the tallest it is ever shown (phone, wide). */
  var ART = {
    chair: { f: 'chair', w: 648, h: 864, ax: 0.5, ay: 0.56, bb: [0.069, 0.078, 0.931, 0.981], m: 0.84, top: [118, 264] },
    seat:  { f: '01-seated', w: 648, h: 864, ax: 0.5, ay: 0.56, bb: [0.006, 0.003, 0.941, 0.998], m: 0.84, top: [118, 264] },
    fall:  { f: '02-freefall', w: 864, h: 864, ax: 0.46, ay: 0.49, bb: [0.015, 0.006, 0.971, 0.997], m: 0.88, top: [100, 190] },
    rec:   { f: '04-recovery', w: 864, h: 864, ax: 0.48, ay: 0.48, bb: [0.035, 0.006, 0.993, 0.999], m: 0.88, top: [100, 210] },
    land:  { f: '05-landing', w: 864, h: 576, ax: 0.51, ay: 0.62, bb: [0.012, 0.017, 0.993, 0.986], m: 0.62, top: [124, 186] },
    stand: { f: '06-standing', w: 576, h: 864, ax: 0.49, ay: 0.49, bb: [0.248, 0.005, 0.767, 0.995], m: 1, top: [112, 207] }
  };
  var U0 = 100, POSES = ['seat', 'fall', 'stand', 'rec', 'land'];
  // three sizes of each drawing, same crop: the smallest that is sharp on this screen
  function src(k) {
    var a = ART[k], need = a.top[narrow.matches ? 0 : 1] * Math.min(window.devicePixelRatio || 1, 3) * 0.97;
    return '/proto/d/agent/' + a.f + (need <= a.h / 2 ? '-s' : need <= a.h / 1.5 ? '-m' : '') + '.webp';
  }
  // the hip of pose k at box height h, from its visible centre, left or right (xm) and its feet or box centre (ym)
  function hip(k, h, x, xm, y, ym) {
    var a = ART[k], bw = h * a.w / a.h, b = a.bb;
    var bx = x - (xm === 'l' ? b[0] : xm === 'r' ? b[2] : (b[0] + b[2]) / 2) * bw;
    var by = ym === 'f' ? y - b[3] * h : y - (b[1] + b[3]) / 2 * h;
    return [bx + a.ax * bw, by + a.ay * h];
  }
  function vis(k, h) { var a = ART[k]; return (a.bb[2] - a.bb[0]) * h * a.w / a.h; }
  var EDGE = 24;                                      // clear margin around each drawing (see .agent-art): Safari on iPhone leaves slivers of a shadow that falls outside its picture
  function scaleT(k, h) {
    var a = ART[k], u = h / a.h;
    return 'translate(' + (-(a.ax * a.w + EDGE) * u).toFixed(2) + 'px,' + (-(a.ay * a.h + EDGE) * u).toFixed(2) + 'px) scale(' + u.toFixed(5) + ')';
  }
  function img(k, cls) {
    var i = el('img', cls);
    i.alt = ''; i.decoding = 'async'; i.draggable = false; i.setAttribute('aria-hidden', 'true');
    i.width = ART[k].w; i.height = ART[k].h;
    return i;
  }
  var stage = el('div', 'stage');                   // as wide as the page and no wider: a drawing half off the edge never widens a phone's screen
  document.body.appendChild(stage);
  function figure() {
    var f = el('div', 'agent'), nod = el('div', 'agent-nod');
    f.setAttribute('aria-hidden', 'true'); f.appendChild(nod); stage.appendChild(f);
    return { el: f, nod: nod, im: {} };
  }
  var man = figure(), chair = img('chair', 'agent-chair'), stills = [], art = {};
  stage.appendChild(chair);

  /* what the air does, and what he carries: a pendant on a live thread. The strokes of air ride with him. The pendant has its own
     layer, drawn in screen pixels from the point between his fingertips, so his size and lean are applied once, in grip().
     HAND is that point in each drawing. Standing, his hand is in the pocket: there it hangs from the cuff, like a watch chain */
  var HAND = { seat: [0.077, 0.668], fall: [0.109, 0.732], stand: [0.634, 0.466], rec: [0.952, 0.142], land: [0.074, 0.35] };
  var NS = 'http://www.w3.org/2000/svg', charm = el('div', 'charm'), air = document.createElementNS(NS, 'svg');
  charm.setAttribute('aria-hidden', 'true');
  // .spare stands in only if the picture cannot load; the two are never shown together
  charm.innerHTML = '<svg width="1" height="1" focusable="false"><path class="thread-edge"/><path class="thread"/><path class="thread-twist"/><g class="star">' +
    '<image class="art" preserveAspectRatio="xMidYMid meet" pointer-events="none"/>' +
    '<g class="spare" pointer-events="none"><circle class="ring" r="1.5"/><path class="star-rim" d="M0 1.2C.9 8.6 2.4 10.2 9.2 11.2 2.4 12.2 .9 13.8 0 21.6 -.9 13.8 -2.4 12.2 -9.2 11.2 -2.4 10.2 -.9 8.6 0 1.2z"/></g>' +
    '<circle class="star-hit"/></g></svg>';
  air.setAttribute('class', 'air'); air.setAttribute('viewBox', '-100 -100 200 200');
  var gusts = [['M-62,-70C-72,-40,-54,-14,-64,22', 0], ['M-34,-96C-42,-78,-32,-64,-37,-46', 0.5], ['M60,-92C48,-62,70,-36,58,-4', 0.25], ['M80,-30C72,-4,88,18,78,50', 0.8], ['M-80,6C-88,26,-74,44,-82,68', 0.65], ['M22,58C16,70,26,82,19,98', 0.1]].map(function (d) {
    var g = document.createElementNS(NS, 'path'); g.setAttribute('d', d[0]); g.setAttribute('pathLength', 1); g._at = d[1]; air.appendChild(g); return g;
  });
  man.el.insertBefore(air, man.nod); stage.appendChild(charm);
  function gust() { air.style.width = air.style.height = (1.36 * U0).toFixed(1) + 'px'; air.style.margin = (-0.68 * U0).toFixed(1) + 'px'; }
  function blow(k, v) {
    var up = k === 'fall' || k === 'rec', o = up ? Math.min(1, 0.5 + Math.abs(v) * 0.6).toFixed(1) : '0';
    if (air._o !== o) { air._o = o; air.style.opacity = o; }
    if (up) gusts.forEach(function (g) { g.style.strokeDashoffset = (((p / 340 + g._at) % 1 + 1) % 1 * 1.5 - 1).toFixed(3); });
  }
  /* the pendant: one damped pendulum on a slightly elastic thread, moved by nothing but his hand and the reader's.
     th is the angle from straight down (right is positive), e what the thread gives beyond L, both in screen pixels and seconds.
     It is stepped by frame(), so nothing runs once it is still */
  var ART128 = '/proto/d/agent/Cobalt-Star-Pendant-128.png', EYE = 0.1319;       // the hole in the eyelet: half way across, this far down
  var star = $('.star', charm), pic = $('.art', charm), hit = $('.star-hit', charm), threads = [].slice.call(charm.querySelectorAll('path[class^="thread"]'));
  var SWAY = 2 * Math.PI / 0.95, SWAYD = 0.35, GIVE = 11.3, GIVED = 0.2;           // how fast and how damped: the swing, then the thread
  var yo = { th: 0, w: 0, e: 0, ve: 0, a: 0, L: 30, D: 0, x: 0, y: 0, g: null, st: null, fx: 0, fy: 0, sx: 0, sy: 0, held: null, moved: 0, still: false, play: -1, known: false, spin: -1, turn: 0 };
  (function () {
    var i = new Image(); i.decoding = 'async'; i.src = ART128;
    (i.decode ? i.decode() : new Promise(function (yes, no) { i.onload = yes; i.onerror = no; })).then(function () { pic.setAttribute('href', ART128); star.classList.add('has-art'); }, function () { star.classList.add('no-art'); });
  })();
  // the point between his fingertips, on the screen, for a drawing k at the place st
  function grip(k, st) {
    var a = ART[k], h = st.u * a.m, x = (HAND[k][0] - a.ax) * h * a.w / a.h, y = (HAND[k][1] - a.ay) * h, r = st.r * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    return { x: st.x + x * c - y * s, y: st.y + x * s + y * c };
  }
  function rebase() { yo.st = null; yo.fx = yo.fy = yo.sx = yo.sy = 0; }          // what just moved was the layout, not his hand
  function soft(v, m) { return m * Math.tanh(v / m); }
  var FAR = 260;                                                                   // a pull stretches the thread up to this much, harder the further it goes
  function dangle(st, S, dt, jumped) {
    var g = grip(pk, st), size = clamp(0.15 * st.u, 28, 44) / 0.85, n, h, i, r, x, y, sin;
    yo.L = Math.max(15, 0.125 * st.u);
    if (jumped) rebase();
    if (yo.st) {                                                                   // the same drawing then and now, so a change of pose pushes nothing
      var o = grip(pk, yo.st), k = 1 - Math.exp(-dt / 0.06), sx, sy;
      if (Math.abs(g.x - o.x) + Math.abs(g.y - o.y) > 0.6 * VH) rebase();
      else {
        yo.fx += ((g.x - o.x) / dt - yo.fx) * k; yo.fy += ((g.y - o.y) / dt - yo.fy) * k;
        sx = soft(yo.fx, 260); sy = soft(yo.fy, 900);
        if (!yo.held) {
          var push = -0.0068 * (sx - yo.sx), top = Math.sqrt(yo.th * yo.th + yo.w * yo.w / (SWAY * SWAY));      // top: how far it is already on its way to swinging
          if (push * (yo.w || yo.th) > 0) push *= Math.max(0, 1 - top / 0.36);   // scrolling alone never throws it past about 22 degrees
          yo.w += push * Math.cos(yo.th);
          yo.ve -= 0.0004 * yo.L * (sy - yo.sy) * Math.max(0, 1 - Math.sqrt(yo.e * yo.e + yo.ve * yo.ve / (GIVE * GIVE)) / (0.05 * yo.L));
        }
        yo.sx = sx; yo.sy = sy;
      }
    }
    yo.st = { x: st.x, y: st.y, u: st.u, r: st.r };
    if (bl < 1 && pv) { var f = grip(pv, st), m = smooth(bl); g = { x: f.x + (g.x - f.x) * m, y: f.y + (g.y - f.y) * m }; }      // the hand changes with the drawing
    yo.g = g;
    if (yo.held) {
      x = yo.held.x - yo.held.dx - g.x; y = yo.held.y - yo.held.dy - g.y; r = Math.hypot(x, y);
      if (r > yo.L) r = yo.L + FAR * (1 - Math.exp(-(r - yo.L) / FAR));
      var th = r > 1 ? Math.atan2(x, y) : yo.th, turn = th - yo.th, q = 1 - Math.exp(-dt / 0.05);
      if (turn > Math.PI) turn -= 2 * Math.PI; if (turn < -Math.PI) turn += 2 * Math.PI;
      yo.w += (clamp(turn / dt, -7, 7) - yo.w) * q; yo.ve += (clamp((r - yo.L - yo.e) / dt, -700, 700) - yo.ve) * q;
      yo.th = th; yo.e = r - yo.L;
    } else if (yo.play >= 0 && pk === 'seat') {
      // seated, he plays with it: up to his fingers, down, up, down, and home. Every turn slows into the next
      yo.play += dt;
      var low = Math.min(0.24 * st.u, VW < 768 ? 26 : 74);
      if (g.x - 0.35 * size < line2.r + 6) low = clamp(line2.t - S - g.y - yo.L - 0.8 * size - 4, 18, low);      // over the headline it stops short of the letters
      var top = Math.max(11, 0.36 * yo.L) - yo.L, way = [0, top, low, top, low, 0], long = [0.42, 0.62, 0.62, 0.62, 0.5], i0 = 0, t0 = yo.play, e0 = yo.e;
      while (i0 < 5 && t0 > long[i0]) t0 -= long[i0++];
      yo.e = i0 < 5 ? way[i0] + (way[i0 + 1] - way[i0]) * smooth(t0 / long[i0]) : 0;
      yo.ve = (yo.e - e0) / dt;
      if (i0 > 4) { yo.play = -1; yo.ve = 0; }
      r = yo.L + yo.e;
    } else {
      yo.play = -1;
      for (n = Math.ceil(dt / 0.008), h = dt / n, i = 0; i < n; i++) {
        yo.w += (-SWAY * SWAY * Math.sin(yo.th) - 2 * SWAYD * SWAY * yo.w) * h; yo.th += yo.w * h;
        yo.ve += (-GIVE * GIVE * yo.e - 2 * GIVED * GIVE * yo.ve) * h; yo.e += yo.ve * h;
        if (yo.L + yo.e < 5) { yo.e = 5 - yo.L; yo.ve = Math.abs(yo.ve) * 0.55; }  // back at his fingers: it drops again
      }
      r = yo.L + yo.e;
    }
    // a press sends it twice round his hand, quick at first and slowing into place
    if (yo.spin >= 0) {
      yo.spin += dt / 1.15;
      if (yo.spin >= 1) { yo.spin = -1; yo.turn = 0; } else yo.turn = 4 * Math.PI * (1 - Math.pow(1 - yo.spin, 3));
    }
    // a tight thread is straight and the pendant points along it; a loose one bends and the pendant hangs straight down
    var want = -yo.th * 57.2958 * clamp((r / yo.L - 0.35) / 0.5, 0, 1);
    yo.a += (want - yo.a) * (1 - Math.exp(-dt / 0.035));
    yo.still = !yo.held && yo.play < 0 && yo.spin < 0 && Math.abs(yo.th) < 0.004 && Math.abs(yo.w) < 0.03 && Math.abs(yo.e) < 0.12 && Math.abs(yo.ve) < 2 && Math.abs(yo.a) < 0.4 && Math.abs(yo.fx) + Math.abs(yo.fy) < 3 && bl === 1;
    if (g.y < -200 || g.y > VH + 200 || !isFinite(yo.th + yo.w + yo.e + yo.ve)) yo.still = true;
    if (yo.still) { yo.th = yo.w = yo.e = yo.ve = yo.a = yo.fx = yo.fy = yo.sx = yo.sy = 0; yo.turn = 0; yo.spin = -1; r = yo.L; }
    sin = Math.sin(yo.th + yo.turn); x = r * sin; y = r * Math.cos(yo.th + yo.turn); yo.x = x; yo.y = y;
    hang(x, y, Math.max(0, yo.L - r), size, st.u);
    var T = 'translate3d(' + g.x.toFixed(2) + 'px,' + (st.page ? g.y + S : g.y).toFixed(2) + 'px,0)';
    if (charm._t !== T) { charm._t = T; charm.style.transform = T; }
    return !yo.still;
  }
  // the thread ends and the pendant turns at one and the same point: the middle of the hole
  function hang(x, y, slack, D, u) {
    var X = x.toFixed(2), Y = y.toFixed(2), side = x < 0 ? 1 : -1, q = 'M0 0Q' + (x / 2 + side * slack * 0.55).toFixed(2) + ' ' + (y / 2 + slack * 0.6).toFixed(2) + ' ' + X + ' ' + Y, t = 'translate(' + X + ' ' + Y + ') rotate(' + (yo.a - yo.turn * 57.2958).toFixed(2) + ')';
    if (yo._q !== q) { yo._q = q; threads.forEach(function (z) { z.setAttribute('d', q); }); }
    if (yo._r !== t) { yo._r = t; star.setAttribute('transform', t); }
    if (Math.abs(D - yo.D) < 0.05) return;
    yo.D = D;
    pic.setAttribute('x', (-0.5 * D).toFixed(2)); pic.setAttribute('y', (-EYE * D).toFixed(2)); pic.setAttribute('width', D.toFixed(2)); pic.setAttribute('height', D.toFixed(2));
    $('.spare', charm).setAttribute('transform', 'scale(' + (0.793 * D / 21.6).toFixed(3) + ')');
    hit.setAttribute('cy', (0.394 * D).toFixed(1)); hit.setAttribute('r', Math.max(20, 0.5 * D).toFixed(1));
    charm.style.setProperty('--tw', clamp(u / 200, 0.72, 1.2).toFixed(2));
  }
  // it shows that it can be played with, only on the opening screen, and less often once the reader has pulled it
  function toy() {
    if (live && cur && pk === 'seat' && yo.still && !yo.held && !document.hidden && !$('.case[open]')) { yo.play = 0; yo.th = yo.w = 0; wake(); }
    setTimeout(toy, yo.known ? 9000 : 4400);
  }
  setTimeout(toy, 1200);
  function flick() { yo.play = -1; yo.spin = 0; yo.turn = 0; yo.ve += 5 * yo.L; wake(); }
  hit.addEventListener('touchstart', function (e) { if (e.cancelable) e.preventDefault(); }, { passive: false });      // a finger on the star pulls it, it does not scroll
  hit.addEventListener('pointerdown', function (e) {
    if (!live || !cur || e.button) return;
    e.preventDefault();
    try { hit.setPointerCapture(e.pointerId); } catch (x) {}
    if (!yo.g) return;
    // it stays under the finger exactly where it was taken: undo the stretch to find what the pointer is holding
    var r = yo.L + yo.e, t = r > yo.L ? yo.L - FAR * Math.log(1 - Math.min(0.98, yo.e / FAR)) : r, k = t / Math.max(r, 0.01);
    yo.held = { id: e.pointerId, since: clock(), x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, dx: e.clientX - yo.g.x - yo.x * k, dy: e.clientY - yo.g.y - yo.y * k };
    yo.moved = 0; yo.w = yo.ve = 0; yo.play = -1;
    if (yo.spin >= 0) { yo.th = Math.atan2(yo.x, yo.y); yo.a = -yo.th * 57.2958; yo.spin = -1; yo.turn = 0; }          // caught in mid turn
    root.classList.add('pulling'); clearInterval(yo.watch); yo.watch = setInterval(tooLong, 100); wake();
  });
  // heard on the whole window: the star trails behind the pointer, and Safari can drop a capture, so the release may land anywhere
  function letGo(e) {
    if (!yo.held || (e && e.pointerId !== undefined && e.pointerId !== yo.held.id)) return;
    yo.held = null; clearInterval(yo.watch); root.classList.remove('pulling'); wake();
    if (yo.moved > 4) { yo.known = true; return; }
    if (!e || e.type !== 'pointerup') return;
    // only a press: what lies under the star gets it, or he spins it
    hit.style.pointerEvents = 'none';
    var under = document.elementFromPoint(e.clientX, e.clientY), go = under && under.closest('a,button,input,summary');
    hit.style.pointerEvents = '';
    if (go) { go.focus({ preventScroll: true }); go.click(); } else flick();
  }
  // whatever happens to the release, it is on its way back within two seconds
  function tooLong() { if (yo.held && clock() - yo.held.since > 2000) letGo(); }
  addEventListener('pointermove', function (e) {
    if (!yo.held || e.pointerId !== yo.held.id) return;
    if (e.pointerType === 'mouse' && !e.buttons) { letGo(); return; }                // the button is already up: that release was lost
    yo.held.x = e.clientX; yo.held.y = e.clientY;
    yo.moved = Math.max(yo.moved, Math.hypot(e.clientX - yo.held.x0, e.clientY - yo.held.y0));
    wake();
  }, { passive: true });
  ['pointerup', 'pointercancel'].forEach(function (t) { addEventListener(t, letGo); });
  ['mouseup', 'touchend', 'touchcancel', 'blur', 'dragend'].forEach(function (t) { addEventListener(t, function () { if (yo.held) setTimeout(letGo, 0); }); });
  ['mousedown', 'dragstart'].forEach(function (t) { hit.addEventListener(t, function (e) { e.preventDefault(); }); });      // no text selection or picture drag takes over
  document.addEventListener('click', function (e) {
    if (!live || !cur || !e.target.closest || e.target.closest('a,button,input,textarea,video,summary,dialog,canvas,.charm')) return;
    var b = frameOf(cur).box;
    if (e.clientX > b[0] - 8 && e.clientX < b[2] + 8 && e.clientY > b[1] - 8 && e.clientY < b[3] + 8) flick();
  });
  document.addEventListener('visibilitychange', rebase);
  function addPose(fig, k) {
    if (!fig.im[k]) {
      var i = fig.im[k] = img(k, 'agent-art');
      i.style.transform = scaleT(k, U0 * ART[k].m);          // small from the start: at full size it would widen a phone's page
      fig.nod.appendChild(i);
    }
    return fig.im[k];
  }
  // every drawing loads on its own. One that fails leaves him in the last pose that did load
  function need(k, fig, prio) {
    if (art[k]) { if (k !== 'chair' && !(fig || man).im[k]) addPose(fig || man, k).src = src(k); return art[k]; }
    var i = k === 'chair' ? chair : addPose(fig || man, k), q = art[k] = { ok: false, done: false };
    if (prio) i.fetchPriority = prio;
    i.src = src(k);
    q.p = (i.decode ? i.decode() : new Promise(function (yes, no) { i.onload = yes; i.onerror = no; }))
      .then(function () { q.ok = true; }, function () {}).then(function () { q.done = true; if (!q.ok && k === 'rec') root.classList.remove('marks'); if (k === 'chair' || k === 'seat') chairOn(); wake(); });
    return q;
  }
  function ok(k) { return !!art[k] && art[k].ok && (k !== 'seat' || (art.chair && art.chair.ok)); }
  function chairOn() { chair.classList.toggle('on', ok('seat')); }

  /* page boxes: elements from their layout offsets, text lines from their fragments */
  function box(e) { var o = offsetIn(e, null); return { l: o[0], t: o[1], r: o[0] + e.offsetWidth, b: o[1] + e.offsetHeight }; }
  function lines(e) {
    var rg = document.createRange(), bc = e.getBoundingClientRect(), o = offsetIn(e, null), out = [];
    rg.selectNodeContents(e);
    Array.prototype.forEach.call(rg.getClientRects(), function (c) {
      if (c.width < 1 || c.height < 1) return;
      var q = { l: c.left - bc.left + o[0], r: c.right - bc.left + o[0], t: c.top - bc.top + o[1], b: c.bottom - bc.top + o[1] };
      var z = out[out.length - 1];
      if (z && Math.abs(q.b - z.b) < 0.3 * (z.b - z.t)) { z.l = Math.min(z.l, q.l); z.r = Math.max(z.r, q.r); z.t = Math.min(z.t, q.t); z.b = Math.max(z.b, q.b); }
      else out.push(q);
    });
    return out;
  }
  function right(ls) { return Math.max.apply(null, ls.map(function (z) { return z.r; })); }
  // where the letters of a line really start and sit, inside its taller line box
  var pen = document.createElement('canvas').getContext('2d');
  function ink(e, ln) {
    var cs = getComputedStyle(e), m;
    pen.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
    m = pen.measureText('b');
    var A = m.fontBoundingBoxAscent, D = m.fontBoundingBoxDescent, base = ln.t + (ln.b - ln.t) * (A ? A / (A + D) : 0.8);
    return { top: base - (m.actualBoundingBoxAscent || 0.72 * parseFloat(cs.fontSize)), base: base };
  }

  /* the route. A key is a place on the way: from scroll s0 to s1 the agent stays there, and one with s1 = s0 is passed through.
     at 'v' the place is on the screen, at 'd' on the page, at 'r' on the experience curve.
     u is the body size, r a small lean, and sw how far into the approach the new pose takes over. */
  var line2 = { r: 0, t: 0 }, K = [], landS = Infinity, aboutK = null, hlBox = null;
  function key(nm, at, s0, s1, k, u, P, o) {
    var q = { nm: nm, at: at, s0: s0, s1: s1, k: k, u: u, x: P[0], y: P[1], r: 0, sw: 0.5, m0: null, m1: null };
    for (var i in o) q[i] = o[i];
    K.push(q); return q;
  }
  function kx(q, pp) { return q.at === 'r' ? ptAt(lAt(pp + RL * VH)).x : q.x; }
  function ky(q, S, pp) { return q.at === 'v' ? q.y : (q.at === 'r' ? ptAt(lAt(pp + RL * VH)).y : q.y) - S; }
  var RL = 0.56;                                      // the reading line, as a part of the screen height

  function seatSpot(W, mob, R) {
    var h1 = $('.hero h1'), hl = lines(h1), l1 = hl[0], l2 = hl[1] || hl[0], lab = box($('.lead .label')), wr = box($('.hero .wrap'));
    var top2 = ink(h1, l2).top, gap = mob ? 12 : 22, ceil = box($('.top')).b + 4;
    var E = mob ? R : wr.r, sh = mob ? clamp(0.266 * W, 74, 118) : clamp(Math.min(0.166 * W, 0.274 * VH), 174, 264), bl, bt;
    for (var n = 0; n < 40; n++, sh -= 3) {
      var bw = 0.75 * sh, vl = 0.006 * bw, vw = 0.935 * bw, foot = 0.998 * sh;
      bl = Math.max(wr.r - (mob ? 2 : 0) - vl - vw, l1.r + gap - vl);          // his right side is on the page's own right margin
      bt = lab.t - (mob ? 8 : 0);
      if (bt + foot + gap > top2 && bl + vl < l2.r + gap) {
        // over the second line: step right past its end if the page has room, or lift until the shoes clear it
        if (!mob && l2.r + gap + vw <= E) bl = l2.r + gap - vl;
        else bt = top2 - gap - foot;
      }
      if (bt >= ceil && bl + vl + vw <= E + 0.5) break;
    }
    return { h: sh, l: bl, t: bt, r2: l2.r, t2: top2, P: [bl + 0.5 * 0.75 * sh, bt + 0.56 * sh] };
  }

  function route() {
    K = []; landS = Infinity; aboutK = null;
    var W = VW, H = VH, mob = W < 768, R = W - (mob ? 5 : 12), st = seatSpot(W, mob, R);
    line2 = { r: st.r2, t: st.t2 };

    // the floor under "something."
    var fl = box($('.spot')), cx = (fl.l + fl.r) / 2 - (mob ? 0 : fl.r - fl.l) / 2, lh = mob ? clamp(0.282 * W, 88, 124) : clamp(0.122 * W, 128, 186);
    var landP = hip('land', lh, cx, 'c', fl.t + 1, 'f');
    var paint = function () { var u = st.h / 864; chair.style.transform = 'translate(' + (st.l - EDGE * u).toFixed(1) + 'px,' + (st.t - EDGE * u).toFixed(1) + 'px) scale(' + u.toFixed(5) + ')'; };

    if (!live) { return function () { paint(); still(0, 'seat', st.h, st.P); still(1, 'land', lh, landP); }; }

    var sW = rest('work'), sA = rest('about'), sK = rest('ask'), sC = rest('contact'), wi = $('#work .in'), wr = box(wi);
    var wx = wr.l + parseFloat(getComputedStyle(wi).paddingLeft), C = wr.r - wx, lane = wx + 0.89 * C;
    var hW = $('#work-h'), wl = lines(hW), wb = ink(hW, wl[wl.length - 1]).base;
    var ah = $('#ask-h'), al = lines(ah), pan = box($('.panel')), bio = lines($('.bio'));
    var sk = lines($('.skills > :last-child dd')), skB = sk[sk.length - 1].b;
    var d1 = ptAt(0), dn = ptAt(L);
    hlBox = box($('.hl'));
    // down just before the last screen comes to rest, or, on a short screen, when its floor scrolls into sight
    landS = fl.t + 44 - H;
    landS = landS <= sC.a ? Math.min(sC.a - 2, Math.max(landS, sC.a - 0.12 * H)) : Math.min(sC.b - 2, landS);
    function half(k, u) { return vis(k, u * ART[k].m) / 2; }
    function inLane(contentR, k, u) { return clamp(lane, contentR + 18 + half(k, u), R - half(k, u)); }

    key('seat', 'd', -1e6, mob ? 24 : 40, 'seat', st.h / ART.seat.m, st.P);
    if (!mob) {
      /* wide: one calm way down the open right side, one curve, one landing */
      var uW = Math.min(clamp(0.136 * W, 114, 207), wb - sW.top - 16), uF = clamp(0.134 * W, 118, 200);
      var uO = (st.h / ART.seat.m + uF) / 2, hO = uO * ART.fall.m;
      key('off the chair', 'v', 172, 172, 'fall', uO, [Math.min(Math.max(st.P[0] + 6, st.r2 + 24 + hO / 2), R - 0.52 * hO), st.P[1] - 40 + 14], { r: -3, sw: 0.3, m0: W < 1024 ? [0, 0.6] : null, m1: W < 1024 ? [0, 0.6] : null });
      var Pw = hip('stand', uW, inLane(right(wl), 'stand', uW), 'c', wb, 'f');
      key('work', 'd', Math.max(330, Math.min(sW.a - 40, Pw[1] - 0.5 * H)), Math.min(sW.a, Pw[1] - uW / 2 - BAR - 18), 'stand', uW, Pw, { sw: 0.72, m1: [0, -0.1] });
      var ax = inLane(Math.max(right(bio), right(sk)), 'rec', uF), ay = BAR + (bio[0].t + bio[bio.length - 1].b) / 2 - sA.top + 20;
      // he steps off before the bar can reach him and comes down beside the results, always whole on the screen
      var sr = (K[K.length - 1].s1 + sA.a - 60) / 2, shR = box($('.shelf')).r, uB = Math.min((uW + uF) / 2, (R - shR - 18) / vis('fall', ART.fall.m));
      key('beside the results', 'v', sr, sr, 'fall', uB, [inLane(shR, 'fall', uB), Math.max(ay, 0.54 * H)], { r: -3, sw: 0.14, m0: [0, 0], m1: [0, 0] });
      aboutK = key('about', 'v', sA.a - 60, Math.max(sA.a + 0.2 * H, sA.b + 40), 'rec', uF, [ax, Math.max(ay, BAR + 24 + uF / 2)], { r: 2, sw: 0.22 });
      // under the last skill, then into the top of the curve
      var ls = $$('.stop', path), ln = box(ls[1]).l - box(ls[0]).r, of = Math.abs(d1.x - (path.offsetWidth / 2 + ox));
      var hE = Math.min(clamp(0.098 * W, 98, 158), (ln - 2 * of - 30) / 0.956), uE = hE / ART.fall.m, rs = d1.y - RL * H;
      var ty = skB + 18 + hE / 2, ts = clamp(ty - 0.64 * H, aboutK.s1 + 0.2 * H, rs - 0.2 * H);
      key('under the skills', 'v', ts, ts, 'fall', (uF + uE) / 2, [Math.max(d1.x + 0.8 * (ax - d1.x), Math.min(ax, right(sk) + 14 + hE / 2)), ty - ts], { r: 4, sw: 0.55 });
      key('curve', 'r', rs, dn.y - RL * H, 'fall', uE, [d1.x, 0], { sw: 0.5 });
      // off its last dot, below the text on the right, to wait beside the questions
      var lastR = box(ls[ls.length - 2].lastElementChild), uK = clamp(0.134 * W, 114, 207);
      var Pa = hip('stand', uK, inLane(pan.r, 'stand', uK), 'c', pan.t + 14 + uK, 'f');
      var ke = Math.max(dn.y - RL * H + 60, sK.a - 110), oyy = Math.max(lastR.b + 16 + hE / 2, dn.y + 40), os = clamp(oyy - 0.6 * H, dn.y - RL * H + 30, ke - 60);
      key('off the curve', 'v', os, os, 'fall', uE, [dn.x + 0.24 * (Pa[0] - dn.x), oyy - os], { r: -4 });
      // over to the lane while he is still above the panel, then down beside it
      var sb = os + 0.6 * (ke - os), yb = Math.max(oyy + 8, pan.t - hE / 2 - 16);
      key('beside the title', 'v', sb, sb, 'fall', uE, [Pa[0], yb - sb], { r: 2 });
      var ka = key('ask', 'd', ke, Math.max(ke + 40, sK.a + 40, Math.min(sK.b + 40, Pa[1] - uK / 2 - BAR - 20)), 'stand', uK, Pa, { sw: 0.74 });
      // one shallow lift, then a broad arc over the end of the panel and down to the floor
      var uL = lh / ART.land.m, y0 = Pa[1] - ka.s1, s3 = Math.min(Math.max(ka.s1 + 50, landS - 0.74 * H), landS - 240);
      key('lift', 'v', s3, s3, 'rec', uF, [Pa[0] + 8, y0 - 20], { r: -3, sw: 0.45, m0: [0, 0], m1: [0, 0] });
      var hR = (uF + 0.35 * (uL - uF)) * ART.rec.m, sc = clamp(pan.b + 18 + hR / 2 - 0.47 * H, s3 + 120, landS - 130);
      key('over the panel', 'v', sc, sc, 'rec', uF + 0.35 * (uL - uF), [Pa[0] - 0.12 * (Pa[0] - landP[0]), pan.b + 18 + hR / 2 - sc], { r: 1 });
      key('land', 'd', landS, Infinity, 'land', uL, landP, { sw: 0.9, m0: [-0.25, 0.42] });
    } else {
      /* phones: the text fills the width, so he passes in front of it. One unbroken way down, whole on the screen from the chair to the floor */
      var uM = clamp(0.253 * W, 80, 112), hM = uM * ART.fall.m, xr = W - 10 - 0.53 * hM;
      key('off the chair', 'v', 120, 120, 'fall', uM * 0.95, [xr, Math.max(st.P[1] - 40, 0.4 * H)], { r: -4, sw: 0.25 });
      var Pm = hip('stand', uM, wr.r - 20 - 16, 'c', wb, 'f'), top = BAR + 14;
      key('work', 'd', Math.max(240, Pm[1] - 0.6 * H), Pm[1] - uM / 2 - top, 'stand', uM, Pm, { sw: 0.7, m1: [0, -0.1] });
      var lb = box($('#about-h')), Pb = hip('rec', 84, wr.r - 20, 'r', lb.b - 42, 'c'), bS = Pb[1] - 0.62 * H, last = function () { return K[K.length - 1].s1; };
      var sm = (last() + bS) / 2;
      key('beside the results', 'v', sm, sm, 'fall', uM, [xr, 0.56 * H], { r: -3, sw: 0.12, m0: [0, 0], m1: [0, 0] });
      aboutK = key('about', 'd', bS, Pb[1] - 42 - top, 'rec', 84 / ART.rec.m, Pb, { r: 2, sw: 0.6, m1: [0, -0.1] });
      // over the skills to the other side, and into the top of the curve
      var rs2 = d1.y - RL * H, uT = 80 / ART.fall.m, re = dn.y - RL * H, sn = last() + 0.52 * (rs2 - last());
      key('over the skills', 'v', sn, sn, 'fall', uT, [0.6 * W, 0.42 * H], { r: 3, sw: 0.4 });
      key('curve', 'r', rs2, re, 'fall', uT, [d1.x, 0]);
      // on down the same track, then across the open ground above the questions
      var by = (box($('.edu')).b + box($('#ask .label')).t) / 2, k1 = re + Math.max(20, by - dn.y);
      var Pk = hip('stand', uM, wr.r - 20 - 16, 'c', ink(ah, al[al.length - 1]).base, 'f');
      key('down the track', 'd', k1, k1, 'fall', uT, [dn.x, by], { m0: [0, 0] });
      key('across', 'd', k1 + 130, k1 + 130, 'fall', uT, [Math.min(Pk[0], W - 46), by], { r: -4 });
      key('ask', 'd', k1 + 200, Math.max(k1 + 220, Pk[1] - uM / 2 - top), 'stand', uM, Pk, { sw: 0.5, m1: [0, -0.1] });
      // down over the answers, below the last words, then in to the floor
      var uLm = lh / ART.land.m, under = box($('.mail')).b + 4 + hM / 2, se = landS - 0.17 * H, sp = (last() + se) / 2;
      key('over the answers', 'v', sp, sp, 'fall', uM * 0.95, [xr, 0.52 * H], { r: -3, sw: 0.12, m0: [0, 0], m1: [0, 0] });
      key('beside the end', 'v', se, se, 'rec', uM, [xr, Math.min(under - se, H - hM / 2 - 12)], { sw: 0.7, m0: [0, 0], m1: [0, 0] });
      key('land', 'd', landS, Infinity, 'land', uLm, landP, { sw: 0.8, m0: [-0.6, 0] });
    }
    finish();
    return paint;
  }
  // order the keys, then settle where each one starts and ends and how fast it is passed
  function finish() {
    var i, q, a, b;
    for (i = 1; i < K.length; i++) {
      if (K[i].s0 < K[i - 1].s1 + 6) K[i].s0 = K[i - 1].s1 + 6;
      if (K[i].s1 < K[i].s0) K[i].s1 = K[i].s0;
    }
    landS = K[K.length - 1].s0;
    U0 = 0;
    K.forEach(function (q) {
      U0 = Math.max(U0, q.u);
      var e = q.s1 === Infinity ? q.s0 : q.s1;
      q.p0 = [kx(q, q.s0), ky(q, q.s0, q.s0)]; q.p1 = [kx(q, e), ky(q, e, e)];
    });
    for (i = 0; i < K.length; i++) {
      q = K[i]; a = K[i - 1]; b = K[i + 1];
      if (q.at === 'd') { q.m0 = q.m0 || [0, -1]; q.m1 = q.m1 || [0, -1]; }          // leave and join at the page's own speed
      else if (q.s1 > q.s0 || !a || !b) { q.m0 = q.m1 = [0, 0]; }
      else if (!q.m0) {
        var da = q.s0 - a.s1, db = b.s0 - q.s1;
        q.m0 = q.m1 = [0, 1].map(function (j) { return ((q.p0[j] - a.p1[j]) / da * db + (b.p0[j] - q.p1[j]) / db * da) / (da + db); });
      }
    }
  }
  function still(i, k, h, P) {
    var f = stills[i] || (stills[i] = figure()), im = addPose(f, k);
    im.style.opacity = 1; im.style.visibility = 'visible'; im.style.transform = scaleT(k, h);
    need(k, f);
    if (!im.src) im.src = src(k);
    f.el.className = 'agent page on' + (i ? ' deep' : '');
    f.el.style.transform = 'translate(' + P[0].toFixed(1) + 'px,' + P[1].toFixed(1) + 'px)';
  }

  /* read everything once, work it out, then write. Many causes, one pass a frame */
  var docH = 0;
  function resized() { if (root.scrollHeight !== docH || root.clientWidth !== VW) { measure(); wake(); } }     // before the change is painted
  function measure() {
    dirty = false; rebase();
    var w = root.clientWidth, h = root.clientHeight, wide = w >= 768, S = window.scrollY;
    // the chapter in view and the place in it, as last seen
    var at = VW && !anim ? RESTS.filter(function (r) { return seen >= r.a - 2; }).pop() : null, into = at && seen - at.top, onStart = at && seen - at.a < 2;
    var turned = w !== VW || (wide && h !== VH);
    if (turned || Math.abs(h - VH) > 150) { VW = w; VH = h; }               // a phone's address bar sliding away is not a new layout
    var q = readPath();
    RESTS.forEach(function (r) { r.top = offsetIn(r.el, null)[1]; r.bottom = r.top + r.el.offsetHeight; });
    bounds();
    onwardB = box($('.onward')).b; contactT = RESTS[RESTS.length - 1].top;
    drawPath(q);
    var paint = route();
    paint();
    POSES.forEach(function (k) { if (live && man.im[k]) man.im[k].style.transform = scaleT(k, U0 * ART[k].m); });
    line.style.strokeDasharray = live ? L.toFixed(1) + ' ' + (L + 4).toFixed(1) : '';
    if (!live) line.style.strokeDashoffset = '';
    lastOff = -1;
    docH = root.scrollHeight;
    // a turned phone or a resized window keeps its chapter, and content that grew above the reader does not push them along.
    // If the browser has just moved the page itself (a reload finding its place, a link settling), that stands
    var to = !at || moving ? S : turned ? (onStart ? at.a : S) : Math.abs(S - seen) >= 1 ? S : onStart ? at.a : at.top + into;
    if (Math.abs(to - S) >= 1) { jump(to); fresh = true; }
  }

  /* the figure at eased scroll pp and real scroll S: held at a key, or on a Hermite curve between two, in screen space.
     What the page has moved since pp is added at the page-bound end, so joining and leaving are seamless at any speed. */
  function lean(q, pp) { return q.at === 'r' ? clamp(ptAt(lAt(pp + RL * VH)).sx * 14, -8, 8) : q.r; }
  function state(pp, S) {
    var i = 0, n = K.length;
    while (i < n - 1 && K[i + 1].s0 <= pp) i++;
    var A = K[i];
    if (pp <= A.s1 || i === n - 1) return { x: kx(A, pp), y: ky(A, S, pp), r: lean(A, pp), u: A.u, k: A.k, page: A.at !== 'v', nm: A.nm };
    var B = K[i + 1], D = B.s0 - A.s1, t = (pp - A.s1) / D, t2 = t * t, t3 = t2 * t, e = smooth(t);
    var h00 = 2 * t3 - 3 * t2 + 1, h10 = (t3 - 2 * t2 + t) * D, h01 = 3 * t2 - 2 * t3, h11 = (t3 - t2) * D;
    return {
      x: h00 * A.p1[0] + h10 * A.m1[0] + h01 * B.p0[0] + h11 * B.m0[0],
      y: h00 * A.p1[1] + h10 * A.m1[1] + h01 * B.p0[1] + h11 * B.m0[1] + (ky(A, S, pp) - ky(A, pp, pp)) * (1 - e) + (ky(B, S, pp) - ky(B, pp, pp)) * e,
      r: lean(A, A.s1) + (lean(B, B.s0) - lean(A, A.s1)) * e,
      u: A.u + (B.u - A.u) * e, k: t < B.sw ? A.k : B.k, page: false, nm: A.nm + ' > ' + B.nm
    };
  }

  /* a pose change is a short timed blend on one pivot. It always finishes, so stopping mid-scroll never leaves two figures */
  var lastP = 0, pk = '', pv = '', bl = 1, p = 0, fresh = true, cur = null, fetched = -1e9, resting = false;
  function show(k, o, z) {
    var im = man.im[k]; if (!im) return;
    o = o < 0.01 ? '0' : o > 0.99 ? '1' : o.toFixed(2);
    if (im._o === o && im._z === z) return;
    im._o = o; im._z = z; im.style.opacity = o; im.style.visibility = o === '0' ? 'hidden' : 'visible'; im.style.zIndex = z;
  }
  function pose(k, dt, now) {
    if (k !== pk) {
      if (pv && pv !== k) show(pv, 0, 0);
      pv = pk; pk = k; bl = now || !pv ? 1 : 0;
    }
    if (bl < 1) bl = Math.min(1, bl + dt / 170);
    show(pk, Math.min(1, bl * 1.8), 1);
    if (pv) { show(pv, 1 - clamp((bl - 0.4) / 0.6, 0, 1), 0); if (bl === 1) pv = ''; }
    return bl < 1;
  }
  // the drawings a reader will meet within the next screen or so, either way
  function fetchNear(S) {
    if (!resting || Math.abs(S - fetched) < 0.25 * VH) return;
    fetched = S;
    K.forEach(function (q) { if (q.s0 < S + 1.3 * VH && q.s1 > S - 1.3 * VH) { need(q.k); if (q.k === 'seat') need('chair'); } });
  }
  function agent(S, dt) {
    var d = S - p, busy = false, jumped = fresh, k;
    if (fresh) { p = S; fresh = false; }
    else {
      // a jump past a whole screen picks up close to the end of it, then settles
      if (Math.abs(d) > 1.2 * VH) { p = S - (d > 0 ? 1 : -1) * 0.3 * VH; d = S - p; jumped = true; }
      if (Math.abs(d) < 0.42) p = S;
      else { p += d * (1 - Math.exp(-dt / 22)); busy = true; }
    }
    var st = cur = state(p, S), T;
    fetchNear(S);
    k = ok(st.k) ? st.k : st.k === 'seat' ? '' : (need(st.k), ok(pk) ? pk : POSES.filter(ok)[0]);
    if (!k) { man.el.classList.remove('on'); charm.classList.remove('on'); pk = ''; return busy; }
    if (!man.im[k]) need(k);
    if (pose(k, dt, jumped)) busy = true;
    T = 'translate3d(' + st.x.toFixed(2) + 'px,' + (st.page ? st.y + S : st.y).toFixed(2) + 'px,0) rotate(' + st.r.toFixed(2) + 'deg) scale(' + (st.u / U0).toFixed(4) + ')';
    if (man._t !== T) { man._t = T; man.el.style.transform = T; }
    if (man._u !== U0) { man._u = U0; gust(); }
    blow(k, dt ? (p - lastP) / dt : 0); lastP = p;
    if (man._p !== st.page) { man._p = st.page; man.el.classList.toggle('page', st.page); charm.classList.toggle('page', st.page); }
    var deep = st.y + S > contactT + 30;
    if (man._d !== deep) { man._d = deep; man.el.classList.toggle('deep', deep); charm.classList.toggle('deep', deep); }
    if (!man._on) { man._on = true; root.classList.add('agent-on'); }
    man.el.classList.add('on'); charm.classList.add('on');
    if (dangle(st, S, dt / 1000, jumped)) busy = true;
    return busy;
  }

  /* the pen stroke under "10+ retail brands": drawn as the words come into reading height, wiped only when About has left the screen */
  var hl = $('.hl'), hlT = 0, hlOn = false, uline = $('.uline'), splash = $('.splash'), mail = $('.mail'), landed = false;
  function stroke(S) {
    if (S + VH <= about.top + 2 || S + BAR >= about.bottom - 2) {
      clearTimeout(hlT); hlT = 0;
      if (hlOn) { hlOn = false; hl.classList.remove('on'); }
      return;
    }
    if (hlOn) return;
    var ready = hlBox.t - S > BAR && hlBox.b - S < (S >= about.a - 2 ? window.innerHeight - 24 : 0.75 * window.innerHeight);
    if (ready && !hlT) hlT = setTimeout(function () { hlT = 0; hlOn = true; hl.classList.add('on'); }, 100);
    if (!ready && hlT) { clearTimeout(hlT); hlT = 0; }
  }
  // impact: the underline and the ink. A small scroll back does not take them away again
  function impact() {
    var was = landed;
    if (p >= landS - 1) landed = true; else if (p < landS - 0.5 * VH) landed = false;
    if (landed && !was) yo.ve += 1.3 * yo.L;                                              // it feels the floor too
    if (landed !== was) { uline.classList.toggle('drawn', landed); splash.classList.toggle('drawn', landed); mail.classList.toggle('drawn', landed); }
  }

  function frame(ts) {
    raf = 0;
    var dt = lastT ? clamp(ts - lastT, 1, 50) : 16;                              // a busy browser can give two frames the same time
    lastT = ts;
    if (dirty) measure();
    var S = anim ? slide(ts) : window.scrollY, busy = false;
    chrome(S);
    if (live && K.length) {
      busy = agent(S, dt);
      // the solid line ends at the very point he hangs from
      var l = lAt(p + RL * VH), of = L - l;
      if (Math.abs(of - lastOff) > 0.05) {
        lastOff = of; line.style.strokeDashoffset = of.toFixed(2);
        dots.forEach(function (q) { var on = l > 0 && l >= q.l - 1; if (on !== q.on) { q.on = on; q.el.classList.toggle('lit', on); } });
      }
      stroke(S); impact();
    }
    if ((busy || anim || dirty) && !raf) raf = requestAnimationFrame(frame);
  }

  function setLive(v) {
    live = v; fresh = true;
    root.classList.toggle('live', v); root.classList.toggle('marks', v);
    if (v) { man._on = false; stills.forEach(function (f) { f.el.remove(); }); stills = []; }
    else {
      root.classList.remove('agent-on'); man.el.classList.remove('on'); charm.classList.remove('on');
      dots.forEach(function (q) { q.on = false; q.el.classList.remove('lit'); });
    }
    remeasure();
  }

  /* loading order: what this first screen needs, then, once the page is quiet or the reader moves, what comes next */
  function nextUp() { if (!resting) { resting = true; posters(); fetched = -1e9; wake(); } }
  function boot() {
    var first = live ? state(window.scrollY, window.scrollY).k : 'seat', list;
    if (!live) list = [need('chair')];                                          // the two still figures ask for their own
    else if (first === 'seat') list = [need('chair', null, 'high'), need('seat', null, 'high')];
    else { posters(); list = [need(first, null, 'high')]; }
    Promise.all(list.map(function (q) { return q.p; })).then(function () {
      if ('requestIdleCallback' in window) requestIdleCallback(nextUp, { timeout: 1500 }); else setTimeout(nextUp, 600);
    });
  }

  // opened on a section's own link: the browser jumped before the fonts were in, so set it right once
  var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0], own = !!nav && nav.type !== 'navigate';
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (t) { addEventListener(t, function () { own = true; }, { passive: true, once: true }); });
  function seat() {
    var id = location.hash.slice(1);
    if (!own && id && rest(id)) go(id, true);
  }
  setLive(!reduced.matches);
  measure(); seat(); chrome(window.scrollY); boot();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); seat(); fresh = true; wake(); });
  if ('ResizeObserver' in window) { var ro = new ResizeObserver(resized); ro.observe(path); ro.observe(document.body); }
  addEventListener('resize', remeasure);
  onChange(reduced, function () { setLive(!reduced.matches); if (live) { resting = true; fetched = -1e9; } });

  window.hxAgent = {                                // read-only, for checks
    get keys() { return K.map(function (q) { return [q.nm, Math.round(q.s0), q.s1 === Infinity ? null : Math.round(q.s1), q.k]; }); },
    get rests() { bounds(); return RESTS.map(function (r) { return [r.id, r.a, r.b]; }); },
    get scroll() { return anim ? 'link' : moving ? 'reader' : 'rest'; },
    at: function (s) { return frameOf(state(s, s)); },
    get state() {
      if (!cur) return null;
      var o = frameOf(cur), q = L ? ptAt(L - lastOff) : null;
      o.pendant = yo.g && { grip: [yo.g.x, yo.g.y], end: [yo.g.x + yo.x, yo.g.y + yo.y], angle: yo.th * 57.2958, give: yo.e / yo.L, still: yo.still };
      o.p = p; o.blend = bl; o.shown = pk; o.end = q && [q.x, q.y - scrollY];
      return o;
    }
  };
  function frameOf(st) {
    var a = ART[st.k], h = st.u * a.m, w = h * a.w / a.h;
    return { x: st.x, y: st.y, pose: st.k, nm: st.nm, h: h, r: st.r,
      box: [st.x + (a.bb[0] - a.ax) * w, st.y + (a.bb[1] - a.ay) * h, st.x + (a.bb[2] - a.ax) * w, st.y + (a.bb[3] - a.ay) * h] };
  }

  /* ── copy the email ── */
  var copy = $('.copy'), copySaid = $('.copy-said');
  copy.addEventListener('click', function () {
    var v = copy.dataset.copy;
    function done(ok) {
      copy.textContent = ok ? 'Copied' : 'Select it';
      copySaid.textContent = ok ? 'Copied' : 'Could not copy. Select the address instead.';
      clearTimeout(copy.t);
      copy.t = setTimeout(function () { copy.textContent = 'Copy'; copySaid.textContent = ''; }, 2200);
    }
    function fallback() {
      var t = document.createElement('textarea');
      t.value = v; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
      t.remove(); done(ok);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v).then(function () { done(true); }, fallback);
    else fallback();
  });
})();
