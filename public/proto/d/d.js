(() => {
  'use strict';

  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 820px), (max-aspect-ratio: 4/5), (max-height: 500px)');
  const coarse = matchMedia('(hover: none), (pointer: coarse)');

  /* ── theme ── */
  const themeBtn = document.querySelector('.theme');
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  function showTheme() {
    const dark = root.dataset.theme === 'dark';
    themeBtn.textContent = dark ? 'Light' : 'Dark';
    themeBtn.setAttribute('aria-label', dark ? 'Switch to the light theme' : 'Switch to the dark theme');
    themeMeta.content = dark ? '#101114' : '#f2f1ec';
  }
  themeBtn.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('hxri-theme', root.dataset.theme); } catch (e) {}
    showTheme();
  });
  showTheme();

  /* ── work: one project open at a time ── */
  const pjs = [...document.querySelectorAll('.pj')];
  let hoverTimer = 0;
  function openProject(i) {
    pjs.forEach((b, j) => {
      const on = j === i;
      b.setAttribute('aria-expanded', String(on));
      document.getElementById(b.getAttribute('aria-controls')).hidden = !on;
    });
  }
  pjs.forEach((b, i) => {
    b.addEventListener('click', () => {
      openProject(i);
      if (narrow.matches) b.scrollIntoView({ block: 'nearest' });
    });
    b.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || narrow.matches || b.getAttribute('aria-expanded') === 'true') return;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => openProject(i), 140);
    });
    b.addEventListener('pointerleave', () => clearTimeout(hoverTimer));
    b.addEventListener('focus', () => { if (!narrow.matches) openProject(i); });
    b.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      pjs[(i + (e.key === 'ArrowDown' ? 1 : -1) + pjs.length) % pjs.length].focus();
    });
  });

  /* ── ask ── */
  const QA = [
    { q: 'Why should we hire you?',
      steps: ['search projects for "baseline"', 'open switchboard results', 'open loopwise evals', 'compare each result with its baseline'],
      a: 'I ship agents that beat their baselines, and I show the file that proves it. My support agent solves 83.2% of unseen τ²-bench tasks against 70.0%. Of 953 numbers my CRM agent wrote, 0 lacked a source. My fine-tuned 2B model beats GPT-6 Luna at choosing support actions.' },
    { q: 'How would you fit a forward-deployed or AI engineer role?',
      steps: ['open experience', 'search about for "client"', 'open switchboard'],
      a: 'I’ve done the forward-deployed job: client integrations and loyalty microsites for retail brands. I ask what the client needs, because clients often ask for one thing and need another. Then I build the agent and put a number on it.' },
    { q: 'What’s the hardest bug you’ve fixed?',
      steps: ['open rootline build notes', 'read the multi-agent runs', 'compare timestamps before and after'],
      a: 'Rootline’s first multi-agent version got 0 of 6 incidents right, where one agent got 3. The agents reasoned well about bad evidence: my tools reported when an edit was noticed, not when it happened. I fixed the timestamps, and it now names the right root cause in 77.8% of runs.' },
    { q: 'What’s a decision you would defend?',
      steps: ['open knowing-when-to-look', 'open models/results/all.txt', 'compare the four models'],
      a: 'For CVE ranking I kept logistic regression. I tested it against sentence embeddings, gradient-boosted trees and a fine-tuned SecureBERT. At a 5% budget it caught 59.8% of attacks; embeddings, the best of the other three, caught 47.4%. The simplest model won, so it ranks every day’s new CVEs.' },
    { q: 'How do you evaluate an agent?',
      steps: ['search projects for "evaluation"', 'open switchboard results', 'compare with baseline', 'open the checks-removed row'],
      a: 'I use the official split, hold back a dev set and write my targets before the test. The test runs once on a tagged commit, against a single agent with the same model and tools. Removing my code checks dropped Switchboard from 83.2% to 67%.' },
    { q: 'What did you fine-tune, and why?',
      steps: ['open switchboard training notes', 'read the 1,004 unseen chats', 'compare the trained 2B with GPT-6 Luna'],
      a: 'Qwen3.5-2B, with LoRA, for 20 minutes on one A100, on 4,000 real support chats. I wanted to know how small a model can do this job. On 1,004 unseen chats it picks the human agent’s action and details 83.3% of the time; GPT-6 Luna gets 72.0%. It runs on a MacBook in 1.3 GB.' },
    { q: 'What result surprised you?',
      steps: ['open switchboard results', 'compare telecom with retail and airline'],
      a: 'Switchboard’s code checks pay off where a task takes many steps: in telecom it solves 89.4% against 63.1% for a single agent. In retail and airline the instructions alone did as well, at less cost, so I keep the checks where they earn it.' },
    { q: 'How do you stop an agent from making things up?',
      steps: ['search projects for "source"', 'open loopwise checker', 'open agentproof results'],
      a: 'I check it in code. Loopwise traces every number to a tool result or the user’s words, and gives the agent one rewrite when one fails: 0 of 953 unsourced. AgentProof checks every quotation word for word. Rootline’s short evidence IDs ended invented citations.' },
    { q: 'Can your agents run in production?',
      steps: ['open conduit latency result', 'open kubernetes pod-deletion result', 'open loopwise send path'],
      a: 'Yes. Conduit, my Go gateway, adds 1.7 ms at p50 with 64 users, against 76.7 ms for my Python version. Switchboard lost 0 of 8,142 requests while Kubernetes pods were deleted under load. Loopwise locks each campaign, so a retried batch sends each message once.' },
    { q: 'How do you handle prompt injection and safety?',
      steps: ['open rootline attack results', 'compare before and after', 'open kist privacy result'],
      a: 'I put the guarantee in code. In Rootline, planted log text changed 9 of 45 answers; with my defence, 0 of 45. Kist’s model never hears about the loan until the caller proves identity, so 0 of 36 wrong-person calls leaked it.' },
  ];

  const askGrid = document.querySelector('.ask-grid');
  const qs = askGrid.querySelector('.qs');
  const answer = askGrid.querySelector('.answer');
  const trace = answer.querySelector('.trace');
  const say = answer.querySelector('.say');
  const sr = answer.querySelector('.sr');
  let current = 0;
  let run = 0;

  QA.forEach((item, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'q';
    b.innerHTML = '<span></span><svg class="i" aria-hidden="true"><use href="#ne"/></svg>';
    b.firstChild.textContent = item.q;
    b.addEventListener('click', () => ask(i, false));
    li.append(b);
    qs.append(li);
  });

  function placeAnswer() {
    if (narrow.matches) qs.children[current].append(answer);
    else askGrid.append(answer);
  }

  function ask(i, instant) {
    const mine = ++run;
    current = i;
    const row = qs.children[i];
    const y0 = narrow.matches && !instant ? row.getBoundingClientRect().top : null;
    [...qs.children].forEach((li, j) => li.firstChild.setAttribute('aria-pressed', String(j === i)));
    placeAnswer();

    const { steps, a } = QA[i];
    trace.textContent = '';
    say.textContent = '';
    const done = document.createElement('span');
    const rest = document.createElement('span');
    done.className = 'done';
    rest.className = 'rest';
    rest.textContent = a;
    say.append(done, rest);
    const lines = steps.map((s) => {
      const li = document.createElement('li');
      li.textContent = s;
      trace.append(li);
      return li;
    });
    sr.textContent = a;
    if (y0 !== null) window.scrollBy({ top: row.getBoundingClientRect().top - y0, behavior: 'instant' });

    if (instant || still.matches) {
      lines.forEach((l) => l.classList.add('on'));
      done.textContent = a;
      rest.textContent = '';
      say.classList.remove('typing');
      return;
    }

    say.classList.add('typing');
    let k = 0;
    let t0 = 0;
    const type = () => {
      if (mine !== run) return;
      if (!t0) t0 = performance.now();
      const n = Math.min(a.length, Math.floor((performance.now() - t0) * 0.18));
      done.textContent = a.slice(0, n);
      rest.textContent = a.slice(n);
      if (n < a.length) requestAnimationFrame(type);
      else say.classList.remove('typing');
    };
    const step = () => {
      if (mine !== run) return;
      if (k < lines.length) {
        lines[k++].classList.add('on');
        setTimeout(step, 240);
      } else type();
    };
    setTimeout(step, 100);
  }
  ask(0, true);
  narrow.addEventListener('change', placeAnswer);

  /* ── copy the address ── */
  const copyBtn = document.querySelector('.copy');
  let copyTimer = 0;
  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(copyBtn.dataset.copy);
      copyBtn.textContent = 'Copied';
    } catch (e) {
      getSelection().selectAllChildren(document.querySelector('.mail'));
      copyBtn.textContent = /Mac|iPhone|iPad/.test(navigator.platform) ? 'Selected. Press ⌘C' : 'Selected. Press Ctrl+C';
    }
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => { copyBtn.textContent = 'Copy address'; }, 1800);
  });

  /* ── hero: eval output under the page, lit by the cursor ── */
  const LOG = [
    '== switchboard · tau2-bench · unseen test split ==',
    'agent            solved    note',
    'switchboard      83.2%     policy checks in code',
    'single agent     70.0%     same model, same tools',
    'telecom          89.4%     single agent 63.1%',
    'checks removed   83.2% -> 67%',
    'gateway p50      1.7 ms at 64 users (python 76.7 ms)',
    'pods deleted     0 of 8,142 requests failed',
    '',
    '# switchboard/src/switchboard/runtime.py',
    'if decision == "reply" and not (reply or "").strip():',
    '    raise NotDecidable("Write the reply the customer should get.")',
    '',
    '== loopwise · live eval ==',
    'runs passed      126 of 126',
    'numbers written  953',
    'unsourced        0         raw drafts: 11',
    'cost             $0.0019 per request',
    '',
    '== knowing when to look · day one, top 5% ==',
    'ranker           57.1%',
    'cvss             39.1%',
    'epss             25.7%',
    'auc              0.909     cvss 0.797',
    '',
    '== rootline · itbench ==',
    'root cause       77.8%     constant guess 41.7%',
    'injection        0 of 45 attacks worked',
    'live faults      4 of 4 named',
    '',
    '== kist · simulated calls ==',
    'handled          93%       prompt-only 73%',
    'wrong person     0 of 36 calls leaked the debt',
    '',
    '# kist/src/kist/rules.py',
    'if not facts.identity_confirmed:',
    '    if m := _DEBT.search(text) or _MONEY_SIGN.search(text):',
    '        return Verdict(False, "debt_before_identity", m.group())',
    '',
    '== agentproof · 64 frozen cases ==',
    'correct          50 of 64  local model alone 38 of 64',
    '',
    '== qwen3.5-2b · lora · 20 min on one a100 ==',
    'trained on       4,000 support chats',
    'unseen           1,004 chats, 3,608 actions',
    'right action     83.3%     gpt-6-luna 72.0%',
    'untrained        14.3%',
    'on a macbook     1.3 GB, 84.5%',
    '',
  ];

  /* ── one screen at a time ──
     CSS scroll snapping does this for touch and keys. A wheel or trackpad
     gets the same: a short pull moves one screen, then the page rests. */
  const screens = [document.querySelector('.hero'), ...document.querySelectorAll('.screen')];
  const view = window.visualViewport;
  const zoomed = () => !!view && view.scale > 1.01;
  let gliding = 0, cooling = false, way = 0, pull = 0, rise = 0, lastWheel = 0, lastSize = 0, lone = 0;

  // a zoomed-in reader pans freely
  const snap = () => { root.style.scrollSnapType = zoomed() ? 'none' : ''; };
  if (view) view.addEventListener('resize', snap);

  function glide(to) {
    const from = window.scrollY, dist = to - from;
    if (Math.abs(dist) < 1) return;
    way = Math.sign(dist);
    root.style.scrollSnapType = 'none';
    const dur = still.matches ? 0 : Math.min(900, 520 + Math.abs(dist) * 0.3);
    const t0 = performance.now();
    const step = (now) => {
      const p = dur ? Math.min(1, (now - t0) / dur) : 1;
      const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      window.scrollTo({ top: from + dist * e, behavior: 'instant' });
      if (p < 1) { gliding = requestAnimationFrame(step); return; }
      gliding = 0;
      cooling = true;
      snap();
    };
    gliding = requestAnimationFrame(step);
  }

  // a key, a link or a resize takes over from a glide in progress
  function halt() {
    if (!gliding) return;
    cancelAnimationFrame(gliding);
    gliding = 0;
    cooling = true;
    snap();
  }
  window.addEventListener('keydown', halt);
  window.addEventListener('resize', halt);
  window.addEventListener('click', halt, true);
  window.addEventListener('touchstart', halt, { passive: true });

  // where one step in this direction lands, or null when the screen in view still has more to show
  function target(down) {
    const vh = innerHeight, slack = vh * 0.06;
    let i = screens.length - 1;
    while (i > 0 && screens[i].getBoundingClientRect().top > vh / 2) i--;
    const box = screens[i].getBoundingClientRect();
    if (down ? box.bottom > vh + slack : box.top < -slack) return null;
    const next = screens[i + (down ? 1 : -1)];
    if (!next) return window.scrollY;
    const nb = next.getBoundingClientRect();
    return window.scrollY + (down || nb.height - vh <= slack ? nb.top : nb.bottom - vh);
  }

  window.addEventListener('wheel', (e) => {
    if (e.ctrlKey || e.metaKey || zoomed() || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const now = performance.now();
    const gap = now - lastWheel;
    const dy = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * innerHeight : e.deltaY;
    const size = Math.abs(dy);
    const down = dy > 0;
    // a mouse wheel sends single large steps; a trackpad sends a stream that fades out
    const notch = e.deltaMode !== 0 || (size >= 50 && gap > 60);
    rise = size > lastSize + 6 ? rise + 1 : 0;
    lastWheel = now;
    lastSize = size;
    clearTimeout(lone);
    if (gliding) { e.preventDefault(); return; }
    // the tail of a trackpad swipe keeps arriving after the page has landed
    if (cooling) {
      if (gap <= 140 && !notch && rise < 2 && Math.sign(dy) === way) { e.preventDefault(); return; }
      cooling = false;
      pull = 0;
    }
    const to = target(down);
    // inside a screen taller than the window, scroll as usual until its edge
    if (to === null) { pull = 0; return; }
    e.preventDefault();
    if (gap > 220 || Math.sign(pull) !== Math.sign(dy)) pull = 0;
    pull += dy;
    if (Math.abs(pull) >= 36) { pull = 0; glide(to); return; }
    // one small step with nothing after it is a slow mouse wheel: it still moves a screen
    if (gap > 220 && size >= 3) lone = setTimeout(() => { pull = 0; const t = target(down); if (t !== null) glide(t); }, 90);
  }, { passive: false });

  const hero = document.querySelector('.hero');
  const canvas = hero.querySelector('.logs');
  const veil = hero.querySelector('.veil');
  const ctx = canvas.getContext('2d');
  const vctx = veil.getContext('2d');

  const FONT = 12, LINE = 18, PANE = 68, GAP = 6;
  const REST = 0.032, PEAK = 0.5;
  // ny: where the island sits on narrow screens
  const ISLANDS = [
    { x: .76, y: .17, ax: .07, ay: .025, vx: .13, vy: .10, b: .21, p: 0.0 },
    { x: .88, y: .66, ax: .05, ay: .08, vx: .09, vy: .12, b: .17, p: 1.9 },
    { x: .30, y: .86, ax: .09, ay: .03, vx: .11, vy: .08, b: .26, p: 3.7 },
    { x: .60, y: .74, ny: .90, ax: .06, ay: .03, vx: .08, vy: .14, b: .15, p: 5.2 },
  ];

  let W = 0, H = 0, cw = 7.2, cols = 0, rows = 0;
  let image = null, light = null, isle = null, damp = null, hush = null;
  let ready = false, visible = true, raf = 0, last = 0;
  const pointer = { x: 0, y: 0, in: false, heat: 0 };
  const trail = [];

  function cells(el, hb, pad) {
    const b = el.getBoundingClientRect();
    return {
      c0: Math.floor((b.left - hb.left) / cw) - pad, c1: Math.ceil((b.right - hb.left) / cw) + pad,
      r0: Math.floor((b.top - hb.top) / LINE) - pad, r1: Math.ceil((b.bottom - hb.top) / LINE) + pad,
    };
  }

  function build() {
    W = hero.clientWidth;
    H = hero.clientHeight;
    if (!W || !H) return;
    const css = getComputedStyle(root);
    const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(8.3e6 / (W * H))));

    // the text is drawn once, at full sharpness
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = `${FONT}px "Geist Mono", ui-monospace, Menlo, monospace`;
    ctx.textBaseline = 'top';
    cw = ctx.measureText('0000000000').width / 10;
    cols = Math.ceil(W / cw);
    rows = Math.ceil(H / LINE);
    ctx.fillStyle = css.getPropertyValue('--text').trim() || '#14151a';
    const panes = Math.max(1, Math.ceil(cols / (PANE + GAP)));
    for (let p = 0; p < panes; p++) {
      const from = (p * 19) % LOG.length;
      for (let r = 0; r < rows; r++) {
        const line = LOG[(from + r) % LOG.length];
        if (line) ctx.fillText(line.slice(0, PANE), p * (PANE + GAP) * cw, r * LINE + 3);
      }
    }

    // a sheet of paper over it, one pixel per character cell; the light thins it
    veil.width = cols;
    veil.height = rows;
    veil.style.width = cols * cw + 'px';
    veil.style.height = rows * LINE + 'px';
    image = vctx.createImageData(cols, rows);
    const hex = (css.getPropertyValue('--paper').trim() || '#f2f1ec').slice(1);
    const rgb = [0, 2, 4].map((k) => parseInt(hex.slice(k, k + 2), 16));
    for (let i = 0; i < cols * rows; i++) image.data.set(rgb, i * 4);
    light = new Float32Array(cols * rows);
    isle = new Float32Array(cols * rows);

    // idle light stays low behind the headline; all light stays low behind the small text
    const hb = hero.getBoundingClientRect();
    const head = cells(hero.querySelector('h1'), hb, 0);
    const quiet = ['.intro', '.onward'].map((q) => cells(hero.querySelector(q), hb, 0));
    damp = new Float32Array(cols * rows);
    hush = new Float32Array(cols * rows);
    const outside = (z, c, r) => Math.max((z.c0 - c) / 3, (c - z.c1) / 3, (z.r0 - r) / 2, (r - z.r1) / 2, 0);
    for (let r = 0, i = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++, i++) {
        damp[i] = .3 + .7 * Math.min(1, outside(head, c, r));
        hush[i] = .12 + .88 * Math.min(1, ...quiet.map((z) => outside(z, c, r)));
      }
    }
    ready = true;
    draw(performance.now());
  }

  function blob(into, x, y, sx, sy, w) {
    const c0 = Math.max(0, Math.floor(x - sx * 3)), c1 = Math.min(cols - 1, Math.ceil(x + sx * 3));
    const r0 = Math.max(0, Math.floor(y - sy * 3)), r1 = Math.min(rows - 1, Math.ceil(y + sy * 3));
    for (let r = r0; r <= r1; r++) {
      const dy = (r + .5 - y) / sy;
      for (let c = c0; c <= c1; c++) {
        const dx = (c + .5 - x) / sx;
        into[r * cols + c] += w * Math.exp(-.5 * (dx * dx + dy * dy));
      }
    }
  }

  function draw(t) {
    const calm = still.matches;
    const s = calm ? 7 : t / 1000;
    light.fill(0);
    isle.fill(0);

    const gain = coarse.matches ? .17 : .11;
    for (const o of ISLANDS) {
      const oy = narrow.matches && o.ny ? o.ny : o.y;
      const x = (o.x + Math.sin(s * o.vx + o.p) * o.ax) * cols;
      const y = (oy + Math.cos(s * o.vy + o.p * 1.7) * o.ay) * rows;
      blob(isle, x, y, 120 / cw, 66 / LINE, gain * (.55 + .45 * Math.sin(s * o.b + o.p * 3)));
    }

    if (calm) pointer.heat = pointer.in ? 1 : 0;
    else pointer.heat += ((pointer.in ? 1 : 0) - pointer.heat) * .14;
    if (pointer.heat > .01) blob(light, pointer.x / cw, pointer.y / LINE, 92 / cw, 52 / LINE, .42 * pointer.heat);
    for (let i = trail.length - 1; i >= 0; i--) {
      const age = (t - trail[i].t) / 620;
      if (age >= 1) { trail.splice(i, 1); continue; }
      blob(light, trail[i].x / cw, trail[i].y / LINE, 40 / cw, 26 / LINE, .2 * (1 - age) * (1 - age));
    }

    const d = image.data;
    for (let i = 0, n = cols * rows; i < n; i++) {
      d[i * 4 + 3] = (1 - Math.min(PEAK, REST + (light[i] + isle[i] * damp[i]) * hush[i])) * 255;
    }
    vctx.putImageData(image, 0, 0);
  }

  function loop(t) {
    raf = 0;
    if (!ready || !visible || document.hidden || still.matches) return;
    if (t - last >= 32) { last = t; draw(t); }
    raf = requestAnimationFrame(loop);
  }
  function wake() { if (!raf) raf = requestAnimationFrame(loop); }

  hero.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const b = hero.getBoundingClientRect();
    const x = e.clientX - b.left, y = e.clientY - b.top;
    pointer.x = x; pointer.y = y; pointer.in = true;
    if (still.matches) { if (ready) draw(0); return; }
    const tip = trail[trail.length - 1];
    if (!tip || Math.hypot(x - tip.x, y - tip.y) >= 16) {
      trail.push({ x, y, t: performance.now() });
      if (trail.length > 10) trail.shift();
    }
  });
  hero.addEventListener('pointerleave', () => {
    pointer.in = false;
    if (still.matches && ready) draw(0);
  });

  let resizeTimer = 0;
  new ResizeObserver(() => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { build(); wake(); }, 120);
  }).observe(hero);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; wake(); }).observe(hero);
  new MutationObserver(() => { build(); wake(); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  document.addEventListener('visibilitychange', wake);
  still.addEventListener('change', () => { trail.length = 0; build(); wake(); });

  document.fonts.load(`${FONT}px "Geist Mono"`).then(() => { build(); wake(); }, () => { build(); wake(); });
})();
