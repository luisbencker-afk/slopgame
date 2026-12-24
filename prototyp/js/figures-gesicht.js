// Gesicht: Schädel, Hals, Ohren, Augen, Mund. F.gesicht(head, c), c.look siehe SCHNITTSTELLE.md „Köpfe und Hände"
//  - KAEFIG: grobes Stützgitter der Büste (Reihen vom Hals zum Scheitel, Spalten von der Nase zum Hinterkopf), weich verbunden
//  - meissel(): feine Formen der Vorderseite (Brauenwulst, Nase, Falten, Kinn) als Versatz nach vorn
//  - Augen und Mund sitzen in Aussparungen des Rasters; Ringe führen vom Rand der Aussparung bis zum Lid bzw. zur Mundspalte
//  - F.punkt sucht im fertigen Netz, liegt also genau auf der Haut
{
const F = G.F, P = F.PAL, A = F.add, PI = Math.PI, TAU = PI * 2, { sin, cos, abs, max, min, exp, sqrt, pow, hypot } = Math;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, stufe = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const glocke = (x, y, w, h) => { const q = x * x / (w * w) + y * y / (h * h); return q > 7 ? 0 : exp(-q); }; // w, h = Halbmaße bis 1/e
const smax = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return max(a, b) + h * h * k * .25; };
const strecke = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1); return [hypot(x - ax - dx * t, y - ay - dy * t), t]; };
const rausch = (x, y, z) => { const s = sin(x * 1271.3 + y * 3117.7 + z * 743.1) * 43758.5; return s - Math.floor(s); };

const KAEFIG = [
  [[0, -.045, .028], [.019, -.045, .024], [.033, -.045, .012], [.04, -.045, 0], [.041, -.045, -.012], [.028, -.045, -.04], [0, -.045, -.05]],
  [[0, -.018, .028], [.018, -.018, .023], [.030, -.017, .011], [.036, -.015, -.002], [.0375, -.013, -.016], [.028, -.008, -.042], [0, -.006, -.052]],
  [[0, .001, .033], [.016, .003, .030], [.028, .008, .019], [.036, .016, .004], [.0385, .022, -.013], [.030, .024, -.041], [0, .026, -.054]],
  [[0, -.0065, .053], [.014, -.005, .047], [.030, .001, .031], [.043, .011, .013], [.045, .030, -.010], [.036, .040, -.043], [0, .043, -.059]],
  [[0, -.0045, .0665], [.0145, -.003, .0625], [.033, .0055, .0425], [.0475, .018, .0165], [.0515, .040, -.008], [.043, .055, -.046], [0, .058, -.0635]],
  [[0, .007, .0715], [.0165, .0075, .0665], [.0375, .015, .0465], [.0515, .030, .0195], [.0545, .050, -.006], [.0475, .068, -.046], [0, .070, -.0665]],
  [[0, .030, .0725], [.0195, .030, .0670], [.0425, .032, .0470], [.0545, .044, .0215], [.0575, .062, -.006], [.0505, .080, -.0455], [0, .082, -.068]],
  [[0, .048, .0730], [.0205, .048, .0665], [.0445, .050, .0475], [.0570, .057, .0220], [.0585, .074, -.006], [.0520, .092, -.0455], [0, .094, -.0675]],
  [[0, .066, .0710], [.0215, .066, .0655], [.0460, .066, .0480], [.0590, .070, .0225], [.0600, .086, -.006], [.0525, .104, -.0455], [0, .106, -.066]],
  [[0, .083, .0705], [.0215, .083, .0655], [.0445, .083, .0475], [.0575, .085, .0225], [.0610, .098, -.006], [.0525, .116, -.0450], [0, .118, -.063]],
  [[0, .101, .0740], [.0220, .101, .0700], [.0435, .100, .0510], [.0560, .100, .0240], [.0615, .110, -.006], [.0520, .128, -.0430], [0, .130, -.0575]],
  [[0, .122, .0730], [.0220, .122, .0690], [.0420, .121, .0500], [.0545, .118, .0250], [.0600, .124, -.005], [.0485, .140, -.0390], [0, .142, -.050]],
  [[0, .143, .0600], [.0190, .143, .0550], [.0350, .140, .0390], [.0445, .137, .0195], [.0480, .142, -.005], [.0390, .150, -.0320], [0, .151, -.039]],
  [[0, .1585, .0345], [.0125, .158, .0315], [.0220, .157, .0230], [.0275, .1565, .0110], [.0290, .158, -.004], [.0225, .160, -.0200], [0, .1605, -.024]],
  [[0, .165, .002], [0, .165, .002], [0, .165, .002], [0, .165, .002], [0, .165, .002], [0, .165, .002], [0, .165, .002]]];

// Alle Formwerte aus look, schon mit Geschlecht und Alter verrechnet
const werte = (look = {}, tot) => {
  const z = (v, d = 0) => typeof v === 'number' && isFinite(v) ? v : d, q = v => clamp(z(v), -1.3, 1.3), frau = clamp(z(look.frau), 0, 1), alt = clamp(z(look.alter), 0, 1), n = look.nase || {}, a = look.augen || {}, m = look.mund || {}, b = look.brauen || {};
  return { frau, alt, tot: tot ? 1 : 0, breite: q(look.breite) - .25 * frau, lang: q(look.lang) - .2 * frau, kiefer: q(look.kiefer) - .85 * frau, kinn: q(look.kinn) - .3 * frau, wangen: q(look.wangen) - .55 * alt - (tot ? .8 : 0) + .45 * frau, jochbein: q(look.jochbein) + .2 * frau + (tot ? .4 : 0), stirn: q(look.stirn) - 1.05 * frau, ohren: q(look.ohren) - .35 * frau + .3 * alt,
    nl: q(n.lang) - .25 * frau + .2 * alt, nb: q(n.breit) - .5 * frau, nh: q(n.hoecker) - .3 * frau, ns: q(n.spitz) + .25 * frau, nk: q(n.krumm),
    af: a.farbe ?? 0x5b4a34, ag: q(a.gross) + .5 * frau - .15 * (1 - frau), aa: q(a.abstand), as: q(a.schraeg) + .25 * frau - .35 * alt, ao: clamp(z(a.offen, .6), 0, 1) + .05 * frau - .06 * alt, blick: a.blick || [0, 0],
    mb: q(m.breit) - .25 * frau, mv: q(m.voll) + .75 * frau - .45 * alt - (tot ? .5 : 0), mw: q(m.winkel) - .2 * alt, mo: clamp(z(m.offen), 0, 1), zorn: q(b.zorn), bh: q(b.hoehe) + .3 * frau, asym: clamp(z(look.asym), 0, 1) };
};

// Stützgitter mit den Formwerten
const gitter = w => KAEFIG.map((r, j) => r.map((p, s) => {
  let [x, y, z] = p; const vorn = s < 4 ? 1 : 0;
  if (j > 2) x *= 1 + .055 * w.breite * (j > 7 ? 1 : .7);
  if (j < 3) { x *= 1 - .13 * w.frau - .05 * w.alt; z = z > 0 ? z * (1 - .12 * w.frau) : z; }
  if (j >= 3 && j <= 6 && s >= 1 && s <= 4) { const k = [0, .35, .8, 1, .7][s] * [.8, 1, 1, .5][j - 3]; x += w.kiefer * .0052 * k; if (s > 1) z += w.kiefer * .0012 * k; if (j < 6 && s > 1) y -= w.kiefer * .003 * k; }
  if (j >= 3 && j <= 5 && s < 3) { const k = [1, .8, .25][s]; z += w.kinn * .0058 * k; y -= w.kinn * .0018 * k; }
  if ((j === 6 || j === 7) && (s === 2 || s === 3)) { x += w.wangen * .0030; z += w.wangen * .0030; }
  if ((j === 8 || j === 9) && (s === 2 || s === 3)) { const k = j === 8 ? 1 : .5; x += w.jochbein * .0032 * k; z += w.jochbein * .0022 * k; }
  if (j === 10 && vorn) z += clamp(w.stirn, -1, 1.2) * .0016; if ((j === 11 || j === 12) && vorn) z += (w.frau * .0018 - clamp(w.stirn, 0, 1) * .0022);
  if ((j === 10 || j === 11) && s === 3) x -= .0015 * (w.alt + w.tot); return [x, y, z];
}));
const kub = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const flaeche = K => { // u −6..6 (0 = Nase, ±6 = Hinterkopf), v 0..14
  const hol = (j, s, o) => { let m = 1; if (j > 14) { j = 13; s = 6 - s; m = -1; } if (s < 0) { s = -s; m = -m; } if (s > 6) { s = 12 - s; m = -m; } const p = K[j][s]; o[0] = p[0] * m; o[1] = p[1]; o[2] = p[2]; }, a = [0, 0, 0], b = [0, 0, 0], c = [0, 0, 0], d = [0, 0, 0], R = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
  return (u, v) => {
    const g = u < 0 ? -1 : 1; u = abs(u); const s = min(5, u | 0), f = u - s, j = min(13, max(0, v | 0)), h = v - j;
    for (let k = 0; k < 4; k++) { const q = max(0, j - 1 + k); hol(q, s - 1, a); hol(q, s, b); hol(q, s + 1, c); hol(q, s + 2, d); const r = R[k]; for (let e = 0; e < 3; e++) r[e] = kub(a[e], b[e], c[e], d[e], f); }
    return [g * kub(R[0][0], R[1][0], R[2][0], R[3][0], h), kub(R[0][1], R[1][1], R[2][1], R[3][1], h), kub(R[0][2], R[1][2], R[2][2], R[3][2], h)];
  };
};
// (u, v) zu einer Stelle der Vorderseite
const finde = (S, x, y) => { let u = abs(x) / .022, v = 6 + (y - .03) / .0178; const X = abs(x); for (let i = 0; i < 5; i++) { const p = S(u, v), a = S(u + .02, v), b = S(u, v + .02), ux = (a[0] - p[0]) / .02, uy = (a[1] - p[1]) / .02, vx = (b[0] - p[0]) / .02, vy = (b[1] - p[1]) / .02, D = ux * vy - uy * vx || 1e-6, ex = X - p[0], ey = y - p[1]; u = clamp(u + (ex * vy - ey * vx) / D, 0, 3.8); v = clamp(v + (ey * ux - ex * uy) / D, 3.2, 12); } return [x < 0 ? -u : u, v]; };

const AUGE = { y: .083, r: .0136, z: .0505 };
// Feine Formen: bekommt den Punkt der groben Büste, gibt ihn ausgearbeitet zurück
const meissel = (w, ex) => {
  const nb = 1 + .26 * w.nb, tipY = .0588 - .0038 * w.nl, tipZ = .0772 + .0022 * w.ns + .001 * w.nl - .001 * w.tot, br = 1 - .25 * w.frau, wulst = .0030 * max(.12, 1 + .75 * w.stirn), fa = w.alt, hohl = max(0, -w.wangen), nl = (.0008 + .0020 * fa + .0005 * hohl) * (1 - .5 * w.frau * (1 - fa));
  return p => {
    let [x, y, z] = p; if (z < -.012 || y < -.012) {
      if (y < .02) { const X = abs(x), [d] = strecke(X, y, .008, -.045, .043, .035), k = exp(-d * d / 1.6e-5) * (z > -.02 ? 1 : 0) * (.0022 + .0012 * fa) * (1 - .5 * w.frau); z += k; x += Math.sign(x) * k * .6; if (z > 0) z += .0045 * (1 - .85 * w.frau) * glocke(x, y + .017, .006, .008); }
      return [x, y, z]; }
    const X = abs(x), g = (a, b, c, d) => glocke(X - a, y - b, c, d);
    // Schläfe, Augenhöhle, Brauenwulst
    x -= Math.sign(x) * (.0016 + .0012 * fa) * g(.053, .108, .008, .014); z -= (.0052 + .0020 * w.tot + .0010 * fa) * g(ex + .0005, .0855, .0135, .0088) + .0014 * g(.0115, .0885, .005, .006);
    const yb = .0985 + .0012 * w.bh + .0024 * sin(clamp((X - .006) / .036, 0, 1) * PI) - .0012 * w.zorn * (1 - X / .03); if (X < .05) z += wulst * glocke(0, y - yb, 1, .0052) * stufe(.002, .011, X) * (1 - stufe(.034, .048, X)); z += .0012 * (1 + w.stirn * .5) * g(0, .100, .008, .006) + .0008 * g(.02, .122, .012, .010);
    if (w.zorn > 0) z += .0016 * w.zorn * g(.0065, .0985, .004, .006) - .0012 * w.zorn * g(0, .099, .0018, .007);
    // Wange, Jochbein, Nasolabialfalte, Tränenrinne
    { const [d, t] = strecke(X, y, .028, .0625, .058, .0745), k = (.0026 + .0012 * w.jochbein) * (1 - .35 * w.frau) * exp(-d * d / 6.5e-5); z += k * (1 - .5 * t); x += Math.sign(x) * k * t * .25; } z -= (.0026 + .0026 * hohl) * (1 - .6 * w.frau) * g(.043, .043, .011, .012) + .0022 * max(0, w.wangen) * g(.032, .047, .012, .013);
    { const [d, t] = strecke(X, y, .0175, .0550, .0268, .0270), innen = (X - .0175) * .93 + (y - .0550) * .31; if (d < .014) z += (-nl * exp(-d * d / 9e-6) + nl * .9 * exp(-((d - .0058) ** 2) / 2.2e-5) * (innen > 0 ? 1 : .15)) * (1 - .65 * t) * stufe(-.05, .3, t); }
    { const [d] = strecke(X, y, .0165, .0740, .0315, .0665); z -= (.0008 + .0012 * fa + .0010 * w.tot) * exp(-d * d / 1.5e-5); } if (fa > .25) z += .0022 * (fa - .2) * g(ex, .0735, .009, .0028);
    if (fa > .35) { const [d] = strecke(X, y, .0215, .0220, .0238, .0070); z -= .0014 * (fa - .3) * exp(-d * d / 4e-6); }
    // Mundwölbung, Philtrum, Kinnfurche, Kinn
    z += .0016 * g(0, .033, .019, .013) + .0008 * g(.0036, .042, .0018, .005) - .0011 * g(0, .042, .0021, .0055) - (.0036 + .0008 * w.kinn) * g(0, .0165, .015, .0042) + (.0030 + .0010 * w.kinn) * g(0, .0055, .0115, .0075) - .0009 * max(0, w.kiefer) * g(0, .004, .0018, .006) - .0012 * g(.0215, .029, .004, .004);
    // Nase: Rücken, Spitze, Flügel
    const ny = clamp((y - tipY) / (.0925 - tipY), 0, 1), nx = x - .0045 * w.nk * sin(clamp((y - .046) / .046, 0, 1) * PI) * (1 - .3 * ny), NX = abs(nx);
    z -= .0016 * g(0, .0905, .006, .005);
    if (NX < .026 && y < .105 && y > .042) {
      const ruecken = mix(tipZ + .0095, .0715 + .0010 * (1 + w.stirn * .5), pow(ny, .86)) + .0034 * w.nh * exp(-((ny - .55) ** 2) / .03) + .0006, bw = mix(.0062, .0042, ny) * (1 + .22 * w.nb), grat = ruecken - .0005 * pow(NX / bw, 2) - .0062 * pow(max(0, NX - bw * .55) / bw, 1.35) - max(0, y - .0925) * .5;
      const sp = 1 - .16 * w.ns, tx = NX / (.0080 * sp * (1 + .12 * w.nb)), ty = (y - tipY) / (.0078 * sp) * (y < tipY ? .75 : 1), tq = tx * tx + ty * ty, spitze = tipZ + .0112 * (tq < .8 ? sqrt(1 - tq) : .447 - (tq - .8) * 1.118);
      const fx = (NX - .0098 * nb) / .0050, fy = (y - .0548 + .0006 * w.nl) / (y < .0548 ? .0095 : .0072), fq = fx * fx + fy * fy, fluegel = .0660 + (.0122 + .0008 * w.nb) * exp(-pow(fq, 1.3) * .5);
      let N = smax(z, grat, .0045); N = smax(N, spitze, .0035); if (fq < 5) N = smax(N, fluegel, .0030); N -= .0019 * glocke(NX - .0066 * nb, y - .0575, .0020, .0055); N -= .0012 * glocke(NX - .0158 * nb, y - .0560, .0022, .0050);
      const kante = .0498 - .0011 * w.nl + .0010 * glocke(NX - .0058 * nb, 0, .003, 1) - .0010 * glocke(NX - .0112 * nb, 0, .003, 1) - .0004 * glocke(NX, 0, .002, 1); z = mix(z, N, stufe(kante - .0026, kante + .0030, y));
    }
    return [x, y, z];
  };
};
// Verzug über alles: Gesichtslänge, Schiefe
const verzug = w => p => { let [x, y, z] = p; const v = stufe(-.03, .03, z); if (y < .083 && y > -.03) y = mix(y, .083 + (y - .083) * (1 + .068 * w.lang), v * stufe(-.03, -.008, y)); else if (y > .083) y = .083 + (y - .083) * (1 + .02 * w.lang); if (w.asym) { const a = w.asym * v; x += a * .0022 * sin((y - .083) * 32); y += a * x * .035 * (y > .05 ? 1 : -1.1) * stufe(0, .02, abs(y - .05)); z += a * x * .02; } return [x, y, z]; };

const reihe = l => { const o = [l[0][0]]; for (const [a, b, n] of l) for (let i = 1; i <= n; i++) o.push(a + (b - a) * i / n); return o; };
const US = reihe([[0, .36, 5], [.36, .8, 6], [.8, 1.85, 6], [1.85, 3, 4], [3, 4, 2], [4, 6, 3]]), VT = [[0, 2, 1], [2, 4, 3], [4, 5.35, 4], [5.35, 6.75, 8], [6.75, 7.5, 7], [7.5, 8.2, 4], [8.2, 9.8, 8], [9.8, 11, 5]], VS = reihe([...VT, [11, 14, 5]]);
const USG = reihe([[0, .36, 5], [.36, .8, 6], [.8, 1.85, 6], [1.85, 3, 6], [3, 4, 3], [4, 6, 5]]), VSG = reihe([...VT, [11, 14, 9]]); // blanker Schädel: kein Haar verdeckt den Umriss, dafür fallen dessen Dreiecke weg
const UK = [0, .32, .8, 1.4, 2.2, 3.2, 4.5, 6], VK = [0, 2.6, 4, 5, 5.8, 6.3, 7, 7.8, 8.6, 9.4, 10.2, 11.2, 12.6, 14], UM = [0, .7, 1.8, 3.6, 6], VM = [0, 3.4, 4.6, 6.2, 7.5, 9, 10.3, 12.2, 14];

const speicher = new WeakMap(), GRUND = {};
const baue = (look, tot, glatt) => {
  const w = werte(look, tot), S = flaeche(gitter(w)), ex = .024 + .0019 * w.aa, M = glatt ? p => p : meissel(w, ex), D = verzug(w), fein = F.fine && F.mq >= .65, blank = fein && !glatt && look && look.haar && ['glatze', 'tonsur', 'kranz'].includes(look.haar.form), us = blank ? USG : fein ? US : F.fine ? UK : UM, vs = blank ? VSG : fein ? VS : F.fine ? VK : VM, pos = [], fa = [], idx = [], roh = [];
  const setz = (p, f = 0) => { const q = D(p); pos.push(q[0], q[1], q[2]); roh.push(p[0], p[1], p[2]); fa.push(f); return fa.length - 1; };
  const alle = [...us.slice(1, -1).reverse().map(u => -u), ...us], n = alle.length, i0 = us.length - 2, wo = (l, v) => { let b = 0; l.forEach((q, i) => { if (abs(q - v) < abs(l[b] - v)) b = i; }); return b; }; // Naht am Hinterkopf
  const fl = (a, b) => (pos[a * 3] - pos[b * 3]) ** 2 + (pos[a * 3 + 1] - pos[b * 3 + 1]) ** 2 + (pos[a * 3 + 2] - pos[b * 3 + 2]) ** 2, nr = vs.map((v, j) => j === vs.length - 1 ? null : alle.map(u => 0)), loch = []; let pol;
  if (fein && !glatt) { const a = wo(us, .36) - 0, b = wo(us, 1.85), c = wo(vs, 8.2), d = wo(vs, 9.8), m = wo(us, .8) + 2; loch.push({ s: 1, a: i0 + a, b: i0 + b, c, d }, { s: -1, a: i0 - b, b: i0 - a, c, d }, { s: 0, a: i0 - m, b: i0 + m, c: wo(vs, 5.35), d: wo(vs, 6.75) }); }
  const drin = (i, j, rand) => loch.some(l => rand ? i >= l.a && i < l.b && j >= l.c && j < l.d : i > l.a && i < l.b && j > l.c && j < l.d);
  vs.forEach((v, j) => { if (j === vs.length - 1) { pol = setz(S(0, 14)); return; } alle.forEach((u, i) => { nr[j][i] = drin(i, j) ? -1 : setz(M(S(u, v))); }); });
  for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n, a = nr[j][i], b = nr[j][k]; if (j === vs.length - 2) { idx.push(a, b, pol); continue; } if (drin(i, j, true)) continue; const c = nr[j + 1][i], d = nr[j + 1][k]; if (fl(b, c) > fl(a, d)) idx.push(a, b, d, a, d, c); else idx.push(a, b, c, b, d, c); }
  // Ringe zwischen Aussparung und Lid oder Lippe. ziel(Winkel) → Stelle, form(Punkt, Anteil, Winkel) → Punkt, Farbe
  const ringe = (l, ziel, anteile, form, enden, vorhof) => {
    const rand = [], mi = (l.a + l.b) / 2, mj = (l.c + l.d) / 2, W = l.s < 0 ? -1 : 1, I = (a, b) => rand.push([W > 0 ? a : l.a + l.b - a, b]); // gegen den Uhrzeiger ab der rechten Mitte, links gespiegelt
    for (let j = mj; j < l.d; j++) I(l.b, j); for (let i = l.b; i > l.a; i--) I(i, l.d); for (let j = l.d; j > l.c; j--) I(l.a, j); for (let i = l.a; i < l.b; i++) I(i, l.c); for (let j = l.c; j < mj; j++) I(l.b, j);
    const N = rand.length; let vor = rand.map(([i, j]) => nr[j][i]); const uv0 = rand.map(([i, j]) => [alle[i], vs[j]]), uv1 = rand.map((_, k) => { const z = ziel(k / N * TAU); return finde(S, z[0] * W, z[1]); }), uv2 = vorhof && rand.map((_, k) => { const z = vorhof(k / N * TAU); return finde(S, z[0] * W, z[1]); }), VT = .4, weg = (k, t, e) => vorhof ? t < VT ? mix(uv0[k][e], uv2[k][e], t / VT) : mix(uv2[k][e], uv1[k][e], (t - VT) / (1 - VT)) : mix(uv0[k][e], uv1[k][e], t);
    const naht = nun => { for (let k = 0; k < N; k++) { const q = (k + 1) % N, a = vor[k], b = vor[q], c = nun[k], d = nun[q]; if (W > 0) idx.push(a, b, d, a, d, c); else idx.push(a, d, b, a, c, d); } vor = nun; };
    for (const t of anteile) naht(rand.map((_, k) => { const p = M(S(weg(k, t, 0), weg(k, t, 1))), r = form(p, t, k / N * TAU, W); return setz(r[0], r[1]); })); const last = vor.map(q => [roh[q * 3], roh[q * 3 + 1], roh[q * 3 + 2]]);
    for (const e of enden) naht(last.map((p, k) => { const r = e(p, k / N * TAU, W); return setz(r[0], r[1]); })); return last;
  };
  const kugel = (x, y) => { const dx = abs(x) - ex, dy = y - AUGE.y, q = (dx * dx * .92 + dy * dy) / (AUGE.r * AUGE.r); return AUGE.z - .0012 * w.tot - .0006 * w.alt + AUGE.r * (q < .72 ? sqrt(1 - q) : .529 - min(1, q - .72) * .945); }, augen = [];
  let mund = null;
  if (loch.length) {
    const hw = .0121 * (1 + .08 * w.ag), auf = clamp(w.ao, .02, 1.12), ho = min((.0003 + .0056 * auf) * (1 + .20 * w.ag), .0047 + .011 * max(0, auf - .75)), hu = (.0008 + .0046 * auf) * (1 + .10 * w.ag);
    for (const l of loch.slice(0, 2)) augen.push([l.s, ringe(l, a => { const c = cos(a), s = sin(a), k = 1 - c * c, x = c * hw, sch = c * (.0009 + .0017 * w.as) - .0004; return [ex + x, AUGE.y + sch + (s >= 0 ? ho * pow(k, .72) * (1 - .16 * c) - w.zorn * .0007 * k * (1 - c) - .0010 * w.alt * k * max(0, c) : -hu * pow(k, .85) * (1 + .14 * c))]; }, [.2, .4, .54, .66, .76, .88, 1], (p, t, a) => {
      const o = max(0, sin(a)), u = max(0, -sin(a)), B = kugel(p[0], p[1]) + .0014 + .0005 * o; let z = mix(smax(p[2], mix(p[2] - .004, B, stufe(.1, .55, t)), .0035), B, stufe(.6, 1, t)); const q = o;
      z += q * (-.0019 * glocke(t - .70, 0, .075, 1) + (.0011 + .0012 * w.alt - .0005 * w.frau) * glocke(t - .50, 0, .12, 1)) + u * (.0004 * glocke(t - .82, 0, .12, 1) - .0006 * (1 + w.alt) * glocke(t - .56, 0, .09, 1));
      return [[p[0], p[1] - q * .0012 * (1 + .8 * w.alt) * glocke(t - .54, 0, .12, 1), z], t > .97 ? (o > .02 ? 2 : 3) : t > .6 && t < .72 && o > .15 ? 4 : t > .8 ? 5 : 0];
    }, [(p, a) => { const o = sin(a); return [[p[0], p[1] - (o > 0 ? .0005 : -.0003) * abs(o), kugel(p[0], p[1]) + .0004], o > 0 ? 2 : 6]; }, (p, a) => [[p[0], p[1] + .0006 * sin(a), kugel(p[0], p[1]) - .003], 2]], a => [ex + cos(a) * .0163 + .0006, AUGE.y + .0006 + sin(a) * (sin(a) > 0 ? .0116 : .0100)])]);
    const mhw = .0186 * (1 + .13 * w.mb), v = 1 + .30 * w.mv, uo = .0056 * v, uu = .0068 * v, my = .0302, spalt = c => my - .0008 * (1 - pow(abs(c), 1.5)) * 1 + .0032 * w.mw * pow(abs(c), 2.4) - .0004 * glocke(c, 0, .2, 1), off = .0058 * w.mo, tl = .56; // tl: Anteil, bei dem die Lippe beginnt
    // zwei Stufen: erst zum Lippenrand, dann zur Spalte
    const saum = a => { const c = cos(a), s = sin(a), k = max(0, 1 - pow(abs(c), 1.7)); return [c * mhw * 1.03, s >= 0 ? spalt(c) + uo * pow(k, .85) * (1 - .17 * glocke(c, 0, .13, 1)) + off * k * .5 : spalt(c) - uu * pow(k, .62) * (1 + .05 * glocke(c, 0, .4, 1)) - off * k * 1.1]; };
    const lippe = (t, h) => (p, a, W) => { const c = cos(a), s = sin(a), k = 1 - c * c, S1 = saum(a), y1 = spalt(c) + (s >= 0 ? off * k * .5 : -off * k * 1.1), y = mix(S1[1], y1, t); return [[mix(S1[0], c * mhw, t), y, p[2] + h(k, s, c)], 7]; };
    mund = ringe(loch[2], saum, [.3, .56, .8, 1], (p, t, a) => { const k = 1 - cos(a) ** 2; return [[p[0], p[1], p[2] + (.0006 * stufe(.8, 1, t) - .0004 * glocke(t - .85, 0, .1, 1)) * k - .0010 * (1 - k) * stufe(.6, 1, t)], t > .97 ? 8 : 0]; }, [
      lippe(.22, (k, s) => (s > 0 ? .0013 : .0014) * sqrt(k) * (1 + .4 * w.mv)), lippe(.55, (k, s, c) => (s > 0 ? .0019 + .0008 * glocke(c, 0, .22, 1) : .0026 - .0004 * glocke(c, 0, .12, 1)) * sqrt(k) * (1 + .45 * w.mv)), lippe(.85, (k, s) => (s > 0 ? .0012 : .0012) * sqrt(k) - .0006), (p, a) => { const r = lippe(1, () => -.0014)(p, a); return [r[0], 9]; }, (p, a) => { const r = lippe(1, () => -.0075)(p, a); return [r[0], 9]; }]);
    if (w.mo > .1) { const N = mund.length, b = fa.length - N; for (let k = 0; k < N / 2; k++) { const u = b + (N - k) % N, u1 = b + N - k - 1; idx.push(b + k, b + k + 1, u1, b + k, u1, u); } } // Rachen schließen
    if (w.mo > .12) { const mz = M(S(0, 6))[2]; for (const s of w.mo > .6 ? [1, -1] : [1]) { const m = 9, h = .0042, o = []; for (let i = 0; i <= m; i++) { const c = (i / m * 2 - 1) * .80, x = c * mhw, z = mz - .0026 - c * c * .0050, y = s > 0 ? my + off * .5 * (1 - c * c) + .0004 : my - off * 1.1 - .0022; o.push([setz([x, y, z], 10), setz([x, y - s * h * (s > 0 ? .85 : .8) * (1 - .1 * (i % 2)) * (1 - .6 * c * c), z + .0004], 10)]); } for (let i = 0; i < m; i++) { const [a, b] = o[i], [c, d] = o[i + 1]; s > 0 ? idx.push(b, d, c, b, c, a) : idx.push(a, c, d, a, d, b); } } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); if (w.mo > .1) { const n = g.attributes.normal; fa.forEach((f, i) => { if (f === 9) n.setXYZ(i, 0, -.85, .527); }); } return { g, roh, fa, w, D, M, S, ex, kugel, augen, fein, look };
};

// ---------- Farbe ----------
const farbe = (h, c, haut) => {
  const { g, roh, fa, w, ex, fein } = h, l = h.look, k = new THREE.Color(haut).convertSRGBToLinear(), n = fa.length, C = new Float32Array(n * 3), sch = clamp(l.schmutz || 0, 0, 1), ro = clamp(l.roete || 0, 0, 1), sm = l.schminke ? new THREE.Color(l.schminke.farbe ?? 0x6a1f1c).convertSRGBToLinear() : null, art = sm && (l.schminke.art || 'lippen'), tot = w.tot, alt = w.alt;
  if (tot) k.lerp(new THREE.Color(.17, .19, .15), .35);
  for (let i = 0; i < n; i++) {
    const x = roh[i * 3], y = roh[i * 3 + 1], z = roh[i * 3 + 2], X = abs(x), f = fa[i], v = stufe(-.005, .03, z), G2 = (a, b, p, q) => v * glocke(X - a, y - b, p, q); let d = 1, r = 0;
    d *= 1 - (.20 + .22 * alt + .35 * tot) * G2(ex - .002, .0905, .013, .0055) - (.10 + .16 * alt + .34 * tot) * G2(ex - .002, .0745, .011, .0045) - .10 * G2(.0125, .0865, .0035, .005);
    d *= 1 - .10 * G2(0, .0475, .012, .0028) - .20 * G2(0, .0170, .012, .0032) - (.06 + .12 * max(0, -w.wangen)) * G2(.040, .041, .009, .012) + .07 * G2(.036, .066, .010, .006) + .06 * G2(0, .072, .003, .02) + .05 * G2(0, .124, .03, .014);
    { const [q, t] = strecke(X, y, .0175, .0550, .0265, .0270); d *= 1 - v * (.08 + .24 * alt) * (1 - .6 * t) * stufe(-.05, .25, t) * exp(-q * q / 1.1e-5); } d *= 1 - .22 * v * glocke(X - .0163, y - .054, .0018, .006);
    if (y < .012 && z < .064) d *= mix(1, .72, stufe(.012, -.006, y)); if (z > .02) { d *= 1 - .16 * stufe(.006, -.006, y); }
    r += (.26 + .5 * ro) * G2(0, .057, .012, .008) + (.16 + .5 * ro) * G2(.034, .058, .012, .011) + .10 * G2(0, .006, .011, .007) + (X > .05 && z < .02 && z > -.03 ? .10 : 0) + .10 * G2(ex, .083, .015, .010); if (tot) r *= -.3;
    let R = k.r * d * (1 + .16 * r), Gr = k.g * d * (1 - .30 * r), B = k.b * d * (1 - .30 * r); const zu = (a, b, c2, t) => { R = mix(R, a, t); Gr = mix(Gr, b, t); B = mix(B, c2, t); };
    const lp = tot ? [.62, .60, .66] : [mix(.76, .74, w.frau), mix(.57, .37, w.frau), mix(.55, .37, w.frau)];
    if (f === 2) zu(k.r * .20, k.g * .15, k.b * .13, w.frau > .4 ? .95 : .8); else if (f === 3) zu(k.r * .78, k.g * .52, k.b * .48, .8); else if (f === 4) { R *= .72; Gr *= .62; B *= .60; } else if (f === 5) { R *= .97; Gr *= .86; B *= .84; } else if (f === 6) zu(k.r * .9, k.g * .5, k.b * .46, .9); else if (f === 7) zu(k.r * lp[0], k.g * lp[1], k.b * lp[2], .92); else if (f === 8) zu(k.r * lp[0], k.g * lp[1], k.b * lp[2], .35); else if (f === 9) { R = .018; Gr = .006; B = .005; } else if (f === 10) { const q = 1 - .7 * min(1, x * x / 1.4e-4); R = .20 * q; Gr = .155 * q; B = .09 * q; }
    if (sm && f !== 9 && f !== 10) { let t = 0; if (art === 'lippen') t = f === 7 ? .7 : 0; else if (art === 'augen' || art === 'lider' || art === 'kohle') t = v * .95 * min(1, 1.7 * max(glocke(X - ex, y - .0865, .0145, .0062), art === 'kohle' ? glocke(X - ex, y - .0775, .012, .0055) : 0)); else if (art === 'band' || art === 'maske') t = v * .85 * stufe(.0115, .0085, abs(y - .085)); else if (art === 'streifen') t = v * .8 * max(stufe(.0042, .0014, abs(X - .030)) * (y < .074 && y > .034 ? 1 : 0), stufe(.0042, .0014, abs(X - .039)) * (y < .072 && y > .040 ? 1 : 0)); else if (art === 'kinn') t = v * .8 * stufe(.004, .0025, X) * (y < .024 ? 1 : 0); else t = v * .75 * glocke(X - ex, y - .0865, .015, .0068); if (f === 2 || f === 6) t *= .3; zu(sm.r, sm.g, sm.b, t); }
    if (sch) { const q = sin(x * 170 + 1.3) * sin(y * 140 + 2) + sin(x * 71 - y * 93) * .8 + (rausch(x, y, z) - .5) * .7, t = sch * stufe(.1, 1.3, q + .5 * G2(.04, .03, .02, .02) + .35 * G2(0, .125, .04, .012)) * .62; if (f < 2 || f > 7) zu(.045, .034, .024, f === 10 ? t * .4 : t); }
    C[i * 3] = clamp(R, 0, 1); C[i * 3 + 1] = clamp(Gr, 0, 1); C[i * 3 + 2] = clamp(B, 0, 1);
  }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g;
};
const netz = (pos, idx, col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };

// ---------- Augapfel: Lederhaut, Iris mit dunklem Rand, Pupille, Glanzpunkt ----------
const apfel = (h, s) => {
  const { w, ex, D } = h, pos = [], idx = [], col = [], N = 16, r = AUGE.r, cz = AUGE.z - .0012 * w.tot - .0006 * w.alt, ir = new THREE.Color(w.af).convertSRGBToLinear(), tot = w.tot; if (tot) ir.lerp(new THREE.Color(.42, .44, .40), .75);
  const bx = clamp(w.blick[0] || 0, -1, 1) * .32 , by = clamp(w.blick[1] || 0, -1, 1) * .22 - .02, dir = new THREE.Vector3(sin(bx - s * .05) * cos(by), sin(by), cos(bx - s * .05) * cos(by)), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir), v = new THREE.Vector3(), I = .40 * (1 + .04 * w.ag), PU = I * .42;
  const weiss = tot ? [.30, .30, .22] : [.44, .395, .34], ringe = [[0, 0], [PU, 0], [PU + .012, 1], [I * .72, 2], [I - .035, 1], [I, 3], [I + .035, 4], [.80, 4], [1.35, 5]];
  ringe.forEach(([a, f], j) => { for (let i = 0; i < (j ? N : 1); i++) { const t = i / N * TAU, vor = a < I ? .00055 * (1 - (a / I) ** 2) : 0; v.set(sin(a) * cos(t), sin(a) * sin(t), cos(a)).applyQuaternion(q); const x = v.x * (r + vor) * 1.04, y = v.y * (r + vor), z = v.z * (r + vor), p = D([s * ex + x, AUGE.y + y, cz + z]); pos.push(...p);
    const str = .8 + .4 * rausch(i, 3, 1), schatten = 1 - .5 * stufe(.0005, .0062, y), unten = 1 + .55 * stufe(.002, -.004, y); let c = f === 0 ? [.006, .005, .005] : f === 1 ? [ir.r * .55 * str * unten, ir.g * .55 * str * unten, ir.b * .55 * str * unten] : f === 2 ? [ir.r * 1.35 * str * unten, ir.g * 1.3 * str * unten, ir.b * 1.2 * str * unten] : f === 3 ? [ir.r * .16, ir.g * .16, ir.b * .16] : weiss; if (tot && f === 0) c = [.10, .10, .09];
    if (f > 3) { const e = stufe(.004, .0115, abs(x)), nas = x * s < 0 ? 1 : .45; c = [mix(c[0], .42, e * nas), mix(c[1], .20, e * nas), mix(c[2], .17, e * nas)]; } col.push(c[0] * schatten, c[1] * schatten, c[2] * schatten); }
    if (j) for (let i = 0; i < N; i++) { const k = (i + 1) % N, b = 1 + (j - 1) * N; if (j === 1) idx.push(0, b + i, b + k); else idx.push(b - N + i, b + i, b + k, b - N + i, b + k, b - N + k); } });
  if (!tot) for (const [gx, gy, gr, hell] of [[-.0021, .0021, .00095, 1], [.0019, -.0018, .0005, .4]]) { const a = pos.length / 3; for (let i = 0; i < 9; i++) { const t = i / 8 * TAU, x = dir.x * r + gx + (i ? cos(t) * gr : 0), y = dir.y * r + gy + (i ? sin(t) * gr : 0); pos.push(...D([s * ex + x, AUGE.y + y, cz + sqrt(max(0, r * r - x * x - y * y)) + .00075])); col.push(hell, hell, hell * .95); } for (let i = 1; i < 9; i++) idx.push(a, a + i, a + i % 8 + 1); }
  const g = netz(pos, idx, col), n = g.attributes.normal; for (let i = 0; i < n.count; i++) { v.set(n.getX(i) * .55, n.getY(i) * .55, n.getZ(i) * .55 + .5).normalize(); n.setXYZ(i, v.x, v.y, v.z); } return g; // Normalen nach vorn geneigt: sonst verschluckt die Verdeckung den inneren Augenwinkel
};

// ---------- Ohr: Umriss polar, Relief aus Helix, Gegenleiste, Muschel, Läppchen ----------
const ohr = (h, s, k) => {
  const { w } = h, gr = 1 + .17 * w.ohren, N = 16, pos = [], idx = [], col = [], rs = [0, .36, .56, .72, .84, .93, 1], tiefe = [.0012, .0014, .0050, .0048, .0044, .0076, .0066], um = t => { const c = cos(t), y = sin(t); return [(y > 0 ? .0118 : mix(.0118, .0086, stufe(0, 1, -y))) * c + (y > 0 ? .0012 * y : .0030 * y), .0215 * y]; }; // Läppchen vorn und schmal
  const wi = .42 + .12 * max(0, w.ohren), lage = (a, b, c) => { const z = -.0045 - a * gr * cos(wi) - b * .16, x = .0577 * (1 + .055 * w.breite) + (a * gr + .009) * sin(wi) + c * cos(wi), y = .0760 + b * gr; return h.D([s * (x - .0015), y, z + c * sin(wi) * .6]); };
  rs.forEach((r, j) => { for (let i = 0; i < (j ? N : 1); i++) { const t = i / N * TAU, [a, b] = um(t), sy = sin(t), hinten = cos(t), lapp = stufe(-.55, -.85, sy); let c = tiefe[j]; const vorn = stufe(-.25, -.8, hinten) * (1 - stufe(.55, .9, sy)); // vorn läuft die Helix in die Wange
      if (j > 1) c = mix(c, .0030 - (j === 6 ? .002 : 0), lapp * .85); if (j > 3) c = mix(c, .0014, vorn); if (j === 2 || j === 3) c = mix(c, .0052, glocke(hinten + .95, sy + .15, .3, .3)); // Bock
      if (j === 2) c -= .0018 * glocke(hinten - .2, sy - .9, .5, .3); const p = lage(a * r - .0008 * (1 - r), b * r + .0018 * (1 - r) * -1, c); pos.push(...p); const d = [.42, .52, .93, .74, .70, 1.02, 1][j]; const e = mix(d, 1, j > 1 ? lapp * .8 : 0); col.push(k.r * e * 1.05, k.g * e * .84, k.b * e * .80); }
    if (j) for (let i = 0; i < N; i++) { const q = (i + 1) % N, b = 1 + (j - 1) * N; if (j === 1) idx.push(0, b + i, b + q); else idx.push(b - N + i, b + i, b + q, b - N + i, b + q, b - N + q); } });
  const b0 = 1 + (rs.length - 2) * N, r0 = pos.length / 3; for (const [r, c, d] of [[1.0, .0035, .8], [.8, -.0005, .6], [.5, -.008, .45]]) for (let i = 0; i < N; i++) { const [a, b] = um(i / N * TAU); pos.push(...lage(a * r - (1 - r) * .004, b * r, c)); col.push(k.r * d, k.g * d * .85, k.b * d * .8); }
  for (let j = 0; j < 3; j++) { const u = j ? r0 + (j - 1) * N : b0, o = r0 + j * N; for (let i = 0; i < N; i++) { const q = (i + 1) % N; idx.push(u + i, o + i, o + q, u + i, o + q, u + q); } }
  if (s < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } return netz(pos, idx, col); // vordere Achse zeigt nach hinten: rechts wie links einmal spiegeln
};

// ---------- Punkt auf der Haut ----------
const ZELLE = .005, SX = 32, SY = 48, X0 = -.08, Y0 = -.05;
const suche = h => { if (h.raster) return h.raster; const p = h.g.attributes.position.array, I = h.g.index.array, R = Array.from({ length: SX * SY }, () => []); for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3; if ((p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[c] - p[a]) * (p[b + 1] - p[a + 1]) <= 1e-12 || p[a + 2] < -.03) continue; const x0 = (min(p[a], p[b], p[c]) - X0) / ZELLE | 0, x1 = (max(p[a], p[b], p[c]) - X0) / ZELLE | 0, y0 = (min(p[a + 1], p[b + 1], p[c + 1]) - Y0) / ZELLE | 0, y1 = (max(p[a + 1], p[b + 1], p[c + 1]) - Y0) / ZELLE | 0; for (let y = max(0, y0); y <= min(SY - 1, y1); y++) for (let x = max(0, x0); x <= min(SX - 1, x1); x++) R[y * SX + x].push(i); } return h.raster = R; };
const treffer = (h, x, y) => {
  const cx = (x - X0) / ZELLE | 0, cy = (y - Y0) / ZELLE | 0; if (x < X0 || y < Y0 || cx >= SX || cy >= SY) return null; const p = h.g.attributes.position.array, n = h.g.attributes.normal.array, I = h.g.index.array; let best = null, bz = -1;
  for (const i of suche(h)[cy * SX + cx]) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, D = (p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[c] - p[a]) * (p[b + 1] - p[a + 1]), v = ((x - p[a]) * (p[c + 1] - p[a + 1]) - (p[c] - p[a]) * (y - p[a + 1])) / D, w = ((p[b] - p[a]) * (y - p[a + 1]) - (x - p[a]) * (p[b + 1] - p[a + 1])) / D, u = 1 - v - w; if (u < -1e-4 || v < -1e-4 || w < -1e-4) continue; const z = u * p[a + 2] + v * p[b + 2] + w * p[c + 2]; if (z > bz) { bz = z; best = [a, b, c, u, v, w]; } }
  if (!best) return null; const [a, b, c, u, v, w] = best, N = [0, 1, 2].map(k => u * n[a + k] + v * n[b + k] + w * n[c + k]), l = hypot(...N) || 1; return [x, y, bz, N[0] / l, N[1] / l, N[2] / l, best];
};
const kopf = (look, tot, glatt) => { const id = look || GRUND, art = (F.fine ? F.mq >= .65 ? 2 : 1 : 0) + '|' + (tot ?? '') + '|' + (glatt ?? ''); let l = speicher.get(id); if (!l) speicher.set(id, l = {}); if (l[art]) return l.jetzt = l[art]; return l.jetzt = l[art] = baue(id, tot, glatt); };
F.punkt = (look, x, y) => {
  const l = speicher.get(look || GRUND), h = l && l.jetzt || kopf(look); for (let k = 0; k < 14; k++) { const t = treffer(h, x * (1 - k * .03), y); if (t) return t.slice(0, 6); }
  const X = clamp(x / .0625, -.95, .95), Y = clamp((y - .08) / .085, -.95, .95), z = sqrt(max(.02, 1 - X * X - Y * Y)), n = [X / .0625, Y / .085, z / .0725], q = hypot(...n); return [x, y, .005 + z * .0725, n[0] / q, n[1] / q, n[2] / q];
};
// Marken nach allen Formwerten, für Brauen und Bärte: { auge, braue, nase, mund, kinn } je [x, y] auf der linken Seite der Figur
F.marken = look => { const l = speicher.get(look || GRUND), h = l && l.jetzt || kopf(look), q = (x, y) => h.D([x, y, .065]).slice(0, 2); return { auge: q(h.ex, AUGE.y), braue: q(h.ex, .101 + .0012 * h.w.bh), nase: q(0, .0588 - .0038 * h.w.nl), mund: q(0, .030), winkel: q(.0186 * (1 + .13 * h.w.mb), .030), kinn: q(0, -.004) }; };

// Feine Falten: schmale Streifen auf der Haut, Rand in Hautfarbe, Mitte dunkel, Normalen zur Rinne geneigt. Dünner, als das Raster es könnte
const falten = (head, h, haut) => {
  const { w, ex, g } = h, al = w.alt, pos = [], nor = [], col = [], idx = [], C = g.attributes.color.array, off = [], tr = w.tot * .25;
  const linie = (pts, b, st) => { if (st < .06) return; const l = [], m = pts.length - 1; for (let i = 0; i < m; i++) { const a = pts[max(0, i - 1)], p = pts[i], c = pts[i + 1], d = pts[min(m, i + 2)]; for (let k = 0; k < 4; k++) l.push([kub(a[0], p[0], c[0], d[0], k / 4), kub(a[1], p[1], c[1], d[1], k / 4)]); } l.push(pts[m]); let vor = -1;
    l.forEach((p, i) => { const q = h.D([p[0], p[1], .06]), a = l[max(0, i - 1)], c = l[min(l.length - 1, i + 1)], L = hypot(c[0] - a[0], c[1] - a[1]) || 1, nx = -(c[1] - a[1]) / L, ny = (c[0] - a[0]) / L, t = i / (l.length - 1), e = pow(sin(clamp(t, .02, .98) * PI), .6), s = pos.length / 3, tf = []; for (const o of [-1, 0, 1]) { const f = treffer(h, q[0] + nx * o * b * (.3 + .7 * e), q[1] + ny * o * b * (.3 + .7 * e)); if (!f) { pos.length = nor.length = col.length = s * 3; vor = -1; return; } tf.push(f); }
      tf.forEach((f, j) => { const o = j - 1, T = f[6], k = o ? 1 : 1 - .62 * st * e, r = o ? 1 : 1 - .72 * st * e; pos.push(f[0] + f[3] * .00016, f[1] + f[4] * .00016, f[2] + f[5] * .00016); nor.push(f[3] - nx * o * .35 * st, f[4] - ny * o * .35 * st, f[5]); for (let z = 0; z < 3; z++) col.push((T[3] * C[T[0] + z] + T[4] * C[T[1] + z] + T[5] * C[T[2] + z]) * (z ? r : k)); });
      if (vor >= 0) for (const j of [0, 1]) idx.push(vor + j, s + j, s + j + 1, vor + j, s + j + 1, vor + j + 1); vor = s; }); };
  const spiegel = (l, b, st) => { for (const s of [-1, 1]) linie(s > 0 ? l : l.map(p => [-p[0], p[1]]).reverse(), b, st); }, q = clamp((al - .12) * 1.25 + tr, 0, 1);
  spiegel([[.0196, .0505], [.0212, .0465], [.0238, .0405], [.0262, .0340]].slice(0, q > .3 ? 4 : 3), .0011 + .0006 * q, .30 + .55 * q - .3 * w.frau * (1 - q)); // Nase zu Mund
  linie([[-.0095, .0175], [0, .0183], [.0095, .0175]], .0013, .25 + .3 * q);
  if (h.look.brauen && h.look.brauen.zorn > .1 || q > .15) for (const s of [-1, 1]) linie([[s * .0036, .0955], [s * .0042, .1005], [s * .0034, .1070]], .0010, max(.7 * q, .75 * w.zorn));
  if (q > .08) { [.1130, .1195, .1262, .1325].forEach((y, i) => { const b = [.026, .029, .025, .017][i]; linie([[-b, y - .0012 + .0008 * sin(i * 5)], [-b * .5, y + .0016], [0, y - .0002 + .0006 * sin(i * 3)], [b * .55, y + .0012], [b, y - .0016]], .0011, q * [.8, .95, .8, .5][i]); });
    for (const [a, b] of [[.0010, .0068], [-.0006, .0010], [-.0022, -.0050]]) spiegel([[ex + .0140, AUGE.y + a], [ex + .0185, AUGE.y + (a + b) / 2 - .0002], [ex + .0235, AUGE.y + b]], .0009, q * .8);
    spiegel([[.0125, .0765], [.0190, .0708], [.0265, .0700], [.0330, .0735]], .0011, q * .75); spiegel([[.0215, .0215], [.0236, .0150], [.0238, .0075]], .0011, q * .75 - .3); if (q > .5) { spiegel([[.0340, .0420], [.0375, .0320], [.0370, .0200]], .0011, q * .6); spiegel([[.0170, .0745], [.0230, .0728], [.0290, .0752]], .0009, q * .5); } }
  if (!idx.length) return; const n = netz(pos, idx, col); n.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); A(head, n, [haut, 3]);
};

// Flecken, die sich der Haut anlegen: Nasenlöcher und Sommersprossen. Rand in Hautfarbe, innen dunkel
const flecken = (head, h, haut) => {
  const { w, g } = h, C = g.attributes.color.array, pos = [], nor = [], col = [], idx = [], nb = 1 + .26 * w.nb;
  const fleck = (x, y, rx, ry, dreh, n, ringe) => { const q = h.D([x, y, .07]), a = pos.length / 3; let ok = true; ringe.forEach(([r, f], j) => { for (let i = 0; i < (j ? n : 1); i++) { const t = i / n * TAU, X = cos(t) * rx * r, Y = sin(t) * ry * r, p = treffer(h, q[0] + X * cos(dreh) - Y * sin(dreh), q[1] + X * sin(dreh) + Y * cos(dreh)); if (!p) { ok = false; continue; } const T = p[6]; pos.push(p[0] + p[3] * .00022, p[1] + p[4] * .00022, p[2] + p[5] * .00022); nor.push(p[3], p[4], p[5]); for (let z = 0; z < 3; z++) col.push((T[3] * C[T[0] + z] + T[4] * C[T[1] + z] + T[5] * C[T[2] + z]) * f[z]); } }); if (!ok) { pos.length = nor.length = col.length = a * 3; return; } for (let j = 1; j < ringe.length; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n, b = a + 1 + (j - 1) * n; if (j === 1) idx.push(a, b + i, b + k); else idx.push(b - n + i, b + i, b + k, b - n + i, b + k, b - n + k); } };
  for (const s of [-1, 1]) fleck(s * .0060 * nb + .0045 * w.nk * .2, .0497 - .0011 * w.nl, .0032 * nb, .0017, s * -.30, 12, [[0, [.03, .02, .02]], [.62, [.06, .03, .03]], [1, [.75, .6, .55]]]);
  const so = clamp(h.look.sommersprossen || 0, 0, 1); if (so) for (let i = 0, m = 0; i < 400 && m < 70 * so; i++) { const x = (rausch(i, 1, 0) - .5) * .09, y = .046 + rausch(i, 2, 0) * .038, X = abs(x), d = max(glocke(X - .027, y - .063, .013, .0085), .8 * glocke(X, y - .068, .012, .007)); if (rausch(i, 3, 0) > d || y > .072 && X > .008) continue; m++; const r = .0007 + .0007 * rausch(i, 4, 0), t = .55 + .3 * rausch(i, 5, 0); fleck(x, y, r * 1.25, r, 0, 5, [[0, [mix(1, .60, t), mix(1, .40, t), mix(1, .30, t)]], [1, [1, 1, 1]]]); }
  if (!idx.length) return; const n = netz(pos, idx, col); n.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); A(head, n, [haut, 3]);
};

F.gesicht = (head, c) => {
  const look = c.look || {}, haut = look.haut ?? c.skin, traeger = c.skin === P.bone, glatt = !c.face || traeger, tot = c.skin === P.skinDead, h = kopf(look, tot, glatt);
  if (glatt) { A(head, h.g, [haut, 3]); return; }
  A(head, farbe(h, c, haut), [haut, 3]); const k = new THREE.Color(haut).convertSRGBToLinear(), w = h.w; if (tot) k.lerp(new THREE.Color(.17, .19, .15), .35);
  if (!h.fein) { // Mannschaft: Augen, Mund und Nasenschatten als kleine Flächen
    if (!F.fine) return; const pos = [], idx = [], col = [], fl = (l, f) => { const a = pos.length / 3; for (const [x, y, d] of l) { const t = treffer(h, x, y); pos.push(x, y, (t ? t[2] : .066) + (d || .0012)); col.push(...f); } for (let i = 1; i < l.length - 1; i++) idx.push(a, a + i, a + i + 1); };
    const oval = (x, y, a, b, d, f, n) => fl(Array.from({ length: n }, (_, i) => [x + cos(i / n * TAU) * a, y + sin(i / n * TAU) * b * (n > 4 ? 1.1 : 1), d]), f);
    for (const s of [-1, 1]) { const e = s * h.ex; oval(e, .0832, .0125, .0052, .0014, [k.r * .22, k.g * .16, k.b * .14], 6); oval(e, .0828, .0098, .0036, .0020, [.36, .32, .27], 6); oval(e, .0829, .0040, .0038, .0026, [.02, .015, .012], 6); }
    fl([[-.0165, .0305, .0030], [-.006, .0272, .0036], [.006, .0272, .0036], [.0165, .0305, .0030], [0, .0326, .0036]], [k.r * .42, k.g * .24, k.b * .22]); A(head, netz(pos, idx, col), [haut, 3]); return;
  }
  for (const s of [-1, 1]) { A(head, apfel(h, s), [haut, 3.2]); A(head, ohr(h, s, k), [haut, 3]); }
  flecken(head, h, haut);
  falten(head, h, haut);
  // Narben: schmaler, wulstiger Streifen auf der Haut
  for (const q of look.narben || []) { const [ax, ay] = q.von, [bx, by] = q.nach, ti = clamp(q.tief ?? .5, 0, 1), L = hypot(bx - ax, by - ay) || 1e-3, nx = -(by - ay) / L, ny = (bx - ax) / L, n = max(5, Math.round(L / .0028)), pos = [], idx = [], col = [], B = .0011 + .0011 * ti; for (let i = 0; i <= n; i++) { const t = i / n, b = B * pow(sin(clamp(t, .03, .97) * PI), .5) * (.8 + .4 * rausch(i, 1, 2)), wx = .0010 * sin(t * 9 + ax * 400); [[-1.5, .00005, .62, .42, .40], [-.7, .0009, 1.12, .82, .78], [0, .0001, .70, .40, .38], [.7, .0009, 1.15, .86, .82], [1.5, .00005, .62, .42, .40]].forEach(([o, z, r, g, bl]) => { const x = mix(ax, bx, t) + nx * (o * b + wx), y = mix(ay, by, t) + ny * (o * b + wx), f = F.punkt(look, x, y); pos.push(x + f[3] * z, y + f[4] * z, f[2] + f[5] * z + .0001); const m = o * o > 1.5 ? .75 : 1; col.push(mix(k.r, k.r * r, m), mix(k.g, k.g * g, m), mix(k.b, k.b * bl, m)); }); const im = t => { const dx = abs(mix(ax, bx, t)) - h.ex, dy = mix(ay, by, t) - AUGE.y; return dx * dx / 1.9e-4 + dy * dy / 5.2e-5 < 1; }; if (i && !im(t) && !im((i - 1) / n)) for (let e = 0; e < 4; e++) { const a = (i - 1) * 5 + e; idx.push(a, a + 5, a + 6, a, a + 6, a + 1); } }
    const g = netz(pos, idx, col); if (ny < 0 === nx < 0 && false || idx.length && (() => { const v = q => new THREE.Vector3(pos[q * 3], pos[q * 3 + 1], pos[q * 3 + 2]), a = v(idx[0]); return v(idx[1]).sub(a).cross(v(idx[2]).sub(a)).z < 0; })()) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } g.setIndex(idx); g.computeVertexNormals(); } A(head, g, [haut, 3]); }
};
}
