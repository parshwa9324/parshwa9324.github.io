/* Particle portrait of Parshwa.
   A slowly turning orb of light nodes prints itself, top to bottom, into his face.
   The face is a real 3D point cloud (photo + depth map). The pointer is the light: the head turns towards it
   and is lit from it. Hovering opens a lens that shows the 3D shape the depth model found.
   A click bursts the points out and they fall back. On scroll the points rise away like paper lanterns.
   v12: three views share one point cloud: Cloud (the lit photo), Depth (the whole face as the 3D surface the
   depth model found, with moving contour lines) and Scan (the face redrawn as scan lines). A sweep can be called on demand.
   Raw WebGL2, no libraries. Maps come from src/portrait_maps.py. */
export function mountPortrait(canvas, opts = {}) {
  const o = Object.assign({
    color: 'assets/img/portrait_color.webp', depth: 'assets/img/portrait_depth.webp',
    mode: 'cloud',          /* 'cloud' = dense points, 'lines' = scan lines */
    lineGap: 3, step: 1,
    zScale: 0.5, size: 4.8, tint: 0.3,
    warm: [1.0, 0.72, 0.34], cool: [0.36, 0.40, 1.0], rim: [0.55, 0.85, 1.0],
    fill: 0.98, offsetX: 0, offsetY: 0, pivotY: 0.17,
    intro: 3.4, dust: 70, onReady: null, reduce: false, debug: false,
    sweep: true, sweepEvery: 11, sweepDur: 2.1,
    ambient: .2, smooth: 0               /* v13: blur radius (px) for the 8-bit depth map before normals; 0 keeps the v12 behaviour */
  }, opts);
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) return null;

  const VS = `#version 300 es
  in vec3 aTarget; in vec3 aStart; in vec3 aColor; in vec3 aNormal; in vec4 aRand;
  uniform mat4 uProj, uMV; uniform float uTime, uProgress, uScatter, uScale, uFocus, uAspect, uPush, uBurst, uTint, uLines, uDepthMode, uSweep;
  uniform vec2 uMouse; uniform vec3 uLight, uWarm, uCool, uRim;
  uniform float uLine, uLineY, uAmb, uDense;   /* v13 cold open: 1 = points wait as a blurred guess until the scan line (screen y, NDC) has passed them */
  out vec3 vColor; out float vAlpha;
  vec3 n3(vec3 p){return vec3(sin(p.y*1.7+p.z*2.3+uTime*.55),sin(p.z*1.9+p.x*2.1+uTime*.47),sin(p.x*2.2+p.y*1.6+uTime*.63));}
  mat3 rotY(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s, 0.,1.,0., s,0.,c);}
  void main(){
    float u = aRand.z, v = aRand.w;                       /* position in the photo, 0..1 */
    float k = clamp(uProgress*2.1 - aRand.x*1.1, 0., 1.); /* the top of the head arrives first */
    if (uLine > .5) { vec4 ct = uProj * uMV * vec4(aTarget, 1.); k = clamp((ct.y/ct.w - uLineY) * 9. + (aRand.y - .5) * .5, 0., 1.); }
    float e = k*k*(3.-2.*k);
    vec3 s = rotY(uTime*.32) * aStart;                    /* the orb turns while it waits */
    if (uLine > .5) s = aTarget + n3(aTarget*3.1 + aRand.x*7.) * (.03 + .05*aRand.y) + vec3(0., 0., (aRand.y - .5) * .16);   /* the guess: roughly right, never still */
    vec3 p = mix(s, aTarget, e);
    float fly = sin(e*3.14159);
    p += n3(p*2.3 + aRand.x*9.) * .06 * fly;              /* swirl in flight */
    p.z += fly * .16;                                     /* arc towards the viewer, then settle */
    /* breathing: neighbours move together, so the surface stays whole */
    p += mix(n3(aTarget*2.2) * .0045, vec3(0., sin(aTarget.x*9. + uTime*1.1)*.0025, sin(aTarget.x*7. - uTime*.9 + aTarget.y*5.)*.006), uLines) * e;
    /* shoulders dissolve: points near the bottom fall away and fade, endlessly */
    float base = smoothstep(.74, 1., v);
    float drop = fract(uTime*(.05 + aRand.y*.06) + aRand.x*5.);
    p.y -= base * drop * .22 * e;
    p.x += base * (aRand.y - .5) * drop * .08 * e;
    /* click: burst out along the surface, then fall back */
    vec3 dir = normalize(aNormal*1.4 + n3(aTarget*17. + 3.)*.8);
    p += dir * uBurst * (.25 + aRand.y*.45);
    /* scroll: rise and spread like lanterns */
    vec3 lift = vec3((aRand.y-.5)*1.6, .55 + aRand.x*1.4, (aRand.z-.5)*1.2);
    p += lift * uScatter * uScatter * (.6 + aRand.y);
    p += n3(p*1.3)*.12*uScatter;

    vec4 mv = uMV * vec4(p, 1.);
    vec4 c = uProj * mv;
    gl_Position = c;
    vec2 ndc = c.xy / c.w;
    float d = length((ndc - uMouse) * vec2(uAspect, 1.));
    float lensR = .22, live = uPush * e * (1. - uScatter);
    float lens = (1. - smoothstep(lensR*.55, lensR, d)) * live;
    float ring = (1. - smoothstep(0., .007, abs(d - lensR*.86))) * live;

    /* colour: the photo, split-toned cool in shadow and lantern-warm in light, lit from the pointer */
    float lum = dot(aColor, vec3(.299,.587,.114));
    vec3 duo = mix(uCool*.40, uWarm*.95, smoothstep(.06, .7, lum));
    vec3 col = mix(aColor, duo, uTint);
    vec3 n = normalize(mat3(uMV) * aNormal);
    float diff = max(dot(n, normalize(uLight)), 0.);
    float rim = pow(1. - clamp(n.z, 0., 1.), 2.2);
    col = col * (uAmb + (1.02 - uAmb)*diff) + uRim * rim * .7;   /* uAmb .2 = the v12 light; higher keeps more of the photo's own light */
    float front = smoothstep(.35, .8, e) * (1. - smoothstep(.82, 1., e));   /* bright print line */
    col += uWarm * front * 1.4 / uDense + uWarm * uBurst * .6;   /* uDense: a denser cloud (the HD maps) gets less light per point, so the orb and the print line never burn out to white */
    /* inside the lens the skin turns to sculpted stone: the 3D shape the depth model found */
    float sd = max(dot(n, normalize(vec3(-.55, .5, .7))), 0.);
    float f = fract(aTarget.z*90. - uTime*.5);
    float contour = 1. - smoothstep(0., .07, min(f, 1. - f));
    vec3 seen = vec3(.84,.9,1.) * (.12 + 1.2*pow(sd, 1.3)) + uRim * contour * .45 + uRim * rim * .9;
    float depthBlend = clamp(max(lens, uDepthMode * e * (1. - uScatter)), 0., 1.);   /* Depth view: the whole face */
    col = mix(col, seen, depthBlend);
    col += uRim * ring * .9;
    /* Scan view: rows of the face light up as scan lines, warm in front and cool behind */
    float rowWave = .5 + .5 * sin(v * 260. + uTime * .6);
    float scanKeep = mix(1., smoothstep(.55, .92, rowWave), uLines);
    col = mix(col, mix(uWarm*.92, uRim, smoothstep(.2, .85, aTarget.z + .5)) * (.35 + lum*1.15), uLines * .45 * e);
    /* the check: a thin line passes down the face; the band it touches shows the 3D shape, like a scan */
    float sOn = step(-.5, uSweep) * e * (1. - uScatter);
    float band = (1. - smoothstep(0., .06, abs(v - uSweep))) * sOn;
    float sline = (1. - smoothstep(0., .007, abs(v - uSweep))) * sOn;
    col = mix(col, seen, band * .85 * (1. - depthBlend));
    col += uWarm * sline * 1.25;
    col = mix(col, uWarm*1.2 + .15, clamp(uScatter*1.3 - .2, 0., .85));     /* lanterns glow warm */
    float guessing = uLine * (1. - e);
    col = mix(col, (.25 + dot(col, vec3(.299,.587,.114))) * uWarm, guessing * .8);   /* a guess has no colour of its own, only the glow of the points it came from */
    col *= mix(mix(1. + .9 / uDense, .7, uLine), 1., e);                                  /* orb nodes are brighter */
    float glint = step(.993, aRand.y) * pow(.5 + .5*sin(uTime*1.1 + aRand.x*40.), 12.) * e * (1. - depthBlend);
    col += uWarm * glint * .7;
    vColor = col;

    float dof = abs(-mv.z - uFocus);
    float sz = mix((.72 + lum*.5) * (.97 + aRand.y*.06) * (1. + glint*.5), (.42 + lum*1.15) * (.35 + .9*scanKeep), uLines);
    gl_PointSize = uScale * sz * (1. - lens*.12) * (1. + dof*2.4 + uScatter*1.2) * (1. + guessing*1.7) / c.w;
    float edge = smoothstep(0., .07, min(u, 1. - u));
    float a = mix(.25 / uDense, .9, e) / (1. + dof*2.8);
    a *= 1. - guessing*.42;
    a *= mix(1., (1. - drop) * (1. - base*.55), base * e);
    a *= mix(1., edge, e);
    a *= mix(1., scanKeep, uLines * e);
    a *= 1. - smoothstep(.55, 1., uScatter);
    vAlpha = a;
  }`;
  const FS = `#version 300 es
  precision highp float; in vec3 vColor; in float vAlpha; out vec4 o;
  void main(){ vec2 c = gl_PointCoord - .5; float a = (1. - smoothstep(.26, .5, length(c))) * vAlpha; o = vec4(vColor*a, a); }`;

  /* shaders compile in the background where the browser allows it, so the page never waits on the GPU */
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
  const program = (vs, fs) => { const p = gl.createProgram(), a = sh(gl.VERTEX_SHADER, vs), b = sh(gl.FRAGMENT_SHADER, fs); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); p._s = [a, b]; return p; };
  const pcx = gl.getExtension('KHR_parallel_shader_compile');
  const linked = p => new Promise(res => { if (!pcx) return res(); const poll = () => (gl.getProgramParameter(p, pcx.COMPLETION_STATUS_KHR) ? res() : setTimeout(poll, 20)); poll(); });
  const check = p => { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(p._s.map(s => gl.getShaderInfoLog(s)).join(' ') + gl.getProgramInfoLog(p)); };
  let prog = null, dprog = null;
  const u = {}, du = {};

  /* lanterns: a few warm lights drifting up behind the face, the Uttarayan night sky */
  const DVS = `#version 300 es
  in vec4 aD; uniform float uTime, uScale, uScatter; out float vA;
  void main(){
    float sp = .012 + aD.w*.022;
    float y = fract(aD.y*.5 + .5 + uTime*sp*(1. + uScatter*3.)) * 2.5 - 1.25;
    float x = aD.x + sin(uTime*.25 + aD.w*20.)*.025;
    gl_Position = vec4(x, y, 0., 1.);
    float tw = .6 + .4*sin(uTime*(.5 + aD.w) + aD.w*30.);
    gl_PointSize = uScale * (1.2 + aD.z*aD.z*7.);
    vA = (.10 + .38*aD.z) * tw * smoothstep(-1.25, -.85, y) * (1. - smoothstep(.85, 1.25, y));
  }`;
  const DFS = `#version 300 es
  precision highp float; in float vA; out vec4 o;
  void main(){ float r = length(gl_PointCoord - .5); float a = (1. - smoothstep(.0, .5, r)) * vA; o = vec4(vec3(1., .74, .38)*a, a); }`;
  let dvao = null;
  async function buildPrograms() {
    prog = program(VS, FS); dprog = program(DVS, DFS);
    await Promise.all([linked(prog), linked(dprog)]);
    check(prog); check(dprog);
    ['uProj','uMV','uTime','uProgress','uScatter','uScale','uFocus','uAspect','uPush','uBurst','uTint','uLines','uDepthMode','uSweep','uMouse','uLight','uWarm','uCool','uRim','uLine','uLineY','uAmb','uDense'].forEach(n => u[n] = gl.getUniformLocation(prog, n));
    Object.assign(du, { t: gl.getUniformLocation(dprog, 'uTime'), s: gl.getUniformLocation(dprog, 'uScale'), sc: gl.getUniformLocation(dprog, 'uScatter') });
    dvao = gl.createVertexArray(); gl.bindVertexArray(dvao);
    const d = []; for (let i = 0; i < o.dust; i++) d.push(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random(), Math.random());
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW);
    const l = gl.getAttribLocation(dprog, 'aD'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
  }

  const load = src => new Promise((res, rej) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.decoding = 'async'; i.onload = () => (i.decode ? i.decode().catch(() => {}).then(() => res(i)) : res(i)); i.onerror = rej; i.src = src; });
  const pixels = img => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); return x.getImageData(0, 0, img.width, img.height).data; };

  let count = 0, vao = null, ready = false, t0 = 0, aspect = 1.25;
  const st = { tx: 0, ty: 0, rx: 0, ry: 0, mx: 5, my: 5, tmx: 5, tmy: 5, lx: .15, ly: .4, cl: null, push: 0, pushT: 0,
    burst: 0, burstV: 0, scatter: 0, visible: true, raf: 0, last: -1e9, frozen: false, swStart: -1e9, swForce: null, t: 0,
    lines: o.mode === 'lines' ? 1 : 0, linesT: o.mode === 'lines' ? 1 : 0, depth: 0, depthT: 0,
    cam: null };   /* v13: a director can take the camera and the reveal for the cold open */

  const idle = () => new Promise(r => (window.requestIdleCallback ? requestIdleCallback(() => r(), { timeout: 300 }) : setTimeout(r, 16)));
  const tick = () => new Promise(r => setTimeout(r, 0));   /* a breath between heavy steps: no single task holds the page */
  Promise.all([load(o.color), load(o.depth)]).then(async ([ci, di]) => {
    await idle();
    await buildPrograms();
    await idle();
    const W = ci.width, H = ci.height, step = o.step, C = pixels(ci); await tick(); const Dp = pixels(di); await tick();
    aspect = H / W;
    /* tone: stretch the face's 2nd..98.5th percentile (from a histogram), keep highlights off white */
    const hist = new Uint32Array(256); let tot = 0;
    for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) { const i = y * W + x; if (C[i * 4 + 3] >= 70) { hist[(.299 * C[i * 4] + .587 * C[i * 4 + 1] + .114 * C[i * 4 + 2]) | 0]++; tot++; } }
    const pct = q => { let acc = 0; for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= tot * q) return v; } return 255; };
    const lo = pct(.02), hi = pct(.985); await tick();
    const tone = v => { const x = Math.min(1, Math.max(0, (v - lo) / Math.max(1, hi - lo))); return .03 + .78 * x; };
    /* count, then fill typed arrays */
    let n = 0; for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) if (C[(y * W + x) * 4 + 3] >= 70) n++;
    const T = new Float32Array(n * 3), S = new Float32Array(n * 3), K = new Float32Array(n * 3), Nn = new Float32Array(n * 3), R = new Float32Array(n * 4);
    const nodes = 720, gold = Math.PI * (3 - Math.sqrt(5)), NP = new Float32Array(nodes * 3);
    for (let i = 0; i < nodes; i++) { const y = 1 - (i + .5) / nodes * 2, r = Math.sqrt(1 - y * y), th = gold * i; NP[i * 3] = Math.cos(th) * r; NP[i * 3 + 1] = y; NP[i * 3 + 2] = Math.sin(th) * r; }
    const gauss = () => (Math.random() + Math.random() + Math.random()) / 3 - .5; await tick();
    /* larger maps have gentler slopes per pixel, so 8-bit depth would stripe: a small box blur in floats restores the in-between values */
    let Df = null;
    if (o.smooth > 0) {
      const r = o.smooth | 0, n1 = W * H, a0 = new Float32Array(n1), a1 = new Float32Array(n1);
      for (let i = 0; i < n1; i++) a0[i] = Dp[i * 4];
      await tick(); let tb = performance.now();
      for (let y = 0; y < H; y++) { let acc = 0, cnt = 0; const row = y * W;
        if (performance.now() - tb > 10) { await tick(); tb = performance.now(); }
        for (let x = -r; x < W; x++) { const xi = x + r, xo = x - r - 1; if (xi < W) { acc += a0[row + xi]; cnt++; } if (xo >= 0) { acc -= a0[row + xo]; cnt--; } if (x >= 0) a1[row + x] = acc / cnt; } }
      await tick(); tb = performance.now();
      for (let x = 0; x < W; x++) { let acc = 0, cnt = 0;
        if (performance.now() - tb > 10) { await tick(); tb = performance.now(); }
        for (let y = -r; y < H; y++) { const yi = y + r, yo = y - r - 1; if (yi < H) { acc += a1[yi * W + x]; cnt++; } if (yo >= 0) { acc -= a1[yo * W + x]; cnt--; } if (y >= 0) a0[y * W + x] = acc / cnt; } }
      Df = a0; await tick();
    }
    const A = i => C[i * 4 + 3], D = Df ? (i => Df[i]) : (i => Dp[i * 4]), g = o.zScale * W / 255 / step;
    let k = 0, t0b = performance.now();
    for (let y = 0; y < H; y += step) {
      for (let x = 0; x < W; x += step) {
        const i = y * W + x; if (A(i) < 70) continue;
        /* surface normal from the depth map: a 3-pixel central difference (8-bit depth makes 1-pixel slopes stripy),
           falling back to 1 pixel, then one-sided, at the silhouette */
        const pick = (c, f) => (A(c) >= 40 ? c : f);
        const l1 = x >= 1 ? pick(i - 1, i) : i, r1 = x < W - 1 ? pick(i + 1, i) : i;
        const t1 = y >= 1 ? pick(i - W, i) : i, b1 = y < H - 1 ? pick(i + W, i) : i;
        const l = x >= 3 ? pick(i - 3, l1) : l1, r = x < W - 3 ? pick(i + 3, r1) : r1;
        const tp = y >= 3 ? pick(i - 3 * W, t1) : t1, bt = y < H - 3 ? pick(i + 3 * W, b1) : b1;
        const dx = (D(r) - D(l)) / Math.max(1, r - l), dy = (D(bt) - D(tp)) / Math.max(1, (bt - tp) / W);
        const nx = -dx * g * step, ny = dy * g * step, m = Math.hypot(nx, ny, 1);
        const fx = x + .5 + (Math.random() - .5) * .8 * step, fy = y + .5 + (Math.random() - .5) * .8 * step;
        T[k * 3] = fx / W - .5; T[k * 3 + 1] = -(fy / H - .5) * aspect; T[k * 3 + 2] = (D(i) / 255 - .5) * o.zScale;
        const c0 = C[i * 4], c1 = C[i * 4 + 1], c2 = C[i * 4 + 2], L = .299 * c0 + .587 * c1 + .114 * c2, f = L > 1 ? tone(L) * 255 / L : 1;
        K[k * 3] = Math.min(1, c0 * f / 255); K[k * 3 + 1] = Math.min(1, c1 * f / 255); K[k * 3 + 2] = Math.min(1, c2 * f / 255);
        Nn[k * 3] = nx / m; Nn[k * 3 + 1] = ny / m; Nn[k * 3 + 2] = 1 / m;
        if (Math.random() < .16) { const th = Math.random() * 6.283, ph = Math.acos(2 * Math.random() - 1), rr = 1.1 + Math.random() * 2.4;
          S[k * 3] = rr * Math.sin(ph) * Math.cos(th); S[k * 3 + 1] = rr * Math.cos(ph) * .8; S[k * 3 + 2] = rr * Math.sin(ph) * Math.sin(th) - .4; }
        else { const nd = ((Math.random() * nodes) | 0) * 3, R0 = .40 + Math.random() * .012;
          S[k * 3] = NP[nd] * R0 + gauss() * .022; S[k * 3 + 1] = NP[nd + 1] * R0 + gauss() * .022 + .12; S[k * 3 + 2] = NP[nd + 2] * R0 + gauss() * .022; }
        R[k * 4] = Math.min(1, fy / H * .92 + Math.random() * .12); R[k * 4 + 1] = Math.random(); R[k * 4 + 2] = fx / W; R[k * 4 + 3] = fy / H;
        k++;
      }
      if (performance.now() - t0b > 10) { await tick(); t0b = performance.now(); }   /* stay out of the way of the page */
    }
    count = n;
    vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const buf = (data, name, size) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); const l = gl.getAttribLocation(prog, name); if (l < 0) return; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0); };
    for (const [data, name, size] of [[T, 'aTarget', 3], [S, 'aStart', 3], [K, 'aColor', 3], [Nn, 'aNormal', 3], [R, 'aRand', 4]]) { gl.bindVertexArray(vao); buf(data, name, size); await tick(); }
    ready = true; t0 = performance.now();
    if (o.onReady) o.onReady(count);
    loop();
  }).catch(err => { console.error(err); canvas.dispatchEvent(new CustomEvent('portrait-failed')); });

  const persp = (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); };
  /* model-view: turn about the head (pivot), then place in front of the camera (column-major) */
  const modelView = (rx, ry, tx, ty, z, py) => {
    const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry);
    const m = [cy, sx * sy, -cx * sy, 0, 0, cx, sx, 0, sy, -sx * cy, cx * cy, 0];
    return new Float32Array([...m, m[4] * -py + tx, m[5] * -py + py + ty, m[6] * -py - z, 1]);
  };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2), w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    const W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    return { w, h, dpr };
  }
  function draw(t) {
    const { w, h, dpr } = resize();
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (!ready) return;
    const cam = st.cam;
    const progress = cam && cam.progress != null ? cam.progress : (o.reduce ? 1 : Math.min(1, t / o.intro));
    const idle = !st.frozen && (performance.now() - st.last) > 2600, a = t * .35;
    const tx = cam ? cam.yaw || 0 : (idle ? Math.sin(a) * .2 : st.tx), ty = cam ? cam.pitch || 0 : (idle ? Math.sin(a * .7) * .06 : st.ty);
    const lx = cam ? (cam.lx ?? .32) : (idle ? .5 + Math.sin(a * .8 - 1.2) * .42 : st.lx), ly = cam ? (cam.ly ?? .4) : (idle ? .4 : st.ly);
    const ease = st.frozen || cam ? 1 : .06;
    st.ry += (tx - st.ry) * ease; st.rx += (ty - st.rx) * ease;
    st.mx += (st.tmx - st.mx) * (st.frozen ? 1 : .2); st.my += (st.tmy - st.my) * (st.frozen ? 1 : .2);
    st.push += (st.pushT - st.push) * (st.frozen ? 1 : .08);
    const vEase = st.frozen || o.reduce ? 1 : .07;                       /* views blend, never jump */
    st.lines += (st.linesT - st.lines) * vEase; st.depth += (st.depthT - st.depth) * vEase; st.t = t;
    if (!st.cl) st.cl = [lx, ly];
    st.cl[0] += (lx - st.cl[0]) * ease; st.cl[1] += (ly - st.cl[1]) * ease;
    st.burstV += -st.burst * .028 - st.burstV * .075; st.burst = Math.max(0, st.burst + st.burstV);   /* spring back */
    const asp = w / h, fov = .62, tf = 2 * Math.tan(fov / 2);
    const z = Math.max((aspect / o.fill) / tf, (1.08 / Math.min(1, o.fill * 1.05)) / (tf * asp)) / (cam ? cam.zoom || 1 : 1);
    const visW = tf * z * asp, visH = tf * z;
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (o.dust > 0) {
      gl.useProgram(dprog); gl.bindVertexArray(dvao);
      gl.uniform1f(du.t, o.reduce ? 0 : t + 40); gl.uniform1f(du.s, dpr * Math.min(1.4, h / 800)); gl.uniform1f(du.sc, st.scatter);
      gl.drawArrays(gl.POINTS, 0, o.dust);
    }
    gl.useProgram(prog); gl.bindVertexArray(vao);
    gl.uniformMatrix4fv(u.uProj, false, persp(fov, asp, .1, 30));
    gl.uniformMatrix4fv(u.uMV, false, modelView(o.reduce ? 0 : st.rx, o.reduce ? 0 : st.ry, (o.offsetX + (cam ? cam.x || 0 : 0)) * visW, (o.offsetY + (cam ? cam.y || 0 : 0)) * visH, z, o.pivotY));
    gl.uniform1f(u.uTime, o.reduce ? 0 : t); gl.uniform1f(u.uProgress, progress); gl.uniform1f(u.uScatter, st.scatter);
    gl.uniform1f(u.uScale, o.size * dpr * (h / 900) * (o.step > 1 ? 1.95 : 1) * (1 - .3 * st.lines));
    gl.uniform1f(u.uFocus, z); gl.uniform1f(u.uAspect, asp);
    gl.uniform1f(u.uPush, o.reduce ? 0 : st.push); gl.uniform1f(u.uBurst, o.reduce ? 0 : st.burst);
    gl.uniform1f(u.uTint, o.tint); gl.uniform1f(u.uLines, st.lines); gl.uniform1f(u.uDepthMode, st.depth);
    /* first scan right after the face forms, then again every few seconds while nobody is playing with it */
    let sw = -1;
    if (st.swForce != null) sw = st.swForce;
    else if (o.sweep && !o.reduce) {
      if (!cam && t > o.intro + .2 && t - st.swStart > o.sweepEvery && idle) st.swStart = t;
      const ls = (t - st.swStart) / o.sweepDur;
      if (ls >= 0 && ls < 1) sw = -.08 + 1.16 * (ls < .5 ? 2 * ls * ls : 1 - Math.pow(-2 * ls + 2, 2) / 2);
    }
    gl.uniform1f(u.uSweep, sw);
    gl.uniform1f(u.uLine, cam && cam.line ? 1 : 0); gl.uniform1f(u.uLineY, cam && cam.lineY != null ? cam.lineY : 2); gl.uniform1f(u.uAmb, o.ambient); gl.uniform1f(u.uDense, Math.max(count < 200000 ? 1.8 : 1, Math.min(3, count / 180000)));   /* the smaller phone cloud is packed into a small screen, so it gets the same dimming and never forms a white ball */
    gl.uniform2f(u.uMouse, st.mx, st.my);
    gl.uniform3f(u.uLight, (st.cl[0] - .5) * 2.2, (.5 - st.cl[1]) * 1.6 + .2, 1.0);
    gl.uniform3fv(u.uWarm, o.warm); gl.uniform3fv(u.uCool, o.cool); gl.uniform3fv(u.uRim, o.rim);
    gl.drawArrays(gl.POINTS, 0, count);
  }
  function loop() {
    cancelAnimationFrame(st.raf);
    /* v19: off screen the loop stops altogether (no frame callbacks at all); the observer below starts it again */
    const run = now => { if (!st.visible) { st.raf = 0; return; } if (!st.frozen) draw((now - t0) / 1000); st.raf = requestAnimationFrame(run); };
    st.raf = requestAnimationFrame(run);
  }

  const point = (cx, cy) => {
    const r = canvas.getBoundingClientRect(), x = (cx - r.left) / r.width, y = (cy - r.top) / r.height;
    /* the head follows the pointer one-for-one near the face and settles at a three-quarter view beyond it:
       a pointer far away (the text beside it, the menu, the tour bar) must not twist a relief into a profile */
    const yaw = Math.tanh((x - .5) * 2.78); st.tx = (yaw < 0 ? .25 : .36) * yaw;   /* the photo already faces a little left, so it turns less that way */ st.ty = .2 * Math.tanh((y - .5) * 2.25);
    st.lx = Math.max(-.3, Math.min(1.3, x)); st.ly = Math.max(-.25, Math.min(1.25, y)); st.last = performance.now();
    st.tmx = x * 2 - 1; st.tmy = -(y * 2 - 1); st.pushT = (x >= 0 && x <= 1 && y >= 0 && y <= 1) ? 1 : 0;
  };
  if (!o.reduce) {
    window.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') point(e.clientX, e.clientY); }, { passive: true });
    document.addEventListener('pointerleave', () => { st.pushT = 0; });
    /* phones: tilting the phone turns the head and moves the light */
    window.addEventListener('deviceorientation', e => {
      if (e.gamma == null) return;
      st.tx = Math.max(-.6, Math.min(.6, e.gamma / 40)); st.ty = Math.max(-.3, Math.min(.3, (e.beta - 45) / 90));
      st.lx = .5 + st.tx * .6; st.ly = .4 + st.ty; st.last = performance.now();
    }, { passive: true });
  }
  new IntersectionObserver(es => { st.visible = es[es.length - 1].isIntersecting; if (st.visible && ready && !st.raf) loop(); }).observe(canvas);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(st.raf); canvas.dispatchEvent(new CustomEvent('portrait-failed')); });

  const api = {
    setScatter(v) { st.scatter = Math.max(0, Math.min(1, v)); },
    burst(strength = 1) { if (!o.reduce) st.burstV += .09 * strength; },
    /* touch: drag to move the lens and the light */
    touch(x, y, on) { if (o.reduce) return; if (on) point(x, y); else st.pushT = 0; },
    replay() { t0 = performance.now(); st.swStart = -1e9; },
    /* views: 'cloud', 'depth' or 'scan' */
    setMode(m) { st.linesT = m === 'scan' ? 1 : 0; st.depthT = m === 'depth' ? 1 : 0; },
    sweep() { if (!o.reduce && ready) st.swStart = st.t; },
    /* v13 cold open: cine({yaw, pitch, zoom, x, y, lx, ly, line, lineY, progress}) hands the camera and the reveal to a director;
       cine(null) gives them back with the face fully formed. Cloud, Depth, Scan, sweep and replay are untouched. */
    cine(v) {
      if (!v) { if (st.cam) { st.cam = null; t0 = performance.now() - (o.intro + .25) * 1000; st.last = performance.now(); } return; }
      st.cam = v;   /* read live every frame, so the director just mutates it */
    },
    get ready() { return ready; },
    get running() { return !!st.raf; },   /* v19: true only while the face is on screen and drawing */
    get count() { return count; }
  };
  if (o.debug) Object.assign(api, {
    /* deterministic frames for screenshots and videos */
    freeze(on = true) { st.frozen = on; },
    renderAt(t, px, py, opt = {}) {
      if (px != null) { const r = canvas.getBoundingClientRect(); point(r.left + px * r.width, r.top + py * r.height); st.pushT = opt.push ?? 1; }
      else { st.tx = opt.tx ?? 0; st.ty = 0; st.lx = opt.lx ?? .15; st.ly = .4; st.pushT = 0; st.tmx = 5; st.tmy = 5; }
      if (opt.scatter != null) st.scatter = opt.scatter;
      if (opt.burst != null) { st.burst = opt.burst; st.burstV = 0; }
      if (opt.mode != null) { st.linesT = st.lines = opt.mode === 'scan' ? 1 : 0; st.depthT = st.depth = opt.mode === 'depth' ? 1 : 0; }
      st.swForce = opt.sweep ?? -1;
      draw(t);
    }
  });
  return api;
}
