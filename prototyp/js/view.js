// Verbindet Spielzustand, Modelle (G.M) und Effekte (G.createEffects): Kamera, Figuren, Balken, Marken, Auswahl, Porträts.
// Verändert den Spielzustand nie, außer S.fx zu leeren.
{
let MX = G.CFG.W / 2, MZ = G.CFG.H / 2; // Blickmitte, im Koop die Mitte der betrachteten Seite
const K = G.K, PI = Math.PI, W = G.CFG.W, H = G.CFG.H, KO = G.KOOP ? G.CENTER : null, GATE = G.GATE || { x: G.CFG.CASTLE_X, z: MZ }; // Maße nur aus den Spieldaten
const FOOT = G.CFG.FOOT || 1, HALF = FOOT / 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const FIG = 1.38;          // Figuren größer, als ein Feld nahelegt, damit man sie aus der Ferne erkennt
const _v = new THREE.Vector3();

// ---------- Modelle holen: figures-glb.js und geraet.js ----------
const warned = {};
function getModel(kind, key, lvl) {
  try { return G.M[kind](key, lvl); } catch (e) { if (!warned[key]) { warned[key] = 1; console.error('Modell ' + key + ' fehlerhaft:', e); } const o = new THREE.Group(); o.userData = { rig: {}, height: 1.1, animate() {} }; return o; }
}
function plainWorld() {
  const group = new THREE.Group(), g = new THREE.PlaneGeometry(W + 48, H + 41, 210, 150); g.rotateX(-PI / 2); g.translate(MX, 0, MZ - 4);
  const p = g.attributes.position, col = [], a = K.lin(K.PAL.grassLow), b = K.lin(K.PAL.grassHigh), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const y = G.height(p.getX(i), p.getZ(i)); p.setY(i, y); c.copy(a).lerp(b, clamp((y + .3) / 2.3, 0, 1)); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, metalness: 0 })); m.receiveShadow = true; group.add(m);
  for (const [x, z] of G.ROCKS) K.add(group, 'rock', K.PAL.stone, [x + .5, G.height(x + .5, z + .5) + .25, z + .5], [.9, .9, .9]);
  K.add(group, 'box', K.PAL.stone, [GATE.x + 1.4, 2.4, GATE.z], [.8, 3, H]); const sun = new THREE.DirectionalLight(0xe8d2b4, .95); sun.position.set(-14, 20, -8); group.add(sun, new THREE.HemisphereLight(0xaab8c6, 0x4b4438, .6));
  return { group, sun, update() {}, setGrid() {}, fog: null };
}
function plainEnv(renderer) { // schlichter Himmel, falls die Welt kein Umgebungslicht liefert
  const g = new THREE.SphereGeometry(20, 24, 16), p = g.attributes.position, c = [], a = K.lin(0x9fb0c2), b = K.lin(0x4d4636), q = new THREE.Color(); for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 20; q.copy(b).lerp(a, clamp(y * 2.5 + .5, 0, 1)); if (p.getX(i) < -8 && y > .2) q.multiplyScalar(1.8); c.push(q.r, q.g, q.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  const sc = new THREE.Scene(); sc.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }))); const m = new THREE.PMREMGenerator(renderer), t = m.fromScene(sc, .03).texture; m.dispose(); g.dispose(); return t;
}
const plainFx = () => ({ play(l) { l.length = 0; }, update() {}, clear() {}, status() {}, links() {} });

// ---------- Zustandsfarben: Varianten des einen Figurenmaterials ----------
const LIFT = { a: 1.9, f: 1.4 }; // Figuren stehen meist im Gegenlicht, etwas heller als die Landschaft heben sie sich ab
const TINT = { base: [1, 1, 1, 0, 0, 0], flash: [1.15, 1.1, 1.05, .2, .17, .14], dead: [.5, .48, .47, 0, 0, 0],
  frost: [.62, 1.25, 1.9, .06, .2, .34], kalt: [.82, 1.05, 1.3, .01, .05, .1], spuk: [.45, 1.3, 1.15, .05, .34, .28, .55], temp: [.7, 1, .95, .06, .2, .18, .66], dying: [1, .65, .62, .2, .03, .04, .82], shade: [1, 1, 1, .02, .01, .05, .8], ok: [.85, 1, .88, .08, .16, .09, .65], bad: [1, .5, .45, .3, .03, .02, .6], fuse: [1, .95, .75, .22, .17, .06, .75] };
// Farbwirkung eines Zustands als { mul, add }: gilt für Einzelmodelle und Trupps gleichermaßen
const looks = {};
const look = (st, side = 'a') => looks[st + side] || (looks[st + side] = (() => { const t = TINT[st]; const mul = [t[0] * LIFT[side], t[1] * LIFT[side], t[2] * LIFT[side]], add = st === 'base' ? FILL[side] : [t[3], t[4], t[5]];
  return Object.assign(new THREE.Color(...mul.map((v, i) => v * (1 + add[i] * 3))), { mul, add, opacity: t[6] || 1, state: st }); })()); // als Farbe direkt für Trupps nutzbar
const mats = {};
const FILL = { a: [.02, .027, .034], f: [.034, .027, .021] }; // schwaches Fülllicht: eigene Leute kühl, Gegner kaum merklich warm, damit ihre Modelle unterscheidbar bleiben
const mat = (st, side = 'a', fein = false) => mats[st + side + fein] || (mats[st + side + fein] = (() => { const l = look(st, side), m = fein ? G.F.shine(G.F.bodyMat.clone()) : K.shine(K.bodyMat.clone()); m.color.setRGB(...l.mul); m.emissive.setRGB(...l.add.map(v => v * v * 1.6)); if (l.opacity < 1) { m.transparent = true; m.opacity = l.opacity; } return m; })());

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
    this.tone = null; this.memo = new WeakMap(); const me = this.mesh = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = order; scene.add(me);
  }
  ton(c) { if (!this.tone) return c; let t = this.memo.get(c); if (!t) { const q = this.tone(c); this.memo.set(c, t = [q.r, q.g, q.b]); } return t; }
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
    c = this.ton(c);
    const h = (i, j) => G.height(i, j) + .05; this.quad(sp, x - s, h(x - s, z + s), z + s, x + s, h(x + s, z + s), z + s, x + s, h(x + s, z - s), z - s, x - s, h(x - s, z - s), z - s, c[0], c[1], c[2], a);
  }
  circleAt(x, y, z, rad, w, c, a, seg = 28) { // waagerechter Ring in fester Höhe, etwa auf dem Torhaus
    c = this.ton(c); for (let i = 0; i < seg; i++) { const p = [i, i + 1].map(k => k / seg * Math.PI * 2), q = (k, r) => [x + Math.cos(p[k]) * r, y, z + Math.sin(p[k]) * r]; this.quad(0, ...q(0, rad), ...q(1, rad), ...q(1, rad - w), ...q(0, rad - w), c[0], c[1], c[2], a); }
  }
  circle(x, z, rad, w, c, a, seg = 48, up = .06) {
    c = this.ton(c); let px, py, pz, qx, qy, qz; const i0 = Math.max(0, rad - w);
    for (let i = 0; i <= seg; i++) { const t = i / seg * PI * 2, co = Math.cos(t), s = Math.sin(t), ax = x + co * i0, az = z + s * i0, bx = x + co * rad, bz = z + s * rad, ay = G.height(ax, az) + up, by = G.height(bx, bz) + up; if (i) this.quad(0, px, py, pz, qx, qy, qz, bx, by, bz, ax, ay, az, c[0], c[1], c[2], a); px = ax; py = ay; pz = az; qx = bx; qy = by; qz = bz; }
  }
  patch(x0, z0, x1, z1, n, c, a, up = .06) {
    c = this.ton(c);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a0 = lerp(x0, x1, i / n), a1 = lerp(x0, x1, (i + 1) / n), b0 = lerp(z0, z1, j / n), b1 = lerp(z0, z1, (j + 1) / n); this.quad(0, a0, G.height(a0, b1) + up, b1, a1, G.height(a1, b1) + up, b1, a1, G.height(a1, b0) + up, b0, a0, G.height(a0, b0) + up, b0, c[0], c[1], c[2], a); }
  }
  patchRow(x0, z0, x1, z1, w, n, c, a, up = .07) { // schmaler Streifen entlang einer Achse, folgt dem Gelände
    c = this.ton(c); const vx = x0 === x1, dx = vx ? w : 0, dz = vx ? 0 : w; for (let i = 0; i < n; i++) { const ax = lerp(x0, x1, i / n), az = lerp(z0, z1, i / n), bx = lerp(x0, x1, (i + 1) / n), bz = lerp(z0, z1, (i + 1) / n), ya = G.height(ax, az) + up, yb = G.height(bx, bz) + up; this.quad(0, ax - dx, ya, az - dz, bx - dx, yb, bz - dz, bx + dx, yb, bz + dz, ax + dx, ya, az + dz, c[0], c[1], c[2], a); }
  }
  flush() { this.g.setDrawRange(0, this.n * 6); this.mesh.visible = this.n > 0; for (const a of [this.aP, this.aU, this.aC]) { a.updateRange.count = this.n * 4 * a.itemSize; a.needsUpdate = true; } this.n = 0; }
}
const COL = { schwung: [1, .9, .55], back: [.05, .04, .035], foe: [.72, .2, .15], ally: [.42, .64, .72], hurt: [.82, .58, .24], summon: [.52, .66, .61], pip: [.86, .7, .36], foeRing: [.74, .16, .1], allyRing: [.46, .68, .82], straw: [.8, .7, .5], dirt: [.26, .1, .07], ghost: [.55, .76, .7], sel: [.92, .8, .52], ok: [.5, .76, .52], bad: [.8, .24, .17], join: [.92, .73, .32] };

// ---------- Niedergetretenes Gras: kleine Karte des Feldes, die Pflanzen der Welt ducken sich dort ----------
const TR = 4, TW = G.CFG.W * TR, TH = G.CFG.H * TR, trod = new Uint8Array(TW * TH * 4), trodTex = new THREE.DataTexture(trod, TW, TH, THREE.RGBAFormat); trodTex.magFilter = trodTex.minFilter = THREE.LinearFilter;
const press = (x, z) => { const R = 1.12 * TR, cx = x * TR, cz = z * TR; for (let j = Math.max(0, Math.floor(cz - R)); j <= Math.min(TH - 1, cz + R); j++) for (let i = Math.max(0, Math.floor(cx - R)); i <= Math.min(TW - 1, cx + R); i++) { const q = 1.25 - Math.max(Math.abs(i + .5 - cx), Math.abs(j + .5 - cz)) / R; if (q > 0) { const k = (j * TW + i) * 4, v = Math.min(255, trod[k] + 26, 1e3 * q | 0); if (v > trod[k]) trod[k] = v; } } };
let healed = 0; const recover = () => { if (++healed % 6) return;  for (let k = 0; k < trod.length; k += 4) if (trod[k]) trod[k] -= Math.min(trod[k], 12); trodTex.needsUpdate = true; };
// Stoffe eines Schauplatzes übersetzt three.js einmal je Ort: Sein Zwischenspeicher sieht sonst nur den Namen und nähme den Shader der letzten Karte
function eigen(root, ort) { root.traverse(o => { if (o.geometry) for (const m of Array.isArray(o.material) ? o.material : [o.material]) { if (m.userData.ort || m === K.bodyMat || m.isShaderMaterial) continue; m.userData.ort = ort; const alt = m.customProgramCacheKey, base = String(m.onBeforeCompile), own = Object.hasOwn(m, 'customProgramCacheKey'); m.customProgramCacheKey = function () { return (own ? alt.call(this) : base) + '|ort-' + ort; }; } }); }
function duck(root) { // hängt sich an die Pflanzenmaterialien der Welt, ohne deren Datei zu ändern
  const seen = new Set(); root.traverse(o => { if (!o.isInstancedMesh || !/^natur-(gras|segge|stroh|hochgras|kraut|farn|blum)/.test(o.name)) return; const src = o.material; if (Array.isArray(src)) return;
    if (!src.userData.duck) { const old = src.onBeforeCompile, key = src.customProgramCacheKey; src.userData.duck = true; seen.add(src); src.onBeforeCompile = function (s, r) { old.call(this, s, r); s.uniforms.trod = { value: trodTex }; s.vertexShader = 'uniform sampler2D trod;\n' + s.vertexShader.replace('#include <project_vertex>', `#ifdef USE_INSTANCING
      { vec2 tp = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xz / vec2(${G.CFG.W}., ${G.CFG.H}.); if (all(greaterThan(tp, vec2(0.))) && all(lessThan(tp, vec2(1.)))) transformed.y *= 1. - .72 * texture2D(trod, tp).r; }
#endif
#include <project_vertex>`); }; src.customProgramCacheKey = function () { return (key ? key.call(this) : '') + '|duck'; }; src.needsUpdate = true; } });
  return seen.size;
}
// ---------- Entwicklung des Bildes ----------
// Die Szene wird linear mit hohem Umfang in ein Zwischenbild gerechnet (mit Kantenglättung), danach:
//   Ebene 0 = Welt und Figuren -> Umgebungsverdeckung aus der Tiefe -> Ebene 1 = Effekte, Bodenmarken, Schatten unter Männern (bleiben unverdeckt)
//   -> Leuchten -> Belichtung, ACES, Farbstimmung, Randabdunklung, sRGB -> Ebene 2 = Balken in festen Farben direkt aufs Bild
// Renderer bleibt deshalb auf LinearEncoding/NoToneMapping; die Umrechnung steht nur hier und in K.develop.
const VS = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const DEVELOP = `uniform float uExp; vec3 fit(vec3 v) { return (v * (v + .0245786) - .000090537) / (v * (.983729 * v + .4329510) + .238081); }
  vec3 develop(vec3 c) { c *= uExp / .6; c = fit(vec3(dot(c, vec3(.59719, .35458, .04823)), dot(c, vec3(.07600, .90834, .01566)), dot(c, vec3(.02840, .13383, .83777))));
    return clamp(vec3(dot(c, vec3(1.60475, -.53108, -.07367)), dot(c, vec3(-.10208, 1.10813, -.00605)), dot(c, vec3(-.00327, -.07276, 1.07602))), 0., 1.); }
  vec3 toSRGB(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(.0031308, c)); }`;
// Sonnenschatten mit weichem Rand, 3 Proben je Bildpunkt, am Rand 8. Ersetzt den PCFSoft-Zweig von three für alle Materialien.
// shadow.radius = Halbschatten je Tiefeneinheit in Kartenmaßen (setzt view.js aus dem Ausschnitt der Sonnenkamera)
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace('float getShadow(', `
#if __VERSION__ >= 300
 #define tiefe(m, u) unpackRGBAToDepth(textureLod(m, u, 0.))
#else
 #define tiefe(m, u) unpackRGBAToDepth(texture2D(m, u))
#endif
  float softSun(sampler2D m, vec2 size, float k, vec3 c) {
    float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832, o = 0., w = clamp(k * .012, 1.6 / size.x, .0024); c.z -= w * .16;
    for (int i = 0; i < 3; i++) { float t = a + float(i) * 2.0944; o += step(c.z, tiefe(m, c.xy + vec2(cos(t), sin(t)) * w)); }
    if (o < .5 || o > 2.5) return o / 3.; // eindeutig hell oder dunkel: weitere Proben nur am Rand
    for (int i = 0; i < 5; i++) { float t = a + .6 + float(i) * 1.2566; o += step(c.z, tiefe(m, c.xy + vec2(cos(t), sin(t)) * w * .6)); }
    return o / 8.; }
  float getShadow(`).replace('#if defined( SHADOWMAP_TYPE_PCF )', '#if defined( SHADOWMAP_TYPE_PCF_SOFT )\n shadow = softSun(shadowMap, shadowMapSize, shadowRadius, shadowCoord.xyz);\n#elif defined( SHADOWMAP_TYPE_PCF )');
class Post {
  constructor(renderer) {
    this.r = renderer; this.gl2 = renderer.capabilities.isWebGL2; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneBufferGeometry(2, 2)); this.q.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.q); this.sc.autoUpdate = false;
    const M = (u, fragmentShader, o = {}) => new THREE.ShaderMaterial({ uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), vertexShader: VS, fragmentShader, depthTest: false, depthWrite: false, ...o });
    this.ao = M({ tD: null, iP: new THREE.Matrix4(), uF: new THREE.Vector2(), px: new THREE.Vector2(), N: 10, uR: 0 }, `varying vec2 vUv; uniform sampler2D tD; uniform mat4 iP; uniform vec2 uF, px; uniform int N; uniform float uR; const float R = .95;
      vec3 V(vec2 u) { vec4 p = iP * vec4(u * 2. - 1., texture2D(tD, u).x * 2. - 1., 1.); return p.xyz / p.w; }
      void main() { if (texture2D(tD, vUv).x >= .99999) { gl_FragColor = vec4(1., 1e3, 0., 1.); return; }
        vec3 p = V(vUv), a = V(vUv + vec2(px.x, 0.)) - p, b = p - V(vUv - vec2(px.x, 0.)), c = V(vUv + vec2(0., px.y)) - p, d = p - V(vUv - vec2(0., px.y));
        vec3 n = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(d.z) ? c : d)); vec2 g = mod(floor(gl_FragCoord.xy), 4.); float ang = (g.x * 4. + mod(g.y * 7. + g.x * 5., 16.)) * .3927 + uR, o = 0., m = 0.;
        for (int i = 0; i < 20; i++) { if (i >= N) break; float t = (float(i) + .6) / float(N); vec2 e = vec2(cos(ang), sin(ang)) * uF * R * .5 * (t * t * .8 + t * .2) / -p.z; ang += 2.4; vec3 v = V(vUv + e) - p; float l = length(v) + 1e-4; o += max(0., dot(v, n) / l - .12) * (1. - smoothstep(R * .5, R * 1.5, l)); m += 1.; }
        gl_FragColor = vec4(mix(1., clamp(1. - o / m * 1.9, .15, 1.), 1. - smoothstep(60., 110., -p.z)), -p.z, 0., 1.); }`);
    // Lichtbahnen und Höhennebel: Sehstrahl durch die Schattenkarte der Sonne
    this.air = M({ tD: null, tS: null, iP: new THREE.Matrix4(), cW: new THREE.Matrix4(), sM: new THREE.Matrix4(), sun: new THREE.Vector3(), hgt: 2.2, N: 20 }, `#include <packing>
      varying vec2 vUv; uniform sampler2D tD, tS; uniform mat4 iP, cW, sM; uniform vec3 sun; uniform float hgt; uniform int N;
      void main() { float dep = texture2D(tD, vUv).x; vec4 q = iP * vec4(vUv * 2. - 1., dep * 2. - 1., 1.); vec3 v = q.xyz / q.w, o = cW[3].xyz, p = (cW * vec4(v, 1.)).xyz, d = p - o; float L = length(d); d /= L; L = min(L, 95.);
        float top = hgt * 3.2, a = d.y < -1e-3 ? max(0., (top - o.y) / d.y) : 0., st = max(0., L - a) / float(N), t = a + st * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), sum = 0.;
        for (int i = 0; i < 32; i++) { if (i >= N) break; vec3 x = o + d * t; vec4 c = sM * vec4(x, 1.); vec3 u = c.xyz / c.w; float lit = u.x > 0. && u.x < 1. && u.y > 0. && u.y < 1. && u.z < 1. ? step(u.z - .002, unpackRGBAToDepth(texture2D(tS, u.xy))) : 1.; sum += (.18 + .82 * lit) * exp(-max(0., x.y + .3) / hgt) * st; t += st; }
        float g = dot(d, sun); gl_FragColor = vec4(sum * (.55 + .9 * pow(max(0., g * .5 + .5), 3.)), -v.z, 0., 1.); }`);
    this.blur = M({ t: null, px: new THREE.Vector2() }, `varying vec2 vUv; uniform sampler2D t; uniform vec2 px; void main() { vec2 c = texture2D(t, vUv).xy; float s = 0., w = 0.; for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) { vec2 q = texture2D(t, vUv + (vec2(float(x), float(y)) + .5) * px).xy; float k = 1. / (.05 + abs(q.y - c.y)); s += q.x * k; w += k; } gl_FragColor = vec4(s / w, c.y, 0., 1.); }`);
    this.lay = M({ t: null }, 'varying vec2 vUv; uniform sampler2D t; void main() { float a = texture2D(t, vUv).x; gl_FragColor = vec4(mix(vec3(a), vec3(1.), a * vec3(.10, .05, 0.)), 1.); }', { transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor });
    this.bright = M({ t: null, px: new THREE.Vector2(), uExp: 1 }, 'varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float uExp; vec3 g(vec2 o) { return min(texture2D(t, vUv + o * px).rgb * uExp, vec3(6.)); } void main() { vec3 c = (g(vec2(-1., -1.)) + g(vec2(1., -1.)) + g(vec2(-1., 1.)) + g(vec2(1., 1.))) * .25; float m = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(.9, 2.5, m) / uExp, 1.); }');
    this.soft = M({ t: null, d: new THREE.Vector2() }, 'varying vec2 vUv; uniform sampler2D t; uniform vec2 d; void main() { vec3 c = texture2D(t, vUv).rgb * .227; c += (texture2D(t, vUv + d * 1.385).rgb + texture2D(t, vUv - d * 1.385).rgb) * .316; c += (texture2D(t, vUv + d * 3.231).rgb + texture2D(t, vUv - d * 3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.); }');
    // stehendes Landschaftsbild: Farbe samt Tiefe zurückholen, Durchgänge mitteln
    this.copy = M({ t: null, tD: null }, 'varying vec2 vUv; uniform sampler2D t; uniform highp sampler2D tD; void main() { gl_FragColor = vec4(texture2D(t, vUv).rgb, 1.); gl_FragDepthEXT = texture2D(tD, vUv).x; }', { depthTest: true, depthWrite: true, depthFunc: THREE.AlwaysDepth, blending: THREE.NoBlending });
    this.mean = M({ t: null, k: 1 }, 'varying vec2 vUv; uniform sampler2D t; uniform float k; void main() { gl_FragColor = vec4(min(texture2D(t, vUv).rgb, vec3(24.)), k); }', { transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    // Schatten der Truppen auf alles Sichtbare; wo die Landschaft schon Schatten wirft, kommt keiner dazu
    this.sha = M({ tL: null, tD: null, tC: null, tS: null, iP: new THREE.Matrix4(), cW: new THREE.Matrix4(), sM: new THREE.Matrix4(), uK: 1, uW: .001 }, `#include <packing>
      varying vec2 vUv; uniform highp sampler2D tD, tL; uniform sampler2D tC, tS; uniform mat4 iP, cW, sM; uniform float uK, uW;
      void main() { float dep = texture2D(tD, vUv).x; if (dep >= .99999) discard; vec4 q = iP * vec4(vUv * 2. - 1., dep * 2. - 1., 1.); vec4 u = sM * cW * vec4(q.xyz / q.w, 1.); vec3 c = u.xyz / u.w; if (c.x <= 0. || c.x >= 1. || c.y <= 0. || c.y >= 1. || c.z >= 1.) discard;
        float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832, o = 0., f = 0.; for (int i = 0; i < 12; i++) { float r = sqrt((float(i) + .5) / 12.), w = a + float(i) * 2.39996; vec2 p = c.xy + vec2(cos(w), sin(w)) * r * uW; o += step(unpackRGBAToDepth(texture2D(tC, p)), c.z - .0011); if (i < 5) f += step(unpackRGBAToDepth(texture2D(tS, p)), c.z - .0012); }
        gl_FragColor = vec4(mix(vec3(1.), vec3(.36, .41, .54), o / 12. * (1. - f / 5.) * uK * (dep < texture2D(tL, vUv).x - 1e-6 ? .3 : 1.)), 1.); }`, { transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor });
    this.end = M({ uNeu: 1, uS: new THREE.Vector2(), t: null, b: null, g: null, tD: null, uB: 0, uExp: 1, uV: 1, uMul: new THREE.Vector3(1, 1, 1), uLo: new THREE.Vector3(1, 1, 1), uHi: new THREE.Vector3(1, 1, 1), uNight: 0, uLN: 0, uL: Array.from({ length: 32 }, () => new THREE.Vector4()), uLF: new Array(32).fill(0), uG: new THREE.Vector3(), uDof: new THREE.Vector4(), iP: new THREE.Matrix4() }, `varying vec2 vUv; uniform sampler2D t, b, g, tD; uniform float uNeu, uB, uV, uNight, uLF[32]; uniform int uLN; uniform vec4 uL[32]; uniform vec3 uG, uMul, uLo, uHi; uniform vec4 uDof; uniform mat4 iP;
      float zAt(vec2 u) { vec4 p = iP * vec4(u * 2. - 1., texture2D(tD, u).x * 2. - 1., 1.); return -p.z / p.w; } ${DEVELOP}
      void main() { vec4 s = texture2D(t, vUv); vec3 c = s.rgb;
        if (uDof.w > .5) { float k = smoothstep(uDof.x, uDof.y, zAt(vUv)) * uDof.z; if (k > .4) { vec3 m = c; float w = 1.; for (int i = 0; i < 14; i++) { float r = sqrt((float(i) + .5) / 14.) * k, a = float(i) * 2.39996; vec2 u = vUv + vec2(cos(a), sin(a)) * r / vec2(textureSize(t, 0)); float q = step(uDof.x, zAt(u)); m += min(texture2D(t, u).rgb, vec3(8.)) * q; w += q; } c = m / w; } } // nur hinter dem Spielfeld
        if (uG.x + uG.y + uG.z > 0.) c += texture2D(g, vUv).x * uG; if (uV > .5) { vec3 e = uMul; if (uNight > .01) { // Leuchtendes bleibt hell, Laternen holen Farbe und Licht zurück
            if (uLN > 0) { vec4 q = iP * vec4(vUv * 2. - 1., texture2D(tD, vUv).x * 2. - 1., 1.); vec3 p = q.xyz / q.w, g = vec3(0.); for (int i = 0; i < 32; i++) { if (i >= uLN) break; vec3 d = p - uL[i].xyz; float f = max(0., 1. - dot(d, d) / (uL[i].w * uL[i].w)); g += f * f * uLF[i] * vec3(1.25, .86, .46); } g = g / (1. + dot(g, vec3(.33)) * .7); e += g * 1.5; }
            e = mix(e, max(e, vec3(1.)), smoothstep(.9, 2.2, max(c.r, max(c.g, c.b)) * uExp)); } c *= e; } if (uB > 0.) c += texture2D(b, vUv).rgb * uB; if (uV < .5 && s.a > 0.) c /= s.a; c = develop(c);
        if (uV > .5) { float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(c, c * c * (3. - 2. * c), .3 * uNeu); l = dot(c, vec3(.2126, .7152, .0722)); c = max(vec3(0.), mix(vec3(l), c, 1.03 + .13 * uNeu)); c = mix(c * uLo + vec3(.005, .005, .012), c * uHi, smoothstep(.02, .55, l)); vec2 q = (vUv - .5) * vec2(1.05, 1.15); c *= 1. - .42 * smoothstep(.22, .85, dot(q, q) * 1.6); }
        c = toSRGB(clamp(c, 0., 1.)); c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.; gl_FragColor = vec4(c, uV > .5 ? 1. : s.a); }`, { blending: THREE.NoBlending, vertexShader: VS.replace('void', 'uniform vec2 uS; void').replace('vUv = uv', 'vUv = uv + uS') });
  }
  // echte Rechenzeit der Grafikkarte, wenn der Browser sie verrät
  begin() { const g = this.gl || (this.gl = this.r.getContext()); if (this.tq === undefined) { this.tq = this.gl2 && g.getExtension('EXT_disjoint_timer_query_webgl2') || null; this.wait = []; this.ms = 0; } this.on = false; if (!this.tq) return; while (this.wait.length && g.getQueryParameter(this.wait[0], g.QUERY_RESULT_AVAILABLE)) { const q = this.wait.shift(); if (!g.getParameter(this.tq.GPU_DISJOINT_EXT)) this.ms = g.getQueryParameter(q, g.QUERY_RESULT) / 1e6; g.deleteQuery(q); } if (this.wait.length < 6) { const q = g.createQuery(); g.beginQuery(this.tq.TIME_ELAPSED_EXT, q); this.wait.push(q); this.on = true; } }
  finish() { if (this.on) this.gl.endQuery(this.tq.TIME_ELAPSED_EXT); this.on = false; }
  target(w, h, o = {}) { return new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false, ...o }); }
  size(w, h, samples, full) {
    for (const k of ['A', 'B', 'C', 'D', 'E', 'F', 'H', 'L', 'L2', 'M0', 'M1']) if (this[k]) { if (this[k].depthTexture) this[k].depthTexture.dispose(); this[k].dispose(); }
    const o = { depthBuffer: true }; if (this.gl2 && samples > 1) { this.A = new THREE.WebGLMultisampleRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, stencilBuffer: false }); this.A.samples = samples; } else this.A = this.target(w, h, o);
    if (this.gl2) { const d = this.A.depthTexture = new THREE.DepthTexture(w, h); d.type = THREE.UnsignedIntType; d.format = THREE.DepthFormat; d.minFilter = d.magFilter = THREE.NearestFilter; }
    this.L = this.L2 = this.M0 = this.M1 = null; if (this.gl2) { // L: Landschaft eines Durchgangs, M0/M1: gemitteltes Bild (gezeigt und im Aufbau)
      const kind = this.A.isWebGLMultisampleRenderTarget, bild = () => { const l = kind ? new THREE.WebGLMultisampleRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, stencilBuffer: false }) : this.target(w, h, o); if (kind) l.samples = samples;
        const d = l.depthTexture = new THREE.DepthTexture(w, h); d.type = THREE.UnsignedIntType; d.format = THREE.DepthFormat; d.minFilter = d.magFilter = THREE.NearestFilter; return l; };
      this.L = bild(); this.L2 = bild(); // L2 nimmt die versetzten Durchgänge auf, damit Tiefe und Farbe in L ruhig stehen
      const near = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }; this.M0 = this.target(w, h, near); this.M1 = this.target(w, h, near); }
    this.held = null; this.w = w; this.h = h; const n = full ? 1 : 2; this.F = this.target(w / 2, h / 2, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.H = this.target(w / 2, h / 2); this.B = this.target(w / n, h / n, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.C = this.target(w / n, h / n); this.D = this.target(w / 4, h / 4); this.E = this.target(w / 4, h / 4);
  }
  pass(m, to) { this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
  render(scene, cam, o, sun, far) {
    const r = this.r, u = (m, v) => { for (const k in v) m.uniforms[k].value = v[k]; }, bg = scene.background, sh = r.shadowMap.autoUpdate, exp = (G.LOOK3D && G.LOOK3D.exposure) || 1;
    scene.updateMatrixWorld(); scene.autoUpdate = false; // einmal je Bild genügt für alle Durchgänge
    const fest = this.fest && this.L; if (fest) { this.land(scene, cam, o, sun); r.setRenderTarget(this.A); r.autoClear = true; u(this.copy, { t: this.M0.texture, tD: this.L.depthTexture }); this.pass(this.copy, this.A); r.autoClear = false; scene.background = null; r.shadowMap.needsUpdate = false; cam.layers.set(0); r.setRenderTarget(this.A); r.render(scene, cam); if (o.cast) this.shadows(cam, sun, o.cast); }
    else { r.setRenderTarget(this.A); r.autoClear = true; cam.layers.set(0); cam.layers.enable(3); r.render(scene, cam); r.autoClear = false; if (o.ao && this.A.depthTexture) this.shadeAO(cam, this.A, o.ao, 0); }
    scene.background = null; r.shadowMap.autoUpdate = false; cam.layers.set(1); r.setRenderTarget(this.A); r.render(scene, cam);
    let haze = 0; const lk = (G.LOOK3D && G.LOOK3D.shafts) || {}; if (fest && o.air && this.hazed) haze = lk.strength ?? .5; else if (!fest && o.air && this.A.depthTexture && sun && sun.shadow && sun.shadow.map) {
      const a = this.air.uniforms; a.tD.value = this.A.depthTexture; a.tS.value = sun.shadow.map.texture; a.iP.value.copy(cam.projectionMatrixInverse); a.cW.value.copy(cam.matrixWorld); a.sM.value.copy(sun.shadow.matrix); a.sun.value.setFromMatrixPosition(sun.matrixWorld).sub(_v.setFromMatrixPosition(sun.target.matrixWorld)).normalize(); a.hgt.value = lk.height || 2.2; a.N.value = o.air;
      this.pass(this.air, this.F); u(this.blur, { t: this.F.texture }); this.blur.uniforms.px.value.set(1 / this.F.width, 1 / this.F.height); this.pass(this.blur, this.H); haze = lk.strength ?? .5; }
    if (o.bloom) { u(this.bright, { t: this.A.texture, uExp: exp }); this.bright.uniforms.px.value.set(1 / this.w, 1 / this.h); this.pass(this.bright, this.D); for (let i = 0; i < 3; i++) { u(this.soft, { t: this.D.texture }); this.soft.uniforms.d.value.set((1 + i) / this.D.width, 0); this.pass(this.soft, this.E); u(this.soft, { t: this.E.texture }); this.soft.uniforms.d.value.set(0, (1 + i) / this.D.height); this.pass(this.soft, this.D); } }
    u(this.end, { t: this.A.texture, b: this.D.texture, uB: o.bloom ? .6 + .25 * this.day.night : 0, uNight: this.day.night, uLN: this.A.depthTexture ? this.lamps || 0 : 0, uExp: exp, uV: 1, g: this.H.texture, tD: this.A.depthTexture || null }); const e = this.end.uniforms; if (!this.haze) this.haze = K.lin(lk.color ?? 0xffd7a0); e.uG.value.set(this.haze.r, this.haze.g, this.haze.b).multiplyScalar(haze * this.day.air); e.uMul.value.copy(this.day.mul); e.uLo.value.copy(this.day.lo); e.uHi.value.copy(this.day.top); e.uDof.value.set(far, far * 1.7, o.dof * this.h / 900, o.dof && this.A.depthTexture ? 1 : 0); e.iP.value.copy(cam.projectionMatrixInverse); const sk = this.fest && this.shake; e.uNeu.value = this.fest ? 1 : 0; if (sk) e.uS.value.set(sk[0] * cam.projectionMatrix.elements[0], sk[1] * cam.projectionMatrix.elements[5]).multiplyScalar(.5 / Math.max(1, far)); this.pass(this.end, null); e.uS.value.set(0, 0); // Erschütterung rückt nur das fertige Bild
    cam.layers.set(2); r.render(scene, cam); cam.layers.set(0); scene.autoUpdate = true; scene.background = bg; r.shadowMap.autoUpdate = sh; r.autoClear = true;
  }
  shafts(cam, sun, n) { const lk = (G.LOOK3D && G.LOOK3D.shafts) || {}, a = this.air.uniforms; a.tD.value = this.L.depthTexture; a.tS.value = sun.shadow.map.texture; a.iP.value.copy(cam.projectionMatrixInverse); a.cW.value.copy(cam.matrixWorld); a.sM.value.copy(sun.shadow.matrix); a.sun.value.setFromMatrixPosition(sun.matrixWorld).sub(_v.setFromMatrixPosition(sun.target.matrixWorld)).normalize(); a.hgt.value = lk.height || 2.2; a.N.value = n;
    this.pass(this.air, this.F); this.blur.uniforms.t.value = this.F.texture; this.blur.uniforms.px.value.set(1 / this.F.width, 1 / this.F.height); this.pass(this.blur, this.H); this.hazed = true; }
  shadeAO(cam, to, n, turn) { const a = this.ao.uniforms; a.tD.value = to.depthTexture; a.N.value = n; a.uR.value = turn; a.iP.value.copy(cam.projectionMatrixInverse); a.uF.value.set(cam.projectionMatrix.elements[0], cam.projectionMatrix.elements[5]); a.px.value.set(1 / this.w, 1 / this.h);
    this.pass(this.ao, this.B); this.blur.uniforms.t.value = this.B.texture; this.blur.uniforms.px.value.set(1 / this.B.width, 1 / this.B.height); this.pass(this.blur, this.C); this.lay.uniforms.t.value = this.C.texture; this.pass(this.lay, to); }
  // Stehende Landschaft (Ebene 3): Solange die Kamera fährt, wird sie jedes Bild einmal gezeichnet. Steht sie, kommt je Bild ein Durchgang dazu, um Bruchteile eines Bildpunkts
  // und der Sonne versetzt; das Mittel ergibt glatte Kanten und echte Halbschatten. Danach kostet sie nichts mehr, bis Licht, Karte oder Kamera sich ändern.
  // this.stale = true verlangt ein neues Bild; das alte bleibt stehen, bis das neue fertig ist.
  land(scene, cam, o, sun) {
    const r = this.r, N = o.still || 8, m = cam.matrixWorld.elements, p = cam.projectionMatrix.elements, H = this.held; let same = !!H; if (H) for (let i = 0; i < 16; i++) if (Math.abs(H.m[i] - m[i]) > 1e-5 || Math.abs(H.p[i] - p[i]) > 1e-6) { same = false; break; }
    if (!same) { this.held = { m: Float64Array.from(m), p: Float64Array.from(p) }; this.n = 0; this.back = false; this.stale = false; } else if (this.stale && this.n >= N) { this.n = 0; this.back = true; this.stale = false; }
    const full = this.back ? Math.min(N, 8) : N; if (this.back && this.n >= full) { this.n = N; this.back = false; } if (this.n >= N) return; this.beat = (this.beat || 0) + 1; if (this.n && this.beat % (this.back ? 3 : this.n > 3 ? 2 : 1)) return; // Arbeit verteilen: kein Bild soll stocken
    const i = this.n, last = i === full - 1, to = this.back ? this.M1 : this.M0, hal = (k, b) => { let f = 1, q = 0; while (k > 0) { f /= b; q += f * (k % b); k = Math.floor(k / b); } return q; }, jx = i && !last ? hal(i, 2) - .5 : 0, jy = i && !last ? hal(i, 3) - .5 : 0, t = this.uT ? this.uT.value : 0;
    const P = cam.projectionMatrix, Q = cam.projectionMatrixInverse, p8 = P.elements[8], p9 = P.elements[9]; P.elements[8] += jx * 2 / this.w; P.elements[9] += jy * 2 / this.h; Q.copy(P).invert(); if (this.uT) this.uT.value = 20;
    const at = sun && (this.sunAt || (this.sunAt = new THREE.Vector3())).copy(sun.position); if (sun) { if (i && !last) { const a = i * 2.39996, q = Math.sqrt(i / N) * .8; sun.position.x += Math.cos(a) * q; sun.position.z += Math.sin(a) * q; sun.updateMatrixWorld(true); } if (same || !this.shot || o.moved) r.shadowMap.needsUpdate = true; this.shot = true; }
    const schraeg = sun && i && !last, ruhig = sun && sun.shadow.map; if (schraeg) { if (this.J && this.J.width !== sun.shadow.mapSize.x) { this.J.dispose(); this.J = null; } sun.shadow.map = this.J || null; } // versetzte Sonne bekommt ihre eigene Schattenkarte, sonst zittern die Truppen mit
    const ziel = i && !last ? this.L2 : this.L; cam.layers.set(3); r.setRenderTarget(ziel); r.autoClear = true; r.render(scene, cam); r.autoClear = false; r.shadowMap.needsUpdate = false; if (sun) { sun.position.copy(at); sun.updateMatrixWorld(true); if (schraeg) { this.J = sun.shadow.map; sun.shadow.map = ruhig; } sun.shadow.updateMatrices(sun); }
    if (o.ao) this.shadeAO(cam, ziel, same ? 20 : o.ao, i * 1.7); this.mean.uniforms.t.value = ziel.texture; this.mean.uniforms.k.value = 1 / (i + 1); this.pass(this.mean, to);
    P.elements[8] = p8; P.elements[9] = p9; Q.copy(P).invert(); if (this.uT) this.uT.value = t; if (o.air && sun && sun.shadow && sun.shadow.map && (last || !i && !this.back)) this.shafts(cam, sun, last ? 32 : o.air); this.n++; this.passes = (this.passes || 0) + 1; if (last && this.back) { [this.M0, this.M1] = [this.M1, this.M0]; this.back = false; this.n = N; }
  }
  shadows(cam, sun, n) { // eigene kleine Schattenkarte nur für die Truppen, jedes Bild neu
    if (!this.troops || !sun || !sun.shadow || !sun.shadow.map) return; const r = this.r; if (!this.S || this.S.width !== n) { if (this.S) this.S.dispose(); this.S = new THREE.WebGLRenderTarget(n, n, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, stencilBuffer: false }); }
    const c = sun.shadow.camera, a = this.sha.uniforms; sun.shadow.updateMatrices(sun); const old = r.getClearColor(this.cc || (this.cc = new THREE.Color())), al = r.getClearAlpha(), hex = old.getHex(); r.setClearColor(0xffffff, 1); r.setRenderTarget(this.S); r.autoClear = true; this.troops.cast(() => r.render(this.troops.group, c)); r.autoClear = false; r.setClearColor(hex, al);
    a.tD.value = this.A.depthTexture; a.tL.value = this.L.depthTexture; a.tC.value = this.S.texture; a.tS.value = sun.shadow.map.texture; a.iP.value.copy(cam.projectionMatrixInverse); a.cW.value.copy(cam.matrixWorld); a.sM.value.copy(sun.shadow.matrix); a.uK.value = Math.min(1, this.day.si); a.uW.value = .055 / (c.right - c.left); this.pass(this.sha, this.A);
  }
  develop(from, to) { const v = this.end.uniforms; v.t.value = from.texture; v.b.value = from.texture; v.uB.value = 0; v.uV.value = 0; v.uExp.value = 1; v.uG.value.set(0, 0, 0); v.uDof.value.w = 0; this.r.autoClear = false; this.pass(this.end, to); this.r.autoClear = true; }
}

// ---------- Ansicht ----------
G.createView = function (canvas, floatLayer) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); canvas.addEventListener('webglcontextrestored', () => location.reload()); } // geglättet wird in der Nachbearbeitung, das Endbild ist nur eine Fläche. Nach Verlust der Grafikkarte fehlen die Bildpunkte (SURF.frei), der Run ist gespeichert
  catch (e) { throw new Error('Die 3D-Darstellung konnte nicht starten: WebGL ist in diesem Browser nicht verfügbar oder abgeschaltet. Bitte Hardwarebeschleunigung aktivieren oder einen aktuellen Browser verwenden.'); }
  // Farbweg siehe Post: gerechnet wird linear, ACES und sRGB kommen zum Schluss
  renderer.outputEncoding = THREE.LinearEncoding; renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 1, 260);
  const dbg = renderer.getContext().getExtension('WEBGL_debug_renderer_info'), gpu = dbg ? String(renderer.getContext().getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : 'unbekannt', small = Math.min(innerWidth, innerHeight) < 600;
  let kept = null; try { kept = localStorage.getItem('ahnenwacht.stufe2'); } catch { /* kein Speicher */ } if (!/^(ultra|hoch|mittel|niedrig)$/.test(kept)) kept = null;
  const start = kept || (small ? 'mittel' : /RTX [345]0[6-9]0|RX [679]\d{3}/i.test(gpu) ? 'ultra' : /Intel|SwiftShader|Basic Render|Mali|Adreno/i.test(gpu) ? 'mittel' : 'hoch'); // erste Stufe nach Grafikkarte, danach regelt die Messung und merkt sich das Ergebnis
  let world; try { world = G.M && G.M.world ? G.M.world({ renderer, quality: start }) : plainWorld(); } catch (e) { console.error('Welt fehlerhaft, Ersatz wird gezeigt:', e); world = plainWorld(); }
  scene.add(world.group); let sun = world.sun; const post = new Post(renderer), fxRoot = new THREE.Group(); scene.add(fxRoot); renderer.info.autoReset = false; scene.environment = world.env || plainEnv(renderer);
  let life = null; try { if (G.M && G.M.life) { life = KO ? G.M.lifeKoop() : G.M.life(); if (life) scene.add(life.group); } } catch (e) { console.error('Leben auf der Karte fehlt:', e); life = null; }
  let magic = null; try { if (G.M && G.M.magic) { magic = G.M.magic(); scene.add(magic.group); } } catch (e) { console.error('Zauber fehlt:', e); magic = null; }
  const project = (x, y, z) => { _v.set(x, y, z).project(cam); return { x: (_v.x + 1) / 2 * w, y: (1 - _v.y) / 2 * h, visible: _v.z < 1 && Math.abs(_v.x) < 1.1 && Math.abs(_v.y) < 1.1 }; };
  const FX = G.createEffects ? G.createEffects({ scene: fxRoot, floatLayer, project }) : plainFx(), traps = G.createTraps && G.F ? G.createTraps({ scene }) : null;
  const CW = G.createCrowd ? G.createCrowd({ scene }) : null, squad = o => !!CW && CW.isSquad(o); // Trupps; ohne crowd.js Einzelfiguren
  const tex = atlas(), Qg = new Quads(scene, tex, 5000, true, 1), Qo = new Quads(scene, tex, 1500, false, 8);
  const pfeile = G.WEGPFEILE && G.WEGPFEILE(scene, { ton: K.show, calm });
  Qg.mesh.layers.set(1); Qg.tone = K.show; Qo.mesh.layers.set(2); fxRoot.traverse(o => { if (o.isMesh || o.isPoints || o.isLine) o.layers.set(1); }); scene.traverse(o => { if (o.isLight) for (const e of [1, 2, 3]) o.layers.enable(e); });

  let S = null, w = 1, h = 1, ins = { top: 0, right: 0, bottom: 0, left: 0 }, yaw = 0, pitch = 0, tief = 0, zoomF = 1, panX = 0, panZ = 0, camDirty = true, ppu = 40;
  // Ränder, die die Oberfläche verdeckt: Die Kamera gleitet auf neue Werte. Nach einem neuen Spielstand (insNeu) gelten sie sofort. true: es hat sich etwas geändert
  let insZiel = ins, insNeu = true; const raender = k => { let neu = false; for (const s of ['top', 'right', 'bottom', 'left']) { const d = insZiel[s] - ins[s]; if (!d) continue; ins[s] = Math.abs(d) < .6 ? insZiel[s] : ins[s] + d * k; neu = true; } return neu; };
  let T = 0, speed = 1, lastTime = 0, shake = 0, gridOn = false, gridWas = null, sel = null, drag = null, ghost = null, ghostId = '', omenKey = '', frameNo = 0, wasFight = false;
  let home = 0, flat = 0, reach = 0;
  const omen = { crows: 0, sway: 0 }, mood = { phase: 'prep', threat: 0 }, views = new Map(), pool = {}, corpses = [];
  let fogC = null, dunst = 0, wegbild = G.createWegBild ? G.createWegBild({ scene, world, post, seite: () => side }) : null; // Blutmond, Nebel, Hochwasser: js/wege.js
  function fog() { // Nebel hängt vom Kameraabstand ab: Feld bleibt klar, die Ferne versinkt
    const f = world.fog; if (!f) { scene.background = scene.background || new THREE.Color(0x7d8284); return; }
    if (f.isFog || f.isFogExp2) { scene.fog = f; scene.background = f.color; return; }
    const c = f.color && f.color.isColor ? f.color : fogC || (fogC = K.lin(f.color ?? 0x7d8284)); scene.background = c; scene.fog = scene.fog || new THREE.Fog(c, 1, 2);
    const d = cam.position.distanceTo(_v.set(MX, 0, MZ)), ref = f.ref ?? 32; const n = wegbild ? wegbild.nebel : 0; scene.fog.near = Math.max(1, d + (f.near ?? 30) - ref - 8 * n); scene.fog.far = d + (f.far ?? 80) - ref - 14 * n;
  }

  // ----- Kamera: das Feld füllt die Breite, Waldrand und Burg werden vorn angeschnitten. Reicht die Höhe nicht, wird der Blick flacher.
  // Auf schmalen Bildschirmen zeigt sie nur einen Ausschnitt, den man seitlich verschiebt. -----
  // Bildachsen: u läuft vom Wald zur Burg, v auf die Kamera zu, wie x und z der Solo-Karte. Im Koop drehen sie sich mit der betrachteten Seite, die Burg bleibt rechts.
  let side = 0, turnTo = 0, turnAt = 0, turnYaw = 0; const VW = KO ? 24 : W, V0 = KO ? -2.6 : 0, V1 = KO ? 15.4 : H, CU0 = VW / 2, CV0 = KO ? 6.5 : H / 2;
  const loc = (u, v) => { if (!KO) return [u, v]; const a = PI - turnAt * PI / 3, ox = Math.cos(a), oz = Math.sin(a), r = KO.ap + 1 + 23.2 - u; return [KO.x + ox * r + oz * (v - 6.5), KO.z + oz * r - ox * (v - 6.5)]; };
  const aimSide = () => { [MX, MZ] = loc(CU0, CV0); turnYaw = turnAt * PI / 3; camDirty = true; };
  function setSide(i, now) { if (!KO) return; side = i; turnTo = turnAt + ((i - turnAt) % 6 + 9) % 6 - 3; panX = panZ = 0; if (now) turnAt = turnTo; if (world.lookAt) world.lookAt(i); landList = null; near = null; camDirty = true; aimSide(); }
  let near = null; // Laternen nahe der betrachteten Seite
  const fitP = [], box = [0, 0, 0, 0]; const addFit = (u, v, dy) => { const [x, z] = loc(u, v); fitP.push(new THREE.Vector3(x, Math.min(2.6, G.height(x, z)) + dy, z)); }; // ein Berg am Rand schiebt die Kamera nicht zurück
  // Kampfkamera: fährt zu Beginn der Welle einmal an die eigenen Trupps heran und bleibt dann stehen, damit die Landschaft gespeichert bleibt; nach der Welle zurück.
  // Wer selbst schiebt oder zoomt, übernimmt sofort und behält das Steuer bis zur nächsten Welle.
  const uv = (x, z) => { if (!KO) return [x, z]; const a = PI - turnAt * PI / 3, ox = Math.cos(a), oz = Math.sin(a), dx = x - KO.x, dz = z - KO.z; return [KO.ap + 24.2 - dx * ox - dz * oz, 6.5 + dx * oz - dz * ox]; };
  let ziel = null, fahrt = null, nah = false, vorher = null;
  const fahre = (z, x, y, t, dauer = 1.3) => { fahrt = { q: 0, a: [zoomF, panX, panZ, tief], b: [z, x, y, t], dauer }; };
  function kampfkamera(dt) {
    const fight = !!S && S.phase === 'fight'; if (fight && !nah) { nah = true; let n = 0, u = 0, v = 0; for (const q of S.units) if (q.c >= 0) { const [a, b] = uv(q.x, q.z); if (a < 0 || a > VW || b < -3 || b > 16) continue; n++; u += a; v += b; } if (n && zoomF > .7) { vorher = [zoomF, panX, panZ, tief]; fahre(.62, u / n - .8 - CU0, v / n + .4 - CV0, .1); } }
    if (!fight && nah) { nah = false; if (vorher) fahre(...vorher); vorher = null; }
    if (!fahrt || ziel) return; fahrt.q = calm ? 1 : Math.min(1, fahrt.q + dt / fahrt.dauer); const k = fahrt.q * fahrt.q * (3 - 2 * fahrt.q), w = fahrt.a.map((a, i) => a + (fahrt.b[i] - a) * k); [zoomF, panX, panZ, tief] = w; camDirty = true; if (fahrt.q >= 1) fahrt = null;
  }
  // Zum Tor schwenken: im Kampf fährt die Kamera nach der Welle zurück, davor beim zweiten Mal
  let torVon = null; const torBlick = () => [reach ? .9 : Math.min(zoomF, .6), reach ? KO ? 9.5 : reach : CU0 * .62, KO ? 0 : G.GATE.z - CV0, .06];
  function zumTor(i) {
    const hin = torBlick(), ab = [zoomF, panX, panZ, tief], dreht = KO && i !== undefined && i !== side; if (dreht) setSide(i);
    if (S && S.phase === 'fight') { vorher = vorher || (dreht ? [ab[0], 0, 0, ab[3]] : ab); return fahre(...hin); }
    if (torVon && !dreht) { fahre(...torVon); torVon = null; } else { torVon = dreht ? [ab[0], 0, 0, ab[3]] : ab; fahre(...hin); }
  }
  const selbst = () => { torVon = null; if (fahrt || vorher) tief = fahrt ? fahrt.b[3] : tief; fahrt = vorher = null; };
  function placeCam(dist) {
    const p = clamp(.68 - tief + pitch + (w < h ? .15 : 0) - flat, .45, 1.25), [cx, cz] = loc(CU0 + panX, CV0 + panZ), yaw1 = yaw + turnYaw;
    cam.position.set(cx + Math.sin(yaw1) * Math.cos(p) * dist, .8 + Math.sin(p) * dist, cz + Math.cos(yaw1) * Math.cos(p) * dist); cam.lookAt(cx, .8, cz); cam.updateMatrixWorld();
  }
  function measure() { box[0] = box[1] = 1e9; box[2] = box[3] = -1e9; for (const f of fitP) { _v.copy(f).project(cam); const x = (_v.x + 1) / 2 * w, y = (1 - _v.y) / 2 * h; box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y); } }
  function fitCam() {
    camDirty = false; const fw = Math.max(60, w - ins.left - ins.right - 8), fh = Math.max(60, h - ins.top - ins.bottom - 8), span = Math.max(9, fw / 38), part = span < VW;
    fitP.length = 0; if (part) { for (const s of [-.5, .5]) addFit(CU0 + s * span, CV0, 0); addFit(CU0, V0, 1.6); addFit(CU0, V1 + .15, 0); }
    else { for (const x of [.6, VW - .6]) addFit(x, V0, 1); for (const x of KO ? [2.1, CU0, 22.5] : [G.CFG.BUILD_MIN - .9, CU0, G.CFG.BUILD_MAX + 1.5]) addFit(x, V1 + .15, 0); addFit(CU0, V0, 1); addFit(23.5, 6.5, 2.4); }
    cam.aspect = w / h; cam.clearViewOffset(); cam.updateProjectionMatrix();
    const px = panX, pz = panZ, gier = yaw, nick = pitch; panX = panZ = yaw = pitch = 0; let hi = 0; // eingepasst wird immer die gerade Ansicht: beim Drehen und Kippen bleiben Abstand und Bildmitte fest
    for (flat = 0; ; flat += .04) { // so steil wie möglich, solange die Breite gefüllt bleibt
      let lo = 8; hi = 160; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; placeCam(m); measure(); if (box[2] - box[0] > fw || box[3] - box[1] > fh) lo = m; else hi = m; }
      placeCam(hi); measure(); if (part || flat >= .18 || box[2] - box[0] > fw * .985) break;
    }
    placeCam(hi); measure(); const sx = ins.left + 4 + fw / 2 - (box[0] + box[2]) / 2, sy = ins.top + 4 + fh / 2 - (box[1] + box[3]) / 2, lim = Math.min(.8, (1 - Math.min(1, zoomF)) * 1.6);
    yaw = gier; pitch = nick; if (part && !reach) home = 1; reach = part ? Math.max(0, (VW + 1 - span) / 2) : 0; const rx = Math.max(reach && KO ? Math.max(9.5, reach) : reach, CU0 * lim, sturz ? 10 : 6), rz = KO ? Math.max(8, 14 * lim) : Math.max(4, CV0 * lim); // erster Blick auf die Burgseite; die generierte Karte ist tiefer, ihr vorderer Rand muss erreichbar bleiben
    panX = clamp(home ? reach * .6 : px, -rx, rx); panZ = clamp(pz, -rz, rz); home = 0;
    placeCam(hi * zoomF); const unten = G.height(cam.position.x, cam.position.z) + 1.5; if (cam.position.y < unten) { cam.position.y = unten; cam.lookAt(loc(CU0 + panX, CV0 + panZ)[0], .8, loc(CU0 + panX, CV0 + panZ)[1]); cam.updateMatrixWorld(); } // ganz nah nie in einem Berg
    cam.setViewOffset(w, h, -sx, -sy, w, h); ppu = h / (2 * Math.tan(cam.fov * PI / 360) * hi * zoomF); fog();
  }
  // Stufen: Auflösung, Kantenglättung, Umgebungsverdeckung (Proben), Leuchten, Schattenkarte, Truppdichte
  if (world.group) { duck(world.group); eigen(world.group, G.ORT); }
  let primed = false, undo = null; const first = () => { if (primed || CW.warming) return; primed = true; CW.prime(); undo = prime; };
  const prime = () => { const back = []; for (const g of [CW.group, fxRoot, Qg.mesh, Qo.mesh]) g.traverse(o => { if (!(o.isMesh || o.isPoints || o.isLine)) return; const r = o.geometry.drawRange, was = [o.visible, o.count, r.count]; if (o.isInstancedMesh) { if (o.count) return; o.instanceMatrix.array.fill(0, 0, 16); o.instanceMatrix.needsUpdate = true; o.count = 1; } else if (r.count === 0) o.geometry.setDrawRange(0, 3); else if (o.visible) return; o.visible = true; back.push(() => { o.visible = was[0]; if (o.isInstancedMesh) o.count = was[1]; else o.geometry.setDrawRange(0, was[2]); }); }); return () => back.forEach(f => f()); }; // Effekte und Standbilder einmal leer zeichnen, damit ihre Shader vor der ersten Schlacht fertig sind
  // ratio: Bildpunkte je CSS-Punkt · aa: Kantenglättung · ao/air: Proben für Verdeckung und Lichtbahnen, 0 = aus · mp: höchstens so viele Bildpunkte · live: Schattenkarte alle n Bilder neu, 0 = nur einmal (Burg, Felsen, Bäume), Truppen haben immer ihren Bodenschatten
  // Bildschärfe geht vor: keine Stufe zeichnet gröber als ein Punkt je CSS-Punkt, gespart wird an Durchgängen, Proben und Männern
  const LEVEL = { ultra: { still: 16, ratio: 2, aa: 4, ao: 8, air: 12, dof: 0, bloom: true, cast: 3072, shadow: 4096, dense: 'voll', soft: true, live: 3, mp: 8.3e6 }, hoch: { still: 16, ratio: 2, aa: 4, ao: 6, air: 10, dof: 0, bloom: true, cast: 2048, shadow: 4096, dense: 'voll', soft: false, live: 0, mp: 4e6 }, mittel: { still: 12, ratio: 1.5, aa: 4, ao: 5, air: 8, dof: 0, bloom: true, cast: 2048, shadow: 4096, dense: 'voll', soft: false, live: 0, mp: 3.7e6 }, niedrig: { still: 12, ratio: 1.25, aa: 2, ao: 4, air: 0, dof: 0, bloom: false, cast: 1024, shadow: 2048, dense: 'mittel', soft: false, live: 0, mp: 2.4e6 } }, DOWN = ['ultra', 'hoch', 'mittel', 'niedrig']; G.CFG_VIEW.levels = LEVEL; G.CFG_VIEW.scene = scene; // zum Abstimmen und Messen offen
  let sunAt = -1, level = start, Lv = LEVEL[start], cpu = 0, gsum = 0, bad = 0, drawn = 0, autoLevel = true, ratio = 1, slow = 0, seen = 0, degraded = 0; const sun0 = sun && sun.shadow ? sun.shadow.mapSize.x : 0;
  const weltstufe = k => post.fest ? { ultra: 'ultra', hoch: 'ultra', mittel: 'hoch', niedrig: 'mittel' }[k] : k; // die gespeicherte Landschaft kann sich feinere Stufen leisten
  const schattenmass = (l, k) => { const n = k === 'ultra' ? Math.max(sun0, LEVEL[k].shadow) : LEVEL[k].shadow, sc = l.shadow.camera; l.shadow.radius = (sc.far - sc.near) * .045 / (sc.right - sc.left); if (l.shadow.mapSize.x !== n) { l.shadow.mapSize.set(n, n); if (l.shadow.map) { l.shadow.map.dispose(); l.shadow.map = null; } } };
  function setLevel(k) {
    level = k; Lv = LEVEL[k]; if (sun && sun.shadow) { const type = THREE.PCFSoftShadowMap; schattenmass(sun, k);
      if (renderer.shadowMap.type !== type) { renderer.shadowMap.type = type; scene.traverse(o => { if (o.material) for (const m of Array.isArray(o.material) ? o.material : [o.material]) m.needsUpdate = true; }); } }
    if (CW) { CW.shadows = Lv.soft && !post.fest; CW.fine = k === 'ultra' || k === 'hoch'; CW.klar = k !== 'niedrig'; } if (autoDense) dense(Lv.dense); for (const o of [world, life, magic]) if (o && o.setQuality) o.setQuality(o === world ? weltstufe(k) : k); sunAt = -1; sorted = 0; resize();
  }
  function resize() { const r = canvas.getBoundingClientRect(); w = Math.max(1, Math.round(r.width || innerWidth)); h = Math.max(1, Math.round(r.height || innerHeight)); ratio = Math.min(Lv.ratio, window.devicePixelRatio || 1, Math.max(1, Math.sqrt(Lv.mp / (w * h)))); renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); post.size(Math.max(1, Math.floor(w * ratio)), Math.max(1, Math.floor(h * ratio)), w * h * ratio * ratio > 3e6 ? Math.min(2, Lv.aa) : Lv.aa, Lv.full); camDirty = true; }
  let autoDense = true, denseNow = 'voll'; const DENSE = { voll: 1, mittel: .7, niedrig: .45 };
  function dense(k) { denseNow = k; if (CW) CW.density = DENSE[k]; }
  // Regelt die Stufe nach der wirklichen Last. Laden, Aufbau und Nachschärfen zählen nicht mit: gewertet wird nur, was dauerhaft zu langsam ist. Läuft es wieder flüssig, geht es eine Stufe hinauf.
  let good = 0, climbs = 0; const laeuft = () => drawn > 300 && !(CW && CW.warming) && !(CW && CW.waiting) && !wait.length && !still.length && !tausch.length;
  function quality(dt) {
    if (document.hidden || !autoLevel || !laeuft()) { seen = slow = gsum = 0; return; } if (dt > .25) return; seen++; slow += dt; gsum += post.ms; if (seen < 90) return; const avg = slow / seen, g = gsum / seen; seen = slow = gsum = 0;
    const lag = avg > .024 && document.hasFocus(), heavy = post.tq ? Math.max(g, cpu) > 15 && avg > .019 || lag : avg > .024;
    if (!heavy) { bad = 0; if (degraded && climbs < 2 && avg < .0175 && (!post.tq || g < 7) && ++good >= 10) { good = 0; climbs++; degraded--; setLevel(DOWN[Math.max(0, DOWN.indexOf(level) - 1)]); } return; }
    good = 0; if (++bad < 4) return; bad = 0; if (level !== 'niedrig') { degraded++; setLevel(DOWN[DOWN.indexOf(level) + 1]); } else if (autoDense) dense('niedrig');
  }

  // ----- Figuren verwalten -----
  // Halter (Ort, Blickrichtung, Größe) > Modell (Pose, Liegen). Modelle werden nach Gebrauch wiederverwendet.
  const stand = {}; // zählt hoch, wenn für eine Figur ein neues Modell da ist: Alte wandern dann nicht mehr in den Vorrat
  function take(kind, key, lvl = 1) {
    const id = kind + key + lvl, p = pool[id]; let r = p && p.pop();
    if (!r) r = fassen(id, getModel(kind, key, lvl), key);
    r.root.visible = true; r.m.position.set(0, 0, 0); r.m.rotation.set(0, 0, 0); scene.add(r.root); r.stand = stand[id] || 0; return r;
  }
  // Fertige Einzelfiguren (Bosse) auf dem Feld: Fülllicht und helle Kante wie bei den Trupps, sonst stehen sie im Gegenlicht schwarz da. Eigene Kopie, die Porträts behalten ihr Material
  const feldMat = new WeakMap(), feld = m => { let q = feldMat.get(m); if (q) return q; q = m.clone(); q.metalness = Math.min(m.metalness, .72); if (m.emissiveMap) q.emissiveIntensity = m.emissiveIntensity * .65; q.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', 'float kante = pow(1. - saturate(dot(normalize(vViewPosition), normal)), 2.4); outgoingLight += diffuseColor.rgb * (mix(.20, .05, step(.5, metalnessFactor)) + 1.2 * kante) * vec3(1., .95, .88) + vec3(.07, .075, .085) * kante; gl_FragColor = vec4( outgoingLight, diffuseColor.a );'); }; q.customProgramCacheKey = () => 'feldfigur'; feldMat.set(m, q); return q; };
  function fassen(id, m, key) {
    m.traverse(o => { if (o.isMesh && !Array.isArray(o.material) && /^mini-(?!glut|licht)/.test(o.material.name)) o.material = feld(o.material); });
    const root = new THREE.Group(), ms = []; root.add(m); m.traverse(o => { if (o.isMesh && !o.material.userData.glow) ms.push(o); }); const r = { id, root, m, ms, own: ms.map(o => o.material), st: '', style: m.userData.style || 'swing', h: m.userData.height || 1.1, bar: m.userData.height || 1.1, fixed: key === 'wall' || key === 'pavese' };
    const j = m.userData.rig; r.man = !!(j && j.legL && j.head && !(G.ENEMIES[key] && G.ENEMIES[key].big)); if (r.man) r.bar = Math.min(r.bar, 1.25); return r; // Menschen: Balken über dem Kopf, nicht über der Waffenspitze
  }
  const give = r => { if (!r) return; scene.remove(r.root); if (r.stand !== (stand[r.id] || 0)) return; const p = pool[r.id] || (pool[r.id] = []); if (p.length < 12) p.push(r); };
  const paint = (r, st) => { if (r.st === st) return; r.st = st; for (let i = 0; i < r.ms.length; i++) { const fein = !!G.F && r.own[i] === G.F.bodyMat; if (fein || r.own[i] === K.bodyMat) r.ms[i].material = mat(st, r.id.startsWith('enemy') ? 'f' : 'a', fein); } };
  const tombs = [];
  const newTomb = () => { const t = tombs.pop() || K.make('grabstein', () => { const r = K.node(null, 'root'); K.add(r, 'box', K.PAL.stone, [0, .32, 0], [.46, .62, .13]); K.add(r, 'cyl', K.PAL.stone, [0, .63, 0], [.46, .13, .46], [PI / 2, 0, 0]); K.add(r, 'box', K.PAL.stoneDark, [0, .52, .07], [.05, .32, .02]); K.add(r, 'box', K.PAL.stoneDark, [0, .58, .07], [.2, .05, .02]); K.add(r, 'rock', K.PAL.mud, [0, 0, .25], [.6, .18, .7]); return r; }); t.scale.setScalar(1.2); scene.add(t); return t; };
  const dropTomb = v => { if (v.tomb) { scene.remove(v.tomb); tombs.push(v.tomb); v.tomb = null; } };
  const SQ = { x: 0, y: 0, z: 0, face: 0, walk: 0, t: 0, attack: 0, lvl: 1, ghost: false, art: 0, dead: false, tint: null };
  function drawSquad(o, x, y, z, face, walk, t, attack, dead, tint, ghost = false) { SQ.x = x; SQ.y = y; SQ.z = z; SQ.face = face; SQ.walk = walk; SQ.t = t; SQ.attack = attack; SQ.lvl = o.lvl || 1; SQ.ghost = ghost; SQ.art = ghost ? 0 : o.frost > 0 && !dead ? 3 : o.schwur && o.kind ? 4 : 0; SQ.dead = dead; SQ.tint = tint; CW.squad(o, SQ); }
  const PO = { walk: 0, t: 0, attack: 0, style: 'swing' };
  function pose(r, walk, t, attack, lie, wobble) {
    PO.walk = walk; PO.t = t; PO.attack = attack; PO.style = r.style; const u = r.m.userData; if (u.animate) u.animate(r.m, PO); else (G.F || K).pose(r.m, PO);
    r.m.rotation.x = -lie * PI / 2 * .96; r.m.rotation.z = wobble; r.m.position.y = lie * .1; r.m.position.z = lie * r.bar * .4;
  }
  function viewOf(o, kind, key, lvl) {
    const sq = squad(o), id = kind + key + lvl + (sq ? 's' : ''); let v = views.get(o.id);
    if (v && (v.o !== o || v.id !== id)) { give(v.r); dropTomb(v); views.delete(o.id); v = null; }
    if (!v) { v = { o, id, kind, sq, r: sq ? null : take(kind, key, lvl), x: o.x, z: o.z, y: 0, face: o.face ?? G.faceOut(o.x, o.z) + (kind === 'enemy' ? PI : 0), t: Math.random() * 9, mv: 0, lie: 0, hp: o.hp, fl: 0, sc: 0, pop: kind === 'enemy' ? 1 : 0, seen: 0, tomb: null, age: 0 }; views.set(o.id, v); }
    return v;
  }
  // Belagerung (js/belagerung.js): S.ich = eigene Nummer, S.schau = sichtbare Trupps des Gegners vor dem Kampf (fremd), S.rolle 'a' = eigene Trupps blicken zur Burg
  const gegner = u => !!u.fremd || S.ich !== undefined && S.phase !== 'prep' && (u.unit ? u.owner : u.owner && u.owner.owner) !== S.ich, versteckt = u => u.nebel && S.ich !== undefined && u.owner !== S.ich;
  function draw(o, kind, key, dt, fdt) {
    const foe = kind === 'enemy', unit = kind === 'unit', fight = S.phase === 'fight', v = viewOf(o, kind, key, unit ? o.lvl : 1), r = v.r, sq = v.sq; v.seen = frameNo;
    // Ort und Blick weich nachführen; Sprünge schneller und im Bogen
    const dx = o.x - v.x, dz = o.z - v.z, d = Math.hypot(dx, dz), k = 1 - Math.exp(-(fight ? fdt : dt) * (d > 1 ? 22 : 15)); v.x += dx * k; v.z += dz * k;
    const vel = fdt > .0005 ? d * k / fdt : 0; v.mv += (Math.min(1, vel * 1.3) - v.mv) * Math.min(1, fdt * 10); v.t += fdt * (calm && v.mv < .1 ? 0 : .6 + Math.min(1, vel * .3));
    const front = G.faceOut(o.x, o.z), want = fight ? o.face ?? (foe ? front + PI : front) : S.rolle === 'a' && !o.fremd ? front + PI : front; let df = (want - v.face) % (PI * 2); if (df > PI) df -= PI * 2; if (df < -PI) df += PI * 2; v.face += df * Math.min(1, dt * 12);
    if (o.hp < v.hp - o.maxHp * .012) v.fl = .11; v.hp = o.hp; v.fl = Math.max(0, v.fl - dt); v.pop = Math.min(1, v.pop + dt * 5);
    const spuk = unit && o.geist && fight, lying = foe ? o.down > .45 : unit && !o.alive && !spuk && !(o.grave > 0); v.lie += ((lying ? 1 : 0) - v.lie) * Math.min(1, dt * 9); if (v.lie < .01) v.lie = 0;
    const fusion = unit && G.parts(key).length > 1, chosen = unit && S.chosen && G.parts(key).includes(S.chosen);
    const size = sq ? 1 : (r.fixed ? 1.15 : o.big ? o.scale : (o.scale || 1) > 1 ? FIG + (o.scale - 1) * .7 : FIG * (o.scale || 1)) * (unit ? 1 + (o.lvl - 1) * .05 : 1) * (chosen ? 1.25 : 1) * (o.riese ? 1.35 : 1); v.sc += (size - v.sc) * (v.sc ? Math.min(1, dt * 6) : 1); const sc = v.sc * (.6 + .4 * v.pop);
    v.y = G.height(v.x, v.z) + (d > .6 && !foe && fight ? Math.min(.8, d * .35) : 0); const ui = clamp(30 / ppu, 1, 1.9), tall = sq ? CW.height(o) : r.bar * sc, top = v.y + tall * (lying && !sq ? .5 : 1) + (sq ? .4 : .14);
    if (r) { r.root.position.set(v.x, v.y, v.z); r.root.scale.setScalar(sc); r.root.rotation.y = r.fixed ? 0 : v.face; }
    if (o.grave > 0) { if (r) r.root.visible = false; if (!v.tomb) v.tomb = newTomb(); v.tomb.position.set(v.x, G.height(v.x, v.z), v.z); v.tomb.rotation.set(0, -.5, .06); } else { if (r) r.root.visible = true; dropTomb(v); }
    const up = o.alive || o.grave > 0; let st = 'base';
    if (spuk) st = 'spuk'; else if (unit && !o.alive || o.down > 0) st = 'dead'; else if (o.frost > 0) st = 'frost'; else if (v.fl > 0) st = 'flash'; else if (o.kalt > 0) st = 'kalt'; else if (key === 'shadow' || key === 'nachhall') st = 'shade'; else if (o.temp > 0 || o.res && !fight) st = 'temp'; else if (o.dying > 0) st = 'dying';  // alles Weitere zeigt FX.status
    const hitA = fight ? clamp((o.anim || 0) / .3, 0, 1) : 0;
    if (sq) drawSquad(o, v.x, v.y, v.z, o.kind === 'pavese' ? G.faceOut(v.x, v.z) + PI / 2 : v.face, v.mv, v.t, hitA, unit && !o.alive && !spuk || o.grave > 0 || o.down > 0, look(st, foe ? 'f' : 'a'), spuk && 2); // 2 = leuchtender Geist, 1 = Vorschau
    else { paint(r, st); pose(r, v.mv, v.t, hitA, v.lie, o.stun > 0 && !calm ? Math.sin(T * 5 + v.t) * .1 : 0); }
    const air = foe && o.fly && !sq ? 1.2 * sc : 0; FX.status(o, v.x, v.y + air, v.z, fdt, air ? .6 * sc : tall); // immer melden: Geschosse und Fäden lesen daraus ihre Lage
    if (!up || o.down > 0) return;
    // Bodenmarke: dünn und matt; eigene Leute kühl, Gegner dunkelrot, Fusionen mit schwachem Geisterschein
    const ms = sq ? .56 : .33 * Math.max(1, sc); if (fusion && !sq) Qg.decal(SP.dot, v.x, v.z, 1.05, COL.ghost, calm ? .24 : .24 + Math.sin(T * 1.6 + o.id) * .05);
    const mc = foe ? COL.foeRing : COL.allyRing; if (!sq) { Qg.decal(SP.dot, v.x, v.z, ms * 1.5, mc, foe ? .6 : .42); Qg.decal(SP.ring, v.x, v.z, ms, mc, foe ? .95 : .85); } else if (up) { // zertretener Boden unter dem Trupp: ein weicher heller Fleck, bei Gegnern dunkel und rötlich
      const a = foe ? .34 : .2, c = foe ? COL.dirt : COL.straw; Qg.decal(SP.dot, v.x, v.z, .95, c, a); for (let i = 0; i < 4; i++) Qg.decal(SP.dot, v.x + (i & 1 ? .5 : -.5), v.z + (i & 2 ? .5 : -.5), .72, c, a * .7); press(v.x, v.z); }
    if (o.grave > 0) return;
    const bw = (foe ? (o.boss ? 1.9 : o.big ? 1.25 : sq ? 1 : .6) : sq ? 1.15 : .7) * (sq ? 1 : ui), bh = (o.boss ? .13 : sq ? .078 : .085) * ui, f = clamp(o.hp / o.maxHp, 0, 1);
    if (f < .999 || o === sel || unit && !fight) { Qo.bill(0, v.x, top, v.z, bw + .04 * ui, bh + .04 * ui, COL.back, .85); Qo.bill(0, v.x, top, v.z, bw * f, bh, foe || gegner(o) ? COL.foe : f < .35 ? COL.hurt : unit ? COL.ally : COL.summon, 1, -bw * (1 - f) / 2); }
    const pip = sq ? Math.max(top, v.y + 1.74 * (G.CFG_VIEW.flag / .92)) : top; if (unit) for (let i = 0; i < o.lvl; i++) { const ox = (i - (o.lvl - 1) / 2) * .22 * ui; Qo.bill(SP.dia, v.x, pip, v.z, .28 * ui, .28 * ui, COL.back, .92, ox, .17 * ui); Qo.bill(SP.dia, v.x, pip, v.z, .19 * ui, .19 * ui, COL.pip, 1, ox, .17 * ui); }
  }
  // dünne, matte Umrandung der Stellfläche
  function frameAt(x, z, c, a, lw = .045) { const r = HALF - .07, n = 5; Qg.patchRow(x - r, z - r, x + r, z - r, lw, n, c, a); Qg.patchRow(x - r, z + r, x + r, z + r, lw, n, c, a); Qg.patchRow(x - r, z - r, x - r, z + r, lw, n, c, a); Qg.patchRow(x + r, z - r, x + r, z + r, lw, n, c, a); }
  function sweep(dt) { // verschwundene Gegner fallen um und versinken, alles andere wird sofort frei
    for (const [id, v] of views) if (v.seen !== frameNo) { views.delete(id); dropTomb(v); if (v.sq) { if (v.kind === 'enemy' && S.phase === 'fight' && v.o.hp <= 0) drawSquad(v.o, v.x, v.y, v.z, v.face, 0, v.t, 0, true, look('dead')); } else if (v.kind === 'enemy' && S.phase === 'fight' && v.o.hp <= 0 && !v.o.gone && corpses.length < 24) { paint(v.r, 'dead'); corpses.push(v); } else give(v.r); }
    for (let i = corpses.length - 1; i >= 0; i--) { const v = corpses[i]; v.age += dt; const fly = G.ENEMIES[v.o.key].fly; if (fly) { v.y -= dt * 2; v.r.root.position.y = v.y; } else { v.lie = Math.min(1, v.lie + dt * 4.5); pose(v.r, 0, v.t, 0, v.lie, 0); v.r.root.position.y = v.y - Math.max(0, v.age - 1.5) * .5 * v.sc; } if (v.age > (fly ? .7 : 2.4)) { corpses.splice(i, 1); give(v.r); } }
  }

  // Reichweite: aus der Logik samt Gelände und Segen; Linie bleibt auch hinter Hügeln schwach sichtbar
  const rangeOf = (key, lvl, c, r, u) => { if (S.rangeAt) return S.rangeAt(key, lvl, c, r, u) || 0; return u ? (u.s || S.stats(u)).range : G.def(key).range; };
  function rangeRing(x, z, R, col) {
    if (!(R > 0)) return; const lw = .1 * clamp(30 / ppu, 1, 1.6);
    Qg.circle(x, z, R, R, col, .08, 72, .05); Qg.circle(x, z, R + lw * .5, lw * 2, COL.back, .35, 72, .055); Qg.circle(x, z, R, lw, col, .95, 72, .065); Qo.circle(x, z, R, lw * .6, col, .22, 72, .065);
  }
  const LAND = { hoehe: [[.95, .8, .42], .34], deckung: [[.55, .68, .8], .2], burg: [[.8, .5, .36], .18], weg: [[.3, .22, .15], .24], furt: [[.36, .62, .72], .26], ufer: [[.36, .62, .72], .2] }; let landList = null;
  function terrainTint() {
    if (!G.terrain) return; if (!landList) { landList = []; const [fx, fz] = loc(CU0 + panX, CV0 + panZ); for (let c = G.CFG.BUILD_MIN; c <= G.CFG.BUILD_MAX; c++) for (let r = 0; r < H; r++) { const t = (!KO || Math.abs(c - fx) < 17 && Math.abs(r - fz) < 17) && G.canBuild(c, r) && G.terrain(c, r), l = t && LAND[t.key]; if (l) landList.push([c, r, l[0], t.key === 'hoehe' ? l[1] * clamp(.45 + ((t.range || 1) - 1) * 1.6, .45, 1) : l[1]]); } }
    for (const [c, r, col, a] of landList) Qg.patch(c + .06, r + .06, c + .94, r + .94, KO ? 1 : 2, col, a, .052);
  }
  function edgePan(dt) { // Ausschnitt wandert mit, wenn man am Bildrand zieht
    const c = drag.cell; if (!reach && !KO || !c) return; const p = project(c.c + HALF, G.height(c.c + HALF, c.r + HALF), c.r + HALF), m = w * .14, d = p.x < m ? -1 : p.x > w - m ? 1 : 0; if (d) { panX += d * dt * 5; camDirty = true; } if (KO) { const e = p.y < ins.top + h * .1 ? -1 : p.y > h - ins.bottom - h * .08 ? 1 : 0; if (e) { panZ += e * dt * 6; camDirty = true; } }
  }
  // Kommandanten: stehen auf dem Torhaus ihrer Seite. Beim Ziehen und Auswählen zeigt der Boden, wie weit der Bonus reicht
  // Niederlage: Die Mauer stürzt ein (world.schaden, Stufe 5), die Hauptleute kippen über die Zinne, fallen und bleiben im Schutt liegen. Alles folgt der Uhr von world.schaden.zeit
  let sturz = null; const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), HK = 1.35, KIPP = .85; // HK: Höhe des Schwerpunkts, KIPP: Sekunde, in der die Füße den Halt verlieren
  const GLIEDER = { armL: [[-2.3, 0, .5], [0, 1.25, .85]], armR: [[-1.1, 0, -.7], [-.35, -1.4, 0]], beinL: [[.5, 0, 0], [-.08, .3, .22]], beinR: [[-.45, 0, 0], [-.3, -.2, -.12]], kopf: [[-.35, 0, 0], [.1, -.55, .12]] }; // Drehung im Fall und im Liegen
  const glieder = (c, a, b) => { if (!c.k) { c.k = []; c.r.m.traverse(o => { if (o.isBone && GLIEDER[o.name]) c.k.push([o, o.quaternion.clone(), GLIEDER[o.name], o.position.clone()]); }); } for (const [o, q, [f, l]] of c.k) { _e.set(...f.map((v, i) => v * a * (1 - b) + l[i] * b)); o.quaternion.copy(q).multiply(_q.setFromEuler(_e)); } };
  function endlage(c, i) { // er dreht sich im Fall und liegt auf dem Rücken, Füße zur Burg, längs am Hang des Schutts; so hoch, dass nur wenige Ecken eintauchen
    const B = world.schaden, L = B.liege(i), dx = Math.sin(L.a), dz = Math.cos(L.a), g = (a, b) => B.grund(L.x + dx * a + dz * b, L.z + dz * a - dx * b, i), m = (a, b) => (g(a - .2, b) + g(a, b) + g(a + .2, b)) / 3, D = new THREE.Vector3(dx, (m(2, 0) - m(.1, 0)) / 1.9, dz).normalize(), X = new THREE.Vector3(dz, (m(1, .5) - m(1, -.5)), -dx).normalize(), Z = new THREE.Vector3().crossVectors(D, X).normalize(); if (Z.y < 0) Z.negate(); X.crossVectors(D, Z);
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, D, Z)).multiply(_q2.setFromEuler(_e.set(0, -.18, 0))), root = c.r.root, d = []; pose(c.r, 0, c.t, 0, 0, 0); glieder(c, 1, 1); root.position.set(0, 0, 0); root.quaternion.copy(q); root.updateMatrixWorld(true);
    root.traverse(o => { if (!o.isMesh) return; const P = o.geometry.attributes.position, n = Math.max(1, P.count / 90 | 0); if (o.isSkinnedMesh) o.skeleton.update(); for (let j = 0; j < P.count; j += n) { _v.fromBufferAttribute(P, j); if (o.isSkinnedMesh) o.boneTransform(j, _v); _v.applyMatrix4(o.matrixWorld); d.push(B.grund(L.x + _v.x, L.z + _v.z, i) - _v.y); } });
    d.sort((a, b) => b - a); c.lage = { q, p: new THREE.Vector3(L.x, d[d.length * .03 | 0], L.z) };
  }
  function stuerzen(c, i) {
    if (!c.lage) { c.t = T; endlage(c, i); } const B = world.schaden, root = c.r.root, { q: Q, p: P } = c.lage, a = G.faceOut(c.p.x, c.p.z), ox = Math.sin(a), oz = Math.cos(a), rang = KO ? (i - side + G.KOOP) % G.KOOP : 0, t = B.zeit > 90 ? 99 : B.zeit + B.VOR - Math.min(.4, rang * .1); pose(c.r, 0, c.t, 0, 0, 0);
    const kippt = u => { const k = clamp((u - .25) / (KIPP - .25), 0, 1), s = clamp(u / .4, 0, 1); root.position.set(c.p.x + ox * (.4 * s * s + .12 * k), c.p.y - .16 * k * k, c.p.z + oz * (.4 * s * s + .12 * k)); root.quaternion.setFromEuler(_e.set(.95 * k * k + Math.sin(u * 17) * .05 * s * (1 - k), a, Math.sin(u * 11) * .07 * s * (1 - k))); };
    if (t < KIPP) { kippt(Math.max(0, t)); glieder(c, clamp((t - .15) / .5, 0, 1), 0); return; }
    if (!c.flug) { kippt(KIPP); const w = 1.9 / (KIPP - .25), C = new THREE.Vector3(0, HK, 0).applyQuaternion(root.quaternion).add(root.position), E = new THREE.Vector3(0, HK, 0).applyQuaternion(Q).add(P), vy = -HK * Math.sin(.95) * w * .75, h = C.y - E.y; c.flug = { q: root.quaternion.clone(), C, E, vy, D: Math.max(.2, (vy + Math.sqrt(Math.max(0, vy * vy + 19.62 * h))) / 9.81) }; } // Wurfbahn des Schwerpunkts bis zur Endlage
    const F = c.flug, u = t - KIPP, k = Math.min(1, u / F.D), n = u - F.D; glieder(c, 1, clamp((u - F.D * .5) / .4, 0, 1)); if (k >= 1 && !c.unten) { c.unten = true; if (t < 9) { shake = Math.max(shake, calm ? 0 : .9); FX.play([{ t: 'truemmer', x: F.E.x, y: F.E.y - .2, z: F.E.z, n: 1.3 }]); } }
    if (n > .6 && !c.fest) { c.fest = []; root.traverse(o => { if (o.isMesh) { c.fest.push([o, o.castShadow]); o.layers.enable(3); o.castShadow = true; } }); post.stale = true; } // liegt still: gehört jetzt zur gespeicherten Landschaft und wirft dort Schatten
    root.quaternion.copy(F.q).slerp(Q, k * (1.5 - .5 * k)); const hup = n > 0 && n < .24 ? Math.sin(n / .24 * PI) * .11 : 0; if (hup) root.quaternion.multiply(_q.setFromEuler(_e.set(-hup * .5, 0, hup * .5)));
    _v.set(0, HK, 0).applyQuaternion(root.quaternion); root.position.set(lerp(F.C.x, F.E.x, k), k < 1 ? F.C.y + F.vy * u - 4.905 * u * u : F.E.y + hup, lerp(F.C.z, F.E.z, k)).sub(_v);
  }
  // Ablauf: Kamera zum Tor, falls es nicht gut zu sehen ist, Beben und Staubstöße. Der nächste Run beginnt wieder mit dem alten Blick
  function burgfall() {
    const B = world.schaden; if (!B || B.stufe < 5) { aufstehen(); return; } const z = B.zeit;
    if (!sturz) { sturz = { z: -9, blick: fahrt ? fahrt.b : [zoomF, panX, panZ, tief] }; if (z < 0 || calm && S.phase === 'lost') { const p = KO ? loc(23.2 + .8, 6.5) : [GATE.x + .8, GATE.z], f = KO ? loc(20.6, 6.5) : [GATE.x - 2.4, GATE.z], drin = ([x, q], y) => { const s = project(x, G.height(x, q) + y, q); return s.x > ins.left + w * .08 && s.x < w - ins.right - w * .08 && s.y > ins.top + h * .06 && s.y < h - ins.bottom - h * .06; };
      if (zoomF < .8 && drin(p, 5.4) && drin(f, 0)) fahrt = null; else { const [a, b, c, d] = torBlick(); fahre(reach ? a : Math.min(zoomF, .66), reach ? b : Math.max(b, 9.6), c - 3.6, d, .8); B.warte(.45); } vorher = torVon = null; } }
    const an = q => sturz.z < q && z >= q && z < 9, stoss = (u, v, y, n) => { const [x, q] = KO ? loc(u + 2, v + 2) : [GATE.x - 21.2 + u, GATE.z - 4.5 + v]; FX.play([{ t: 'truemmer', x, y: G.land(GATE.x + .9, GATE.z) + y, z: q, n }]); };
    if (an(-B.VOR)) for (const [v, y] of [[3.4, 2.7], [5.6, 2.6], [2, 1.8]]) stoss(21.6, v, y, .35); if (an(0)) for (let v = 1.5; v < 8; v += 1.3) stoss(21.7, v, v > 3 && v < 6 ? 2.6 : 1.7, .8); if (an(.45)) for (let v = 1.5; v < 8; v += 1.3) stoss(21.3, v, .4, .9);
    if (!calm && z < 1.4) shake = Math.max(shake, z < 0 ? .45 : 1.3 - z * .8); sturz.z = z;
  }
  function aufstehen() { if (!sturz) return; [zoomF, panX, panZ, tief] = sturz.blick; fahrt = null; camDirty = true; sturz = null; if (chiefs) for (const c of chiefs) { for (const [o, q, , p] of c.k || []) { o.quaternion.copy(q); o.position.copy(p); } for (const [o, s] of c.fest || []) { o.layers.set(0); o.castShadow = s; } c.r.root.rotation.set(0, 0, 0); give(c.r); } chiefs = null; }
  let chiefs = null; const KGR = 1.35, ownCol = i => K.lin(G.CFG.PLAYERS[i][1]).toArray(); // KGR: so viel größer als ein Trupp steht er auf dem Tor
  // Mantel, Helmbusch und Bahn (Werkstoff „wappen“) in der Farbe seines Spielers, satter als im Bodenkreis; sein Stahl ist dunkler als der seiner Leute
  const faerben = (r, i) => r.m.traverse(o => { const art = o.isMesh && (/wappen|silber/.exec(o.material.name) || [])[0]; if (!art) return; if (!o.userData.wappen) { const a = o.material, q = o.userData.wappen = a.clone(); q.onBeforeCompile = a.onBeforeCompile; q.customProgramCacheKey = a.customProgramCacheKey; } o.material = o.userData.wappen; if (art === 'silber') o.material.color.setRGB(.60, .62, .67); else o.material.color.setRGB(...ownCol(i).map(v => .04 + .56 * Math.pow(v, 1.3))); });
  function commanders(dt) {
    if (!KO || !G.WORLD_SPOTS || !G.WORLD_SPOTS.commanders) return;
    if (!chiefs) chiefs = G.WORLD_SPOTS.commanders.map((p, i) => { const r = take('unit', 'kommandant'); faerben(r, i); r.root.position.set(p.x, p.y, p.z); r.root.rotation.y = G.faceOut(p.x, p.z); r.root.scale.setScalar(FIG * KGR); return { r, p, col: ownCol(i) }; });
    if (world.schaden && world.schaden.stufe > 4) return chiefs.forEach(stuerzen);
    chiefs.forEach((c, i) => { c.wink = Math.max(0, (c.wink || 0) - dt * 1.4); pose(c.r, 0, T + i * 1.7, c.wink, 0, 0); Qg.circleAt(c.p.x, c.p.y + .03, c.p.z, .42, .07, c.col, .95); });
    const who = drag ? S.cur : sel && sel.c >= 0 ? sel.owner : -1; if (who < 0 || !G.COMMANDERS[who]) return; const k = G.COMMANDERS[who], M = G.CFG.COMMAND, c = ownCol(who);
    for (const [q, a] of [[1, .9], [.5, .6], [.15, .35]]) Qg.circle(k.x, k.z, M.REACH - q * (M.REACH - M.FULL), .07, c, a, 96, .07);
  }
  // Ziel eines Befehls (js/ui-kampf.js): Kreis am Zeiger, die Kamerafahrt wartet so lange
  function zielkreis() { const { x, z, r, k } = ziel; if (x === undefined) return; const c = k === 'pfeile' ? COL.bad : COL.sel, lw = .1 * clamp(30 / ppu, 1, 1.6); Qg.circle(x, z, r, r, c, .2, 64, .07); Qg.circle(x, z, r + lw * .5, lw * 2.2, COL.back, .5, 64, .075); Qg.circle(x, z, r, lw, c, 1, 64, .085); Qo.circle(x, z, r, lw * .6, c, .3, 64, .085); Qg.circle(x, z, .16, .16, c, .9, 16, .085); }
  // Lichtstimmung, solange ein Anführer ruft: Mondgrau, Geistergrün oder Glut
  const STIMMUNG = { leitwolf: [.4, .5, .76], koenig: [.38, .6, .5], hauptmann: [.82, .47, .34], ...(G.HEERE_BILD || {}).STIMMUNG }; let stimm = 0, stimmKey = 'leitwolf';
  function stimmung(dt) { const e = S && S.phase === 'fight' && S.bosse && S.enemies.find(o => o.boss && o.alive && (o.ruf > 0 || o.wall > 0)); if (e) stimmKey = e.key; stimm += ((e ? 1 : 0) - stimm) * Math.min(1, dt * 3); if (stimm < .01) return; const m = STIMMUNG[stimmKey]; now.mul.x *= 1 + (m[0] - 1) * stimm; now.mul.y *= 1 + (m[1] - 1) * stimm; now.mul.z *= 1 + (m[2] - 1) * stimm; }
  // Raster: nur im Umkreis des Zeigers oder Ziehziels, gleitet weich nach und blendet aus, wenn der Zeiger das Feld verlässt
  const fleck = [0, 0, 0]; let maus = null;
  canvas.addEventListener('pointermove', e => { maus = e.pointerType === 'touch' ? null : [e.clientX, e.clientY]; }); canvas.addEventListener('pointerleave', () => { maus = null; });
  function umkreis(dt, an) {
    const zu = (f, x, z) => { const k = calm ? 1 : Math.min(1, dt * 18); if (x === undefined) { f[2] = Math.max(0, f[2] - (calm ? 1 : dt * 6)); return; } if (f[2] <= 0) { f[0] = x; f[1] = z; } f[0] += (x - f[0]) * k; f[1] += (z - f[1]) * k; f[2] = Math.min(1, f[2] + (calm ? 1 : dt * 6)); };
    const c = drag ? drag.cell : null, p = an && !drag && maus ? pickCell(...maus) : null; zu(fleck, c ? c.c + HALF : p ? p.x : undefined, c ? c.r + HALF : p ? p.z : 0);
    if (world.gridAt) world.gridAt(fleck);
  }
  function overlays(dt) {
    if (ziel) zielkreis(); commanders(dt); if (KO) for (const u of S.units) if (u.c >= 0) { const v = views.get(u.id); if (v) { const g = S.ich !== undefined; if (g && S.phase !== 'prep' && !u.alive && !(u.grave > 0)) continue; /* Belagerung: Gefallene kommen nicht wieder */ if (u.flanke && u.alive && !versteckt(u)) { const p = calm ? .5 : .5 + .5 * Math.sin(T * 6); Qg.circle(v.x, v.z, 1.16 + .06 * p, .11, COL.schwung, .7 + .3 * p, 28, .06); } Qg.circle(v.x, v.z, .95, g ? .06 : .045, g ? gegner(u) ? COL.foe : ownCol(0) : ownCol(u.owner), g ? .8 : .55, 24, .05); } } if (S.schau) for (const u of S.schau) Qg.circle(u.x, u.z, .95, .06, COL.foe, .8, 24, .05);
    const an = drag || gridOn && sel ? 'stark' : gridOn; umkreis(dt, an); const show = an || fleck[2] > 0 && gridWas; if (show !== gridWas) { gridWas = show; world.setGrid(show); }
    if (pfeile) pfeile.update(dt, T, S, sel && sel.c >= 0 && S.units.includes(sel) ? sel.owner || 0 : -1);
    if (sel && sel.c >= 0 && S.units.includes(sel)) { const v = views.get(sel.id); if (sel.ding && G.DINGE[G.DING.id(sel.ding)].banner && G.DING.rang(sel.ding) < 3 && v) Qg.circle(v.x, v.z, G.DING.NAH, .06, 0xffb84a, .8, 72, .07); // so weit wirkt das Banner
      rangeRing(sel.c + HALF, sel.r + HALF, rangeOf(sel.key, sel.lvl, sel.c, sel.r, sel), COL.sel); if (v && v.sq) frameAt(v.x, v.z, COL.sel, .9, .05); else if (v) Qg.circle(v.x, v.z, .52 * (calm ? 1 : 1 + Math.sin(T * 4) * .05), .07, COL.sel, .95, 28, .08); }
    if (drag) { terrainTint(); edgePan(dt); }
    const c = drag && drag.cell;
    if (c) {
      const col = drag.combine ? COL.join : drag.valid ? COL.ok : COL.bad, a = c.c, b = c.r, x = a + HALF, z = b + HALF; Qg.patch(a + .07, b + .07, a + FOOT - .07, b + FOOT - .07, 6, col, .24);
      frameAt(x, z, col, .95, .045);
      if (drag.valid) rangeRing(x, z, rangeOf(drag.key, drag.lvl || 1, a, b), drag.combine ? COL.join : COL.sel); if (drag.combine) Qg.circle(x, z, HALF + .1 + (calm ? 0 : Math.sin(T * 6) * .07), .09, col, 1, 28, .08);
      const lvl = drag.lvl || 1, id = drag.key + lvl, st = drag.combine ? 'fuse' : drag.valid ? 'ok' : 'bad'; GE.key = drag.key; GE.lvl = lvl;
      if (squad(GE)) { drawSquad(GE, x, G.height(x, z) + (drag.combine ? .5 : .06), z, G.faceOut(x, z), 0, T, 0, false, look(st), st); return; }
      if (ghostId !== id) { if (ghost) give(ghost); ghost = take('unit', drag.key, lvl); ghostId = id; }
      ghost.root.position.set(x, G.height(x, z) + (drag.combine ? .55 : .12), z); ghost.root.rotation.y = G.faceOut(x, z); ghost.root.scale.setScalar(FIG * (1 + (lvl - 1) * .05)); paint(ghost, st); pose(ghost, 0, T, 0, 0, 0);
    } else if (ghost) { give(ghost); ghost = null; ghostId = ''; }
  }
  const GE = { id: 'geist', unit: 1, key: 'wache', lvl: 1, hp: 1, maxHp: 1, alive: true }; // Platzhalter für den gezogenen Trupp
  function readOmens() { // Zeichen des Waldes nur, wenn sich Welle oder Phase ändert
    const k = S.wave + S.phase; if (k === omenKey) return; omenKey = k; let l = []; try { l = S.preview() || []; } catch (e) { /* keine Vorschau, keine Zeichen */ }
    const has = x => l.some(e => e.key === x), prep = S.phase === 'prep' || S.phase === 'bless'; omen.crows = prep ? (has('kraehe') ? 12 : 0) + (l.some(e => e.much === 'viele') || l.length >= 4 ? 8 : 0) : 0; omen.sway = calm ? 0 : has('koenig') ? 1 : has('koloss') ? .7 : 0;
  }

  function threat() { // 0 ruhig bis 1 bedrohlich: im Kampf nach Zahl und Nähe der Gegner, davor nach der Welle
    if (!S) return 0; if (S.phase !== 'fight') return clamp(S.wave / (S.ziel || G.CFG.WAVES), 0, 1) * .4; let n = 0; for (const e of S.enemies) if (!e.gone && e.hp > 0) n += (e.boss ? 8 : e.big ? 3 : 1) * (.6 + .8 * clamp(G.prog(e.x, e.z) / 24, 0, 1)); return clamp(.35 + n / 40, 0, 1);
  }

  // ----- Tageszeit: wandert mit den Wellen, sechs Wellen sind ein Tag; während der Schlacht rückt sie sichtbar vor.
  // sun/hemi: Farbe und Stärke, mul: Belichtung, lo/hi: Tönung der Schatten und Lichter, mag: wie viel Zauber unterwegs ist, night: 0..1 für Laternen und Mond -----
  const tag = (sun, si, hemi, hi, fog, mul, lo, top, air, mag, night) => ({ sun: K.lin(sun), si, hemi: K.lin(hemi), hi, fog: K.lin(fog), mul: new THREE.Vector3(...mul), lo: new THREE.Vector3(...lo), top: new THREE.Vector3(...top), air, mag, night });
  const tage = () => [
    tag(0xffe0b4, 1.42, 0xa8c4ec, 1, 0x8fa3b4, [1.1, 1.09, 1.08], [.94, .99, 1.08], [1.03, 1.01, .96], .02, .05, 0),   // heller Tag
    tag(0xffb868, 1.42, 0x9fb6dc, .9, 0x94887e, [1.06, 1.03, .99], [.93, .975, 1.1], [1.06, 1.01, .91], .03, .25, 0),          // goldener Abend
    tag(0xffb488, .8, 0x7fa0e6, 1.9, 0x657a98, [.66, .78, .93], [.89, .99, 1.15], [1.05, 1.01, .93], .022, .8, .4),          // blaue Stunde
    tag(0xa9c4ff, .62, 0x6f92e0, 1.8, 0x34486a, [.42, .54, .76], [.84, .98, 1.2], [.96, 1.02, 1.05], .014, 1, 1),            // Nacht, Mondlicht
    tag(0xffb7a0, .85, 0xa8b4e8, 1.6, 0x9c94a4, [.84, .83, .92], [.95, .97, 1.12], [1.07, 1, .95], .036, .5, .2),            // Morgengrauen
    tag(0xffdaa4, 1.38, 0xa8c4ec, .95, 0x8f9ca4, [1.09, 1.07, 1.05], [.94, .985, 1.08], [1.04, 1.01, .945], .024, .1, 0),   // Vormittag
  ]; let DAY, ALT; // ALT: Licht vor dem Umbau, zum Vergleichen (Taste V)
  function tageslicht() { DAY = tage(); ALT = DAY.slice();
  ALT[0] = tag(0xffe6c4, 1.12, 0xb4cbe6, 1.25, 0xa9b1b4, [1.06, 1.06, 1.06], [.96, .995, 1.05], [1.02, 1.01, .97], .022, .05, 0); ALT[1] = tag(0xffc582, 1.12, 0xa9bdd6, 1, 0xa79c8c, [1.02, 1, .97], [.95, .985, 1.07], [1.05, 1.01, .92], .032, .25, 0); ALT[5] = tag(0xffe0b4, 1.1, 0xb4cbe6, 1.15, 0xa8aca8, [1.05, 1.04, 1.02], [.955, .99, 1.055], [1.03, 1.01, .955], .026, .1, 0);
  if (G.BILD) for (const t of new Set([...DAY, ...ALT])) G.BILD.tag(t); } tageslicht(); // Schauplatz: js/orte-bild.js
  const now = tag(0, 0, 0, 0, 0, [1, 1, 1], [1, 1, 1], [1, 1, 1], 0, 0, 0); let sun1 = sun ? sun.intensity : 0, hemi1 = world.hemi ? world.hemi.intensity : 0, hour = -1, lichtUhr = -1;
  function daylight(dt) {
    const want = G.CFG_VIEW.hour ?? (!S ? 2 : S.nacht === 1 ? 3 : (S.reise && S.stunde ? S.stunde() : S.wave - 1) + (S.phase === 'fight' ? Math.min(.8, (S.time || 0) / 55) : 0)); hour = hour < 0 || Math.abs(want - hour) > 1.3 ? want : hour + clamp(want - hour, -dt * .15, dt * .15);
    const D = post.fest ? DAY : ALT, mix = (at, vs, ns) => { const a = D[Math.floor(at) % 6], b = D[(Math.floor(at) + 1) % 6], q = at % 1, k = q * q * (3 - 2 * q); for (const c of vs) now[c].copy(a[c]).lerp(b[c], k); for (const c of ns) now[c] = a[c] + (b[c] - a[c]) * k; };
    // Sonne, Himmel und Dunst stehen während der Welle still, damit die gespeicherte Landschaft gültig bleibt; die Farbstimmung wandert weiter, sie kostet nichts
    const kampf = post.fest && S && S.phase === 'fight'; if (!kampf || lichtUhr < 0) lichtUhr = lichtUhr < 0 || !post.fest || Math.abs(hour - lichtUhr) > 1.3 ? hour : lichtUhr + clamp(hour - lichtUhr, -dt * .4, dt * .4); mix(lichtUhr, ['sun', 'hemi', 'fog'], ['si', 'hi']); mix(hour, ['mul', 'lo', 'top'], ['air', 'mag', 'night']); if (wegbild) { wegbild.licht(now, dt, G.CFG_VIEW.weg ?? (S && S.weg)); if (wegbild.nebel !== dunst) { dunst = wegbild.nebel; fog(); } }
    if (sun) { sun.color.copy(now.sun); sun.intensity = sun1 * now.si; } if (world.hemi) { world.hemi.color.copy(now.hemi); world.hemi.intensity = hemi1 * now.hi; } if (world.mood) world.mood(now.night);
    if (scene.fog) { scene.fog.color.copy(now.fog); if (scene.background && scene.background.isColor) scene.background.copy(now.fog); }
  }
  // Laternen: am Wegrand (G.WORLD_SPOTS.lamps), Lagerfeuer und Tor. Sie gehen nacheinander an; die Nachbearbeitung hellt damit den Boden ringsum wirklich auf
  const LAMPS = 32, lamps = Array.from({ length: LAMPS }, () => ({ x: 0, y: 0, z: 0, r: 0, on: 0 })); let lit = 0;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const lamp = (x, y, z, r) => { if (lit >= LAMPS) return; const l = lamps[lit]; l.x = x; l.y = y; l.z = z; l.r = r; l.on = smooth(0, .3, now.night - .05 - .25 * ((lit * .618) % 1)); lit++; };
  function lanterns() {
    lit = 0; if (now.night < .02) { post.lamps = 0; return; } const camp = life && life.camp && life.camp(); if (camp) lamp(camp.x, camp.y + .4, camp.z, 3.4); const steht = !world.schaden || world.schaden.stufe < 5; if (KO) { if (steht) for (const s of [-1, 1]) { const [x, z] = loc(22.7, 6.5 + s * 1.5); lamp(x, G.height(x, z) + 1.7, z, 3); } if (!near) near = [...((G.WORLD_SPOTS && G.WORLD_SPOTS.lamps) || [])].sort((a, b) => Math.hypot(a.x - MX, a.z - MZ) - Math.hypot(b.x - MX, b.z - MZ)).slice(0, LAMPS - 2); }
    else if (steht) for (const s of [-1, 1]) lamp(GATE.x - .5, G.height(GATE.x - .5, GATE.z) + 1.7, GATE.z + s * 1.5, 3);
    for (const l of near || (G.WORLD_SPOTS && G.WORLD_SPOTS.lamps) || []) lamp(l.x, l.y, l.z, 3.1);
    post.lamps = lit; const U = post.end.uniforms; for (let i = 0; i < lit; i++) { const l = lamps[i], f = calm ? 1 : 1 + .03 * Math.sin(T * 7 + i * 2.1) + .02 * Math.sin(T * 13 + i); _v.set(l.x, l.y, l.z).applyMatrix4(cam.matrixWorldInverse); U.uL.value[i].set(_v.x, _v.y, _v.z, l.r * f); U.uLF.value[i] = l.on; }
  }

  function clear() {
    for (const v of views.values()) { give(v.r); dropTomb(v); } views.clear(); for (const v of corpses) give(v.r); corpses.length = 0; if (ghost) { give(ghost); ghost = null; ghostId = ''; }
    sel = drag = null; omenKey = ''; shake = 0; aufstehen(); FX.clear(); if (traps) traps.clear(); if (CW) CW.clear(); if (life && life.clear) life.clear();
  }
  // Schattenkarte: nur auf der höchsten Stufe laufend, sonst wenn sich an Burg und Landschaft etwas geändert hat (Laden, Stufenwechsel) und alle paar Sekunden
  renderer.shadowMap.autoUpdate = false;
  const shade = () => { const n = Lv.live || (drawn < 200 ? 20 : 600); if (sunAt < 0 || drawn - sunAt >= n || sun && sun.shadow && !sun.shadow.map) { sunAt = drawn; renderer.shadowMap.needsUpdate = true;
      if (!Lv.live) scene.traverse(o => { if (o.castShadow && !fest(o)) { o.castShadow = false; muted.push(o); } }); } }; // ein stehendes Schattenbild darf nichts Bewegtes enthalten
  // Was steht, wandert auf Ebene 3 und damit ins gespeicherte Landschaftsbild; alles andere wird jedes Bild gezeichnet
  const moving = o => { const m = Array.isArray(o.material) ? o.material[0] : o.material; if (m.transparent || /^regung|-cloth|-glow|-lampe|geist/.test(o.name)) return true; for (let q = o; q; q = q.parent) if (q.name === 'burgleben') return true; return false; };
  let sorted = 0, lightWas = null, unitsWas = ''; post.fest = !!G.SURF; post.troops = CW; post.uT = G.SURF ? G.SURF.uniforms.uT : null;
  function sortLand() { let n = 0; world.group.traverse(o => { if (o.isMesh) n++; }); if (n === sorted) return; sorted = n; world.group.traverse(o => { if (o.isMesh) o.layers.set(moving(o) ? 0 : 3); if (o.isLight) for (const e of [1, 2, 3]) o.layers.enable(e); }); post.stale = true; }
  if (world.ready && world.ready.then) world.ready.then(() => { sorted = 0; post.stale = true; eigen(world.group, G.ORT); });
  function landCheck() { // neues Landschaftsbild, sobald sich das Licht merklich verändert hat oder ein Trupp umzieht
    if (drawn % 30 === 0) sortLand(); if (drawn < 200 && drawn % 60 === 59) post.stale = true; const L = [sun ? sun.intensity : 0, sun ? sun.color.r * 2 : 0, sun ? sun.color.b * 2 : 0, world.hemi ? world.hemi.intensity : 0, scene.fog ? scene.fog.color.r * 2 : 0, scene.fog ? scene.fog.color.b * 2 : 0];
    if (!lightWas || L.some((v, i) => Math.abs(v - lightWas[i]) > .07 * Math.max(.6, lightWas[i]))) { lightWas = L; post.stale = true; }
    if (S && drawn % 20 === 0) { let k = ''; for (const u of S.units) if (u.c >= 0) k += u.id + ',' + u.c + ',' + u.r + ';'; if (k !== unitsWas) { unitsWas = k; post.stale = true; } }
  }
  const muted = [], fest = o => { for (; o; o = o.parent) { if (o.name === 'burgleben') return false; if (o === world.group) return true; } return false; };
  // Kleinleben außerhalb des Bildes gar nicht erst zeichnen. Der Rand ist breit genug, dass kein Schatten fehlt, der ins Bild fällt
  const frust = new THREE.Frustum(), _m4 = new THREE.Matrix4(), _m4b = new THREE.Matrix4();
  function siebe(g) {
    const E = frust.planes; for (const m of g.children) { if (!m.userData.sieb || !m.count) continue; const M = m.instanceMatrix.array, C = m.instanceColor && m.instanceColor.array; let n = 0;
      for (let i = 0; i < m.count; i++) { const k = i * 16, x = M[k + 12], y = M[k + 13], z = M[k + 14]; let drin = true; for (let j = 0; j < 6 && drin; j++) { const p = E[j]; drin = p.normal.x * x + p.normal.y * y + p.normal.z * z + p.constant > -4; } if (!drin) continue;
        if (n !== i) { M.copyWithin(n * 16, k, k + 16); if (C) { C[n * 3] = C[i * 3]; C[n * 3 + 1] = C[i * 3 + 1]; C[n * 3 + 2] = C[i * 3 + 2]; } } n++; }
      if (n < m.count) { m.count = n; if (C) m.instanceColor.needsUpdate = true; } }
  }
  function frame(dt) {
    const t0 = performance.now(), real = +dt || 0; dt = clamp(real, 0, .1); T += dt; frameNo++; if (KO && Math.abs(turnTo - turnAt) > 1e-4) { turnAt = calm || Math.abs(turnTo - turnAt) < .004 ? turnTo : turnAt + (turnTo - turnAt) * (1 - Math.exp(-dt * 7)); aimSide(); } kampfkamera(dt); if (raender(1 - Math.exp(-dt * 9))) camDirty = true; if (camDirty) fitCam();
    if (S && S.phase === 'fight') { if (dt > 0) speed += (clamp((S.time - lastTime) / dt, 0, 5) - speed) * .25; } else speed = 1; if (S) lastTime = S.time || 0;
    if (S && CW && wasFight && S.phase !== 'fight') CW.clearFallen ? CW.clearFallen() : CW.clear(); wasFight = !!S && S.phase === 'fight'; // Gefallene versinken nach der Welle
    const fdt = dt * (speed < .05 ? 0 : speed); // Bewegung und Effekte folgen dem Spieltempo (Pause, 2x, 4x)
    if (S) for (const f of S.fx) if (f.t === 'befehl' && chiefs && chiefs[f.p]) chiefs[f.p].wink = 1; else if (f.t === 'castle') shake = 1; else if (f.t === 'death' && f.scale > 1.8) shake = Math.max(shake, .5);
    shake = Math.max(0, shake - dt * 2.4); const ox = calm ? 0 : Math.sin(T * 61) * shake * .1, oy = calm ? 0 : Math.cos(T * 53) * shake * .08; if (post.fest) post.shake = [ox, oy]; else { cam.position.x += ox; cam.position.y += oy; } cam.updateMatrixWorld(); cam.matrixWorld.extractBasis(CR, CU, CF); if (CW) { frust.setFromProjectionMatrix(_m4.multiplyMatrices(cam.projectionMatrix, _m4b.copy(cam.matrixWorld).invert())); CW.blickfeld = G.BLICK = frust.planes; }
    if (S) {
      readOmens(); if (CW) CW.begin(fdt); for (const u of S.units) if (u.c >= 0 && !versteckt(u)) draw(u, 'unit', u.key, dt, fdt); if (S.schau) for (const u of S.schau) draw(u, 'unit', u.key, dt, fdt); for (const a of S.allies) if (a.alive) draw(a, 'ally', a.kind, dt, fdt); for (const e of S.enemies) if (!e.gone) draw(e, 'enemy', e.key, dt, fdt);
      sweep(fdt); FX.fight = S.phase === 'fight'; if (G.KLANG) G.KLANG.bild(S, project, w); FX.play(S.fx); S.fx.length = 0; shake = Math.max(shake, calm ? 0 : FX.kick || 0); if (traps) traps.update(S.traps, fdt, T); FX.links(S.enemies); overlays(dt); if (CW) { first(); CW.end(); }
    } else if (CW && !primed) { CW.begin(0); first(); CW.end(); } // Vorlagen entstehen schon hinter dem Titelbild, nicht im ersten Bild der Schlacht
    if (world.schaden) { const f = world.schaden.folge(S); if (f) post.stale = true; if (f === 2) { post.held = null; if (drawn % 8 === 0) post.shot = false; } if (S) burgfall(); } // Schadensstufe folgt dem Burgleben (js/world-schaden.js). Beim Einsturz (2) braucht jedes Bild eine neue Landschaft
    recover(); world.update(T, omen); if (life) { mood.phase = S ? S.phase : 'prep'; mood.threat = threat(); mood.night = now.night; life.update(T, mood); if (CW) siebe(life.group); } daylight(dt); stimmung(dt); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); lanterns(); post.day = now; (G.NACHT || (G.NACHT = { value: 0 })).value = now.night; if (magic) { mood.phase = S ? S.phase : 'title'; mood.dusk = now.mag; mood.lamps = lamps; mood.lit = lit; magic.update(T, mood); } FX.update(fdt, S); Qg.flush(); Qo.flush(); if (undo) undo = undo(); landCheck(); if (!post.fest) shade(); renderer.info.reset(); post.begin(); post.render(scene, cam, Lv, sun, cam.position.distanceTo(KO ? _v.set(loc(12, -3)[0], 0, loc(12, -3)[1]) : _v.set(MX, 0, -3)) + 4); post.finish(); while (muted.length) muted.pop().castShadow = true; nebenher(); if (undo) { undo(); undo = null; } cpu += (performance.now() - t0 - cpu) * .05; drawn++; if (!post.fest) { cam.position.x -= ox; cam.position.y -= oy; } if (real < .5) quality(real);
  }

  // ----- Auswahl mit der Maus: Strahl gegen G.height, kein Netz-Raycasting -----
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const local = (cx, cy) => { const r = canvas.getBoundingClientRect(); return [cx - r.left, cy - r.top]; };
  function pickCell(cx, cy) {
    if (camDirty) fitCam(); const [x, y] = local(cx, cy); if (x < 0 || y < 0 || x > w || y > h) return null; cam.updateMatrixWorld(); ndc.set(x / w * 2 - 1, 1 - y / h * 2); ray.setFromCamera(ndc, cam); const o = ray.ray.origin, d = ray.ray.direction; if (d.y >= -.01) return null;
    let p = Math.max(0, (6.5 - o.y) / d.y); /* höher als jeder Gipfel */ const end = (-1.5 - o.y) / d.y, at = q => o.y + d.y * q - G.height(o.x + d.x * q, o.z + d.z * q);
    for (let t = p; t < end; t += .1) { if (at(t) <= 0) { let a = p, b = t; for (let i = 0; i < 10; i++) { const m = (a + b) / 2; if (at(m) <= 0) b = m; else a = m; } const px = o.x + d.x * b, pz = o.z + d.z * b, c = Math.floor(px), r = Math.floor(pz); return c >= 0 && r >= 0 && c < W && r < H ? { c, r, x: px, z: pz } : null; } p = t; }
    return null;
  }
  function pickUnit(cx, cy) {
    if (!S) return null; if (camDirty) fitCam(); const [x, y] = local(cx, cy); const hit = p => p && S.units.find(u => { const v = u.c >= 0 && views.get(u.id); return v && squad(u) && Math.abs(p.x - v.x) < HALF && Math.abs(p.z - v.z) < HALF; }), q0 = hit(pickCell(cx, cy)) || hit(pickCell(cx, cy + ppu * .35)); if (q0) return q0; cam.updateMatrixWorld(); let best = null, bd = 1;
    for (const u of S.units) { if (u.c < 0 || squad(u)) continue; const v = views.get(u.id), px = v ? v.x : u.x, pz = v ? v.z : u.z, y0 = G.height(px, pz), A = project(px, y0, pz), B = project(px, y0 + 1.6, pz), hh = Math.max(10, A.y - B.y), dy = y < B.y ? B.y - y : y > A.y ? y - A.y : 0, q = Math.hypot((x - A.x) / Math.max(11, hh * .32), dy / Math.max(7, hh * .15)); if (q < bd) { bd = q; best = u; } }
    if (best) return best; const c = pickCell(cx, cy); return c ? S.unitAt(c.c, c.r) : null;
  }

  // ----- Porträts: kleines Renderziel im selben Renderer, durchsichtig, gespeichert. Ab 400 Pixeln näher heran: Brustbild bis zur Hüfte. -----
  const cache = {}, veraltet = new Set(); let ps = null; // veraltet: gilt weiter, bis das neue Bild gemalt ist
  const artOf = key => G.ENEMIES[key] ? 'enemy' : G.def(key) || key === 'kommandant' ? 'unit' : 'ally', groesse = px => clamp(Math.round(px), 16, 1024);
  // Kleine Bilder von Einheiten kommen aus einer leichteren Fassung, die danach wieder verschwindet: halbe Bauzeit, kein Speicher
  const KLEIN = 160, leicht = (key, px) => px <= KLEIN && artOf(key) === 'unit' && !!(G.F && G.F.mid && G.M && G.M.unit) && !(pool['unit' + key + 1] || []).length, bauLeicht = key => G.F.mid(() => getModel('unit', key, 1), .7);
  function portrait(key, px = 96) { px = groesse(px); const id = key + px; if (!cache[id] || veraltet.has(id)) { cache[id] = malen(key, px).toDataURL(); veraltet.delete(id); } return cache[id]; }
  function malen(key, px) {
    if (!ps) {
      const sc = new THREE.Scene(), lamp = (c, i, x, y, z) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); sc.add(l); return l; };
      lamp(0xf3e2ca, 1.75, -1.7, 2.1, 3.4); lamp(0x9db8d2, 2.1, 3, 1.8, -2.2); lamp(0xc9b18f, .8, -3, 1.2, -1.6); sc.add(new THREE.HemisphereLight(0xa9b4c0, 0x5a5044, .85)); // Führung von vorn oben, zwei Kantenlichter
      ps = { sc, cam: new THREE.PerspectiveCamera(20, 1, .1, 60), m: K.shine(K.bodyMat.clone()), f: G.F && G.F.shine(G.F.bodyMat.clone()), b: new THREE.Box3() };
    }
    // Vierfach überabgetastet, kleine Bilder sechzehnfach; verkleinert wird auf der Grafikkarte
    const n = px > 256 ? px : px * 2, max = renderer.capabilities.maxTextureSize, big = Math.min(n * 2, max), rt = post.target(big, big, { depthBuffer: true }), out = new THREE.WebGLRenderTarget(n, n, { depthBuffer: false });
    ps.sc.environment = scene.environment; const unit = G.def(key), weg = leicht(key, px), r = weg ? fassen('', bauLeicht(key), key) : take(artOf(key), key), old = r.ms.map(m => m.material); r.ms.forEach(m => { if (m.material.vertexColors) m.material = m.geometry.attributes.aSurf ? ps.f : ps.m; }); pose(r, 0, .3, 0, 0, 0);
    const glb = r.m.userData.glb, head = !glb && r.man && r.m.userData.rig.head, near = head && unit && px >= 400;
    r.root.position.set(0, 0, 0); r.root.scale.setScalar(1); const yaw = near ? .5 : .6, turn = glb ? glb.blick : r.fixed ? .9 : unit && r.style === 'shoot' ? .3 : -yaw; // Schützen drehen sich andersherum, sonst steht der Bogen vor dem Gesicht
    r.root.rotation.y = turn; if (head) { head.rotation.y -= turn * .44; head.rotation.x -= .06; } ps.sc.add(r.root); r.root.updateMatrixWorld(true); // Kopf zur Kamera
    let cx = 0, cy = .85, cz = 0, half = .57, depth = 0; // Menschen: Knie bis über die Kopfbedeckung, lange Waffen dürfen anschneiden
    if (r.man && !unit) { cy = .68; half = .5; } if (near) { head.getWorldPosition(_v); half = .45; cy = _v.y - .13; cx = _v.x * .6; } if (!r.man) { ps.b.makeEmpty(); r.root.traverse(m => { if (!m.isMesh || !m.visible) return; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) ps.b.expandByPoint(_v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld)); }); const b = ps.b; cx = (b.min.x + b.max.x) / 2; cy = (b.min.y + b.max.y) / 2; cz = (b.min.z + b.max.z) / 2; half = Math.max(b.max.x - b.min.x, b.max.y - b.min.y) / 2; depth = (b.max.z - b.min.z) / 2; }
    if (glb && glb.mass) { const [b, h, t] = glb.mass; cx = cz = 0; cy = h * .5; half = Math.max(h, Math.hypot(b, t) * .92) * .56; depth = 0; } // fertiges Modell: ganze Figur
    const dist = half * 1.04 / Math.tan(10 * PI / 180) + depth;
    ps.cam.position.set(cx, cy + dist * (near ? .05 : .13), cz + dist); ps.cam.lookAt(cx, cy, cz);
    const oc = renderer.getClearColor(new THREE.Color()), oa = renderer.getClearAlpha(); renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(ps.sc, ps.cam); post.develop(rt, out); const buf = new Uint8Array(n * n * 4); renderer.readRenderTargetPixels(out, 0, 0, n, n, buf); renderer.setRenderTarget(null); renderer.setClearColor(oc, oa); rt.dispose(); out.dispose(); r.ms.forEach((m, i) => m.material = old[i]); if (head) { head.rotation.y += turn * .44; head.rotation.x += .06; } r.st = ''; ps.sc.remove(r.root); if (weg) r.ms.forEach(m => { if (m.geometry.attributes.aSurf) m.geometry.dispose(); }); else give(r);
    const a = document.createElement('canvas'); a.width = a.height = n; const g = a.getContext('2d'), im = g.createImageData(n, n); for (let y = 0; y < n; y++) im.data.set(buf.subarray((n - 1 - y) * n * 4, (n - y) * n * 4), y * n * 4); g.putImageData(im, 0, 0); if (n === px) return a;
    const o = document.createElement('canvas'), q = o.getContext('2d'); o.width = o.height = px; q.imageSmoothingQuality = 'high'; q.drawImage(a, 0, 0, px, px); return o;
  }

  // Arbeit nach und nach: je Bild höchstens ein Schritt (rohe Figur, fertige Figur, malen), danach eine Atempause nach Aufwand.
  // Reihenfolge: Bilder, die die Oberfläche gerade zeigt (wait); dahinter, nur außerhalb der Schlacht, gewünschte Hauptleute, Vorrat an Bildern (still) und übrige Vorlagen
  const wait = [], still = [], tausch = []; let rest = 0, wunschZeit = 0;
  const neuesBild = (id, key, px, done) => ({ id, key, px, done, stufe: 0 });
  function portraitLater(key, px, done) {
    px = groesse(px); const id = key + px; if (cache[id]) { done(cache[id]); if (!veraltet.has(id)) return; }
    let w = wait.find(x => x.id === id); if (!w) { const i = still.findIndex(x => x.id === id); w = i < 0 ? neuesBild(id, key, px, []) : still.splice(i, 1)[0]; if (px >= 512) wait.splice(wait.findIndex(x => x.px < 512) < 0 ? wait.length : wait.findIndex(x => x.px < 512), 0, w); else wait.push(w); } w.done.push(done); // große Karten vor den kleinen Bildern des Ladens
  }
  function bildSchritt(l) {
    const w = l[0];
    try {
      const F = G.F, bau = () => leicht(w.key, w.px) ? bauLeicht(w.key) : give(take(artOf(w.key), w.key));
      if (cache[w.id] && !veraltet.has(w.id)) { l.shift(); w.done.forEach(f => f(cache[w.id])); return; }
      if (w.stufe === 0) { w.stufe = 1; if (F && F.halb && !(pool[artOf(w.key) + w.key + 1] || []).length && !F.halb(() => leicht(w.key, w.px) ? F.mid(() => G.M.unit(w.key, 1), .7) : G.M[artOf(w.key)](w.key))) return; }
      if (w.stufe === 1 && !leicht(w.key, w.px)) { w.stufe = 2; bau(); return; }
      l.shift(); const src = cache[w.id] = malen(w.key, w.px).toDataURL(); veraltet.delete(w.id); w.done.forEach(f => f(src));
    } catch (e) { if (l[0] === w) l.shift(); console.warn('Porträt', w.key, e); veraltet.delete(w.id); w.done.forEach(f => f(cache[w.id] || '')); }
  }
  // Hauptleute, die als Nächstes auftreten können: höhere Stufe eigener Trupps und Verschmelzungen, die schon möglich sind
  function wuensche() { const want = (k, l) => G.GLB && G.GLB.kommt(k) || CW.want(k, l), l = [...S.units, ...S.bench].filter(Boolean); for (const u of l) want(u.key, u.lvl || 1); if (S.schau) for (const u of S.schau) want(u.key, u.lvl); for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const f = S.canCombine(l[i], l[j]); if (f && f.key) want(f.key, f.lvl || 1); } }
  // Das nächste Bild, dessen Modell da ist, nach vorn holen: Was noch unterwegs ist, wartet
  function bereit() { const i = wait.findIndex(w => !(G.GLB && G.GLB.kommt && G.GLB.kommt(w.key))); if (i > 0) wait.unshift(wait.splice(i, 1)[0]); return i >= 0; }
  function nebenher() {
    if (CW && !primed || rest-- > 0 || renderer.getContext().isContextLost()) return; const t0 = performance.now(), ruhig = !S || S.phase !== 'fight';
    const i = ruhig ? 0 : tausch.findIndex(([k, was]) => was === 'feld' && (S.units.some(u => u.key === k) || S.enemies.some(e => !e.dead && e.key === k) || S.allies.some(a => a.alive && a.kind === k))); // in der Schlacht nur, was gerade auf dem Feld steht
    if (tausch.length && i >= 0) tauschen(...tausch.splice(i, 1)[0]);
    else if (CW && CW.neue) CW.idle(); // erst das Feld, dann die Bilder
    else if (bereit()) bildSchritt(wait);
    else if (!ruhig) return;
    else { if (S && CW && CW.want && T - wunschZeit > .5) { wunschZeit = T; wuensche(); } if (CW && CW.wanted) CW.idle(); else if (still.length) bildSchritt(still); else if (!(CW && CW.idle && CW.idle())) { rest = 30; return; } }
    const ms = performance.now() - t0; rest = drawn < 6 ? 0 : wait.length ? Math.min(3, ms / 25 | 0) : Math.min(14, 2 + ms / 4 | 0);
  }
  // Vorrat: die Klassen des Ladens
  if (G.M && G.M.unit) { for (const k of G.CLASS_KEYS) if (!(G.GLB && G.GLB.kommt(k))) still.push(neuesBild(k + 128, k, 128, [])); }

  // ----- Fertige Modelle nach Bedarf (figures-glb.js). Liest den Spielstand nur, Regeln und Netz merken davon nichts -----
  // Ein Modell ist angekommen: Vorlagen, einzelne Figuren und Bilder dieser Figur erneuern. In der Schlacht nur für Figuren auf dem Feld
  function tauschen(key, was) {
    const art = artOf(key), feld = was === 'feld'; if (feld && CW) CW.erneuern(key);
    for (const l of [1, 2, 3]) { const id = art + key + l; stand[id] = (stand[id] || 0) + 1; delete pool[id]; }
    for (const [id, v] of views) if (v.r && !v.sq && v.kind === art && v.r.id.replace(/\d+$/, '') === art + key) { give(v.r); dropTomb(v); views.delete(id); }
    if (art === 'unit') { if (ghost && drag && drag.key === key) { give(ghost); ghost = null; ghostId = ''; } if (chiefs && key === 'kommandant') { chiefs.forEach(c => give(c.r)); chiefs = null; } }
    const ab = feld ? 0 : key.includes('+') ? 128 : 256; for (const id in cache) if (id.startsWith(key) && /^\d+$/.test(id.slice(key.length)) && +id.slice(key.length) >= ab) veraltet.add(id); // kleine Bilder sehen mit dem großen Modell gleich aus
    for (const i of document.querySelectorAll('img[data-bild]')) { const [k, px] = i.dataset.bild.split(' '); if (k === key && px >= ab) portraitLater(key, +px, src => { if (src) i.src = src; }); }
    if (feld && G.CLASSES[key] && !cache[key + 128] && ![...wait, ...still].some(w => w.id === key + 128)) still.push(neuesBild(key + 128, key, 128, []));
  }
  // Was gebraucht wird, nach Dringlichkeit: 0 steht da, 1 Aufgebot und nächste Welle, 2 mögliche Fusionen, danach Karten und der Rest
  const HELFER = ['skel', 'shadow', 'patch'];
  function bedarf() {
    const L = G.GLB, karte = S && !S.sandbox, foe = (k, r) => L.hole(k, r, G.squadSize({ key: k }) === 1); // einzelne Große stehen in voller Güte da
    if (S) {
      const hat = S.players.map(p => p.bench.filter(Boolean)); for (const u of S.units) hat[u.owner || 0].push(u); if (drag && G.def(drag.key)) L.hole(drag.key, 0);
      for (const l of hat) { const kl = [...new Set(l.map(u => u.key))]; for (const k of kl) L.hole(k, 0, karte); const e = kl.filter(k => G.CLASSES[k]); if (karte) for (let i = 0; i < e.length; i++) for (let j = i + 1; j < e.length; j++) L.hole(G.fuseKey(e[i], e[j]), 2); }
      for (const e of S.enemies) foe(e.key, 0); for (const a of S.allies) L.hole(a.kind, 0); if (hat.some(l => l.some(u => /toten/.test(u.key)))) for (const k of HELFER) L.hole(k, 1);
      if (karte) { for (const k of S.pool) { L.hole(k, 1); L.hole(k, 3, true); } for (const w of [S.wave, S.wave + 1]) for (const k in S.composition(w)) { const e = G.ENEMIES[k], r = w === S.wave ? 1 : 2; foe(k, r); if (e.zerfall) foe(e.zerfall, r); if (e.folgt) foe(e.folgt, r); if (e.ort && e.calls) foe(e.calls, r); } }
    }
    // Jedes Bild, das gerade zu sehen ist, auch Fusionen im Übungsfeld und im Fusionsbuch
    for (const i of document.querySelectorAll('img[data-bild]')) { const b = i.getBoundingClientRect(); if (!b.width || b.right < 0 || b.bottom < 0 || b.left > innerWidth || b.top > innerHeight) continue; const [k, px] = i.dataset.bild.split(' '); L.hole(k, 2, px >= 256); }
    if (KO) L.hole('kommandant', 1); // auf den Torhäusern
    for (const k of L.namen()) if (k !== 'kommandant' && !k.includes('+') && !((G.ENEMIES[k] || {}).ort && G.ENEMIES[k].ort !== G.ORT && G.ENEMIES[k].ort !== naechster)) L.hole(k, 5); // Gegner anderer Schauplätze erst, wenn sie kommen
  }
  if (G.GLB && G.GLB.hole) { G.GLB.ruhe = () => !S || S.phase !== 'fight'; const w = setInterval(() => { if (drawn < 30) return; clearInterval(w); G.GLB.melden((key, was) => tausch.push([key, was])); bedarf(); setInterval(bedarf, 500); }, 250); }


  // ----- Nächste Landschaft (js/vorbau.js): entsteht neben der gezeigten, wird vorgewärmt und dann auf einen Schlag getauscht -----
  let naechster = null; const WARM = 9; // Ebene, auf der einzelne Netze der neuen Welt ungesehen gezeichnet werden: Das übersetzt ihre Shader und lädt sie auf die Grafikkarte
  const warmZiel = post.target(8, 8, { depthBuffer: true });
  function* vorbereiten(N) {
    const n = { ort: N.ORT, spots: null }; n.world = yield* N.M.weltSchritte({ renderer, quality: start }); n.spots = N.WORLD_SPOTS; naechster = N.ORT; yield;
    const huelle = new THREE.Scene(); huelle.add(n.world.group); let da = false; n.world.ready.catch(() => {}).then(() => { da = true; }); while (!da) yield 'pause'; n.world.update(0); n.env = huelle.environment || n.world.env; huelle.remove(n.world.group); yield;
    n.life = KO ? N.M.lifeKoop() : null; yield; n.magic = N.M.magic(); yield; duck(n.world.group); for (const o of [n.world, n.life, n.magic]) if (o) { if (o.setQuality) o.setQuality(o === n.world ? weltstufe(level) : level); eigen(o.group, N.ORT); } if (n.world.sun.shadow) schattenmass(n.world.sun, level); yield;
    const gruppen = [n.world, n.life, n.magic].filter(Boolean).map(o => o.group), alt = [world, life, magic].filter(Boolean).map(o => o.group), netze = []; for (const g of gruppen) g.traverse(o => { if (o.isLight) for (const e of [1, 3, WARM]) o.layers.enable(e); else if (o.isMesh || o.isPoints || o.isLine) { netze.push(o); if (g === n.world.group) o.layers.set(moving(o) ? 0 : 3); } });
    scene.traverse(o => { if (o.isLight) o.layers.enable(WARM); }); yield* uebersetzen(netze, o => warm(o, gruppen, alt, n)); netze.sort((a, b) => !!b.castShadow - !!a.castShadow);
    for (const o of netze) { warm(o, gruppen, alt, n); yield; } return n;
  }
  // Übersetzen kostet je Shader bis zu einer halben Sekunde, in der sonst alles steht. Darum zuerst ein Trockenlauf: three.js stellt die Quelltexte zusammen und gibt sie
  // der Grafikkarte, gefragt und gezeichnet wird aber nichts. Sind alle fertig, findet der echte Durchgang sie im Zwischenspeicher des Browsers
  function* uebersetzen(netze, zeichne) {
    const gl = renderer.getContext(), ext = gl.getExtension('KHR_parallel_shader_compile'); if (!ext) return; const offen = [], alt = [], seen = new Set(), P = Object.getPrototypeOf(gl), nichts = () => {}; let neu = false;
    const trocken = { linkProgram(p) { neu = true; offen.push(p); P.linkProgram.call(gl, p); }, getProgramParameter: (p, k) => offen.includes(p) ? k === gl.LINK_STATUS ? true : 0 : P.getProgramParameter.call(gl, p, k), getProgramInfoLog: () => '', getShaderInfoLog: () => '', deleteProgram(p) { offen.includes(p) ? alt.push(p) : P.deleteProgram.call(gl, p); }, useProgram: nichts, drawElements: nichts, drawArrays: nichts, drawElementsInstanced: nichts, drawArraysInstanced: nichts };
    for (const o of netze) {
      const m = o.material; if (Array.isArray(m)) continue; const k = m.uuid + o.isInstancedMesh + o.receiveShadow + !!o.instanceColor; if (seen.has(k)) continue; seen.add(k); neu = false; const cast = o.castShadow; o.castShadow = false;
      try { Object.assign(gl, trocken); zeichne(o); if (neu) m.dispose(); } finally { for (const f in trocken) delete gl[f]; o.castShadow = cast; renderer.resetState(); } yield;
    }
    for (const p of offen) while (!gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR) && !gl.isContextLost()) yield 'pause'; for (const p of alt) gl.deleteProgram(p);
  }
  function warm(o, gruppen, alt, n) { // Die neue Welt steht nur für diesen einen Durchgang in der Szene, damit Licht und Nebel stimmen
    const bg = scene.background, env = scene.environment, ebene = o.layers.mask, war = [o.visible, o.frustumCulled], auto = renderer.autoClear, cl = cam.layers.mask, eltern = []; for (let p = o.parent; p; p = p.parent) { eltern.push([p, p.visible]); p.visible = true; }
    scene.remove(...alt); scene.add(...gruppen); scene.background = null; scene.environment = n.env; o.layers.set(WARM); o.visible = true; o.frustumCulled = false; cam.layers.set(WARM); renderer.autoClear = false; renderer.shadowMap.needsUpdate = !!o.castShadow; renderer.setRenderTarget(warmZiel);
    try { renderer.render(scene, cam); } finally { renderer.setRenderTarget(null); renderer.shadowMap.needsUpdate = false; renderer.autoClear = auto; cam.layers.mask = cl; o.layers.mask = ebene; [o.visible, o.frustumCulled] = war; for (const [p, v] of eltern) p.visible = v; scene.remove(...gruppen); scene.add(...alt); scene.background = bg; scene.environment = env; }
  }
  // Gibt frei, was nur diese Gruppen benutzt haben. Gemeinsame Stoffe und Formen der Figuren bleiben
  function raeume(gruppen) {
    const bleibt = new Set([K.bodyMat, G.F && G.F.bodyMat]), stoffe = o => Array.isArray(o.material) ? o.material : [o.material]; scene.traverse(o => { if (o.geometry) { bleibt.add(o.geometry); for (const m of stoffe(o)) bleibt.add(m); } });
    for (const g of gruppen) g.traverse(o => { if (o.isLight && o.shadow && o.shadow.map) { o.shadow.map.dispose(); o.shadow.map = null; } if (!o.geometry) return; if (o.isInstancedMesh) o.dispose(); for (const x of [o.geometry, ...stoffe(o)]) if (!bleibt.has(x)) { bleibt.add(x); x.dispose(); } });
  }
  function verwerfen(n) { raeume([n.world, n.life, n.magic].filter(Boolean).map(o => o.group)); naechster = null; }
  function wechseln(n) { // js/vorbau.js hat das gemeinsame G gerade auf die neue Karte gestellt
    clear(); S = null; if (chiefs) for (const c of chiefs) give(c.r); chiefs = null; const alt = [world, life, magic].filter(Boolean).map(o => o.group); scene.remove(...alt); if (wegbild) wegbild.weg();
    ({ world, life, magic } = n); sun = world.sun; for (const o of [world, life, magic]) if (o) scene.add(o.group); scene.environment = n.env; raeume(alt); naechster = null;
    sun1 = sun.intensity; hemi1 = world.hemi.intensity; tageslicht(); hour = lichtUhr = -1; wegbild = G.createWegBild ? G.createWegBild({ scene, world, post, seite: () => side }) : null; dunst = 0;
    trod.fill(0); trodTex.needsUpdate = true; gridWas = landList = near = lightWas = null; unitsWas = ''; sorted = 0; sunAt = -1; post.held = post.haze = null; post.shot = false; post.stale = true; camDirty = insNeu = true; fahrt = vorher = torVon = null; nah = false; if (world.lookAt) world.lookAt(side);
  }

  if (KO) setSide(0, true);
  if (CW && CW.warm) CW.warm(); setLevel(start); const todo0 = Math.max(1, CW ? CW.warming : 1);
  return {
    // Ladebild: progress 0..1, ready = alle Vorlagen gebaut und einige Bilder gezeichnet (dafür muss frame() laufen)
    ort: (x, z, y = 0) => project(x, G.height(x, z) + y, z), get progress() { return clamp((1 - (CW ? CW.warming : 0) / todo0) * .9 + Math.min(1, drawn / 6) * .1, 0, 1); }, get ready() { return drawn > 5 && (!CW || primed); }, get busy() { return tausch.length + wait.length + still.length + (CW && CW.waiting || 0); },
    setGame(s) { clear(); S = s; if (s && CW && CW.warm) CW.warm(); if (s && traps) traps.warm(); lastTime = s ? s.time || 0 : 0; speed = 1; if (s) s.fx.length = 0; }, frame, resize, setDensity(k) { autoDense = !DENSE[k]; dense(DENSE[k] ? k : 'voll'); }, get density() { return denseNow; }, get stats() { const i = renderer.info.render; return { calls: i.calls, tris: i.triangles, trupps: CW && CW.stats, gpu, gpuMs: post.tq ? +post.ms.toFixed(2) : null, cpuMs: +cpu.toFixed(2), stufe: level, px: [post.w, post.h] }; }, setQuality(k) { autoLevel = !LEVEL[k]; try { LEVEL[k] ? localStorage.setItem('ahnenwacht.stufe2', k) : localStorage.removeItem('ahnenwacht.stufe2'); } catch { /* kein Speicher */ } setLevel(LEVEL[k] ? k : start); }, get quality() { return level; }, get fest() { return post.fest; }, set fest(v) { post.fest = !!v; setLevel(level); }, get landPasses() { return post.passes || 0; }, get landDone() { return !post.stale && post.n >= (Lv.still || 8); }, pickCell, pickUnit, portrait, portraitLater, zeigt(key) { if (G.GLB) G.GLB.hole(key, 0, true); }, /* zeigt: diese Figur steht groß im Bild, bestes Modell laden */
    vorbereiten, wechseln, verwerfen, setSide, zumTor, get side() { return side; }, setSelected(u) { sel = u || null; }, setDrag(d) { drag = d || null; }, showGrid(b) { gridOn = !!b; }, setZiel(z) { ziel = z || null; },
    // schwenk: drehen und kippen bei festem Abstand. schieb: nur verschieben, der Boden bleibt unter dem Zeiger, auch bei gedrehter Kamera. orbit: zwei Finger, nah dran schieben, sonst schwenken
    schwenk(dx, dy) { selbst(); yaw = clamp(yaw - dx * .004, -.45, .45); pitch = clamp(pitch + dy * .003, -.15, .4); camDirty = true; },
    schieb(dx, dy) { selbst(); const s = Math.sin(yaw), c = Math.cos(yaw), a = dx / ppu, b = dy / ppu / Math.max(.4, -cam.getWorldDirection(_v).y); panX -= a * c + b * s; panZ -= b * c - a * s; camDirty = true; },
    orbit(dx, dy) { zoomF < .95 || reach ? this.schieb(dx, dy) : this.schwenk(dx, dy); },
    zoom(f) { selbst(); zoomF = clamp(zoomF * f, .4, 1.15); camDirty = true; }, setInsets(i) { insZiel = { top: 0, right: 0, bottom: 0, left: 0, ...i }; if (insNeu || calm) { insNeu = false; if (raender(1)) camDirty = true; } },
    info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geo: renderer.info.memory.geometries, ratio, degraded, views: views.size }),
  };
};
}
