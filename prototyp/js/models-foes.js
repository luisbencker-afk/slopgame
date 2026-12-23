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

const B = {};
// ---------- Gegner ----------
const pluen = club => () => {
  const o = K.human({ coat: K.tint(P.rust, .1), sleeves: club ? P.skin : P.leatherDark, trousers: P.leatherDark, belt: P.black, bulk: 1.14, hunch: .22, wrap: P.leather, beard: club ? 0x4a2f22 : null }), r = K.rig(o), T = r.torso, b = 1.14; r.head.rotation.x = -.16;
  Z.mail(T, b, .14); Z.strips(T, b, .27, { n: 11, c: P.leatherDark, c2: P.rust }); Z.strap(T, 1, b); Z.fur(T, 0x4b372a, b, 1.05); Z.buckle(T, P.rust, .8);
  Z.tiers(T, 1, b, { c: P.ironDark, rim: P.rust, top: 'spike', s: .95 }); Z.chain(T, [[-.15, .32, .08], [-.04, .2, .15], [.1, .12, .15], [.16, .04, .09]], .013, P.ironDark); Z.vambrace(r.armL, P.ironDark); Z.vambrace(r.armR, P.leather);
  if (club) { Z.coif(r.head, P.blood, 0); Z.horns(r.head, P.boneDark, .9); inHand(r.handR, Z.flail); Z.tiers(T, -1, b, { c: P.rust, rim: P.ironDark, top: null, s: .85 }); }
  else { Z.hats.nasal(r.head, P.ironDark); Z.moon(r.head, P.rust, .72); inHand(r.handR, g => { Z.axe(g, .46); Z.chain(g, [[0, -.14, 0], [.02, -.22, .02], [0, -.3, 0]], .011); }); }
  return o;
};
B.pluen = pluen(false); B.pluen2 = pluen(true);

B.schuetz = () => {
  const o = K.human({ coat: P.leather, sleeves: P.rust, trousers: P.leatherDark, belt: P.black, hunch: .16, body: 'gambeson', wrap: P.cloth }), r = K.rig(o), T = r.torso; r.head.rotation.x = -.05;
  Z.hats.hood(r.head, K.tint(P.rust, -.1), false); eyes(r.head, P.ember, .09, .066); Z.cape(T, P.blood, .5, .44, 1); Z.strap(T, 1); Z.strips(T, 1, .24, { n: 9, c: P.leather, c2: P.ironDark });
  Z.at(T, [-.08, .22, -.2], [.12, 0, .38], 1, g => Z.quiver(g, P.rust, 6)); Z.tiers(T, 1, 1, { c: P.ironDark, rim: P.rust, top: 'spike', s: .85 }); Z.vambrace(r.armL, P.ironDark); Z.pouch(T, [-.1, -.02, .13], 1);
  inHand(r.handL, g => { Z.bow(g, { wood: P.woodDark, fletch: P.blood }); spikes(g, P.ironDark, [[0, .4, -.02, 0, .3, 1], [0, -.4, -.02, 0, -.3, 1]], .09); }, [PI / 2, 0, 0], [0, -.03, 0]); return o;
};

B.schild = () => {
  const b = 1.22, o = K.human({ coat: P.ironDark, sleeves: null, body: 'mail', trousers: P.cloth, belt: P.leather, bulk: b }), r = K.rig(o), T = r.torso;
  Z.plate(T, P.ironDark, b); Z.scroll(T, b, P.rust, .135); Z.lames(T, b, { rows: 3, len: .24, c: P.ironDark, rim: P.rust }); Z.tabard(T, P.blood, b, .26, .13); Z.buckle(T, P.rust); for (const s of [-1, 1]) { Z.tiers(T, s, b, { c: P.ironDark, rim: P.rust, top: 'beast', topC: P.rust }); Z.vambrace(r[s > 0 ? 'armL' : 'armR'], P.ironDark); Z.greave(r[s > 0 ? 'legL' : 'legR'], P.ironDark); }
  Z.hats.helm(r.head, P.ironDark); Z.moon(r.head, P.iron, .85); inHand(r.handR, g => Z.blade(g, .5, .07));
  Z.at(r.handL, [0, .02, .06], [.95, 0, -.1], 1, g => { Z.round(g, P.blood, P.leatherDark, .3); Z.beast(g, [0, 0, .035], [0, 0, 0], .95, P.rust, P.ember); spikes(g, P.ironDark, [0, 1, 2, 3, 4, 5, 6, 7].map(i => [cos(i * PI / 4) * .29, sin(i * PI / 4) * .29, -.02, cos(i * PI / 4), sin(i * PI / 4), .2]), .075); }); return o;
};

B.wieder = () => {
  const o = K.human({ skin: P.skinDead, coat: P.mud, sleeves: P.skinDead, trousers: P.leatherDark, boots: P.skinDead, belt: P.leatherDark, bulk: .96, hunch: .62, hair: P.boneDark }), r = K.rig(o), T = r.torso; r.head.rotation.set(-.12, .15, .28);
  Z.ribs(T, .98, P.boneDark, P.rust); Z.strips(T, 1, .3, { n: 11, c: P.leatherDark, c2: P.rust }); Z.tiers(T, 1, 1, { c: P.rust, rim: P.ironDark, top: 'spike', s: 1 }); Z.rags(T, .3, [[-.14, -.09, .4, P.mud, .13, 0], [0, -.13, .5, P.leatherDark, .14, 0], [.12, -.1, .36, P.mud, .12, 0]]);
  for (const x of [-1, 1]) A0(r.head, 'ball', P.black, [x * .024, .087, .058], [.034, .028, .03]); eyes(r.head, P.poison, .087, .072, .024, .012); A0(r.head, 'ball', P.black, [0, .024, .058], [.042, .034, .03]); for (let i = -2; i <= 2; i++) for (const y of [.038, .011]) A0(r.head, 'box', P.bone, [i * .0085, y, .069 - i * i * .001], [.006, .012, .006]);
  for (const [x, l] of [[-.06, .17], [-.025, .23], [.02, .2], [.06, .14]]) limb(r.head, P.boneDark, [[x, .15, -.03], [x * 1.3, .08, -.09], [x * 1.4, .1 - l, -.085]], [.014, .013, .002], { seg: 6 });
  Z.chain(r.armR, [[-.03, -.27, .03], [.03, -.29, .035], [.02, -.42, .05]], .015, P.rust); Z.vambrace(r.armR, P.rust); Z.arrow(T, [-.16, .46, -.36], [-.06, .24, -.06]); for (const h of [r.handL, r.handR]) for (const x of [-.026, -.009, .009, .026]) limb(h, P.boneDark, [[x, -.01, .01], [x * 1.4, -.07, .035], [x * 1.6, -.125, .02]], [.0095, .008, .001], { seg: 6, sub: 3 }); return o;
};

B.wolf = () => {
  const o = K.node(null, 'root'), b = K.node(o, 'body', [0, .5, 0]), F = [0x5a5350, -2], D = [0x2c2a2b, -2], fur = (w, t) => 1 + .05 * sin(w * 9 + t * 30) + .04 * sin(w * 5 - t * 17);
  A0(b, T3([[0, .04, -.42], [0, .045, -.32], [0, .02, -.18], [0, .015, -.02], [0, -.015, .16], [0, .02, .3], [0, .08, .38]], [.05, .115, .11, .125, .175, .16, .1], { seg: 24, sub: 5, flach: 1.12, up: [1, 0, 0], disp: fur }), F);
  for (const z of [.04, -.03, -.1, -.17]) for (const x of [-1, 1]) limb(b, P.boneDark, [[x * .06, .115, z], [x * .125, .03, z + .02], [x * .1, -.08, z + .05]], [.007, .011, .004], { seg: 6 });
  Z.tufts(b, D, [0, 1, 2, 3, 4, 5, 6].map(i => [i % 2 ? .035 : -.035, .17 - i * .012, .3 - i * .1, 1.2 - i * .07]), .15); Z.tufts(b, F, [[-.13, 0, .2], [.13, 0, .2], [0, -.14, .22], [-.09, -.02, -.3], [.09, -.02, -.3]], .15); spikes(b, P.rust, [0, 1, 2, 3, 4].map(i => [0, .16 - i * .012, .22 - i * .13, 0, 1, -.55]), .17);
  Z.at(b, [0, .06, .33], [1.15, 0, 0], 1, g => { A0(g, K.lathe([[.145, -.03], [.16, -.025], [.16, .025], [.145, .03]], { seg: 22 }), P.leatherDark); spikes(g, P.iron, Array.from({ length: 10 }, (_, i) => [cos(i * .628) * .155, 0, sin(i * .628) * .155, cos(i * .628), 0, sin(i * .628)]), .075); }); Z.chain(b, [[.05, -.1, .38], [.07, -.2, .36], [.05, -.29, .3]], .015, P.ironDark);
  const h = K.node(b, 'head', [0, .13, .4]); limb(h, F, [[0, -.1, -.16], [0, -.02, -.07], [0, .035, .02]], [.13, .125, .09], { disp: fur, seg: 18 });
  A0(h, T3([[0, .06, -.05], [0, .065, .03], [0, .045, .1], [0, .022, .18], [0, .012, .27], [0, .008, .305]], [.07, .098, .078, .05, .04, .022], { seg: 18, sub: 4, disp: (w, t) => 1 + .03 * sin(w * 7 + t * 20) }), F); A0(h, 'ball', P.black, [0, .024, .305], [.042, .034, .03]);
  A0(h, K.sheet(8, 8, (u, v) => { const x = u * 2 - 1; return [x * .062 * (1 - v * .5), .145 - x * x * .035 - v * .082, .0 + v * .23]; }, .012), P.ironDark); limb(h, P.rust, [[0, .16, -.02], [0, .14, .09], [0, .072, .24]], [.009, .012, .004]);
  for (const x of [-1, 1]) { limb(h, F, [[x * .055, .12, -.01], [x * .075, .19, -.03], [x * .085, .24, -.06]], [.034, .022, .001], { seg: 8, flach: .5 }); limb(h, D, [[x * .025, .095, .12], [x * .055, .112, .08], [x * .085, .105, .03]], [.008, .015, .005], { seg: 7 }); limb(h, P.bone, [[x * .028, -.008, .27], [x * .031, -.05, .278], [x * .026, -.07, .262]], [.009, .007, .001], { seg: 6 }); for (let i = 0; i < 4; i++) A0(h, 'cone', P.bone, [x * (.033 + i * .004), -.018, .235 - i * .033], [.013, .03, .013], [PI, 0, 0]); Z.tufts(h, F, [[x * .08, .03, -.02, 1]], .12); }
  eyes(h, P.lantern, .083, .108, .046, .024);
  const j = K.node(h, 'jaw', [0, -.03, .08]); limb(j, F, [[0, .0, -.05], [0, -.022, .05], [0, -.014, .15], [0, -.006, .185]], [.045, .036, .025, .008], { flach: .7 }); limb(j, P.blood, [[0, .012, 0], [0, .012, .09], [0, .004, .16]], [.018, .018, .006], { flach: .4 }); for (const x of [-1, 1]) for (let i = 0; i < 4; i++) A0(j, 'cone', P.bone, [x * (.02 + i * .003), .02, .155 - i * .032], [.011, i ? .024 : .045, .011]);
  const t = K.node(b, 'tail', [0, .06, -.37]); limb(t, D, [[0, .01, .02], [0, -.09, -.1], [0, -.22, -.19], [0, -.35, -.25]], [.04, .065, .06, .003], { disp: fur, seg: 14 }); Z.tufts(t, D, [[0, -.12, -.13], [0, -.2, -.18]], .14);
  for (const [n, x, z, hind] of [['FL', .09, .24, 0], ['FR', -.09, .24, 0], ['HL', .085, -.27, 1], ['HR', -.085, -.27, 1]]) { const u = K.node(b, 'up' + n, [x, -.04, z]), k = hind ? .07 : -.03; limb(u, F, [[0, .07, 0], [0, -.05, hind ? -.01 : .01], [0, -.15, k * .5], [0, -.235, k]], hind ? [.075, .088, .058, .034] : [.07, .072, .048, .036], { disp: fur, seg: 14 }); const l = K.node(u, 'lo' + n, [0, -.22, k]); limb(l, F, [[0, .03, 0], [0, -.09, -k * .7], [0, -.19, -k * .8]], [.036, .027, .03]); A0(l, 'ball', D, [0, -.205, -k * .8 + .025], [.075, .055, .11]); for (const q of [-.022, 0, .022]) limb(l, P.boneDark, [[q, -.2, -k * .8 + .06], [q * 1.2, -.208, -k * .8 + .09], [q * 1.2, -.235, -k * .8 + .1]], [.009, .008, .001], { seg: 5, sub: 2 }); if (!hind) Z.tufts(u, F, [[0, -.1, -.04, .8]], .1); }
  return o;
};

// Anführer des Endlos-Modus: dieselben Körper, aber gerüstet und gezeichnet
B.leitwolf = () => {
  const o = B.wolf(), r = K.rig(o), b = r.body, h = r.head; for (let i = 0; i < 5; i++) Z.at(b, [0, .15 - i * .012, .2 - i * .11], [-.25, 0, 0], 1, g => { A0(g, K.sheet(14, 5, (u, v) => { const a = (u - .5) * 2.5; return [sin(a) * (.17 - i * .008), cos(a) * .1 - .06 + v * .012, v * .13 - .04]; }, .01), i % 2 ? P.ironDark : P.iron); A0(g, T3(Array.from({ length: 9 }, (_, k) => { const a = (k / 8 - .5) * 2.5; return [sin(a) * (.172 - i * .008), cos(a) * .1 - .046, .09]; }), .009, { seg: 6, sub: 2 }), P.bronze); });
  Z.tufts(b, [0x8d8a86, -2], [[-.1, .1, .3, 1.3], [.1, .1, .3, 1.3], [0, .16, .3, 1.4], [-.12, 0, .3, 1.2], [.12, 0, .3, 1.2]], .2); Z.horns(h, P.boneDark, .95); Z.beast(b, [0, -.02, .4], [.5, 0, 0], .8, P.bronze, P.ember); eyes(h, P.ember, .085, .116, .046, .03); return o;
};
B.hauptmann = () => {
  const o = B.schild(), r = K.rig(o), T = r.torso, b = 1.22; Z.cape(T, P.blood, .68, .56, b); Z.fur(T, 0x3a2f2a, b, 1.25); for (const s of [-1, 1]) Z.tasset(T, s > 0 ? .1 : PI - .1, b, { w: .2, len: .26, c: P.ironDark, rim: P.rust }); Z.sash(T, P.blood, b, .3); Z.moon(r.head, P.bronze, 1.2); Z.plume(r.head, P.blood, { y: .19, s: 1.3 }); eyes(r.head, P.ember, .088, .098, .034, .02); return o;
};

const BIRDS = 6, BP = [[0, 1.62, .22], [-.36, 1.42, .1], [.34, 1.5, .02], [-.14, 1.76, -.2], [.22, 1.34, -.32], [-.34, 1.58, -.38]];
B.kraehe = () => {
  const o = K.node(null, 'root'), D = [0x23242a, -1], E = [0x4a4c56, -1];
  for (let i = 0; i < BIRDS; i++) {
    const b = K.node(o, 'bird' + i, BP[i]), s = i % 3 === 0 ? 1.12 : .95; b.scale.set(s, s, s); limb(b, D, [[0, .01, -.2], [0, 0, -.1], [0, 0, .02], [0, .025, .1], [0, .045, .15], [0, .04, .175]], [.02, .055, .07, .055, .046, .02], { disp: (w, t) => 1 + .05 * sin(w * 6 + t * 25) });
    limb(b, P.boneDark, [[0, .045, .16], [0, .042, .21], [0, .018, .262]], [.021, .016, .001], { seg: 7 }); for (const x of [-1, 1]) A0(b, 'ball', K.glow(P.ember), [x * .035, .056, .148], [.014, .014, .014]); for (let k = -2; k <= 2; k++) Z.feather(b, [k * .012, .01, -.15], [k * .045, 0, -.34 + Math.abs(k) * .015], .045, k % 2 ? E : D); Z.tufts(b, D, [[0, -.015, .11, .6]], .08);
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
  const h = K.node(b, 'head', [0, .4, .17]); limb(h, D, [[0, -.1, -.03], [0, -.02, .05], [0, .07, .05], [0, .15, -.01]], [.06, .11, .125, .05], { seg: 24, sub: 6, disp: bark(12, .14) }); for (const x of [-1, 1]) { limb(h, W, [[x * .01, .07, .165], [x * .06, .1, .16], [x * .13, .12, .08]], [.018, .028, .01], { disp: bark(4, .1) }); A0(h, 'ball', P.black, [x * .055, .045, .145], [.07, .05, .05]); A0(h, 'ball', K.glow(P.ember), [x * .055, .045, .165], [.034, .026, .022]); limb(h, P.boneDark, [[x * .04, -.05, .13], [x * .06, -.06, .19], [x * .05, .0, .21]], [.016, .013, .001], { seg: 7 }); limb(h, D, [[x * .09, .12, .02], [x * .19, .2, 0], [x * .22, .33, .04]], [.03, .021, .001], { disp: bark(4, .12) }); }
  A0(h, 'ball', P.black, [0, -.045, .125], [.09, .05, .05]); Z.tufts(h, P.moss, [[-.05, -.07, .11, 1.1], [.0, -.08, .12, 1.4], [.05, -.07, .11, 1.1]], .15);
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
  const face = K.shade(T3([[0, .06, -.07], [0, .075, .0], [0, .055, .07], [0, .0, .14], [0, -.06, .2], [0, -.1, .235]], [.045, .083, .075, .05, .042, .02], { seg: 24, sub: 6, disp: (w, t) => 1 + .05 * sin(w * 4) * (t > .4 ? 1 : 0) }), P.bone, (x, y, z) => z > .19 && Math.abs(x) < .018 ? .25 : 1); A0(h, face, P.bone); limb(h, P.boneDark, [[0, -.03, .02], [0, -.09, .1], [0, -.145, .18]], [.045, .03, .012], { flach: .6 }); for (let i = 0; i < 5; i++) for (const x of [-1, 1]) A0(h, 'cone', P.bone, [x * .026, -.075 - i * .012, .09 + i * .022], [.013, .032, .013], [PI - .5, 0, 0]);
  A0(h, K.lathe([[.08, 0], [.09, .005], [.088, .04], [.078, .045]], { seg: 24 }), P.bronze, [0, .095, -.01], [1, 1, 1.05], [.15, 0, 0]); spikes(h, P.bronze, Array.from({ length: 7 }, (_, i) => { const a = i * .449 + .22; return [cos(a) * .085, .125, sin(a) * .088 - .01, cos(a) * .3, 1, sin(a) * .3]; }), .08);
  for (const x of [-1, 1]) {
    A0(h, 'ball', P.black, [x * .056, .055, .07], [.05, .05, .055]); A0(h, 'ball', K.glow(P.bone), [x * .066, .053, .088], [.026, .02, .024]); const p = [[x * .035, .11, 0], [x * .15, .2, -.06], [x * .3, .28, -.06], [x * .4, .42, -.01], [x * .38, .6, .05]]; limb(h, P.boneDark, p, [.034, .03, .026, .02, .001], { sub: 7, seg: 12, disp: bark(6, .12) }); for (const [i, e, w] of [[1, [x * .13, .36, .06], .02], [2, [x * .26, .5, .03], .021], [3, [x * .54, .54, -.03], .018], [2, [x * .42, .23, .07], .017], [1, [x * .2, .13, .09], .015], [3, [x * .48, .4, .11], .015]]) limb(h, P.bone, [p[i], [(p[i][0] + e[0]) / 2, (p[i][1] + e[1]) / 2 - .015, (p[i][2] + e[2]) / 2], e], [w, w * .8, .001], { seg: 8 });
    Z.tufts(h, G1, [[x * .27, .27, -.06, 1], [x * .16, .2, -.06, .8]], .15); Z.chain(h, [[x * .38, .38, -.02], [x * .37, .28, -.02], [x * .38, .18, -.02]], .012, P.bronze); Z.bell(h, [x * .38, .17, -.02], .05);
    const a = K.node(b, 'arm' + (x > 0 ? 'L' : 'R'), [x * .25, .76, .03]); limb(a, [0x5a4a3a, -3], [[0, .03, 0], [x * .07, -.13, .0], [x * .07, -.24, .01], [x * .04, -.42, .09]], [.055, .056, .043, .04], { disp: bark(8, .12), sub: 6, seg: 14 }); Z.tufts(a, G1, [[0, .05, 0, 1.2], [x * .04, -.03, -.02, 1]], .18); Z.rags(a, -.12, [[x * .07, -.04, .26, G1, .1, .3], [x * .04, .04, .2, P.pineDark, .08, .2]]); A0(a, K.lathe([[.042, -.05], [.056, -.045], [.062, .045], [.05, .05]], { seg: 16 }), P.bronze, [x * .055, -.33, .05], [1, 1, 1], [.4, 0, 0]);
    for (const [fx, fz] of [[-.035, .02], [0, .04], [.035, .02], [x * -.05, -.02]]) limb(a, P.boneDark, [[x * .04 + fx * .6, -.41, .09], [x * .04 + fx * 1.6, -.5, .11 + fz], [x * .04 + fx * 1.3, -.61, .15 + fz]], [.017, .015, .001], { seg: 7 });
  } return o;
};

// ---------- Verbündete ----------
B.skel = () => {
  const o = K.human({ skin: P.bone, coat: P.slate, sleeves: P.bone, trousers: P.bone, boots: P.boneDark, belt: P.leatherDark, bulk: .9, hair: null, face: false }), r = K.rig(o), T = r.torso; for (const m of [...r.head.children]) r.head.remove(m); limb(r.head, P.boneDark, [[0, -.04, -.008], [0, .04, 0]], .02);
  Z.skull(r.head, [0, .085, 0], 1.12, P.ghost); Z.at(r.head, [0, .02, -.008], [0, 0, 0], .98, g => { A0(g, K.lathe([[.08, .088], [.09, .092], [.087, .125], [.066, .19], [.03, .23], [0, .24]], { seg: 24, sub: 2 }), P.iron, [0, 0, 0], [1, 1, 1.08]); spikes(g, P.bronze, [[0, .23, 0, 0, 1, 0]], .08); }); Z.flares(r.head, P.iron);
  Z.ribs(T, .95, P.bone, P.iron); Z.tabard(T, P.slate, .95, .28, .15); Z.lames(T, .95, { rows: 2, len: .17, c: P.iron, rim: P.slate }); for (const s of [-1, 1]) Z.tiers(T, s, .95, { c: P.iron, rim: P.slate, top: 'spike', s: .85 }); Z.vambrace(r.armR); inHand(r.handR, g => Z.blade(g, .46, .055)); Z.at(r.handL, [.02, .06, .05], [.7, 0, 0], .72, g => Z.shield(g, P.slate, P.linen)); return o;
};
B.shadow = () => {
  const k = 0x24262d, o = K.human({ skin: k, coat: k, trousers: k, boots: k, belt: k, bulk: .92, hunch: .3, hair: null, face: false }), r = K.rig(o), T = r.torso; r.head.rotation.x = -.2; Z.hats.hood(r.head, k, false); eyes(r.head, P.ghost, .088, .07, .026, .024); Z.ribs(T, .95, P.ironDark, P.slate); for (const s of [-1, 1]) Z.tiers(T, s, .95, { c: P.ironDark, rim: P.slate, top: 'spike', s: .95 }); Z.strips(T, 1, .42, { n: 13, c: 0x33363f, c2: P.ironDark });
  for (const [n, x, l] of [[0, -.12, .58], [1, 0, .74], [2, .12, .52]]) { const c = K.node(T, 'cape' + n, [x, .33, -.07]); A0(c, K.sheet(9, 14, (u, v) => { const q = u * 2 - 1; return [x * v * .8 + q * .1 * (1 + v * .2), .03 - v * l + (v > .8 ? .1 * (v - .8) * 5 * sin(q * 7 + n) : 0), -v * .05 + .018 * sin(q * 5 + v * 6 + n)]; }, .01), k); }
  for (const h of [r.handL, r.handR]) for (const q of [-.02, 0, .02]) limb(h, P.iron, [[q, 0, .0], [q * 1.4, .01, .14], [q * 1.6, -.05, .31]], [.013, .012, .001], { seg: 7 }); return o;
};
B.patch = () => {
  const b = 1.5, o = K.human({ skin: P.skinDead, coat: P.wool, sleeves: P.skinDead, trousers: P.cloth, bulk: b, hunch: .2, hair: null }), r = K.rig(o), T = r.torso; r.head.position.set(.03, .37, .05); r.head.rotation.set(-.12, 0, -.14);
  A0(T, 'rock', P.skinDead, [0, .31, -.09], [.46, .28, .28]); Z.plate(T, P.ironDark, b * .98); Z.strips(T, b, .26, { n: 13, c: P.leather, c2: P.iron }); Z.buckle(T, P.iron, 1.1); Z.tiers(T, -1, b, { c: P.iron, rim: P.slate, top: 'spike', s: 1.1 }); Z.chain(T, [[-.2, .36, .08], [-.05, .2, .17], [.12, .14, .17], [.22, .04, .1]], .018, P.iron);
  A0(r.head, K.lathe([[.068, .1], [.076, .104], [.066, .15], [.036, .182], [0, .19]], { seg: 20 }), P.iron); eyes(r.head, P.ghost, .088, .07, .026, .02); for (const x of [-1, 1]) A0(r.head, 'cyl', P.ironDark, [x * .068, .03, 0], [.022, .04, .022], [0, 0, PI / 2]);
  limb(r.armL, P.skinDead, [[.02, .06, 0], [.045, -.06, 0], [.03, -.17, 0]], [.09, .115, .085], { seg: 18 }); limb(r.foreL, P.skinDead, [[.03, .02, 0], [.035, -.06, 0], [.02, -.15, 0]], [.08, .1, .07], { seg: 18 }); A0(r.foreL, K.lathe([[.09, -.03], [.106, -.025], [.106, .025], [.09, .03]], { seg: 20 }), P.ironDark, [.03, -.08, 0]); spikes(r.foreL, P.iron, [0, 1, 2, 3, 4].map(i => [.03 + cos(i * 1.257) * .1, -.08, sin(i * 1.257) * .1, cos(i * 1.257), 0, sin(i * 1.257)]), .07); A0(r.handL, 'rock', P.skinDead, [.03, -.03, .02], [.18, .17, .17]);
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
  schuetz: { rest: { armL: [-1.05, .25, .1], armR: [-.7, 0, .12] }, style: 'shoot', height: 1.1 },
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
A.leitwolf = A.wolf;
let n = 0;
const make = (key, id = key) => {
  const o = K.make('foe_' + id, () => { const q = B[id](); q.userData.rest = I[key].rest; return q; }), u = Object.assign(o.userData, I[key]), r = u.rig; if (A[key]) u.animate = A[key];
  if (key === 'kraehe') { u.phase = Math.random() * 20; u.birds = BP.map((_, i) => ({ n: r['bird' + i], wl: r['wL' + i], wr: r['wR' + i] })); }
  if (key === 'koenig') u.hem = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => r['hem' + i]);
  if (u.animate) u.animate(o, { walk: 0, t: 0, attack: 0 }); else K.pose(o, { style: u.style });
  return o;
};
const FOES = ['pluen', 'wolf', 'schuetz', 'schild', 'wieder', 'kraehe', 'koloss', 'koenig', 'leitwolf', 'hauptmann'], ALLIES = ['skel', 'shadow', 'patch', 'wall', 'pavese'];
G.M.enemy = (key, v) => { if (!FOES.includes(key)) key = 'pluen'; return make(key, key === 'pluen' && (v ?? n++) % 2 ? 'pluen2' : key); }; // Plünderer abwechselnd mit Axt und Keule
G.M.ally = kind => make(ALLIES.includes(kind) ? kind : 'skel');
}
