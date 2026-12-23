// Verbindet Spielzustand, Modelle (G.M) und Effekte (G.createEffects): Kamera, Figuren, Balken, Marken, Auswahl, Porträts.
// Verändert den Spielzustand nie, außer S.fx zu leeren.
{
const K = G.K, PI = Math.PI, W = G.CFG.W, H = G.CFG.H;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const FIG = 1.38;          // Figuren größer, als ein Feld nahelegt, damit man sie aus der Ferne erkennt
const _v = new THREE.Vector3();

// ---------- Modelle holen, mit schlichtem Ersatz, falls eine Datei fehlt oder ein Modell scheitert ----------
const warned = {};
function plain(id, color, o = {}) {
  const m = K.make('ersatz-' + id, () => { const h = K.human({ coat: K.tint(color), ...o }); K.add(K.rig(h).handR, 'box', K.PAL.iron, [0, .2, 0], [.04, .5, .04]); return h; });
  m.userData.style = 'swing'; m.userData.height = 1.1; return m;
}
function getModel(kind, key, lvl) {
  const fn = G.M && G.M[kind];
  if (fn) try { const m = fn(key, lvl); if (m) return m; } catch (e) { if (!warned[key]) { warned[key] = 1; console.error('Modell ' + key + ' fehlerhaft, Ersatz wird gezeigt:', e); } }
  if (kind === 'unit') { const p = G.parts(key); return plain(key, G.CLASSES[p[0]].color, p[1] ? { coat2: K.tint(G.CLASSES[p[1]].color) } : {}); }
  if (kind === 'enemy') return plain(key, G.ENEMIES[key].color);
  if (key === 'wall' || key === 'pavese') { const m = K.make('ersatz-' + key, () => { const r = K.node(null, 'root'); K.add(r, 'box', key === 'wall' ? K.PAL.bone : K.PAL.wood, [0, .4, 0], [.14, .8, .8]); return r; }); m.userData.height = .85; return m; }
  return plain(key, key === 'shadow' ? 0x2a2433 : K.PAL.bone, key === 'patch' ? { bulk: 1.4 } : {});
}
function plainWorld() {
  const group = new THREE.Group(), g = new THREE.PlaneGeometry(70, 50, 210, 150); g.rotateX(-PI / 2); g.translate(11, 0, 0);
  const p = g.attributes.position, col = [], a = new THREE.Color(K.PAL.grassLow), b = new THREE.Color(K.PAL.grassHigh), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const y = G.height(p.getX(i), p.getZ(i)); p.setY(i, y); c.copy(a).lerp(b, clamp((y + .3) / 2.3, 0, 1)); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); m.receiveShadow = true; group.add(m);
  for (const [x, z] of G.ROCKS) K.add(group, 'rock', K.PAL.stone, [x + .5, G.height(x + .5, z + .5) + .25, z + .5], [.9, .9, .9]);
  K.add(group, 'box', K.PAL.stone, [22.6, 2.4, 4.5], [.8, 3, 11]); const sun = new THREE.DirectionalLight(0xe8d2b4, .95); sun.position.set(-14, 20, -8); group.add(sun, new THREE.HemisphereLight(0xaab8c6, 0x4b4438, .6));
  return { group, sun, update() {}, setGrid() {}, fog: null };
}
const plainFx = () => ({ play(l) { l.length = 0; }, update() {}, clear() {}, status() {}, links() {} });

// ---------- Zustandsfarben: Varianten des einen Figurenmaterials ----------
const LIFT = 1.6; // Figuren stehen meist im Gegenlicht, etwas heller als die Landschaft heben sie sich ab
const TINT = { base: [1, 1, 1, 0, 0, 0], flash: [1.15, 1.1, 1.05, .2, .17, .14], dead: [.5, .48, .47, 0, 0, 0],
  temp: [.7, 1, .95, .06, .2, .18, .66], dying: [1, .65, .62, .2, .03, .04, .82], shade: [1, 1, 1, .02, .01, .05, .8], ok: [.85, 1, .88, .08, .16, .09, .65], bad: [1, .5, .45, .3, .03, .02, .6], fuse: [1, .95, .75, .22, .17, .06, .75] };
// Farbwirkung eines Zustands als { mul, add }: gilt für Einzelmodelle und Trupps gleichermaßen
const looks = {};
const look = (st, side = 'a') => looks[st + side] || (looks[st + side] = (() => { const t = TINT[st]; const mul = [t[0] * LIFT, t[1] * LIFT, t[2] * LIFT], add = st === 'base' ? FILL[side] : [t[3], t[4], t[5]];
  return Object.assign(new THREE.Color(...mul.map((v, i) => v * (1 + add[i] * 3))), { mul, add, opacity: t[6] || 1, state: st }); })()); // als Farbe direkt für Trupps nutzbar
const mats = {};
const FILL = { a: [.022, .038, .058], f: [.034, .027, .021] }; // schwaches Fülllicht: eigene Leute kühl, Gegner kaum merklich warm, damit ihre Modelle unterscheidbar bleiben
const mat = (st, side = 'a') => mats[st + side] || (mats[st + side] = (() => { const l = look(st, side), m = K.bodyMat.clone(); m.color.setRGB(...l.mul); m.emissive.setRGB(...l.add); if (l.opacity < 1) { m.transparent = true; m.opacity = l.opacity; } return m; })());

// ---------- Rechteck-Stapel für Balken und Bodenmarken: ein Zeichenaufruf je Stapel ----------
const SP = { solid: 0, dot: 1, ring: 2, dia: 3 };
function atlas() {
  const N = 128, cv = document.createElement('canvas'); cv.width = N * 4; cv.height = N; const x = cv.getContext('2d'); x.fillStyle = x.strokeStyle = '#fff';
  x.fillRect(0, 0, N, N);
  const g = x.createRadialGradient(192, 64, 0, 192, 64, 58); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,255,255,.65)'); g.addColorStop(.65, 'rgba(255,255,255,.18)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(132, 4, 120, 120);
  x.lineWidth = 6; x.beginPath(); x.arc(320, 64, 48, 0, 7); x.stroke();
  x.fillStyle = '#fff'; x.beginPath(); x.moveTo(448, 18); x.lineTo(486, 64); x.lineTo(448, 110); x.lineTo(410, 64); x.fill();
  const t = new THREE.CanvasTexture(cv); t.flipY = false; t.anisotropy = 4; return t;
}
const CR = new THREE.Vector3(1, 0, 0), CU = new THREE.Vector3(0, 1, 0), CF = new THREE.Vector3(0, 0, 1);
class Quads {
  constructor(scene, tex, max, depth, order) {
    this.max = max; this.n = 0; const g = this.g = new THREE.BufferGeometry();
    const A = (k, s) => { const a = new THREE.BufferAttribute(new Float32Array(max * 4 * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; };
    this.aP = A('position', 3); this.aU = A('uv', 2); this.aC = A('qcol', 4); this.P = this.aP.array; this.UV = this.aU.array; this.C = this.aC.array;
    const ix = new Uint32Array(max * 6); for (let i = 0; i < max; i++) ix.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6); g.setIndex(new THREE.BufferAttribute(ix, 1));
    const m = new THREE.ShaderMaterial({ uniforms: { t: { value: tex } }, transparent: true, depthWrite: false, depthTest: depth, side: THREE.DoubleSide,
      vertexShader: 'attribute vec4 qcol; varying vec4 c; varying vec2 u; void main(){ c = qcol; u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform sampler2D t; varying vec4 c; varying vec2 u; void main(){ gl_FragColor = vec4(c.rgb, c.a * texture2D(t, u).a); }' });
    const me = this.mesh = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = order; scene.add(me);
  }
  // vier Ecken: unten links, unten rechts, oben rechts, oben links
  quad(sp, x0, y0, z0, x1, y1, z1, x2, y2, z2, x3, y3, z3, r, g, b, a) {
    if (this.n >= this.max) return; const U = this.UV, P = this.P, C = this.C; let k = this.n * 8; const u = sp / 4, o = sp ? .002 : .06, v = sp ? .01 : .2;
    U[k] = U[k + 6] = u + o; U[k + 2] = U[k + 4] = u + .25 - o; U[k + 1] = U[k + 3] = 1 - v; U[k + 5] = U[k + 7] = v;
    k = this.n * 16; for (let i = 0; i < 4; i++, k += 4) { C[k] = r; C[k + 1] = g; C[k + 2] = b; C[k + 3] = a; }
    k = this.n * 12; P[k] = x0; P[k + 1] = y0; P[k + 2] = z0; P[k + 3] = x1; P[k + 4] = y1; P[k + 5] = z1; P[k + 6] = x2; P[k + 7] = y2; P[k + 8] = z2; P[k + 9] = x3; P[k + 10] = y3; P[k + 11] = z3; this.n++;
  }
  // zur Kamera gedreht; ox/oy verschieben in Bildrichtung
  bill(sp, x, y, z, w, h, c, a, ox = 0, oy = 0) {
    x += CR.x * ox + CU.x * oy; y += CR.y * ox + CU.y * oy; z += CR.z * ox + CU.z * oy; w /= 2; h /= 2;
    const ax = CR.x * w, ay = CR.y * w, az = CR.z * w, bx = CU.x * h, by = CU.y * h, bz = CU.z * h;
    this.quad(sp, x - ax - bx, y - ay - by, z - az - bz, x + ax - bx, y + ay - by, z + az - bz, x + ax + bx, y + ay + by, z + az + bz, x - ax + bx, y - ay + by, z - az + bz, c[0], c[1], c[2], a);
  }
  decal(sp, x, z, s, c, a) { // liegt auf dem Gelände, der Neigung angepasst
    const h = (i, j) => G.height(i, j) + .05; this.quad(sp, x - s, h(x - s, z + s), z + s, x + s, h(x + s, z + s), z + s, x + s, h(x + s, z - s), z - s, x - s, h(x - s, z - s), z - s, c[0], c[1], c[2], a);
  }
  circle(x, z, rad, w, c, a, seg = 48, up = .06) {
    let px, py, pz, qx, qy, qz; const i0 = Math.max(0, rad - w);
    for (let i = 0; i <= seg; i++) { const t = i / seg * PI * 2, co = Math.cos(t), s = Math.sin(t), ax = x + co * i0, az = z + s * i0, bx = x + co * rad, bz = z + s * rad, ay = G.height(ax, az) + up, by = G.height(bx, bz) + up; if (i) this.quad(0, px, py, pz, qx, qy, qz, bx, by, bz, ax, ay, az, c[0], c[1], c[2], a); px = ax; py = ay; pz = az; qx = bx; qy = by; qz = bz; }
  }
  patch(x0, z0, x1, z1, n, c, a, up = .06) {
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a0 = lerp(x0, x1, i / n), a1 = lerp(x0, x1, (i + 1) / n), b0 = lerp(z0, z1, j / n), b1 = lerp(z0, z1, (j + 1) / n); this.quad(0, a0, G.height(a0, b1) + up, b1, a1, G.height(a1, b1) + up, b1, a1, G.height(a1, b0) + up, b0, a0, G.height(a0, b0) + up, b0, c[0], c[1], c[2], a); }
  }
  flush() { this.g.setDrawRange(0, this.n * 6); this.mesh.visible = this.n > 0; for (const a of [this.aP, this.aU, this.aC]) { a.updateRange.count = this.n * 4 * a.itemSize; a.needsUpdate = true; } this.n = 0; }
}
const COL = { back: [.05, .04, .035], foe: [.72, .2, .15], ally: [.42, .64, .72], hurt: [.82, .58, .24], summon: [.52, .66, .61], pip: [.86, .7, .36], foeRing: [.74, .16, .1], allyRing: [.46, .68, .82], ghost: [.55, .76, .7], sel: [.92, .8, .52], ok: [.5, .76, .52], bad: [.8, .24, .17], join: [.92, .73, .32] };

// ---------- Ansicht ----------
G.createView = function (canvas, floatLayer) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { throw new Error('Die 3D-Darstellung konnte nicht starten: WebGL ist in diesem Browser nicht verfügbar oder abgeschaltet. Bitte Hardwarebeschleunigung aktivieren oder einen aktuellen Browser verwenden.'); }
  // Farbregel (siehe SCHNITTSTELLE.md): lineare Ausgabe ohne Tonwertkurve, Palettenfarben erscheinen so satt wie in K.PAL notiert
  renderer.outputEncoding = THREE.LinearEncoding; renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 1, 260);
  let world; try { world = G.M && G.M.world ? G.M.world() : plainWorld(); } catch (e) { console.error('Welt fehlerhaft, Ersatz wird gezeigt:', e); world = plainWorld(); }
  scene.add(world.group); const sun = world.sun;
  const project = (x, y, z) => { _v.set(x, y, z).project(cam); return { x: (_v.x + 1) / 2 * w, y: (1 - _v.y) / 2 * h, visible: _v.z < 1 && Math.abs(_v.x) < 1.1 && Math.abs(_v.y) < 1.1 }; };
  const FX = G.createEffects ? G.createEffects({ scene, floatLayer, project }) : plainFx();
  const CW = G.createCrowd ? G.createCrowd({ scene }) : null, squad = o => !!CW && CW.isSquad(o); // Trupps; ohne crowd.js Einzelfiguren
  const tex = atlas(), Qg = new Quads(scene, tex, 5000, true, 1), Qo = new Quads(scene, tex, 1500, false, 8);

  let S = null, w = 1, h = 1, ins = { top: 0, right: 0, bottom: 0, left: 0 }, yaw = 0, pitch = 0, zoomF = 1, panX = 0, panZ = 0, camDirty = true, ppu = 40;
  let T = 0, speed = 1, lastTime = 0, shake = 0, gridOn = false, gridWas = null, sel = null, drag = null, ghost = null, ghostId = '', omenKey = '', frameNo = 0, wasFight = false;
  const omen = { crows: 0, sway: 0 }, views = new Map(), pool = {}, corpses = [];
  function fog() { // Nebel hängt vom Kameraabstand ab: Feld bleibt klar, die Ferne versinkt
    const f = world.fog; if (!f) { scene.background = scene.background || new THREE.Color(0x7d8284); return; }
    if (f.isFog || f.isFogExp2) { scene.fog = f; scene.background = f.color; return; }
    const c = new THREE.Color(f.color ?? 0x7d8284); scene.background = c; scene.fog = scene.fog || new THREE.Fog(c, 1, 2);
    const d = cam.position.distanceTo(_v.set(11, 0, 4.5)), ref = f.ref ?? 32; scene.fog.near = Math.max(1, d + (f.near ?? 30) - ref); scene.fog.far = d + (f.far ?? 80) - ref;
  }

  // ----- Kamera: so weit weg, dass Feld und Burgtor in den freien Bereich passen -----
  const fitP = [], box = [0, 0, 0, 0]; const addFit = (x, z, dy) => fitP.push(new THREE.Vector3(x, G.height(x, z) + dy, z));
  function placeCam(dist) {
    const p = clamp(.68 + pitch + (w < h ? .15 : 0), .45, 1.25), cx = 11.6 + panX, cz = 4.4 + panZ;
    cam.position.set(cx + Math.sin(yaw) * Math.cos(p) * dist, .8 + Math.sin(p) * dist, cz + Math.cos(yaw) * Math.cos(p) * dist); cam.lookAt(cx, .8, cz); cam.updateMatrixWorld();
  }
  function measure() { box[0] = box[1] = 1e9; box[2] = box[3] = -1e9; for (const f of fitP) { _v.copy(f).project(cam); const x = (_v.x + 1) / 2 * w, y = (1 - _v.y) / 2 * h; box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y); } }
  function fitCam() {
    camDirty = false; const fw = Math.max(60, w - ins.left - ins.right - 8), fh = Math.max(60, h - ins.top - ins.bottom - 8), wide = fw / fh > 1.5, tall = fw / fh < .95; // hochkant: nur bebaubares Feld und Tor, der Waldrand wird angeschnitten
    fitP.length = 0; for (const x of [tall ? 6.8 : -.2, 10.5, 14, wide ? 23.4 : tall ? 21.6 : 22.6]) { addFit(x, 0, 1.6); addFit(x, 9.15, 0); } if (wide) addFit(22.4, 4.5, 3);
    cam.aspect = w / h; cam.clearViewOffset(); cam.updateProjectionMatrix();
    const px = panX, pz = panZ; panX = panZ = 0; let lo = 8, hi = 160;
    for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; placeCam(m); measure(); if (box[2] - box[0] > fw || box[3] - box[1] > fh) lo = m; else hi = m; }
    placeCam(hi); measure(); const sx = ins.left + 4 + fw / 2 - (box[0] + box[2]) / 2, sy = ins.top + 4 + fh / 2 - (box[1] + box[3]) / 2, lim = (1 - Math.min(1, zoomF)) * 1.6;
    panX = clamp(px, -11 * lim, 11 * lim); panZ = clamp(pz, -5 * lim, 5 * lim);
    placeCam(hi * zoomF); cam.setViewOffset(w, h, -sx, -sy, w, h); ppu = h / (2 * Math.tan(cam.fov * PI / 360) * hi * zoomF); fog();
  }
  let ratio = Math.min(1.75, window.devicePixelRatio || 1), slow = 0, seen = 0, degraded = 0;
  function resize() { const r = canvas.getBoundingClientRect(); w = Math.max(1, Math.round(r.width || innerWidth)); h = Math.max(1, Math.round(r.height || innerHeight)); renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); camDirty = true; }
  function quality(dt) { // hält die Bildrate auf schwachen Geräten: erst Auflösung, dann Schatten
    if (dt >= .1 || document.hidden) return; seen++; slow += dt; if (seen < 120) return; const avg = slow / seen; seen = slow = 0;
    if (avg > .03 && degraded < 2) { degraded++; if (degraded === 1) { ratio = Math.min(ratio, 1); resize(); } else if (sun && sun.shadow) { sun.shadow.mapSize.set(1024, 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } }
  }

  // ----- Figuren verwalten -----
  // Halter (Ort, Blickrichtung, Größe) > Modell (Pose, Liegen). Modelle werden nach Gebrauch wiederverwendet.
  function take(kind, key, lvl = 1) {
    const id = kind + key + lvl, p = pool[id]; let r = p && p.pop();
    if (!r) { const m = getModel(kind, key, lvl), root = new THREE.Group(), ms = []; root.add(m); m.traverse(o => { if (o.isMesh && !o.material.userData.glow) ms.push(o); }); r = { id, root, m, ms, own: ms.map(o => o.material), st: '', style: m.userData.style || 'swing', h: m.userData.height || 1.1, bar: m.userData.height || 1.1, fixed: key === 'wall' || key === 'pavese' };
      const j = m.userData.rig; r.man = !!(j && j.legL && j.head && !(G.ENEMIES[key] && G.ENEMIES[key].big)); if (r.man) r.bar = Math.min(r.bar, 1.25); } // Menschen: Balken über dem Kopf, nicht über der Waffenspitze
    r.root.visible = true; r.m.position.set(0, 0, 0); r.m.rotation.set(0, 0, 0); scene.add(r.root); return r;
  }
  const give = r => { if (!r) return; scene.remove(r.root); const p = pool[r.id] || (pool[r.id] = []); if (p.length < 12) p.push(r); };
  const paint = (r, st) => { if (r.st === st) return; r.st = st; for (let i = 0; i < r.ms.length; i++) if (r.own[i] === K.bodyMat) r.ms[i].material = mat(st, r.id.startsWith('enemy') ? 'f' : 'a'); };
  const tombs = [];
  const newTomb = () => { const t = tombs.pop() || K.make('grabstein', () => { const r = K.node(null, 'root'); K.add(r, 'box', K.PAL.stone, [0, .32, 0], [.46, .62, .13]); K.add(r, 'cyl', K.PAL.stone, [0, .63, 0], [.46, .13, .46], [PI / 2, 0, 0]); K.add(r, 'box', K.PAL.stoneDark, [0, .52, .07], [.05, .32, .02]); K.add(r, 'box', K.PAL.stoneDark, [0, .58, .07], [.2, .05, .02]); K.add(r, 'rock', K.PAL.mud, [0, 0, .25], [.6, .18, .7]); return r; }); t.scale.setScalar(1.2); scene.add(t); return t; };
  const dropTomb = v => { if (v.tomb) { scene.remove(v.tomb); tombs.push(v.tomb); v.tomb = null; } };
  const SQ = { x: 0, y: 0, z: 0, face: 0, walk: 0, t: 0, attack: 0, lvl: 1, ghost: false, dead: false, tint: null };
  function drawSquad(o, x, y, z, face, walk, t, attack, dead, tint, ghost = false) { SQ.x = x; SQ.y = y; SQ.z = z; SQ.face = face; SQ.walk = walk; SQ.t = t; SQ.attack = attack; SQ.lvl = o.lvl || 1; SQ.ghost = ghost; SQ.dead = dead; SQ.tint = tint; CW.squad(o, SQ); }
  const PO = { walk: 0, t: 0, attack: 0, style: 'swing' };
  function pose(r, walk, t, attack, lie, wobble) {
    PO.walk = walk; PO.t = t; PO.attack = attack; PO.style = r.style; const u = r.m.userData; if (u.animate) u.animate(r.m, PO); else K.pose(r.m, PO);
    r.m.rotation.x = -lie * PI / 2 * .96; r.m.rotation.z = wobble; r.m.position.y = lie * .1; r.m.position.z = lie * r.bar * .4;
  }
  function viewOf(o, kind, key, lvl) {
    const sq = squad(o), id = kind + key + lvl + (sq ? 's' : ''); let v = views.get(o.id);
    if (v && (v.o !== o || v.id !== id)) { give(v.r); dropTomb(v); views.delete(o.id); v = null; }
    if (!v) { v = { o, id, kind, sq, r: sq ? null : take(kind, key, lvl), x: o.x, z: o.z, y: 0, face: o.face ?? (kind === 'enemy' ? PI / 2 : -PI / 2), t: Math.random() * 9, mv: 0, lie: 0, hp: o.hp, fl: 0, sc: 0, pop: kind === 'enemy' ? 1 : 0, seen: 0, tomb: null, age: 0 }; views.set(o.id, v); }
    return v;
  }
  function draw(o, kind, key, dt, fdt) {
    const foe = kind === 'enemy', unit = kind === 'unit', fight = S.phase === 'fight', v = viewOf(o, kind, key, unit ? o.lvl : 1), r = v.r, sq = v.sq; v.seen = frameNo;
    // Ort und Blick weich nachführen; Sprünge schneller und im Bogen
    const dx = o.x - v.x, dz = o.z - v.z, d = Math.hypot(dx, dz), k = 1 - Math.exp(-(fight ? fdt : dt) * (d > 1 ? 22 : 15)); v.x += dx * k; v.z += dz * k;
    const vel = fdt > .0005 ? d * k / fdt : 0; v.mv += (Math.min(1, vel * 1.3) - v.mv) * Math.min(1, fdt * 10); v.t += fdt * (calm && v.mv < .1 ? 0 : .6 + Math.min(1, vel * .3));
    const want = fight ? o.face ?? (foe ? PI / 2 : -PI / 2) : -PI / 2; let df = (want - v.face) % (PI * 2); if (df > PI) df -= PI * 2; if (df < -PI) df += PI * 2; v.face += df * Math.min(1, dt * 12);
    if (o.hp < v.hp - o.maxHp * .012) v.fl = .11; v.hp = o.hp; v.fl = Math.max(0, v.fl - dt); v.pop = Math.min(1, v.pop + dt * 5);
    const lying = foe ? o.down > .45 : unit && !o.alive && !(o.grave > 0); v.lie += ((lying ? 1 : 0) - v.lie) * Math.min(1, dt * 9); if (v.lie < .01) v.lie = 0;
    const fusion = unit && G.parts(key).length > 1, chosen = unit && S.chosen && G.parts(key).includes(S.chosen);
    const size = sq ? 1 : (r.fixed ? 1.15 : o.big ? o.scale : (o.scale || 1) > 1 ? FIG + (o.scale - 1) * .7 : FIG * (o.scale || 1)) * (unit ? 1 + (o.lvl - 1) * .05 : 1) * (chosen ? 1.25 : 1); v.sc += (size - v.sc) * (v.sc ? Math.min(1, dt * 6) : 1); const sc = v.sc * (.6 + .4 * v.pop);
    v.y = G.height(v.x, v.z) + (d > .6 && !foe && fight ? Math.min(.8, d * .35) : 0); const ui = clamp(30 / ppu, 1, 1.9), tall = sq ? CW.height(o) : r.bar * sc, top = v.y + tall * (lying && !sq ? .5 : 1) + .14;
    if (r) { r.root.position.set(v.x, v.y, v.z); r.root.scale.setScalar(sc); r.root.rotation.y = r.fixed ? 0 : v.face; }
    if (o.grave > 0) { if (r) r.root.visible = false; if (!v.tomb) v.tomb = newTomb(); v.tomb.position.set(v.x, G.height(v.x, v.z), v.z); v.tomb.rotation.set(0, -.5, .06); } else { if (r) r.root.visible = true; dropTomb(v); }
    const up = o.alive || o.grave > 0; let st = 'base';
    if (unit && !o.alive || o.down > 0) st = 'dead'; else if (v.fl > 0) st = 'flash'; else if (key === 'shadow') st = 'shade'; else if (o.temp > 0) st = 'temp'; else if (o.dying > 0) st = 'dying';  // alles Weitere zeigt FX.status
    const hitA = fight ? clamp((o.anim || 0) / .3, 0, 1) : 0;
    if (sq) drawSquad(o, v.x, v.y, v.z, v.face, v.mv, v.t, hitA, unit && !o.alive || o.grave > 0 || o.down > 0, look(st, foe ? 'f' : 'a'));
    else { paint(r, st); pose(r, v.mv, v.t, hitA, v.lie, o.stun > 0 && !calm ? Math.sin(T * 5 + v.t) * .1 : 0); }
    const air = foe && o.fly && !sq ? 1.2 * sc : 0; FX.status(o, v.x, v.y + air, v.z, fdt, air ? .6 * sc : tall); // immer melden: Geschosse und Fäden lesen daraus ihre Lage
    if (!up || o.down > 0) return;
    // Bodenmarke: dünn und matt; eigene Leute kühl, Gegner dunkelrot, Fusionen mit schwachem Geisterschein
    const ms = sq ? .56 : .33 * Math.max(1, sc); if (fusion) Qg.decal(SP.dot, v.x, v.z, 1.05, COL.ghost, calm ? .24 : .24 + Math.sin(T * 1.6 + o.id) * .05);
    const mc = foe ? COL.foeRing : COL.allyRing; Qg.decal(SP.dot, v.x, v.z, ms * 1.5, mc, foe ? .6 : .42); Qg.decal(SP.ring, v.x, v.z, ms, mc, sq ? .7 : foe ? .95 : .85);
    if (o.grave > 0) return;
    const bw = (foe ? (o.boss ? 1.9 : o.big ? 1.15 : .56) : .64) * ui, bh = (o.boss ? .12 : .07) * ui, f = clamp(o.hp / o.maxHp, 0, 1);
    if (f < .999 || o === sel || unit && !fight) { Qo.bill(0, v.x, top, v.z, bw + .04 * ui, bh + .04 * ui, COL.back, .85); Qo.bill(0, v.x, top, v.z, bw * f, bh, foe ? COL.foe : f < .35 ? COL.hurt : unit ? COL.ally : COL.summon, 1, -bw * (1 - f) / 2); }
    if (unit) for (let i = 0; i < o.lvl; i++) { const ox = (i - (o.lvl - 1) / 2) * .17 * ui; Qo.bill(SP.dia, v.x, top, v.z, .21 * ui, .21 * ui, COL.back, .9, ox, .12 * ui); Qo.bill(SP.dia, v.x, top, v.z, .14 * ui, .14 * ui, COL.pip, 1, ox, .12 * ui); }
  }
  function sweep(dt) { // verschwundene Gegner fallen um und versinken, alles andere wird sofort frei
    for (const [id, v] of views) if (v.seen !== frameNo) { views.delete(id); dropTomb(v); if (v.sq) { if (v.kind === 'enemy' && S.phase === 'fight' && v.x < 20.9) drawSquad(v.o, v.x, v.y, v.z, v.face, 0, v.t, 0, true, look('dead')); } else if (v.kind === 'enemy' && S.phase === 'fight' && v.x < 20.6 && corpses.length < 24) { paint(v.r, 'dead'); corpses.push(v); } else give(v.r); }
    for (let i = corpses.length - 1; i >= 0; i--) { const v = corpses[i]; v.age += dt; const fly = G.ENEMIES[v.o.key].fly; if (fly) { v.y -= dt * 2; v.r.root.position.y = v.y; } else { v.lie = Math.min(1, v.lie + dt * 4.5); pose(v.r, 0, v.t, 0, v.lie, 0); v.r.root.position.y = v.y - Math.max(0, v.age - 1.5) * .5 * v.sc; } if (v.age > (fly ? .7 : 2.4)) { corpses.splice(i, 1); give(v.r); } }
  }

  // Reichweite: aus der Logik samt Gelände und Segen; Linie bleibt auch hinter Hügeln schwach sichtbar
  const rangeOf = (key, lvl, c, r, u) => { if (S.rangeAt) return S.rangeAt(key, lvl, c, r) || 0; return u ? (u.s || S.stats(u)).range : G.def(key).range; };
  function rangeRing(x, z, R, col) {
    if (!(R > 0)) return; const lw = .1 * clamp(30 / ppu, 1, 1.6);
    Qg.circle(x, z, R, R, col, .08, 72, .05); Qg.circle(x, z, R + lw * .5, lw * 2, COL.back, .35, 72, .055); Qg.circle(x, z, R, lw, col, .95, 72, .065); Qo.circle(x, z, R, lw * .6, col, .22, 72, .065);
  }
  const LAND = { hoehe: [[.95, .8, .42], .34], deckung: [[.55, .68, .8], .2], burg: [[.8, .5, .36], .18], weg: [[.3, .22, .15], .24] }; let landList = null;
  function terrainTint() {
    if (!G.terrain) return; if (!landList) { landList = []; for (let c = G.CFG.BUILD_MIN; c <= G.CFG.BUILD_MAX; c++) for (let r = 0; r < H; r++) { const t = G.canBuild(c, r) && G.terrain(c, r), l = t && LAND[t.key]; if (l) landList.push([c, r, l[0], t.key === 'hoehe' ? l[1] * clamp(.45 + ((t.range || 1) - 1) * 1.6, .45, 1) : l[1]]); } }
    for (const [c, r, col, a] of landList) Qg.patch(c + .06, r + .06, c + .94, r + .94, 2, col, a, .052);
  }
  function overlays(dt) {
    const show = gridOn || !!drag; if (show !== gridWas) { gridWas = show; world.setGrid(show); }
    if (sel && sel.c >= 0 && S.units.includes(sel)) { const v = views.get(sel.id); rangeRing(sel.c + .5, sel.r + .5, rangeOf(sel.key, sel.lvl, sel.c, sel.r, sel), COL.sel); if (v) Qg.circle(v.x, v.z, (v.sq ? .66 : .52) * (calm ? 1 : 1 + Math.sin(T * 4) * .05), .07, COL.sel, .95, 28, .08); }
    if (drag) terrainTint();
    const c = drag && drag.cell;
    if (c) {
      const col = drag.combine ? COL.join : drag.valid ? COL.ok : COL.bad, x = c.c + .5, z = c.r + .5, a = c.c, b = c.r; Qg.patch(a + .04, b + .04, a + .96, b + .96, 4, col, .35);
      Qg.patch(a, b, a + 1, b + .06, 4, col, .9, .07); Qg.patch(a, b + .94, a + 1, b + 1, 4, col, .9, .07); Qg.patch(a, b, a + .06, b + 1, 4, col, .9, .07); Qg.patch(a + .94, b, a + 1, b + 1, 4, col, .9, .07);
      if (drag.valid) rangeRing(x, z, rangeOf(drag.key, drag.lvl || 1, a, b), drag.combine ? COL.join : COL.sel); if (drag.combine) Qg.circle(x, z, .62 + (calm ? 0 : Math.sin(T * 6) * .07), .09, col, 1, 28, .08);
      const lvl = drag.lvl || 1, id = drag.key + lvl, st = drag.combine ? 'fuse' : drag.valid ? 'ok' : 'bad'; GE.key = drag.key; GE.lvl = lvl;
      if (squad(GE)) { drawSquad(GE, x, G.height(x, z) + (drag.combine ? .5 : .06), z, -PI / 2, 0, T, 0, false, look(st), st); return; }
      if (ghostId !== id) { if (ghost) give(ghost); ghost = take('unit', drag.key, lvl); ghostId = id; }
      ghost.root.position.set(x, G.height(x, z) + (drag.combine ? .55 : .12), z); ghost.root.rotation.y = -PI / 2; ghost.root.scale.setScalar(FIG * (1 + (lvl - 1) * .05)); paint(ghost, st); pose(ghost, 0, T, 0, 0, 0);
    } else if (ghost) { give(ghost); ghost = null; ghostId = ''; }
  }
  const GE = { id: 'geist', unit: 1, key: 'wache', lvl: 1, hp: 1, maxHp: 1, alive: true }; // Platzhalter für den gezogenen Trupp
  function readOmens() { // Zeichen des Waldes nur, wenn sich Welle oder Phase ändert
    const k = S.wave + S.phase; if (k === omenKey) return; omenKey = k; let l = []; try { l = S.preview() || []; } catch (e) { /* keine Vorschau, keine Zeichen */ }
    const has = x => l.some(e => e.key === x), prep = S.phase === 'prep' || S.phase === 'bless'; omen.crows = prep ? (has('kraehe') ? 12 : 0) + (l.some(e => e.much === 'viele') || l.length >= 4 ? 8 : 0) : 0; omen.sway = calm ? 0 : has('koenig') ? 1 : has('koloss') ? .7 : 0;
  }

  function clear() {
    for (const v of views.values()) { give(v.r); dropTomb(v); } views.clear(); for (const v of corpses) give(v.r); corpses.length = 0; if (ghost) { give(ghost); ghost = null; ghostId = ''; }
    sel = drag = null; omenKey = ''; shake = 0; FX.clear(); if (CW) CW.clear();
  }
  function frame(dt) {
    dt = clamp(+dt || 0, 0, .1); T += dt; frameNo++; if (camDirty) fitCam();
    if (S && S.phase === 'fight') { if (dt > 0) speed += (clamp((S.time - lastTime) / dt, 0, 5) - speed) * .25; } else speed = 1; if (S) lastTime = S.time || 0;
    if (S && CW && wasFight && S.phase !== 'fight') CW.clear(); wasFight = !!S && S.phase === 'fight'; // Schlachtfeld nach der Welle räumen
    const fdt = dt * (speed < .05 ? 0 : speed); // Bewegung und Effekte folgen dem Spieltempo (Pause, 2x, 4x)
    if (S) for (const f of S.fx) if (f.t === 'castle') shake = 1; else if (f.t === 'death' && f.scale > 1.8) shake = Math.max(shake, .5);
    shake = Math.max(0, shake - dt * 2.4); const ox = calm ? 0 : Math.sin(T * 61) * shake * .1, oy = calm ? 0 : Math.cos(T * 53) * shake * .08; cam.position.x += ox; cam.position.y += oy; cam.updateMatrixWorld(); cam.matrixWorld.extractBasis(CR, CU, CF);
    if (S) {
      readOmens(); if (CW) CW.begin(fdt); for (const u of S.units) if (u.c >= 0) draw(u, 'unit', u.key, dt, fdt); for (const a of S.allies) if (a.alive) draw(a, 'ally', a.kind, dt, fdt); for (const e of S.enemies) if (!e.gone) draw(e, 'enemy', e.key, dt, fdt);
      sweep(fdt); FX.play(S.fx); S.fx.length = 0; FX.links(S.enemies); overlays(dt); if (CW) CW.end();
    }
    world.update(T, omen); FX.update(fdt); Qg.flush(); Qo.flush(); renderer.render(scene, cam); cam.position.x -= ox; cam.position.y -= oy; quality(dt);
  }

  // ----- Auswahl mit der Maus: Strahl gegen G.height, kein Netz-Raycasting -----
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const local = (cx, cy) => { const r = canvas.getBoundingClientRect(); return [cx - r.left, cy - r.top]; };
  function pickCell(cx, cy) {
    if (camDirty) fitCam(); const [x, y] = local(cx, cy); if (x < 0 || y < 0 || x > w || y > h) return null; cam.updateMatrixWorld(); ndc.set(x / w * 2 - 1, 1 - y / h * 2); ray.setFromCamera(ndc, cam); const o = ray.ray.origin, d = ray.ray.direction; if (d.y >= -.01) return null;
    let p = (4.5 - o.y) / d.y; const end = (-1.5 - o.y) / d.y, at = q => o.y + d.y * q - G.height(o.x + d.x * q, o.z + d.z * q);
    for (let t = p; t < end; t += .1) { if (at(t) <= 0) { let a = p, b = t; for (let i = 0; i < 10; i++) { const m = (a + b) / 2; if (at(m) <= 0) b = m; else a = m; } const c = Math.floor(o.x + d.x * b), r = Math.floor(o.z + d.z * b); return c >= 0 && r >= 0 && c < W && r < H ? { c, r } : null; } p = t; }
    return null;
  }
  function pickUnit(cx, cy) {
    if (!S) return null; if (camDirty) fitCam(); const [x, y] = local(cx, cy); cam.updateMatrixWorld(); let best = null, bd = 1;
    for (const u of S.units) { if (u.c < 0) continue; const v = views.get(u.id), px = v ? v.x : u.x, pz = v ? v.z : u.z, y0 = G.height(px, pz), A = project(px, y0, pz), B = project(px, y0 + 1.6, pz), hh = Math.max(10, A.y - B.y), dy = y < B.y ? B.y - y : y > A.y ? y - A.y : 0, q = Math.hypot((x - A.x) / Math.max(11, hh * .32), dy / Math.max(7, hh * .15)); if (q < bd) { bd = q; best = u; } }
    if (best) return best; const c = pickCell(cx, cy); return c ? S.unitAt(c.c, c.r) : null;
  }

  // ----- Porträts: kleines Renderziel im selben Renderer, durchsichtig, gespeichert -----
  const cache = {}; let ps = null;
  function portrait(key, px = 96) {
    px = clamp(Math.round(px), 16, 512); const id = key + px; if (cache[id]) return cache[id];
    if (!ps) { const sc = new THREE.Scene(), l = new THREE.DirectionalLight(0xf0dec4, 1.7), l2 = new THREE.DirectionalLight(0x9db8d2, 1.5); l.position.set(-3, 3, 2); l2.position.set(3, 2, -2); sc.add(l, l2, new THREE.HemisphereLight(0xa9b4c0, 0x5a5044, .95)); ps = { sc, cam: new THREE.PerspectiveCamera(20, 1, .1, 60), m: K.bodyMat.clone(), b: new THREE.Box3() }; }
    const n = px * 2, rt = new THREE.WebGLRenderTarget(n, n), r = take(G.ENEMIES[key] ? 'enemy' : G.def(key) ? 'unit' : 'ally', key), old = r.ms.map(m => m.material); r.ms.forEach(m => { if (m.material.vertexColors) m.material = ps.m; }); pose(r, 0, .3, 0, 0, 0);
    r.root.position.set(0, 0, 0); r.root.scale.setScalar(1); r.root.rotation.y = r.fixed ? .9 : -.7; ps.sc.add(r.root); r.root.updateMatrixWorld(true);
    let cx = 0, cy = .85, cz = 0, half = .57, depth = 0; // Menschen: Knie bis über die Kopfbedeckung, lange Waffen dürfen anschneiden
    if (r.man && !G.def(key)) { cy = .68; half = .5; } if (!r.man) { ps.b.makeEmpty(); r.root.traverse(m => { if (!m.isMesh || !m.visible) return; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) ps.b.expandByPoint(_v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld)); }); const b = ps.b; cx = (b.min.x + b.max.x) / 2; cy = (b.min.y + b.max.y) / 2; cz = (b.min.z + b.max.z) / 2; half = Math.max(b.max.x - b.min.x, b.max.y - b.min.y) / 2; depth = (b.max.z - b.min.z) / 2; }
    const dist = half * 1.04 / Math.tan(10 * PI / 180) + depth;
    ps.cam.position.set(cx, cy + dist * .13, cz + dist); ps.cam.lookAt(cx, cy, cz);
    const oc = renderer.getClearColor(new THREE.Color()), oa = renderer.getClearAlpha(); renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(ps.sc, ps.cam); const buf = new Uint8Array(n * n * 4); renderer.readRenderTargetPixels(rt, 0, 0, n, n, buf); renderer.setRenderTarget(null); renderer.setClearColor(oc, oa); rt.dispose(); r.ms.forEach((m, i) => m.material = old[i]); r.st = ''; ps.sc.remove(r.root); give(r);
    const a = document.createElement('canvas'), o = document.createElement('canvas'); a.width = a.height = n; o.width = o.height = px; const g = a.getContext('2d'), im = g.createImageData(n, n); for (let y = 0; y < n; y++) im.data.set(buf.subarray((n - 1 - y) * n * 4, (n - y) * n * 4), y * n * 4); g.putImageData(im, 0, 0);
    const q = o.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(a, 0, 0, px, px); return cache[id] = o.toDataURL();
  }

  resize();
  return {
    setGame(s) { clear(); S = s; if (s && CW && CW.warm) CW.warm(); lastTime = s ? s.time || 0 : 0; speed = 1; if (s) s.fx.length = 0; }, frame, resize, pickCell, pickUnit, portrait,
    setSelected(u) { sel = u || null; }, setDrag(d) { drag = d || null; }, showGrid(b) { gridOn = !!b; },
    // Ziehen dreht leicht; ist man näher dran, verschiebt es das Bild
    orbit(dx, dy) { if (zoomF < .95) { panX -= dx * .02 * zoomF; panZ -= dy * .025 * zoomF; } else { yaw = clamp(yaw - dx * .004, -.45, .45); pitch = clamp(pitch + dy * .003, -.15, .4); } camDirty = true; },
    zoom(f) { zoomF = clamp(zoomF * f, .4, 1.15); camDirty = true; }, setInsets(i) { ins = { top: 0, right: 0, bottom: 0, left: 0, ...i }; camDirty = true; },
    info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geo: renderer.info.memory.geometries, ratio, degraded, views: views.size }),
  };
};
}
