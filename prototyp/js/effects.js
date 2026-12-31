// Effekte: Geschosse, Treffer, Bodenwellen, Staub, Zustände, schwebende Texte.
// FX = G.createEffects({ scene, floatLayer, project })  ->  play(list) · update(dt) · clear() · status(entity,x,y,z,dt,h) · links(list)
// Stil: Farben aus K.PAL oder aus dem Ereignis (über K.tint gedämpft), matte kantige Brocken, Leuchten nur klein.
// Leistung: feste Puffer, zwei Sätze (Ereignisse / Zustände) mit je wenigen Zeichenaufrufen, keine Objekte pro Frame.
// Reihenfolge von update und status/links innerhalb eines Frames ist egal.
{
const K = G.K, P = K.PAL, PI = Math.PI, TAU = PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a, b) => a + Math.random() * (b - a);
const out = k => 1 - (1 - k) * (1 - k) * (1 - k); // schnell los, weich aus

// ---------- Farben (einmal umrechnen, dann merken) ----------
const cols = new Map();
const C = hex => { let c = cols.get(hex); if (!c) cols.set(hex, c = K.lin(hex)); return c; };
const show = c => c.shown || (c.shown = K.show(c)); // Unbeleuchtetes soll nach der Entwicklung im notierten Ton erscheinen
const tints = new Map();
const soft = hex => { let c = tints.get(hex); if (!c) tints.set(hex, c = K.lin(K.tint(hex))); return c; };
// Pfeil oder glühendes Geschoss? Beige, Holz und Braun sind Schäfte, alles Farbige ist Feuer, Gift, Honig, Geist oder Wahn
const kinds = new Map(), hsl = {};
const isArrow = hex => { let a = kinds.get(hex); if (a === undefined) { new THREE.Color(hex).getHSL(hsl); const h = hsl.h * 360; kinds.set(hex, a = hsl.s < .2 || (h > 5 && h < 62 && (hsl.s < .4 || (h > 35 && hsl.l > .62)))); } return a; };

// ---------- Geländehöhe aus einer Tabelle (Bodenwellen fragen sie sehr oft ab) ----------
const HX = -10, HZ = -5, HS = .25, HW = 149, HH = 81; let table = null, von = null;
function gy(x, z) {
  if (von !== G.land) { von = G.land; /* neue Karte: neue Tabelle */ table = new Float32Array(HW * HH); for (let j = 0; j < HH; j++) for (let i = 0; i < HW; i++) table[j * HW + i] = G.height(HX + i * HS, HZ + j * HS); }
  const u = (x - HX) / HS, v = (z - HZ) / HS, i = Math.floor(u), j = Math.floor(v);
  if (!(i >= 0 && j >= 0 && i < HW - 1 && j < HH - 1)) return G.height(x, z);
  const a = u - i, b = v - j, n = j * HW + i;
  return (table[n] * (1 - a) + table[n + 1] * a) * (1 - b) + (table[n + HW] * (1 - a) + table[n + HW + 1] * a) * b;
}

// ---------- Weiche Bildtafeln für Glut und Staub: immer zur Kamera, Breite und Höhe aus der Skalierung, Form aus Rauschen ----------
const tafel = glow => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending,
  vertexShader: `varying vec2 q; varying vec3 col, w; varying float lang; void main() { q = position.xy; col = instanceColor; vec3 c = instanceMatrix[3].xyz; w = c; float sx = length(instanceMatrix[0].xyz), sy = length(instanceMatrix[1].xyz); lang = clamp(sy / max(sx, 1e-4) - 1., 0., 1.);
    vec4 v = viewMatrix * modelMatrix * vec4(c, 1.); v.xy += q * vec2(sx, sy) * ${glow ? '1.05' : '1.35'}; v.z += .06; gl_Position = projectionMatrix * v; }`,
  fragmentShader: `varying vec2 q; varying vec3 col, w; varying float lang;
    float h(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.y * 7.31); }
    float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
    void main() { vec2 p = q; float k = n(p * 2.6 + w.xz * 5. - vec2(0., w.y * 7.));
      ${glow ? 'p.x += (k - .5) * .7 * lang * (.5 + p.y * .5); p.x *= mix(1., 1.15 + max(p.y, 0.) * 1.6, lang); float r = length(p), a = pow(max(0., 1. - r), 1.6); if (a < .004) discard; gl_FragColor = vec4(mix(col, col.rrr * vec3(1., .72, .36), a * a * .5) * vec3(1., .8, .62) * a * 2.1, 1.);'
      : 'float r = length(p), a = smoothstep(1., .15, r + (k - .5) * .75) * .42; if (a < .004) discard; gl_FragColor = vec4(col * (.62 + .3 * p.y + .25 * k), a);'} }` }); m.raw = glow; return m; };
// ---------- Puffer: jeden Frame neu beschrieben ----------
class Pool {
  constructor(parent, geo, mat, max, order = 0) {
    this.raw = !!mat.raw;
    const m = this.m = new THREE.InstancedMesh(geo, mat, max); this.max = max; this.n = 0;
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false; m.renderOrder = order; m.count = 0; m.visible = false; this.M = m.instanceMatrix.array; this.Co = m.instanceColor.array; parent.add(m);
  }
  color(i, c, l) { i *= 3; if (this.raw) { c = show(c); l *= 1.7; } this.Co[i] = c.r * l; this.Co[i + 1] = c.g * l; this.Co[i + 2] = c.b * l; }
  // Brocken, um zwei Achsen gedreht
  put(x, y, z, sx, sy, sz, ry, rx, c, l = 1) {
    if (this.n >= this.max) return; const i = this.n++, k = i * 16, M = this.M, a = Math.cos(ry), b = Math.sin(ry), d = Math.cos(rx), e = Math.sin(rx);
    M[k] = a * sx; M[k + 1] = 0; M[k + 2] = -b * sx; M[k + 3] = 0; M[k + 4] = b * e * sy; M[k + 5] = d * sy; M[k + 6] = a * e * sy; M[k + 7] = 0;
    M[k + 8] = b * d * sz; M[k + 9] = -e * sz; M[k + 10] = a * d * sz; M[k + 11] = 0; M[k + 12] = x; M[k + 13] = y; M[k + 14] = z; M[k + 15] = 1; this.color(i, c, l);
  }
  // längliches Teil in Flugrichtung (Länge entlang d)
  along(x, y, z, dx, dy, dz, len, w, c, l = 1) {
    const h = Math.hypot(dx, dz); this.put(x, y, z, w, w, len, Math.atan2(dx, dz), -Math.atan2(dy, h || 1e-6), c, l);
  }
  flush() { const m = this.m; m.count = this.n; m.visible = this.n > 0; if (!this.n) return; m.instanceMatrix.updateRange.count = this.n * 16; m.instanceMatrix.needsUpdate = true; m.instanceColor.updateRange.count = this.n * 3; m.instanceColor.needsUpdate = true; }
}
const cam = { x: G.CFG.W / 2, y: 14, z: G.CFG.H + 13, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0 }; // zuletzt benutzte Kamera, aus onBeforeRender
class Ribbon {
  constructor(parent, quads, order) {
    this.max = quads; this.n = 0; const g = this.g = new THREE.BufferGeometry();
    this.aP = new THREE.BufferAttribute(new Float32Array(quads * 12), 3).setUsage(THREE.DynamicDrawUsage); this.aC = new THREE.BufferAttribute(new Float32Array(quads * 16), 4).setUsage(THREE.DynamicDrawUsage);
    this.P = this.aP.array; this.C = this.aC.array; g.setAttribute('position', this.aP); g.setAttribute('color', this.aC);
    const ix = new Uint16Array(quads * 6); for (let i = 0; i < quads; i++) { const a = i * 4, k = i * 6; ix[k] = a; ix[k + 1] = a + 1; ix[k + 2] = a + 2; ix[k + 3] = a; ix[k + 4] = a + 2; ix[k + 5] = a + 3; }
    g.setIndex(new THREE.BufferAttribute(ix, 1)); g.setDrawRange(0, 0);
    const m = this.m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }));
    m.frustumCulled = false; m.renderOrder = order; parent.add(m);
    m.onBeforeRender = (r, s, c) => { const e = c.matrixWorld.elements; cam.rx = e[0]; cam.ry = e[1]; cam.rz = e[2]; cam.ux = e[4]; cam.uy = e[5]; cam.uz = e[6]; cam.x = e[12]; cam.y = e[13]; cam.z = e[14]; };
  }
  quad(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, c, aa, ab, ac, ad) {
    if (this.n >= this.max) return; const i = this.n++, p = this.P, q = this.C; let k = i * 12;
    p[k] = ax; p[k + 1] = ay; p[k + 2] = az; p[k + 3] = bx; p[k + 4] = by; p[k + 5] = bz; p[k + 6] = cx; p[k + 7] = cy; p[k + 8] = cz; p[k + 9] = dx; p[k + 10] = dy; p[k + 11] = dz; k = i * 16; c = show(c); const cr = c.r, cg = c.g, cb = c.b;
    for (let j = 0; j < 4; j++, k += 4) { q[k] = cr; q[k + 1] = cg; q[k + 2] = cb; q[k + 3] = j === 0 ? aa : j === 1 ? ab : j === 2 ? ac : ad; }
  }
  // Strich zwischen zwei Punkten, zur Kamera gedreht
  line(ax, ay, az, bx, by, bz, wa, wb, c, aa, ab) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, vx = cam.x - ax, vy = cam.y - ay, vz = cam.z - az;
    let nx = dy * vz - dz * vy, ny = dz * vx - dx * vz, nz = dx * vy - dy * vx; const l = Math.hypot(nx, ny, nz); if (l < 1e-6) return; nx /= l * 2; ny /= l * 2; nz /= l * 2;
    this.quad(ax - nx * wa, ay - ny * wa, az - nz * wa, ax + nx * wa, ay + ny * wa, az + nz * wa, bx + nx * wb, by + ny * wb, bz + nz * wb, bx - nx * wb, by - ny * wb, bz - nz * wb, c, aa, aa, ab, ab);
  }
  // Strich in Bildschirmrichtung um einen Punkt (für kleine Zeichen)
  sign(x, y, z, x0, y0, x1, y1, w, c, a) {
    this.line(x + cam.rx * x0 + cam.ux * y0, y + cam.ry * x0 + cam.uy * y0, z + cam.rz * x0 + cam.uz * y0, x + cam.rx * x1 + cam.ux * y1, y + cam.ry * x1 + cam.uy * y1, z + cam.rz * x1 + cam.uz * y1, w, w, c, a, a);
  }
  // Band am Gelände von Radius r0 bis r1, Bogen from..from+span
  ground(x, z, r0, r1, c, a0, a1, segs, from = 0, span = TAU, lift = .06) {
    let ca = Math.cos(from), sa = Math.sin(from), ix = x + ca * r0, iz = z + sa * r0, ox = x + ca * r1, oz = z + sa * r1, iy = gy(ix, iz) + lift, oy = gy(ox, oz) + lift;
    for (let i = 1; i <= segs; i++) {
      const a = from + span * i / segs; ca = Math.cos(a); sa = Math.sin(a);
      const jx = x + ca * r0, jz = z + sa * r0, px = x + ca * r1, pz = z + sa * r1, jy = gy(jx, jz) + lift, py = gy(px, pz) + lift;
      this.quad(ix, iy, iz, ox, oy, oz, px, py, pz, jx, jy, jz, c, a0, a1, a1, a0); ix = jx; iy = jy; iz = jz; ox = px; oy = py; oz = pz;
    }
  }
  // Band in fester Höhe
  hoop(x, y, z, r, h, c, a, segs, from = 0, span = TAU) {
    let ax = x + Math.cos(from) * r, az = z + Math.sin(from) * r;
    for (let i = 1; i <= segs; i++) { const t = from + span * i / segs, bx = x + Math.cos(t) * r, bz = z + Math.sin(t) * r; this.quad(ax, y, az, bx, y, bz, bx, y + h, bz, ax, y + h, az, c, a, a, a, a); ax = bx; az = bz; }
  }
  flush() { this.g.setDrawRange(0, this.n * 6); if (!this.n) return; this.aP.updateRange.count = this.n * 12; this.aP.needsUpdate = true; this.aC.updateRange.count = this.n * 16; this.aC.needsUpdate = true; }
}

const DUR = { bolt: .55, slash: .22, thrust: .26, dash: .42, zap: .3, swarm: .42, ring: .6, heal: .8, miss: .35, row: .75 };
const TAPER = [.01, .07, .13, .18, .2, .14, .01]; // Breite der Schattenschlieren
const MAXFX = 420, MAXP = 2600, MAXTEXT = 10, START = 260;
const CHIP = 0, DUST = 1, GLOW = 2, WOOD = 3, FUNKE = 4;

G.createEffects = function ({ scene, floatLayer, project }) {
  const root = new THREE.Group(); root.name = 'effects'; scene.add(root);
  const lam = new THREE.MeshLambertMaterial({ color: 0xffffff }), glo = tafel(true), dus = tafel(false), eben = new THREE.PlaneGeometry(2, 2);
  const ZACK = new THREE.ConeGeometry(.5, 1, 5).rotateX(PI / 2).toNonIndexed(); ZACK.computeVertexNormals(); // kantige Spitze für Eis und Fels
  const set = (a, b, c, d, r) => ({ chip: new Pool(root, K.GEO.rock, lam, a), wood: new Pool(root, K.GEO.box, lam, b), zack: new Pool(root, ZACK, lam, 96), glow: new Pool(root, eben, glo, c, 5), dust: new Pool(root, eben, dus, d, 4), rib: new Ribbon(root, r, 3) });
  const E = set(1900, 2600, 1700, 1300, 12000), Z = set(1900, 64, 1900, 400, 9000);
  const each = (s, f) => { f(s.chip); f(s.wood); f(s.zack); f(s.glow); f(s.dust); f(s.rib); };
  const reset = p => { p.n = 0; }, flush = p => p.flush();
  const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  let T = 0, frame = 0, stale = true, calm = mq.matches;

  // ---------- Teilchen ----------
  const F = () => new Float32Array(MAXP); let np = 0;
  const px = F(), py = F(), pz = F(), vx = F(), vy = F(), vz = F(), life = F(), full = F(), size = F(), grav = F(), rot = F(), spin = F(), light = F(), kind = new Uint8Array(MAXP), pcol = new Array(MAXP).fill(null);
  function part(k, x, y, z, ax, ay, az, t, s, g, c) {
    if (np >= MAXP || (k === DUST && np > MAXP * .75)) return; const i = np++;
    px[i] = x; py[i] = y; pz[i] = z; vx[i] = ax; vy[i] = ay; vz[i] = az; life[i] = full[i] = t; size[i] = s; grav[i] = g; rot[i] = Math.random() * 6; spin[i] = calm ? 0 : rnd(-9, 9); light[i] = rnd(.82, 1.12); kind[i] = k; pcol[i] = c;
  }
  const burst = (k, n, x, y, z, sp, up, t, s, g, c) => { if (calm) n = Math.ceil(n / 2); for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = sp * rnd(.4, 1); part(k, x + Math.cos(a) * .08, y, z + Math.sin(a) * .08, Math.cos(a) * v, up * rnd(.5, 1.1), Math.sin(a) * v, t * rnd(.7, 1.15), s * rnd(.6, 1.2), g, c); } };
  // Einmalige Rahmen für effects-neu.js: Explosionen, Fallen, Flöte, Licht
  let kick = 0; const X = { root, E, Z, C, soft, P, gy, mid: e => mid(e), part, burst, bug: (...a) => bug(...a), kick: v => { if (!calm) kick = Math.max(kick, v); }, go: f => start(f), live: (f, dur) => { if (f.t !== 'fleck' || live.length < 200) begin(f, dur); }, fight: true, get calm() { return calm; }, get T() { return T; }, get voll() { return np / MAXP; } }, N = G.FX_NEU ? G.FX_NEU(X) : null, KF = G.FX_KAMPF ? G.FX_KAMPF(X) : null; // KF: Anführer und Befehle, effects-kampf.js
  function particles(dt) {
    const drag = Math.exp(-dt * 3.2), light0 = Math.exp(-dt * .5);
    for (let i = np - 1; i >= 0; i--) {
      if ((life[i] -= dt) <= 0) { const j = --np; if (i !== j) { px[i] = px[j]; py[i] = py[j]; pz[i] = pz[j]; vx[i] = vx[j]; vy[i] = vy[j]; vz[i] = vz[j]; life[i] = life[j]; full[i] = full[j]; size[i] = size[j]; grav[i] = grav[j]; rot[i] = rot[j]; spin[i] = spin[j]; light[i] = light[j]; kind[i] = kind[j]; pcol[i] = pcol[j]; } continue; }
      const d = kind[i] === DUST || kind[i] === GLOW ? drag : light0; vx[i] *= d; vz[i] *= d; vy[i] = vy[i] * d - grav[i] * dt;
      px[i] += vx[i] * dt; py[i] += vy[i] * dt; pz[i] += vz[i] * dt; rot[i] += spin[i] * dt;
      if (grav[i] > 0) { const g = gy(px[i], pz[i]) + size[i] * .3; if (py[i] < g) { py[i] = g; vy[i] *= -.25; vx[i] *= .5; vz[i] *= .5; spin[i] *= .4; } }
    }
    for (let i = 0; i < np; i++) {
      const q = life[i] / full[i], k = kind[i], r = rot[i];
      if (k === DUST) { const s = size[i] * Math.min(1, .45 + (1 - q) * 2.2) * Math.min(1, q * 1.8); E.dust.put(px[i], py[i], pz[i], s, s * .8, s, r * .15, r * .1, pcol[i], light[i]); }
      else { const s = size[i] * Math.min(1, q * 3); if (k === CHIP) E.chip.put(px[i], py[i], pz[i], s, s * .75, s, r, r * .7, pcol[i], light[i]); else if (k === FUNKE) { const h = Math.min(.1, .55 / (Math.hypot(vx[i], vy[i], vz[i]) || 1)); E.rib.line(px[i] - vx[i] * h, py[i] - vy[i] * h, pz[i] - vz[i] * h, px[i], py[i], pz[i], .004, size[i], pcol[i], 0, Math.min(1, q * 2.2)); } else if (k === GLOW) E.glow.put(px[i], py[i], pz[i], s, s, s, r, r, pcol[i], light[i]); else E.wood.put(px[i], py[i], pz[i], s * .28, s * .22, s * 1.7, r, r * .7, pcol[i], light[i]); }
    }
  }

  // ---------- schwebende Texte ----------
  const texts = []; let textT = 0;
  for (let i = 0; i < MAXTEXT; i++) { const el = document.createElement('div'); el.className = 'proc'; Object.assign(el.style, { position: 'absolute', left: '0', top: '0', willChange: 'transform', visibility: 'hidden' }); floatLayer.appendChild(el); texts.push({ el, on: false, t: 0, born: 0, x: 0, y: 0, z: 0, up: 0, w: 0, sx: 0, sy: 0, text: '', sum: 0 }); }
  const night = document.createElement('div'); Object.assign(night.style, { position: 'absolute', inset: '0', opacity: '0', pointerEvents: 'none', visibility: 'hidden', background: 'radial-gradient(ellipse at 50% 55%, rgba(12,16,28,.72), rgba(6,8,16,.96))' }); floatLayer.insertBefore(night, floatLayer.firstChild); let nightT = 0;
  const LIFE = 1.35;
  function text(x, z, str, sum = 0) {
    let slot = null;
    for (const o of texts) {
      if (!o.on) { slot = slot || o; continue; }
      const near = Math.abs(o.x - x) < 2.5 && Math.abs(o.z - z) < 2.5, age = textT - o.born;
      if (sum && o.sum && age < .8) { o.sum += sum; o.text = o.el.textContent = '−' + o.sum; o.w = o.text.length * 11; o.t = LIFE; return; }
      if (!sum && near && o.text === str && age < .8) return;
    }
    if (!slot) { for (const o of texts) if (!slot || o.t < slot.t) slot = o; if (slot.t > LIFE * .55 && !sum) return; }
    const y = gy(x, z) + 1.55, p = project(x, y, z); if (!p) return;
    slot.on = true; slot.t = LIFE; slot.born = textT; slot.x = x; slot.y = y; slot.z = z; slot.text = str; slot.sum = sum; slot.w = str.length * (sum ? 11 : 9); slot.sx = p.x; slot.sy = p.y; slot.up = 0;
    for (let tries = 0, hit = true; hit && tries < 8; tries++) { hit = false; for (const o of texts) if (o !== slot && o.on && Math.abs(o.sx - p.x) < (o.w + slot.w) / 2 + 6 && Math.abs(o.sy - (p.y - slot.up)) < 19) { slot.up = p.y - o.sy + 20; hit = true; } }
    slot.el.textContent = str; slot.el.style.color = sum ? '#d9826a' : ''; slot.el.style.zIndex = sum ? 2 : 1; place(slot);
  }
  function place(o) {
    const p = project(o.x, o.y, o.z), age = 1 - o.t / LIFE, st = o.el.style; if (!p || p.visible === false) { st.visibility = 'hidden'; return; }
    const rise = calm ? 0 : out(age) * 20, pop = calm ? 1 : o.sum ? 1.35 - .15 * Math.min(1, age * 8) : 1.18 - .18 * Math.min(1, age * 9);
    o.sx = p.x; o.sy = p.y - o.up - rise; st.visibility = 'visible'; st.opacity = Math.min(1, o.t * 3.2).toFixed(2); st.transform = `translate(${o.sx.toFixed(1)}px,${o.sy.toFixed(1)}px) translate(-50%,-100%) scale(${pop.toFixed(3)})`;
  }
  // Kombo zweier Elemente: großer Schriftzug über dem Einschlag, von der Farbe des einen in die des anderen
  const kombos = Array.from({ length: 3 }, () => { const el = document.createElement('div'); el.className = 'kombo'; floatLayer.appendChild(el); return { el, t: 0, x: 0, y: 0, z: 0 }; });
  const zeigeKombo = f => { const o = kombos.reduce((a, b) => b.t < a.t ? b : a), c = k => '#' + G.ELEMENTE[k].farbe.toString(16).padStart(6, '0'); o.t = 2; o.x = f.x; o.z = f.z; o.y = gy(f.x, f.z) + 2.4; o.el.textContent = f.name; o.el.style.setProperty('--a', c(f.a)); o.el.style.setProperty('--b', c(f.b)); setzeKombo(o, 0); };
  function setzeKombo(o, dt) { if (o.t <= 0) return; o.t -= dt; const st = o.el.style, p = project(o.x, o.y, o.z), al = 2 - o.t; if (o.t <= 0 || !p || p.visible === false) { st.visibility = 'hidden'; return; } const gr = calm ? 1 : al < .14 ? 1.9 - al / .14 * .9 : 1 + Math.sin(Math.min(1, (al - .14) / .2) * Math.PI) * .06; st.visibility = 'visible'; st.opacity = Math.min(1, o.t * 2.4).toFixed(2); st.transform = `translate(${p.x.toFixed(1)}px,${(p.y - (calm ? 0 : al * 12)).toFixed(1)}px) translate(-50%,-100%) scale(${gr.toFixed(3)})`; }
  const hide = o => { o.on = false; o.t = 0; o.sum = 0; o.el.style.visibility = 'hidden'; };

  // ---------- laufende Effekte ----------
  const live = [], free = [], ring0 = { n: 0 };
  for (let i = 0; i < MAXFX; i++) free.push({ t: '', k: 0, dur: 1, x: 0, y: 0, z: 0, x2: 0, y2: 0, z2: 0, tgt: null, c: null, arc: 0, r: 0, seed: 0, flag: false, n: 1, k0: 1, hits: 0 });
  const seen = new WeakMap(); // Figur -> letzte gezeichnete Lage (kommt über status)
  const mid = e => { const s = seen.get(e); return s && frame - s.f < 3 ? s.y + s.h * .55 : gy(e.x, e.z) + (e.fly ? 1.5 : .6 * (e.scale || 1)); };
  function start(f) {
    const { x, z } = f, c = f.color === undefined ? null : f.color, y = x === undefined ? 0 : gy(x, z);
    switch (f.t) {
      case 'proc': return text(x, z, f.text);
      case 'kombo': return zeigeKombo(f);
      case 'midnight': nightT = 1.3; return;
      case 'castle': { kick = .9;
        const cx = f.x ?? (G.GATE ? G.GATE.x - .1 : G.CFG.CASTLE_X - .1), cy = gy(cx, z); text(cx, z, '−' + f.n, f.n);
        burst(DUST, 13, cx, cy + .35, z, 2.4, 1.5, 1.1, .55, 0, C(P.stone)); burst(CHIP, 8, cx, cy + .9, z, 2.2, 3.2, 1, .17, 9, C(P.stoneDark)); burst(WOOD, 6, cx, cy + .8, z, 2, 3, 1, .22, 9, C(P.wood)); return;
      }
      case 'umgelenkt': return begin({ t: 'ring', x, z, r: 1.5, color: 0xe8c27a });
      case 'reserve': burst(DUST, 8, x, y + .2, z, 1.6, .8, .8, .4, 0, C(P.path)); return begin({ t: 'ring', x, z, r: 2.2, color: 0xe8c27a });
      case 'tor': // Hieb gegen ein Tor der Belagerung; zu: es fällt
        if (!f.zu) { burst(CHIP, 3, x, y + .9, z, 1.4, 2, .7, .08, 9, C(P.wood)); burst(DUST, 2, x, y + .6, z, 1.1, .8, .7, .3, 0, C(P.stone)); return; }
        kick = .9; burst(DUST, 22, x, y + .8, z, 3, 1.5, 1.4, .8, 0, C(P.stone)); burst(CHIP, 16, x, y + 1.2, z, 3, 3.6, 1.2, .16, 9, C(P.stoneDark)); burst(WOOD, 14, x, y + 1.2, z, 2.8, 3.4, 1.2, .24, 9, C(P.wood)); return;
      case 'truemmer': { const n = f.n; burst(DUST, Math.ceil(14 * n), x, f.y, z, 2.2, .9, 1.3, .5 + .35 * n, 0, C(P.stone)); burst(CHIP, Math.ceil(9 * n), x, f.y, z, 2, 2.4, 1.1, .08, 9, C(P.stoneDark)); return; } // Einsturz der Burg und Aufschlag des Hauptmanns, y in Welthöhe
      case 'puff': burst(DUST, 9, x, y + .3, z, 1.5, 1, .75, .38, 0, soft(c ?? P.stone)); burst(CHIP, 3, x, y + .3, z, 1.3, 1.8, .6, .08, 8, soft(c ?? P.stone)); return;
      case 'death': { const s = Math.sqrt(f.scale || 1); burst(DUST, 7 + 5 * s, x, y + .15, z, 1.9 * s, .7, .95, .42 * s, 0, C(P.path)); burst(CHIP, 5 + 4 * s, x, y + .25, z, 1.5 * s, 2.4 * s, .85, .13 * s, 9, C(P.mud)); burst(WOOD, 3 + 2 * s, x, y + .5, z, 1.6 * s, 2.8, .9, .16, 9, C(P.leather)); if (N && s > 1.3) { N.boom(x, z, 1.2 * s, P.path, { dirt: 1, big: 1 }); } return; }
    }
    if (N && N.start(f)) return; if (KF && KF.start(f)) return;
    if (!DUR[f.t] && f.t !== 'shot') return;
    // Feuer- und Bodentreffer sind Explosionen
    if (N && f.t === 'ring') { if (c === 0xe2642a) return N.boom(x, z, f.r, c, f); if ((c === 0x8a7a5a || c === 0xc9b48a) && f.r > 1.2) return N.boom(x, z, f.r, P.path, { dirt: 1 }); }
    begin(f);
  }
  function begin(f, dauer) {
    const { x, z } = f, c = f.color === undefined ? null : f.color, y = x === undefined ? 0 : gy(x, z), o = free.pop(); if (!o) return;
    o.t = f.t; o.k = 0; o.dur = f.t === 'shot' ? Math.max(.05, f.dur) : dauer || DUR[f.t]; o.x = x; o.z = z; o.y = y; o.x2 = f.x2; o.z2 = f.z2; o.tgt = f.tgt || null; o.seed = Math.random() * 100; o.arc = f.arc || 0; o.r = f.r || f.len || 0; o.flag = !!(f.foe || f.moth || f.flag); o.n = f.n || 1; o.glut = !!f.glow; o.c = dauer && c !== null ? C(c) : null;
    if (o.x2 !== undefined) o.y2 = o.tgt ? mid(o.tgt) : gy(o.x2, o.z2) + .6;
    if (f.t === 'shot') { o.y += G.squadSize ? .42 : .8; o.flag = isArrow(c); o.c = o.flag ? soft(c) : C(c);
      // Salve: ein Ereignis, mehrere Geschosse. Das erste trifft genau nach dur, die übrigen bis 0,16 s später. Kurze Querschläger bleiben einzeln
      o.n = o.dur < .13 || !G.squadSize ? 1 : live.length > 160 ? 3 : o.flag ? 8 + (o.seed % 4 | 0) : 4; o.hits = 0; o.k0 = o.dur; o.dur += o.n > 1 ? .17 : 0; }
    else if (f.t === 'ring') { o.c = soft(c ?? P.linen); if (o.r > 3) o.dur = .8; const n = calm ? 0 : Math.min(14, 4 + o.r * 4 | 0); for (let i = 0; i < n; i++) { const a = (i + Math.random()) / n * TAU, ca = Math.cos(a), sa = Math.sin(a), d = o.r * .55, qx = x + ca * d, qz = z + sa * d; part(i % 3 ? DUST : CHIP, qx, gy(qx, qz) + .1, qz, ca * o.r * 1.2, i % 3 ? .35 : 1.6, sa * o.r * 1.2, .55, i % 3 ? .3 : .09, i % 3 ? 0 : 8, i % 3 ? C(P.path) : o.c); } }
    else if (f.t === 'dash') { burst(DUST, 4, x, y + .3, z, .8, .5, .5, .42, 0, C(P.black)); burst(DUST, 3, o.x2, gy(o.x2, o.z2) + .15, o.z2, 1, .4, .45, .3, 0, C(P.path)); if (N) N.start({ t: 'dig', x: o.x2, z: o.z2 }); }
    else if (f.t === 'bolt') burst(DUST, 4, x, y + .6, z, .9, .4, .5, .3, 0, C(P.stone));
    else if (f.t === 'slash') { if (!calm && np < MAXP * .55 && Math.random() < .5) { const u = Math.random(), a = x + (o.x2 - x) * u, b = z + (o.z2 - z) * u; part(DUST, a + rnd(-.3, .3), gy(a, b) + .12, b + rnd(-.3, .3), rnd(-.4, .4), .35, rnd(-.4, .4), 1.1, .4, 0, C(P.path)); } if (!calm) burst(CHIP, 2, o.x2, o.y2, o.z2, 1.4, 1.4, .35, .06, 7, C(o.flag ? P.leather : P.iron)); if (N) { const u = o.flag ? .55 : .5, a = o.x + (o.x2 - o.x) * u, b = o.z + (o.z2 - o.z) * u, h = gy(a, b) + .5; for (let i = 0; i < 2; i++) { const w = rnd(-.6, .6); N.funken(o.flag ? 3 : 5, a + w * .3, h + rnd(-.1, .2), b + w, 2.8, C(0xffd9a0), .3, .018, .7); part(GLOW, a + w * .3, h, b + w, 0, 0, 0, .1, .26, 0, C(0xffd9a0)); } } }
    else if (f.t === 'thrust') { if (N && !calm) { const d = Math.hypot(o.x2 - o.x, o.z2 - o.z) || 1; N.funken(6, o.x2, gy(o.x2, o.z2) + .55, o.z2, 2.8, C(0xffd9a0), .32, .018, .6); burst(DUST, 2, o.x + (o.x2 - o.x) / d * .5, y + .1, o.z + (o.z2 - o.z) / d * .5, .8, .3, .6, .3, 0, C(P.path)); } }
    else if (f.t === 'heal') { if (!calm) burst(GLOW, 3, x, y + .3, z, .35, .8, .9, .07, -.5, C(0xd8e08a)); }
    else if (f.t === 'zap') { burst(GLOW, 3, o.x2, o.y2, o.z2, 1.6, 1.2, .3, .06, 5, C(P.lantern)); if (N) { N.funken(9, o.x2, o.y2, o.z2, 3.4, C(0xdfeaff), .35, .02, .4); part(GLOW, o.x2, o.y2, o.z2, 0, 0, 0, .16, .38, 0, C(0xbcd4ff)); kick = Math.max(kick, .06); } }
    live.push(o);
  }

  const v0 = { x: 0, y: 0, z: 0 }, v1 = { x: 0, y: 0, z: 0 }, off = { ax: 0, az: 0, bx: 0, by: 0, bz: 0, arc: 0 }; // off: Versatz des einzelnen Geschosses einer Salve
  const impact = (o, i) => {
    const x = o.x2 + off.bx, y = o.y2 + off.by, z = o.z2 + off.bz; if (o.flag) { if (!calm) burst(CHIP, i ? 1 : 2, x, y, z, 1, 1.2, .35, .055, 7, C(P.straw)); if (N && !i) { N.funken(3, x, y, z, 1.8, C(0xffe2b0), .22, .014, .4); part(DUST, x, y, z, 0, .3, 0, .5, .24, 0, C(P.path)); } return; }
    burst(GLOW, i ? 3 : 7, x, y, z, 1.9, 1.7, .45, i ? .12 : .2, 1.5, o.c); burst(DUST, i ? 1 : 3, x, y, z, .7, .6, .7, .4, -.1, o.c); if (N && !calm) { N.funken(i ? 3 : 9, x, y, z, 2.8, o.c, .4, .02, .5); if (!i) part(GLOW, x, y, z, 0, 0, 0, .16, .4, 0, o.c); }
  };
  const path = (o, k, v) => { k = clamp(k, 0, 1); const j = 1 - k; v.x = (o.x + off.ax) * j + (o.x2 + off.bx) * k; v.z = (o.z + off.az) * j + (o.z2 + off.bz) * k; v.y = o.y * j + (o.y2 + off.by) * k + Math.sin(k * PI) * off.arc; return v; };
  const DRAW = {
    shot(o, k) {
      if (o.tgt && o.tgt.alive !== false) { o.x2 = o.tgt.x; o.z2 = o.tgt.z; o.y2 = mid(o.tgt); }
      const R = E.rib, X = o.x2 - o.x, Z = o.z2 - o.z, L = Math.hypot(X, Z) || .1, sx = -Z / L, sz = X / L, t = k * o.dur;
      for (let i = 0; i < o.n; i++) {
        const h = i ? Math.sin(o.seed * 5.3 + i * 4.7) : 0, h2 = i ? Math.sin(o.seed * 9.1 + i * 2.9) : 0, q = (t - (i ? .02 + (i - 1) * .13 / Math.max(1, o.n - 2) : 0)) / o.k0; if (q < 0) continue;
        const wide = i ? ((i % 2 ? 1 : -1) * (.1 + (i >> 1) * .16)) : 0; off.ax = sx * wide + X / L * h * .2; off.az = sz * wide + Z / L * h * .2; off.bx = sx * h * .6 + X / L * h2 * .4; off.bz = sz * h * .6 + Z / L * h2 * .3; off.by = h2 * .16; off.arc = o.arc * (1 + h * .22) + (o.flag && o.n > 1 ? L * .035 : 0);
        if (q >= 1) { if (!(o.hits & 1 << i)) { o.hits |= 1 << i; impact(o, i); } continue; }
        const a = path(o, q, v0), b = path(o, q - Math.min(.5, .3 / L), v1), dx = a.x - b.x + X * .01, dy = a.y - b.y, dz = a.z - b.z + Z * .01;
        if (o.flag) {
          const e = .5 / (Math.hypot(dx, dy, dz) || 1), m = i ? .66 : .74; E.wood.along(a.x, a.y, a.z, dx, dy, dz, .48 * m, .021, C(P.straw)); E.wood.along(a.x - dx * e * .4, a.y - dy * e * .4, a.z - dz * e * .4, dx, dy, dz, .13 * m, .046 * m, o.c); if (!i) E.wood.along(a.x + dx * e * .5, a.y + dy * e * .5, a.z + dz * e * .5, dx, dy, dz, .07, .036, C(P.iron));
          const c = path(o, q - 1 / L, v1); R.line(c.x, c.y, c.z, a.x, a.y, a.z, .01, .045, o.c, 0, i ? .22 : .4);
        } else {
          const m = i ? .62 : 1; E.glow.put(a.x, a.y, a.z, .17 * m, .17 * m, .17 * m, T * 9 + i, T * 7, o.c, 1.1); let ax = a.x, ay = a.y, az = a.z;
          for (let j = 1; j <= 4; j++) { const c = path(o, q - j * .26 / L, v1); R.line(ax, ay, az, c.x, c.y, c.z, .15 * m * (1 - (j - 1) / 4), .15 * m * (1 - j / 4), o.c, .7 * m * (1 - (j - 1) / 4), .7 * m * (1 - j / 4)); ax = c.x; ay = c.y; az = c.z; }
        }
      }
    },
    bolt(o, k) {
      const L = Math.hypot(o.x2 - o.x, o.z2 - o.z) || 1, ux = (o.x2 - o.x) / L, uz = (o.z2 - o.z) / L, head = Math.min(1, k * 1.5), fade = k > .66 ? (1 - k) * 3 : 1, at = d => Math.max(o.y + .75 + (gy(o.x2, o.z2) - o.y) * d / L, gy(o.x + ux * d, o.z + uz * d) + .45);
      const d1 = head * L, d0 = Math.max(0, k * 1.5 - 1) * L; let px0 = d0, y0 = at(d0);
      for (let i = 1; i <= 12; i++) { const d = d0 + (d1 - d0) * i / 12, y = at(d), g = i / 12; E.rib.line(o.x + ux * px0, y0, o.z + uz * px0, o.x + ux * d, y, o.z + uz * d, .2 * (g - .08) + .04, .2 * g + .04, C(P.linen), .75 * fade * (g - .08), .75 * fade * g); px0 = d; y0 = y; }
      if (head < 1) {
        const y = at(d1), s = at(d1 + .3) - at(d1 - .3), x = o.x + ux * d1, z = o.z + uz * d1; E.wood.along(x, y, z, ux * .6, s, uz * .6, 1.05, .085, C(P.wood)); E.wood.along(x + ux * .55, y + s * .9, z + uz * .55, ux * .6, s, uz * .6, .24, .15, C(P.iron)); E.wood.along(x - ux * .42, y - s * .7, z - uz * .42, ux * .6, s, uz * .6, .26, .16, C(P.leather));
        if (!calm && Math.random() < .7) part(DUST, x, gy(x, z) + .1, z, -uz * rnd(-1, 1), .5, ux * rnd(-1, 1), .55, .35, 0, C(P.path));
      }
    },
    slash(o, k) { // mehrere kurze Hiebe an der Kampflinie zwischen beiden Trupps
      const X = o.x2 - o.x, Z = o.z2 - o.z, d = Math.hypot(X, Z) || 1, ux = X / d, uz = Z / d, a = Math.atan2(uz, ux), n = G.squadSize ? 5 : 1, c = C(o.flag ? P.rust : P.bone), N = 7;
      for (let j = 0; j < n; j++) {
        const kk = calm ? k : clamp(k * 1.5 - (j * 7 + o.seed | 0) % 3 * .22, 0, 1); if (kk <= 0 || kk >= 1) continue;
        const w = (j - (n - 1) / 2) * .33, r = n > 1 ? .27 : clamp(d * .85, .55, 1.15), fwd = n > 1 ? Math.max(0, d * .5 - .12) : 0, cx = o.x + ux * fwd - uz * w, cz = o.z + uz * fwd + ux * w, y = gy(cx, cz) + (n > 1 ? .3 : .55), dir = (o.seed + j) % 2 < 1 ? 1 : -1, h = calm ? 1 : out(Math.min(1, kk * 1.7)), fade = Math.min(1, (1 - kk) * 2); let lx = 0, ly = 0, lz = 0, mx = 0, my = 0, mz = 0;
        for (let i = 0; i <= N; i++) { const q = i / N, t = a + dir * (-1.15 + 2.3 * h * q), wd = r * .42 * Math.sin(Math.min(1, q * 1.12) * PI) * (.5 + q * .5), ca = Math.cos(t), sa = Math.sin(t), yy = y + dir * (q * h - .5) * .3, ox = cx + ca * r, oz = cz + sa * r, ix = cx + ca * (r - wd), iz = cz + sa * (r - wd); if (i) E.rib.quad(lx, ly, lz, ox, yy, oz, ix, yy, iz, mx, my, mz, c, .9 * fade * (q - 1 / N), .9 * fade * q, .25 * fade, .25 * fade); lx = ox; ly = yy; lz = oz; mx = ix; my = yy; mz = iz; }
      }
    },
    thrust(o, k) { // Spießreihe: der mittlere Stoß zeigt die volle Reichweite
      const d = Math.hypot(o.x2 - o.x, o.z2 - o.z) || 1, ux = (o.x2 - o.x) / d, uz = (o.z2 - o.z) / d, n = G.squadSize ? 5 : 1, c = C(P.bone);
      for (let j = 0; j < n; j++) {
        const s = j === 2 || n < 2, kk = calm || s ? k : clamp(k * 1.25 - .12 * j, 0, 1); if (kk <= 0 || kk >= 1) continue;
        const w = n > 1 ? (j - 2) * .3 : 0, L = (o.r || d) * (s ? 1 : .86), h = calm ? 1 : out(Math.min(1, kk * 2)), f = Math.min(1, (1 - kk) * 2) * (s ? 1 : .7), e = L * h, bx = o.x - uz * w, bz = o.z + ux * w, x = bx + ux * e, z = bz + uz * e, y0 = o.y + (n > 1 ? .3 : .5), y = Math.max(gy(x, z) + (n > 1 ? .28 : .45), y0 - .05), mxx = bx + ux * e * .78, mz = bz + uz * e * .78, my = y0 + (y - y0) * .78, t = n > 1 ? .06 : .16;
        E.rib.line(bx + ux * .25, y0, bz + uz * .25, mxx, my, mz, .03, t, c, 0, .75 * f); E.rib.line(mxx, my, mz, x, y, z, t, .01, c, .85 * f, .95 * f);
      }
    },
    dash(o, k) {
      const ya = o.y + .5, yb = gy(o.x2, o.z2) + .5, h = calm ? 1 : out(Math.min(1, k * 2)), t = calm ? 0 : out(clamp(k * 1.5 - .5, 0, 1)), f = Math.min(1, (1 - k) * 2), dx = o.x2 - o.x, dz = o.z2 - o.z, l = Math.hypot(dx, dz) || 1, sx = -dz / l, sz = dx / l, rise = Math.min(.7, l * .1);
      for (let i = 0; i < 4; i++) { const w = (i - 1.5) * .13, yo = (i % 2 ? .22 : -.18) + (i - 1.5) * .06; let ax = 0, ay = 0, az = 0; for (let j = 0; j <= 6; j++) { const q = t + (h - t) * j / 6, x = o.x + dx * q + sx * w, z = o.z + dz * q + sz * w, y = Math.max(ya + (yb - ya) * q + Math.sin(q * PI) * rise, gy(x, z) + .4) + yo; if (j) E.rib.line(ax, ay, az, x, y, z, i === 3 ? .035 : TAPER[j - 1], i === 3 ? .035 : TAPER[j], i === 3 ? C(P.linen) : C(P.black), f * .85 * (j - 1) / 6, f * .85 * j / 6); ax = x; ay = y; az = z; } }
    },
    zap(o, k) {
      const N = 7, f = Math.min(1, (1 - k) * 1.8), tick = calm ? 0 : Math.floor(k * 5), ya = o.y + .7, dx = o.x2 - o.x, dz = o.z2 - o.z, l = Math.hypot(dx, dz) || 1; let ax = o.x, ay = ya, az = o.z;
      for (let i = 1; i <= N; i++) { const q = i / N, n = i === N ? 0 : Math.sin(o.seed * 7 + i * 12.9 + tick * 4.1), m = i === N ? 0 : Math.cos(o.seed * 3 + i * 7.7 + tick * 5.3), x = o.x + dx * q - dz / l * n * .24, z = o.z + dz * q + dx / l * n * .24, y = Math.max(ya + (o.y2 - ya) * q, gy(x, z) + .35) + m * .2; E.rib.line(ax, ay, az, x, y, z, .16, .16, C(P.lantern), .4 * f, .4 * f); E.rib.line(ax, ay, az, x, y, z, .055, .055, C(0xf1e9cf), f, f); ax = x; ay = y; az = z; }
    },
    swarm(o, k) {
      const ya = o.y + .85, n = o.flag ? 8 : 12;
      for (let i = 0; i < n; i++) { const q = clamp(k * 1.35 - i / n * .35, 0, 1), s = o.seed + i * 2.4, w = .1 + .22 * Math.sin(q * PI), t = calm ? 0 : T * 14, x = o.x + (o.x2 - o.x) * q + Math.sin(s + t) * w, z = o.z + (o.z2 - o.z) * q + Math.cos(s * 1.7 + t) * w, y = Math.max(ya + (o.y2 - ya) * q + Math.sin(q * PI) * .4, gy(x, z) + .3) + Math.sin(s * 2.3 + t * .8) * w; if (o.glut) E.glow.put(x, y, z, .1, .1, .1, 0, 0, C(0xd6e27a), 1.1); else bug(E, x, y, z, i, o.flag, t + s); }
    },
    ring(o, k) {
      const R = E.rib, r = o.r * (calm ? 1 : out(Math.min(1, k * 1.9))), f = k < .4 ? 1 : (1 - k) / .6, busy = ring0.n > 40, n = clamp(12 + o.r * 9 | 0, 14, busy ? 18 : 44), w = Math.min(.42, .16 + o.r * .1);
      R.ground(o.x, o.z, Math.max(0, r - w), r, o.c, 0, .85 * f, n); R.ground(o.x, o.z, r, r + .05, o.c, .95 * f, .5 * f, n); if (!busy && o.r > 2 && !calm) for (const v of [.72, .46]) { const q = o.r * out(clamp(k * 1.9 - (1 - v) * .5, 0, 1)) * v; if (q > .1) R.ground(o.x, o.z, Math.max(0, q - .1), q, o.c, 0, .5 * f * v, n); } if (!busy) R.ground(o.x, o.z, 0, Math.max(0, r - w * .4), o.c, .05 * f, .22 * f, n);
    },
    heal(o, k) {
      const f = Math.min(1, (1 - k) * 2.5), c = C(0x9db56a);
      for (let i = 0; i < 3; i++) { const q = calm ? .4 : clamp(k * 1.25 - i * .12, 0, 1), a = o.seed + i * 2.1, s = .1 - i * .012, x = o.x + Math.cos(a) * .26, z = o.z + Math.sin(a) * .26 + .1, y = o.y + .45 + i * .16 + q * .65; E.rib.sign(x, y, z, -s, 0, s, 0, .06, c, f); E.rib.sign(x, y, z, 0, -s, 0, s, .06, c, f); }
    },
    miss(o, k) {
      const f = 1 - k, s = calm ? .3 : .12 + out(k) * .4, y = o.y + .5; for (const d of [-1, 1]) for (let i = 0; i < 2; i++) { const u = d * (s + i * .13), b = d * .1; E.rib.sign(o.x, y, o.z, u - b, .32, u, 0, .05, C(P.linen), f * (.85 - i * .35)); E.rib.sign(o.x, y, o.z, u, 0, u - b, -.32, .05, C(P.linen), f * (.85 - i * .35)); }
    },
    row(o, k) {
      if (G.KOOP) { // im Koop läuft die Reihe vom Tor zum Wald hinaus
        const [ux, uz] = G.outward(o.x, o.z), p = G.prog(o.x, o.z), h = calm ? 1 : out(Math.min(1, k * 1.6)), f = k < .4 ? 1 : (1 - k) / .6, c = C(P.lantern), a = -Math.max(0, 22 - p) * h, b = Math.min(20, Math.max(0, p - 2)) * h, N = 26; let l = null;
        for (let i = 0; i <= N; i++) { const t = a + (b - a) * i / N, q = [o.x + ux * t, o.z + uz * t]; if (l) for (const e of [-.46, .46]) { const n = [-uz * e, ux * e], i2 = .55, L = .07, V = (w, s) => [w[0] + n[0] * s, gy(w[0] + n[0] * s, w[1] + n[1] * s) + L, w[1] + n[1] * s]; E.rib.quad(...V(l, 1), ...V(q, 1), ...V(q, i2), ...V(l, i2), c, .65 * f, .65 * f, 0, 0); } l = q; }
        return;
      }
      const a = G.CFG.BUILD_MIN, b = G.CFG.BUILD_MAX + 1, h = calm ? 1 : out(Math.min(1, k * 1.6)), f = k < .4 ? 1 : (1 - k) / .6, c = C(P.lantern), x0 = o.x + (a - o.x) * h, x1 = o.x + (b - o.x) * h, zz = Math.floor(o.z) + .5, N = 22; let l = x0;
      for (let i = 1; i <= N; i++) { const x = x0 + (x1 - x0) * i / N; for (const e of [-.46, .46]) { const z = zz + e, i2 = zz + e * .55, L = .07; E.rib.quad(l, gy(l, z) + L, z, x, gy(x, z) + L, z, x, gy(x, i2) + L, i2, l, gy(l, i2) + L, i2, c, .65 * f, .65 * f, 0, 0); } l = x; }
      for (let x = Math.ceil(x0) + .3; x < x1 - .3; x += 1.5) { const g = gy(x, zz) + .1; for (const s of [-1, 1]) E.rib.line(x + .16, gy(x + .16, zz + s * .24) + .1, zz + s * .24, x - .12, g, zz, .07, .07, c, .8 * f, .8 * f); }
    },
  };
  function bug(S, x, y, z, i, moth, t) { const w = calm ? 1 : .75 + .35 * Math.sin(t * 3 + i); if (moth) S.chip.put(x, y, z, .12 * w, .045, .085, t, i, C(P.bone), 1.25); else S.chip.put(x, y, z, .085, .07, .11, t * .3 + i, 0, C(i % 3 ? P.black : P.honey), i % 3 ? .7 : 1.25); }

  // ---------- Zustände: jeden Frame unmittelbar gezeichnet ----------
  const fresh = () => { if (stale) { each(Z, reset); stale = false; } };
  function status(e, x, y, z, dt, h) {
    h = h || 1; let s = seen.get(e); if (!s) seen.set(e, s = { x, y, z, h, f: 0, p: Math.random() * 10 }); const mob = !!G.squadSize && !e.fly && G.squadSize(e) > 1, moved = Math.hypot(x - s.x, z - s.z);
    if (!calm && dt > 0 && !e.fly && e.alive !== false && moved > dt * .35 && moved < 1 && np < MAXP * .45 && Math.random() < dt * (mob ? 2.6 : 1.5)) { const a = x + rnd(-.45, .45), b = z + rnd(-.45, .45); if (!G.inWater(a, b)) part(DUST, a, gy(a, b) + .08, b, rnd(-.2, .2), .3, rnd(-.2, .2), 1.3, rnd(.26, .42), 0, C(P.path)); } // Marschstaub
    s.x = x; s.y = y; s.z = z; s.h = h; s.f = frame;
    if (e.alive === false || e.down > 0) return;
    const bees = e.bees ? e.bees.length : 0; let neu = 0; if (N) neu = N.status(e, x, y, z, h, (calm ? 0 : T) + s.p, mob ? .4 : clamp(h * .24, .2, .7), mob ? .58 : clamp(h * .36, .32, 1.1), mob, fresh); if (!(e.burn || e.poison || bees || e.stun > 0 || e.slow > 0 || e.mark > 0 || e.conf > 0 || e.inv > 0 || e.haste > 0)) return;
    fresh(); const t = (calm ? 0 : T) + s.p, w = mob ? .4 : clamp(h * .24, .2, .7), R = Z.rib, feet = mob ? .58 : clamp(h * .36, .32, 1.1), big = clamp(Math.sqrt(h), .9, 1.6); let top = y + h + .1 + neu;
    if (e.burn) for (let i = 0; i < 8; i++) { const q = (t * 1.5 + i * .37) % 1, a = i * 2.4 + s.p, m = (1 - q * .85) * .19 * big; Z.glow.put(x + Math.cos(a) * w * (1 - q * .5), y + h * (.25 + q * .75), z + Math.sin(a) * w * (1 - q * .5), m, m * 1.7, m, a + q * 2, 0, C(i % 3 ? P.ember : P.lantern)); }
    if (e.burn && !calm) for (let i = 0; i < 3; i++) { const q = (t * .45 + i / 3 + s.p) % 1, m = (.12 + q * .3) * big * Math.min(1, (1 - q) * 3); Z.dust.put(x + Math.sin(i * 2.1 + s.p + q) * w * .5 + q * .25, y + h * (.8 + q * 1.5), z, m, m, m, 0, 0, C(P.black), 1.6); }
    if (e.poison) for (let i = 0; i < 4; i++) { const q = (t * .7 + i * .29) % 1, a = i * 1.9 + s.p + 1, m = Math.sin(q * PI) * .12 * big; Z.glow.put(x + Math.cos(a) * w * 1.15, y + h * (.8 - q * .6), z + Math.sin(a) * w * 1.15, m, m * 1.25, m, a, 0, C(P.poison)); if (i < 2) { const g = .32 * big; Z.dust.put(x + Math.cos(a + t * .5) * w, y + .12 + i * .1, z + Math.sin(a + t * .5) * w, g, g * .6, g, a, 0, C(P.poison)); } }
    for (let i = 0; i < bees; i++) { const a = t * (3 + i % 3 * .7) + i * TAU / bees, r = w + .14 + i % 2 * .07; if (N && e.bees[i].moth === 2) { const b = a * .6, u = x + Math.cos(b) * feet, v = z + Math.sin(b) * feet; N.ratte(u, gy(u, v), v, -Math.sin(b), Math.cos(b), .95, t * 22 + i, Z); continue; } bug(Z, x + Math.cos(a) * r, y + h * .6 + Math.sin(a * 1.6 + i) * .2 * h, z + Math.sin(a) * r, i, e.bees[i].moth, t * 4 + i); }
    if (e.slow > 0) for (let i = 0; i < 4; i++) R.ground(x, z, feet, feet + .07, C(0x8fa9b5), .85, .85, 4, i * PI / 2 + .25 + t * .15, 1.05);
    if (e.mark > 0) { const c = C(P.ember), r = feet + .13; R.ground(x, z, r, r + .05, c, .9, .9, 18); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; R.ground(x, z, r - .12, r + .2, c, .95, .95, 1, a - .07, .14); } }
    if (e.stun > 0) { for (let i = 0; i < 3; i++) { const a = t * 4 + i * TAU / 3, m = .1 * big; Z.glow.put(x + Math.cos(a) * w * .9, top, z + Math.sin(a) * w * .9, m, m * 1.3, m, a, .6, C(P.lantern)); } R.hoop(x, top - .02, z, w * .9, .03, C(P.straw), .7, 12); top += .2; }
    if (e.conf > 0) { const c = C(P.madness); let ax = 0, ay = 0; for (let i = 0; i <= 14; i++) { const a = i * .85 + t * 4, r = (.03 + i * .013) * big, bx = Math.cos(a) * r, by = Math.sin(a) * r; if (i) R.sign(x, top + .14, z, ax, ay, bx, by, .05, c, 1); ax = bx; ay = by; } top += .4; }
    if (e.inv > 0) { const c = C(P.ghost), a = Math.min(1, e.inv * 3) * .8; for (let i = 0; i < 3; i++) { const q = i / 3 + .12; R.hoop(x, y + h * q, z, w + .16, .045, c, a * (i === 1 ? 1 : .6), 14); } R.hoop(x, y + h * .12, z, w + .16, h * .67, c, a * .16, 14); }
    if (e.haste > 0) for (let i = 0; i < 2; i++) { const q = calm ? .3 + i * .3 : (t * 1.3 + i * .5) % 1, a = Math.sin(q * PI) * .95, m = .1 * big; for (const d of [-1, 1]) R.sign(x, y + h * (.15 + q * .55), z, d * (w + .2) - m, -m * .7, d * (w + .2), m * .5, .05, C(P.lantern), a), R.sign(x, y + h * (.15 + q * .55), z, d * (w + .2) + m, -m * .7, d * (w + .2), m * .5, .05, C(P.lantern), a); }
  }
  // Honigfäden: jeder Gegner hängt am nächsten schon verbundenen Gegner derselben Gruppe
  const hon = [];
  function links(list) {
    hon.length = 0; for (const e of list) if (e.honey && e.alive !== false && hon.length < 80) hon.push(e); if (!hon.length) return; fresh();
    const c = C(P.honey), R = Z.rib;
    for (let i = 0; i < hon.length; i++) {
      const e = hon[i], a = seen.get(e), ex = a ? a.x : e.x, ez = a ? a.z : e.z, ey = a ? a.y + a.h * .5 : gy(ex, ez) + .5, r = G.squadSize && G.squadSize(e) > 1 ? .85 : a ? clamp(a.h * .36, .3, 1) : .34; let n = null, nd = 36;
      R.ground(ex, ez, 0, r, c, .75, .45, 9, i, TAU, .04);
      for (let j = 0; j < i; j++) { const o = hon[j]; if (o.honey !== e.honey) continue; const d = (o.x - e.x) ** 2 + (o.z - e.z) ** 2; if (d < nd) { nd = d; n = o; } } if (!n) continue;
      const b = seen.get(n), bx = b ? b.x : n.x, bz = b ? b.z : n.z, by = b ? b.y + b.h * .5 : gy(bx, bz) + .5, sag = .08 + Math.sqrt(nd) * .09; let x = ex, y = ey, z = ez, w = .1;
      for (let k = 1; k <= 8; k++) { const q = k / 8, u = ex + (bx - ex) * q, v = ez + (bz - ez) * q, t = Math.max(ey + (by - ey) * q - Math.sin(q * PI) * sag, gy(u, v) + .1), m = .035 + .065 * Math.abs(q * 2 - 1); R.line(x, y, z, u, t, v, w, m, c, .95, .95); x = u; y = t; z = v; w = m; }
    }
    hon.length = 0;
  }

  const drop = o => { o.tgt = null; o.c = null; free.push(o); };
  return {
    group: root,
    // Text, Burgtreffer und Mitternacht gehen nie verloren, vom Rest höchstens START je Frame
    play(list) { let n = 0; calm = mq.matches; for (let i = 0; i < list.length; i++) { const f = list[i], must = f.t === 'proc' || f.t === 'kombo' || f.t === 'castle' || f.t === 'midnight'; if (must || n++ < START) start(f); } list.length = 0; },
    update(dt, S) {
      dt = clamp(dt || 0, 0, .25); calm = mq.matches; T += dt; frame++; each(E, reset);
      ring0.n = 0; for (const o of live) if (o.t === 'ring') ring0.n++;
      for (let i = live.length - 1; i >= 0; i--) { const o = live[i]; if (o.k >= 1) { if (o.t === 'shot') DRAW.shot(o, 1); live[i] = live[live.length - 1]; live.pop(); drop(o); continue; } (DRAW[o.t] || N.DRAW[o.t])(o, o.k); o.k += dt / o.dur; }
      if (KF && S) KF.draw(S, dt); particles(dt); each(E, flush);
      if (stale) each(Z, reset); each(Z, flush); stale = true;
      const td = Math.min(dt, .04); textT += td; for (const o of texts) { if (!o.on) continue; o.t -= td; if (o.t <= 0) hide(o); else place(o); } for (const o of kombos) setzeKombo(o, td); // Texte laufen auch bei 4× lesbar langsam
      if (nightT > 0) { nightT = Math.max(0, nightT - td); const q = 1 - nightT / 1.3, a = calm ? Math.sin(q * PI) * .4 : Math.min(1, q * 7) * Math.min(1, (1 - q) * 1.7) * .72; night.style.visibility = nightT ? 'visible' : 'hidden'; night.style.opacity = a.toFixed(3); }
    },
    clear() { if (KF) KF.clear(); while (live.length) drop(live.pop()); np = 0; each(E, reset); each(E, flush); each(Z, reset); each(Z, flush); stale = true; texts.forEach(hide); for (const o of kombos) { o.t = 0; o.el.style.visibility = 'hidden'; } nightT = 0; night.style.opacity = '0'; night.style.visibility = 'hidden'; },
    status, links, get kick() { const k = kick; kick = 0; return k; }, set fight(v) { X.fight = v; },
    get stats() { return { live: live.length, particles: np, quads: E.rib.n, statusQuads: Z.rib.n }; },
  };
};
}
