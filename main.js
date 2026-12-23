import * as THREE from 'three';
import { build, MATS, ROOMS, ROUTE, roomAt } from './house.js';
import * as S from './shaders.js';
import { Juliet } from './juliet.js';
import { makeFigure } from './figure.js';

const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, small = Math.min(screen.width, screen.height) < 600;
const frame = () => new Promise(r => { let d = 0; const f = () => d++ || r(); requestAnimationFrame(f); setTimeout(f, 60); });

// What each stop says. hot: [x, y, z, heading, text]
const INFO = [
  { id: 'arrival', name: 'Verona House', text: 'Two storeys of travertine and walnut around one long pool.', hot: [[9, .1, 6.4, 'Pool', 'Nine metres long, lit from the house side. The coping sits level with the terrace.'], [-2, 5.4, 3.1, 'Timber fins', 'Walnut fins screen the upper floor from the path and let light through at an angle.']] },
  { id: 'reception', name: 'Reception', text: 'JULIET, the AI receptionist, can show you round or change the light.', hot: [[-1.3, .7, -5.5, 'The desk', 'A single run of viola marble wrapped around fluted walnut, with a line of light at the floor.'], [-3.2, 1.9, -6.6, 'Clay vessel', 'Hand-thrown, waist high, with dried branches.']] },
  { id: 'kitchen', name: 'Kitchen and bar', text: 'Smoked oak, black marble and three bays of backlit onyx.', hot: [[12.7, 1.9, -7.1, 'Onyx bays', 'Stone panels lit from behind, so the shelves glow and need no lamps of their own.'], [9.0, .6, -6.1, 'Fluted island', 'Walnut battens in front, a black marble worktop above, and three leather stools at the bar end.']] },
  { id: 'living', name: 'Living room', text: 'A travertine chimney breast under a slot of open sky.', hot: [[8.5, .7, -17.4, 'Hearth', 'A three-metre linear fire set between two blocks of black marble.'], [10.0, .75, -14.2, 'Low sofa', 'Modular bouclé, kept low so the fire stays in view from the door.']] },
  { id: 'games', name: 'Games room', text: 'A stone table under painted beams.', hot: [[-.2, .95, -14.1, 'Pool table', 'Viola marble body, burnt-orange cloth, and one bar of light above.'], [-3.6, 1.5, -15.0, 'Display cabinets', 'Five lit walnut bays for stone samples and framed prints.']] },
  { id: 'bedroom', name: 'Bedroom', text: 'A padded wall, two small lamps and the garden behind the curtains.', hot: [[-12.8, 2.2, -13.8, 'Folded study', 'A large print of draped cloth, lit by one narrow beam.'], [-10.4, 1.6, -9.6, 'Open wardrobe', 'Smoked oak with a strip of light along the top rail.']] },
  { id: 'bath', name: 'Bath', text: 'Three framed slabs of stone, a stone tub and a rain shower.', hot: [[-12.7, 1.6, -3.85, 'Framed slabs', 'Viola, black marble and travertine, hung like pictures and washed from above.'], [-10.1, .6, -4.5, 'Stone tub', 'Freestanding, with a floor-mounted brass filler.']] },
];
const LIGHT = {
  day:   { w: [0, 0, 1], L: 2.7, S: [1.0, 1.05, 1.14], N: [3.6, 3.1, 2.45], E: .72, x: .66, xi: 1.10 },
  dusk:  { w: [0, 1, 0], L: 4.4, S: [.21, .255, .42], N: [.09, .045, .02], E: 1, x: 1, xi: 1 },
  night: { w: [1, 0, 0], L: 3.7, S: [.022, .031, .058], N: [0, 0, 0], E: .95, x: 1.08, xi: 1.04 },
};

let gl, scene, cam, house;
const U = {                                         // shared uniforms
  tL: { value: null }, tA: { value: null }, tN: { value: null }, tP: { value: null }, kL: { value: new THREE.Vector3() }, kS: { value: new THREE.Vector3() }, kN: { value: new THREE.Vector3() }, kF: { value: new THREE.Vector3() },
  kE: { value: 1 }, uCap: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uT: { value: 0 }, uW: { value: new THREE.Vector3(0, 1, 0) },
};
const cubes = {}, panes = [];
let jul, fig, lightNow = 'dusk', lightMix = null, dirty = [];

const T0 = performance.now(), marks = []; const lap = n => marks.push(n + ' ' + Math.round(performance.now() - T0)); window.__marks = marks;
async function main() {
  const bar = $('bar'), say = $('loadtext');
  const progress = (p, t) => { bar.style.transform = `scaleX(${p})`; if (t) say.textContent = t; };
  try { gl = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance', stencil: false }); }
  catch (e) { say.textContent = 'This browser has 3D graphics turned off, so the house can’t be drawn. JULIET can still answer questions.'; bar.parentNode.hidden = true; $('load').classList.add('stuck'); startJuliet(); return; }
  gl.autoClear = false; gl.outputColorSpace = THREE.LinearSRGBColorSpace;
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(46, 1, .08, 220); cam.layers.enable(1); cam.layers.enable(2); cam.layers.enable(3); cam.layers.enable(4);

  // light atlases, with real byte progress
  const got = {};
  const pull = async f => {
    const r = await fetch(f); if (!r.ok) throw new Error(f + ' ' + r.status);
    const rd = r.body.getReader(), parts = []; got[f] = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got[f] += value.length; const a = Object.values(got).reduce((x, y) => x + y, 0); progress(Math.min(.6, a / 14.6e6 * .6), `Bringing in the light, ${(a / 1e6).toFixed(1)} MB`); }
    const im = await createImageBitmap(new Blob(parts, { type: 'image/png' }), { imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    const t = new THREE.Texture(im); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t;
  };
  const json = async f => { const r = await fetch(f); if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); };
  let who; [U.tL.value, U.tA.value, U.tN.value, ...who] = await Promise.all([pull('lamps.png'), pull('sky.png'), pull('dir.png'), json('juliet-mesh.json'), json('juliet-light.json'), new THREE.TextureLoader().loadAsync('eye.png')]);
  lap('light'); progress(.64, 'Cutting the stone'); await frame();
  house = build(); lap('build');
  const tex = makeTextures(); lap('textures'); progress(.74, 'Setting the rooms'); await frame();
  buildSolids(tex); buildExtras(tex); lap('solids'); await frame();
  buildLeaves(); lap('leaves'); progress(.84, 'Lighting JULIET'); await frame();
  fig = makeFigure(...who, U, envUniforms('reception')); jul = fig.group; jul.traverse(o => o.layers.set(4)); scene.add(jul); lap('juliet');
  setLightNow('dusk'); resize(); addEventListener('resize', resize);
  const rooms = Object.keys(ROOMS); for (let i = 0; i < rooms.length; i++) { capture(rooms[i]); progress(.86 + .13 * (i + 1) / rooms.length, 'Polishing the floors'); await frame(); }
  lap('rooms'); progress(1, 'Ready');
  buildRoute(); wire(); startJuliet();
  const h = location.hash.slice(1), i = INFO.findIndex(r => r.id === h); if (i > 0) jump(i); else jump(0);
  render(); lap('first frame'); $('load').classList.add('done'); setTimeout(() => $('load').remove(), 1400);
  requestAnimationFrame(loop);
}

// ---------- materials ----------
function makeTextures() {
  const out = [], q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: S.QUAD, fragmentShader: S.LAB, uniforms: { T: { value: 0 } }, depthTest: false }));
  q.frustumCulled = false; const sc = new THREE.Scene(); sc.add(q); const c = new THREE.Camera(), an = Math.min(8, gl.capabilities.getMaxAnisotropy());
  for (let i = 0; i < 16; i++) {
    const n = (i === 1 ? 2048 : i === 11 ? 512 : 1024) >> (small ? 1 : 0);
    const rt = new THREE.WebGLRenderTarget(n, n, { type: THREE.HalfFloatType, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, anisotropy: an });
    q.material.uniforms.T.value = i; gl.setRenderTarget(rt); gl.render(sc, c); out.push(rt.texture);
  }
  gl.setRenderTarget(null); q.geometry.dispose(); q.material.dispose(); return out;
}
const V = a => new THREE.Vector3(...a);
function envUniforms(room) {
  const r = ROOMS[room]; cubes[room] ||= { rt: new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), users: [] };
  const u = { tE: { value: cubes[room].rt.texture }, bMin: { value: V(r.b.slice(0, 3)) }, bMax: { value: V(r.b.slice(3)) }, bC: { value: V(r.c) }, uBox: { value: room === 'out' ? 0 : 1 } };
  cubes[room].users.push(u.tE); return u;
}
function buildSolids(tex) {
  const groups = {}; for (const p of house.patches) (groups[p.room + '|' + p.mat] ||= []).push(p);
  const W = U.tL.value.image.width, HH = U.tL.value.image.height;
  for (const k in groups) {
    const [room, mat] = k.split('|'), m = MATS[mat], list = groups[k]; let nv = 0, ni = 0;
    for (const p of list) { nv += p.nu * p.nv; ni += (p.nu - 1) * (p.nv - 1) * 6; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), T = new Float32Array(nv * 2), L = new Float32Array(nv * 2), E = new Float32Array(nv * 4), I = new Uint32Array(ni), s = m.s ? 1 / m.s : 1; let v = 0, q = 0;
    for (const p of list) {
      P.set(p.p, v * 3); N.set(p.n, v * 3); const flat = p.nu === 2 && p.nv === 2, ln = (a, b) => Math.hypot(p.p[a * 3] - p.p[b * 3], p.p[a * 3 + 1] - p.p[b * 3 + 1], p.p[a * 3 + 2] - p.p[b * 3 + 2]), ew = flat ? ln(0, 1) : 0, eh = flat ? ln(0, 2) : 0;
      for (let j = 0; j < p.nv; j++) for (let i = 0; i < p.nu; i++) {
        const a = j * p.nu + i, b = v + a; E.set(flat ? [i * ew, j * eh, ew, eh] : [i, j, 9e3, 9e3], b * 4); if (!flat) { E[b * 4] += 1e3; E[b * 4 + 1] += 1e3; } T[b * 2] = p.uv[a * 2] * s; T[b * 2 + 1] = p.uv[a * 2 + 1] * s;
        L[b * 2] = (p.x + .5 + i / (p.nu - 1) * (p.w - 1)) / W; L[b * 2 + 1] = (p.y + .5 + j / (p.nv - 1) * (p.h - 1)) / HH;
        if (i < p.nu - 1 && j < p.nv - 1) { I[q++] = b; I[q++] = b + 1; I[q++] = b + p.nu + 1; I[q++] = b; I[q++] = b + p.nu + 1; I[q++] = b + p.nu; }
      }
      v += p.nu * p.nv;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(T, 2)); g.setAttribute('uv1', new THREE.BufferAttribute(L, 2)); g.setAttribute('aE', new THREE.BufferAttribute(E, 4)); g.setIndex(new THREE.BufferAttribute(I, 1));
    const d = {}; if (m.tex >= 0) d.TEX = 1; if (m.planar) d.PLANAR = 1; if (m.e) d.EMIS = 1;
    const mt = new THREE.ShaderMaterial({ vertexShader: S.SOLID_V, fragmentShader: S.SOLID_F, defines: d, uniforms: { ...U, tD: { value: tex[Math.max(0, m.tex)] }, uA: { value: V(m.a) }, uEm: { value: V((m.e || [0, 0, 0]).map(x => x * (m.v || 1))) }, uR: { value: m.r }, uF: { value: m.f }, uM: { value: m.m || 0 }, uTr: { value: m.t || 0 }, uH: { value: (m.h || 0) * (m.s ? 1 : 0) }, uB: { value: m.tex === 0 || m.planar || mat === 'grass' ? 0 : mat === 'metal' ? .0015 : .0035 }, ...envUniforms(room) } });
    const o = new THREE.Mesh(g, mt); if (m.planar || mat === 'grass') o.layers.set(1); o.matrixAutoUpdate = false; scene.add(o);
  }
}
function buildExtras(tex) {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ vertexShader: S.SKY_V, fragmentShader: S.SKY_F, uniforms: U, side: THREE.BackSide, depthWrite: false })); sky.frustumCulled = false; sky.renderOrder = 5; sky.material.depthFunc = THREE.LessEqualDepth; scene.add(sky);
  for (const [x0, y0, z0, x1, y1, z1] of house.glass) {
    const ax = x0 === x1 ? 0 : y0 === y1 ? 1 : 2, n = [0, 0, 0]; n[ax] = 1;
    const c = ax === 0 ? [x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0] : ax === 1 ? [x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1] : [x0, y0, z0, x1, y0, z0, x1, y1, z0, x0, y1, z0];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([...n, ...n, ...n, ...n], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const mid = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], ra = roomAt(mid[0] + n[0] * .3, mid[1] + n[1] * .3, mid[2] + n[2] * .3), rb = roomAt(mid[0] - n[0] * .3, mid[1] - n[1] * .3, mid[2] - n[2] * .3);
    const mt = new THREE.ShaderMaterial({ vertexShader: S.GLASS_V, fragmentShader: S.GLASS_F, uniforms: { uG: { value: 1 }, ...envUniforms('out') }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    const o = new THREE.Mesh(g, mt); o.layers.set(2); o.renderOrder = 10; scene.add(o); panes.push({ o, ax, mid, a: envUniforms(ra), b: envUniforms(rb) });
  }
  const [a, b, c, d] = house.pool, wg = new THREE.PlaneGeometry(c - a, d - b); wg.rotateX(-Math.PI / 2); wg.translate((a + c) / 2, -.05, (b + d) / 2);
  const water = new THREE.Mesh(wg, new THREE.ShaderMaterial({ vertexShader: S.GLASS_V, fragmentShader: S.WATER_F, uniforms: { ...U, tD: { value: tex[11] }, uB: { value: new THREE.Vector4(a, b, c, d) } } })); water.layers.set(1); scene.add(water);
  const fire = new THREE.Mesh(new THREE.PlaneGeometry(2.8, .36), new THREE.ShaderMaterial({ vertexShader: `varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }`, fragmentShader: S.FIRE_F, uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); fire.position.set(8.5, .63, -17.64); fire.renderOrder = 8; scene.add(fire);
  for (const s of house.signs) {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 204; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.font = '300 132px Jost, "Century Gothic", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; try { g.letterSpacing = '58px'; } catch {} g.fillText(s.text, 512 + 29, 108);
    const t = new THREE.CanvasTexture(cv); t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace;
    const o = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h), new THREE.ShaderMaterial({ vertexShader: `varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }`, fragmentShader: `precision highp float; varying vec2 v; uniform sampler2D t; uniform float kE; void main(){ float a=texture2D(t,v).a; gl_FragColor=vec4(vec3(2.1,1.55,1.0)*(.35+.65*kE)*a,a); }`, uniforms: { ...U, t: { value: t } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); o.position.set(...s.p); o.renderOrder = 7; scene.add(o);
  }
}
function buildLeaves() {
  let sd = 11; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, k = small ? .5 : 1, items = [];
  for (const l of house.leaves) for (let i = 0; i < l.n * k; i++) { const f = rnd() * 6.283, y = rnd() * 2 - 1, r = l.r * Math.cbrt(rnd()), h = Math.sqrt(1 - y * y); items.push([l.p[0] + Math.cos(f) * h * r, l.p[1] + y * r * .8, l.p[2] + Math.sin(f) * h * r, l.s * (.7 + .6 * rnd()), l.c, l.w, 0]); }
  for (const [x0, y0, z0, x1, y1, z1] of house.hedges) { const X = x1 - x0, Y = y1 - y0, Z = z1 - z0, fa = [X * Z, X * Y, Z * Y, Z * Y], tot = fa.reduce((a, b) => a + b); for (let i = 0; i < tot * 120 * k; i++) { let q = rnd() * tot, u = rnd(), v = rnd(), p; if ((q -= fa[0]) < 0) p = [x0 + u * X, y1, z0 + v * Z]; else if ((q -= fa[1]) < 0) p = [x0 + u * X, y0 + v * Y, z1]; else p = [(q -= fa[2]) < 0 ? x0 : x1, y0 + v * Y, z0 + u * Z]; items.push([...p.map(c => c + (rnd() - .5) * .06), .062 * (.7 + .6 * rnd()), [.055, .082, .032], 0, 0]); } }
  const lawn = (x0, z0, x1, z1, n) => { for (let i = 0; i < n * k; i++) items.push([x0 + rnd() * (x1 - x0), -.03, z0 + rnd() * (z1 - z0), .05 + .05 * rnd(), [.14, .18, .064], 0, 1]); };
  lawn(4.4, 9.05, 15.2, 16.8, 15000); lawn(1.32, 8.7, 4.4, 14, 3500); lawn(-6, 4.05, -1.32, 10, 4500);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, .27, .45, .05, 0, 1, -.06, -.27, .45, .05], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const mesh = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ vertexShader: S.LEAF_V, fragmentShader: S.LEAF_F, uniforms: U, side: THREE.DoubleSide }), items.length), C = new Float32Array(items.length * 3), I = new Float32Array(items.length * 3), o = new THREE.Object3D(), spots = house.lights.filter(l => l.k === 0);
  items.forEach(([x, y, z, s, c, inside, blade], i) => {
    o.position.set(x, y, z); o.rotation.set(blade ? (rnd() - .5) * .7 : rnd() * 6, rnd() * 6.28, blade ? (rnd() - .5) * .7 : rnd() * 6); blade ? o.scale.set(s * .32, s, s * .3) : o.scale.setScalar(s); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
    const j = .7 + .6 * rnd(); C.set([c[0] * j * (.9 + .3 * rnd()), c[1] * j, c[2] * j], i * 3); let L = inside ? .05 : .004;
    for (const l of spots) { const dx = l.p[0] - x, dy = l.p[1] - y, dz = l.p[2] - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > l.range * l.range || (z < 0 && z > -18 && x > -13 && x < 13) !== (l.p[2] < 0 && l.p[2] > -18 && l.p[0] > -13 && l.p[0] < 13)) continue; const d = Math.sqrt(d2), t = clamp((-(dx * l.d[0] + dy * l.d[1] + dz * l.d[2]) / d - l.co) / (l.ci - l.co), 0, 1), w = 1 - (d / l.range) ** 4; L += l.c[1] * t * t * w * w / Math.max(d2, .15) * .16; }
    I.set([L, inside ? .07 : blade ? .7 : .8, inside ? .01 : blade ? .45 : .7], i * 3);
  });
  g.setAttribute('aC', new THREE.InstancedBufferAttribute(C, 3)); g.setAttribute('aI', new THREE.InstancedBufferAttribute(I, 3)); mesh.frustumCulled = false; mesh.layers.enable(3); mesh.layers.disable(0); scene.add(mesh);
}

// ---------- light scenes and room reflections ----------
function applyLight(a, b = a, t = 1) {
  const m = k => mix(a[k], b[k], t), m3 = (k, v) => v.set(...a[k].map((x, i) => mix(x, b[k][i], t)));
  const L = m('L'); U.kL.value.set(L, L, L); m3('S', U.kS.value); m3('N', U.kN.value); m3('w', U.uW.value); U.kE.value = m('E'); applyLight.f = m('L'); applyLight.x = m('x'); applyLight.xi = m('xi');
}
function setLightNow(n) { lightNow = n; applyLight(LIGHT[n]); mark(); }
function mark() { document.querySelectorAll('#light button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === lightNow)); }
function setLight(n) { if (!LIGHT[n] || n === lightNow) return; lightMix = { a: LIGHT[lightNow], b: LIGHT[n], t: 0 }; lightNow = n; mark(); }
const capCam = {};
function capture(room) {
  const c = capCam[room] ||= new THREE.CubeCamera(.1, 120, cubes[room].rt); c.position.set(...ROOMS[room].c); c.children.forEach(k => { k.layers.enable(0); k.layers.enable(1); k.layers.enable(3); });
  const black = capture.b ||= new THREE.WebGLCubeRenderTarget(1).texture, us = cubes[room].users; us.forEach(u => u.value = black); const tp = U.tP.value; U.tP.value = null; U.uCap.value = 1; if (jul) jul.visible = false; gl.autoClear = true;
  c.update(gl, scene); gl.autoClear = false; U.uCap.value = 0; if (jul) jul.visible = true; U.tP.value = tp; us.forEach(u => u.value = cubes[room].rt.texture);
}

// ---------- frame buffers ----------
let rt, mir, chain = [], scale = Math.min(devicePixelRatio || 1, 1.5), W = 1, H = 1; const mcam = new THREE.PerspectiveCamera(), fsq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), fsc = new THREE.Scene(), fcam = new THREE.Camera(); fsq.frustumCulled = false; fsc.add(fsq);
const px = () => new THREE.Vector2(), fmat = (f, u) => new THREE.ShaderMaterial({ vertexShader: S.QUAD, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false });
const mDown = fmat(S.DOWN_F, { t: { value: null }, px: { value: px() }, th: { value: 0 } }), mUp = fmat(S.UP_F, { t: { value: null }, b: { value: null }, px: { value: px() }, k: { value: 1 } }), mFin = fmat(S.FINAL_F, { t: { value: null }, b: { value: null }, uX: { value: 1 }, uT: U.uT, uRes: U.uRes, uK: { value: 1 } });
const pass = (m, to) => { fsq.material = m; gl.setRenderTarget(to); gl.render(fsc, fcam); };
function resize() {
  const w = Math.max(2, innerWidth), h = Math.max(2, innerHeight); W = Math.round(w * scale); H = Math.round(h * scale); gl.setPixelRatio(1); gl.setSize(W, H, false);
  rt?.dispose(); mir?.dispose(); chain.forEach(c => { c.a.dispose(); c.b.dispose(); }); const hf = { type: THREE.HalfFloatType };
  rt = new THREE.WebGLRenderTarget(W, H, { ...hf, samples: small ? 2 : 4 }); mir = new THREE.WebGLRenderTarget(W >> 1, H >> 1, { ...hf, samples: 0, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); U.tP.value = mir.texture; U.uRes.value.set(W, H);
  chain = []; let a = W >> 1, b = H >> 1; for (let i = 0; i < 6 && b > 6; i++, a >>= 1, b >>= 1) chain.push({ w: a, h: b, a: new THREE.WebGLRenderTarget(a, b, { ...hf, depthBuffer: false }), b: new THREE.WebGLRenderTarget(a, b, { ...hf, depthBuffer: false }) });
  cam.aspect = w / h;
}

// ---------- the route ----------
let posC, tarC, table = [], total = 1, stopU = [], u = 0, uGoal = 0, move = null, cur = 0, drag = { x: 0, y: 0, tx: 0, ty: 0 }, mouse = { x: 0, y: 0, tx: 0, ty: 0 }, heading = 1, near = 0, nearGoal = 0, side = 0, idle = 0, scrubbing = false;
function buildRoute() {
  posC = new THREE.CatmullRomCurve3(ROUTE.map(k => V(k.p))); tarC = new THREE.CatmullRomCurve3(ROUTE.map(k => V(k.t))); const n = 1400, dir = s => tarC.getPoint(s).sub(posC.getPoint(s)).normalize(); let c = 0, p = posC.getPoint(0), d = dir(0); table = [[0, 0]];
  for (let i = 1; i <= n; i++) { const s = i / n, q = posC.getPoint(s), e = dir(s); c += q.distanceTo(p) + 1.9 * d.angleTo(e); table.push([c, s]); p = q; d = e; } total = c;
  ROUTE.forEach((k, i) => { if (k.stop !== undefined) stopU[k.stop] = table.reduce((b, t) => Math.abs(t[1] - i / (ROUTE.length - 1)) < Math.abs(b[1] - i / (ROUTE.length - 1)) ? t : b)[0]; });
}
function sAt(c) { let a = 0, b = table.length - 1; while (b - a > 1) { const m = (a + b) >> 1; table[m][0] <= c ? a = m : b = m; } const [c0, s0] = table[a], [c1, s1] = table[b]; return mix(s0, s1, clamp((c - c0) / (c1 - c0 || 1), 0, 1)); }
const last = () => stopU.length - 1;
function jump(i) { u = uGoal = stopU[i]; move = null; scrubbing = false; arrive(i); }
function go(i) {                                    // 0..6, picks the shorter way round the loop
  i = clamp(i, 0, 6); drag.tx = drag.ty = 0; if (i !== 1) closeNear(); let to = stopU[i];
  if (i === 1 && Math.abs(stopU[last()] - u) < Math.abs(stopU[1] - u)) to = stopU[last()];
  else if (i && u >= stopU[1] - .01) { const loopLen = stopU[last()] - stopU[1], f = to - u; if (Math.abs(f) > loopLen / 2) { u += f > 0 ? loopLen : -loopLen; } }
  if (i === 0 && u > stopU[1] + loopHalf()) u -= stopU[last()] - stopU[1];
  const dist = Math.abs(to - u); if (dist < .02) { arrive(i); return; }
  if (calm) { fade(() => jump(i)); return; }
  scrubbing = false; move = { a: u, b: to, t: 0, d: clamp(1.3 + dist * .17, 2.2, 9.5), i }; leave(i);
}
const loopHalf = () => (stopU[last()] - stopU[1]) / 2;
function step(d) { const i = move ? move.i : cur; let n = i + d; if (n > 6) n = 1; if (i === 1 && d < 0) n = 0; go(n); }
function fade(fn) { $('view').style.opacity = 0; setTimeout(() => { fn(); $('view').style.opacity = 1; }, 220); }
function leave(i) { document.body.classList.add('moving'); $('card').hidden = true; setRoom(i); }
function arrive(i) { if (i === 7) { i = 1; u = uGoal = stopU[1]; } cur = i; move = null; document.body.classList.remove('moving'); setRoom(i); placeHots(i); try { history.replaceState(null, '', i ? '#' + INFO[i].id : '#arrival'); } catch {} if (i === 1) juliet?.greet(); }
function setRoom(i) { if (setRoom.i === i) return; setRoom.i = i; const t = $('room'); t.classList.add('swap'); setTimeout(() => { $('name').textContent = INFO[i].name; $('text').textContent = INFO[i].text; t.classList.remove('swap'); }, calm ? 0 : 260); document.querySelectorAll('#plan [data-r]').forEach(e => e.setAttribute('aria-current', +e.dataset.r === i ? 'true' : 'false')); }
function closeNear() { nearGoal = 0; }

const vP = new THREE.Vector3(), vT = new THREE.Vector3(), vQ = new THREE.Vector3(), qE = new THREE.Euler(0, 0, 0, 'YXZ'); let expo = 1;
function update(dt) {
  if (move) { move.t = Math.min(1, move.t + dt / move.d); const t = move.t, e = t < .5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2, e2 = t * t * (3 - 2 * t); u = uGoal = mix(move.a, move.b, mix(e, e2, .6)); if (move.t >= 1) arrive(move.b === stopU[last()] ? 7 : move.i); }
  else if (scrubbing) {
    u = mix(u, uGoal, 1 - Math.exp(-dt * 6)); idle += dt; const loopLen = stopU[last()] - stopU[1]; if (u > stopU[last()] - .005 && uGoal >= stopU[last()]) { u -= loopLen; uGoal -= loopLen; }
    let b = 0; stopU.forEach((s, i) => { if (Math.abs(s - u) < Math.abs(stopU[b] - u)) b = i; }); setRoom(b === 7 ? 1 : b);
    if (idle > .22 && Math.abs(u - uGoal) < .6) { if (Math.abs(stopU[b] - u) > .35) { const on = heading > 0 ? stopU.findIndex(s => s > u) : stopU.findLastIndex(s => s < u); if (on >= 0) b = on; } scrubbing = false; const d = Math.abs(stopU[b] - u); if (d < .03) arrive(b); else { move = { a: u, b: stopU[b], t: 0, d: clamp(1.1 + d * .2, 1.2, 5), i: b === 7 ? 1 : b }; } }
  }
  const s = sAt(u); posC.getPoint(s, vP); tarC.getPoint(s, vT); const k = s * (ROUTE.length - 1), i = Math.min(ROUTE.length - 2, k | 0); const inn = clamp((u - stopU[0]) / (stopU[1] - stopU[0]) * 1.5 - .4, 0, 1); expo = mix(ROUTE[i].ex, ROUTE[i + 1].ex, k - i) * mix(applyLight.x, applyLight.xi, inn);
  near = mix(near, nearGoal, 1 - Math.exp(-dt * 2.4)); if (near > .001) { vP.lerp(vQ.set(.10, 1.60, -5.18), near); vT.lerp(vQ.set(0, 1.475, -6.70), near); }
  for (const q of [drag, mouse]) { q.x = mix(q.x, q.tx, 1 - Math.exp(-dt * 7)); q.y = mix(q.y, q.ty, 1 - Math.exp(-dt * 7)); }
  cam.position.copy(vP); if (!calm) { cam.position.y += Math.sin(U.uT.value * .5) * .006; } cam.lookAt(vT); qE.setFromQuaternion(cam.quaternion); const mv = move ? .4 : 1; qE.y += (drag.x - mouse.x * .055) * mv; qE.x = clamp(qE.x + (drag.y - mouse.y * .03) * mv, -1, 1); cam.quaternion.setFromEuler(qE);
  // keep the composition on narrow screens, and slide it aside when the chat is open
  const open = document.body.classList.contains('chat') && innerWidth > 860 ? 1 : 0; side = mix(side, open, 1 - Math.exp(-dt * 4)); const hf = cur === 0 && !move ? 62 : 58; cam.fov = clamp(2 * Math.atan(Math.tan(hf / 2 * Math.PI / 180) / cam.aspect) * 57.2958, 44, 74);
  const phoneUp = document.body.classList.contains('chat') && innerWidth <= 860 ? .20 : 0; update.p = mix(update.p || 0, phoneUp, 1 - Math.exp(-dt * 5));
  cam.setViewOffset(innerWidth, innerHeight, side * 190, update.p * innerHeight, innerWidth, innerHeight); cam.updateMatrixWorld();
  // JULIET looks up, blinks and speaks; the fire flickers
  fig.update(dt, U.uT.value, cam, juliet ? juliet.level(U.uT.value) : 0, 2 * Math.tan(cam.fov / 2 * Math.PI / 180) / H * .9);
  const t = U.uT.value, fl = 1 + .10 * Math.sin(t * 7.1) * Math.sin(t * 3.3) + .07 * Math.sin(t * 13.7 + 1) + .05 * Math.sin(t * 23.); U.kF.value.set(2.3 * fl, .92 * fl, .24 * fl).multiplyScalar(applyLight.f);
}
function render() {
  // room reflections follow a change of light, a room per frame
  if (lightMix) { /* refreshed below while the light is moving */ }
  if (dirty.length) capture(dirty.shift());
  for (const p of panes) { const e = cam.position.getComponent(p.ax) > p.mid[p.ax] ? p.a : p.b, m = p.o.material.uniforms; for (const k in e) m[k].value = e[k].value; }
  mcam.fov = cam.fov; mcam.aspect = cam.aspect; mcam.near = .08; mcam.far = 220; mcam.position.copy(cam.position); mcam.position.y *= -1; qE.setFromQuaternion(cam.quaternion); mcam.rotation.set(-qE.x, qE.y, 0, 'YXZ'); mcam.setViewOffset(innerWidth, innerHeight, cam.view ? cam.view.offsetX : 0, cam.view ? -cam.view.offsetY : 0, innerWidth, innerHeight); mcam.updateMatrixWorld(); mcam.layers.set(0); if (cam.position.z > -1) mcam.layers.enable(3);
  const tp = U.tP.value; U.tP.value = null; gl.setRenderTarget(mir); gl.clear(); gl.render(scene, mcam); U.tP.value = tp;
  gl.setRenderTarget(rt); gl.clear(); gl.render(scene, cam);
  let src = rt.texture, sw = W, sh = H; chain.forEach((c, i) => { mDown.uniforms.t.value = src; mDown.uniforms.px.value.set(1 / sw, 1 / sh); mDown.uniforms.th.value = i ? 0 : .9; pass(mDown, c.a); src = c.a.texture; sw = c.w; sh = c.h; });
  let up = chain[chain.length - 1].a; for (let i = chain.length - 2; i >= 0; i--) { const c = chain[i]; mUp.uniforms.t.value = up.texture; mUp.uniforms.b.value = c.a.texture; mUp.uniforms.px.value.set(1 / up.width, 1 / up.height); mUp.uniforms.k.value = .95; pass(mUp, c.b); up = c.b; }
  mFin.uniforms.t.value = rt.texture; mFin.uniforms.b.value = up.texture; mFin.uniforms.uX.value = expo; pass(mFin, null);
}
let tPrev = 0, slow = 0, fast = 0;
function tick(dt) {
  U.uT.value += calm ? dt * .25 : dt;
  if (lightMix) { lightMix.t = Math.min(1, lightMix.t + dt / (calm ? .01 : 1.8)); const t = lightMix.t; applyLight(lightMix.a, lightMix.b, t * t * (3 - 2 * t)); const here = cur === 0 ? 'out' : INFO[cur].id; if (!dirty.length) dirty.push(here); if (t >= 1) { lightMix = null; dirty = [here, ...Object.keys(ROOMS).filter(r => r !== here)]; } }
  update(dt); render(); moveHots(); movePlan();
}
function loop(t) {
  const raw = (t - tPrev) / 1000; tPrev = t; tick(clamp(raw, 0, .05));
  // hold a steady frame rate on modest graphics chips by lowering the resolution a little at a time
  if (raw > .001 && raw < .4 && t > 3000 && !dirty.length) { slow = mix(slow, raw > .027 ? 1 : 0, .03); if (slow > .75 && scale > .6) { scale = Math.max(.6, scale * .86); slow = 0; resize(); } }
  requestAnimationFrame(loop);
}

// ---------- hotspots and floor plan ----------
let hots = [];
function placeHots(i) {
  $('hots').textContent = ''; hots = INFO[i].hot.map(([x, y, z, t, d], n) => { const b = document.createElement('button'); b.className = 'hot'; b.id = 'hot' + n; b.setAttribute('aria-label', t); b.append(document.createElement('i')); b.onclick = () => { const c = $('card'), on = !c.hidden && c.dataset.n === String(n); c.hidden = on; c.dataset.n = n; $('cardh').textContent = t; $('cardp').textContent = d; hotOpen = n; }; $('hots').append(b); return { b, p: new THREE.Vector3(x, y, z) }; });
}
let hotOpen = 0;
function moveHots() {
  const w = innerWidth, h = innerHeight; hots.forEach((q, n) => { vQ.copy(q.p).project(cam); const x = (vQ.x * .5 + .5) * w, y = (-vQ.y * .5 + .5) * h, on = vQ.z < 1 && x > 20 && x < w - 20 && y > 90 && y < h - 150; q.b.style.transform = `translate(${x - 22}px,${y - 22}px)`; q.b.style.visibility = on ? '' : 'hidden'; if (n === hotOpen && !$('card').hidden) { const c = $('card'); c.style.transform = `translate(${clamp(x + 26, 16, w - 276)}px,${clamp(y - 20, 80, h - 200)}px)`; if (!on) c.hidden = true; } });
}
function movePlan() { const x = clamp((vP.x + 13) / 26 * 156, -2, 178), y = clamp((vP.z + 18) / 18 * 108, 0, 128), d = $('dot'); qE.setFromQuaternion(cam.quaternion); d.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(-qE.y * 57.3).toFixed(1)})`); }

// ---------- input ----------
let juliet;
function wire() {
  const v = $('view'); let d = null;
  v.addEventListener('pointerdown', e => { d = { x: e.clientX, y: e.clientY, a: drag.tx, b: drag.ty, m: 0, touch: e.pointerType === 'touch' }; v.setPointerCapture(e.pointerId); });
  v.addEventListener('pointermove', e => { mouse.tx = calm ? 0 : e.clientX / innerWidth * 2 - 1; mouse.ty = calm ? 0 : e.clientY / innerHeight * 2 - 1; if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; d.m = Math.max(d.m, Math.hypot(dx, dy)); if (d.touch) { mouse.tx = mouse.ty = 0; } drag.tx = clamp(d.a + dx * .0032, -1.25, 1.25); drag.ty = clamp(d.b + dy * .0026, -.45, .45); });
  const up = e => { if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (d.touch && Math.abs(dy) > 70 && Math.abs(dy) > Math.abs(dx) * 1.6) { drag.tx = drag.ty = 0; step(dy < 0 ? 1 : -1); } d = null; }; v.addEventListener('pointerup', up); v.addEventListener('pointercancel', () => d = null);
  addEventListener('wheel', e => { if (e.target.closest?.('#chat')) return; e.preventDefault(); if (calm) { if (!wire.w) { wire.w = 1; setTimeout(() => wire.w = 0, 700); step(Math.sign(e.deltaY)); } return; } const px = e.deltaY * (e.deltaMode === 1 ? 32 : 1); if (Math.abs(px) < 1) return; if (move) { uGoal = u; move = null; } if (!scrubbing) { scrubbing = true; uGoal = u; document.body.classList.add('moving'); $('card').hidden = true; } drag.tx = drag.ty = 0; closeNear(); idle = 0; heading = Math.sign(px); uGoal = clamp(uGoal + clamp(px, -160, 160) * .0115, 0, total); if (u <= stopU[1] + .01 && uGoal < 0) uGoal = 0; }, { passive: false });
  addEventListener('keydown', e => { if (e.target.closest?.('input,textarea')) return; if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.key)) { e.preventDefault(); step(1); } else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); step(-1); } else if (e.key === 'Escape') { $('card').hidden = true; } });
  $('next').onclick = () => step(1); $('prev').onclick = () => step(-1);
  document.querySelectorAll('#light button').forEach(b => b.onclick = () => setLight(b.dataset.l));
  document.querySelectorAll('#plan [data-r]').forEach(g => { g.onclick = () => go(+g.dataset.r); g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(+g.dataset.r); } }; });
  addEventListener('hashchange', () => { const i = INFO.findIndex(r => r.id === location.hash.slice(1)); if (i >= 0 && i !== cur && !move) go(i); });
}
function startJuliet() {
  juliet = new Juliet({ rooms: INFO, where: () => INFO[move ? move.i : cur].name, light: () => lightNow, go: id => { const i = INFO.findIndex(r => r.id === id); if (i < 0 || !table.length) return false; go(i); return true; }, setLight: n => { if (!LIGHT[n]) return false; setLight(n); return true; }, near: on => { nearGoal = on && cur === 1 && !move ? 1 : 0; } });
}
// for checking stills without the animation loop
window.__still = (i, light) => { if (light) { lightMix = null; setLightNow(light); Object.keys(ROOMS).forEach(capture); } if (i !== undefined) jump(i); for (let k = 0; k < 3; k++) tick(.05); return INFO[cur].name; };
window.__at = c => { move = null; scrubbing = false; u = uGoal = c; tick(.016); return [u, total, stopU]; };
window.__look = (p, t, fov = 30) => { cam.clearViewOffset(); cam.position.set(...p); cam.lookAt(...t); cam.fov = fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); for (let i = 0; i < 40; i++) fig.update(.05, U.uT.value += .05, cam, 0, 2 * Math.tan(fov / 2 * Math.PI / 180) / H * .9); render(); };
window.__size = k => { scale = k; resize(); };
window.__dbg = () => ({ calls: gl.info.render, scale, W, H, slow });

main().catch(e => { console.error(e); $('loadtext').textContent = 'The house couldn’t load (' + e.message + '). Reload the page to try again.'; });
