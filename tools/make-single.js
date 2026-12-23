// Packs the site into one double-clickable page: node tools/make-single.js
import { readFileSync, writeFileSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), out = path.join(root, '..', 'Verona House.html');
const text = f => readFileSync(path.join(root, f), 'utf8'), b64 = f => readFileSync(path.join(root, f)).toString('base64');
const swap = (s, a, b) => { if (!s.includes(a)) throw new Error('not found: ' + a); return s.replaceAll(a, () => b); };

// Relative imports do not work on file://, so each module becomes a data: URL in the import map.
const mods = ['shaders', 'house', 'juliet', 'figure', 'main'], imports = {};
for (const m of mods) {
  let s = text(m + '.js').replace(/(from\s*)'\.\/(\w+)\.js'/g, "$1'verona/$2'");
  if (m === 'main') s = swap(s, 'fetch(f)', 'fetch(window.__files[f] || f)'), s = swap(s, "loadAsync('eye.png')", "loadAsync(window.__files['eye.png'])");
  imports['verona/' + m] = 'data:text/javascript;charset=utf-8;base64,' + Buffer.from(s).toString('base64');
}
const files = {};
for (const f of ['lamps.png', 'sky.png', 'dir.png', 'eye.png']) files[f] = 'data:image/png;base64,' + b64(f);
for (const f of ['juliet-mesh.json', 'juliet-light.json']) files[f] = 'data:application/json;base64,' + b64(f);

let html = text('index.html');
html = swap(html, '{"imports":{', '{"imports":{' + JSON.stringify(imports).slice(1, -1) + ',');
html = swap(html, '<script type="module" src="main.js"></script>', `<script>window.__files=${JSON.stringify(files)}</script>\n<script type="module">import 'verona/main';</script>`);
writeFileSync(out, html);
console.log(out, (html.length / 1e6).toFixed(1) + ' MB');
