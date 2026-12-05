/* The casebook's drawn scenes and real recordings. Loaded by app.js only when a project is shown.
   A scene plays when its project is open and in view, runs its course (twice, or once for the two-pass voice scene),
   then rests on its final frame, which is simply the drawing at rest. Out of view it pauses. "Replay" plays it again.
   With reduced motion it never moves. A recording loads its poster and video only now, and plays only while it is on screen. */
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let css = null;
const styles = () => css || (css = new Promise(done => {
  const l = document.createElement('link');
  l.rel = 'stylesheet'; l.href = new URL('../css/scenes.css?v=18', import.meta.url).href;
  l.onload = l.onerror = () => done();
  document.head.append(l);
}));
const visible = el => el.getClientRects().length > 0 && getComputedStyle(el).visibility === 'visible';
/* inside the home casebook a project counts as shown only while it is the open one; elsewhere (All work) always */
const isShown = (el, panel) => visible(el) && (!panel || !panel.closest('#casebook') || panel.classList.contains('on'));

function scene(sc) {
  const panel = sc.closest('.case-ex'), btn = sc.querySelector('.sc-replay'), clock = sc.querySelector('.sc-clock'), count = sc.querySelector('[data-to]');
  const dur = (parseFloat(getComputedStyle(sc).getPropertyValue('--sc-dur')) || 7) * 1000;
  let inView = false, started = false, raf = 0;

  /* the number counts up during the first 30% of each run, in step with the animation clock (so it pauses with it) */
  const fmt = n => '~' + n.toLocaleString('en-US');
  const counter = () => {
    if (!count) return;
    cancelAnimationFrame(raf);
    const to = +count.dataset.to;
    const step = () => {
      const a = clock.getAnimations()[0];
      if (!a || a.playState === 'finished' || !sc.classList.contains('run')) { count.textContent = fmt(to); return; }
      const k = Math.min(1, ((a.currentTime || 0) % dur) / dur / .3);
      count.textContent = fmt(k >= 1 ? to : Math.round(to * (1 - Math.pow(1 - k, 3)) / 10) * 10);
      if (!sc.classList.contains('hold')) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };
  const play = () => {
    if (reduce) return;
    started = true;
    sc.classList.remove('run', 'hold'); void sc.offsetWidth; sc.classList.add('run');
    if (!inView) sc.classList.add('hold');
    counter();
  };
  const hold = on => { if (!started) return; sc.classList.toggle('hold', on); if (!on) counter(); };

  if (btn && !reduce) { btn.hidden = false; btn.addEventListener('click', play); }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(es => es.forEach(e => {
      inView = e.isIntersecting;
      if (inView && isShown(sc, panel)) { if (!started) play(); else hold(false); }
      else hold(true);
    }), { threshold: .35 }).observe(sc);
  } else if (isShown(sc, panel)) { inView = true; play(); }
  /* opening the project again plays it from the start; opening another one pauses this one */
  document.addEventListener('case-open', e => { if (e.detail === panel) { started = false; if (inView) play(); } else hold(true); });
}

function rec(v) {
  const panel = v.closest('.case-ex');
  if (v.dataset.poster) { v.poster = v.dataset.poster; v.removeAttribute('data-poster'); }
  if (reduce || !('IntersectionObserver' in window)) return;
  let inView = false;
  const sync = () => { if (inView && isShown(v, panel)) v.play().catch(() => {}); else v.pause(); };
  new IntersectionObserver(es => es.forEach(e => { inView = e.isIntersecting && e.intersectionRatio > .35; sync(); }), { threshold: [0, .35, .6] }).observe(v);
  document.addEventListener('case-open', () => requestAnimationFrame(sync));
}

const done = new WeakSet();
export async function mount(el) {
  if (done.has(el)) return; done.add(el);
  if (el.tagName === 'VIDEO') return rec(el);
  await styles();
  scene(el);
}
