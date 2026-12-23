// Where the site's files live, worked out from this script's own address, so the site
// runs at a domain root, inside a sub-folder, or opened straight from a folder on a computer.
const SITE_ROOT = new URL('../../', document.currentScript.src).href;
const FROM_DISK = location.protocol === 'file:';
const NO_SERVER = FROM_DISK || window.SITE_PREVIEW === true; // no chat or contact service to talk to
if (FROM_DISK) {
  // a web server opens features/index.html for "features/"; from a folder the file has to be named
  const full = (h) => h.replace(/^([^?#]*\/)(?=[?#]|$)/, '$1index.html');
  document.querySelectorAll('a[href]').forEach((a) => { const h = a.getAttribute('href'); if (!/^([a-z]+:|#)/i.test(h)) a.setAttribute('href', full(h)); });
  document.querySelectorAll('[data-detail-path]').forEach((n) => { n.dataset.detailPath = full(n.dataset.detailPath); });
}
const reduce = false; // animations run for every visitor
const root = document.documentElement;

// homepage loader: at least 1.6s so the bars finish, at most 3.5s even if images stall
const loader = document.getElementById('loader');
if (loader) {
  const t0 = performance.now();
  const finish = () => {
    if (loader.classList.contains('done')) return;
    loader.classList.add('done');
    root.classList.remove('is-loading');
    document.dispatchEvent(new Event('loader:done'));
    setTimeout(() => loader.remove(), 1000);
  };
  const minWait = reduce ? 300 : 1600;
  addEventListener('load', () => setTimeout(finish, Math.max(0, minWait - (performance.now() - t0))));
  setTimeout(finish, 3500);
} else root.classList.remove('is-loading');

// photo hero: background photos rotate with the four capability tabs; Ramla chats on top
const heroStarts = [];
const vhero = document.querySelector('[data-vhero]');
if (vhero) {
  const slides = [...vhero.querySelectorAll('.vhero__slide')];
  const caps = [...vhero.querySelectorAll('.vcap')];
  const DUR = 6000;
  vhero.style.setProperty('--slide-dur', DUR / 1000 + 's');
  let cur = 0, timer, paused = false, visible = true, started = false;
  const show = (i) => {
    cur = i;
    slides.forEach((s, n) => s.classList.toggle('is-active', n === i));
    caps.forEach((c, n) => {
      const on = n === i;
      if (on) { c.classList.remove('is-active'); void c.offsetWidth; } // restart the progress bar
      c.classList.toggle('is-active', on);
      c.setAttribute('aria-pressed', on);
    });
  };
  const schedule = () => {
    clearTimeout(timer);
    if (!started || paused || !visible || reduce) return;
    timer = setTimeout(() => { show((cur + 1) % slides.length); schedule(); }, DUR);
  };
  caps.forEach((c, i) => c.addEventListener('click', () => { show(i); schedule(); }));
  const capsWrap = vhero.querySelector('.vhero__caps');
  if (capsWrap && matchMedia('(pointer: fine)').matches) {
    capsWrap.addEventListener('mouseenter', () => { paused = true; clearTimeout(timer); vhero.classList.add('is-paused'); });
    capsWrap.addEventListener('mouseleave', () => { paused = false; vhero.classList.remove('is-paused'); show(cur); schedule(); });
  }
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) schedule(); else clearTimeout(timer); }).observe(vhero);
  heroStarts.push(() => { started = true; show(0); schedule(); });
}

const rpop = document.querySelector('[data-rpop]');
if (rpop && !reduce) { // with reduced motion the static conversation in the HTML stays put
  const log = rpop.querySelector('[data-rpop-log]');
  const script = [
    { who: 'bot', text: 'Hi, I’m Ramla. Ask me anything about your portfolio.' },
    { who: 'user', text: 'Which of my units are vacant?' },
    { who: 'bot', text: 'You have <b>3 vacant units</b>. 14 Birch Lane is listed and has 2 new applications.' },
    { who: 'user', text: 'Any overdue rent this month?' },
    { who: 'bot', text: 'One payment is overdue: <b>$1,200</b> for Unit 5 at Riverside Lofts.' },
  ];
  let step = 0, t, vis = true, started = false;
  const add = (who, html) => {
    const m = document.createElement('div');
    m.className = 'rmsg rmsg--' + who;
    m.innerHTML = html;
    log.appendChild(m);
    while (log.children.length > 4) log.firstElementChild.remove();
    return m;
  };
  const next = () => {
    clearTimeout(t);
    if (!vis || !started) return;
    if (step >= script.length) { t = setTimeout(() => { log.innerHTML = ''; step = 0; next(); }, 3500); return; }
    const item = script[step];
    if (item.who === 'user') {
      rpop.classList.remove('is-tapping'); void rpop.offsetWidth; rpop.classList.add('is-tapping');
      t = setTimeout(() => { add('user', `<p>${item.text}</p>`); step++; t = setTimeout(next, 700); }, 600);
    } else {
      const m = add('bot', '<span class="rtyping"><i></i><i></i><i></i></span>');
      t = setTimeout(() => { m.innerHTML = `<p>${item.text}</p>`; step++; t = setTimeout(next, 1800); }, 1100);
    }
  };
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis) next(); else clearTimeout(t); }).observe(rpop);
  heroStarts.push(() => setTimeout(() => { log.innerHTML = ''; started = true; next(); }, 1800));
}
const runHero = () => heroStarts.forEach((f) => f());
if (root.classList.contains('is-loading')) document.addEventListener('loader:done', runHero, { once: true });
else runHero();

// floating header: solid glass once the page scrolls
const nav = document.getElementById('nav');
const toggle = nav?.querySelector('.menu-toggle');
toggle?.addEventListener('click', () => { const o = nav.classList.toggle('open'); toggle.setAttribute('aria-expanded', o); toggle.setAttribute('aria-label', o ? 'Close menu' : 'Open menu'); });

// module tabs (without JS every panel shows, stacked)
document.querySelectorAll('[role="tablist"]').forEach((list) => {
  const tabs = [...list.querySelectorAll('[role="tab"]')];
  const show = (t) => tabs.forEach((x) => {
    const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1;
    const panel = document.getElementById(x.getAttribute('aria-controls'));
    panel.hidden = !on;
    if (on) { panel.classList.remove('in'); requestAnimationFrame(() => panel.classList.add('in')); }
  });
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => show(t));
    t.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; show(n); n.focus(); } });
  });
  show(tabs[0]);
});

// forms post nowhere yet: validate, then confirm in place
document.querySelectorAll('form[data-demo-form]').forEach((f) => f.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!f.reportValidity()) return;
  const s = f.querySelector('.status'); const b = f.querySelector('button[type="submit"]');
  b.disabled = true; s.textContent = f.dataset.ok; s.classList.add('ok'); s.focus?.();
}));

// scroll reveal on every page: tag the blocks, stagger siblings, reveal when they enter
const groups = [
  ['.section-head, .page-head .container > *, .ramla-intro > *, .video-copy', ''],
  ['.panel, .plan, .walk, .help > div, .ramla-tut, .cat, .dl, .j, .step-cards li, .wt, .fg-card, .cc-light, .cred, .tech-facts li, .qa, .compare tbody tr, .book-card > *, .form, .walk-list li, .help-card, .perks li, .tut, .how-step', ''],
  ['.tile', 'sr-zoom'],
  ['.video-frame, .chat, .hub, .access .frow-media, .ramla-shot', 'sr-zoom'],
];
groups.forEach(([sel, cls]) => document.querySelectorAll(sel).forEach((el) => {
  if (el.closest('.hero') || el.closest('.loader') || el.classList.contains('sr')) return;
  el.classList.add('sr'); if (cls) el.classList.add(cls);
  const sibs = [...el.parentElement.children].filter((c) => c.classList.contains('sr'));
  el.style.setProperty('--sd', Math.min(sibs.indexOf(el) * 90, 450) + 'ms');
}));
document.querySelectorAll('.frow').forEach((row, i) => {
  const [copy, media] = row.children;
  copy?.classList.add('sr', i % 2 ? 'sr-right' : 'sr-left');
  media?.classList.add('sr', i % 2 ? 'sr-left' : 'sr-right');
});
document.querySelectorAll('.reveal').forEach((el) => el.classList.add('sr'));
const io = 'IntersectionObserver' in window && new IntersectionObserver((es) => es.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
document.querySelectorAll('.sr').forEach((el) => io ? io.observe(el) : el.classList.add('in'));

// hub nodes pop in one by one
const hub = document.querySelector('.hub');
if (hub) {
  hub.querySelectorAll('.node').forEach((n, i) => { n.classList.add('sr', 'sr-zoom'); n.style.setProperty('--sd', 300 + i * 110 + 'ms'); io && io.observe(n); });
  if (reduce) hub.querySelector('svg')?.pauseAnimations?.();
}

// parallax on product shots, hero tilt, header state: one rAF loop on scroll
const shot = document.getElementById('hero-shot');
const parallax = [...document.querySelectorAll('.frow-media .shot, .panel .shot')];
parallax.forEach((el) => el.setAttribute('data-parallax', ''));
let ticking = false;
const onScroll = () => {
  ticking = false;
  const y = scrollY;
  nav?.classList.toggle('scrolled', y > 24);
  if (reduce) return;
  if (shot) {
    const p = Math.min(y / 520, 1);
    shot.style.setProperty('--tilt', (14 * (1 - p)).toFixed(2) + 'deg');
    shot.style.setProperty('--shot-scale', (0.96 + 0.04 * p).toFixed(3));
  }
  const vh = innerHeight;
  parallax.forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > vh) return;
    const c = (r.top + r.height / 2 - vh / 2) / vh;
    el.style.setProperty('--par', (c * -28).toFixed(1) + 'px');
  });
};
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
onScroll();

// hero tiles follow the pointer a little
const tiles = [...document.querySelectorAll('[data-depth]')];
if (tiles.length && !reduce && matchMedia('(pointer: fine)').matches) {
  addEventListener('pointermove', (e) => {
    const dx = e.clientX / innerWidth - 0.5, dy = e.clientY / innerHeight - 0.5;
    tiles.forEach((t) => { const d = +t.dataset.depth; t.style.setProperty('--px', (-dx * d).toFixed(1) + 'px'); t.style.setProperty('--py', (-dy * d).toFixed(1) + 'px'); });
  }, { passive: true });
}

// Ramla's hero bubble cycles through real things she answers
const line = document.getElementById('ramla-line');
if (line && !reduce) {
  const lines = [
    'You have 12 vacant units right now. Want the list in Excel?',
    'Three service requests are new and three are in progress.',
    'Here are your expenses this year by category, as a chart.',
    'Not sure where something lives? Ask, and I’ll point you to the right screen.',
  ];
  let i = 0;
  setInterval(() => {
    line.style.opacity = 0;
    setTimeout(() => { i = (i + 1) % lines.length; line.textContent = lines[i]; line.style.opacity = 1; }, 350);
  }, 4200);
}

// ---- scroll depth: page progress, sticky feature story, three-steps line ----
const progress = document.querySelector('.scroll-progress span');
const story = document.querySelector('.story');
const steps = story ? [...story.querySelectorAll('.story-step')] : [];
const imgs = story ? [...story.querySelectorAll('.story-img')] : [];
const rail = story ? [...story.querySelectorAll('.story-rail li')] : [];
const snips = story ? [...story.querySelectorAll('.story-snip')] : [];
const sticky = story?.querySelector('.story-sticky');
const bar = story?.querySelector('.story-bar span');
const tones = ['c-portfolio', 'c-tenants', 'c-rent', 'c-maint', 'c-reports', 'c-portal'];
let active = -1;
const setStep = (i) => {
  if (i === active) return; active = i;
  steps.forEach((s, k) => s.classList.toggle('active', k === i));
  imgs.forEach((s, k) => s.classList.toggle('active', k === i));
  rail.forEach((s, k) => s.classList.toggle('active', k === i));
  snips.forEach((s, k) => s.classList.toggle('active', k === i));
  if (sticky) { sticky.classList.remove(...tones); sticky.classList.add(tones[i]); }
};
if (steps.length) setStep(0);
const how = document.querySelector('.how-line');
const howSteps = how ? [...how.querySelectorAll('.how-step')] : [];
const howTrack = how?.querySelector('.how-track span');

const depth = () => {
  const vh = innerHeight;
  if (progress) progress.style.setProperty('--p', (scrollY / Math.max(1, document.documentElement.scrollHeight - vh)).toFixed(4));
  if (steps.length) {
    let cur = 0;
    steps.forEach((s, k) => { if (s.getBoundingClientRect().top < vh * 0.55) cur = k; });
    setStep(cur);
    const r = story.querySelector('.story-steps').getBoundingClientRect();
    bar?.style.setProperty('--sp', Math.min(Math.max((vh * 0.55 - r.top) / r.height, 0), 1).toFixed(3));
  }
  if (how) {
    const r = how.getBoundingClientRect();
    const p = Math.min(Math.max((vh * 0.6 - r.top) / r.height, 0), 1);
    howTrack?.style.setProperty('--hp', p.toFixed(3));
    howSteps.forEach((s) => s.classList.toggle('lit', s.getBoundingClientRect().top < vh * 0.6));
  }
};
let depthTick = false;
addEventListener('scroll', () => { if (!depthTick) { depthTick = true; requestAnimationFrame(() => { depthTick = false; depth(); }); } }, { passive: true });
addEventListener('resize', depth);
depth();

// help numbers count up when they come into view
document.querySelectorAll('[data-count]').forEach((el) => {
  const end = +el.dataset.count; if (reduce || !io) return;
  el.textContent = '0';
  const o = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; o.disconnect(); const t0 = performance.now(); const step = (t) => { const k = Math.min((t - t0) / 1200, 1); el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }, { threshold: 0.6 });
  o.observe(el);
});

// tour video: cover plays it, native controls appear once it runs, pill shows while playing
const tour = document.getElementById('tour');
if (tour) {
  const v = tour.querySelector('video'), cover = tour.querySelector('.video-cover');
  v.controls = false; // the cover takes over; without JS the native controls stay
  cover.addEventListener('click', () => { v.controls = true; v.play(); v.focus(); });
  v.addEventListener('play', () => tour.classList.add('playing'));
  v.addEventListener('pause', () => tour.classList.remove('playing'));
  v.addEventListener('ended', () => { tour.classList.remove('playing'); v.controls = false; });
}

// copy buttons (demo credentials)
document.querySelectorAll('.copy[data-copy]').forEach((b) => b.addEventListener('click', async () => {
  const label = b.textContent;
  try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied'; b.classList.add('done'); }
  catch { b.textContent = 'Press Ctrl+C'; }
  setTimeout(() => { b.textContent = label; b.classList.remove('done'); }, 1600);
}));

;
// extra.js: behaviour for the pages and parts added from the live site
// (resources dropdown, Ramla chat, listings, library search, estimator, checklists, contact form)
(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, text, attrs) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  if (attrs) for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
};

// ---------- Solutions / Resources dropdowns in the header ----------
const menus = $$('.has-menu');
const closeMenus = (except) => menus.forEach((m) => { if (m !== except) { m.classList.remove('open'); m.querySelector('.menu-trigger')?.setAttribute('aria-expanded', 'false'); } });
menus.forEach((m) => {
  const t = m.querySelector('.menu-trigger');
  // a click right after hover-open keeps the menu open instead of toggling it shut
  t?.addEventListener('click', () => { const o = m.dataset.hov === '1' ? true : !m.classList.contains('open'); m.dataset.hov = '0'; m.classList.toggle('open', o); t.setAttribute('aria-expanded', String(o)); closeMenus(m); });
  if (matchMedia('(hover: hover) and (min-width: 72.01rem)').matches) {
    m.addEventListener('mouseenter', () => { m.dataset.hov = m.classList.contains('open') ? '0' : '1'; m.classList.add('open'); t.setAttribute('aria-expanded', 'true'); });
    m.addEventListener('mouseleave', () => { m.classList.remove('open'); t.setAttribute('aria-expanded', 'false'); });
  }
});
document.addEventListener('click', (e) => { if (!e.target.closest('.has-menu')) closeMenus(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenus(); });

// ---------- Ramla chat widget (same API as the live site) ----------
const chat = $('[data-chat]');
if (chat) {
  const API = '/api/MarketingChat/message';
  const KEY = 'ramla-chat-v1', HINT = 'ramla-annotation-dismissed', MAX = 1000, TURNS = 12;
  const GREETING = "Hi, I'm Ramla, the Propertelligent assistant. I can help you compare plans, understand features, or see whether Propertelligent fits your rentals. What would you like to know?";
  const toggle = $('[data-chat-toggle]', chat), panel = $('[data-chat-panel]', chat), log = $('[data-chat-log]', chat);
  const form = $('[data-chat-form]', chat), input = $('[data-chat-input]', chat), sugs = $('[data-chat-suggestions]', chat);
  const hint = $('[data-chat-hint]', chat), expand = $('[data-chat-expand]', chat);
  let history = [];
  try { const h = JSON.parse(sessionStorage.getItem(KEY) || '[]'); if (Array.isArray(h)) history = h.filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string'); } catch {}
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(history.slice(-40))); } catch {} };
  const safeUrl = (u) => (/^(https?:\/\/|mailto:)/i.test(u) || u.startsWith('/') ? u : null);
  const inline = (node, text) => {
    const re = /\[([^\]]+)\]\(([^)\s]+)\)|(https?:\/\/[^\s)<]+[^\s)<.,;:!?])|\*\*([^*]+)\*\*|\*([^*\n]+)\*/g;
    let i = 0;
    for (const m of text.matchAll(re)) {
      node.append(text.slice(i, m.index).replace(/\*+/g, '')); i = m.index + m[0].length;
      if (m[1] !== undefined || m[3] !== undefined) {
        const u = safeUrl(m[2] ?? m[3]), label = m[1] ?? m[3];
        if (u) { const a = el('a', null, label, { href: u.startsWith('/') ? SITE_ROOT + u.slice(1) : u }); if (!u.startsWith('/')) { a.target = '_blank'; a.rel = 'noopener noreferrer'; } node.append(a); } else node.append(label);
      } else if (m[4] !== undefined) node.append(el('strong', null, m[4]));
      else node.append(el('em', null, m[5]));
    }
    node.append(text.slice(i).replace(/\*+/g, ''));
  };
  const rich = (node, text) => {
    let ul = null, p = null;
    for (const line of text.split(/\r?\n/)) {
      const b = /^\s*[-*•]\s+(.*)$/.exec(line);
      if (b) { if (!ul) { ul = el('ul'); node.append(ul); } const li = el('li'); inline(li, b[1]); ul.append(li); p = null; }
      else if (!line.trim()) { ul = null; p = null; }
      else { ul = null; if (p) p.append(el('br')); else { p = el('p'); node.append(p); } inline(p, line.replace(/^#{1,6}\s+/, '')); }
    }
  };
  const add = (role, text) => {
    const row = el('div', 'rchat-msg rchat-' + role);
    if (role === 'assistant') { row.append(el('img', 'rchat-msg-av', undefined, { src: SITE_ROOT + 'assets/img/ramla-avatar.webp', alt: '', width: 28, height: 28 })); const b = el('div', 'rchat-bubble'); rich(b, text); row.append(b); }
    else row.append(el('div', 'rchat-bubble', text));
    log.append(row); log.scrollTop = log.scrollHeight; return row;
  };
  const hideHint = (remember) => { hint.hidden = true; if (remember) try { localStorage.setItem(HINT, '1'); } catch {} };
  const open = (on) => {
    panel.hidden = !on; toggle.setAttribute('aria-expanded', String(on)); chat.classList.toggle('is-open', on);
    try { sessionStorage.setItem(KEY + '-open', on ? '1' : '0'); } catch {}
    if (on) { if (!log.childElementCount) { add('assistant', GREETING); history.forEach((m) => add(m.role, m.content)); } hideHint(true); input.focus(); }
  };
  let busy = false;
  const send = async (raw) => {
    const text = raw.trim().slice(0, MAX); if (!text || busy) return;
    busy = true; sugs.hidden = true; form.classList.add('is-busy'); add('user', text);
    const past = history.slice(-TURNS);
    const pending = add('assistant', 'Ramla is typing…'); pending.classList.add('rchat-pending');
    let reply = 'Sorry, I could not reach the assistant. Please try again, or email support@propertelligent.com.';
    if (NO_SERVER) reply = 'This is a preview, so I can\u2019t answer here. On the live site I reply about plans, features and pricing.';
    else try {
      const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: text, history: past }) });
      const j = await r.json().catch(() => null);
      if (r.ok && j?.success?.reply) reply = j.success.reply;
      else if (r.status === 429) reply = 'You are sending messages quickly. Please wait a moment and try again.';
      else if (j?.errors) reply = Object.values(j.errors).flat().join(' ') || reply;
    } catch {}
    pending.remove(); add('assistant', reply);
    history.push({ role: 'user', content: text }, { role: 'assistant', content: reply }); save();
    busy = false; form.classList.remove('is-busy'); input.focus();
  };
  toggle.addEventListener('click', () => open(panel.hidden));
  $('[data-chat-close]', chat).addEventListener('click', () => { open(false); toggle.focus(); });
  $('[data-chat-reset]', chat).addEventListener('click', () => { if (busy) return; history = []; try { sessionStorage.removeItem(KEY); } catch {} log.replaceChildren(); add('assistant', GREETING); sugs.hidden = false; input.focus(); });
  expand.addEventListener('click', () => { const on = panel.classList.toggle('is-expanded'); expand.setAttribute('aria-pressed', String(on)); expand.setAttribute('aria-label', on ? 'Collapse chat' : 'Expand chat'); expand.title = on ? 'Collapse chat' : 'Expand chat'; });
  $('[data-chat-hint-dismiss]', chat).addEventListener('click', () => hideHint(true));
  $('[data-chat-hint-open]', chat).addEventListener('click', () => open(true));
  chat.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { open(false); toggle.focus(); } });
  form.addEventListener('submit', (e) => { e.preventDefault(); const v = input.value; input.value = ''; input.style.height = ''; send(v); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
  input.addEventListener('input', () => { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 140) + 'px'; });
  $$('button', sugs).forEach((b) => b.addEventListener('click', () => send(b.textContent || '')));
  $$('[data-chat-open]').forEach((b) => b.addEventListener('click', () => { open(true); const q = b.dataset.chatAsk; if (q) send(q); }));
  if (history.length) sugs.hidden = true;
  let wasOpen = false; try { wasOpen = sessionStorage.getItem(KEY + '-open') === '1'; } catch {}
  if (wasOpen) open(true);
  else { let dismissed = false; try { dismissed = localStorage.getItem(HINT) === '1'; } catch {} if (!dismissed) setTimeout(() => { if (panel.hidden) hint.hidden = false; }, 2500); }
}

// ---------- Library search + topic filter (tutorials, documentation, resources) ----------
$$('[data-lib]').forEach((lib) => {
  const q = $('[data-lib-q]', lib), count = $('[data-lib-count]', lib), empty = $('[data-lib-empty]', lib);
  const chips = $$('.filter', lib), items = $$('[data-lib-item]', lib), groups = $$('[data-lib-group]', lib);
  const noun = count?.textContent.replace(/^\d+\s+/, '').replace(/\s+found$/, '') || 'items';
  const single = noun.replace(/s$/, '');
  let cat = 'All';
  const run = () => {
    const terms = (q?.value || '').toLowerCase().trim().split(/\s+/).filter(Boolean);
    let n = 0;
    items.forEach((it) => {
      const hay = (it.dataset.search || it.textContent).toLowerCase();
      const okCat = cat === 'All' || (it.dataset.cat || '').split(/\s(?=[A-Z])/).includes(cat) || (it.dataset.cat || '') === cat || (it.dataset.cat || '').includes(cat);
      const ok = okCat && terms.every((t) => hay.includes(t));
      it.hidden = !ok; if (ok) n++;
    });
    groups.forEach((g) => { const any = $$('[data-lib-item]', g).some((i) => !i.hidden); g.hidden = !any; });
    if (count) count.textContent = `${n} ${n === 1 ? single : noun} found`;
    if (empty) empty.hidden = n > 0;
  };
  chips.forEach((b) => b.addEventListener('click', () => { cat = b.dataset.filter; chips.forEach((x) => x.setAttribute('aria-pressed', String(x === b))); run(); }));
  q?.addEventListener('input', run);
  $$('[data-lib-clear]', lib).forEach((b) => b.addEventListener('click', () => { if (q) q.value = ''; cat = 'All'; chips.forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.filter === 'All'))); run(); q?.focus(); }));
  const pre = new URLSearchParams(location.search).get('q'); if (pre && q) { q.value = pre; run(); }
});

// ---------- Cash flow estimator ----------
const est = $('#est');
if (est) {
  const money = (n) => (n < 0 ? '-' : '') + '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const num = (i) => { const v = parseFloat(i.value); return Number.isFinite(v) && v > 0 ? v : 0; };
  const calc = () => {
    const exp = $$('[data-exp]', est).reduce((s, i) => s + num(i), 0);
    const monthly = num(est.elements.income) - exp - num(est.elements.vac);
    $('#o-exp').textContent = money(exp); $('#o-month').textContent = money(monthly); $('#o-year').textContent = money(monthly * 12);
    $('#o-month').classList.toggle('neg', monthly < 0); $('#o-year').classList.toggle('neg', monthly < 0);
  };
  est.addEventListener('input', calc); est.addEventListener('reset', () => setTimeout(calc));
}

// ---------- Print buttons, checklist ticks ----------
$$('[data-print]').forEach((b) => b.addEventListener('click', () => print()));
$$('.art-check input').forEach((c) => c.addEventListener('change', () => c.closest('.art-sec')?.classList.toggle('done', c.checked)));

// ---------- Rental listings (same API as the live site) ----------
const fmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const beds = (n) => (n === 0 ? 'Studio' : `${n} bed${n === 1 ? '' : 's'}`);
const baths = (n) => `${n} bath${n === 1 ? '' : 's'}`;
const addr = (a, unit) => `${unit ? `${a.streetAddress}, Unit ${unit}` : a.streetAddress}, ${a.city}, ${a.state} ${a.zip}`;
const okUrl = (u) => { try { const x = new URL(u, SITE_ROOT); return /^(https?|file):$/.test(x.protocol) ? x.toString() : null; } catch { return null; } };
const getJson = async (u) => { if (window.siteListings) return window.siteListings(u); const r = await fetch(u, { headers: { Accept: 'application/json' } }); let b = {}; try { b = await r.json(); } catch {} return { status: r.status, body: b }; };
const photo = (p, alt, cls, eager) => {
  const box = el('div', cls), u = p ? okUrl(p.url) : null;
  if (!u) { box.classList.add(cls + '--empty'); box.append(el('span', null, 'Photo coming soon')); return box; }
  const img = el('img', null, undefined, { src: u, alt: p?.description || alt, decoding: 'async' }); img.loading = eager ? 'eager' : 'lazy'; box.append(img); return box;
};

const L = $('[data-listings]');
if (L) {
  // data-max caps the page to a fixed showcase (no filters, no pagination); the filter form is optional.
  const max = Number(L.dataset.max) || 0;
  const url = L.dataset.listUrl, detail = L.dataset.detailPath, size = max || Number(L.dataset.pageSize) || 20;
  const form = $('[data-listings-form]', L), grid = $('[data-listings-grid]', L), status = $('[data-listings-status]', L), pager = $('[data-listings-pager]', L);
  const keys = ['minBeds', 'baths', 'minRent', 'maxRent', 'zip'];
  let page = 1, seq = 0;
  const fromUrl = () => { const p = new URLSearchParams(location.search); if (form) keys.forEach((k) => { const f = form.elements.namedItem(k); if (f) f.value = p.get(k) ?? ''; }); const n = Number(p.get('page')); page = !max && Number.isInteger(n) && n > 0 ? n : 1; };
  const params = () => { const p = new URLSearchParams(); if (form) keys.forEach((k) => { const v = form.elements.namedItem(k).value.trim(); if (v) p.set(k, v); }); return p; };
  const say = (t, tone = 'info') => { status.textContent = t; status.dataset.tone = tone; };
  const card = (x) => {
    const a = el('a', 'lcard', undefined, { href: `${detail}?id=${x.id}` });
    const first = [...(x.photos || [])].sort((p, q) => p.sortOrder - q.sortOrder)[0];
    a.append(photo(first, `Rental at ${x.address.streetAddress}`, 'lcard-photo'));
    const b = el('div', 'lcard-body');
    b.append(el('p', 'lcard-rent', `${fmt.format(x.rent)}/mo`));
    b.append(el('p', 'lcard-facts', [beds(x.beds), baths(x.baths), x.sqft ? `${x.sqft.toLocaleString('en-US')} sq ft` : ''].filter(Boolean).join(' · ')));
    b.append(el('p', 'lcard-addr', addr(x.address, x.unitNumber)));
    b.append(el('span', 'lcard-go', 'View details'));
    a.append(b); return a;
  };
  const pages = (total) => {
    pager.replaceChildren(); const last = Math.max(1, Math.ceil(total / size)); if (last <= 1) return;
    const btn = (n, label, dis, cur) => { const b = el('button', 'pager-btn', label, { type: 'button' }); b.disabled = dis; if (cur) b.setAttribute('aria-current', 'page'); b.setAttribute('aria-label', cur ? `Page ${n}, current page` : `Go to page ${n}`); b.addEventListener('click', () => { page = n; load(true); }); pager.append(b); };
    btn(page - 1, 'Previous', page <= 1);
    const ns = [1, page - 1, page, page + 1, last].filter((n, i, a) => n >= 1 && n <= last && a.indexOf(n) === i).sort((a, b) => a - b);
    ns.forEach((n, i) => { if (i > 0 && n - ns[i - 1] > 1) pager.append(el('span', 'pager-gap', '…')); btn(n, String(n), false, n === page); });
    btn(page + 1, 'Next', page >= last);
  };
  const load = async (scroll) => {
    const id = ++seq, p = params();
    const q = new URLSearchParams(p); if (page > 1) q.set('page', String(page));
    try { window.history.replaceState(null, '', location.pathname + (q.toString() ? `?${q}` : '')); } catch {}
    const api = new URLSearchParams(p); api.set('page', String(page)); api.set('pageSize', String(size));
    L.setAttribute('aria-busy', 'true'); L.dataset.state = 'loading'; say('Loading rentals…');
    try {
      const { status: s, body } = await getJson(`${url}?${api}`);
      if (id !== seq) return;
      if (s === 429) { say('Too many requests. Please wait a moment and try again.', 'error'); L.dataset.state = 'error'; return; }
      if (s >= 400 || !Array.isArray(body.success)) throw new Error(String(s));
      const list = max ? body.success.slice(0, max) : body.success, total = max ? list.length : body.recordCount ?? list.length;
      grid.replaceChildren(...list.map(card));
      L.dataset.state = list.length ? 'results' : 'empty';
      say(list.length ? `${total} rental${total === 1 ? '' : 's'} available` : '');
      if (max) pager.replaceChildren(); else pages(total);
      if (scroll) L.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch {
      if (id !== seq) return;
      grid.replaceChildren(); pager.replaceChildren(); L.dataset.state = 'error';
      say('We could not load the listings right now. Please try again shortly.', 'error');
    } finally { if (id === seq) L.removeAttribute('aria-busy'); }
  };
  form?.addEventListener('submit', (e) => { e.preventDefault(); page = 1; load(); });
  form?.addEventListener('reset', () => setTimeout(() => { page = 1; load(); }));
  $$('[data-listings-clear]', L).forEach((b) => b.addEventListener('click', () => form?.reset()));
  fromUrl(); load();
}

const D = $('[data-listing-detail]');
if (D) {
  const AMEN = { 1: 'All utilities included', 2: 'Water included', 3: 'Sewer included', 4: 'Trash included', 5: 'Gas included', 6: 'Electricity included', 7: 'Heat included', 8: 'Hot water included', 9: 'Internet included', 10: 'Lawn care included', 11: 'Dishwasher', 12: 'Electric range', 13: 'Garbage disposal', 14: 'Gas range', 15: 'Granite / quartz countertops', 16: 'Microwave', 17: 'Refrigerator', 18: 'Stainless steel appliances', 19: 'Washer/dryer hookups', 20: 'Washer/dryer in unit', 21: 'Air conditioning', 22: 'Ceiling fan', 23: 'Fireplace', 24: 'Basement', 25: 'Carpeted floors', 26: 'Furnished', 27: 'Hardwood floors', 28: 'Tile floors', 29: 'Vaulted ceilings', 30: 'Vinyl / laminate floors', 31: 'Walk-in closets', 32: 'Cable / satellite TV', 33: 'High-speed internet', 34: 'Intrusion alarm', 35: 'Balcony / patio', 36: 'Fenced yard', 37: 'Yard', 38: 'Garage', 39: 'Pet friendly', 40: 'Wheelchair access', 41: 'Waterfront property' };
  const FEAT = { 1: 'Laundry facilities', 2: 'Controlled access', 3: 'Security cameras', 4: 'Courtyard', 5: 'Fire pit', 6: 'Grill & picnic area', 7: 'Rooftop deck', 8: 'Bike storage', 9: 'EV charging', 10: 'Parking', 11: 'Storage', 12: '24-hour maintenance', 13: 'Business center', 14: 'Clubhouse', 15: 'Coffee bar', 16: 'Concierge', 17: 'Elevator', 18: 'On-site management', 19: 'Online portal & payments', 20: 'Package receiving', 21: 'Bike paths', 22: 'Boating', 23: 'Fitness center', 24: 'Game room', 25: 'Golf course', 26: 'Media room', 27: 'Playground / park', 28: 'Pool', 29: 'Spa / jacuzzi', 30: 'Sport court', 31: 'Tennis court', 32: 'Dog park', 33: 'Pet spa', 34: 'Smoke-free', 35: 'Public transportation' };
  const ALLOWED = new Set(['P', 'BR', 'UL', 'OL', 'LI', 'STRONG', 'B', 'EM', 'I', 'H3', 'H4']);
  const safeHtml = (target, html) => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const walk = (src, dst) => src.childNodes.forEach((n) => {
      if (n.nodeType === Node.TEXT_NODE) { dst.append(document.createTextNode(n.textContent ?? '')); return; }
      if (n.nodeType !== Node.ELEMENT_NODE) return;
      if (ALLOWED.has(n.tagName)) { const c = document.createElement(n.tagName.toLowerCase()); walk(n, c); dst.append(c); }
      else if (!['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT'].includes(n.tagName)) walk(n, dst);
    });
    walk(doc.body, target);
  };
  const api = D.dataset.apiUrl, apply = D.dataset.applyBase;
  const stateBox = $('[data-detail-state]', D), content = $('[data-detail-content]', D), mob = $('[data-detail-mobile]', D);
  const part = (k) => $(`[data-detail="${k}"]`, D);
  const fail = (m) => { stateBox.hidden = false; $('[data-detail-message]', stateBox).textContent = m; content.hidden = true; if (mob) mob.hidden = true; };
  const raw = new URLSearchParams(location.search).get('id') ?? '', id = /^\d+$/.test(raw) ? Number(raw) : 0;
  const tags = (k, ids, map) => { const names = (ids || []).map((i) => map[i]).filter(Boolean); if (names.length) part(k).replaceChildren(...names.map((n) => el('li', null, n))); else part(k + '-block').hidden = true; };
  const gallery = (x, label) => {
    const g = part('gallery'), list = [...(x.photos || [])].sort((a, b) => a.sortOrder - b.sortOrder).filter((p) => okUrl(p.url));
    if (!list.length) { g.append(el('div', 'ld-main-photo ld-main-photo--empty', 'Photos coming soon')); return; }
    const img = el('img', null, undefined, { alt: '', decoding: 'async' }), main = el('div', 'ld-main-photo'); main.append(img);
    const thumbs = list.map((p, i) => { const b = el('button', 'ld-thumb', undefined, { type: 'button', 'aria-label': `Show photo ${i + 1} of ${list.length}` }); b.append(el('img', null, undefined, { src: okUrl(p.url), alt: '', loading: 'lazy', decoding: 'async' })); b.addEventListener('click', () => show(i)); return b; });
    const show = (i) => { img.src = okUrl(list[i].url); img.alt = list[i].description || `Photo ${i + 1} of ${label}`; thumbs.forEach((t, j) => t.setAttribute('aria-current', String(i === j))); };
    g.append(main); if (list.length > 1) { const row = el('div', 'ld-thumbs'); row.append(...thumbs); g.append(row); } show(0);
  };
  const render = (x) => {
    const a = addr(x.address, x.unitNumber);
    document.title = `${a} | Propertelligent`;
    part('title').textContent = `${beds(x.beds)} rental in ${x.address.city}, ${x.address.state}`;
    part('address').textContent = a; part('rent').textContent = `${fmt.format(x.rent)}/mo`;
    const facts = part('facts'); const fact = (k, v) => { const d = el('div', 'ld-fact'); d.append(el('dt', null, k), el('dd', null, v)); facts.append(d); };
    fact('Bedrooms', x.beds === 0 ? 'Studio' : String(x.beds)); fact('Bathrooms', String(x.baths)); if (x.sqft) fact('Size', `${x.sqft.toLocaleString('en-US')} sq ft`); fact('Rent', `${fmt.format(x.rent)}/mo`);
    gallery(x, a);
    if (x.description?.trim()) safeHtml(part('description'), x.description); else part('description-block').hidden = true;
    if (x.terms?.trim()) part('terms').textContent = x.terms; else part('terms-block').hidden = true;
    tags('amenities', x.amenities, AMEN); tags('features', x.features, FEAT);
    const c = [x.contact?.name, x.contact?.phone].filter(Boolean); if (c.length) part('contact').textContent = c.join(' · '); else part('contact-block').hidden = true;
    $$('[data-apply]', D).forEach((b) => { b.href = `${apply}${x.id}`; });
    stateBox.hidden = true; content.hidden = false; if (mob) mob.hidden = false;
  };
  if (mob) mob.hidden = true;
  if (!id) fail('This listing link is not valid.');
  else (async () => {
    try {
      const { status: s, body } = await getJson(`${api}/${id}`);
      if (s === 404) return fail('This rental is no longer available. Browse our current listings instead.');
      if (s === 429) return fail('Too many requests. Please wait a moment and refresh.');
      if (s >= 400 || !body.success) throw new Error(String(s));
      render(body.success);
    } catch { fail('We could not load this listing right now. Please try again shortly.'); }
  })();
}

// ---------- Contact form (same API and proof-of-work check as the live site) ----------
$$('form[data-contact-form]').forEach((f) => {
  const enc = new TextEncoder();
  const sha = async (s) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s))), (b) => b.toString(16).padStart(2, '0')).join('');
  const solve = async (c) => { for (let n = 0; n <= c.maxNumber; n++) { if (await sha(`${c.salt}:${c.expires}:${n}`) === c.challenge) return n; if (n % 500 === 0) await new Promise((r) => setTimeout(r)); } throw new Error('unsolved'); };
  const json = async (r) => { try { return await r.json(); } catch { return {}; } };
  const st = $('[data-status]', f), btn = $('[data-submit]', f), label = $('[data-label]', btn), base = label.textContent;
  const done = f.closest('[data-contact]').querySelector('[data-success]'), counter = $('[data-counter]', f), msg = f.elements.namedItem('message');
  let ch = null;
  const prep = () => { ch = fetch(f.dataset.challengeUrl, { headers: { Accept: 'application/json' }, cache: 'no-store' }).then(async (r) => { const j = await json(r); if (!r.ok || !j.success) throw new Error('challenge'); const at = Date.now(); return { challenge: j.success, number: await solve(j.success), issuedAt: at }; }); ch.catch(() => { ch = null; }); };
  const ensure = () => { if (!ch && !NO_SERVER) prep(); };
  f.addEventListener('focusin', ensure, { once: true });
  msg.addEventListener('input', () => { if (counter) counter.textContent = String(msg.value.length); });
  const busy = (b) => { btn.disabled = b; btn.setAttribute('aria-busy', String(b)); label.textContent = b ? 'Sending…' : base; };
  const err = (m) => { st.textContent = m; st.hidden = false; };
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); st.hidden = true;
    if (!f.reportValidity()) return;
    if (NO_SERVER) { err('This is a preview, so the form does not send. It works on the live site.'); return; }
    busy(true);
    try {
      ensure();
      let c; try { c = await ch; } catch { throw new Error('We could not verify your browser. Please reload and try again.'); }
      const wait = 4500 - (Date.now() - c.issuedAt); if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      const d = new FormData(f);
      const payload = { fullName: String(d.get('fullName') ?? '').trim(), email: String(d.get('email') ?? '').trim(), units: String(d.get('units') ?? ''), reason: String(d.get('reason') ?? ''), message: String(d.get('message') ?? '').trim(), consent: d.get('consent') === 'on', website: String(d.get('website') ?? ''), captcha: { salt: c.challenge.salt, expires: c.challenge.expires, challenge: c.challenge.challenge, signature: c.challenge.signature, number: c.number } };
      const r = await fetch(f.dataset.submitUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) });
      ch = null;
      if (r.status === 429) throw new Error('Too many attempts. Please wait a minute and try again.');
      if (!r.ok) { const j = await json(r); const first = j.errors ? Object.values(j.errors).flat()[0] : undefined; throw new Error(first ?? 'Your message could not be sent. Please try again.'); }
      window.gtag?.('event', 'generate_lead', { form: 'contact', page_path: location.pathname });
      f.hidden = true; done.hidden = false; done.focus();
    } catch (x) { err(x instanceof Error ? x.message : 'Your message could not be sent. Please try again.'); busy(false); }
  });
});

// scroll reveal for the new blocks (site.js handles the original ones)
const io = 'IntersectionObserver' in window && new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
$$('.sol, .ben, .capcard, .pguide, .tcard, .dcard, .lib-group-title, .art-sec, .lcard').forEach((n, i, all) => {
  if (n.classList.contains('sr')) return;
  n.classList.add('sr');
  const sibs = [...n.parentElement.children].filter((c) => c.classList.contains('sr'));
  n.style.setProperty('--sd', Math.min(sibs.indexOf(n) * 70, 420) + 'ms');
  io ? io.observe(n) : n.classList.add('in');
});
})();

/* ---------- Ramla page: sample-question simulator (canned answers, no network) ---------- */
(() => {
  const log = document.getElementById('sim-log');
  if (!log) return;
  const add = (cls, html) => { const d = document.createElement('div'); d.className = 'msg ' + cls; d.innerHTML = html; log.append(d); log.scrollTop = log.scrollHeight; return d; };
  document.querySelectorAll('#sim .ask-btn').forEach((b) => b.addEventListener('click', () => {
    add('me', '');
    log.lastChild.textContent = b.dataset.q || b.textContent;
    const t = add('her typing', '<span class="dots" aria-label="Ramla is typing"><i></i><i></i><i></i></span>');
    setTimeout(() => {
      t.classList.remove('typing');
      if (b.dataset.a === 'chart') {
        t.innerHTML = '<p>Your expenses this year, by property:</p><div class="bars"><div class="bar c-portfolio"><span>259 Blair Shores</span><i style="width:100%"></i><span>$12,824</span></div><div class="bar c-tenants"><span>204 Runte Lakes</span><i style="width:75%"></i><span>$9,585</span></div><div class="bar c-rent"><span>598 Susan Plaza</span><i style="width:41%"></i><span>$5,268</span></div></div>';
      } else {
        t.textContent = b.dataset.a;
      }
      log.scrollTop = log.scrollHeight;
    }, 900);
    b.disabled = true;
  }));
})();

// Hero design options for client review. One markup, three looks:
// ?hero=1 photo, ?hero=2 light (default), ?hero=3 split. The switch shows only on links that carry ?hero=.
(() => {
  const hero = document.querySelector('[data-vhero]');
  if (!hero) return;
  const looks = { 1: 'photo', 2: 'light', 3: 'split' };
  const bar = document.querySelector('[data-hero-review]');
  const apply = (n) => {
    Object.values(looks).forEach((v) => hero.classList.remove('vhero--' + v));
    hero.classList.add('vhero--' + looks[n]);
    bar?.querySelectorAll('[data-hero-set]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.heroSet === String(n))));
  };
  const asked = new URLSearchParams(location.search).get('hero');
  apply(looks[asked] ? asked : (looks[hero.dataset.heroDefault] ? hero.dataset.heroDefault : '2'));
  if (!asked || !bar) return;
  bar.hidden = false;
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('[data-hero-set]');
    if (!b) return;
    apply(b.dataset.heroSet);
    const url = new URL(location.href);
    url.searchParams.set('hero', b.dataset.heroSet);
    try { window.history.replaceState(null, '', url); } catch {}
  });
})();

;
// v2.js: behaviour for the v2 site.
//   1. hero background video and headline entrance (homepage)
//   2. platform carousel with smooth auto-scroll (homepage)
//   3. smooth scroll-reveal for the v2 homepage blocks
//   4. calm text-only reveals for the homepage (client: audience is 40+, only text should move)
// The header, Ramla chat, tour video, FAQ and the inner-page reveals are handled by site.js and extra.js.
// Animations run for every visitor, as the client asked; the carousel keeps a pause button.
(() => {
  const EASE = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); // ease-in-out cubic

  // ---------- 1. hero: background video loop + headline entrance ----------
  const hero = document.querySelector('[data-v2-hero]');
  if (hero) {
    // the loop plays only while the hero is on screen, which saves battery further down the page
    const vid = hero.querySelector('.v2-hero__video');
    if (vid) {
      const play = () => { const p = vid.play(); if (p && p.catch) p.catch(() => {}); };
      vid.addEventListener('canplay', () => hero.classList.add('has-video'), { once: true });
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(([e]) => { if (e.isIntersecting) play(); else vid.pause(); }, { threshold: 0.05 }).observe(hero);
      } else play();
    }
    // headline words rise in one after another: wrap each word, keep the accent span intact
    const h1 = hero.querySelector('h1');
    if (h1) {
      let k = 0;
      const wrap = (node) => {
        [...node.childNodes].forEach((n) => {
          if (n.nodeType === 3) {
            const frag = document.createDocumentFragment();
            n.textContent.split(/(\s+)/).forEach((part) => {
              if (!part) return;
              if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
              const w = document.createElement('span');
              w.className = 'v2-w'; w.style.setProperty('--i', k++); w.textContent = part;
              frag.appendChild(w);
            });
            n.replaceWith(frag);
          } else if (n.nodeType === 1) wrap(n);
        });
      };
      wrap(h1);
      hero.style.setProperty('--words', k);
      hero.classList.add('is-split');
    }
  }

  // ---------- 2. platform carousel ----------
  const car = document.querySelector('[data-v2-carousel]');
  if (car) {
    const track = car.querySelector('.v2-track');
    const slides = [...track.children];
    const tabs = [...document.querySelectorAll('[data-v2-go]')];
    const prev = document.querySelector('[data-v2-prev]');
    const next = document.querySelector('[data-v2-next]');
    const pauseBtn = document.querySelector('[data-v2-pause]');
    const AUTO = 4500;          // time on each card
    let cur = -1, gliding = false, anim = 0;

    const offset = (i) => Math.min(slides[i].offsetLeft - slides[0].offsetLeft, track.scrollWidth - track.clientWidth);
    const mark = (i) => {
      if (i === cur) return;
      cur = i;
      slides.forEach((s, k) => s.classList.toggle('is-current', k === i));
      tabs.forEach((t, k) => t.setAttribute('aria-pressed', String(k === i)));
      if (prev) prev.disabled = i === 0;
      if (next) next.disabled = i === slides.length - 1;
    };

    // Our own eased scroll instead of scrollTo({behavior:'smooth'}): it is the same speed in every
    // browser, and snapping is switched off while it runs so the two never fight.
    const glide = (to, i) => {
      cancelAnimationFrame(anim);
      const from = track.scrollLeft, dist = to - from;
      mark(i);
      if (Math.abs(dist) < 2) return;
      const dur = Math.min(1100, 650 + Math.abs(dist) * 0.25);
      const t0 = performance.now();
      gliding = true;
      track.classList.add('is-gliding');
      const step = (now) => {
        const k = Math.min((now - t0) / dur, 1);
        track.scrollLeft = from + dist * EASE(k);
        if (k < 1) { anim = requestAnimationFrame(step); return; }
        track.classList.remove('is-gliding');
        requestAnimationFrame(() => { gliding = false; });
      };
      anim = requestAnimationFrame(step);
    };
    const go = (i) => { i = Math.max(0, Math.min(slides.length - 1, i)); glide(offset(i), i); };

    // auto-scroll: the next card every few seconds, back to the first after the last.
    // It waits while a finger or mouse button is down on the cards, while the section is off screen
    // or the tab is hidden, and stops for good when the pause button is pressed.
    let timer = 0, stopped = false, dragging = false, onScreen = false;
    const schedule = () => {
      clearTimeout(timer);
      if (stopped) return;
      timer = setTimeout(() => {
        if (!dragging && onScreen && !document.hidden) go(cur >= slides.length - 1 ? 0 : cur + 1);
        schedule();
      }, AUTO);
    };

    let raf = 0;
    track.addEventListener('scroll', () => {
      if (gliding) return;
      schedule(); // the visitor is scrolling by hand: give them a full interval before moving on
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const x = track.scrollLeft;
        if (x >= track.scrollWidth - track.clientWidth - 4) return mark(slides.length - 1);
        let best = 0, d = Infinity;
        slides.forEach((s, k) => { const dd = Math.abs(offset(k) - x); if (dd < d) { d = dd; best = k; } });
        mark(best);
      });
    }, { passive: true });

    const hold = () => { dragging = true; cancelAnimationFrame(anim); track.classList.remove('is-gliding'); gliding = false; };
    const release = () => { if (dragging) { dragging = false; schedule(); } };
    track.addEventListener('pointerdown', hold, { passive: true });
    track.addEventListener('touchstart', hold, { passive: true });
    addEventListener('pointerup', release, { passive: true });
    addEventListener('pointercancel', release, { passive: true });
    addEventListener('touchend', release, { passive: true });

    const setStopped = (v) => {
      stopped = v;
      if (pauseBtn) {
        pauseBtn.setAttribute('aria-pressed', String(v));
        pauseBtn.setAttribute('aria-label', v ? 'Resume automatic scrolling' : 'Pause automatic scrolling');
      }
      schedule();
    };
    if (pauseBtn) { pauseBtn.hidden = false; pauseBtn.addEventListener('click', () => setStopped(!stopped)); }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; }, { threshold: 0.2 }).observe(car);
    } else onScreen = true;
    document.addEventListener('visibilitychange', () => { if (!document.hidden) schedule(); });

    prev?.addEventListener('click', () => { go(cur - 1); schedule(); });
    next?.addEventListener('click', () => { go(cur + 1); schedule(); });
    tabs.forEach((t, k) => t.addEventListener('click', () => { go(k); schedule(); }));
    // a click on a dimmed neighbour brings it forward instead of following its link
    slides.forEach((s, k) => s.addEventListener('click', (e) => { if (k !== cur) { e.preventDefault(); go(k); schedule(); } }));
    addEventListener('resize', () => { if (cur >= 0) track.scrollLeft = offset(cur); }, { passive: true });
    mark(0);
    schedule();
  }

  // ---------- 3. scroll reveal for the v2 homepage blocks ----------
  // Uses the site's .sr / .in classes (see the "motion" block at the end of v2.css).
  if (document.querySelector('.v2-platform')) {
    const groups = [
      ['.v2-head, .v2-tabs', ''],
      ['.v2-step, .v2-sol, .v2-note, .v2-qa, .v2-help, .v2-chat, .v2-video__facts li, .v2-testi__card', ''],
      ['.v2-track', 'sr-zoom'], // the tour video frame is already revealed by site.js
    ];
    const tagged = [];
    groups.forEach(([sel, cls]) => document.querySelectorAll(sel).forEach((el) => {
      if (el.closest('.v2-hero') || el.classList.contains('sr')) return;
      el.classList.add('sr');
      if (cls) el.classList.add(cls);
      const sibs = [...el.parentElement.children].filter((c) => c.classList.contains('sr'));
      el.style.setProperty('--sd', Math.min(sibs.indexOf(el) * 100, 500) + 'ms');
      tagged.push(el);
    }));
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => es.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
      tagged.forEach((el) => io.observe(el));
    } else tagged.forEach((el) => el.classList.add('in'));
  }
})();


// ---------- 4. homepage: text-only reveals ----------
// Only text moves: section labels fade in, headings rise in word by word, intro lines follow.
// Cards, images, the video frame and the sections themselves stay still. Each plays once.
(() => {
  const main = document.getElementById('main');
  if (!main || !document.querySelector('.v2-platform')) return;
  // undo the block reveals that site.js, extra.js and section 3 put on the homepage
  main.querySelectorAll('.sr').forEach((el) => {
    el.classList.remove('sr', 'sr-zoom', 'sr-left', 'sr-right', 'in');
    el.style.removeProperty('--sd');
  });
  const heads = [...main.querySelectorAll('.v2-head, .v2-banner__copy')].filter((h) => !h.closest('.v2-hero'));
  const splitWords = (el) => {
    let k = 0;
    const walk = (node) => [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          const w = document.createElement('span'); w.className = 'v2-tw';
          const i = document.createElement('span'); i.className = 'v2-tw__i'; i.textContent = part;
          i.style.setProperty('--w', k++);
          w.appendChild(i); frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
    walk(el);
    return k;
  };
  heads.forEach((h) => {
    const title = h.querySelector('h2');
    const words = title ? splitWords(title) : 0;
    h.style.setProperty('--words', words);
    h.classList.add('v2-txt');
  });
  if (!('IntersectionObserver' in window)) { heads.forEach((h) => h.classList.add('is-in')); return; }
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -12% 0px', threshold: 0.2 });
  heads.forEach((h) => io.observe(h));
})();
