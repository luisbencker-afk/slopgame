// Gegner und Verbündete, gebaut aus figures.js (G.F). Blick nach +z, Füße bei y = 0.
// Freund/Feind: Gegner Kupfer, Rost, geschwärztes Eisen, zerlumpt; Verbündete kühl (Knochen, Silber, Schiefer) mit Geisterlicht.
G.M = G.M || {};
{
const K = G.F, Z = K.gear, P = K.PAL, A0 = K.add, T3 = K.tube, sin = Math.sin, cos = Math.cos, PI = Math.PI;
const inHand = (hand, build, r = [PI / 2, 0, 0], p = [0, 0, 0]) => Z.at(hand, p, r, 1, build); // Waffe zeigt entlang +z der Hand
const eyes = (head, col, y = .087, z = .07, dx = .024, s = .02) => { for (const x of [-dx, dx]) A0(head, 'ball', K.glow(col), [x, y, z], [s, s * .7, s * .7]); };
const bark = (n = 5, a = .1) => (w, t) => 1 + a * Math.pow(Math.abs(sin(w * n / 2 + t * 5)), .5) + .05 * K.wob(cos(w) * 3, t * 16, sin(w) * 3);
const limb = (p, c, pts, r, o = {}) => A0(p, T3(pts, r, { seg: 12, sub: 4, ...o }), c);
const spikes = (p, c, l, s) => Z.spine(p, l, c, s);

// ---------- Köpfe von Tier und Totem: gegossene Form, danach von Hand nachgeschnitten ----------
// form(geo, Farbe, Schnitte): Schnitt [x, y, z, rx, ry, rz, Tiefe (− hinein), Dunkel 0..1, Richtung?]; x > 0 gilt für beide Seiten. farbe(x, y, z) → Farbton je Ecke
const form = (g, hex, cuts, farbe) => {
  const p = g.attributes.position, n = g.attributes.normal, col = new Float32Array(p.count * 3), base = K.lin(hex);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i); let dx = 0, dy = 0, dz = 0, q = 1;
    for (const [cx, cy, cz, rx, ry, rz, d, k = 0, dir] of cuts) for (const s of cx ? [1, -1] : [1]) { const e = Math.exp(-(((x - cx * s) / rx) ** 2) - ((y - cy) / ry) ** 2 - ((z - cz) / rz) ** 2); if (e < .004) continue; q *= 1 - k * e; if (dir) { dx += dir[0] * s * d * e; dy += dir[1] * d * e; dz += dir[2] * d * e; } else { dx += n.getX(i) * d * e; dy += n.getY(i) * d * e; dz += n.getZ(i) * d * e; } }
    const c = farbe ? K.lin(farbe(x, y, z)) : base; col[i * 3] = c.r * q; col[i * 3 + 1] = c.g * q; col[i * 3 + 2] = c.b * q; p.setXYZ(i, x + dx, y + dy, z + dz);
  }
  g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
};
const fein = n => K.rich() ? n : Math.round(n * (K.mq > .5 ? 1.15 : 1.7)); // Köpfe behalten in der Menge genug Ecken für Augenhöhlen
// Querschnitte entlang z: [z, halbe Breite, halbe Höhe, Mitte y]
const laengs = (l, o) => K.loft(l.map(r => [r[0], r[1], r[2], 0, -r[3]]), o).rotateX(PI / 2);
const zahn = (p, c, x, y, z, w, h, ry = 0, spitz = .7) => A0(p, K.loft([[0, w * .5, w * .36], [h * .55, w * .52, w * .34], [h, w * .5 * spitz, w * .2]], { seg0: K.rich() ? 6 : 4, sub: 1 }), c, [x, y, z], [1, 1, 1], [0, ry, 0]);
// Totenschädel in den Maßen des Kopfes (Augen ±.025, .083). kiefer: Öffnung in Bogenmaß, luecken: fehlende Zähne
const schaedel = (h, { c = P.bone, zc = c, kiefer = .16, luecken = [2, 9], riss = 1, blick = null } = {}) => {
  const R = K.rich(), dunkel = K.tint(c, -.35);
  A0(h, form(K.loft([[.026, .003, .003, 0, .046], [.028, .021, .017, 0, .047], [.036, .027, .024, 0, .043], [.047, .035, .034, 0, .034], [.058, .047, .052, 0, .017], [.068, .0535, .06, 0, .006], [.08, .0545, .066, 0, .0], [.093, .058, .0715, 0, -.003], [.108, .062, .0745, 0, -.006], [.126, .0615, .073, 0, -.008], [.145, .053, .062, 0, -.008], [.16, .034, .041, 0, -.007], [.168, .003, .003, 0, -.006]], { seg: fein(44), sub: fein(3), pow: 2.15 }), c, [
    [.0255, .082, .066, .0165, .0135, .03, .03, .97, [0, 0, -1]], [.026, .0995, .066, .02, .0055, .02, .0065], [0, .098, .07, .008, .007, .02, .003], // Augenhöhlen, Brauenwulst
    [.0052, .0535, .066, .0055, .0075, .02, .02, .97, [0, 0, -1]], [0, .064, .066, .0052, .011, .02, .017, .95, [0, 0, -1]], [0, .079, .066, .005, .008, .02, .004], // Nasenloch, Nasenbein
    [.044, .0665, .046, .014, .0065, .022, .0075], [.0575, .09, .024, .014, .02, .024, -.009, .3], [.036, .047, .046, .011, .012, .02, -.011, .5], [.0535, .055, .012, .012, .012, .02, -.012, .5], // Jochbein, Schläfe, Wange
    [.03, .124, .06, .022, .018, .02, .003], [0, .036, .066, .02, .006, .012, .002],
  ]), c);
  for (const s of [-1, 1]) { limb(h, c, [[s * .041, .0655, .047], [s * .057, .067, .03], [s * .0635, .0695, .008], [s * .06, .074, -.014]], [.0055, .0048, .0042, .005], { seg: 8, sub: 3, flach: .7 }); A0(h, 'ball', P.black, [s * .0255, .0815, .041], [.031, .026, .02]); if (blick) A0(h, 'ball', K.glow(blick), [s * .0255, .0815, .0515], [.0125, .0105, .008]); }
  const bogen = (k, n, r) => { const a = (k / (n - 1) - .5) * 2.35; return [sin(a) * r, .03 + cos(a) * r * 1.18, a]; }, N = R ? 12 : 6;
  for (let i = 0; i < N; i++) { if (R && luecken.includes(i)) continue; const [x, z, a] = bogen(i, N, .0265); zahn(h, zc, x, .034, z, (R ? .0066 : .013) * (Math.abs(i - (N - 1) / 2) < 1 ? 1.2 : 1), -.0125 - (i * 7 % 3) * .001, a); }
  // Unterkiefer: Äste zum Gelenk, Kinn, eigene Zahnreihe; dreht sich ums Kiefergelenk
  Z.at(h, [0, .062, -.004], [kiefer, 0, 0], 1, g => {
    const u = [[-.052, .008, .0], [-.0515, -.018, .002], [-.0465, -.038, .012], [-.035, -.045, .034], [-.017, -.0475, .0525], [0, -.0485, .0585], [.017, -.0475, .0525], [.035, -.045, .034], [.0465, -.038, .012], [.0515, -.018, .002], [.052, .008, .0]];
    A0(g, form(T3(u, [.005, .0075, .009, .0082, .0088, .0098, .0088, .0082, .009, .0075, .005], { seg: 10, sub: 4, flach: .62, up: [0, 1, 0] }), c, [[0, -.056, .062, .014, .008, .012, .004], [.032, -.045, .04, .012, .006, .012, -.002, .35]]), c);
    A0(g, K.loft([[-.047, .03, .032, 0, .02], [-.044, .024, .026, 0, .02]], { seg: 12 }), dunkel);
    for (let i = 0; i < N; i++) { if (R && (i === 4 || i === 10)) continue; const [x, z, a] = bogen(i, N, .0245); zahn(g, zc, x, -.043, z + .001, R ? .006 : .012, .0125 - (i * 5 % 3) * .0012, a); }
  });
  if (riss && R) { limb(h, P.black, [[.018, .152, .046], [.024, .138, .058], [.017, .126, .0665], [.026, .114, .0672], [.022, .106, .071]], [.0008, .0016, .0014, .0012, .0004], { seg: 5, sub: 1 }); limb(h, P.black, [[.017, .126, .0665], [.008, .121, .0695]], .0009, { seg: 5, sub: 1 }); }
};
// Knochenhand um einen Griff entlang y (faust) oder offen mit gekrümmten Fingern
const knochenhand = (hand, side, { offen = false, c = P.bone, kralle = null, lang = 1 } = {}) => {
  hand.children.filter(m => m.isMesh).forEach(m => hand.remove(m)); const s = side === 'R' ? -1 : 1, R = K.rich(), g = R ? 7 : 4, w = R ? 1 : 1.35;
  if (!K.fine) { A0(hand, K.GEO.ball, c, [0, 0, .004], [.045, .07, .05]); return; }
  A0(hand, 'rock', c, [s * .012, .036, -.002], [.03, .022, .034]);
  for (let i = 0; i < 4; i++) {
    const q = i - 1.5, l = [.92, 1.05, 1, .8][i] * lang;
    if (offen) { const x = q * .0125, p = [[x * .5, .03, 0], [x * 1.35, -.006, .008], [x * 1.9, -.04 * l, .019], [x * 2.1, -.068 * l, .012], [x * 2.1, -.088 * l, -.004]]; limb(hand, c, p, [.0042 * w, .0062 * w, .0052 * w, .0046 * w, .002], { seg: g, sub: R ? 3 : 1 }); if (R) for (const k of [1, 2, 3]) A0(hand, 'ball', c, p[k], [.0135, .0125, .0135]); if (kralle) limb(hand, kralle, [p[3], [p[4][0], p[4][1] - .012, p[4][2] - .002], [p[4][0], p[4][1] - .05, p[4][2] - .02]], [.0055, .0045, .0006], { seg: 6 }); }
    else { const y = .019 - i * .0145, p = [[s * .02, .03 - i * .004, -.004], [s * .027, y, .012], [s * .012, y - .001, .031], [-s * .014, y - .002, .029], [-s * .022, y - .003, .01], [-s * .012, y - .003, -.004]]; limb(hand, c, p, [.0045 * w, .0064 * w, .0056 * w, .0054 * w, .0048 * w, .0028], { seg: g, sub: R ? 2 : 1 }); if (R) for (const k of [1, 2, 3, 4]) A0(hand, 'ball', c, p[k], [.0138, .0128, .0138]); }
  }
  limb(hand, c, offen ? [[-s * .008, .03, .004], [-s * .034, .008, .018], [-s * .042, -.024, .028]] : [[s * .002, .034, -.01], [-s * .02, .03, -.008], [-s * .024, .026, .016], [-s * .006, .024, .031]], offen ? [.005, .0065, .002] : [.0045, .006, .0055, .0025], { seg: g, sub: R ? 3 : 1 });
};

// ---------- Gesichter der Menschen und Toten ----------
// Jeder Schlüssel: Grundgesicht, danach zwei Abweichungen mit denselben Haar- und Bartformen. Die Mannschaft mischt daraus in js/crowd.js für jeden Mann ein eigenes Gesicht
const narbe = (x, y, X, Y, tief = .9) => ({ von: [x, y], nach: [X, Y], tief });
const GESICHT = {
  // Axtplünderer: Nase zweimal gebrochen, Hieb von der Stirn über das Auge bis in den Bart
  pluen: [{ alter: .43, haut: 0xa3714f, breite: .55, lang: .1, kiefer: .9, kinn: .5, wangen: -.3, jochbein: .6, stirn: 1, ohren: .4, nase: { lang: .1, breit: .9, hoecker: .8, spitz: -.5, krumm: .9 }, augen: { farbe: 0x74808a, gross: -.35, abstand: -.1, schraeg: .3, offen: .55 }, mund: { breit: .4, voll: -.3, winkel: -.8, offen: .12 }, brauen: { dick: .9, hoehe: -.6, zorn: 1 }, narben: [narbe(.03, .118, .026, .04), narbe(-.036, .05, -.018, .02, .7)], schmutz: .85, roete: .6, asym: .8, haar: { form: 'glatze', farbe: 0x3a2418 }, bart: { form: 'gabel', farbe: 0x4a2a1a } },
    { alter: .75, breite: -.6, lang: .8, kiefer: -.2, kinn: .9, wangen: -1, jochbein: 1, nase: { lang: .9, breit: -.3, hoecker: 1, spitz: .6, krumm: -.8 }, augen: { gross: -.1, abstand: -.3, schraeg: -.4 }, mund: { breit: -.2, winkel: -1 } }, { alter: .3, breite: 1, lang: -.6, kiefer: .7, kinn: -.7, wangen: 1, jochbein: -.3, nase: { lang: -.5, breit: 1, hoecker: -.3, spitz: -.9, krumm: .4 }, augen: { gross: .2, abstand: .4 }, mund: { breit: .8, winkel: -.3 } }],
  // Keulenplünderer: jung, feist, Pockennarben, Kriegsfarbe quer über den Augen
  pluen2: [{ alter: .35, haut: 0xb08062, breite: .9, lang: -.35, kiefer: .6, kinn: -.4, wangen: .8, jochbein: .1, stirn: .8, ohren: .8, nase: { lang: -.3, breit: 1, hoecker: -.2, spitz: -.8, krumm: -.6 }, augen: { farbe: 0x4a2f1e, gross: -.2, abstand: .35, schraeg: -.3, offen: .75 }, mund: { breit: .7, voll: .4, winkel: -.5, offen: .3 }, brauen: { dick: .6, hoehe: -.4, zorn: .9 }, narben: [narbe(-.05, .075, -.012, .052), narbe(.022, .02, .034, -.002, .8)], schmutz: .7, roete: .9, asym: .7, schminke: { farbe: 0x5a1414, art: 'streifen' }, haar: { form: 'zottel', farbe: 0x6a3a1e }, bart: { form: 'voll', farbe: 0x7a3f1e } },
    { alter: .8, breite: -.5, lang: .7, kiefer: -.3, kinn: .5, wangen: -1, jochbein: .8, nase: { lang: .8, breit: 0, hoecker: .9, spitz: .3, krumm: .7 }, augen: { abstand: -.3 }, mund: { breit: 0, offen: .1 } }, { alter: .5, breite: .2, lang: .2, kiefer: 1, kinn: 1, wangen: -.2, jochbein: .9, stirn: 1, nase: { lang: .3, breit: .5, hoecker: 1, spitz: -.2, krumm: -1 }, mund: { breit: .3, winkel: -1, offen: 0 } }],
  // Schütze: ausgemergelt, stechender Blick, Ruß um die Augen
  schuetz: [{ alter: .6, haut: 0xa58a72, breite: -.6, lang: .7, kiefer: -.3, kinn: .5, wangen: -1, jochbein: .9, stirn: .4, ohren: 0, nase: { lang: .8, breit: -.4, hoecker: .7, spitz: .7, krumm: -.4 }, augen: { farbe: 0xb58a3a, gross: .1, abstand: -.3, schraeg: .5, offen: .6 }, mund: { breit: -.1, voll: -.9, winkel: -.6, offen: 0 }, brauen: { dick: .1, hoehe: -.4, zorn: 1 }, narben: [narbe(-.012, .036, -.02, .008), narbe(.05, .07, .02, .05, .7)], schmutz: .9, roete: .1, asym: .5, schminke: { farbe: 0x1c1614, art: 'kohle' }, haar: { form: 'glatze', farbe: 0x241c18 }, bart: { form: 'stoppel', farbe: 0x2a201a } },
    { alter: .3, breite: .5, lang: -.4, kiefer: .4, kinn: -.4, wangen: .5, jochbein: .2, nase: { lang: -.4, breit: .6, hoecker: 0, spitz: -.6, krumm: .7 }, augen: { gross: -.2, abstand: .2 }, mund: { breit: .4 } }, { alter: .8, breite: 0, lang: .2, kiefer: 1, kinn: .8, wangen: -.5, stirn: 1, nase: { lang: .2, breit: .3, hoecker: 1, spitz: -.3, krumm: .9 }, mund: { breit: .5, winkel: -1 } }],
  schild: [{ alter: .6, haut: 0x9c7052, breite: .7, kiefer: 1, kinn: .8, stirn: 1, nase: { breit: .8, hoecker: .6, krumm: .7 }, augen: { farbe: 0x8a2a1a, offen: .5 }, brauen: { dick: .7, hoehe: -.6, zorn: 1 }, schmutz: .6, haar: { form: 'glatze', farbe: 0x241c18 }, bart: { form: 'keiner', farbe: 0x241c18 } }, {}, {}],
  // Hauptmann: kahl geschoren unter dem offenen Helm, Brandmal, geflochtener Bart, ein Auge milchig vernarbt
  hauptmann: [{ alter: .7, haut: 0x966a4e, breite: .7, lang: .25, kiefer: 1, kinn: 1, wangen: -.5, jochbein: .8, stirn: 1, ohren: .2, nase: { lang: .2, breit: .7, hoecker: 1, spitz: -.4, krumm: -.8 }, augen: { farbe: 0xc05a1e, gross: -.1, abstand: 0, schraeg: .4, offen: .6 }, mund: { breit: .5, voll: -.5, winkel: -1, offen: .08 }, brauen: { dick: 1, hoehe: -.7, zorn: 1 }, narben: [narbe(-.034, .12, -.022, .03, 1), narbe(-.05, .062, -.012, .046), narbe(.03, .05, .044, .012)], schmutz: .5, roete: .4, asym: .7, haar: { form: 'glatze', farbe: 0x1d1815 }, bart: { form: 'geflochten', farbe: 0x2a1c14 } }, {}, {}],
  // Wiedergänger: Haut wie altes Wachs über den Knochen
  wieder: [{ alter: 1, haut: P.skinDead, breite: -.5, lang: .7, kiefer: -.1, kinn: .4, wangen: -1, jochbein: 1, stirn: .7, ohren: .3, nase: { lang: -.4, breit: -.3, hoecker: .8, spitz: .5, krumm: .5 }, augen: { farbe: 0xb9c98a, gross: .5, abstand: 0, schraeg: -.5, offen: .8 }, mund: { breit: .5, voll: -1, winkel: -.8, offen: .9 }, brauen: { dick: -1, hoehe: .2, zorn: .4 }, narben: [narbe(-.045, .1, -.03, .06, 1), narbe(.02, .025, .045, .02, 1), narbe(.01, .13, .03, .112, .9)], schmutz: 1, roete: 0, asym: 1, haar: { form: 'kranz', farbe: 0x8d8672 }, bart: { form: 'keiner', farbe: 0x8d8672 } },
    { breite: .5, lang: 0, kiefer: .7, kinn: -.4, wangen: -.6, nase: { lang: -.9, breit: .6, hoecker: -.2, spitz: -.4, krumm: -.8 }, augen: { gross: .2, abstand: .4 }, mund: { breit: .8, offen: .6 } }, { breite: -.9, lang: 1, kinn: .9, kiefer: -.6, nase: { lang: .6, hoecker: 1, spitz: .8, krumm: .2 }, augen: { gross: .8, abstand: -.3 }, mund: { breit: 0, offen: 1 } }],
  // Flickenriese: zusammengenähter Schädel, wulstige Stirn, schwerer Unterkiefer
  patch: [{ alter: .7, haut: P.skinDead, breite: .9, lang: .2, kiefer: 1, kinn: 1, wangen: -.4, jochbein: .5, stirn: 1, ohren: 1, nase: { lang: -.4, breit: 1, hoecker: .2, spitz: -1, krumm: .8 }, augen: { farbe: 0xcfe0dc, gross: -.2, abstand: .4, schraeg: -.6, offen: .6 }, mund: { breit: .9, voll: .2, winkel: -.9, offen: .25 }, brauen: { dick: -.6, hoehe: -.3, zorn: .5 }, narben: [], schmutz: .5, roete: 0, asym: 1, haar: { form: 'glatze', farbe: 0x3a3632 }, bart: { form: 'keiner', farbe: 0x3a3632 } }, {}, {}],
};
const mischen = (a, b) => { const o = { ...a }; for (const k in b) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) ? mischen(a[k] || {}, b[k]) : b[k]; return o; };
K.mischen = mischen; K.gegnerGesicht = (key, g = 0) => mischen(mischen(K.LOOK, GESICHT[key][0]), g ? GESICHT[key][g] : {});
// Merkt sich, welche Netze am Kopf zu Haut, Haar und Bart gehören, und schützt Kopf und Hände in der sparsamen Fassung vor K.thin
K.antlitz = (o, c, looks) => {
  const r = K.rig(o), h = r.head, teile = h.children.filter(m => m.isMesh), schutz = m => { if (K.fine) return; if (!m.geometry.userData.eigen) { m.geometry = m.geometry.clone(); m.geometry.userData = { ...m.geometry.userData, eigen: 1 }; } m.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 99); }; for (const m of [...teile, ...r.handL.children, ...r.handR.children]) if (m.isMesh) schutz(m);
  if (K.fine && K.mq === 1) return o; const art = m => m.userData.haar === 'bart' ? -1 : m.userData.haar ? -2 : 0, n = teile.reduce((a, m) => a + m.geometry.attributes.position.count, 0), A = h.userData.antlitz = { teile, art: new Float32Array(n), mix: [], haar: K.lin(c.look.haar.farbe) }; let at = 0;
  const lage = m => { m.updateMatrix(); const v = new THREE.Vector3(), p = m.geometry.attributes.position, q = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(m.matrix).toArray(q, i * 3); return q; }, grund = teile.map(lage);
  for (const m of teile) { A.art.fill(art(m), at, at += m.geometry.attributes.position.count); }
  if (K.fine && looks) for (const look of looks) { // dieselben Netze mit anderer Schädelform: nur der Unterschied je Ecke bleibt übrig
    const k = K.node(null, 'kopf'), d = new Float32Array(n * 3), e = { ...c, look }; k.userData.look = look; K.gesicht(k, e); K.haar(k, e); let a = 0; const l = k.children.filter(m => m.isMesh);
    teile.forEach((m, i) => { const N = m.geometry.attributes.position.count, q = l[i] && art(l[i]) === art(m) && l[i].geometry.attributes.position.count === N ? lage(l[i]) : null; if (q) for (let j = 0; j < N * 3; j++) { const x = q[j] - grund[i][j]; d[a * 3 + j] = Math.abs(x) < .03 ? x : 0; } a += N; }); A.mix.push(d);
  }
  return o;
};
// Bogenschütze: Die linke Hand umschließt das Holz, die rechte sitzt mit den Fingern an der Nocke. s = Größe des Bogens, b = Schulterbreite.
// Liefert Bogenlage im Rumpf (r, p), Armhaltung, Streckung des rechten Arms und beide Griffe
const BOGEN = { armL: [-1.42, 0, -.12], r: [0, 0, -.12], p: [0, .032, -.03], nocke: [-.03, .015, -.17], hand: [-.025, .006, .023] };
K.schuetze = (b = 1, s = 1) => {
  const q = new THREE.Euler(...BOGEN.r), v = new THREE.Vector3(...BOGEN.nocke).multiplyScalar(s).add(new THREE.Vector3(...BOGEN.p)).applyEuler(q).add(new THREE.Vector3(...K.handOrt('L', BOGEN.armL, b, .93)));
  const d = v.clone().add(new THREE.Vector3(...BOGEN.hand)).sub(new THREE.Vector3(-.165 * b, .33, 0)), l = d.length(), reach = Math.min(.97, l / (1.1 * .34)); d.divideScalar(l); const armR = [Math.atan2(-d.z, -d.y), 0, Math.asin(d.x)], a = new THREE.Vector3(0, 1, 0).applyEuler(q);
  return { r: BOGEN.r, p: BOGEN.p, rest: { armL: BOGEN.armL, armR }, reach, griff: { L: K.griff('L', BOGEN.armL, BOGEN.r, { r: .026 * s, at: [0, 0, .01], halt: BOGEN.armL }), R: K.griffZiel('R', armR, b, v.toArray(), a.toArray(), { art: 'spann', r: .0045, reach }) } };
};
// In Ruhe bleiben die Finger an der Sehne, beim Schuss lässt der Arm nur wenig nach
K.sehne = reach => (o, p) => { const r = K.raw(o, { ...p, style: 'shoot' }); if (r) { r.reachR = reach + (r.reachR - .56) * .3; K.bend(o); } };
const SCHUETZ = K.schuetze();
// Mensch mit eigenem Gesicht; Abweichungen des Gesichts nur für die Mannschaft
const VOR = [PI / 2, 0, 0], greif = (key, R, L) => { const a = I[key].rest, g = {}; for (const [s, w] of [['R', R], ['L', L]]) if (w) g[s] = K.griff(s, a['arm' + s], w === 'offen' ? [0, 0, 0] : w, { halt: [0, 0, 0], art: w === 'offen' ? 'offen' : 'faust' }); return g; }; // Waffe entlang +z der Hand
const mensch = (key, o) => { const look = K.gegnerGesicht(key), c = { skin: look.haut, hair: look.haar.farbe, beard: look.bart.form === 'keiner' ? null : look.bart.farbe, face: true, ...o, look }; return K.antlitz(K.human(c), c, [1, 2].map(g => K.gegnerGesicht(key, g))); };
const leeren = n => { for (const m of [...n.children]) if (m.isMesh) n.remove(m); };
const wirbel = h => { for (let i = 0; i < (K.rich() ? 4 : 1); i++) A0(h, K.loft([[-.008, .015, .014], [-.003, .02, .019], [.004, .016, .015]], { seg: 10 }), P.boneDark, [0, -.034 + i * .02, -.012 + i * .002]); limb(h, P.boneDark, [[0, -.05, -.012], [0, .045, -.006]], .0125, { seg: 8, sub: 1 }); };
// Elle und Speiche statt eines glatten Schlauchs
const knochenarm = (f, side) => { const s = side === 'R' ? -1 : 1; leeren(f); for (const q of [-1, 1]) limb(f, q > 0 ? P.bone : P.boneDark, [[q * .012, .014, -.002], [q * .017, -.03, 0], [q * .017 * s, -.09, .003], [q * .012, -.138, 0]], [.0125, .0082, .0074, .0115], { seg: 8, sub: 3 }); A0(f, 'ball', P.bone, [0, .004, 0], [.044, .036, .04]); };

const knochenbein = (r, side) => {
  const s = side === 'R' ? -1 : 1, leg = r['leg' + side], shin = r['shin' + side], foot = r['foot' + side], c = P.bone, d = P.boneDark; leeren(leg); leeren(shin); leeren(foot);
  limb(leg, c, [[-s * .03, .02, 0], [s * .012, .012, 0], [s * .016, -.03, .002], [s * .004, -.11, .006], [0, -.18, .002], [0, -.205, 0]], [.016, .017, .0145, .0125, .0165, .02], { seg: 10, sub: 3 }); A0(leg, 'ball', c, [0, -.2, .02], [.032, .036, .022]);
  limb(shin, c, [[0, .004, .002], [0, -.02, .003], [0, -.1, .004], [0, -.19, .002]], [.022, .0165, .0105, .0145], { seg: 10, sub: 3 }); limb(shin, d, [[s * .02, -.008, -.006], [s * .022, -.1, -.007], [s * .014, -.19, -.002]], [.008, .006, .009], { seg: 7, sub: 3 });
  A0(foot, 'rock', c, [0, -.045, -.022], [.042, .05, .07]); A0(foot, 'rock', d, [0, -.034, .02], [.05, .036, .05]);
  for (let i = 0; i < (K.fine ? 5 : 2); i++) { const q = i - 2, l = 1 - Math.abs(q + s * .8) * .07; limb(foot, i % 2 ? d : c, [[q * .008, -.036, .03], [q * .0125, -.05, .072 * l], [q * .0145, -.062, .1 * l], [q * .0155, -.064, .122 * l], [q * .0155, -.07, .134 * l]], [.0065, .006, .0078, .0066, .003], { seg: 6, sub: K.rich() ? 3 : 1 }); }
};

const B = {};
// ---------- Gegner ----------
const pluen = club => () => {
  const haut = GESICHT[club ? 'pluen2' : 'pluen'][0].haut, o = mensch(club ? 'pluen2' : 'pluen', { griff: greif('pluen', VOR, 'offen'), coat: K.tint(P.rust, .1), sleeves: club ? haut : P.leatherDark, trousers: P.leatherDark, belt: P.black, bulk: 1.14, hunch: .22, wrap: P.leather }), r = K.rig(o), T = r.torso, b = 1.14; r.head.rotation.x = -.16;
  Z.mail(T, b, .14); Z.strips(T, b, .27, { n: 11, c: P.leatherDark, c2: P.rust }); Z.strap(T, 1, b); Z.fur(T, 0x4b372a, b, 1.05); Z.buckle(T, P.rust, .8);
  Z.tiers(T, 1, b, { c: P.ironDark, rim: P.rust, top: 'spike', s: .95 }); Z.chain(T, [[-.15, .32, .08], [-.04, .2, .15], [.1, .12, .15], [.16, .04, .09]], .013, P.ironDark); Z.vambrace(r.armL, P.ironDark); Z.vambrace(r.armR, P.leather);
  if (club) { A0(r.head, K.lathe([[.071, .104], [.077, .106], [.077, .126], [.071, .129]], { seg: 28 }), P.leatherDark, [0, 0, -.001], [1, 1, 1.09]); Z.rivets(r.head, P.rust, Z.circle(10, .0765, .116, 1.09), .011); Z.horns(r.head, P.boneDark, .9); inHand(r.handR, Z.flail); Z.tiers(T, -1, b, { c: P.rust, rim: P.ironDark, top: null, s: .85 }); }
  else { Z.hats.nasal(r.head, P.ironDark); Z.moon(r.head, P.rust, .72); inHand(r.handR, g => { Z.axe(g, .46); Z.chain(g, [[0, -.14, 0], [.02, -.22, .02], [0, -.3, 0]], .011); }); }
  return o;
};
B.pluen = pluen(false); B.pluen2 = pluen(true);

const bogenlage = () => { const i = new THREE.Quaternion().setFromEuler(new THREE.Euler(...BOGEN.armL)).invert().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...BOGEN.r))), e = new THREE.Euler().setFromQuaternion(i); return [[e.x, e.y, e.z], new THREE.Vector3(...BOGEN.p).applyQuaternion(i).toArray()]; };
B.schuetz = () => {
  const o = mensch('schuetz', { griff: SCHUETZ.griff, coat: P.leather, sleeves: P.rust, trousers: P.leatherDark, belt: P.black, hunch: .16, body: 'gambeson', wrap: P.cloth }), r = K.rig(o), T = r.torso; r.head.rotation.x = -.05;
  Z.hats.hood(r.head, K.tint(P.rust, -.1)); Z.cape(T, P.blood, .5, .44, 1); Z.strap(T, 1); Z.strips(T, 1, .24, { n: 9, c: P.leather, c2: P.ironDark });
  Z.at(T, [-.08, .22, -.2], [.12, 0, .38], 1, g => Z.quiver(g, P.rust, 6)); Z.tiers(T, 1, 1, { c: P.ironDark, rim: P.rust, top: 'spike', s: .85 }); Z.vambrace(r.armL, P.ironDark); Z.pouch(T, [-.1, -.02, .13], 1);
  inHand(r.handL, g => { Z.bow(g, { wood: P.woodDark, fletch: P.blood }); spikes(g, P.ironDark, [[0, .4, -.02, 0, .3, 1], [0, -.4, -.02, 0, -.3, 1]], .09); }, ...bogenlage()); return o;
};

// Offener Kriegshelm: Glocke mit Stirnreif, tiefer Nacken, spitze Wangenklappen; das Gesicht bleibt frei
const offen = h => {
  Z.coif(h, P.ironDark); const E = [1, 1, 1.09]; A0(h, K.lathe([[.08, .108], [.087, .108], [.087, .13], [.081, .165], [.06, .205], [.028, .232], [0, .24]], { seg: 32, sub: 2 }), P.ironDark, [0, 0, 0], E); A0(h, K.lathe([[.085, .102], [.093, .105], [.093, .124], [.085, .128]], { seg: 32 }), P.rust, [0, 0, 0], E); Z.rivets(h, P.iron, Z.circle(14, .0925, .115, 1.09), .009);
  limb(h, P.rust, [[0, .125, .1], [0, .18, .084], [0, .235, .02], [0, .215, -.06], [0, .13, -.099]], .009, { seg: 7, flach: .7 });
  for (const x of [-1, 1]) A0(h, K.sheet(6, 9, (u, v) => { const a = -.25 + u * .98 * (1 - v * .12), k = 1 - v * .05; return [x * cos(a) * .0885 * k, .108 - v * (.135 - Math.abs(u - .55) * .035), sin(a) * .0965 * k]; }, .007), P.ironDark);
};
const schild = haupt => () => {
  const b = 1.22, o = mensch(haupt ? 'hauptmann' : 'schild', { griff: greif('schild', VOR, [0, 0, PI / 2]), coat: P.ironDark, sleeves: null, body: 'mail', trousers: P.cloth, belt: P.leather, bulk: b }), r = K.rig(o), T = r.torso;
  Z.plate(T, P.ironDark, b); Z.scroll(T, b, P.rust, .135); Z.lames(T, b, { rows: 3, len: .24, c: P.ironDark, rim: P.rust }); Z.tabard(T, P.blood, b, .26, .13); Z.buckle(T, P.rust); for (const s of [-1, 1]) { Z.tiers(T, s, b, { c: P.ironDark, rim: P.rust, top: 'beast', topC: P.rust }); Z.vambrace(r[s > 0 ? 'armL' : 'armR'], P.ironDark); Z.greave(r[s > 0 ? 'legL' : 'legR'], P.ironDark); }
  if (haupt) offen(r.head); else Z.hats.helm(r.head, P.ironDark); Z.moon(r.head, P.iron, .85); inHand(r.handR, g => Z.blade(g, .5, .07));
  Z.at(r.handL, [0, .02, .06], [.95, 0, -.1], 1, g => { Z.round(g, P.blood, P.leatherDark, .3); Z.beast(g, [0, 0, .035], [0, 0, 0], .95, P.rust, P.ember); spikes(g, P.ironDark, [0, 1, 2, 3, 4, 5, 6, 7].map(i => [cos(i * PI / 4) * .29, sin(i * PI / 4) * .29, -.02, cos(i * PI / 4), sin(i * PI / 4), .2]), .075); }); return o;
};

B.schild = schild(false);

// Aufgerissene Wange: freiliegende Zahnreihen und Hautfetzen
const wunde = h => {
  if (!K.fine) return; const L = h.userData.look, R = K.rich(), at = (x, y, d) => { const a = K.punkt(L, x, y); return [a[0] + a[3] * d, a[1] + a[4] * d, a[2] + a[5] * d, Math.atan2(a[3], a[5])]; }, u = [[.014, .031], [.021, .0405], [.032, .0445], [.042, .04], [.045, .031], [.04, .0225], [.029, .018], [.019, .0225], [.014, .031]];
  { const q = [at(.0295, .031, .0012), ...u.map(q => at(...q, .0005))], p = []; for (let i = 1; i < q.length - 1; i++) for (const k of [0, i, i + 1]) p.push(...q[k].slice(0, 3)); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); if (g.attributes.normal.getZ(0) < 0) { for (let i = 0; i < p.length; i += 9) for (let e = 0; e < 3; e++) { const t = p[i + 3 + e]; p[i + 3 + e] = p[i + 6 + e]; p[i + 6 + e] = t; } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); } A0(h, g, [0x140a08, 3]); } limb(h, [0x6a4038, 3], u.map(q => at(...q, -.0004).slice(0, 3)), R ? [.0014, .0024, .0019, .0026, .0018, .0025, .0016, .0024, .0014] : .0024, { seg: R ? 6 : 4, sub: R ? 4 : 1 });
  for (let i = 0; i < (R ? 5 : 3); i++) { const x = .0195 + i * (R ? .0053 : .01), w = R ? .005 : .0085, o = at(x, .037, .003), v = at(x, .025, .003); zahn(h, 0xa89a72, o[0], .0392 - Math.abs(i - 2) * .0004, o[2], w, i === 1 ? -.0045 : -.0082, o[3]); if (i !== 3) zahn(h, 0x9c8e68, v[0], .0222, v[2], w, .0076, v[3]); }
  if (R) for (const x of [.024, .035]) limb(h, [0x7d8570, 3], [at(x, .0435, .001).slice(0, 3), at(x + .001, .033, .0032).slice(0, 3), at(x - .001, .02, .0008).slice(0, 3)], [.0014, .0008, .0013], { seg: 5, sub: 3 });
};

B.wieder = () => {
  const o = mensch('wieder', { griff: greif('wieder', 'offen'), coat: P.mud, sleeves: P.skinDead, trousers: P.leatherDark, boots: P.skinDead, belt: P.leatherDark, bulk: .96, hunch: .62 }), r = K.rig(o), T = r.torso; r.head.rotation.set(-.12, .15, .28);
  Z.ribs(T, .98, P.boneDark, P.rust); Z.strips(T, 1, .3, { n: 11, c: P.leatherDark, c2: P.rust }); Z.tiers(T, 1, 1, { c: P.rust, rim: P.ironDark, top: 'spike', s: 1 }); Z.rags(T, .3, [[-.14, -.09, .4, P.mud, .13, 0], [0, -.13, .5, P.leatherDark, .14, 0], [.12, -.1, .36, P.mud, .12, 0]]);
  eyes(r.head, P.poison, .084, .0665, .024, .0085); wunde(r.head);
  for (const [x, l] of [[-.06, .17], [-.025, .23], [.02, .2], [.06, .14]]) limb(r.head, P.boneDark, [[x, .15, -.03], [x * 1.3, .08, -.09], [x * 1.4, .1 - l, -.085]], [.014, .013, .002], { seg: 6 });
  Z.chain(r.armR, [[-.03, -.27, .03], [.03, -.29, .035], [.02, -.42, .05]], .015, P.rust); Z.vambrace(r.armR, P.rust); Z.arrow(T, [-.16, .46, -.36], [-.06, .24, -.06]); knochenhand(r.handL, 'L', { offen: true, c: P.boneDark, lang: 1.3, kralle: 0x3a322a }); return o;
};

B.wolf = () => {
  const o = K.node(null, 'root'), b = K.node(o, 'body', [0, .5, 0]), F = [0x5a5350, -2], D = [0x2c2a2b, -2], fur = (w, t) => 1 + .05 * sin(w * 9 + t * 30) + .04 * sin(w * 5 - t * 17);
  A0(b, T3([[0, .04, -.42], [0, .045, -.32], [0, .02, -.18], [0, .015, -.02], [0, -.015, .16], [0, .02, .3], [0, .08, .38]], [.05, .115, .11, .125, .175, .16, .1], { seg: 24, sub: 5, flach: 1.12, up: [1, 0, 0], disp: fur }), F);
  for (const z of [.04, -.03, -.1, -.17]) for (const x of [-1, 1]) limb(b, P.boneDark, [[x * .06, .115, z], [x * .125, .03, z + .02], [x * .1, -.08, z + .05]], [.007, .011, .004], { seg: 6 });
  Z.tufts(b, D[0], [0, 1, 2, 3, 4, 5, 6].map(i => [i % 2 ? .035 : -.035, .17 - i * .012, .3 - i * .1, 1.2 - i * .07]), .15); Z.tufts(b, F[0], [[-.13, 0, .2], [.13, 0, .2], [0, -.14, .22], [-.09, -.02, -.3], [.09, -.02, -.3]], .15); spikes(b, P.rust, [0, 1, 2, 3, 4].map(i => [0, .16 - i * .012, .22 - i * .13, 0, 1, -.55]), .17);
  Z.at(b, [0, .06, .33], [1.15, 0, 0], 1, g => { A0(g, K.lathe([[.145, -.03], [.16, -.025], [.16, .025], [.145, .03]], { seg: 22 }), P.leatherDark); spikes(g, P.iron, Array.from({ length: 10 }, (_, i) => [cos(i * .628) * .155, 0, sin(i * .628) * .155, cos(i * .628), 0, sin(i * .628)]), .075); }); Z.chain(b, [[.05, -.1, .38], [.07, -.2, .36], [.05, -.29, .3]], .015, P.ironDark);
  const h = K.node(b, 'head', [0, .13, .4]); limb(h, F, [[0, -.1, -.16], [0, -.02, -.07], [0, .035, .02]], [.13, .125, .09], { disp: fur, seg: 18 });
  const S = [0x716862, -2], ton = (x, y, z) => y > .085 - z * .12 ? 0x4a4442 : y < .02 && z > .02 ? 0x8a8078 : 0x645b56;
  A0(h, form(laengs([[-.08, .03, .03, .05], [-.06, .064, .06, .053], [-.02, .088, .08, .055], [.03, .097, .08, .052], [.07, .085, .072, .046], [.105, .06, .056, .04], [.14, .045, .043, .031], [.2, .039, .035, .023], [.255, .035, .031, .017], [.29, .028, .025, .015], [.303, .012, .013, .014], [.306, .002, .002, .014]], { seg: fein(40), sub: fein(4), disp: (w, t) => 1 + (K.rich() ? .022 * sin(w * 9 + t * 34) + .018 * sin(w * 17 - t * 25) : 0) }), S[0], [
    [.055, .083, .104, .019, .013, .022, .012, .92, [-.6, 0, -1]], [.05, .104, .096, .026, .008, .022, .013], [0, .088, .115, .013, .016, .026, -.008, .3], [.08, .03, .045, .02, .026, .035, .008], [.055, .05, .11, .014, .012, .025, -.004, .35], // Augenlager, Brauen, Stirnfurche, Backen
    ...[.16, .182, .204].map((z, i) => [.018, .05 - i * .005, z, .03, .02, .0055, -.0055, .55]), [.032, .014, .22, .008, .009, .05, .006], [.03, -.004, .19, .02, .0075, .11, -.003, .8], [0, .055, .15, .012, .012, .09, .004], // Nasenfalten, Lefzen, Nasenrücken
  ], ton), S); A0(h, form(K.loft([[-.018, .009, .01], [-.012, .02, .016], [.004, .024, .018], [.015, .019, .014], [.02, .004, .004]], { seg: fein(18), sub: 2 }), 0x17171a, [[.0095, -.001, .014, .005, .006, .012, -.007, .9, [0, 0, -1]], [0, -.008, .016, .0025, .012, .012, -.003, .8]]), [0x17171a, -1], [0, .027, .3]);
  A0(h, K.sheet(8, 8, (u, v) => { const x = u * 2 - 1; return [x * .062 * (1 - v * .5), .145 - x * x * .035 - v * .082, .0 + v * .23]; }, .012), P.ironDark); limb(h, P.rust, [[0, .16, -.02], [0, .14, .09], [0, .072, .24]], [.009, .012, .004]);
  for (const x of [-1, 1]) { for (const [k, c, z] of [[1, F, 0], [.68, [0x2a2020, 3], .0075]]) A0(h, K.sheet(6, 8, (u, v) => { const q = (u * 2 - 1) * (1 - Math.pow(v, 1.7)) * (.75 + .5 * Math.sin(Math.min(1, v * 1.6) * PI * .75)); return [x * (.058 + v * .036 + q * .032 * k), .105 + v * .148 * (k < 1 ? .86 : 1) + (k < 1 ? .012 : 0), -.012 - v * .045 + z + (1 - q * q) * -.016]; }, .009), c); // Ohr mit dunkler Muschel
    limb(h, [0x1b1716, 3], [[x * .031, .076, .121], [x * .047, .0925, .113], [x * .066, .092, .094]], [.0025, .0048, .002], { seg: 6 }); limb(h, [0x1b1716, 3], [[x * .031, .076, .121], [x * .05, .073, .116], [x * .066, .083, .095]], [.0022, .004, .002], { seg: 6 }); A0(h, 'ball', P.black, [x * .056, .0835, .1195], [.006, .017, .006], [0, x * .75, 0]);
    limb(h, P.bone, [[x * .024, -.006, .266], [x * .0275, -.034, .277], [x * .025, -.058, .266]], [.0082, .0068, .0008], { seg: 7 }); limb(h, [0x5a2a28, 3], [[x * .014, -.01, .284], [x * .028, -.007, .25], [x * .034, -.006, .18], [x * .042, -.004, .1]], [.005, .0065, .0055, .003], { seg: 6 });
    for (let i = 0; i < 6; i++) limb(h, P.bone, [[x * (.0305 + i * .0022), -.007, .236 - i * .023], [x * (.032 + i * .0022), -.02 - (i === 3 ? .008 : 0), .233 - i * .023], [x * (.031 + i * .0022), -.028 - (i === 3 ? .012 : (i % 2) * .004), .229 - i * .023]], [.0068, .0058, .0008], { seg: 5, sub: 1, flach: 1.5 }); for (let i = 0; i < 3; i++) zahn(h, P.bone, x * (.0035 + i * .0066), -.006, .291 - i * .003, .0062, -.0125 - i * .002, 0, .4);
    Z.tufts(h, F[0], [[x * .085, .04, -.01, 1], [x * .08, .0, .0, 1.1], [x * .07, .085, -.045, .9]], .12); }
  eyes(h, P.lantern, .0835, .11, .051, .025);
  const j = K.node(h, 'jaw', [0, -.03, .08]); limb(j, S, [[0, .004, -.07], [0, -.012, -.02], [0, -.022, .05], [0, -.017, .13], [0, -.008, .185], [0, -.004, .2]], [.05, .052, .038, .029, .022, .006], { flach: .62, seg: 18, up: [1, 0, 0], disp: fur }); limb(j, [0x4a2422, 3], [[0, .004, -.02], [0, .001, .08], [0, .005, .175]], [.034, .026, .015], { flach: .3, up: [1, 0, 0] });
  limb(j, [0x8a3f3a, 3], [[0, .008, -.02], [0, .018, .05], [0, .016, .12], [0, .006, .168], [0, .004, .176]], [.016, .02, .019, .013, .003], { flach: .32, up: [1, 0, 0], seg: 14, disp: w => 1 - .16 * Math.pow(Math.max(0, sin(w)), 12) }); // Zunge mit Furche
  for (const x of [-1, 1]) { limb(j, P.bone, [[x * .0175, .0, .172], [x * .022, .026, .181], [x * .0205, .047, .174]], [.0075, .0062, .0008], { seg: 7 }); for (let i = 0; i < 5; i++) zahn(j, P.bone, x * (.0225 + i * .0034), .0, .148 - i * .025, .014, .019 + (i === 2 ? .009 : 0), PI / 2, .15); for (let i = 0; i < 3; i++) zahn(j, P.bone, x * (.003 + i * .0055), .003, .1865 - i * .002, .0055, .0115, 0, .4); }
  const t = K.node(b, 'tail', [0, .06, -.37]); limb(t, D, [[0, .01, .02], [0, -.09, -.1], [0, -.22, -.19], [0, -.35, -.25]], [.04, .065, .06, .003], { disp: fur, seg: 14 }); Z.tufts(t, D[0], [[0, -.12, -.13], [0, -.2, -.18]], .14);
  for (const [n, x, z, hind] of [['FL', .09, .24, 0], ['FR', -.09, .24, 0], ['HL', .085, -.27, 1], ['HR', -.085, -.27, 1]]) { const u = K.node(b, 'up' + n, [x, -.04, z]), k = hind ? .07 : -.03; limb(u, F, [[0, .07, 0], [0, -.05, hind ? -.01 : .01], [0, -.15, k * .5], [0, -.235, k]], hind ? [.075, .088, .058, .034] : [.07, .072, .048, .036], { disp: fur, seg: 14 }); const l = K.node(u, 'lo' + n, [0, -.22, k]); limb(l, F, [[0, .03, 0], [0, -.09, -k * .7], [0, -.19, -k * .8]], [.036, .027, .03]); A0(l, 'ball', D, [0, -.205, -k * .8 + .025], [.075, .055, .11]); for (const q of [-.022, 0, .022]) limb(l, P.boneDark, [[q, -.2, -k * .8 + .06], [q * 1.2, -.208, -k * .8 + .09], [q * 1.2, -.235, -k * .8 + .1]], [.009, .008, .001], { seg: 5, sub: 2 }); if (!hind) Z.tufts(u, F[0], [[0, -.1, -.04, .8]], .1); }
  return o;
};

// Anführer des Endlos-Modus: dieselben Körper, aber gerüstet und gezeichnet
B.leitwolf = () => {
  const o = B.wolf(), r = K.rig(o), b = r.body, h = r.head; for (let i = 0; i < 5; i++) Z.at(b, [0, .15 - i * .012, .2 - i * .11], [-.25, 0, 0], 1, g => { A0(g, K.sheet(14, 5, (u, v) => { const a = (u - .5) * 2.5; return [sin(a) * (.17 - i * .008), cos(a) * .1 - .06 + v * .012, v * .13 - .04]; }, .01), i % 2 ? P.ironDark : P.iron); A0(g, T3(Array.from({ length: 9 }, (_, k) => { const a = (k / 8 - .5) * 2.5; return [sin(a) * (.172 - i * .008), cos(a) * .1 - .046, .09]; }), .009, { seg: 6, sub: 2 }), P.bronze); });
  Z.tufts(b, 0x8d8a86, [[-.1, .1, .3, 1.3], [.1, .1, .3, 1.3], [0, .16, .3, 1.4], [-.12, 0, .3, 1.2], [.12, 0, .3, 1.2]], .2); Z.horns(h, P.boneDark, .95); Z.beast(b, [0, -.02, .4], [.5, 0, 0], .8, P.bronze, P.ember); eyes(h, P.ember, .085, .116, .046, .03); return o;
};
B.hauptmann = () => {
  const o = schild(true)(), r = K.rig(o), T = r.torso, b = 1.22; Z.cape(T, P.blood, .68, .56, b); Z.fur(T, 0x3a2f2a, b, 1.25); for (const s of [-1, 1]) Z.tasset(T, s > 0 ? .1 : PI - .1, b, { w: .2, len: .26, c: P.ironDark, rim: P.rust }); Z.sash(T, P.blood, b, .3); Z.moon(r.head, P.bronze, 1.2); Z.plume(r.head, P.blood, { y: .19, s: 1.3 }); return o;
};

const BIRDS = 6, BP = [[0, 1.62, .22], [-.36, 1.42, .1], [.34, 1.5, .02], [-.14, 1.76, -.2], [.22, 1.34, -.32], [-.34, 1.58, -.38]];
B.kraehe = () => {
  const o = K.node(null, 'root'), D = [0x23242a, -1], E = [0x4a4c56, -1];
  for (let i = 0; i < BIRDS; i++) {
    const b = K.node(o, 'bird' + i, BP[i]), s = i % 3 === 0 ? 1.12 : .95; b.scale.set(s, s, s); limb(b, D, [[0, .01, -.2], [0, 0, -.1], [0, 0, .02], [0, .025, .1], [0, .045, .15], [0, .04, .175]], [.02, .055, .07, .055, .046, .02], { disp: (w, t) => 1 + .05 * sin(w * 6 + t * 25) });
    A0(b, form(laengs([[.085, .034, .034, .035], [.115, .043, .042, .045], [.145, .04, .038, .05], [.168, .026, .025, .048], [.178, .004, .004, .047]], { seg: fein(18), sub: 2 }), D[0], [[.036, .058, .15, .012, .01, .012, -.007, .8], [.032, .068, .148, .016, .006, .016, .005]]), D);
    for (const [y, q, w] of [[.05, 1, 1], [.034, -1, .72]]) limb(b, [q > 0 ? 0x3a3734 : 0x2c2a29, 3], [[0, y, .15], [0, y + q * .004, .195], [0, y - (q > 0 ? .004 : .009), .235], [0, y - (q > 0 ? .022 : .017), q > 0 ? .272 : .25]], [.02 * w, .017 * w, .011 * w, .0008], { seg: 8, sub: 3, flach: .8 });
    for (const x of [-1, 1]) { A0(b, 'ball', K.glow(P.ember), [x * .0345, .0575, .1515], [.012, .012, .012]); limb(b, 0x2b2927, [[x * .024, -.045, -.03], [x * .028, -.085, -.05], [x * .028, -.1, -.03]], [.007, .0055, .005], { seg: 5, sub: 2 }); for (const [u, v] of [[-.016, .022], [0, .03], [.016, .022], [0, -.02]]) limb(b, 0x2b2927, [[x * .028, -.1, -.03], [x * .028 + u * .8, -.106, -.03 + v], [x * .028 + u, -.128, -.03 + v * 1.25]], [.0045, .004, .0006], { seg: 4, sub: 2 }); } for (let k = -2; k <= 2; k++) Z.feather(b, [k * .012, .01, -.15], [k * .045, 0, -.34 + Math.abs(k) * .015], .045, k % 2 ? E : D); Z.tufts(b, D[0], [[0, -.015, .11, .6]], .08);
    if (i % 3 === 0) limb(b, P.rust, [[-.03, .085, .12], [0, .1, .14], [.03, .085, .12]], .008); 
    for (const [n, x] of [['L', 1], ['R', -1]]) { const w = K.node(b, 'w' + n + i, [x * .035, .03, .02]); limb(w, D, [[0, 0, .03], [x * .13, .015, .06], [x * .25, -.01, .035], [x * .32, -.03, 0]], [.022, .024, .016, .003]); for (let k = 0; k < 9; k++) { const t = (k + .3) / 9, px = x * (.03 + t * .27), L = .15 + .09 * t, a = t * t * 1.25; Z.feather(w, [px, .005 - t * .02, .04 - t * .02], [px + x * sin(a) * L, -.01 - t * .05, .04 - cos(a) * L], .052, k % 3 ? D : E); } }
  } return o;
};

B.koloss = () => {
  const o = K.node(null, 'root'), b = K.node(o, 'body', [0, .36, 0]), W = [0x6a5540, -3], D = [0x3f3226, -3];
  limb(b, W, [[0, -.1, 0], [0, .08, .02], [0, .28, .02], [0, .44, .0]], [.17, .19, .2, .13], { seg: 36, sub: 7, disp: bark(18, .12) });
  for (const [x, z, X, Q, c, w] of [[-.14, .08, .12, .16, D, .07], [.15, .06, -.04, .17, W, .065], [-.17, -.06, -.22, .03, W, .085], [.17, -.07, .22, .0, D, .085], [.02, -.14, -.12, -.15, D, .08], [-.05, .15, .19, .09, W, .045]]) limb(b, c, [[x, -.12, z], [x * .8 + X * .3, .1, (z + Q) * .62], [X, .42, Q * .8]], [w, w * .95, w * .7], { disp: bark(9, .16), seg: 14, sub: 7 });
  limb(b, W, [[-.34, .36, -.02], [-.16, .44, -.04], [.16, .44, -.04], [.34, .36, -.02]], [.09, .15, .15, .09], { seg: 22, sub: 6, disp: bark(12, .13) });
  for (const y of [.03, .2]) { A0(b, K.lathe([[.225, y - .03], [.24, y - .026], [.24, y + .026], [.225, y + .03]], { seg: 30 }), P.ironDark, [0, 0, .01]); spikes(b, P.rust, Array.from({ length: 9 }, (_, i) => [cos(i * .698) * .235, y, sin(i * .698) * .235 + .01, cos(i * .698), 0, sin(i * .698)]), .07); } Z.chain(b, [[-.24, .4, .08], [-.12, .2, .24], [.08, .1, .25], [.23, .02, .14]], .022, P.ironDark);
  Z.tufts(b, P.moss, [[-.26, .5, -.02, 1.2], [.26, .49, -.04, 1.1], [.02, .56, -.12, 1.3], [-.12, .54, .02, 1], [.13, .55, -.02, 1], [-.33, .42, .03, 1], [.33, .41, .02, 1]], .2);
  for (const [a, m, e] of [[[-.17, .46, -.08], [-.26, .64, -.14], [-.2, .84, -.18]], [[.1, .48, -.12], [.13, .68, -.2], [.25, .84, -.2]], [[.24, .44, -.06], [.36, .58, -.08], [.4, .74, -.06]]]) { limb(b, D, [a, m, e], [.05, .035, .004], { disp: bark(5, .12), sub: 6 }); limb(b, D, [m, [m[0] * 1.35, m[1] + .04, m[2] - .02], [m[0] * 1.6, m[1] + .14, m[2] - .06]], [.024, .017, .001], { seg: 7 }); }
  Z.skull(b, [.09, .3, .215], 1.05); Z.skull(b, [-.12, .06, .22], .85);
  const h = K.node(b, 'head', [0, .4, .17]); A0(h, form(K.loft([[-.13, .012, .012, 0, .045], [-.11, .05, .04, 0, .045], [-.07, .082, .07, 0, .052], [-.02, .1, .088, 0, .052], [.03, .115, .1, 0, .046], [.08, .122, .102, 0, .038], [.12, .104, .088, 0, .022], [.155, .062, .054, 0, .004], [.17, .004, .004]], { seg: fein(64), sub: fein(6), disp: (w, t) => { const v = Math.max(0, sin(w)); return 1 + (.1 - v * .055) * Math.pow(Math.abs(sin(w * 9 + t * 5)), .5) + .04 * K.wob(cos(w) * 3, t * 14, sin(w) * 3); } }), D[0], [
    [.05, .043, .135, .027, .019, .06, .06, .97, [0, 0, -1]], [.058, .078, .135, .042, .013, .04, .024], [.022, .07, .15, .014, .012, .03, .012], [0, .02, .15, .017, .04, .03, .026], [0, -.012, .15, .026, .012, .03, .012], [.012, -.014, .168, .006, .006, .02, -.012, .8], // Augenhöhlen, Brauen, Nase
    [0, -.052, .13, .062, .0135, .05, .06, .97, [0, 0, -1]], [.058, -.04, .115, .016, .01, .04, .025, .9, [0, 0, -1]], [.072, .0, .115, .024, .022, .03, .014], [0, -.032, .14, .05, .006, .03, .009], [0, -.076, .13, .045, .008, .03, .012], [.045, -.012, .14, .006, .022, .03, -.008, .6], [0, .108, .13, .05, .004, .03, -.008, .7], [.02, .122, .11, .03, .003, .03, -.006, .6], // Maul, Wangen, Lippen, Furchen
  ], (x, y, z) => K.wob(x * 30, y * 12, z * 30) > .25 ? 0x4f4130 : 0x43362a), D);
  for (const [x, u, l] of [[-.044, 1, .02], [-.028, 1, .031], [-.012, 1, .02], [.008, 1, .026], [.026, 1, .034], [.043, 1, .018], [-.036, -1, .026], [-.018, -1, .019], [.002, -1, .03], [.02, -1, .018], [.037, -1, .028]]) limb(h, u > 0 ? P.boneDark : W, [[x, -.052 + u * .016, .126 - x * x * 9], [x * 1.02, -.052 + u * (.016 - l * .5), .134 - x * x * 9], [x * .95, -.052 + u * (.016 - l), .13 - x * x * 9]], [.0085, .0065, .0008], { seg: 5, sub: 2 }); // Splitterzähne
  for (const x of [-1, 1]) { A0(h, 'ball', K.glow(P.ember), [x * .05, .042, .106], [.026, .019, .016]); limb(h, P.boneDark, [[x * .058, -.075, .12], [x * .082, -.075, .165], [x * .074, -.012, .188]], [.017, .014, .001], { seg: 8, sub: 4 }); limb(h, D, [[x * .09, .12, .02], [x * .19, .2, 0], [x * .22, .33, .04]], [.03, .021, .001], { disp: bark(4, .12) }); limb(h, D, [[x * .15, .165, .01], [x * .2, .18, .03], [x * .25, .235, .05]], [.014, .01, .0008], { seg: 6 }); }
  Z.tufts(h, P.moss, [[-.045, -.095, .09, 1.1], [.0, -.105, .1, 1.5], [.045, -.095, .09, 1.1], [-.09, .13, .02, .8], [.06, .145, .03, .9]], .15);
  for (const [n, x] of [['L', 1], ['R', -1]]) {
    const a = K.node(b, 'arm' + n, [x * .29, .36, 0]); limb(a, W, [[0, .05, 0], [x * .09, -.14, .02], [x * .08, -.3, .06], [x * .06, -.47, .1]], [.095, .1, .085, .125], { seg: 22, sub: 7, disp: bark(12, .14) }); limb(a, D, [[x * .1, .02, .05], [x * .0, -.16, .13], [x * .13, -.34, .13]], [.035, .034, .02], { disp: bark(5, .14), sub: 6 });
    A0(a, K.lathe([[.1, -.03], [.118, -.026], [.118, .026], [.1, .03]], { seg: 22 }), P.ironDark, [x * .07, -.34, .075], [1, 1, 1], [.2, 0, 0]); Z.chain(a, [[x * .15, -.34, .1], [x * .19, -.46, .12], [x * .16, -.58, .12]], .019, P.ironDark); Z.tufts(a, P.moss, [[x * .06, .06, 0, 1.2], [x * .1, -.04, -.03, 1]], .18);
    for (const [fx, fz] of [[-.07, .06], [0, .1], [.07, .06], [.03, -.05]]) limb(a, D, [[x * .06 + fx * .6, -.47, .1 + fz * .5], [x * .06 + fx * 1.4, -.56, .1 + fz * 1.2], [x * .06 + fx, -.67, .12 + fz * 1.5]], [.038, .032, .004], { disp: bark(4, .1) });
    const l = K.node(o, 'leg' + n, [x * .15, .34, 0]); limb(l, W, [[-.02 * x, .06, 0], [0, -.1, .02], [x * .02, -.24, 0], [x * .02, -.325, 0]], [.115, .125, .1, .15], { seg: 22, sub: 6, disp: bark(12, .14) }); for (let i = 0; i < 7; i++) { const w = i * .898 + .3; limb(l, i % 2 ? W : D, [[x * .02 + sin(w) * .07, -.2, cos(w) * .07], [x * .02 + sin(w) * .14, -.3, cos(w) * .14], [x * .02 + sin(w) * .23, -.33, cos(w) * .23]], [.03, .035, .004], { disp: bark(4, .1) }); }
  } return o;
};

B.koenig = () => {
  const o = K.node(null, 'root'), b = K.node(o, 'body'), G1 = K.tint(P.moss, .1);
  A0(b, K.loft([[.02, .29, .25, 0, -.03], [.2, .25, .21, 0, -.03], [.5, .2, .16, 0, -.03], [.72, .22, .15, 0, -.01], [.84, .17, .12], [.9, .08, .08, 0, .02]], { seg: 56, sub: 6, disp: K.fold(10, .13), dy: a => .025 * sin(a * 7) }), P.pineDark); Z.at(b, [0, .5, -.01], [0, 0, 0], 1.12, g => { Z.ribs(g, 1.12, P.boneDark, P.rust); Z.strips(g, 1.15, .4, { gap: .32, n: 13, c: P.ironDark, c2: P.bronze }); Z.lames(g, 1.1, { rows: 2, len: .15, c: P.bronze, rim: P.rust, y: .05 }); Z.beast(g, [0, .05, .15], [0, 0, 0], .95, P.bronze, P.ember); for (const s of [-1, 1]) Z.tiers(g, s, 1.25, { c: P.ironDark, rim: P.bronze, top: 'spike', s: 1.15 }); Z.chain(g, [[-.18, .3, .1], [-.08, .12, .19], [.08, .12, .19], [.18, .3, .1]], .015); });
  Z.tufts(b, G1, Array.from({ length: 18 }, (_, i) => { const a = 2.1 + i * .27; return [cos(a) * .2, .9 - (i % 2) * .05, sin(a) * .14 - .02, 1 + (i % 3) * .2]; }), .2);
  for (let i = 0; i < 9; i++) { const w = .55 + i * (PI * 2 - 1.1) / 8, n = K.node(b, 'hem' + i, [sin(w) * .2, .4, cos(w) * .17 - .03]); n.rotation.order = 'YXZ'; n.rotation.y = w; A0(n, K.sheet(8, 14, (u, v) => { const x = u * 2 - 1; return [x * .075 * (1 + v * .3), -v * (.36 + i % 2 * .03) + (v > .85 ? .04 * sin(x * 7 + i) : 0), .03 + v * .1 + .014 * sin(x * 5 + v * 5)]; }, .012), [G1, P.pineDark, P.leatherDark][i % 3]); if (i % 3 === 1) Z.chain(n, [[0, 0, .05], [.02, -.15, .1], [0, -.3, .13]], .013, P.rust); }
  const h = K.node(b, 'head', [0, .9, .1]); limb(h, P.leatherDark, [[0, -.13, -.12], [0, -.04, -.06], [0, .04, -.01]], [.1, .09, .07]);
  Z.at(h, [0, .062, -.004], [.6, 0, 0], 1, g => { // Schädel eines Hirschs, Schnauze entlang +z
    A0(g, form(laengs([[-.09, .012, .012, .006], [-.078, .046, .042, .006], [-.045, .072, .06, .004], [0, .08, .065, .002], [.035, .081, .061, 0], [.07, .064, .052, -.004], [.105, .047, .045, -.009], [.15, .038, .039, -.013], [.2, .035, .033, -.016], [.24, .0365, .024, -.021], [.266, .028, .013, -.026], [.278, .004, .003, -.028]], { seg: fein(52), sub: fein(5) }), P.bone, [
      [.08, .016, .038, .03, .021, .024, .036, .97, [-1, 0, -.1]], [.066, .042, .036, .02, .009, .034, .011], [.07, .014, .07, .016, .02, .009, .008], [.066, -.012, .04, .02, .008, .03, .009], // Augenhöhle mit Rand
      [0, .014, .222, .0125, .03, .036, .026, .96, [0, -1, 0]], [.02, .008, .225, .008, .016, .04, .005], [0, .03, .15, .012, .016, .04, .005], [.044, .016, .108, .016, .013, .028, -.011, .6], [.045, -.012, .105, .016, .007, .045, .008], [.034, -.034, .19, .02, .012, .035, -.007, .4], // Nasenöffnung, Tränengrube, Leiste
      [0, .062, .02, .018, .02, .05, -.007, .25], [.03, .06, .0, .016, .014, .03, .005],
    ], (x, y, z) => K.wob(x * 40, y * 40, z * 30) > .3 ? 0xa2977b : z < .02 ? 0xada287 : P.bone), P.bone);
    for (const x of [-1, 1]) { for (let i = 0; i < 6; i++) zahn(g, P.boneDark, x * (.034 - i * .0012), -.036, .06 + i * .0165, .0155, -.02 - (i % 2) * .002, PI / 2, .7); limb(g, P.boneDark, [[x * .058, .0, -.05], [x * .062, -.05, -.035], [x * .056, -.09, .005], [x * .04, -.092, .07], [x * .022, -.076, .15], [x * .011, -.068, .225], [x * .006, -.062, .25]], [.012, .016, .018, .0155, .0115, .009, .005], { seg: 12, sub: 4, flach: .6, up: [0, 1, 0] }); for (let i = 0; i < 5; i++) zahn(g, P.bone, x * (.039 - i * .0035), -.082 + i * .0025, .07 + i * .0165, .0145, .017, PI / 2, .6); for (let i = 0; i < 3; i++) zahn(g, P.bone, x * (.0035 + i * .0062), -.06, .25 - i * .005, .0065, .016, x * i * .3, .8);
      A0(g, 'ball', P.black, [x * .046, .016, .037], [.044, .034, .038]); if (K.rich()) { limb(g, P.black, [[x * .002, .056, .06], [x * .022, .05, .062], [x * .03, .052, .045], [x * .05, .046, .012]], .0011, { seg: 4, sub: 2 }); limb(g, P.black, [[x * .013, .029, .11], [x * .017, .024, .15], [x * .014, .018, .185]], .001, { seg: 4, sub: 2 }); } }
    if (K.rich()) limb(g, P.black, [[0, .066, -.03], [.003, .067, .01], [-.002, .058, .05], [0, .043, .09], [.001, .034, .13], [0, .026, .17]], .0011, { seg: 4, sub: 2 });
  });
  A0(h, K.lathe([[.08, 0], [.09, .005], [.088, .04], [.078, .045]], { seg: 24 }), P.bronze, [0, .095, -.01], [1, 1, 1.05], [.15, 0, 0]); spikes(h, P.bronze, Array.from({ length: 7 }, (_, i) => { const a = i * .449 + .22; return [cos(a) * .085, .125, sin(a) * .088 - .01, cos(a) * .3, 1, sin(a) * .3]; }), .08);
  for (const x of [-1, 1]) {
    A0(h, 'ball', K.glow(P.bone), [x * .066, .053, .037], [.012, .017, .017]); const p = [[x * .035, .11, 0], [x * .15, .2, -.06], [x * .3, .28, -.06], [x * .4, .42, -.01], [x * .38, .6, .05]]; limb(h, P.boneDark, p, [.034, .03, .026, .02, .001], { sub: 7, seg: 12, disp: bark(6, .12) }); for (const [i, e, w] of [[1, [x * .13, .36, .06], .02], [2, [x * .26, .5, .03], .021], [3, [x * .54, .54, -.03], .018], [2, [x * .42, .23, .07], .017], [1, [x * .2, .13, .09], .015], [3, [x * .48, .4, .11], .015]]) limb(h, P.bone, [p[i], [(p[i][0] + e[0]) / 2, (p[i][1] + e[1]) / 2 - .015, (p[i][2] + e[2]) / 2], e], [w, w * .8, .001], { seg: 8 });
    Z.tufts(h, G1, [[x * .27, .27, -.06, 1], [x * .16, .2, -.06, .8]], .15); Z.chain(h, [[x * .38, .38, -.02], [x * .37, .28, -.02], [x * .38, .18, -.02]], .012, P.bronze); Z.bell(h, [x * .38, .17, -.02], .05);
    const a = K.node(b, 'arm' + (x > 0 ? 'L' : 'R'), [x * .25, .76, .03]); limb(a, [0x5a4a3a, -3], [[0, .03, 0], [x * .07, -.13, .0], [x * .07, -.24, .01], [x * .04, -.42, .09]], [.055, .056, .043, .04], { disp: bark(8, .12), sub: 6, seg: 14 }); Z.tufts(a, G1, [[0, .05, 0, 1.2], [x * .04, -.03, -.02, 1]], .18); Z.rags(a, -.12, [[x * .07, -.04, .26, G1, .1, .3], [x * .04, .04, .2, P.pineDark, .08, .2]]); A0(a, K.lathe([[.042, -.05], [.056, -.045], [.062, .045], [.05, .05]], { seg: 16 }), P.bronze, [x * .055, -.33, .05], [1, 1, 1], [.4, 0, 0]);
    for (const [fx, fz] of [[-.035, .02], [0, .04], [.035, .02], [x * -.05, -.02]]) limb(a, P.boneDark, [[x * .04 + fx * .6, -.41, .09], [x * .04 + fx * 1.6, -.5, .11 + fz], [x * .04 + fx * 1.3, -.61, .15 + fz]], [.017, .015, .001], { seg: 7 });
  } return o;
};

// ---------- Verbündete ----------
B.skel = () => {
  const o = K.human({ skin: P.bone, coat: P.slate, sleeves: P.bone, trousers: P.bone, boots: P.boneDark, belt: P.leatherDark, bulk: .9, hair: null, face: false }), r = K.rig(o), T = r.torso; leeren(r.head); wirbel(r.head); for (const s of ['L', 'R']) { knochenhand(r['hand' + s], s); knochenarm(r['fore' + s], s); knochenbein(r, s); }
  schaedel(r.head, { blick: P.ghost }); Z.at(r.head, [0, .02, -.008], [0, 0, 0], .98, g => { A0(g, K.lathe([[.08, .088], [.09, .092], [.087, .125], [.066, .19], [.03, .23], [0, .24]], { seg: 24, sub: 2 }), P.iron, [0, 0, 0], [1, 1, 1.08]); spikes(g, P.bronze, [[0, .23, 0, 0, 1, 0]], .08); }); Z.flares(r.head, P.iron);
  Z.ribs(T, .95, P.bone, P.iron); Z.tabard(T, P.slate, .95, .28, .15); Z.lames(T, .95, { rows: 2, len: .17, c: P.iron, rim: P.slate }); for (const s of [-1, 1]) Z.tiers(T, s, .95, { c: P.iron, rim: P.slate, top: 'spike', s: .85 }); Z.vambrace(r.armR); inHand(r.handR, g => Z.blade(g, .46, .055)); Z.at(r.handL, [.02, .06, .088], [.7, 0, 0], .72, g => Z.shield(g, P.slate, P.linen)); return o;
};
B.shadow = () => {
  const k = 0x24262d, o = K.human({ skin: k, coat: k, trousers: k, boots: k, belt: k, bulk: .92, hunch: .3, hair: null, face: false }), r = K.rig(o), T = r.torso; r.head.rotation.x = -.2; leeren(r.head); schaedel(r.head, { c: 0x33363f, zc: 0x6d7079, kiefer: .42, luecken: [1, 5, 8], riss: 0, blick: P.ghost }); Z.hats.hood(r.head, k); Z.ribs(T, .95, P.ironDark, P.slate); for (const s of [-1, 1]) Z.tiers(T, s, .95, { c: P.ironDark, rim: P.slate, top: 'spike', s: .95 }); Z.strips(T, 1, .42, { n: 13, c: 0x33363f, c2: P.ironDark });
  for (const [n, x, l] of [[0, -.12, .58], [1, 0, .74], [2, .12, .52]]) { const c = K.node(T, 'cape' + n, [x, .33, -.07]); A0(c, K.sheet(9, 14, (u, v) => { const q = u * 2 - 1; return [x * v * .8 + q * .1 * (1 + v * .2), .03 - v * l + (v > .8 ? .1 * (v - .8) * 5 * sin(q * 7 + n) : 0), -v * .05 + .018 * sin(q * 5 + v * 6 + n)]; }, .01), k); }
  for (const s of ['L', 'R']) { knochenhand(r['hand' + s], s, { offen: true, c: 0x3a3d47, lang: 1.35, kralle: P.iron }); } return o;
};
// Grobe Naht auf der Haut: Punkte [x, y] im Gesicht
const naht = (h, pts, n) => { const L = h.userData.look, p = pts.map(q => { const a = K.punkt(L, ...q); return [a[0] + a[3] * .0004, a[1] + a[4] * .0004, a[2] + a[5] * .0004]; }); limb(h, [0x3a2a26, 3], p, .0016, { seg: 5, sub: 4 }); if (K.rich()) for (let i = 0; i < n; i++) { const t = (i + .5) / n * (pts.length - 1), k = Math.min(pts.length - 2, t | 0), f = t - k, x = pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, y = pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f, dx = pts[k + 1][0] - pts[k][0], dy = pts[k + 1][1] - pts[k][1], d = Math.hypot(dx, dy) || 1, q = [-1, 0, 1].map(s => { const a = K.punkt(L, x - dy / d * .0062 * s, y + dx / d * .0062 * s), o = s ? 0 : .0026; return [a[0] + a[3] * o, a[1] + a[4] * o, a[2] + a[5] * o]; }); limb(h, P.black, q, .0011, { seg: 5, sub: 2 }); } };
B.patch = () => {
  const b = 1.5, o = mensch('patch', { griff: greif('patch', VOR, [0, 0, 0]), coat: P.wool, sleeves: P.skinDead, trousers: P.cloth, bulk: b, hunch: .2 }), r = K.rig(o), T = r.torso; r.head.position.set(.03, .37, .05); r.head.rotation.set(-.12, 0, -.14);
  A0(T, 'rock', P.skinDead, [0, .31, -.09], [.46, .28, .28]); Z.plate(T, P.ironDark, b * .98); Z.strips(T, b, .26, { n: 13, c: P.leather, c2: P.iron }); Z.buckle(T, P.iron, 1.1); Z.tiers(T, -1, b, { c: P.iron, rim: P.slate, top: 'spike', s: 1.1 }); Z.chain(T, [[-.2, .36, .08], [-.05, .2, .17], [.12, .14, .17], [.22, .04, .1]], .018, P.iron);
  A0(r.head, K.lathe([[.068, .1], [.076, .104], [.066, .15], [.036, .182], [0, .19]], { seg: 20 }), P.iron); naht(r.head, [[-.05, .1], [-.03, .088], [-.016, .062], [-.03, .035], [-.02, .004]], 7); naht(r.head, [[.014, .128], [.03, .112], [.052, .09]], 4); for (const x of [-1, 1]) A0(r.head, 'cyl', P.ironDark, [x * .068, .03, 0], [.022, .04, .022], [0, 0, PI / 2]);
  limb(r.armL, P.skinDead, [[.02, .06, 0], [.045, -.06, 0], [.03, -.17, 0]], [.09, .115, .085], { seg: 18 }); limb(r.foreL, P.skinDead, [[.03, .02, 0], [.035, -.06, 0], [.02, -.15, 0]], [.08, .1, .07], { seg: 18 }); A0(r.foreL, K.lathe([[.09, -.03], [.106, -.025], [.106, .025], [.09, .03]], { seg: 20 }), P.ironDark, [.03, -.08, 0]); spikes(r.foreL, P.iron, [0, 1, 2, 3, 4].map(i => [.03 + cos(i * 1.257) * .1, -.08, sin(i * 1.257) * .1, cos(i * 1.257), 0, sin(i * 1.257)]), .07); for (const m of r.handL.children) if (m.isMesh) { m.position.multiplyScalar(1.85).add(new THREE.Vector3(.02, 0, .005)); m.scale.multiplyScalar(1.85); } // Faust eines viel größeren Mannes
  inHand(r.handR, g => Z.axe(g, .42)); Z.vambrace(r.armR, P.iron); Z.greave(r.legL, P.iron); for (const [x, y, z] of [[0, .345, .125], [-.06, .35, .12], [.06, .35, .12]]) A0(T, 'box', P.black, [x, y, z], [.008, .05, .012], [0, 0, x * 3]); return o;
};
B.wall = () => {
  const o = K.node(null, 'root'), W = P.bone, D = P.boneDark; for (const [x, z, s] of [[0, -.3, .3], [.03, 0, .36], [-.02, .3, .3], [.12, -.15, .22], [-.12, .15, .22]]) A0(o, 'rock', K.tint(P.woodDark, .12), [x, .04, z], [s * 1.05, s * .6, s * 1.2], [z * 5, z * 3, x]);
  const bone = (a, b, c, w) => { const m = a.map((v, k) => (v + b[k]) / 2), at = t => a.map((v, k) => v + (b[k] - v) * t); limb(o, c, [a, at(.1), m, at(.9), b], [w * .9, w * .6, w * .45, w * .6, w * .8], { seg: 9 }); for (const d of [-1, 1]) A0(o, 'ball', c, [b[0], b[1], b[2] + d * w * .5], [w * 1.2, w * 1.2, w * 1.2]); };
  [[-.4, .5, .1], [-.29, .68, -.05], [-.17, .6, .1], [-.06, .78, -.06], [.06, .64, .08], [.17, .74, -.04], [.29, .58, .06], [.4, .52, -.1]].forEach(([z, h, t], i) => { const x = i % 2 ? .04 : -.04; bone([x, 0, z], [x - .13, h, z + t], i % 3 ? W : D, .045); if (i % 2) spikes(o, P.iron, [[x - .13, h, z + t, -.3, 1, 0]], .16); });
  for (const [z1, y1, z2, y2, x] of [[-.44, .2, .1, .34, -.12], [-.08, .36, .44, .2, -.13], [-.42, .4, .4, .46, .02]]) bone([x, y1, z1], [x, y2, z2], W, .038); Z.chain(o, [[-.17, .5, -.4], [-.2, .3, -.15], [-.2, .34, .15], [-.17, .5, .4]], .02, P.ironDark);
  for (const [x, y, z, ry, s] of [[-.2, .24, -.24, -1.7, 1.35], [-.21, .2, .16, -1.4, 1.4], [-.16, .56, -.02, -1.6, 1.3], [.16, .3, .28, 1.4, 1.2]]) Z.at(o, [x, y, z], [0, ry, .1], s, g => Z.skull(g, [0, 0, 0], 1, null, D)); return o;
};
B.pavese = () => {
  const o = K.node(null, 'root'), b = K.node(o, 'body', [0, .02, 0]); b.rotation.z = -.16; const pt = (u, v, k = 0) => { const q = u * 2 - 1, w = .29 * (v > .8 ? Math.sqrt(1 - ((v - .8) / .2) ** 2 * .75) : 1); return [-.03 - (1 - q * q) * .035 - k, .03 + v * .92, q * w]; };
  A0(b, K.paint(K.sheet(20, 22, (u, v) => pt(u, v), .02), (x, y, z) => Math.abs(z) < .045 ? P.bronze : (z < 0) !== (y > .5) ? P.slate : P.linen), [P.slate, -1]); A0(b, K.sheet(20, 22, (u, v) => { const p = pt(1 - u, v); return [p[0] + .024, p[1], p[2]]; }, .012), P.wood);
  const l = []; for (let i = 0; i <= 10; i++) l.push(pt(0, i / 10)); for (let i = 1; i < 6; i++) l.push(pt(i / 6, 1)); for (let i = 10; i >= 0; i--) l.push(pt(1, i / 10)); l.push(pt(0, 0)); A0(b, T3(l, .018, { seg: 8, sub: 1 }), P.iron); Z.at(b, [-.085, .55, 0], [0, -PI / 2, 0], 1.5, g => Z.beast(g, [0, 0, 0], [0, 0, 0], 1, P.iron)); for (const y of [.15, .3, .8]) Z.rivets(b, P.iron, [-.24, -.14, .14, .24].map(z => [-.06, y, z]), .026);
  spikes(b, P.ironDark, [[0, .05, -.2, 0, -1, 0], [0, .05, 0, 0, -1, 0], [0, .05, .2, 0, -1, 0]], .1); Z.at(o, [.1, .68, 0], [0, 0, -2.7], 1, g => Z.shaft(g, 0, .74, .026)); return o;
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
  schuetz: { rest: SCHUETZ.rest, style: 'shoot', height: 1.1 },
  schild:  { rest: { armL: [-.95, 0, .1], armR: [-.7, 0, -.25] }, style: 'swing', height: 1.12 },
  wieder:  { rest: { armL: [-.75, 0, .12], armR: [-.95, 0, -.16] }, style: 'swing', height: 1.05 },
  wolf:    { style: 'swing', height: .9 },
  kraehe:  { style: 'swing', height: 2 },
  leitwolf: { style: 'swing', height: 1 },
  hauptmann: { rest: { armL: [-.95, 0, .1], armR: [-.7, 0, -.25] }, style: 'swing', height: 1.2 },
  koloss:  { style: 'swing', height: 1.18 },
  koenig:  { style: 'swing', height: 1.5 },
  skel:    { rest: { armL: [-.7, 0, .16], armR: [-.6, 0, -.2] }, style: 'swing', height: 1.16 },
  shadow:  { rest: { armL: [-.8, 0, .3], armR: [-.8, 0, -.3] }, style: 'swing', height: 1.1 },
  patch:   { rest: { armL: [-.3, 0, .22], armR: [-.6, 0, -.24] }, style: 'swing', height: 1.08 },
  wall:    { style: 'swing', height: .8 },
  pavese:  { style: 'swing', height: 1.05 },
};
A.leitwolf = A.wolf; A.schuetz = K.sehne(SCHUETZ.reach);
let n = 0;
const make = (key, id = key) => {
  const o = K.make('foe_' + id, () => { const q = B[id](); q.userData.rest = I[key].rest; const h = K.rig(q).head; if (h) delete h.userData.karte; return q; }), u = Object.assign(o.userData, I[key]), r = u.rig; if (A[key]) u.animate = A[key];
  if (key === 'kraehe') { u.phase = Math.random() * 20; u.birds = BP.map((_, i) => ({ n: r['bird' + i], wl: r['wL' + i], wr: r['wR' + i] })); }
  if (key === 'koenig') u.hem = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => r['hem' + i]);
  if (u.animate) u.animate(o, { walk: 0, t: 0, attack: 0 }); else K.pose(o, { style: u.style });
  return o;
};
const FOES = ['pluen', 'wolf', 'schuetz', 'schild', 'wieder', 'kraehe', 'koloss', 'koenig', 'leitwolf', 'hauptmann'], ALLIES = ['skel', 'shadow', 'patch', 'wall', 'pavese'];
G.M.enemy = (key, v) => { if (!FOES.includes(key)) key = 'pluen'; return make(key, key === 'pluen' && (v ?? n++) % 2 ? 'pluen2' : key); }; // Plünderer abwechselnd mit Axt und Keule
G.M.ally = kind => make(ALLIES.includes(kind) ? kind : 'skel');
}
