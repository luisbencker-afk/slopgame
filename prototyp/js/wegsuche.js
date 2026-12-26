// Wege der Gegner auf den Zufallskarten. Reine Rechnung ohne Grafik, läuft auch in Node, im Worker und auf dem Server. Geladen vor terrain-koop.js
// G.WEGSUCHE(a) → { ROUTES, ROUTE_SIDE }: Punktlisten vom Wald (Tiefe −12) bis zum Tor und die Seite, zu der jeder Weg gehört.
// Reihenfolge ist Vertrag: zuerst je Seite zwei eigene Wege (der gerade Index 2·i bekommt eine Brücke), dann je Grenze einer für jede der beiden Seiten.
// a = { N, BORDERS, rng, rr, at(t, p, seite), W2(seite, [tiefe, quer]), clamp, prog, reach, ringAt(t) (Tiefe des Bachs), nass(x, z) (< .72 = Wasser), hoehe(x, z) (Hügel ohne Kleinkram) }
{
const Math = G.MATH; // gleiche Ergebnisse auf jedem Rechner, siehe math.js
G.WEGSUCHE = ({ N, BORDERS, rng, rr, at, W2, clamp }) => {
  const ROUTES = [], ROUTE_SIDE = [], route = (side, pts) => { ROUTES.push(pts); ROUTE_SIDE.push(side); };
  for (let i = 0; i < N; i++) { const m = rng() < .5 ? 1 : -1; for (const s of [-m, m]) {
    const a = rr(3.5, 9) * s, b = rr(.6, 1.7), q = rr(0, 6), f = rr(.24, .4), pts = []; for (const p of [-12, -6, -2, 1.5, 5, 8.5, 12, 15.5, 18.8]) pts.push(at(i, p, a * Math.pow(clamp(1 - p / 23, 0, 1), .8) + Math.sin(p * f + q) * b * clamp((23 - p) / 8, 0, 1)));
    route(i, [...pts, W2(i, [21.4, 6.5 + rr(-.6, .6)]), W2(i, [23.8, 6.5])]); } }
  for (const b of BORDERS) { const t0 = rr(-.04, .04); for (const [side, s] of [[b, -1], [b + 1, 1]]) { const w = rr(.1, .17), pts = []; for (const [p, k] of [[-12, 0], [-5, 0], [0, .1], [4, .5], [8, 1], [12, 1.3], [16, 1.9]]) pts.push(at(b + .5 + t0 + s * w * k, p, rr(-.7, .7))); route(side % 6, [...pts, at(side - s * .13, 19.6), W2(side % 6, [21.7, 6.5]), W2(side % 6, [23.8, 6.5])]); } }
  return { ROUTES, ROUTE_SIDE };
};
}
