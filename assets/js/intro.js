/* Parshwa Panchiwala, portfolio v13: the cold open. Once per visit, about 8 seconds, skippable at any moment.
   (A visit: the site was not open in this browser for the last 30 minutes. The time is kept in this browser only.)
   An AI-generated opening shot dissolves into points ("Most AI guesses."); a scan line then resolves the real,
   photo-based 3D face ("Mine has to prove it."), and the same canvas docks into the page's hero.
   No sound unless the visitor turns it on; the few sounds are synthesised here, no audio files. */
const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const out = t => 1 - Math.pow(1 - t, 3);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const span = (t, a, b) => clamp((t - a) / (b - a));

export function runIntro({ portrait, visual, hero, onDock, early }) {
  const root = document.documentElement;
  const phone = matchMedia('(max-width: 860px)').matches;
  const again = !!window.__introAgain;   /* seen before in this browser: one click skips, no holding */
  const el = document.createElement('div');
  el.className = 'intro'; el.id = 'intro'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Opening sequence');
  el.innerHTML = `
    <div class="intro-veil"></div>
    <div class="intro-film"></div>
    <div class="intro-stage"></div>
    <div class="intro-shade" aria-hidden="true"></div>
    <div class="intro-bars" aria-hidden="true"><i></i><i></i></div>
    <div class="intro-line" aria-hidden="true"></div>
    <div class="intro-copy">
      <p class="ic g">Most AI<br>guesses.</p>
      <p class="ic p" aria-hidden="true">Mine has to<br><em>prove it.</em></p>
      <p class="sr">Mine has to prove it.</p>
    </div>
    <div class="intro-brand" aria-hidden="true"><span class="brand-mark"><span>P</span></span><span>Parshwa Panchiwala</span></div>
    <p class="intro-tele" aria-hidden="true"></p>
    <button class="intro-sound" type="button" aria-pressed="false"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path class="w" d="M16 8.5c1.2 1 1.2 6 0 7M18.5 6c2.6 2.4 2.6 9.600 0 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path class="x" d="M16 9l5 6M21 9l-5 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg><span>Sound off</span></button>
    <button class="intro-skip" type="button" aria-label="${again ? 'Skip the opening' : 'Hold to skip the opening, or press Enter'}"><span>${again ? 'Skip' : 'Hold to skip'}</span><svg viewBox="0 0 36 36" width="34" height="34" aria-hidden="true"><circle cx="18" cy="18" r="15.5" class="t"/><circle cx="18" cy="18" r="15.5" class="f"/></svg></button>`;
  document.body.prepend(el);
  const q = s => el.querySelector(s);
  const stage = q('.intro-stage'), film = q('.intro-film'), line = q('.intro-line'), copyG = q('.ic.g'), copyP = q('.ic.p'),
    copy = q('.intro-copy'), tele = q('.intro-tele'), skip = q('.intro-skip'), snd = q('.intro-sound'), veil = q('.intro-veil'), shade = q('.intro-shade');

  /* the hero's own canvas plays the scene, then goes home: one WebGL context, no second render */
  const slot = document.createElement('div'); slot.className = 'hero-visual hv-slot'; slot.setAttribute('aria-hidden', 'true');
  visual.before(slot); stage.appendChild(visual);

  /* the opening shot (started early from the head script, so it is usually buffered by now) */
  let video = early || null;
  if (!video) { video = document.createElement('video'); video.muted = true; video.playsInline = true; video.preload = 'auto'; video.src = phone ? 'assets/video/intro-phone.mp4' : 'assets/video/intro.mp4'; }
  video.muted = true; video.playsInline = true; video.setAttribute('playsinline', ''); video.setAttribute('aria-hidden', 'true'); video.className = 'intro-video'; video.tabIndex = -1;
  film.appendChild(video);

  /* --- sound: off until asked for; a few synthesised cues --- */
  let ac = null, master = null, soundOn = false; const cues = {};
  const tone = (f0, f1, t0, dur, vol, type = 'sine') => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + Math.min(.08, dur * .3)); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur); o.connect(g).connect(master); o.start(t0); o.stop(t0 + dur + .05); };
  const hiss = (f0, f1, t0, dur, vol) => { const n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; n.buffer = b; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(f1, t0 + dur); const g = ac.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + dur * .5); g.gain.linearRampToValueAtTime(0, t0 + dur); n.connect(f).connect(g).connect(master); n.start(t0); };
  const cue = (name, fn) => { if (!soundOn || cues[name]) return; cues[name] = 1; try { fn(ac.currentTime + .01); } catch (e) {} };
  snd.addEventListener('click', () => {
    soundOn = !soundOn; snd.setAttribute('aria-pressed', String(soundOn)); snd.querySelector('span').textContent = soundOn ? 'Sound on' : 'Sound off';
    try { if (soundOn && !ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = .5; master.connect(ac.destination); } if (ac) ac[soundOn ? 'resume' : 'suspend'](); } catch (e) { soundOn = false; }
    if (soundOn) cue('bed', t => { tone(55, 55, t, 9, .16); tone(82.4, 82.4, t, 9, .05); });
  });

  /* --- timeline (seconds) --- */
  const T = { vIn: 0, copyA: 1.7, xfade: 3.75, scan0: 4.4, scan1: 6.1, hold: 6.75, dock: 7.1, end: 8.05 };
  const noFilm = () => { if (T.nofilm) return; T.nofilm = true; const d = T.xfade - .5; for (const k of ['copyA', 'xfade', 'scan0', 'scan1', 'hold', 'dock', 'end']) T[k] -= d; T.copyA = .35; film.classList.add('gone'); };
  let t0 = 0, started = false, finished = false, raf = 0, count = 0, lastTele = '';
  const begin = () => { if (started) return; started = true; t0 = performance.now(); el.classList.add('on'); raf = requestAnimationFrame(frame); };
  const tryPlay = () => { const p = video.play(); if (p && p.then) p.then(begin).catch(() => { noFilm(); begin(); }); else begin(); };
  if (video.readyState >= 3) tryPlay(); else { video.addEventListener('canplay', tryPlay, { once: true }); video.addEventListener('error', () => { noFilm(); begin(); }, { once: true }); setTimeout(() => { if (!started) { noFilm(); begin(); } }, 2600); }

  /* the live face starts framed like the film's close-up, so one face seems to become the other; the camera then pulls back */
  const Z0 = phone ? 1.5 : 1.62, Y0 = phone ? -.13 : -.2, Y1 = phone ? .03 : 0;
  const cam = { yaw: -.1, pitch: 0, zoom: Z0, x: 0, y: Y0, lx: .3, ly: .38, line: 1, lineY: 1.4 };
  if (portrait) portrait.cine(cam);
  const setTele = s => { if (s !== lastTele) { tele.textContent = s; lastTele = s; } };

  function frame(now) {
    if (finished) return;
    const t = (now - t0) / 1000, vh = innerHeight;
    /* the film gives way to the live points */
    const xf = T.nofilm ? 1 : span(t, T.xfade, T.xfade + .75);
    film.style.opacity = String(1 - ease(xf));
    stage.style.opacity = portrait ? String(ease(xf)) : '0';
    /* the scan */
    const sf = ease(span(t, T.scan0, T.scan1));
    cam.lineY = 1.4 - 2.8 * sf;
    const pull = ease(span(t, T.xfade + .25, T.scan1 + .15));
    cam.zoom = Z0 + (1.05 - Z0) * pull; cam.y = Y0 + (Y1 - Y0) * pull;
    cam.yaw = -.1 + .1 * ease(span(t, T.xfade, T.scan1));
    const ly = (1 - cam.lineY) / 2 * vh;
    line.style.transform = `translate3d(0,${ly.toFixed(1)}px,0)`;
    line.style.opacity = t >= T.scan0 - .05 && t <= T.scan1 + .05 ? '1' : '0';
    /* the sentence: the guess fades as the scan starts; the line then writes the proof as it passes */
    const cA = out(span(t, T.copyA, T.copyA + .6));
    copy.style.opacity = String(cA * (1 - span(t, T.hold - .1, T.dock)));
    copy.style.transform = `translate3d(0,${((1 - cA) * 14).toFixed(1)}px,0)`;
    const gone = span(t, T.scan0 - .1, T.scan0 + .3);
    copyG.style.opacity = String(1 - gone); copyG.style.filter = gone > 0 && gone < 1 ? `blur(${(gone * 5).toFixed(1)}px)` : 'none';
    const r = copy.getBoundingClientRect(), cut = clamp(ly - r.top, 0, r.height);
    copyP.style.clipPath = `inset(0 0 ${(r.height - cut).toFixed(1)}px 0)`;
    /* a line of plain telemetry, all of it true */
    if (portrait && !count && portrait.count) count = portrait.count;
    if (t < T.xfade) setTele(T.nofilm ? '' : 'Opening shot: AI-generated');
    else if (t < T.scan1) setTele(count ? `Resolving ${Math.round(count * sf).toLocaleString('en-IN')} of ${count.toLocaleString('en-IN')} points` : 'Resolving');
    else setTele(count ? `${count.toLocaleString('en-IN')} points, from one real photo` : '');
    /* sound cues */
    if (!T.nofilm && t > T.copyA) cue('dissolve', a => hiss(500, 3200, a, 2.1, .05));
    if (t > T.scan0) cue('scan', a => { tone(180, 720, a, T.scan1 - T.scan0, .05, 'triangle'); hiss(900, 2600, a, T.scan1 - T.scan0, .03); });
    if (t > T.scan1) cue('lock', a => { tone(1320, 1320, a, .5, .07); tone(1980, 1980, a + .06, .6, .04); });
    if (t >= T.dock) return dock(false);
    raf = requestAnimationFrame(frame);
  }

  function dock(fast) {
    if (finished) return; finished = true; cancelAnimationFrame(raf);
    try { localStorage.setItem('pp-intro', Date.now()); } catch (e) {}
    cue('dock', a => tone(110, 48, a, .5, .12));
    el.classList.add('out'); root.classList.add('intro-out'); setTimeout(() => onDock && onDock(), fast ? 0 : 260);
    const r = slot.getBoundingClientRect();
    const to = { l: r.left - r.width * .10, t: r.top - r.height * .04, w: r.width * 1.2, h: r.height };
    const from = { l: 0, t: 0, w: innerWidth, h: innerHeight }, D = fast || !portrait ? 1 : 950, s0 = performance.now();
    const z0 = cam.zoom, y0 = cam.y, yaw0 = cam.yaw; cam.line = 0;
    if (portrait) portrait.cine(Object.assign(cam, { progress: 1 }));
    stage.style.opacity = portrait ? '1' : '0';
    const step = now => {
      const k = ease(clamp((now - s0) / D));
      const S = stage.style; S.left = from.l + (to.l - from.l) * k + 'px'; S.top = from.t + (to.t - from.t) * k + 'px'; S.width = from.w + (to.w - from.w) * k + 'px'; S.height = from.h + (to.h - from.h) * k + 'px';
      cam.zoom = z0 + (1 - z0) * k; cam.y = y0 * (1 - k); cam.yaw = yaw0 * (1 - k);
      veil.style.opacity = String(1 - k);
      if (k < 1) return requestAnimationFrame(step);
      slot.replaceWith(visual); if (portrait) portrait.cine(null);
      try { video.pause(); video.removeAttribute('src'); video.load(); } catch (e) {}
      el.remove(); root.classList.remove('intro', 'intro-out');
      if (ac) setTimeout(() => { try { ac.close(); } catch (e) {} }, 900);
      document.dispatchEvent(new CustomEvent('intro-done', { detail: { skipped: !!fast, sound: soundOn, again } }));
    };
    requestAnimationFrame(step);
  }

  /* --- skipping: hold the button, or press Enter/Space on it, or Escape, or simply scroll --- */
  let holdT = 0, holdRaf = 0;
  const ring = skip.querySelector('.f'), HOLD = 650;
  const holdStep = () => { const k = clamp((performance.now() - holdT) / HOLD); ring.style.strokeDashoffset = String(97.4 * (1 - k)); if (k >= 1) return dock(true); holdRaf = requestAnimationFrame(holdStep); };
  const holdStart = e => { if (e.button) return; skip.setPointerCapture && e.pointerId != null && skip.setPointerCapture(e.pointerId); skip.classList.add('holding'); holdT = performance.now(); holdRaf = requestAnimationFrame(holdStep); };
  const holdEnd = () => { cancelAnimationFrame(holdRaf); skip.classList.remove('holding'); ring.style.strokeDashoffset = '97.4'; };
  if (again) skip.addEventListener('click', () => dock(true));
  else { skip.addEventListener('pointerdown', holdStart); ['pointerup', 'pointercancel', 'pointerleave', 'blur'].forEach(n => skip.addEventListener(n, holdEnd)); }
  skip.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); dock(true); } });
  const esc = e => { if (e.key === 'Escape') dock(true); };
  const away = () => dock(true);
  addEventListener('keydown', esc); addEventListener('wheel', away, { passive: true, once: true }); addEventListener('touchmove', away, { passive: true, once: true });
  document.addEventListener('intro-done', () => { removeEventListener('keydown', esc); removeEventListener('wheel', away); removeEventListener('touchmove', away); }, { once: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden && !finished) dock(true); });
  return { skip: () => dock(true) };
}
