// Trupps: zeichnet eine Einheit der Logik als Gruppe von Männern. Vertrag siehe SCHNITTSTELLE.md, "Trupps statt Einzelfiguren".
// CR = G.createCrowd({ scene })
//   begin(dt) · squad(entity, {x,y,z,face,walk,t,attack,lvl,ghost,dead,tint}) · end() · clear() · isSquad(entity) · height(entity)
//   zusätzlich: warm(keys?) Vorlagen über mehrere Bilder verteilt vorab bauen (ohne Angabe alles Übliche) · clearFallen() Gefallene versinken lassen (Wellenende) · shadows = true|false (false: nur Bodenflecken) · stats
// Verfahren: Je Vorlage EIN InstancedMesh über alle Gelenke. Die Haltungen (Stehen, Gehen, Angriff, Liegen) sind je Vorlage einmal
// in eine kleine Textur gerechnet, der Vertexshader blendet zwischen zwei Phasen. Pro Mann bleibt auf der CPU nur Ort, Drehung und Phase.
G.M = G.M || {};
{
const K = G.K, P = K.PAL, PI = Math.PI, TAU = PI * 2;
// Größe der Männer: man = einfacher Mann, Hauptmann und Fahnenträger stehen im festen Verhältnis dazu. 1 wäre die alte Größe.
// Truppweite, Balkenhöhe und Abstände hängen daran; zur Laufzeit änderbar.
G.CFG_VIEW = Object.assign({ man: .55, captain: .68 / .55, flag: .92 }, G.CFG_VIEW);
const CV = G.CFG_VIEW, MAN = .76, CAPTAIN = .95; // Grundmaße; Einzelfiguren stehen in view.js bei 1.38
const MAXFALLEN = 500, SPAN = 1.6;    // Breite eines Trupps in Feldern; der Zwischenraum zum Nachbarn ist größer als der Abstand der Glieder
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a, b) => a + Math.random() * (b - a);
const turn = d => { d %= TAU; return d > PI ? d - TAU : d < -PI ? d + TAU : d; };

// ---------- Truppstärke ----------
const FOE = { pluen: 24, schild: 22, wieder: 23, schuetz: 20, wolf: 20 }, ALLY = { skel: 7, shadow: 6, pavese: 5 };
const typeOf = e => e.kind && !e.key ? 'ally' : G.ENEMIES[e.key] ? 'enemy' : 'unit';
const kindOf = k => (G.def(k) || {}).kind;
G.squadSize = e => { const t = typeOf(e); if (t !== 'unit') return (t === 'ally' ? ALLY[e.kind] : FOE[e.key]) || 1; const l = clamp(e.lvl || 1, 1, 3) - 1, p = G.parts(e.key); return Math.max(p.length > 1 ? 6 : 1, Math.round(p.reduce((a, c) => a + (MEN[c] || MEN.wache)[l], 0) / p.length)); };
const MEN = { wache: [20, 22, 25], speer: [20, 22, 25], bogen: [18, 20, 22], assa: [10, 12, 14], toten: [10, 12, 14], alch: [8, 10, 12], imker: [8, 10, 12], glocke: [5, 6, 7] }; // je Stufe; Fusionen nehmen die Mitte

// ---------- Einfache Männer: gleiche Körper und Farben wie die Hauptleute, aber schlichte Ausrüstung ----------
const UP = new THREE.Vector3(0, 1, 0), A = K.add;
const rod = (g, c, a, b, w) => { const p = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(p), m = A(g, 'box', c, [0, 0, 0], [w, d.length(), w]); m.position.copy(p.addScaledVector(d, .5)); m.quaternion.setFromUnitVectors(UP, d.normalize()); };
// Teil in Körperrichtung bauen und in die Hand legen (Armhaltung herausrechnen)
const hold = (hand, rest, r, build) => {
  const g = new THREE.Group(); g.quaternion.setFromEuler(new THREE.Euler(...rest)).invert().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...r))); build(g); g.updateMatrix();
  for (const m of [...g.children]) { m.updateMatrix(); new THREE.Matrix4().multiplyMatrices(g.matrix, m.matrix).decompose(m.position, m.quaternion, m.scale); hand.add(m); }
};
// Ausrüstung der einfachen Männer in natürlichen Maßen; überzeichnet ist nur der Hauptmann
const hat = {
  kettle: h => { A(h, 'dome', P.ironDark, [0, .1, 0], [.17, .17, .18]); A(h, 'taper', P.ironDark, [0, .1, 0], [.25, .035, .27]); },
  hood: (h, c) => { A(h, 'rock', c, [0, .09, -.025], [.2, .24, .21]); },
  cap: (h, c) => { A(h, 'dome', c, [0, .1, -.01], [.17, .13, .18]); },
  veil: h => { A(h, 'cyl', P.wicker, [0, .06, .01], [.17, .18, .17]); A(h, 'taper', P.straw, [0, .16, 0], [.27, .04, .27]); },
  straw: h => { A(h, 'taper', P.straw, [0, .13, 0], [.27, .04, .27]); A(h, 'dome', P.straw, [0, .14, 0], [.15, .11, .15]); },
  broad: h => { A(h, 'taper', P.black, [0, .13, 0], [.28, .035, .28]); A(h, 'cyl', P.black, [0, .18, 0], [.14, .1, .14]); },
};
const arms = {
  spear: g => { rod(g, P.woodDark, [0, -.4, 0], [0, 1.12, 0], .034); A(g, 'cone', P.iron, [0, 1.22, 0], [.06, .24, .06]); },
  sword: g => { A(g, 'box', P.ironDark, [0, .06, 0], [.12, .03, .04]); A(g, 'box', P.iron, [0, .28, 0], [.05, .44, .024]); },
  shield: (g, c) => { A(g, 'box', c, [0, .02, .03], [.26, .34, .035]); },
  bow: g => { const p = [[0, .46, -.1], [0, 0, .02], [0, -.46, -.1]]; rod(g, P.wood, p[0], p[1], .034); rod(g, P.wood, p[1], p[2], .034); },
  dagger: g => { A(g, 'cone', P.iron, [0, .16, 0], [.05, .28, .03]); },
  flask: g => { A(g, 'rock', P.bronze, [0, .05, .02], [.085, .085, .085]); },
  bell: g => { A(g, 'taper', P.bronze, [0, -.1, 0], [.13, .14, .13]); },
  smoker: g => { A(g, 'cyl', P.bronze, [0, .05, .05], [.09, .14, .09]); },
  shovel: g => { rod(g, P.woodDark, [0, -.4, 0], [0, .55, 0], .034); A(g, 'box', P.ironDark, [0, .64, 0], [.14, .2, .03]); },
  lantern: g => { A(g, 'box', K.glow(P.lantern), [0, -.1, 0], [.08, .11, .08]); A(g, 'cone', P.ironDark, [0, -.02, 0], [.11, .06, .11]); },
  staff: g => { rod(g, P.wood, [0, -.45, 0], [0, .62, 0], .036); },
  fork: g => { rod(g, P.wood, [0, -.4, 0], [0, .72, 0], .034); A(g, 'box', P.ironDark, [0, .74, 0], [.14, .03, .03]); for (const x of [-.06, .06]) A(g, 'box', P.ironDark, [x, .83, 0], [.024, .18, .024]); },
};
// Einfache Grundformen mit wenig Ecken: jedes Modell lässt sich damit als sparsame Fassung für die Menge bauen
const LOW = (() => {
  const T = THREE, l = { box: new T.BoxGeometry(1, 1, 1), ...K.shapes(7), cyl: new T.CylinderGeometry(.5, .5, 1, 7), taper: new T.CylinderGeometry(.34, .5, 1, 7), cone: new T.ConeGeometry(.5, 1, 6), ball: new T.SphereGeometry(.5, 7, 5), rock: new T.SphereGeometry(.5, 6, 4), dome: new T.SphereGeometry(.5, 7, 3, 0, TAU, 0, PI / 2), ring: new T.TorusGeometry(.5, .07, 3, 8) };
  for (const k in l) if (l[k].index) l[k] = l[k].toNonIndexed(); return l;
})();
const thin = o => { const x = []; o.traverse(m => { if (m.isMesh && Math.max(m.scale.x, m.scale.y, m.scale.z) < .085 && !m.material.userData.glow) x.push(m); }); for (const m of x) m.parent.remove(m); return o; }; // Kleinkram flimmert aus der Ferne nur
function lean(build) {
  const geo = { ...K.GEO }, make = K.make; Object.assign(K.GEO, LOW); K.make = (id, b) => { const o = K.bake(thin(b())); o.userData = { rig: K.rig(o), id }; return o; };
  try { return build(); } finally { Object.assign(K.GEO, geo); K.make = make; }
}
const SOLDIER = {
  wache:  { style: 'swing', hat: 'kettle', R: ['sword', [-.55, 0, -.25], [.45, 0, 0]], L: ['shield', [-.9, 0, .35], [0, .35, 0]] },
  bogen:  { style: 'shoot', hat: 'hood', R: [null, [-1.35, 0, .7]], L: ['bow', [-1.42, 0, -.12], [0, 0, -.12]], back: t => { A(t, 'taper', P.leather, [-.06, .2, -.14], [.1, .34, .1], [PI, 0, .35]); } },
  assa:   { style: 'swing', hat: 'hood', dark: .5, hunch: .2, R: ['dagger', [-.95, 0, -.3], [.95, 0, .25]], L: ['dagger', [-.7, 0, .4], [1.2, 0, -.25]] },
  speer:  { style: 'thrust', hat: 'kettle', R: ['spear', [-.75, 0, -.1], [.32, 0, 0]], L: [null, [-.95, 0, -.55]] },
  alch:   { style: 'throw', hat: 'cap', R: ['flask', [-1.35, 0, -.35], [0, 0, 0]], rare: { back: t => A(t, 'box', P.woodDark, [0, .19, -.17], [.22, .28, .11]) } },
  glocke: { style: 'ring', hat: 'hood', skirt: 1, R: ['staff', [-.85, 0, -.16], [.05, 0, 0]], rare: { R: ['bell', [-1.3, 0, -.3], [0, 0, 0]] } },
  imker:  { style: 'throw', hat: 'straw', skirt: 1, R: ['fork', [-.8, 0, -.16], [.1, 0, 0]], rare: { hat: 'veil', R: ['smoker', [-1.1, 0, -.2], [0, 0, 0]] } },
  toten:  { style: 'swing', hat: 'broad', hunch: .1, R: ['shovel', [-.8, 0, -.18], [.22, 0, 0]], rare: { L: ['lantern', [-1, 0, .3], [0, 0, 0]] } },
};
// Kleidung: Wolle, Leinen und Leder in eigenen Tönen; die Klassenfarbe sitzt nur als Akzent auf Wappenrock, Hut und Schild
const WEAR = {
  wache:  { coat: 0x7b776b, acc: 0x55708f, sleeves: 0x8b8776, legs: 0x4a4238 },
  bogen:  { coat: 0x6e5a3e, acc: 0x587a3e, sleeves: 0x9a8c6c, legs: 0x4b4334 },
  assa:   { coat: 0x57505f, acc: 0x7a5f8c, sleeves: 0x6d6570, legs: 0x3c3840 },
  speer:  { coat: 0x9a8a6c, acc: 0xa04a30, sleeves: 0xa89a7c, legs: 0x56432f },
  alch:   { coat: 0x6a3a28, acc: 0x9c4526, sleeves: 0x4c3a2e, legs: 0x3d3028 },
  glocke: { coat: 0x8f8878, acc: 0xc2b594, sleeves: 0x7a7365, legs: 0x4f4a42 },
  imker:  { coat: 0xa39668, acc: 0xb8a35c, sleeves: 0xb5ab8e, legs: 0x6a5a3e },
  toten:  { coat: 0x565a52, acc: 0x7d917e, sleeves: 0x6b6d64, legs: 0x3f3b34 },
};
for (const c in WEAR) for (const k in WEAR[c]) WEAR[c][k] = K.tint(WEAR[c][k], k === 'acc' ? .62 : k === 'legs' ? .34 : .52); // view.js hellt Figuren auf, deshalb hier dunkler
const soldier = (cls, rare) => {
  const d = rare ? { ...SOLDIER[cls], ...SOLDIER[cls].rare } : SOLDIER[cls], w = WEAR[cls], c = w.coat, o = K.human({ coat: c, coat2: w.acc, sleeves: w.sleeves, trousers: w.legs, belt: P.leatherDark, bulk: cls === 'wache' ? 1.16 : 1.06, hunch: d.hunch || 0 }), r = K.rig(o);
  hat[d.hat](r.head, w.acc); if (d.skirt) A(r.torso, 'taper', c, [0, -.17, 0], [.33, .24, .27]); if (d.back) d.back(r.torso);
  const rest = {}; for (const s of ['R', 'L']) { const g = d[s]; if (!g) { rest['arm' + s] = [-.3, 0, s === 'L' ? .15 : -.12]; continue; } rest['arm' + s] = g[1]; if (g[0]) hold(r['hand' + s], g[1], g[2], h => arms[g[0]](h, w.acc)); }
  K.bake(thin(o)); o.userData = { rig: r, rest, style: d.style, animate: G.M.unit(cls, 1).userData.animate, height: 1.1 }; return o;
};

// ---------- Vorlage: ein Netz, Gelenknummer je Ecke, Haltungstextur ----------
const IDLE = 0, NI = 4, WALK = 4, NW = 8, HIT = 12, NH = 8, LIE = 20, ROWS = 21, GAIT = { wolf: TAU / 11 };
const VERT = `attribute vec3 aBone; attribute vec4 aPose; attribute vec2 aMix; uniform sampler2D boneTex; uniform vec2 boneSize; varying vec2 vMan; varying float vRim; varying float vMetal; varying vec3 vObj; varying float vUp;
  mat4 boneRow(float row) { float y = (row + .5) / boneSize.y, x = aBone.x * 3.; vec4 a = texture2D(boneTex, vec2((x + .5) / boneSize.x, y)), b = texture2D(boneTex, vec2((x + 1.5) / boneSize.x, y)), c = texture2D(boneTex, vec2((x + 2.5) / boneSize.x, y));
    return mat4(a.x, b.x, c.x, 0., a.y, b.y, c.y, 0., a.z, b.z, c.z, 0., a.w, b.w, c.w, 1.); }
  mat4 boneNow() { mat4 m = boneRow(aPose.x) * (1. - aPose.z) + boneRow(aPose.y) * aPose.z; return aMix.x > 0. ? m * (1. - aMix.x) + boneRow(aPose.w) * aMix.x : m; }
`;
const patch = (mat, U, depth) => {
  mat.onBeforeCompile = s => {
    s.uniforms.boneTex = U.boneTex; s.uniforms.boneSize = U.boneSize; s.uniforms.uFoe = { value: U.foe };
    s.vertexShader = VERT + s.vertexShader.replace('void main() {', 'void main() { mat4 bone = boneNow(); vMan = vec2(aBone.y, aMix.y); vMetal = aBone.z; vObj = position + aBone.x;');
    if (!depth) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(mat3(bone) * normal);').replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n vec3 rn = normalize(transformedNormal); vRim = smoothstep(.3, .95, 1. - abs(rn.z)) * (.4 + .6 * max(rn.y, 0.));'); // helle Kante, hebt die Männer vom dunklen Grund ab
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = (bone * vec4(position, 1.)).xyz; vUp = transformed.y;');
    s.fragmentShader = 'varying vec2 vMan; varying float vRim; varying float vMetal; varying vec3 vObj; varying float vUp; uniform float uFoe;\n' + s.fragmentShader.replace('#include <fog_fragment>', 'vec3 klar = gl_FragColor.rgb;\n#include <fog_fragment>\n gl_FragColor.rgb = mix(klar, gl_FragColor.rgb, .4);'); // im Dunst bleiben die Männer deutlicher als die Landschaft
    // Geisterfigur beim Ziehen: Raster statt Durchsichtigkeit, braucht keine Sortierung. Glut und Augen bleiben unbeleuchtet.
    if (!depth) s.fragmentShader = s.fragmentShader.replace('void main() {', 'void main() { if (vMan.y > .5 && mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.) < 1.) discard;').replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', 'gl_FragColor = vec4(mix(outgoingLight + diffuseColor.rgb * (uFoe > .5 ? .12 : uFoe > .2 ? .16 : .34) + (diffuseColor.rgb * .8 + (uFoe > .5 ? vec3(.34, .055, .03) : vec3(.42, .39, .31))) * vRim, diffuseColor.rgb * 2.2, vMan.x), diffuseColor.a);'), s.fragmentShader = K.shineFrag(s.fragmentShader).replace('#include <roughnessmap_fragment>', 'diffuseColor.rgb *= mix(vec3(.62, .57, .5), vec3(1.), smoothstep(.0, .42, vUp)); diffuseColor.rgb = max(vec3(0.), mix(vec3(dot(diffuseColor.rgb, vec3(.3, .6, .1))), diffuseColor.rgb, 1.3)) * (uFoe > .5 ? vec3(.86, .56, .5) : vec3(uFoe > .2 ? .74 : 1.));\n#include <roughnessmap_fragment>');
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
    const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrix), p = g.attributes.position.array, n = g.attributes.normal.array, c = g.attributes.color, am = g.attributes.aMetal, mt = m.material.userData.metal || 0, glow = m.material.userData.glow ? 1 : 0, mc = m.material.color, gf = glow ? 1 / 2.2 : 1;
    for (let i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(n[i]); col.push(m.material.vertexColors && c ? c.array[i] : (i % 3 === 0 ? mc.r : i % 3 === 1 ? mc.g : mc.b) * gf); } for (let i = 0; i < p.length / 3; i++) bi.push(b, glow, am ? am.array[i] : mt);
  });
  const W = bones.length * 3, data = new Float32Array(W * ROWS * 4), r = u.rig || {}, key = id.split(':')[1], gait = GAIT[key] || TAU / 9;
  const bake = (row, walk, t, attack, extra) => {
    sc.walk = walk; sc.t = t; sc.attack = attack; sc.style = u.style || 'swing'; if (u.animate) u.animate(o, sc); else K.pose(o, sc); if (r.orbit) r.orbit.rotation.y = walk ? Math.sin(t / gait * TAU) * .5 : t * .6; if (extra) extra(); o.updateMatrixWorld(true);
    bones.forEach((b, i) => { const e = b.matrixWorld.elements; for (let k = 0; k < 3; k++) { const q = (row * W + i * 3 + k) * 4; data[q] = e[k]; data[q + 1] = e[4 + k]; data[q + 2] = e[8 + k]; data[q + 3] = e[12 + k]; } });
  };
  for (let i = 0; i < NI; i++) bake(IDLE + i, 0, i * .45, 0); for (let i = 0; i < NW; i++) bake(WALK + i, 1, i / NW * gait, 0); for (let i = 0; i < NH; i++) bake(HIT + i, 0, 0, 1 - i / (NH - 1));
  bake(LIE, 0, 0, 0, () => { if (!r.legL) return; r.armL.rotation.set(-.25, 0, 1.25); r.armR.rotation.set(-.1, 0, -.95); r.legL.rotation.set(-.12, 0, .22); r.legR.rotation.set(.1, 0, -.12); r.head.rotation.set(0, .7, .15); r.torso.rotation.set(0, .1, .08); }); // schlaff
  const tex = new THREE.DataTexture(data, W, ROWS, THREE.RGBAFormat, THREE.FloatType); tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
  const U = { foe: /^(foe|mob):/.test(id) ? 1 : /^unit:/.test(id) ? .3 : 0, // 1 Gegner, .3 eigener Hauptmann, 0 eigene Mannschaft
    boneTex: { value: tex }, boneSize: { value: new THREE.Vector2(W, ROWS) } }, F = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
  return { id, pos: F(pos, 3), nor: F(nor, 3), col: F(col, 3), bone: F(bi, 3), mat: patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .86, metalness: 0 }), U, false), depth: patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), U, true), beast: !r.legL, tris: pos.length / 9 };
}
const temps = {}; // Vorlagen gelten für alle Spiele; gebaut wird erst bei Bedarf
const pick = {
  captain: (key, lvl) => temps['unit:' + key + ':' + lvl] || (temps['unit:' + key + ':' + lvl] = template('unit:' + key, G.M.unit(key, lvl))),
  man: (cls, rare) => { const id = 'man:' + cls + (rare ? ':r' : ''); return temps[id] || (temps[id] = template(id, lean(() => soldier(cls, rare)))); },
  ally: kind => temps['ally:' + kind] || (temps['ally:' + kind] = template('ally:' + kind, lean(() => G.M.ally(kind)))),
  mob(key, v) { const id = 'mob:' + key + ':' + (key === 'pluen' ? v % 2 : 0); if (!temps[id]) temps[id] = template(id, lean(() => G.M.enemy(key))); return temps[id]; },
  foe(key, v) { // Plünderer haben zwei Ausführungen, die das Modell abwechselnd liefert
    const id = 'foe:' + key + ':' + (key === 'pluen' ? v % 2 : 0); if (!temps[id]) { const o = G.M.enemy(key), n = key === 'pluen' ? 'foe:' + key + ':' + (/2$/.test(o.userData.id) ? 1 : 0) : id; if (!temps[n]) temps[n] = template(n, o); if (!temps[id]) { temps[id] = template(id, G.M.enemy(key)); } } return temps[id];
  },
};

// ---------- Formationen: Plätze [nach vorn, zur Seite], Platz 0 gehört dem Hauptmann ----------
const forms = {};
function form(role, n) {
  const id = role + n; if (forms[id]) return forms[id]; const l = [];
  const row = (k, f, gap, off = 0) => { const s = []; for (let i = 0; i < k; i++) s.push([f, (i - (k - 1) / 2) * gap + off]); return s.sort((a, b) => Math.abs(a[1]) - Math.abs(b[1])); };
  // Platz 0 Hauptmann, Platz 1 Fahne; die hinteren Glieder stehen am Ende der Liste und dünnen zuerst aus
  const ranks = (sizes, f0, pitch, gap, shift = 0) => sizes.forEach((k, i) => l.push(...row(k, f0 - i * pitch, gap, shift * (i % 2 ? .25 : -.25) * gap)));
  const split = (m, per) => { const o = []; while (m > 0) { o.push(Math.min(per, m)); m -= per; } return o; };
  if (role === 'line' || role === 'order') { const per = n > 17 ? 6 : n > 10 ? 5 : 4, c = split(n - 1, per); l.push([.74, 0]); ranks(c, .4, Math.min(.36, 1.08 / Math.max(1, c.length - 1)), SPAN / 5 * (per < 6 ? 1.1 : 1)); }
  else if (role === 'loose') { const q = n > 13 ? 3 : 2, c = []; for (let i = 0, m = n - 1; i < q; i++) { const k = Math.ceil(m / (q - i)); c.push(k); m -= k; } l.push([.74, 0]); ranks(c, .34, .45, Math.min(.36, SPAN / (c[0] - .5)), 1); }
  else if (role === 'karren') { l.push([.66, 0]); for (let i = 1; i < n; i++) { const w = i / n * TAU; l.push([Math.cos(w) * .66, Math.sin(w) * .62]); } } // um den Glockenkarren
  else if (role === 'bund') { l.push([.06, 0]); const m = n - 1, a = m > 8 ? Math.round(m * .36) : 0, b = m - a; for (let i = 0; i < b; i++) { const w = (i + .5) / b * TAU, r = (a ? .72 : .52) + (i % 3 - 1) * .05; l.push([Math.cos(w) * r, Math.sin(w) * r]); } for (let i = 0; i < a; i++) { const w = i / a * TAU + .3; l.push([Math.cos(w) * .38, Math.sin(w) * .38]); } } // lockere Gruppe um den Hauptmann
  else if (role === 'scatter') { l.push([.8, 0]); let m = n - 1, k = 2; while (m > 0) { const c = Math.min(m, k, 6); l.push(...row(c, 1.07 - k * .27, .32)); m -= c; k++; } }
  else if (role === 'wand') { for (let i = 0; i < n; i++) l.push([(i - (n - 1) / 2) * .38, 0]); }
  else { const w = Math.min(.8, .2 * Math.sqrt(n) + .02); for (let i = 0; i < n; i++) { const a = i * 2.39996 + .5, r = w * Math.sqrt((i + .35) / n); l.push([Math.cos(a) * r, Math.sin(a) * r * 1.02]); } let b = 0; l.forEach((p, i) => { if (p[0] - Math.abs(p[1]) * .5 > l[b][0] - Math.abs(l[b][1]) * .5) b = i; }); const p = l[b]; l[b] = l[0]; l[0] = p; }
  return forms[id] = l;
}
// Feldzeichen: oben Klassenfarbe, unten Zweitfarbe; bei Fusionen je eine Hälfte pro Klasse. Kräftiger als die Kleidung, weil sie aus der Ferne trennen müssen.
// Alchemist (Glut) und Imker (Honig mit Schwarz) tragen fast dieselbe Kleidung und bekommen deshalb eigene Farben
const FLAG = {}; for (const c of G.CLASS_KEYS) { const k = new THREE.Color(G.CLASSES[c].color); FLAG[c] = [k.clone().multiplyScalar(1.35).getHex(), k.clone().multiplyScalar(.8).getHex()]; }
Object.assign(FLAG, { alch: [0xc4552a, P.leatherDark], imker: [0xe0b040, P.black], glocke: [P.linen, P.bronze], assa: [0x6d5a86, P.black], toten: [P.bone, 0x4a5a50] });
for (const k in FLAG) FLAG[k] = FLAG[k].map(h => K.lin(h));
const JIT = { line: .022, order: .022, loose: .03, bund: .04, karren: .02, mob: .06, scatter: .035, wand: 0 };
const ROLE = { ranged: 'loose', leap: 'scatter', support: 'bund', melee: 'line' };
const roleOf = (key, n) => key === 'glocke' ? 'karren' : n > 16 || kindOf(key) === 'leap' ? ROLE[kindOf(key)] || 'line' : 'bund';

// Glockenkarren der Glöckner: zweirädrig, Fahrtrichtung +z; die Glocke hängt drehbar bei BELL_Y
const BELL_Y = .92; let cartGeo = null;
const bellCart = () => cartGeo || (cartGeo = (() => {
  const a = K.node(null, 'root'), b = K.node(null, 'root'), wd = P.woodDark, w = P.wood;
  A(a, 'box', w, [0, .3, 0], [.5, .06, .78]); for (const x of [-.24, .24]) { A(a, 'box', wd, [x, .36, 0], [.04, .08, .8]); A(a, 'box', wd, [x * .8, .3, .68], [.045, .045, .7], [-.12, 0, 0]); }
  for (const x of [-.32, .32]) { A(a, 'cyl', wd, [x, .26, -.04], [.52, .05, .52], [0, 0, PI / 2]); A(a, 'cyl', w, [x * 1.06, .26, -.04], [.4, .04, .4], [0, 0, PI / 2]); A(a, 'cyl', P.ironDark, [x * 1.12, .26, -.04], [.12, .06, .12], [0, 0, PI / 2]); }
  for (const x of [-.26, .26]) for (const z of [-1, 1]) rod(a, wd, [x, .32, z * .26], [x, .98, 0], .05);
  rod(a, wd, [-.34, .98, 0], [.34, .98, 0], .07);
  A(b, 'box', P.ironDark, [0, -.04, 0], [.07, .1, .07]); A(b, 'dome', P.bronze, [0, -.17, 0], [.28, .18, .28]); A(b, 'taper', P.bronze, [0, -.27, 0], [.4, .24, .4]); A(b, 'cyl', K.tint(P.bronze, .3), [0, -.39, 0], [.44, .05, .44]); A(b, 'ball', P.ironDark, [0, -.44, 0], [.09, .11, .09]);
  const g = o => { K.bake(o); return o.children[0].geometry; }; return { karren: g(a), glocke: g(b) };
})());

const spot = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.35, 'rgba(0,0,0,.7)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); };

G.createCrowd = function ({ scene }) {
  const root = new THREE.Group(); root.name = 'crowd'; scene.add(root);
  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const batches = new Map(), squads = new Map(), fallen = [], d = new THREE.Object3D(); d.rotation.order = 'YXZ';
  let density = 1, dt = 0, frame = 0, shadows = true, men = 0, sinking = false;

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
  const still = (color, geo, max, opacity) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: K.lin(color), roughness: .85, metalness: 0, transparent: opacity < 1, opacity, depthWrite: opacity === 1, side: THREE.DoubleSide, polygonOffset: opacity < 1, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }), max); m.frustumCulled = false; m.count = 0; m.castShadow = opacity === 1; root.add(m); return m; };
  const blob = still(0x000000, new THREE.PlaneGeometry(.62, .62).rotateX(-PI / 2), 1400, .5), pole = still(P.woodDark, new THREE.BoxGeometry(.034, 1.15, .034).translate(0, 1.27, -.13), 64, 1), clothA = still(0xffffff, new THREE.BoxGeometry(.024, .27, .62).translate(0, 1.71, -.45), 64, 1), clothB = still(0xffffff, new THREE.BoxGeometry(.024, .27, .62).translate(0, 1.44, -.45), 64, 1);
  const [cart, bell] = ['karren', 'glocke'].map(k => { const m = new THREE.InstancedMesh(bellCart()[k], K.bodyMat, 24); m.frustumCulled = false; m.count = 0; m.castShadow = m.receiveShadow = true; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(72).fill(k === 'glocke' ? 1.7 : 1.3), 3); root.add(m); return m; }); // so aufgehellt wie die Figuren
  const stills = [blob, pole, clothA, clothB, cart, bell], cc = new THREE.Color(); for (const m of [clothA, clothB]) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(192), 3);
  blob.material = new THREE.MeshBasicMaterial({ color: 0x000000, map: spot(), transparent: true, opacity: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }); blob.layers.set(1); blob.renderOrder = -1;
  const flat = (m, s) => { if (blob.count >= 1400) return; const x = m.x, z = m.z; if (Math.abs(x - m.bx) + Math.abs(z - m.bz) > .05) { m.bx = x; m.bz = z; m.rx = Math.atan((G.height(x, z + .15) - G.height(x, z - .15)) / .3) * -1; m.rz = Math.atan((G.height(x + .15, z) - G.height(x - .15, z)) / .3); } d.position.set(x, m.hy + .03, z); d.rotation.set(m.rx, 0, m.rz); d.scale.setScalar(s); d.updateMatrix(); blob.setMatrixAt(blob.count++, d.matrix); };
  const flag = (e, sway) => { const i = pole.count; if (i >= 64) return; const [a, b] = G.parts(e.key); d.scale.setScalar(CV.flag); d.updateMatrix(); pole.setMatrixAt(i, d.matrix); d.rotation.y += sway; d.updateMatrix(); clothA.setMatrixAt(i, d.matrix); clothB.setMatrixAt(i, d.matrix); clothA.setColorAt(i, cc.copy(FLAG[a][0])); clothB.setColorAt(i, cc.copy(b ? FLAG[b][0] : FLAG[a][1])); pole.count = clothA.count = clothB.count = i + 1; };

  const hang = new THREE.Matrix4(), bigBell = new THREE.Vector3(1.25, 1.25, 1.25);
  // ----- Männer -----
  const tintC = new THREE.Color(), WHITE = new THREE.Color(1, 1, 1);
  const tintOf = v => v === undefined || v === null || v === false ? WHITE : v.isColor ? v : Array.isArray(v) ? tintC.setRGB(v[0], v[1], v[2]) : tintC.set(v);
  const newMan = (i, x, z, face) => { const l = rnd(.84, 1.08); return { i, x, z, y: 0, yaw: face, hx: 1e9, hz: 0, hy: 0, bx: 1e9, bz: 0, rx: 0, rz: 0, v: 0, ph: Math.random(), idle: Math.random() * 6, atk: 0, wait: -1, lie: 0, back: Math.random() < .5 ? 1 : -1, roll: rnd(-.5, .5), size: rnd(.94, 1.06), dy: rnd(-.16, .16), jf: rnd(-1, 1), js: rnd(-1, 1), pace: rnd(.85, 1.2), r: l * rnd(.97, 1.04), g: l, b: l * rnd(.94, 1.03), pop: 0, clip: 0, last: 0, fade: 0, flash: 0, sink: 0, flag: false, t: null, tr: 1, tg: 1, tb: 1 }; };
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
    if (m.flag && !lying && e) flag(e, calm ? 0 : Math.sin(m.idle * 2.1) * .22 + m.v * .1); if (!ghost && !m.sink) flat(m, s / MAN * (lying ? 1.6 : 1.45));
  }
  const drop = (m, scale) => { m.scale = scale; m.atk = 0; m.fly = m.lie; fallen.push(m); if (fallen.length > MAXFALLEN) fallen.shift(); };
  const tplOf = (S, m, lvl) => S.type === 'ally' ? pick.ally(S.e.kind) : S.type === 'enemy' ? (m.i === 0 ? pick.foe(S.e.key, 0) : pick.mob(S.e.key, m.i)) : m.i === 0 ? pick.captain(S.e.key, lvl) : pick.man(S.parts[m.i % S.parts.length], S.role !== 'bund' && (m.i === 4 || m.i === 7));
  const scaleOf = (S, m) => S.key2 === 'pavese' ? .62 : CV.man * (m.i === 0 && S.type !== 'ally' ? CAPTAIN * CV.captain * (S.type === 'enemy' ? .95 : S.role === 'bund' ? 1.12 : 1) : m.flag ? MAN * CV.captain : MAN) * (S.type === 'enemy' ? Math.min(1.15, S.e.scale || 1) : 1);

  // ----- Vorlagen vorab bauen: je Bild etwa 4 ms, damit beim ersten Auftritt nichts stockt -----
  const todo = []; let primed = false;
  function warm(keys) {
    todo.length = 0; const add = (f, ...a) => todo.push([f, ...a]);
    if (keys) for (const k of keys) { if (G.def(k)) { G.parts(k).forEach(c => add(pick.man, c)); add(pick.captain, k, 1); } else if (FOE[k]) { add(pick.foe, k, 0); add(pick.mob, k, 0); if (k === 'pluen') add(pick.mob, k, 1); } else if (ALLY[k]) add(pick.ally, k); }
    else { G.CLASS_KEYS.forEach(c => add(pick.man, c)); G.CLASS_KEYS.forEach(c => add(pick.captain, c, 1)); for (const k in FOE) { add(pick.foe, k, 0); add(pick.mob, k, 0); } add(pick.mob, 'pluen', 1); G.CLASS_KEYS.forEach(c => add(pick.man, c, true)); for (const k in ALLY) add(pick.ally, k); for (const l of [2, 3]) G.CLASS_KEYS.forEach(c => add(pick.captain, c, l)); for (const k in G.FUSIONS) add(pick.captain, k, 1); }
  }
  function warmStep() {
    const t0 = performance.now();
    do {
      const j = todo.shift(), t = j[0](j[1], j[2]);
      if (!primed) { primed = true; d.position.set(G.CFG.W / 2, -5, G.CFG.H / 2); d.rotation.set(0, 0, 0); d.scale.setScalar(.001); d.updateMatrix(); put(t, d.matrix, 1, 1, 1, 0, 0, 0, 0, 0, 0); } // ein unsichtbarer Mann, damit der Shader gleich übersetzt wird
    } while (todo.length && performance.now() - t0 < 4);
  }

  const countOf = e => { const n = G.squadSize(e); return n < 9 ? n : Math.max(6, Math.round(n * density)); }; // Dichte: weniger Männer, Verluste bleiben anteilig
  function squad(e, o) {
    const n = countOf(e), x = o.x, z = o.z, lvl = clamp(o.lvl || e.lvl || 1, 1, 3); let S = squads.get(e);
    if (S && S.key !== e.key) { squads.delete(e); S = null; }
    if (!S) { const type = typeOf(e), kind = type === 'unit' && (G.def(e.key) || {}).kind; S = { e, key: e.key, key2: e.kind, fa: 0, type, parts: type === 'unit' ? G.parts(e.key) : null, role: type === 'enemy' ? (e.key === 'schild' ? 'order' : e.key === 'schuetz' ? 'loose' : 'mob') : type === 'ally' ? (e.kind === 'pavese' ? 'wand' : 'mob') : roleOf(e.key, G.squadSize(e)), melee: type === 'enemy' ? e.key !== 'schuetz' : type === 'ally' || kind === 'melee' || kind === 'leap' || kind === 'support', men: [], face: o.face, seen: 0, was: 0, hot: 0, hp: e.hp, first: true, x, z, moved: 0 }; squads.set(e, S); }
    if (S.type === 'unit' && S.lvl !== lvl) { S.lvl = lvl; S.role = roleOf(e.key, G.squadSize(e)); }
    S.seen = frame; const form0 = form(S.role, n), M = S.men, down = e.down > 0, tint = tintOf(o.tint);
    // Eigene Trupps halten ihre Front und schwenken höchstens etwas ein; nur die Männer drehen sich ganz zum Gegner
    const axis = S.type === 'unit' ? -PI / 2 + clamp(turn(o.face + PI / 2), -.4, .4) : o.face; S.face += turn(axis - S.face) * (S.first ? 1 : Math.min(1, dt * 2.4)); const fx = Math.sin(S.face), fz = Math.cos(S.face), hop = Math.max(0, (o.y ?? 0) - G.height(x, z)), jump = Math.hypot(x - S.x, z - S.z); S.x = x; S.z = z;
    // Stärke nach Lebenspunkten: Verluste fallen, Geheilte rücken von hinten nach
    const full = !(e.maxHp > 0) || e.hp === undefined, want = o.ghost || full ? n : o.dead && !down ? 0 : down ? M.length : clamp(Math.ceil(e.hp / e.maxHp * n - 1e-6), 0, n);
    while (M.length > want) { let k = M.length - 1; if (want > 0 && M.length > 1) { k = 1 + Math.random() * (M.length - 1) | 0; if (M[k].flag && M.length > 2) k = k > 1 ? k - 1 : k + 1; } const m = M[k], last = M.pop(); if (last !== m) M[k] = last; if (!m.t) m.t = tplOf(S, m, lvl); drop(m, scaleOf(S, m)); }
    while (M.length < want) {
      const used = M.map(m => m.i); let i = 0; while (used.includes(i)) i++; const s = form0[M.length] || [0, 0], b = S.first ? 0 : .55, m = newMan(i, x + fx * (s[0] - b) - fz * -s[1], z + fz * (s[0] - b) - fx * s[1], S.face);
      m.flag = S.type === 'unit' && i === 1 && !M.some(q => q.flag); if (S.first && (S.type === 'enemy' || o.ghost)) m.pop = 1; if (i === 0) M.unshift(m); else M.push(m);
    }
    // Hieb oder Salve: jeder Mann etwas versetzt
    const atk = o.attack || 0; if (atk > S.was + .05) { S.hot = 1.4; M.forEach((m, k) => { if (!S.melee || k < n * .55) m.wait = k === 0 ? 0 : Math.random() * (S.melee ? .45 : .16); }); } S.was = atk; S.hot = Math.max(0, S.hot - dt);
    if (e.hp < S.hp - (e.maxHp || 1) * .012 && M.length) { M[Math.random() * M.length | 0].flash = .1; M[0].flash = Math.max(M[0].flash, .05); } S.hp = e.hp;
    // Nahkampf: vordere Glieder rücken bis an die Mitte zwischen beiden Trupps vor, hintere schließen auf; niemand überschreitet sie
    const jit = JIT[S.role]; let near = 0, lim = 9; if (e.tgt && e.tgt.x !== undefined && !o.ghost) { const ax = e.tgt.x - x, az = e.tgt.z - z, D = Math.hypot(ax, az), al = ax * fx + az * fz; if (D < 2.6 && al > D * .6) { lim = al / 2 - .07; near = 1; } }
    S.fa += ((near && S.hot > 0 && S.melee ? clamp(lim - form0[Math.min(2, n - 1)][0], -.3, .55) : 0) - S.fa) * Math.min(1, dt * 3); const close = S.fa !== 0 && near ? 1 : 0;
    const hurry = jump > .5 ? 1 : 0; if (hurry) S.rush = .5; S.rush = Math.max(0, (S.rush || 0) - dt);
    for (let k = 0; k < M.length; k++) {
      const m = M[k], s = form0[k] || form0[0], f = Math.min(s[0] + m.jf * jit + S.fa * (.72 + .28 * clamp(s[0] / .5, -1, 1)), lim - (m.jf + 1) * .05), q = s[1] + m.js * jit, tx = x + fx * f + fz * q, tz = z + fz * f - fx * q;
      if (o.ghost || S.first) { m.x = tx; m.z = tz; m.yaw = o.face + m.dy; }
      else if (!down) {
        const ax = tx - m.x, az = tz - m.z, a = Math.hypot(ax, az), step = Math.min(a, a * (1 - Math.exp(-dt * (S.rush > 0 ? 13 : 6.5) * m.pace))); if (a > 1e-4) { m.x += ax / a * step; m.z += az / a * step; }
        const v = dt > 1e-4 ? step / dt : 0; m.v += (v - m.v) * Math.min(1, dt * 9); const look = v > .45 && !close ? S.type === 'enemy' || a > .5 ? Math.atan2(ax, az) : o.face : o.face; m.yaw += turn(look + m.dy * (m.v > .3 ? .4 : 1) - m.yaw) * Math.min(1, dt * 9);
      }
      if (Math.abs(m.x - m.hx) + Math.abs(m.z - m.hz) > .012) { m.hx = m.x; m.hz = m.z; m.hy = G.height(m.x, m.z); } m.y = m.hy + hop; m.pop = Math.min(1, m.pop + dt * 4); m.idle += dt * m.pace; m.ph = (m.ph + dt * (.55 + Math.min(1.5, m.v) * .75) * m.pace) % 1; m.flash = Math.max(0, m.flash - dt);
      if (m.wait >= 0 && (m.wait -= dt) < 0) { m.wait = -1; m.atk = 1; } else if (m.atk > 0) m.atk = Math.max(0, m.atk - dt * 2.7);
      m.lie = clamp(m.lie + (down ? dt * 3.6 : -dt * 2.6), 0, 1); m.t = tplOf(S, m, lvl); drawMan(m, m.t, scaleOf(S, m), tint, o.ghost, e);
    }
    S.first = false; if (S.role === 'karren') drawCart(S, o, M[0]);
  }
  function drawCart(S, o, cap) { // fährt mit dem Trupp, läutet mit dem Hauptmann, kippt mit dem letzten Mann
    const i = cart.count; if (i >= 24) return; const s = .84 * CV.man / .55, up = cap && !(S.e.down > 0); S.tilt = clamp((S.tilt || 0) + (up ? -dt * 3 : dt * 3), 0, 1); S.ring = cap && cap.atk > 0 ? 1 : Math.max(0, (S.ring || 0) - dt * .7);
    const h = G.height(S.x, S.z), sl = Math.atan2(G.height(S.x + Math.sin(S.face) * .3, S.z + Math.cos(S.face) * .3) - G.height(S.x - Math.sin(S.face) * .3, S.z - Math.cos(S.face) * .3), .6);
    d.position.set(S.x, h + S.tilt * .16, S.z); d.rotation.set(-sl, S.face, S.tilt * 1.25); d.scale.setScalar(s); d.updateMatrix(); cart.setMatrixAt(i, d.matrix);
    hang.makeRotationX(calm ? 0 : Math.sin(cap ? cap.idle * 6 : 0) * .55 * S.ring).setPosition(0, BELL_Y, 0).scale(bigBell); hang.premultiply(d.matrix); bell.setMatrixAt(i, hang); cart.count = bell.count = i + 1;
  }

  const begin = t => { dt = clamp(t || 0, 0, .25); frame++; men = 0; for (const b of batches.values()) b.n = 0; for (const m of stills) m.count = 0; if (todo.length) warmStep(); };
  function end() {
    // Trupps, die nicht mehr gezeichnet werden: Getötete fallen, alles andere (verkauft, Burg erreicht) verschwindet
    for (const [e, S] of squads) if (S.seen !== frame) { squads.delete(e); if (e.hp <= 0 && !e.gone) for (const m of S.men) if (m.t) drop(m, scaleOf(S, m)); }
    for (let i = fallen.length - 1; i >= 0; i--) { const m = fallen[i]; m.fly = Math.min(1, m.fly + dt * 3); m.lie = m.fly; m.v = 0; m.y = m.hy; if (m.gone) { m.sink += dt * .16 * m.pace; if (m.sink > .5) { fallen.splice(i, 1); continue; } } drawMan(m, m.t, m.scale, WHITE, false, null); }
    for (const b of batches.values()) { const m = b.m; m.count = b.n; m.visible = b.n > 0; m.castShadow = shadows; if (!b.n) continue; for (const a of [m.instanceMatrix, m.instanceColor, b.pose, b.mix]) { a.updateRange.count = b.n * a.itemSize; a.needsUpdate = true; } }
    for (const m of stills) { m.visible = m.count > 0; if (!m.count) continue; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
  return {
    group: root, begin, squad, end, warm, prime() { const z = new THREE.Matrix4().makeScale(0, 0, 0); for (const k in temps) put(temps[k], z, 1, 1, 1, 0, 0, 0, 0, 0, 0); }, /* jede Vorlage einmal unsichtbar klein: lädt Netze und Shader auf die Karte */ get warming() { return todo.length; }, isSquad: e => G.squadSize(e) > 1,
    height: e => CV.man * CV.captain * CAPTAIN * (e.key === 'wolf' ? .9 : 1.25) * (G.ENEMIES[e.key] ? Math.min(1.15, e.scale || 1) : 1),
    get density() { return density; }, set density(v) { v = clamp(+v || 1, .25, 1); if (v === density) return; density = v; for (const S of squads.values()) { S.men.length = 0; S.first = true; } }, // Trupps stellen sich sofort neu auf, ohne Gefallene
    clearFallen() { for (const m of fallen) m.gone = true; },
    clear() { squads.clear(); fallen.length = 0; begin(0); end(); },
    get shadows() { return shadows; }, set shadows(v) { shadows = !!v; },
    get stats() { let tris = 0, n = 0; for (const b of batches.values()) if (b.n) { n++; tris += b.t.tris * b.n; } return { squads: squads.size, men, fallen: fallen.length, batches: n, tris }; },
    temps,
  };
};
}
