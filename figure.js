// JULIET as a person: skin, eyes, hair, brows, lashes and clothes, lit by light baked inside the reception.
// Base head and body: MakeHuman (CC0). Hair, clothes and shading are made for this house.
import * as THREE from 'three';
import { ENV } from './shaders.js';
import { JPOS } from './house.js';

const N3 = `float h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float f3(vec3 p){ return n3(p)*.5+n3(p*2.1+7.)*.27+n3(p*4.3+3.)*.15+n3(p*8.7)*.08; }`;

// Shared movement: breathing, a turn of the head, and four facial shapes.
const POSE = `uniform float uT; uniform vec4 uM; uniform vec3 uH;
void turn(inout vec3 p,inout vec3 n,float y){ float k=smoothstep(1.405,1.525,y); vec3 pv=vec3(0,1.47,.02); vec3 a=uH*k; vec3 q=p-pv;
 float c=cos(a.x),s=sin(a.x); q.xz=mat2(c,-s,s,c)*q.xz; n.xz=mat2(c,-s,s,c)*n.xz; c=cos(a.y);s=sin(a.y); q.yz=mat2(c,s,-s,c)*q.yz; n.yz=mat2(c,s,-s,c)*n.yz; c=cos(a.z);s=sin(a.z); q.xy=mat2(c,s,-s,c)*q.xy; n.xy=mat2(c,s,-s,c)*n.xy; p=q+pv;
 float b=sin(uT*1.45)*.5+.5; float ch=smoothstep(1.12,1.30,y)*(1.-smoothstep(1.36,1.46,y)); p.z+=ch*b*.0035; p.y+=smoothstep(1.2,1.4,y)*b*.0018; p.x+=sin(uT*.43)*.0035*smoothstep(1.0,1.6,y); }`;
const LIT_V = `attribute vec4 aL,aK; varying vec3 P,N,O,I0,DL; varying vec2 I1;
void lightv(){ vec4 l=aL*aL*aL*2.5; I0=l.rgb; I1=vec2(l.a,aK.x*aK.x*aK.x*2.5); DL=aK.yzw*2.-1.; }`;
const LIT_F = `precision highp float; varying vec3 P,N,O,I0,DL; varying vec2 I1; uniform vec3 kL,kS,kN; uniform float uT,uCap; ${ENV} ${N3}
const vec3 SUN=vec3(-.5164,.5959,.6157);
float ggx(float nh,float a){ float d=(nh*a-nh)*nh+1.; return a/(3.1416*d*d); }
// irradiance re-aimed by the detailed normal
vec3 diffuse(vec3 n,vec3 g){ float r=min(length(DL),1.); vec3 d=DL/max(r,1e-3); float m=mix(1.,clamp(max(dot(n,d),0.)/max(dot(g,d),.16),0.,1.8),r*.85); return I0*kL*m+I1.x*kS+I1.y*kN*clamp(max(dot(n,SUN),0.)/max(dot(g,SUN),.16),0.,1.6); }
vec3 gloss(vec3 n,vec3 g,vec3 V,float rough,float f0){ float r=min(length(DL),1.); vec3 d=DL/max(r,1e-3),h=normalize(d+V); float nl=max(dot(n,d),0.),a=rough*rough,vh=max(dot(V,h),0.),nv=max(dot(n,V),.05); float F=f0+(1.-f0)*pow(1.-vh,5.); vec3 e=I0*kL/max(dot(g,d),.22); return min(e*nl*r*r*ggx(max(dot(n,h),0.),a*a)*F*.25*3.1416/mix(nl*nv,1.,.35),vec3(6.)); }
vec3 bump(vec3 n,float h,float k){ vec3 sx=dFdx(P),sy=dFdy(P); vec3 a=cross(sy,n),b=cross(n,sx); float d=dot(sx,a); return normalize(n-(a*dFdx(h)+b*dFdy(h))*sign(d)/max(abs(d),1e-9)*k); }`;
const VERT = (morph) => `${LIT_V} ${POSE} ${morph ? 'attribute vec3 m0,m1,m2,m3;' : ''}
void main(){ O=position; lightv(); vec3 p=position,n=normal; ${morph ? 'p+=(m0*uM.x+m1*uM.y+m2*uM.z+m3*uM.w)*.06;' : ''} turn(p,n,position.y); p+=vec3(${JPOS.map(x => x.toFixed(3)).join(',')}); P=p; N=n; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;

const SKIN = `${LIT_F} uniform vec4 uM;
void main(){ vec3 g=normalize(N),V=normalize(cameraPosition-P); vec3 q=vec3(O.x/.1067,O.y/.1067-8.183,O.z/.1067); float X=abs(q.x); float fr=smoothstep(.55,.9,q.z);
 float lo=f3(q*3.2),mi=f3(q*17.),fi=n3(q*95.),po=n3(q*210.);
 vec3 a=vec3(.405,.236,.162); a*=.90+.20*lo; a=mix(a,a*vec3(1.05,.93,.90),mi*.45);
 float red=0.; red+=.55*exp(-(pow((X-.44)/.22,2.)+pow((q.y-6.36)/.20,2.)))*fr; red+=.40*exp(-(q.x*q.x/.022+pow((q.y-6.50)/.085,2.)))*fr; red+=.30*smoothstep(.70,.84,X)*smoothstep(6.0,6.3,q.y); red+=.22*exp(-(q.x*q.x/.03+pow((q.y-5.93)/.10,2.)))*fr; a=mix(a,a*vec3(1.06,.74,.70),clamp(red,0.,.9));
 float lid=exp(-(pow((X-.285)/.17,2.)+pow((q.y-6.785)/.060,2.)))*fr; a=mix(a,a*vec3(.74,.60,.56),lid*.62); float un=exp(-(pow((X-.27)/.15,2.)+pow((q.y-6.585)/.045,2.)))*fr; a=mix(a,a*vec3(.90,.82,.86),un*.40);
 a*=1.-.035*smoothstep(.70,.84,n3(q*34.))*fr; a*=.985+.03*fi;
 // brows' soft base, scalp under the hair
 float t=clamp((X-.135)/.455,0.,1.),br=6.925+.070*sin(min(1.,t*1.28)*1.822)-.085*smoothstep(.62,1.,t); a=mix(a,vec3(.150,.082,.055),.30*smoothstep(.052*(1.-t*.55),.012,abs(q.y-br))*smoothstep(.10,.20,X)*smoothstep(.63,.52,X)*fr);
 // lips
 float xl=q.x/.232,yc=6.168+.012*xl*xl,bow=.076*(1.-pow(abs(xl),1.9))-.017*exp(-xl*xl*42.)+.006*exp(-pow((abs(xl)-.27)*7.,2.)),low=.104*(1.-pow(abs(xl),2.3)); float e=.010; float lip=smoothstep(yc+bow+e,yc+bow-e,q.y)*smoothstep(yc-low-e*1.4,yc-low+e*1.4,q.y)*smoothstep(1.02,.93,abs(xl))*fr;
 float crease=n3(vec3(q.x*70.,q.y*7.,1.)); vec3 lc=vec3(.430,.128,.112)*(.86+.24*crease); a=mix(a,lc,lip*.86);
 float ln=exp(-pow((q.y-yc+.004)/.0075,2.))*smoothstep(1.02,.86,abs(xl))*fr*(1.-smoothstep(.05,.5,uM.y)); a*=1.-.62*ln;
 float le=min(length(O-vec3(.0304,1.594,.1180)),length(O-vec3(-.0304,1.594,.1180))); a*=1.-.72*smoothstep(.0178,.0160,le)*smoothstep(1.25,1.35,q.z); vec3 n=bump(g,mi*.35+fi*.40+po*.25+crease*lip*.9,.00034);
 vec3 E=diffuse(n,g); float sh=clamp(dot(I0*kL,vec3(.33))*3.+dot(vec3(I1.x)*kS+vec3(I1.y)*kN,vec3(.33))*3.,0.,1.);
 vec3 c=a*E; float oil=.40+.35*exp(-(q.x*q.x/.05+pow((q.y-7.0)/.5,2.)))*fr; float ro=mix(.50-.10*oil-.05*(mi-.5),.30,lip); vec3 s=gloss(n,g,V,ro,.030)*.62+gloss(n,g,V,ro*.62,.030)*.38*oil; c+=s*(.42+lip*.9);
 float nv=max(dot(n,V),0.); float F=.028+.60*pow(1.-nv,5.); vec3 R=reflect(-V,n); c+=envAt(P,R,4.2)*F*(.55+.45*lip)*sh; c+=E*pow(1.-nv,3.)*vec3(.085,.055,.042);
 float cav=smoothstep(.02,.12,dot(I0,vec3(.33))+I1.x); c*=mix(.80,1.,cav); gl_FragColor=vec4(c,1.); }`;

const CLOTH = `${LIT_F} uniform vec3 uA; uniform float uK;
void main(){ vec3 g=normalize(N),V=normalize(cameraPosition-P); if(!gl_FrontFacing) g=-g; vec3 q=vec3(O.x/.1067,O.y/.1067-8.183,O.z/.1067); float X=abs(q.x);
 vec3 a=uA; float h=0.,ro=.85,f0=.04,fuzz=.22;
 if(uK<.5){ // wool: twill weave, soft creases, sleeve seam, front edge and pocket
  float tw=sin((O.x*.8+O.y+O.z*.35)*2600.)*.5+.5,nz=n3(O*900.); float far=smoothstep(.0016,.0005,length(fwidth(O))); a*=.90+.16*n3(O*160.)+(tw-.5)*.12*far+(nz-.5)*.16*far;
  float cr=n3(vec3(q.x*2.1+q.y*1.2,q.y*1.5,q.z*1.6)),arm=smoothstep(1.2,1.6,X); h=cr*.34+n3(vec3(q.x*5.,q.y*7.+X*4.,q.z*5.))*.10*arm;
  float seam=abs(X-(1.43+.085*(4.5-q.y)+.05*q.z)); float sm=smoothstep(.022,.004,seam)*smoothstep(3.2,3.5,q.y); h-=sm*.16; a*=1.-.35*sm; h+=tw*.006*far; }
 else if(uK>1.5){ ro=1.; f0=.0; fuzz=0.; }
 else { ro=.62; f0=.045; fuzz=.10; h=n3(vec3(q.x*3.4,q.y*1.1,q.z))*.30; a*=.92+.12*n3(O*60.); }
 vec3 n=bump(g,h,.0085); vec3 c=a*diffuse(n,g); float nv=max(dot(n,V),0.); c+=gloss(n,g,V,ro,f0)*.7; c+=diffuse(n,g)*mix(a,vec3(.5),.3)*pow(1.-nv,3.)*fuzz; c+=envAt(P,reflect(-V,n),ro*5.8)*(f0+.25*pow(1.-nv,5.))*clamp(dot(I0,vec3(1.))*5.,0.,1.)*(1.-ro*.7); gl_FragColor=vec4(c,1.); }`;

const EYE_V = `${LIT_V} ${POSE} uniform vec2 uG; uniform vec3 cL,cR; varying vec2 U; varying vec3 C;
void main(){ O=position; U=uv; lightv(); vec3 c=position.x>0.?cL:cR,p=position-c,n=normal; float a=cos(uG.x),b=sin(uG.x); p.xz=mat2(a,-b,b,a)*p.xz; n.xz=mat2(a,-b,b,a)*n.xz; a=cos(uG.y);b=sin(uG.y); p.yz=mat2(a,b,-b,a)*p.yz; n.yz=mat2(a,b,-b,a)*n.yz; C=p/.0128; p+=c; turn(p,n,1.594); p+=vec3(${JPOS.map(x => x.toFixed(3)).join(',')}); P=p; N=n; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const EYE_F = `${LIT_F} varying vec2 U; varying vec3 C; uniform sampler2D tI; uniform float uBl;
void main(){ vec3 n=normalize(N),V=normalize(cameraPosition-P); vec3 t=texture2D(tI,U).rgb; t*=t;
 float y=O.y-1.594,lidS=smoothstep(.0085,.0025,y)*.62+.38; vec3 E=diffuse(n,n); E*=lidS;
 float ir=smoothstep(.25,.6,(t.r-t.b)/(t.r+.02)); vec3 c=mix(t*vec3(.78,.70,.65),vec3(.30,.135,.050)*pow(clamp(dot(t,vec3(.8,1.6,.8))*4.2,0.,1.),.85)*.95,ir*step(length(C.xy),.62))*E; float nv=max(dot(n,V),0.); vec3 R=reflect(-V,n);
 vec3 k1=normalize(vec3(-1.55,2.5,-4.75)-P),k2=normalize(vec3(1.02,1.45,-5.86)-P); float s=smoothstep(.9962,.9985,dot(R,k1))*3.4*dot(kL,vec3(.075))+smoothstep(.9965,.9990,dot(R,k2))*2.0*dot(kL,vec3(.075)); float f=.028+.5*pow(1.-nv,5.);
 c+=envAt(P,R,1.2)*f*1.1*lidS; c+=s*vec3(1.,.93,.84)*step(.0,n.z); gl_FragColor=vec4(c,1.); }`;

// Ribbons that always face the viewer: hair, brows and lashes.
const HAIR_V = `${LIT_V} ${POSE} attribute vec3 aT; attribute vec4 aS; attribute vec3 aB; uniform float uPx,uFat; varying vec3 T; varying vec4 Q;
void main(){ O=position; lightv(); vec3 p=position+aB*uM.x,t=aT; Q=aS; turn(p,t,position.y); p+=vec3(${JPOS.map(x => x.toFixed(3)).join(',')}); T=t; vec3 V=cameraPosition-p; float d=length(V); vec3 sd=normalize(cross(t,V)+1e-7); float w=max(aS.y*uFat,uPx*d); p+=sd*aS.x*w*.5; N=normalize(cross(sd,t)); if(dot(N,V)<0.) N=-N; N=normalize(N+sd*aS.x*.55); P=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const HAIR_F = `${LIT_F} varying vec3 T; varying vec4 Q; uniform vec3 uA; uniform float uSp;
void main(){ vec3 t=normalize(T),V=normalize(cameraPosition-P); float r=min(length(DL),1.); vec3 d=DL/max(r,1e-3); vec3 n=normalize(N); float id=Q.z;
 float tl=dot(t,d),tv=dot(t,V),sl=sqrt(max(0.,1.-tl*tl)),sv=sqrt(max(0.,1.-tv*tv)); vec3 E=I0*kL+I1.x*kS+I1.y*kN*.8; float ly=mix(.42,1.,id);
 float a=tl+tv,s1=exp(-pow((a+.10+(id-.5)*.10)/.13,2.)),s2=exp(-pow((a-.16+(id-.5)*.16)/.26,2.)); vec3 al=uA*(.75+.6*fract(id*17.3));
 vec3 c=al*E*(.35+.75*sl)*ly; c+=E*r*(s1*.050+s2*al*3.0)*uSp*ly*sl; vec3 R=reflect(-V,normalize(n-t*dot(n,t))); c+=envAt(P,R,4.6)*.030*uSp*ly*clamp(dot(I0,vec3(1.))*4.,0.,1.); gl_FragColor=vec4(c,1.); }`;

const bin = (s, T) => new T(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer);
export function makeFigure(mesh, light, eyeTex, U, env) {
  const group = new THREE.Group(), own = { uT: U.uT, uM: { value: new THREE.Vector4() }, uH: { value: new THREE.Vector3() }, uG: { value: new THREE.Vector2() }, uPx: { value: .001 }, cL: { value: new THREE.Vector3(...mesh.eyes[0]) }, cR: { value: new THREE.Vector3(...mesh.eyes[1]) }, uBl: { value: 0 } };
  const base = { kL: U.kL, kS: U.kS, kN: U.kN, uCap: U.uCap, ...own, ...env };
  const lightOf = k => bin(light[k], Uint8Array);
  const addLight = (g, L) => { const n = L.length / 8, a = new Uint8Array(n * 4), b = new Uint8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { a[i * 4 + k] = L[i * 8 + k]; b[i * 4 + k] = L[i * 8 + 4 + k]; } g.setAttribute('aL', new THREE.BufferAttribute(a, 4, true)); g.setAttribute('aK', new THREE.BufferAttribute(b, 4, true)); };
  const put = (g, v, f, u, side = THREE.FrontSide) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: v, fragmentShader: f, uniforms: { ...base, ...u }, side })); m.frustumCulled = false; group.add(m); return m; };
  const pos = o => { const q = bin(o.p, Int16Array), a = new Float32Array(q.length); for (let i = 0; i < q.length; i++) a[i] = q[i] / 32767 * .8 + (i % 3 === 1 ? 1.3 : 0); return a; };
  const geo = (o, L) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos(o), 3)); g.setAttribute('normal', new THREE.BufferAttribute(bin(o.nr, Int8Array), 3, true)); g.setIndex(new THREE.BufferAttribute(bin(o.i, Uint16Array), 1)); if (o.uv) g.setAttribute('uv', new THREE.BufferAttribute(bin(o.uv, Float32Array), 2)); if (L) addLight(g, L); if (o.m) { const m = new THREE.InterleavedBuffer(bin(o.m, Int16Array), 12); for (let k = 0; k < 4; k++) g.setAttribute('m' + k, new THREE.InterleavedBufferAttribute(m, 3, k * 3, true)); } return g; };
  const LS = lightOf('skin'), LC = lightOf('cap');
  put(geo(mesh.skin, LS), VERT(1), SKIN);
  put(geo(mesh.blouse, lightOf('blouse')), VERT(0), CLOTH, { uA: { value: new THREE.Vector3(.030, .022, .019) }, uK: { value: 1 } }, THREE.DoubleSide);
  for (const k of ['jacket', 'lapel']) put(geo(mesh[k], lightOf(k)), VERT(0), CLOTH, { uA: { value: new THREE.Vector3(.40, .350, .285) }, uK: { value: 0 } }, THREE.DoubleSide);
  const dim = new Uint8Array(mesh.teeth.n * 8); for (let i = 0; i < mesh.teeth.n; i++) dim.set([66, 62, 58, 40, 30, 128, 170, 230], i * 8); const tooth = new THREE.Vector3(.02, .012, .01); put(geo(mesh.teeth, dim), VERT(1), CLOTH, { uA: { value: tooth }, uK: { value: 2 } }, THREE.DoubleSide);
  for (const s of [-1, 1]) { const g = new THREE.SphereGeometry(.0034, 16, 12); g.translate(s * .0815, 1.548, .031); const a = new Uint8Array(g.attributes.position.count * 8); for (let i = 0; i < a.length / 8; i++) a.set([96, 92, 86, 60, 40, 120, 190, 200], i * 8); addLight(g, a); put(g, VERT(0), CLOTH, { uA: { value: new THREE.Vector3(.75, .52, .26) }, uK: { value: 1 } }); }
  eyeTex.flipY = true; eyeTex.anisotropy = 4; put(geo(mesh.eye, lightOf('eye')), EYE_V, EYE_F, { tI: { value: eyeTex } });
  // a dark base under the strands
  put(geo(mesh.cap, LC), VERT(0), CLOTH, { uA: { value: new THREE.Vector3(.016, .010, .0072) }, uK: { value: 2 } }, THREE.DoubleSide);
  const ribbons = (o, L, per, u, shuffle) => {
    const K = o.k, n = o.n, q = bin(o.p, Int16Array), w = bin(o.w, Uint8Array), s = bin(o.s, Uint8Array), ref = bin(o.ref, Uint16Array), bl = o.m ? bin(o.m, Float32Array) : null, P = new Float32Array(n * K * 6), T = new Float32Array(n * K * 6), S = new Float32Array(n * K * 8), B = new Float32Array(n * K * 6), LL = new Uint8Array(n * K * 16), I = new Uint32Array(n * (K - 1) * 6), at = (i, k) => [0, 1, 2].map(c => q[(i * K + k) * 3 + c] / 32767 * .25 + (c === 1 ? 1.52 : 0)); let v = 0, ii = 0; const ord = [...Array(n).keys()]; if (shuffle) { let sd = 9; for (let i = n - 1; i > 0; i--) { sd = sd * 16807 % 2147483647; const j = sd % (i + 1); [ord[i], ord[j]] = [ord[j], ord[i]]; } }
    for (const i of ord) for (let k = 0; k < K; k++) { const p = at(i, k), a = at(i, Math.max(0, k - 1)), b = at(i, Math.min(K - 1, k + 1)), t = b.map((x, c) => x - a[c]), l = Math.hypot(...t) || 1, r = ref[per ? i * K + k : i] * 8, f = k / (K - 1), tap = shuffle ? Math.min(1, .45 + f * 5) * (1 - .3 * f) : 1 - f * .85; for (const sd of [-1, 1]) { P.set(p, v * 3); T.set(t.map(x => x / l), v * 3); S.set([sd, w[i] / 1e5 * tap, s[i] / 255, f], v * 4); if (bl) B.set([bl[i * 3], bl[i * 3 + 1], bl[i * 3 + 2]], v * 3); LL.set(L.subarray(r, r + 8), v * 8); v++; } if (k) { I[ii++] = v - 4; I[ii++] = v - 3; I[ii++] = v - 1; I[ii++] = v - 4; I[ii++] = v - 1; I[ii++] = v - 2; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aT', new THREE.BufferAttribute(T, 3)); g.setAttribute('aS', new THREE.BufferAttribute(S, 4)); g.setAttribute('aB', new THREE.BufferAttribute(B, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); addLight(g, LL); return put(g, HAIR_V, HAIR_F, u, THREE.DoubleSide);
  };
  const hair = ribbons(mesh.hair, LC, 1, { uA: { value: new THREE.Vector3(.030, .0165, .0105) }, uSp: { value: 1 }, uFat: { value: 1 } }, 1), full = hair.geometry.index.count;
  const fine = [ribbons(mesh.brows, LS, 0, { uA: { value: new THREE.Vector3(.085, .046, .030) }, uSp: { value: .12 }, uFat: { value: 1 } }), ribbons(mesh.lash, LS, 0, { uA: { value: new THREE.Vector3(.006, .004, .003) }, uSp: { value: .1 }, uFat: { value: 1 } })];

  // life: looking at the visitor, blinking, speaking
  let yaw = 0, pit = 0, blink = 3, bt = 9, open = 0, round = 0, smile = .1, sac = [0, 0], st = 0, sy = 0, tgt = [0, 0];
  const e = new THREE.Vector3();
  return {
    group,
    update(dt, t, cam, level, px) {
      e.copy(cam.position).sub(new THREE.Vector3(JPOS[0], 1.594, JPOS[2] + .1)); const dist = e.length(), ty = Math.atan2(e.x, Math.max(.2, e.z)), tp = Math.atan2(e.y, Math.hypot(e.x, e.z)), k = 1 - Math.exp(-dt * 2.2);
      const hy = Math.max(-.55, Math.min(.55, ty * .72)), hp = Math.max(-.22, Math.min(.22, tp * .6)); yaw += (hy + Math.sin(t * .31) * .035 + level * Math.sin(t * 1.7) * .045 - yaw) * k; pit += (hp + Math.sin(t * .47 + 1) * .014 + level * Math.sin(t * 2.9) * .035 - pit) * k; own.uH.value.set(yaw, pit, Math.sin(t * .23) * .022 + level * Math.sin(t * 1.3) * .02);
      st -= dt; if (st < 0) { st = .7 + Math.random() * 2.4; sac = [(Math.random() - .5) * .05, (Math.random() - .5) * .03]; } own.uG.value.set(Math.max(-.5, Math.min(.5, ty - yaw)) + sac[0], Math.max(-.3, Math.min(.3, tp - pit)) + sac[1]);
      blink -= dt; if (blink < 0) { blink = 2.2 + Math.random() * 3.6; bt = 0; } bt += dt; const b = bt < .07 ? bt / .07 : bt < .10 ? 1 : bt < .24 ? 1 - (bt - .10) / .14 : 0;
      sy -= dt; if (sy < 0) { sy = .085 + Math.random() * .11; const q = Math.random(); tgt = level > .3 ? [q < .25 ? .02 : .10 + Math.random() * .30, Math.random() < .35 ? .45 * Math.random() : 0] : [0, 0]; } const kk = 1 - Math.exp(-dt * 17); open += (tgt[0] - open) * kk; round += (tgt[1] - round) * kk; smile += ((level > .3 ? .16 : .10 + .10 * Math.max(0, Math.sin(t * .19))) - smile) * k;
      own.uM.value.set(Math.min(1, b * 1.02), open, smile, round); tooth.set(.62, .55, .46).multiplyScalar(Math.min(1, .03 + open * 1.6)); own.uPx.value = px; hair.geometry.setDrawRange(0, Math.floor((dist < 2.6 ? full : dist < 4.2 ? full * .45 : full * .2) / 78) * 78); hair.material.uniforms.uFat.value = dist < 2.6 ? 1 : 1.7; for (const f of fine) f.visible = dist < 7; hair.visible = dist < 11;
    },
  };
}
