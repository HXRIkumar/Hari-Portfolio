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
    holdAuto();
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
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); rv.unobserve(en.target); } });
    }, { rootMargin: '0px' });
    // lines the bot stands on (section rules, the panel edge, the path dots) stay put; only what is on them fades up
    $$('.sec-head > *, .pjs, .bio, .skills, .stop > :not(.dot), .edu, .panel > *, .end-body > .wrap > *').forEach(function (el) {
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
      btn.setAttribute('aria-label', 'Play the ' + $('.pj-name', fig.closest('.pj')).textContent + ' clip' + (c.sound ? ', with sound' : ''));
      btn.addEventListener('click', function () {
        el.src = M + c.video; el.controls = true; btn.remove(); el.focus();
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

  /* ── work ──
     pin:    wide screens. The list pins, scroll steps through the six, the active one fills the panel.
     flow:   phones, tablets, short windows. Each project opens in place as it comes into view and stays open.
     static: reduced motion. The first is open, the rest wait for the reader.
     A row the reader opens or closes by hand is left alone by the scroll. */
  var work = $('#work'), wrap = $('.pin-wrap', work), stage = $('.pin-stage', work);
  var pjs = $$('.pj', work), rows = pjs.map(function (pj) { return $('.pj-row', pj); });
  var wide = matchMedia('(min-width: 1100px) and (min-height: 700px)');
  var mode = '', active = -1, manual = [], seen = [];
  var wrapTop = 0, pstep = 1, jump = null, praf = 0, fio = null, jumping = false, jumpT = 0, lastY = 0, up = false;

  function setOpen(i, on) {
    var pj = pjs[i];
    if (pj.classList.contains('open') === on) return;
    if (on) $$('.clip', pj).forEach(buildClip);
    else $$('video', pj).forEach(function (v) { v.pause(); });
    pj.classList.toggle('open', on);
    rows[i].setAttribute('aria-expanded', on ? 'true' : 'false');
  }
  // stage 3 listens for this: the agent stands at the active row's plus sign
  function announce(i) {
    if (i === active) return;
    var prev = active; active = i;
    work.dispatchEvent(new CustomEvent('workchange', { bubbles: true, detail: { index: i, prev: prev, mode: mode } }));
  }

  // pin: one project shown at a time, picked by how far the list has been scrolled
  function show(i) {
    pjs.forEach(function (pj, k) { setOpen(k, k === i && manual[k] !== 'closed'); });
    if (pjs[i + 1]) $$('.clip', pjs[i + 1]).forEach(buildClip);
    announce(i);
  }
  // the poster gives way first, so the story, result and links fit; it never drops below a readable
  // size (about 60% of the panel), and past that the panel scrolls
  function fitPanels() {
    pjs.forEach(function (pj) {
      var fig = $('.clip', pj), c = CLIPS[fig.dataset.clip], inn = $('.pj-in', pj), txt = $('.pj-text', pj), lk = $('.links', pj);
      if (!c) return;
      var cs = getComputedStyle(inn), gap = parseFloat(cs.rowGap) || 0;
      var W = inn.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      var H = inn.parentNode.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      var side = c.h > c.w, mw, mh;
      inn.classList.toggle('side', side);
      if (side) { mw = Math.min(W * 0.45, H * c.w / c.h); mh = mw * c.h / c.w; }
      else {
        var room = H - txt.offsetHeight - lk.offsetHeight - parseFloat(getComputedStyle(lk).marginTop) - 2 * gap - (c.caption ? 32 : 0);
        var least = Math.min(W, Math.max(420, 0.6 * W)) * c.h / c.w;
        mh = Math.min(W * c.h / c.w, Math.max(room, least)); mw = mh * c.w / c.h;
      }
      fig.style.setProperty('--mw', mw.toFixed(1) + 'px');
      fig.style.setProperty('--mh', mh.toFixed(1) + 'px');
      fig.hidden = mh < 96;                 // too small to read: the text carries it
    });
  }
  function measurePin() {
    if (mode !== 'pin') return;
    pstep = Math.max(320, Math.round(innerHeight * 0.55));
    wrap.style.height = Math.round(stage.offsetHeight + (pjs.length - 0.4) * pstep) + 'px';
    wrapTop = offsetIn(wrap, null)[1];
    fitPanels();
    tick();
  }
  function tick() {
    praf = 0;
    if (mode !== 'pin') return;
    var i = clamp(Math.floor(((window.scrollY || 0) + 48 - wrapTop) / pstep), 0, pjs.length - 1);
    if (jump !== null) { if (i === jump) jump = null; else i = jump; }
    if (i !== active || !pjs[i].classList.contains('open') && manual[i] !== 'closed') show(i);
  }

  // flow: open rows as they come into view, one at a time from the top, since each opening pushes the next one down.
  // A row that opens above the reader (or in the top half while they scroll up) keeps what they are reading still.
  function pump() {
    if (mode !== 'flow' || jumping) return;
    for (var i = 0; i < pjs.length; i++) {
      if (!seen[i] || manual[i] || pjs[i].classList.contains('open')) continue;
      var r = rows[i].getBoundingClientRect();
      if (r.bottom <= 0 || r.top >= innerHeight * 0.88) continue;
      var above = r.top < (up ? innerHeight / 2 : 48), h0 = above ? pjs[i].offsetHeight : 0;
      setOpen(i, true);
      if (above) window.scrollBy(0, pjs[i].offsetHeight - h0);
      announce(i);
    }
  }
  // an in-page link scrolls past the list: wait until it lands, then open only what is in view
  function holdAuto() { jumping = true; clearTimeout(jumpT); jumpT = setTimeout(release, 700); }
  function release() { jumping = false; pump(); }

  function setMode() {
    var m = !IO || reduced.matches ? 'static' : wide.matches ? 'pin' : 'flow';
    if (m === mode) return;
    var was = mode;
    if (fio) { fio.disconnect(); fio = null; seen = []; }
    jump = null; mode = m;
    work.classList.toggle('pin', m === 'pin');
    if (m !== 'pin') {
      wrap.style.height = '';
      $$('.clip', work).forEach(function (f) { f.hidden = false; });
    }
    if (m === 'pin') { active = -1; measurePin(); return; }
    if (was === 'pin') pjs.forEach(function (pj, k) { setOpen(k, k === active && manual[k] !== 'closed'); });
    if (m === 'static') { if (!was) setOpen(0, true); announce(was ? active : 0); return; }
    fio = new IntersectionObserver(function (es) {
      es.forEach(function (en) { seen[rows.indexOf(en.target)] = en.isIntersecting; });
      pump();
    }, { rootMargin: '0px 0px -12% 0px' });
    rows.forEach(function (r) { fio.observe(r); });
  }

  rows.forEach(function (row, i) {
    row.addEventListener('click', function () {
      // pinned: the open project stays open, since the panel is the only one showing
      if (mode === 'pin' && i === active) { manual[i] = 'open'; setOpen(i, true); return; }
      if (mode === 'pin' && i !== active) {
        // another row: show it now and bring the page to its step
        manual[i] = 'open'; jump = i; show(i);
        window.scrollTo({ top: wrapTop - 48 + i * pstep + 1, behavior: 'smooth' });
        return;
      }
      var on = !pjs[i].classList.contains('open');
      manual[i] = on ? 'open' : 'closed';
      setOpen(i, on);
      if (mode !== 'pin') announce(on ? i : i === active ? -1 : active);
    });
  });
  // the reader takes over a scroll that a row click started
  ['wheel', 'touchstart', 'keydown'].forEach(function (t) { addEventListener(t, function () { jump = null; }, { passive: true }); });
  addEventListener('scroll', function () {
    if (mode === 'pin' && !praf) praf = requestAnimationFrame(tick);
    var y = window.scrollY; up = y < lastY; lastY = y;
    if (jumping) { clearTimeout(jumpT); jumpT = setTimeout(release, 160); }
  }, { passive: true });
  addEventListener('resize', measurePin);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measurePin);
  onChange(wide, setMode);
  onChange(reduced, setMode);
  setMode();

  window.hxWork = {
    get active() { return active; },           // index of the project in view, or -1
    get mode() { return mode; },               // 'pin', 'flow' or 'static'
    plusRect: function (i) {                   // viewport box of row i's plus sign
      var p = pjs[i] && $('.pj-plus', pjs[i]);
      return p ? p.getBoundingClientRect() : null;
    }
  };

  /* ── experience: one line through the dots ── */
  var path = $('.path'), svg = $('.path-line', path), line = $('path', svg);
  // layout offsets, not screen boxes, so a stop that is still fading up does not bend the line
  function offsetIn(el, anc) {
    var x = 0, y = 0;
    while (el && el !== anc) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
    return [x, y];
  }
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
    line.setAttribute('d', d);
    remeasure();
  }
  drawPath();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawPath);
  if ('ResizeObserver' in window) new ResizeObserver(drawPath).observe(path);
  else addEventListener('resize', drawPath);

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
    if (focus) QA[5].btn.focus();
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
    trace.innerHTML = ''; say.innerHTML = ''; say.classList.remove('show');
    out.setAttribute('aria-busy', 'true');
    botReact('think');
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
      botReact('nod');
    }
    setTimeout(next, 180);
  }

  // the answer area keeps the height of its tallest answer, so nothing below it moves
  var lastW = 0;
  function sizeOut(force) {
    var w = out.clientWidth;
    if (w === lastW && !force) return;
    lastW = w;
    var keepT = trace.innerHTML, keepS = say.innerHTML, max = 0;
    out.style.minHeight = '';
    QA.concat([FALLBACK]).forEach(function (it) { render(it); max = Math.max(max, out.offsetHeight); });
    trace.innerHTML = keepT; say.innerHTML = keepS;
    out.style.minHeight = max + 'px';
  }
  press(QA[0].btn); render(QA[0]);   // the first answer is already there on arrival
  sizeOut(true);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { sizeOut(true); });
  addEventListener('resize', function () { sizeOut(false); });

  /* ── footer game: run.js loads only when the footer is near, or when Run is pressed ── */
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

  /* ── the experience line, the closing underline and the Star Agent, all driven by the page scroll ── */
  var live = false, dirty = true, raf = 0, lastT = 0;
  var VH = 0, Ls = { x: 0 }, lut = [], L = 0, dots = [], lastOff = -1, endY = 0;
  var drawn = false, uline = $('.uline');

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function remeasure() { dirty = true; wake(); }
  function wake() { if (!raf) { lastT = 0; raf = requestAnimationFrame(frame); } }
  function setDrawn(on) { drawn = on; uline.classList.toggle('drawn', on); }

  /* the art: box size, the hip each pose turns on, and the box the figure fills (fractions of the box) */
  var ART = {
    chair: { f: 'chair', w: 648, h: 864, ax: 0.5, ay: 0.56, bb: [0.069, 0.078, 0.931, 0.981] },
    seat:  { f: '01-seated', w: 648, h: 864, ax: 0.5, ay: 0.56, bb: [0.006, 0.003, 0.941, 0.998] },
    fall:  { f: '02-freefall', w: 864, h: 864, ax: 0.46, ay: 0.49, bb: [0.015, 0.006, 0.971, 0.997] },
    flip:  { f: '03-backflip', w: 864, h: 576, ax: 0.46, ay: 0.8, bb: [0.035, 0.016, 0.983, 0.969] },
    rec:   { f: '04-recovery', w: 864, h: 864, ax: 0.48, ay: 0.48, bb: [0.035, 0.006, 0.993, 0.999] },
    land:  { f: '05-landing', w: 864, h: 576, ax: 0.51, ay: 0.62, bb: [0.012, 0.017, 0.993, 0.986] },
    stand: { f: '06-standing', w: 576, h: 864, ax: 0.49, ay: 0.49, bb: [0.248, 0.005, 0.767, 0.995] }
  };
  function src(k) { return '/proto/d/agent/' + ART[k].f + '.webp'; }
  function vis(k, h) { var a = ART[k]; return (a.bb[2] - a.bb[0]) * h * a.w / a.h; }
  // the hip of pose k at box height h, placed by its visible left, right or centre (xm) and its feet, top or box centre (ym)
  function hip(k, h, x, xm, y, ym) {
    var a = ART[k], bw = h * a.w / a.h, b = a.bb;
    var bx = x - (xm === 'l' ? b[0] : xm === 'r' ? b[2] : (b[0] + b[2]) / 2) * bw;
    var by = ym === 'f' ? y - b[3] * h : ym === 't' ? y - b[1] * h : y - h / 2;
    return [bx + a.ax * bw, by + a.ay * h];
  }
  function mk(tag, cls) { var e = document.createElement(tag); e.className = cls; e.setAttribute('aria-hidden', 'true'); return e; }
  function img() { var i = mk('img', 'agent-art'); i.alt = ''; i.decoding = 'async'; return i; }
  // the page-placed parts live in a box clipped to the page, so they can never make it longer or wider
  var pageBox = mk('div', 'agent-box');
  function layer(cls, n, into) {
    var l = mk('div', 'agent ' + cls), nod = mk('div', 'agent-nod'), ims = [];
    for (var i = 0; i < n; i++) { ims.push(img()); nod.appendChild(ims[i]); }
    l.appendChild(nod); into.appendChild(l);
    return { el: l, nod: nod, ims: ims };
  }
  // the moving layer (two slots, for cross-fades), the page layer for poses that wait, and the reduced-motion stand
  var fly = layer('agent-fly', 2, document.body), at = layer('agent-at', 1, pageBox), en = layer('agent-at agent-end', 1, pageBox);
  var chair = img(); chair.className = 'agent-chair'; chair.setAttribute('aria-hidden', 'true'); pageBox.appendChild(chair);
  var ring = mk('div', 'agent-ring'); ring.appendChild(mk('i', '')); ring.appendChild(mk('i', '')); pageBox.appendChild(ring);
  document.body.appendChild(pageBox);
  en.ims[0].loading = 'lazy';

  function scaleT(k, h) {
    var a = ART[k], u = h / a.h;
    return 'translate(' + (-a.ax * a.w * u).toFixed(2) + 'px,' + (-a.ay * a.h * u).toFixed(2) + 'px) scale(' + u.toFixed(4) + ')';
  }
  function setArt(im, k) {
    if (im.dataset.k === k) return;
    im.dataset.k = k; im.width = ART[k].w; im.height = ART[k].h; im.src = src(k);
  }
  // a pose that sits on the page, in page coordinates
  function pin(lay, k, h, P, r) {
    setArt(lay.ims[0], k);
    lay.ims[0].style.transform = scaleT(k, h);
    lay.ims[0].style.opacity = 1;
    lay.el.style.transform = 'translate(' + P[0].toFixed(1) + 'px,' + P[1].toFixed(1) + 'px)' + (r ? ' rotate(' + r + 'deg)' : '');
  }
  function on(lay, v) { lay.el.classList.toggle('on', v); }

  /* layout geometry: text lines as page boxes (reveal offsets taken out), element boxes from layout offsets */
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
  function base(ln) { return ln.b - 0.18 * (ln.b - ln.t); }

  /* the route: keys along the scroll. A key with s1 > s0 holds a pose; one with s1 = s0 is a point it passes.
     a(S, p) gives the hip in page coordinates; S is the real scroll, p the eased one. */
  var K = [], tdS = Infinity, ringP = null, deepY = Infinity, level = 0;
  var p = 0, fresh = true, tilt = 0, lastX = null, still = null, armed = true, cur = {};
  function fixed(P) { return function () { return P; }; }
  function key(nm, s0, s1, k, h, P, o) {
    var q = { nm: nm, s0: s0, s1: s1, k: k, h: h, a: typeof P === 'function' ? P : fixed(P), r: 0, o: o == null ? 1 : o };
    K.push(q); return q;
  }

  function route() {
    K = []; tdS = Infinity; ringP = null;
    var W = document.documentElement.clientWidth, H = VH, mob = W < 768, docH = document.body.offsetHeight;
    var maxS = docH - H, R = W - 12;
    pageBox.style.height = docH + 'px';

    // seat: beside "AI agents", clear of both lines of the headline
    var h1 = $('.hero h1'), hl = lines(h1), l1 = hl[0], l2 = hl[1], fs = parseFloat(getComputedStyle(h1).fontSize);
    var wr = box($('.hero .wrap'));
    if (!l1) return;
    var sh = mob ? clamp(0.171 * W, 56, 92) : clamp(0.896 * fs, 102, 176), bl = 0, bt = 0, bw = 0;
    for (var n = 0; n < 16; n++) {
      bw = 0.75 * sh;
      bl = mob ? wr.r - 6 - bw : 0.844 * W - bw / 2;
      bt = (l1.t + l1.b) / 2 + (mob ? 0.16 : 0.045) * sh - sh / 2;
      var vl = bl + 0.006 * bw, need = l1.r + (mob ? 14 : 24);
      if (l2 && bt + sh > l2.t && bt < l2.b) need = Math.max(need, l2.r + (mob ? 14 : 16));
      if (vl < need) bl += need - vl;
      if (bl + 0.941 * bw <= R || sh <= 44) break;
      sh -= 3;
    }
    var seatP = [bl + 0.5 * bw, bt + 0.56 * sh];
    chair.classList.add('on');
    chair.style.transform = 'translate(' + bl.toFixed(1) + 'px,' + bt.toFixed(1) + 'px) scale(' + (sh / 864).toFixed(4) + ')';

    // contact: crouch at the end of "something.", then stand on the floor above the game
    var eb = $('.end-body'), cw = box($('.wrap', eb)), C = cw.r - cw.l;
    var cl = lines($('#contact-h')), cz = cl[cl.length - 1], hire = $('.hire'), hb = box(hire), hr = lines(hire)[0] || hb;
    var A = mob ? Math.min(98, 0.26 * C) : Math.min(0.133 * C, 165), hS = 1.8 * A, cx;
    if (mob) cx = cw.r - 0.17 * C;
    else cx = cz.r + 48 + vis('land', A) / 2;
    cx = Math.min(cx, R - vis('land', A) / 2);
    var floor = mob ? cz.b + 12 : hr.r + 12 < cx - vis('stand', hS) / 2 ? hb.t + 12 : hb.t - 12;
    var standP = hip('stand', hS, cx, 'c', floor, 'f');
    deepY = box(eb).t;

    if (reduced.matches || !IO) {
      pin(at, 'seat', sh, seatP); on(at, true);
      pin(en, 'stand', hS, standP); on(en, true); en.el.classList.add('on-deep');
      on(fly, false);
      return;
    }
    on(en, false);
    var seat = key('seat', -1e6, 40, 'seat', sh, seatP); seat.still = 1;
    if (level < 2) return;

    var end = Math.min(maxS, floor - hS - 72), ws, wh = $('#work-h'), wl = lines(wh), wz = wl[wl.length - 1];
    var askH = $('#ask-h'), al = lines(askH), az = al[al.length - 1], panel = box($('.panel', $('#ask')));

    if (mode === 'pin') {
      // a curved fall down the right side, bending left under the headline to the Work heading
      var fh = clamp(0.094 * W, 86, 135), wsH = clamp(0.1 * W, 116, 154);
      var k1 = key('release', 116, 116, 'fall', sh * 0.95, [seatP[0] + 0.02 * W, seatP[1] + 126]); k1.r = -6;
      var s2 = 0.2 * H, P2 = hip('fall', fh, R - 12, 'r', 0.403 * H + s2, 'c');
      var k2 = key('fall', s2, s2, 'fall', fh, P2); k2.r = -6;
      var sA = wl[0].t - 0.59 * H, PA = hip('stand', wsH, wz.r + 32, 'l', base(wz), 'f');
      var ob = box($('.onward')).b, D = sA - s2;
      var k3 = key('bend', s2 + 0.5 * D, s2 + 0.5 * D, 'fall', fh, [P2[0] - 0.1 * (P2[0] - PA[0]), Math.max(ob + 12 + fh / 2, P2[1] + 0.5 * (PA[1] - P2[1]))]); k3.r = -2;
      var k4 = key('arrive', s2 + 0.82 * D, s2 + 0.82 * D, 'fall', clamp(0.081 * W, 86, 135), [PA[0] + 0.25 * (P2[0] - PA[0]), PA[1] - 0.12 * (PA[1] - P2[1])]); k4.r = 5;
      var stH = stage.offsetHeight, wH = wrap.offsetHeight, wT = offsetIn(wrap, null)[1], sTop = offsetIn(stage, null)[1], rows0 = wT - 48;
      var sU = wT + wH - stH - 48;
      var wk = key('work', sA, Math.min(wl[wl.length - 1].b - 0.25 * H, rows0 - 0.1 * H - 120), 'stand', wsH, PA);
      wk.still = 1; wk.fade = 0.8; wk.fw = 30;

      // in the pinned list: at the plus sign of the project in view, a step down for each one
      var h3s = pjs.map(function (pj) { return $('h3', pj); }), b0 = box(h3s[0]), bt0 = $('.pj-row', pjs[0]);
      var spotL = offsetIn(bt0, null)[0] + bt0.offsetWidth, spotR = b0.r, spotC = (spotL + spotR) / 2;
      var feet0 = offsetIn(pjs[0], null)[1] - sTop + pjs[0].offsetHeight;
      var rh = Math.min(wsH, (spotR - spotL - 26) / 0.346, 48 + feet0 - 60);
      pjs.forEach(function (pj, i) {
        var f = offsetIn(pj, null)[1] - sTop + pj.offsetHeight, P = hip('stand', rh, spotC, 'c', f, 'f');
        var s0 = i ? rows0 + i * pstep + 0.1 * pstep : rows0 - 0.1 * H;
        var s1 = i < pjs.length - 1 ? rows0 + (i + 1) * pstep - 0.25 * pstep : sU + 0.05 * H;
        var q = key('row' + i, s0, s1, 'stand', rh, function (S) { return [P[0], clamp(S + 48, wT, wT + wH - stH) + P[1]]; });
        if (i) q.arc = 10;
      });

      // out of the list: a drop, then a backflip into the space beside the About paragraph
      var rh2 = clamp(0.06 * W, 70, 96), sb = wT + wH;
      key('drop', sU + 0.18 * H, sU + 0.18 * H, 'rec', rh2, hip('rec', rh2, spotC, 'c', sb + 12 + rh2 / 2, 'c')).r = -4;
      var bio = $('.bio'), bb = lines(bio), bioR = Math.max.apply(null, bb.map(function (z) { return z.r; })), bioT = bb[0].t;
      var free = R - bioR, fw = Math.min(clamp(0.117 * W, 118, 188), free - 30), last;
      var skills = $$('.skills > div').map(function (d) {
        var dl = lines($('dd', d)), b = box(d);
        return { t: b.t, b: b.b, r: Math.max.apply(null, dl.map(function (z) { return z.r; })) };
      });
      if (fw >= 118) {
        var fhh = fw * 576 / 864, ax = (bioR + R) / 2, aboutT = box($('#about .sec-head')).t;
        var sAb = aboutT - 0.5 * H, cross = key('cross', sAb - 0.4 * (sAb - sU - 0.18 * H), 0, 'flip', fhh, hip('flip', fhh, ax, 'c', bioT - 40 - fhh / 2, 'c'));
        cross.s1 = cross.s0; cross.r = -8; cross.fade = 0.25;
        var first = skills[0] ? (skills[0].t + skills[0].b) / 2 - 0.45 * H - 80 : bb[bb.length - 1].b - 0.3 * H;
        var ab = key('about', sAb, first, 'flip', fhh, hip('flip', fhh, ax, 'c', bioT + 50, 'c'));
        ab.still = 1; ab.r = 7; ab.spin = -360;
      }
      // past the skills: a pause level with each row whose line leaves room
      var kh = clamp(0.052 * W, 62, 76), kv = vis('fall', kh);
      skills.forEach(function (sk, i) {
        var cy = (sk.t + sk.b) / 2, top = cy - kh / 2, bot = cy + kh / 2, r = 0;
        skills.forEach(function (o) { if (o.b > top && o.t < bot) r = Math.max(r, o.r); });
        if (r + 12 + kv > R) return;
        var s = cy - 0.45 * H;
        key('skill' + i, s - 10, s + 10, 'fall', kh, hip('fall', kh, Math.max(r + 12, (r + R) / 2 - kv / 2), 'l', cy, 'c')).r = i % 2 ? 3 : -3;
      });

      // experience: riding the line at the reading line, kept in the aisle between the dots
      if (L) {
        var dxs = $$('.dot', path).map(box), mid = (Math.min.apply(null, dxs.map(function (d) { return d.l; })) + Math.max.apply(null, dxs.map(function (d) { return d.r; }))) / 2;
        var lo = -1e9, hi = 1e9;
        dxs.forEach(function (d) { if ((d.l + d.r) / 2 < mid) lo = Math.max(lo, d.r); else hi = Math.min(hi, d.l); });
        var aw = hi - lo, eh = Math.min(clamp(0.052 * W, 62, 76), (aw - 24) / 0.956);
        if (aw < 1e8 && eh >= 48) {
          var ev = vis('fall', eh), xl = Math.min(lo + 12 + ev / 2, (lo + hi) / 2), xr = Math.max(hi - 12 - ev / 2, (lo + hi) / 2);
          var ride = key('ride', lut[0].y - 0.62 * H, lut[lut.length - 1].y - 0.54 * H, 'fall', eh, function (S, pp) {
            var q = ptAt(lAt(pp + 0.62 * VH));
            return hip('fall', eh, clamp(q.x, xl, xr), 'c', q.y, 'c');
          });
          ride.rf = function (S, pp) { return clamp(ptAt(lAt(pp + 0.62 * VH)).sx * 10, -6, 6); };
        }
      }
      ws = { h: clamp(0.086 * W, 94, 132) };
    } else {
      // phones, tablets, short windows: a short fall, then only by the Work and Ask headings
      // no room under the headline here, so it drops off its seat along the right edge and fades
      var fh2 = mob ? 44 : sh * 0.8, Pr = hip('fall', fh2, R, 'r', bt + 0.6 * sh, 'c');
      key('release', 110, 110, 'fall', fh2, Pr).r = mob ? -3 : -6;
      key('gone', 190, 190, 'fall', fh2, [Pr[0] + 8, Pr[1] + 60], 0).r = mob ? -3 : -6;
      var lab = lines($('#work .label'))[0], Pw, hw;
      if (mob) { hw = 49; Pw = hip('stand', hw, wr.r - 30, 'c', lab.b - 8, 'f'); }
      else { hw = 104; Pw = hip('stand', hw, wz.r + 32, 'l', base(wz), 'f'); if (wz.r + 32 + vis('stand', hw) > R) Pw = null; }
      if (Pw) {
        key('work-in', lab.t - 0.62 * H - 60, lab.t - 0.62 * H - 60, 'stand', hw, Pw, 0);
        key('work', lab.t - 0.62 * H, lab.t - 30, 'stand', hw, Pw).still = 1;
        key('work-out', lab.t + 10, lab.t + 10, 'stand', hw, Pw, 0);
      }
      ws = { h: mob ? 64 : clamp(0.086 * W, 94, 132) };
    }

    // ask: standing beside the heading
    var Pa = mob ? hip('stand', ws.h, cw.r - 38, 'c', base(az), 'f') : hip('stand', ws.h, az.r + 40, 'l', base(az), 'f');
    var aTop = Pa[1] - ART.stand.ay * ws.h, aS = al[0].t - 0.5 * H, aE = aTop - 60;
    if (mode !== 'pin') key('ask-in', aS - 90, aS - 90, 'stand', ws.h, Pa, 0);
    key('ask', aS, aE, 'stand', ws.h, Pa).still = 1;
    var hop = key('ask-out', aE + 50, aE + 50, 'stand', ws.h, [Pa[0], Pa[1] - 24], 0);

    // contact: in from above, a superhero landing at the end of "something.", then up to stand
    var td = end - 86, rh3 = clamp(0.115 * W, mob ? 70 : 114, 182);
    var c0 = Math.min(Math.max(panel.b + 12, hop.s0 + 60), td - 60);
    key('dive', c0, c0, 'rec', rh3, hip('rec', rh3, cx + 0.04 * W, 'c', c0 - 0.6 * rh3, 'c')).r = -8;
    var landP = hip('land', A, cx, 'c', floor, 'f');
    var tk = key('land', td, end - 54, 'land', A, landP); tk.ein = 1; tk.fade = 0.92; tk.fw = 12;
    key('stand', end - 12, Infinity, 'stand', hS, standP).still = 1;
    ringP = [cx, floor - 2];
    ring.style.transform = 'translate(' + cx.toFixed(1) + 'px,' + (floor - 2).toFixed(1) + 'px)';
    ring.style.setProperty('--d', (vis('land', A) * 1.15).toFixed(1) + 'px');

    // keep the keys in order, whatever the window does to the gaps
    for (var i = 1; i < K.length; i++) {
      if (K[i].s0 < K[i - 1].s1 + 8) K[i].s0 = K[i - 1].s1 + 8;
      if (K[i].s1 < K[i].s0) K[i].s1 = K[i].s0;
    }
    tdS = tk.s0;
  }

  /* where the line is, in page coordinates (layout offsets, so fades in progress do not count) */
  function measure() {
    dirty = false;
    VH = innerHeight;
    endY = offsetIn(uline.parentNode, null)[1] + uline.parentNode.offsetHeight;
    lut = []; dots = []; lastOff = -1; L = 0;
    if (live) {
      try { L = line.getTotalLength(); } catch (e) {}
    }
    if (L > 0) {
      var po = offsetIn(path, null), n = Math.max(2, Math.ceil(L / 6));
      for (var i = 0; i <= n; i++) {
        var pt = line.getPointAtLength(L * i / n);
        lut.push({ l: L * i / n, x: po[0] + pt.x, y: po[1] + pt.y });
      }
      $$('.dot', path).forEach(function (d) {
        if (d.closest('.next')) return;           // the open dot stays open
        var o = offsetIn(d, null);
        dots.push({ el: d, l: lAt(o[1] + d.offsetHeight / 2) });
      });
      line.style.strokeDasharray = L.toFixed(1) + ' ' + (L + 4).toFixed(1);
    }
    route();
    still = null; cur = {};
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

  /* the pose at eased scroll p: a hold, or a Hermite curve between two keys */
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function tan(j, S, pp, D) {
    var q = K[j];
    if (q.s1 > q.s0 || j === 0 || j === K.length - 1) return [0, 0];
    var a = K[j - 1], b = K[j + 1], Pa = a.a(S, pp), Pb = b.a(S, pp), ds = b.s0 - a.s1 || 1;
    return [(Pb[0] - Pa[0]) / ds * D, (Pb[1] - Pa[1]) / ds * D];
  }
  function rot(q, S, pp) { return q.rf ? q.rf(S, pp) : q.r; }
  function state(pp, S) {
    var i = 0, n = K.length;
    while (i < n - 1 && K[i + 1].s0 <= pp) i++;
    var A = K[i], P;
    if (pp <= A.s1 || i === n - 1) {
      P = A.a(S, pp);
      return { x: P[0], y: P[1], r: rot(A, S, pp), h: A.h, k: A.k, k2: null, w2: 0, o: A.o, hold: A };
    }
    var B = K[i + 1], D = B.s0 - A.s1, t = (pp - A.s1) / D;
    if (B.ein) t *= t;
    var PA = A.a(S, pp), PB = B.a(S, pp), mA = tan(i, S, pp, D), mB = tan(i + 1, S, pp, D);
    var t2 = t * t, t3 = t2 * t, h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = 3 * t2 - 2 * t3, h11 = t3 - t2, e = smooth(t);
    var o = B.o > A.o ? A.o + (B.o - A.o) * clamp(2 * t - 1, 0, 1) : B.o < A.o ? A.o + (B.o - A.o) * clamp(2 * t, 0, 1) : A.o;
    var w2 = 0;
    if (A.k !== B.k) {
      var c = A.s1 + (B.fade == null ? 0.5 : B.fade) * D, fw = Math.min(B.fw || 36, D);
      w2 = smooth((pp - c + fw / 2) / fw);
    }
    return {
      x: h00 * PA[0] + h10 * mA[0] + h01 * PB[0] + h11 * mB[0],
      y: h00 * PA[1] + h10 * mA[1] + h01 * PB[1] + h11 * mB[1] - (B.arc || 0) * Math.sin(Math.PI * t),
      r: rot(A, S, pp) + (rot(B, S, pp) - rot(A, S, pp) + (B.spin || 0)) * e,
      h: A.h + (B.h - A.h) * e, k: A.k, k2: B.k !== A.k ? B.k : null, w2: w2, o: o, hold: null
    };
  }
  function put(el, prop, v) { if (el['_' + prop] !== v) { el['_' + prop] = v; el.style[prop] = v; } }
  function slots(st) {
    var want = [[st.k, 1 - st.w2]];
    if (st.k2) want.push([st.k2, st.w2]);
    var ims = fly.ims, use = [null, null];
    want.forEach(function (w) { for (var j = 0; j < 2; j++) if (!use[j] && ims[j].dataset.k === w[0]) { use[j] = w; return; } w.miss = 1; });
    want.forEach(function (w) {
      if (!w.miss) return;
      for (var j = 0; j < 2; j++) if (!use[j]) { use[j] = w; setArt(ims[j], w[0]); return; }
    });
    for (var j = 0; j < 2; j++) {
      var u = use[j], op = u ? u[1] * st.o : 0;
      put(ims[j], 'opacity', op < 0.01 ? '0' : op.toFixed(3));
      if (u && op >= 0.01) put(ims[j], 'transform', scaleT(u[0], st.h));
    }
  }
  function fireRing() {
    if (!ring.animate) return;
    Array.prototype.forEach.call(ring.children, function (c, i) {
      c.animate([{ transform: 'scale(.2)', opacity: 0.9 }, { transform: 'scale(' + (1 + 0.35 * i) + ')', opacity: 0 }],
        { duration: 320, delay: 60 * i, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'backwards' });
    });
  }
  function agent(S, dt) {
    var busy = false, d = S - p;
    if (fresh || Math.abs(d) < 0.42 || Math.abs(d) > VH) { p = S; if (fresh || Math.abs(d) > VH) lastX = null; fresh = false; }
    else { p += d * (1 - Math.exp(-dt / 53)); busy = true; }
    var pPrev = cur.p == null ? p : cur.p, st = state(p, S);
    cur.p = p;
    // lean into the direction of travel, never more than 4 degrees
    var aim = st.hold || lastX === null ? 0 : clamp((st.x - lastX) / dt * 16 * 0.5, -4, 4);
    lastX = st.x;
    tilt += (aim - tilt) * (1 - Math.exp(-dt / 80));
    if (Math.abs(tilt - aim) < 0.05) tilt = aim; else busy = true;
    var deep = st.y > deepY;
    // a pose that waits sits on the page and scrolls with it; the moving layer hides in the same frame
    var wait = st.hold && st.hold.still && !st.k2 && tilt === 0;
    if (wait && still !== st.hold) {
      pin(at, st.k, st.h, st.hold.a(S, p), st.r);
      still = st.hold;
    }
    var ready = wait && (at.ims[0].complete && at.ims[0].naturalWidth > 0 || level < 1);
    if (wait && !ready) busy = true;
    if (!wait) still = null;
    on(at, !!ready);
    at.el.classList.toggle('on-deep', deep);
    var flyOn = !ready && st.o > 0.01;
    on(fly, flyOn);
    if (flyOn) {
      put(fly.el, 'transform', 'translate3d(' + st.x.toFixed(1) + 'px,' + (st.y - S).toFixed(1) + 'px,0) rotate(' + (st.r + tilt).toFixed(2) + 'deg)');
      slots(st);
      fly.el.classList.toggle('on-deep', deep);
    }
    cur.k = st.k; cur.k2 = st.k2; cur.wait = !!ready; cur.nm = st.hold ? st.hold.nm : '';
    // the ring: once per arrival, again only after the reader has gone back up
    if (armed && pPrev < tdS && p >= tdS) { armed = false; fireRing(); }
    if (p < tdS - 150) armed = true;
    return busy;
  }

  function frame(ts) {
    raf = 0;
    var dt = lastT ? Math.min(ts - lastT, 50) : 16;
    lastT = ts;
    if (dirty) measure();
    var y = window.scrollY || window.pageYOffset || 0, busy = false;
    // the path draws down to the reading line, eased so a flick does not jump it
    if (L) {
      var lt = lAt(y + 0.62 * VH), d = lt - Ls.x;
      if (Math.abs(d) < 0.42 || Math.abs(d) > VH) Ls.x = lt;
      else { Ls.x += d * (1 - Math.exp(-dt / 53)); busy = true; }
      var off = Math.max(0, L - Ls.x), reached = y + 0.62 * VH >= lut[0].y;
      if (Math.abs(off - lastOff) > 0.2) { lastOff = off; line.style.strokeDashoffset = off.toFixed(1); }
      dots.forEach(function (dt2) {
        var on = reached && Ls.x >= dt2.l - 1;
        if (on !== dt2.on) { dt2.on = on; dt2.el.classList.toggle('lit', on); }
      });
    }
    if (K.length && agent(y, dt)) busy = true;
    // the underline draws as the agent lands (or once well in view), and undraws when the reader goes back up
    if (live) {
      if (tdS < Infinity) { if (!drawn && p >= tdS) setDrawn(true); else if (drawn && p < tdS - 120) setDrawn(false); }
      else if (endY - y > VH + 30) { if (drawn) setDrawn(false); }
      else if (!drawn && endY - y < 0.8 * VH) setDrawn(true);
    }
    if (busy) raf = requestAnimationFrame(frame);
  }

  // the Ask panel calls this when it starts reading and when the answer is in
  function botReact(kind) {
    if (kind !== 'nod' || reduced.matches || !fly.nod.animate) return;
    [fly.nod, at.nod].forEach(function (n) {
      n.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(2deg)' }, { transform: 'rotate(0deg)' }], { duration: 420, easing: 'ease-in-out' });
    });
  }
  function setLive(v) {
    if (v !== live) {
      live = v;
      root.classList.toggle('bot-live', v);
      if (!v) {
        line.style.strokeDasharray = line.style.strokeDashoffset = '';
        dots.forEach(function (d) { d.el.classList.remove('lit'); d.on = undefined; });
        setDrawn(false);
      }
    }
    remeasure();
  }
  // the seat and chair first, then the fall, then the rest; if any fails the agent stays in its chair
  function decode(ks) {
    return Promise.all(ks.map(function (k) {
      var i = new Image(); i.src = src(k);
      return i.decode ? i.decode() : new Promise(function (ok, no) { i.onload = ok; i.onerror = no; });
    }));
  }
  setArt(chair, 'chair'); setArt(at.ims[0], 'seat');
  // the rest wait until the page is idle or the reader starts to scroll, whichever is first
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
  decode(['chair', 'seat']).then(function () { level = 1; remeasure(); return later(); })
    .then(function () { return decode(['fall']); })
    .then(function () { return decode(['flip', 'rec', 'land', 'stand']); })
    .then(function () { level = 2; remeasure(); }, function () {});

  if ('ResizeObserver' in window) new ResizeObserver(remeasure).observe(document.body);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);
  addEventListener('resize', remeasure);
  addEventListener('scroll', wake, { passive: true });
  setLive(IO && !reduced.matches);
  onChange(reduced, function () { setLive(IO && !reduced.matches); });

  window.hxAgent = {
    get stops() { return K.map(function (q) { return { nm: q.nm, s0: Math.round(q.s0), s1: q.s1 === Infinity ? null : Math.round(q.s1), k: q.k }; }); },
    get state() { return { p: p, pose: cur.k, next: cur.k2, waiting: cur.wait, hold: cur.nm }; }
  };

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
