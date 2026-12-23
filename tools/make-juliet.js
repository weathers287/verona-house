// Builds JULIET from the CC0 MakeHuman base mesh: node tools/make-juliet.js  ->  juliet-mesh.json
// Everything is worked out in MakeHuman units (decimetres) and written in metres, feet at y = 0, facing +z.
import { writeFileSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { obj, target, add, mean, SRC } from './lib/mh.js';
const b = obj('base.obj'), V = b.v.map(p => [...p]), S3 = Math.hypot, cl = (x, a, c) => Math.min(c, Math.max(a, x)), ss = (a, c, x) => { const t = cl((x - a) / (c - a), 0, 1); return t * t * (3 - 2 * t); };
add(V, target('caucasian-female-young.target'), .60); add(V, target('asian-female-young.target'), .22); add(V, target('african-female-young.target'), .18);
add(V, target('universal-female-young-averagemuscle-averageweight.target'), 1); add(V, target('female-young-averagemuscle-averageweight-idealproportions.target'), .7);
add(V, target('mouth-corner-puller.target'), .30);                                  // the start of a smile
const EYE = { l: mean(V, b.g['joint-l-eye']), r: mean(V, b.g['joint-r-eye']) };

// facial shapes, stored as offsets per vertex: blink, jaw open, smile, rounded lips
const morphs = [[['eye-left-closure', 1], ['eye-right-closure', 1]], [['mouth-open', .55]], [['mouth-corner-puller', .8]], [['mouth-protusion', .7], ['mouth-open', .16]]].map(l => { const m = V.map(() => [0, 0, 0]); for (const [t, w] of l) add(m, target(t + '.target'), w); return m; });

// bring the arms down from the modelling pose
const SH = mean(V, b.g['joint-l-shoulder']), EL = mean(V, b.g['joint-l-elbow']), D = (d => { const l = S3(...d); return d.map(x => x / l); })(EL.map((x, i) => x - SH[i])), ang = -29 * Math.PI / 180;
for (const p of V) {
  const sg = p[0] < 0 ? -1 : 1, q = [p[0] * sg - SH[0], p[1] - SH[1], p[2] - SH[2]], s = q[0] * D[0] + q[1] * D[1] + q[2] * D[2], r = S3(q[0] - s * D[0], q[1] - s * D[1], q[2] - s * D[2]);
  const w = ss(-.35, .55, s) * ss(1.02, .60, r - Math.max(0, s - 1) * .3); if (w <= 0) continue;
  const c = Math.cos(ang * w), n = Math.sin(ang * w); p[0] = (SH[0] + q[0] * c - q[1] * n) * sg; p[1] = SH[1] + q[0] * n + q[1] * c;
}

// ---- mesh helpers: a mesh is { v: [[...dims]], f: [[a,b,c,d]] } and every step is linear in the vertex data
function pick(faces, keep) { const m = new Map(), v = [], f = []; for (const q of faces) { const ids = q.map(a => a[0]); if (!ids.every(i => keep(V[i]))) continue; f.push(ids.map(i => { if (!m.has(i)) { m.set(i, v.length); v.push([...V[i], ...morphs.flatMap(k => k[i])]); } return m.get(i); })); } return { v, f, ids: [...m.keys()] }; }
function subdivide({ v, f }) {                       // Catmull-Clark
  const n = v[0].length, E = new Map(), out = v.map(() => null), key = (a, c) => a < c ? a * 1e6 + c : c * 1e6 + a, avg = l => { const s = new Array(n).fill(0); for (const p of l) for (let k = 0; k < n; k++) s[k] += p[k] / l.length; return s; };
  const fp = f.map(q => avg(q.map(i => v[i]))), vf = v.map(() => []), ve = v.map(() => []);
  f.forEach((q, i) => q.forEach((a, k) => { const c = q[(k + 1) % q.length], e = key(a, c); if (!E.has(e)) { E.set(e, { a, c, f: [] }); ve[a].push(e); ve[c].push(e); } E.get(e).f.push(i); vf[a].push(i); }));
  const nv = []; const put = p => nv.push(p) - 1;
  v.forEach((p, i) => { const bd = ve[i].filter(e => E.get(e).f.length === 1); let q; if (bd.length) { q = bd.length === 2 ? p.map((x, k) => x * .75 + bd.reduce((s, e) => { const o = E.get(e); return s + v[o.a === i ? o.c : o.a][k]; }, 0) * .125) : [...p]; } else { const N = vf[i].length, F = avg(vf[i].map(j => fp[j])), R = avg(ve[i].map(e => { const o = E.get(e); return v[o.a].map((x, k) => (x + v[o.c][k]) / 2); })); q = p.map((x, k) => (F[k] + 2 * R[k] + (N - 3) * x) / N); } out[i] = put(q); });
  for (const o of E.values()) o.i = put(o.f.length === 2 ? avg([v[o.a], v[o.c], fp[o.f[0]], fp[o.f[1]]]) : avg([v[o.a], v[o.c]]));
  const nf = []; f.forEach((q, i) => { const c = put(fp[i]), L = q.length; q.forEach((a, k) => nf.push([out[a], E.get(key(a, q[(k + 1) % L])).i, c, E.get(key(q[(k + L - 1) % L], a)).i])); });
  return { v: nv, f: nf };
}
function normals({ v, f }) { const n = v.map(() => [0, 0, 0]); for (const q of f) for (let k = 1; k + 1 < q.length; k++) { const [a, c, d] = [v[q[0]], v[q[k]], v[q[k + 1]]], x = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], y = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], m = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; for (const i of [q[0], q[k], q[k + 1]]) for (let j = 0; j < 3; j++) n[i][j] += m[j]; } return n.map(p => { const l = S3(...p) || 1; return p.map(x => x / l); }); }
function relax(m, it, w = .5, hold = () => 1) { const nb = m.v.map(() => new Set()); for (const q of m.f) q.forEach((a, k) => { const c = q[(k + 1) % q.length]; nb[a].add(c); nb[c].add(a); }); for (let t = 0; t < it; t++) { const o = m.v.map(p => p.slice(0, 3)); m.v.forEach((p, i) => { if (!nb[i].size) return; const k = w * hold(o[i]); for (let j = 0; j < 3; j++) { let s = 0; for (const q of nb[i]) s += o[q][j]; p[j] = o[i][j] * (1 - k) + s / nb[i].size * k; } }); } return m; }
const inflate = (m, d) => { const n = normals(m); m.v.forEach((p, i) => { const a = typeof d === 'function' ? d(p) : d; for (let k = 0; k < 3; k++) p[k] += n[i][k] * a; }); return m; };
const tris = m => ({ v: m.v, f: m.f.flatMap(q => q.length === 4 ? [[q[0], q[1], q[2]], [q[0], q[2], q[3]]] : [q]) });
// keep the part of a triangle mesh where g < 0, cutting triangles along g = 0; returns the cut edges as well
function clip(m, g) {
  const val = m.v.map(p => g(p)), v = [], f = [], rim = [], mp = new Map(), ep = new Map(), P = i => { if (!mp.has(i)) mp.set(i, v.push([...m.v[i]]) - 1); return mp.get(i); };
  const X = (a, c) => { const k = a < c ? a * 1e6 + c : c * 1e6 + a; if (!ep.has(k)) { const t = val[a] / (val[a] - val[c]); ep.set(k, v.push(m.v[a].map((x, j) => x + (m.v[c][j] - x) * t)) - 1); } return ep.get(k); };
  for (const q of m.f) { const s = q.map(i => val[i] < 0), n = s.filter(Boolean).length; if (n === 3) f.push(q.map(P)); else if (n) { let k = n === 1 ? s.indexOf(true) : s.indexOf(false); const [a, c, d] = [q[k], q[(k + 1) % 3], q[(k + 2) % 3]]; if (n === 1) { const x = X(a, c), y = X(a, d); f.push([P(a), x, y]); rim.push([x, y]); } else { const x = X(a, c), y = X(a, d); f.push([x, P(c), P(d)], [x, P(d), y]); rim.push([y, x]); } } }
  return { v, f, rim };
}
// give a cut sheet some thickness: a rolled wall from the cut edge down towards the body
function hem(m, depth, back) { const n = normals(m); const base = m.v.length, ids = new Map(); const dn = i => { if (!ids.has(i)) ids.set(i, [m.v.push(m.v[i].map((x, k) => k < 3 ? x : x)) - 1, m.v.push(m.v[i].map((x, k) => k < 3 ? x - (back ? [m.v[i][0] * -.12, 0, 1][k] : n[i][k]) * depth : x)) - 1]); return ids.get(i); }; for (const [a, c] of m.rim) { const [a1, a2] = dn(a), [c1, c2] = dn(c); m.f.push([c1, a1, a2], [c1, a2, c2]); } return m; }

// ---- skin: head, neck and the open neckline
let skin = pick(b.g.body, p => p[1] > 3.9 && Math.abs(p[0]) < 1.5); skin = subdivide(skin);
// ---- clothes, cut from the suit layer
const suit = pick(b.g['helper-tights'], p => p[1] > -1.3);
const chest = p => ss(.2, 1.4, p[2]) * ss(4.6, 3.6, p[1]);
let blouse = subdivide(relax(inflate({ v: suit.v.map(p => [...p]), f: suit.f }, .035), 5, .5)); blouse = tris(subdivide(blouse));
const neckCut = p => { const x = Math.abs(p[0]), fr = ss(-.1, .5, p[2]); return p[1] - (5.02 - .60 * fr + x * x * .62 * fr); };
const under = blouse; blouse = clip(blouse, neckCut);
let coat = relax(inflate({ v: suit.v.map(p => [...p]), f: suit.f }, .06), 16, .5); coat = subdivide(coat); inflate(coat, p => .13 + .05 * ss(1.0, 1.6, Math.abs(p[0]))); relax(coat, 4, .5); const coatQ = subdivide(coat); coat = tris(coatQ);
const yv = 2.70, vLine = x => yv + Math.pow(Math.max(0, x - .02), .92) * 3.55, open = p => { const x = Math.abs(p[0]), fr = ss(-.35, .25, p[2]), back = 5.24 + .10 * x; return p[1] - (back * (1 - fr) + Math.min(vLine(x), back + .02) * fr); };
const shell = { v: coat.v.map(p => [...p]), f: coat.f };
const lapelPoly = [[.0, 2.64], [.30, 3.10], [.70, 3.78], [.985, 4.22], [.80, 4.335], [.70, 4.345], [.80, 4.52], [.93, 4.66], [.92, 4.86], [.84, 5.08], [.50, 5.08], [.0, 3.0]];
const sd = (poly, x, y) => { let d = 1e9, s = 1; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [ax, ay] = poly[i], [bx, by] = poly[j], ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay, t = cl((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1); d = Math.min(d, (wx - ex * t) ** 2 + (wy - ey * t) ** 2); const c = [y >= ay, y < by, ex * wy > ey * wx]; if (c.every(Boolean) || c.every(k => !k)) s = -s; } return s * Math.sqrt(d); };
const near = { v: coatQ.v, f: coatQ.f.filter(q => q.every(i => { const p = coatQ.v[i]; return Math.abs(p[0]) < 1.25 && p[1] > 2.4 && p[1] < 5.5 && p[2] > -.35; })) }; const fine = tris(subdivide(near));
const lap = clip(fine, p => p[2] < -.05 ? 1 : Math.max(sd(lapelPoly, Math.abs(p[0]), p[1]), open(p) - .015)); inflate(lap, p => .055 + .05 * ss(.0, .25, -open(p)) * ss(3.0, 4.2, p[1])); hem(lap, .12, 1);
const jacket = hem(clip(shell, p => Math.max(open(p) + (.05 + .30 * ss(2.95, 3.4, p[1])) * ss(5.1, 4.85, p[1]), p[2] < -.05 ? -1 : -(sd(lapelPoly, Math.abs(p[0]), p[1]) + .07))), .02);
// only keep what the layer above leaves visible
blouse = clip(blouse, p => p[2] < .15 ? 1 : -.42 - open(p)); { const t = clip(under, p => Math.max(neckCut(p), p[2] < .15 ? 1 : -.42 - open(p))); blouse = hem(t, .05); }
skin = clip(tris(skin), p => p[1] > 5.25 ? -1 : Math.min(-.30 - neckCut(p), 9) );

// the collar: stands behind the neck, folds over and runs down into the lapels
{ const n = 56, prof = [[-.035, -.16, 0], [-.030, .02, 0], [-.012, .13, .3], [.022, .185, .7], [.065, .17, 1], [.115, .06, 1], [.205, -.12, 1], [.300, -.300, 1], [.268, -.312, 1], [.17, -.14, 1]], base = lap.v.length;
  for (let i = 0; i <= n; i++) { const th = (i / n * 2 - 1) * 2.36, a = Math.abs(th), fr = ss(1.35, 2.36, a), x = Math.sin(th) * (.77 + .10 * ss(0, 1.2, a)) , z = -.10 - .60 * Math.cos(th) * (1 - .12 * fr), y = 5.18 - .60 * fr - .02 * a, o = [Math.sin(th), 0, -Math.cos(th)], k = 1 - .55 * ss(1.95, 2.36, a); for (const [u, w, f] of prof) lap.v.push([x + o[0] * u * k, y + w * k - f * ss(.5, 1.6, a) * u * .35, z + o[2] * u * k, ...new Array(12).fill(0)]); }
  const m = prof.length; for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const q = base + i * m + j; lap.f.push([q, q + m, q + m + 1], [q, q + m + 1, q + 1]); } }
// ---- eyes, lashes, teeth
const eo = obj('high-poly.obj'), fit = target; const refs = []; { const { readFileSync } = await import('node:fs'); let on = 0; const sc = {}; for (const l of readFileSync(path.join(SRC, 'high-poly.mhclo'), 'utf8').split('\n')) { const p = l.trim().split(/\s+/); if (/^[xyz]_scale$/.test(p[0])) sc[p[0][0]] = Math.abs(V[+p[1]]['xyz'.indexOf(p[0][0])] - V[+p[2]]['xyz'.indexOf(p[0][0])]) / +p[3]; else if (p[0] === 'verts') on = 1; else if (on && p.length >= 9) refs.push(p.map(Number)); else if (on && p.length === 1 && /^\d+$/.test(p[0])) refs.push([+p[0], 0, 0, 1, 0, 0, 0, 0, 0]); else if (on && refs.length) break; } refs.sc = [sc.x || 1, sc.y || 1, sc.z || 1]; }
const eyeV = refs.map(([a, c, d, wa, wc, wd, x, y, z]) => [0, 1, 2].map(k => V[a][k] * wa + V[c][k] * wc + V[d][k] * wd + [x, y, z][k] * refs.sc[k]));
const eyeF = Object.values(eo.g).flat(), em = new Map(), eye = { v: [], uv: [], f: [] }; for (const q of eyeF) { if (eo.vt[q[0][1]][0] > .87 && eo.vt[q[0][1]][1] < .13) continue; const ids = q.map(([i, t]) => { const k = i + '_' + t; if (!em.has(k)) { em.set(k, eye.v.length); eye.v.push(eyeV[i]); eye.uv.push(eo.vt[t]); } return em.get(k); }); for (let k = 1; k + 1 < ids.length; k++) eye.f.push([ids[0], ids[k], ids[k + 1]]); }
const lashes = ['l-1', 'l-2', 'r-1', 'r-2'].map(k => { const [s, n] = k.split('-'), g = b.g[`helper-${s}-eyelashes-${n}`], m = new Map(), o = { v: [], uv: [], f: [], up: +n === 2 }; for (const q of g) { const ids = q.map(([i, t]) => { const id = i + '_' + t; if (!m.has(id)) { m.set(id, o.v.length); o.v.push([...V[i], ...morphs.flatMap(k => k[i])]); o.uv.push(b.vt[t] || [0, 0]); } return m.get(id); }); for (let k = 1; k + 1 < ids.length; k++) o.f.push([ids[0], ids[k], ids[k + 1]]); } return o; });
const teeth = pick([...b.g['helper-upper-teeth'], ...b.g['helper-lower-teeth']], () => true);

// ---- hair. R(dir): distance from the middle of the head to the scalp, ignoring the ears
let sd0 = 5; const rnd = () => (sd0 = sd0 * 16807 % 2147483647) / 2147483647, rr = (a, c) => a + (c - a) * rnd(), nrm = v => { const l = S3(...v) || 1; return v.map(x => x / l); }, mixv = (a, c, t) => a.map((x, i) => x + (c[i] - x) * t);
const HC = [0, 6.95, .30], st = tris(skin), headT = st.f.filter(q => { const c = [0, 1, 2].map(k => (st.v[q[0]][k] + st.v[q[1]][k] + st.v[q[2]][k]) / 3); return c[1] > 5.4 && !(Math.abs(c[0]) > .75 && c[1] > 6.1 && c[1] < 7.12 && c[2] < .75); }).map(q => q.map(i => st.v[i]));
const HT = new Float64Array(headT.length * 9); headT.forEach(([a, c, e], i) => { for (let k = 0; k < 3; k++) { HT[i * 9 + k] = a[k]; HT[i * 9 + 3 + k] = c[k] - a[k]; HT[i * 9 + 6 + k] = e[k] - a[k]; } });
function ray(o, d, far = 1) {
  let best = far ? -1 : 1e9; const [dx, dy, dz] = d, [ox, oy, oz] = o;
  for (let i = 0; i < HT.length; i += 9) {
    const ax = HT[i + 3], ay = HT[i + 4], az = HT[i + 5], bx = HT[i + 6], by = HT[i + 7], bz = HT[i + 8], px = dy * bz - dz * by, py = dz * bx - dx * bz, pz = dx * by - dy * bx, det = ax * px + ay * py + az * pz; if (det < 1e-9 && det > -1e-9) continue;
    const tx = ox - HT[i], ty = oy - HT[i + 1], tz = oz - HT[i + 2], u = (tx * px + ty * py + tz * pz) / det; if (u < 0 || u > 1) continue; const qx = ty * az - tz * ay, qy = tz * ax - tx * az, qz = tx * ay - ty * ax, w = (dx * qx + dy * qy + dz * qz) / det; if (w < 0 || u + w > 1) continue;
    const T = (bx * qx + by * qy + bz * qz) / det; if (T > .01) best = far ? Math.max(best, T) : Math.min(best, T);
  }
  return best;
}
const NA = 96, NE = 40, tab = []; for (let j = 0; j <= NE; j++) { tab[j] = []; for (let i = 0; i < NA; i++) { const e = (-.62 + 1.62 * j / NE) * Math.PI / 2, a = i / NA * 6.28318; tab[j][i] = ray(HC, [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]); } }
for (let it = 0; it < 60; it++) for (let j = 0; j <= NE; j++) for (let i = 0; i < NA; i++) if (tab[j][i] < 0 || tab[j][i].h) { const nb = [tab[j][(i + 1) % NA], tab[j][(i + NA - 1) % NA], tab[j - 1]?.[i], tab[j + 1]?.[i]].filter(x => x !== undefined && +x > 0); if (nb.length) { const v = new Number(nb.reduce((s, x) => s + +x, 0) / nb.length); v.h = 1; tab[j][i] = v; } }
const Rd = d => { const e = (Math.asin(cl(d[1], -1, 1)) / (Math.PI / 2) + .62) / 1.62 * NE, a = (Math.atan2(d[0], d[2]) / 6.28318 + 1) % 1 * NA, j = cl(e | 0, 0, NE - 1), i = a | 0, u = a - i, w = cl(e - j, 0, 1), g = (q, r) => +tab[q][(r + NA) % NA]; return (g(j, i) * (1 - u) + g(j, i + 1) * u) * (1 - w) + (g(j + 1, i) * (1 - u) + g(j + 1, i + 1) * u) * w; };
const HL = [[0, 7.40], [25, 7.38], [42, 7.25], [58, 7.02], [72, 6.80], [84, 6.80], [100, 6.72], [118, 6.42], [138, 6.02], [160, 5.78], [180, 5.74]], hl = a => { a = Math.abs(a) * 180 / Math.PI; for (let i = 1; i < HL.length; i++) if (a <= HL[i][0]) { const t = (a - HL[i - 1][0]) / (HL[i][0] - HL[i - 1][0]); return HL[i - 1][1] + (HL[i][1] - HL[i - 1][1]) * t * t * (3 - 2 * t); } return 5.74; };
const at3 = (d, lift) => { const r = Rd(d) + lift; return [HC[0] + d[0] * r, HC[1] + d[1] * r, HC[2] + d[2] * r]; }, dirOf = (a, e) => [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
const eMin = a => { let lo = -1.0, hi = 1.4; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; at3(dirOf(a, m), 0)[1] > hl(a) ? hi = m : lo = m; } return hi; };
const BUN = [0, 6.02, -.98], bunD = nrm([0, -.60, -.80]);
const lift = (d, h) => (.018 + .075 * ss(0, .35, h) + .055 * ss(.5, 1, d[1])) ;
const cap = { v: [], f: [] }; const CA = 120, CE = 44; for (let j = 0; j <= CE; j++) for (let i = 0; i <= CA; i++) { const a = i / CA * 6.28318, e0 = eMin(a > Math.PI ? a - 6.28318 : a), t = j / CE, d = dirOf(a, e0 + (Math.PI / 2 - e0) * t); cap.v.push(at3(d, lift(d, t * 1.4) - .014)); if (i < CA && j < CE) { const q = j * (CA + 1) + i; cap.f.push([q, q + 1, q + CA + 2, q + CA + 1]); } }
const strands = []; const PART = .17;
function comb(a, e, h, o = {}) {                      // from the root, over the side, round to the bun
  const d0 = dirOf(a, e), sgn = d0[0] * Rd(d0) > PART * ss(-.6, .4, d0[2]) ? 1 : -1, fr = ss(-.35, .45, d0[2]), top = ss(.2, .8, d0[1]); const dm = nrm(mixv(nrm([d0[0] + bunD[0] + sgn * .25 * top, d0[1] + bunD[1] + .25, d0[2] + bunD[2]]), [sgn * .94, .16 + .20 * top, -.10 - .12 * (1 - fr)], fr * .92));
  const p = [], n = 13, ly = rr(0, .042), wob = rr(-1, 1) * .012, f = rr(4, 9), ph = rnd() * 6; for (let k = 0; k <= n; k++) { const t = k / n, u = Math.pow(t, .92); const d = nrm([0, 1, 2].map(q => (1 - u) ** 2 * d0[q] + 2 * u * (1 - u) * dm[q] * 1.15 + u * u * bunD[q])); let g = at3(d, lift(d, Math.max(h, t * 1.6)) + ly * ss(0, .15, t) + Math.sin(t * f + ph) * wob + (o.fly || 0) * Math.sin(t * 3.1) ); const s = ss(.80, 1, t); g = mixv(g, [BUN[0] + d[0] * .30, BUN[1] + .10 + d[1] * .1, BUN[2] + .18], s * .85); p.push(g); } return { p, w: o.w || rr(.010, .019), s: ly / .042 };
}
for (let i = 0; i < 5200; i++) { const a = rr(-Math.PI, Math.PI), e0 = eMin(a), t = Math.pow(rnd(), .85), e = Math.asin(Math.sin(e0) + (1 - Math.sin(e0)) * t); strands.push(comb(a, e, (e - e0) / (Math.PI / 2 - e0) * 1.4)); }
for (let i = 0; i < 1900; i++) { const a = rr(-2.1, 2.1), e0 = eMin(a) - Math.pow(rnd(), 2.2) * .075 + .01; strands.push(comb(a, e0, 0, { w: rr(.0035, .008) })); }
for (let i = 0; i < 420; i++) { const d = rr(.15, 1.45), x = PART * (1 + rr(-.10, .10)), z = Math.sin(d), a = Math.atan2(x / 1.05, z), e = Math.acos(Math.min(1, Math.hypot(x / 1.05, z))); if (e > eMin(a) + .02) strands.push(comb(a, e, .7, { w: rr(.008, .013) })); }   // dense, fine hairline
for (let i = 0; i < 170; i++) { const a = rr(-2, 2), e0 = eMin(a); strands.push(comb(a, e0 + rr(0, 1) * (1.4 - e0), .5, { w: .005, fly: rr(.02, .10) })); }  // flyaways
for (let i = 0; i < 900; i++) { const p = [], a0 = rnd() * 6.28, tilt = rr(-.5, .5), r0 = rr(.80, 1) * .43, b0 = rr(-1.2, 1.2); for (let k = 0; k <= 13; k++) { const t = k / 13, a = a0 + t * 2.6, bb = b0 + t * tilt, r = r0 * (1 + .05 * Math.sin(a * 2 + b0 * 3)); p.push([BUN[0] + Math.cos(a) * Math.cos(bb) * r, BUN[1] + Math.sin(a) * Math.cos(bb) * r * .92, BUN[2] - .10 + Math.sin(bb) * r * .75]); } strands.push({ p, w: rr(.010, .018), s: rnd() }); }
// brows and lashes
const face = (x, y) => { const t = ray([x, y, 3], [0, 0, -1], 0); return [x, y, 3 - t]; }, brows = [], lash = [];
for (const s of [-1, 1]) for (let i = 0; i < 250; i++) { const t = Math.pow(rnd(), .9), x = .150 + t * .440, arch = 6.925 + .070 * Math.sin(Math.min(1, t * 1.28) * Math.PI * .58) - .085 * ss(.62, 1, t), th = .030 * (1 - .15 * t) * (1 - ss(.6, 1, t) * .72) * ss(-.12, .10, t), off = rr(-1, 1), y = arch + off * th, an = (1 - t) * 1.05 - .42 * t - off * .55, l = rr(.055, .095) * (1 - .35 * t), p = []; for (let k = 0; k <= 3; k++) { const q = face((x + Math.cos(an - k * .16) * l * k / 3) * s, y + Math.sin(an - k * .16) * l * k / 3); q[2] += .004 + .007 * k / 3; p.push(q); } brows.push({ p, w: rr(.0036, .0058), s: rnd() }); }
for (const L of lashes) { const e = L.v[0][0] > 0 ? EYE.l : EYE.r, U = L.uv.map(u => u[0]), lo = Math.min(...U), hi = Math.max(...U), root = []; for (let k = 0; k < 13; k++) { let m = null, md = 1e9; L.v.forEach((p, i) => { if (Math.abs((U[i] - lo) / (hi - lo) - k / 12) < .07) { const d = S3(p[0] - e[0], p[1] - e[1], p[2] - e[2]); if (d < md) { md = d; m = p; } } }); if (m) root.push(m); } root.sort((a, c) => a[0] - c[0]);
  const n = L.up ? 105 : 48; for (let i = 0; i < n; i++) { const t = (.05 + .87 * (e[0] * (root[1][0] - root[0][0]) > 0 ? 1 : 1) * (i + rnd()) / n) * (root.length - 1), j = Math.min(root.length - 2, t | 0), r = mixv(root[j], root[j + 1], t - j), out = nrm([r[0] - e[0], (r[1] - e[1]) * (L.up ? .5 : 1.2), (r[2] - e[2])]), side = Math.abs(r[0]) > Math.abs(e[0]) ? 1 : .4, l = (L.up ? rr(.046, .068) : rr(.018, .028)) * (.75 + .35 * (side === 1 ? Math.abs(r[0] - e[0]) / .15 : 0)), p = []; for (let k = 0; k <= 3; k++) { const u = k / 3; p.push([r[0] + (out[0] * .85 + rr(-.10, .10)) * l * u, r[1] + (L.up ? (.02 * u + .52 * u * u) : (-.30 * u - .16 * u * u)) * l, r[2] + out[2] * l * u * (1 - .28 * u)]); } lash.push({ p, w: L.up ? .0030 : .0020, s: rnd(), m: r.slice(3, 6) }); } }
// nearest vertex, through a coarse grid
const nearest = (m, p) => { const C = .22, key = (x, y, z) => (x + 200) * 1e6 + (y + 200) * 1e3 + z + 200, c = p.map(x => Math.floor(x / C)); if (!m.grid) { m.grid = new Map(); m.v.forEach((q, i) => { const k = key(...q.slice(0, 3).map(x => Math.floor(x / C))); m.grid.has(k) ? m.grid.get(k).push(i) : m.grid.set(k, [i]); }); } let b0 = 0, bd = 1e9; for (let r = 0; r < 9 && (bd === 1e9 || r < 2); r++) for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) for (let z = -r; z <= r; z++) { if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) !== r) continue; for (const i of m.grid.get(key(c[0] + x, c[1] + y, c[2] + z)) || []) { const q = m.v[i], d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2; if (d < bd) { bd = d; b0 = i; } } } return b0; };
const faceOnly = { v: st.v };

// ---- write
const K = .1067, G = 8.183, P = p => [p[0] * K, (p[1] + G) * K, p[2] * K], b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
function pack(m, morph) { const t = m.f[0]?.length === 4 || m.f.some(q => q.length === 4) ? tris(m) : m, n = normals(t), o = { n: t.v.length, p: b64(Int16Array.from(t.v.flatMap(p => P(p).map((x, k) => Math.round(cl((x - (k === 1 ? 1.3 : 0)) / .8, -1, 1) * 32767))))), nr: b64(Int8Array.from(n.flat(), x => Math.round(x * 127))), i: b64(new Uint16Array(t.f.flat())) }; if (morph) o.m = b64(Int16Array.from(t.v.flatMap(p => p.slice(3, 15)), x => Math.round(cl(x * K, -.06, .06) / .06 * 32767))); if (m.uv) o.uv = b64(new Float32Array(m.uv.flat())); return o; }
const Q = p => P(p).map((x, k) => Math.round(cl((x - [0, 1.52, 0][k]) / .25, -1, 1) * 32767));
const packS = (l, ref) => ({ n: l.length, k: l[0].p.length, p: b64(Int16Array.from(l.flatMap(s => s.p.flatMap(Q)))), w: b64(Uint8Array.from(l, s => Math.round(s.w * K * 1e5))), s: b64(Uint8Array.from(l, s => Math.round(cl(s.s, 0, 1) * 255))), ref: b64(Uint16Array.from(l.flatMap(s => ref === cap ? s.p.map(p => nearest(cap, p)) : [nearest(ref, s.p[0])]))), ...(l[0].m ? { m: b64(Float32Array.from(l.flatMap(s => s.m.map(x => x * K)))) } : {}) });
const out = { hair: packS(strands, cap), cap: pack(cap), brows: packS(brows, faceOnly), lash: packS(lash, faceOnly), skin: pack(skin, 1), blouse: pack(blouse), jacket: pack(jacket), lapel: pack(lap), eye: pack(eye), teeth: pack(teeth, 1), eyes: [P(EYE.l), P(EYE.r)], shoulder: P(SH) };
writeFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'juliet-mesh.json'), JSON.stringify(out));
for (const k of ['skin', 'blouse', 'jacket', 'lapel', 'eye', 'teeth']) console.log(k.padEnd(7), out[k].n, 'vertices'); console.log('eyes', out.eyes.map(e => e.map(x => x.toFixed(3)).join(' ')).join(' | '), 'file', (JSON.stringify(out).length / 1e6).toFixed(2), 'MB', 'eye scale', refs.length, refs.sc.map(x => x.toFixed(2)).join(' '));
