// Bilder zu heere-neu.js: Lachen, Eis, Brut, Mauerbrocken und die Rufe der drei neuen Anführer. Wird vor effects-kampf.js geladen und dort eingemischt; liest den Stand nur.
{
const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a, b) => a + Math.random() * (b - a), CHIP = 0, DUST = 1, GLOW = 2;
const EIS = 0x9fc8e6, GIFT = 0x8a9a3c, STAUB = 0xc9a878;
// Ersatz, falls ein fertiges Modell fehlt oder nicht lädt (file://): die gebaute Figur, die am ehesten passt
const ERSATZ = { frostg: 'wieder', luchs: 'wolf', witwe: 'koenig', leiche: 'wieder', unke: 'wolf', hydra: 'leitwolf', steinw: 'schild', brocken: 'schild', priester: 'schuetz', mauerlos: 'hauptmann' };
if (G.M && G.M.enemy) { const alt = G.M.enemy; G.M.enemy = (key, v) => alt(ERSATZ[key] || key, v); }
G.HEERE_BILD = { FARBE: { witwe: EIS, hydra: GIFT, mauerlos: 0xb08a5c }, STIMMUNG: { witwe: [.46, .64, .9], hydra: [.56, .62, .36], mauerlos: [.76, .6, .44] } };
G.FX_HEERE = X => {
  const { E, C, P, gy, part, burst } = X, R = E.rib;
  const ring = (n, x, z, r, f) => { for (let i = 0; i < n; i++) { const a = i / n * TAU; f(x + cos(a) * r, z + sin(a) * r, a); } };
  const start = f => {
    const { x, z } = f, y = x === undefined ? 0 : gy(x, z);
    switch (f.t) {
      case 'sog': if (!X.calm) for (let i = 0; i < 4; i++) { const q = i / 4; part(GLOW, x + (f.x2 - x) * q, y + .5, z + (f.z2 - z) * q, (f.x2 - x) * 1.2, .3, (f.z2 - z) * 1.2, .4, .09, 0, C(0x8e2a22)); } return true;
      case 'lache': burst(CHIP, 7, x, y + .1, z, 1.5, 2.4, .7, .09, 9, C(0x3a3b1e)); burst(DUST, 6, x, y + .2, z, 1.2, .5, 1.3, .45, -.05, C(0x6c7440)); return true;
      case 'zerfall': X.kick(.12); burst(CHIP, 16, x, y + .5, z, 2.2, 3, .9, .13, 10, C(0x77746a)); burst(DUST, 9, x, y + .3, z, 1.8, .6, 1.4, .55, -.05, C(P.path)); return true;
      case 'segnen': for (let i = 0; i < (X.calm ? 2 : 7); i++) { const q = i / 6; part(GLOW, x + (f.x2 - x) * q, y + .8 + sin(q * PI) * .6, z + (f.z2 - z) * q, 0, .25, 0, rnd(.5, .9), .1, -.2, C(0xe07a34)); } burst(DUST, 3, f.x2, gy(f.x2, f.z2) + .3, f.z2, .6, .6, 1, .35, -.1, C(0x4a4440)); return true;
      case 'satz': for (const [a, b] of [[x, z], [f.x2, f.z2]]) burst(DUST, 6, a, gy(a, b) + .15, b, 1.6, .6, .9, .4, 0, C(0xc6ccd2)); return true;
      case 'eisbann': X.kick(.2); X.go({ t: 'welle', x, z, r: 1.8, color: EIS }); burst(CHIP, 14, x, y + .3, z, 1.8, 2.8, .9, .09, 8, C(0xbfe0f2)); return true;
      case 'eisbruch': X.go({ t: 'welle', x, z, r: 1.4, color: 0xb9a67e }); burst(CHIP, 18, x, y + .8, z, 2.6, 2.4, .9, .08, 9, C(0xbfe0f2)); return true;
      case 'brut': burst(CHIP, 14, x, y + .1, z, 1.8, 3.4, .9, .12, 9, C(0x3a3b1e)); burst(DUST, 8, x, y + .2, z, 1.4, .8, 1.2, .5, -.1, C(0x6c7440)); X.go({ t: 'welle', x, z, r: 1.6, color: GIFT }); return true;
      case 'mauerwurf': X.kick(.15); burst(DUST, 10, x, y + .3, z, 1.8, .8, 1.2, .5, 0, C(P.path)); return true;
      case 'mauertreffer': X.kick(.5); burst(CHIP, 20, x, y + 1.2, z, 2.8, 3.2, 1.1, .16, 10, C(0x77746a)); burst(DUST, 12, x, y + .8, z, 2.2, .8, 1.6, .7, -.05, C(P.path)); return true;
      default: return false;
    }
  };
  const zacke = (x, z, a, l, d, k, hell) => { const g = gy(x, z), h = l * k; E.zack.along(x + cos(a) * d * h * .4, g + h * .38, z + sin(a) * d * h * .4, cos(a) * d, 1, sin(a) * d, h, .2, C(hell ? 0xcfe6f4 : 0x86b4d4)); };
  const lache = q => { // trübe Pfütze mit Blasen, trocknet am Ende ein
    const f = Math.min(1, (G.SONDER.LACHE.T - q.t) * 5) * Math.min(1, q.t * 1.2), r = q.r * (.8 + .2 * f), s = q.x * 3.1 + q.z; R.ground(q.x, q.z, 0, r * .75, C(0x23260f), .82 * f, .7 * f, 22, s, TAU, .045); R.ground(q.x, q.z, r * .75, r, C(0x4a5220), .7 * f, .1 * f, 26, s, TAU, .045); R.ground(q.x, q.z, r - .05, r, C(GIFT), .55 * f, .3 * f, 30, 0, TAU, .055);
    for (let i = 0; i < 7; i++) { const k = X.calm ? .5 : (X.T * .55 + i * .37 + s) % 1, a = i * 2.4 + s, d = r * .75 * Math.sqrt((i + .5) / 7), x = q.x + cos(a) * d, z = q.z + sin(a) * d; E.glow.put(x, gy(x, z) + .07 + k * .28, z, .11 * k + .05, .11 * k + .05, 1, 0, 0, C(0xb4c45a), sin(k * PI) * .55 * f); }
  };
  const brocken = q => { // Mauerstück im hohen Bogen, dazu sein Schatten
    const k = clamp(q.t / q.dur, 0, 1), x = q.x + (q.x2 - q.x) * k, z = q.z + (q.z2 - q.z) * k, y = gy(q.x, q.z) * (1 - k) + (gy(q.x2, q.z2) + 1.4) * k + sin(k * PI) * 4.2 + 1.6 * (1 - k); E.chip.put(x, y, z, .72, .56, .6, X.T * 5, X.T * 3, C(0x77746a), 1.1); E.chip.put(x + .3, y + .2, z - .15, .4, .4, .34, X.T * 4, X.T * 5, C(0x5d5a52), 1); R.ground(x, z, 0, .7, C(0x0d0a08), .4, 0, 14); if (!X.calm) part(DUST, x, y, z, rnd(-.2, .2), 0, rnd(-.2, .2), .6, .34, 0, C(P.path));
  };
  const RUFT = {
    witwe(e, k, c, y) {
      for (const u of e.ziele || []) { if (!u.alive) continue; R.ground(u.x, u.z, 0, 1.3, C(0x0a1016), .55 * k, .3 * k, 26); R.ground(u.x, u.z, 1.3, 1.38, c, .9, .5, 36, 0, TAU, .08); R.ground(u.x, u.z, 1.3 * (1 - k), 1.3 * (1 - k) + .08, c, .9, .2, 30, 0, TAU, .085); ring(9, u.x, u.z, 1.15, (x, z, a) => zacke(x, z, a, .75, -.35, k * k, 1)); }
      if (!X.calm) for (let i = 0; i < 4; i++) { const a = Math.random() * TAU, d = rnd(1, 4.5); part(DUST, e.x + cos(a) * d, y + rnd(.2, 2), e.z + sin(a) * d, -sin(a) * 3, .3, cos(a) * 3, rnd(.7, 1.3), rnd(.2, .45), -.04, C(0xc4d4e0)); }
    },
    hydra(e, k, c, y) {
      for (const g of e.graeber || []) { const w = X.calm ? 0 : sin(X.T * 9 + g.x) * .06 * k; R.ground(g.x, g.z, 0, 1.05 + w, C(0x1b1d0b), .85, .6, 24); R.ground(g.x, g.z, 1.05 + w, 1.13 + w, c, .7, .3, 30, 0, TAU, .08); for (let i = 0; i < 6; i++) { const a = i * 1.05 + g.z, d = i ? .5 : 0, s = (.3 + .22 * k) * (1 + (X.calm ? 0 : .1 * sin(X.T * 8 + i))); E.chip.put(g.x + cos(a) * d, gy(g.x, g.z) + .14 * k, g.z + sin(a) * d, s, s * .8, s, a, 0, C(i % 2 ? 0x6c7440 : 0x575c30), 1.1); } }
      if (!X.calm) for (let i = 0; i < 2; i++) { const a = Math.random() * TAU; part(DUST, e.x + cos(a), y + 1.8, e.z + sin(a), cos(a) * 1.4, .4, sin(a) * 1.4, 1.2, .5, -.06, C(0x6c7440)); }
    },
    mauerlos(e, k, c, y) { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + (X.calm ? 0 : X.T * 1.4), r = 1.9 - .5 * k, h = y + .3 + k * (1.6 + .5 * sin(i * 2.1)), s = .2 + .14 * ((i * 7) % 3); E.chip.put(e.x + cos(a) * r, h, e.z + sin(a) * r, s, s * .8, s, a * 2, a, C(i % 2 ? 0x77746a : 0x5d5a52), 1.1); } R.ground(e.x, e.z, 1.7, 1.78, C(STAUB), .7, .3, 40, 0, TAU, .08); },
  };
  const draw = S => {
    for (const q of S.lachen || []) lache(q); for (const q of S.brocken || []) brocken(q);
    for (const u of S.units) if (u.frost > 0 && u.alive) { const k = Math.min(1, (G.BOSS.witwe.DAUER - u.frost) * 6, u.frost * 3); R.ground(u.x, u.z, 0, 1.25, C(EIS), .3 * k, .12 * k, 26); ring(11, u.x, u.z, 1.05, (x, z, a) => zacke(x, z, a, .8 + .35 * Math.abs(sin(a * 5)), .3, k, sin(a * 7) > 0)); }
  };
  return { start, draw, RUFT };
};
}
