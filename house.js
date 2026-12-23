// Verona House: geometry, materials, lights and the camera route.
// Shared by the page (index.html) and the offline light baker (tools/bake.js).
// Units are metres. +x east, +y up, +z south (towards the pool and the front path).

export const ATLAS = 3072;
export const JPOS = [0, 0, -6.74];   // where JULIET stands
const DENS = 32;              // lightmap texels per metre
const H = 3.3;                // interior ceiling height

// tex: index of the procedural texture, s: metres per tile, a: average albedo (used by the baker),
// r: roughness, f: reflectance at normal incidence, m: metal, planar: reads the floor mirror
export const MATS = {
  plaster:  { tex: 0, s: 3, h: 0.0011,   a: [.68, .605, .515], r: .9,  f: .03 },
  ceil:     { tex: 0, s: 3, h: 0.0006,   a: [.76, .70, .62], r: .95, f: .02 },
  dark:     { tex: 0, s: 3, h: 0.0008,   a: [.045, .040, .036], r: .7, f: .04 },
  floor:    { tex: 1, s: 4.8, h: 0.0016, a: [.60, .535, .45], r: .15, f: .06, planar: 1 },
  walnut:   { tex: 2, s: 2.4, h: 0.0007, a: [.19, .098, .052], r: .42, f: .045 },
  smoked:   { tex: 2, s: 2.4, h: 0.001, a: [.085, .052, .034], r: .5, f: .04 },
  marquina: { tex: 3, s: 3.4, a: [.045, .038, .034], r: .12, f: .05 },
  viola:    { tex: 4, s: 3.0, a: [.66, .58, .49], r: .16, f: .05 },
  travertine:{ tex: 5, s: 3.2, h: 0.0022, a: [.58, .48, .37], r: .5, f: .04 },
  concrete: { tex: 6, s: 3.6, h: 0.003, a: [.36, .335, .30], r: .8, f: .03 },
  boucle:   { tex: 7, s: .55, h: 0.0065, a: [.70, .63, .53], r: 1,   f: .02 },
  linen:    { tex: 14, s: 0.16, h: 0.001,  a: [.74, .69, .61], r: 1,   f: .02 },
  sheer:    { tex: 14, s: .16, h: .0010, a: [.70, .65, .58], r: 1, f: .02, t: .30 },
  mocha:    { tex: 14, s: 0.2, h: 0.0012,  a: [.17, .115, .08], r: 1,  f: .02 },
  greige:   { tex: 14, s: 0.24, h: 0.0014,  a: [.27, .235, .20], r: 1,  f: .02 },
  rug:      { tex: 12, s: 1.6, h: 0.007, a: [.36, .29, .225], r: 1, f: .01 },
  felt:     { tex: 14, s: 0.09, h: 0.0004,  a: [.52, .17, .045], r: 1,  f: .02 },
  leather:  { tex: 15, s: 0.34, h: 0.0009,  a: [.30, .135, .058], r: .45, f: .04 },
  metal:    { tex: -1, a: [.022, .020, .018], r: .35, f: .06 },
  brass:    { tex: -1, a: [.62, .43, .22], r: .25, f: .7, m: 1 },
  steel:    { tex: -1, a: [.55, .52, .48], r: .2, f: .7, m: 1 },
  ceramic:  { tex: -1, a: [.70, .65, .57], r: .25, f: .045 },
  clay:     { tex: 6, s: 1.2, h: 0.0022, a: [.30, .19, .125], r: .8, f: .03 },
  bottle:   { tex: -1, a: [.030, .022, .012], r: .06, f: .07 },
  amber:    { tex: -1, a: [.22, .085, .018], r: .06, f: .07 },
  screen:   { tex: -1, a: [.006, .006, .006], r: .08, f: .05 },
  artA:     { tex: 9, s: 0, a: [.16, .115, .08], r: .7, f: .03 },
  artB:     { tex: 10, s: 0, h: 0, a: [.30, .235, .175], r: .7, f: .03 },
  bark:     { tex: 6, s: 1, h: 0.01, a: [.12, .085, .06], r: 1, f: .02 },
  soil:     { tex: 6, s: 1.5, a: [.05, .038, .03], r: 1, f: .02 },
  hedge:    { tex: 8, s: 1.2, a: [.018, .028, .012], r: 1, f: .01 },
  grass:    { tex: 8, s: 3,  a: [.105, .135, .052], r: 1, f: .01 },
  deck:     { tex: 1, s: 4.8, h: 0.003, a: [.44, .39, .325], r: .42, f: .04, planar: 1 },
  pool:     { tex: 11, s: 4, a: [.10, .30, .30], r: .3, f: .02 },
  onyx:     { tex: 13, s: 1.9, a: [.3, .2, .12], r: .3, f: .04, e: [1.9, 1.28, .72], v: .52 },
  led:      { tex: -1, a: [.5, .5, .5], r: 1, f: 0, e: [7, 5.4, 3.7] },
  lamp:     { tex: -1, a: [.5, .5, .5], r: 1, f: 0, e: [2.6, 1.95, 1.25], v: .62 },
  fire:     { tex: -1, a: [.2, .1, .05], r: 1, f: 0, e: [6, 2.3, .5] },
  dimglow:  { tex: -1, a: [.4, .4, .4], r: 1, f: 0, e: [.9, .68, .44], v: 1.5 },
};

export const ROOMS = {
  reception: { b: [-4, 0, -9, 4, H, 0],      c: [0, 1.7, -3.6] },
  kitchen:   { b: [4, 0, -9, 13, H, 0],      c: [7.2, 1.7, -4.4] },
  living:    { b: [4, 0, -18, 13, H, -9],    c: [8.2, 1.7, -12.0] },
  games:     { b: [-4, 0, -18, 4, H, -9],    c: [1.2, 1.9, -12.2] },
  bedroom:   { b: [-13, 0, -18, -4, H, -9],  c: [-7.6, 1.7, -12.4] },
  bath:      { b: [-13, 0, -9, -4, H, 0],    c: [-7.4, 1.7, -4.8] },
  out:       { b: [-40, -1, -40, 40, 30, 40], c: [3, 2.2, 8.5] },
};

export function roomAt(x, y, z) {
  if (y < H + .3 && y > -.5)
    for (const k in ROOMS) {
      if (k === 'out') continue;
      const b = ROOMS[k].b;
      if (x > b[0] && x < b[3] && z > b[2] && z < b[5]) return k;
    }
  return 'out';
}

// Camera route. p: position, t: what it looks at, ex: exposure, stop: index into STOPS.
export const STOPS = ['arrival', 'reception', 'kitchen', 'living', 'games', 'bedroom', 'bath'];
export const ROUTE = [
  { p: [14.6, 1.85, 20.6], t: [2.7, 2.75, 0], ex: 1.3, stop: 0 },
  { p: [5.4, 1.7, 14.6], t: [.4, 2.4, -2], ex: 1.2 },
  { p: [.5, 1.62, 7.0], t: [0, 1.7, -6], ex: 1.1 },
  { p: [0, 1.6, 1.4], t: [0, 1.55, -7], ex: .95 },
  { p: [0, 1.56, -1.75], t: [0, 1.42, -7], ex: .84, stop: 1 },
  { p: [1.55, 1.56, -3.35], t: [6.5, 1.45, -5.0], ex: .98 },
  { p: [3.7, 1.55, -4.5], t: [12.5, 1.4, -4.7], ex: 1.35 },
  { p: [5.35, 1.52, -4.6], t: [13, 1.38, -4.5], ex: 1.45, stop: 2 },
  { p: [5.9, 1.55, -6.6], t: [8.3, 1.4, -14], ex: 1.3 },
  { p: [6.3, 1.55, -9.0], t: [8.5, 1.35, -17], ex: 1.1 },
  { p: [7.35, 1.5, -10.15], t: [8.55, 1.32, -18], ex: .92, stop: 3 },
  { p: [5.9, 1.52, -12.0], t: [2.5, 1.35, -17.5], ex: 1.0 },
  { p: [4.0, 1.54, -12.2], t: [-1.5, 1.3, -16.8], ex: 1.0 },
  { p: [2.9, 1.58, -11.0], t: [-1.35, 1.12, -17], ex: 1.0, stop: 4 },
  { p: [-.6, 1.56, -10.75], t: [-8.5, 1.3, -13.0], ex: 1.0 },
  { p: [-4.0, 1.54, -10.9], t: [-12, 1.25, -13.4], ex: 1.05 },
  { p: [-6.1, 1.48, -12.3], t: [-13, 1.22, -13.75], ex: 1.1, stop: 5 },
  { p: [-6.15, 1.52, -10.6], t: [-8.0, 1.35, -3.0], ex: 1.05 },
  { p: [-6.1, 1.53, -8.7], t: [-10.6, 1.3, -3.0], ex: .9 },
  { p: [-5.75, 1.5, -6.9], t: [-13, 1.25, -3.7], ex: .84, stop: 6 },
  { p: [-5.0, 1.52, -4.2], t: [-3.0, 1.45, -3.2], ex: .84 },
  { p: [-3.6, 1.54, -3.0], t: [2.2, 1.45, -5.2], ex: .86 },
  { p: [-1.5, 1.55, -2.0], t: [.6, 1.42, -7], ex: .84 },
  { p: [0, 1.56, -1.75], t: [0, 1.42, -7], ex: .84, stop: 7 },
];

export function build() {
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const rr = (a, b) => a + (b - a) * rnd();
  const patches = [], lights = [], glass = [], leaves = [], signs = [], hedges = [];
  let T = [1, 0, 0, 0, 0];
  const tp = p => [T[0] * p[0] + T[1] * p[2] + T[2], p[1] + T[3], -T[1] * p[0] + T[0] * p[2] + T[4]];
  const tn = p => [T[0] * p[0] + T[1] * p[2], p[1], -T[1] * p[0] + T[0] * p[2]];
  // Local frame: origin (x,y,z), rotated so local +z points along the angle (0 south, 90 east, -90 west, 180 north).
  function at(x, y, z, deg, fn) {
    const o = T, a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), q = tp([x, y, z]);
    T = [o[0] * c - o[1] * s, o[1] * c + o[0] * s, q[0], q[1], q[2]];
    fn(); T = o;
  }
  const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

  // Every surface is a parametric grid (nu x nv) with one rectangular chart in the lightmap.
  function patch(mat, nu, nv, P, N, UV, wm, hm, o = {}) {
    const n = nu * nv, p = new Float32Array(n * 3), q = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const a = tp(P[i]), b = norm(tn(N[i]));
      p.set(a, i * 3); q.set(b, i * 3); uv.set(UV[i], i * 2);
    }
    const c = (n >> 1) + (nu >> 1), mid = [0, 0, 0];
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) mid[k] += p[i * 3 + k] / n;
    const room = o.room || roomAt(mid[0] + q[c * 3] * .12, mid[1] + q[c * 3 + 1] * .12, mid[2] + q[c * 3 + 2] * .12);
    const d = o.d || (room === 'out' ? DENS * .48 : DENS);
    const w = Math.max(2, Math.min(700, Math.round(wm * d) + 1)), h = Math.max(2, Math.min(700, Math.round(hm * d) + 1));
    patches.push({ mat, nu, nv, p, n: q, uv, w, h, room, x: 0, y: 0, bake: !MATS[mat].e, nee: !!o.nee });
  }

  const FACES = {
    e: (a, b) => [[b[0], a[1], b[2]], [0, 0, -1], b[2] - a[2], [0, 1, 0], b[1] - a[1], [1, 0, 0]],
    w: (a, b) => [[a[0], a[1], a[2]], [0, 0, 1], b[2] - a[2], [0, 1, 0], b[1] - a[1], [-1, 0, 0]],
    t: (a, b) => [[a[0], b[1], b[2]], [1, 0, 0], b[0] - a[0], [0, 0, -1], b[2] - a[2], [0, 1, 0]],
    b: (a, b) => [[a[0], a[1], a[2]], [1, 0, 0], b[0] - a[0], [0, 0, 1], b[2] - a[2], [0, -1, 0]],
    s: (a, b) => [[a[0], a[1], b[2]], [1, 0, 0], b[0] - a[0], [0, 1, 0], b[1] - a[1], [0, 0, 1]],
    n: (a, b) => [[b[0], a[1], a[2]], [-1, 0, 0], b[0] - a[0], [0, 1, 0], b[1] - a[1], [0, 0, -1]],
  };
  // Box. o.f: faces to draw, o.m: material per face, o.g: grain runs horizontally, o.fit: texture fills the face.
  function B(mat, x0, y0, z0, x1, y1, z1, o = {}) {
    const ou = o.off ? rnd() * 7 : 0, ov = o.off ? rnd() * 7 : 0;
    for (const k of (o.f || 'ewtbsn')) {
      const [c, du, w, dv, h, n] = FACES[k]([x0, y0, z0], [x1, y1, z1]);
      if (w < 1e-4 || h < 1e-4) continue;
      const mt = (o.m && o.m[k]) || mat, P = [], N = [], UV = [];
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
        const p = [0, 1, 2].map(q => c[q] + du[q] * w * i + dv[q] * h * j);
        P.push(p); N.push(n);
        let u, v;
        if (o.fit) { u = i; v = j; }
        else if (k === 't' || k === 'b') { u = p[0]; v = p[2]; }
        else if (k === 'e' || k === 'w') { u = p[2]; v = p[1]; }
        else { u = p[0]; v = p[1]; }
        UV.push(o.g ? [v + ov, u + ou] : [u + ou, v + ov]);
      }
      patch(mt, 2, 2, P, N, UV, w, h, o);
    }
  }
  // Surface of revolution from a profile [[r,y],...], bottom to top. o.sharp splits the profile at every point.
  function lathe(mat, x, y, z, prof, o = {}) {
    const seg = o.seg || 24, sx = o.sx || 1, sz = o.sz || 1;
    const run = (pr) => {
      const m = pr.length, nn = [];
      for (let i = 0; i < m; i++) {
        const a = pr[Math.max(0, i - 1)], b = pr[Math.min(m - 1, i + 1)];
        const dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1;
        nn.push([dy / l, -dr / l]);
      }
      const P = [], N = [], UV = []; let len = 0, rmax = 0;
      for (let j = 0; j < m; j++) {
        if (j) len += Math.hypot(pr[j][0] - pr[j - 1][0], pr[j][1] - pr[j - 1][1]);
        rmax = Math.max(rmax, pr[j][0]);
        for (let i = 0; i <= seg; i++) {
          const f = i / seg * Math.PI * 2, s = Math.sin(f), c = Math.cos(f);
          P.push([x + pr[j][0] * s * sx, y + pr[j][1], z + pr[j][0] * c * sz]);
          N.push([nn[j][0] * s / sx, nn[j][1], nn[j][0] * c / sz]);
          UV.push([f * rmax, len + pr[0][1]]);
        }
      }
      patch(mat, seg + 1, m, P, N, UV, Math.min(6.283 * rmax * Math.max(sx, sz), 9), Math.max(len, .04), o);
    };
    if (o.sharp) for (let i = 1; i < prof.length; i++) run([prof[i - 1], prof[i]]); else run(prof);
  }
  const cyl = (mat, x, y, z, r, h, o = {}) => lathe(mat, x, y, z, [[0, 0], [r, 0], [r, h], [0, h]], { sharp: 1, seg: 20, ...o });
  const ball = (mat, x, y, z, r, o = {}) => {
    const pr = []; for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i / 10 * Math.PI; pr.push([Math.max(0, Math.cos(a) * r), Math.sin(a) * r * (o.sy || 1)]); }
    lathe(mat, x, y, z, pr, { seg: 16, ...o });
  };
  // Rounded, optionally puffed box (upholstery). Centre x,z and base y.
  function R(mat, x, y, z, w, h, l, r, o = {}) {
    const hs = [w / 2, h / 2, l / 2], puff = o.puff || 0, cy = y + h / 2;
    r = Math.min(r, hs[0], hs[1], hs[2]) * .999;
    const line = H => { const a = []; for (let i = 0; i <= 3; i++) a.push([-1, (45 - 15 * i) * Math.PI / 180]); const inn = H - r; for (let i = 1; i < 4; i++) a.push([0, -inn + 2 * inn * i / 4]); for (let i = 0; i <= 3; i++) a.push([1, 15 * i * Math.PI / 180]); return a; };
    const ax = { e: [2, 1, 0, -1, 1], w: [2, 1, 0, 1, -1], t: [0, 2, 1, 1, 1], b: [0, 2, 1, 1, -1], s: [0, 1, 2, 1, 1], n: [0, 1, 2, -1, -1] };
    for (const k of (o.f || 'ewtbsn')) {
      const [ia, ib, ic, sa, sc] = ax[k], La = line(hs[ia]), Lb = line(hs[ib]);
      const flipV = k === 't' ? -1 : 1, P = [], N = [], UV = [];
      const ev = (q, HH, sg) => q[0] === 0 ? [q[1] * sg, 0] : [q[0] * (HH - r) * sg, q[0] * Math.tan(q[1]) * sg];
      for (const vb of Lb) for (const va of La) {
        const [ca, ta] = ev(va, hs[ia], sa), [cb, tb] = ev(vb, hs[ib], flipV);
        const L = Math.hypot(ta, tb, 1), n = [0, 0, 0], p = [0, 0, 0];
        n[ia] = ta / L; n[ib] = tb / L; n[ic] = sc / L;
        p[ia] = ca + n[ia] * r; p[ib] = cb + n[ib] * r; p[ic] = sc * (hs[ic] - r) + n[ic] * r;
        if (puff) {
          const ra = Math.max(1e-3, hs[ia] - r), rb = Math.max(1e-3, hs[ib] - r), u = ca / ra, v = cb / rb, fu = Math.max(0, 1 - u * u), fv = Math.max(0, 1 - v * v);
          p[ic] += sc * puff * fu * fu * fv * fv;
          n[ia] += 4 * u * fu * fv * fv * puff / ra; n[ib] += 4 * v * fv * fu * fu * puff / rb;
        }
        P.push([p[0] + x, p[1] + cy, p[2] + z]); N.push(n); UV.push([p[ia] + x + (ic ? 0 : z), p[ib] + y]);
      }
      patch(mat, La.length, Lb.length, P, N, UV, hs[ia] * 2, hs[ib] * 2, { d: 26, ...o });
    }
  }
  // Swept tube along points, elliptical section (rx across, ry along "up"), optional rounded ends.
  function tube(mat, pts, rx, ry, o = {}) {
    const seg = o.seg || 10, n = pts.length, P = [], N = [], UV = []; let len = 0;
    for (let j = 0; j < n; j++) {
      const a = pts[Math.max(0, j - 1)], b = pts[Math.min(n - 1, j + 1)], t = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      let up = Math.abs(t[1]) > .95 ? [1, 0, 0] : [0, 1, 0];
      const n1 = norm(cross(up, t)), n2 = cross(t, n1);
      if (j) len += Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1], pts[j][2] - pts[j - 1][2]);
      let k = 1; const u = j / (n - 1);
      if (o.round) k = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, Math.abs(u * 2 - 1) - (1 - o.round)) / o.round, 2)));
      if (o.taper) k = 1 - (1 - o.taper) * u;
      for (let i = 0; i <= seg; i++) {
        const f = i / seg * Math.PI * 2, c = Math.cos(f), s = Math.sin(f);
        P.push([0, 1, 2].map(q => pts[j][q] + (n1[q] * c * rx + n2[q] * s * ry) * k));
        N.push([0, 1, 2].map(q => n1[q] * c / rx + n2[q] * s / ry));
        UV.push([i / seg * (rx + ry) * 3, len]);
      }
    }
    patch(mat, seg + 1, n, P, N, UV, 3.1 * (rx + ry), len, o);
  }
  // Pleated curtain along local x.
  function curtain(mat, x0, x1, y0, y1, z, o = {}) {
    const n = Math.max(12, Math.round((x1 - x0) * 34)), amp = o.amp || .045, ph = rnd() * 6;
    for (const side of [1, -1]) {
      const P = [], N = [], UV = [];
      for (const y of [y0, y1]) for (let i = 0; i <= n; i++) {
        const u = side > 0 ? i / n : 1 - i / n, x = x0 + (x1 - x0) * u, w = x * 38 + ph + Math.sin(x * 7) * .8;
        P.push([x, y, z + Math.sin(w) * amp + side * .004]); N.push([-Math.cos(w) * amp * 38 * side * .5, 0, side]); UV.push([x, y]);
      }
      patch(mat, n + 1, 2, P, N, UV, (x1 - x0) * 1.6, y1 - y0, { d: 24, ...o });
    }
  }
  const F = (mat, x0, z0, x1, z1, y = 0, o) => B(mat, x0, y - .01, z0, x1, y, z1, { f: 't', ...o });
  const C = (mat, x0, z0, x1, z1, y = H, o) => B(mat, x0, y, z0, x1, y + .01, z1, { f: 'b', ...o });
  // Vertical battens standing on local z=z0, over a dark backing.
  function slats(mat, x0, x1, y0, y1, z0, dep = .05, pitch = .075, w = .042, back = 'dark') {
    B(back, x0, y0, z0 - .02, x1, y1, z0, { f: 's' });
    const n = Math.round((x1 - x0) / pitch);
    for (let i = 0; i < n; i++) { const x = x0 + (i + .5) * (x1 - x0) / n; B(mat, x - w / 2, y0, z0, x + w / 2, y1, z0 + dep, { f: 'ews', off: 1 }); }
  }

  // ---------- lights ----------
  const WARM = [1, .79, .565];
  // Recessed downlight (or uplight). i: strength, deg: half beam angle, aim: direction.
  function spot(x, y, z, o = {}) {
    const p = tp([x, y, z]), d = norm(tn(o.aim || [0, -1, 0])), up = d[1] > .3;
    const c = o.c || WARM, wide = !up && (o.deg || 24) >= 22 && y > 3, i = (o.i || 7) * (wide ? 2.3 : 1), a = ((o.deg || 24) + (wide ? 8 : 0)) * Math.PI / 180;
    lights.push({ k: 0, p: [p[0], p[1] + (up ? .03 : -.03), p[2]], d, c: c.map(v => v * i), ci: Math.cos(a * .35), co: Math.cos(Math.min(1.45, a * 1.65)), r: .035, range: o.range || 9 });
    if (!o.hide) {
      if (up) { cyl('metal', x, y - .02, z, .055, .02, { seg: 12 }); lathe('led', x, y + .002, z, [[.034, 0], [0, .001]], { seg: 12 }); }
      else { lathe('metal', x, y - .004, z, [[.036, .002], [.056, 0], [.058, .004]], { seg: 16 }); lathe('led', x, y - .002, z, [[0, 0], [.036, .001]], { seg: 12 }); }
    }
  }
  // Rectangular area light: corner c, edges u and v, emits towards u x v.
  function area(c, u, v, e, o = {}) {
    const n = norm(cross(u, v)), lu = Math.hypot(...u), lv = Math.hypot(...v);
    lights.push({ k: 1, p: tp(c), u: tn(u), v: tn(v), n: tn(n), c: e, A: lu * lv, range: o.range || 8, fire: o.fire });
    if (o.mat) {
      const P = [], N = [], UV = [];
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { P.push([0, 1, 2].map(k => c[k] + u[k] * i + v[k] * j)); N.push(n); UV.push([(o.ox || 0) + i * lu, (o.oy || 0) + j * lv]); }
      patch(o.mat, 2, 2, P, N, UV, .1, .1, { nee: 1 });
    }
  }
  const led = (c, u, v, k = 1, range = 7) => area(c, u, v, MATS.led.e.map(x => x * k), { mat: 'led', range });

  // ---------- walls ----------
  function wall(ax, c, a0, a1, ops, neg, pos, o = {}) {
    const t = .12, h = o.h || H;
    const bx = (p0, p1, y0, y1, f) => ax === 'x'
      ? B(pos, c - t, y0, p0, c + t, y1, p1, { m: { w: neg, e: pos }, f })
      : B(pos, p0, y0, c - t, p1, y1, c + t, { m: { n: neg, s: pos }, f });
    const side = ax === 'x' ? 'ew' : 'ns', ends = ax === 'x' ? 'ns' : 'ew';
    let q = a0;
    for (const [s, e, hh, y0] of ops) {
      if (s > q) bx(q, s, 0, h, side + ends);
      if (hh < h) bx(s, e, hh, h, side + 'b');
      if (y0) bx(s, e, 0, y0, side + 't');
      // bronze portal liner
      if (!o.bare) {
        const k = .02, w = t + .025, Y = y0 || 0;
        const L = (p0, y00, p1, y11) => ax === 'x' ? B('metal', c - w, y00, p0, c + w, y11, p1) : B('metal', p0, y00, c - w, p1, y11, c + w);
        L(s, Y, s + k, hh); L(e - k, Y, e, hh); L(s, hh - k, e, hh);
      }
      q = e;
    }
    if (q < a1) bx(q, a1, 0, h, side + ends);
  }
  const G = (x0, y0, z0, x1, y1, z1) => glass.push([x0, y0, z0, x1, y1, z1]);
  function mullionsX(z, xs, y1, y0 = 0) {      // glazed screen along x
    for (const x of xs) B('metal', x - .025, y0, z - .06, x + .025, y1, z + .06);
    const a = xs[0], b = xs[xs.length - 1];
    B('metal', a, y0, z - .05, b, y0 + .04, z + .05); B('metal', a, y1 - .05, z - .05, b, y1, z + .05);
    G(a, y0, z, b, y1, z);
  }
  function mullionsZ(x, zs, y1, y0 = 0) {
    for (const z of zs) B('metal', x - .06, y0, z - .025, x + .06, y1, z + .025);
    const a = zs[0], b = zs[zs.length - 1];
    B('metal', x - .05, y0, a, x + .05, y0 + .04, b); B('metal', x - .05, y1 - .05, a, x + .05, y1, b);
    G(x, y0, a, x, y1, b);
  }

  // outer walls
  wall('z', 0, -13, -4, [[-11.6, -5.4, 3.02, 2.36]], 'plaster', 'travertine');
  G(-11.6, 2.36, 0, -5.4, 3.02, 0);
  wall('x', 13, -9, 0, [], 'dark', 'travertine');
  wall('x', 13, -18, -9, [[-17, -10.6, 3.0]], 'plaster', 'travertine');
  mullionsZ(13, [-17, -14.87, -12.73, -10.6], 3.0);
  wall('z', -18, 4, 13, [], 'travertine', 'plaster');
  wall('z', -18, -4, 4, [], 'travertine', 'plaster');
  wall('z', -18, -13, -4, [[-11.6, -5.6, 3.0]], 'travertine', 'plaster');
  mullionsX(-18, [-11.6, -9.6, -7.6, -5.6], 3.0);
  wall('x', -13, -18, 0, [], 'travertine', 'plaster');
  // inner walls
  wall('x', 4, -9, 0, [[-6.5, -2.9, 2.9]], 'plaster', 'dark');
  wall('x', 4, -18, -9, [[-14.4, -11.0, 2.9]], 'plaster', 'plaster');
  wall('x', -4, -18, -9, [[-12.0, -9.75, 2.9]], 'plaster', 'plaster');
  wall('x', -4, -9, 0, [[-4.3, -1.9, 2.9]], 'plaster', 'plaster');
  wall('z', -9, 4, 13, [[4.95, 7.9, 2.9]], 'plaster', 'dark');
  wall('z', -9, -4, 4, [], 'plaster', 'plaster');
  wall('z', -9, -13, -4, [[-7.3, -4.9, 2.9]], 'plaster', 'plaster');
  // front glazing: entrance with the doors slid open, and the kitchen window wall
  mullionsX(0, [-4, -2.6, -1.25], H); mullionsX(0, [1.25, 2.6, 4], H);
  B('metal', -1.25, 2.95, -.05, 1.25, 3.0, .05); G(-1.25, 3, 0, 1.25, H, 0);
  mullionsX(0, [4, 6.25, 8.5, 10.75, 13], H);

  // floors and ceilings
  F('floor', -4, -9, 4, 0); F('floor', 4, -9, 13, 0); F('floor', 4, -18, 13, -9);
  F('floor', -4, -18, 4, -9); F('floor', -13, -18, -4, -9); F('floor', -13, -9, -4, 0);
  C('dark', 4, -9, 13, 0); C('ceil', -4, -18, 4, -9); C('ceil', -13, -18, -4, -9); C('ceil', -13, -9, -4, 0);
  const SK = [7.0, -15.5, 11.0, -13.4];       // living room skylight
  C('ceil', 4, -18, 13, SK[1]); C('ceil', 4, SK[3], 13, -9); C('ceil', 4, SK[1], SK[0], SK[3]); C('ceil', SK[2], SK[1], 13, SK[3]);

  // ---------- reception ----------
  C('ceil', -4, -9, 4, 0);
  for (const s of [[-4, -9, 4, -7.9], [-4, -.9, 4, 0], [-4, -7.9, -3.0, -.9], [3.0, -7.9, 4, -.9]]) B('ceil', s[0], 3.08, s[1], s[2], H, s[3], { f: 'bewns' });
  led([-2.9, 3.13, -7.86], [5.8, 0, 0], [0, .05, 0], .5); led([2.9, 3.13, -.94], [-5.8, 0, 0], [0, .05, 0], .5);
  led([-2.96, 3.13, -1.0], [0, 0, -6.8], [0, .05, 0], .5); led([2.96, 3.13, -7.8], [0, 0, 6.8], [0, .05, 0], .5);
  at(0, 0, -8.88, 0, () => {
    B('marquina', -1.62, 0, 0, 1.62, 3.08, .14, { f: 'ews', d: 26 });
    slats('smoked', -3.86, -1.72, 0, 3.08, .02); slats('smoked', 1.72, 3.86, 0, 3.08, .02);
    led([-1.66, .05, .02], [0, 0, .05], [0, 2.95, 0], .9); led([1.66, .05, .07], [0, 0, -.05], [0, 2.95, 0], .9);
    for (const x of [-3.2, -2.35, 2.35, 3.2]) spot(x, 3.08, .42, { i: 6.5, deg: 20 });
    for (const x of [-.95, .95]) spot(x, 3.08, .5, { i: 9, deg: 18 });
  });
  at(0, 0, -5.9, 0, () => {                       // JULIET's desk
    B('viola', -2.05, 1.02, -.42, 2.05, 1.10, .42, { d: 40 });
    B('viola', -2.05, 0, -.42, -1.95, 1.02, .42, { d: 30 }); B('viola', 1.95, 0, -.42, 2.05, 1.02, .42, { d: 30 });
    B('dark', -1.95, .1, -.3, 1.95, 1.02, .28, { f: 'nb' });
    slats('walnut', -1.95, 1.95, .1, 1.0, .29, .045, .065, .04);
    led([-1.9, .09, .26], [3.8, 0, 0], [0, 0, .05], .7, 5);
    signs.push({ text: 'JULIET', p: tp([0, .60, .355]), w: 1.5, h: .3 });
    R('metal', 1.35, 1.1, .02, .34, .012, .24, .005); B('screen', 1.2, 1.113, -.08, 1.5, 1.118, .12, { f: 't' });
    lathe('clay', -1.45, 1.1, -.02, [[0, 0], [.07, 0], [.11, .07], [.115, .13], [.07, .2], [.045, .23], [.055, .26], [.045, .262], [.03, .2]], { seg: 24, d: 40 });
  });
  // soft light on JULIET's face, as a photographer would hang it
  const soft = (x, y, z, s, e) => { const t = [JPOS[0] - x, 1.56 - y, JPOS[2] + .1 - z], d = norm(t), u = norm(cross(d, [0, 1, 0])), v = cross(d, u); area([0, 1, 2].map(k => [x, y, z][k] - (u[k] + v[k]) * s / 2), u.map(q => q * s), v.map(q => q * s), e.map(q => q), { range: 4.2 }); };
  soft(-1.55, 2.35, -4.75, .9, [.78, .655, .52]); soft(1.9, 1.95, -4.6, .8, [.17, .142, .115]);
  at(1.02, 1.10, -5.86, 0, () => {                       // desk lamp, diary, pen, card holder
    lathe('brass', 0, 0, 0, [[0, 0], [.075, 0], [.078, .006], [.072, .014], [.010, .018], [.008, .30], [0, .30]], { seg: 28, d: 60 }); lathe('lamp', 0, .27, 0, [[.105, 0], [.075, .15]], { seg: 32, nee: 1 });
    lights.push({ k: 2, p: tp([0, .33, 0]), c: [.17, .13, .088], r: .06, range: 4 });
    B('leather', -.62, 0, -.10, -.40, .022, .19, { d: 50 }); B('linen', -.615, .003, -.095, -.395, .019, .193, { f: 'es', d: 50 }); tube('brass', [[-.36, .006, -.06], [-.345, .006, .08]], .004, .004, { seg: 8, d: 60 });
    B('walnut', -1.62, 0, .10, -1.50, .02, .16, { d: 60, g: 1 }); B('ceramic', -1.615, .02, .12, -1.505, .065, .135, { d: 60 });
  });
  for (const x of [-1.2, 0, 1.2]) spot(x, H, -5.5, { i: 7, deg: 22 });
  for (const x of [-1.9, 1.9]) spot(x, H, -2.6, { i: 6, deg: 26 });
  at(3.1, 0, -1.45, -125, () => tubChair('boucle'));
  at(1.95, 0, -1.0, 0, () => sideTable(0, 0, .24, .42));
  lathe('clay', -3.2, 0, -6.6, [[0, 0], [.16, 0], [.25, .2], [.27, .42], [.19, .66], [.1, .76], [.12, .82], [.09, .82], [.07, .7]], { seg: 28 });
  branches(-3.2, .8, -6.6, 1.5, 9);
  spot(-3.2, 3.08, -6.2, { i: 8, deg: 16 });
  B('travertine', -3.86, 0, -8.4, -3.86, 0, -8.4);
  at(-3.87, 0, -.1, 90, () => { B('artB', -.0, 0, 0, 0, 0, 0); });
  spot(-3.45, 3.08, -.95, { i: 6, deg: 18 }); spot(3.45, 3.08, -.95, { i: 6, deg: 18 });
  spot(3.45, 3.08, -7.9, { i: 6, deg: 18 }); spot(-3.45, 3.08, -5.1, { i: 6, deg: 18 });

  // ---------- kitchen and bar ----------
  at(12.86, 0, -4.5, -90, () => {
    slats('smoked', -4.35, -3.55, 0, H, .3); slats('smoked', 3.55, 4.35, 0, H, .3);
    const bays = [[-3.4, -1.75], [-1.15, 1.15], [1.75, 3.4]];
    B('marquina', -1.75, 0, 0, -1.15, H, .42, { f: 'ews' }); B('marquina', 1.15, 0, 0, 1.75, H, .42, { f: 'ews' });
    B('smoked', -3.55, 0, 0, -3.4, H, .42, { f: 'ews' }); B('smoked', 3.4, 0, 0, 3.55, H, .42, { f: 'ews' });
    bays.forEach(([a, b], n) => {
      B('smoked', a, 0, 0, b, .92, .40, { f: 's', off: 1 }); B('marquina', a, .92, 0, b, .96, .42, { f: 'ts' });
      B('smoked', a, 2.72, 0, b, H, .42, { f: 'sb', off: 1 });
      area([a, .96, .02], [b - a, 0, 0], [0, 1.76, 0], MATS.onyx.e, { mat: 'onyx', ox: n * 2.3, range: 7 });
      for (let k = 1; k <= 3; k++) {
        const y = .96 + k * .44;
        if (k < 4) B('metal', a, y, .04, b, y + .018, .34, { f: 'tbs' });
      }
      for (let k = 0; k < 4; k++) {
        const y = .96 + k * .44 + (k ? .018 : 0); let x = a + .12;
        while (x < b - .1) {
          const q = rnd();
          if (n === 2) { bottle(x, y, .2, rnd() < .4 ? 'amber' : 'bottle', rr(.26, .33)); x += rr(.10, .15); }
          else if (n === 0) {
            if (q < .45) { for (let i = 0; i < 5; i++) lathe('ceramic', x + .03, y + i * .012, .2, [[0, 0], [.05, 0], [.105, .012]], { seg: 14, d: 14 }); x += .27; }
            else if (q < .75) { bowl(x + .02, y, .2, rr(.07, .1), rnd() < .5 ? 'clay' : 'ceramic'); x += .25; }
            else { vase(x, y, .2, rr(.16, .28), rnd() < .5 ? 'clay' : 'ceramic'); x += .2; }
          } else {
            if (q < .6) { vase(x, y, .2, rr(.12, .3), ['ceramic', 'amber', 'clay'][rnd() * 3 | 0]); x += rr(.16, .24); }
            else { bowl(x + .04, y, .2, .085, 'ceramic'); x += .25; }
          }
        }
      }
    });
    for (const x of [-4.0, -2.6, -.6, .6, 2.6, 4.0]) spot(x, H, .75, { i: 8, deg: 19 });
  });
  // island: fluted block, then the bar counter on a dark plinth
  at(9.4, 0, -4.5, -90, () => {
    B('smoked', -2.75, .06, -.45, -.5, .9, .4, { f: 'ewn' }); slats('walnut', -2.75, -.5, .06, .9, .41, .045, .068, .042);
    B('marquina', -2.8, .9, -.5, -.45, .97, .5, { d: 34 }); B('dark', -2.7, 0, -.4, -.55, .06, .38);
    led([-2.7, .055, .39], [2.15, 0, 0], [0, 0, .04], .6, 4);
    B('marquina', -.45, 1.0, -.38, 2.75, 1.06, .48, { d: 34 });
    B('smoked', -.3, 0, -.3, 2.55, 1.0, .08, { off: 1 }); slats('smoked', -.3, 2.55, .06, .98, .09, .03, .07, .045);
    B('marquina', 2.65, 0, -.38, 2.75, 1.0, .48);
    led([-.2, .985, .16], [2.7, 0, 0], [0, 0, .03], .5, 4);
    for (const x of [.35, 1.15, 1.95]) stool(x, .72);
    tube('steel', arc(-1.95, .97, -.18, .19, .30), .014, .014, { seg: 10 });
    bowl(-1.2, .97, .1, .17, 'clay'); for (let i = 0; i < 5; i++) ball('felt', -1.2 + rr(-.08, .08), 1.03 + (i > 3 ? .05 : 0), .1 + rr(-.08, .08), .045);
    vase(2.2, 1.06, 0, .3, 'ceramic');
    B('walnut', -2.55, .97, -.36, -2.13, .995, -.06, { d: 44, off: 1, g: 1 }); B('viola', -2.47, .995, -.32, -2.27, 1.01, -.10, { d: 44 });
    lathe('ceramic', -.72, .97, -.2, [[0, 0], [.055, 0], [.06, .02], [.06, .15], [.055, .155], [.05, .15], [.05, .02]], { seg: 24, d: 44 }); for (let i = 0; i < 5; i++) tube(i % 2 ? 'walnut' : 'steel', [[-.72 + rr(-.02, .02), 1.0, -.2 + rr(-.02, .02)], [-.72 + rr(-.06, .06), 1.26 + rr(-.03, .04), -.2 + rr(-.05, .05)]], .007, .007, { seg: 8, d: 40 });
    // hanging frame with a light line
    for (const [a, b] of [[-2.5, -.75], [-.1, 2.4]]) {
      for (const x of [a, b]) for (const z of [-.16, .16]) B('metal', x - .008, 2.05, z - .008, x + .008, H, z + .008, { f: 'ewns' });
      B('metal', a, 2.05, -.17, b, 2.07, .17); B('metal', a, 2.42, -.17, b, 2.435, .17);
      led([a + .05, 2.045, -.02], [b - a - .1, 0, 0], [0, 0, .04], 1.0, 6);
      if (a > -1) for (let x = a + .15; x < b - .1; x += rr(.12, .2)) glassware(x, 2.07, rr(-.06, .06));
      else for (let x = a + .2; x < b - .1; x += rr(.2, .3)) bowl(x, 2.07, 0, rr(.06, .09), rnd() < .5 ? 'brass' : 'clay');
    }
  });
  // tall cabinets on the living-room side, with a lit niche
  at(10.5, 0, -8.88, 0, () => {
    for (let i = 0; i < 4; i++) B('smoked', -2.3 + i * 1.15 + .004, .05, 0, -2.3 + (i + 1) * 1.15 - .004, H, .55, { f: 'ews', off: 1 });
    for (const x of [-1.6, -.4, .8, 1.9]) spot(x, H, .95, { i: 6, deg: 18 });
  });
  for (const [x, z] of [[6.2, -1.2], [8.6, -1.2], [11.4, -1.2], [6.2, -7.4], [6.6, -3.0], [7.6, -5.6], [11.4, -4.5]]) spot(x, H, z, { i: 6, deg: 26 });

  // ---------- living ----------
  at(8.5, 0, -17.88, 0, () => {
    // travertine chimney breast with a long hearth
    B('travertine', -2.35, .95, 0, 2.35, H, .5, { f: 'ewsb', d: 24 }); B('travertine', -2.35, 0, 0, 2.35, .42, .5, { f: 'ewst', d: 24 });
    B('marquina', -2.35, .42, 0, -1.6, .95, .5, { f: 'es' }); B('marquina', 1.6, .42, 0, 2.35, .95, .5, { f: 'ws' });
    B('dark', -1.6, .42, .02, 1.6, .95, .04, { f: 's' });
    B('metal', -1.5, .42, .14, 1.5, .45, .34);
    area([-1.45, .46, .24], [2.9, 0, 0], [0, .16, 0], [4.2, 1.6, .36], { range: 7, fire: 1 });
    B('marquina', -2.6, .30, .5, 2.6, .42, .95, { d: 30 });
    B('screen', -1.05, 1.42, .5, 1.05, 2.6, .53, { fit: 1 });
    for (const s of [-1, 1]) {                         // walnut cabinets with lit niches
      const a = s < 0 ? -4.3 : 2.35, b = s < 0 ? -2.35 : 4.3;
      B('walnut', a, 0, 0, b, .82, .45, { f: 'ewst', off: 1 }); B('walnut', a, 2.7, 0, b, H, .45, { f: 'ewsb', off: 1 });
      for (const q of [a, (a + b) / 2 - .03, b - .06]) B('walnut', q, .82, 0, q + .06, 2.7, .45, { f: 'ews' });
      B('viola', a, .82, .02, b, 2.7, .05, { f: 's' });
      led([a + .08, 2.69, .10], [b - a - .16, 0, 0], [0, 0, .03], .8, 4);
      for (let i = 0; i < 4; i++) B('metal', a + (b - a) / 4 * i - .003, .02, .45, a + (b - a) / 4 * i + .003, .80, .452, { f: 's' });
      const m = (a + b) / 2;
      vase(m - .5, .82, .24, .5, 'clay'); vase(m + .45, .82, .24, .36, 'ceramic'); bowl(m + .72, .82, .28, .1, 'brass');
      B('artB', m - .72, 1.42, .06, m - .24, 2.35, .08, { fit: 1 });
    }
    for (const x of [-3.4, -1.5, 0, 1.5, 3.4]) spot(x, H, 1.0, { i: 7, deg: 18, aim: [0, -1, -.22] });
  });
  F('rug', 6.35, -16.3, 11.4, -12.35, .022, { d: 16 }); B('rug', 6.35, 0, -16.3, 11.4, .022, -12.35, { f: 'ewns' });
  at(9.9, 0, -14.35, -90, () => {                        // low modular sofa along the east side
    R('boucle', 0, .06, 0, 3.4, .30, 1.05, .10); for (const x of [-1.13, 0, 1.13]) R('boucle', x, .30, .08, 1.11, .20, .92, .09, { puff: .035 });
    for (const x of [-1.13, 0, 1.13]) R('boucle', x, .34, -.42, 1.1, .46, .26, .11, { puff: .03 });
    R('boucle', -1.18, .06, .95, 1.05, .28, .95, .10); R('boucle', -1.18, .28, .95, 1.04, .2, .94, .09, { puff: .035 });
    pillow(-1.35, .5, -.18, .5, 'mocha', -8); pillow(1.3, .5, -.2, .52, 'mocha', 10); pillow(.85, .49, -.12, .42, 'greige', -4);
  });
  at(7.7, 0, -14.3, 0, () => {
    lathe('marquina', 0, 0, 0, [[0, 0], [.34, 0], [.38, .02], [.38, .26], [0, .26]], { sharp: 1, seg: 32 });
    lathe('viola', 0, .26, 0, [[0, 0], [.60, 0], [.62, .02], [.62, .05], [.60, .07], [0, .07]], { sharp: 1, seg: 44, d: 30 });
    bowl(.12, .33, .12, .15, 'clay'); B('mocha', -.35, .33, -.2, -.07, .355, .02); B('linen', -.33, .355, -.18, -.09, .375, 0);
  });
  at(6.45, 0, -15.7, 128, () => tubChair('mocha'));
  at(5.55, 0, -16.35, 0, () => { cyl('marquina', 0, 0, 0, .16, .035, { seg: 32 }); cyl('brass', 0, .035, 0, .011, 1.42, { seg: 12 }); lathe('lamp', 0, 1.36, 0, [[.20, 0], [.15, .25]], { seg: 36, nee: 1 }); lights.push({ k: 2, p: tp([0, 1.47, 0]), c: [.95, .73, .48], r: .12, range: 5 }); });
  at(9.9, 0, -14.35, -90, () => { R('linen', .55, .488, .22, .62, .028, .86, .013, { d: 40, puff: .008 }); R('linen', .55, .20, .655, .62, .30, .026, .012, { d: 40, puff: .006 }); });
  at(7.7, .33, -14.3, 24, () => { let y = 0; for (const [m, w, l, h, r] of [['linen', .26, .34, .035, 0], ['clay', .24, .31, .028, .1], ['mocha', .20, .27, .022, -.08]]) { B(m, -.20 - w / 2 + r * .1, y, .22 - l / 2, -.20 + w / 2 + r * .1, y + h, .22 + l / 2, { d: 50 }); y += h; } });
  for (const [x, z] of [[5.35, -12.6], [11.9, -14.2]]) { B('metal', x - .04, H - .004, z - .7, x + .04, H, z + .7, { f: 'b' }); B('dark', x - .025, H - .006, z - .68, x + .025, H - .004, z + .68, { f: 'b' }); }
  B('walnut', 4.13, 0, -17.6, 4.15, 0, -17.6);
  at(12.78, 0, -13.8, -90, () => { curtain('linen', -3.55, -2.35, .02, 3.1, 0); curtain('linen', 2.6, 3.75, .02, 3.1, 0); B('metal', -3.6, 3.1, -.03, 3.8, 3.13, .03); });
  // skylight shaft
  B('ceil', SK[0] - .1, H, SK[1], SK[0], 4.2, SK[3], { f: 'e', room: 'living' }); B('ceil', SK[2], H, SK[1], SK[2] + .1, 4.2, SK[3], { f: 'w', room: 'living' });
  B('ceil', SK[0], H, SK[1] - .1, SK[2], 4.2, SK[1], { f: 's', room: 'living' }); B('ceil', SK[0], H, SK[3], SK[2], 4.2, SK[3] + .1, { f: 'n', room: 'living' });
  for (const x of [8.33, 9.66]) B('metal', x - .02, 4.1, SK[1], x + .02, 4.2, SK[3]);
  led([SK[0] + .01, 3.42, SK[3] - .02], [SK[2] - SK[0] - .02, 0, 0], [0, .04, 0], .5); led([SK[2] - .01, 3.42, SK[1] + .02], [-(SK[2] - SK[0]) + .02, 0, 0], [0, .04, 0], .5);
  for (const [x, z] of [[5.3, -10.4], [10.6, -10.4], [12.2, -12.2], [12.2, -16.2], [5.0, -15.9], [5.4, -17]]) spot(x, H, z, { i: 5.5, deg: 24 });
  plantPot(12.1, -10.1, 1.95);

  // ---------- games ----------
  for (let i = 0; i < 8; i++) { const x = -3.45 + i * .985; B('ceil', x - .07, 3.06, -17.88, x + .07, H, -9.12, { f: 'ewb' }); }
  at(0, 0, -17.88, 0, () => {
    B('concrete', -3.3, 0, 0, -1.9, 2.75, .10, { f: 'ewst' }); B('marquina', -1.95, .74, .1, .62, 2.25, .17, { f: 'ewst', d: 26 });
    B('viola', -1.3, .74, .17, .15, 1.52, .22, { f: 'ewst', d: 26 });
    B('smoked', -3.3, .62, 0, 3.3, .74, .46, { off: 1, g: 1 });
    B('artB', 1.35, 1.0, .02, 2.25, 2.5, .06, { fit: 1 }); frame(1.35, 1.0, 2.25, 2.5, .07);
    B('walnut', -2.98, .95, .10, -2.22, 1.06, .16, { g: 1 }); B('walnut', -2.98, 2.0, .10, -2.22, 2.06, .16, { g: 1 });
    for (let i = 0; i < 6; i++) tube(i % 2 ? 'walnut' : 'ceramic', [[-2.9 + i * .12, .98, .2], [-2.9 + i * .12, 2.4, .2]], .014, .014, { seg: 8, taper: .5 });
    vase(2.75, .74, .23, .42, 'clay'); bowl(1.0, .74, .25, .13, 'brass');
    led([-3.2, .61, .3], [6.4, 0, 0], [0, 0, .04], .45, 4);
    for (const x of [-2.6, -.65, 1.8, 3.2]) spot(x, 3.05, .75, { i: 8, deg: 18, aim: [0, -1, -.18] });
  });
  at(-3.88, 0, -15.0, 90, () => {                        // walnut display cabinets
    B('walnut', -2.75, 0, 0, 2.75, .74, .45, { f: 'ewst', off: 1 }); B('walnut', -2.75, 2.6, 0, 2.75, 2.95, .45, { f: 'ewstb', off: 1 });
    for (let i = 0; i <= 5; i++) { const x = -2.75 + i * 1.1 - (i ? .05 : 0) * (i === 5 ? 1 : .5); B('walnut', x, .74, 0, x + .05, 2.6, .45, { f: 'ews' }); }
    B('plaster', -2.75, .74, 0, 2.75, 2.6, .03, { f: 's' });
    led([-2.7, 2.59, .06], [5.4, 0, 0], [0, 0, .03], .9, 4);
    for (let i = 0; i < 5; i++) {
      const x = -2.2 + i * 1.1;
      if (i % 2) B('viola', x - .32, .76, .10, x + .32, 1.9, .14, { d: 26 }); else { B('artA', x - .3, .76, .10, x + .3, 1.75, .13, { fit: 1 }); }
      B('metal', x - .42, .30, .45, x + .42, .306, .455, { f: 's' });
    }
  });
  at(-.15, 0, -14.1, 0, () => {                         // pool table
    for (const x of [-.62, .62]) B('viola', x - .28, 0, -.4, x + .28, .56, .4, { d: 26 });
    B('viola', -1.42, .56, -.8, 1.42, .83, .8, { f: 'ewbns', d: 28 });
    for (const s of [-1, 1]) { B('viola', -1.42, .83, s < 0 ? -.8 : .64, 1.42, .86, s < 0 ? -.64 : .8, { f: 'tns' }); B('viola', s < 0 ? -1.42 : 1.26, .83, -.64, s < 0 ? -1.26 : 1.42, .86, .64, { f: 'tew' }); }
    F('felt', -1.26, -.64, 1.26, .64, .815, { d: 26 });
    for (const s of [-1, 1]) { B('felt', -1.26, .815, s < 0 ? -.64 : .59, 1.26, .85, s < 0 ? -.59 : .64, { f: 'tns' }); B('felt', s < 0 ? -1.26 : 1.21, .815, -.59, s < 0 ? -1.21 : 1.26, .85, .59, { f: 'tew' }); }
    for (const x of [-1.22, 0, 1.22]) for (const z of [-.6, .6]) cyl('metal', x, .845, z, .055, .012, { seg: 14 });
    let n = 0; const col = ['ceramic', 'leather', 'marquina', 'brass', 'clay'];
    for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) ball(col[n++ % 5], -.45 - r * .052, .843, (i - r / 2) * .06, .028, { d: 30 });
    ball('ceramic', .62, .843, .12, .028); ball('leather', .25, .843, -.3, .028);
    tube('walnut', [[.75, .87, .3], [1.75, .93, .55]], .012, .012, { seg: 8 });
    B('metal', -1.15, 1.98, -.045, 1.15, 2.06, .045); led([-1.1, 1.975, -.03], [2.2, 0, 0], [0, 0, .06], 1.35, 6);
    for (const x of [-.9, .9]) B('metal', x - .006, 2.06, -.006, x + .006, H, .006, { f: 'ewns' });
  });
  at(3.2, 0, -16.6, -140, () => tubChair('boucle'));
  for (const [x, z] of [[-2.9, -10.2], [-.97, -10.2], [1.0, -10.2], [2.95, -10.2], [2.95, -15.6]]) spot(x, H, z, { i: 5.5, deg: 24 });
  at(0, 0, -9.13, 180, () => { B('marquina', -.9, .35, 0, .9, 2.45, .05, { d: 24 }); });

  // ---------- bedroom ----------
  at(-12.88, 0, -13.8, 90, () => {
    B('greige', -4.05, 0, 0, 4.0, 1.22, .10, { f: 'st' }); for (let i = 0; i < 9; i++) B('dark', -4.05 + i * 1.0, 0, .10, -4.04 + i * 1.0, 1.22, .102, { f: 's' });
    B('smoked', -4.05, 1.22, 0, 4.0, 1.26, .13, { f: 'st' });
    led([-3.9, 1.265, .04], [0, 0, .04], [7.7, 0, 0], .45, 5);
    B('artA', -.55, 1.55, .02, .55, 2.85, .06, { fit: 1, d: 26 }); frame(-.55, 1.55, .55, 2.85, .07);
    for (const s of [-1, 1]) {
      B('walnut', s * 1.62 - .34, .22, .1, s * 1.62 + .34, .52, .58, { off: 1, g: 1 }); B('marquina', s * 1.62 - .35, .52, .1, s * 1.62 + .35, .545, .6);
      lathe('brass', s * 1.62, .545, .34, [[0, 0], [.08, 0], [.08, .012], [.012, .02], [.012, .30]], { seg: 16 });
      lathe('lamp', s * 1.62, .82, .34, [[.15, 0], [.11, .2]], { seg: 24, nee: 1 });
      lights.push({ k: 2, p: tp([s * 1.62, .92, .34]), c: [.62, .475, .31], r: .10, range: 5 });
      spot(s * 1.62, H, .5, { i: 5, deg: 18 });
    }
    spot(0, H, .75, { i: 8, deg: 15, aim: [0, -1, -.3] });
    R('mocha', 0, .06, 1.18, 2.1, .28, 2.12, .06); R('linen', 0, .30, 1.2, 2.0, .26, 2.05, .09, { puff: .02 });
    R('linen', 0, .40, 1.5, 2.12, .21, 1.6, .08, { puff: .03 }); R('mocha', 0, .43, 2.0, 2.16, .2, .72, .08, { puff: .02 });
    for (const x of [-.5, .5]) { pillow(x, .56, .34, .72, 'linen', 0, .42); pillow(x * 1.05, .56, .52, .62, 'greige', 0, .4); } pillow(0, .57, .66, .5, 'mocha', 0, .28);
    R('boucle', 0, .14, 2.72, 1.5, .32, .46, .11, { puff: .02 }); for (const x of [-.6, .6]) B('metal', x - .02, 0, 2.56, x + .02, .15, 2.88);
  });
  F('rug', -12.2, -15.9, -8.4, -11.7, .02, { d: 14 }); B('rug', -12.2, 0, -15.9, -8.4, .02, -11.7, { f: 'ewns' });
  at(-8.6, 0, -17.72, 0, () => { curtain('linen', -4.0, -2.2, .02, 3.12, 0); curtain('linen', 2.2, 3.7, .02, 3.12, 0); B('metal', -4.1, 3.12, -.03, 3.8, 3.15, .03); });
  at(-10.35, 0, -9.12, 180, () => {                    // open wardrobe
    B('smoked', -2.3, 0, 0, 2.3, 2.85, .04, { f: 's' }); for (const x of [-2.3, -.03, 2.26]) B('smoked', x, 0, 0, x + .05, 2.85, .58, { f: 'ews' });
    B('smoked', -2.3, 2.8, 0, 2.31, 2.86, .58, { f: 'sbt' }); B('smoked', -2.25, .1, .02, 2.26, .5, .55, { f: 'st', off: 1 });
    led([-2.2, 2.795, .06], [4.4, 0, 0], [0, 0, .03], .9, 4);
    for (const [a, b] of [[-2.2, -.1], [.1, 2.2]]) { tube('brass', [[a, 2.35, .3], [b, 2.35, .3]], .012, .012, { seg: 8 }); let x = a + .15; while (x < b - .1) { const m = ['linen', 'mocha', 'greige', 'boucle', 'clay'][rnd() * 5 | 0]; const l = rr(.75, 1.25); R(m, x, 2.28 - l, .3, rr(.05, .08), l, .42, .024, { d: 12 }); x += rr(.10, .2); } }
  });
  at(-5.1, 0, -16.9, -145, () => tubChair('boucle')); at(-5.75, 0, -17.1, 0, () => sideTable(0, 0, .22, .45));
  for (const [x, z] of [[-5.0, -13.6], [-5.0, -10.2], [-7.4, -10.2], [-9.3, -10.6], [-11.4, -10.6], [-8.2, -16.9], [-5.2, -16.6]]) spot(x, H, z, { i: 4.5, deg: 24 });

  // ---------- bath ----------
  at(-12.88, 0, -4.5, 90, () => {
    // framed slabs, leaning light from above
    const slab = (m, a, b, y0, y1) => { B(m, a, y0, .06, b, y1, .10, { d: 26 }); frame(a, y0, b, y1, .11); };
    slab('viola', -1.55, .25, .02, 2.62); slab('marquina', 1.0, 2.15, .02, 2.3); slab('travertine', -2.55, -1.85, .02, 1.75);
    B('ceil', -4.4, 2.92, 0, 4.4, 3.02, .55, { f: 'bst' }); led([-4.3, 3.025, .45], [0, 0, .05], [8.6, 0, 0], .8, 6);
    for (const x of [-2.2, -1.05, -.2, 1.55, 3.3]) spot(x, 2.92, .4, { i: 6.5, deg: 17 });
  });
  at(-10.1, 0, -4.55, 0, () => {                       // stone tub
    lathe('ceramic', 0, 0, 0, [[0, 0], [.40, 0], [.45, .03], [.50, .25], [.54, .54], [.545, .57], [.53, .585], [.505, .57], [.47, .3], [.40, .14], [0, .12]], { seg: 56, sz: 1.75, d: 26 });
    lathe('pool', 0, .44, 0, [[.49, 0], [0, .001]], { seg: 40, sz: 1.75 });
    tube('brass', [[.78, 0, .25], [.78, .4, .25], [.78, .8, .25], [.775, .92, .25], [.74, .985, .25], [.67, 1.0, .25], [.5, 1.0, .25], [.45, .985, .25], [.44, .94, .25]], .014, .014, { seg: 10 });
  });
  at(-10.9, 0, -8.86, 0, () => {                       // basin wall
    B('marquina', -1.95, 0, 0, 1.95, 2.92, .05, { f: 'ews' }); B('walnut', -1.6, .52, .05, 1.6, .8, .55, { off: 1, g: 1 }); B('viola', -1.62, .8, .05, 1.62, .86, .57, { d: 30 });
    for (const x of [-.8, .8]) {
      lathe('travertine', x, .86, .3, [[0, 0], [.17, 0], [.21, .13], [.2, .135], [.15, .03], [0, .025]], { seg: 28 });
      lathe('lamp', x, 1.62, .062, [[.39, 0], [.39, .001]], {}); disc(x, 1.62, .075);
      tube('brass', [[x, 1.12, .06], [x, 1.12, .2], [x, 1.08, .24]], .011, .011, { seg: 8 });
    }
    led([-1.5, .515, .3], [3.0, 0, 0], [0, 0, .04], .6, 4);
    for (const x of [-1.6, 0, 1.6]) spot(x, H, .5, { i: 6, deg: 18 });
  });
  // rain shower behind glass in the south-west corner
  G(-10.8, 0, -1.9, -12.88, 2.4, -1.9); B('metal', -12.88, 2.4, -1.915, -10.8, 2.43, -1.885); B('metal', -10.815, 0, -1.915, -10.785, 2.43, -1.885); B('metal', -12.88, 0, -1.915, -10.8, .025, -1.885); B('marquina', -12.88, 0, -.17, -10.8, 2.36, -.13, { f: 'nwe', d: 24 }); spot(-11.9, H, -.55, { i: 7, deg: 18 });
  cyl('brass', -11.9, 2.35, -1.0, .15, .02, { seg: 28 }); cyl('brass', -11.9, 2.37, -1.0, .012, .93, { seg: 8, f: 's' });
  at(-8.4, 0, -.12, 180, () => { B('travertine', -3.0, .4, 0, 1.6, .47, .4, { d: 24 }); led([-2.9, .395, .25], [4.4, 0, 0], [0, 0, .04], .6, 4); for (let i = 0; i < 3; i++) R('linen', 1.0, .47 + i * .07, .2, .45, .07, .28, .03); vase(-.2, .47, .2, .34, 'clay'); vase(-.55, .47, .22, .22, 'ceramic'); });
  for (const [x, z] of [[-9.0, -2.6], [-9.0, -6.6], [-6.2, -5.0], [-6.2, -1.2], [-9.4, -1.2]]) spot(x, H, z, { i: 5, deg: 24 });
  plantPot(-12.2, -7.8, 1.6);

  // ---------- furniture pieces ----------
  function tubChair(m) {
    const pts = []; for (let i = 0; i <= 26; i++) { const a = (-128 + 256 * i / 26) * Math.PI / 180; pts.push([Math.sin(a) * .345, .50 + .09 * Math.cos(a), -Math.cos(a) * .345]); }
    tube(m, pts, .085, .235, { seg: 14, round: .22, d: 26 });
    lathe(m, 0, .16, .02, [[0, 0], [.33, 0], [.375, .04], [.385, .13], [.36, .22], [.30, .265], [0, .28]], { seg: 32, d: 26 });
    cyl('metal', 0, 0, 0, .24, .02, { seg: 28 }); cyl('metal', 0, .02, 0, .05, .15, { seg: 14 });
  }
  function sideTable(x, z, r, h) { cyl('marquina', x, h - .03, z, r, .03, { seg: 28 }); cyl('metal', x, .015, z, .025, h - .04, { seg: 10 }); cyl('metal', x, 0, z, r * .7, .015, { seg: 24 }); }
  function stool(x, z) { lathe('leather', x, .70, z, [[0, 0], [.16, 0], [.19, .02], [.19, .06], [.17, .08], [0, .085]], { seg: 24, d: 26 }); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) tube('metal', [[x + a * .1, .70, z + b * .1], [x + a * .19, 0, z + b * .19]], .011, .011, { seg: 6 }); const r = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI * 2; r.push([x + Math.sin(a) * .21, .24, z + Math.cos(a) * .21]); } tube('metal', r, .009, .009, { seg: 6 }); }
  function bottle(x, y, z, m, h) { lathe(m, x, y, z, [[0, 0], [.036, 0], [.038, .01], [.038, h * .58], [.03, h * .68], [.013, h * .78], [.013, h], [0, h]], { seg: 10, d: 12 }); }
  function bowl(x, y, z, r, m) { lathe(m, x, y, z, [[0, 0], [r * .4, 0], [r * .8, r * .28], [r, r * .62], [r * .97, r * .63], [r * .75, r * .3], [0, r * .1]], { seg: 22, d: 24 }); }
  function vase(x, y, z, h, m) { const w = h * rr(.2, .32); lathe(m, x, y, z, [[0, 0], [w * .6, 0], [w, h * .3], [w * .95, h * .5], [w * .45, h * .8], [w * .4, h * .92], [w * .52, h], [w * .4, h], [w * .3, h * .9]], { seg: 22, d: 24 }); }
  function glassware(x, y, z) { lathe('ceramic', x, y, z, [[.025, 0], [.026, .003], [.004, .006], [.004, .07], [.03, .10], [.034, .13], [.028, .17]], { seg: 10, d: 10 }); }
  function pillow(x, y, z, s, m, tilt = 0, h) { at(x, y, z, tilt, () => R(m, 0, 0, 0, s, h || s * .82, .15, .07, { puff: .05 })); }
  function frame(a, y0, b, y1, z) { const k = .018; B('metal', a - k, y0, 0, a, y1 + k, z); B('metal', b, y0, 0, b + k, y1 + k, z); B('metal', a, y1, 0, b, y1 + k, z); if (y0 > .1) B('metal', a - k, y0 - k, 0, b + k, y0, z); }
  function arc(x, y, z, r, h) { const p = [[x, y, z]]; p.push([x, y + h * .5, z]); for (let i = 0; i <= 10; i++) { const a = Math.PI * (1 - i / 10); p.push([x, y + h + Math.sin(a) * r / 2, z + r / 2 + Math.cos(a) * r / 2]); } p.push([x, y + h - .07, z + r]); return p; }
  function disc(x, y, z) { const P = [], N = [], UV = [], s = 40; for (const r of [.38, 0]) for (let i = 0; i <= s; i++) { const a = -i / s * Math.PI * 2; P.push([x + Math.sin(a) * r, y + Math.cos(a) * r, z]); N.push([0, 0, 1]); UV.push([0, 0]); } const o = []; for (let j = 0; j < 2; j++) for (let i = 0; i <= s; i++) o.push(j * (s + 1) + i); patch('steel', s + 1, 2, P, N, UV, 1.2, .38, {}); const Q = [], M = [], W = []; for (const r of [.41, .38]) for (let i = 0; i <= s; i++) { const a = -i / s * Math.PI * 2; Q.push([x + Math.sin(a) * r, y + Math.cos(a) * r, z - .005]); M.push([0, 0, 1]); W.push([0, 0]); } patch('lamp', s + 1, 2, Q, M, W, .1, .1, { nee: 1 }); lights.push({ k: 2, p: tp([x, y, z + .12]), c: [.35, .25, .15], r: .2, range: 4 }); }
  function branches(x, y, z, h, n) {
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.283 + rr(0, .5), l = h * rr(.65, 1), s = rr(.18, .42), p = [];
      for (let k = 0; k <= 6; k++) { const u = k / 6; p.push([x + Math.cos(a) * s * u * u * l + Math.sin(k * 2.1 + i) * .015, y + u * l * .95 - .1, z + Math.sin(a) * s * u * u * l]); }
      tube('bark', p, .007, .007, { seg: 5, taper: .3, d: 6 });
      for (let k = 3; k <= 6; k++) leaves.push({ p: tp(p[k]), r: .11, n: 7, s: .045, w: 1, c: [.34, .19, .09] });
    }
  }
  function plantPot(x, z, h) {
    lathe('concrete', x, 0, z, [[0, 0], [.2, 0], [.27, .38], [.275, .4], [.25, .4], [.24, .36], [0, .36]], { seg: 28 }); cyl('soil', x, .33, z, .24, .035, { seg: 20 });
    for (let b = 0; b < 5; b++) {
      const a = b * 1.257 + .4, p = []; const s = rr(.2, .42), l = h * rr(.75, 1);
      for (let k = 0; k <= 7; k++) { const u = k / 7; p.push([x + Math.cos(a) * s * u * u + Math.sin(k + b) * .02, .3 + u * (l - .3), z + Math.sin(a) * s * u * u + Math.cos(k * 1.3 + b) * .02]); }
      tube('bark', p, .017, .017, { seg: 6, taper: .35, d: 6 });
      for (let k = 3; k <= 7; k++) leaves.push({ p: p[k], r: .22, n: 26, s: .06, w: 1, c: [.10, .125, .055] });
    }
  }

  // ---------- exterior ----------
  // ground floor roof slab with a skylight opening, dark timber soffit over the entrance
  const RS = [-13.5, -18.5, 14.2, 1.9], y0 = 3.32, y1 = 3.72, tv = { m: { b: 'smoked' } };
  B('travertine', RS[0], y0, RS[1], SK[0], y1, RS[3], tv); B('travertine', SK[2], y0, RS[1], RS[2], y1, RS[3], tv);
  B('travertine', SK[0], y0, RS[1], SK[2], y1, SK[1], tv); B('travertine', SK[0], y0, SK[3], SK[2], y1, RS[3], tv);
  G(SK[0], 4.2, SK[1], SK[2], 4.2, SK[3]);
  // tall concrete blade that the upper floor slides past
  B('concrete', -5.2, 0, .14, -4.75, H + .02, 3.4, { d: 14 }); B('concrete', -5.2, 3.72, -7.5, -4.75, 7.75, 3.4, { d: 12 }); B('concrete', -5.2, H, 1.9, -4.75, 3.74, 3.4, { d: 14 });
  // upper floor: cantilevered bar, glazed and screened with timber fins
  const U = [-4.75, 3.72, -8.2, 13.2, 6.95, 3.1];
  B('ceil', U[0], U[1], U[2], U[3], U[1] + .3, U[5], { m: { b: 'smoked', s: 'travertine', e: 'travertine', w: 'travertine', n: 'travertine' } });
  B('travertine', U[0], U[4] - .32, U[2] - .3, U[3] + .5, U[4] + .06, U[5] + .55, { m: { b: 'smoked' } });
  B('travertine', U[3] - .3, U[1] + .3, U[2], U[3], U[4] - .32, U[5], {}); B('travertine', U[0], U[1] + .3, U[2], U[3], U[4] - .32, U[2] + .2, {});
  {
    const f = U[1] + .3, c = U[4] - .32, z = 2.55;
    B('plaster', U[0], f, -2.2, U[3] - .3, c, -2.0, { f: 's' }); for (const x of [1.6, 7.4]) B('plaster', x - .08, f, -2, x + .08, c, z - .3, { f: 'ews' });
    mullionsX(z, [-4.75, -2.6, -.5, 1.6, 3.55, 5.5, 7.4, 9.2, 11.05, 12.9].map(v => v), c, f);
    for (const x of [-3.6, -1.6, 2.6, 4.5, 6.4, 8.5, 10.2, 11.9]) spot(x, c, -1.55, { i: 5.5, deg: 24, range: 6 });
    for (const x of [-1.5, 4.5, 10.2]) area([x - 1.4, c - .01, -.1], [2.8, 0, 0], [0, 0, 1.5], [1.05, .79, .52], { mat: 'dimglow', range: 6 });
    at(0, 0, z - .35, 0, () => { curtain('sheer', 1.75, 3.2, f, c, 0, { d: 12 }); curtain('sheer', 5.9, 7.25, f, c, 0, { d: 12 }); curtain('sheer', 11.4, 12.7, f, c, 0, { d: 12 }); });
    B('artB', 3.6, f + .7, -1.99, 5.4, f + 2.0, -1.95, { fit: 1, d: 10 }); B('walnut', 8.2, f, -1.98, 10.8, f + 2.3, -1.6, { f: 'ewst', off: 1 });
    led([-.4, c - .02, 2.36], [13.2, 0, 0], [0, 0, .04], .32, 4); led([-4.6, f + .01, 2.64], [0, 0, .05], [5.9, 0, 0], .55, 5);
    // fin screen on the west half
    const n = 40; for (let i = 0; i < n; i++) { const x = -4.6 + i * .15; B('walnut', x - .025, U[1] + .02, 2.78, x + .025, U[4] - .3, 3.04, { f: 'ewsn', off: 1, d: 9 }); }
    G(7.4, f, 3.04, 12.9, f + 1.0, 3.04); B('metal', 7.4, f + 1.0, 3.0, 12.9, f + 1.03, 3.08);
  }
  // terrace, pool, lawn
  const P0 = [4.9, 4.4, 13.7, 8.6], Y = -.012;
  F('deck', -13.5, .12, 15.2, P0[1] - .4, Y, { d: 11 }); F('deck', P0[0] - .4, P0[1] - .4, P0[0], P0[3] + .4, Y, { d: 11 }); F('deck', P0[2], P0[1] - .4, 15.2, P0[3] + .4, Y, { d: 11 });
  F('deck', P0[0], P0[1] - .4, P0[2], P0[1], Y, { d: 11 }); F('deck', P0[0], P0[3], P0[2], P0[3] + .4, Y, { d: 11 });
  B('pool', P0[0], -1.3, P0[1], P0[2], Y, P0[3], { f: '' });
  F('grass', -30, -34, 34, -18.12, -.03, { d: 3 }); F('grass', -30, -18.12, -13.5, 30, -.03, { d: 5 }); F('grass', 15.2, -18.12, 34, 30, -.03, { d: 4 });
  F('grass', -13.5, 4.0, -1.3, 30, -.03, { d: 7 }); F('grass', 1.3, 4.0, P0[0] - .4, 30, -.03, { d: 8 }); F('grass', P0[0] - .4, P0[3] + .4, 15.2, 30, -.03, { d: 7 });
  F('grass', -1.3, 4.0, 1.3, 30, -.03, { d: 10 });
  for (let i = 0; i < 15; i++) B('deck', -1.2, -.06, 4.25 + i * 1.28, 1.2, Y, 5.38 + i * 1.28, { f: 'tewns', d: 13 });
  for (const x of [5.6, 7.5, 9.4, 11.3]) at(x, 0, 2.35, 180, () => {});   // spacing guide for loungers
  for (const x of [7.2, 9.1]) at(x, 0, 2.75, 0, () => { R('greige', 0, .24, .25, .68, .12, 1.5, .05); at(0, .3, -.52, 0, () => R('greige', 0, .02, -.12, .68, .52, .12, .05)); B('walnut', -.36, .14, -.7, .36, .24, 1.0, { off: 1, g: 1 }); for (const a of [-.3, .3]) for (const b of [-.6, .9]) B('metal', a - .02, 0, b - .02, a + .02, .14, b + .02); });
  at(8.15, 0, 2.7, 0, () => sideTable(0, 0, .2, .38));
  // path lights, wall washers, soffit lights
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) if ((i + (s > 0 ? 0 : 1)) % 2 === 0) { const x = s * 1.62, z = 5.2 + i * 1.9; B('metal', x - .03, -.03, z - .03, x + .03, .5, z + .03); B('metal', x - .03 - (s > 0 ? .12 : 0), .5, z - .03, x + .03 + (s < 0 ? .12 : 0), .53, z + .03); spot(x - s * .09, .498, z, { i: 1.1, deg: 42, range: 4, hide: 1 }); led([x - s * .12 - .025, .497, z - .02], [.05, 0, 0], [0, 0, .04], .5, 1); }
  for (const x of [-12.2, -10.4, -8.6, -6.8]) spot(x, .0, .55, { i: 7, deg: 17, aim: [0, 1, -.06], range: 9 });
  spot(-4.45, 0, 2.7, { i: 9, deg: 13, aim: [-.05, 1, 0], range: 11 }); spot(-5.5, 0, 2.4, { i: 9, deg: 13, aim: [.05, 1, 0], range: 11 });
  for (const x of [-3.0, -1.0, 1.0, 3.0, 5.2, 7.4, 9.6, 11.8]) spot(x, y0, 1.15, { i: 5, deg: 26, range: 6 });
  for (const z of [-3, -7, -11, -15]) spot(14.0, 0, z, { i: 6, deg: 17, aim: [-.06, 1, 0], range: 8 });
  // planting
  const hedge = (x0, z0, x1, z1, h) => { B('hedge', x0 + .06, -.03, z0 + .06, x1 - .06, h - .06, z1 - .06, { d: 5 }); hedges.push([x0, 0, z0, x1, h, z1]); };
  hedge(-13.4, 1.0, -5.9, 1.9, .62); hedge(15.6, -8, 16.5, 9.4, 1.5); hedge(-4.2, 5.0, -2.2, 5.8, .55); hedge(-15.2, -17, -14.2, 4, 1.9); hedge(2.2, 9.9, 4.2, 10.7, .55);
  const tree = (x, z, h, n = 7, dense = 1) => {
    for (let b = 0; b < n; b++) {
      const a = b / n * 6.283 + rr(0, .8), s = rr(.18, .36) * h, l = h * rr(.72, 1), p = [], w = rr(-.2, .2);
      for (let k = 0; k <= 9; k++) { const u = k / 9; p.push([x + Math.cos(a + w * u) * (.08 + s * u ** 1.5) + Math.sin(k * 1.7 + b) * .04, u * l * .92, z + Math.sin(a + w * u) * (.08 + s * u ** 1.5) + Math.cos(k * 1.3 + b) * .04]); }
      tube('bark', p, .05 + h * .006, .05 + h * .006, { seg: 7, taper: .22, d: 5 });
      for (let k = 4; k <= 9; k++) leaves.push({ p: p[k], r: h * .14, n: Math.round(92 * dense), s: .125, w: 0, c: [.10, .125, .048] });
    }
    lights.push({ k: 3, p: [x, .1, z], h });
  };
  tree(-9.2, 5.4, 5.6); tree(-7.4, 9.6, 4.6, 6); tree(15.0, 1.4, 5.2, 6); tree(-4.4, 12.8, 3.6, 5, .8);
  tree(-15.5, -4, 7.5, 7, .8); tree(17.5, -9, 8.0, 7, .8); tree(2, -22, 8.6, 7, .7); tree(-9, -22.5, 9.2, 7, .7); tree(11.5, -22, 9.0, 7, .7);
  spot(-9.0, 0, 6.3, { i: 7, deg: 24, aim: [0, 1, -.15], range: 8 }); spot(-7.4, 0, 8.6, { i: 5, deg: 24, aim: [0, 1, .15], range: 7 }); spot(14.6, 0, 2.4, { i: 6, deg: 24, aim: [0, 1, -.15], range: 8 });

  // ---------- pack the lightmap: tallest charts first, in shelves ----------
  const list = patches.filter(p => p.bake).sort((a, b) => b.h - a.h || b.w - a.w);
  let px = 1, py = 1, sh = 0;
  for (const p of list) {
    if (px + p.w + 1 > ATLAS) { px = 1; py += sh + 2; sh = 0; }
    p.x = px; p.y = py; px += p.w + 2; sh = Math.max(sh, p.h);
  }
  return { patches, lights, glass, leaves, signs, hedges, pool: P0, atlasH: py + sh + 1 };
}
