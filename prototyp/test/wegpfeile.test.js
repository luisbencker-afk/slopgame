// Angezeigte Wege (S.pfade, js/wegpfeile.js): führen bis ans Tor, echte Gegner folgen ihnen, und das Anzeigen ändert am Spiel nichts
const fs = require('fs'), path = require('path'), vm = require('vm'), JS = path.join(__dirname, '../js');
const scripts = ['math', 'data', 'terrain', 'orte', 'berge', 'wegsuche', 'terrain-koop', 'acts-neu', 'heere-neu', 'namenlos', 'kampf-neu', 'reise', 'funde', 'elemente', 'ausruestung', 'sim'].map(f => new vm.Script(fs.readFileSync(path.join(JS, f + '.js'), 'utf8'), { filename: f + '.js' }));
const welt = (koop, karte) => { const ctx = vm.createContext({ console }); vm.runInContext(`globalThis.G = ${karte ? `{ KOOP: ${koop}, MAPSEED: ${karte} }` : '{}'}`, ctx); for (const s of scripts) s.runInContext(ctx); return ctx.G; };
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FEHLER', m); } }, werte = [];
for (const [koop, karte] of [[1, 0], [1, 4711], [1, 101], [1, 202], [2, 1587846], [3, 77], [6, 5]]) {
  const G = welt(koop, karte), S = G.createGame({ seed: 7 }), T = G.createGame({ seed: 7 }), name = `${koop} Seiten, Karte ${karte}`, ab = [];
  for (let s = 0; s < G.SIDES; s++) {
    const wege = S.pfade(s), tor = G.COMMANDERS && karte ? null : G.GATE; ok(wege.length >= 2, name + ': mindestens zwei Wege');
    for (const w of wege) { ok(w.every(([x, z]) => !G.blocked(x | 0, z | 0)), name + ': Weg läuft durch Fels'); ok(w.every((p, i) => !i || Math.abs(p[0] - w[i - 1][0]) + Math.abs(p[1] - w[i - 1][1]) === 1), name + ': Weg springt'); if (tor) ok(Math.hypot(w[w.length - 1][0] - tor.x, w[w.length - 1][1] - tor.z) < 2, name + ': endet am Tor'); }
    ok(new Set(wege.map(w => w[w.length - 1].join())).size === 1, name + ': alle Wege einer Seite enden am selben Tor');
  }
  ok(S.save() === T.save(), name + ': Anzeigen ändert den Stand');
  S.swear && S.swear('ohne'); S.startWave({ pluen: 6 }); for (let i = 0; i < 40 * 30 && S.phase === 'fight'; i++) { S.step(1 / 30); S.fx.length = 0; if (i % 15) continue; for (const e of S.enemies) if (e.alive) ab.push(Math.min(...S.pfade(e.side || 0).flat().map(p => Math.hypot(p[0] - e.x, p[1] - e.z)))); }
  ab.sort((a, b) => a - b); const nah = ab.filter(d => d < 1.6).length / ab.length; werte.push(nah.toFixed(2)); ok(ab.length > 30 && nah > .8, `${name}: nur ${(nah * 100).toFixed(0)} % der Gegner nahe am Weg`);
}
{ // Gemeinsame Strecke zeigt nur ein Weg, Kreuzen unterbricht nicht (G.WEGSTUECKE)
  const ctx = vm.createContext({ console, G: {} }); ctx.window = ctx; vm.runInContext(fs.readFileSync(path.join(JS, 'wegpfeile.js'), 'utf8'), ctx); const f = (l, a) => JSON.stringify(ctx.G.WEGSTUECKE(l, a)), linie = (n, y) => Array.from({ length: n }, (_, i) => [i * .16, y(i * .16)]), A = linie(200, () => 0);
  ok(f(A, []) === '[[0,200]]', 'allein: ganzer Weg'); ok(f(A, linie(200, x => x - 12)) === '[[0,200]]', 'Kreuzen unterbricht nicht'); const l = JSON.parse(f(linie(200, x => Math.max(.9, 8 - x)), A)); ok(l.length === 1 && l[0][0] === 0 && l[0][1] < 60, 'nach dem Zusammenlaufen keine zweiten Pfeile');
  ok(JSON.parse(f(linie(300, x => Math.max(.5, Math.abs(x - 24) - 8)), A.concat(linie(300, () => 0)))).length === 2, 'trennen sich Wege wieder, bekommt jeder eigene Pfeile');
}
console.log('Wegpfeile: ' + (bad ? bad + ' Fehler' : 'bestanden') + ', Anteil nahe am Weg ' + werte.join(' ')); process.exitCode = bad ? 1 : 0;
