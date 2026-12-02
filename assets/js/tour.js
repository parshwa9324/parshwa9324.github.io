/* Parshwa Panchiwala, portfolio v13: the guide. An AI avatar (AI-edited portrait, AI voice, both labelled) walks the page.
   Opt-in only: nothing here loads or makes a sound until the visitor asks. Every chapter points at its proof on the page,
   and the bar it speaks from never covers that proof.
   Mouth shapes come from a track computed offline from the audio; captions are the approved script. No libraries. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const BASE = new URL('../tour/', import.meta.url).href, V = '?v=14';   /* bump with each release that changes the tour's files */
const SHAPES = [null, 'mouth_small', 'mouth_open', 'mouth_round', 'mouth_wide'];
let data = null, meta = null, loading = null;

let cssReady = null;
function css() {
  return cssReady || (cssReady = new Promise(done => {
    const l = document.createElement('link'); l.id = 'tourCss'; l.rel = 'stylesheet'; l.href = new URL('../css/tour.css', import.meta.url).href + V;
    l.onload = l.onerror = done; document.head.appendChild(l);
  }));
}
function load() {
  return loading || (loading = Promise.all([css(), fetch(BASE + 'tour.json' + V).then(r => r.json()), fetch(BASE + 'avatar/avatar.json' + V).then(r => r.json())])
    .then(([, t, a]) => { data = t; meta = a; }));
}

/* ---------- the avatar: one base image, small patches for the mouth and the blink ---------- */
function makeAvatar() {
  const el = document.createElement('div'); el.className = 'av';
  const box = (r, src, cls) => `<img class="${cls}" src="${BASE}avatar/${src}.webp${V}" alt="" style="left:${r.x}%;top:${r.y}%;width:${r.w}%;height:${r.h}%">`;
  el.innerHTML = `<div class="av-in"><img class="av-base" src="${BASE}avatar/base.webp${V}" alt="">` +
    SHAPES.slice(1).map(s => box(meta.mouth, s, 'av-m')).join('') + box(meta.eyes, 'blink', 'av-b') + '</div>';
  const mouths = $$('.av-m', el), blink = $('.av-b', el);
  let shown = 0, nextBlink = performance.now() + 1800, blinkUntil = 0, raf = 0, alive = true;
  const tick = now => {
    if (!alive) return;
    if (now > nextBlink) { blinkUntil = now + 130; nextBlink = now + 2500 + Math.random() * 3500; }
    blink.style.opacity = now < blinkUntil ? 1 : 0;
    raf = requestAnimationFrame(tick);
  };
  if (!reduce) raf = requestAnimationFrame(tick);
  return {
    el,
    mouth(k) { if (k === shown) return; mouths.forEach((m, i) => { m.style.opacity = i + 1 === k ? 1 : 0; }); shown = k; },
    speaking(on) { el.classList.toggle('speaking', !!on); },
    destroy() { alive = false; cancelAnimationFrame(raf); }
  };
}

/* ---------- audio: one element, Opus first, AAC where Opus isn't played ---------- */
const audio = new Audio(); audio.preload = 'auto';
const ext = audio.canPlayType('audio/webm; codecs=opus') ? '.webm' : '.m4a';
const src = id => BASE + id + ext + V;

/* ---------- the greeting card (first visit, after the cold open) ---------- */
export async function greet({ sound = false } = {}) {
  await load();
  if ($('.tour') || $('.t-greet')) return;
  const ch = data.chapters.find(c => c.id === 'greet'), av = makeAvatar();
  const el = document.createElement('aside'); el.className = 't-greet'; el.setAttribute('aria-label', "Parshwa's AI avatar");
  el.innerHTML = `<div class="tg-face"></div><div class="tg-body"><p class="tg-tag">AI avatar, AI voice</p><p class="tg-say"></p>
    <div class="tg-row"><button type="button" class="tg-go">Start the tour <small>${Math.round(data.total / 10) * 10} s, with sound</small></button><button type="button" class="tg-no">Not now</button></div></div>
    <button type="button" class="tg-x" aria-label="Close">&#10005;</button>`;
  $('.tg-face', el).appendChild(av.el); $('.tg-say', el).textContent = ch.cues.map(c => c.t).join(' ');
  document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('in'));
  let raf = 0;
  const close = () => { cancelAnimationFrame(raf); audio.pause(); av.destroy(); el.classList.remove('in'); setTimeout(() => el.remove(), 400); removeEventListener('scroll', onScroll); clearTimeout(timer); };
  const onScroll = () => { if (scrollY > innerHeight * .7) close(); };
  addEventListener('scroll', onScroll, { passive: true });
  const timer = setTimeout(close, 20000);
  $('.tg-no', el).addEventListener('click', close); $('.tg-x', el).addEventListener('click', close);
  $('.tg-go', el).addEventListener('click', () => { close(); start(); });
  if (sound) {   /* the visitor already asked for sound during the opening, so the avatar may speak its one line */
    audio.src = src('greet'); audio.currentTime = 0;
    const loop = () => { const f = Math.floor(audio.currentTime * data.fps); av.mouth(audio.paused || audio.ended ? 0 : +ch.shapes[f] || 0); av.speaking(!audio.paused && !audio.ended); raf = requestAnimationFrame(loop); };
    audio.play().then(() => { raf = requestAnimationFrame(loop); }).catch(() => {});
  }
}

/* ---------- the tour: one dialogue bar; the page stays visible and the proof is never covered ---------- */
export async function start(from = 0) {
  await load();
  if ($('.tour')) return;
  $('.t-greet')?.remove();
  const chapters = data.chapters.filter(c => c.id !== 'greet'), n = chapters.length;
  const av = makeAvatar(), header = $('.site-header');
  const el = document.createElement('section'); el.className = 'tour'; el.setAttribute('aria-label', 'Guided tour');
  el.innerHTML = `<p class="sr" role="status" aria-live="polite"></p>
    <div class="t-frame" aria-hidden="true"></div>
    <svg class="t-lead" aria-hidden="true" focusable="false"><path class="w" pathLength="1"/><path class="p" pathLength="1"/><circle r="3.5"/></svg>
    <div class="t-bar">
      <div class="t-face"></div>
      <div class="t-say"><p class="t-top"><span class="t-ch"></span><span class="t-ai"><span class="t-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>AI avatar, AI voice</span></p><p class="t-cap"></p></div>
      <div class="t-ctl">
        <button type="button" class="t-main" data-a="toggle" aria-label="Pause">${ICON.pause}</button>
        <button type="button" data-a="prev" aria-label="Previous chapter">${ICON.prev}</button>
        <button type="button" data-a="next" aria-label="Next chapter">${ICON.next}</button>
        <button type="button" data-a="mute" aria-pressed="false" aria-label="Mute">${ICON.vol}</button>
        <button type="button" data-a="text" aria-expanded="false">Transcript</button>
        <button type="button" data-a="close" aria-label="Close the tour">Close ${ICON.x}</button>
      </div>
      <ol class="t-stops">${chapters.map((c, i) => `<li><button type="button" class="t-stop" aria-label="Chapter ${i + 1} of ${n}: ${c.label}"><i></i><span>${c.label}</span></button></li>`).join('')}</ol>
      <ol class="t-script" tabindex="0" aria-label="Transcript of the tour" hidden>${chapters.map(c => `<li><b>${c.label}.</b> ${c.cues.map(q => q.t).join(' ')}</li>`).join('')}</ol>
    </div>
    <div class="t-paused" hidden><span>Paused while you look around</span><button type="button" data-a="resume">Resume tour</button></div>`;
  $('.t-face', el).appendChild(av.el);
  document.body.appendChild(el); document.body.classList.add('tour-on');
  const bar = $('.t-bar', el), face = $('.t-face', el), cap = $('.t-cap', el), chEl = $('.t-ch', el), live = $('.sr', el), pausedEl = $('.t-paused', el),
    main = $('.t-main', el), stops = $$('.t-stop', el), script = $('.t-script', el), lead = $('.t-lead', el), leadPaths = $$('path', lead), leadDot = $('circle', lead), frame = $('.t-frame', el);
  let i = -1, raf = 0, auto = 0, done = false, userPaused = false, lastCue = null, voice = 0;
  let steps = [], at = -1, box = null, leadAt = 0;      /* the claims of this chapter, the one being made, the frame's place on the page */
  /* how much of the bottom of the screen the guide takes: the page keeps that much clear */
  const room = () => { document.body.style.setProperty('--tour-h', Math.round((parseFloat(getComputedStyle(bar).bottom) || 0) + bar.offsetHeight + Math.max(0, -face.offsetTop)) + 'px'); };
  room(); requestAnimationFrame(() => el.classList.add('in'));

  /* the free part of the screen: under the page header, above the avatar */
  const free = () => { const top = (header ? Math.max(0, header.getBoundingClientRect().bottom) : 0) + 22, bottom = innerHeight - (parseFloat(document.body.style.getPropertyValue('--tour-h')) || 150) - 22; return { top, bottom, h: bottom - top }; };
  const rectOf = els => {
    const rs = els.map(p => p.getBoundingClientRect()).filter(r => r.width && r.height); if (!rs.length) return null;
    const l = Math.min(...rs.map(r => r.left)), t = Math.min(...rs.map(r => r.top)), r = Math.max(...rs.map(r => r.right)), b = Math.max(...rs.map(r => r.bottom));
    return { left: l, top: t, right: r, bottom: b, width: r - l, height: b - t };
  };
  /* when a claim starts: the moment its first words are spoken, read from the caption timing */
  const timeOf = (c, words) => {
    if (typeof words === 'number') return words;
    const w = String(words || '').toLowerCase(); if (!w) return 0;
    for (const q of c.cues) { const k = q.t.toLowerCase().indexOf(w); if (k >= 0) return q.s + (q.e - q.s) * k / q.t.length; }
    return 0;
  };
  const seen = (u, f) => u.height > f.h ? u.top >= f.top - 4 && u.top <= f.top + 60 : u.top >= f.top - 2 && u.bottom <= f.bottom + 2;
  /* where to scroll so a block sits in the free area: the section's own top if the block shows there, else centred */
  const aimAt = (u, f, natural) => {
    const top = u.top + scrollY, bot = u.bottom + scrollY;
    if (natural != null && top - natural >= f.top && bot - natural <= f.bottom) return natural;
    return u.height <= f.h ? top - f.top - (f.h - u.height) / 2 : top - f.top;
  };
  const scrollPage = (y, quick) => {
    const top = Math.max(0, Math.min(document.documentElement.scrollHeight - innerHeight, Math.round(y)));
    if (Math.abs(top - scrollY) < 3) return false;
    auto = performance.now() + 1500;
    if (window.__lenis && !reduce) window.__lenis.scrollTo(top, { duration: quick ? .7 : 1.1 }); else scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
    return true;
  };
  /* a chapter opens: one scroll that shows every claim's proof if they fit together, else the first one */
  const openChapter = c => {
    const t = $(c.target), f = free(), natural = !t ? null : t.id === 'hero' ? 0 : t.getBoundingClientRect().top + scrollY - f.top + 12;
    const all = rectOf(steps.flatMap(x => x.els)), first = steps.length ? rectOf(steps[0].els) : null;
    const y = all && all.height <= f.h ? aimAt(all, f, natural) : first ? aimAt(first, f, natural) : natural;
    return y != null && scrollPage(y);
  };
  /* a claim is made: bring its proof into the clear if it is not there, and move the frame and the line to it */
  const focus = (k, opening) => {
    at = k; const st = steps[k]; if (!st) { frame.classList.remove('on'); return; }
    let moved = !!opening;
    if (!opening) { const u = rectOf(st.els), f = free(); if (u && !seen(u, f)) moved = scrollPage(aimAt(u, f, null), true); }
    frame.classList.add('on');
    lead.classList.remove('go'); leadAt = performance.now() + (moved ? 950 : 260);
  };
  const place = () => {
    const st = steps[at], u = !done && st ? rectOf(st.els) : null;
    if (!u) { frame.classList.remove('on'); lead.style.opacity = 0; box = null; return; }
    const pad = innerWidth < 641 ? 6 : 9, tx = u.left - pad, ty = u.top - pad + scrollY, tw = u.width + pad * 2, th = u.height + pad * 2;
    if (!box || reduce) box = { x: tx, y: ty, w: tw, h: th };
    else { const e = .2; box.x += (tx - box.x) * e; box.y += (ty - box.y) * e; box.w += (tw - box.w) * e; box.h += (th - box.h) * e; }
    const y = box.y - scrollY;
    frame.style.transform = `translate(${box.x.toFixed(1)}px,${y.toFixed(1)}px)`; frame.style.width = box.w.toFixed(1) + 'px'; frame.style.height = box.h.toFixed(1) + 'px';
    /* a thin line from the avatar to the frame */
    const F = face.getBoundingClientRect(), head = header ? header.getBoundingClientRect().bottom : 0, sx = F.left + F.width / 2, sy = F.top - 5, bottom = y + box.h;
    if (bottom + 20 > sy || bottom < head + 8) { lead.style.opacity = 0; return; }
    const ex = Math.max(box.x + 16, Math.min(box.x + box.w - 16, sx)), ey = bottom + 3, my = sy - Math.min(22, (sy - ey) / 2);
    const dir = ex > sx ? 1 : -1, rr = Math.min(12, Math.abs(ex - sx) / 2, (sy - my) * .9, (my - ey) * .9);   /* soft corners, like a cable */
    const d = Math.abs(ex - sx) < 2 || rr < 2 ? `M${sx} ${sy}L${ex} ${ey}`
      : `M${sx} ${sy}V${my + rr}Q${sx} ${my} ${sx + dir * rr} ${my}H${ex - dir * rr}Q${ex} ${my} ${ex} ${my - rr}V${ey}`;
    leadPaths.forEach(q => q.setAttribute('d', d));
    leadDot.setAttribute('cx', ex); leadDot.setAttribute('cy', ey); lead.style.opacity = 1;
    if (leadAt && performance.now() > leadAt) { leadAt = 0; lead.classList.add('go'); }
  };
  const setPlayIcon = () => { const playing = !audio.paused && !done; main.innerHTML = playing ? ICON.pause : ICON.play; main.setAttribute('aria-label', done ? 'Replay the tour' : playing ? 'Pause' : 'Play'); };
  const go = (k, play = true) => {
    done = false; el.classList.remove('is-done'); userPaused = false; pausedEl.hidden = true;
    i = Math.max(0, Math.min(n - 1, k)); const c = chapters[i];
    stops.forEach((b, x) => { b.classList.toggle('done', x < i); b.classList.toggle('now', x === i); b.style.setProperty('--p', 0); x === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); });
    chEl.textContent = `${String(i + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}  ${c.label}`;
    live.textContent = `Chapter ${i + 1} of ${n}: ${c.label}`;
    cap.textContent = c.cues[0].t; lastCue = c.cues[0];
    steps = (c.proof || []).map(p => typeof p === 'string' ? { t: 0, els: $$(p) } : { t: timeOf(c, p.at), els: $$(p.sel) }).filter(x => x.els.length).sort((a, b) => a.t - b.t);
    box = null; at = -1; frame.classList.remove('on'); lead.classList.remove('go'); leadAt = 0;
    const moved = openChapter(c); if (steps.length && steps[0].t <= .05) focus(0, moved || true);
    audio.src = src(c.id); audio.currentTime = 0;
    if (play) audio.play().catch(() => { userPaused = true; }).finally(setPlayIcon);
    if (i + 1 < n) { const pre = new Audio(); pre.preload = 'auto'; pre.src = src(chapters[i + 1].id); }   /* the next chapter buffers while this one plays */
    setPlayIcon();
  };
  const finish = () => {
    done = true; el.classList.add('is-done'); av.mouth(0); av.speaking(false); bar.style.setProperty('--v', 0);
    stops.forEach(b => { b.classList.add('done'); b.classList.remove('now'); });
    cap.textContent = 'That was the tour. The email is right here, and everything I pointed at is yours to check.';
    setPlayIcon(); $('[data-copy]', $('#contact'))?.focus({ preventScroll: true });
  };
  audio.onended = () => { if (!$('.tour')) return; if (i + 1 < n) go(i + 1); else finish(); };
  audio.onplay = audio.onpause = setPlayIcon;

  const loop = () => {
    const c = chapters[i];
    if (c && !done) {
      const t = audio.currentTime, speaking = !audio.paused && !audio.ended, shape = speaking ? +c.shapes[Math.floor(t * data.fps)] || 0 : 0;
      av.mouth(shape); av.speaking(speaking);
      voice += (shape / 4 - voice) * .28; bar.style.setProperty('--v', voice.toFixed(3));   /* the ring and the meter move with the voice */
      const q = c.cues.find(x => t >= x.s && t < x.e) || (t >= c.cues[c.cues.length - 1].s ? c.cues[c.cues.length - 1] : lastCue);
      if (q && q !== lastCue) { cap.textContent = q.t; lastCue = q; }
      stops[i].style.setProperty('--p', Math.min(1, t / c.dur).toFixed(4));
      let k = -1; for (let x = 0; x < steps.length; x++) if (t >= steps[x].t) k = x;
      if (k !== at && k > at) focus(k, false);
    }
    place();
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  const pauseForUser = () => { if (done || audio.paused || performance.now() < auto) return; userPaused = true; audio.pause(); pausedEl.hidden = false; };
  const resume = () => { pausedEl.hidden = true; userPaused = false; const st = steps[at], u = st && rectOf(st.els), f = free(); if (u && !seen(u, f)) scrollPage(aimAt(u, f, null), true); else if (!st) openChapter(chapters[i]); audio.play().catch(() => {}); };
  const onResize = () => room();
  const close = () => {
    cancelAnimationFrame(raf); audio.pause(); audio.onended = audio.onplay = audio.onpause = null; av.destroy();
    el.remove(); document.body.classList.remove('tour-on'); document.body.style.removeProperty('--tour-h');
    ['wheel', 'touchmove'].forEach(e => removeEventListener(e, pauseForUser)); removeEventListener('keydown', onKey); removeEventListener('resize', onResize);
    $('#tourStart')?.focus({ preventScroll: true });
  };
  const act = a => {
    if (a === 'toggle') { if (done) return go(0); if (audio.paused) resume(); else { audio.pause(); userPaused = true; } }
    if (a === 'next') { if (i + 1 < n) go(i + 1); else { audio.pause(); finish(); } }
    if (a === 'prev') go(audio.currentTime > 2.5 ? i : i - 1);
    if (a === 'resume') resume();
    if (a === 'close') close();
    if (a === 'mute') { audio.muted = !audio.muted; const b = $('[data-a="mute"]', el); b.setAttribute('aria-pressed', String(audio.muted)); b.innerHTML = audio.muted ? ICON.muted : ICON.vol; b.setAttribute('aria-label', audio.muted ? 'Unmute' : 'Mute'); }
    if (a === 'text') { const b = $('[data-a="text"]', el); script.hidden = !script.hidden; b.setAttribute('aria-expanded', String(!script.hidden)); }
  };
  el.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) act(b.dataset.a); });
  stops.forEach((b, k) => b.addEventListener('click', () => go(k)));
  $('.t-stops', el).addEventListener('pointermove', e => e.currentTarget.classList.add('tips'), { once: true });
  const onKey = e => {
    if (e.key === 'Escape') return close();
    if (e.target.closest('input, textarea, select, [contenteditable], .t-script')) return;
    if (e.key === 'ArrowRight') act('next'); else if (e.key === 'ArrowLeft') act('prev');
    else if (e.key === ' ' && !e.target.closest('button, a, summary')) { e.preventDefault(); act('toggle'); }
    else if (['PageDown', 'PageUp', 'Home', 'End', 'ArrowDown', 'ArrowUp'].includes(e.key)) pauseForUser();
  };
  addEventListener('keydown', onKey); addEventListener('resize', onResize);
  ['wheel', 'touchmove'].forEach(e => addEventListener(e, pauseForUser, { passive: true }));
  go(from);
  main.focus({ preventScroll: true });
  window.__tour = { go, close, get index() { return i; }, get done() { return done; }, audio };
}

const svg = d => `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">${d}</svg>`;
const ICON = {
  play: svg('<path d="M8 5v14l11-7z" fill="currentColor"/>'), pause: svg('<path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/>'),
  prev: svg('<path d="M7 5v14M19 5l-9 7 9 7z" fill="currentColor" stroke="currentColor" stroke-width="2"/>'), next: svg('<path d="M17 5v14M5 5l9 7-9 7z" fill="currentColor" stroke="currentColor" stroke-width="2"/>'),
  vol: svg('<path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.500c1.200 1 1.200 6 0 7M18.500 6c2.600 2.400 2.600 9.600 0 12" fill="none" stroke="currentColor" stroke-width="1.600" stroke-linecap="round"/>'),
  muted: svg('<path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6" fill="none" stroke="currentColor" stroke-width="1.600" stroke-linecap="round"/>'),
  x: '<span aria-hidden="true">&#10005;</span>'
};
