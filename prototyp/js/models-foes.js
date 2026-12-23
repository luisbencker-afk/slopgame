// Gegner und Verbündete. Nur Bausteine aus K. Blick nach +z, Füße bei y = 0.
// Freund/Feind: Gegner erdig, rostrot, zerlumpt; Verbündete kühl (Knochen, Eisen, Schiefer) mit Geisterlicht.
G.M = G.M || {};
{
const K = G.K, P = K.PAL, UP = new THREE.Vector3(0, 1, 0);

// ---------- Bauhilfen (nur beim Bauen der Vorlage) ----------
// Glied von a (dick) nach b (dünn)
const seg = (p, col, a, b, w, w2 = w, geo = 'taper') => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
  const m = K.add(p, geo, col, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [w, len, w2]);
  m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
};
const chain = (p, col, pts, w0, w1, geo) => pts.slice(1).forEach((b, i) => { const k = i / Math.max(1, pts.length - 2); seg(p, col, pts[i], b, w0 + (w1 - w0) * k, undefined, geo); });
// Fetzen: [x, z, Länge, Farbe, Breite, Drehung y]
const rags = (p, y, list) => { for (const [x, z, l, col, w = .08, ry = Math.atan2(x, z)] of list) K.add(p, 'box', col, [x, y - l / 2, z], [w, l, .022], [0, ry, 0]); };
const eyes = (head, col, y = .09, z = .072, dx = .032, s = .026) => { for (const x of [-dx, dx]) K.add(head, 'box', K.glow(col), [x, y, z], [s, s * .8, .02]); };
const skull = (head, col) => {
  K.add(head, 'ball', col, [0, .1, -.005], [.155, .15, .165]);
  K.add(head, 'box', col, [0, .025, .045], [.085, .06, .07]);
  for (const x of [-.034, .034]) K.add(head, 'box', P.black, [x, .088, .068], [.042, .042, .03]);
};
const sword = (hand, col, len = .5) => {
  K.add(hand, 'cyl', P.leatherDark, [0, 0, 0], [.035, .13, .035], [Math.PI / 2, 0, 0]);
  K.add(hand, 'box', P.rust, [0, 0, .07], [.16, .035, .03]);
  K.add(hand, 'box', col, [0, 0, .07 + len / 2], [.052, .022, len]);
};

const B = {};

// ---------- Gegner ----------
const pluen = club => () => {
  const o = K.human({ coat: P.rust, coat2: null, sleeves: club ? P.skin : P.leatherDark, trousers: P.leatherDark, belt: P.black, bulk: 1.12, hunch: .24 }), r = K.rig(o);
  r.head.rotation.x = -.16;
  rags(r.torso, .0, [[-.12, .12, .2, P.blood], [.02, .15, .27, P.leather], [.13, .1, .16, P.rust], [-.13, -.09, .24, P.leather], [.03, -.14, .29, P.blood, .11], [.15, -.04, .2, P.leatherDark]]);
  K.add(r.torso, 'box', P.leatherDark, [0, .19, .0], [.06, .42, .25], [0, 0, .75]);           // Riemen
  for (const [x, y, z, s] of [[-.17, .36, -.02, .17], [-.08, .39, -.07, .16], [.06, .39, -.07, .15], [.16, .36, -.02, .14]]) K.add(r.torso, 'rock', P.leatherDark, [x, y, z], [s, s * .75, s], [x * 9, x * 5, z * 8]); // Fellkragen
  if (club) {
    K.add(r.head, 'ball', P.blood, [0, .115, -.02], [.165, .13, .175]); K.add(r.head, 'box', P.blood, [.03, .05, -.11], [.05, .15, .03], [.4, 0, .2]); // Kopftuch
    K.add(r.head, 'rock', P.leatherDark, [0, .015, .05], [.11, .12, .09]);                      // Bart
    seg(r.handR, P.woodDark, [0, 0, -.1], [0, 0, .3], .05, .05, 'cyl'); seg(r.handR, P.wood, [0, 0, .52], [0, 0, .2], .16);
    for (const [x, y, z] of [[.09, 0, .46], [-.09, 0, .4], [0, .09, .43], [0, -.09, .48]]) seg(r.handR, P.ironDark, [x * .6, y * .6, z], [x * 1.4, y * 1.4, z], .035, .035, 'cone');
  } else {
    K.add(r.head, 'ball', P.leatherDark, [0, .11, -.015], [.175, .155, .18]); K.add(r.head, 'cone', P.leatherDark, [0, .2, -.045], [.15, .16, .15], [-.4, 0, 0]); K.add(r.head, 'cyl', P.leather, [0, .1, -.005], [.19, .035, .195]);       // spitze Fellkappe
    K.add(r.head, 'rock', P.blood, [0, .02, .03], [.15, .09, .13]);                             // Gesichtstuch
    seg(r.handR, P.wood, [0, 0, -.14], [0, 0, .46], .042, .042, 'cyl');
    K.add(r.handR, 'box', P.ironDark, [0, -.07, .4], [.03, .12, .1]); K.add(r.handR, 'box', P.iron, [0, -.15, .4], [.026, .07, .22]);
  }
  return o;
};
B.pluen = pluen(false); B.pluen2 = pluen(true);

B.schuetz = () => {
  const o = K.human({ coat: P.leather, sleeves: P.rust, trousers: P.leatherDark, belt: P.black, bulk: .95, hunch: .16 }), r = K.rig(o);
  r.head.rotation.x = -.05;
  // Kapuze mit Zipfel, Gesicht im Schatten
  K.add(r.head, 'box', P.black, [0, .075, .062], [.105, .125, .05]); K.add(r.head, 'box', P.skin, [0, .035, .075], [.075, .04, .04]);
  K.add(r.head, 'ball', P.rust, [0, .09, -.02], [.21, .23, .2]); K.add(r.head, 'box', P.rust, [0, .15, .075], [.15, .035, .07], [.25, 0, 0]); for (const x of [-.07, .07]) K.add(r.head, 'box', P.rust, [x, .075, .065], [.035, .16, .07]);
  seg(r.head, P.rust, [0, .13, -.04], [.02, .0, -.29], .16, .16, 'cone');
  K.add(r.torso, 'taper', P.rust, [0, .34, -.01], [.4, .16, .3]);                               // Schulterkragen
  rags(r.torso, .3, [[-.15, .08, .12, P.rust], [.0, .13, .1, P.rust, .1], [.15, .06, .14, P.rust]]);
  rags(r.torso, .3, [[-.07, -.15, .55, P.leatherDark, .12, 0], [.07, -.16, .46, P.rust, .13, 0]]);
  const q = K.node(r.torso, 'quiver', [-.08, .28, -.2]); q.rotation.z = -.5;
  K.add(q, 'cyl', P.leatherDark, [0, 0, 0], [.1, .32, .1]);
  for (const [x, z] of [[-.025, 0], [.025, .02], [0, -.03]]) { K.add(q, 'cyl', P.wood, [x, .2, z], [.02, .14, .02]); K.add(q, 'box', P.linen, [x, .27, z], [.045, .07, .02]); }
  chain(r.handL, P.wood, [[0, -.03, 0], [0, -.01, .17], [0, .09, .33]], .05, .035); chain(r.handL, P.wood, [[0, -.03, 0], [0, -.01, -.17], [0, .09, -.33]], .05, .035);
  seg(r.handL, P.linen, [0, .09, -.33], [0, .09, .33], .02, .02, 'box');
  return o;
};

B.schild = () => {
  const o = K.human({ coat: P.ironDark, sleeves: P.blood, trousers: P.cloth, belt: P.leather, bulk: 1.2 }), r = K.rig(o);
  K.add(r.torso, 'box', P.blood, [0, .13, .085], [.17, .42, .09]); K.add(r.torso, 'box', P.blood, [0, .02, -.1], [.19, .4, .05]);
  for (const x of [-.2, .2]) K.add(r.torso, 'dome', P.ironDark, [x, .32, 0], [.19, .15, .21], [0, 0, x > 0 ? -.35 : .35]);
  // Eisenhut
  K.add(r.head, 'cyl', P.ironDark, [0, .115, 0], [.31, .025, .31]); K.add(r.head, 'dome', P.ironDark, [0, .12, 0], [.21, .24, .21]);
  K.add(r.head, 'taper', P.cloth, [0, .0, -.005], [.2, .11, .19]);
  sword(r.handR, P.iron, .5);
  const s = K.node(r.handL, 'shield', [.0, .02, .05]); s.rotation.set(.95, 0, -.1);
  K.add(s, 'cyl', P.woodDark, [0, 0, 0], [.56, .035, .56], [Math.PI / 2, 0, 0]);
  K.add(s, 'cyl', P.blood, [0, 0, .015], [.49, .035, .49], [Math.PI / 2, 0, 0]);
  K.add(s, 'box', P.boneDark, [0, 0, .033], [.07, .46, .02]); K.add(s, 'box', P.boneDark, [0, 0, .033], [.46, .07, .02]);
  K.add(s, 'dome', P.iron, [0, 0, .03], [.15, .14, .15], [Math.PI / 2, 0, 0]);
  return o;
};

B.wieder = () => {
  const o = K.human({ skin: P.skinDead, coat: P.mud, sleeves: P.skinDead, trousers: P.leatherDark, boots: P.skinDead, belt: P.skinDead, bulk: .92, hunch: .62 }), r = K.rig(o);
  r.head.rotation.set(-.12, .15, .28);
  K.add(r.torso, 'box', P.skinDead, [-.03, .22, -.075], [.19, .24, .07]);                       // blanker Rücken mit Wirbeln
  for (let i = 0; i < 5; i++) K.add(r.torso, 'rock', P.boneDark, [-.01, .08 + i * .065, -.12], [.05, .045, .05]);
  for (const y of [.16, .23, .3]) for (const x of [-1, 1]) seg(r.torso, P.boneDark, [0, y + .02, -.115], [x * .115, y - .03, -.09], .026, .026, 'box');
  K.add(r.torso, 'dome', P.rust, [.16, .32, 0], [.2, .16, .22], [0, 0, -.4]);                  // eine Schulterplatte ist geblieben
  K.add(r.torso, 'box', P.rust, [.05, .2, .1], [.17, .2, .03], [0, .1, .15]);
  rags(r.torso, .02, [[-.12, .1, .24, P.mud], [.0, .13, .32, P.leatherDark], [.12, .1, .2, P.mud], [-.08, -.12, .3, P.leatherDark, .1], [.07, -.12, .22, P.mud, .1]]);
  // eingefallene Augen, offener Kiefer, Haarsträhnen
  for (const x of [-.032, .032]) K.add(r.head, 'box', P.black, [x, .09, .066], [.04, .036, .03]);
  K.add(r.head, 'box', P.black, [0, .02, .06], [.055, .05, .04]); K.add(r.head, 'box', P.skinDead, [0, -.02, .05], [.07, .025, .06]);
  for (const [x, l] of [[-.07, .16], [-.03, .22], [.03, .19], [.07, .13]]) K.add(r.head, 'box', P.boneDark, [x, .075 - l / 2, -.075], [.032, l, .025], [.2, 0, 0]);
  seg(r.torso, P.wood, [-.06, .26, -.08], [-.14, .42, -.34], .024, .024, 'cyl'); K.add(r.torso, 'box', P.linen, [-.13, .4, -.31], [.06, .025, .08], [1, .3, 0]); // alter Pfeil
  for (const h of [r.handL, r.handR]) for (const x of [-.025, 0, .025]) seg(h, P.boneDark, [x, -.01, .01], [x * 1.6, -.11, .035], .026);
  return o;
};

B.wolf = () => {
  const o = K.node(null, 'root'), b = K.node(o, 'body', [0, .5, 0]), F = P.cloth, D = P.black;
  K.add(b, 'ball', F, [0, .0, .2], [.27, .37, .4]);                                             // tiefer Brustkorb
  seg(b, F, [0, .02, .16], [0, .05, -.26], .29, .27);                                           // schmale Flanke
  K.add(b, 'ball', F, [0, .03, -.27], [.21, .25, .26]);
  for (const z of [.06, -.02, -.1]) for (const x of [-1, 1]) seg(b, P.wool, [x * .07, .12, z], [x * .125, -.07, z + .03], .026, .026, 'box'); // Rippen
  for (let i = 0; i < 6; i++) { const z = .3 - i * .115; K.add(b, 'cone', D, [0, .19 - i * .013, z], [.13 - i * .012, .19 - i * .02, .17], [-.75, 0, 0]); } // gesträubter Kamm
  const h = K.node(b, 'head', [0, .13, .4]);
  seg(h, F, [0, -.13, -.18], [0, .03, .02], .27, .24);
  K.add(h, 'ball', F, [0, .04, .05], [.18, .16, .2]); seg(h, P.wool, [0, .025, .1], [0, -.01, .3], .125, .1); K.add(h, 'box', D, [0, .005, .3], [.045, .04, .035]);
  for (const x of [-.06, .06]) K.add(h, 'cone', D, [x, .145, -.0], [.07, .14, .05], [-.3, 0, x > 0 ? -.2 : .2]);
  eyes(h, P.lantern, .07, .128, .048, .022);
  for (const x of [-.03, .03]) K.add(h, 'cone', P.bone, [x, -.035, .25], [.024, .05, .024], [Math.PI, 0, 0]);
  const j = K.node(h, 'jaw', [0, -.03, .08]); K.add(j, 'box', P.wool, [0, -.02, .09], [.07, .03, .18]); K.add(j, 'box', P.blood, [0, -.003, .09], [.045, .02, .15]);
  const t = K.node(b, 'tail', [0, .06, -.37]); seg(t, F, [0, 0, 0], [0, -.13, -.16], .07); seg(t, D, [0, -.3, -.24], [0, -.1, -.13], .13);
  for (const [n, x, z, hind] of [['FL', .09, .24, 0], ['FR', -.09, .24, 0], ['HL', .085, -.27, 1], ['HR', -.085, -.27, 1]]) {
    const u = K.node(b, 'up' + n, [x, -.04, z]), k = hind ? .07 : -.03;
    seg(u, F, [0, .06, 0], [0, -.23, k], hind ? .15 : .11, hind ? .2 : .13);
    const l = K.node(u, 'lo' + n, [0, -.22, k]); seg(l, F, [0, .02, 0], [0, -.21, -k * .8], .07); K.add(l, 'box', D, [0, -.22, -k * .8 + .03], [.065, .04, .11]);
  }
  return o;
};

const BIRDS = 6, BP = [[0, 1.62, .22], [-.36, 1.42, .1], [.34, 1.5, .02], [-.14, 1.76, -.2], [.22, 1.34, -.32], [-.34, 1.58, -.38]];
B.kraehe = () => {
  const o = K.node(null, 'root'), D = P.black, E = P.cloth;
  for (let i = 0; i < BIRDS; i++) {
    const b = K.node(o, 'bird' + i, BP[i]); const s = i % 3 === 0 ? 1.12 : .95; b.scale.set(s, s, s);
    seg(b, D, [0, 0, .08], [0, .01, -.16], .13, .11); K.add(b, 'ball', D, [0, .035, .11], [.1, .1, .11]);
    seg(b, P.boneDark, [0, .03, .14], [0, .01, .25], .042, .042, 'cone'); K.add(b, 'box', D, [0, .01, -.21], [.12, .02, .14]);
    for (const [n, x] of [['L', 1], ['R', -1]]) {
      const w = K.node(b, 'w' + n + i, [x * .035, .03, .02]); K.add(w, 'box', D, [x * .09, 0, .0], [.19, .022, .16], [0, x * .12, 0]);
      K.add(w, 'box', D, [x * .245, -.022, -.015], [.16, .022, .12], [0, x * .4, x * -.3]);
      for (const [fx, fz] of [[.17, -.05], [.12, -.1], [.05, -.12]]) K.add(w, 'box', E, [x * (.18 + fx), -.3 * fx, fz], [.04, .02, .13], [0, x * -.5, 0]);
    }
  }
  return o;
};

B.koloss = () => {
  const o = K.node(null, 'root'), b = K.node(o, 'body', [0, .36, 0]), W = P.bark, D = P.woodDark;
  // verdrehte Stämme bilden den Rumpf
  seg(b, W, [0, -.06, 0], [0, .42, .02], .36, .3);
  for (const [x, z, X, Z, c, w] of [[-.13, .08, .1, .15, D, .15], [.14, .06, -.02, .14, W, .14], [-.16, -.06, -.2, .02, W, .17], [.16, -.07, .2, .0, D, .17], [.02, -.14, -.1, -.13, D, .16]]) seg(b, c, [x, -.1, z], [X, .4, Z], w);
  K.add(b, 'rock', W, [0, .38, -.02], [.62, .26, .36], [.1, .3, 0]);                            // Schulterstock
  for (const [x, y, z, s, c] of [[-.24, .47, -.03, .27, P.moss], [.24, .46, -.05, .24, P.moss], [.02, .5, -.13, .27, P.pine], [-.1, .1, .17, .12, P.moss], [.17, .2, -.12, .16, P.moss]]) K.add(b, 'rock', c, [x, y, z], [s * 1.15, s * .55, s], [x * 4, x * 7, 0]);
  // abgebrochene Äste auf dem Rücken
  for (const [a, m, e] of [[[-.17, .42, -.08], [-.26, .62, -.14], [-.2, .8, -.18]], [[.1, .42, -.12], [.13, .66, -.2], [.25, .8, -.2]], [[.24, .42, -.06], [.36, .56, -.08], [.4, .7, -.06]]]) { chain(b, D, [a, m, e], .1, .05); seg(b, D, m, [m[0] * 1.5, m[1] + .09, m[2] - .06], .04); }
  // im Holz verwachsener Schädel
  K.add(b, 'ball', P.boneDark, [.08, .2, .19], [.1, .11, .08]); for (const x of [.06, .1]) K.add(b, 'box', P.black, [x, .205, .222], [.024, .03, .02]);
  const h = K.node(b, 'head', [0, .4, .17]);
  K.add(h, 'rock', D, [0, .02, .02], [.24, .24, .2], [.3, .5, 0]); K.add(h, 'box', W, [0, .085, .1], [.22, .05, .07], [.2, 0, .06]);
  for (const x of [-.05, .055]) { K.add(h, 'box', P.black, [x, .035, .1], [.06, .045, .05]); K.add(h, 'box', K.glow(P.ember), [x, .035, .125], [.03, .024, .02]); }
  for (const [x, l] of [[-.07, .14], [-.03, .2], [.02, .16], [.065, .19]]) seg(h, P.moss, [x, -.04, .08], [x * 1.2, -.04 - l, .1], .04);
  for (const [n, x] of [['L', 1], ['R', -1]]) {
    const a = K.node(b, 'arm' + n, [x * .29, .36, 0]);
    chain(a, W, [[0, .04, 0], [x * .1, -.2, .03], [x * .06, -.42, .1]], .2, .19); seg(a, D, [x * .05, 0, .06], [x * .03, -.4, .12], .08); seg(a, D, [x * .06, -.46, .1], [x * .09, -.2, .02], .24);
    K.add(a, 'rock', P.moss, [x * .11, -.17, -.02], [.16, .12, .16]);
    for (const [fx, fz] of [[-.07, .06], [0, .1], [.07, .06], [.02, -.05]]) chain(a, D, [[x * .06 + fx * .6, -.44, .1 + fz * .5], [x * .06 + fx * 1.4, -.54, .1 + fz * 1.1], [x * .06 + fx, -.62, .12 + fz * 1.5]], .06, .035);
    const l = K.node(o, 'leg' + n, [x * .15, .34, 0]);
    seg(l, W, [x * .02, -.32, 0], [0, .06, 0], .25); seg(l, D, [x * .05, -.3, .05], [-.02 * x, .02, .07], .1);
    for (let i = 0; i < 5; i++) { const w = i * 1.257 + .3; seg(l, i % 2 ? W : D, [x * .02 + Math.sin(w) * .05, -.27, Math.cos(w) * .05], [x * .02 + Math.sin(w) * .19, -.335, Math.cos(w) * .19], .09); }
  }
  return o;
};

B.koenig = () => {
  const o = K.node(null, 'root'), b = K.node(o, 'body');
  // Mantel: Schichten aus Moos und Nadeln, vorn offen
  seg(b, P.pineDark, [0, .02, -.03], [0, .8, -.01], .52, .44);
  seg(b, P.moss, [0, .3, -.05], [0, .84, -.03], .47, .4); seg(b, P.pine, [0, .5, -.05], [0, .87, -.03], .47, .4);
  K.add(b, 'box', P.black, [0, .42, .13], [.13, .66, .1], [-.14, 0, 0]);
  seg(b, P.boneDark, [0, .46, .165], [0, .78, .13], .035, .035, 'box');
  for (const [y, w] of [[.74, .1], [.68, .11], [.62, .1], [.56, .08]]) for (const x of [-1, 1]) seg(b, P.boneDark, [0, y, .165], [x * w, y + .03, .12], .028, .028, 'box');
  for (const [x, y, z, s, c] of [[-.21, .82, -.02, .24, P.moss], [.21, .82, -.02, .24, P.moss], [-.1, .86, -.12, .22, P.pine], [.1, .86, -.12, .22, P.moss], [-.27, .75, .02, .15, P.pine], [.27, .74, .0, .16, P.pine], [0, .82, -.18, .2, P.pineDark]]) K.add(b, 'rock', c, [x, y, z], [s, s * .62, s], [x * 5, y * 9, x * 3]);
  // Saum: lose Bahnen
  for (let i = 0; i < 9; i++) { const w = .55 + i * (Math.PI * 2 - 1.1) / 8, n = K.node(b, 'hem' + i, [Math.sin(w) * .2, .4, Math.cos(w) * .17 - .03]); n.rotation.order = 'YXZ'; n.rotation.y = w; K.add(n, 'box', [P.moss, P.pineDark, P.leatherDark][i % 3], [0, -.18, .05], [.13, .38 + (i % 2) * .04, .024], [-.24, 0, (i % 3 - 1) * .1]); }
  const h = K.node(b, 'head', [0, .9, .1]);
  seg(h, P.leatherDark, [0, -.12, -.12], [0, .03, -.01], .2, .17);
  K.add(h, 'ball', P.bone, [0, .05, .02], [.14, .13, .16]); seg(h, P.bone, [0, .045, .05], [0, -.09, .22], .125, .11);
  K.add(h, 'box', P.black, [0, -.07, .215], [.04, .04, .03], [.6, 0, 0]); seg(h, P.boneDark, [0, -.03, .04], [0, -.13, .17], .07, .04, 'box');
  for (const x of [-1, 1]) {
    K.add(h, 'box', P.black, [x * .056, .055, .085], [.044, .046, .05]); K.add(h, 'box', K.glow(P.bone), [x * .066, .053, .1], [.028, .02, .026]);
    const p = [[x * .035, .09, 0], [x * .15, .19, -.06], [x * .3, .28, -.06], [x * .4, .42, -.01], [x * .38, .57, .05]];
    chain(h, P.boneDark, p, .055, .034);
    for (const [i, e, w] of [[1, [x * .13, .32, .06], .038], [2, [x * .26, .47, .03], .04], [3, [x * .52, .52, -.03], .036], [2, [x * .4, .24, .06], .034], [1, [x * .2, .14, .07], .03], [3, [x * .47, .4, .09], .03]]) seg(h, P.bone, p[i], e, w);
    // Fetzen und Moos hängen im Geweih
    K.add(h, 'box', P.moss, [x * .27, .19, -.06], [.05, .16, .022]); K.add(h, 'box', P.blood, [x * .37, .28, -.03], [.035, .2, .022]);
    const a = K.node(b, 'arm' + (x > 0 ? 'L' : 'R'), [x * .25, .76, .03]);
    chain(a, P.bark, [[0, 0, 0], [x * .07, -.22, .0], [x * .04, -.42, .09]], .11, .075); seg(a, P.pine, [x * .06, -.2, -.01], [0, .05, 0], .2);
    rags(a, -.12, [[x * .07, -.04, .26, P.moss, .1, .3], [x * .04, .04, .2, P.pineDark, .08, .2]]);
    for (const [fx, fz] of [[-.035, .02], [0, .04], [.035, .02], [x * -.05, -.02]]) chain(a, P.boneDark, [[x * .04 + fx * .6, -.41, .09], [x * .04 + fx * 1.5, -.49, .11 + fz], [x * .04 + fx * 1.3, -.57, .14 + fz]], .036, .026);
  }
  return o;
};

// ---------- Verbündete ----------
B.skel = () => {
  const o = K.human({ skin: P.bone, coat: P.iron, sleeves: P.bone, trousers: P.bone, boots: P.boneDark, belt: P.boneDark, bulk: .86, skirt: false }), r = K.rig(o);
  skull(r.head, P.bone); eyes(r.head, P.ghost, .088, .082, .034, .024);
  K.add(r.head, 'dome', P.iron, [0, .115, -.005], [.2, .2, .21]); K.add(r.head, 'cone', P.iron, [0, .235, -.005], [.05, .07, .05]); K.add(r.head, 'box', P.iron, [0, .09, .095], [.022, .08, .02]);
  K.add(r.torso, 'box', P.slate, [0, .14, .085], [.15, .4, .03]); K.add(r.torso, 'box', P.slate, [0, .12, -.09], [.17, .42, .03]);
  K.add(r.torso, 'box', P.linen, [0, .2, .098], [.04, .16, .02]); K.add(r.torso, 'box', P.linen, [0, .22, .098], [.1, .04, .02]);
  for (const x of [-.15, .15]) K.add(r.torso, 'dome', P.iron, [x, .33, 0], [.16, .13, .17], [0, 0, x > 0 ? -.3 : .3]);
  sword(r.handR, P.iron, .46);
  const s = K.node(r.handL, 'shield', [.02, .04, .05]); s.rotation.set(.7, 0, 0);
  K.add(s, 'box', P.slate, [0, .06, 0], [.27, .22, .035]); K.add(s, 'cone', P.slate, [0, -.16, 0], [.31, .24, .035], [Math.PI, 0, 0]);
  K.add(s, 'box', P.linen, [0, -.01, .02], [.05, .34, .02]); K.add(s, 'box', P.linen, [0, .07, .02], [.25, .045, .02]);
  return o;
};

B.shadow = () => {
  const k = P.black, o = K.human({ skin: k, coat: k, trousers: k, boots: k, belt: k, bulk: .88, hunch: .3 }), r = K.rig(o);
  r.head.rotation.x = -.2;
  K.add(r.head, 'ball', k, [0, .09, -.02], [.2, .23, .2]); seg(r.head, k, [0, .14, -.02], [0, .1, -.32], .19, .17, 'cone'); K.add(r.head, 'box', k, [0, .15, .075], [.15, .04, .08], [.35, 0, 0]);
  eyes(r.head, P.ghost, .088, .078, .034, .026);
  seg(r.torso, k, [0, -.12, -.03], [0, .38, 0], .36, .3);
  for (let i = 0; i < 9; i++) { const w = i * .698, l = .26 + (i * 5 % 4) * .035; seg(r.hip, k, [Math.sin(w) * .1, .04, Math.cos(w) * .09], [Math.sin(w) * .2, -l, Math.cos(w) * .18 - .04], .15, .07, 'cone'); } // Rock löst sich in Zipfel auf
  // ausfransender Umhang
  for (const [n, x, l] of [[0, -.12, .52], [1, 0, .68], [2, .12, .46]]) { const c = K.node(r.torso, 'cape' + n, [x, .33, -.07]); seg(c, k, [0, .04, 0], [x * .9, -l, -.04], .2, .06, 'cone'); seg(c, k, [x * .3, .02, 0], [x * 1.9, -l * .7, .0], .14, .05, 'cone'); }
  for (const h of [r.handL, r.handR]) seg(h, P.cloth, [0, 0, -.04], [0, -.03, .34], .06, .035, 'cone');
  return o;
};

B.patch = () => {
  const o = K.human({ skin: P.skinDead, coat: P.wool, sleeves: P.skinDead, trousers: P.cloth, boots: P.leatherDark, belt: P.leather, bulk: 1.5, hunch: .2 }), r = K.rig(o);
  r.head.position.set(.03, .37, .05); r.head.rotation.set(-.12, 0, -.14);
  K.add(r.torso, 'box', P.skinDead, [-.1, .27, 0], [.21, .2, .28], [0, 0, .12]); K.add(r.torso, 'box', P.skin, [.11, .16, .01], [.18, .2, .28], [0, 0, -.1]); rags(r.torso, .0, [[-.12, .15, .2, P.leather, .12], [.05, .17, .26, P.linen, .13], [.15, -.1, .22, P.leather, .12], [-.08, -.17, .25, P.linen, .14]]);
  K.add(r.torso, 'ball', P.skinDead, [.0, .33, -.09], [.42, .22, .26]);                            // Buckel
  K.add(r.head, 'dome', P.boneDark, [-.015, .115, -.005], [.13, .12, .145], [0, 0, .25]); K.add(r.head, 'box', P.skin, [0, .02, .045], [.1, .05, .08]); K.add(r.head, 'box', P.black, [0, .035, .087], [.075, .022, .02]);                         // Schädelplatte
  eyes(r.head, P.ghost, .092, .066, .03, .024);
  // linker Arm riesig und fremd, rechter mit Beil
  seg(r.armL, P.skinDead, [.03, -.3, 0], [0, .05, 0], .24); K.add(r.armL, 'cyl', P.leather, [.01, -.12, 0], [.2, .05, .2]); K.add(r.handL, 'rock', P.skin, [.03, -.04, .02], [.21, .2, .2]);
  K.add(r.armR, 'cyl', P.slate, [0, -.07, 0], [.17, .2, .17]); K.add(r.armR, 'cyl', P.bone, [0, -.24, 0], [.08, .16, .08]);
  seg(r.handR, P.woodDark, [0, 0, -.1], [0, 0, .36], .05, .05, 'cyl'); K.add(r.handR, 'box', P.iron, [0, -.08, .3], [.035, .2, .2]);
  K.add(r.legL, 'cyl', P.slate, [0, -.13, 0], [.2, .24, .2]); K.add(r.legR, 'cyl', P.skinDead, [0, -.26, 0], [.17, .16, .17]);
  // grobe Nähte
  for (const [x, y, z, rz] of [[0, .32, .15, 0], [-.005, .26, .152, .2], [.01, .2, .152, -.1], [.02, .14, .152, .15], [.09, .235, .152, 1.4], [.16, .235, .152, 1.5]]) K.add(r.torso, 'box', P.black, [x, y, z], [.085, .022, .022], [0, 0, rz]);
  for (const [x, z] of [[-.12, -.21], [-.04, -.22], [.04, -.22], [.12, -.21]]) K.add(r.torso, 'box', P.black, [x, .34, z], [.024, .11, .03], [.1, 0, .1]);
  return o;
};

B.wall = () => {
  const o = K.node(null, 'root'), A = P.bone, D = P.boneDark;
  for (const [x, z, s] of [[0, -.3, .3], [.03, 0, .36], [-.02, .3, .3], [.12, -.15, .22], [-.12, .15, .22]]) K.add(o, 'rock', D, [x, .06, z], [s * 1.05, s * .75, s * 1.2], [z * 5, z * 3, x]);
  // gespreizte Langknochen, nach -x geneigt
  [[-.4, .5, .1], [-.29, .68, -.05], [-.17, .6, .1], [-.06, .78, -.06], [.06, .64, .08], [.17, .74, -.04], [.29, .58, .06], [.4, .52, -.1]].forEach(([z, h, t], i) => {
    const x = i % 2 ? .04 : -.04, e = [x - .13, h, z + t]; seg(o, i % 3 ? A : D, [x, 0, z], e, .085); for (const d of [-.022, .022]) K.add(o, 'rock', i % 3 ? A : D, [e[0], h, e[2] + d], [.06, .06, .06]);
  });
  for (const [z1, y1, z2, y2, x] of [[-.44, .2, .1, .34, -.12], [-.08, .36, .44, .2, -.13], [-.42, .4, .4, .46, .02]]) seg(o, A, [x, y1, z1], [x, y2, z2], .065, .065, 'cyl');
  for (const [x, y, z, ry, s] of [[-.17, .16, -.24, -1.7, 1.15], [-.18, .13, .16, -1.4, 1.2], [-.1, .5, -.02, -1.6, 1.1], [.14, .22, .28, 1.4, 1.1]]) { const n = K.node(o, '', [x, y, z]); n.rotation.set(0, ry, .1); n.scale.set(s, s, s); skull(n, A); }
  return o;
};

B.pavese = () => {
  const o = K.node(null, 'root'), b = K.node(o, 'body', [0, .02, 0]); b.rotation.z = -.16;      // lehnt nach hinten (+x)
  K.add(b, 'box', P.wood, [0, .47, 0], [.045, .9, .56]); K.add(b, 'cyl', P.wood, [0, .92, 0], [.56, .045, .2], [0, 0, Math.PI / 2]).rotation.set(Math.PI / 2, 0, Math.PI / 2);
  K.add(b, 'box', P.slate, [-.028, .48, -.13], [.03, .82, .24]); K.add(b, 'box', P.linen, [-.028, .48, .13], [.03, .82, .24]);
  K.add(b, 'box', P.wood, [-.05, .49, 0], [.06, .92, .1]);                                      // Mittelgrat
  for (const y of [.08, .88]) K.add(b, 'box', P.ironDark, [-.03, y, 0], [.05, .05, .58]);
  for (const z of [-.27, .27]) K.add(b, 'box', P.ironDark, [-.02, .48, z], [.055, .84, .035]);
  for (const z of [-.2, 0, .2]) K.add(b, 'cone', P.ironDark, [0, .01, z], [.05, .1, .05], [Math.PI, 0, 0]);
  seg(o, P.woodDark, [.42, 0, 0], [.1, .68, 0], .055, .055, 'cyl'); seg(o, P.woodDark, [.03, .22, 0], [.33, .2, 0], .04, .04, 'cyl');
  return o;
};

// ---------- Bewegung (ohne Speicherverbrauch) ----------
const bump = a => Math.sin(Math.min(1, a || 0) * Math.PI), sc = { walk: 0, t: 0, attack: 0, style: 'swing' };
const pose = (o, p) => { sc.walk = p.walk || 0; sc.t = p.t || 0; sc.attack = p.attack || 0; sc.style = o.userData.style; K.pose(o, sc); };

const A = {
  wolf(o, p) {
    const r = o.userData.rig, w = p.walk || 0, t = p.t || 0, a = bump(p.attack), f = t * 11, i = 1 - w;
    r.body.position.y = .5 + Math.abs(Math.sin(f)) * .06 * w + Math.sin(t * 2) * .006 * i + a * .05; r.body.position.z = a * .16;
    r.body.rotation.x = Math.sin(f + .6) * .12 * w - a * .22;
    r.upFL.rotation.x = Math.sin(f) * .75 * w - a * .9; r.upFR.rotation.x = Math.sin(f + .7) * .75 * w - a * .7;
    r.upHL.rotation.x = Math.sin(f + 2.9) * .75 * w + a * .35; r.upHR.rotation.x = Math.sin(f + 3.6) * .75 * w + a * .35;
    r.loFL.rotation.x = Math.max(0, Math.cos(f)) * 1 * w; r.loFR.rotation.x = Math.max(0, Math.cos(f + .7)) * 1 * w;
    r.loHL.rotation.x = Math.max(0, Math.cos(f + 2.9)) * .8 * w; r.loHR.rotation.x = Math.max(0, Math.cos(f + 3.6)) * .8 * w;
    r.head.rotation.x = .22 - Math.sin(f + .6) * .12 * w + Math.sin(t * 1.7) * .05 * i - a * .3; r.head.rotation.y = Math.sin(t * .9) * .25 * i * (1 - a);
    r.jaw.rotation.x = .12 + w * .1 + a * .75; r.tail.rotation.x = .15 + w * .5 + Math.sin(f) * .15 * w; r.tail.rotation.y = Math.sin(t * 2.3) * .15;
  },
  kraehe(o, p) {
    const B = o.userData.birds, t = (p.t || 0) + o.userData.phase, a = bump(p.attack);
    for (let i = 0; i < BIRDS; i++) {
      const b = B[i], h = BP[i], q = i * 2.1, f = Math.sin(t * (13 + i * .7) + q), g = Math.max(0, Math.sin(t * .8 + q)) * .5 + .5; // zwischendurch gleiten
      b.n.position.x = h[0] + Math.sin(t * .9 + q) * .1; b.n.position.y = h[1] + Math.sin(t * 1.7 + q) * .06 - f * .02 - a * .35; b.n.position.z = h[2] + Math.cos(t * 1.1 + q) * .1 + a * .15;
      b.n.rotation.y = Math.sin(t * .9 + q) * .3; b.n.rotation.z = Math.cos(t * .9 + q) * .3; b.n.rotation.x = a * .6;
      b.wl.rotation.z = .15 + f * .75 * g; b.wr.rotation.z = -b.wl.rotation.z;
    }
  },
  koloss(o, p) {
    const r = o.userData.rig, w = p.walk || 0, t = p.t || 0, a = bump(p.attack), s = Math.sin(t * 4.5);
    r.legL.rotation.x = s * .4 * w; r.legR.rotation.x = -s * .4 * w;
    r.body.position.y = .36 + Math.abs(Math.cos(t * 4.5)) * .03 * w + Math.sin(t * 1.3) * .006; r.body.rotation.z = s * .07 * w; r.body.rotation.x = .1 + a * .25; r.body.rotation.y = -s * .1 * w;
    r.armL.rotation.x = -.15 - s * .35 * w - a * 1.5; r.armR.rotation.x = -.15 + s * .35 * w - a * 2.2; r.armL.rotation.z = .1; r.armR.rotation.z = -.1;
    r.head.rotation.y = Math.sin(t * .7) * .25; r.head.rotation.x = -.1 - a * .2;
  },
  koenig(o, p) {
    const u = o.userData, r = u.rig, w = p.walk || 0, t = p.t || 0, a = bump(p.attack), s = Math.sin(t * 3.4);
    r.body.position.y = Math.abs(s) * .02 * w; r.body.rotation.z = s * .035 * w; r.body.rotation.x = .03 + w * .04 + a * .16;
    r.head.rotation.y = Math.sin(t * .6) * .22 * (1 - a); r.head.rotation.x = .02 + Math.sin(t * .9) * .04 + a * .3; r.head.rotation.z = Math.sin(t * .45) * .05;
    r.armL.rotation.x = -.25 - s * .2 * w - a * .9 + Math.sin(t * 1.1) * .04; r.armR.rotation.x = -.25 + s * .2 * w - a * 2.3 + Math.sin(t * 1.1 + 1) * .04;
    r.armL.rotation.z = .16 + a * .3; r.armR.rotation.z = -.16;
    for (let i = 0; i < 9; i++) u.hem[i].rotation.x = Math.sin(t * 2.2 + i * 1.3) * .07 - w * .1 * Math.cos(u.hem[i].rotation.y);
  },
  wieder(o, p) { // schleppender, einseitiger Gang
    pose(o, p); const r = o.userData.rig, w = p.walk || 0, t = p.t || 0, a = bump(p.attack);
    r.legR.rotation.x *= .45; r.torso.rotation.x = .62 - a * .25 + Math.sin(t * 9) * .05 * w; r.torso.rotation.z = Math.sin(t * 9) * .1 * w + .06;
    r.armL.rotation.x -= a * 1.1; r.head.rotation.z = .28 + Math.sin(t * 1.4) * .12;
  },
  shadow(o, p) {
    pose(o, p); const r = o.userData.rig, w = p.walk || 0, t = p.t || 0;
    r.armL.rotation.x -= bump(p.attack) * 1.2;
    r.cape0.rotation.x = .3 + w * .5 + Math.sin(t * 5) * .1; r.cape1.rotation.x = .35 + w * .55 + Math.sin(t * 5 + 1.4) * .1; r.cape2.rotation.x = .3 + w * .5 + Math.sin(t * 5 + 2.6) * .1;
  },
};

// Ruhehaltung, Angriffsart, Oberkante
const I = {
  pluen:   { rest: { armL: [-.35, 0, .3], armR: [-.75, 0, -.28] }, style: 'swing', height: 1.16 },
  schuetz: { rest: { armL: [-1.05, .25, .1], armR: [-.7, 0, .12] }, style: 'shoot', height: 1.1 },
  schild:  { rest: { armL: [-.95, 0, .1], armR: [-.7, 0, -.25] }, style: 'swing', height: 1.12 },
  wieder:  { rest: { armL: [-.75, 0, .12], armR: [-.95, 0, -.16] }, style: 'swing', height: 1.05 },
  wolf:    { style: 'swing', height: .9 },
  kraehe:  { style: 'swing', height: 2 },
  koloss:  { style: 'swing', height: 1.18 },
  koenig:  { style: 'swing', height: 1.5 },
  skel:    { rest: { armL: [-.7, 0, .16], armR: [-.6, 0, -.2] }, style: 'swing', height: 1.16 },
  shadow:  { rest: { armL: [-.8, 0, .3], armR: [-.8, 0, -.3] }, style: 'swing', height: 1.1 },
  patch:   { rest: { armL: [-.3, 0, .22], armR: [-.6, 0, -.24] }, style: 'swing', height: 1.08 },
  wall:    { style: 'swing', height: .8 },
  pavese:  { style: 'swing', height: 1.05 },
};
let n = 0;
const make = (key, id = key) => {
  const o = K.make('foe_' + id, B[id]), u = Object.assign(o.userData, I[key]), r = u.rig; if (A[key]) u.animate = A[key];
  if (key === 'kraehe') { u.phase = Math.random() * 20; u.birds = BP.map((_, i) => ({ n: r['bird' + i], wl: r['wL' + i], wr: r['wR' + i] })); }
  if (key === 'koenig') u.hem = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => r['hem' + i]);
  if (u.animate) u.animate(o, { walk: 0, t: 0, attack: 0 }); else K.pose(o, { style: u.style });
  return o;
};
const FOES = ['pluen', 'wolf', 'schuetz', 'schild', 'wieder', 'kraehe', 'koloss', 'koenig'], ALLIES = ['skel', 'shadow', 'patch', 'wall', 'pavese'];
G.M.enemy = key => { if (!FOES.includes(key)) key = 'pluen'; return make(key, key === 'pluen' && n++ % 2 ? 'pluen2' : key); }; // Plünderer abwechselnd mit Axt und Keule
G.M.ally = kind => make(ALLIES.includes(kind) ? kind : 'skel');
}
