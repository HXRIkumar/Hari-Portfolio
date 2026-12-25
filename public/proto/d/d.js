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
    $$('.sec-head > *, .pjs, .bio, .skills, .stop > :not(.dot), .edu, .panel > *, .end-body .wrap > *').forEach(function (el) {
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
  // the poster gives way first, so the story, result and links always fit
  function fitPanels() {
    pjs.forEach(function (pj) {
      var fig = $('.clip', pj), c = CLIPS[fig.dataset.clip], inn = $('.pj-in', pj), txt = $('.pj-text', pj), lk = $('.links', pj);
      if (!c) return;
      var cs = getComputedStyle(inn), gap = parseFloat(cs.rowGap) || 0;
      var W = inn.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      var H = inn.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      var side = c.h > c.w, mw, mh;
      inn.classList.toggle('side', side);
      if (side) { mw = Math.min(W * 0.45, H * c.w / c.h); mh = mw * c.h / c.w; }
      else {
        var room = H - txt.offsetHeight - lk.offsetHeight - parseFloat(getComputedStyle(lk).marginTop) - 2 * gap - (c.caption ? 32 : 0);
        mh = Math.max(0, Math.min(W * c.h / c.w, room)); mw = mh * c.w / c.h;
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

  /* ── the bot: one element that walks the lines as the page scrolls ── */
  var live = false, dirty = true, raf = 0, lastT = 0, idleTimer = 0;
  var B = 40, VH = 0, top0 = 0, segs = [], seg = null, shown = false, endSeg = null;
  var X = { x: 0, v: 0 }, Ls = { x: 0, v: 0 }, lut = [], L = 0, dots = [], lastOff = -1;
  var rx = 0, rf = 0, dist = 0, still = 9, hop = null, drop = null, leave = null;
  var drawn = false, thinking = false, ptr = null, glance = 0, eyeKey = '', legKey = '';
  var uline = $('.uline'), ground = $('.ground', runBox), game = { vis: false, half: false, handed: false };

  var bot = document.createElement('div');
  bot.className = 'bot gone';
  bot.setAttribute('aria-hidden', 'true');
  bot.innerHTML = '<div class="bot-in"><svg class="bot-fx" viewBox="0 0 32 32" focusable="false">' +
    '<rect class="bf" x="6" y="6" width="20" height="17"/>' +
    '<g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M10 6H6v17h4M22 6h4v17h-4"/>' +
    '<g class="be-look"><g class="be-think"><path class="be" d="M13 12.5v4M19 12.5v4" stroke-width="2.8"/></g></g>' +
    '<path class="legs" d="M11 23v5M21 23v5"/></g></svg></div>';
  document.body.appendChild(bot);
  var botIn = $('.bot-in', bot), fx = $('.bot-fx', bot), eyes = $('.be-look', bot), legs = $('.legs', bot);

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function remeasure() { dirty = true; wake(); }
  function wake() { if (live && !raf) { lastT = 0; raf = requestAnimationFrame(frame); } }
  function restart(c) { fx.classList.remove('pop', 'nod', 'land'); void fx.getBoundingClientRect(); fx.classList.add(c); }
  function setDrawn(on) { drawn = on; uline.classList.toggle('drawn', on); }
  // critically damped, in two half steps so a slow frame cannot overshoot
  function spring(s, to, dt, w) {
    for (var i = 0; i < 2; i++) { s.v += (w * w * (to - s.x) - 2 * w * s.v) * dt / 2; s.x += s.v * dt / 2; }
    if (Math.abs(to - s.x) < 0.25 && Math.abs(s.v) < 4) { s.x = to; s.v = 0; return false; }
    return true;
  }

  /* where every line is, in page coordinates (layout offsets, so fades in progress do not count) */
  function measure() {
    dirty = false;
    B = parseFloat(getComputedStyle(root).getPropertyValue('--bot')) || 40;
    VH = innerHeight;
    top0 = 56 + 0.91 * B;                       // a line higher than this would put the bot under the bar
    segs = []; endSeg = null;
    var dir = -1;
    $$('[data-rail]').forEach(function (el) {
      var o, sg = null, cl = el.classList;
      if (cl.contains('sec-head')) {
        // a rule across the column; the bot walks it one way, the next one back
        o = offsetIn(el, null); dir = -dir;
        sg = { k: 'rail', y: o[1], x0: o[0] - 0.19 * B, x1: o[0] + el.offsetWidth - 0.81 * B, dir: dir };
        sg.a = sg.y - 0.94 * VH;
      } else if (cl.contains('panel')) {
        o = offsetIn($('.on-panel', el), null);
        sg = { k: 'ask', x0: o[0], y: o[1] + 0.91 * B };
        sg.a = sg.y - 0.94 * VH;
      } else if (cl.contains('uline')) {
        o = offsetIn($('.on-line'), null);
        sg = endSeg = { k: 'end', x0: o[0], y: o[1] + 0.91 * B };
        sg.a = sg.y - 0.8 * VH;
      }
      if (!sg) return;                          // the ground belongs to the game's own bot
      sg.el = el; sg.b = sg.y - top0;
      segs.push(sg);
    });
    // the experience path: a table of points along it, found again by height
    lut = []; dots = []; lastOff = -1; L = 0;
    try { L = line.getTotalLength(); } catch (e) {}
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
      segs.push({ k: 'path', el: path, y: lut[0].y, a: lut[0].y - 0.62 * VH, b: lut[n].y - top0 });
      line.style.strokeDasharray = L.toFixed(1) + ' ' + (L + 4).toFixed(1);
    }
    // neighbours that are both in view hand over halfway; the path takes over as soon as it starts
    segs.sort(function (p, q) { return p.y - q.y; });
    segs.forEach(function (sg) { sg.a2 = sg.a; sg.b2 = sg.b; });
    for (var j = 0; j + 1 < segs.length; j++) {
      var p = segs[j], q = segs[j + 1];
      if (p.b2 > q.a2) { var m = q.k === 'path' ? q.a : (p.b2 + q.a2) / 2; p.b2 = m; q.a2 = m; }
    }
    var was = seg && seg.el;
    seg = was ? segs.filter(function (sg) { return sg.el === was; })[0] || null : null;
    if (!seg && shown) hide();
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
  function pick(y) {
    for (var i = 0; i < segs.length; i++) if (y >= segs[i].a2 && y < segs[i].b2) return segs[i];
    return null;
  }
  // where the bot should stand on a line for this scroll position
  function target(sg, y) {
    if (sg.k === 'rail') {
      var from = sg.a2, span = sg.b2 - from, p = span > 0 ? clamp((y - from) / span, 0, 1) : 1;
      if (sg.dir < 0) p = 1 - p;
      return { x: sg.x0 + (sg.x1 - sg.x0) * p, f: sg.y, tilt: 0 };
    }
    if (sg.k === 'path') { var pt = ptAt(Ls.x); return { x: pt.x - B / 2, f: pt.y, tilt: clamp(pt.sx * 16, -12, 12), sx: pt.sx }; }
    return { x: sg.x0, f: sg.y, tilt: 0 };
  }
  function gameHidden() {
    var st = runBox.dataset.state;
    return st === 'play' || st === 'pause' || st === 'over' || game.half || (game.handed && game.vis);
  }
  // the next line is close enough on screen to hop down to; otherwise it walks off and pops up there
  function isNear(sg, y) { return shown && seg && Math.abs(target(sg, y).f - rf) < 3.2 * B && rf - y > 0 && rf - y < VH; }
  function enter(sg, y) {
    var t = target(sg, y), near = isNear(sg, y);
    if (sg.k === 'path') { Ls.x = lAt(y + 0.62 * VH); Ls.v = 0; t = target(sg, y); }
    X.x = t.x; X.v = 0; hop = drop = null;
    bot.classList.toggle('deep', sg.k === 'end');
    bot.classList.toggle('on-path', sg.k === 'path');
    if (near) hop = { t: 0, x: rx, f: rf };
    else restart('pop');
    bot.classList.remove('gone');
    if (sg.k === 'end' && !drawn) drop = { h: -0.9 * B, v: 0, n: 0 };
    seg = sg; shown = true;
  }
  function hide() { shown = false; seg = null; hop = drop = leave = null; bot.classList.add('gone'); }

  function frame(ts) {
    raf = 0;
    var dt = lastT ? Math.min((ts - lastT) / 1000, 1 / 30) : 1 / 60;
    lastT = ts;
    if (dirty) measure();
    var y = window.scrollY || window.pageYOffset || 0, sg = pick(y), busy = false;

    // the path draws down to the reading line; the bot rides its tip
    if (L) {
      var lt = lAt(y + 0.62 * VH);
      if (sg && sg === seg && sg.k === 'path') {
        busy = spring(Ls, lt, dt, 14);
        // a fast flick must not leave the rider off screen
        var lo = lAt(y + top0), hi = lAt(y + VH - 0.2 * B);
        if (Ls.x < lo || Ls.x > hi) { Ls.x = clamp(Ls.x, lo, hi); Ls.v = 0; }
      } else if (!(shown && seg && seg.k === 'path')) { Ls.x = lt; Ls.v = 0; }   // walking off the path: it stays put
      var off = Math.max(0, L - Ls.x), reached = y + 0.62 * VH >= lut[0].y;
      if (Math.abs(off - lastOff) > 0.2) { lastOff = off; line.style.strokeDashoffset = off.toFixed(1); }
      dots.forEach(function (d) {
        var on = reached && Ls.x >= d.l - 1;
        if (on !== d.on) { d.on = on; d.el.classList.toggle('lit', on); }
      });
    }

    // at the footer the game's own bot takes over: this one walks off
    var want = !!sg && !(sg.k === 'end' && gameHidden());
    // a line that leaves: the bot walks off it and fades, riding the line so text never slides under it
    if (want) {
      if (leave && sg === seg) { leave = null; bot.classList.remove('gone'); restart('pop'); }
      else if (!leave && shown && seg && sg !== seg && !isNear(sg, y)) leave = { t: 0 };
      if (!leave && (!shown || sg !== seg)) enter(sg, y);
    } else if (shown && !leave) {
      if (seg) leave = { t: 0 };
      else hide();
    }

    if (shown && seg) {
      var cur = seg, t = target(cur, y), x = t.x, f = t.f, lift = 0;
      if (cur.k === 'rail') { if (spring(X, t.x, dt, 16)) busy = true; x = X.x; }
      if (hop) {                                   // a small hop down to the next line
        hop.t = Math.min(1, hop.t + dt / 0.36);
        var k = hop.t, sm = k * k * (3 - 2 * k);
        x = hop.x + (x - hop.x) * sm; f = hop.f + (f - hop.f) * k; lift = -Math.sin(Math.PI * k) * 0.6 * B;
        if (k >= 1) { hop = null; restart('land'); }
        busy = true;
      }
      if (drop) {                                  // drops onto the underline; landing draws it
        drop.v += 40 * B * dt; drop.h += drop.v * dt;
        if (drop.h >= 0) {
          drop.h = 0; drop.n++;
          if (drop.n === 1) { setDrawn(true); restart('land'); drop.v *= -0.22; } else drop = null;
        }
        if (drop) { lift += drop.h; busy = true; }
      }
      if (leave) {
        leave.t = Math.min(1, leave.t + dt / 0.5);
        x += (cur.k === 'path' ? 0 : cur.dir < 0 ? -1.3 : 1.3) * B * leave.t * leave.t;
        if (leave.t > 0.3 || f - 0.91 * B - y < 60) bot.classList.add('gone');   // at the top it is gone before the bar
        if (leave.t >= 1) { leave = null; shown = false; seg = null; }
        busy = true;
      }
      var dx = x - rx, moved = Math.abs(dx) + Math.abs(f - rf);
      if (moved < 3 * B) dist += moved;            // a jump to another line is not a walk
      rx = x; rf = f;
      still = moved > 0.05 ? 0 : still + 1;
      if (still < 4) busy = true;

      var u = B / 32, ph = dist / (1.1 * B), air = !!hop || !!(drop && drop.h < -1), walk = still < 4 && !air;
      var bob = walk ? -Math.abs(Math.sin(ph * Math.PI)) * 0.8 * u : 0;
      bot.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + (f + lift - 0.91 * B - y).toFixed(1) + 'px,0)';
      botIn.style.transform = 'translateY(' + bob.toFixed(2) + 'px) rotate(' + t.tilt.toFixed(2) + 'deg)';
      var a = walk ? Math.sin(ph * Math.PI * 2) : 0;
      var lk = air ? 'M11 23l-1.4 3.6M21 23l1.4 3.6' :
        'M11 23L' + (11 + 2.6 * a).toFixed(1) + ' ' + (28 - 1.8 * Math.max(0, a)).toFixed(1) +
        'M21 23L' + (21 - 2.6 * a).toFixed(1) + ' ' + (28 - 1.8 * Math.max(0, -a)).toFixed(1);
      if (lk !== legKey) { legKey = lk; legs.setAttribute('d', lk); }

      // eyes: where it walks, else at the pointer, else an idle glance
      var lx = 0, ly = 0;
      if (thinking) lx = 0;
      else if (walk && cur.k === 'path') { lx = clamp(t.sx * 2, -1.3, 1.3); ly = 0.8; }
      else if (walk && Math.abs(dx) > 0.05) lx = dx > 0 ? 1.3 : -1.3;
      else if (ptr) {
        lx = clamp((ptr.x - x - B / 2) / 260, -1, 1) * 1.4;
        ly = clamp((ptr.y - (f - 0.5 * B - y)) / 260, -1, 1) * 0.9;
      } else lx = glance;
      var ek = lx.toFixed(2) + ' ' + ly.toFixed(2);
      if (ek !== eyeKey) { eyeKey = ek; eyes.setAttribute('transform', 'translate(' + ek + ')'); }
    }

    // the underline: drawn when the bot lands on it, at once when the bot is not there to land
    if (endSeg) {
      if (endSeg.y - y > VH + 30) { if (drawn) setDrawn(false); }
      else if (!drawn && y >= endSeg.a2 && !(shown && seg === endSeg && drop)) setDrawn(true);
    }
    if (busy) raf = requestAnimationFrame(frame);
  }

  // idle life: a blink or a glance now and then
  function idle() {
    clearTimeout(idleTimer);
    if (!live) return;
    idleTimer = setTimeout(function () {
      if (shown && !thinking && !document.hidden) {
        if (Math.random() < 0.55) { bot.classList.add('blink'); setTimeout(function () { bot.classList.remove('blink'); }, 140); }
        else { glance = Math.random() < 0.5 ? -1.4 : 1.4; wake(); setTimeout(function () { glance = 0; wake(); }, 900); }
      }
      idle();
    }, 2200 + Math.random() * 2600);
  }
  // the Ask panel: eyes move while it reads, a nod when the answer is in
  function botReact(kind) {
    if (!live) return;
    thinking = kind === 'think';
    bot.classList.toggle('think', thinking);
    if (kind === 'nod') restart('nod');
    wake();
  }
  function setLive(on) {
    if (on === live) return;
    live = on;
    root.classList.toggle('bot-live', on);
    if (on) { dirty = true; shown = false; seg = null; bot.classList.add('gone'); idle(); wake(); return; }
    if (raf) cancelAnimationFrame(raf);
    raf = 0; clearTimeout(idleTimer); hop = drop = leave = null; thinking = false;
    line.style.strokeDasharray = line.style.strokeDashoffset = '';
    dots.forEach(function (d) { d.el.classList.remove('lit'); d.on = undefined; });
    setDrawn(false); bot.classList.remove('think');
  }

  if (IO) new IntersectionObserver(function (es) {
    var e = es[es.length - 1];
    game.vis = e.isIntersecting; game.half = e.isIntersecting && e.intersectionRatio >= 0.5;
    if (game.half) game.handed = true;
    wake();
  }, { threshold: [0, 0.5] }).observe(ground);
  if ('MutationObserver' in window) new MutationObserver(wake).observe(runBox, { attributes: true, attributeFilter: ['data-state'] });
  if ('ResizeObserver' in window) new ResizeObserver(remeasure).observe(document.body);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);
  addEventListener('resize', remeasure);
  addEventListener('scroll', wake, { passive: true });
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
    addEventListener('pointermove', function (e) { ptr = { x: e.clientX, y: e.clientY }; if (shown) wake(); }, { passive: true });
    root.addEventListener('mouseleave', function () { ptr = null; wake(); });
  }
  // a tap or click on the bot makes it hop
  addEventListener('pointerdown', function (e) {
    if (!live || !shown || hop || drop || leave) return;
    var top = rf - 0.91 * B - (window.scrollY || 0);
    if (e.clientX < rx - 8 || e.clientX > rx + B + 8 || e.clientY < top - 8 || e.clientY > top + B + 8) return;
    hop = { t: 0, x: rx, f: rf }; wake();
  }, { passive: true });
  setLive(IO && !reduced.matches);
  onChange(reduced, function () { setLive(IO && !reduced.matches); });

  /* ── copy the email ── */
  var copy = $('.copy');
  copy.addEventListener('click', function () {
    var v = copy.dataset.copy;
    function done(ok) {
      copy.textContent = ok ? 'Copied' : 'Select it';
      clearTimeout(copy.t);
      copy.t = setTimeout(function () { copy.textContent = 'Copy'; }, 2200);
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
