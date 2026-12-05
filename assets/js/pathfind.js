/* Parshwa Panchiwala, portfolio: the pathfinding demo.
   Three searches (breadth-first, Dijkstra, A*) on one grid, drawn on a canvas. A web copy of his 2025 Python project.
   It loads only when its project is opened. */
export function mount(root) {
  if (!root || root.dataset.on) return; root.dataset.on = '1';
  const cv = root.querySelector('canvas'), out = root.querySelector('[data-out]'), btns = [...root.querySelectorAll('[data-algo]')], again = root.querySelector('[data-new]');
  const ctx = cv.getContext('2d'); if (!ctx) return;
  /* colours come from the page's stylesheet (the home page's look, or the project pages' older names) */
  const css = getComputedStyle(root), tok = (...n) => n.map(k => css.getPropertyValue(k).trim()).find(Boolean) || 'gray';
  const C_LIGHT = tok('--ink'), C_GOLD = tok('--gold', '--amber'), C_OK = tok('--ok', '--jade'), C_DARK = tok('--dark');
  const C = 30, R = 14, N = C * R, S = (R >> 1) * C + 1, E = (R >> 1) * C + C - 2;
  const NAME = { bfs: 'Breadth-first search', dijkstra: 'Dijkstra', astar: 'A*' };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wall = new Uint8Array(N); let algo = 'astar', run = null, raf = 0, seed = 20250502, cell = 20, shown = 0, pathShown = 0;

  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const near = i => { const x = i % C, o = []; if (x > 0) o.push(i - 1); if (x < C - 1) o.push(i + 1); if (i >= C) o.push(i - C); if (i < N - C) o.push(i + C); return o; };
  const dist = i => Math.abs(i % C - E % C) + Math.abs((i / C | 0) - (E / C | 0));     /* A*'s guess: steps left if there were no walls */

  /* one search. bfs takes cells in the order found; dijkstra takes the cheapest so far; A* takes the cheapest so far plus its guess */
  function search(kind) {
    const prev = new Int32Array(N).fill(-1), cost = new Float32Array(N).fill(Infinity), done = new Uint8Array(N), order = [];
    const score = i => cost[i] + (kind === 'astar' ? dist(i) : 0);
    cost[S] = 0; const open = [S];
    while (open.length) {
      let k = 0;
      if (kind !== 'bfs') for (let j = 1; j < open.length; j++) { const a = score(open[j]), b = score(open[k]); if (a < b || (a === b && dist(open[j]) < dist(open[k]))) k = j; }
      const cur = open.splice(k, 1)[0]; if (done[cur]) continue;
      done[cur] = 1; order.push(cur); if (cur === E) break;
      for (const n of near(cur)) { if (wall[n] || done[n]) continue; const d = cost[cur] + 1; if (d < cost[n]) { cost[n] = d; prev[n] = cur; open.push(n); } }
    }
    const path = []; if (done[E]) for (let i = E; i !== -1; i = prev[i]) path.unshift(i);
    return { order, path };
  }
  const maze = () => { do { for (let i = 0; i < N; i++) wall[i] = rnd() < .27 ? 1 : 0; wall[S] = wall[E] = 0; } while (!search('bfs').path.length); };

  const size = () => {
    const w = cv.clientWidth || 600, dpr = Math.min(2, window.devicePixelRatio || 1);
    cell = w / C; cv.width = Math.round(w * dpr); cv.height = Math.round(cell * R * dpr); cv.style.height = (cell * R) + 'px'; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const box = (i, color, inset = 1, a = 1) => { ctx.globalAlpha = a; ctx.fillStyle = color; ctx.fillRect((i % C) * cell + inset, (i / C | 0) * cell + inset, cell - inset * 2, cell - inset * 2); ctx.globalAlpha = 1; };
  function draw() {
    ctx.clearRect(0, 0, cv.clientWidth, cell * R);
    for (let i = 0; i < N; i++) if (wall[i]) box(i, C_LIGHT, 1, .2);
    if (run) {
      for (let k = 0; k < shown; k++) box(run.order[k], C_GOLD, 1, .34);
      for (let k = 0; k < pathShown; k++) box(run.path[k], C_OK);
    }
    box(S, C_GOLD, 0); box(E, C_OK, 0);
    ctx.fillStyle = C_DARK; ctx.font = `700 ${Math.max(8, cell * .55)}px system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('A', (S % C + .5) * cell, ((S / C | 0) + .54) * cell); ctx.fillText('B', (E % C + .5) * cell, ((E / C | 0) + .54) * cell);
  }
  const say = () => { out.textContent = run.path.length ? `${NAME[algo]} looked at ${run.order.length} cells to find a path of ${run.path.length - 1} steps.` : `${NAME[algo]} looked at ${run.order.length} cells. There is no way through: remove a wall.`; };
  function play(quick) {
    cancelAnimationFrame(raf); run = search(algo);
    if (quick || reduce) { shown = run.order.length; pathShown = run.path.length; draw(); say(); return; }
    shown = 0; pathShown = 0; out.textContent = `${NAME[algo]} is searching.`;
    const step = () => {
      if (shown < run.order.length) shown = Math.min(run.order.length, shown + 3);
      else if (pathShown < run.path.length) pathShown = Math.min(run.path.length, pathShown + 2);
      draw();
      if (shown < run.order.length || pathShown < run.path.length) raf = requestAnimationFrame(step); else say();
    };
    raf = requestAnimationFrame(step);
  }

  btns.forEach(b => b.addEventListener('click', () => { algo = b.dataset.algo; btns.forEach(x => x.setAttribute('aria-pressed', String(x === b))); play(); }));
  if (again) again.addEventListener('click', () => { maze(); play(); });
  /* walls: a click or tap flips one cell; with a mouse, dragging paints */
  const at = e => { const r = cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / cell), y = Math.floor((e.clientY - r.top) / cell); return x < 0 || y < 0 || x >= C || y >= R ? -1 : y * C + x; };
  let paint = -1;
  cv.addEventListener('pointerdown', e => { const i = at(e); if (i < 0 || i === S || i === E) return; wall[i] ^= 1; paint = e.pointerType === 'mouse' ? wall[i] : -1; play(true); });
  cv.addEventListener('pointermove', e => { if (paint < 0 || !(e.buttons & 1)) return; const i = at(e); if (i < 0 || i === S || i === E || wall[i] === paint) return; wall[i] = paint; play(true); });
  addEventListener('pointerup', () => { paint = -1; });
  if ('ResizeObserver' in window) new ResizeObserver(() => { if (cv.clientWidth) { size(); draw(); } }).observe(cv);

  maze(); size(); play();
}
