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

  /* ── the experience line and the closing underline, drawn as the page scrolls ── */
  var live = false, dirty = true, raf = 0, lastT = 0;
  var VH = 0, Ls = { x: 0 }, lut = [], L = 0, dots = [], lastOff = -1, endY = 0;
  var drawn = false, uline = $('.uline');

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function remeasure() { dirty = true; wake(); }
  function wake() { if (live && !raf) { lastT = 0; raf = requestAnimationFrame(frame); } }
  function setDrawn(on) { drawn = on; uline.classList.toggle('drawn', on); }

  /* where the line is, in page coordinates (layout offsets, so fades in progress do not count) */
  function measure() {
    dirty = false;
    VH = innerHeight;
    endY = offsetIn(uline.parentNode, null)[1] + uline.parentNode.offsetHeight;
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
      line.style.strokeDasharray = L.toFixed(1) + ' ' + (L + 4).toFixed(1);
    }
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
    // the underline draws once it is well in view, and undraws when the reader goes back up
    if (endY - y > VH + 30) { if (drawn) setDrawn(false); }
    else if (!drawn && endY - y < 0.8 * VH) setDrawn(true);
    if (busy) raf = requestAnimationFrame(frame);
  }

  // the Ask panel calls this when it starts reading and when the answer is in
  function botReact(kind) { }
  function setLive(on) {
    if (on === live) return;
    live = on;
    root.classList.toggle('bot-live', on);
    if (on) { dirty = true; wake(); return; }
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    line.style.strokeDasharray = line.style.strokeDashoffset = '';
    dots.forEach(function (d) { d.el.classList.remove('lit'); d.on = undefined; });
    setDrawn(false);
  }

  if ('ResizeObserver' in window) new ResizeObserver(remeasure).observe(document.body);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);
  addEventListener('resize', remeasure);
  addEventListener('scroll', wake, { passive: true });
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
