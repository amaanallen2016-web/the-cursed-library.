// Rules, controls, Zozo, online rooms and rendering. The library itself is built in world.js.
(() => {
'use strict';
const T = window.THREE, $ = s => document.querySelector(s), body = document.body, cv = $('#c');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; // softer lightning for people who ask for less motion
const touch = matchMedia('(pointer:coarse)').matches; if (touch) body.classList.add('touch');
let gl;
try { gl = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }); }
catch (e) { $('#intro').textContent = 'This game needs 3D graphics (WebGL), and this browser has it turned off. Try the latest Chrome, Edge, Firefox or Safari.'; $('#solo').hidden = true; $('.room').hidden = true; return; }

const { ROOM, build } = window.LIBRARY, scene = new T.Scene(), cam = new T.PerspectiveCamera(66, 1, .06, 60);
gl.shadowMap.enabled = !touch; gl.shadowMap.type = T.PCFSoftShadowMap; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05;
const world = build(scene, touch);

// ---------- picture: glow, then colour grade, vignette and film grain ----------
const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: touch ? 2 : 4 }), comp = new T.EffectComposer(gl, rt);
const bloom = new T.UnrealBloomPass(new T.Vector2(4, 4), .42, .55, 1.0);
const grade = new T.ShaderPass({
  uniforms: { tDiffuse: { value: null }, t: { value: 0 }, fear: { value: 0 } },
  vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `varying vec2 v;uniform sampler2D tDiffuse;uniform float t,fear;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec2 d=v-.5;float r=dot(d,d);vec3 c=vec3(texture2D(tDiffuse,v+d*r*.012*(1.+fear*5.)).r,texture2D(tDiffuse,v).g,texture2D(tDiffuse,v-d*r*.012*(1.+fear*5.)).b);
  float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.06);c+=vec3(-.006,.004,.004)*(1.-l);
  c*=1.-smoothstep(.12,.62,r)*(.45+fear*.4);c+=(h(v*vec2(913.,517.)+fract(t))-.5)*.028;c.r+=fear*r*.22;gl_FragColor=vec4(c,1.);}`,
});
comp.addPass(new T.RenderPass(scene, cam)); comp.addPass(bloom); comp.addPass(new T.OutputPass()); comp.addPass(grade);
let detail = 1, slow = 0, seen = 0;
// Slow device: draw fewer pixels first, then drop the glow. Checked over about 40 frames at a time.
function pace(ms) { if (ms > 250 || document.hidden) return; slow += ms; if (++seen < 40) return; const avg = slow / seen; slow = seen = 0; if (avg > 26 && detail > .5) { detail = Math.max(.5, detail - .15); if (detail <= .7) bloom.enabled = false; size(); } }
function size() { const w = innerWidth, h = innerHeight; cam.aspect = w / h; cam.fov = w < h ? 78 : 66; cam.updateProjectionMatrix(); const pr = Math.min(devicePixelRatio || 1, touch ? 1.25 : 1.5) * detail; gl.setPixelRatio(pr); gl.setSize(w, h, false); comp.setPixelRatio(pr); comp.setSize(w, h); }
addEventListener('resize', size); size();

const torch = new T.SpotLight(0xffe6bd, 0, 19, .5, .55, 1.25); torch.position.set(.18, -.16, 0); torch.target.position.set(0, -.04, -1); cam.add(torch, torch.target); scene.add(cam);
torch.castShadow = !touch; torch.shadow.mapSize.set(1024, 1024); torch.shadow.camera.near = .3; torch.shadow.bias = -.0015; torch.shadow.normalBias = .02;

// ---------- Zozo ----------
function makeZozo() {
  const g = new T.Group(), skin = new T.MeshStandardMaterial({ color: 0x0d0a0b, roughness: .95, side: T.DoubleSide }), bone = new T.MeshStandardMaterial({ color: 0x1b1414, roughness: .7 });
  const robe = new T.LatheGeometry([[.36, 0], [.3, .35], [.22, .9], [.2, 1.35], [.27, 1.72], [.2, 1.9], [.07, 1.98]].map(p => new T.Vector2(...p)), 22), p = robe.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i), f = 1 + Math.sin(a * 7) * .13 * (1 - y / 2.2); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f * .8); if (y < .1) p.setY(i, .08 + Math.abs(Math.sin(a * 5.5)) * .3); } robe.computeVertexNormals();
  const head = new T.Mesh(new T.SphereGeometry(.15, 20, 16), bone); head.scale.set(.82, 1.5, .95); head.position.set(0, 2.14, .1);
  const jaw = new T.Mesh(new T.SphereGeometry(.075, 14, 10), new T.MeshBasicMaterial({ color: 0x000000 })); jaw.scale.set(.75, 1.5, .5); jaw.position.set(0, 2.03, .205);
  const eye = new T.MeshBasicMaterial({ color: new T.Color(6, .35, .2) }), eyes = [-.052, .052].map(x => { const e = new T.Mesh(new T.SphereGeometry(.017, 10, 8), eye); e.position.set(x, 2.19, .232); return e; });
  const arms = [-1, 1].map(s => { const a = new T.Group(); a.position.set(s * .24, 1.76, .05); const up = new T.Mesh(new T.CylinderGeometry(.04, .028, .72, 8), skin); up.position.y = -.36; const fore = new T.Group(); fore.position.y = -.72; const f = new T.Mesh(new T.CylinderGeometry(.027, .02, .66, 8), bone); f.position.y = -.33; fore.add(f);
    for (let k = -1.5; k < 2; k++) { const c = new T.Mesh(new T.ConeGeometry(.01, .24, 5), bone); c.position.set(k * .02, -.76, .02); c.rotation.set(Math.PI + .25, 0, k * .13); fore.add(c); } fore.rotation.x = -.6; a.add(up, fore); a.rotation.z = s * .13; g.add(a); return a; });
  const l = new T.PointLight(0xff1a10, 3.2, 4.5, 1.6); l.position.set(0, 2.2, .7);
  const m = new T.Mesh(robe, skin); g.add(m, head, jaw, ...eyes, l); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.visible = false; scene.add(g);
  return { g, arms, head, x: 0, z: 0, yaw: 0 };
}
const zozo = makeZozo(), LAIR = [12.4, -19.8];

// ---------- keys ----------
const keyMat = new T.MeshStandardMaterial({ color: 0xffc24a, metalness: .75, roughness: .3, emissive: 0xc87a10, emissiveIntensity: .7 });
const keys = [0, 1, 2].map(() => {
  const g = new T.Group(), ring = new T.Mesh(new T.TorusGeometry(.055, .014, 8, 22), keyMat), rod = new T.Mesh(new T.CylinderGeometry(.011, .011, .2, 8), keyMat); rod.position.y = -.155; g.add(ring, rod);
  [-.2, -.24].forEach(y => { const t = new T.Mesh(new T.BoxGeometry(.05, .018, .014), keyMat); t.position.set(.03, y, 0); g.add(t); });
  if (!touch) g.add(new T.PointLight(0xffb84a, 1.6, 3.6, 1.7)); g.visible = false; scene.add(g); return { g, got: false, x: 0, z: 0 };
});

// ---------- state ----------
const START = { x: 0, z: 11.6 }, EXIT = { x: 0, z: 13.4 }, BOOK = { x: 0, z: -18.1 }, R = .34;
const me = { x: START.x, z: START.z, yaw: 0, pitch: 0, bob: 0 };
const S = window.SOUND;
let stamina = 1, winded = false, running = false, stride = 0, flash = 0, boltAt = 4, bolts = [];
let mode = 'menu', open = false, dark = 0, light = false, fear = 0, spots = [0, 1, 2], caughtAt = 0;
const got = () => keys.filter(k => k.got).length, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const say = (o, s) => { if (o) $('#objtext').textContent = o; if (s) $('#status').textContent = s; };
function hud() { $('#keys').textContent = open ? `Keys ${got()} of 3` : ''; world.sign.material.map = world.signs[open && got() === 3 ? 1 : 0]; world.signLight.color.set(open && got() === 3 ? 0x3dff90 : 0xff3a24); }
function place(list) { spots = list; keys.forEach((k, i) => { [k.x, k.z] = world.keySpots[list[i]]; k.g.position.set(k.x, 1.05, k.z); }); }
function reset() {
  const a = world.keySpots.map((_, i) => i); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  place(a.slice(0, 3)); keys.forEach(k => { k.got = false; k.g.visible = false; }); open = false; dark = 0; [zozo.x, zozo.z] = LAIR; zozo.g.visible = false; world.lid.rotation.z = 0;
}
function spawn() {
  Object.assign(me, { x: START.x + (net.role ? Math.random() * 1.6 - .8 : 0), z: START.z, yaw: 0, pitch: 0 }); mode = 'play'; fear = 0; stamina = 1; winded = false; light = open; body.classList.add('playing'); $('#scare').classList.remove('on');
  if (net.role !== 'guest' && open && dist(zozo, START) < 12) [zozo.x, zozo.z] = LAIR;
  if (open) say(got() === 3 ? 'The exit is unlocked. Run!' : 'Find 3 keys. Avoid Zozo.', 'It knows you are here.'); else say('Find the forbidden book.', 'The book is waiting.');
  hud(); hint(touch ? 'Drag to look around' : 'WASD to move, Shift to run, mouse to look, F for flashlight', 7); lock();
}
function openBook() { if (open) return; open = true; S.book(); boltAt = 0; light = true; keys.forEach(k => k.g.visible = !k.got); zozo.g.visible = true; [zozo.x, zozo.z] = LAIR; say('Find 3 keys. Avoid Zozo.', 'Something woke up.'); hud(); }
function takeKey(i) { const k = keys[i]; if (!k || k.got || !open) return; k.got = true; k.g.visible = false; S.key(); if (got() === 3) say('The exit is unlocked. Run!', 'It is getting faster.'); hud(); }
function target() {
  if (mode !== 'play') return null;
  if (!open && dist(me, BOOK) < 1.7) return { a: 'book', text: 'Open the book' };
  const i = open ? keys.findIndex(k => !k.got && dist(me, k) < 1.5) : -1; if (i >= 0) return { a: 'key', i, text: 'Take the key' };
  if (dist(me, EXIT) < 1.7) return open && got() === 3 ? { a: 'exit', text: 'Escape' } : { text: 'Locked. It needs 3 keys.' };
  return null;
}
function interact() {
  const t = target(); if (t && !t.a) S.locked(); if (!t || !t.a) return;
  if (t.a === 'exit') { S.escape(); mode = 'menu'; body.classList.remove('playing'); if (document.pointerLockElement) document.exitPointerLock(); $('#title').innerHTML = 'You <br>escaped'; $('#intro').textContent = 'For now. The book is still open, and it has found a new reader.'; $('#solo').textContent = 'Play again'; return; }
  if (t.a === 'book') openBook(); else takeKey(t.i);
  if (net.role === 'guest') send(net.host, { t: 'a', a: t.a, i: t.i });
}
function caught() { mode = 'caught'; caughtAt = performance.now(); fear = 1; S.caught(); if (document.pointerLockElement) document.exitPointerLock(); setTimeout(() => { if (mode === 'caught') $('#scare').classList.add('on'); }, 850); }

// ---------- controls ----------
const held = {}, joy = { x: 0, y: 0 }; let hintText = '', hintTill = 0;
const hint = (s, sec) => { hintText = s; hintTill = performance.now() + sec * 1000; };
const lock = () => { if (!touch && cv.requestPointerLock) { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } };
const typing = e => e.target instanceof HTMLInputElement;
addEventListener('keydown', e => { if (typing(e)) return; const k = e.key.toLowerCase(); if (k.startsWith('arrow') || k === ' ') e.preventDefault(); if (!e.repeat && mode === 'play') { if (k === 'e') interact(); if (k === 'f') lamp(); } if (!e.repeat && k === 'm') mute(); held[k] = true; });
addEventListener('keyup', e => { held[e.key.toLowerCase()] = false; });
addEventListener('blur', () => { for (const k in held) held[k] = false; });
const look = (dx, dy, s) => { me.yaw -= dx * s; me.pitch = Math.max(-1.25, Math.min(1.25, me.pitch - dy * s)); };
addEventListener('mousemove', e => { if (mode === 'play' && document.pointerLockElement === cv) look(e.movementX, e.movementY, .0022); });
let drag = null;
cv.addEventListener('pointerdown', e => { if (mode !== 'play') return; if (e.pointerType === 'mouse') lock(); drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id || mode !== 'play' || document.pointerLockElement) return; look(e.clientX - drag.x, e.clientY - drag.y, .0052); drag.x = e.clientX; drag.y = e.clientY; });
['pointerup', 'pointercancel'].forEach(n => addEventListener(n, e => { if (drag && e.pointerId === drag.id) drag = null; }));
const stick = $('#stick'), knob = $('#knob'); let sid = null;
const knobAt = () => { knob.style.transform = `translate(${joy.x * 38}px,${joy.y * 38}px)`; };
const stickMove = e => { const r = stick.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, m = Math.hypot(x, y) || 1, q = Math.min(1, m / 42); joy.x = x / m * q; joy.y = y / m * q; knobAt(); };
stick.addEventListener('pointerdown', e => { sid = e.pointerId; stick.setPointerCapture(sid); stickMove(e); }); stick.addEventListener('pointermove', e => { if (e.pointerId === sid) stickMove(e); });
['pointerup', 'pointercancel'].forEach(n => stick.addEventListener(n, () => { sid = null; joy.x = joy.y = 0; knobAt(); }));
$('#use').onclick = interact; $('#lamp').onclick = lamp; $('#mute').onclick = mute;
function lamp() { light = !light; S.click(); }
function mute() { $('#mute').textContent = S.toggle() ? 'Sound: on' : 'Sound: off'; }
const run = $('#run'); run.addEventListener('pointerdown', e => { run.setPointerCapture(e.pointerId); held.shift = true; }); ['pointerup', 'pointercancel'].forEach(n => run.addEventListener(n, () => { held.shift = false; }));
addEventListener('click', () => S.start());
$('#solo').onclick = () => { S.start(); leave(); reset(); spawn(); };
$('#again').onclick = () => { if (!net.role) reset(); if (net.role === 'guest') send(net.host, { t: 'r' }); spawn(); };

// ---------- walls and Zozo's route ----------
const blocked = (x, z, r) => x < ROOM.x0 + r || x > ROOM.x1 - r || z < ROOM.z0 + r || z > ROOM.z1 - r || world.solids.some(s => x > s.x0 - r && x < s.x1 + r && z > s.z0 - r && z < s.z1 + r);
function step(o, dx, dz, r) { if (!blocked(o.x + dx, o.z, r)) o.x += dx; if (!blocked(o.x, o.z + dz, r)) o.z += dz; }
const C = .5, GW = Math.round((ROOM.x1 - ROOM.x0) / C), GD = Math.round((ROOM.z1 - ROOM.z0) / C), solid = new Uint8Array(GW * GD), field = new Int16Array(GW * GD), queue = new Int32Array(GW * GD);
const cx = i => ROOM.x0 + (i + .5) * C, cz = j => ROOM.z0 + (j + .5) * C, cell = (x, z) => { const i = Math.max(0, Math.min(GW - 1, Math.floor((x - ROOM.x0) / C))), j = Math.max(0, Math.min(GD - 1, Math.floor((z - ROOM.z0) / C))); return j * GW + i; };
for (let j = 0; j < GD; j++) for (let i = 0; i < GW; i++) solid[j * GW + i] = blocked(cx(i), cz(j), .3) ? 1 : 0;
const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
function flood(x, z) { // steps from every floor cell to (x, z), around the bookcases
  field.fill(-1); let a = 0, b = 0; const s = cell(x, z); field[s] = 0; queue[b++] = s;
  while (a < b) { const c = queue[a++], i = c % GW, j = (c / GW) | 0; for (let n = 0; n < 4; n++) { const p = i + N8[n][0], q = j + N8[n][1], k = q * GW + p; if (p < 0 || q < 0 || p >= GW || q >= GD || field[k] >= 0 || solid[k]) continue; field[k] = field[c] + 1; queue[b++] = k; } }
}
let floodAt = 0;
function hunt(dt, now) {
  const prey = [...(mode === 'play' ? [me] : []), ...Object.values(net.others).filter(o => o.alive)]; if (!prey.length) return;
  const p = prey.reduce((a, b) => dist(a, zozo) < dist(b, zozo) ? a : b); if (now - floodAt > 200) { floodAt = now; flood(p.x, p.z); }
  let tx = p.x, tz = p.z; const c = cell(zozo.x, zozo.z), i = c % GW, j = (c / GW) | 0;
  if (dist(p, zozo) > 1.1) {
    let best = 1e9; for (const [dx, dz] of N8) { const a = i + dx, b = j + dz, k = b * GW + a; if (a < 0 || b < 0 || a >= GW || b >= GD || field[k] < 0 || (dx && dz && (solid[j * GW + a] || solid[b * GW + i]))) continue; const f = field[k] + (dx && dz ? -.4 : 0); if (f < best) { best = f; tx = cx(a); tz = cz(b); } }
  }
  const dx = tx - zozo.x, dz = tz - zozo.z, d = Math.hypot(dx, dz) || 1, v = [2.3, 2.7, 3.1, 3.5][got()] * dt; zozo.x += dx / d * Math.min(v, d); zozo.z += dz / d * Math.min(v, d);
}

// ---------- online rooms: the host runs Zozo and shares the state, friends send where they are ----------
const net = { role: null, peer: null, host: null, guests: [], others: {}, sent: 0 }, PREFIX = 'the-cursed-library-v3-';
const note = s => { $('#net').textContent = s; }, send = (c, d) => { if (c && c.open) c.send(d); }, num = v => typeof v === 'number' && isFinite(v);
function avatar() { const g = new T.Group(), m = new T.MeshStandardMaterial({ color: 0x34506e, roughness: .8 }), b = new T.Mesh(new T.CapsuleGeometry(.2, .75, 6, 14), m), h = new T.Mesh(new T.SphereGeometry(.13, 16, 12), new T.MeshStandardMaterial({ color: 0xb98a6c })), l = new T.PointLight(0xffe2b0, 1.8, 4, 1.6); b.position.y = .85; h.position.y = 1.58; l.position.set(0, 1.3, -.5); g.add(b, h, l); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(g); return g; }
function see(id, x, z, yaw, alive) { if (!num(x) || !num(z) || !num(yaw)) return; const o = net.others[id] || (net.others[id] = { g: avatar(), x, z }); o.x = x; o.z = z; o.yaw = yaw; o.alive = !!alive; count(); }
function forget(id) { const o = net.others[id]; if (o) { scene.remove(o.g); delete net.others[id]; } count(); }
function count() { const n = Object.keys(net.others).length; $('#players').textContent = net.role ? `Room ${net.code}, ${n ? `${n + 1} players` : 'waiting for friends'}` : ''; }
function leave() { if (net.peer) { const p = net.peer; net.peer = null; p.destroy(); } Object.keys(net.others).forEach(forget); Object.assign(net, { role: null, host: null, guests: [] }); count(); note(''); }
const ERR = { 'peer-unavailable': 'No room with that code. Check it with your friend.', network: 'Could not reach the room service. Check your internet.', 'browser-incompatible': 'This browser cannot do online rooms.' };
function start(role, code) {
  if (!window.Peer) { note('Online rooms could not load. You can still play solo.'); return; }
  leave(); const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; net.code = code || Array.from({ length: 5 }, () => L[Math.floor(Math.random() * L.length)]).join('');
  note(role === 'host' ? 'Opening a room…' : 'Joining…'); const p = net.peer = role === 'host' ? new Peer(PREFIX + net.code) : new Peer();
  p.on('error', e => { if (net.peer !== p) return; if (e.type === 'unavailable-id' && role === 'host') return start('host'); if (net.role && e.type !== 'peer-unavailable') return hint('Connection trouble', 4); leave(); note(ERR[e.type] || 'The room could not be opened. Try again.'); });
  p.on('open', () => {
    if (net.peer !== p) return;
    if (role === 'host') { net.role = 'host'; reset(); spawn(); count(); hint(`Room code ${net.code}. Share it with friends.`, 14); return; }
    const c = net.host = p.connect(PREFIX + net.code, { reliable: true });
    c.on('data', d => { if (net.peer !== p || !d) return; net.heard = performance.now(); if (d.t === 's') guestState(d); });
    c.on('close', () => { if (net.peer === p) hostGone(); });
  });
  if (role === 'host') p.on('connection', c => {
    c.on('open', () => net.guests.push(c));
    c.on('data', d => { if (!d) return; c.heard = performance.now(); if (d.t === 'p') see(c.peer, d.x, d.z, d.w, d.l); if (d.t === 'a') d.a === 'book' ? openBook() : takeKey(d.i); if (d.t === 'r' && dist(zozo, START) < 12) [zozo.x, zozo.z] = LAIR; });
    c.on('close', () => { net.guests = net.guests.filter(g => g !== c); forget(c.peer); });
  });
}
function hostGone() { leave(); mode = 'menu'; body.classList.remove('playing'); $('#scare').classList.remove('on'); if (document.pointerLockElement) document.exitPointerLock(); note('The host left the room.'); }
// A closed tab or lost connection does not always say goodbye, so silence counts as leaving.
setInterval(() => { const n = performance.now(); if (net.role === 'guest' && n - net.heard > 8000) hostGone(); if (net.role === 'host') net.guests.slice().forEach(c => { if (n - (c.heard || n) > 8000) c.close(); }); }, 1000);
addEventListener('pagehide', () => { if (net.peer) net.peer.destroy(); });
function guestState(d) {
  if (!Array.isArray(d.k) || !Array.isArray(d.g) || !Array.isArray(d.z) || !Array.isArray(d.p) || !d.k.every(i => world.keySpots[i]) || d.k.length !== 3) return;
  if (!net.role) { net.role = 'guest'; reset(); place(d.k); spawn(); count(); note(''); }
  if (d.k.join() !== spots.join()) { reset(); place(d.k); spawn(); }
  if (d.o) openBook(); d.g.forEach((v, i) => { if (v) takeKey(i); });
  if (num(d.z[0]) && num(d.z[1])) { zozo.tx = d.z[0]; zozo.tz = d.z[1]; }
  const ids = new Set(); d.p.forEach(([id, x, z, w, l]) => { if (id !== net.peer.id) { ids.add(String(id)); see(String(id), x, z, w, l); } }); Object.keys(net.others).forEach(i => { if (!ids.has(i)) forget(i); });
}
function sync(now) {
  if (!net.role || now - net.sent < 70) return; net.sent = now; const mine = [me.x, me.z, me.yaw, mode === 'play'];
  if (net.role === 'guest') send(net.host, { t: 'p', x: mine[0], z: mine[1], w: mine[2], l: mine[3] });
  else { const s = { t: 's', o: open, k: spots, g: keys.map(k => k.got), z: [zozo.x, zozo.z], p: [['host', ...mine], ...Object.entries(net.others).map(([id, o]) => [id, o.x, o.z, o.yaw, o.alive])] }; net.guests.forEach(c => send(c, s)); }
}
$('#create').onclick = () => start('host');
const join = () => { const v = $('#code').value.trim().toUpperCase(); v ? start('guest', v) : note('Enter a room code first.'); };
$('#join').onclick = join; $('#code').onkeydown = e => { if (e.key === 'Enter') join(); };

// ---------- every frame ----------
let last = performance.now();
function update(dt, now) {
  const time = now / 1000; let moving = 0;
  if (mode === 'play') {
    const turn = (held.arrowleft ? 1 : 0) - (held.arrowright ? 1 : 0); me.yaw += turn * 2.1 * dt;
    let x = (held.d ? 1 : 0) - (held.a ? 1 : 0) + joy.x, y = (held.s || held.arrowdown ? 1 : 0) - (held.w || held.arrowup ? 1 : 0) + joy.y; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } moving = Math.min(1, m);
    const s = Math.sin(me.yaw), c = Math.cos(me.yaw); if (winded && stamina > .3) winded = false; running = !!held.shift && moving > .1 && !winded;
    stamina = Math.max(0, Math.min(1, stamina + (running ? -dt / 4.5 : dt / 7))); if (stamina === 0) winded = true; const v = (running ? 5 : 3.3) * dt; step(me, (x * c + y * s) * v, (-x * s + y * c) * v, R); me.bob += moving * dt * (running ? 12.5 : 8.6); stride += moving * v; if (stride > (running ? 1.9 : 1.45)) { stride = 0; S.step(running); }
  }
  if (open) {
    if (net.role !== 'guest') hunt(dt, now); else if (num(zozo.tx)) { const k = Math.min(1, dt * 9); zozo.x += (zozo.tx - zozo.x) * k; zozo.z += (zozo.tz - zozo.z) * k; }
    const px = zozo.px ?? zozo.x, pz = zozo.pz ?? zozo.z, d = dist(me, zozo), face = d < 3 && mode !== 'menu' ? Math.atan2(me.x - zozo.x, me.z - zozo.z) : Math.hypot(zozo.x - px, zozo.z - pz) > .001 ? Math.atan2(zozo.x - px, zozo.z - pz) : zozo.yaw;
    zozo.yaw += Math.atan2(Math.sin(face - zozo.yaw), Math.cos(face - zozo.yaw)) * Math.min(1, dt * 7); zozo.px = zozo.x; zozo.pz = zozo.z;
    zozo.g.position.set(zozo.x, Math.sin(time * 2.3) * .03, zozo.z); zozo.g.rotation.set(.07, zozo.yaw, Math.sin(time * 1.7) * .035); const reach = Math.max(0, 1 - d / 5); zozo.arms.forEach((a, i) => { a.rotation.x = -.25 - reach * 1.05 + Math.sin(time * 2.6 + i * 2.4) * .12; }); zozo.head.rotation.z = Math.sin(time * 9) * .06 * (1 + reach * 3);
    if (mode === 'play') { fear += (Math.max(0, 1 - d / 8) * .8 - fear) * Math.min(1, dt * 4); if (d < .95) caught(); }
  } else fear *= .95;
  dark += ((open ? 1 : 0) - dark) * Math.min(1, dt * 1.1); world.lid.rotation.z += ((open ? 2.7 : 0) - world.lid.rotation.z) * Math.min(1, dt * 2.5); 
  if (time > boltAt) { bolts = [time, time + .11, time + .2 + Math.random() * .25]; boltAt = time + 9 + Math.random() * 17; S.thunder(Math.random()); }
  flash = 0; bolts.forEach((b, i) => { const a = time - b; if (a >= 0 && a < 1) flash = Math.max(flash, Math.exp(-a * (i === 2 ? 5 : 16)) * (i === 1 ? .45 : 1)); }); if (calm) flash *= .3; world.mood(dark, time, flash);
  S.frame({ x: cam.position.x, z: cam.position.z, yaw: me.yaw, zx: zozo.x, zz: zozo.z, awake: open, fear, playing: mode === 'play' }); $('#stamina').style.transform = `scaleX(${stamina})`; $('#wind').style.opacity = stamina < .995 ? 1 : 0;
  keys.forEach((k, i) => { k.g.rotation.y = time * 1.4 + i; k.g.position.y = 1.05 + Math.sin(time * 1.8 + i) * .05; });
  for (const id in net.others) { const o = net.others[id], k = Math.min(1, dt * 10); o.g.position.x += (o.x - o.g.position.x) * k; o.g.position.z += (o.z - o.g.position.z) * k; o.g.rotation.y = o.yaw; o.g.visible = o.alive; }
  if (mode === 'menu') { cam.position.set(.1 + Math.sin(time * .13) * .22, 1.6, 11.35 + Math.sin(time * .09) * .25); cam.rotation.set(-.015, Math.sin(time * .11) * .035, 0, 'YXZ'); torch.intensity = 0; }
  else {
    if (mode === 'caught') { const a = Math.atan2(-(zozo.x - me.x), -(zozo.z - me.z)); me.yaw += Math.atan2(Math.sin(a - me.yaw), Math.cos(a - me.yaw)) * Math.min(1, dt * 14); me.pitch += (.3 - me.pitch) * Math.min(1, dt * 12); }
    const sh = mode === 'caught' ? Math.max(0, 1 - (now - caughtAt) / 1400) * .05 : fear * .006;
    cam.position.set(me.x + (Math.random() - .5) * sh, 1.6 + Math.sin(me.bob) * .028 * moving + (Math.random() - .5) * sh, me.z); cam.rotation.set(me.pitch, me.yaw, Math.sin(me.bob / 2) * .004 * moving, 'YXZ');
    const flick = fear > .35 && Math.random() < fear * .22 ? .35 : 1; torch.intensity = light ? 34 * flick : 0;
  }
  const t = target(); $('#prompt').textContent = t ? (t.a && !touch ? `E: ${t.text}` : t.text) : now < hintTill ? hintText : '';
  grade.uniforms.t.value = time % 10; grade.uniforms.fear.value = fear; sync(now);
}
reset(); hud();
function frame(now) { requestAnimationFrame(frame); pace(now - last); const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now; update(dt, now); comp.render(); }
requestAnimationFrame(frame);
// Rooms keep running when the host switches tab, where browsers stop drawing frames.
setInterval(() => { const n = performance.now(); if (net.role && n - last > 300) { const dt = Math.min(1, (n - last) / 1000); last = n; for (let i = 0; i < 20; i++) update(dt / 20, n); } }, 250);
if (location.hash.startsWith('#debug')) window.TCL = { me, zozo, keys, net, world, hunt, update, blocked, state: () => ({ mode, open, dark, light, got: got(), fear }), look: o => { if (o.calmStorm) { boltAt = 1e9; bolts = []; } if (o.bolt) bolts = [1e9, 1e9, performance.now() / 1000 + o.bolt]; }, set: o => { if ('mode' in o) mode = o.mode; if ('dark' in o) dark = o.dark; if ('light' in o) light = o.light; }, info: () => gl.info };
})();
