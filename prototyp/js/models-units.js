// Eigene Krieger: 8 Klassen und 28 Fusionen aus gemeinsamen Ausrüstungsteilen. Stil und Farben nur aus kit.js.
G.M = G.M || {};
{
const K = G.K, P = K.PAL, V3 = THREE.Vector3, A = K.add, UP = new V3(0, 1, 0), PI = Math.PI;
const DIRT = .18; // Grundverschmutzung aller Stoffe
const tint = (cls, dark = DIRT) => K.tint(G.CLASSES[cls].color, dark), old = (hex, d = DIRT) => K.tint(hex, d);
let B = 1; // Körperbreite der Figur, die gerade gebaut wird; Kleidung richtet sich danach

// ---------- Hilfen ----------
// Stab zwischen zwei Punkten
const seg = (g, color, a, b, w = .025, geo = 'cyl') => {
  const p = new V3(...a), d = new V3(...b).sub(p), m = A(g, geo, color, [0, 0, 0], [w, d.length(), w]);
  m.position.copy(p.addScaledVector(d, .5)); m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
};
// Baut eine Teilgruppe und hängt ihre Netze direkt ans Gelenk (bleibt so ein einziger Zeichenaufruf)
const part = (joint, p, r, s, build) => {
  const g = new THREE.Group(); g.position.set(...p); if (r.isQuaternion) g.quaternion.copy(r); else g.rotation.set(...r); g.scale.setScalar(s);
  build(g); g.updateMatrix();
  for (const m of [...g.children]) { m.updateMatrix(); const x = g.matrix.clone().multiply(m.matrix); x.decompose(m.position, m.quaternion, m.scale); joint.add(m); }
};
// In die Hand legen: Teil ist in Körperrichtung gebaut (y oben, z vorn), die Armhaltung wird herausgerechnet
const hold = (j, side, rest, build, r = [0, 0, 0]) => {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...rest)).invert();
  part(j['hand' + side], [0, 0, 0], q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...r))), 1, build);
};

// ---------- Einzelteile (Ursprung = Griff bzw. Aufhängung) ----------
const bell = (g, p, s, color = old(P.bronze, .15), clap = P.ironDark) => {
  const [x, y, z] = p;
  A(g, 'ring', P.ironDark, [x, y, z], [s * .22, s * .22, s * .3]);
  A(g, 'dome', color, [x, y - s * .3, z], [s * .7, s * .42, s * .7]);
  A(g, 'taper', color, [x, y - s * .6, z], [s, s * .62, s]);
  A(g, 'taper', color, [x, y - s * .95, z], [s * 1.22, s * .14, s * 1.22]);
  A(g, 'cyl', P.rust, [x, y - s * .74, z], [s * .97, s * .06, s * .97]);
  A(g, 'ball', clap, [x, y - s * 1.06, z], [s * .24, s * .26, s * .24]);
};
const lantern = (g, p, s = 1, light = P.lantern) => {
  const [x, y, z] = p;
  A(g, 'ring', P.ironDark, [x, y, z], [.07 * s, .07 * s, .1 * s]);
  A(g, 'cone', P.ironDark, [x, y - .07 * s, z], [.17 * s, .07 * s, .17 * s]);
  A(g, 'box', K.glow(light), [x, y - .16 * s, z], [.085 * s, .11 * s, .085 * s]);
  for (const a of [-1, 1]) for (const b of [-1, 1]) A(g, 'box', P.ironDark, [x + a * .05 * s, y - .16 * s, z + b * .05 * s], [.024 * s, .13 * s, .024 * s]);
  A(g, 'box', P.ironDark, [x, y - .235 * s, z], [.14 * s, .025 * s, .14 * s]);
};
const flask = (g, p, s, liquid, lit = true) => {
  const [x, y, z] = p;
  A(g, 'ball', lit ? K.glow(liquid) : old(liquid, .2), [x, y, z], [.13 * s, .13 * s, .13 * s]);
  A(g, 'cyl', P.leatherDark, [x, y - .045 * s, z], [.12 * s, .06 * s, .12 * s]);
  A(g, 'cyl', P.boneDark, [x, y + .085 * s, z], [.05 * s, .07 * s, .05 * s]);
  A(g, 'cyl', P.woodDark, [x, y + .13 * s, z], [.06 * s, .035 * s, .06 * s]);
};
const skull = (g, p, s = 1, eyes) => {
  const [x, y, z] = p;
  A(g, 'ball', P.bone, [x, y, z], [.12 * s, .12 * s, .14 * s]); A(g, 'box', P.boneDark, [x, y - .06 * s, z + .025 * s], [.07 * s, .05 * s, .08 * s]);
  for (const a of [-1, 1]) A(g, 'box', eyes ? K.glow(eyes) : P.black, [x + a * .028 * s, y, z + .062 * s], [.03 * s, .03 * s, .025 * s]);
};
const skep = (g, p, s = 1) => {
  const [x, y, z] = p, a = old(P.wicker, .2), b = old(P.straw, .3);
  [[.36, 0], [.38, .075], [.35, .15], [.28, .22]].forEach(([w, h], i) => A(g, 'cyl', i % 2 ? b : a, [x, y + h * s, z], [w * s, .078 * s, w * s]));
  A(g, 'dome', b, [x, y + .25 * s, z], [.2 * s, .14 * s, .2 * s]);
  A(g, 'cyl', P.black, [x, y + .06 * s, z - .185 * s], [.09 * s, .03 * s, .09 * s], [PI / 2, 0, 0]);
  A(g, 'box', P.woodDark, [x, y - .055 * s, z], [.4 * s, .03 * s, .4 * s]);
};
const blade = (g, len, w, color = P.iron) => {
  A(g, 'cyl', P.leatherDark, [0, 0, 0], [.035, .12, .035]); A(g, 'box', P.ironDark, [0, .07, 0], [.17, .03, .04]); A(g, 'ball', P.ironDark, [0, -.07, 0], [.05, .05, .05]);
  A(g, 'box', color, [0, .08 + len * .42, 0], [w, len * .84, .024]); A(g, 'cone', color, [0, .08 + len * .92, 0], [w * 1.02, len * .16, .026]);
  A(g, 'box', P.ironDark, [0, .08 + len * .35, 0], [w * .3, len * .66, .032]);
};
const dagger = (g, len = .3) => {
  A(g, 'cyl', P.leatherDark, [0, 0, 0], [.035, .11, .035]); A(g, 'box', P.ironDark, [0, .06, 0], [.12, .025, .04]);
  A(g, 'cone', P.iron, [0, .07 + len / 2, 0], [.08, len, .034]);
};
const spear = (g, o = {}) => {
  const { top = 1.3, bottom = -.42, wood = P.woodDark, flag = null } = o;
  A(g, 'cyl', wood, [0, (top + bottom) / 2, 0], [.036, top - bottom, .036]); A(g, 'cyl', P.leatherDark, [0, .1, 0], [.045, .3, .045]);
  if (o.head !== false) { A(g, 'cyl', P.ironDark, [0, top, 0], [.055, .12, .055]); A(g, 'cone', P.iron, [0, top + .18, 0], [.045, .3, .12]); A(g, 'box', P.ironDark, [0, top + .02, 0], [.03, .03, .17]); }
  if (flag !== null) { A(g, 'box', flag, [0, top - .13, -.09], [.022, .13, .17]); A(g, 'cone', flag, [0, top - .13, -.22], [.13, .13, .022], [0, -PI / 2, PI / 2]); }
};
const shovel = (g, up = .62) => {
  A(g, 'cyl', P.woodDark, [0, (up - .45) / 2, 0], [.038, up + .45, .038]); A(g, 'box', P.woodDark, [0, -.46, 0], [.14, .035, .035]);
  A(g, 'box', P.iron, [0, up + .1, .01], [.23, .24, .03]); A(g, 'box', P.iron, [0, up + .22, .01], [.163, .163, .029], [0, 0, PI / 4]);
  A(g, 'box', P.mud, [0, up + .25, .012], [.11, .11, .034], [0, 0, PI / 4]); A(g, 'box', P.ironDark, [0, up, .01], [.06, .1, .05]);
};
const shield = (g, c1, c2, s = 1) => {
  A(g, 'box', P.ironDark, [0, .06 * s, -.015], [.5 * s, .52 * s, .035]); A(g, 'box', P.ironDark, [0, -.2 * s, -.015], [.353 * s, .353 * s, .034], [0, 0, PI / 4]);
  for (const [a, c] of [[-1, c1], [1, c2]]) A(g, 'box', c, [a * .112 * s, .07 * s, .012], [.222 * s, .46 * s, .04]);
  A(g, 'box', c1, [0, -.17 * s, .01], [.31 * s, .31 * s, .034], [0, 0, PI / 4]);
  A(g, 'box', P.ironDark, [0, -.05 * s, .035], [.035 * s, .62 * s, .03]); A(g, 'ball', P.iron, [0, .06 * s, .04], [.15 * s, .15 * s, .1 * s]);
  A(g, 'box', P.woodDark, [.13 * s, .17 * s, .03], [.1 * s, .024, .025], [0, 0, .7]); A(g, 'box', P.woodDark, [-.12 * s, -.06 * s, .03], [.13 * s, .024, .025], [0, 0, -.5]); // Hiebspuren
};
const bow = (g, o = {}) => {
  const w = o.wood ?? P.wood, pts = [[0, .6, -.13], [0, .42, -.02], [0, .18, .045], [0, -.18, .045], [0, -.42, -.02], [0, -.6, -.13]];
  for (let i = 0; i < 5; i++) seg(g, w, pts[i], pts[i + 1], i === 2 ? .055 : .042);
  for (const i of [1, 4]) A(g, 'cyl', P.leatherDark, pts[i], [.058, .05, .058]);
  A(g, 'cyl', P.leatherDark, [0, 0, .045], [.066, .14, .066]);
  const nock = [-.03, .015, -.17]; seg(g, P.linen, pts[0], nock, .02); seg(g, P.linen, pts[5], nock, .02);
  seg(g, P.straw, nock, [0, .015, .24], .024);
  A(g, 'cone', o.tip ? K.glow(o.tip) : P.iron, [0, .015, .29], o.tip ? [.08, .16, .08] : [.06, .13, .06], [PI / 2, 0, 0]);
  A(g, 'box', o.fletch ?? P.linen, [-.024, .015, -.1], [.02, .07, .1]);
};

// ---------- Teile am Körper ----------
const quiver = (T, c, x = -.09) => part(T, [x, .2, -.19], [.12, 0, .38], 1, g => {
  A(g, 'taper', P.leather, [0, 0, 0], [.14, .4, .14], [PI, 0, 0]); A(g, 'cyl', c, [0, .16, 0], [.155, .05, .155]); A(g, 'cyl', P.leatherDark, [0, -.14, 0], [.12, .04, .12]);
  for (const [a, b, h] of [[-.03, .02, .3], [.03, -.02, .34], [.02, .035, .27], [-.02, -.03, .32]]) { seg(g, P.straw, [a, .15, b], [a, h, b], .02); A(g, 'box', P.linen, [a, h, b], [.05, .08, .022], [0, a * 40, 0]); }
});
const bottles = (T, liquids = [P.ember, P.poison, P.honey], p = [0, .2, -.23], s = 1.1) => part(T, p, [0, 0, 0], s, g => {
  A(g, 'box', P.woodDark, [0, -.15, 0], [.38, .04, .17]); A(g, 'box', P.leatherDark, [0, .02, -.075], [.38, .05, .025]);
  for (const a of [-1, 1]) A(g, 'box', P.woodDark, [a * .185, .05, 0], [.035, .4, .04]);
  A(g, 'box', P.woodDark, [0, .24, 0], [.42, .04, .05]);
  liquids.forEach((c, i) => part(g, [(i - 1) * .12, -.04, -.01], [0, 0, 0], 1.05, h => flask(h, [0, i === 1 ? .04 : 0, 0], 1, c, i === 0)));
});
const tatter = (T, c, y, w = .4, z = -.18) => { for (let i = 0; i < 4; i++) A(T, 'cone', c, [(i - 1.5) * w * .25, y - (i % 2) * .04, z], [w * .31, .17, .06], [PI, 0, 0]); };
const cape = (T, c, len = .5, w = .46) => { A(T, 'taper', c, [0, .37 - len / 2, -.155], [w * B, len, .1], [.12, 0, 0]); A(T, 'taper', c, [0, .35, -.02], [w * .95 * B, .09, .3]); tatter(T, c, .36 - len, w * B, -.155 - len * .06); };
// Rock mit schmutzigem Saum
const robe = (T, c, len = .3, w = .42) => { A(T, 'taper', c, [0, -.06 - len / 2, 0], [w * B, len, w * .8]); A(T, 'cyl', old(P.mud, .25), [0, -.05 - len, 0], [w * 1.01 * B, .035, w * .81]); };
const mantle = (T, c, w = .46) => A(T, 'taper', c, [0, .32, 0], [w * B, .17, w * .72]);
const pauldron = (T, c, side, s = 1) => { A(T, 'dome', c, [side * .18 * B, .325, 0], [.18 * s, .12 * s, .21 * s], [0, 0, -side * .35]); A(T, 'cyl', P.ironDark, [side * .195 * B, .325, 0], [.18 * s, .025, .21 * s], [0, 0, -side * .35]); };
const plate = (T, c = P.iron) => { A(T, 'taper', c, [0, .22, .012], [.325 * B, .28, .27], [PI, 0, 0]); A(T, 'cyl', P.ironDark, [0, .1, .01], [.26 * B, .04, .24]); A(T, 'box', P.ironDark, [0, .23, .125], [.024, .22, .03]); A(T, 'box', P.rust, [-.08, .27, .118], [.06, .05, .03], [0, 0, .4]); };
const pouch = (T, x, c = P.leatherDark) => A(T, 'box', c, [x, -.02, .125], [.1, .1, .07]);
const strap = (T, dir = 1) => A(T, 'box', P.leatherDark, [0, .19, .005], [.05, .42, .25], [0, 0, dir * .7]);
// Kleine Flieger, die um die Figur kreisen (Bienen, Hornissen, Motten)
const swarm = (T, n, c1, c2, r = .36, s = 1, y0 = .1) => {
  const o = K.node(T, 'orbit', [0, y0, 0]);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, x = Math.cos(a) * (r + i % 3 * .05), z = Math.sin(a) * (r + i % 2 * .06), y = (i * .37 % 1) * .6;
    part(o, [x, y, z], [0, -a, 0], s, g => { A(g, 'ball', c1, [0, 0, 0], [.04, .04, .07]); for (const d of [-1, 1]) A(g, 'box', c2, [d * .04, .015, -.005], [.06, .02, .045], [0, 0, d * .5]); });
  }
};
const chain = (g, a, b, n = 5) => { for (let i = 0; i < n; i++) { const t = i / (n - 1); A(g, 'box', P.ironDark, a.map((v, k) => v + (b[k] - v) * t - (k === 1 ? Math.sin(t * PI) * .05 : 0)), [.035, .045, .025], [0, i % 2 * PI / 2, .4]); } };

// ---------- Kopfbedeckungen ----------
const HAT = {
  kettle: H => { A(H, 'dome', P.iron, [0, .1, 0], [.21, .23, .22]); A(H, 'taper', P.ironDark, [0, .105, 0], [.39, .05, .41]); A(H, 'cyl', P.rust, [0, .135, 0], [.216, .025, .226]); A(H, 'box', P.ironDark, [0, .19, 0], [.028, .07, .19]); A(H, 'taper', P.ironDark, [0, 0, -.015], [.24, .16, .23]); A(H, 'ball', P.skin, [0, .06, .035], [.11, .13, .1]); },
  cap: (H, c) => { A(H, 'dome', c, [0, .1, -.01], [.19, .16, .21]); A(H, 'cone', c, [0, .15, -.11], [.14, .26, .12], [-1.9, 0, 0]); A(H, 'box', c, [0, .105, .09], [.14, .025, .13], [.15, 0, 0]); seg(H, P.linen, [.09, .12, .02], [.13, .3, -.12], .034); A(H, 'ball', P.leatherDark, [0, .05, -.035], [.15, .14, .13]); A(H, 'taper', c, [0, -.02, -.02], [.27, .1, .25]); },
  hood: (H, c) => { A(H, 'ball', c, [0, .085, -.03], [.23, .25, .23]); A(H, 'cone', c, [0, .17, -.12], [.18, .24, .16], [-1.15, 0, 0]); A(H, 'ball', P.black, [0, .07, .042], [.15, .17, .11]); A(H, 'box', c, [0, .17, .07], [.14, .035, .08], [.35, 0, 0]); A(H, 'box', P.leatherDark, [0, .02, .07], [.12, .07, .06]); },
  nasal: H => { A(H, 'dome', P.iron, [0, .09, 0], [.2, .16, .21]); A(H, 'cone', P.iron, [0, .2, 0], [.13, .14, .13]); A(H, 'cyl', P.rust, [0, .1, 0], [.208, .035, .218]); A(H, 'box', P.ironDark, [0, .055, .09], [.028, .12, .028]); A(H, 'taper', P.ironDark, [0, .02, -.015], [.25, .17, .23]); A(H, 'ball', P.skin, [0, .055, .035], [.11, .13, .1]); },
  goggles: H => { A(H, 'dome', P.leather, [0, .09, -.005], [.185, .18, .2]); A(H, 'cyl', P.leatherDark, [0, .1, 0], [.175, .045, .185]); for (const a of [-1, 1]) { A(H, 'cyl', P.bronze, [a * .038, .1, .085], [.075, .045, .075], [PI / 2, 0, 0]); A(H, 'cyl', P.honey, [a * .038, .1, .1], [.048, .03, .048], [PI / 2, 0, 0]); A(H, 'box', P.leather, [a * .078, .02, -.01], [.028, .13, .1]); } A(H, 'box', P.cloth, [0, .025, .05], [.11, .08, .07]); },
  tonsure: H => { A(H, 'cyl', P.woodDark, [0, .09, -.006], [.155, .06, .165]); A(H, 'box', P.woodDark, [0, .005, .055], [.09, .11, .06]); A(H, 'taper', P.leatherDark, [0, -.015, -.02], [.3, .1, .28]); A(H, 'ball', P.leatherDark, [0, -.01, -.13], [.2, .15, .14]); },
  mask: H => { const c = old(P.wicker, .15); A(H, 'cyl', c, [0, .055, .01], [.2, .2, .2]); for (const y of [0, .055, .11]) A(H, 'cyl', P.woodDark, [0, y, .01], [.208, .02, .208]); for (const a of [-.05, 0, .05]) A(H, 'box', P.black, [a, .06, .105], [.024, .11, .02]); A(H, 'taper', P.leatherDark, [0, -.05, 0], [.32, .1, .28]); },
  wicker: H => { const c = old(P.straw, .25); HAT.mask(H); A(H, 'taper', c, [0, .16, 0], [.46, .045, .46]); A(H, 'taper', c, [0, .215, 0], [.23, .09, .23]); A(H, 'cyl', P.leatherDark, [0, .185, 0], [.215, .028, .215]); },
  broad: (H, c = P.black) => { A(H, 'cyl', c, [0, .13, 0], [.44, .028, .44], [.06, 0, 0]); A(H, 'taper', c, [0, .2, -.005], [.22, .15, .22]); A(H, 'cyl', P.leather, [0, .15, 0], [.21, .032, .21]); A(H, 'box', P.cloth, [0, .01, .045], [.12, .08, .09]); A(H, 'cyl', P.cloth, [0, -.02, 0], [.2, .07, .19]); },
  helm: H => { A(H, 'cyl', P.iron, [0, .065, 0], [.19, .2, .2]); A(H, 'dome', P.iron, [0, .16, 0], [.19, .12, .2]); A(H, 'box', P.black, [0, .095, .092], [.14, .024, .03]); A(H, 'box', P.ironDark, [0, .06, .098], [.03, .19, .024]); A(H, 'cyl', P.ironDark, [0, -.03, 0], [.23, .05, .22]); },
};

// ---------- Waffen: Haltung des Arms plus Teil in der Hand ----------
const W = {
  sword:  { side: 'R', rest: [-.55, 0, -.25], put: g => blade(g, .58, .075), r: [.45, 0, 0] },
  hammer: { side: 'R', rest: [-.6, 0, -.3], put: g => { A(g, 'cyl', P.woodDark, [0, .15, 0], [.04, .62, .04]); A(g, 'cyl', P.ironDark, [0, .45, 0], [.16, .3, .16], [PI / 2, 0, 0]); for (const z of [-.13, .13]) A(g, 'cyl', P.iron, [0, .45, z], [.18, .045, .18], [PI / 2, 0, 0]); }, r: [.4, 0, 0] },
  dagR:   { side: 'R', rest: [-.95, 0, -.3], put: g => dagger(g, .38), r: [.95, 0, .25] },
  dagL:   { side: 'L', rest: [-.6, 0, .4], put: g => dagger(g, .38), r: [1.35, 0, -.25] },
  shield: { side: 'L', rest: [-.9, 0, .45], put: (g, c) => part(g, [.02, -.06, .06], [0, 0, 0], .95, h => shield(h, c[0], c[1])), r: [0, .75, 0] },
  bow:    { side: 'L', rest: [-1.42, 0, -.12], also: [-1.35, 0, .7], style: 'shoot', put: (g, c, o) => bow(g, o), r: [0, 0, -.12] },
  spear:  { side: 'R', rest: [-.75, 0, -.1], also: [-.95, 0, -.55], style: 'thrust', put: (g, c) => spear(g, { flag: c[0] }), r: [.32, 0, 0] },
  flask:  { side: 'R', rest: [-1.35, 0, -.35], style: 'throw', put: (g, c, o) => flask(g, [0, .08, .02], 1.4, o.liquid ?? P.ember) },
  bells:  { side: 'R', rest: [-1.05, 0, -.2], style: 'ring', put: g => { seg(g, P.woodDark, [0, -.44, 0], [0, .78, 0], .045); seg(g, P.woodDark, [0, .76, -.08], [0, .8, .26], .042); seg(g, P.woodDark, [0, .58, 0], [0, .77, .16], .03); bell(g, [0, .76, .2], .31); }, r: [.05, 0, 0] },
  smoker: { side: 'R', rest: [-1.1, 0, -.2], style: 'throw', put: g => { A(g, 'cyl', P.bronze, [0, .06, .06], [.13, .18, .13]); A(g, 'cone', P.ironDark, [0, .2, .08], [.13, .14, .13], [.4, 0, 0]); A(g, 'box', P.leatherDark, [0, .05, -.05], [.1, .16, .07]); A(g, 'cyl', K.glow(P.ember), [0, 0, .127], [.05, .02, .05], [PI / 2, 0, 0]); for (const [y, z, s] of [[.32, .13, .07], [.4, .1, .09], [.5, .13, .06]]) A(g, 'rock', P.wool, [0, y, z], [s, s, s]); } },
  shovel: { side: 'R', rest: [-.8, 0, -.18], put: g => shovel(g), r: [.22, 1.05, 0] },
  lantern:{ side: 'L', rest: [-1.25, 0, .25], put: (g, c, o) => { seg(g, P.woodDark, [0, -.05, -.05], [0, .07, .16], .032); lantern(g, [0, .03, .15], 1.3, o.light); } },
  // nur Fusionen
  mirror: { side: 'L', rest: [-.95, 0, .45], r: [0, .7, 0], put: g => { A(g, 'cyl', P.ironDark, [0, 0, .04], [.52, .04, .52], [PI / 2, 0, 0]); A(g, 'cyl', old(P.ghost, .12), [0, 0, .055], [.43, .035, .43], [PI / 2, 0, 0]); A(g, 'box', P.bone, [-.05, .05, .076], [.05, .3, .02], [0, 0, -.6]); A(g, 'box', P.bone, [.06, -.02, .076], [.024, .24, .02], [0, 0, -.6]); for (let i = 0; i < 6; i++) A(g, 'ball', P.bronze, [Math.cos(i * PI / 3) * .24, Math.sin(i * PI / 3) * .24, .06], [.05, .05, .04]); } },
  spikes: { side: 'L', rest: [-.9, 0, .4], r: [0, .6, 0], put: (g, c) => { part(g, [0, -.04, .05], [0, 0, 0], .95, h => shield(h, c[0], c[1])); for (const [x, y] of [[-.17, .22], [.17, .22], [-.17, -.05], [.17, -.05], [0, -.27], [0, .09]]) A(g, 'cone', P.iron, [x, y, .2], [.055, .32, .055], [PI / 2, 0, 0]); } },
  tomb:   { side: 'L', rest: [-.9, 0, .42], r: [0, .7, 0], put: g => { A(g, 'box', P.stone, [0, -.08, .05], [.42, .58, .1]); A(g, 'cyl', P.stone, [0, .21, .05], [.42, .1, .42], [PI / 2, 0, 0]); A(g, 'box', P.stoneDark, [0, .12, .105], [.05, .36, .03]); A(g, 'box', P.stoneDark, [0, .19, .105], [.22, .05, .03]); for (const y of [-.14, -.21]) A(g, 'box', P.stoneDark, [0, y, .102], [.26, .024, .02]); A(g, 'box', P.moss, [-.12, -.33, .06], [.2, .1, .12]); A(g, 'box', P.moss, [.13, .36, .05], [.12, .06, .11], [0, 0, -.6]); } },
  hive:   { side: 'L', rest: [-.9, 0, .45], r: [0, .75, 0], put: g => { A(g, 'cyl', P.ironDark, [0, 0, .03], [.56, .05, .56], [PI / 2, .39, 0]); A(g, 'cyl', old(P.straw, .25), [0, 0, .05], [.49, .05, .49], [PI / 2, .39, 0]); for (const [x, y, l] of [[0, 0, 1], [.13, .075, 0], [-.13, .075, 0], [.13, -.075, 1], [-.13, -.075, 0], [0, .15, 0], [0, -.15, 0]]) { A(g, 'cyl', P.leatherDark, [x, y, .075], [.13, .03, .13], [PI / 2, 0, 0]); A(g, 'cyl', l ? P.honey : P.black, [x, y, .085], [.09, .03, .09], [PI / 2, 0, 0]); } } },
  cauldron: { side: 'L', rest: [-1.1, 0, .1], r: [0, 0, 0], put: g => { const y = -.17, z = .13, x = -.1; A(g, 'ball', P.ironDark, [x, y, z], [.4, .34, .4]); A(g, 'cyl', P.iron, [x, y + .13, z], [.38, .045, .38]); A(g, 'cyl', P.black, [x, y + .15, z], [.32, .03, .32]); for (const [a, b, s] of [[.06, .04, .11], [-.08, -.03, .08], [0, -.1, .06]]) A(g, 'cyl', K.glow(P.ember), [x + a, y + .162, z + b], [s, .02, s]); seg(g, P.ironDark, [x - .19, y + .13, z], [x, y + .3, z], .025); seg(g, P.ironDark, [x + .19, y + .13, z], [x, y + .3, z], .025); for (const a of [-.17, .02, .2]) A(g, 'cone', P.black, [x + a, y + .04, z + .16 - Math.abs(a) * .5], [.07, .2, .05], [PI, 0, 0]); [[.0, .4, .12], [.06, .52, .15], [-.02, .67, .11]].forEach(([a, h, s]) => A(g, 'rock', P.cloth, [x + a, y + h, z], [s, s, s])); } },
  ladle:  { side: 'R', rest: [-.8, 0, -.3], r: [.25, 0, 0], put: g => { A(g, 'cyl', P.woodDark, [0, .2, 0], [.036, .75, .036]); A(g, 'cyl', P.ironDark, [0, .6, .04], [.17, .1, .17]); A(g, 'cyl', K.glow(P.ember), [0, .652, .04], [.12, .02, .12]); } },
  xbow:   { side: 'R', rest: [-1.2, 0, .25], also: [-1.45, 0, -.35], style: 'shoot', put: g => { const x = .05, y = .02; A(g, 'box', P.woodDark, [x, y, .16], [.09, .11, .8]); A(g, 'box', P.wood, [x, y - .03, -.22], [.08, .19, .16]); A(g, 'box', P.ironDark, [x, y, .5], [.13, .14, .1]); for (const s of [-1, 1]) { seg(g, P.iron, [x, y + .02, .53], [x + s * .28, y + .04, .46], .06); seg(g, P.iron, [x + s * .28, y + .04, .46], [x + s * .47, y + .05, .3], .045); seg(g, P.linen, [x + s * .47, y + .05, .3], [x, y + .07, .02], .022); A(g, 'cyl', P.ironDark, [x + s * .08, y - .01, -.06], [.12, .03, .12], [0, 0, PI / 2]); } seg(g, P.wood, [x, y + .08, .02], [x, y + .08, .72], .036); A(g, 'cone', P.iron, [x, y + .08, .8], [.1, .24, .1], [PI / 2, 0, 0]); } },
  sting:  { side: 'R', rest: [-1.2, 0, -.3], r: [1.35, 0, .12], put: g => { A(g, 'cyl', P.leatherDark, [0, 0, 0], [.05, .13, .05]); A(g, 'ball', P.honey, [0, .09, 0], [.1, .09, .1]); A(g, 'cone', P.black, [0, .38, 0], [.055, .56, .055]); } },
  stingL: { side: 'L', rest: [-.8, 0, .45], r: [1.45, 0, -.2], put: g => W.sting.put(g) },
  handLong: { side: 'R', rest: [-1.0, 0, -.35], r: [.8, 0, .15], put: g => { A(g, 'cyl', P.leatherDark, [0, 0, 0], [.04, .13, .04]); A(g, 'ring', P.bronze, [0, .1, 0], [.12, .12, .4]); A(g, 'box', P.iron, [0, .38, 0], [.045, .44, .026]); A(g, 'cone', P.iron, [0, .64, 0], [.13, .16, .03]); } },
  handShort: { side: 'L', rest: [-.65, 0, .45], r: [1.3, 0, -.25], put: g => { A(g, 'cyl', P.leatherDark, [0, 0, 0], [.04, .12, .04]); A(g, 'ring', P.bronze, [0, .1, 0], [.11, .11, .4]); A(g, 'box', P.iron, [0, .22, 0], [.05, .16, .026]); A(g, 'cone', P.iron, [0, .36, 0], [.17, .16, .03]); } },
  rod:    { side: 'R', rest: [-1.5, 0, -.35], also: [-.3, 0, .35], style: 'ring', r: [.06, 0, 0], put: g => { A(g, 'cyl', P.woodDark, [0, .15, 0], [.042, 1.3, .042]); for (const [y, s] of [[.5, .2], [.62, .16], [.74, .12]]) { A(g, 'cyl', P.bronze, [0, y, 0], [s, .035, s]); } A(g, 'cyl', P.ironDark, [0, .86, 0], [.05, .3, .05]); for (const s of [-1, 1]) { seg(g, P.iron, [0, .82, 0], [0, .98, s * .13], .032); seg(g, P.iron, [0, .98, s * .13], [0, 1.2, s * .09], .028); } A(g, 'rock', K.glow(P.ghost), [0, 1.08, 0], [.12, .15, .12]); seg(g, K.glow(P.ghost), [0, 1.12, 0], [.03, 1.22, .06], .022); seg(g, K.glow(P.ghost), [.03, 1.22, .06], [-.02, 1.3, .02], .022); } },
  banner: { side: 'R', rest: [-.95, 0, -.2], also: [-.25, 0, .35], style: 'ring', put: (g, c) => { A(g, 'cyl', P.woodDark, [0, .42, 0], [.045, 1.75, .045]); A(g, 'cone', P.iron, [0, 1.41, 0], [.06, .24, .13]); A(g, 'cyl', P.woodDark, [0, 1.22, -.24], [.035, .66, .035], [PI / 2, 0, 0]); A(g, 'box', P.blood, [0, .9, -.15], [.026, .62, .27]); A(g, 'box', c[1], [0, .9, -.42], [.026, .62, .27]); for (const z of [-.08, -.22, -.35, -.49]) A(g, 'cone', z > -.28 ? P.blood : c[1], [0, .54, z], [.026, .16, .135], [PI, 0, 0]); A(g, 'cyl', P.bronze, [0, .95, -.285], [.24, .034, .24], [0, 0, PI / 2]); A(g, 'box', P.leatherDark, [0, .95, -.285], [.04, .13, .05]); bell(g, [0, 1.2, .09], .15); }, r: [.04, 0, 0] },
  dipper: { side: 'R', rest: [-.75, 0, -.1], also: [-.95, 0, -.55], style: 'thrust', r: [.32, 0, 0], put: g => { spear(g, { top: 1.32 }); for (const [y, s] of [[1.0, .15], [1.07, .2], [1.14, .21], [1.21, .16]]) A(g, 'cyl', P.wood, [0, y, 0], [s, .036, s]); A(g, 'cyl', P.honey, [0, 1.1, 0], [.15, .22, .15]); for (const [x, z, l] of [[.07, .03, .2], [-.05, .07, .28], [-.02, -.08, .16]]) A(g, 'cone', P.honey, [x, 1.0 - l / 2, z], [.055, l, .055], [PI, 0, 0]); } },
  bonespear: { side: 'R', rest: [-.75, 0, -.1], also: [-.95, 0, -.55], style: 'thrust', r: [.32, 0, 0], put: g => { spear(g, { top: 1.2, head: false }); A(g, 'cone', P.bone, [0, 1.36, 0], [.09, .42, .09]); skull(g, [0, 1.06, .03], 1.25); for (const s of [-1, 1]) { seg(g, P.boneDark, [0, .86, 0], [0, .95, s * .15], .032); seg(g, P.boneDark, [0, .95, s * .15], [0, 1.1, s * .2], .026, 'cone'); seg(g, P.boneDark, [0, .74, 0], [0, .82, s * .13], .03); } } },
  hourglass: { side: 'R', rest: [-1.05, 0, -.2], also: [-.95, 0, .3], style: 'ring', r: [.05, 0, 0], put: g => { A(g, 'cyl', P.woodDark, [0, .02, 0], [.045, .95, .045]); A(g, 'cyl', P.bronze, [0, .5, 0], [.32, .045, .32]); A(g, 'cyl', P.bronze, [0, .95, 0], [.32, .045, .32]); A(g, 'cone', K.glow(P.honey), [0, .59, 0], [.2, .13, .2]); A(g, 'cone', P.boneDark, [0, .63, 0], [.24, .2, .24]); A(g, 'cone', P.boneDark, [0, .83, 0], [.24, .2, .24], [PI, 0, 0]); A(g, 'cyl', K.glow(P.honey), [0, .8, 0], [.19, .05, .19]); A(g, 'cyl', K.glow(P.honey), [0, .73, 0], [.045, .1, .045]); for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3 + .5; A(g, 'cyl', P.woodDark, [Math.cos(a) * .135, .725, Math.sin(a) * .135], [.028, .44, .028]); } } },
  needle: { side: 'R', rest: [-.7, 0, -.25], r: [.4, 0, 0], put: g => { A(g, 'cyl', P.iron, [0, .16, 0], [.04, .8, .04]); A(g, 'cone', P.iron, [0, .68, 0], [.05, .26, .05]); A(g, 'ring', P.iron, [0, -.28, 0], [.1, .18, .3]); const c = [[0, -.3, 0], [.05, -.42, -.08], [.0, -.36, -.2], [-.05, -.2, -.24]]; for (let i = 0; i < 3; i++) seg(g, P.blood, c[i], c[i + 1], .022); } },
  censer: { side: 'L', rest: [-1.3, 0, .3], r: [0, 0, 0], put: g => { chain(g, [0, -.02, .04], [0, -.27, .06], 4); A(g, 'ball', P.bronze, [0, -.36, .06], [.18, .16, .18]); A(g, 'cyl', K.glow(P.madness), [0, -.32, .06], [.185, .03, .185]); A(g, 'cone', P.bronze, [0, -.27, .06], [.14, .08, .14]); for (const [x, y, z, s] of [[.07, -.14, .06, .1], [.1, -.02, .1, .13], [.04, .12, .08, .11]]) A(g, 'rock', old(P.madness, .35), [x, y, z], [s, s, s]); } },
  baton:  { side: 'R', rest: [-2.2, 0, -.4], style: 'throw', r: [.35, 0, .1], put: g => { A(g, 'cyl', P.bone, [0, .17, 0], [.03, .44, .03]); bell(g, [0, .43, .03], .13); } },
  handbell: { side: 'L', rest: [-1.5, 0, .5], r: [0, 0, 0], put: g => { A(g, 'cyl', P.woodDark, [0, 0, 0], [.045, .13, .045]); bell(g, [0, -.05, 0], .21); } },
};

// ---------- Klassen: r/l = Priorität in rechter/linker Hand, höhere gewinnt; Verlierer kommt über stow auf den Rücken oder an den Gürtel ----------
const CL = {
  wache: { hat: 'kettle', hatP: 7, R: 'sword', r: 2, L: 'shield', l: 9,
    wear: (j, c) => { mantle(j.torso, P.ironDark, .42); plate(j.torso); A(j.torso, 'box', c, [0, -.13, .13], [.15, .28, .03]); pauldron(j.torso, P.iron, -1, .95); pouch(j.torso, -.12); },
    stow: { shield: (j, c) => part(j.torso, [0, .1, -.2], [0, PI, 0], .95, g => shield(g, c[0], c[1])), sword: j => part(j.torso, [.2, -.02, 0], [2.6, 0, 0], .9, g => blade(g, .5, .055)) } },
  bogen: { hat: 'cap', hatP: 1, L: 'bow', l: 8, r: 7, back: (j, c) => quiver(j.torso, c),
    wear: (j, c) => { mantle(j.torso, old(P.leather, .2), .42); strap(j.torso); for (const a of ['armL', 'armR']) A(j[a], 'cyl', P.leather, [0, -.25, 0], [.09, .14, .09]); pouch(j.torso, .11); },
    stow: { bow: j => part(j.torso, [0, .15, -.25], [0, PI / 2, .5], .95, g => { const pts = [[0, .58, -.1], [0, .3, .02], [0, -.3, .02], [0, -.58, -.1]]; for (let i = 0; i < 3; i++) seg(g, P.wood, pts[i], pts[i + 1], .042); seg(g, P.linen, pts[0], pts[3], .02); }) } },
  assa: { hat: 'hood', hatP: 6, R: 'dagR', r: 5, L: 'dagL', l: 3, dark: .36, back: (j, c) => cape(j.torso, c, .56, .44),
    wear: (j, c) => { mantle(j.torso, c, .46); strap(j.torso, -1); A(j.torso, 'cyl', P.leatherDark, [0, .08, 0], [.26 * B, .05, .23]); },
    stow: { dagR: j => part(j.torso, [-.05, .02, .13], [0, 0, 2.2], .85, g => dagger(g)), dagL: j => part(j.torso, [.2, .02, .02], [2.8, 0, 0], .85, g => dagger(g)) } },
  speer: { hat: 'nasal', hatP: 3, R: 'spear', r: 8, l: 5,
    wear: (j, c) => { mantle(j.torso, P.ironDark, .42); A(j.torso, 'taper', P.leather, [0, .2, .005], [.32 * B, .3, .25], [PI, 0, 0]); for (const y of [.12, .19, .26]) for (const x of [-.07, 0, .07]) A(j.torso, 'box', P.ironDark, [x, y, .115], [.05, .05, .03]); for (const z of [-1, 1]) A(j.torso, 'box', c, [0, -.13, z * .125], [.16, .28, .03]); },
    stow: { spear: j => part(j.torso, [0, .1, -.2], [0, 0, .5], .75, g => spear(g)) } },
  alch: { hat: 'goggles', hatP: 2, R: 'flask', r: 4, back: j => bottles(j.torso),
    wear: (j, c) => { robe(j.torso, c, .26, .4); mantle(j.torso, c, .42); A(j.torso, 'box', P.leatherDark, [0, .04, .125], [.21, .5, .035]); A(j.torso, 'box', P.black, [.04, -.1, .14], [.09, .1, .02], [0, 0, .5]); for (const x of [-.08, 0, .08]) A(j.torso, 'cyl', old(x ? P.poison : P.ember, .3), [x, .06, .155], [.04, .1, .04]); },
    stow: { flask: j => flask(j.torso, [.2, -.04, .06], .95, P.ember) } },
  glocke: { hat: 'tonsure', hatP: 0, R: 'bells', r: 6, dark: .3,
    wear: (j, c) => { robe(j.torso, c, .35, .42); mantle(j.torso, c, .44); seg(j.torso, P.linen, [.06, .05, .125], [.08, -.24, .16], .03); A(j.torso, 'box', P.leatherDark, [0, .05, .125], [.1, .56, .03]); },
    stow: { bells: j => bell(j.torso, [0, .34, -.27], .28) } },
  imker: { hat: 'wicker', hatP: 5, R: 'smoker', r: 1, dark: .2, back: j => skep(j.torso, [0, .07, -.31], 1),
    wear: (j, c) => { robe(j.torso, old(P.linen, .45), .24, .4); mantle(j.torso, old(P.linen, .5), .42); strap(j.torso); for (const a of ['armL', 'armR']) A(j[a], 'cyl', P.leatherDark, [0, -.27, 0], [.1, .15, .1]); }, stow: {} },
  toten: { hat: 'broad', hatP: 4, R: 'shovel', r: 5.5, L: 'lantern', l: 4, dark: .28,
    wear: (j, c) => { robe(j.torso, c, .32, .4); mantle(j.torso, c, .47); A(j.torso, 'box', P.leatherDark, [0, -.1, .145], [.09, .32, .04]); for (const y of [.1, .18, .26]) A(j.torso, 'box', P.boneDark, [.03, y, .12], [.028, .028, .028]); },
    stow: { shovel: j => part(j.torso, [0, .1, -.22], [0, 0, .55], .85, g => shovel(g, .5)), lantern: j => lantern(j.torso, [.24, .03, .03], .95) } },
};
const beak = (H, c = P.boneDark) => { A(H, 'ball', c, [0, .06, .03], [.15, .17, .13]); A(H, 'cone', c, [0, .005, .24], [.13, .4, .13], [PI / 2 + .38, 0, 0]); A(H, 'cyl', P.leatherDark, [0, .05, .11], [.145, .035, .145], [PI / 2 + .38, 0, 0]); for (const a of [-1, 1]) { A(H, 'cyl', P.bronze, [a * .042, .085, .085], [.06, .03, .06], [PI / 2, 0, 0]); A(H, 'cyl', K.glow(P.poison), [a * .042, .085, .098], [.036, .02, .036], [PI / 2, 0, 0]); } };
// Flughaut: Stoffbahnen vom Punkt a zur Kante b-c
const web = (T, a, b, c, col) => { const e = new V3(...c).sub(new V3(...b)), w = e.length() / 5; for (let i = 0; i < 5; i++) { const l = b.map((v, k) => v + (c[k] - v) * (i + .5) / 5), m = seg(T, col, a, l, 1, 'box'), y = new V3(...l).sub(new V3(...a)).normalize(), x = e.clone().addScaledVector(y, -e.dot(y)).normalize(); m.scale.x = w * 1.2; m.scale.z = .022; m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y))); } };
const eyes = (H, c, z = .1) => { for (const a of [-1, 1]) A(H, 'box', K.glow(c), [a * .032, .085, z], [.028, .022, .02]); };
const clock = (g, s) => { A(g, 'cyl', P.bronze, [0, 0, 0], [s, .04, s], [PI / 2, 0, 0]); A(g, 'cyl', P.bone, [0, 0, .012], [s * .86, .04, s * .86], [PI / 2, 0, 0]); for (let i = 0; i < 12; i++) { const a = i * PI / 6; A(g, 'box', P.black, [Math.sin(a) * s * .35, Math.cos(a) * s * .35, .03], [i % 3 ? .02 : .028, s * (i % 3 ? .08 : .13), .02], [0, 0, -a]); } A(g, 'box', P.black, [-.006, s * .13, .036], [.028, s * .3, .02]); A(g, 'box', P.blood, [.008, s * .1, .042], [.024, s * .22, .02], [0, 0, -.12]); };

// ---------- Fusionen: Abweichungen von der Grundregel und eigenes Merkmal ----------
const FU = {
  'wache+bogen': { drop: ['shield'], noBack: ['bogen'], extra: (j, c) => { quiver(j.torso, c[1], -.2); part(j.torso, [.05, .1, -.25], [-.08, 0, 0], 1, g => { A(g, 'box', P.woodDark, [0, 0, 0], [.6, 1, .05]); for (const s of [-1, 1]) A(g, 'box', s < 0 ? c[0] : c[1], [s * .16, 0, -.02], [.25, .94, .05]); A(g, 'box', P.wood, [0, 0, -.045], [.09, 1.03, .06]); for (const y of [-.42, .42]) A(g, 'box', P.ironDark, [0, y, -.03], [.61, .045, .06]); }); } },
  'wache+assa': { L: 'mirror', hat: 'helm', extra: (j, c) => { A(j.head, 'ball', c[1], [0, .1, -.05], [.25, .25, .23]); A(j.head, 'cone', c[1], [0, .16, -.15], [.17, .24, .15], [-1.2, 0, 0]); } },
  'wache+speer': { L: 'spikes', drop: ['sword', 'shield'], extra: j => { for (let i = -2; i <= 2; i++) part(j.torso, [i * .05, .12, -.2], [-.15, 0, -i * .3], .72, g => spear(g, { top: 1.0, bottom: -.3 })); for (const s of [-1, 1]) for (const z of [-.05, .05]) A(j.torso, 'cone', P.iron, [s * .27, .42, z], [.045, .17, .045], [0, 0, -s * .7]); } },
  'wache+alch': { L: 'cauldron', R: 'ladle', drop: ['sword', 'flask'], noBack: ['alch'], body: { sleeves: P.leatherDark }, extra: j => { for (const [x, y] of [[-.1, .28], [.07, .2], [-.02, .12]]) A(j.torso, 'cone', P.black, [x, y, .14], [.07, .2, .04], [PI, 0, 0]); } },
  'wache+glocke': { R: 'hammer', L: null, drop: ['sword', 'shield', 'bells'], noWear: ['wache', 'glocke'], noCape: 1, rest: { armR: [-.6, 0, -.75], armL: [-.35, 0, .75] }, extra: (j, c) => { const T = j.torso, m = old(P.bronze, .12); A(T, 'dome', m, [0, .24, 0], [.42, .3, .4]); A(T, 'taper', m, [0, .05, 0], [.6, .42, .56]); A(T, 'taper', m, [0, -.2, 0], [.72, .1, .68]); A(T, 'cyl', P.rust, [0, -.11, 0], [.59, .035, .55]); A(T, 'cyl', P.rust, [0, .2, 0], [.44, .035, .41]); A(T, 'box', P.ironDark, [.1, -.08, .26], [.024, .2, .03], [-.2, 0, .3]); for (const s of [-1, 1]) A(T, 'ring', P.ironDark, [s * .13, .36, 0], [.12, .14, .3]); A(T, 'ball', P.ironDark, [0, -.32, 0], [.15, .18, .15]); A(T, 'box', c[0], [0, .1, .245], [.12, .16, .03], [-.18, 0, 0]); bell(j.handL, [0, .02, 0], .2); } },
  'wache+imker': { L: 'hive', hat: 'mask', drop: ['smoker', 'shield'], noBack: ['imker'], extra: j => { const H = j.head; A(H, 'dome', P.iron, [0, .14, 0], [.22, .2, .23]); A(H, 'taper', P.ironDark, [0, .15, 0], [.38, .045, .4]); part(j.torso, [0, .23, .14], [0, 0, 0], 1, g => { for (const [x, y, l] of [[-.07, .05, 1], [.03, .06, 0], [-.02, -.03, 1], [.08, -.02, 0]]) { A(g, 'cyl', P.black, [x, y, 0], [.085, .03, .085], [PI / 2, 0, 0]); if (l) A(g, 'cyl', K.glow(P.honey), [x, y, .012], [.045, .02, .045], [PI / 2, 0, 0]); } }); for (const s of [-1, 1]) skep(j.torso, [s * .24, .33, -.04], .5); swarm(j.torso, 9, P.honey, P.black, .46, .85); } },
  'wache+toten': { L: 'tomb', R: 'shovel', drop: ['shield'], extra: j => { A(j.torso, 'box', P.moss, [-.2, .4, -.02], [.14, .05, .14], [0, .4, .3]); A(j.torso, 'box', P.mud, [.17, .4, .02], [.12, .05, .12], [0, .3, -.3]); A(j.head, 'box', P.moss, [.06, .19, .03], [.1, .06, .1], [0, .4, -.5]); } },
  'bogen+assa': { opt: { fletch: P.black, wood: P.leatherDark }, extra: (j, c) => { eyes(j.head, P.ghost); for (const s of [-1, 1]) A(j.torso, 'taper', c[1], [s * .24, .06, -.09], [.2, .66, .08], [.1, 0, s * .32]); } },
  'bogen+speer': { R: 'xbow', L: null, drop: ['bow', 'spear'], noBack: ['bogen'], extra: j => { part(j.torso, [0, .15, -.23], [0, 0, .3], 1, g => { A(g, 'box', P.leather, [0, -.05, 0], [.3, .36, .16]); A(g, 'box', P.ironDark, [0, .1, 0], [.32, .04, .18]); for (const x of [-.09, 0, .09]) { seg(g, P.wood, [x, 0, 0], [x, .42, 0], .036); A(g, 'cone', P.iron, [x, .48, 0], [.085, .18, .085]); } }); pauldron(j.torso, P.iron, 1, 1.15); } },
  'bogen+alch': { opt: { tip: P.ember, fletch: P.blood }, drop: ['flask'], noBack: ['alch'], extra: (j, c) => { part(j.torso, [.12, .06, -.24], [0, 0, PI / 2 - .2], 1, g => { A(g, 'cyl', P.woodDark, [0, 0, 0], [.25, .34, .25]); for (const y of [-.11, .11]) A(g, 'cyl', P.ironDark, [0, y, 0], [.262, .035, .262]); A(g, 'cyl', P.black, [0, 0, 0], [.256, .06, .256]); }); for (const x of [-.13, .15]) { A(j.torso, 'cyl', P.leather, [x, -.05, .14], [.09, .13, .09]); seg(j.torso, P.linen, [x, .01, .14], [x + .02, .07, .16], .02); A(j.torso, 'ball', K.glow(P.ember), [x + .02, .08, .16], [.03, .03, .03]); } } },
  'bogen+glocke': { drop: ['bells'], extra: j => { hold(j, 'L', W.bow.rest, g => { bell(g, [0, .56, -.02], .17); bell(g, [0, -.3, .13], .17); bell(g, [0, .3, .12], .13); }, W.bow.r); bell(j.torso, [.15, .3, -.26], .28); for (const x of [-.12, 0, .12]) bell(j.torso, [x, -.03, .17], .085); } },
  'bogen+imker': { hat: 'mask', opt: { tip: P.honey, wood: old(P.honey, .35) }, drop: ['smoker'], noBack: ['imker'], extra: (j, c) => { const H = j.head, h = old(P.honey, .1); A(H, 'cyl', h, [0, .17, 0], [.22, .05, .22]); for (let i = 0; i < 7; i++) { const a = i * PI * 2 / 7; A(H, 'cone', h, [Math.sin(a) * .098, .245, Math.cos(a) * .098], [.055, .13, .04], [0, a, 0]); } skep(j.torso, [.17, .0, -.27], .66); part(j.torso, [0, -.02, -.2], [.55, 0, 0], 1, g => { for (let i = 0; i < 4; i++) A(g, 'cyl', i % 2 ? P.black : h, [0, -.06 - i * .085, 0], [.27 - i * .05, .088, .24 - i * .045]); }); swarm(j.torso, 4, P.honey, P.linen, .42, .9); } },
  'bogen+toten': { opt: { tip: P.ghost, wood: P.boneDark, light: P.ghost }, drop: ['lantern'], extra: j => { lantern(j.torso, [.25, .05, .04], 1.2, P.ghost); eyes(j.head, P.ghost, .085); for (const [x, y, z, s] of [[-.33, .35, -.15, .08], [-.38, .5, -.2, .05], [.33, .4, -.22, .06]]) { A(j.torso, 'ball', K.glow(P.ghost), [x, y, z], [s, s, s]); A(j.torso, 'cone', K.glow(P.ghost), [x, y + s * .8, z - .01], [s * .7, s * 1.5, s * .7]); } } },
  'assa+speer': { hat: 'none', noBack: ['assa'], noCape: 1, drop: ['dagR', 'dagL'], extra: (j, c) => { const H = j.head, T = j.torso; HAT.nasal(H); A(H, 'cone', P.ironDark, [0, .08, .13], [.17, .2, .13], [PI / 2 + .25, 0, 0]); for (const s of [-1, 1]) { seg(H, P.boneDark, [s * .07, .16, -.02], [s * .13, .24, -.16], .05); seg(H, P.boneDark, [s * .13, .24, -.16], [s * .12, .36, -.29], .042, 'cone'); A(H, 'box', K.glow(P.ember), [s * .05, .1, .11], [.03, .02, .025]); } for (let i = 0; i < 4; i++) A(H, 'cone', P.blood, [0, .24 - i * .05, -.05 - i * .055], [.03, .12, .08], [-.5 - i * .3, 0, 0]);
    for (const s of [-1, 1]) { const o = [s * .12, .36, -.14], tip = [[s * .4, .62, -.3], [s * .62, .3, -.36], [s * .5, -.02, -.34], [s * .26, -.22, -.28]]; seg(T, P.leatherDark, o, tip[0], .045); tip.slice(1).forEach(t => seg(T, P.leatherDark, tip[0], t, .036)); const root = [s * .1, 0, -.16];
      web(T, tip[0], tip[1], tip[2], P.blood); web(T, tip[0], tip[2], tip[3], old(P.blood, .2)); web(T, tip[0], tip[3], root, P.blood); web(T, tip[0], root, o, old(P.blood, .2)); } } },
  'assa+alch': { hat: 'broad', R: 'dagR', L: null, drop: ['flask', 'dagL'], noWear: ['alch'], noBack: ['alch'], opt: {}, rest: { armL: [-1.15, 0, .35] }, extra: (j, c) => { beak(j.head); robe(j.torso, c[0], .36, .44); hold(j, 'L', [-1.15, 0, .35], g => flask(g, [0, .06, .02], 1.35, P.poison)); for (const x of [-.12, 0, .12]) flask(j.torso, [x, .0, .17], .62, x ? P.poison : P.blood, false); A(j.torso, 'box', c[1], [0, -.2, .17], [.1, .36, .03]); } },
  'assa+glocke': { R: 'handLong', L: 'handShort', drop: ['dagR', 'dagL', 'bells'], extra: (j, c) => { part(j.torso, [0, .2, .15], [-.05, 0, 0], 1, g => clock(g, .27)); part(j.torso, [0, .42, -.24], [0, 0, 0], 1, g => clock(g, .62)); for (const x of [-.16, -.05, .06, .17]) bell(j.torso, [x, -.04, .18 - Math.abs(x) * .2], .1); eyes(j.head, P.lantern); } },
  'assa+imker': { R: 'sting', L: 'stingL', hat: 'mask', noWear: ['imker'], noBack: ['assa', 'imker'], noCape: 1, drop: ['dagR', 'dagL', 'smoker'], extra: j => { const T = j.torso, H = j.head, h = old(P.honey, .12); A(H, 'dome', P.black, [0, .14, 0], [.22, .15, .22]); for (const s of [-1, 1]) { seg(H, P.black, [s * .05, .2, .04], [s * .1, .34, .1], .028); seg(H, P.black, [s * .1, .34, .1], [s * .13, .36, .22], .026); A(H, 'ball', P.black, [s * .075, .1, .085], [.07, .09, .06]); } for (let i = 0; i < 4; i++) A(T, 'cyl', i % 2 ? P.black : h, [0, .1 + i * .06, .003], [(.27 + i * .02) * B, .062, .25]);
    part(T, [0, .02, -.12], [.9, 0, 0], 1, g => { for (let i = 0; i < 6; i++) A(g, 'cyl', i % 2 ? P.black : h, [0, -.05 - i * .075, 0], [[.22, .28, .29, .25, .19, .12][i], .078, [.22, .28, .29, .25, .19, .12][i]]); A(g, 'cone', P.black, [0, -.57, 0], [.07, .22, .07], [PI, 0, 0]); }); for (const s of [-1, 1]) for (const [y, up, out, l, w] of [[.32, .75, .75, .72, .22], [.24, .3, .6, .52, .17]]) part(T, [s * .07, y, -.13], [up, -s * out, 0], 1, g => { A(g, 'ball', P.linen, [0, 0, -l / 2], [w, .025, l]); A(g, 'box', P.leatherDark, [0, .004, -l * .42], [.026, .03, l * .8]); }); } },
  'assa+toten': { opt: { light: P.madness }, R: 'dagR', drop: ['dagL', 'shovel'], extra: (j, c) => { eyes(j.head, P.madness); const T = j.torso, b = P.black; for (const [x, y, z, s, r] of [[-.26, .3, -.3, 1, .25], [.27, .24, -.32, .85, -.3]]) part(T, [x, y, z], [0, 0, r], s, g => { A(g, 'taper', b, [0, .0, 0], [.34, .56, .12]); tatter(g, b, -.3, .34, 0); A(g, 'ball', b, [0, .38, .02], [.18, .21, .17]); for (const a of [-1, 1]) { A(g, 'box', K.glow(P.madness), [a * .035, .39, .1], [.032, .02, .02]); seg(g, b, [a * .1, .2, .02], [a * .27, .08, .2], .055); } }); } },
  'speer+alch': { R: 'rod', drop: ['spear', 'flask'], noBack: ['alch'], hat: 'goggles', extra: j => { part(j.torso, [0, .14, -.23], [0, 0, 0], 1, g => { A(g, 'box', P.woodDark, [0, -.13, 0], [.42, .05, .2]); for (const s of [-1, 1]) { A(g, 'cyl', P.ironDark, [s * .11, .06, 0], [.09, .4, .09]); for (let i = 0; i < 4; i++) A(g, 'cyl', P.bronze, [s * .11, -.04 + i * .075, 0], [.17, .038, .17]); A(g, 'ball', P.bronze, [s * .11, .32, 0], [.12, .12, .12]); } seg(g, K.glow(P.ghost), [-.11, .37, 0], [-.02, .45, 0], .022); seg(g, K.glow(P.ghost), [-.02, .45, 0], [.03, .38, 0], .022); seg(g, K.glow(P.ghost), [.03, .38, 0], [.11, .37, 0], .022); }); seg(j.torso, P.bronze, [-.11, .15, -.2], [-.24, .3, -.05], .028); } },
  'speer+glocke': { R: 'banner', drop: ['spear', 'bells'], extra: (j, c) => { part(j.torso, [.18, .02, .1], [0, 0, 0], 1, g => { seg(g, P.boneDark, [0, 0, 0], [.02, -.1, .08], .055); seg(g, P.boneDark, [.02, -.1, .08], [.02, -.08, .2], .085); A(g, 'cyl', P.bronze, [.02, -.075, .21], [.12, .035, .12], [PI / 2 - .2, 0, 0]); }); cape(j.torso, P.blood, .62, .5); seg(j.head, P.blood, [0, .25, -.02], [0, .37, -.1], .06); seg(j.head, P.blood, [0, .37, -.1], [0, .26, -.26], .055, 'cone'); } },
  'speer+imker': { R: 'dipper', drop: ['spear', 'smoker'], noBack: ['imker'], extra: j => { part(j.torso, [0, .1, -.29], [0, 0, 0], 1, g => { A(g, 'ball', P.leather, [0, .05, 0], [.42, .44, .38]); A(g, 'cyl', P.leatherDark, [0, .25, 0], [.27, .06, .27]); A(g, 'cyl', P.honey, [0, .28, 0], [.23, .04, .23]); for (const [x, z, l] of [[.12, -.09, .24], [-.13, -.06, .32], [.0, -.16, .18]]) A(g, 'cone', P.honey, [x * 1.2, .27 - l / 2, z * 1.2], [.09, l, .07], [PI, 0, 0]); }); for (const [x, y, l] of [[-.11, .32, .22], [.1, .3, .3], [0, .1, .2]]) A(j.torso, 'cone', P.honey, [x, y - l / 2, .145], [.075, l, .04], [PI, 0, 0]); } },
  'speer+toten': { R: 'bonespear', drop: ['spear', 'lantern', 'shovel'], extra: j => { const T = j.torso; for (const [x, r, h] of [[-.17, .5, .5], [-.06, .18, .62], [.06, -.15, .56], [.17, -.5, .48]]) part(T, [x, .22, -.2], [-.12, 0, r], 1, g => { A(g, 'cyl', P.boneDark, [0, 0, 0], [.055, .4, .055]); A(g, 'cone', P.bone, [0, .2 + h * .25, 0], [.075, h * .5, .075]); }); for (const s of [-1, 1]) skull(T, [s * .23, .39, .03], 1.05); for (const y of [.12, .19, .26]) for (const s of [-1, 1]) seg(T, P.bone, [s * .015, y + .01, .15], [s * .14, y - .02, .11], .03); A(T, 'box', P.boneDark, [0, .19, .15], [.03, .22, .03]); } },
  'alch+glocke': { R: 'hourglass', drop: ['flask', 'bells'], extra: j => { A(j.head, 'cone', P.linen, [0, -.1, .09], [.15, .34, .09], [PI - .15, 0, 0]); part(j.torso, [.02, .16, .17], [0, 0, 0], 1, g => clock(g, .15)); for (const x of [-.15, .15]) bell(j.torso, [x, -.03, .14], .12); } },
  'alch+imker': { R: 'flask', L: 'censer', hat: 'mask', opt: { liquid: P.madness }, drop: ['smoker'], noBack: ['alch', 'imker'], extra: j => { const T = j.torso, H = j.head; eyes(H, P.madness, .115); part(T, [0, .16, -.22], [-.1, 0, 0], 1, g => { A(g, 'taper', P.straw, [0, -.06, 0], [.26, .46, .22]); A(g, 'cyl', P.leatherDark, [0, .04, 0], [.21, .06, .19]); for (let i = 0; i < 7; i++) { const x = (i - 3) * .085, h = .52 - Math.abs(i - 3) * .05; seg(g, P.straw, [x * .4, .1, 0], [x * 1.15, h, (i % 2 - .5) * .1], .03); A(g, 'cone', i % 2 ? P.black : old(P.straw, .1), [x * 1.25, h + .07, (i % 2 - .5) * .12], [.075, .2, .075], [0, 0, -x]); } }); for (let i = 0; i < 6; i++) { const a = i * PI / 3; seg(H, i % 2 ? P.black : P.straw, [Math.sin(a) * .09, .15, Math.cos(a) * .09], [Math.sin(a) * .17, .27, Math.cos(a) * .17], .045, 'cone'); } } },
  'alch+toten': { R: 'needle', L: null, hat: 'goggles', drop: ['flask', 'lantern', 'shovel'], noBack: ['alch'], rest: { armL: [-1.1, 0, .35] }, extra: (j, c) => { const T = j.torso; hold(j, 'L', [-1.1, 0, .35], g => { seg(g, P.skinDead, [0, -.03, 0], [0, .2, .1], .075); A(g, 'ball', P.skinDead, [0, .24, .12], [.1, .11, .07]); for (const x of [-.03, 0, .03]) seg(g, P.skinDead, [x, .27, .13], [x * 1.4, .36, .15], .026); A(g, 'cyl', P.blood, [0, -.04, -.01], [.085, .04, .085]); }); for (const [x, y, w, h, k, r] of [[-.11, .24, .13, .13, P.skinDead, .2], [.1, .13, .12, .14, P.blood, -.2], [-.08, -.12, .16, .14, P.wool, .1], [.1, -.2, .13, .15, P.skinDead, -.15]]) { const z = y > 0 ? .135 : .165; A(T, 'box', old(k, .15), [x, y, z], [w, h, .03], [0, 0, r]); for (const d of [-.3, 0, .3]) A(T, 'box', P.black, [x + w * .5, y + d * h, z + .012], [.05, .02, .02], [0, 0, r]); } part(T, [0, .16, -.26], [0, 0, 0], 1, g => { A(g, 'box', P.leatherDark, [0, -.02, 0], [.34, .34, .2]); seg(g, P.skinDead, [-.09, .1, 0], [-.15, .4, 0], .08); A(g, 'box', P.skinDead, [-.16, .44, .03], [.08, .08, .14]); seg(g, P.skinDead, [.08, .1, 0], [.13, .3, -.02], .07); A(g, 'ball', P.skinDead, [.15, .35, -.02], [.09, .11, .07]); skull(g, [.0, .22, -.02], 1.1); }); } },
  'glocke+imker': { R: 'baton', L: 'handbell', drop: ['bells', 'smoker'], noBack: ['imker'], extra: j => { part(j.torso, [0, .02, -.3], [0, 0, 0], 1, g => { A(g, 'box', P.woodDark, [0, -.1, 0], [.86, .05, .24]); skep(g, [-.29, 0, 0], .72); skep(g, [.29, 0, 0], .72); for (const x of [-.12, .12]) A(g, 'box', P.woodDark, [x, .12, 0], [.035, .5, .05]); A(g, 'box', P.woodDark, [0, .34, 0], [.34, .04, .24]); skep(g, [0, .41, 0], .8); }); swarm(j.torso, 9, P.honey, P.linen, .5, 1); } },
  'glocke+toten': { R: 'shovel', drop: ['bells'], extra: j => { part(j.torso, [0, 0, -.2], [0, 0, 0], 1, g => { for (const s of [-1, 1]) { A(g, 'box', P.woodDark, [s * .27, .42, 0], [.055, 1.0, .06]); seg(g, P.woodDark, [s * .27, .72, 0], [s * .1, .9, 0], .04); A(g, 'box', P.woodDark, [s * .14, 1.02, 0], [.42, .035, .32], [0, 0, -s * .5]); } A(g, 'box', P.woodDark, [0, .9, 0], [.62, .06, .07]); A(g, 'box', P.woodDark, [0, .02, 0], [.6, .05, .08]); bell(g, [0, .88, 0], .3, old(P.bronze, .25), K.glow(P.ghost)); }); } },
  'imker+toten': { R: null, L: 'lantern', hat: 'broad', hatCol: old(P.linen, .3), drop: ['smoker', 'shovel'], noWear: ['imker', 'toten'], noBack: ['imker'], noCape: 1, opt: { light: P.ghost }, style: 'throw', rest: { armR: [-1.2, 0, -.55] }, body: { coat: old(P.linen, .3), coat2: old(P.boneDark, .35), skin: P.skinDead }, extra: j => { const T = j.torso, H = j.head, v = old(P.linen, .08), w = old(P.linen, .25); robe(T, w, .38, .46); A(T, 'cyl', old(P.wicker, .3), [0, .06, 0], [.27 * B, .06, .24]); A(H, 'taper', v, [0, -.02, -.02], [.42, .3, .4]); A(H, 'taper', v, [0, -.32, -.1], [.52, .4, .36]); tatter(H, v, -.54, .5, -.18); tatter(H, v, -.2, .38, .12); eyes(H, P.ghost, .165); for (const s of [-1, 1]) { const a = [s * .07, .3, -.17], b = [s * .62, .52, -.34], c = [s * .56, .08, -.38], d = [s * .3, -.3, -.3]; web(T, a, b, c, P.boneDark); web(T, [s * .07, .12, -.17], c, d, old(P.linen, .3)); seg(T, P.leather, a, b, .045); seg(T, P.leather, a, c, .035); A(T, 'ball', P.black, [s * .4, .26, -.31], [.13, .13, .05], [0, s * .35, 0]); A(T, 'ball', P.blood, [s * .4, .26, -.31], [.07, .07, .07]); seg(H, P.boneDark, [s * .05, .26, .02], [s * .15, .42, .06], .034); for (const t of [.35, .7]) seg(H, P.boneDark, [s * (.05 + .1 * t), .26 + .16 * t, .03], [s * (.12 + .1 * t), .27 + .16 * t, .05], .024); } swarm(T, 9, P.boneDark, P.bone, .46, .95); } },
};

// ---------- Zusammenbau ----------
// Regeln: höhere Handpriorität gewinnt, der Bogen belegt beide Hände, höhere hatP trägt den Helm. FU darf alles überschreiben.
const plan = key => {
  const [a, b] = key.split('+'), f = FU[key] || {}, cl = (b ? [a, b] : [a]).map(k => [k, CL[k]]);
  const best = (n, p) => cl.filter(([, c]) => c[p]).sort((x, y) => y[1][p] - x[1][p])[0];
  const r = best('R', 'r'), l = best('L', 'l'), bowR = r && r[0] === 'bogen';
  const p = { a, b, cl, f, L: bowR ? 'bow' : l && l[1].L !== 'bow' ? l[1].L : null, R: r && !bowR ? r[1].R : null, hat: cl.slice().sort((x, y) => y[1].hatP - x[1].hatP)[0][1].hat };
  if ('R' in f) p.R = f.R; if ('L' in f) p.L = f.L; if (f.hat) p.hat = f.hat;
  return p;
};
const build = (key, lvl) => {
  const p = plan(key), { a, b, cl, f } = p, c1 = tint(a, CL[a].dark), c2 = b ? tint(b, CL[b].dark) : tint(a, (CL[a].dark ?? DIRT) + .2), cols = [c1, c2], o = { ...f.opt };
  B = (a === 'wache' ? 1.24 : a === 'speer' || b === 'speer' ? 1.17 : 1.12) + (lvl - 1) * .02;
  const outer = new THREE.Group(), body = K.human({ coat: c1, coat2: c2, trousers: old(P.cloth, .3), belt: P.leatherDark, bulk: B, hunch: a === 'assa' ? .14 : a === 'toten' || b === 'toten' ? .07 : 0, ...f.body });
  outer.add(body); if (b) body.scale.setScalar(1.12);
  const j = K.rig(body), T = j.torso;
  A(T, 'taper', old(P.mud, .3), [0, -.135, 0], [.305 * B, .05, .235 * B]); // schmutziger Rocksaum
  for (const [k, c] of cl) { const col = tint(k, c.dark); if (!(f.noWear || []).includes(k)) c.wear(j, col); if (c.back && !(f.noBack || []).includes(k)) c.back(j, col); }
  const used = [p.R, p.L];
  for (const n of used) if (n) { const w = W[n]; hold(j, w.side, w.rest, g => w.put(g, cols, o), w.r); }
  for (const [, c] of cl) for (const n of [c.R, c.L]) if (n && !used.includes(n) && c.stow[n] && !(f.drop || []).includes(n)) c.stow[n](j, cols);
  if (p.hat !== 'none') HAT[p.hat](j.head, f.hatCol ?? (p.hat === 'cap' ? tint('bogen', .45) : p.hat === 'hood' ? tint('assa', .5) : undefined));
  // Stufen: Schulterplatten, Umhang, Arm- und Beinschienen
  const heavy = [a, b].some(k => k === 'wache' || k === 'speer'), metal = heavy ? P.iron : P.leather;
  if (lvl >= 2 && key !== 'imker+toten') for (const s of [-1, 1]) pauldron(T, metal, s, lvl === 3 ? 1.15 : 1);
  if (lvl >= 2 && !f.noCape && a !== 'assa' && b !== 'assa') cape(T, K.tint(G.CLASSES[a].color, .55), lvl === 3 ? .7 : .46);
  if (lvl >= 3) {
    for (const s of ['L', 'R']) { A(j['arm' + s], 'cyl', metal, [0, -.25, 0], [.1, .13, .1]); A(j['leg' + s], 'box', metal, [0, -.27, .05], [.1, .18, .045]); }
    A(T, 'cyl', P.bronze, [0, .39, 0], [.24, .035, .21]); A(T, 'ball', P.bronze, [0, .04, .135], [.08, .08, .05]);
  }
  if (f.extra) f.extra(j, cols, lvl);
  return outer;
};

const info = {};
const meta = (key, o, id) => {
  if (info[id]) return info[id];
  const p = plan(key), f = p.f, R = W[p.R], L = W[p.L];
  const rest = { armR: R ? R.rest : L && L.also || [-.2, 0, -.12], armL: L ? L.rest : R && R.also || [-.25, 0, .15], ...f.rest };
  const style = f.style || (R && R.style) || (L && L.style) || 'swing';
  o.userData.rest = rest; K.pose(o, { style }); o.updateMatrixWorld(true);
  return info[id] = { rest, style, height: new THREE.Box3().setFromObject(o).max.y }; // echte Oberkante samt Waffe
};
// Haltung wie K.pose, aber Waffen bleiben sinnvoll ausgerichtet (Spieß senkt sich, Stab bleibt senkrecht, Bogen ruhig)
const animate = (o, { walk = 0, t = 0, attack = 0 } = {}) => {
  const { rig: r, rest, style } = o.userData, a = Math.sin(Math.min(1, Math.max(0, attack)) * PI), hr = r.handR;
  K.pose(o, { walk, t, attack: style === 'shoot' ? 0 : attack, style });
  hr.rotation.set(0, 0, 0); r.torso.rotation.y = 0;
  if (style === 'thrust') { hr.rotation.x = a * 1.85; r.torso.rotation.y = a * .35; }
  else if (style === 'ring') hr.rotation.x = a * .75;
  else if (style === 'swing') r.torso.rotation.y = -a * .25;
  else if (style === 'shoot') { r.armL.rotation.x = rest.armL[0]; r.armR.rotation.set(rest.armR[0] + a * .25, rest.armR[1], rest.armR[2] - (r.xbow ? 0 : a * .55)); }
  if (r.orbit) r.orbit.rotation.y = t * 1.3;
};
G.M.unit = (key, lvl = 1) => {
  lvl = Math.max(1, Math.min(3, lvl | 0)); const id = 'unit:' + key + ':' + lvl, o = K.make(id, () => build(key, lvl)), m = meta(key, o, id);
  Object.assign(o.userData, { rest: m.rest, style: m.style, height: m.height, animate }); animate(o); return o;
};
}
