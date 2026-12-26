// Berge und Hügel der Zufallskarten. Reine Rechnung ohne Grafik, läuft auch in Node, im Worker und auf dem Server. Geladen vor terrain-koop.js
// G.BERGE(a) → { HILLS, MOUNDS, hill(H, x, z) }. HILLS: { x, z (Mitte), h (Höhe), … }, MOUNDS: Mitten der Hügel nahe einer Seitengrenze { x, z }
// hill(H, x, z): Beitrag eines Hügels an einer Stelle, 0 außerhalb. a = { N, rng, rr(von, bis), at(t, p, seite), lineD(linie, x, z), smooth }
{
const Math = G.MATH; // gleiche Ergebnisse auf jedem Rechner, siehe math.js
G.BERGE = ({ rng, rr, at, lineD, smooth }) => {
  const PI = Math.PI, HILLS = [], MOUNDS = [];
  // drei je Seite, reihum über den ganzen Ring verteilt, also auch auf den Grenzen. Eine Flanke steil, die andere begehbar
  for (let k = 0; k < 18; k++) { const t = k / 3 + rr(-.13, .13), big = k % 3 === (k / 3 | 0) % 2 ? 1 : 0, p = rr(9.5, 17), [x, z] = at(t, p), dir = rr(0, PI), len = big ? rr(2, 5) : rr(.5, 3), turn = rr(-.8, .8), pts = [[x, z]];
    for (const s of [1, -1]) { const a = dir + turn * s + (s < 0 ? PI : 0), q = [x + Math.cos(a) * len / 2, z + Math.sin(a) * len / 2]; s > 0 ? pts.push(q) : pts.unshift(q); }
    HILLS.push({ x, z, pts, h: big ? rr(1.75, 2.4) : rr(1, 1.9), flat: big ? rr(1.1, 1.7) : rr(.8, 1.3), cliff: rr(0, 6.28), steep: rr(1.1, 1.7), soft: rr(2.6, 4) }); if (Math.abs(t - Math.round(t)) > .3) MOUNDS.push({ x, z }); }
  const hill = (H, x, z) => { if (Math.abs(x - H.x) > 9 || Math.abs(z - H.z) > 9) return 0; const d = lineD(H.pts, x, z) - H.flat; if (d <= 0) return H.h; const a = .5 + .5 * Math.cos(Math.atan2(z - H.z, x - H.x) - H.cliff), w = H.soft + (H.steep - H.soft) * smooth(.45, .8, a); return H.h * (1 - smooth(0, w, d)); };
  return { HILLS, MOUNDS, hill };
};
}
