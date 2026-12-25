/* Parshwa Panchiwala, portfolio: page behaviour. No cookies. Kept in the browser: the time the site was last open here (below and in intro.js),
   so the opening plays once per visit. Visits are counted without names by count.js, loaded at the end of this file. */
import { mountPortrait } from './portrait.js?v=23';   /* ?v= changes with each release, so a browser never mixes an old cached file with new pages */

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const film = /[?&]film/.test(location.search);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* v19: the styles of the home page below the first screen (the two drawings, the doors, the face at Contact) are added here, after the
   first paint, so they never hold it back; without scripts a <noscript> link at the end of index.html loads the same file */
if ($('#buildFig') && !$('link[href*="rooms.css"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'assets/css/rooms.css?v=23'; document.head.appendChild(l); }

/* a note for engineers who open DevTools */
if ($('#bench')) try {
  console.log('%cParshwa Panchiwala%c\nThe 3D face is a raw WebGL2 point cloud: photo + depth map, 3-pixel central-difference normals, no 3D libraries.\nThe bench runs a simplified browser copy of lra/guard.py from the demo build. No cookies. Visits are counted without names.',
    'background:#d8b56e;color:#0a0a0b;font-weight:700;padding:3px 8px;border-radius:2px', 'color:#86847f;line-height:1.6');
} catch (e) {}

/* smooth scrolling on desktop only; phones keep their own scrolling */
/* it loads on the first wheel, key or touch of the page, so the first paint never pays for it */
if (fine && !reduce && !film) {
  const startSmooth = () => {
    ['wheel', 'keydown', 'pointerdown'].forEach(t => removeEventListener(t, startSmooth));
    const sc = document.createElement('script'); sc.src = new URL('../vendor/lenis.min.js', import.meta.url).href;
    sc.onload = () => {
      if (!window.Lenis) return;
      const lenis = new window.Lenis({ lerp: .11, wheelMultiplier: .95, anchors: { offset: -72 } });
      const raf = t => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf);
      window.__lenis = lenis;
    };
    document.head.appendChild(sc);
  };
  ['wheel', 'keydown', 'pointerdown'].forEach(t => addEventListener(t, startSmooth, { once: true, passive: true }));
}

/* nav turns solid once the page moves; a thin line under it shows how far you have read */
const nav = $('#nav'), line = $('#scrollLine');
const onScroll = () => {
  if (nav) nav.classList.toggle('solid', scrollY > 30);
  if (line) { const h = document.documentElement.scrollHeight - innerHeight; line.style.transform = `scaleX(${h > 0 ? Math.min(1, Math.max(0, scrollY / h)).toFixed(4) : 0})`; }
};
addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll, { passive: true }); onScroll();

/* phone menu */
const menuBtn = $('#menuBtn'), menu = $('#menu');
if (menuBtn && menu) {
  const set = open => { menuBtn.setAttribute('aria-expanded', open); menuBtn.textContent = open ? 'Close' : 'Menu'; menu.classList.toggle('open', open); if (open) menu.querySelector('a').focus(); };
  menuBtn.addEventListener('click', () => set(menuBtn.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('open')) { set(false); menuBtn.focus(); } });
}

/* two speeds: the 30-second brief, or every technical layer opened */
{
  const btns = $$('[data-depth-set]');
  btns.forEach(b => b.addEventListener('click', () => {
    document.documentElement.dataset.mode = b.dataset.depthSet;
    btns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  }));
}

/* hero: the 3D point-cloud face, tuned to read like the photo (natural colour, soft rim, every pixel a point) */
const hero = $('#hero'), canvas = $('#portrait'), visual = $('#heroVisual');
const introMode = document.documentElement.classList.contains('intro');   /* once per visit: the cold open plays, then docks this same canvas */
/* v21: every page notes when the site was last open, so the opening waits for the next visit (30 minutes away); intro.js notes it when the opening ends */
const seenNow = () => { try { localStorage.setItem('pp-intro', Date.now()); } catch (e) {} };
if (!introMode) seenNow();
addEventListener('pagehide', seenNow); document.addEventListener('visibilitychange', () => { if (document.hidden) seenNow(); });
let portrait = null, faceDock = () => {};   /* v19: set below; called once the face exists */
const ready = () => hero && hero.classList.add('ready');
if (canvas && visual) {
  const wide = matchMedia('(min-width: 861px)').matches;
  const noGL = () => { document.documentElement.classList.add('no-webgl'); ready(); };
  const q = new URLSearchParams(location.search), num = (k, d) => (q.has(k) ? +q.get(k) : d);   /* ?tint=… only for tuning screenshots */
  /* the face starts once the page has painted, so the words never wait for the GPU */
  const start = () => {
    try {
      const hd = q.has('hd') ? q.get('hd') === '1' : wide;   /* desktops get the sharper maps (full-size photo); phones keep the light ones */
      portrait = mountPortrait(canvas, {
        ...(hd ? { color: 'assets/img/portrait_hd_color.webp', depth: 'assets/img/portrait_hd_depth.webp', smooth: 2 } : {}),
        offsetX: 0, offsetY: wide ? .03 : .01, fill: wide ? .94 : .84, size: num('size', hd ? 3.6 : 5.6), debug: film,
        ambient: num('amb', hd ? .52 : .2), tint: num('tint', .05), warm: [1.0, .78, .5], cool: [.32, .36, .44], rim: [.2, .32, .3],
        step: 1, dust: wide ? 60 : 32, reduce, intro: 3.1, sweepEvery: 12, sweepDur: 2.0,
        onReady: () => { if (film) document.title = 'READY'; }
      });
      window.__portrait = portrait;
    } catch (e) { portrait = null; }
    if (!portrait) noGL(); else canvas.addEventListener('portrait-failed', noGL);
    faceDock();
    if (introMode) import('./intro.js?v=23').then(m => m.runIntro({ portrait, visual, hero, early: window.__introVideo, onDock: ready }))
      .catch(() => { document.documentElement.classList.remove('intro'); ready(); });
  };
  const idleStart = () => (window.requestIdleCallback ? requestIdleCallback(start, { timeout: 700 }) : setTimeout(start, 60));
  if (film || introMode || document.readyState === 'complete') start(); else addEventListener('load', idleStart, { once: true });
  if (!film && !introMode) setTimeout(ready, reduce ? 0 : 400);

  const hint = $('#hint'); let played = 0;
  if (hint) hint.textContent = fine ? 'Move to light · Hover for depth lens · Click to scatter' : 'Drag on the face to light it. Tap to scatter.';
  canvas.setAttribute('aria-label', fine
    ? "Parshwa's face as a 3D cloud of light points. Move the pointer to light it, hover to inspect the 3D depth surface, and click to scatter it."
    : "Parshwa's face as a 3D cloud of light points. Drag on it to light it, and tap to scatter it.");
  const playedWith = () => { if (++played > 40 && hint) hint.classList.add('gone'); };
  canvas.addEventListener('pointermove', playedWith, { passive: true });
  canvas.addEventListener('click', () => { portrait && portrait.burst(1); played += 20; playedWith(); });
  const touch = (e, on) => { const p = e.touches && e.touches[0]; if (portrait && p && on) portrait.touch(p.clientX, p.clientY, true); else if (portrait) portrait.touch(0, 0, false); };
  canvas.addEventListener('touchstart', e => touch(e, true), { passive: true });
  canvas.addEventListener('touchmove', e => touch(e, true), { passive: true });
  canvas.addEventListener('touchend', e => touch(e, false), { passive: true });

  /* the view buttons under the face: Cloud, Depth, Scan, and a sweep or the intro on demand */
  const views = $$('[data-gl-mode]');
  views.forEach(b => b.addEventListener('click', () => {
    if (!portrait) return;
    portrait.setMode(b.dataset.glMode);
    views.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    played += 20; playedWith();
  }));
  $('#glSweep')?.addEventListener('click', () => portrait && portrait.sweep());
  $('#glReplay')?.addEventListener('click', () => portrait && portrait.replay());
  if (reduce) $$('#glSweep, #glReplay, .gl-sep').forEach(el => { el.hidden = true; });

  /* scrolling away: the face rises off like paper lanterns.
     v19, wide screens: the same canvas (one WebGL context) then waits, unseen and not drawing, until Contact comes near,
     and re-forms there beside the invitation. The scroll work runs only while the first screen or Contact is near, never in between;
     phones, reduced motion and no WebGL keep the v18 page. While the tour runs, the face stays home. */
  if (!reduce && hero) {
    const slot = $('#contactFace'), home = canvas.parentElement, root = document.documentElement;
    const wideQ = matchMedia('(min-width: 1000px)');
    const clamp = v => Math.min(1, Math.max(0, v));
    let where = home, near = { hero: true, contact: false }, on = false, lagNow = 0;
    const dockable = () => !!(slot && portrait && wideQ.matches && !film && !root.classList.contains('no-webgl'));
    const place = () => {
      if (!portrait || root.classList.contains('intro')) return;
      const hr = hero.getBoundingClientRect();
      const to = dockable() && hr.bottom <= 0 && near.contact && !document.body.classList.contains('tour-on') ? slot : home;
      if (to !== where) { to === home ? home.prepend(canvas) : slot.appendChild(canvas); where = to; }
      if (where === home) {
        portrait.setScatter(clamp(-hr.top / (hr.height * .8)));
        /* wide screens: the face hangs back a little as the page moves, so it dissolves in view instead of sliding away */
        const lag = dockable() && hr.bottom > 0 ? Math.round(Math.max(0, -hr.top) * .3) : 0;
        if (lag !== lagNow) { home.style.transform = lag ? `translate3d(0,${lag}px,0)` : ''; lagNow = lag; }
      }
      else {   /* gathers as Contact rises: whole once the face's top is a little above the middle of the window, or at the end of the page */
        const r = slot.getBoundingClientRect(), end = scrollY + innerHeight >= root.scrollHeight - 2;
        const k = end ? 1 : clamp((innerHeight - r.top) / (innerHeight * .58));
        portrait.setScatter(1 - k * k * (3 - 2 * k));
      }
    };
    const watch = () => { const want = near.hero || near.contact; if (want === on) return; on = want; on ? addEventListener('scroll', place, { passive: true }) : removeEventListener('scroll', place); };
    const contact = $('#contact');
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => { es.forEach(e => { near[e.target === hero ? 'hero' : 'contact'] = e.isIntersecting; }); watch(); place(); }, { rootMargin: '30% 0px' });
      io.observe(hero); if (contact) io.observe(contact);
    } else { near.contact = true; watch(); }
    const recheck = () => { root.classList.toggle('face-dock', dockable()); place(); };
    faceDock = recheck; if (portrait) recheck();
    wideQ.addEventListener('change', recheck);
    canvas.addEventListener('portrait-failed', () => setTimeout(recheck));   /* after the page has marked itself no-webgl */
    document.addEventListener('intro-done', place);
    addEventListener('resize', () => { if (on) place(); }, { passive: true });
    /* the tour wins: while it runs the face stays in the first screen */
    new MutationObserver(() => { if (on) place(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }
} else if (hero) ready();

/* the guide: an AI avatar that tours the page. Its code, voice and pictures load only when asked for */
{
  const btn = $('#tourStart');
  if (btn) {
    btn.hidden = false;
    const tour = () => import('./tour.js?v=23');
    btn.addEventListener('click', () => { btn.classList.add('busy'); tour().then(m => m.start()).catch(() => {}).finally(() => btn.classList.remove('busy')); });
    /* after the first opening in this browser, the avatar says hello once (silent unless sound was turned on there); on later visits the opening plays without the card */
    document.addEventListener('intro-done', e => { if (!reduce && !(e.detail && e.detail.again)) setTimeout(() => tour().then(m => m.greet({ sound: !!(e.detail && e.detail.sound) })).catch(() => {}), 1500); }, { once: true });
    if (/[?&]tour=1/.test(location.search)) addEventListener('load', () => tour().then(m => m.greet({})), { once: true });
  }
}

/* one-time reveals that carry meaning: the check, the test bars */
{
  const els = $$('[data-play]');
  if (reduce || !('IntersectionObserver' in window)) els.forEach(el => el.classList.add('play'));
  else {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('play'); io.unobserve(e.target); } }), { threshold: .35 });
    els.forEach(el => io.observe(el));
  }
}

/* v19, What I build: the drawing beside the four rows shows the row in view, or the one under the pointer */
{
  const fig = $('#buildFig'), rows = $$('#build .offer-row');
  if (fig && rows.length) {
    const show = i => { if (i < 0) return; fig.dataset.state = String(i + 1); rows.forEach((r, k) => r.classList.toggle('is-on', k === i)); };
    /* only a pointer that really moves picks a row; rows sliding under a still pointer while the page scrolls do not */
    rows.forEach((r, i) => { r.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) show(i); }); r.addEventListener('focusin', () => show(i)); });
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) show(rows.indexOf(e.target)); }), { rootMargin: '-38% 0px -56% 0px' });
      rows.forEach(r => io.observe(r));
    }
    show(0);
  }
}

/* v19, How I test: the picture plays once as it comes into view, then rests on its last frame */
{
  const pf = $('#proofFig');
  if (pf && !reduce && 'IntersectionObserver' in window) {
    pf.classList.add('armed');
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { pf.classList.add('play'); io.disconnect(); } }, { threshold: .5 });
    io.observe(pf);
  }
}

/* small live demos inside projects: their code loads only when the project is shown */
{
  const demos = $$('[data-demo="pathfind"]');
  if (demos.length) {
    const load = el => import('./pathfind.js?v=23').then(m => m.mount(el)).catch(() => {});
    const showing = el => el.getClientRects().length > 0 && getComputedStyle(el).visibility === 'visible';
    document.addEventListener('case-open', e => { const d = e.detail && e.detail.querySelector('[data-demo="pathfind"]'); if (d) load(d); });
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && showing(e.target)) { io.unobserve(e.target); load(e.target); } }), { rootMargin: '200px 0px' });
      demos.forEach(d => io.observe(d));
    } else demos.filter(showing).forEach(load);
  }
}

/* drawn scenes and real recordings inside projects: their code, styles, posters and video load only when the project is shown */
{
  const items = $$('[data-scene], video[data-case-video]');
  if (items.length) {
    const go = el => import('./scenes.js?v=23').then(m => m.mount(el)).catch(() => {});
    const showing = el => el.getClientRects().length > 0 && getComputedStyle(el).visibility === 'visible';
    document.addEventListener('case-open', e => { e.detail && e.detail.querySelectorAll('[data-scene], video[data-case-video]').forEach(go); });
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && showing(e.target)) { io.unobserve(e.target); go(e.target); } }), { rootMargin: '200px 0px' });
      items.forEach(d => io.observe(d));
    } else items.filter(showing).forEach(go);
  }
}

/* the casebook: pick a project in the ledger and it opens beside the list (wide screens) or under its row (phones) */
{
  const book = $('#casebook');
  if (book) {
    const rows = $$('.case-row', book), wide = matchMedia('(min-width:1000px)');
    const panel = r => document.getElementById(r.getAttribute('aria-controls'));
    const isOpen = r => r.getAttribute('aria-expanded') === 'true';
    const set = (r, on) => { const x = panel(r), was = x.classList.contains('on'); r.setAttribute('aria-expanded', String(on)); x.classList.toggle('on', on); if (on && !was) document.dispatchEvent(new CustomEvent('case-open', { detail: x })); };
    const pick = r => rows.forEach(x => set(x, x === r));          /* wide: exactly one project is open */
    /* a project taller than the window sticks higher up, so its last line can still be reached */
    const fit = () => { if (!wide.matches) return; const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav')) || 70;
      $$('.case-ex', book).forEach(x => { x.style.top = Math.min(nav + 18, innerHeight - x.offsetHeight - 14) + 'px'; }); };
    addEventListener('resize', fit, { passive: true }); addEventListener('load', fit); fit();
    if ('ResizeObserver' in window) { const ro = new ResizeObserver(fit); $$('.case-ex', book).forEach(x => ro.observe(x)); }   /* a picture loads, or the technical notes open */
    let wait, hot = null, px = -1, py = -1;
    addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; }, { passive: true });   /* runs after the rows' own listeners */
    rows.forEach((r, i) => {
      r.addEventListener('click', () => { if (wide.matches) pick(r); else set(r, !isOpen(r)); });
      /* resting the mouse on a row previews it; a row that only slides under a still pointer while the page scrolls does not */
      r.addEventListener('pointermove', e => {
        const moved = e.clientX !== px || e.clientY !== py;      /* the pointer itself moved; the page did not just slide under it */
        if (!moved || e.pointerType !== 'mouse' || !wide.matches || isOpen(r) || hot === r) return;
        hot = r; clearTimeout(wait); wait = setTimeout(() => { hot = null; pick(r); }, 120);
      });
      r.addEventListener('pointerleave', () => { if (hot === r) { hot = null; clearTimeout(wait); } });
      r.addEventListener('keydown', e => {
        const to = e.key === 'ArrowDown' ? rows[i + 1] : e.key === 'ArrowUp' ? rows[i - 1] : e.key === 'Home' ? rows[0] : e.key === 'End' ? rows[rows.length - 1] : null;
        if (!to) return;
        e.preventDefault(); to.focus(); if (wide.matches) pick(to);
      });
    });
    wide.addEventListener('change', () => { if (wide.matches) pick(rows.find(isOpen) || rows[0]); });
    /* a link such as #case-stock opens that project */
    const fromHash = () => {
      const el = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
      const r = el && el.closest('#casebook') && (el.matches('.case-row') ? el : document.getElementById(el.getAttribute('aria-labelledby') || ''));
      if (!r) return;
      if (wide.matches) pick(r); else { set(r, true); r.scrollIntoView({ block: 'start' }); }
    };
    addEventListener('hashchange', fromHash); fromHash();
  }
}

/* demo videos load as they come near and play only while on screen */
{
  const vids = $$('video[data-auto]');
  const load = v => { const src = v.querySelector('source[data-src]'); if (src) { src.src = src.dataset.src; src.removeAttribute('data-src'); v.load(); } };
  if (vids.length && 'IntersectionObserver' in window) {
    const near = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { load(e.target); near.unobserve(e.target); } }), { rootMargin: '600px 0px' });
    const vis = new IntersectionObserver(es => es.forEach(e => { const v = e.target;
      if (e.isIntersecting && e.intersectionRatio > .35 && !reduce) { load(v); v.play().catch(() => {}); } else v.pause(); }), { threshold: [0, .35, .6] });
    vids.forEach(v => { near.observe(v); vis.observe(v); });
  } else vids.forEach(load);
}

/* before and after photo */
$$('.compare').forEach(cmp => {
  const r = cmp.querySelector('input'); if (!r) return;
  const set = () => cmp.style.setProperty('--pos', r.value + '%'); r.addEventListener('input', set); set();
});

/* copy buttons */
$$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
  const t = b.dataset.copy, out = b.closest('.contact, .strip')?.querySelector('.copied'), label = b.textContent;
  let ok = false;
  try { await navigator.clipboard.writeText(t); ok = true; } catch (e) { ok = false; }
  if (out) out.textContent = ok ? 'Email copied.' : 'Select and copy: ' + t;
  else { b.textContent = ok ? 'Copied' : t; setTimeout(() => { b.textContent = label; }, 2200); }
  if (out) setTimeout(() => { out.textContent = ''; }, 3200);
}));

/* test groups: a bar under each, as long as its share of the 108 tests */
{
  const cats = $('#cats');
  if (cats) {
    const fill = () => {
      const rows = $$('.cat summary', cats); if (!rows.length) return false;
      const n = rows.map(r => +(r.querySelector('em')?.textContent || 0)), max = Math.max(...n, 1);
      rows.forEach((r, i) => r.style.setProperty('--w', (n[i] / max).toFixed(3)));
      return true;
    };
    if (!fill()) new MutationObserver((m, o) => { if (fill()) o.disconnect(); }).observe(cats, { childList: true });
  }
}

/* v23: "Ask the site". The box and its list of quotes load only when someone opens it (the button, "/" or Ctrl/Cmd+K) */
{
  const btn = $('#askBtn');
  if (btn && 'showModal' in document.createElement('dialog')) {
    btn.hidden = false;
    const open = from => import('./ask.js?v=23').then(m => m.openAsk(from)).catch(() => {});
    btn.addEventListener('click', () => open(btn));
    addEventListener('keydown', e => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName) || (e.target && e.target.isContentEditable);
      const slash = e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !typing, k = (e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey) && !e.altKey;
      if ((slash || k) && !document.documentElement.classList.contains('intro') && !$('dialog[open]')) { e.preventDefault(); open(btn); }
    });
  }
}

/* v20: the visit counter comes last, once the page is loaded and the browser is idle. If it does not load or answer, nothing here notices */
{
  const go = () => { const f = () => import('./count.js?v=20').catch(() => {}); window.requestIdleCallback ? requestIdleCallback(f, { timeout: 2500 }) : setTimeout(f, 200); };
  if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
}

/* v20: the small form at Contact loads when the page is scrolled near it */
if ($('#leave') && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); import('./hello.js?v=23').catch(() => {}); } }, { rootMargin: '900px' });
  io.observe($('#contact'));
}
