// Schauplätze: Kartennummern, alte Karten unverändert, jede Regel wirkt, neue Orte sind fair. Aufruf: node orte.test.js [Karten je Ort]
const fs = require('fs'), path = require('path'), vm = require('vm'), JS = path.join(__dirname, '../js');
const scripts = ['math', 'data', 'terrain', 'orte', 'berge', 'wegsuche', 'terrain-koop', 'acts-neu', 'heere-neu', 'namenlos', 'kampf-neu', 'reise', 'funde', 'elemente', 'ausruestung', 'sim'].map(f => new vm.Script(fs.readFileSync(path.join(JS, f + '.js'), 'utf8'), { filename: f + '.js' }));
const welt = (koop, karte) => { const ctx = vm.createContext({ console }); vm.runInContext(`globalThis.G = ${koop ? `{ KOOP: ${koop}, MAPSEED: ${karte} }` : '{}'}`, ctx); for (const s of scripts) s.runInContext(ctx); return ctx.G; };
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FEHLER', m); } }, n = +process.argv[2] || 3, M = 1e6;
const hash = G => { let h = 2166136261; const a = v => { for (const ch of String(v)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); }; for (let x = 0; x < G.CFG.W; x++) for (let z = 0; z < G.CFG.H; z++) { a(G.height(x + .5, z + .5)); a(G.blocked(x, z) ? 1 : 0); a(G.canBuild(x, z) ? 1 : 0); a(G.inWater(x + .5, z + .5) ? 1 : 0); a(JSON.stringify(G.terrain(x, z))); } a(JSON.stringify(G.ROUTES)); return h >>> 0; };
// Fingerabdrücke, neu gesetzt mit den Bergformen und der Wegsuche. Ändert sich einer, passen gespeicherte Runs nicht mehr zu ihrer Karte
for (const [k, m, h] of [[0, 0, 303856843], [1, 101, 1660474977], [1, 999999, 3729917516], [2, 22, 3349892600], [3, 7, 2694564802]]) { const G = welt(k, m); ok(hash(G) === h, `alte Karte ${m} mit ${k} Seiten hat sich verändert`); ok(G.ORT === 'wald' && G.WASSER === .55, 'alte Karte liegt im Waldland'); }
{
  const G = welt(0), K = Object.keys(G.ORTE); ok(K.join() === 'wald,winter,sumpf,ruinen', 'vier Orte'); ok(G.ortVon(1) === 'wald' && G.ortVon(999999) === 'wald' && G.ortVon(1000001) === 'winter' && G.ortVon(2000001) === 'sumpf' && G.ortVon(3999999) === 'ruinen' && G.ortVon(0) === 'wald' && G.ortVon(9e9) === 'wald', 'Ort aus der Nummer');
  for (const o of K) for (const z of [0, .5, .9999999]) { const k = G.neueKarte(o, 0, () => z); ok(G.ortVon(k) === o && k % M > 0, `neue Karte in ${o}`); } ok(new Set([.1, .3, .6, .9].map(z => G.ortVon(G.neueKarte('', 0, () => z)))).size === 4, 'zufällig trifft alle Orte');
  ok(G.neueKarte('', 77) === 77 && G.neueKarte('sumpf', 77) === 2000077 && G.neueKarte('winter', 3000005) === 3000005 && G.neueKarte('wald', 77) === 77, 'gewählte Nummern'); ok(G.ortVon(G.neueKarte('__proto__', 0, () => 0)) === 'wald' && [-1, 1.5, 4e6, 1e6, NaN, 'x', null].every(v => { const k = G.neueKarte('ruinen', v); return Number.isInteger(k) && G.ortVon(k) === 'ruinen'; }), 'Unsinn wird zu einer zufälligen Karte');
}
const nass = G => { let w = 0; for (let x = 0; x < G.CFG.W; x++) for (let z = 0; z < G.CFG.H; z++) if (G.prog(x + .5, z + .5) > 0 && G.reach(x + .5, z + .5) > 0 && G.inWater(x + .5, z + .5)) w++; return w; };
// Tempo im Wasser gegen dieselbe Welle, wenn Wasser nichts ausmachte. Kommt die erste Welle nur trocken über die Brücke, viele Haufen, damit beide Wege begangen werden
const imWasser = (G, f, welle) => { const alt = G.WASSER, w = []; G.WASSER = f; const S = G.createGame({ seed: 3, heer: 'legion' }); S.swear('ohne'); S.castle = 1e6; S.startWave(welle); for (let t = 0; t < 60 * 50 && S.phase === 'fight'; t++) { const vor = S.enemies.filter(e => !e.fly && e.alive && G.inWater(e.x, e.z)).map(e => [e, e.x, e.z]); S.step(1 / 60); for (const [e, x, z] of vor) { const d = Math.hypot(e.x - x, e.z - z) * 60 / e.spd; if (e.alive && d > .05) w.push(d); } } G.WASSER = alt; return w.length > 30 ? w.sort((p, q) => p - q)[w.length >> 1] : 0; };
const tempo = G => { for (const w of [undefined, { pluen: 8 }]) { const a = imWasser(G, 1, w); if (a) return imWasser(G, G.WASSER, w) / a; } return null; };
const alt = nass(welt(1, 101)), zeile = [];
for (const [ort, nr] of [['winter', 1], ['sumpf', 2], ['ruinen', 3]]) {
  const room = [], len = [], tpo = []; let W = 0, mauern = 0;
  for (let k = 1; k <= n; k++) {
    const G = welt(1, nr * M + k * 101), m = G.mapCheck(); ok(G.ORT === ort && m.ok, `${ort} ${k * 101} besteht die Prüfung nicht`); room.push(m.room[0]); len.push(m.len); W += nass(G); mauern += G.MAUERN.length; if (tpo.length < 2 && ort !== 'ruinen') { const t = tempo(G); if (t) tpo.push(t); }
    for (const w of G.MAUERN) { ok(w.cells.every(([c, r]) => G.blocked(c, r) && !G.canBuild(c, r)), 'Mauer sperrt'); const [c, r] = w.cells[1], t = G.terrain(w.quer ? c + 1 : c, w.quer ? r : r + 1); ok(t.key === 'deckung', 'neben der Mauer ist Deckung'); }
    if (k === 1) { const S = G.createGame({ seed: 5, heer: true }), s = S.save(), H = welt(1, nr * M + 101); ok(JSON.parse(s).karte === nr * M + 101 && H.createGame({ seed: 1 }).load(s) && !welt(1, 101).createGame({ seed: 1 }).load(s), 'Stand findet seinen Ort wieder'); ok(hash(G) === hash(H), 'gleiche Nummer, gleiche Karte'); }
  }
  ok(Math.max(...room) / Math.min(...room) <= 1.1 && Math.max(...len) / Math.min(...len) <= 1.1, `${ort}: Platz oder Weg schwankt`); const t = tpo.length ? tpo.reduce((a, b) => a + b) / tpo.length : 0;
  if (ort === 'winter') ok(t > 1.05, 'Eis macht schneller: ' + t); if (ort === 'sumpf') { ok(t && t < .5, 'Moor bremst: ' + t); ok(W / n > alt * 1.5, `mehr Wasser: ${W / n} statt ${alt}`); } if (ort === 'ruinen') ok(mauern >= n * 2, 'Mauern stehen');
  const G = welt(3, nr * M + 7), m = G.mapCheck(); ok(m.ok && m.uneven <= 1.1, `${ort}: Seiten im Koop ungleich`);
  zeile.push(`${ort}: Platz ${Math.min(...room)}-${Math.max(...room)}, Weg ${Math.min(...len).toFixed(1)}-${Math.max(...len).toFixed(1)}, Wasser ${Math.round(W / n)} Felder (Wald ${alt}), Tempo darin ${t ? t.toFixed(2) : '-'}, Koop ${m.uneven.toFixed(2)}`);
}
console.log(`orte: ${bad ? bad + ' Fehler' : 'bestanden'}\n  ${zeile.join('\n  ')}`); process.exitCode = bad ? 1 : 0;
