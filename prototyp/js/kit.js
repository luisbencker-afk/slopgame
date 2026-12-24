// Stilbaukasten: EINZIGE Quelle für Farben, Materialien, Grundformen und Körperbau aller 3D-Modelle.
// Stilregeln:
//  - kantig schattierte einfache Formen, matt, keine Texturen, keine Umrisslinien, kein Glanz
//  - Farben nur aus K.PAL (Klassenfarbe zusätzlich über K.tint); gedämpft, erdig, leicht verschmutzt
//  - leuchtend (K.glow) nur Glut, Laternen, Geisterlicht und Augen, immer kleine Flächen
//  - Menschen ausschließlich über K.human (etwa 1 Einheit hoch, rund 7 Köpfe), Blickrichtung +z, Füße bei y = 0
//  - Rundungen mit 6 bis 8 Segmenten; feinste Teile nicht dünner als 0.02, sonst flimmern sie
{
const K = G.K = {};

K.PAL = {
  skin: 0xb08d72, skinDead: 0x7c8676, bone: 0xc4bba2, boneDark: 0x8d8570,
  iron: 0x747a7e, ironDark: 0x4a4f53, bronze: 0x8f7443, rust: 0x74503a,
  leather: 0x5a4130, leatherDark: 0x38291f, wood: 0x6a5138, woodDark: 0x43342a, straw: 0x968259, wicker: 0x9c8250,
  linen: 0xa39a82, wool: 0x625c50, cloth: 0x4b4a45, black: 0x201f22,
  stone: 0x827f76, stoneDark: 0x5b5a55, plaster: 0xa49d8a, thatch: 0x7f7052, slate: 0x474b50,
  grass: 0x5b6539, grassHigh: 0x7c7a4c, grassLow: 0x434f31, mud: 0x5c4c39, path: 0x86775c, water: 0x3d5257,
  pine: 0x2b3b2c, pineDark: 0x1d2a22, bark: 0x42362b, moss: 0x56623a, blood: 0x6e2a25,
  ember: 0xe2742f, lantern: 0xe8b765, ghost: 0x9fe0cf, poison: 0x8aa23f, honey: 0xc08a2c, madness: 0x9a7ab8,
};
// Klassenfarbe an die Palette angleichen, damit nichts herausknallt
K.tint = (hex, dark = 0) => { const c = new THREE.Color(hex); c.lerp(new THREE.Color(0x5a5146), 0.22); if (dark) c.multiplyScalar(1 - dark); return c.getHex(); };

// ---------- Farbweg: PAL sind sRGB-Hexwerte, gerechnet wird linear, view.js entwickelt am Ende (Belichtung, ACES, sRGB) ----------
K.lin = hex => new THREE.Color(hex).convertSRGBToLinear(); // für Eckenfarben, Instanzfarben und eigene Shader
// So sieht eine lineare Farbe nach der Entwicklung aus (gleiche Rechnung wie in view.js) ...
const fit = v => (v * (v + .0245786) - .000090537) / (v * (.983729 * v + .4329510) + .238081), sat = v => v < 0 ? 0 : v > 1 ? 1 : v;
K.develop = (r, g, b) => { const e = ((G.LOOK3D && G.LOOK3D.exposure) || 1) / .6; r *= e; g *= e; b *= e;
  const x = fit(.59719 * r + .35458 * g + .04823 * b), y = fit(.07600 * r + .90834 * g + .01566 * b), z = fit(.02840 * r + .13383 * g + .83777 * b);
  return [sat(1.60475 * x - .53108 * y - .07367 * z), sat(-.10208 * x + 1.10813 * y - .00605 * z), sat(-.00327 * x - .07276 * y + 1.07602 * z)]; };
// ... und umgekehrt: Welche Farbe muss Unbeleuchtetes haben, damit am Ende genau der notierte Ton erscheint?
const shown = new Map();
K.show = v => { const c = v && v.isColor ? v.clone() : Array.isArray(v) ? new THREE.Color(v[0], v[1], v[2]).convertSRGBToLinear() : K.lin(v), id = c.getHexString() + ((G.LOOK3D && G.LOOK3D.exposure) || 1); let o = shown.get(id); if (o) return o;
  const t = [c.r, c.g, c.b].map(x => Math.min(.92, Math.max(.0015, x))), q = t.slice(); for (let i = 0; i < 40; i++) { const d = K.develop(q[0], q[1], q[2]); for (let k = 0; k < 3; k++) q[k] = Math.min(5, Math.max(.0004, q[k] * Math.pow(t[k] / Math.max(.0004, d[k]), .7))); }
  shown.set(id, o = new THREE.Color(q[0], q[1], q[2])); return o; };

// ---------- Materialien der Figuren ----------
// Ein physikalisches Material; das Eckenmerkmal aMetal unterscheidet Metall, Leder und Stoff
const METAL = new Set([K.PAL.iron, K.PAL.ironDark, K.PAL.bronze]), HIDE = new Set([K.PAL.leather, K.PAL.leatherDark]);
const surf = hex => METAL.has(hex) ? 1 : HIDE.has(hex) ? -1 : 0; // aMetal: 1 Metall, -1 Leder, 0 Stoff, Haut, Holz
K.figure = (o = {}) => { const m = new THREE.MeshStandardMaterial({ roughness: .86, metalness: 0, ...o }); return K.shine(m); };
K.shine = m => { m.onBeforeCompile = shine; m.customProgramCacheKey = () => 'figur'; return m; }; // clone() übernimmt beides nicht, danach erneut aufrufen
const shine = s => { s.vertexShader = 'attribute float aMetal; varying float vMetal; varying vec3 vObj;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMetal = aMetal; vObj = position;'); s.fragmentShader = 'varying float vMetal; varying vec3 vObj;\n' + K.shineFrag(s.fragmentShader); };
// Gewebe, Flecken und Kratzer aus einem kleinen Rauschen; feine Anteile blenden aus, sobald sie kleiner als ein Bildpunkt würden
const NOISE = `float n13(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float nz(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(n13(i), n13(i + vec3(1., 0., 0.)), f.x), mix(n13(i + vec3(0., 1., 0.)), n13(i + vec3(1., 1., 0.)), f.x), f.y), mix(mix(n13(i + vec3(0., 0., 1.)), n13(i + vec3(1., 0., 1.)), f.x), mix(n13(i + vec3(0., 1., 1.)), n13(i + vec3(1.)), f.x), f.y), f.z); }\n`;
K.shineFrag = f => NOISE + f.replace('#include <color_fragment>', `#include <color_fragment>
  float grob = nz(vObj * 11.), mt = max(vMetal, 0.), hide = max(-vMetal, 0.), tuch = 1. - mt - hide, fein = 1. - smoothstep(.3, 1.1, length(fwidth(vObj)) * 46.);
  diffuseColor.rgb *= .84 + .30 * grob; if (fein > .01) diffuseColor.rgb *= 1. + fein * (nz(vObj * mix(vec3(46.), vec3(70., 24., 70.), hide)) - .5) * (.34 * tuch + .3 * hide + .14 * mt);`)
  .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(mix(roughnessFactor, .3 + .28 * grob, mt), .5 + .2 * grob, hide);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = mix(metalnessFactor, .85, mt);');
const mats = {};
K.mat = hex => mats[hex] || (mats[hex] = Object.assign(new THREE.MeshStandardMaterial(METAL.has(hex) ? { roughness: .4, metalness: .7 } : { roughness: .86, metalness: 0 }), { color: Object.assign(K.lin(hex), { getHex: () => hex }), userData: { metal: surf(hex) } })); // getHex nennt weiter den Palettenwert, danach sortieren die Weltbauer;
K.glow = hex => mats['g' + hex] || (mats['g' + hex] = Object.assign(new THREE.MeshBasicMaterial(), { color: K.lin(hex).multiplyScalar(2.2), userData: { glow: true } })); // über 1: leuchtet nach
// Ein Material für alle zusammengefassten Modelle, Farbe steckt in den Eckpunkten
K.bodyMat = K.figure({ vertexColors: true });

// Körperformen aus Drehprofilen (Höhe 1, größte Breite 1); n = Segmente. crowd.js baut damit auch die sparsame Fassung
K.shapes = n => {
  const turn = (l, fold = 0) => { if (n < 10) l = l.filter((q, i) => i === 0 || i === l.length - 1 || i % 2 === l.length % 2); const g = new THREE.LatheGeometry(l.map(([y, r]) => new THREE.Vector2(r, y)), n), p = g.attributes.position; if (fold) { for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = 1 + fold * (.5 - y) * (Math.sin(Math.atan2(z, x) * 7) + .5 * Math.sin(Math.atan2(z, x) * 3 + 1)); p.setX(i, x * q); p.setZ(i, z * q); } g.computeVertexNormals(); } return g; };
  const head = new THREE.SphereGeometry(.5, n, Math.max(5, n * .7 | 0)), p = head.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const low = Math.max(0, -y) * 2; x *= 1 - low * .34; z = z * (1 - low * .16) + low * .05; if (n > 12 && z > .3) z += .13 * Math.exp(-(x * x * 90 + (y + .04) * (y + .04) * 40)) - .05 * Math.exp(-((Math.abs(x) - .17) ** 2 * 160 + (y - .08) ** 2 * 160)); p.setXYZ(i, x, y, z); }
  head.computeVertexNormals();
  return { head, trunk: turn([[-.5, .37], [-.32, .37], [-.08, .41], [.14, .47], [.3, .5], [.4, .46], [.47, .33], [.5, .12]]), tunic: turn([[-.5, .5], [-.25, .455], [.05, .405], [.3, .37], [.5, .36]], n > 12 ? .075 : .05), limb: turn([[-.5, .2], [-.46, .33], [-.3, .37], [0, .42], [.25, .49], [.4, .46], [.48, .28], [.5, .05]]), boot: new THREE.SphereGeometry(.5, n, Math.max(4, n >> 1)) };
};
K.GEO = {
  box: soft(.07), ...K.shapes(18),
  cyl: new THREE.CylinderGeometry(.5, .5, 1, 14),
  taper: new THREE.CylinderGeometry(.34, .5, 1, 14),
  cone: new THREE.ConeGeometry(.5, 1, 12),
  ball: new THREE.SphereGeometry(.5, 14, 10),
  rock: pebble(),
  dome: new THREE.SphereGeometry(.5, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2),
  ring: new THREE.TorusGeometry(.5, .06, 7, 20),
};
// Quader mit gebrochenen Kanten: fängt Licht an der Kante statt hart umzuschlagen
function soft(b) { // 44 Dreiecke: 6 Flächen, 12 Kanten, 8 Ecken; die Normalen gehören zu den Flächen, die Fase läuft weich dazwischen
  const pos = [], nor = [], A = [0, 1, 2], v = (c, a) => ({ p: c.map((s, k) => s * (k === a ? .5 : .5 - b)), n: c.map((s, k) => k === a ? s : 0) });
  const tri = (a, b, c) => { const u = b.p.map((x, k) => x - a.p[k]), w = c.p.map((x, k) => x - a.p[k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; if (n[0] * (a.p[0] + b.p[0] + c.p[0]) + n[1] * (a.p[1] + b.p[1] + c.p[1]) + n[2] * (a.p[2] + b.p[2] + c.p[2]) < 0) [b, c] = [c, b]; for (const q of [a, b, c]) { pos.push(...q.p); nor.push(...q.n); } };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); }, at = (a, sa, b, sb, c, sc) => { const q = []; q[a] = sa; q[b] = sb; q[c] = sc; return q; };
  for (const a of A) { const [m, n] = A.filter(k => k !== a); for (const s of [-1, 1]) { quad(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => v(at(a, s, m, x, n, y), a))); for (const t of [-1, 1]) { const lo = at(m, s, n, t, a, -1), hi = at(m, s, n, t, a, 1); quad(v(lo, m), v(hi, m), v(hi, n), v(lo, n)); } } }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri(v([x, y, z], 0), v([x, y, z], 1), v([x, y, z], 2));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
}
// rundlicher Brocken mit leichter Unregelmäßigkeit
function pebble() {
  const g = new THREE.SphereGeometry(.5, 12, 8), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), q = 1 + .07 * Math.sin(x * 9 + 1) * Math.sin(y * 8 + 2) + .05 * Math.sin(z * 11 + y * 5); p.setXYZ(k, x * q, y * q, z * q); } return g;
}
for (const k in K.GEO) if (K.GEO[k].index) K.GEO[k] = K.GEO[k].toNonIndexed(); // weiche Normalen aus den Grundformen, ohne Index leicht zusammenzufassen
// K.add(eltern, 'box', Farbe | Material, [x,y,z], [sx,sy,sz], [rx,ry,rz])
K.add = (parent, geo, color, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0]) => {
  const m = new THREE.Mesh(typeof geo === 'string' ? K.GEO[geo] : geo, typeof color === 'number' ? K.mat(color) : color);
  m.position.set(...p); m.scale.set(...s); m.rotation.set(...r); parent.add(m); return m;
};
K.node = (parent, name, p = [0, 0, 0]) => { const g = new THREE.Group(); g.name = name; g.position.set(...p); if (parent) parent.add(g); return g; };

// ---------- Körperbau ----------
// Gelenke: hip, torso, head, armL, armR, handL, handR, legL, legR. Ausrüstung an handL/handR/torso/head hängen.
// Rechte Hand der Figur liegt bei x < 0 (Blick nach +z). Arme hängen nach unten (−y), Hand bei y = −0.34.
K.human = (o = {}) => {
  const c = { skin: K.PAL.skin, coat: K.PAL.wool, coat2: null, trousers: K.PAL.cloth, boots: K.PAL.leatherDark, belt: K.PAL.leather, sleeves: null, bulk: 1, hunch: 0, skirt: true, ...o };
  const root = K.node(null, 'root'), hip = K.node(root, 'hip', [0, .48, 0]);
  const b = c.bulk, torso = K.node(hip, 'torso'); torso.rotation.x = c.hunch;
  K.add(torso, 'trunk', c.coat, [0, .185, 0], [.31 * b, .37, .205 * b]);
  if (c.coat2 !== null) K.add(torso, 'box', c.coat2, [.055 * b, .17, 0], [.12 * b, .3, .19 * b]); // zweite Farbe: linke Körperhälfte
  if (c.skirt) K.add(torso, 'tunic', c.coat, [0, -.06, 0], [.31 * b, .24, .235 * b]);
  K.add(torso, 'cyl', c.belt, [0, .045, 0], [.24 * b, .035, .175 * b]);
  const head = K.node(torso, 'head', [0, .4, 0]);
  K.add(head, 'cyl', c.skin, [0, -.02, 0], [.066, .09, .066]);
  K.add(head, 'head', c.skin, [0, .08, .005], [.125, .17, .145]);
  for (const [side, sx] of [['R', -1], ['L', 1]]) {
    const arm = K.node(torso, 'arm' + side, [sx * .165 * b, .33, 0]);
    K.add(arm, 'limb', c.sleeves ?? c.coat, [0, -.09, 0], [.1 * b, .25, .1 * b]);
    K.add(arm, 'limb', c.sleeves ?? c.coat, [0, -.225, 0], [.074, .2, .074]); K.add(arm, 'cyl', c.belt, [0, -.275, 0], [.064, .075, .064]);
    const hand = K.node(arm, 'hand' + side, [0, -.34, 0]); K.add(hand, 'ball', c.skin, [0, .005, 0], [.052, .072, .058]);
    const leg = K.node(hip, 'leg' + side, [sx * .07 * b, 0, 0]);
    K.add(leg, 'limb', c.trousers, [0, -.11, 0], [.125 * b, .28, .13 * b]); K.add(leg, 'limb', c.trousers, [0, -.29, -.005], [.094, .26, .098]);
    K.add(leg, 'cyl', c.boots, [0, -.375, 0], [.088, .12, .092]); K.add(leg, 'boot', c.boots, [0, -.442, .032], [.088, .085, .185]);
  }
  return root;
};
K.rig = root => { const r = {}; root.traverse(o => { if (o.name) r[o.name] = o; }); return r; };

// Fasst je Gelenk alle matten Teile zu einem Netz zusammen (wenige Zeichenaufrufe). Danach nur noch Gelenke bewegen.
K.bake = root => {
  root.updateMatrixWorld(true);
  const joints = []; root.traverse(o => { if (!o.isMesh) joints.push(o); });
  for (const j of joints) {
    const parts = j.children.filter(o => o.isMesh && !o.material.userData.glow); if (!parts.length) continue;
    const pos = [], col = [], nor = [], met = [];
    for (const m of parts) {
      m.updateMatrix(); const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrix), c = m.material.color, mt = m.material.userData.metal || 0;
      const p = g.attributes.position.array, n = g.attributes.normal.array, flip = m.matrix.determinant() < 0;
      for (let i = 0; i < p.length; i += 9) for (const v of flip ? [0, 2, 1] : [0, 1, 2]) { const k = i + v * 3; pos.push(p[k], p[k + 1], p[k + 2]); nor.push(n[k], n[k + 1], n[k + 2]); col.push(c.r, c.g, c.b); met.push(mt); }
      j.remove(m);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('aMetal', new THREE.Float32BufferAttribute(met, 1));
    const mesh = new THREE.Mesh(g, K.bodyMat); mesh.castShadow = mesh.receiveShadow = true; j.add(mesh);
  }
  return root;
};
// Vorlage einmal bauen, danach günstig klonen. Rückgabe: Group mit userData.rig
const cache = {};
K.make = (id, build) => { const t = cache[id] || (cache[id] = K.bake(build())); const o = t.clone(true); o.userData = { rig: K.rig(o), id }; return o; };

// Haltung setzen. walk 0..1 (Laufstärke), t Sekunden, attack 1→0 (Schlagfortschritt), style: swing | thrust | shoot | throw | ring
K.pose = (o, { walk = 0, t = 0, attack = 0, style = 'swing' } = {}) => {
  const r = o.userData.rig; if (!r || !r.legL) return;
  const s = Math.sin(t * 9) * .6 * walk, a = Math.sin(Math.min(1, attack) * Math.PI);
  r.legL.rotation.x = s; r.legR.rotation.x = -s; r.hip.position.y = .48 + Math.abs(Math.cos(t * 9)) * .025 * walk;
  const rest = o.userData.rest || {}; // optionale Ruhehaltung des Modells: { armL:[x,y,z], armR:[x,y,z] }
  const L = rest.armL || [-.15, 0, .08], R = rest.armR || [-.15, 0, -.08];
  r.armL.rotation.set(L[0] - s * .5, L[1], L[2]); r.armR.rotation.set(R[0] + s * .5, R[1], R[2]);
  if (style === 'swing') r.armR.rotation.x -= a * 1.7;
  else if (style === 'thrust') { r.armR.rotation.x -= a * .7; r.armL.rotation.x -= a * .5; }
  else if (style === 'shoot') { r.armL.rotation.x -= a * .5; r.armR.rotation.x -= a * .9; }
  else if (style === 'throw') r.armR.rotation.x -= a * 2.4;
  else if (style === 'ring') { r.armR.rotation.x -= a * .9; r.armR.rotation.z += a * .4; }
};
}
// ---------- Netze vereinfachen ----------
// K.simplify({ index, pos, nor?, rest: [[Array, Breite, fest?], ...], part? }, ziel) → dieselbe Form mit höchstens rund ziel Dreiecken. Klappt mit jedem Netz, auch mit geladenen Modellen.
// Jeder zusammenhängende Teil bekommt ein eigenes Raster, das ihn in jeder Richtung mindestens zweimal teilt: Klingen und Speere bleiben stehen.
// fest: Werte von einer Ecke übernehmen statt mitteln. part(i): Teilnummer unter 1024, etwa der Knochen
// Ecken derselben Rasterzelle rücken auf den äußersten Punkt der Zelle (der Umriss bleibt), Normalen und Farben werden je Blickrichtung gemittelt.
G.K.simplify = (m, ziel) => {
  const { index, pos, nor, rest = [], part } = m, nT = index.length / 3, nV = pos.length / 3; if (nT <= ziel) return m;
  const up = new Int32Array(nV).map((_, i) => i), root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, join = (a, b) => { a = root(a); b = root(b); if (a !== b) up[a] = b; };
  const weld = new Map(); for (let i = 0; i < nV; i++) { const k = Math.round(pos[i * 3] * 2e3) + ',' + Math.round(pos[i * 3 + 1] * 2e3) + ',' + Math.round(pos[i * 3 + 2] * 2e3) + ',' + (part ? part(i) : 0), o = weld.get(k); if (o === undefined) weld.set(k, i); else join(i, o); }
  for (let t = 0; t < index.length; t += 3) { join(index[t], index[t + 1]); join(index[t], index[t + 2]); }
  const box = new Map(), B = new Array(nV); for (let i = 0; i < nV; i++) { const r = root(i); let b = box.get(r); if (!b) box.set(r, b = { id: box.size, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }); B[i] = b; for (let k = 0; k < 3; k++) { const v = pos[i * 3 + k]; if (v < b.lo[k]) b.lo[k] = v; if (v > b.hi[k]) b.hi[k] = v; } }
  const cell = new Array(nV), cls = new Array(nV), run = size => {
    for (const b of box.values()) b.n = b.lo.map((l, k) => Math.max(2, Math.min(400, Math.round((b.hi[k] - l) / size))));
    const cells = new Map(), kinds = new Map(); for (let i = 0; i < nV; i++) {
      const b = B[i]; let far = 0, c = b.id * (part ? 1024 : 1) + (part ? part(i) : 0); for (let k = 0; k < 3; k++) { const e = b.hi[k] - b.lo[k] || 1e-9, q = (pos[i * 3 + k] - b.lo[k]) / e; c = c * 401 + Math.min(b.n[k] - 1, q * b.n[k] | 0); far += ((q - .5) * e) ** 2; }
      let z = cells.get(c); if (!z) cells.set(c, z = { id: cells.size, at: i, far }); else if (far > z.far) { z.far = far; z.at = i; } cell[i] = z;
      let d = 0; if (nor) { const x = nor[i * 3], y = nor[i * 3 + 1], w = nor[i * 3 + 2], X = Math.abs(x), Y = Math.abs(y), Z = Math.abs(w); d = X >= Y && X >= Z ? x > 0 ? 0 : 1 : Y >= Z ? y > 0 ? 2 : 3 : w > 0 ? 4 : 5; } const key = z.id * 6 + d; let g = kinds.get(key); if (!g) kinds.set(key, g = { id: kinds.size, z, l: [] }); g.l.push(i); cls[i] = g;
    }
    const seen = new Set(), out = []; for (let t = 0; t < index.length; t += 3) { const a = index[t], b = index[t + 1], c = index[t + 2], A = cell[a].id, D = cell[b].id, E = cell[c].id; if (A === D || D === E || A === E) continue; const lo = Math.min(A, D, E), turn = lo === A ? [A, D, E] : lo === D ? [D, E, A] : [E, A, D], k = turn.join(); if (seen.has(k)) continue; seen.add(k); out.push(cls[a].id, cls[b].id, cls[c].id); }
    return { out, kinds };
  };
  let span = 0; for (const b of box.values()) for (let k = 0; k < 3; k++) span = Math.max(span, b.hi[k] - b.lo[k]);
  let a = span / 300, b = span / 3, best = null; for (let i = 0; i < 7; i++) { const s = Math.sqrt(a * b), r = run(s); if (r.out.length / 3 > ziel) a = s; else { b = s; best = r; if (r.out.length / 3 > ziel * .85) break; } } if (!best) best = run(b);
  const N = best.kinds.size, P = new Float32Array(N * 3), Q = nor && new Float32Array(N * 3), R = rest.map(([, w]) => new Float32Array(N * w));
  for (const { id, z, l } of best.kinds.values()) { for (let k = 0; k < 3; k++) P[id * 3 + k] = pos[z.at * 3 + k]; if (Q) { let x = 0, y = 0, w = 0; for (const i of l) { x += nor[i * 3]; y += nor[i * 3 + 1]; w += nor[i * 3 + 2]; } const q = Math.hypot(x, y, w) || 1; Q[id * 3] = x / q; Q[id * 3 + 1] = y / q; Q[id * 3 + 2] = w / q; } rest.forEach(([arr, w, fest], j) => { for (let k = 0; k < w; k++) { if (fest) { R[j][id * w + k] = arr[z.at * w + k]; continue; } let s = 0; for (const i of l) s += arr[i * w + k]; R[j][id * w + k] = s / l.length; } }); }
  return { index: Uint32Array.from(best.out), pos: P, nor: Q, rest: rest.map(([, w], j) => [R[j], w]), part };
};
