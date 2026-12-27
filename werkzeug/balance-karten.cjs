// Spielbalance auf Solo-Zufallskarten: Der Bot aus prototyp/test/common.js spielt dieselben Karten und Samen durch, zum Vergleich vor und nach Änderungen an Gelände und Wegen
// Aufruf: node werkzeug/balance-karten.cjs [Karten, sonst 24] [Runs je Karte, sonst 10] [Prozesse, sonst 4] [--heer|--wellen] · die Karten verteilen sich gleichmäßig auf die vier Orte
// Der Bot stellt sich an die gelaufenen Wege (S.pfade): Nahkämpfer auf beide Wege bei Tiefe 14 bis 18, Schützen dahinter und daneben. --heer: mit Heer des Waldes und Aufgebot wie im echten Run. --wellen: Wellenspiel über 15 Wellen
const { spawn } = require('child_process'), path = require('path'), JS = path.join(__dirname, '../prototyp/js'), args = process.argv.slice(2);
const mittel = l => l.reduce((a, b) => a + b, 0) / l.length;
if (args[0] === 'karte') {
  const [, karte, runs, heer] = args; globalThis.G = { KOOP: 1, MAPSEED: +karte };
  for (const f of ['math', 'data', 'terrain', 'orte', 'berge', 'wegsuche', ...(process.env.WEG_DAZU ? [path.resolve(process.env.WEG_DAZU)] : []), 'terrain-koop']) require(path.isAbsolute(f) ? f : path.join(JS, f + '.js')); // WEG_DAZU: Entwurf zum Ausprobieren, siehe prototyp/test/wegmass.js
  const { bot, C } = require('../prototyp/test/common.js'), G = globalThis.G, wege = G.createGame({ seed: 7 }).pfade(0), frei = [], war = [];
  for (let c = 0; c < C.W - 1; c++) for (let r = 0; r < C.H - 1; r++) if (G.canPlace(c, r)) frei.push({ c, r, p: G.prog(c + 1, r + 1), ab: wege.map(w => Math.min(...w.map(q => Math.hypot(q[0] - c - 1, q[1] - r - 1)))) });
  // bester freier Platz, der keinen anderen berührt
  const nimm = note => { let b = null, best = -1e9; for (const f of frei) { if (war.some(w => Math.abs(w.c - f.c) < 2 && Math.abs(w.r - f.r) < 2)) continue; const n = note(f); if (n > best) { best = n; b = f; } } if (!b) throw Error('Karte ' + karte + ': kein Platz mehr'); war.push(b); return [b.c, b.r]; };
  const front = [18, 18, 16, 16, 14, 14].map((t, i) => nimm(f => -Math.abs(f.p - t) - 2.5 * f.ab[i % 2])), back = Array.from({ length: 8 }, (_, i) => nimm(f => -Math.abs(f.p - 20) * .8 - Math.max(0, f.ab[i % 2] - 2) + 4 * (G.terrainAt(f.c, f.r).range - 1)));
  const o = []; for (let s = 1; s <= +runs; s++) { const S = bot(s, false, false, { front, back, ...(heer === '2' ? { heer: true, wellen: true } : heer === '1' ? { heer: true } : {}) }); o.push({ sieg: S.phase === 'won', welle: S.phase === 'won' ? S.ziel + 1 : S.wave, burg: Math.max(0, S.castle), zeit: mittel(S.times) }); }
  console.log(JSON.stringify({ karte: +karte, ort: G.ORT, runs: o }));
} else {
  const zahl = args.filter(a => /^\d+$/.test(a)).map(Number), n = zahl[0] || 24, runs = zahl[1] || 10, zugleich = zahl[2] || 4, heer = args.includes('--wellen') ? 2 : args.includes('--heer') ? 1 : 0, liste = Array.from({ length: n }, (_, i) => (i % 4) * 1e6 + (i + 1) * 101), aus = [], t0 = Date.now(); let k = 0, bad = 0;
  const los = () => new Promise(gut => { if (k >= liste.length) return gut(); const i = k++, p = spawn(process.execPath, [__filename, 'karte', liste[i], runs, heer]); let o = '', e = ''; p.stdout.on('data', d => o += d); p.stderr.on('data', d => e += d); p.on('exit', code => { if (code) { bad++; console.log(`FEHLER Karte ${liste[i]}: ${e.trim().split('\n').slice(0, 6).join('\n')}`); } else aus[i] = JSON.parse(o.trim().split('\n').pop()); gut(los()); }); });
  Promise.all(Array.from({ length: zugleich }, los)).then(() => {
    const da = aus.filter(Boolean); if (!da.length) { process.exitCode = 1; return; } const alle = da.flatMap(a => a.runs), zeile = (l, name) => console.log(`${name.padEnd(28)} Siege ${String(Math.round(mittel(l.map(r => +r.sieg)) * 100)).padStart(3)} %, mittlere Welle ${mittel(l.map(r => r.welle)).toFixed(2)}, Welle dauert ${Math.round(mittel(l.map(r => r.zeit)))} s`);
    for (const a of da) zeile(a.runs, `Karte ${a.karte} (${a.ort})`); console.log(''); for (const o of new Set(da.map(a => a.ort))) zeile(da.filter(a => a.ort === o).flatMap(a => a.runs), o);
    const je = da.map(a => mittel(a.runs.map(r => r.welle))), m = mittel(je); zeile(alle, `Alle, ${alle.length} Runs`); console.log(`Streuung der mittleren Welle zwischen den Karten ${Math.sqrt(mittel(je.map(v => (v - m) ** 2))).toFixed(2)}, ${Math.min(...je).toFixed(1)} bis ${Math.max(...je).toFixed(1)}. Sieg zählt als Welle danach. (${Math.round((Date.now() - t0) / 1000)} s)`); process.exitCode = bad ? 1 : 0;
  });
}
