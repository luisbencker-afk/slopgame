// Trupps: zeichnet eine Einheit der Logik als Gruppe von Männern. Vertrag siehe SCHNITTSTELLE.md, "Trupps statt Einzelfiguren".
// CR = G.createCrowd({ scene })
//   begin(dt) · squad(entity, {x,y,z,face,walk,t,attack,lvl,ghost,dead,tint}) · end() · clear() · isSquad(entity) · height(entity)
//   zusätzlich: warm(keys?) Vorlagen über mehrere Bilder verteilt vorab bauen (ohne Angabe alles Übliche) · clearFallen() Gefallene versinken lassen (Wellenende) · shadows = true|false (false: nur Bodenflecken) · stats
// Verfahren: Je Vorlage EIN InstancedMesh über alle Gelenke. Die Haltungen (Stehen, Gehen, Angriff, Liegen) sind je Vorlage einmal
// in eine kleine Textur gerechnet, der Vertexshader blendet zwischen zwei Phasen. Pro Mann bleibt auf der CPU nur Ort, Drehung und Phase.
G.M = G.M || {};
{
const K = G.K, P = K.PAL, PI = Math.PI, TAU = PI * 2;
const MAN = .76, CAPTAIN = .95;       // Größe der Männer; Einzelfiguren stehen in view.js bei 1.38
const MAXFALLEN = 200;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a, b) => a + Math.random() * (b - a);
const turn = d => { d %= TAU; return d > PI ? d - TAU : d < -PI ? d + TAU : d; };

// ---------- Truppstärke ----------
const FOE = { pluen: 6, schild: 5, wieder: 6, schuetz: 4, wolf: 4 }, ALLY = { skel: 3, shadow: 2 };
const typeOf = e => e.kind && !e.key ? 'ally' : G.ENEMIES[e.key] ? 'enemy' : 'unit';
G.squadSize = e => { const t = typeOf(e); return t === 'ally' ? ALLY[e.kind] || 1 : t === 'enemy' ? FOE[e.key] || 1 : 3 + 2 * clamp(e.lvl || 1, 1, 3); };

// ---------- Einfache Männer: gleiche Körper und Farben wie die Hauptleute, aber schlichte Ausrüstung ----------
const UP = new THREE.Vector3(0, 1, 0), A = K.add;
const rod = (g, c, a, b, w) => { const p = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(p), m = A(g, 'box', c, [0, 0, 0], [w, d.length(), w]); m.position.copy(p.addScaledVector(d, .5)); m.quaternion.setFromUnitVectors(UP, d.normalize()); };
// Teil in Körperrichtung bauen und in die Hand legen (Armhaltung herausrechnen)
const hold = (hand, rest, r, build) => {
  const g = new THREE.Group(); g.quaternion.setFromEuler(new THREE.Euler(...rest)).invert().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...r))); build(g); g.updateMatrix();
  for (const m of [...g.children]) { m.updateMatrix(); new THREE.Matrix4().multiplyMatrices(g.matrix, m.matrix).decompose(m.position, m.quaternion, m.scale); hand.add(m); }
};
const hat = {
  kettle: h => { A(h, 'dome', P.ironDark, [0, .1, 0], [.21, .22, .22]); A(h, 'taper', P.ironDark, [0, .1, 0], [.36, .045, .38]); },
  hood: (h, c) => { A(h, 'rock', c, [0, .09, -.035], [.25, .28, .25]); A(h, 'cone', c, [0, .15, -.13], [.16, .22, .14], [-1.2, 0, 0]); },
  cap: (h, c) => { A(h, 'dome', c, [0, .1, -.01], [.19, .15, .2]); },
  veil: h => { A(h, 'cyl', P.wicker, [0, .06, .01], [.2, .2, .2]); A(h, 'taper', P.straw, [0, .16, 0], [.42, .045, .42]); A(h, 'dome', P.straw, [0, .17, 0], [.2, .13, .2]); },
  broad: h => { A(h, 'cyl', P.black, [0, .13, 0], [.4, .03, .4]); A(h, 'taper', P.black, [0, .19, 0], [.21, .13, .21]); },
};
const arms = {
  spear: (g, top = 1.15) => { rod(g, P.woodDark, [0, -.4, 0], [0, top, 0], .036); A(g, 'cone', P.iron, [0, top + .11, 0], [.05, .26, .1]); },
  sword: g => { A(g, 'box', P.leatherDark, [0, 0, 0], [.035, .12, .035]); A(g, 'box', P.ironDark, [0, .07, 0], [.15, .03, .04]); A(g, 'box', P.iron, [0, .31, 0], [.06, .46, .024]); },
  shield: (g, c) => { A(g, 'box', P.woodDark, [0, .02, .02], [.4, .5, .035]); A(g, 'box', c, [0, .02, .035], [.34, .44, .03]); A(g, 'rock', P.ironDark, [0, .03, .055], [.12, .12, .08]); },
  bow: g => { const p = [[0, .52, -.12], [0, .3, 0], [0, -.3, 0], [0, -.52, -.12]]; for (let i = 0; i < 3; i++) rod(g, P.wood, p[i], p[i + 1], .038); rod(g, P.linen, p[0], p[3], .02); rod(g, P.straw, [0, .01, -.13], [0, .01, .25], .022); },
  dagger: g => { A(g, 'box', P.leatherDark, [0, 0, 0], [.035, .11, .035]); A(g, 'cone', P.iron, [0, .2, 0], [.07, .3, .034]); },
  flask: g => { A(g, 'rock', K.glow(P.ember), [0, .06, .02], [.13, .13, .13]); A(g, 'box', P.leatherDark, [0, .14, .02], [.05, .07, .05]); },
  bell: g => { A(g, 'box', P.woodDark, [0, .02, 0], [.04, .14, .04]); A(g, 'taper', P.bronze, [0, -.13, 0], [.19, .17, .19]); },
  smoker: g => { A(g, 'cyl', P.bronze, [0, .05, .05], [.12, .17, .12]); A(g, 'cone', P.ironDark, [0, .18, .07], [.12, .12, .12], [.4, 0, 0]); },
  shovel: g => { rod(g, P.woodDark, [0, -.42, 0], [0, .6, 0], .038); A(g, 'box', P.ironDark, [0, .72, 0], [.2, .27, .03]); },
};
const SOLDIER = {
  wache:  { style: 'swing', hat: 'kettle', R: ['sword', [-.55, 0, -.25], [.45, 0, 0]], L: ['shield', [-.9, 0, .35], [0, .35, 0]] },
  bogen:  { style: 'shoot', hat: 'hood', R: [null, [-1.35, 0, .7]], L: ['bow', [-1.42, 0, -.12], [0, 0, -.12]], back: t => { A(t, 'taper', P.leather, [-.08, .2, -.18], [.13, .38, .13], [PI, 0, .35]); A(t, 'box', P.linen, [-.17, .43, -.18], [.1, .1, .08], [0, 0, .35]); } },
  assa:   { style: 'swing', hat: 'hood', dark: .5, hunch: .2, R: ['dagger', [-.95, 0, -.3], [.95, 0, .25]], L: ['dagger', [-.7, 0, .4], [1.2, 0, -.25]] },
  speer:  { style: 'thrust', hat: 'kettle', R: ['spear', [-.75, 0, -.1], [.32, 0, 0]], L: [null, [-.95, 0, -.55]] },
  alch:   { style: 'throw', hat: 'cap', R: ['flask', [-1.35, 0, -.35], [0, 0, 0]], back: t => A(t, 'box', P.woodDark, [0, .19, -.2], [.28, .32, .13]) },
  glocke: { style: 'ring', hat: 'hood', skirt: 1, R: ['bell', [-1.3, 0, -.3], [0, 0, 0]] },
  imker:  { style: 'throw', hat: 'veil', skirt: 1, R: ['smoker', [-1.1, 0, -.2], [0, 0, 0]] },
  toten:  { style: 'swing', hat: 'broad', hunch: .1, R: ['shovel', [-.8, 0, -.18], [.22, 1.05, 0]] },
};
const soldier = cls => {
  const d = SOLDIER[cls], c = K.tint(G.CLASSES[cls].color, .26), o = K.human({ coat: c, trousers: P.cloth, belt: P.leatherDark, bulk: cls === 'wache' ? 1.16 : 1.06, hunch: d.hunch || 0 }), r = K.rig(o);
  hat[d.hat](r.head, K.tint(G.CLASSES[cls].color, d.dark || .42)); if (d.skirt) A(r.torso, 'taper', c, [0, -.17, 0], [.4, .24, .32]); if (d.back) d.back(r.torso);
  const rest = {}; for (const s of ['R', 'L']) { const w = d[s]; if (!w) { rest['arm' + s] = [-.3, 0, s === 'L' ? .15 : -.12]; continue; } rest['arm' + s] = w[1]; if (w[0]) hold(r['hand' + s], w[1], w[2], g => arms[w[0]](g, w[0] === 'shield' ? K.tint(G.CLASSES[cls].color, .1) : undefined)); }
  K.bake(o); o.userData = { rig: r, rest, style: d.style, animate: G.M.unit(cls, 1).userData.animate, height: 1.1 }; return o;
};

// ---------- Vorlage: ein Netz, Gelenknummer je Ecke, Haltungstextur ----------
const IDLE = 0, NI = 4, WALK = 4, NW = 8, HIT = 12, NH = 8, LIE = 20, ROWS = 21, GAIT = { wolf: TAU / 11 };
const VERT = `attribute vec2 aBone; attribute vec4 aPose; attribute vec2 aMix; uniform sampler2D boneTex; uniform vec2 boneSize; varying vec2 vMan;
  mat4 boneRow(float row) { float y = (row + .5) / boneSize.y, x = aBone.x * 3.; vec4 a = texture2D(boneTex, vec2((x + .5) / boneSize.x, y)), b = texture2D(boneTex, vec2((x + 1.5) / boneSize.x, y)), c = texture2D(boneTex, vec2((x + 2.5) / boneSize.x, y));
    return mat4(a.x, b.x, c.x, 0., a.y, b.y, c.y, 0., a.z, b.z, c.z, 0., a.w, b.w, c.w, 1.); }
  mat4 boneNow() { mat4 m = boneRow(aPose.x) * (1. - aPose.z) + boneRow(aPose.y) * aPose.z; return aMix.x > 0. ? m * (1. - aMix.x) + boneRow(aPose.w) * aMix.x : m; }
`;
const patch = (mat, U, depth) => {
  mat.onBeforeCompile = s => {
    s.uniforms.boneTex = U.boneTex; s.uniforms.boneSize = U.boneSize;
    s.vertexShader = VERT + s.vertexShader.replace('void main() {', 'void main() { mat4 bone = boneNow(); vMan = vec2(aBone.y, aMix.y);');
    if (!depth) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(mat3(bone) * normal);');
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = (bone * vec4(position, 1.)).xyz;');
    s.fragmentShader = 'varying vec2 vMan;\n' + s.fragmentShader;
    // Geisterfigur beim Ziehen: Raster statt Durchsichtigkeit, braucht keine Sortierung. Glut und Augen bleiben unbeleuchtet.
    if (!depth) s.fragmentShader = s.fragmentShader.replace('void main() {', 'void main() { if (vMan.y > .5 && mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.) < 1.) discard;').replace('#include <envmap_fragment>', 'outgoingLight = mix(outgoingLight, diffuseColor.rgb, vMan.x);\n#include <envmap_fragment>');
    else s.fragmentShader = s.fragmentShader.replace('void main() {', 'void main() { if (vMan.y > .5) discard;');
  };
  mat.customProgramCacheKey = () => depth ? 'trupp-tiefe' : 'trupp'; return mat;
};
const sc = { walk: 0, t: 0, attack: 0, style: 'swing' };
function template(id, o) {
  const u = o.userData, bones = [], pos = [], nor = [], col = [], bi = [];
  o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1);
  o.traverse(m => {
    if (!m.isMesh) return; let b = bones.indexOf(m.parent); if (b < 0) b = bones.push(m.parent) - 1; m.updateMatrix();
    const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrix), p = g.attributes.position.array, n = g.attributes.normal.array, c = g.attributes.color, glow = m.material.userData.glow ? 1 : 0, mc = m.material.color;
    for (let i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(n[i]); col.push(m.material.vertexColors && c ? c.array[i] : i % 3 === 0 ? mc.r : i % 3 === 1 ? mc.g : mc.b); } for (let i = 0; i < p.length / 3; i++) bi.push(b, glow);
  });
  const W = bones.length * 3, data = new Float32Array(W * ROWS * 4), r = u.rig || {}, key = id.split(':')[1], gait = GAIT[key] || TAU / 9;
  const bake = (row, walk, t, attack, extra) => {
    sc.walk = walk; sc.t = t; sc.attack = attack; sc.style = u.style || 'swing'; if (u.animate) u.animate(o, sc); else K.pose(o, sc); if (r.orbit) r.orbit.rotation.y = walk ? Math.sin(t / gait * TAU) * .5 : t * .6; if (extra) extra(); o.updateMatrixWorld(true);
    bones.forEach((b, i) => { const e = b.matrixWorld.elements; for (let k = 0; k < 3; k++) { const q = (row * W + i * 3 + k) * 4; data[q] = e[k]; data[q + 1] = e[4 + k]; data[q + 2] = e[8 + k]; data[q + 3] = e[12 + k]; } });
  };
  for (let i = 0; i < NI; i++) bake(IDLE + i, 0, i * .45, 0); for (let i = 0; i < NW; i++) bake(WALK + i, 1, i / NW * gait, 0); for (let i = 0; i < NH; i++) bake(HIT + i, 0, 0, 1 - i / (NH - 1));
  bake(LIE, 0, 0, 0, () => { if (!r.legL) return; r.armL.rotation.set(-.25, 0, 1.25); r.armR.rotation.set(-.1, 0, -.95); r.legL.rotation.set(-.12, 0, .22); r.legR.rotation.set(.1, 0, -.12); r.head.rotation.set(0, .7, .15); r.torso.rotation.set(0, .1, .08); }); // schlaff
  const tex = new THREE.DataTexture(data, W, ROWS, THREE.RGBAFormat, THREE.FloatType); tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
  const U = { boneTex: { value: tex }, boneSize: { value: new THREE.Vector2(W, ROWS) } }, F = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
  return { id, pos: F(pos, 3), nor: F(nor, 3), col: F(col, 3), bone: F(bi, 2), mat: patch(new THREE.MeshLambertMaterial({ vertexColors: true }), U, false), depth: patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), U, true), beast: !r.legL, tris: pos.length / 9 };
}
const temps = {}; // Vorlagen gelten für alle Spiele; gebaut wird erst bei Bedarf
const pick = {
  captain: (key, lvl) => temps['unit:' + key + ':' + lvl] || (temps['unit:' + key + ':' + lvl] = template('unit:' + key, G.M.unit(key, lvl))),
  man: cls => temps['man:' + cls] || (temps['man:' + cls] = template('man:' + cls, soldier(cls))),
  ally: kind => temps['ally:' + kind] || (temps['ally:' + kind] = template('ally:' + kind, G.M.ally(kind))),
  foe(key, v) { // Plünderer haben zwei Ausführungen, die das Modell abwechselnd liefert
    const id = 'foe:' + key + ':' + (key === 'pluen' ? v % 2 : 0); if (!temps[id]) { const o = G.M.enemy(key), n = key === 'pluen' ? 'foe:' + key + ':' + (/2$/.test(o.userData.id) ? 1 : 0) : id; if (!temps[n]) temps[n] = template(n, o); if (!temps[id]) { temps[id] = template(id, G.M.enemy(key)); } } return temps[id];
  },
};

// ---------- Formationen: Plätze [nach vorn, zur Seite], Platz 0 gehört dem Hauptmann ----------
const forms = {};
function form(role, n) {
  const id = role + n; if (forms[id]) return forms[id]; const l = [];
  const row = (k, f, gap, off = 0) => { const s = []; for (let i = 0; i < k; i++) s.push([f, (i - (k - 1) / 2) * gap + off]); return s.sort((a, b) => Math.abs(a[1]) - Math.abs(b[1])); };
  if (role === 'line') { const a = Math.ceil(n / 2); l.push(...row(a, .17, n > 7 ? .195 : .21), ...row(n - a, -.14, n > 7 ? .2 : .21)); l[0][0] += .12; }
  else if (role === 'loose') { const a = Math.floor(n / 2); l.push([.31, 0], ...row(a, .06, .24), ...row(n - 1 - a, -.24, .24)); }
  else if (role === 'arc') { l.push([.16, 0]); for (let i = 1; i < n; i++) { const a = PI + (i - n / 2) * Math.min(.62, 3.7 / (n - 1)); l.push([Math.cos(a) * .37 + .1, Math.sin(a) * .4]); } }
  else if (role === 'order') { const a = Math.ceil(n / 2); l.push(...row(a, .17, .29), ...row(n - a, -.19, .29)); l[0][0] += .08; }
  else { const wide = role === 'mob' ? 1 : .88; l.push([.3 * wide, 0]); for (let i = 1; i < n; i++) { const a = i * 2.4 + .9, r = (.24 + .24 * Math.sqrt(i / n)) * wide; l.push([Math.cos(a) * r, Math.sin(a) * r]); } }
  return forms[id] = l;
}
// Feldzeichen: oben Klassenfarbe, unten Zweitfarbe; bei Fusionen je eine Hälfte pro Klasse. Kräftiger als die Kleidung, weil sie aus der Ferne trennen müssen.
// Alchemist (Glut) und Imker (Honig mit Schwarz) tragen fast dieselbe Kleidung und bekommen deshalb eigene Farben
const FLAG = {}; for (const c of G.CLASS_KEYS) { const k = new THREE.Color(G.CLASSES[c].color); FLAG[c] = [k.clone().multiplyScalar(1.35).getHex(), k.clone().multiplyScalar(.8).getHex()]; }
Object.assign(FLAG, { alch: [0xc4552a, P.leatherDark], imker: [0xe0b040, P.black], glocke: [P.linen, P.bronze], assa: [0x6d5a86, P.black], toten: [P.bone, 0x4a5a50] });
const JIT = { line: .025, order: .035, loose: .055, arc: .04, mob: .08, scatter: .08 };
const ROLE = { ranged: 'loose', leap: 'scatter', support: 'arc', melee: 'line' };

G.createCrowd = function ({ scene }) {
  const root = new THREE.Group(); root.name = 'crowd'; scene.add(root);
  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const batches = new Map(), squads = new Map(), fallen = [], d = new THREE.Object3D(); d.rotation.order = 'YXZ';
  let dt = 0, frame = 0, shadows = true, men = 0, sinking = false;

  // ----- Zeichenpakete -----
  function grow(b, max) {
    const t = b.t, g = new THREE.BufferGeometry(); g.setAttribute('position', t.pos); g.setAttribute('normal', t.nor); g.setAttribute('color', t.col); g.setAttribute('aBone', t.bone);
    const I = (k, n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * n), n).setUsage(THREE.DynamicDrawUsage); if (b.m) a.array.set((k ? b.m.geometry.attributes[k] : b.m.instanceColor).array); if (k) g.setAttribute(k, a); return a; };
    const pose = I('aPose', 4), mix = I('aMix', 2), m = new THREE.InstancedMesh(g, t.mat, max), color = I('', 3); if (b.m) m.instanceMatrix.array.set(b.m.instanceMatrix.array); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor = color;
    m.customDepthMaterial = t.depth; m.frustumCulled = false; m.receiveShadow = true; if (b.m) { root.remove(b.m); b.m.geometry.dispose(); b.m.dispose(); } root.add(m); b.m = m; b.max = max; b.pose = pose; b.mix = mix;
  }
  function put(t, matrix, r, g, bl, a, b, f, c, w, ghost) {
    let q = batches.get(t); if (!q) { q = { t, n: 0, max: 0, m: null }; grow(q, 16); batches.set(t, q); } if (q.n >= q.max) grow(q, q.max * 2);
    const i = q.n++; matrix.toArray(q.m.instanceMatrix.array, i * 16); let k = i * 3; const C = q.m.instanceColor.array; C[k] = r; C[k + 1] = g; C[k + 2] = bl; k = i * 4; const A = q.pose.array; A[k] = a; A[k + 1] = b; A[k + 2] = f; A[k + 3] = c; q.mix.array[i * 2] = w; q.mix.array[i * 2 + 1] = ghost;
  }
  const still = (color, geo, max, opacity) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1, side: THREE.DoubleSide, polygonOffset: opacity < 1, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }), max); m.frustumCulled = false; m.count = 0; m.castShadow = opacity === 1; root.add(m); return m; };
  const blob = still(0x000000, new THREE.CircleGeometry(.17, 10).rotateX(-PI / 2), 900, .34), pole = still(P.woodDark, new THREE.BoxGeometry(.034, 1.15, .034).translate(0, 1.27, -.13), 64, 1), clothA = still(0xffffff, new THREE.BoxGeometry(.024, .23, .46).translate(0, 1.71, -.37), 64, 1), clothB = still(0xffffff, new THREE.BoxGeometry(.024, .23, .46).translate(0, 1.48, -.37), 64, 1);
  const stills = [blob, pole, clothA, clothB], cc = new THREE.Color(); for (const m of [clothA, clothB]) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(192), 3);
  const flat = (x, y, z, s) => { if (blob.count >= 900) return; d.position.set(x, y + .035, z); d.rotation.set(Math.atan((G.height(x, z + .15) - G.height(x, z - .15)) / .3) * -1, 0, Math.atan((G.height(x + .15, z) - G.height(x - .15, z)) / .3)); d.scale.setScalar(s); d.updateMatrix(); blob.setMatrixAt(blob.count++, d.matrix); };
  const flag = (e, sway) => { const i = pole.count; if (i >= 64) return; const [a, b] = G.parts(e.key); pole.setMatrixAt(i, d.matrix); d.rotation.y += sway; d.updateMatrix(); clothA.setMatrixAt(i, d.matrix); clothB.setMatrixAt(i, d.matrix); clothA.setColorAt(i, cc.set(FLAG[a][0])); clothB.setColorAt(i, cc.set(b ? FLAG[b][0] : FLAG[a][1])); pole.count = clothA.count = clothB.count = i + 1; };

  // ----- Männer -----
  const tintC = new THREE.Color(), WHITE = new THREE.Color(1, 1, 1);
  const tintOf = v => v === undefined || v === null || v === false ? WHITE : v.isColor ? v : Array.isArray(v) ? tintC.setRGB(v[0], v[1], v[2]) : tintC.set(v);
  const newMan = (i, x, z, face) => { const l = rnd(.84, 1.08); return { i, x, z, y: 0, yaw: face, v: 0, ph: Math.random(), idle: Math.random() * 6, atk: 0, wait: -1, lie: 0, back: Math.random() < .5 ? 1 : -1, roll: rnd(-.5, .5), size: rnd(.94, 1.06), dy: rnd(-.16, .16), jf: rnd(-1, 1), js: rnd(-1, 1), pace: rnd(.85, 1.2), r: l * rnd(.97, 1.04), g: l, b: l * rnd(.94, 1.03), pop: 0, clip: 0, last: 0, fade: 0, flash: 0, sink: 0, flag: false, t: null, tr: 1, tg: 1, tb: 1 }; };
  function drawMan(m, t, scale, tint, ghost, e) {
    let a, b, f; const lying = m.lie > .3;
    if (lying) { a = b = LIE; f = 0; } else if (m.atk > 0) { const q = (1 - m.atk) * (NH - 1), i = Math.min(NH - 2, q | 0); a = HIT + i; b = a + 1; f = q - i; }
    else if (m.v > .3) { const q = m.ph * NW, i = (q | 0) % NW; a = WALK + i; b = WALK + (i + 1) % NW; f = q - (q | 0); }
    else { const q = calm ? 0 : Math.abs(m.idle % 6 - 3), i = Math.min(NI - 2, q | 0); a = IDLE + i; b = a + 1; f = clamp(q - i, 0, 1); }
    const clip = lying ? 3 : m.atk > 0 ? 2 : m.v > .3 ? 1 : 0; if (clip !== m.clip) { m.clip = clip; m.from = m.last; m.fade = 1; } m.last = f > .5 ? b : a; if (m.fade > 0) m.fade = Math.max(0, m.fade - dt * 7);
    const s = scale * m.size * (.55 + .45 * m.pop), l = m.lie * m.lie, fl = m.flash > 0 ? 1.7 : 1, dim = 1 - l * .22;
    if (e && !m.lie && !(e.hp <= 0)) { m.tr = tint.r; m.tg = tint.g; m.tb = tint.b; }
    d.position.set(m.x, m.y + l * .07 * s / MAN - m.sink, m.z); d.scale.setScalar(s); if (t.beast) d.rotation.set(0, m.yaw, l * m.back * 1.45); else d.rotation.set(-l * m.back * PI / 2 * .97, m.yaw + l * m.roll, 0);
    if (e && e.stun > 0 && !calm && !lying) d.rotation.z += Math.sin(m.idle * 7) * .12; d.updateMatrix();
    put(t, d.matrix, m.r * m.tr * fl * dim, m.g * m.tg * fl * dim, m.b * m.tb * fl * dim, a, b, f, m.from || 0, m.fade, ghost ? 1 : 0); men++;
    if (m.flag && !lying && e) flag(e, calm ? 0 : Math.sin(m.idle * 2.1) * .22 + m.v * .1); if (!shadows && !ghost && !lying) flat(m.x, G.height(m.x, m.z), m.z, s / MAN * 1.05);
  }
  const drop = (m, scale) => { m.scale = scale; m.atk = 0; m.fly = m.lie; fallen.push(m); if (fallen.length > MAXFALLEN) fallen.shift(); };
  const tplOf = (S, m, lvl) => S.type === 'ally' ? pick.ally(S.e.kind) : S.type === 'enemy' ? pick.foe(S.e.key, m.i) : m.i === 0 ? pick.captain(S.e.key, lvl) : pick.man(S.parts[m.i % S.parts.length]);
  const scaleOf = (S, m) => (m.i === 0 && S.type !== 'ally' ? CAPTAIN * (S.type === 'enemy' ? .95 : 1) : MAN) * (S.type === 'enemy' ? Math.min(1.15, S.e.scale || 1) : 1);

  // ----- Vorlagen vorab bauen: je Bild etwa 4 ms, damit beim ersten Auftritt nichts stockt -----
  const todo = []; let primed = false;
  function warm(keys) {
    todo.length = 0; const add = (f, ...a) => todo.push([f, ...a]);
    if (keys) for (const k of keys) { if (G.def(k)) { G.parts(k).forEach(c => add(pick.man, c)); add(pick.captain, k, 1); } else if (FOE[k]) { add(pick.foe, k, 0); if (k === 'pluen') add(pick.foe, k, 1); } else if (ALLY[k]) add(pick.ally, k); }
    else { G.CLASS_KEYS.forEach(c => add(pick.man, c)); G.CLASS_KEYS.forEach(c => add(pick.captain, c, 1)); for (const k in FOE) add(pick.foe, k, 0); add(pick.foe, 'pluen', 1); for (const k in ALLY) add(pick.ally, k); for (const l of [2, 3]) G.CLASS_KEYS.forEach(c => add(pick.captain, c, l)); for (const k in G.FUSIONS) add(pick.captain, k, 1); }
  }
  function warmStep() {
    const t0 = performance.now();
    do {
      const j = todo.shift(), t = j[0](j[1], j[2]);
      if (!primed) { primed = true; d.position.set(11, -5, 4); d.rotation.set(0, 0, 0); d.scale.setScalar(.001); d.updateMatrix(); put(t, d.matrix, 1, 1, 1, 0, 0, 0, 0, 0, 0); } // ein unsichtbarer Mann, damit der Shader gleich übersetzt wird
    } while (todo.length && performance.now() - t0 < 4);
  }

  function squad(e, o) {
    const n = G.squadSize(e), x = o.x, z = o.z, lvl = clamp(o.lvl || e.lvl || 1, 1, 3); let S = squads.get(e);
    if (S && S.key !== e.key) { squads.delete(e); S = null; }
    if (!S) { const type = typeOf(e), kind = type === 'unit' && (G.def(e.key) || {}).kind; S = { e, key: e.key, type, parts: type === 'unit' ? G.parts(e.key) : null, role: type === 'enemy' ? (e.key === 'schild' ? 'order' : e.key === 'schuetz' ? 'loose' : 'mob') : type === 'ally' ? 'mob' : ROLE[kind] || 'line', melee: type === 'enemy' ? e.key !== 'schuetz' : type === 'ally' || kind === 'melee' || kind === 'leap' || kind === 'support', men: [], face: o.face, seen: 0, was: 0, hot: 0, hp: e.hp, first: true, x, z, moved: 0 }; squads.set(e, S); }
    S.seen = frame; const form0 = form(S.role, n), M = S.men, down = e.down > 0, tint = tintOf(o.tint);
    S.face += turn(o.face - S.face) * (S.first ? 1 : Math.min(1, dt * 3)); const fx = Math.sin(S.face), fz = Math.cos(S.face), hop = Math.max(0, (o.y ?? 0) - G.height(x, z)), jump = Math.hypot(x - S.x, z - S.z); S.x = x; S.z = z;
    // Stärke nach Lebenspunkten: Verluste fallen, Geheilte rücken von hinten nach
    const full = !(e.maxHp > 0) || e.hp === undefined, want = o.ghost || full ? n : o.dead && !down ? 0 : down ? M.length : clamp(Math.ceil(e.hp / e.maxHp * n - 1e-6), 0, n);
    while (M.length > want) { let k = M.length - 1; if (want > 0 && M.length > 1) { k = 1 + Math.random() * (M.length - 1) | 0; if (M[k].flag && M.length > 2) k = k > 1 ? k - 1 : k + 1; } const m = M[k], last = M.pop(); if (last !== m) M[k] = last; if (!m.t) m.t = tplOf(S, m, lvl); drop(m, scaleOf(S, m)); }
    while (M.length < want) {
      const used = M.map(m => m.i); let i = 0; while (used.includes(i)) i++; const s = form0[M.length] || [0, 0], b = S.first ? 0 : .55, m = newMan(i, x + fx * (s[0] - b) - fz * -s[1], z + fz * (s[0] - b) - fx * s[1], S.face);
      m.flag = S.type === 'unit' && i === n - 1 && !M.some(q => q.flag); if (S.first && (S.type === 'enemy' || o.ghost)) m.pop = 1; if (i === 0) M.unshift(m); else M.push(m);
    }
    // Hieb oder Salve: jeder Mann etwas versetzt
    const atk = o.attack || 0; if (atk > S.was + .05) { S.hot = 1.4; M.forEach((m, k) => { if (!S.melee || k < Math.ceil(n / 2) || Math.random() < .55) m.wait = k === 0 ? 0 : Math.random() * .2; }); } S.was = atk; S.hot = Math.max(0, S.hot - dt);
    if (e.hp < S.hp - (e.maxHp || 1) * .012 && M.length) { M[Math.random() * M.length | 0].flash = .1; M[0].flash = Math.max(M[0].flash, .05); } S.hp = e.hp;
    const close = S.melee && S.hot > 0 ? Math.min(1, S.hot * 2) : 0, jit = JIT[S.role]; let gap = .3; if (close && e.tgt && e.tgt.x !== undefined) gap = clamp(Math.hypot(e.tgt.x - x, e.tgt.z - z) * .5 - .12, .1, .5);
    const hurry = jump > .5 ? 1 : 0; if (hurry) S.rush = .5; S.rush = Math.max(0, (S.rush || 0) - dt);
    for (let k = 0; k < M.length; k++) {
      const m = M[k], s = form0[k] || form0[0], push = close * (s[0] > 0 ? gap : gap * .55), f = s[0] + m.jf * jit + push, q = s[1] + m.js * jit, tx = x + fx * f + fz * q, tz = z + fz * f - fx * q;
      if (o.ghost || S.first) { m.x = tx; m.z = tz; m.yaw = o.face + m.dy; }
      else if (!down) {
        const ax = tx - m.x, az = tz - m.z, a = Math.hypot(ax, az), step = Math.min(a, a * (1 - Math.exp(-dt * (S.rush > 0 ? 13 : 6.5) * m.pace))); if (a > 1e-4) { m.x += ax / a * step; m.z += az / a * step; }
        const v = dt > 1e-4 ? step / dt : 0; m.v += (v - m.v) * Math.min(1, dt * 9); const look = v > .45 && !close ? S.type === 'enemy' || a > .5 ? Math.atan2(ax, az) : o.face : o.face; m.yaw += turn(look + m.dy * (m.v > .3 ? .4 : 1) - m.yaw) * Math.min(1, dt * 9);
      }
      m.y = G.height(m.x, m.z) + hop; m.pop = Math.min(1, m.pop + dt * 4); m.idle += dt * m.pace; m.ph = (m.ph + dt * (.55 + Math.min(1.5, m.v) * .75) * m.pace) % 1; m.flash = Math.max(0, m.flash - dt);
      if (m.wait >= 0 && (m.wait -= dt) < 0) { m.wait = -1; m.atk = 1; } else if (m.atk > 0) m.atk = Math.max(0, m.atk - dt * 2.7);
      m.lie = clamp(m.lie + (down ? dt * 3.6 : -dt * 2.6), 0, 1); m.t = tplOf(S, m, lvl); drawMan(m, m.t, scaleOf(S, m), tint, o.ghost, e);
    }
    S.first = false;
  }

  const begin = t => { dt = clamp(t || 0, 0, .25); frame++; men = 0; for (const b of batches.values()) b.n = 0; for (const m of stills) m.count = 0; if (todo.length) warmStep(); };
  function end() {
    // Trupps, die nicht mehr gezeichnet werden: Getötete fallen, alles andere (verkauft, Burg erreicht) verschwindet
    for (const [e, S] of squads) if (S.seen !== frame) { squads.delete(e); if (e.hp <= 0 && !e.gone) for (const m of S.men) if (m.t) drop(m, scaleOf(S, m)); }
    for (let i = fallen.length - 1; i >= 0; i--) { const m = fallen[i]; m.fly = Math.min(1, m.fly + dt * 3); m.lie = m.fly; m.v = 0; m.y = G.height(m.x, m.z); if (m.gone) { m.sink += dt * .35; if (m.sink > .5) { fallen.splice(i, 1); continue; } } drawMan(m, m.t, m.scale, WHITE, false, null); }
    for (const b of batches.values()) { const m = b.m; m.count = b.n; m.visible = b.n > 0; m.castShadow = shadows; if (!b.n) continue; for (const a of [m.instanceMatrix, m.instanceColor, b.pose, b.mix]) { a.updateRange.count = b.n * a.itemSize; a.needsUpdate = true; } }
    for (const m of stills) { m.visible = m.count > 0; if (!m.count) continue; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
  return {
    group: root, begin, squad, end, warm, get warming() { return todo.length; }, isSquad: e => G.squadSize(e) > 1,
    height: e => MAN * (e.key === 'wolf' ? .9 : 1.12) * (G.ENEMIES[e.key] ? Math.min(1.15, e.scale || 1) : 1.1),
    clearFallen() { for (const m of fallen) m.gone = true; },
    clear() { squads.clear(); fallen.length = 0; begin(0); end(); },
    get shadows() { return shadows; }, set shadows(v) { shadows = !!v; },
    get stats() { let tris = 0, n = 0; for (const b of batches.values()) if (b.n) { n++; tris += b.t.tris * b.n; } return { squads: squads.size, men, fallen: fallen.length, batches: n, tris }; },
    temps,
  };
};
}
