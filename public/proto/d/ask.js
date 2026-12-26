/* Ask: sends one question to /api/ask on this site and shows what came back, line by line.
   The page opens with a prepared example. Nothing is sent until the reader asks. Loaded by d.js when the section is near. */
(function () {
  'use strict';
  var $ = function (s, e) { return (e || document).querySelector(s); };
  var form = $('.askf'), input = $('#ask-q'), send = $('button', form), chips = $('.chips'), note = $('#ask-note'), said = $('.ask-said');
  var out = $('.out'), kind = $('.kind', out), asked = $('.asked', out), say = $('.say', out);
  if (!form || form.dataset.ready) return;
  form.dataset.ready = '1';
  if (matchMedia('(max-width:440px)').matches) input.placeholder = input.dataset.short;      // the full prompt clips on phones

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }

  /* ── the prepared answers: used only when the site cannot be reached, and labelled as such ── */
  var QA = Array.prototype.map.call(document.querySelectorAll('.qa > div'), function (it) {
    return { q: $('dt', it).textContent.trim(), a: $('dd', it), keys: it.dataset.keys.split('|') };
  });
  function prepared(text) {
    var s = ' ' + text.toLowerCase().replace(/[^a-z0-9%\-\s]/g, ' ').replace(/\s+/g, ' ') + ' ', best = null, top = 0;
    QA.forEach(function (it) {
      var score = 0;
      it.keys.forEach(function (k) { if (s.indexOf(k) > -1) score += k.length; });
      if (score > top) { top = score; best = it; }
    });
    return best;
  }

  /* ── three questions to start with, and the rest on request ── */
  var more = $('.more-q', chips), extra = QA.slice(2).filter(function (it) { return !/production/.test(it.q); }).map(function (it) {
    var b = el('button', 'chip', it.q); b.type = 'button'; b.dataset.q = it.q.replace(/\bhe\b/, 'Hari'); b.hidden = true; return b;
  });
  extra.forEach(function (b) { chips.insertBefore(b, more); });
  more.addEventListener('click', function () {
    var open = more.getAttribute('aria-expanded') === 'true';
    extra.forEach(function (b) { b.hidden = open; });
    more.setAttribute('aria-expanded', String(!open)); more.textContent = open ? 'More questions' : 'Fewer questions';
  });
  chips.addEventListener('click', function (e) {
    var b = e.target.closest('[data-q]');
    if (b) ask(b.dataset.q);
  });

  /* ── what happens to a question, said before one is sent ── */
  var live = false;
  fetch('/api/ask').then(function (r) { return r.ok ? r.json() : Promise.reject(); }).then(function (s) {
    live = s.live === true;
    note.textContent = live
      ? 'Your question goes to OpenAI to write the answer. This site does not store it.'
      : 'Answers are looked up in my published results. No AI model is on.';
  }).catch(function () {});

  /* ── drawing an answer: text as text, and a source only if it leads somewhere on this page ── */
  function link(src, cls) {
    var target = src && document.getElementById(src.open), isCase = /^case-[a-z]+$/.test(src && src.open || '');
    if (!target || !(isCase || /^(work|about|experience|contact)$/.test(src.open))) return null;
    var a = el('a', cls + (isCase ? ' open-case' : ''), src.title);
    a.href = '#' + src.open;
    if (isCase) a.setAttribute('aria-haspopup', 'dialog');
    return a;
  }
  function draw(text, sources) {
    var by = {}, shown = {};
    (sources || []).forEach(function (s) { by[s.id] = s; });
    say.textContent = '';
    // while the text is still arriving, a marker that is not finished stays hidden
    text.replace(/\s*\[[a-z0-9-]*$/, '').split(/(\s*\[[a-z0-9-]{3,40}\])/).forEach(function (part) {
      var m = part.match(/^\s*\[([a-z0-9-]+)\]$/);
      if (!m) { say.appendChild(document.createTextNode(part)); return; }
      var a = by[m[1]] && !shown[m[1]] && link(by[m[1]], 'cite');
      if (a) { shown[m[1]] = true; say.appendChild(document.createTextNode(' ')); say.appendChild(a); }
    });
  }
  function secs(ms) { return ms < 1 ? '<1 ms' : ms < 1000 ? Math.round(ms) + ' ms' : (ms / 1000).toFixed(1) + ' s'; }
  function records(n) { return n + (n === 1 ? ' record' : ' records'); }
  function activity(tools, end) {
    var old = $('.act', out); if (old) old.remove();
    if (!tools.length && !end) return;
    var d = el('details', 'act'), list = el('ol', 'trace'), n = tools.reduce(function (a, t) { return a + t.found; }, 0), ms = tools.reduce(function (a, t) { return a + t.ms; }, 0);
    d.appendChild(el('summary', '', tools.length ? 'Looked up ' + records(n) + ' in ' + secs(ms) : 'Nothing was looked up'));
    tools.forEach(function (t) {
      var li = el('li'); li.appendChild(el('b', '', t.name));
      li.appendChild(document.createTextNode(' “' + t.input + '” · ' + records(t.found) + ' · ' + secs(t.ms)));
      var row = el('div');
      (t.sources || []).forEach(function (s) { var a = link(s, ''); if (a) row.appendChild(a); });
      if (row.firstChild) li.appendChild(row);
      list.appendChild(li);
    });
    if (end) list.appendChild(el('li', '', end.cached ? 'Saved from a few minutes ago; the lookups are from then' : 'First words after ' + secs(end.first) + ' · whole answer ' + secs(end.total)));
    d.appendChild(list); say.after(d);
  }
  function tail(node) { var o = $('.again', out); if (o) o.remove(); if (node) out.appendChild(node); }
  function retry(q) { var b = el('button', 'again', 'Try again'); b.type = 'button'; b.addEventListener('click', function () { ask(q); }); return b; }
  function contact() { var a = el('a', 'again', 'Contact Hari'); a.href = '#contact'; return a; }

  /* ── one question at a time. A new one replaces the old, and Stop ends it ── */
  var run = null;
  function busy(on) { out.setAttribute('aria-busy', String(on)); send.textContent = on ? 'Stop' : 'Ask'; }
  function fallback(q, why) {
    var it = prepared(q);
    kind.textContent = 'Prepared answer';
    if (it) { say.innerHTML = ''; Array.prototype.forEach.call(it.a.childNodes, function (n) { say.appendChild(n.cloneNode(true)); }); }
    else say.textContent = 'There is no prepared answer for that.';
    var old = $('.act', out); if (old) old.remove();
    out.appendChild(retry(q)); $('.again', out).before(el('p', 'kind why', why));
    said.textContent = why;
  }
  function ask(q) {
    q = q.trim().replace(/\s+/g, ' ');
    if (!q) { input.focus(); return; }
    if (run) run.abort();
    var my = run = new AbortController(), text = '', tools = [], sources = {}, done = null, mode = '', late = false;
    var timer = setTimeout(function () { late = true; my.abort(); }, 25000);
    var y = $('.why', out); if (y) y.remove();
    tail(null); activity([]); say.textContent = ''; say.classList.remove('show');
    asked.textContent = q; kind.textContent = 'Looking it up'; busy(true); said.textContent = 'Looking it up.';

    function on(ev) {
      if (ev.t === 'mode') mode = ev.mode;
      else if (ev.t === 'tool') { tools.push(ev); activity(tools); if (mode === 'live') kind.textContent = 'Writing the answer'; }
      else if (ev.t === 'text') { text += ev.d; draw(text); }
      else if (ev.t === 'replace') { text = ev.d; tools.why = ev.why; draw(text); }
      else if (ev.t === 'done') done = ev;
    }
    fetch('/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q: q }), signal: my.signal }).then(function (r) {
      if (r.status === 429) { var w = Math.ceil((+r.headers.get('Retry-After') || 60) / 60); throw { rate: 'That is a lot of questions at once. Try again in about ' + w + (w === 1 ? ' minute.' : ' minutes.') }; }
      if (!r.ok || !r.body || !/ndjson/.test(r.headers.get('Content-Type') || '')) throw {};
      var rd = r.body.getReader(), dec = new TextDecoder(), rest = '';
      return (function pump() {
        return rd.read().then(function (c) {
          if (my !== run) { rd.cancel(); return; }
          rest += c.value ? dec.decode(c.value, { stream: true }) : '';
          var L = rest.split('\n'); rest = L.pop();
          L.forEach(function (l) { if (l) on(JSON.parse(l)); });
          return c.done ? null : pump();
        });
      })();
    }).then(function () {
      if (my !== run) return;
      if (!done) throw {};
      done.sources.forEach(function (s) { sources[s.id] = s; });
      draw(text, done.sources); activity(tools, done);
      kind.textContent = done.cached ? 'Saved answer' : mode === 'live' && !tools.why ? 'Written by an OpenAI model from my published results' : 'Looked up in my published results';
      if (tools.why || done.note) { var p = el('p', 'kind why', done.note || 'Plain lookup shown, because ' + tools.why + '.'); (($('.act', out)) || say).after(p); }
      if (!done.sources.length) tail(contact());
      say.classList.add('show'); said.textContent = 'Answer ready. ' + say.textContent;
    }).catch(function (e) {
      if (my !== run) return;
      if (my.signal.aborted && !late) {                                          // the reader pressed Stop
        kind.textContent = 'Stopped'; if (!text) say.textContent = 'No answer yet.'; else draw(text);
        tail(retry(q)); said.textContent = 'Stopped.';
      } else if (e && e.rate) { kind.textContent = 'One moment'; say.textContent = e.rate; tail(retry(q)); said.textContent = e.rate; }
      else fallback(q, late ? 'The answer took too long, so this one was prepared earlier.' : navigator.onLine === false ? 'You are offline, so this one was prepared earlier.' : 'The lookup could not be reached, so this one was prepared earlier.');
    }).then(function () { clearTimeout(timer); if (my === run) { run = null; busy(false); } });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (run) { run.abort(); return; }
    if (input.value.trim() && matchMedia('(pointer: coarse)').matches) input.blur();       // a phone's keyboard would cover the answer
    ask(input.value);
  });
  if (form.dataset.go) ask(input.value);          // asked before this file arrived
})();
