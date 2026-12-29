// Builds the library: room, bookcases, books, debris, windows and light.
// Units are metres. The main aisle runs along z; the player starts at the +z end looking towards -z.
// Every texture is drawn in code, so the game needs no image files.
(() => {
'use strict';
const T = window.THREE;
const ROOM = { x0: -14, x1: 14, z0: -22, z1: 14, h: 4.2 };
const ROWS = [8, 4, 0, -4, -8, -12, -16];      // z of each bookcase row
const AISLE = 1.9, BAY = 2.15, BAYS = 4, DEPTH = 0.84, SHELVES = 5, GAP = 0.47;
const MISSING = new Set(['4:-1:2', '-4:1:1', '-8:-1:1', '-12:1:2']); // row:side:bay left out, so there are shortcuts

// Seeded random: the library looks the same every time and for every friend in a room.
let seed = 20261229;
const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rr = (a, b) => a + (b - a) * rnd();
const pick = a => a[Math.floor(rnd() * a.length)];

// ---------- textures ----------
function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
function tex(c, srgb = true, repeat = true) {
  const t = new T.CanvasTexture(c);
  if (srgb) t.colorSpace = T.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 8; return t;
}
function speckle(g, w, h, n, colours, max) { for (let i = 0; i < n; i++) { g.fillStyle = pick(colours); const s = rr(.5, max); g.fillRect(rnd() * w, rnd() * h, s, s); } }
function blotches(g, w, h, n, rgb, alpha, max) {
  for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h, r = rr(max * .2, max), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${rgb},${alpha * rnd()})`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
}
const woodC = canvas(1024, 512, (g, w, h) => {
  g.fillStyle = '#80553a'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) {
    const y = rnd() * h, a = rr(.04, .2), amp = rr(0, 5), ph = rnd() * 6.28;
    g.strokeStyle = rnd() < .62 ? `rgba(42,22,12,${a})` : `rgba(190,132,88,${a * .7})`; g.lineWidth = rr(.5, 2.2); g.beginPath();
    for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x / w * 6.283 + ph) * amp); g.stroke();
  }
  blotches(g, w, h, 40, '30,16,9', .4, 150); blotches(g, w, h, 16, '196,150,108', .2, 90);
  for (let i = 0; i < 46; i++) { g.strokeStyle = `rgba(222,186,150,${rr(.08, .3)})`; g.lineWidth = rr(.4, 1.3); const x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(-60, 60), y + rr(-12, 12)); g.stroke(); }
});
const carpetC = canvas(512, 512, (g, w, h) => {
  g.fillStyle = '#4c5452'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 8) { g.fillStyle = 'rgba(16,20,20,.5)'; g.fillRect(0, y, w, 3); g.fillStyle = 'rgba(150,160,150,.12)'; g.fillRect(0, y + 4, w, 2); }
  speckle(g, w, h, 16000, ['rgba(20,24,24,.35)', 'rgba(150,156,144,.2)', 'rgba(110,96,76,.22)'], 2.4);
});
const plasterC = canvas(1024, 512, (g, w, h) => {
  g.fillStyle = '#8b877b'; g.fillRect(0, 0, w, h);
  blotches(g, w, h, 90, '52,48,40', .3, 170); blotches(g, w, h, 40, '176,170,154', .25, 120);
  for (let i = 0; i < 34; i++) { const x = rnd() * w, q = g.createLinearGradient(0, 0, 0, h * rr(.3, 1)); q.addColorStop(0, `rgba(44,36,26,${rr(.1, .4)})`); q.addColorStop(1, 'rgba(44,36,26,0)'); g.fillStyle = q; g.fillRect(x, 0, rr(2, 16), h); }
  speckle(g, w, h, 5000, ['rgba(30,28,24,.12)', 'rgba(210,204,190,.1)'], 2.5);
});
const TILE = .6, cw = Math.round((ROOM.x1 - ROOM.x0) / TILE), cd = Math.round((ROOM.z1 - ROOM.z0) / TILE);
const ceilingC = canvas(cw * 32, cd * 32, g => {
  for (let i = 0; i < cw; i++) for (let j = 0; j < cd; j++) {
    const r = rnd(), x = i * 32, y = j * 32;
    if (r < .1) { g.fillStyle = pick(['#0c0d0d', '#141615', '#1d201e']); g.fillRect(x, y, 32, 32); }
    else {
      const v = rr(-14, 12); g.fillStyle = `rgb(${148 + v},${146 + v},${132 + v})`; g.fillRect(x, y, 32, 32);
      for (let k = 0; k < 9; k++) { g.fillStyle = 'rgba(60,56,48,.3)'; g.fillRect(x + rnd() * 30, y + rnd() * 30, 1.4, 1.4); }
      if (r > .84) { const q = g.createRadialGradient(x + 16, y + 16, 2, x + 16, y + 16, 22); q.addColorStop(0, `rgba(92,62,30,${rr(.2, .6)})`); q.addColorStop(1, 'rgba(92,62,30,0)'); g.fillStyle = q; g.fillRect(x, y, 32, 32); }
    }
    g.strokeStyle = '#4b4a43'; g.lineWidth = 2; g.strokeRect(x, y, 32, 32);
  }
});
const TITLES = ['ALGEBRA', 'WORLD HISTORY', 'BIOLOGY II', 'POEMS', 'ATLAS', 'THE SEA', 'LATIN', 'CHEMISTRY', 'FOLK TALES', 'GRAMMAR', 'BIRDS', 'THE NIGHT', 'GEOMETRY', 'MYTHS', 'CIVICS', 'ENCYCLOPEDIA'];
const spineC = canvas(1024, 512, g => {
  TITLES.forEach((t, i) => {
    const x = i * 64; g.fillStyle = '#e6e6e6'; g.fillRect(x, 0, 64, 512);
    const style = i % 5;
    if (style === 0) { g.fillStyle = '#8b8b8b'; [36, 52, 430, 446].forEach(y => g.fillRect(x, y, 64, 7)); }
    if (style === 1) { g.fillStyle = '#fffdf2'; g.fillRect(x + 6, 350, 52, 96); g.fillStyle = '#333'; [370, 388, 406].forEach(y => g.fillRect(x + 14, y, 36, 5)); }
    if (style === 2) { g.fillStyle = '#6d6d6d'; g.fillRect(x, 0, 64, 92); g.fillRect(x, 430, 64, 82); }
    if (style === 3) { g.fillStyle = '#9d9d9d'; for (let y = 24; y < 500; y += 58) g.fillRect(x, y, 64, 12); }
    g.save(); g.translate(x + 32, 236); g.rotate(Math.PI / 2); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${style === 2 ? 'bold ' : ''}30px Georgia`;
    g.fillStyle = i % 2 ? '#fff' : '#3a3a3a'; g.fillText(t, 0, 0, 270); g.restore();
    const q = g.createLinearGradient(x, 0, x + 64, 0); q.addColorStop(0, 'rgba(0,0,0,.72)'); q.addColorStop(.22, 'rgba(0,0,0,.05)'); q.addColorStop(.6, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,.7)'); g.fillStyle = q; g.fillRect(x, 0, 64, 512);
    for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,250,235'},${rr(.05, .22)})`; g.fillRect(x + rnd() * 62, rnd() * 510, rr(1, 5), rr(1, 9)); }
  });
});
const cardC = canvas(256, 256, (g, w, h) => { g.fillStyle = '#a8794c'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 5) { g.fillStyle = 'rgba(70,42,20,.1)'; g.fillRect(x, 0, 2, h); } blotches(g, w, h, 16, '60,36,18', .4, 70); g.fillStyle = 'rgba(214,186,140,.45)'; g.fillRect(0, 116, w, 24); });
const paperC = canvas(256, 340, (g, w, h) => { g.fillStyle = '#d2c3a3'; g.fillRect(0, 0, w, h); blotches(g, w, h, 12, '112,78,40', .4, 110); g.fillStyle = 'rgba(40,34,28,.55)'; for (let y = 40; y < 300; y += 13) if (rnd() < .86) g.fillRect(26, y, rr(110, 204), 3); });
const louverC = canvas(256, 64, (g, w, h) => { g.fillStyle = '#b5b0a0'; g.fillRect(0, 0, w, h); g.fillStyle = '#1c1b18'; for (let x = 5; x < w; x += 16) { g.fillRect(x, 7, 11, 22); g.fillRect(x, 35, 11, 22); } });

// ---------- light through the windows ----------
// Moonlight and lightning through broken blinds. Worked out per pixel from the position along the rays, so it costs
// no shadow map and the same light can fall across shelves, floor, books and paper.
const sun = { uSun: { value: 1 }, uSunCol: { value: new T.Color(.13, .2, .34) }, uTime: { value: 0 } };
const DIR = new T.Vector3(-.78, -.125, -.55).normalize();
const SUN_GLSL = `
uniform float uSun; uniform vec3 uSunCol; uniform float uTime; varying vec3 vWPos;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float sunMask(vec3 p){
  vec2 q=vec2(p.z-.705*p.x,p.y-.16*p.x);
  vec2 cell=vec2(1.35,1.02),id=floor(q/cell),f=fract(q/cell);
  float on=step(.6,h21(id+7.3));
  float pane=smoothstep(.13,.17,f.x)*(1.-smoothstep(.70,.74,f.x))*smoothstep(.05,.09,f.y)*(1.-smoothstep(.84,.9,f.y));
  pane*=1.-smoothstep(.02,.012,abs(f.x-.45));
  float s=q.y/.082,fw=clamp(fwidth(s)*1.2,0.,1.);
  float slat=smoothstep(.36,.46,abs(fract(s)-.5)+.12);
  slat=mix(slat,.52,smoothstep(.35,1.,fw));
  slat=mix(slat,1.,step(.72,h21(vec2(floor(s),id.x+3.))));
  float leaf=smoothstep(.3,.62,vn(q*vec2(3.1,3.6)+vec2(uTime*.05,0.)));
  return on*pane*slat*leaf;
}`;
function sunlit(m, books) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, sun);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWPos;${books ? 'attribute float aTile;varying vec2 vBk;' : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\nvec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvWPos=(modelMatrix*wq).xyz;${books ? 'vBk=uv.x<-.5?vec2(-1.):vec2((aTile+uv.x*.94+.03)/16.,uv.y);' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${SUN_GLSL}${books ? 'varying vec2 vBk;uniform sampler2D uSpine;' : ''}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        vec3 wn=inverseTransformDirection(normal,viewMatrix);
        float nl=max(dot(wn,vec3(${(-DIR.x).toFixed(4)},${(-DIR.y).toFixed(4)},${(-DIR.z).toFixed(4)})),0.);
        if(uSun>.001&&nl>0.) reflectedLight.directDiffuse+=(diffuseColor.rgb*.85+.05)*uSunCol*(uSun*17.*pow(nl,.6)*sunMask(vWPos));`);
    if (books) { s.uniforms.uSpine = { value: spineT }; s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.rgb*=vBk.x<-.5?vec3(.62):texture2D(uSpine,vBk).rgb;'); }
  };
  m.customProgramCacheKey = () => books ? 'sun-books' : 'sun';
  return m;
}
const spineT = tex(spineC, true, false);
const woodT = tex(woodC), std = o => sunlit(new T.MeshStandardMaterial(Object.assign({ roughness: .85 }, o)));
const M = {
  wood: std({ map: woodT, bumpMap: tex(woodC, false), bumpScale: 1.2, roughness: .6, vertexColors: true }),
  wall: std({ map: tex(plasterC), roughness: .95 }),
  floor: std({ map: tex(carpetC), bumpMap: tex(carpetC, false), bumpScale: 2, roughness: 1 }),
  ceiling: std({ map: tex(ceilingC, true, false), roughness: 1 }),
  book: sunlit(new T.MeshStandardMaterial({ roughness: .72, vertexColors: true }), true),
  cover: std({ roughness: .7 }), pages: std({ color: 0xcdbd98 }),
  paper: std({ map: tex(paperC), side: T.DoubleSide }), card: std({ map: tex(cardC), side: T.DoubleSide }),
  metal: std({ color: 0x4a2a20, roughness: .7 }), lamp: std({ map: tex(louverC) }), lampBody: std({ color: 0x8a8576 }),
};

// ---------- geometry helper: many boxes in one mesh, wood grain along each box's long side ----------
class Boxes {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  add(w, h, d, x, y, z, o = {}) {
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0)).setPosition(x, y, z), nm = new T.Matrix3().getNormalMatrix(m);
    const D = [w, h, d], base = o.shade ?? 1, ou = rnd(), ov = rnd(), v = new T.Vector3();
    for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) {
      const a = (ax + 1) % 3, b = (ax + 2) % 3, k = this.p.length / 3, long = D[a] >= D[b];
      const shade = base * (ax === 1 && s < 0 ? .3 : 1);
      for (const [q, r] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        v.setComponent(ax, s * D[ax] / 2).setComponent(a, q * D[a] / 2).setComponent(b, r * D[b] / 2);
        const la = v.getComponent(a) * .5, lb = v.getComponent(b) * .5; v.applyMatrix4(m); this.p.push(v.x, v.y, v.z);
        this.u.push((long ? la : lb) + ou, (long ? lb : la) * 1.6 + ov); this.c.push(shade, shade, shade);
        v.set(0, 0, 0).setComponent(ax, s).applyMatrix3(nm); this.n.push(v.x, v.y, v.z);
      }
      s > 0 ? this.i.push(k, k + 1, k + 2, k, k + 2, k + 3) : this.i.push(k, k + 2, k + 1, k, k + 3, k + 2);
    }
    return this;
  }
  mesh(mat) {
    const g = new T.BufferGeometry(); g.setIndex(this.i);
    [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3]].forEach(([k, a, n]) => g.setAttribute(k, new T.Float32BufferAttribute(a, n)));
    const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
  }
}

function build(scene, low) {
  const solids = [], add = o => (scene.add(o), o);
  const solid = (x0, x1, z0, z1) => solids.push({ x0, x1, z0, z1 });
  const W = ROOM.x1 - ROOM.x0, L = ROOM.z1 - ROOM.z0, midZ = (ROOM.z0 + ROOM.z1) / 2;

  // room shell
  const plane = (w, h, mat, ru, rv, x, y, z, rx, ry) => { const g = new T.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ru, uv.getY(i) * rv); const m = new T.Mesh(g, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.receiveShadow = true; return add(m); };
  plane(W, L, M.floor, W / 1.3, L / 1.3, 0, 0, midZ, -Math.PI / 2, 0);
  plane(W, L, M.ceiling, 1, 1, 0, ROOM.h, midZ, Math.PI / 2, 0);
  plane(W, ROOM.h, M.wall, W / 8, 1, 0, ROOM.h / 2, ROOM.z0, 0, 0);
  plane(W, ROOM.h, M.wall, W / 8, 1, 0, ROOM.h / 2, ROOM.z1, 0, Math.PI);
  plane(L, ROOM.h, M.wall, L / 8, 1, ROOM.x0, ROOM.h / 2, midZ, 0, Math.PI / 2);
  plane(L, ROOM.h, M.wall, L / 8, 1, ROOM.x1, ROOM.h / 2, midZ, 0, -Math.PI / 2);

  // bookcases and the books on them
  const PAL = ['#2f4a4c', '#27384e', '#5e2524', '#5a3a26', '#4c5230', '#a88a2b', '#5b5c58', '#2c4a35', '#8f8468', '#6e3b2c', '#3b3350', '#7c2f2a', '#3f6468', '#23262c'].map(c => new T.Color(c));
  const bookG = new T.BufferGeometry();
  { const p = [], n = [], u = [], c = [], ix = []; const q = (v, nn, uv, cs) => { const k = p.length / 3; v.forEach((a, i) => { p.push(...a); n.push(...nn); u.push(...uv[i]); c.push(cs[i], cs[i], cs[i]); }); ix.push(k, k + 1, k + 2, k, k + 2, k + 3); };
    const no = [[-1, -1], [-1, -1], [-1, -1], [-1, -1]], a = .5;
    q([[-a, 0, a], [a, 0, a], [a, 1, a], [-a, 1, a]], [0, 0, 1], [[0, 0], [1, 0], [1, 1], [0, 1]], [1.5, 1.5, 1.05, 1.05]);
    q([[-a, 1, a], [a, 1, a], [a, 1, -a], [-a, 1, -a]], [0, 1, 0], no, [.6, .6, .15, .15]);
    q([[a, 0, a], [a, 0, -a], [a, 1, -a], [a, 1, a]], [1, 0, 0], no, [.6, .2, .2, .5]);
    q([[-a, 0, -a], [-a, 0, a], [-a, 1, a], [-a, 1, -a]], [-1, 0, 0], no, [.2, .6, .5, .2]);
    bookG.setIndex(ix); [['position', p, 3], ['normal', n, 3], ['uv', u, 2], ['color', c, 3]].forEach(([k, v, s]) => bookG.setAttribute(k, new T.Float32BufferAttribute(v, s))); }
  const m4 = new T.Matrix4(), qt = new T.Quaternion(), eu = new T.Euler(), v1 = new T.Vector3(), v2 = new T.Vector3();
  function shelfBooks(out, x0, x1, y, zFront, side, full) {
    let x = x0 + rr(0, .05);
    while (x < x1 - .05) {
      if (rnd() > full) { x += rr(.12, .5); continue; }
      const set = rnd() < .38, n = set ? 4 + Math.floor(rnd() * 7) : 1 + Math.floor(rnd() * 5), col = pick(PAL), hh = rr(.25, .37), ww = rr(.032, .062), tile = Math.floor(rnd() * 16);
      for (let i = 0; i < n; i++) {
        const w = set ? ww : rr(.026, .072), h = set ? hh : rr(.23, .38); if (x + w > x1) return;
        const lean = !set && i === n - 1 && rnd() < .3 ? rr(.1, .24) : 0;
        const c = (set ? col : pick(PAL)).clone().multiplyScalar(rr(.75, 1.25));
        out.push({ x: x + w / 2 + lean * .1, y, z: zFront - side * (.12 + rr(0, .05)), w: w * .96, h, side, lean: lean * side, c, tile: set ? tile : Math.floor(rnd() * 16) });
        x += w + lean * h;
      }
    }
  }
  function bookMesh(list) {
    const g = bookG.clone(); g.setAttribute('aTile', new T.InstancedBufferAttribute(new Float32Array(list.map(b => b.tile)), 1));
    const m = new T.InstancedMesh(g, M.book, list.length);
    list.forEach((b, i) => { m4.compose(v1.set(b.x, b.y, b.z), qt.setFromEuler(eu.set(0, b.side > 0 ? 0 : Math.PI, b.lean)), v2.set(b.w, b.h, .23)); m.setMatrixAt(i, m4); m.setColorAt(i, b.c); });
    m.receiveShadow = true; m.computeBoundingSphere(); add(m);
  }
  function carton(B, x, y, z, w, h, d, ry) {   // open cardboard box
    const cs = Math.cos(ry), sn = Math.sin(ry), at = (a, b) => [x + a * cs + b * sn, z - a * sn + b * cs], t = .012;
    B.add(w, t, d, x, y + t, z, { ry, shade: .5 });
    [[0, d / 2, w, t], [0, -d / 2, w, t], [w / 2, 0, t, d], [-w / 2, 0, t, d]].forEach(([a, b, bw, bd]) => { const [px, pz] = at(a, b); B.add(bw, h, bd, px, y + h / 2, pz, { ry, shade: .9 }); });
    [[0, d / 2 + d * .2, w, d * .42, rr(.3, .9), 0], [0, -d / 2 - d * .2, w, d * .42, -rr(.2, .8), 0]].forEach(([a, b, bw, bd, rx]) => { const [px, pz] = at(a, b); B.add(bw, t, bd, px, y + h - Math.abs(Math.sin(rx)) * bd / 2, pz, { rx: Math.abs(ry) < .7 ? rx : 0, ry }); });
  }
  const cards = new Boxes(), H = .12 + SHELVES * GAP;
  function bookcase(z, side, bays, faces, depth) {
    // bays: list of [x0, x1]; consecutive bays share one mesh so whole blocks can be culled
    const B = new Boxes(), books = [];
    bays.forEach(([x0, x1], bi) => {
      const mid = (x0 + x1) / 2, w = x1 - x0, bare = faces.length > 1 && rnd() < .16;
      for (let k = 0; k <= SHELVES; k++) B.add(w - .05, .032, depth - .03, mid, .12 + k * GAP, z, { shade: k === SHELVES ? .8 : .92 });
      if (!bare) B.add(w - .05, H - .1, .02, mid, H / 2 + .05, faces.length > 1 ? z : z - depth / 2 + .02, { shade: .5 });
      faces.forEach(s => {
        const zf = z + s * (depth / 2 - .035);
        for (let k = 0; k < SHELVES; k++) {
          const y = .137 + k * GAP, full = bare ? .3 : k === SHELVES - 1 ? .72 : .93;
          if (bare && rnd() < .5 && s > 0) { const cwid = rr(.4, .62); cards.add(cwid, rr(.2, .3), .34, rr(x0 + .4, x1 - .4), y + .13, z, { ry: rr(-.15, .15) }); }
          else shelfBooks(books, x0 + .04, x1 - .04, y, zf, s, full);
        }
      });
      // uprights with a panelled end
      const prev = bays[bi - 1], next = bays[bi + 1];
      const joinL = prev && Math.abs(prev[1] - x0) < .01, joinR = next && Math.abs(next[0] - x1) < .01;
      if (!joinL) end(x0, -1); if (!joinR) end(x1, 1); else B.add(.05, H, depth, x1, H / 2, z);
      faces.forEach(s => { B.add(w, .1, .03, mid, .06, z + s * (depth / 2 - .05), { shade: .6 }); B.add(w + .02, .17, .035, mid, H + .075, z + s * (depth / 2 - .005)); });
      B.add(w + .1, .045, depth + .13, mid, H + .18, z); B.add(w + .06, .03, depth + .07, mid, H + .145, z, { shade: .7 });
      solid(x0 - .04, x1 + .04, z - depth / 2, z + depth / 2);
      function end(x, s) {
        B.add(.05, H + .16, depth, x, (H + .16) / 2, z, { shade: .72 });
        const px = x + s * .034, st = .1; [-1, 0, 1].forEach(e => B.add(.024, H + .1, st, px, H / 2 + .05, z + e * (depth / 2 - st / 2)));
        [.09, .92, H + .05].forEach(y => B.add(.022, .14, depth, px, y, z));
      }
    });
    add(B.mesh(M.wood)); for (let i = 0; i < books.length; i += 4000) bookMesh(books.slice(i, i + 4000));
  }
  ROWS.forEach(z => [-1, 1].forEach(side => {
    const bays = [];
    for (let b = 0; b < BAYS; b++) if (!MISSING.has(`${z}:${side}:${b}`)) { const a = AISLE + b * BAY; bays.push(side > 0 ? [a, a + BAY] : [-a - BAY, -a]); }
    bays.sort((a, b) => a[0] - b[0]); bookcase(z, side, bays, [1, -1], DEPTH);
  }));
  bookcase(ROOM.z0 + .28, 0, [[-3.3, -1.1], [-1.1, 1.1], [1.1, 3.3]], [1], .5);

  // broken side panel leaning on the second bookcase, as if something shoved it
  const lean = new Boxes(); lean.add(.05, 2.7, .8, 0, 0, 0, { shade: .8 }); [-.34, 0, .34].forEach(z => lean.add(.03, 2.7, .1, .04, 0, z)); [-1.27, -.35, 1.27].forEach(y => lean.add(.03, .14, .8, .04, y, 0));
  const lm = add(lean.mesh(M.wood)); lm.position.set(-1.42, 1.29, 5.6); lm.rotation.set(-.08, .5, .2); solid(-1.75, -1.1, 5.25, 5.95);

  // front desk, door, lectern
  const F = new Boxes();
  F.add(3.2, .06, .95, -5.4, 1.02, 11.4); F.add(3.1, .96, .05, -5.4, .5, 10.98, { shade: .8 }); [-6.9, -3.9].forEach(x => F.add(.06, 1, .9, x, .5, 11.4, { shade: .85 })); solid(-7, -3.8, 10.9, 11.9);
  F.add(2.5, 2.6, .06, 0, 1.3, 13.95, { shade: .55 }); [-.6, .6].forEach(x => { F.add(1.1, 2.4, .06, x, 1.22, 13.9, { shade: .75 }); [.65, 1.75].forEach(y => F.add(.74, .8, .03, x, y, 13.86, { shade: .95 })); }); [-1.28, 1.28].forEach(x => F.add(.14, 2.7, .16, x, 1.35, 13.9)); F.add(2.7, .16, .18, 0, 2.72, 13.9);
  F.add(.5, .06, .5, 0, .03, -18.6); F.add(.16, 1, .16, 0, .5, -18.6); F.add(.74, .05, .56, 0, 1.06, -18.6, { rx: .3 }); solid(-.35, .35, -18.9, -18.3);
  add(F.mesh(M.wood));

  // the forbidden book
  const book = new T.Group(); book.position.set(0, 1.13, -18.58); book.rotation.x = .3;
  const skin = new T.MeshStandardMaterial({ color: 0x3d0b0e, roughness: .5, emissive: 0x900010, emissiveIntensity: .25 });
  const lid = new T.Group(), c1 = new T.Mesh(new T.BoxGeometry(.5, .025, .38), skin), pg = new T.Mesh(new T.BoxGeometry(.46, .07, .34), M.pages), c2 = c1.clone(); pg.position.y = .045; c2.position.set(.25, 0, 0); lid.position.set(-.25, .09, 0); lid.add(c2);
  const sigil = new T.Mesh(new T.TorusGeometry(.085, .009, 8, 32), new T.MeshBasicMaterial({ color: 0xff3a22 })); sigil.rotation.x = Math.PI / 2; sigil.position.set(.25, .02, 0); lid.add(sigil); book.add(c1, pg, lid); add(book);
  const bookLight = add(new T.PointLight(0xff2a18, 5, 6, 1.8)); bookLight.position.set(0, 1.9, -18.2);

  // banner and exit sign
  const banner = canvas(256, 512, (g, w, h) => { g.fillStyle = '#2d6038'; g.fillRect(0, 0, w, h); blotches(g, w, h, 20, '10,26,14', .5, 160); g.save(); g.translate(172, 40); g.rotate(Math.PI / 2); g.fillStyle = '#b9c7a4'; g.font = '62px Georgia'; g.fillText('Fiction', 0, 0); g.restore(); });
  const bn = add(new T.Mesh(new T.PlaneGeometry(.95, 1.35), std({ map: tex(banner, true, false) }))); bn.position.set(0, 3.38, ROOM.z0 + .04);
  const signC = c => tex(canvas(256, 96, (g, w, h) => { g.fillStyle = '#0c0c0b'; g.fillRect(0, 0, w, h); g.fillStyle = c; g.font = 'bold 70px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('EXIT', w / 2, h / 2 + 4); }), true, false);
  const signs = [signC('#ff4a30'), signC('#4dff9a')], sign = add(new T.Mesh(new T.PlaneGeometry(.8, .3), new T.MeshBasicMaterial({ map: signs[0] }))); sign.position.set(0, 3.1, 13.9); sign.rotation.y = Math.PI;
  const signLight = add(new T.PointLight(0xff3a24, 2.5, 6, 1.8)); signLight.position.set(0, 2.9, 13.2);

  // windows with blinds, and beams of dusty light
  const glassC = canvas(256, 256, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#e8f0ff'); q.addColorStop(1, '#8fb2e8'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#20242c'; for (let y = 0; y < h; y += 10) { const gone = rnd() < .16; if (!gone) { g.save(); g.translate(w / 2, y); g.rotate(rnd() < .12 ? rr(-.05, .05) : 0); g.fillRect(-w / 2, 0, w, 6); g.restore(); } } g.fillStyle = '#0b0d11'; g.fillRect(w / 2 - 4, 0, 8, h); g.fillRect(0, 0, 9, h); g.fillRect(w - 9, 0, 9, h); g.fillRect(0, 0, w, 8); g.fillRect(0, h - 8, w, 8); });
  const glass = new T.MeshBasicMaterial({ map: tex(glassC, true, false) });
  glass.onBeforeCompile = s => {   // rain running down the panes
    s.uniforms.uTime = sun.uTime; s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uTime; float rh(float n){return fract(sin(n*91.7)*4375.5);}
      float drops(vec2 p,float n,float v){float c=floor(p.x*n),r=rh(c+n);float x=abs(fract(p.x*n)-.5+sin(p.y*22.+r*9.)*.14),y=fract(p.y*(1.2+r)+uTime*(v+r*v)+r*7.);return smoothstep(.2,.02,x)*smoothstep(.72,1.,y);}`)
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb*=.72+1.5*drops(vMapUv,26.,.5)+.9*drops(vMapUv+.37,47.,.8);');
  };
  const beamC = canvas(256, 64, (g, w, h) => { for (let y = 0; y < h; y++) { const a = rnd() * .5 + .5, e = Math.sin(Math.PI * y / h), q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, `rgba(130,170,240,${.55 * a * e})`); q.addColorStop(1, 'rgba(110,150,230,0)'); g.fillStyle = q; g.fillRect(0, y, w, 1); } });
  const beam = new T.MeshBasicMaterial({ map: tex(beamC, true, false), transparent: true, opacity: .16, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false });
  const frames = new Boxes();
  for (let z = 10.6; z > ROOM.z0 + 2; z -= 4) {
    const w = add(new T.Mesh(new T.PlaneGeometry(2.1, 2.1), glass)); w.position.set(ROOM.x1 - .03, 2.35, z); w.rotation.y = -Math.PI / 2;
    [-1.1, 1.1].forEach(e => frames.add(.12, 2.3, .1, ROOM.x1 - .05, 2.35, z + e)); [1.25, 3.45].forEach(y => frames.add(.16, .1, 2.4, ROOM.x1 - .06, y, z));
    for (let k = 0; k < 3; k++) {
      const g = new T.BufferGeometry(), zz = z + rr(-.8, .8), y0 = rr(1.6, 2.2), len = rr(6, 11), hh = rr(.5, 1.1), e = DIR.clone().multiplyScalar(len);
      g.setAttribute('position', new T.Float32BufferAttribute([13.9, y0, zz, 13.9 + e.x, y0 + e.y, zz + e.z, 13.9 + e.x, y0 + e.y + hh, zz + e.z, 13.9, y0 + hh, zz], 3));
      g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); add(new T.Mesh(g, beam));
    }
  }
  add(frames.mesh(M.wood));

  // hanging strip lights, one torn loose, and ceiling pipes
  const wire = new Boxes(), lampG = new T.BoxGeometry(1.7, .13, .34);
  const lampM = [M.lampBody, M.lampBody, M.lampBody, M.lamp, M.lamp, M.lamp];
  ROWS.forEach((z, i) => [-1, 1].forEach(s => [3.1, 7.4].forEach((x, k) => {
    const l = add(new T.Mesh(lampG, lampM)), torn = i === 0 && s > 0 && k === 0 || i === 3 && s < 0 && k === 1;
    if (torn) { l.position.set(s * x + .35, 3.0, z + 1.1); l.rotation.set(.2, .5, -1.25); wire.add(.012, .55, .012, s * x + .1, 3.95, z + 1.1); return; }
    l.position.set(s * x, 3.32, z + .75); l.rotation.set(rr(-.05, .05), 0, rr(-.045, .045)); [-.7, .7].forEach(e => wire.add(.012, .85, .012, s * x + e, 3.79, z + .75));
  })));
  [-2.3, 2.3, 9.5].forEach(x => { const p = add(new T.Mesh(new T.CylinderGeometry(.045, .045, L, 8), M.metal)); p.rotation.x = Math.PI / 2; p.position.set(x, 3.98, midZ); });
  [6, -2, -10].forEach(z => { const p = add(new T.Mesh(new T.CylinderGeometry(.035, .035, W, 8), M.metal)); p.rotation.z = Math.PI / 2; p.position.set(0, 3.88, z); });
  add(wire.mesh(M.metal));

  // grime and contact shadow painted over the whole floor
  const S = 36, grime = canvas(W * S, L * S, (g, w, h) => {
    blotches(g, w, h, 170, '14,11,8', .5, 110); blotches(g, w, h, 60, '92,72,46', .22, 80);
    g.filter = 'blur(9px)'; g.fillStyle = 'rgba(4,4,4,.85)'; solids.forEach(s => g.fillRect((s.x0 - ROOM.x0 - .12) * S, (s.z0 - ROOM.z0 - .16) * S, (s.x1 - s.x0 + .24) * S, (s.z1 - s.z0 + .32) * S)); g.strokeStyle = 'rgba(4,4,4,.7)'; g.lineWidth = 24; g.strokeRect(0, 0, w, h);
  });
  const gr = plane(W, L, new T.MeshBasicMaterial({ map: tex(grime, true, false), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 1, 1, 0, .004, midZ, -Math.PI / 2, 0); gr.renderOrder = 1;

  // books, papers and boxes thrown on the floor
  const spots = [], free = (x, z, r) => solids.every(s => x < s.x0 - r || x > s.x1 + r || z < s.z0 - r || z > s.z1 + r);
  const heap = (n, cx, cz, sx, sz) => { for (let i = 0; i < n; i++) { const a = rr(-1, 1) * rr(.3, 1), b = rr(-1, 1) * rr(.3, 1), x = cx + a * sx, z = cz + b * sz; if (free(x, z, .12)) spots.push([x, z, Math.max(0, 1 - Math.hypot(a, b))]); } };
  heap(62, -1.3, 6.4, 1.3, 1.5); heap(18, -2.6, 9.8, 2, .9); heap(14, 1.4, 9.7, 1.3, .8); heap(16, .6, 2, 1.4, 1.6); heap(20, 1.2, -2.2, 1.1, 1.2); heap(18, -1, -6.4, 1.2, 1.2); heap(22, .9, -10.2, 1.3, 1.2); heap(16, -.8, -14, 1.4, 1.2);
  for (let i = 0; i < 170; i++) heap(1, rr(-13, 13), rr(-20, 12), .4, .4);
  const cov = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), M.cover, spots.length * 2), pgs = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), M.pages, spots.length);
  spots.forEach(([x, z, m], i) => {
    const w = rr(.17, .27), d = rr(.24, .36), t = rr(.025, .06), lift = m * rnd() * .2; qt.setFromEuler(eu.set(rr(-.1, .1) - lift * rr(-1, 1) * 1.6, rnd() * 6.28, rr(-.06, .06) + lift * rr(-1, 1) * 1.8));
    const up = new T.Vector3(0, 1, 0).applyQuaternion(qt), y = .02 + t / 2 + lift, c = pick(PAL).clone().multiplyScalar(rr(.7, 1.2));
    pgs.setMatrixAt(i, m4.compose(v1.set(x, y, z), qt, v2.set(w * .94, t, d * .94)));
    [-1, 1].forEach((s, k) => { cov.setMatrixAt(i * 2 + k, m4.compose(v1.set(x, y, z).addScaledVector(up, s * t / 2), qt, v2.set(w, .007, d))); cov.setColorAt(i * 2 + k, c); });
  });
  [cov, pgs].forEach(m => { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; add(m); });
  const pgeo = new T.PlaneGeometry(.21, .297, 4, 5); pgeo.rotateX(-Math.PI / 2); { const p = pgeo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.pow(Math.abs(p.getX(i)) * 6, 2) * .018 + Math.max(0, p.getZ(i)) * .12); pgeo.computeVertexNormals(); }
  const PN = 260, papers = new T.InstancedMesh(pgeo, M.paper, PN); let pi = 0;
  while (pi < PN) { const near = pi < 120, x = near ? rr(-1.9, 1.9) : rr(-13, 13), z = near ? rr(-20, 12) : rr(-21, 13); if (!free(x, z, .1)) continue; const s = pi % 23 === 0 ? 2.1 : rr(.85, 1.25); papers.setMatrixAt(pi, m4.compose(v1.set(x, .012 + rnd() * .012, z), qt.setFromEuler(eu.set(rr(-.03, .03), rnd() * 6.28, rr(-.03, .03))), v2.set(s, s, s))); papers.setColorAt(pi, new T.Color().setHSL(.09, rr(.1, .35), rr(.45, .85))); pi++; }
  papers.receiveShadow = true; papers.frustumCulled = false; add(papers);
  [[2.5, 9.35, .62, .4], [-4.6, 5.9, .5, -.3], [6.2, 1.8, .55, .2], [-7.5, -2, .6, .5], [3.2, -6.2, .55, -.5], [-3, -10, .6, .2], [8.2, -14.2, .6, -.3]].forEach(([x, z, w, ry]) => { carton(cards, x, 0, z, w, w * .62, w * .72, ry); solid(x - w * .5, x + w * .5, z - w * .45, z + w * .45); });
  add(cards.mesh(M.card));

  // dust in the air
  const DN = low ? 350 : 900, dp = new Float32Array(DN * 3); for (let i = 0; i < DN; i++) dp.set([rr(-13, 13), rr(.2, 4), rr(-21, 13)], i * 3);
  const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(dp, 3));
  const moteT = tex(canvas(32, 32, g => { const q = g.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 32, 32); }), true, false);
  const dust = add(new T.Points(dg, new T.PointsMaterial({ map: moteT, color: 0xa9bde0, size: .022, transparent: true, opacity: .5, depthWrite: false, blending: T.AdditiveBlending })));

  // fill light
  const hemi = add(new T.HemisphereLight(0x7f96b8, 0x2a2c34, 1)), HEMI = 2.3;
  const tubes = [[-3.1, 4.75], [3.1, -3.25], [-7.4, -11.25]].map(([x, z]) => {
    const l = add(new T.PointLight(0xffd9a0, 30, 11, 1.5)), tube = add(new T.Mesh(new T.BoxGeometry(1.55, .02, .22), new T.MeshBasicMaterial())); l.position.set(x, 3.05, z); tube.position.set(x, 3.245, z); return { l, tube };
  });
  const TUBE = new T.Color(3.4, 2.7, 1.7), EMERGENCY = new T.Color(1.5, .06, .03), WARM = new T.Color(0xffd9a0), RED = new T.Color(0xff2a18);
  const glow = [[10.5, 2.6, 6], [10.5, 2.6, -8], [0, 3.2, 1]].map(([x, y, z], i) => { const l = add(new T.PointLight(0x6f95d8, i < 2 ? 26 : 12, 17, 1.6)); l.position.set(x, y, z); return l; });
  scene.fog = new T.FogExp2(0x1b1a15, .03); scene.background = new T.Color(0x0b0a09);

  const fogA = new T.Color(0x1b1a15), fogB = new T.Color(0x060304), moon = new T.Color(.13, .2, .34);
  return {
    solids, book, lid, bookLight, sign, signs, signLight,
    keySpots: [[-12.2, 9.8], [12.3, 5.8], [-6.2, 2], [6.5, -2.1], [-12.4, -6.1], [12.2, -10], [-6.4, -14.1], [5.2, -14.1], [11.8, -19.6], [-11.8, -19.6]],
    // k: 0 = stormy night, 1 = the book has been opened and the curse has taken the lights. flash: lightning, 0 to 1.
    mood(k, time, flash) {
      const b = 1 - k;
      sun.uTime.value = time; sun.uSunCol.value.copy(moon); sun.uSun.value = b * .85 + .15 + flash * 7;
      hemi.intensity = HEMI + k * (.2 - HEMI) + flash * 2.4; glow.forEach((l, i) => l.intensity = (i < 2 ? 26 : 12) * (b + flash * 1.5)); beam.opacity = .16 * b + .02 + flash * .3; dust.material.opacity = .5 - k * .25;
      glass.color.setRGB(.32 * b + .05 + flash * 3, .62 * b + .09 + flash * 3.6, 1.25 * b + .2 + flash * 4.6);
      tubes.forEach(({ l, tube }, i) => {
        const burst = Math.sin(time * (.31 + i * .13) + i * 2.1) > (i === 1 ? .1 : .82), blink = burst && Math.sin(time * 37 + i) * Math.sin(time * 23.3 + i * 5) > .12 ? .12 : 1, v = blink * (b + k * (.35 + .2 * Math.sin(time * 1.6 + i)));
        l.intensity = v * (30 - k * 12); l.color.copy(WARM).lerp(RED, k); tube.material.color.copy(TUBE).lerp(EMERGENCY, k).multiplyScalar(v + .02);
      });
      scene.fog.color.copy(fogA).lerp(fogB, k); scene.fog.density = .03 + k * .045; dust.position.set(Math.sin(time * .1) * .4, Math.sin(time * .07) * .15, Math.cos(time * .08) * .4);
      bookLight.intensity = 5 + Math.sin(time * 2.2) * 1.4 + k * 5; skin.emissiveIntensity = .25 + k * 1.2;
    },
  };
}
window.LIBRARY = { ROOM, build };
})();
