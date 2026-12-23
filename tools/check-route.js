// Walks the camera route and reports the closest surface at each point, so the glide never clips a wall.
import { build, ROUTE } from '../house.js';
const h = build(), n = ROUTE.length, tri = [];
for (const p of h.patches) for (let j = 0; j < p.nv - 1; j++) for (let i = 0; i < p.nu - 1; i++) {
  const a = j * p.nu + i, v = k => [p.p[k * 3], p.p[k * 3 + 1], p.p[k * 3 + 2]];
  tri.push([v(a), v(a + 1), v(a + p.nu + 1), p.mat], [v(a), v(a + p.nu + 1), v(a + p.nu), p.mat]);
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cl = v => Math.min(1, Math.max(0, v));
function dist(p, [a, b, c]) {                       // point to triangle
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap), bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp), cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp);
  const at = (u, v) => Math.hypot(p[0] - a[0] - ab[0] * u - ac[0] * v, p[1] - a[1] - ab[1] * u - ac[1] * v, p[2] - a[2] - ab[2] * u - ac[2] * v);
  if (d1 <= 0 && d2 <= 0) return at(0, 0); if (d3 >= 0 && d4 <= d3) return at(1, 0); if (d6 >= 0 && d5 <= d6) return at(0, 1);
  const vc = d1 * d4 - d3 * d2, vb = d5 * d2 - d1 * d6, va = d3 * d6 - d5 * d4;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return at(cl(d1 / (d1 - d3)), 0); if (vb <= 0 && d2 >= 0 && d6 <= 0) return at(0, cl(d2 / (d2 - d6)));
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = cl((d4 - d3) / ((d4 - d3) + (d5 - d6))); return at(1 - w, w); }
  const den = 1 / (va + vb + vc); return at(vb * den, vc * den);
}
// centripetal Catmull-Rom, matching THREE.CatmullRomCurve3
export function curve(t) {
  const l = n - 1, q = t * l; let i = Math.floor(q), w = q - i; if (i >= l) { i = l - 1; w = 1; }
  const P = k => ROUTE[k].p, p1 = P(i), p2 = P(i + 1), ext = (a, b) => [2 * a[0] - b[0], 2 * a[1] - b[1], 2 * a[2] - b[2]], p0 = i ? P(i - 1) : ext(p1, p2), p3 = i + 2 <= l ? P(i + 2) : ext(p2, p1);
  const d = (a, b) => Math.pow(sub(a, b).reduce((s, v) => s + v * v, 0), .25); let a = d(p0, p1), b = d(p1, p2), c = d(p2, p3); if (b < 1e-4) b = 1; if (a < 1e-4) a = b; if (c < 1e-4) c = b;
  return [0, 1, 2].map(k => { const x0 = p0[k], x1 = p1[k], x2 = p2[k], x3 = p3[k], t1 = ((x1 - x0) / a - (x2 - x0) / (a + b) + (x2 - x1) / b) * b, t2 = ((x2 - x1) / b - (x3 - x1) / (b + c) + (x3 - x2) / c) * b; return x1 + t1 * w + (-3 * x1 + 3 * x2 - 2 * t1 - t2) * w * w + (2 * x1 - 2 * x2 + t1 + t2) * w * w * w; });
}
let worst = 9; for (let s = 0; s <= 230; s++) {
  const p = curve(s / 230); let m = 9, w = ''; for (const t of tri) { const lo = k => Math.min(t[0][k], t[1][k], t[2][k]) - p[k], hi = k => p[k] - Math.max(t[0][k], t[1][k], t[2][k]); if (lo(0) > m || hi(0) > m || lo(1) > m || hi(1) > m || lo(2) > m || hi(2) > m) continue; const d = dist(p, t); if (d < m) { m = d; w = t[3]; } }
  worst = Math.min(worst, m); if (m < .4) console.log('key', (s / 230 * (n - 1)).toFixed(1), p.map(v => v.toFixed(2)).join(' '), 'clearance', m.toFixed(2), w);
}
console.log('closest approach', worst.toFixed(2), 'm');
