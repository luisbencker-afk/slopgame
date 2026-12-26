// Gerät auf dem Feld, aus figures.js (G.F) gebaut: Teile der Fallen (effects-neu.js), dazu Knochenwall und Setzschild.
// Menschen, Gegner und Helfer sind fertige Modelle aus assets/figuren (figures-glb.js), hier stehen nur Dinge.
G.M = G.M || {};
{
const F = G.F, K = F, Z = F.gear, P = F.PAL, A = F.add, A0 = A, T3 = F.tube, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, at = Z.at, SEIL = 0x8d7750;
P.poppy = 0xa3262a;
const limb = (p, c, pts, r, o = {}) => A(p, F.tube(pts, r, { seg: 12, sub: 4, ...o }), c), spikes = (p, c, l, s) => Z.spine(p, l, c, s);

Z.seil = (g, pts, r = .012, c = SEIL) => A(g, F.tube(pts, r, { seg: 7, sub: 4, disp: (a, t) => 1 + .16 * sin(a * 2 + t * pts.length * 14) }), [c, -2]);
// Fangeisen in gebläutem Stahl: Bügel satt blau, Grat und Zahnspitzen hell, Sockel dunkel, damit es sich von Gras und Weg abhebt
Z.eisen = (g, auf = 1, c = [0x2689b4, 1], hell = [0x9fdcf5, 1], dunkel = [0x1b2732, 1]) => {
  A(g, 'cyl', [0x11161b, 0], [0, .008, 0], [.31, .012, .31]);
  A(g, F.tube(Array.from({ length: 17 }, (_, i) => [cos(i / 16 * TAU) * .15, .012, sin(i / 16 * TAU) * .15]), .013, { seg: 6, sub: 2 }), dunkel); A(g, F.lathe([[0, .02], [.045, .02], [.05, .026], [.044, .032], [0, .034]], { seg: 16 }), c);
  for (const s of [-1, 1]) { const w = auf ? s * 1.25 : s * .14, q = (x, h) => [x, .02 + h * cos(w), h * sin(w)], l = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * PI; l.push(q(cos(a) * .155, sin(a) * .15)); } A(g, F.tube(l, .0175, { seg: 6, sub: 2, flach: .7 }), c); A(g, F.tube(l.map(([x, y, z]) => [x * 1.02, y + .013, z * 1.02]), .0065, { seg: 5, sub: 2 }), hell);
    for (let i = 1; i < 10; i++) { const a = i / 10 * PI, b = q(cos(a) * .15, sin(a) * .145), n = auf ? [cos(a) * .01, .06, -s * .016] : [-cos(a) * .012, -.012, -s * .042]; A(g, F.tube([b, [b[0] + n[0], b[1] + n[1], b[2] + n[2]]], [.0125, .0015], { seg: 5, sub: 1 }), hell); }
    A(g, F.tube([[s * .14, .012, 0], [s * .2, .03, .02], [s * .27, .02, 0], [s * .2, .015, -.02], [s * .14, .012, 0]], .012, { seg: 6, sub: 3, flach: .6 }), c); }
  if (F.fine) Z.chain(g, [[.27, .015, 0], [.33, .01, .06], [.4, .012, .04]], .012, dunkel);
};
Z.faesschen = (g, p, s = 1, r = [0, 0, 0], lunte = true) => at(g, p, r, s, h => { A(h, F.loft([[-.13, .078, .078], [-.12, .085, .085], [0, .1, .1], [.12, .085, .085], [.13, .078, .078], [.128, .004, .004]], { seg: 18, sub: 3, disp: a => 1 + .025 * sin(a * 12) }), P.wood); for (const y of [-.095, .095, -.035, .035]) A(h, F.lathe([[.09, -.01], [.099, -.008], [.099, .008], [.09, .01]].map(q => [q[0] + (Math.abs(y) < .05 ? .009 : 0), q[1]]), { seg: 20 }), P.ironDark, [0, y, 0]); A(h, 'box', P.poppy, [0, 0, .1], [.07, .05, .006]); if (lunte) { Z.seil(h, [[0, .12, 0], [.015, .17, .01], [.05, .19, .02], [.07, .17, .03]], .006, P.linen); A(h, 'ball', F.glow(P.ember), [.072, .168, .032], [.028, .028, .028]); } });
Z.nest = (g, p, s = 1) => at(g, p, [0, 0, 0], s, h => { const l = []; for (let i = 0; i <= 12; i++) { const v = i / 12; l.push([-.13 + v * .27, .11 * Math.sqrt(Math.max(.002, sin(v * PI))) + (i % 2) * .008, .1 * Math.sqrt(Math.max(.002, sin(v * PI))) + (i % 2) * .008]); } A(h, F.loft(l, { seg: 22, sub: 2, disp: (a, v) => 1 + .05 * sin(a * 3 + v * 7) }), [0x8f8169, -1]); A(h, 'ball', P.black, [.01, -.05, .093], [.045, .05, .025]); for (const [x, y, z] of [[.04, .02, .1], [-.045, .04, .095], [.03, -.09, .085]]) { A(h, 'ball', [P.honey, 0], [x, y, z], [.022, .02, .032]); A(h, 'ball', P.black, [x, y + .002, z + .015], [.015, .015, .013]); } });
Z.armbrust = (g, s = 1) => at(g, [0, 0, 0], [0, 0, 0], s, h => {
  const st = [[-.3, .034, .055], [-.24, .04, .066], [-.12, .032, .042], [.02, .034, .044], [.3, .03, .036], [.44, .026, .03]]; A(h, F.tube(st.map((q, i) => [0, i < 2 ? -.035 : 0, q[0]]), st.map(q => q[2]), { seg: 10, sub: 3, flach: .72 }), P.woodDark); A(h, F.tube([[0, .036, -.05], [0, .036, .44]], .008, { seg: 6, sub: 1 }), P.iron);
  A(h, F.tube([[-.36, .02, .2], [-.27, .02, .34], [-.12, .02, .42], [0, .02, .44], [.12, .02, .42], [.27, .02, .34], [.36, .02, .2]], [.008, .015, .021, .024, .021, .015, .008], { seg: 9, sub: 4, flach: .6 }), P.iron); for (const x of [-1, 1]) A(h, F.tube([[x * .36, .022, .2], [0, .045, -.02]], .005, { seg: 5, sub: 1 }), P.linen);
  A(h, F.tube([[0, -.03, -.03], [.0, -.085, -.05], [0, -.075, -.12]], .008, { seg: 6 }), P.ironDark); A(h, F.lathe([[0, -.02], [.026, -.02], [.026, .02], [0, .02]], { seg: 12 }), P.bronze, [0, .03, -.02], [1, 1, 1], [0, 0, PI / 2]); A(h, F.tube([[-.03, .0, .46], [-.045, .01, .56], [0, .014, .59], [.045, .01, .56], [.03, 0, .46]], .008, { seg: 6 }), P.ironDark);
  Z.arrow(h, [0, .052, 0], [0, .052, .52]);
});
Z.knochenhand = (g, p, r, s = 1) => at(g, p, r, s, h => { for (const x of [-.008, .008]) A(h, F.tube([[x, -.16, 0], [x * 1.2, -.02, 0]], [.008, .009], { seg: 6, sub: 2 }), P.bone); A(h, 'ball', P.bone, [0, .005, 0], [.045, .04, .022]); for (let i = 0; i < 5; i++) { const x = (i - 2) * .0125, l = [.05, .07, .075, .068, .045][i]; A(h, F.tube([[x, .015, 0], [x * 1.5, .015 + l * .55, .008], [x * 1.6, .015 + l, .032]], [.0065, .0058, .002], { seg: 5 }), P.bone); } });

const B = {};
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
const HOCH = { wall: .8, pavese: 1.05 }, still = () => {};
// G.M.ding(art) → Object3D oder null, wenn art kein Ding ist
G.M.ding = art => { if (!B[art]) return null; const o = F.make('ding_' + art, B[art]); Object.assign(o.userData, { style: 'swing', height: HOCH[art], animate: still }); return o; };
}
