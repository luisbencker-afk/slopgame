// Burghof der Koop-Karte: um den Bergfried ein gepflasterter Platz, sechs Straßen zu den Toren, dazwischen sechs Viertel.
// Schmiede · Kapelle · Markt · Stall · Kaserne · Brunnen und Garten. Baut mit dem Werkzeugkasten aus js/world-buildings.js (T).
// Örtlich im Viertel: +z zeigt vom Bergfried zur Mauerecke, y = 0 ist der Hofboden. Straßen liegen bei ±30°, frei ist |x| < (z / 2 - .8) / .87
G.jeKarte(G => {
G.YARD = { ring: 3.2, road: 1.25 };
// Mitte der Ecke k, Winkel und Punkt im Viertel → Welt
G.quarterDir = k => Math.PI - (k + .5) * Math.PI / 3;
G.quarterAt = (k, x, z) => { const a = G.quarterDir(k), c = Math.cos(a), s = Math.sin(a), O = G.CENTER; return [O.x + c * z + s * x, O.z + s * z - c * x]; };
G.yardTrees = () => [[5, 1.75, 6.3, .62], [5, -1.9, 7.1, .5], [1, 2.6, 7.6, .6], [1, -2.6, 7.4, .5], [3, .2, 9.6, .55]].map(([k, x, z, s]) => [...G.quarterAt(k, x, z), s]);
G.buildYard = T => {
  const { within, box, beam, tube, lathe, sheet, bat, vary, mix, mul, rr, rng, C, OAK, PLANK, OLD, STONE, STONE2, TILE, WARM, GHOST, house, barrel, woodpile, haystack, cart, paddock, wattle, runestone, boulder, crate, sack, well, stoneC, flames, toWorld, banner, OX, OZ, lin, post } = T;
  const O = G.CENTER, Y = T.Y, PI = Math.PI, TAU = PI * 2, { cos, sin, hypot } = Math, fire = (x, y, z, s = 1) => flames.push({ ...toWorld(x, y, z), s });
  const quarter = (k, f) => { const a = G.quarterDir(k); within(O.x, Y, O.z, Math.atan2(cos(a), sin(a)), f); };
  const flag = (x, y, z, w, h, col) => { const p = toWorld(x, y, z); banner({ at: [p.x - OX, p.y, p.z - OZ], dir: [.8, 0, .6], w, h, fly: 1, col }); };

  // ---------- Pflaster ----------
  within(O.x, Y, O.z, 0, () => {
    const lay = (x, z, a, w, d) => { if (rng() > .13) box(bat('fels'), x, rr(.025, .045), z, w - .025, .07, d - .025, vary(mix(STONE, STONE2, rng()), .16), { r: a + rr(-.05, .05), bev: .02, rough: .02 }); };
    for (let r = 2.55; r < 3.95; r += .34) { const n = Math.round(r * TAU / .4); for (let i = 0; i < n; i++) { const a = (i + r * 3 % 1) / n * TAU; lay(cos(a) * r, sin(a) * r, PI / 2 - a, .4, .34); } }
    for (let k = 0; k < 6; k++) { const a = PI - k * PI / 3, c = cos(a), s = sin(a); for (let r = 4.1, j = 0; r < 10.4; r += .33, j++) for (let i = -1.5; i <= 1.5; i++) { const q = i * .36 + (j % 2 ? .09 : -.09); lay(c * r - s * q, s * r + c * q, -a, .33, .36); } }
  });
  // Leuchtfeuer auf dem Bergfried: Eisenkorb voller Scheite
  within(O.x, T.keep, O.z, 0, () => { const m = bat('metal'), c = mul(C.ironDark, .8), w = bat('wood'); box(bat('stone'), 0, .14, 0, 1.1, .3, 1.1, STONE2, { bev: .03 }); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; tube(m, [[cos(a) * .34, .25, sin(a) * .34], [cos(a) * .52, .7, sin(a) * .52], [cos(a) * .6, 1.05, sin(a) * .6]], .024, .018, 5, c); } for (const [r, h] of [[.42, .45], [.57, .92]]) lathe(m, 0, h, 0, [[r, -.03], [r + .03, 0], [r, .03]], 24, c); for (let i = 0; i < 12; i++) { const a = rng() * TAU, r = rr(.15, .42), h = rr(.4, .9); tube(w, [[cos(a) * r, h - .2, sin(a) * r], [cos(a + 2.6) * r, h + .15, sin(a + 2.6) * r]], .07, .06, 7, vary(mix(C.bark, OAK, .3), .2)); } lathe(bat('lampe'), 0, .4, 0, [[.42, 0], [.3, .3], [.001, .4]], 14, mul(WARM, 2)); for (const [x, z, s] of [[0, 0, 5.2], [.26, .12, 3.6], [-.24, .16, 3.8], [.05, -.28, 3.4]]) fire(x, .75, z, s); });
  // Feuerkörbe am Platz, einer an jeder Straßenmündung
  const brazier = (x, z) => { const m = bat('metal'), c = mul(C.ironDark, .8); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; tube(m, [[x + cos(a) * .15, 0, z + sin(a) * .15], [x + cos(a) * .07, .42, z + sin(a) * .07]], .014, .012, 5, c); } lathe(m, x, .4, z, [[.03, 0], [.11, .04], [.15, .15], [.13, .15], [.08, .06], [.001, .05]], 12, c); lathe(bat('lampe'), x, .5, z, [[.12, 0], [.07, .04], [.001, .05]], 10, mul(WARM, 1.6)); fire(x, .56, z, 1.5); };
  for (let k = 0; k < 6; k++) quarter(k, () => brazier(0, 4.35));

  // ---------- Bausteine ----------
  // Zwei Häuser an der Mauer, Türen zur Straße
  const row = (a, b) => { const put = (s, o) => o && within(s * (o.x || 2.75), 0, o.z || 8.35, Math.atan2(s * .866, -.5), () => house(o.L || 2.2, o.B || 1.4, o.h || 1.05, o.rh || 1.1, o)); put(-1, a); put(1, b); };
  const shed = (x, z, ry, L, B, H, c) => within(x, 0, z, ry, () => { // offenes Pultdach auf Pfosten
    for (const a of [-1, 1]) for (const b of [-1, 1]) post([a * L / 2, -.05, b * B / 2], [a * L / 2, H + (b < 0 ? .3 : 0), b * B / 2], .08, .08);
    for (const b of [-1, 1]) beam(bat('wood'), [-L / 2 - .1, H + (b < 0 ? .3 : 0), b * B / 2], [L / 2 + .1, H + (b < 0 ? .3 : 0), b * B / 2], .07, .08, OAK); const a = Math.atan(.3 / B), n = Math.round(L / .17);
    for (let i = 0; i < n; i++) box(bat('wood'), (i + .5) / n * (L + .3) - (L + .3) / 2, H + .2, 0, (L + .3) / n - .008, .035, B + .45, vary(c, .2), { r: [a, 0, 0], bev: .006 }); });
  const stall = (x, z, ry, col) => within(x, 0, z, ry, () => { // Marktstand mit gestreiftem Tuch
    for (const a of [-1, 1]) for (const b of [-1, 1]) post([a * .5, -.05, b * .3], [a * .5, b < 0 ? .98 : .8, b * .3], .045, .045);
    box(bat('wood'), 0, .36, .16, 1.04, .04, .42, PLANK, { bev: .008 }); box(bat('wood'), 0, .18, .34, 1, .32, .025, vary(OLD, .1), { bev: .005 });
    for (let i = 0; i < 6; i++) sheet(bat('cloth'), 2, 6, (u, v, o) => { o[0] = ((i + u) / 6 - .5) * 1.16; o[1] = 1.02 - v * .26 - sin(v * PI) * .05; o[2] = -.38 + v * .86; }, i % 2 ? mix(C.linen, C.plaster, .5) : col, { flip: true });
    for (let i = 0; i < 9; i++) boulder(rr(-.42, .42), .42, rr(.02, .28), .1, .09, .1, vary([lin(0x9a4a22), lin(0xa8862c), lin(0x5f7030)][i % 3], .2)); });
  const dummy = (x, z, ry) => within(x, 0, z, ry, () => { const w = bat('wood'); tube(w, [[0, -.1, 0], [0, .95, 0]], .035, .03, 7, OLD); tube(w, [[-.3, .66, 0], [.3, .66, 0]], .024, .022, 6, OLD); lathe(bat('thatch'), 0, .3, 0, [[.06, 0], [.13, .08], [.15, .25], [.1, .42], [.04, .46]], 12, mix(C.straw, C.thatch, .3)); lathe(bat('cloth'), 0, .8, 0, [[.03, 0], [.08, .05], [.08, .13], [.001, .19]], 10, mix(C.linen, C.wicker, .5)); lathe(bat('wood'), .3, .55, .06, [[.12, 0], [.12, .02], [.001, .03]], 12, mix(OLD, lin(0x7d1f1a), .5)); });
  const rack = (x, z, ry) => within(x, 0, z, ry, () => { const w = bat('wood'), m = bat('metal'); for (const s of [-1, 1]) post([s * .45, -.05, 0], [s * .45, .55, 0], .05, .05); for (const y of [.18, .5]) beam(w, [-.5, y, 0], [.5, y, 0], .035, .04, OAK); for (let i = 0; i < 6; i++) { const X = -.36 + i * .145; tube(w, [[X, .02, .12], [X, 1.05, -.03]], .012, .011, 5, PLANK); lathe(m, X, 1.04, -.03, [[.001, -.02], [.03, .02], [.001, .16]], 4, C.iron); } });
  const tent = (x, z, ry, col) => within(x, 0, z, ry, () => { const L = 1.25, B = 1, H = .92; for (const s of [-1, 1]) sheet(bat('cloth'), 6, 6, (u, v, o) => { o[0] = s * B / 2 * (1 - v) * (1 + .1 * sin(v * PI)); o[1] = v * H - .04 * sin(u * PI) * sin(v * PI); o[2] = (u - .5) * L; }, vary(col, .08), { flip: s > 0 }); sheet(bat('cloth'), 1, 4, (u, v, o) => { o[0] = (u - .5) * B * (1 - v); o[1] = v * H; o[2] = -L / 2 + .02; }, mul(col, .7)); for (const e of [-1, 1]) tube(bat('wood'), [[0, -.05, e * L / 2], [0, H + .12, e * L / 2]], .022, .018, 6, OAK); });
  const grave = (x, z) => within(x, 0, z, [rr(-.08, .08), PI + rr(-.2, .2), rr(-.12, .12)], () => { const c = stoneC(); box(bat('fels'), 0, .22, 0, .12, .66, .06, c, { bev: .016, rough: .012 }); box(bat('fels'), 0, .38, 0, .34, .09, .058, c, { bev: .016 }); });

  // ---------- Schmiede ----------
  quarter(0, () => {
    row({ smoke: true, seed: 3, roof: 'shingle', roofC: TILE, plinth: .4, h: 1.15 }, { seed: 6, barn: true, B: 1.2, h: .9 }); shed(.1, 6.3, PI, 2.1, 1.5, 1.1, OLD);
    within(-.45, 0, 6.7, 0, () => { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const e = j % 2 * .08; box(bat('stone'), -.3 + i * .2 + e / 2, .07 + j * .13, 0, .195, .125, .6, stoneC(), { bev: .015, rough: .012 }); } lathe(bat('lampe'), 0, .55, 0, [[.24, 0], [.15, .07], [.001, .09]], 10, mul(WARM, 2)); fire(-.08, .58, 0, 1.7); fire(.1, .58, .06, 1.2); });
    within(.45, 0, 5.95, .4, () => { tube(bat('wood'), [[0, -.05, 0], [0, .3, 0]], .16, .15, 12, mix(C.bark, OLD, .4)); const m = bat('metal'), c = mul(C.iron, .8); box(m, 0, .34, 0, .16, .08, .12, c); box(m, 0, .43, 0, .4, .09, .14, c, { bev: .012 }); box(m, .25, .44, 0, .14, .05, .07, c); });
    barrel(1.05, 6.6, 1.1); woodpile(-1.35, 0, 6.5, PI / 2, .9, 5); rack(1.35, 5.75, -1); crate(.9, 0, 7.1, .3, .4); crate(-.2, 0, 8.6, .36, .2); crate(.2, 0, 8.7, .3, .7); woodpile(0, 0, 9.7, 0, 1.1, 6);
  });
  // ---------- Kapelle: das Gebäude selbst steht in world-buildings.js ----------
  quarter(1, () => {
    for (const [x, z] of [[-1.5, 6], [-1.9, 6.6], [-1.35, 6.9], [1.5, 6.1], [1.9, 6.7], [1.4, 7], [2.7, 8.6], [2.1, 8.9], [-2.2, 8.8], [-2.8, 8.4], [-3.2, 8.9], [3.3, 8.9]]) grave(x, z); runestone(-.95, 5.2, PI, .95); runestone(.95, 5.2, PI, .95); wattle([-1.25, 5.5], [-2.35, 7.4]); wattle([1.25, 5.5], [2.35, 7.4]);
  });
  // ---------- Markt ----------
  quarter(2, () => {
    row({ seed: 8, smoke: true, h: 1.2, rh: 1.2 }, { seed: 11, roof: 'shingle', roofC: mix(OLD, TILE, .5), smoke: true, h: 1.1 });
    stall(-1.15, 6.2, PI * .8, mix(C.blood, lin(0x9c2f20), .6)); stall(1.2, 6.2, -PI * .8, lin(0x2f5a63)); stall(0, 7.6, PI, lin(0xa87a24)); cart(.1, 9.4, 1.3, 'fass'); for (const a of [[-.5, 5.4, .9], [-.72, 5.55, 1], [.62, 5.35, 1.05]]) barrel(...a); sack(.35, 0, 6.6, 1.1, .4); sack(.1, 0, 6.75, 1, 1); crate(-.35, 0, 6.6, .3, .3); crate(1.1, 0, 7.4, .32, .5); crate(1.1, .31, 7.4, .24, .2);
  });
  // ---------- Stall ----------
  quarter(3, () => {
    row({ seed: 5, barn: true, L: 2.4, B: 1.5, h: 1 }, { seed: 7, barn: true, L: 2.1, h: .85 }); paddock([-.7, 5], [-1.75, 6.9], [1.75, 6.9], [.7, 5], [-.7, 5]); haystack(-.6, 8.3, .95); haystack(.45, 8.6, .75); cart(1.25, 7.6, 1.7, 'heu');
    within(0, 0, 6.5, 0, () => { box(bat('wood'), 0, .16, 0, .9, .04, .24, PLANK); for (const s of [-1, 1]) box(bat('wood'), 0, .22, s * .12, .9, .14, .03, OLD); box(bat('fels'), 0, .24, 0, .86, .01, .2, lin(0x2c4a52)); });
  });
  // ---------- Kaserne ----------
  quarter(4, () => {
    row({ seed: 2, L: 2.6, B: 1.5, h: 1.3, rh: 1, roof: 'shingle', roofC: TILE, plinth: .45, smoke: true }, null); const k = mix(C.linen, C.wicker, .35); tent(2.1, 7.4, -1.05, k); tent(3, 8.6, -1.05, mix(C.linen, C.blood, .4)); tent(.9, 9, PI, k);
    dummy(-1, 6.2, PI); dummy(-.25, 6.5, PI); dummy(.5, 6.2, PI); rack(1.35, 5.7, -.9); rack(-1.75, 6.9, 1);
    for (let i = 0; i < 9; i++) boulder(1 + cos(i * .7) * .24, .03, 7.75 + sin(i * .7) * .24, .13, .11, .13, stoneC()); for (let i = 0; i < 3; i++) tube(bat('wood'), [[1 + cos(i * 2.1) * .2, .02, 7.75 + sin(i * 2.1) * .2], [1, .2, 7.75]], .03, .025, 6, OAK); fire(1, .06, 7.75, 1.9); fire(1.07, .06, 7.82, 1.3);
  });
  // ---------- Brunnen und Garten ----------
  quarter(5, () => {
    row({ seed: 9, smoke: true, L: 2, h: 1.1 }, { seed: 12, smoke: true, h: 1, roof: 'shingle', roofC: mix(OLD, TILE, .3) }); within(0, 0, 5.75, 0, well);
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const x = s * (.55 + i * .75), z = 7.6; box(bat('fels'), x, .03, z, .5, .1, 1.3, mul(lin(0x4a3524), .8), { bev: .03, rough: .03 }); for (let j = 0; j < 7; j++) for (const q of [-.12, .12]) boulder(x + q, .11, z - .54 + j * .18, .13, .12, .13, vary([lin(0x5c7a35), lin(0x7a8a3c), lin(0x8a4a2a)][(i + (s > 0 ? 1 : 0)) % 3], .2)); } wattle([-1.75, 8.45], [1.75, 8.45]); barrel(-1, 5.6, 1); barrel(-1.15, 5.85, .9); sack(1, 0, 5.7, 1, 0);
  });
  // Fähnchen an den Dächern der Zelte und Stände
  quarter(4, () => { flag(2.1, 1.35, 7.4, .4, .22, null); flag(.9, 1.35, 9, .4, .22, null); });
};
});
