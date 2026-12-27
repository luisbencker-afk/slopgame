// Wege der Gegner auf den Zufallskarten. Reine Rechnung ohne Grafik, läuft auch in Node, im Worker und auf dem Server. Geladen vor terrain-koop.js
// G.WEGSUCHE(a) → { ROUTES, ROUTE_SIDE }: Punktlisten vom Wald (Tiefe −12) bis zum Tor und die Seite, zu der jeder Weg gehört.
// Reihenfolge ist Vertrag: zuerst je Seite zwei eigene Wege (der gerade Index 2·i bekommt eine Brücke), dann je Grenze einer für jede der beiden Seiten.
// a = { N, BORDERS, rng, rr, at(t, p, seite), W2(seite, [tiefe, quer]), clamp, noise, prog, reach, ringAt(t) (Tiefe des Bachs), nass(x, z) (< .72 = Wasser), hoehe(x, z) (Hügel ohne Kleinkram),
//       smooth, bremse (Wasser zählt so viel wie trockener Weg), ziel (gewünschte Länge der beiden eigenen Wege im Mittel), genau (ab dieser Abweichung wird nicht weiter gesucht) }
// Suche: Jede Seite hat ein Netz aus Tiefe (Reihen vom Wald zum Tor) und seitlichem Versatz (Spalten). Der billigste Lauf geht Reihe für Reihe nach innen, darum gibt es keine Schleifen.
// Teuer sind Höhe, Hang, Wasser und Kartenrand, dazu ein Rauschen, das auch auf flachem Land Bögen macht. Richtungswechsel kosten ebenfalls, das hält die Wege ruhig.
{
const Math = G.MATH; // gleiche Ergebnisse auf jedem Rechner, siehe math.js
const VORN = -2, REIHEN = 25, HALB = 21, SPALTEN = HALB * 2 + 1, SEIT = 3, ZUEGE = SEIT * 2 + 1, STEIL = .6, RAND = 1.1; // Reihen von Tiefe −2 bis 22, Schritt 1 Feld
const HERZ = [1, 1.35, 2.1, 3.0]; // Bogen je Reihe: so lang ist ein Schritt mit 0 bis 3 Feldern Versatz ungefähr
G.WEGSUCHE = ({ N, BORDERS, rng, rr, at, W2, clamp, noise, prog, reach, ringAt, nass, hoehe, smooth, bremse, ziel, genau }) => {
  const ROUTES = [], ROUTE_SIDE = [], radius = q => 35.46 - VORN - q, breit = q => radius(q) * Math.PI / 6;
  const ort = (i, q, s) => at(i, VORN + q, s);
  // Grundkosten je Netzpunkt einer Seite
  const netz = i => {
    const F = new Float32Array(REIHEN * SPALTEN), H = new Float32Array(REIHEN * SPALTEN), X = new Float32Array(REIHEN * SPALTEN), Z = new Float32Array(REIHEN * SPALTEN), BACH = new Float32Array(REIHEN * SPALTEN), LOT = new Float32Array(REIHEN * SPALTEN);
    for (let q = 0; q < REIHEN; q++) for (let j = 0; j < SPALTEN; j++) { const k = q * SPALTEN + j, [x, z] = ort(i, q, j - HALB); X[k] = x; Z[k] = z; if (Math.abs(j - HALB) > breit(q) + 2) { F[k] = 40; continue; } H[k] = hoehe(x, z) * smooth(-5, 3, VORN + q); }
    for (let q = 0; q < REIHEN; q++) for (let j = 0; j < SPALTEN; j++) {
      const k = q * SPALTEN + j; if (F[k]) continue; const x = X[k], z = Z[k], l = j ? k - 1 : k, r = j < SPALTEN - 1 ? k + 1 : k, u = q ? k - SPALTEN : k, d = q < REIHEN - 1 ? k + SPALTEN : k;
      const h = (H[k] * 2 + H[l] + H[r] + H[u] + H[d]) / 6, hang = Math.hypot(H[r] - H[l], H[d] - H[u]) / 2, w = nass(x, z), p = prog(x, z);
      let f = 1 + h * 2 + hang * 3 + Math.max(0, hang - STEIL) * 14; if (p < 21) f += w < .72 ? 8 : Math.max(0, 1 - (w - .72) / 1.3) * 1.6;
      if (N < 6) f += Math.max(0, 3 - reach(x, z)) * 5; F[k] = f + Math.max(0, Math.abs(j - HALB) - breit(q) * .92) * 1.2; }
    // am Bachring: LOT ist der Versatz, mit dem man ihn senkrecht quert, BACH wie nah er ist
    for (let q = 2; q < 18; q++) for (let j = 0; j < SPALTEN; j++) { const c = 3 / Math.PI / radius(q), t = i + (j - HALB) * c, d = Math.abs(ringAt(t) - VORN - q); if (d < 1.8) { BACH[q * SPALTEN + j] = 1 - d / 1.8; LOT[q * SPALTEN + j] = clamp((ringAt(t - c) - ringAt(t + c)) / 2, -1.5, 1.5); } }
    return { F, H, X, Z, BACH, LOT };
  };
  // billigster Lauf vom Waldrand nahe Spalte s0 zum Tor. fern: Wege, von denen er bis zur Reihe treff Abstand hält; danach ist es auf ihnen billiger
  const D = new Float64Array(REIHEN * SPALTEN * ZUEGE), VON = new Int8Array(REIHEN * SPALTEN * ZUEGE), K = new Float32Array(REIHEN * SPALTEN);
  const lauf = (i, { F, X, Z, BACH, LOT }, s0, fern, treff) => {
    const ox = rr(0, 300), oz = rr(0, 300), art = rr(.13, .22), kraft = rr(1.2, 2.6);
    for (let q = 0; q < REIHEN; q++) for (let j = 0; j < SPALTEN; j++) { const k = q * SPALTEN + j; let f = F[k]; if (f < 30) { f += noise(X[k] * art + ox, Z[k] * art + oz) * kraft;
      let d = 99; for (const L of fern) d = Math.min(d, Math.abs(j - HALB - L[q])); f += q < treff ? Math.max(0, 1 - d / 6) * 3.5 : -Math.max(0, 1 - d / 2) * .6; } K[k] = Math.max(.3, f); }
    D.fill(1e9); for (let j = 0; j < SPALTEN; j++) for (let s = 0; s < ZUEGE; s++) D[j * ZUEGE + s] = Math.pow(j - HALB - s0, 2) * .5 + Math.pow(s - SEIT, 2) * 2;
    for (let q = 1; q < REIHEN; q++) for (let j = 0; j < SPALTEN; j++) { const k = q * SPALTEN + j; if (K[k] > 30) continue; // s: Versatz, mit dem der Lauf hier ankommt
      for (let s = 0; s < ZUEGE; s++) { const v = j - s + SEIT; if (v < 0 || v >= SPALTEN) continue; const e = (k - j - SPALTEN + v), w = (K[e] + K[k]) / 2 * HERZ[Math.abs(s - SEIT)] + (q > REIHEN - 6 ? (s - SEIT) * (s - SEIT) * 1.1 : 0) + BACH[k] * 4 * Math.pow(s - SEIT - LOT[k], 2); let b = 1e9, a = 0;
        for (let t = 0; t < ZUEGE; t++) { const c = D[e * ZUEGE + t] + (s - t) * (s - t) * .8; if (c < b) { b = c; a = t; } } D[k * ZUEGE + s] = b + w; VON[k * ZUEGE + s] = a; } }
    let j = HALB, s = SEIT, b = 1e9; for (let t = 0; t < ZUEGE; t++) { const c = D[((REIHEN - 1) * SPALTEN + j) * ZUEGE + t] + Math.pow(t - SEIT, 2) * 1.5; if (c < b) { b = c; s = t; } }
    let L = Array(REIHEN); for (let q = REIHEN - 1; q >= 0; q--) { L[q] = j - HALB; const a = VON[(q * SPALTEN + j) * ZUEGE + s]; j -= s - SEIT; s = a; }
    for (let n = 0; n < 3; n++) L = L.map((v, q) => q && q < REIHEN - 1 ? (L[q - 1] + v * 2 + L[q + 1]) / 4 : v); return L;
  };
  // Länge, wie die Gegner sie auf den Feldern laufen: Wasser und Anstiege zählen mehr
  const lang = (i, L) => { let sum = 0, [x, z] = ort(i, 2, L[2]), h = hoehe(x, z); for (let q = 2.5; q <= REIHEN - 1; q += .5) { const a = q | 0, f = q - a, [u, v] = ort(i, q, f ? L[a] * (1 - f) + L[a + 1] * f : L[a]), g = hoehe(u, v); sum += (Math.abs(u - x) + Math.abs(v - z)) * (nass(u, v) < .72 ? bremse : 1) + Math.max(0, g - h) * 1.1; x = u; z = v; h = g; } return sum + 3.9; };
  // wie viel von einem Lauf über hohe Berge führt, 0 = nichts; solche Läufe gewinnen nur, wenn es nichts Besseres gibt
  const oben = ({ H }, L) => { let n = 0; for (let q = 4; q < REIHEN; q++) n += Math.max(0, H[q * SPALTEN + HALB + Math.round(L[q])] - 1.1); return n * .03; };
  // zu wenig getrennt: Auf mindestens 45 % der Strecke zwischen Tiefe 2 und 16 sollen die beiden eigenen Wege 5 Felder Abstand haben, sonst wird der Kampf eintönig
  const eng = (A, B) => { let n = 0; for (let q = 4; q <= 18; q++) if (Math.abs(A[q] - B[q]) >= 5) n++; return Math.max(0, .47 - n / 15) * .8; };
  // jede Querung über die eine nötige hinaus zählt gegen einen Lauf
  const nasse = (i, L) => { let n = 0, vor = false; for (let q = 2; q <= 20; q += .5) { const a = q | 0, w = nass(...ort(i, q, q > a ? (L[a] + L[a + 1]) / 2 : L[a])) < .72; if (w && !vor) n++; vor = w; } return Math.max(0, n - 1) * .03; };
  const punkte = (i, L, wald) => [...wald, ...L.filter((_, q) => q % 2 === 0 && q < REIHEN - 1).map((s, n) => ort(i, n * 2, s)), ort(i, 23.9, L[REIHEN - 3] * .3), W2(i, [23.8, 6.5])];
  const wald = (i, L) => { const t = s => i + s / radius(0) * 3 / Math.PI, u = clamp(L[1] - L[0], -.9, .9); return [at(t(L[0] - u * 4) + rr(-.05, .05), -12), at(t(L[0] - u * 2.6), -6.5)]; };

  const netze = Array.from({ length: N }, (_, i) => netz(i)), rand = netze.map(() => []), WEGE = []; let roh = 0;
  // an jeder Grenze ein gemeinsamer Anfang im Wald, der sich auf beide Seiten teilt
  for (const b of BORDERS) { let best = null;
    for (let n = 0; n < 4 && (!best || best.wert > genau * 2); n++) { const t0 = rr(-.08, .08), l = [[b, .5], [(b + 1) % 6, -.5]].map(([i, s]) => { const s0 = (s + t0) * Math.PI / 3 * radius(0), L = lauf(i, netze[i], s0, [], 0); return { i, s0, L, x: lang(i, L) }; });
      const wert = l.reduce((m, { i, L, x }) => Math.max(m, Math.abs(x / (ziel * RAND) - 1) + oben(netze[i], L) + nasse(i, L)), 0); if (!best || wert < best.wert) best = { l, t0, wert }; }
    const { l, t0 } = best; for (const { i, s0, L, x } of l) { rand[i].push({ L, x }); WEGE.push([i, punkte(i, L, [at(b + .5 + t0, -12), at(b + .5 + t0 + (L[0] - (L[1] - L[0]) * 1.5 - s0) * .5 / radius(0) * 3 / Math.PI, -6.5)])]); } }
  // eigene Wege: ihre Länge gleicht aus, was die Grenzwege einer Seite zu lang oder zu kurz sind, so haben es alle Seiten gleich weit
  for (let i = 0; i < N; i++) { const g = netze[i], R = rand[i], F = R.map(r => r.L), mitte = ziel * (N > 1 ? 1.03 : 1), soll = clamp(((2 + R.length) * mitte - R.reduce((s, r) => s + r.x, 0)) / 2, ziel * .9, ziel * 1.12); let best = null;
    for (let n = 0; n < 12 && (!best || best.wert > (N > 1 ? .015 : genau)); n++) { const a = rr(-14, 14); let b = rr(-14, 14); if (Math.abs(a - b) < 7) b = a > 0 ? a - rr(7, 13) : a + rr(7, 13);
      const treff = rr(8, 21), A = lauf(i, g, a, F, 9), B = lauf(i, g, b, [A, ...F], treff), ab = Math.abs((lang(i, A) + lang(i, B)) / 2 / soll - 1), e = eng(A, B), wert = ab + oben(g, A) + oben(g, B) + e + nasse(i, A) + nasse(i, B); if (!best || wert < best.wert) best = { A, B, ab: e > .08 ? 1 : ab, wert }; }
    roh = Math.max(roh, best.ab); for (const L of [best.A, best.B]) { ROUTES.push(punkte(i, L, wald(i, L))); ROUTE_SIDE.push(i); } }
  for (const [i, L] of WEGE) { ROUTES.push(L); ROUTE_SIDE.push(i); }
  // ROH: größte Abweichung von der gewünschten Länge, 1 = beide Wege fast derselbe
  return { ROUTES, ROUTE_SIDE, ROH: roh };
};
}
