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

const mats = {};
K.mat = hex => mats[hex] || (mats[hex] = new THREE.MeshLambertMaterial({ color: hex }));
K.glow = hex => mats['g' + hex] || (mats['g' + hex] = Object.assign(new THREE.MeshBasicMaterial({ color: hex }), { userData: { glow: true } }));
// Ein Material für alle zusammengefassten Modelle, Farbe steckt in den Eckpunkten
K.bodyMat = new THREE.MeshLambertMaterial({ vertexColors: true });

K.GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(.5, .5, 1, 8),
  taper: new THREE.CylinderGeometry(.34, .5, 1, 8),
  cone: new THREE.ConeGeometry(.5, 1, 7),
  ball: new THREE.IcosahedronGeometry(.5, 1),
  rock: new THREE.IcosahedronGeometry(.5, 0),
  dome: new THREE.SphereGeometry(.5, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2),
  ring: new THREE.TorusGeometry(.5, .06, 5, 12),
};
// Lambert kennt in r128 kein flatShading, deshalb stecken die harten Kanten in den Normalen der Grundformen
for (const k in K.GEO) { const g = K.GEO[k].index ? K.GEO[k].toNonIndexed() : K.GEO[k]; g.computeVertexNormals(); K.GEO[k] = g; }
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
  K.add(torso, 'taper', c.coat, [0, .19, 0], [.3 * b, .36, .2 * b], [Math.PI, 0, 0]);
  if (c.coat2 !== null) K.add(torso, 'box', c.coat2, [.055 * b, .18, 0], [.115 * b, .33, .19 * b]); // zweite Farbe: linke Körperhälfte
  if (c.skirt) K.add(torso, 'taper', c.coat, [0, -.05, 0], [.3 * b, .2, .23 * b]);
  K.add(torso, 'cyl', c.belt, [0, .04, 0], [.235 * b, .04, .19 * b]);
  const head = K.node(torso, 'head', [0, .4, 0]);
  K.add(head, 'cyl', c.skin, [0, -.01, 0], [.07, .06, .07]);
  K.add(head, 'ball', c.skin, [0, .08, .005], [.13, .16, .14]);
  for (const [side, sx] of [['R', -1], ['L', 1]]) {
    const arm = K.node(torso, 'arm' + side, [sx * .165 * b, .33, 0]);
    K.add(arm, 'cyl', c.sleeves ?? c.coat, [0, -.1, 0], [.085 * b, .22, .085 * b]);
    K.add(arm, 'cyl', c.belt, [0, -.25, 0], [.065, .13, .065]);
    const hand = K.node(arm, 'hand' + side, [0, -.34, 0]); K.add(hand, 'ball', c.skin, [0, 0, 0], [.06, .06, .06]);
    const leg = K.node(hip, 'leg' + side, [sx * .07 * b, 0, 0]);
    K.add(leg, 'cyl', c.trousers, [0, -.17, 0], [.105 * b, .34, .105 * b]);
    K.add(leg, 'box', c.boots, [0, -.41, .02], [.09, .14, .14]);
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
    const pos = [], col = [], nor = [];
    for (const m of parts) {
      m.updateMatrix(); const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrix), c = m.material.color;
      const p = g.attributes.position.array, n = g.attributes.normal.array, flip = m.matrix.determinant() < 0;
      for (let i = 0; i < p.length; i += 9) for (const v of flip ? [0, 2, 1] : [0, 1, 2]) { const k = i + v * 3; pos.push(p[k], p[k + 1], p[k + 2]); nor.push(n[k], n[k + 1], n[k + 2]); col.push(c.r, c.g, c.b); }
      j.remove(m);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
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
