// Eon V — shared script for every page.
// Everything here is an enhancement: with scripts off, all content is still on the page.

// NEWSLETTER: paste your Mailchimp (or other) form "action" address between the quotes.
// While it is empty, the sign-up form shows a short note instead of submitting.
const NEWSLETTER_ACTION = '';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const onActivate = (el, fn) => {
  el.addEventListener('click', fn);
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(e); }
  });
};

// ── Top menu: remember its height (sticky bars sit under it) and mark when the page has scrolled.
const nav = $('nav[aria-label="Main"]');
if (nav) {
  const setNavHeight = () => document.documentElement.style.setProperty('--nav-h', nav.offsetHeight + 'px');
  const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 8);
  setNavHeight();
  onScroll();
  window.addEventListener('resize', setNavHeight);
  window.addEventListener('scroll', onScroll, { passive: true });
}

// ── Fade sections in as they scroll into view.
const revealEls = $$('.reveal');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        observer.unobserve(e.target);
      }
    });
  }, { threshold: 0, rootMargin: '0px 0px -8% 0px' });
  revealEls.forEach((el) => observer.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add('visible'));
}
// Tell the page the script is alive. Without this flag the page drops its 'js' class after a few seconds,
// so nothing stays hidden if this file failed to load or stopped early.
window.eonvReady = true;

// ── Newsletter form.
$$('[data-newsletter]').forEach((form) => {
  if (NEWSLETTER_ACTION) {
    form.action = NEWSLETTER_ACTION;
    return;
  }
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const note = $('[data-newsletter-note]', form.parentElement);
    if (note) {
      note.hidden = false;
      note.textContent = 'Sign-up isn’t connected yet. Please check back soon.';
    }
  });
});

// ── Home: the five eons. Point at, focus or tap a step to read about it.
(() => {
  const figure = $('.hero-figure');
  const out = figure && $('.eon-detail', figure);
  if (!out) return;
  const svg = $('svg', figure);
  const steps = $$('.eon-step', svg);
  const cards = $$('.eon-card');
  const resting = out.textContent;
  let locked = null;
  const show = (step) => {
    steps.forEach((s) => s.classList.toggle('is-on', s === step));
    cards.forEach((c) => c.classList.toggle('is-on', Boolean(step) && Number(c.dataset.eon) === steps.indexOf(step)));
    svg.classList.toggle('is-exploring', Boolean(step));
    figure.classList.toggle('is-exploring', Boolean(step));
    out.textContent = '';
    if (!step) { out.textContent = resting; return; }
    const when = document.createElement('span');
    when.className = 'eon-when';
    when.textContent = step.dataset.when;
    const name = document.createElement('strong');
    name.textContent = step.dataset.name + '. ';
    out.append(when, name, step.dataset.text);
  };
  cards.forEach((card) => {
    const step = steps[Number(card.dataset.eon)];
    if (!step) return;
    card.addEventListener('mouseenter', () => show(step));
    card.addEventListener('mouseleave', () => show(locked));
    card.addEventListener('focus', () => show(step));
    card.addEventListener('blur', () => show(locked));
  });
  steps.forEach((step) => {
    step.addEventListener('mouseenter', () => show(step));
    step.addEventListener('mouseleave', () => show(locked));
    step.addEventListener('focus', () => show(step));
    step.addEventListener('blur', () => show(locked));
    onActivate(step, () => { locked = locked === step ? null : step; show(locked); });
  });
})();

// ── Home: point at a row in one game to see the same row in the other.
(() => {
  const cols = $$('.game-grid .game-col');
  if (cols.length !== 2) return;
  const rows = cols.map((c) => $$('.game-attr', c));
  const mark = (i, on) => rows.forEach((r) => r[i] && r[i].classList.toggle('is-hl', on));
  rows.forEach((r) => r.forEach((row, i) => {
    row.addEventListener('mouseenter', () => mark(i, true));
    row.addEventListener('mouseleave', () => mark(i, false));
  }));
})();

// ── Game B: the Living B cell. Each list row and each part of the drawing highlight each other.
(() => {
  const wrap = $('.cell-layout');
  if (!wrap) return;
  const figure = $('.cell-figure', wrap);
  const parts = $$('[data-part]', figure);
  const rows = $$('[data-el]', wrap);
  let locked = null;
  const set = (key) => {
    figure.classList.toggle('has-active', Boolean(key));
    parts.forEach((p) => p.classList.toggle('is-on', p.dataset.part === key));
    rows.forEach((r) => r.classList.toggle('is-on', r.dataset.el === key));
  };
  const bind = (el, key) => {
    el.addEventListener('mouseenter', () => set(key));
    el.addEventListener('mouseleave', () => set(locked));
    el.addEventListener('focus', () => set(key));
    el.addEventListener('blur', () => set(locked));
    onActivate(el, () => { locked = locked === key ? null : key; set(locked); });
  };
  parts.forEach((p) => bind(p, p.dataset.part));
  rows.forEach((r) => bind(r, r.dataset.el));
})();

// ── Game B: a step tracker that stays under the menu while you read the eight steps.
(() => {
  const list = $('.steps');
  const steps = list ? $$('.step', list) : [];
  if (!steps.length) return;

  // Which phase each step belongs to, read from the order of the page.
  let phase = 0;
  const phaseOf = [];
  [...list.children].forEach((el) => {
    if (el.classList.contains('phase-head')) phase += 1;
    if (el.classList.contains('step')) phaseOf.push(phase);
  });

  const bar = document.createElement('div');
  bar.className = 'progress';
  const dots = document.createElement('ol');
  dots.className = 'progress-dots';
  dots.setAttribute('aria-label', 'Jump to a step');
  const now = document.createElement('p');
  now.className = 'progress-now';
  const count = document.createElement('span');
  count.className = 'progress-count';
  const title = document.createElement('span');
  title.className = 'progress-title';
  now.append(count, title);

  const titles = steps.map((s) => ($('.step-body h3', s) || s).textContent.trim());
  const links = steps.map((s, i) => {
    s.id = s.id || 'step-' + (i + 1);
    const li = document.createElement('li');
    if (i > 0 && phaseOf[i] !== phaseOf[i - 1]) li.className = 'gap';
    const a = document.createElement('a');
    a.href = '#' + s.id;
    a.textContent = i + 1;
    a.setAttribute('aria-label', 'Step ' + (i + 1) + ': ' + titles[i]);
    li.append(a);
    dots.append(li);
    return a;
  });
  bar.append(dots, now);
  list.before(bar);

  const overview = $$('.path li', list.parentElement);
  let current = -1;
  let wasStarted = null;
  const update = () => {
    const line = (nav ? nav.offsetHeight : 0) + bar.offsetHeight + 120;
    let idx = 0;
    steps.forEach((s, i) => { if (s.getBoundingClientRect().top < line) idx = i; });
    const started = steps[0].getBoundingClientRect().top < window.innerHeight * 0.8;
    bar.classList.toggle('is-idle', !started);
    const box = list.getBoundingClientRect();
    list.style.setProperty('--rail', Math.max(0, Math.min(1, (line - box.top) / box.height)).toFixed(4));
    if (idx === current && started === wasStarted) return;
    current = idx;
    wasStarted = started;
    document.dispatchEvent(new CustomEvent('eonv:step', { detail: { index: idx, started } }));
    links.forEach((a, i) => {
      a.classList.toggle('is-done', i < idx);
      a.classList.toggle('is-current', i === idx);
      if (i === idx) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current');
    });
    count.textContent = 'Step ' + (idx + 1) + ' of ' + steps.length;
    title.textContent = titles[idx];
    overview.forEach((li, i) => li.classList.toggle('is-current', i === phaseOf[idx] - 1));
  };
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { update(); ticking = false; });
  }, { passive: true });
  window.addEventListener('resize', update);
  update();
})();

// ── Design criteria: show one table of shifts at a time, with tabs to switch.
(() => {
  const wrap = $('.criteria');
  const blocks = wrap ? $$('.criteria-block', wrap) : [];
  if (blocks.length < 2) return;

  const tabs = document.createElement('div');
  tabs.className = 'tabs';
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', 'Shifts by structure');
  const buttons = blocks.map((block) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.id = 'tab-' + block.id;
    b.setAttribute('aria-controls', block.id);
    b.textContent = $('h3', block).textContent.replace(/^Social structure — /, '');
    const n = document.createElement('span');
    n.className = 'tab-count';
    n.textContent = $$('tbody tr', block).length;
    b.append(n);
    block.setAttribute('role', 'tabpanel');
    block.setAttribute('aria-labelledby', b.id);
    tabs.append(b);
    return b;
  });
  const all = document.createElement('button');
  all.type = 'button';
  all.className = 'tabs-all';
  all.textContent = 'Show all four';
  all.setAttribute('aria-pressed', 'false');
  tabs.append(all);
  wrap.before(tabs);

  let showAll = false;
  let active = 0;
  const render = () => {
    blocks.forEach((block, i) => { block.hidden = !showAll && i !== active; });
    buttons.forEach((b, i) => {
      const on = !showAll && i === active;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on || (showAll && i === 0) ? 0 : -1;
    });
    all.setAttribute('aria-pressed', showAll ? 'true' : 'false');
    all.textContent = showAll ? 'Show one at a time' : 'Show all four';
    wrap.classList.toggle('is-all', showAll);
  };
  const select = (i) => { active = i; showAll = false; render(); };
  buttons.forEach((b, i) => {
    b.addEventListener('click', () => select(i));
    b.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const next = (i + (e.key === 'ArrowRight' ? 1 : buttons.length - 1)) % buttons.length;
      select(next);
      buttons[next].focus();
    });
  });
  all.addEventListener('click', () => { showAll = !showAll; render(); });

  // Links elsewhere on the page that point at a table open its tab first.
  const openFromHash = (hash) => {
    const i = blocks.findIndex((b) => '#' + b.id === hash);
    if (i >= 0 && !showAll) select(i);
    return i >= 0;
  };
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', () => {
    if (openFromHash(a.getAttribute('href'))) {
      requestAnimationFrame(() => tabs.scrollIntoView({ block: 'start' }));
    }
  }));
  window.addEventListener('hashchange', () => openFromHash(location.hash));
  render();
  openFromHash(location.hash);
})();

// ══════════════ MOTION ══════════════
// Entrance animations use the Web Animations API, so the finished drawing is always the resting state:
// if an animation never runs (reduced motion, a hidden tab, an old browser), nothing is missing.
const motionOK = !window.matchMedia('(prefers-reduced-motion: reduce)').matches && 'animate' in Element.prototype;

// Run fn once, the first time el is properly on screen.
const onView = (el, fn, threshold = 0.35) => {
  if (!el || !motionOK || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      if (document.visibilityState === 'visible') fn();
    });
  }, { threshold });
  io.observe(el);
};

// Draw solid lines in, one after another.
const drawIn = (shapes, { duration = 900, stagger = 90, delay = 0 } = {}) => {
  shapes.filter((s) => s.getTotalLength && !s.getAttribute('stroke-dasharray') && s.getAttribute('stroke') !== 'transparent').forEach((s, i) => {
    let len = 0;
    try { len = s.getTotalLength(); } catch (e) { return; }
    if (!len) return;
    s.animate(
      [{ strokeDasharray: len, strokeDashoffset: len }, { strokeDasharray: len, strokeDashoffset: 0 }],
      { duration, delay: delay + i * stagger, easing: 'cubic-bezier(0.6, 0, 0.2, 1)', fill: 'backwards' }
    );
  });
};

// Let dots settle into place (they start smaller, never invisible).
const settle = (dots, { stagger = 40, delay = 0 } = {}) => {
  dots.forEach((d, i) => d.animate(
    [{ transform: 'scale(0.45)' }, { transform: 'scale(1.12)', offset: 0.7 }, { transform: 'scale(1)' }],
    { duration: 520, delay: delay + i * stagger, easing: 'ease-out', fill: 'backwards' }
  ));
};

// ── Home: the staircase draws itself; the two games' curves draw when you reach them.
(() => {
  const stair = $('.hero-figure .stair-line');
  if (stair && motionOK && document.visibilityState === 'visible') drawIn([stair], { duration: 1300, delay: 150 });
  const grid = $('.game-grid');
  onView(grid, () => drawIn($$('.game-col svg path', grid), { duration: 1400, stagger: 250 }));
})();

// ── Game A: each diagram draws in; the fork draws left to right.
$$('.failure-card svg').forEach((svg) => onView(svg, () => {
  drawIn($$('line, path', svg), { duration: 700, stagger: 70 });
  settle($$('circle', svg), { stagger: 60 });
}, 0.5));
onView($('.fork'), () => drawIn($$('.fork svg .draw').filter((p) => p.getClientRects().length), { duration: 900, stagger: 550 }), 0.6);

// ── Game B: step icons assemble as each step arrives; the cell's web draws in.
$$('.step > svg').forEach((svg) => onView(svg, () => {
  drawIn($$('line, path', svg), { duration: 600, stagger: 35, delay: 120 });
  settle($$('circle', svg));
}, 0.6));
onView($('.cell-figure'), () => {
  const fig = $('.cell-figure');
  drawIn($$('[data-part="culture"] line:not(.hit)', fig), { duration: 700, stagger: 60 });
}, 0.4);

// ══════════════ ONE PICTURE FOR ALL EIGHT STEPS ══════════════
// The same 150 dots (one per person) rearrange themselves for each step:
// scattered → gathered → small groups → teams → crews → pop-up city → Proto B → Living B → many Living Bs.
// mountStage() draws it inside a <figure class="stage">; the home page and the Game B page each drive it their own way.
const mountStage = (figure, { heightFor } = {}) => {
  const N = 150;
  const CAPTIONS = [
    '150 people, scattered',
    'Origin Event: a network gathers',
    'Small groups, reshuffled every round',
    'Teams build toward the community’s criteria',
    'Crews of 3–7 live and work together',
    'Pop-up city: crews side by side, for 1–3 months',
    'Proto B: the commitment becomes permanent',
    'Living B: self-sustaining, able to replicate',
    'Game B world: Living Bs spread and connect',
  ];

  figure.setAttribute('role', 'img');
  figure.setAttribute('aria-label', 'An animated picture of the eight steps. The same 150 people start scattered, gather into a network, form small groups, teams and crews, share a pop-up city, commit to a Proto B, become a Living B, and then spread as many connected Living Bs.');
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const caption = document.createElement('figcaption');
  const capCount = document.createElement('span');
  capCount.className = 'stage-count';
  const capTitle = document.createElement('span');
  capTitle.className = 'stage-title';
  const capNote = document.createElement('span');
  capNote.className = 'stage-note';
  capNote.textContent = 'Each dot is one person. The same 150 appear in every step.';
  caption.append(capCount, capTitle, capNote);
  figure.append(canvas, caption);

  const ctx = canvas.getContext('2d');
  const tokens = getComputedStyle(document.documentElement);
  const tok = (name, fallback) => tokens.getPropertyValue(name).trim() || fallback;
  const INK = tok('--ink', '#1a1814'), GREEN = tok('--green', '#2f5a34'), GDEEP = tok('--green-deep', '#20402a');
  const GTINT = tok('--green-tint', '#dfe6d5'), PAPER = tok('--cream-dark', '#ede8df'), CREAM = tok('--cream', '#f5f1ea');
  const hex = (c) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const mix = (a, b, t) => { const A = hex(a), B = hex(b); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')'; };

  // ── Geometry. Everything is laid out in a 1 × 1 square and scaled to the canvas.
  const seeded = (seed) => () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const rand = seeded(5);
  const disc = (cx, cy, r, n, i) => { const a = i * 2.39996323, d = r * Math.sqrt((i + 0.5) / n); return [cx + Math.cos(a) * d, cy + Math.sin(a) * d]; };

  // 30 crews of 3 to 7 people (3+4+5+6+7 = 25, six times = 150).
  const crewOf = [], inCrew = [], crewSize = [];
  for (let k = 0, i = 0; k < 30; k++) { crewSize[k] = 3 + (k % 5); for (let j = 0; j < crewSize[k]; j++, i++) { crewOf[i] = k; inCrew[i] = j; } }
  const grid = (k) => [k % 6, Math.floor(k / 6)];
  const crewScattered = Array.from({ length: 30 }, (_, k) => { const [c, r] = grid(k); return [0.1 + c * 0.16 + (rand() - 0.5) * 0.06, 0.13 + r * 0.185 + (rand() - 0.5) * 0.06]; });
  const crewPacked = Array.from({ length: 30 }, (_, k) => { const [c, r] = grid(k); return [0.5 + (c - 2.5) * 0.118, 0.5 + (r - 2) * 0.108]; });
  const crewLiving = Array.from({ length: 30 }, (_, k) => {
    const inner = k < 10, a = inner ? (k * 36 - 90) : ((k - 10) * 18 - 81), r = inner ? 0.145 : 0.262;
    return [0.5 + Math.cos(a * Math.PI / 180) * r, 0.5 + Math.sin(a * Math.PI / 180) * r];
  });
  const crewRadius = (k) => 0.014 + crewSize[k] * 0.0034;
  const WORLD = [{ x: 0.27, y: 0.5, r: 0.2, n: 60 }, { x: 0.62, y: 0.23, r: 0.13, n: 30 }, { x: 0.64, y: 0.77, r: 0.13, n: 30 }, { x: 0.87, y: 0.47, r: 0.085, n: 18 }, { x: 0.9, y: 0.8, r: 0.07, n: 12 }];
  const WORLD_LINKS = [[0, 1], [0, 2], [1, 3], [2, 3], [2, 4]];
  const scatter = Array.from({ length: N }, () => [0.04 + rand() * 0.92, 0.04 + rand() * 0.92]);
  const slot = Array.from({ length: N }, (_, i) => i); // which seat each person has in the small groups

  const groupSeat = (s) => {
    const g = Math.floor(s / 5), m = s % 5, [c, r] = grid(g);
    const cx = 0.1 + c * 0.16, cy = 0.13 + r * 0.185;
    if (m === 0) return [cx, cy];
    const a = ((m - 1) * 90 + 45) * Math.PI / 180;
    return [cx + Math.cos(a) * 0.036, cy + Math.sin(a) * 0.036];
  };
  const crewSeat = (centres, i, tight) => {
    const k = crewOf[i], c = centres[k];
    return disc(c[0], c[1], crewRadius(k) * tight, crewSize[k], inCrew[i]);
  };
  const targetsFor = (s) => Array.from({ length: N }, (_, i) => {
    if (s === 0) return scatter[i];
    if (s === 1) return disc(0.5, 0.5, 0.4, N + 14, i + 14);
    if (s === 2) return groupSeat(slot[i]);
    if (s === 3) { const t = i % 6, a = (t * 60 - 90) * Math.PI / 180; return disc(0.5 + Math.cos(a) * 0.36, 0.5 + Math.sin(a) * 0.36, 0.075, 25, Math.floor(i / 6)); }
    if (s === 4) return crewSeat(crewScattered, i, 1);
    if (s === 5 || s === 6) return crewSeat(crewPacked, i, 0.86);
    if (s === 7) return crewSeat(crewLiving, i, 0.82);
    let first = 0;
    for (const w of WORLD) { if (i < first + w.n) return disc(w.x, w.y, w.r * 0.74, w.n, i - first); first += w.n; }
    return scatter[i];
  });

  // ── State.
  let stage = -1, targets = targetsFor(0), w = 0, h = 0, S = 0, ox = 0, oy = 0;
  const people = scatter.map((p) => ({ x: p[0], y: p[1], phase: rand() * 6.283, ease: 0.05 + rand() * 0.05 }));
  const crewCentre = crewScattered.map((c) => [c[0], c[1]]);
  const fade = new Array(9).fill(0);           // how visible each step's extra drawing is
  const edge = { w: 0.84, h: 0.64, rad: 0.05, a: 0, dash: 1, green: 0, fill: 0 }; // the boundary: city → Proto B → Living B
  let alive = 0;                                // dots turn green once the community is living
  let lastShuffle = 0, running = false, frameId = 0, onScreen = false;

  const edgeTarget = () => {
    if (stage === 5) return { w: 0.84, h: 0.64, rad: 0.05, a: 1, dash: 1, green: 0, fill: 0 };
    if (stage === 6) return { w: 0.84, h: 0.64, rad: 0.05, a: 1, dash: 0, green: 0, fill: 1 };
    if (stage === 7) return { w: 0.74, h: 0.74, rad: 0.37, a: 1, dash: 1, green: 1, fill: 1 };
    return { w: stage === 8 ? 0.74 : 0.84, h: stage === 8 ? 0.74 : 0.64, rad: stage === 8 ? 0.37 : 0.05, a: 0, dash: edge.dash, green: stage === 8 ? 1 : 0, fill: edge.fill };
  };
  const centresFor = () => (stage >= 7 ? crewLiving : stage >= 5 ? crewPacked : crewScattered);

  const X = (u) => ox + u * S, Y = (u) => oy + u * S;
  const roundRect = (cx, cy, rw, rh, r) => {
    const x = X(cx - rw / 2), y = Y(cy - rh / 2), ww = rw * S, hh = rh * S, rr = Math.min(r * S, ww / 2, hh / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y); ctx.arcTo(x + ww, y, x + ww, y + hh, rr); ctx.arcTo(x + ww, y + hh, x, y + hh, rr);
    ctx.arcTo(x, y + hh, x, y, rr); ctx.arcTo(x, y, x + ww, y, rr); ctx.closePath();
  };
  const circle = (cx, cy, r) => { ctx.beginPath(); ctx.arc(X(cx), Y(cy), r * S, 0, Math.PI * 2); };
  const arrowHead = (x, y, angle, size) => {
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x - Math.cos(angle - 0.42) * size, y - Math.sin(angle - 0.42) * size);
    ctx.lineTo(x - Math.cos(angle + 0.42) * size, y - Math.sin(angle + 0.42) * size);
    ctx.closePath(); ctx.fill();
  };

  const step = (now, instant) => {
    const k = instant ? 1 : 0.085;
    people.forEach((p, i) => { const t = targets[i], e = instant ? 1 : p.ease; p.x += (t[0] - p.x) * e; p.y += (t[1] - p.y) * e; });
    const cs = centresFor();
    crewCentre.forEach((c, i) => { c[0] += (cs[i][0] - c[0]) * (instant ? 1 : 0.07); c[1] += (cs[i][1] - c[1]) * (instant ? 1 : 0.07); });
    for (let s = 0; s < 9; s++) {
      const want = s === stage ? 1 : (s === 4 && stage === 5 ? 0.5 : 0);
      fade[s] += (want - fade[s]) * (instant ? 1 : (want > fade[s] ? 0.04 : 0.16)); // extras fade in after the dots arrive
    }
    const et = edgeTarget();
    for (const key in et) edge[key] += (et[key] - edge[key]) * k;
    alive += ((stage >= 7 ? 1 : 0) - alive) * k;
    if (stage === 2 && !instant && now - lastShuffle > 2400) { // a new round: some people change groups
      lastShuffle = now;
      const movers = [];
      while (movers.length < 44) { const i = Math.floor(Math.random() * N); if (!movers.includes(i)) movers.push(i); }
      const firstSeat = slot[movers[0]];
      for (let m = 0; m < movers.length - 1; m++) slot[movers[m]] = slot[movers[m + 1]];
      slot[movers[movers.length - 1]] = firstSeat;
      targets = targetsFor(2);
    }
  };

  const draw = (now) => {
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = 'round';

    // The boundary: dashed pop-up city → solid Proto B → living membrane.
    if (edge.a > 0.01) {
      roundRect(0.5, 0.5, edge.w, edge.h, edge.rad);
      ctx.globalAlpha = edge.a * edge.fill;
      ctx.fillStyle = mix(PAPER, GTINT, edge.green);
      ctx.fill();
      ctx.strokeStyle = mix(INK, GREEN, edge.green);
      ctx.lineWidth = 1.4 + edge.green * 3;
      ctx.globalAlpha = edge.a * (1 - edge.dash);
      ctx.setLineDash([]); ctx.stroke();
      ctx.globalAlpha = edge.a * edge.dash;
      ctx.setLineDash(edge.green > 0.5 ? [16, 7] : [6, 5]);
      ctx.lineDashOffset = edge.green > 0.5 ? -now * 0.006 : 0;
      ctx.stroke();
      ctx.setLineDash([]); ctx.lineDashOffset = 0;
    }

    // Step 8: several Living Bs, linked.
    if (fade[8] > 0.01) {
      ctx.globalAlpha = fade[8] * 0.55; ctx.strokeStyle = GREEN; ctx.lineWidth = 1.2;
      WORLD_LINKS.forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(X(WORLD[a].x), Y(WORLD[a].y)); ctx.lineTo(X(WORLD[b].x), Y(WORLD[b].y)); ctx.stroke(); });
      WORLD.forEach((c, i) => {
        circle(c.x, c.y, c.r);
        ctx.globalAlpha = fade[8]; ctx.fillStyle = GTINT; ctx.fill();
        ctx.strokeStyle = GREEN; ctx.lineWidth = i === 0 ? 3.2 : 2.2; ctx.setLineDash([12, 6]); ctx.lineDashOffset = -now * 0.005; ctx.stroke(); ctx.setLineDash([]);
      });
      ctx.lineDashOffset = 0;
    }

    // Step 1: everyone connects through the event at the centre.
    if (fade[1] > 0.01) {
      ctx.strokeStyle = INK; ctx.lineWidth = 0.6; ctx.globalAlpha = fade[1] * 0.11;
      ctx.beginPath();
      people.forEach((p) => { ctx.moveTo(X(0.5), Y(0.5)); ctx.lineTo(X(p.x), Y(p.y)); });
      ctx.stroke();
    }
    // Step 2: links inside each small group.
    if (fade[2] > 0.01) {
      ctx.strokeStyle = INK; ctx.lineWidth = 0.7; ctx.globalAlpha = fade[2] * 0.4;
      const seats = [];
      people.forEach((p, i) => { seats[slot[i]] = p; });
      ctx.beginPath();
      for (let g = 0; g < 30; g++) {
        const c = seats[g * 5];
        for (let m = 1; m < 5; m++) {
          const a = seats[g * 5 + m], b = seats[g * 5 + (m % 4) + 1];
          // only join people who have reached their group; someone still walking over is not linked yet
          if (Math.hypot(c.x - a.x, c.y - a.y) < 0.07) { ctx.moveTo(X(c.x), Y(c.y)); ctx.lineTo(X(a.x), Y(a.y)); }
          if (Math.hypot(a.x - b.x, a.y - b.y) < 0.09) { ctx.moveTo(X(a.x), Y(a.y)); ctx.lineTo(X(b.x), Y(b.y)); }
        }
      }
      ctx.stroke();
    }
    // Step 3: the community's criteria as a target; six teams build toward it.
    if (fade[3] > 0.01) {
      ctx.strokeStyle = INK; ctx.fillStyle = INK;
      [0.17, 0.11].forEach((r, i) => { circle(0.5, 0.5, r); ctx.globalAlpha = fade[3] * (i ? 0.5 : 0.3); ctx.lineWidth = 1; ctx.stroke(); });
      ctx.globalAlpha = fade[3];
      circle(0.5, 0.5, 0.045); ctx.fill();
      ctx.lineWidth = 1.5; ctx.setLineDash([5, 5]); ctx.lineDashOffset = -now * 0.02;
      for (let t = 0; t < 6; t++) {
        const a = (t * 60 - 90) * Math.PI / 180, x1 = X(0.5 + Math.cos(a) * 0.265), y1 = Y(0.5 + Math.sin(a) * 0.265), x2 = X(0.5 + Math.cos(a) * 0.195), y2 = Y(0.5 + Math.sin(a) * 0.195);
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      }
      ctx.setLineDash([]); ctx.lineDashOffset = 0;
      for (let t = 0; t < 6; t++) {
        const a = (t * 60 - 90) * Math.PI / 180;
        arrowHead(X(0.5 + Math.cos(a) * 0.18), Y(0.5 + Math.sin(a) * 0.18), a + Math.PI, Math.max(6, S * 0.02));
      }
    }
    // Steps 4–5: each crew has its own loose boundary.
    if (fade[4] > 0.01) {
      ctx.strokeStyle = INK; ctx.lineWidth = 0.9; ctx.globalAlpha = fade[4] * 0.6; ctx.setLineDash([3, 3]);
      crewCentre.forEach((c, k) => { circle(c[0], c[1], crewRadius(k) + 0.016); ctx.stroke(); });
      ctx.setLineDash([]);
    }
    // Step 7: a shared memory at the centre, and the arc of replication.
    if (fade[7] > 0.01) {
      ctx.globalAlpha = fade[7];
      circle(0.5, 0.5, 0.062); ctx.fillStyle = CREAM; ctx.fill(); ctx.strokeStyle = GREEN; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = INK; ctx.fillStyle = INK; ctx.lineWidth = 2;
      const r = 0.445 * S, a0 = -0.75, a1 = 0.35;
      ctx.beginPath(); ctx.arc(X(0.5), Y(0.5), r, a0, a1); ctx.stroke();
      arrowHead(X(0.5) + Math.cos(a1) * r, Y(0.5) + Math.sin(a1) * r, a1 + Math.PI / 2, Math.max(7, S * 0.026));
    }

    // The 150 people.
    ctx.globalAlpha = 1;
    ctx.fillStyle = mix(INK, GDEEP, alive);
    const dot = Math.max(1.7, S * 0.0068), wob = motionOK ? S * 0.0024 : 0;
    ctx.beginPath();
    people.forEach((p) => {
      const x = X(p.x) + Math.sin(now * 0.0012 + p.phase) * wob, y = Y(p.y) + Math.cos(now * 0.001 + p.phase * 1.3) * wob;
      ctx.moveTo(x + dot, y); ctx.arc(x, y, dot, 0, Math.PI * 2);
    });
    ctx.fill();
    // Step 1's hub sits on top of its spokes.
    if (fade[1] > 0.01) { ctx.globalAlpha = fade[1]; ctx.fillStyle = INK; circle(0.5, 0.5, 0.03); ctx.fill(); }
    ctx.globalAlpha = 1;
  };

  const loop = (now) => { step(now, false); draw(now); frameId = requestAnimationFrame(loop); };
  const start = () => { if (running || !motionOK) return; running = true; frameId = requestAnimationFrame(loop); };
  const stop = () => { running = false; cancelAnimationFrame(frameId); };

  const set = (s) => {
    s = Math.max(0, Math.min(8, s));
    if (s === stage) return;
    stage = s;
    if (s === 2) lastShuffle = performance.now();
    targets = targetsFor(s);
    capCount.textContent = s === 0 ? 'Before step 1' : 'Step ' + s + ' of 8';
    capTitle.textContent = CAPTIONS[s];
    if (!running) { step(performance.now(), true); draw(performance.now()); } // no motion: jump straight to the finished picture
  };

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = figure.clientWidth;
    if (!w) return;
    h = heightFor ? heightFor(w) : w;
    canvas.style.height = h + 'px';
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    S = Math.min(w, h) - 20; ox = (w - S) / 2; oy = (h - S) / 2;
    if (!running) draw(performance.now());
  };

  resize();
  set(0);
  window.addEventListener('resize', resize);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      onScreen = entries[0].isIntersecting;
      if (onScreen && document.visibilityState === 'visible') start(); else stop();
    }).observe(figure);
  } else { onScreen = true; start(); }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && onScreen) start(); else stop(); });

  return { set, get: () => stage, resize, isOnScreen: () => onScreen && document.visibilityState === 'visible' };
};

// ── Home: the eight steps, each with its icon, beside the picture.
// The picture plays through the steps by itself; point at a step (or focus it) to hold the picture there.
(() => {
  const box = $('.path-explorer');
  const figure = box && $('.stage', box);
  if (!figure || !window.CanvasRenderingContext2D) return;
  const stage = mountStage(figure);
  const rows = $$('.path-step', box);
  let held = false;
  const show = (s) => {
    stage.set(s);
    rows.forEach((r) => r.classList.toggle('is-on', Number(r.dataset.stage) === s));
  };
  rows.forEach((row) => {
    const s = Number(row.dataset.stage);
    row.addEventListener('mouseenter', () => { held = true; show(s); });
    row.addEventListener('focus', () => { held = true; show(s); });
    row.addEventListener('blur', () => { held = false; });
  });
  box.addEventListener('mouseleave', () => { held = false; });
  show(1);
  if (motionOK) {
    setInterval(() => {
      if (held || !stage.isOnScreen()) return;
      show(stage.get() >= 8 ? 1 : stage.get() + 1);
    }, 3800);
  } else {
    show(8);
  }
})();

// ── Game B: the picture stays beside the steps and follows your reading; on phones it plays by itself.
(() => {
  const list = $('.steps');
  if (!list || !window.CanvasRenderingContext2D) return;
  const layout = document.createElement('div');
  layout.className = 'steps-layout has-stage';
  list.before(layout);
  layout.append(list);
  const figure = document.createElement('figure');
  figure.className = 'stage';
  layout.append(figure);

  const wide = window.matchMedia('(min-width: 760px)');
  const stage = mountStage(figure, {
    heightFor: (width) => {
      if (!wide.matches) return width;
      const room = window.innerHeight - (nav ? nav.offsetHeight : 0) - 215;
      return Math.max(210, Math.min(width, room));
    },
  });

  const fromTracker = () => {
    const bar = $('.progress');
    const idx = $$('.progress-dots a').findIndex((a) => a.classList.contains('is-current'));
    stage.set(bar && bar.classList.contains('is-idle') ? 0 : Math.max(0, idx) + 1);
  };
  document.addEventListener('eonv:step', (e) => { if (wide.matches) stage.set(e.detail.started ? e.detail.index + 1 : 0); });
  let autoTimer = 0;
  const drive = () => {
    clearInterval(autoTimer);
    if (wide.matches) { fromTracker(); return; }
    if (motionOK) autoTimer = setInterval(() => { if (stage.isOnScreen()) stage.set(stage.get() >= 8 ? 0 : stage.get() + 1); }, 3600);
  };
  figure.addEventListener('click', () => { if (!wide.matches) stage.set(stage.get() >= 8 ? 0 : stage.get() + 1); });
  wide.addEventListener('change', () => { stage.resize(); drive(); });
  drive();
})();

// ══════════════ HOME: THE TOP OF THE PAGE ══════════════
// The top of the page starts small and grows: five people gather into one community below the headline,
// then other communities branch off it until they are spread around the page. Each community is a group
// of people-dots inside a thin ring, joined by hairline links.
// After it has grown it does not restart. It carries on quietly, with a small pulse travelling
// between two communities about once a second (they share what they learn).
(() => {
  const hero = $('.hero-grow');
  const canvas = hero && $('.grow-field', hero);
  if (!canvas || !window.CanvasRenderingContext2D) return;
  const ctx = canvas.getContext('2d');
  const tokens = getComputedStyle(document.documentElement);
  const tok = (name, fallback) => tokens.getPropertyValue(name).trim() || fallback;
  const GREEN = tok('--green', '#2f5a34'), GDEEP = tok('--green-deep', '#20402a'), CREAM = tok('--cream', '#f5f1ea');

  const seeded = (seed) => () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

  const GATHER = 1.5;   // seconds for the first people to come together
  const EVERY = 0.3;    // seconds between one community appearing and the next
  const LEAD = 0.5;     // seconds a link takes to reach the place where the next community forms
  const GROW = 1.25;    // seconds for a new community to reach full size
  let w = 0, h = 0, cells = [], strays = [], endTime = 0;
  let startAt = 0, frameId = 0, running = false, onScreen = true, grown = false, pulses = [], lastPulse = 0;

  // Decide where every community ends up: anywhere in the band except behind the text.
  const plan = () => {
    const rand = seeded(11);
    const box = hero.getBoundingClientRect();
    w = hero.clientWidth; h = hero.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const text = $('.hero-grow-text', hero).getBoundingClientRect();
    const keep = { l: text.left - box.left - 26, r: text.right - box.left + 26, t: text.top - box.top - 18, b: text.bottom - box.top + 22 };
    const base = clamp(w * 0.036, 24, 46);
    const below = h - keep.b;
    const seed = { x: w / 2, y: keep.b + below * 0.52, R: Math.min(base * 1.3, below * 0.4), parent: -1, birth: 0 };
    const hitsText = (x, y, R) => x + R > keep.l && x - R < keep.r && y + R > keep.t && y - R < keep.b;
    // would a straight link between two communities pass behind the words?
    const crossesText = (a, b) => {
      for (let i = 1; i < 28; i++) { const u = i / 28; if (hitsText(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, 4)) return true; }
      return false;
    };
    const want = Math.round(clamp((w * h - (keep.r - keep.l) * (keep.b - keep.t)) / 23000, 7, 19));
    const found = [seed];
    for (let tries = 0; tries < 4000 && found.length < want; tries++) {
      const R = base * (0.5 + rand() * 0.62);
      const x = R + 14 + rand() * (w - 2 * R - 28), y = R + 14 + rand() * (h - 2 * R - 28);
      if (hitsText(x, y, R)) continue;
      if (found.some((c) => Math.hypot(c.x - x, c.y - y) < c.R + R + 26)) continue;
      found.push({ x, y, R });
    }
    // Communities appear outward from the first. Each branches from the nearest one already there
    // that it can reach without its link crossing the text; one that cannot be reached yet waits its turn,
    // and one that can never be reached that way is left out.
    cells = [seed];
    let waiting = found.slice(1);
    while (waiting.length) {
      let pick = null;
      waiting.forEach((c) => {
        cells.forEach((p, k) => {
          if (crossesText(p, c)) return;
          const d = Math.hypot(p.x - c.x, p.y - c.y);
          if (!pick || d < pick.d) pick = { c, parent: k, d };
        });
      });
      if (!pick) break; // whatever is left sits in a pocket that can only be reached through the text: leave it out
      pick.c.parent = pick.parent;
      pick.c.birth = GATHER + 0.35 + (cells.length - 1) * EVERY;
      cells.push(pick.c);
      waiting = waiting.filter((c) => c !== pick.c);
    }
    cells.forEach((c) => { c.people = Math.round(clamp((c.R * c.R) / (base * base) * 10, 4, 26)); });
    strays = Array.from({ length: 5 }, (_, i) => {
      const a = (i / 5) * 6.283 + rand(), d = seed.R * (2.2 + rand() * 1.6);
      return { x: seed.x + Math.cos(a) * d, y: seed.y + Math.sin(a) * d * 0.55 };
    });
    endTime = GATHER + 0.35 + (cells.length - 1) * EVERY + GROW + 0.4;
  };

  // How far along each community is, t seconds in: g = its size (0 to 1), lp = how far its link has reached.
  const stateAt = (t) => cells.map((c, k) => {
    if (k === 0) return { g: easeOut((t - GATHER * 0.55) / (GATHER * 0.7)) * (0.55 + 0.45 * easeOut(t / endTime)), lp: 1 };
    return { g: easeOut((t - c.birth) / GROW), lp: clamp((t - (c.birth - LEAD)) / LEAD, 0, 1) };
  });
  const place = (cx, cy, r, n, i) => { const a = i * 2.39996323, d = r * Math.sqrt((i + 0.5) / n); return [cx + Math.cos(a) * d, cy + Math.sin(a) * d]; };

  const draw = (t, now) => {
    ctx.clearRect(0, 0, w, h);
    const st = stateAt(t);
    ctx.lineCap = 'round';
    // links
    ctx.strokeStyle = GREEN; ctx.lineWidth = 0.9; ctx.globalAlpha = 0.45;
    cells.forEach((c, k) => {
      if (k === 0 || st[k].lp <= 0) return;
      const p = cells[c.parent];
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + (c.x - p.x) * st[k].lp, p.y + (c.y - p.y) * st[k].lp); ctx.stroke();
    });
    // pulses travelling along links
    ctx.fillStyle = GDEEP; ctx.globalAlpha = 1;
    pulses.forEach((pulse) => {
      const c = cells[pulse.k], p = cells[c.parent];
      let u = clamp((now - pulse.start) / pulse.life, 0, 1);
      if (pulse.back) u = 1 - u;
      ctx.beginPath(); ctx.arc(p.x + (c.x - p.x) * u, p.y + (c.y - p.y) * u, 2.6, 0, 6.2832); ctx.fill();
    });
    // communities
    cells.forEach((c, k) => {
      const g = st[k].g;
      if (g <= 0.001) return;
      const R = c.R * g;
      ctx.globalAlpha = g;
      ctx.beginPath(); ctx.arc(c.x, c.y, R, 0, 6.2832);
      ctx.fillStyle = CREAM; ctx.fill();                       // hides the link where it passes under the ring
      ctx.strokeStyle = GREEN; ctx.lineWidth = k === 0 ? 1.4 : 1; ctx.globalAlpha = 0.6 * g; ctx.stroke();
      const arrived = k === 0 ? Math.max(5, Math.round(c.people * easeOut(t / (endTime * 0.8)))) : Math.round(c.people * easeOut((t - c.birth - 0.25) / (GROW + 0.4)));
      ctx.fillStyle = GDEEP; ctx.globalAlpha = k === 0 ? 1 : g;
      const dot = clamp(c.R * 0.075, 1.6, 3);
      ctx.beginPath();
      for (let i = 0; i < arrived; i++) {
        let [x, y] = place(c.x, c.y, R * 0.72, c.people, i);
        if (k === 0 && i < 5 && t < GATHER) { const e = easeOut(t / GATHER); x = strays[i].x + (x - strays[i].x) * e; y = strays[i].y + (y - strays[i].y) * e; } // the first five walk in
        ctx.moveTo(x + dot, y); ctx.arc(x, y, dot, 0, 6.2832);
      }
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  };

  // ── Playing: grow once, then carry on with a pulse between two communities about once a second.
  const tick = (now) => {
    const t = (now - startAt) / 1000;
    if (t >= endTime && !grown) { grown = true; hero.classList.add('is-grown'); lastPulse = now; }
    if (grown) {
      pulses = pulses.filter((p) => now - p.start < p.life);
      if (now - lastPulse > 1100 && pulses.length < 3 && cells.length > 1) {
        lastPulse = now;
        const k = 1 + Math.floor(Math.random() * (cells.length - 1)), c = cells[k], p = cells[c.parent];
        pulses.push({ k, back: Math.random() < 0.5, start: now, life: 900 + Math.hypot(c.x - p.x, c.y - p.y) * 4.2 });
      }
    }
    draw(Math.min(t, endTime), now);
    if (running) frameId = requestAnimationFrame(tick);
  };
  const still = () => { pulses = []; grown = true; hero.classList.add('is-grown'); draw(endTime, performance.now()); };
  const canRun = () => motionOK && onScreen && document.visibilityState === 'visible';
  const resume = () => { if (running || !canRun()) return; running = true; frameId = requestAnimationFrame(tick); };
  const pause = () => { running = false; cancelAnimationFrame(frameId); };
  const play = () => {
    pause(); pulses = []; grown = false;
    if (!canRun()) { still(); return; }
    hero.classList.remove('is-grown');
    startAt = performance.now();
    resume();
  };

  const again = document.createElement('button');
  again.type = 'button';
  again.className = 'grow-replay';
  again.textContent = 'Play again';
  again.addEventListener('click', play);
  hero.append(again);

  plan();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { plan(); play(); }); else play();
  let lastWidth = w;
  window.addEventListener('resize', () => {
    if (hero.clientWidth === lastWidth) return;
    lastWidth = hero.clientWidth;
    plan();
    if (!running) still();
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => { onScreen = entries[0].isIntersecting; if (canRun()) resume(); else pause(); }).observe(hero);
  }
  document.addEventListener('visibilitychange', () => { if (canRun()) resume(); else pause(); });
})();
