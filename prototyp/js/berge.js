// Berge und Hügel der Zufallskarten. Reine Rechnung ohne Grafik, läuft auch in Node, im Worker und auf dem Server. Geladen vor terrain-koop.js
// G.BERGE(a) → { HILLS, MOUNDS, hill(H, x, z), form }. HILLS: { x, z (Mitte), h (Höhe), R (Reichweite), … }, MOUNDS: Mitten der Hügel nahe einer Seitengrenze { x, z }
// hill(H, x, z): Beitrag eines Hügels an einer Stelle, 0 außerhalb. a = { N, rng, rr(von, bis), at(t, p, seite), lineD(linie, x, z), smooth, nass(x, z)? (Abstand zum Wasser, darf fehlen) }
// Nichts von G lesen, was zu einer Karte gehört: beim Vorbau im Hintergrund ist das globale G noch die laufende Karte
// Jeder Entwurf würfelt eine Grundform, die für alle Seiten gilt (fair im Koop); Lage, Höhe und Umriss würfelt jede Seite für sich.
// Ein Hügel ist eine Kammlinie mit eigener Höhe und Breite je Punkt. Rundum fällt er steil ab (für Gegner gesperrt), nur zur Rampe hin sanft; so bleibt der Gipfel erreichbar.
{
const Math = G.MATH; // gleiche Ergebnisse auf jedem Rechner, siehe math.js
const FORMEN = [['berg', .2], ['zug', .24], ['zwei', .24], ['kuppen', .1], ['ebene', .22]]; // Name, Anteil der Entwürfe; allein fallen Höhenzug und Doppelberg öfter durch die Prüfung
G.BERGE = ({ N, rng, rr, at, smooth, nass }) => {
  const PI = Math.PI, HILLS = [], MOUNDS = [];
  let form = 'berg'; { let w = rng(); for (const [name, k] of FORMEN) { form = name; if ((w -= k) < 0) break; } }

  // pts: Kammlinie [x, z, Höhe, halbe Breite des Rückens]; steil und sanft: Länge der Hänge; rampe: Richtung des sanften Hangs; eng: 0 = breite Rampe, 1 = schmale; rand: Unruhe des Umrisses
  const add = (pts, { steil, sanft, rampe, eng = 0, rand = .3 }) => {
    let x = 0, z = 0, R = 0, h = 0; for (const p of pts) { x += p[0] / pts.length; z += p[1] / pts.length; h = Math.max(h, p[2]); }
    for (const p of pts) R = Math.max(R, Math.sqrt((p[0] - x) * (p[0] - x) + (p[1] - z) * (p[1] - z)) + p[3] + sanft + rand * 1.5);
    const SEG = []; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dz = b[1] - a[1]; SEG.push({ x: a[0], z: a[1], dx, dz, k: 1 / (dx * dx + dz * dz || 1), h: a[2], dh: b[2] - a[2], f: a[3], df: b[3] - a[3] }); }
    const u = rr(0, 6.28), v = rr(0, 6.28);
    HILLS.push({ x, z, h, R, R2: R * R, pts, SEG, steil, sanft, a0: .3 - .18 * eng, a1: .55 - .2 * eng, rx: Math.cos(rampe), rz: Math.sin(rampe), c2: Math.cos(u) * rand, s2: Math.sin(u) * rand, c3: Math.cos(v) * rand * .5, s3: Math.sin(v) * rand * .5 });
  };
  // Richtung zur Burg an einer Stelle, dazu eine Streuung
  const heim = (t, off) => { const a = at(t, 14), b = at(t, 10); return Math.atan2(a[1] - b[1], a[0] - b[0]) + off; };
  // Von vier Stellen die erste, die weit genug vom Wasser liegt, sonst die trockenste: der Bach schneidet sonst Schluchten in den Berg. Ohne nass gilt die erste
  const trocken = (t0, t1, p0, p1, weit) => { let best = null, gut = -99; for (let k = 0; k < 4; k++) { const t = rr(t0, t1), [x, z] = at(t, rr(p0, p1)), d = nass ? Math.min(nass(x, z), weit + .7) : 0; if (d > gut) { gut = d; best = { t, x, z }; } } return best; };
  // Berg: breite Schulter, darauf versetzt der Gipfel
  const berg = (o, h, breit) => {
    const r = heim(o.t, rr(-1, 1)), a = rr(0, PI), l = rr(.5, 1.3) * breit, c = Math.cos(a) * l, s = Math.sin(a) * l, g = rr(.7, 1) * h, sx = o.x + Math.cos(r) * 1.5, sz = o.z + Math.sin(r) * 1.5;
    add([[o.x - c, o.z - s, g, rr(.6, .9) * breit], [o.x, o.z, h, rr(.9, 1.2) * breit], [o.x + c * .8, o.z + s * .8, h * rr(.6, .85), rr(.5, .8) * breit]], { steil: rr(2, 2.6), sanft: h * 1.3, rampe: r, eng: 1, rand: .3 * breit });
    const b = a + rr(.9, 2.2), m = rr(1.4, 2.2) * breit, u = Math.cos(b) * m, v = Math.sin(b) * m, k = rr(1.15, 1.5);
    add([[sx - u, sz - v, k, rr(1.7, 2.2) * breit], [sx + u, sz + v, k * rr(.8, 1), rr(1.6, 2.1) * breit]], { steil: rr(1.1, 1.5), sanft: rr(2.4, 3.2), rampe: r + rr(-.6, .6), rand: .4 });
  };
  const kuppe = (o, h, breit) => { const a = rr(0, PI), l = rr(.4, 1.6), c = Math.cos(a) * l, s = Math.sin(a) * l; add([[o.x - c, o.z - s, h * rr(.75, 1), breit * rr(.7, 1)], [o.x + c, o.z + s, h, breit]], { steil: rr(1.1, 1.7), sanft: rr(2.6, 3.8), rampe: rr(0, 6.28), rand: .3 }); };

  for (let i = 0; i < 6; i++) {
    const s = rng() < .5 ? -1 : 1; // auf welcher Hälfte die Nebensache liegt
    if (form === 'berg') { const o = trocken(i - .13, i + .13, 10.5, 13.5, 4.5); berg(o, rr(3.4, 4), rr(1.15, 1.45)); for (const q of [s, -s]) kuppe(trocken(i + q * .4 - .06, i + q * .4 + .06, 9, 17, 2.5), rr(1, 1.6), rr(.8, 1.2)); }
    else if (form === 'zug') { // Höhenzug: vier Punkte, einer der beiden inneren ist der Sattel
      const o = trocken(i - .08, i + .08, 10.5, 13.5, 4), r = heim(o.t, 0), a = r + PI / 2 + rr(-.75, .75), L = rr(8, 10.5), h = rr(2.7, 3.5), c = Math.cos(a), q = Math.sin(a), bug = rr(-1.3, 1.3), P = (k, y, f) => { const n = bug * (1 - k * k * 4); return [o.x + c * L * k - q * n, o.z + q * L * k + c * n, y, f]; };
      add([P(-.5 * s, h * rr(.55, .75), rr(.6, .9)), P(-.27 * s, h, rr(.9, 1.25)), P(-.02 * s, h * rr(.7, .85), rr(.7, 1)), P(.17 * s, rr(.75, 1), rr(.7, .9)), P(.36 * s, h * rr(.75, .95), rr(.8, 1.15)), P(.5 * s, h * rr(.4, .6), rr(.6, .9))], { steil: rr(1.9, 2.4), sanft: rr(3.4, 4.2), rampe: r + rr(-.5, .5), rand: .25 });
      kuppe(trocken(i + s * .4 - .06, i + s * .4 + .06, 9, 16, 2.5), rr(1.1, 1.6), rr(1.3, 1.7)); }
    else if (form === 'zwei') { const p = rr(-1.6, 1.6); for (const k of [-1, 1]) berg(trocken(i + k * .25 - .03, i + k * .25 + .03, 11.6 + k * p - .7, 11.6 + k * p + .7, 4), k === s ? rr(3, 3.7) : rr(2.5, 3.1), rr(.9, 1.1)); }
    else if (form === 'kuppen') for (let k = 0; k < 4; k++) kuppe(trocken(i - .5 + k * .25, i - .5 + (k + 1) * .25, k % 2 ? 9 : 12, k % 2 ? 13 : 17, 2.5), rr(1, 2.2), rr(.8, 1.3));
    else { // Randberge stehen auf den Grenzen; am Ende des Spielfelds etwas weiter draußen, sonst bliebe dahinter ein abgeschnittener Streifen
      const t = i + .5 + (N === 6 ? 0 : i === N - 1 ? .07 : i === 5 ? -.07 : 0); berg(trocken(t - .03, t + .03, 9.5, 14, 4.5), rr(3, 4), rr(1, 1.3)); for (const q of [s, -s]) kuppe(trocken(i + q * .16 - .08, i + q * .16 + .08, q === s ? 9 : 14, q === s ? 12.5 : 17, 2.5), rr(.95, 1.3), rr(1.1, 1.6)); }
  }
  for (const { x, z } of HILLS) for (let b = 0; b < 6; b++) { const [u, v] = at(b + .5, 12); if ((u - x) * (u - x) + (v - z) * (v - z) < 30) MOUNDS.push({ x, z }); }

  const hill = (H, x, z) => {
    const ex = x - H.x, ez = z - H.z; if (ex * ex + ez * ez > H.R2) return 0; let best = 0;
    for (const S of H.SEG) {
      const qx = x - S.x, qz = z - S.z; let t = (qx * S.dx + qz * S.dz) * S.k; t = t < 0 ? 0 : t > 1 ? 1 : t; const h = S.h + S.dh * t; if (h <= best) continue;
      const px = qx - S.dx * t, pz = qz - S.dz * t, l = Math.sqrt(px * px + pz * pz), f = S.f + S.df * t; if (l < .2) { best = h; continue; }
      const u = px / l, v = pz / l, c = u * u - v * v, s = 2 * u * v, d = l - f - H.c2 * c - H.s2 * s - H.c3 * (u * c - v * s) - H.s3 * (v * c + u * s); if (d <= 0) { best = h; continue; } // Umriss: zwei- und dreizählige Welle rund um den Kamm
      const w = H.sanft + (H.steil - H.sanft) * smooth(H.a0, H.a1, .5 - .5 * (u * H.rx + v * H.rz)), k = d / w; if (k >= 1) continue;
      const y = h * (1 - (k + k * k * (3 - 2 * k)) / 2); if (y > best) best = y;
    }
    return best;
  };
  return { HILLS, MOUNDS, hill, form };
};
}
