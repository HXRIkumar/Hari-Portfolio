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
  function stored() { try { return localStorage.getItem('hxri-theme'); } catch (e) { return null; } }
  function setTheme(t) {
    root.dataset.theme = t;
    themeMeta.content = t === 'dark' ? '#101114' : '#f2f1ec';
    var other = t === 'dark' ? 'Light' : 'Dark';
    themeBtn.textContent = other;
    themeBtn.setAttribute('aria-label', 'Switch to ' + other.toLowerCase() + ' theme');
  }
  setTheme(root.dataset.theme);
  themeBtn.addEventListener('click', function () {
    var t = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('hxri-theme', t); } catch (e) {}
    setTheme(t);
  });
  onChange(matchMedia('(prefers-color-scheme: dark)'), function (e) {
    if (!stored()) setTheme(e.matches ? 'dark' : 'light');
  });

  /* ── in-page links: smooth, instant with reduced motion ── */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    var id = a.getAttribute('href').slice(1), el = id ? document.getElementById(id) : null;
    if (!el) return;
    e.preventDefault();
    if (a.classList.contains('open-case')) { openCase(el); return; }
    el.scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'start' });
    if (history.replaceState) history.replaceState(null, '', id === 'top' ? location.pathname : '#' + id);
  });

  /* ── sticky bar ── */
  var bar = $('.bar'), where = $('.bar-where');
  if (IO) {
    new IntersectionObserver(function (es) {
      bar.classList.toggle('on', !es[0].isIntersecting);
    }, { rootMargin: '-48px 0px 0px 0px' }).observe($('.onward'));
    var names = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) where.textContent = en.target.dataset.name; });
    }, { rootMargin: '-49px 0px -88% 0px' });
    $$('[data-name]').forEach(function (s) { names.observe(s); });
  }

  /* ── reveal on first sight (never for what is already on screen) ── */
  if (IO) {
    var rv = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in-view'); rv.unobserve(en.target); } });
    });
    $$('.sec .label, .sec h2, .shelf, .bio, .skills, .stop > :not(.dot), .edu, .panel').forEach(function (el) {
      if (el.getBoundingClientRect().top < innerHeight) return;
      el.classList.add('rv'); rv.observe(el);
    });
  }

  /* ── bars fill once seen ── */
  if (IO) {
    var bo = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('seen'); bo.unobserve(en.target); } });
    }, { threshold: 0.6 });
    $$('.bars').forEach(function (b) { bo.observe(b); });
  } else $$('.bars').forEach(function (b) { b.classList.add('seen'); });

  /* ── project media: one line per clip ── */
  var M = '/proto/d/media/';
  var CLIPS = {
    switchboard: { video: 'switchboard.mp4', poster: 'switchboard-poster.webp', w: 960, h: 592, alt: 'A customer says their mobile data keeps cutting out: an ordinary AI agent turns roaming on, passes them to a person and gives up at 5.5 Mbps, while Switchboard also turns data saver and the VPN off and solves it at 275 Mbps.' },
    kist: { video: 'kist.mp4', poster: 'kist-poster.webp', w: 960, h: 600, sound: true, caption: 'Two recorded calls. Sound on.', alt: "Two recorded calls with the Kist voice agent: the borrower's wife picks up and the agent books a call back without naming the debt, then the borrower confirms his birth date and the agent passes him to a person when he says he is out of work." },
    rootline: { video: 'rootline.mp4', poster: 'rootline-poster.webp', w: 960, h: 1360, alt: 'Twelve alerts fire at an online shop in under three minutes, and Rootline traces them to one broken checkout update, shows the evidence and proposes the fix for a person to approve.' },
    loop: { image: 'loop.webp', w: 1280, h: 800, alt: 'The Loop dashboard on simulated shop data, with two campaigns the agent suggests for a person to review and the campaign pipeline from proposed to completed.' },
    checkmate: { video: 'checkmate.mp4', poster: 'checkmate-poster.webp', w: 800, h: 450, alt: 'Overhead phone footage of a packing table: CHECKMATE flags sticky notes and moong dal placed in the wrong boxes, tells the packer which box each belongs in, and confirms the fixes.' },
    secondpass: { video: 'secondpass.mp4', poster: 'secondpass-poster.webp', w: 960, h: 592, alt: 'One rejected invoice handled by a plain AI agent, which fills in a licence from a different company, and by Second Pass, whose checker refuses the unproven value and asks a person, ending with the scores on 248 synthetic rejected invoices.' }
  };
  // the poster shows until the reader presses play; nothing loads or plays before that
  function buildClip(fig) {
    var c = CLIPS[fig.dataset.clip];
    if (!c || fig.firstChild) return;
    var el;
    if (c.video) {
      var box = document.createElement('div'), btn = document.createElement('button');
      box.className = 'media';
      el = document.createElement('video');
      el.preload = 'none'; el.playsInline = true; el.setAttribute('playsinline', '');
      el.poster = M + c.poster;
      if (!c.sound) { el.muted = true; el.loop = true; el.setAttribute('muted', ''); }
      el.setAttribute('aria-label', c.alt);
      el.width = c.w; el.height = c.h;
      btn.type = 'button'; btn.className = 'play';
      btn.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4.5 2.6v10.8L13 8z" fill="currentColor"/></svg>Play';
      btn.setAttribute('aria-label', 'Play the ' + $('#ch-' + fig.dataset.clip).textContent + ' clip' + (c.sound ? ', with sound' : ''));
      btn.addEventListener('click', function () {
        el.src = M + c.video; el.controls = true; btn.remove(); el.focus({ preventScroll: true });
        var pr = el.play(); if (pr && pr.catch) pr.catch(function () {});
      });
      box.appendChild(el); box.appendChild(btn); fig.appendChild(box);
    } else {
      el = document.createElement('img');
      el.src = M + c.image; el.alt = c.alt; el.decoding = 'async'; el.loading = 'lazy';
      el.width = c.w; el.height = c.h;
      fig.appendChild(el);
    }
    if (c.h > c.w) fig.classList.add('tall');
    if (c.caption) { var cap = document.createElement('figcaption'); cap.textContent = c.caption; fig.appendChild(cap); }
  }
  function hush(el) { $$('video', el).forEach(function (v) { v.pause(); }); }

  /* ── work: six buttons, one preview. Only the reader changes it; the page never moves ── */
  var picks = $$('.pick'), pvs = picks.map(function (b) { return document.getElementById(b.getAttribute('aria-controls')); });
  var pickSaid = $('.pick-said'), picked = 0;
  pvs.forEach(function (v) {
    var c = CLIPS[$('.clip', v).dataset.clip];
    v.classList.toggle('side', c.h > c.w);
  });
  buildClip($('.clip', pvs[0]));
  picks.forEach(function (b, i) {
    b.addEventListener('click', function () {
      if (i === picked) return;
      hush(pvs[picked]);
      buildClip($('.clip', pvs[i]));
      picks[picked].setAttribute('aria-pressed', 'false'); pvs[picked].classList.remove('on');
      b.setAttribute('aria-pressed', 'true'); pvs[i].classList.add('on');
      picked = i;
      pickSaid.textContent = 'Showing ' + $('.pick-name', b).textContent;
    });
  });

  /* ── the full case study, in a dialog. Escape and the focus return come with the element ── */
  function openCase(d) {
    $$('.clip', d).forEach(buildClip);
    pvs.forEach(hush);
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
    d.scrollTop = 0;
  }
  $$('.case').forEach(function (d) {
    function shut() { if (d.close) d.close(); else d.removeAttribute('open'); hush(d); }
    d.addEventListener('close', function () { hush(d); });
    d.addEventListener('click', function (e) { if (e.target === d || e.target.closest('.case-x')) shut(); });
  });

  /* ── layout offsets, not screen boxes: a line that is still fading up, or a section that is being held, reads as at rest ── */
  function offsetIn(el, anc) {
    var x = 0, y = 0;
    while (el && el !== anc) {
      x += el.offsetLeft;
      if (!el.classList.contains('in')) y += el.offsetTop;     // .in sits at the top of its section; more is the hold
      el = el.offsetParent;
    }
    return [x, y];
  }

  /* ── experience: one curve through the dots, and nothing else decides where the agent goes ── */
  var path = $('.path'), svg = $('.path-line', path), ahead = $('.ahead', svg), line = $('.done', svg);
  function drawPath() {
    var pts = $$('.dot', path).map(function (d) {
      var o = offsetIn(d, path);
      return [o[0] + d.offsetWidth / 2, o[1] + d.offsetHeight / 2];
    });
    var W = Math.ceil(path.offsetWidth), H = Math.ceil(path.offsetHeight);
    svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var f = function (n) { return n.toFixed(1); };
    var d = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
    for (var i = 1; i < pts.length; i++) {
      var p = pts[i - 1], q = pts[i], h = (q[1] - p[1]) / 2;
      d += 'C' + f(p[0]) + ' ' + f(p[1] + h) + ' ' + f(q[0]) + ' ' + f(q[1] - h) + ' ' + f(q[0]) + ' ' + f(q[1]);
    }
    if (line.getAttribute('d') === d) return;
    line.setAttribute('d', d); ahead.setAttribute('d', d);
    remeasure();
  }

  /* ── ask: prepared answers, matched on the page ── */
  var QA = $$('.qa > div').map(function (it) {
    return { q: $('dt', it).textContent.trim(), a: $('dd', it).innerHTML.trim(), keys: it.dataset.keys.split('|'), trace: it.dataset.trace.split('|') };
  });
  var chips = $('.chips'), out = $('.out'), trace = $('.trace'), say = $('.say');
  var form = $('.askf'), input = $('#ask-q');
  if (matchMedia('(max-width:440px)').matches) input.placeholder = input.dataset.short; /* the full prompt clips on phones */
  var FALLBACK = { a: "I only answer from Hari's project results. Try one of these.", trace: ['search results/ · no prepared answer matches'] };
  // one trace line reads as a tool call: the verb, then what it touched; a tick once it is done
  function step(t, done) {
    var li = document.createElement('li'), sp = t.indexOf(' '), b = document.createElement('b');
    b.textContent = sp > 0 ? t.slice(0, sp) : t;
    li.appendChild(b);
    if (sp > 0) li.appendChild(document.createTextNode(t.slice(sp)));
    if (done) li.className = 'done';
    trace.appendChild(li);
    return li;
  }
  function render(item) {
    trace.innerHTML = '';
    item.trace.forEach(function (t) { step(t, true); });
    say.innerHTML = item.a;
  }
  function press(btn) { QA.forEach(function (it) { if (it.btn) it.btn.setAttribute('aria-pressed', it.btn === btn ? 'true' : 'false'); }); }
  function chip(item) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'chip'; b.textContent = item.q; b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', function () { press(b); ask(item); });
    item.btn = b;
    return b;
  }
  QA.slice(0, 5).forEach(function (it) { chips.appendChild(chip(it)); });
  var moreBtn = document.createElement('button');
  moreBtn.type = 'button'; moreBtn.className = 'chip more-q'; moreBtn.textContent = 'More questions';
  function showMore(focus) {
    if (!moreBtn.parentNode) return;
    QA.slice(5).forEach(function (it) { chips.insertBefore(chip(it), moreBtn); });
    moreBtn.remove();
    if (focus) QA[5].btn.focus({ preventScroll: true });
  }
  moreBtn.addEventListener('click', function () { showMore(true); });
  chips.appendChild(moreBtn);

  function match(text) {
    var s = ' ' + text.toLowerCase().replace(/[^a-z0-9%\-\s]/g, ' ').replace(/\s+/g, ' ') + ' ';
    var best = null, top = 0;
    QA.forEach(function (it) {
      var score = 0;
      it.keys.forEach(function (k) { if (s.indexOf(k) > -1) score += k.length; });
      if (score > top) { top = score; best = it; }
    });
    return best;
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var text = input.value.trim();
    if (!text) { input.focus(); return; }
    var it = match(text);
    press(it ? it.btn : null);
    ask(it || FALLBACK);
  });

  // the agent reads first: its trace lines arrive one by one, then the answer
  var asking = 0;
  function ask(item) {
    var my = ++asking;
    if (reduced.matches) { render(item); out.removeAttribute('aria-busy'); return; }
    out.style.minHeight = out.offsetHeight + 'px';      // nothing below moves while it reads
    trace.innerHTML = ''; say.innerHTML = ''; say.classList.remove('show');
    out.setAttribute('aria-busy', 'true');
    var i = 0, li = null;
    function next() {
      if (my !== asking) return;
      if (li) li.className = 'done';
      if (i < item.trace.length) {
        li = step(item.trace[i++], false);
        setTimeout(next, 380); return;
      }
      say.innerHTML = item.a; say.classList.add('show');
      out.removeAttribute('aria-busy');
      out.style.minHeight = '';
    }
    setTimeout(next, 180);
  }

  press(QA[0].btn); render(QA[0]);   // the first answer is already there on arrival

  /* ── footer game: run.js loads only when the footer is near, or when Play Dino is pressed ── */
  var runBox = $('#run'), runLoaded = false;
  function loadRun() {
    if (runLoaded) return;
    runLoaded = true;
    var sc = document.createElement('script');
    sc.src = '/proto/d/run.js'; sc.async = true;
    document.head.appendChild(sc);
  }
  if (IO) {
    var near = new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) { near.disconnect(); loadRun(); }
    }, { rootMargin: '0px 0px 600px 0px' });
    near.observe(runBox);
  } else loadRun();
  $('.run-btn', runBox).addEventListener('click', function () {
    if (!runBox.dataset.ready) { runBox.dataset.go = '1'; loadRun(); }
  });

  /* ── one frame loop for the page: the experience line, the closing marks and the Star Agent ── */
  var BAR = 48, HOLD = 60;
  var live = false, dirty = true, raf = 0, lastT = 0, level = 0;
  var VH = 0, VW = 0, lut = [], L = 0, dots = [], lastOff = -1, contactT = Infinity;
  var p = 0, fresh = true;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function remeasure() { dirty = true; wake(); }
  function wake() { if (!raf) { lastT = 0; raf = requestAnimationFrame(frame); } }

  /* the art: box size, the hip each pose turns on, the box the figure fills (fractions of the box),
     and m, the box height that gives every pose the same body size */
  var ART = {
    chair: { f: 'chair', w: 648, h: 864, ax: 0.5, ay: 0.56, bb: [0.069, 0.078, 0.931, 0.981], m: 0.84 },
    seat:  { f: '01-seated', w: 648, h: 864, ax: 0.5, ay: 0.56, bb: [0.006, 0.003, 0.941, 0.998], m: 0.84 },
    fall:  { f: '02-freefall', w: 864, h: 864, ax: 0.46, ay: 0.49, bb: [0.015, 0.006, 0.971, 0.997], m: 0.88 },
    rec:   { f: '04-recovery', w: 864, h: 864, ax: 0.48, ay: 0.48, bb: [0.035, 0.006, 0.993, 0.999], m: 0.88 },
    land:  { f: '05-landing', w: 864, h: 576, ax: 0.51, ay: 0.62, bb: [0.012, 0.017, 0.993, 0.986], m: 0.62 },
    stand: { f: '06-standing', w: 576, h: 864, ax: 0.49, ay: 0.49, bb: [0.248, 0.005, 0.767, 0.995], m: 1 }
  };
  var U0 = 100, POSES = ['seat', 'fall', 'stand', 'rec', 'land'];
  function src(k) { return '/proto/d/agent/' + ART[k].f + '.webp'; }
  // the hip of pose k at box height h, from its visible centre, left or right (xm) and its feet or box centre (ym)
  function hip(k, h, x, xm, y, ym) {
    var a = ART[k], bw = h * a.w / a.h, b = a.bb;
    var bx = x - (xm === 'l' ? b[0] : xm === 'r' ? b[2] : (b[0] + b[2]) / 2) * bw;
    var by = ym === 'f' ? y - b[3] * h : y - (b[1] + b[3]) / 2 * h;
    return [bx + a.ax * bw, by + a.ay * h];
  }
  function vis(k, h) { var a = ART[k]; return (a.bb[2] - a.bb[0]) * h * a.w / a.h; }
  function scaleT(k, h) {
    var a = ART[k], u = h / a.h;
    return 'translate(' + (-a.ax * a.w * u).toFixed(2) + 'px,' + (-a.ay * a.h * u).toFixed(2) + 'px) scale(' + u.toFixed(5) + ')';
  }
  function img(k, cls) {
    var i = document.createElement('img');
    i.className = cls; i.alt = ''; i.decoding = 'async'; i.draggable = false; i.setAttribute('aria-hidden', 'true');
    i.width = ART[k].w; i.height = ART[k].h; i.src = src(k);
    return i;
  }
  function figure() {
    var el = document.createElement('div'), nod = document.createElement('div');
    el.className = 'agent'; el.setAttribute('aria-hidden', 'true'); nod.className = 'agent-nod';
    el.appendChild(nod); document.body.appendChild(el);
    return { el: el, nod: nod, im: {} };
  }
  var man = figure(), chair = img('chair', 'agent-chair'), stills = [];
  document.body.appendChild(chair);
  function addPose(fig, k) {
    if (!fig.im[k]) {
      fig.im[k] = img(k, 'agent-art');
      fig.im[k].style.transform = scaleT(k, U0 * ART[k].m);   // small from the start: at full size it would widen a phone's page
      fig.im[k].style.left = '-2000px';
      fig.nod.appendChild(fig.im[k]);
    }
    return fig.im[k];
  }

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
     at 'v' the place is on the screen, at 'd' on the page (with its section's hold), at 'r' on the experience curve.
     u is the body size, r a small lean, and sw how far into the approach the new pose takes over. */
  var K = [], landS = Infinity, aboutK = null, hlY = 0, waits = [];
  function sect(id) {
    var s = document.getElementById(id), t = offsetIn(s, null)[1];
    return { top: t, h0: t - BAR, hold: s.classList.contains('held') ? HOLD : 0 };
  }
  function key(nm, at, s0, s1, k, u, P, o) {
    var q = { nm: nm, at: at, s0: s0, s1: s1, k: k, u: u, x: P[0], y: P[1], sec: null, r: 0, sw: 0.5, m0: null, m1: null };
    for (var i in o) q[i] = o[i];
    K.push(q); return q;
  }
  function off(q, S) { return q.sec && q.sec.hold ? clamp(S - q.sec.h0, 0, q.sec.hold) : 0; }
  function kx(q, pp) { return q.at === 'r' ? ptAt(lAt(pp + RL * VH)).x : q.x; }
  function ky(q, S, pp) {
    if (q.at === 'v') return q.y;
    if (q.at === 'r') return ptAt(lAt(pp + RL * VH)).y - S;
    return q.y + off(q, S) - S;
  }
  var RL = 0.56;                                      // the reading line, as a part of the screen height

  function seatSpot(W, mob, R) {
    var h1 = $('.hero h1'), hl = lines(h1), l1 = hl[0], l2 = hl[1] || hl[0], lab = box($('.lead .label')), wr = box($('.hero .wrap'));
    var top2 = ink(h1, l2).top, gap = mob ? 12 : 22, ceil = box($('.top')).b + 4;
    var sh = mob ? clamp(0.236 * W, 66, 104) : clamp(Math.min(0.145 * W, 0.24 * VH), 160, 234), bl, bt;
    for (var n = 0; n < 40; n++, sh -= 3) {
      var bw = 0.75 * sh, vl = 0.006 * bw, vw = 0.935 * bw, foot = 0.998 * sh;
      bl = Math.max(mob ? wr.r - 2 - vl - vw : 0.851 * W - bw / 2, l1.r + gap - vl);
      bt = lab.t - (mob ? 8 : 0);
      if (bt + foot + gap > top2 && bl + vl < l2.r + gap) {
        // over the second line: step right past its end if the page has room, or lift until the shoes clear it
        if (!mob && l2.r + gap + vw <= R) bl = l2.r + gap - vl;
        else bt = top2 - gap - foot;
      }
      if (bt >= ceil && bl + vl + vw <= R) break;
    }
    return { h: sh, l: bl, t: bt, r2: l2.r, P: [bl + 0.5 * 0.75 * sh, bt + 0.56 * sh] };
  }

  function route() {
    K = []; landS = Infinity; aboutK = null; waits = [];
    var W = VW, H = VH, mob = W < 768, maxS = document.documentElement.scrollHeight - VH;
    var R = W - (mob ? 5 : 12), st = seatSpot(W, mob, R), hold0 = { top: 0, h0: 0, hold: 0 };
    chair.classList.add('on');
    chair.style.transform = 'translate(' + st.l.toFixed(1) + 'px,' + st.t.toFixed(1) + 'px) scale(' + (st.h / 864).toFixed(5) + ')';

    // the floor under "something."
    var fl = box($('.spot')), cx = (fl.l + fl.r) / 2 - (mob ? 0 : fl.r - fl.l) / 2, lh = mob ? clamp(0.282 * W, 88, 124) : clamp(0.122 * W, 128, 186);
    var landP = hip('land', lh, cx, 'c', fl.t + 2, 'f');
    contactT = box($('#contact')).t;

    if (!live) {
      man.el.classList.remove('on');
      still(0, 'seat', st.h, st.P); still(1, 'land', lh, landP);
      return;
    }
    stills.forEach(function (f) { f.el.classList.remove('on'); });
    key('seat', 'd', -1e6, mob ? 24 : 40, 'seat', st.h / ART.seat.m, st.P, { sec: hold0 });
    if (level < 2) { finish(); return; }

    var wr = box($('#work .in')), wx = wr.l + parseFloat(getComputedStyle($('#work .in')).paddingLeft), C = wr.r - wx;
    var sW = sect('work'), sA = sect('about'), sK = sect('ask'), lane = wx + 0.89 * C;
    var wh = $('#work-h'), wl = lines(wh), wb = ink(wh, wl[wl.length - 1]).base;
    var ah = $('#ask-h'), al = lines(ah), pan = box($('.panel')), bio = lines($('.bio')), hlb = box($('.hl'));
    var sk = lines($('.skills > :last-child dd')), skB = sk[sk.length - 1].b;
    var d1 = lut[0], dn = lut[lut.length - 1];
    hlY = hlb.t;
    function half(k, u) { return vis(k, u * ART[k].m) / 2; }
    function inLane(contentR, k, u) { return clamp(lane, contentR + 18 + half(k, u), R - half(k, u)); }

    if (!mob) {
      /* wide: one calm way down the open right side, one curve, one landing */
      var uW = Math.min(clamp(0.121 * W, 104, 186), wb - sW.top + BAR - 62), uF = clamp(0.126 * W, 118, 186);
      var hF = uF * ART.fall.m;
      key('off the chair', 'v', 172, 172, 'fall', (st.h / ART.seat.m + uF) / 2, [Math.min(Math.max(st.P[0] + 6, st.r2 + 38 + hF / 2), R - hF / 2), st.P[1] - 40 + 14], { r: -3, sw: 0.3 });
      var Pw = hip('stand', uW, inLane(right(wl), 'stand', uW), 'c', wb, 'f'), wRest = sW.h0;
      key('work', 'd', Math.max(330, Math.min(wRest - 40, Pw[1] - 0.5 * H)), sW.hold ? wRest + sW.hold : Pw[1] - uW / 2 - BAR - 20, 'stand', uW, Pw, { sec: sW, sw: 0.72 });
      var ax = inLane(Math.max(right(bio), right(sk)), 'rec', uF), ay = BAR + (bio[0].t + bio[bio.length - 1].b) / 2 - sA.top + 20;
      aboutK = key('about', 'v', sA.h0 - 60, sA.hold ? sA.h0 + sA.hold : sA.h0 + 0.2 * H, 'rec', uF, [ax, Math.max(ay, BAR + 24 + uF / 2)], { r: 2, sw: 0.22 });
      // under the last skill, then into the top of the curve
      var ls = $$('.stop', path), ln = box(ls[1]).l - box(ls[0]).r, of = Math.abs(lut[0].x - (path.offsetWidth / 2 + offsetIn(path, null)[0]));
      var hE = Math.min(clamp(0.093 * W, 96, 150), (ln - 2 * of - 30) / 0.956), uE = hE / ART.fall.m, rs = d1.y - RL * H;
      var ty = skB + 18 + hE / 2, ts = clamp(ty - 0.64 * H, aboutK.s1 + 0.2 * H, rs - 0.2 * H);
      key('under the skills', 'v', ts, ts, 'fall', (uF + uE) / 2, [Math.max(d1.x + 0.8 * (ax - d1.x), Math.min(ax, right(sk) + 14 + hE / 2)), ty - ts], { r: 4, sw: 0.55 });
      key('curve', 'r', rs, dn.y - RL * H, 'fall', uE, [d1.x, 0], { sw: 0.5 });
      // off its last dot, below the text on the right, to wait beside the questions
      var lastR = box(ls[ls.length - 2].lastElementChild), uK = clamp(0.12 * W, 104, 186);
      var Pa = hip('stand', uK, inLane(pan.r, 'stand', uK), 'c', pan.t + 14 + uK, 'f');
      var ke = Math.max(dn.y - RL * H + 60, sK.h0 - 110), oy = Math.max(lastR.b + 16 + hE / 2, dn.y + 40), os = clamp(oy - 0.6 * H, dn.y - RL * H + 30, ke - 60);
      key('off the curve', 'v', os, os, 'fall', uE, [dn.x + 0.24 * (Pa[0] - dn.x), oy - os], { r: -4 });
      var ka = key('ask', 'd', ke, sK.hold ? sK.h0 + sK.hold + 30 : Math.max(ke + 40, Pa[1] - uK / 2 - BAR - 40), 'stand', uK, Pa, { sec: sK, sw: 0.74 });
      // one shallow lift, then a broad arc over the end of the panel and down to the floor
      landS = maxS - 40;
      var uL = lh / ART.land.m, y0 = Pa[1] + sK.hold - ka.s1, s3 = Math.max(ka.s1 + 50, landS - 0.74 * H);
      s3 = Math.min(s3, landS - 240);
      key('lift', 'v', s3, s3, 'rec', uF, [Pa[0] + 8, y0 - 20], { r: -3, sw: 0.45, m0: [0, 0], m1: [0, 0] });
      var hR = (uF + 0.35 * (uL - uF)) * ART.rec.m, sc = clamp(pan.b + sK.hold + 18 + hR / 2 - 0.47 * H, s3 + 120, landS - 130);
      key('over the panel', 'v', sc, sc, 'rec', uF + 0.35 * (uL - uF), [Pa[0] - 0.12 * (Pa[0] - landP[0]), pan.b + sK.hold + 18 + hR / 2 - sc], { r: 1 });
      key('land', 'd', landS, Infinity, 'land', uL, landP, { sec: hold0, sw: 0.9, m0: [-0.25, 0.42] });
    } else {
      /* phones: the text fills the width, so the agent leaves and enters over the edge of the screen, and each stop is on the page */
      var uM = clamp(0.226 * W, 72, 100), hM = uM * ART.fall.m, out = W + hM / 2 + 10, up = -hM, inn = -hM / 2 - 10;
      function pass(from, x, y, to) {           // unseen, round the corner from the top edge to where it comes in next
        key('out', 'v', from + 12, from + 12, 'fall', uM, [x, up], { m0: [0, 0], m1: [0, 0] });
        key('round', 'v', to, to, 'fall', uM, [x, y], { m0: [0, 0], m1: [0, -1] });          // it comes in level with where it is going on the page
      }
      var y1 = st.P[1] - 120;
      key('off the chair', 'v', 120, 120, 'fall', uM, [out, y1 + 6], { r: -4, sw: 0.25, m0: [0, -1], m1: [0, 0] });
      var Pm = hip('stand', uM, wr.r - 20 - 16, 'c', wb, 'f'), wS = Pm[1] - 0.6 * H;
      key('round', 'v', Math.max(150, wS - 110), Math.max(150, wS - 110), 'fall', uM, [out, 0.5 * H], { m0: [0, 0], m1: [0, 0] });
      key('work', 'd', Math.max(230, wS), Pm[1] + uM, 'stand', uM, Pm, { sec: sW, sw: 0.7 });
      var lb = box($('#about-h')), uA = 84 / ART.rec.m, Pb = hip('rec', 80, wr.r - 20, 'r', lb.b - 40, 'c'), bS = Pb[1] - 0.62 * H;
      pass(Pm[1] + uM, out, 0.62 * H + 100, bS - 100);
      aboutK = key('about', 'd', bS, Pb[1] + uA, 'rec', uA, Pb, { sec: sA, r: 2, sw: 0.3 });
      var rs2 = d1.y - RL * H, uT = 78 / ART.fall.m, re = dn.y - RL * H;
      pass(Pb[1] + uA, inn, RL * H + 90, rs2 - 90);
      key('curve', 'r', rs2, re, 'fall', uT, [d1.x, 0]);
      var Pk = hip('stand', uM * 0.96, wr.r - 20 - 16, 'c', ink(ah, al[al.length - 1]).base, 'f'), kS = Pk[1] - 0.62 * H;
      key('off the curve', 'v', re + 56, re + 56, 'fall', uT, [inn, RL * H], { r: -4, m0: [0, 0], m1: [0, 0] });
      key('under', 'v', re + 74, re + 74, 'fall', uM, [inn, H + hM], { m0: [0, 0], m1: [0, 0] });
      key('across', 'v', re + 86, re + 86, 'fall', uM, [out, H + hM], { m0: [0, 0], m1: [0, 0] });
      kS = Math.max(kS, re + 170);
      key('round', 'v', kS - 70, kS - 70, 'fall', uM, [out, 0.6 * H], { m0: [0, 0], m1: [0, 0] });
      key('ask', 'd', kS, Pk[1] + uM, 'stand', uM * 0.96, Pk, { sec: sK, sw: 0.7 });
      // into the open ground under the panel, then down the right side to the floor below the title
      landS = maxS - 90;
      var uLm = lh / ART.land.m, hS = uM * 1.05 * ART.rec.m, gy = pan.b + 20 + hS / 2, gs = Math.min(gy - 0.5 * H, landS - 200);
      pass(Pk[1] + uM, out, gy - gs + 120, gs - 120);
      key('beside the end', 'v', gs, gs, 'rec', uM * 1.05, [wr.r - 20 - hS / 2, gy - gs], { r: -3, sw: 0.4 });
      key('land', 'd', landS, Infinity, 'land', uLm, landP, { sec: hold0, sw: 0.9, m0: [-0.1, 0.3] });
    }
    finish();
    // on a narrow screen he comes down through the title, so each line waits until he has passed it
    if (mob) {
      $$('#contact-h .ln, .hire').forEach(function (e) {
        var b = box(e), s = landS, w;
        for (; s > landS - 700; s -= 6) { w = state(s, s); if (w.y + s - w.u * ART.rec.m * 0.5 < b.b + 6) break; }
        waits.push({ el: e, s: Math.min(landS, s + 6) });
      });
    }
    $$('.wait').forEach(function (e) { if (!mob) e.classList.remove('wait'); });
  }
  // order the keys, then settle where each one starts and ends and how fast it is passed
  function finish() {
    var i, q, a, b;
    for (i = 1; i < K.length; i++) {
      if (K[i].s0 < K[i - 1].s1 + 6) K[i].s0 = K[i - 1].s1 + 6;
      if (K[i].s1 < K[i].s0) K[i].s1 = K[i].s0;
    }
    if (landS < Infinity) landS = K[K.length - 1].s0;
    U0 = 0;
    K.forEach(function (q) {
      U0 = Math.max(U0, q.u);
      var e = q.s1 === Infinity ? q.s0 : q.s1;
      q.p0 = [kx(q, q.s0), ky(q, q.s0, q.s0)]; q.p1 = [kx(q, e), ky(q, e, e)];
    });
    for (i = 0; i < K.length; i++) {
      q = K[i]; a = K[i - 1]; b = K[i + 1];
      if (q.at === 'd') {                                  // leave and join at the page's own speed
        q.m0 = q.m0 || [0, -1];
        q.m1 = [0, q.sec.hold && q.s1 <= q.sec.h0 + q.sec.hold + 1 ? 0 : -1];
      } else if (q.s1 > q.s0 || !a || !b) { q.m0 = q.m1 = [0, 0]; }
      else if (!q.m0) {
        var da = q.s0 - a.s1, db = b.s0 - q.s1;
        q.m0 = q.m1 = [0, 1].map(function (j) { return ((q.p0[j] - a.p1[j]) / da * db + (b.p0[j] - q.p1[j]) / db * da) / (da + db); });
      }
    }
    POSES.forEach(function (k) { if (man.im[k]) man.im[k].style.transform = scaleT(k, U0 * ART[k].m); });
  }
  function still(i, k, h, P) {
    var f = stills[i] || (stills[i] = figure()), im = addPose(f, k);
    im.style.opacity = 1; im.style.left = '0'; im.style.transform = scaleT(k, h);
    f.el.className = 'agent page on' + (i ? ' deep' : '');
    f.el.style.transform = 'translate(' + P[0].toFixed(1) + 'px,' + P[1].toFixed(1) + 'px)';
  }

  /* where the curve is, in page coordinates */
  function measure() {
    dirty = false;
    var w = document.documentElement.clientWidth, h = document.documentElement.clientHeight;
    // a phone's address bar sliding away is not a new layout
    if (w !== VW || w >= 768 || Math.abs(h - VH) > 150) { VW = w; VH = h; }
    fit();
    lut = []; dots = []; lastOff = -1; L = 0;
    try { L = line.getTotalLength(); } catch (e) {}
    if (L > 0) {
      var po = offsetIn(path, null), n = Math.max(2, Math.ceil(L / 4));
      for (var i = 0; i <= n; i++) {
        var pt = line.getPointAtLength(L * i / n);
        lut.push({ l: L * i / n, x: po[0] + pt.x, y: po[1] + pt.y });
      }
      $$('.dot', path).forEach(function (d) {
        if (d.closest('.next')) return;           // the open dot stays open
        dots.push({ el: d, l: lAt(offsetIn(d, null)[1] + d.offsetHeight / 2) });
      });
      line.style.strokeDasharray = live ? L.toFixed(1) + ' ' + (L + 4).toFixed(1) : '';
      if (!live) line.style.strokeDashoffset = '';
    }
    if (lut.length) route();
  }
  // the gentle lock: only a section that fits the screen whole is held, and never on phones, short windows or reduced motion
  function fit() {
    var S = window.scrollY;
    $$('.sec > .in').forEach(function (e) {
      var s = e.parentNode, on = live && VW >= 768 && VH >= 640 && e.offsetHeight <= VH - BAR + 1, t = offsetIn(s, null)[1];
      // it grew while being read (more questions): leave it be until the reader has moved on
      if (!on && s.classList.contains('held') && live && VW >= 768 && VH >= 640 && S > t - BAR && S < t + e.offsetHeight) return;
      s.classList.toggle('held', on);
    });
  }
  function lAt(y) {
    var n = lut.length - 1;
    if (n < 1 || y <= lut[0].y) return 0;
    if (y >= lut[n].y) return L;
    var lo = 0, hi = n;
    while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (lut[mid].y <= y) lo = mid; else hi = mid; }
    var A = lut[lo], C = lut[hi];
    return A.l + (C.l - A.l) * (C.y > A.y ? (y - A.y) / (C.y - A.y) : 0);
  }
  function ptAt(l) {
    var n = lut.length - 1, f = clamp(l / L, 0, 1) * n, i = Math.min(n - 1, Math.floor(f)), t = f - i;
    var A = lut[i], C = lut[i + 1], dx = C.x - A.x, dy = C.y - A.y, ds = Math.sqrt(dx * dx + dy * dy) || 1;
    return { x: A.x + dx * t, y: A.y + dy * t, sx: dx / ds };
  }

  /* the figure at eased scroll pp and real scroll S: held at a key, or on a Hermite curve between two, in screen space.
     What the page has moved since pp is added at the page-bound end, so joining and leaving are seamless at any speed. */
  function lean(q, pp) { return q.at === 'r' ? clamp(ptAt(lAt(pp + RL * VH)).sx * 14, -8, 8) : q.r; }
  function state(pp, S) {
    var i = 0, n = K.length;
    while (i < n - 1 && K[i + 1].s0 <= pp) i++;
    var A = K[i];
    if (pp <= A.s1 || i === n - 1) {
      var o = off(A, S), moving = A.sec && A.sec.hold && o > 0 && o < A.sec.hold;
      return { x: kx(A, pp), y: ky(A, S, pp), r: lean(A, pp), u: A.u, k: A.k, page: A.at !== 'v' && !moving, nm: A.nm };
    }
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
  var pk = '', pv = '', bl = 1;
  function show(k, o) {
    var im = man.im[k]; if (!im) return;
    o = o < 0.01 ? '0' : o > 0.99 ? '1' : o.toFixed(2);
    if (im._o === o) return;
    im._o = o; im.style.opacity = o; im.style.visibility = o === '0' ? 'hidden' : 'visible';
    im.style.left = o === '0' ? '-2000px' : '0';      // a hidden pose must not widen a phone's page
  }
  function pose(k, dt, now) {
    if (k !== pk && man.im[k]) {
      if (pv && pv !== k) show(pv, 0);
      pv = pk; pk = k; bl = now || !pv ? 1 : 0;
      man.nod.appendChild(man.im[k]);
    }
    if (bl < 1) bl = Math.min(1, bl + dt / 170);
    show(pk, Math.min(1, bl * 1.8));
    if (pv) { show(pv, 1 - clamp((bl - 0.4) / 0.6, 0, 1)); if (bl === 1) pv = ''; }
    return bl < 1;
  }
  var cur = null, marks = { u: null, s: null };
  function agent(S, dt) {
    var d = S - p, busy = false, jumped = fresh;
    if (fresh) { p = S; fresh = false; }
    else {
      // a jump past a whole screen picks up close to the end of it, then settles
      if (Math.abs(d) > 1.2 * VH) { p = S - (d > 0 ? 1 : -1) * 0.3 * VH; d = S - p; jumped = true; }
      if (Math.abs(d) < 0.42) p = S;
      else { p += d * (1 - Math.exp(-dt / 53)); busy = true; }
    }
    var st = state(p, S), T;
    cur = st;
    if (pose(st.k, dt, jumped)) busy = true;
    T = 'translate3d(' + st.x.toFixed(1) + 'px,' + (st.page ? st.y + S : st.y).toFixed(1) + 'px,0) rotate(' + st.r.toFixed(2) + 'deg) scale(' + (st.u / U0).toFixed(4) + ')';
    if (man._t !== T) { man._t = T; man.el.style.transform = T; }
    if (man._p !== st.page) { man._p = st.page; man.el.classList.toggle('page', st.page); }
    var deep = st.y + S > contactT + 30;
    if (man._d !== deep) { man._d = deep; man.el.classList.toggle('deep', deep); }
    man.el.classList.add('on');
    return busy;
  }
  var hl = $('.hl'), uline = $('.uline'), splash = $('.splash'), landed = false;
  function events(S) {
    // the pen stroke: once he is beside the paragraph and the words are on screen; it stays for the visit
    if (aboutK && !hl._on && p >= aboutK.s0 - 1 && p < aboutK.s1 + 0.3 * VH && hlY - S > BAR && hlY - S < VH - 40) { hl._on = true; hl.classList.add('on'); }
    // impact: the underline and the ink. A small scroll back does not take them away again
    var was = landed;
    if (p >= landS - 1) landed = true; else if (p < landS - 0.5 * VH) landed = false;
    if (landed !== was) { uline.classList.toggle('drawn', landed); splash.classList.toggle('drawn', landed); }
    waits.forEach(function (w) {
      var hide = p < w.s && !(landed && p > landS - 60);
      if (w.on !== hide) { w.on = hide; w.el.classList.toggle('wait', hide); }
    });
  }

  function frame(ts) {
    raf = 0;
    var dt = lastT ? Math.min(ts - lastT, 50) : 16;
    lastT = ts;
    if (dirty) measure();
    var S = window.scrollY, busy = false, deep = S >= contactT - 26;
    if (bar._d !== deep) { bar._d = deep; bar.classList.toggle('deep', deep); }
    if (!live || !K.length) return;
    busy = agent(S, dt);
    // the solid line ends at the very point he hangs from
    var l = lAt(p + RL * VH), of = L - l;
    if (Math.abs(of - lastOff) > 0.05) { lastOff = of; line.style.strokeDashoffset = of.toFixed(2); }
    dots.forEach(function (q) { var on = l > 0 && l >= q.l - 1; if (on !== q.on) { q.on = on; q.el.classList.toggle('lit', on); } });
    if (level === 2) events(S);
    if (busy) raf = requestAnimationFrame(frame);
  }

  function setLive(v) {
    live = v; fresh = true;
    root.classList.toggle('live', v);
    root.classList.toggle('agent-on', v && level === 2);
    if (!v) $$('.dot.lit').forEach(function (d) { d.classList.remove('lit'); });
    remeasure();
  }
  // the seat and chair first, then the rest once the page is idle or the reader starts to scroll. If one fails he keeps his chair
  function decode(ks) {
    return Promise.all(ks.map(function (k) {
      var i = new Image(); i.src = src(k);
      return i.decode ? i.decode() : new Promise(function (ok, no) { i.onload = ok; i.onerror = no; });
    }));
  }
  function later() {
    return new Promise(function (go) {
      var evs = ['scroll', 'wheel', 'touchstart'], gone = false;
      function once() {
        if (gone) return; gone = true;
        evs.forEach(function (t) { removeEventListener(t, once, { passive: true }); });
        go();
      }
      evs.forEach(function (t) { addEventListener(t, once, { passive: true }); });
      if ('requestIdleCallback' in window) requestIdleCallback(once, { timeout: 2500 }); else setTimeout(once, 1200);
    });
  }
  addPose(man, 'seat');
  decode(['chair', 'seat']).then(function () { level = 1; remeasure(); return later(); })
    .then(function () { return decode(['fall', 'stand', 'rec', 'land']); })
    .then(function () { POSES.forEach(function (k) { addPose(man, k); }); level = 2; root.classList.toggle('agent-on', live); remeasure(); }, function () {});

  drawPath();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { drawPath(); remeasure(); });
  if ('ResizeObserver' in window) { new ResizeObserver(drawPath).observe(path); new ResizeObserver(remeasure).observe(document.body); }
  else addEventListener('resize', drawPath);
  addEventListener('resize', remeasure);
  addEventListener('scroll', wake, { passive: true });
  setLive(!reduced.matches);
  // opened on a section's own link: the browser jumped before the fonts and the holds were in, so set it right once
  if (/^#(work|about|experience|ask|contact)$/.test(location.hash)) {
    var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0], own = nav && nav.type !== 'navigate';
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (t) { addEventListener(t, function () { own = true; }, { passive: true, once: true }); });
    (document.fonts && document.fonts.ready || Promise.resolve()).then(function () {
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        var el = document.getElementById(location.hash.slice(1));
        if (!own && el) { fresh = true; el.scrollIntoView({ behavior: 'instant', block: 'start' }); }
      }); });
    });
  }
  onChange(reduced, function () { setLive(!reduced.matches); });

  window.hxAgent = {                                // read-only, for checks
    get keys() { return K.map(function (q) { return [q.nm, Math.round(q.s0), q.s1 === Infinity ? null : Math.round(q.s1), q.k]; }); },
    at: function (s) { return frameOf(state(s, s)); },
    get state() {
      if (!cur) return null;
      var o = frameOf(cur), q = L ? ptAt(L - lastOff) : null;
      o.p = p; o.blend = bl; o.end = q && [q.x, q.y - scrollY];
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
