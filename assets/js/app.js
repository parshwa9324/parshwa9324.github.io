/* Parshwa Panchiwala, portfolio: page behaviour. No tracking, no cookies. The only thing kept is one local flag
   (set in intro.js) that remembers the opening was seen; it never leaves the browser. */
import { mountPortrait } from './portrait.js?v=14';   /* ?v= changes with each release, so a browser never mixes an old cached file with new pages */

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const film = /[?&]film/.test(location.search);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* a note for engineers who open DevTools */
if ($('#bench')) try {
  console.log('%cParshwa Panchiwala%c\nThe 3D face is a raw WebGL2 point cloud: photo + depth map, 3-pixel central-difference normals, no 3D libraries.\nThe bench runs a simplified browser copy of lra/guard.py from the demo build. No cookies, no trackers.',
    'background:#ffb85c;color:#090d14;font-weight:700;padding:3px 8px;border-radius:2px', 'color:#9eaab6;line-height:1.6');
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
const introMode = document.documentElement.classList.contains('intro');   /* first visit: the cold open plays, then docks this same canvas */
let portrait = null;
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
        offsetX: 0, offsetY: wide ? .02 : .01, fill: wide ? .8 : .84, size: num('size', hd ? 3.6 : 5.6), debug: film,
        ambient: num('amb', hd ? .52 : .2), tint: num('tint', .05), warm: [1.0, .78, .5], cool: [.32, .36, .44], rim: [.2, .32, .3],
        step: 1, dust: wide ? 60 : 32, reduce, intro: 3.1, sweepEvery: 12, sweepDur: 2.0,
        onReady: () => { if (film) document.title = 'READY'; }
      });
      window.__portrait = portrait;
    } catch (e) { portrait = null; }
    if (!portrait) noGL(); else canvas.addEventListener('portrait-failed', noGL);
    if (introMode) import('./intro.js?v=14').then(m => m.runIntro({ portrait, visual, hero, early: window.__introVideo, onDock: ready }))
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

  /* scrolling away: the face rises off like paper lanterns */
  if (!reduce) {
    const onLift = () => {
      if (!portrait || !hero) return;
      const r = hero.getBoundingClientRect(), p = Math.min(1, Math.max(0, -r.top / (r.height * .8)));
      portrait.setScatter(p);
    };
    addEventListener('scroll', onLift, { passive: true });
  }
} else if (hero) ready();

/* the guide: an AI avatar that tours the page. Its code, voice and pictures load only when asked for */
{
  const btn = $('#tourStart');
  if (btn) {
    btn.hidden = false;
    const tour = () => import('./tour.js?v=14');
    btn.addEventListener('click', () => { btn.classList.add('busy'); tour().then(m => m.start()).catch(() => {}).finally(() => btn.classList.remove('busy')); });
    /* after the first-visit opening, the avatar says hello once (silent unless sound was turned on there) */
    document.addEventListener('intro-done', e => { if (!reduce) setTimeout(() => tour().then(m => m.greet({ sound: !!(e.detail && e.detail.sound) })).catch(() => {}), 1500); }, { once: true });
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

/* project card on the home page: the check, or the real demo video */
$$('.media-switch').forEach(sw => {
  const root = sw.closest('.proj-media'), btns = $$('[data-show]', sw);
  btns.forEach(b => b.addEventListener('click', () => {
    btns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    $$('[data-panel]', root).forEach(p => { p.hidden = p.dataset.panel !== b.dataset.show; });
    const v = root.querySelector('[data-panel="video"] video');
    if (v && b.dataset.show !== 'video') v.pause();
  }));
});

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
