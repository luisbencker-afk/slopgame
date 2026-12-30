// Messlatte für die Wege der Gegner auf Zufallskarten. Gemeinsam für test/gelaendewege.test.js, werkzeug/karten-uebersicht.cjs und werkzeug/balance-karten.cjs
// welt(koop, karte) → G in eigener Umgebung · miss(G) → { koop, karte, seiten: [Kennzahlen je Seite] } als reine Daten
const fs = require('fs'), path = require('path'), vm = require('vm'), JS = path.join(__dirname, '../js');
const FILES = ['math', 'data', 'terrain', 'orte', 'berge', 'wegsuche', 'terrain-koop', 'acts-neu', 'heere-neu', 'namenlos', 'kampf-neu', 'reise', 'funde', 'elemente', 'ausruestung', 'sim'];
// WEG_DAZU=datei.js: Entwurf, der nach wegsuche.js geladen wird und G.WEGSUCHE oder G.BERGE ersetzen darf, ohne prototyp/js anzufassen
const DAZU = process.env.WEG_DAZU, scripts = FILES.flatMap(f => [path.join(JS, f + '.js'), ...(f === 'wegsuche' && DAZU ? [path.resolve(DAZU)] : [])]).map(p => new vm.Script(fs.readFileSync(p, 'utf8'), { filename: path.basename(p) }));
const welt = (koop, karte) => { const ctx = vm.createContext({ console }); vm.runInContext(`globalThis.G = { KOOP: ${koop}, MAPSEED: ${karte} }`, ctx); for (const s of scripts) s.runInContext(ctx); return ctx.G; };

const TIEFEN = [3, 6, 9, 12, 15]; // hier wird der seitliche Verlauf verglichen
const VON = 3, BIS = 16;          // Höhe zählt nur dazwischen: davor steigt der Waldrand, dahinter der Burghügel, dem kein Weg ausweichen kann
const GETRENNT = 4;               // ab diesem Abstand in Feldern gelten zwei Wege als getrennt
const mittel = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0;
const streuung = l => { const m = mittel(l); return Math.sqrt(mittel(l.map(v => (v - m) ** 2))); };
const laenge = P => { let s = 0; for (let i = 1; i < P.length; i++) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return s; };
// Punkte im Abstand st entlang einer Linie, letzter Punkt immer dabei
const teile = (P, st) => { const o = [P[0]]; let rest = st; for (let i = 1; i < P.length; i++) { let [x, z] = P[i - 1]; const [a, b] = P[i]; let d = Math.hypot(a - x, b - z); while (d >= rest) { x += (a - x) * rest / d; z += (b - z) * rest / d; o.push([x, z]); d -= rest; rest = st; } rest -= d; } const e = P[P.length - 1], l = o[o.length - 1]; if (Math.hypot(e[0] - l[0], e[1] - l[1]) > 1e-6) o.push(e); return o; };
const schneidet = ([a, b], [c, d], [e, f], [g, h]) => { const s = (p, q, r, t, u, v) => (r - p) * (v - q) - (t - q) * (u - p); return s(a, b, c, d, e, f) * s(a, b, c, d, g, h) < 0 && s(e, f, g, h, a, b) * s(e, f, g, h, c, d) < 0; };

// Form eines gezeichneten Wegs (G.ROUTES): Knick = Richtungswechsel zwischen den 1.5 Feldern davor und danach, Zacken = Länge gegen dieselbe Linie in Stücken von 2 Feldern
function form(G, L, side) {
  const P = teile(L, .5), n = P.length; let knick = 0, zurueck = 0, tief = -99, kreuz = 0;
  for (let i = 3; i < n - 3; i++) { const a = Math.atan2(P[i][1] - P[i - 3][1], P[i][0] - P[i - 3][0]), b = Math.atan2(P[i + 3][1] - P[i][1], P[i + 3][0] - P[i][0]), d = Math.abs(a - b); knick = Math.max(knick, Math.min(d, 2 * Math.PI - d) * 180 / Math.PI); }
  for (const p of P) { const t = G.prog(...p); tief = Math.max(tief, t); zurueck = Math.max(zurueck, tief - t); }
  const Q = teile(L, 1); for (let i = 1; i < Q.length; i++) for (let j = i + 2; j < Q.length; j++) if (schneidet(Q[i - 1], Q[i], Q[j - 1], Q[j])) kreuz++;
  const e = L[L.length - 1], ziel = G.toWorld(side, 23.8, 6.5), rein = P.find(p => G.prog(...p) >= .3) || P[0];
  return { knick, zacken: laenge(L) / laenge(teile(L, 2)), zurueck, kreuz, umweg: laenge(L) / Math.hypot(e[0] - L[0][0], e[1] - L[0][1]), start: G.prog(...L[0]), ziel: Math.hypot(e[0] - ziel[0], e[1] - ziel[1]), offen: !G.blocked(rein[0] | 0, rein[1] | 0) };
}

function miss(G, { lauf = true } = {}) {
  const C = G.CFG, S = G.createGame({ seed: 7 }), nass = 1 / G.WASSER, seiten = [];
  for (let i = 0; i < G.SIDES; i++) {
    // Feld: alle Stellen im bespielten Gebiet der Seite, auch gesperrte Hänge, nach Tiefe geordnet
    const band = Array.from({ length: 24 }, () => []), hang = [];
    for (let c = 0; c < C.W; c++) for (let r = 0; r < C.H; r++) { const x = c + .5, z = r + .5, p = G.prog(x, z); if (p < 0 || p >= 23 || G.sideOf(x, z) !== i || G.reach(x, z) <= 0) continue; band[p | 0].push(G.land(x, z)); if (p >= VON && p <= BIS) hang.push(G.slopeRaw(x, z)); }
    band.forEach(b => b.sort((a, b) => a - b));
    // Rang einer Stelle: Anteil des Feldes gleicher Tiefe, der niedriger liegt; Überhöhung: Abstand zum Mittel dieser Tiefe
    const lage = pts => { const rang = [], ueber = [], h = [], st = []; for (const [x, z] of pts) { const p = G.prog(x, z); if (p < VON || p > BIS) continue; const b = band[p | 0], v = G.land(x, z); rang.push(b.filter(q => q < v).length / b.length); ueber.push(v - mittel(b)); h.push(v); st.push(G.slopeRaw(x, z)); } return { rang: mittel(rang), ueber: mittel(ueber), hoechst: Math.max(...ueber), gipfel: Math.max(...rang), hoehe: mittel(h), hang: mittel(st) }; };
    const alle = S.pfade(i), idx = G.ROUTES.map((_, k) => k).filter(k => G.ROUTE_SIDE[k] === i), eigen = alle.slice(0, 2);
    const wege = alle.map((w, k) => {
      const e = w[w.length - 1], gerade = teile([w[0], e], .5), quer = TIEFEN.map(t => { const l = w.filter(p => Math.abs(G.prog(...p) - t) < .9).map(p => G.toLocal(i, ...p)[1] - 6.5); return l.length ? mittel(l) : null; });
      let steigt = 0, zeit = 0, tief = -99, zurueck = 0; w.forEach((p, j) => { const up = j ? Math.max(0, G.height(...p) - G.height(...w[j - 1])) : 0, lang = j ? Math.hypot(p[0] - w[j - 1][0], p[1] - w[j - 1][1]) : 0; steigt += up; zeit += (G.inWater(...p) ? nass : 1) * (lang + up * 1.1); const t = G.prog(...p); tief = Math.max(tief, t); zurueck = Math.max(zurueck, tief - t); });
      return { ...lage(w), gerade: lage(gerade), quer, felder: w.length, zeit, steigt, zurueck, ziel: Math.hypot(e[0] - G.GATES[i].x, e[1] - G.GATES[i].z), frei: w.every(p => !G.blocked(p[0] | 0, p[1] | 0)), form: form(G, G.ROUTES[idx[k]], i) };
    });
    const nah = (p, w) => Math.min(...w.map(q => Math.hypot(p[0] - q[0], p[1] - q[1]))), mitte = w => w.filter(p => { const t = G.prog(...p); return t >= 2 && t <= 20; });
    const trennung = eigen.length < 2 ? 0 : mittel([[0, 1], [1, 0]].map(([a, b]) => mittel(mitte(eigen[a]).map(p => +(nah(p, eigen[b]) >= GETRENNT)))));
    seiten.push({ wege, trennung, feldhang: mittel(hang), feldhoch: Math.max(...band.slice(VON, BIS + 1).map(b => b[b.length - 1] - mittel(b))) });
  }
  if (lauf) { // echte Gegner ohne Gegenwehr: kommen alle an, und wie lange brauchen sie je Seite
    const T = G.createGame({ seed: 11 }), an = seiten.map(() => []), JE = 8; T.swear && T.swear('ohne'); T.castle = T.castleMax = 1e6; T.startWave({ pluen: 1 }); const da = []; for (let i = 0; i < G.SIDES; i++) for (let k = 0; k < JE; k++) da.push(T.spawn('pluen', undefined, undefined, i));
    let t = 0; for (; t < 150 && da.some(e => !e.weg); t += 1 / 20) { T.step(1 / 20); T.fx.length = 0; for (const e of da) if (!e.weg && !T.enemies.includes(e)) { e.weg = 1; const g = G.GATES[e.side]; if (Math.hypot(e.x - g.x, e.z - g.z) < 3) an[e.side].push(t); } }
    seiten.forEach((s, i) => { s.angekommen = an[i].length / JE; s.dauer = an[i].sort((a, b) => a - b)[an[i].length >> 1] || 0; });
  }
  return { koop: G.KOOP, karte: G.MAPSEED, versuche: G.MAPTRIES, seiten };
}

// Verschiedenheit über viele Karten: seiten = Kennzahlen je einer Seite. Quer liegen die zwei eigenen Wege bei jeder Tiefe als linker und rechter
function verschieden(seiten) {
  const Q = seiten.map(s => TIEFEN.map((_, t) => s.wege.slice(0, 2).map(w => w.quer[t]).filter(v => v !== null)).map(l => l.length === 2 ? l.sort((a, b) => a - b) : [l[0] ?? 0, l[0] ?? 0]));
  const je = f => mittel(TIEFEN.map((_, t) => streuung(Q.map(q => f(q[t]))))), paare = [];
  for (let a = 0; a < Q.length; a++) for (let b = a + 1; b < Q.length; b++) paare.push(mittel(TIEFEN.map((_, t) => (Math.abs(Q[a][t][0] - Q[b][t][0]) + Math.abs(Q[a][t][1] - Q[b][t][1])) / 2)));
  paare.sort((a, b) => a - b); return { links: je(q => q[0]), rechts: je(q => q[1]), mitte: je(q => (q[0] + q[1]) / 2), paar: mittel(paare), aehnlich: paare[paare.length * .1 | 0] };
}
module.exports = { welt, miss, verschieden, mittel, streuung, laenge, teile, TIEFEN, VON, BIS };
