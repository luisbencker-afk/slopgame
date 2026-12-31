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
G.WEGSUCHE = ({ N, BORDERS, rng, rr, at, W2, clamp, noise, prog, reach, ringAt, nass, hoehe, smooth, bremse, ziel, genau, tore }) => {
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
  const lauf = (i, { F, X, Z, BACH, LOT }, s0, fern, treff, hin = 0) => { // hin: Spalte, in der er an der Mauer ankommt
    const ox = rr(0, 300), oz = rr(0, 300), art = rr(.13, .22), kraft = rr(1.2, 2.6);
    for (let q = 0; q < REIHEN; q++) for (let j = 0; j < SPALTEN; j++) { const k = q * SPALTEN + j; let f = F[k]; if (f < 30) { f += noise(X[k] * art + ox, Z[k] * art + oz) * kraft;
      let d = 99; for (const L of fern) d = Math.min(d, Math.abs(j - HALB - L[q])); f += q < treff ? Math.max(0, 1 - d / 6) * 3.5 : -Math.max(0, 1 - d / 2) * .6; } K[k] = Math.max(.3, f); }
    D.fill(1e9); for (let j = 0; j < SPALTEN; j++) for (let s = 0; s < ZUEGE; s++) D[j * ZUEGE + s] = Math.pow(j - HALB - s0, 2) * .5 + Math.pow(s - SEIT, 2) * 2;
    for (let q = 1; q < REIHEN; q++) for (let j = 0; j < SPALTEN; j++) { const k = q * SPALTEN + j; if (K[k] > 30) continue; // s: Versatz, mit dem der Lauf hier ankommt
      for (let s = 0; s < ZUEGE; s++) { const v = j - s + SEIT; if (v < 0 || v >= SPALTEN) continue; const e = (k - j - SPALTEN + v), w = (K[e] + K[k]) / 2 * HERZ[Math.abs(s - SEIT)] + (q > REIHEN - 6 ? (s - SEIT) * (s - SEIT) * 1.1 : 0) + BACH[k] * 4 * Math.pow(s - SEIT - LOT[k], 2); let b = 1e9, a = 0;
        for (let t = 0; t < ZUEGE; t++) { const c = D[e * ZUEGE + t] + (s - t) * (s - t) * .8; if (c < b) { b = c; a = t; } } D[k * ZUEGE + s] = b + w; VON[k * ZUEGE + s] = a; } }
    let j = HALB + hin, s = SEIT, b = 1e9; for (let t = 0; t < ZUEGE; t++) { const c = D[((REIHEN - 1) * SPALTEN + j) * ZUEGE + t] + Math.pow(t - SEIT, 2) * 1.5; if (c < b) { b = c; s = t; } }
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
  if (tore) { // Belagerung: drei etwa gleich lange Wege zu drei Toren (0 Bergpfad, 1 Straße, 2 Moor), dazu die Querwege 3 (zwischen 0 und 1) und 4 (zwischen 1 und 2). tore: seitliche Lage der Tore
    const g = netze[0], START = [-11.5, 0, 11.5], wahl = tore.map((t, k) => { const andere = [0, 1, 2].filter(n => n !== k).map(n => Array.from({ length: REIHEN }, (_, q) => START[n] + (tore[n] - START[n]) * Math.pow(q / (REIHEN - 1), 1.6))); return Array.from({ length: 7 }, () => { const L = lauf(0, g, START[k] + rr(-2, 2), andere, 18, Math.round(t)); return { L, x: lang(0, L), w: oben(g, L) + nasse(0, L) }; }); });
    let best = null; for (const a of wahl[0]) for (const b of wahl[1]) for (const c of wahl[2]) { const lo = Math.min(a.x, b.x, c.x), hi = Math.max(a.x, b.x, c.x); let nah = 0; for (let q = 3; q < 18; q++) nah += (b.L[q] - a.L[q] < 5) + (c.L[q] - b.L[q] < 5); const wert = hi / lo - 1 + nah * .02 + (a.w + b.w + c.w) * .3 + Math.abs((lo + hi) / 2 / ziel - 1) * .3; if (!best || wert < best.wert) best = { l: [a.L, b.L, c.L], wert, roh: hi / lo - 1 + nah * .01 }; }
    best.l.forEach((L, k) => { const [, z0] = [0, tore[k]]; ROUTES.push([...wald(0, L), ...L.filter((_, q) => q % 2 === 0 && q < REIHEN - 1).map((s, n) => ort(0, n * 2, s)), ort(0, 23.9, z0 + (L[REIHEN - 3] - z0) * .3), W2(0, [23.8, 6.5 - z0])]); ROUTE_SIDE.push(0); });
    for (const [a, b] of [[0, 1], [1, 2]]) { let gut = null; const A = best.l[a], B = best.l[b]; // Querweg: wo das Land dazwischen am leichtesten ist
      for (let q = 9; q <= 14; q++) for (const v of [-1, 0, 1]) { const u = q + v; let sum = Math.abs(q - 11.5) * 2; for (let n = 0; n <= 10; n++) { const f = n / 10, r = Math.round(q + (u - q) * f), j = clamp(Math.round(A[q] + (B[u] - A[q]) * f) + HALB, 0, SPALTEN - 1); sum += Math.min(30, g.F[r * SPALTEN + j]) * (B[u] - A[q]) / 10; } if (!gut || sum < gut.sum) gut = { q, u, sum }; }
      const { q, u } = gut, bug = rr(-.7, .7); ROUTES.push([0, .2, .5, .8, 1].map(f => ort(0, q + (u - q) * f + Math.sin(f * Math.PI) * bug, A[q] + (B[u] - A[q]) * f))); ROUTE_SIDE.push(0); }
    return { ROUTES, ROUTE_SIDE, ROH: best.roh };
  }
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

// ---------- Die Weglinie: EINE Mitte je Weg, für alles ----------
// Auf ihr liegt der gemalte Weg (models-world.js), auf ihr laufen die Gegner (sim.js) und die Pfeile (wegpfeile.js). Niemand rechnet sich eine eigene.
// G.weglinie(k) → { k, side, p: [[x, z], …] im Abstand SCHRITT, len, at(s) → { x, z, dx, dz } (Richtung zum Tor), naechste(x, z, von, bis) → { s, d, q } }: s Weglänge, d Abstand, q seitlicher Versatz mit Vorzeichen
// Sie folgt G.ROUTES, geht um Felsen und Mauern herum, die ihr im Weg stehen, und mittig über Brücken. Beginnt im Wald, endet im Tor. Einmal gerechnet, fest je Karte
G.jeKarte(G => { // jede Karte hat eigene Linien, auch die im Voraus gebaute (js/vorbau.js)
const SCHRITT = .2, FREI = .62, LL = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); // FREI: so viel Platz bleibt zu gesperrten Feldern
// Kurve durch die Wegpunkte; die Tangenten richten sich nach den Abständen, sonst schlingert sie in engen Biegungen
const bogen = p => { const o = []; for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], d = p[i + 2] || c, l = LL(b, c) || 1e-6, l0 = p[i - 1] ? LL(a, b) : l, l1 = p[i + 2] ? LL(c, d) : l; for (let k = 0; k < 8; k++) { const t = k / 8, t2 = t * t, t3 = t2 * t, f = n => { const m0 = (c[n] - a[n]) / (l0 + l) * l, m1 = (d[n] - b[n]) / (l + l1) * l; return (2 * t3 - 3 * t2 + 1) * b[n] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * c[n] + (t3 - t2) * m1; }; o.push([f(0), f(1)]); } } o.push([...p[p.length - 1]]); return o; };
const gleich = (L, st) => { const o = [L[0]]; let rest = st; for (let i = 1; i < L.length; i++) { const d = LL(L[i - 1], L[i]); let t = rest; for (; t <= d; t += st) o.push([L[i - 1][0] + (L[i][0] - L[i - 1][0]) * t / d, L[i - 1][1] + (L[i][1] - L[i - 1][1]) * t / d]); rest = t - d; } const e = L[L.length - 1]; if (LL(o[o.length - 1], e) > st * .3) o.push(e); else o[o.length - 1] = e; return o; };
const spielt = (x, z) => x > 0 && z > 0 && x < G.CFG.W && z < G.CFG.H && G.prog(x, z) > .3 && G.prog(x, z) < 22.6, zu = (x, z) => spielt(x, z) && G.blocked(Math.floor(x), Math.floor(z));
let alle = [], quelle = null, NAH = new Map();
// Gesperrte Felder rund um ein Feld, je Karte einmal gesucht: Diese Frage kommt je Linie viele tausend Mal
const rundum = (c, r) => { const k = c * 1000 + r; let l = NAH.get(k); if (!l) { l = []; for (let a = c - 1; a <= c + 1; a++) for (let b = r - 1; b <= r + 1; b++) if (zu(a + .5, b + .5)) l.push([a, b]); NAH.set(k, l); } return l; };
// Schiebt einen Punkt von gesperrten Feldern weg, bis FREI erreicht ist
const weg = (x, z) => { for (let n = 0; n < 2; n++) for (const [c, r] of rundum(Math.floor(x), Math.floor(z))) { const a = Math.max(c, Math.min(c + 1, x)), b = Math.max(r, Math.min(r + 1, z)), d = Math.hypot(x - a, z - b); if (d <= 1e-6) { const u = x - c - .5, v = z - r - .5; if (Math.abs(u) > Math.abs(v)) x = c + .5 + (u < 0 ? -1 : 1) * (.5 + FREI); else z = r + .5 + (v < 0 ? -1 : 1) * (.5 + FREI); } else if (d < FREI) { x = a + (x - a) / d * FREI; z = b + (z - b) / d * FREI; } } return [x, z]; };
const eng = (x, z) => { const [a, b] = weg(x, z); return zu(x, z) || Math.hypot(a - x, b - z) > .02; };
// Umgehung: kürzester Lauf über freie Felder von A nach B, der nah am alten Weg bleibt
function umgeh(A, B, alt) {
  const W = G.CFG.W, H = G.CFG.H, id = p => Math.floor(p[1]) * W + Math.floor(p[0]), start = id(A), ziel = id(B), D = new Map([[start, 0]]), vor = new Map(), offen = [start], fest = new Set();
  const preis = n => { const x = n % W + .5, z = Math.floor(n / W) + .5; let d = 9, e = 0; for (const p of alt) d = Math.min(d, Math.hypot(p[0] - x, p[1] - z)); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (zu(x + a, z + b)) e = .5; return 1 + .5 * d + e + (G.inWater(x, z) ? 5 : 0); };
  while (offen.length) { let bi = 0; for (let i = 1; i < offen.length; i++) if (D.get(offen[i]) < D.get(offen[bi])) bi = i; const n = offen.splice(bi, 1)[0]; if (n === ziel) break; if (fest.has(n)) continue; fest.add(n); const c = n % W, r = Math.floor(n / W);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const c2 = c + a, r2 = r + b, m = r2 * W + c2; if (c2 < 0 || r2 < 0 || c2 >= W || r2 >= H || fest.has(m) || G.blocked(c2, r2) || a && b && (G.blocked(c2, r) || G.blocked(c, r2))) continue; const d = D.get(n) + preis(m) * (a && b ? 1.4142 : 1); if (d < (D.has(m) ? D.get(m) : 1e9)) { D.set(m, d); vor.set(m, n); offen.push(m); } } }
  if (!D.has(ziel)) return null; const o = []; for (let n = ziel; n !== start; n = vor.get(n)) o.push([n % W + .5, Math.floor(n / W) + .5]); return o.reverse().slice(0, -1);
}
const weich = t => (t = Math.max(0, Math.min(1, t)), t * t * (3 - 2 * t));
// Über Brücken mittig auf den Bohlen, mit weichem Übergang davor und dahinter
const mittig = ([x, z]) => { let g = null; for (const b of G.BRIDGES || []) { const dx = x - b.x, dz = z - b.z, c = Math.cos(b.a), s = Math.sin(b.a), u = dx * c + dz * s, v = dx * s - dz * c, w = weich((b.len / 2 + 2 - Math.abs(u)) / 1.7) * weich((2 - Math.abs(v)) / .8); if (w > 0 && (!g || w > g.w)) g = { v, w, c, s }; } return g ? [x - g.v * g.s * g.w, z + g.v * g.c * g.w] : [x, z]; };
function linie(k) {
  let L = gleich(bogen(G.ROUTES[k]), SCHRITT);
  for (let n = 0; n < 8; n++) { // jede gesperrte Stelle samt Anlauf durch eine Umgehung ersetzen
    const i = L.findIndex(p => zu(...p)); if (i < 0) break; let j = i; for (let q = i; q < L.length && q < j + 8; q++) if (zu(...L[q])) j = q;
    let a = i, b = j; for (let v = 8; a > 0 && (v-- > 0 || eng(...L[a])) && spielt(...L[a - 1]);) a--; for (let v = 8; b < L.length - 1 && (v-- > 0 || eng(...L[b])) && spielt(...L[b + 1]);) b++;
    const u = umgeh(L[a], L[b], L.slice(Math.max(0, a - 5), b + 5)); if (!u) break; L = gleich([...L.slice(0, a), ...u, ...L.slice(b + 1)], SCHRITT);
  }
  if (L.some(p => eng(...p))) for (let n = 0; n < 200; n++) L = L.map((p, i) => { if (i < 3 || i > L.length - 4 || !spielt(...p)) return p; let nah = false; for (let q = -16; q <= 16 && !nah; q += 4) { const e = L[i + q]; nah = !!e && eng(...e) || !!e && Math.hypot(e[0] - (L[i + q + 2] || e)[0] / 2 - (L[i + q - 2] || e)[0] / 2, e[1] - (L[i + q + 2] || e)[1] / 2 - (L[i + q - 2] || e)[1] / 2) > .03; } if (!nah) return p; const m = weg((L[i - 1][0] + p[0] + L[i + 1][0]) / 3, (L[i - 1][1] + p[1] + L[i + 1][1]) / 3); return zu(...m) ? p : m; });
  const p = gleich(L.map(mittig), SCHRITT), len = (p.length - 1) * SCHRITT;
  const at = s => { const f = Math.max(0, Math.min(p.length - 1.001, s / SCHRITT)), i = Math.floor(f), t = f - i, a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], l = LL(a, d) || 1; return { x: b[0] + (c[0] - b[0]) * t, z: b[1] + (c[1] - b[1]) * t, dx: (d[0] - a[0]) / l, dz: (d[1] - a[1]) / l }; };
  const naechste = (x, z, von = 0, bis = len) => { let b = 1e9, j = 0; for (let i = Math.max(0, Math.floor(von / SCHRITT)), e = Math.min(p.length - 1, Math.ceil(bis / SCHRITT)); i <= e; i++) { const u = p[i][0] - x, v = p[i][1] - z, d = u * u + v * v; if (d < b) { b = d; j = i; } } const o = at(j * SCHRITT), q = (x - o.x) * -o.dz + (z - o.z) * o.dx; return { s: j * SCHRITT, d: Math.sqrt(b), q }; };
  return { k, side: G.ROUTE_SIDE ? G.ROUTE_SIDE[k] : 0, p, len, at, naechste };
}
G.weglinie = k => { if (quelle !== G.ROUTES) { quelle = G.ROUTES; alle = []; NAH = new Map(); } return alle[k] || (alle[k] = linie(k)); };
});
}
