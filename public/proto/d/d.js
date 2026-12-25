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
    $$('.sec-head, .pjs, .bio, .skills, .stop, .edu, .panel, .end-body .wrap > *').forEach(function (el) {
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
  var vids = IO ? new IntersectionObserver(function (es) {
    es.forEach(function (en) {
      var v = en.target;
      if (en.isIntersecting && !reduced.matches && v.closest('.pj.open')) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
      else v.pause();
    });
  }, { threshold: 0.35 }) : null;
  function buildClip(fig) {
    var c = CLIPS[fig.dataset.clip];
    if (!c || fig.firstChild) return;
    var el;
    if (c.video) {
      el = document.createElement('video');
      el.preload = 'none'; el.playsInline = true; el.setAttribute('playsinline', '');
      el.poster = M + c.poster; el.src = M + c.video;
      if (c.sound || reduced.matches) el.controls = true;
      if (!c.sound) { el.muted = true; el.loop = true; el.setAttribute('muted', ''); }
      el.setAttribute('aria-label', c.alt);
    } else {
      el = document.createElement('img');
      el.src = M + c.image; el.alt = c.alt; el.decoding = 'async';
    }
    el.width = c.w; el.height = c.h;
    fig.appendChild(el);
    if (c.h > c.w) fig.classList.add('tall');
    if (c.caption) { var cap = document.createElement('figcaption'); cap.textContent = c.caption; fig.appendChild(cap); }
    if (c.video && !c.sound && vids) vids.observe(el);
  }

  /* ── work: one open at a time, the page never jumps ── */
  var pjs = $$('.pj');
  function parts(pj) { return { row: $('.pj-row', pj), body: $('.pj-body', pj) }; }
  function closePj(pj, instant) {
    var p = parts(pj), b = p.body;
    pj.classList.remove('open');
    p.row.setAttribute('aria-expanded', 'false');
    $$('video', pj).forEach(function (v) { v.pause(); });
    if (instant || reduced.matches) {
      b.style.transition = 'none'; b.style.height = '0px'; void b.offsetHeight; b.style.transition = '';
      return;
    }
    b.style.height = b.scrollHeight + 'px'; void b.offsetHeight;
    b.style.height = '0px';
  }
  function openPj(pj) {
    var p = parts(pj), b = p.body;
    $$('.clip', pj).forEach(buildClip);
    pj.classList.add('open');
    p.row.setAttribute('aria-expanded', 'true');
    if (reduced.matches) { b.style.height = 'auto'; return; }
    b.style.height = b.scrollHeight + 'px';
    b.addEventListener('transitionend', function te(e) {
      if (e.target !== b || e.propertyName !== 'height') return;
      b.removeEventListener('transitionend', te);
      if (pj.classList.contains('open')) b.style.height = 'auto';
    });
  }
  pjs.forEach(function (pj) {
    var row = parts(pj).row;
    row.addEventListener('click', function () {
      if (pj.classList.contains('open')) { closePj(pj); return; }
      var before = row.getBoundingClientRect().top;
      pjs.forEach(function (o) {
        if (o === pj || !o.classList.contains('open')) return;
        // an open project above the tapped one closes at once, then the page is put back where it was
        closePj(o, !!(o.compareDocumentPosition(pj) & Node.DOCUMENT_POSITION_FOLLOWING));
      });
      var shift = row.getBoundingClientRect().top - before;
      if (shift) window.scrollBy(0, shift);
      openPj(pj);
    });
  });

  /* ── about: skills open on wide screens ── */
  var skills = $('.skills');
  function skillsMode() { skills.classList.toggle('wide', !narrow.matches); if (!narrow.matches) skills.open = true; }
  skillsMode();
  onChange(narrow, skillsMode);

  /* ── experience: one line through the dots ── */
  var path = $('.path'), svg = $('.path-line', path), line = $('path', svg);
  function drawPath() {
    var box = path.getBoundingClientRect();
    var pts = $$('.dot', path).map(function (d) {
      var r = d.getBoundingClientRect();
      return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top];
    });
    var W = Math.ceil(box.width), H = Math.ceil(box.height);
    svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var f = function (n) { return n.toFixed(1); };
    var d = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]);
    for (var i = 1; i < pts.length; i++) {
      var p = pts[i - 1], q = pts[i], h = (q[1] - p[1]) / 2;
      d += 'C' + f(p[0]) + ' ' + f(p[1] + h) + ' ' + f(q[0]) + ' ' + f(q[1] - h) + ' ' + f(q[0]) + ' ' + f(q[1]);
    }
    line.setAttribute('d', d);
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
  function render(item) {
    trace.innerHTML = '';
    item.trace.forEach(function (t) { var li = document.createElement('li'); li.textContent = t; trace.appendChild(li); });
    say.innerHTML = item.a;
  }
  function press(btn) { QA.forEach(function (it) { if (it.btn) it.btn.setAttribute('aria-pressed', it.btn === btn ? 'true' : 'false'); }); }
  function chip(item) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'chip'; b.textContent = item.q; b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', function () { press(b); render(item); });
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
    if (it && !it.btn) showMore(false);
    press(it ? it.btn : null);
    render(it || FALLBACK);
  });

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
  QA[0].btn.click();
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
