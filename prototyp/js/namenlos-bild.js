// Bilder zur elften Nacht (namenlos.js): Zeichen am Boden, Feuer, Wurzeln, Verwandlung und Ende. Geladen nach heere-bild.js, vor effects-kampf.js; hängt sich in G.FX_HEERE ein. Liest den Stand nur.
{
const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, rnd = (a, b) => a + Math.random() * (b - a), CHIP = 0, DUST = 1, GLOW = 2;
const RUSS = 0x14100f, GLUT = 0xd8621f, EIS = 0x9fc8e6, ERDE = 0xa88b62, GOLD = 0xe0ae4e, FAHL = 0xb9b2c4, HOLZ = 0x3b2a1c;
const EID = { namenlos: FAHL, balduin: ERDE, isolde: EIS, kunibert: 0xc9482e, mechthild: GLUT, walburga: 0xe8dcb0, knut: 0xa83a2c, zwilling: 0xbcd0ff, axt: 0xc9482e, toten: FAHL, kahl: 0xc9482e, wurzel: 0x9a7444 };
const ERSATZ = { schemen: 'koenig', eberhart: 'koenig', nachhall: 'schild' }; // falls ein fertiges Modell fehlt
if (G.M && G.M.enemy) { const alt = G.M.enemy; G.M.enemy = (key, v) => alt(ERSATZ[key] || key, v); }
Object.assign(G.HEERE_BILD.FARBE, { schemen: 0x8c7f9c, eberhart: 0xc9702e }); Object.assign(G.HEERE_BILD.STIMMUNG, { schemen: [.44, .42, .56], eberhart: [.74, .46, .36] });
addEventListener('DOMContentLoaded', () => { if (G.KLANG && G.KLANG.TABELLE) Object.assign(G.KLANG.TABELLE, { eidRuf: f => f.eid === 'zwilling' || f.eid === 'isolde' ? 'dong' : 'boss', nachhall: 'schatten', nachwache: 'licht', schneise: 'beben', kahlschlag: 'todgross', wurzeln: 'graben', schattenFlieht: 'todgross', einswerden: 'boss', name: 'dong', nameStill: 'licht' }); });
const andere = G.FX_HEERE;
G.FX_HEERE = X => {
  const A = andere(X), { E, C, P, gy, part, burst } = X, R = E.rib;
  const ring = (n, x, z, r, f) => { for (let i = 0; i < n; i++) { const a = i / n * TAU; f(x + cos(a) * r, z + sin(a) * r, a, i); } };
  const start = f => {
    const { x, z } = f, y = x === undefined ? 0 : gy(x, z);
    switch (f.t) {
      case 'eidRuf': X.kick(.3); X.go({ t: 'welle', x, z, r: 3.4, color: EID[f.eid] }); burst(DUST, 14, x, y + .4, z, 2.6, .8, 1.6, .7, -.05, C(RUSS)); return true;
      case 'nachhall': X.go({ t: 'welle', x, z, r: 1.6, color: FAHL }); burst(DUST, 14, x, y + .3, z, 1.2, 1.4, 1.4, .6, -.2, C(RUSS)); return true;
      case 'nachwache': burst(GLOW, 5, x, y + .5, z, .6, 1.4, .9, .1, -.6, C(EID.walburga)); return true;
      case 'schneise': X.kick(.7); for (let i = 0; i < 22; i++) { const q = i / 21 * f.lang, u = x + f.a * q, v = z + f.b * q, g = gy(u, v); part(DUST, u, g + .2, v, rnd(-1.4, 1.4), rnd(.6, 1.8), rnd(-1.4, 1.4), rnd(.8, 1.5), rnd(.5, .9), -.02, C(P.path)); for (let j = 0; j < 2; j++) part(CHIP, u, g + .1, v, rnd(-2, 2), rnd(2.4, 4.6), rnd(-2, 2), .9, rnd(.09, .18), 10, C(j ? P.mud : HOLZ)); } return true;
      case 'kahlschlag': X.kick(.7); X.go({ t: 'welle', x, z, r: f.r, color: EID.kahl }); ring(30, x, z, f.r * .7, (u, v, a) => { part(DUST, u, gy(u, v) + .2, v, cos(a) * 3, .6, sin(a) * 3, 1.1, .6, 0, C(P.path)); part(CHIP, u, gy(u, v) + .3, v, cos(a) * 3.4, rnd(1.5, 3), sin(a) * 3.4, .8, .12, 10, C(HOLZ)); }); return true;
      case 'wurzeln': X.kick(.25); wuchs.push({ x, z, r: f.r, t: 0, s: x * 3 + z }); burst(CHIP, 12, x, y + .1, z, 1.8, 3.4, .9, .12, 9, C(P.mud)); return true;
      case 'schattenFlieht': case 'einswerden': X.kick(.9); X.go({ t: 'welle', x, z, r: 6, color: 0x8c7f9c }); burst(DUST, 40, x, y + 1, z, 4.5, 1.6, 2.4, 1, -.1, C(RUSS)); return true;
      case 'name': X.kick(1); X.go({ t: 'welle', x, z, r: 8, color: GOLD }); if (G.NAMENSRUF) G.NAMENSRUF(); return true;
      case 'nameStill': X.kick(.6); X.go({ t: 'welle', x, z, r: 7, color: GOLD }); burst(GLOW, 50, x, y + 1, z, 2.6, 2.4, 2.6, .16, -.7, C(GOLD)); burst(DUST, 30, x, y + .6, z, 3, 1.2, 2.4, .9, -.1, C(0x57504a)); burst(CHIP, 24, x, y + 1.4, z, 2.4, 2.6, 1.2, .16, 9, C(HOLZ)); return true;
      default: return A.start(f);
    }
  };
  let wuchs = [];
  const wurzel = (q, dt) => { q.t += dt; const k = Math.min(1, q.t * 6) * Math.min(1, (2.2 - q.t) * 1.6); if (k <= 0) return; ring(9, q.x, q.z, q.r * .62, (x, z, a, i) => { const h = (.8 + .55 * Math.abs(sin(i * 2.3 + q.s))) * k, g = gy(x, z); E.zack.along(x, g + h * .4, z, cos(a + i) * -.45, 1, sin(a + i) * -.45, h * 1.3, .2, C(i % 2 ? HOLZ : 0x54402c)); }); R.ground(q.x, q.z, 0, q.r, C(0x0d0a08), .55 * k, .1 * k, 24); };
  const feuer = q => { // brennender Boden
    const f = Math.min(1, (G.NACHT.FEUER.T - q.t) * 5) * Math.min(1, q.t * 1.5), s = q.x * 3.1 + q.z; R.ground(q.x, q.z, 0, q.r, C(0x150804), .85 * f, .5 * f, 26, s, TAU, .045); R.ground(q.x, q.z, q.r * .2, q.r, C(GLUT), .15 * f, .4 * f, 30, s, TAU, .05); R.ground(q.x, q.z, q.r - .07, q.r, C(0xffa04a), .8 * f, .6 * f, 34, 0, TAU, .06);
    for (let i = 0; i < 16; i++) { const k = X.calm ? .4 : (X.T * 1.5 + i * .37 + s) % 1, a = i * 2.4 + s, d = q.r * .9 * Math.sqrt((i + .5) / 16), x = q.x + cos(a) * d, z = q.z + sin(a) * d; E.glow.put(x, gy(x, z) + .1 + k * .85, z, .3 * (1 - k) + .06, .55 * (1 - k) + .1, 1, 0, 0, C(k < .4 ? 0xffb45a : GLUT), (1 - k) * .75 * f); } if (!X.calm && Math.random() < .3) part(DUST, q.x + rnd(-1, 1), gy(q.x, q.z) + .8, q.z + rnd(-1, 1), 0, .8, 0, 1.4, .5, -.1, C(RUSS));
  };
  const kreis = (m, k, c) => { R.ground(m.x, m.z, 0, m.r, C(0x0d0a08), .3, .5, 40); R.ground(m.x, m.z, m.r * k * .97, m.r * k, c, 0, .6, 48, 0, TAU, .08); R.ground(m.x, m.z, m.r - .1, m.r, c, .95, .75, 56, 0, TAU, .085); };
  const faden = (a, b, c, s) => { let l = null; for (let i = 0; i <= 14; i++) { const q = i / 14, x = a.x + (b.x - a.x) * q, z = a.z + (b.z - a.z) * q, w = sin(i * 2.1 + X.T * 7) * s, p = [x + w, gy(x, z) + .5 + sin(q * PI) * .5, z - w]; if (l) R.line(...l, ...p, .06, .06, c, .55, .55); l = p; } };
  const rufe = (e, k) => {
    const c = C(EID[e.eid]), M = e.marken || []; let vor = e; if (!X.calm) for (let i = 0; i < 2; i++) { const a = Math.random() * TAU, d = rnd(.8, 2); part(DUST, e.x + cos(a) * d, gy(e.x, e.z) + rnd(.2, 2), e.z + sin(a) * d, -sin(a) * 1.6, .8, cos(a) * 1.6, 1.2, rnd(.3, .6), -.06, C(RUSS)); }
    for (let m of M) {
      if (m.u) { if (!m.u.alive) continue; m = { r: m.r, x: m.u.x, z: m.u.z }; } // Zeichen haften am Trupp
      if (m.lang) { const n = 14; for (let i = 0; i < n; i++) { const a = i / n * m.lang, b = (i + 1) / n * m.lang, p = (l, w) => { const x = m.x + m.a * l + m.b * w, z = m.z + m.b * l - m.a * w; return [x, gy(x, z) + .08, z]; }, an = i / n < k ? .55 : .2; R.quad(...p(a, -m.r), ...p(a, m.r), ...p(b, m.r), ...p(b, -m.r), c, an, an, an, an); for (const w of [-m.r, m.r]) R.line(...p(a, w), ...p(b, w), .07, .07, c, .95, .95); } continue; }
      if (e.eid === 'namenlos' || e.eid === 'toten') { R.ground(m.x, m.z, 0, 1.05, C(0x050404), .9 * k, .6 * k, 26); R.ground(m.x, m.z, 1.05, 1.13, c, .8, .4, 32, 0, TAU, .08); if (!X.calm && Math.random() < .4) part(DUST, m.x, gy(m.x, m.z) + .1, m.z, rnd(-.3, .3), 1.1, rnd(-.3, .3), 1.2, .5, -.1, C(RUSS)); continue; }
      kreis(m, k, c); if (e.eid === 'knut') faden(e, m, c, .16); if (e.eid === 'zwilling') { faden(vor, m, c, .28); vor = m; }
      if (e.eid === 'isolde') ring(9, m.x, m.z, 1.1, (x, z, a) => { const h = .8 * k * k; E.zack.along(x, gy(x, z) + h * .4, z, -cos(a) * .3, 1, -sin(a) * .3, h, .18, C(0xbfe0f2)); });
    }
  };
  const werden = (e, dt) => { // Verwandlung und Ende: Schatten kreist ein, am Ende steigt Licht aus ihm
    const ende = e.ende > 0, D = ende ? G.NACHT.ENDE : G.NACHT.WERDEN, k = 1 - e.entsteht / D, y = gy(e.x, e.z), c = C(ende ? GOLD : EID.kunibert); R.ground(e.x, e.z, 0, 4.4, C(0x050404), .8 * (ende ? 1 - k : k), 0, 40); R.ground(e.x, e.z, 2.1, 2.2, c, .8, .5, 48, 0, TAU, .08);
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + (X.calm ? 0 : X.T * (ende ? .5 : 2.2)), h = (i * .618 + (X.calm ? 0 : X.T * .4)) % 1, r = ende ? .6 + h * .5 : 3.4 * (1 - k) + .7; E.glow.put(e.x + cos(a) * r, y + .2 + h * (ende ? 4.4 * k + .6 : 2.6), e.z + sin(a) * r, .1, ende ? .7 : .22, 1, 0, 0, c, sin(h * PI) * .8); }
    if (!X.calm && !ende) for (let i = 0; i < 3; i++) { const a = Math.random() * TAU, r = rnd(2, 4.5); part(DUST, e.x + cos(a) * r, y + rnd(.2, 2.6), e.z + sin(a) * r, -cos(a) * r - sin(a) * 2, .3, -sin(a) * r + cos(a) * 2, .9, rnd(.4, .8), -.04, C(RUSS)); }
  };
  const draw = (S, dt = 1 / 60) => {
    A.draw(S); for (const q of S.brand || []) feuer(q); if (wuchs.length) { for (const q of wuchs) wurzel(q, dt); wuchs = wuchs.filter(q => q.t < 2.2); } if (S.nacht !== 1) return;
    for (const e of S.enemies) { if (!e.alive) continue; if (e.nacht && e.entsteht > 0) werden(e, dt); if (e.wach > 0) R.ground(e.x, e.z, .8, .9, C(EID.walburga), .7, .4, 28, 0, TAU, .08); }
  };
  return { start, draw, RUFT: { ...A.RUFT, schemen: rufe, eberhart: rufe } };
};
}
