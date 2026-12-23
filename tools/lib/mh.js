// Reads the CC0 MakeHuman base mesh and blends its shape targets. Units come out in metres.
import { readFileSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
export const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'mh-src');
const text = f => readFileSync(path.join(SRC, f), 'utf8');
export function obj(f) {
  const v = [], vt = [], g = {}; let c = g.none = [];
  for (const l of text(f).split('\n')) { const p = l.trim().split(/\s+/); if (p[0] === 'v') v.push([+p[1], +p[2], +p[3]]); else if (p[0] === 'vt') vt.push([+p[1], +p[2]]); else if (p[0] === 'g') c = g[p[1]] ||= []; else if (p[0] === 'f') c.push(p.slice(1).map(s => s.split('/').map(n => n ? n - 1 : -1))); }
  return { v, vt, g };
}
export function target(f) { const d = []; for (const l of text(f).split('\n')) { if (!l || l[0] === '#') continue; const p = l.trim().split(/\s+/); if (p.length >= 4) d.push([+p[0], +p[1], +p[2], +p[3]]); } return d; }
export const add = (v, d, w) => { for (const [i, x, y, z] of d) { v[i][0] += x * w; v[i][1] += y * w; v[i][2] += z * w; } };
export const mean = (v, faces) => { const s = new Set(faces.flat().map(a => a[0])), m = [0, 0, 0]; for (const i of s) for (let k = 0; k < 3; k++) m[k] += v[i][k] / s.size; return m; };
