// Offline light baker for Verona House.  node tools/bake.js [quality]
// Direct light from every lamp, then three bounces of indirect light, written to two atlases:
//   lamps.png  RGB = lamp light      sky.png  R = sky, G = sun, B = firelight      dir.png  main direction of the lamp light
//   juliet-light.json  the same, per vertex, for JULIET, with light spread under the skin
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';
import { writeFileSync, readFileSync, openSync, readSync, closeSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { build, MATS, ATLAS, JPOS } from '../house.js';

const CH = 9, SUN = (v => { const l = Math.hypot(...v); return v.map(x => x / l); })([-.52, .60, .62]);
const here = path.dirname(fileURLToPath(import.meta.url)), Z = () => new Float64Array(CH);
// JULIET's parts: vertices in room space
const JM = JSON.parse(readFileSync(path.join(here, '..', 'juliet-mesh.json'), 'utf8')), un = (b, T) => { const u = Uint8Array.from(Buffer.from(b, 'base64')); return new T(u.buffer); };
const JP = ['skin', 'blouse', 'jacket', 'lapel', 'cap', 'eye'].map(k => { const q = un(JM[k].p, Int16Array), p = Float32Array.from(q, (x, i) => x / 32767 * .8 + (i % 3 === 1 ? 1.3 : 0)), n = un(JM[k].nr, Int8Array); for (let i = 0; i < p.length; i++) p[i] += JPOS[i % 3]; return { k, p, n, i: un(JM[k].i, Uint16Array), c: p.length / 3 }; }), JN = JP.reduce((a, p) => a + p.c, 0);
const house = build(), W = ATLAS, HH = house.atlasH, NT = W * HH;

// triangles with the patch and grid cell they came from
function triangles() {
  const solid = p => !MATS[p.mat].e || p.mat === 'onyx';      // lampshades and light strips must not shade their own light
  let n = 0; for (const p of house.patches) if (solid(p)) n += (p.nu - 1) * (p.nv - 1) * 2;
  for (const j of JP) n += j.i.length / 3;
  const V = new Float32Array(new SharedArrayBuffer(n * 36)), I = new Int32Array(new SharedArrayBuffer(n * 16)); let t = 0;
  house.patches.forEach((p, pi) => {
    if (!solid(p)) return;
    for (let j = 0; j < p.nv - 1; j++) for (let i = 0; i < p.nu - 1; i++) {
      const a = j * p.nu + i, b = a + 1, c = a + p.nu, d = c + 1;
      for (const [h, q] of [[0, [a, b, d]], [1, [a, d, c]]]) {
        for (let k = 0; k < 3; k++) for (let m = 0; m < 3; m++) V[t * 9 + k * 3 + m] = p.p[q[k] * 3 + m];
        I[t * 4] = pi; I[t * 4 + 1] = i; I[t * 4 + 2] = j; I[t * 4 + 3] = h; t++;
      }
    }
  });
  for (const j of JP) for (let q = 0; q < j.i.length; q += 3) { for (let k = 0; k < 3; k++) for (let m = 0; m < 3; m++) V[t * 9 + k * 3 + m] = j.p[j.i[q + k] * 3 + m]; I[t * 4] = -1; t++; }
  return { V, I, n };
}
function bvh({ V, n }) {
  const idx = new Int32Array(new SharedArrayBuffer(n * 4)), box = new Float32Array(new SharedArrayBuffer(n * 2 * 24)), nd = new Int32Array(new SharedArrayBuffer(n * 2 * 8));
  const c = new Float32Array(n * 3), lo = new Float32Array(n * 3), hi = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { idx[i] = i; for (let k = 0; k < 3; k++) { const a = V[i * 9 + k], b = V[i * 9 + 3 + k], d = V[i * 9 + 6 + k]; lo[i * 3 + k] = Math.min(a, b, d); hi[i * 3 + k] = Math.max(a, b, d); c[i * 3 + k] = (lo[i * 3 + k] + hi[i * 3 + k]) / 2; } }
  let used = 1; const st = [[0, 0, n]], NB = 12;
  while (st.length) {
    const [q, s, e] = st.pop(), o = q * 6; let cl = [1e9, 1e9, 1e9], ch = [-1e9, -1e9, -1e9];
    for (let k = 0; k < 3; k++) { box[o + k] = 1e9; box[o + 3 + k] = -1e9; }
    for (let i = s; i < e; i++) { const t = idx[i] * 3; for (let k = 0; k < 3; k++) { box[o + k] = Math.min(box[o + k], lo[t + k]); box[o + 3 + k] = Math.max(box[o + 3 + k], hi[t + k]); cl[k] = Math.min(cl[k], c[t + k]); ch[k] = Math.max(ch[k], c[t + k]); } }
    if (e - s <= 4) { nd[q * 2] = s; nd[q * 2 + 1] = -(e - s); continue; }
    let best = 1e30, ba = -1, bs = 0;
    for (let k = 0; k < 3; k++) {
      const ext = ch[k] - cl[k]; if (ext < 1e-6) continue;
      const cnt = new Int32Array(NB), bl = new Float32Array(NB * 3).fill(1e9), bh = new Float32Array(NB * 3).fill(-1e9);
      for (let i = s; i < e; i++) { const t = idx[i] * 3, b = Math.min(NB - 1, (c[t + k] - cl[k]) / ext * NB | 0); cnt[b]++; for (let m = 0; m < 3; m++) { bl[b * 3 + m] = Math.min(bl[b * 3 + m], lo[t + m]); bh[b * 3 + m] = Math.max(bh[b * 3 + m], hi[t + m]); } }
      const ar = (l, h) => { const x = h[0] - l[0], y = h[1] - l[1], z = h[2] - l[2]; return x < 0 ? 0 : x * y + y * z + z * x; };
      const R = []; let l = [1e9, 1e9, 1e9], h = [-1e9, -1e9, -1e9], N = 0;
      for (let b = NB - 1; b > 0; b--) { N += cnt[b]; for (let m = 0; m < 3; m++) { l[m] = Math.min(l[m], bl[b * 3 + m]); h[m] = Math.max(h[m], bh[b * 3 + m]); } R[b] = N * ar(l, h); }
      l = [1e9, 1e9, 1e9]; h = [-1e9, -1e9, -1e9]; N = 0;
      for (let b = 0; b < NB - 1; b++) { N += cnt[b]; for (let m = 0; m < 3; m++) { l[m] = Math.min(l[m], bl[b * 3 + m]); h[m] = Math.max(h[m], bh[b * 3 + m]); } if (N && N < e - s) { const cost = N * ar(l, h) + R[b + 1]; if (cost < best) { best = cost; ba = k; bs = cl[k] + ext * (b + 1) / NB; } } }
    }
    let m = s;
    if (ba >= 0) { let i = s, j = e - 1; while (i <= j) { if (c[idx[i] * 3 + ba] < bs) i++; else { const t = idx[i]; idx[i] = idx[j]; idx[j] = t; j--; } } m = i; }
    if (m <= s || m >= e) m = (s + e) >> 1;
    const L = used; used += 2; nd[q * 2] = L; nd[q * 2 + 1] = 1; st.push([L, s, m], [L + 1, m, e]);
  }
  return { idx, box, nd };
}

if (isMainThread) {
  const Q = +process.argv[2] || 1, t0 = Date.now(), tri = triangles(), tree = bvh(tri);
  let flip = 0; for (let t = 0; t < tri.n; t++) { const o = t * 9, V = tri.V, p = house.patches[tri.I[t * 4]] || { n: [0, 0, 0], nu: 0 }, ux = V[o + 3] - V[o], uy = V[o + 4] - V[o + 1], uz = V[o + 5] - V[o + 2], vx = V[o + 6] - V[o], vy = V[o + 7] - V[o + 1], vz = V[o + 8] - V[o + 2], a = (tri.I[t * 4 + 2] * p.nu + tri.I[t * 4 + 1]) * 3; const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (nx * p.n[a] + ny * p.n[a + 1] + nz * p.n[a + 2] < -1e-7) { flip++; p.bad = 1; } }
  const badMats = {}; for (const p of house.patches) if (p.bad) badMats[p.mat + p.nu + 'x' + p.nv] = (badMats[p.mat + p.nu + 'x' + p.nv] || 0) + 1;
  console.log('triangles', tri.n, 'wrong-facing', flip, badMats, 'bvh ms', Date.now() - t0);
  const f = () => new Float32Array(new SharedArrayBuffer(NT * CH * 4));
  const D = f(), A = f(), Bf = f(), ok = new Uint8Array(new SharedArrayBuffer(NT)), JL = new Float32Array(new SharedArrayBuffer(JN * CH * 4)), next = new Int32Array(new SharedArrayBuffer(4));
  const list = house.patches.map((p, i) => i).filter(i => house.patches[i].bake);
  // cut into jobs of rows so that threads stay evenly loaded
  const jobs = []; for (const i of list) { const p = house.patches[i], st = Math.max(1, Math.ceil(2500 / p.w)); for (let y = 0; y < p.h; y += st) jobs.push(i, y, Math.min(p.h, y + st)); }
  const J = new Int32Array(new SharedArrayBuffer(jobs.length * 4)); J.set(jobs);
  const nThreads = Math.max(2, os.cpus().length - 4), ws = [];
  for (let i = 0; i < nThreads; i++) ws.push(new Worker(fileURLToPath(import.meta.url), { workerData: { tri, tree, D, A, Bf, ok, next, J, JL, id: i } }));
  const run = m => { next[0] = 0; return Promise.all(ws.map(w => new Promise((r, j) => { w.once('message', r); w.once('error', j); w.postMessage(m); }))); };
  const CACHE = path.join(os.tmpdir(), 'verona-light.bin');
  if (process.argv[2] === 'juliet') {                    // relight JULIET alone, from the last full bake
    const fd = openSync(CACHE, 'r'), buf = Buffer.from(A.buffer); let o = 0, n; while ((n = readSync(fd, buf, o, Math.min(1 << 28, buf.length - o), o)) > 0) o += n; closeSync(fd); if (o !== buf.length) throw new Error('saved light does not match this house: run a full bake');
    await run({ k: 'juliet', rays: 180 }); writeJuliet(); console.log('juliet only', ((Date.now() - t0) / 1000).toFixed(1) + 's'); process.exit(0);
  }
  await run({ k: 'direct', q: Q }); console.log('direct', ((Date.now() - t0) / 1000).toFixed(1) + 's');
  const rays = [48, 64, 150].map(r => Math.round(r * Q)); const src = A;
  for (let b = 0; b < 3; b++) { await run({ k: 'gather', rays: rays[b], half: b < 2 || Q < 2 }); await run({ k: 'smooth', rad: b === 2 && Q >= .8 ? 2 : 3 }); console.log('bounce', b + 1, ((Date.now() - t0) / 1000).toFixed(1) + 's'); }
  await run({ k: 'juliet', rays: Math.round(220 * Math.min(1, Q)) }); console.log('juliet', ((Date.now() - t0) / 1000).toFixed(1) + 's'); writeJuliet();
  ws.forEach(w => w.terminate());

  const out = new Float32Array(NT * CH); for (let i = 0; i < out.length; i++) out[i] = D[i] + src[i];
  for (const i of list) fill(house.patches[i], out);
  writeFileSync(CACHE, Buffer.from(out.buffer));
  const M = 2.5, enc = v => Math.cbrt(Math.min(1, Math.max(0, v) / M)) * 255;
  const png = (ch, name) => { const raw = Buffer.alloc((W * 3 + 1) * HH); for (let y = 0; y < HH; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) { const o = (y * W + x) * CH, v = ch[c] < 6 ? enc(out[o + ch[c]]) : 127.5 + 127.5 * Math.max(-1, Math.min(1, out[o + ch[c]] / Math.max(1e-6, (out[o] + out[o + 1] + out[o + 2]) / 3))); raw[y * (W * 3 + 1) + 1 + x * 3 + c] = Math.max(0, Math.min(255, Math.floor(v + (v > .5 ? Math.random() : 0)))); } sub(raw); save(raw, name); };
  const sub = raw => { const s = W * 3 + 1; for (let y = 0; y < HH; y++) { raw[y * s] = 1; for (let x = s - 1; x > 3; x--) raw[y * s + x] = (raw[y * s + x] - raw[y * s + x - 3]) & 255; } };
  const crcT = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }), crc = b => { let c = ~0 >>> 0; for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); return ~c >>> 0; };
  const chunk = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
  const save = (raw, name) => { const h = Buffer.alloc(13); h.writeUInt32BE(W, 0); h.writeUInt32BE(HH, 4); h[8] = 8; h[9] = 2; const b = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]); writeFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', name), b); console.log(name, W + 'x' + HH, (b.length / 1e6).toFixed(2) + ' MB'); };
  png([0, 1, 2], 'lamps.png'); png([3, 4, 5], 'sky.png'); png([6, 7, 8], 'dir.png');
  // mean light per room, to help set lamp strengths
  const st = {}; for (const i of list) { const p = house.patches[i], s = st[p.room] ||= { n: 0, l: 0, sky: 0, sun: 0, mx: 0 }; for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const o = ((p.y + y) * W + p.x + x) * CH; s.n++; s.l += out[o + 1]; s.sky += out[o + 3]; s.sun += out[o + 4]; s.mx = Math.max(s.mx, out[o + 1]); } }
  for (const k in st) console.log(k.padEnd(10), 'lamp', (st[k].l / st[k].n).toFixed(3), 'peak', st[k].mx.toFixed(1), 'sky', (st[k].sky / st[k].n).toFixed(3), 'sun', (st[k].sun / st[k].n).toFixed(3));
  console.log('total', ((Date.now() - t0) / 1000).toFixed(1) + 's');

  function writeJuliet() {
    const o = {}; let at = 0;
    for (const j of JP) {
      const L = JL.slice(at * CH, (at + j.c) * CH); at += j.c;
      if (j.k === 'jacket' || j.k === 'lapel' || j.k === 'blouse') { const nb = Array.from({ length: j.c }, () => new Set()); for (let q = 0; q < j.i.length; q += 3) { const [a, b, c] = [j.i[q], j.i[q + 1], j.i[q + 2]]; nb[a].add(b).add(c); nb[b].add(a).add(c); nb[c].add(a).add(b); } for (let t = 0; t < 4; t++) { const S = L.slice(); for (let i = 0; i < j.c; i++) for (let c = 0; c < CH; c++) { let s = 0; for (const n of nb[i]) s += S[n * CH + c]; L[i * CH + c] = S[i * CH + c] * .45 + s / Math.max(1, nb[i].size) * .55; } } }
      if (j.k === 'skin') {                              // light travels under skin: red furthest, blue least
        const nb = Array.from({ length: j.c }, () => new Set()); for (let q = 0; q < j.i.length; q += 3) { const [a, b, c] = [j.i[q], j.i[q + 1], j.i[q + 2]]; nb[a].add(b).add(c); nb[b].add(a).add(c); nb[c].add(a).add(b); }
        const it = [14, 5, 2, 7, 7, 7, 3, 3, 3]; for (let t = 0; t < 14; t++) { const S = L.slice(); for (let i = 0; i < j.c; i++) for (let c = 0; c < CH; c++) if (t < it[c]) { let s = 0; for (const n of nb[i]) s += S[n * CH + c]; L[i * CH + c] = S[i * CH + c] * .4 + s / Math.max(1, nb[i].size) * .6; } }
      }
      const u = new Uint8Array(j.c * 8); for (let i = 0; i < j.c; i++) { const q = i * CH, l = Math.max(1e-6, (L[q] + L[q + 1] + L[q + 2]) / 3); for (let c = 0; c < 5; c++) u[i * 8 + c] = Math.round(Math.cbrt(Math.min(1, Math.max(0, L[q + c]) / 2.5)) * 255); for (let c = 0; c < 3; c++) u[i * 8 + 5 + c] = Math.round(127.5 + 127.5 * Math.max(-1, Math.min(1, L[q + 6 + c] / l))); }
      o[j.k] = Buffer.from(u).toString('base64');
      if (j.k === 'skin') { let m = 0; for (let i = 0; i < j.c; i++) m += L[i * CH + 1] / j.c; console.log('mean light on skin', m.toFixed(3)); }
    }
    writeFileSync(path.join(here, '..', 'juliet-light.json'), JSON.stringify(o));
  }
  // spread good texels into buried ones and one texel past the chart edge
  function fill(p, buf) {
    const w = p.w + 2, h = p.h + 2, has = new Uint8Array(w * h);
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) has[(y + 1) * w + x + 1] = ok[(p.y + y) * W + p.x + x] % 3 ? 1 : 0;
    for (let it = 0; it < 400; it++) {
      const add = [];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!has[y * w + x]) {
        const s = new Array(CH).fill(0); let n = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < w && Y < h && has[Y * w + X]) { n++; for (let c = 0; c < CH; c++) s[c] += buf[((p.y + Y - 1) * W + p.x + X - 1) * CH + c]; } }
        if (n) add.push([x, y, s.map(v => v / n)]);
      }
      if (!add.length) break;
      for (const [x, y, s] of add) { const Y = p.y + y - 1, X = p.x + x - 1; if (X >= 0 && Y >= 0 && X < W && Y < HH) for (let c = 0; c < CH; c++) buf[(Y * W + X) * CH + c] = s[c]; has[y * w + x] = 1; }
    }
  }
} else {
  const { D, A, Bf, ok, next, J, JL, id } = workerData, P = house.patches, own = a => a.slice(), I = own(workerData.tri.I), nd = own(workerData.tree.nd), box = own(workerData.tree.box), idx = own(workerData.tree.idx);
  // triangles stored in leaf order as vertex + two edges
  const V = new Float32Array(idx.length * 9); { const v = workerData.tri.V; for (let i = 0; i < idx.length; i++) { const t = idx[i] * 9; for (let k = 0; k < 3; k++) { V[i * 9 + k] = v[t + k]; V[i * 9 + 3 + k] = v[t + 3 + k] - v[t + k]; V[i * 9 + 6 + k] = v[t + 6 + k] - v[t + k]; } } }
  let s = 1234567 + id * 7919; const rnd = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
  const alb = P.map(p => { const a = MATS[p.mat].a, m = MATS[p.mat].m ? .6 : 1; return [...a.map(v => v * m), (a[0] + a[1] + a[2]) / 3 * m]; });
  const stack = new Int32Array(128), near = new Float64Array(128), hit = new Float64Array(3); let hI = -1, hBack = false;
  function slab(o, ox, oy, oz, ix, iy, iz, tm) {
    let a = (box[o] - ox) * ix, b = (box[o + 3] - ox) * ix, lo = a < b ? a : b, hi = a < b ? b : a;
    a = (box[o + 1] - oy) * iy; b = (box[o + 4] - oy) * iy; if (a > b) { const t = a; a = b; b = t; } if (a > lo) lo = a; if (b < hi) hi = b;
    a = (box[o + 2] - oz) * iz; b = (box[o + 5] - oz) * iz; if (a > b) { const t = a; a = b; b = t; } if (a > lo) lo = a; if (b < hi) hi = b;
    return hi < 0 || lo > hi || lo > tm ? 1e30 : lo < 0 ? 0 : lo;
  }
  function trace(ox, oy, oz, dx, dy, dz, tmax, any) {
    const ix = 1 / (Math.abs(dx) < 1e-9 ? 1e-9 : dx), iy = 1 / (Math.abs(dy) < 1e-9 ? 1e-9 : dy), iz = 1 / (Math.abs(dz) < 1e-9 ? 1e-9 : dz);
    let T0 = tmax, U0 = 0, V0 = 0, I0 = -1, bk = false, sp = 0, q = 0;
    if (slab(0, ox, oy, oz, ix, iy, iz, T0) === 1e30) { hI = -1; return false; }
    for (;;) {
      const n = nd[q * 2 + 1], L = nd[q * 2];
      if (n > 0) {
        const a = slab(L * 6, ox, oy, oz, ix, iy, iz, T0), b = slab(L * 6 + 6, ox, oy, oz, ix, iy, iz, T0);
        if (a < 1e30 || b < 1e30) { if (a <= b) { if (b < 1e30) { near[sp] = b; stack[sp++] = L + 1; } q = L; } else { if (a < 1e30) { near[sp] = a; stack[sp++] = L; } q = L + 1; } continue; }
      } else for (let i = L, e = L - n; i < e; i++) {
        const v = i * 9, e1x = V[v + 3], e1y = V[v + 4], e1z = V[v + 5], e2x = V[v + 6], e2y = V[v + 7], e2z = V[v + 8];
        const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz;
        if (det < 1e-12 && det > -1e-12) continue;
        const inv = 1 / det, tx = ox - V[v], ty = oy - V[v + 1], tz = oz - V[v + 2], u = (tx * px + ty * py + tz * pz) * inv; if (u < 0 || u > 1) continue;
        const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, w = (dx * qx + dy * qy + dz * qz) * inv; if (w < 0 || u + w > 1) continue;
        const T = (e2x * qx + e2y * qy + e2z * qz) * inv;
        if (T > 1e-4 && T < T0) { if (any) return true; T0 = T; U0 = u; V0 = w; I0 = i; bk = det < 0; }
      }
      do { if (!sp) { hI = I0 < 0 ? -1 : idx[I0]; hBack = bk; hit[0] = T0; hit[1] = U0; hit[2] = V0; return I0 >= 0; } sp--; } while (near[sp] > T0);
      q = stack[sp];
    }
  }
  const L = house.lights.filter(l => l.k !== 3), lum = MATS;
  const g = new Float64Array(6), acc = new Float64Array(CH);
  function texel(p, x, y) {                       // position (nudged off chart borders) and normal
    let u = x / (p.w - 1), v = y / (p.h - 1); const m = .02; u = Math.min(1 - m / p.w, Math.max(m / p.w, u)); v = Math.min(1 - m / p.h, Math.max(m / p.h, v));
    const e = 1.5e-3; u = e + u * (1 - 2 * e); v = e + v * (1 - 2 * e);
    const fu = u * (p.nu - 1), fv = v * (p.nv - 1), i = Math.min(p.nu - 2, fu | 0), j = Math.min(p.nv - 2, fv | 0), a = fu - i, b = fv - j;
    const q = (j * p.nu + i) * 3, r = q + p.nu * 3, wa = (1 - a) * (1 - b), wb = a * (1 - b), wc = (1 - a) * b, wd = a * b;
    for (let k = 0; k < 3; k++) { g[k] = p.p[q + k] * wa + p.p[q + 3 + k] * wb + p.p[r + k] * wc + p.p[r + 3 + k] * wd; g[3 + k] = p.n[q + k] * wa + p.n[q + 3 + k] * wb + p.n[r + k] * wc + p.n[r + 3 + k] * wd; }
    const l = Math.hypot(g[3], g[4], g[5]) || 1; g[3] /= l; g[4] /= l; g[5] /= l;
    for (let k = 0; k < 3; k++) g[k] += g[3 + k] * .0025;
  }
  const vis = (X, Y, Z) => { const dx = X - g[0], dy = Y - g[1], dz = Z - g[2], l = Math.hypot(dx, dy, dz); return !trace(g[0], g[1], g[2], dx / l, dy / l, dz / l, l - .012, true); };
  function direct(p, x, y, q) { texel(p, x, y); lit(q, D, ((p.y + y) * W + p.x + x) * CH); }
  function lit(q, D, o) {
    let r0 = 0, r1 = 0, r2 = 0, fi = 0, vx = 0, vy = 0, vz = 0; const put = (l, f, X, Y, Z) => { if (l.fire) { fi += l.c[1] * f; return; } r0 += l.c[0] * f; r1 += l.c[1] * f; r2 += l.c[2] * f; const w = f * (l.c[0] + l.c[1] + l.c[2]) / 3 / (Math.hypot(X, Y, Z) || 1); vx += X * w; vy += Y * w; vz += Z * w; };
    const PI = Math.PI;
    for (const l of L) {
      const cx = l.p[0] - g[0], cy = l.p[1] - g[1], cz = l.p[2] - g[2], d2 = cx * cx + cy * cy + cz * cz;
      if (d2 > (l.range + 6) ** 2) continue;
      if (l.k === 0 || l.k === 2) {
        const d = Math.sqrt(d2); if (d > l.range) continue; const cn = (cx * g[3] + cy * g[4] + cz * g[5]) / d; if (cn <= -.05) continue;
        let f = 1; if (l.k === 0) { const cs = -(cx * l.d[0] + cy * l.d[1] + cz * l.d[2]) / d; const t = Math.min(1, Math.max(0, (cs - l.co) / (l.ci - l.co))); if (t <= 0) continue; f = t * t * (.35 + .65 * t); }
        const w = 1 - (d / l.range) ** 4; f *= Math.max(0, cn) * w * w / Math.max(d2, .006) / PI; if (f * l.c[0] < 2e-4) continue;
        const n = q > .7 ? 6 : 3; let v = 0;
        for (let i = 0; i < n; i++) if (vis(l.p[0] + (rnd() - .5) * 2 * l.r, l.p[1] + (l.k === 2 ? (rnd() - .5) * 2 * l.r : 0), l.p[2] + (rnd() - .5) * 2 * l.r)) v++;
        put(l, f * v / n, cx, cy, cz);
      } else {
        const lu = Math.hypot(...l.u), lv = Math.hypot(...l.v), long = Math.max(lu, lv) / Math.min(lu, lv) > 8, nu = lu > lv ? (q > .7 ? 12 : 6) : 2, nv = nu === 2 ? (q > .7 ? 12 : 6) : 2; let f = 0;
        if (long) {
          const e = lu > lv ? l.u : l.v, s = lu > lv ? l.v : l.u, el = Math.max(lu, lv), ex = e[0] / el, ey = e[1] / el, ez = e[2] / el, n = q > .7 ? 14 : 8;
          const bx = l.p[0] + s[0] / 2 - g[0], by = l.p[1] + s[1] / 2 - g[1], bz = l.p[2] + s[2] / 2 - g[2], s0 = -(bx * ex + by * ey + bz * ez), D0 = Math.sqrt(Math.max(1e-4, bx * bx + by * by + bz * bz - s0 * s0)), ta = Math.atan(-s0 / D0), tb = Math.atan((el - s0) / D0);
          let mx = 0, my = 0, mz = 0; for (let i = 0; i < n; i++) {
            const t = D0 * Math.tan(ta + (tb - ta) * (i + rnd()) / n), w1 = (tb - ta) * (D0 * D0 + t * t) / D0 / el, r = rnd(), dx = bx + ex * (s0 + t) + s[0] * (r - .5), dy = by + ey * (s0 + t) + s[1] * (r - .5), dz = bz + ez * (s0 + t) + s[2] * (r - .5), D2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(D2); if (d > l.range) continue;
            const cn = (dx * g[3] + dy * g[4] + dz * g[5]) / d, cl = -(dx * l.n[0] + dy * l.n[1] + dz * l.n[2]) / d; if (cn <= 0 || cl <= 0) continue;
            const w = 1 - (d / l.range) ** 4, v = cn * cl * w * w1 / Math.max(D2, .0012); if (v * l.A * l.c[0] < 4e-4) continue; if (vis(g[0] + dx, g[1] + dy, g[2] + dz)) { f += v; mx += dx / d * v; my += dy / d * v; mz += dz / d * v; }
          }
          put(l, f * l.A / n / PI, mx, my, mz); continue;
        }
        for (let a = 0; a < nu; a++) for (let b = 0; b < nv; b++) {
          const s1 = (a + rnd()) / nu, s2 = (b + rnd()) / nv, X = l.p[0] + l.u[0] * s1 + l.v[0] * s2, Y = l.p[1] + l.u[1] * s1 + l.v[1] * s2, Z = l.p[2] + l.u[2] * s1 + l.v[2] * s2;
          const dx = X - g[0], dy = Y - g[1], dz = Z - g[2], D2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(D2); if (d > l.range) continue;
          const cn = (dx * g[3] + dy * g[4] + dz * g[5]) / d, cl = -(dx * l.n[0] + dy * l.n[1] + dz * l.n[2]) / d; if (cn <= 0 || cl <= 0) continue;
          const w = 1 - (d / l.range) ** 4, e = cn * cl * w / Math.max(D2, .0012); if (e * l.A * l.c[0] < 6e-4) continue;
          if (vis(X, Y, Z)) f += e;
        }
        put(l, f * l.A / (nu * nv) / PI, cx + (l.u[0] + l.v[0]) / 2, cy + (l.u[1] + l.v[1]) / 2, cz + (l.u[2] + l.v[2]) / 2);
      }
    }
    D[o] = r0; D[o + 1] = r1; D[o + 2] = r2;
    const cs = g[3] * SUN[0] + g[4] * SUN[1] + g[5] * SUN[2]; let v = 0;
    if (cs > 0) { const n = 8; for (let i = 0; i < n; i++) if (!trace(g[0], g[1], g[2], SUN[0] + (rnd() - .5) * .022, SUN[1] + (rnd() - .5) * .022, SUN[2] + (rnd() - .5) * .022, 200, true)) v++; v = v / n * cs; }
    D[o + 4] = v; D[o + 5] = fi; D[o + 6] = vx; D[o + 7] = vy; D[o + 8] = vz;
  }
  function gather(p, x, y, n, src, dst) {
    texel(p, x, y); const O = (p.y + y) * W + p.x + x; ok[O] = bounce(n, src, dst, O * CH) > n * .42 ? 0 : 1;
  }
  function bounce(n, src, dst, o) {
    const gx = g[0], gy = g[1], gz = g[2], nx = g[3], ny = g[4], nz = g[5];
    const sg = nz >= 0 ? 1 : -1, a = -1 / (sg + nz), b = nx * ny * a, tx = 1 + sg * nx * nx * a, ty = sg * b, tz = -sg * nx, bx = b, by = sg + ny * ny * a, bz = -ny;
    const ru = rnd(), rv = rnd(); let c0 = 0, c1 = 0, c2 = 0, c3 = 0, c4 = 0, c5 = 0, vx = 0, vy = 0, vz = 0, back = 0;
    for (let i = 0; i < n; i++) {
      const u = (i + ru) / n, v = (i * .6180339887 + rv) % 1, r = Math.sqrt(u), f = v * 6.2831853, X = r * Math.cos(f), Y = r * Math.sin(f), Z = Math.sqrt(1 - u);
      const dx = tx * X + bx * Y + nx * Z, dy = ty * X + by * Y + ny * Z, dz = tz * X + bz * Y + nz * Z;
      if (!trace(gx, gy, gz, dx, dy, dz, 120, false)) { c3 += dy > 0 ? .75 + .35 * (1 - dy) : .12; continue; }
      if (hBack) { if (hit[0] < 3) back++; continue; }
      const t = hI * 4, pi = I[t]; if (pi < 0) { c0 += .03; c1 += .022; c2 += .016; c3 += .02; continue; } const h = P[pi]; if (!h.bake) continue;
      // barycentrics to grid cell to lightmap texel
      const half = I[t + 3], hU = hit[1], hV = hit[2], cu = half ? hU : hU + hV, cv = half ? hU + hV : hV;
      const lx = Math.round((I[t + 1] + cu) / (h.nu - 1) * (h.w - 1)), ly = Math.round((I[t + 2] + cv) / (h.nv - 1) * (h.h - 1)), q = ((h.y + ly) * W + h.x + lx) * CH, al = alb[pi];
      const pk = D[q] + src[q], cp = pk > 1.6 ? 1.6 / pk : 1; const e0 = al[0] * cp * pk, w = e0 * .85; vx += dx * w; vy += dy * w; vz += dz * w; c0 += e0; c1 += al[1] * cp * (D[q + 1] + src[q + 1]); c2 += al[2] * cp * (D[q + 2] + src[q + 2]); c3 += al[3] * src[q + 3]; c4 += al[3] * (D[q + 4] + src[q + 4]); c5 += al[3] * (D[q + 5] + src[q + 5]);
    }
    dst[o] = c0 / n; dst[o + 1] = c1 / n; dst[o + 2] = c2 / n; dst[o + 3] = c3 / n; dst[o + 4] = c4 / n; dst[o + 5] = c5 / n; dst[o + 6] = vx / n; dst[o + 7] = vy / n; dst[o + 8] = vz / n; return back;
  }
  // edge-aware blur of indirect light, Bf to A; skipped texels take their value from computed neighbours
  const S6 = new Float64Array(CH);
  function blur(p, x, y, rad) {
    const Q = (p.y + y) * W + p.x + x, o = Q * CH; let c = Q; for (let k = 0; k < CH; k++) A[o + k] = 0;
    if (ok[Q] === 0) return;
    if (ok[Q] !== 1) { c = -1; let n = 0, bad = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= p.w || Y >= p.h) continue; const q = (p.y + Y) * W + p.x + X; if (ok[q] === 1) { c = q; n++; } else if (ok[q] === 0) bad++; } if (c < 0 || bad > n) { ok[Q] = 3; return; } ok[Q] = 2; }
    const l0 = Bf[c * CH + 1] + Bf[c * CH + 3] * .5 + .01; let w = 0; S6.fill(0);
    for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) {
      const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= p.w || Y >= p.h) continue; const q = (p.y + Y) * W + p.x + X; if (ok[q] !== 1) continue;
      const r = Math.log((Bf[q * CH + 1] + Bf[q * CH + 3] * .5 + .01) / l0), k = Math.exp(-(dx * dx + dy * dy) / (rad * rad * .8) - r * r * (c === Q ? 7 : 2)); w += k; for (let i = 0; i < CH; i++) S6[i] += Bf[q * CH + i] * k;
    }
    for (let k = 0; k < CH; k++) A[o + k] = S6[k] / w;
  }
  const near0 = Z(), near1 = Z();
  parentPort.on('message', m => {
    if (m.k === 'juliet') {
      for (;;) { const s0 = Atomics.add(next, 0, 1) * 64; if (s0 >= JN) break; for (let i = s0; i < Math.min(JN, s0 + 64); i++) { let k = i, j = 0; while (k >= JP[j].c) k -= JP[j++].c; const q = JP[j]; for (let c = 0; c < 3; c++) { g[3 + c] = q.n[k * 3 + c] / 127; g[c] = q.p[k * 3 + c] + g[3 + c] * .0012; } near0.fill(0); near1.fill(0); lit(1, near0, 0); bounce(m.rays, A, near1, 0); for (let c = 0; c < CH; c++) JL[i * CH + c] = near0[c] + near1[c]; } }
      parentPort.postMessage(1); return;
    }
    for (;;) {
      const j = Atomics.add(next, 0, 1) * 3; if (j >= J.length) break;
      const p = P[J[j]]; for (let y = J[j + 1]; y < J[j + 2]; y++) for (let x = 0; x < p.w; x++) { if (m.k === 'direct') direct(p, x, y, m.q); else if (m.k === 'smooth') blur(p, x, y, m.rad); else if (m.half && p.w > 16 && p.h > 16 && ((x & 1 && x < p.w - 1) || (y & 1 && y < p.h - 1))) ok[(p.y + y) * W + p.x + x] = 2; else gather(p, x, y, m.rays, A, Bf); }
    }
    parentPort.postMessage(1);
  });
}
