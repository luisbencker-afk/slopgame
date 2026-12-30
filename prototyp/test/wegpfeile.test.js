// Angezeigte Wege (S.pfade, js/wegpfeile.js): sind genau die Weglinien, echte Gegner laufen als Strom darauf, und das Anzeigen ändert am Spiel nichts
const fs = require('fs'), path = require('path'), vm = require('vm'), JS = path.join(__dirname, '../js');
const scripts = ['math', 'data', 'terrain', 'orte', 'berge', 'wegsuche', 'terrain-koop', 'acts-neu', 'heere-neu', 'namenlos', 'kampf-neu', 'reise', 'funde', 'elemente', 'ausruestung', 'sim'].map(f => new vm.Script(fs.readFileSync(path.join(JS, f + '.js'), 'utf8'), { filename: f + '.js' }));
const welt = (koop, karte) => { const ctx = vm.createContext({ console }); vm.runInContext(`globalThis.G = ${karte ? `{ KOOP: ${koop}, MAPSEED: ${karte} }` : '{}'}`, ctx); for (const s of scripts) s.runInContext(ctx); return ctx.G; };
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FEHLER', m); } }, werte = [];
const karten = [[1, 0], [1, 4711], [1, 1000202], [1, 2000303], [1, 3099821], [1, 101], [2, 1587846], [3, 3000006], [6, 5]], H = Math.hypot, orte = new Set();
for (const [koop, karte] of karten) {
  const G = welt(koop, karte), S = G.createGame({ seed: 7 }), T = G.createGame({ seed: 7 }), name = `${koop} Seiten, Karte ${karte}`, tor = s => karte ? G.GATES[s] : G.GATE; orte.add(G.ORT);
  const nummern = s => karte ? G.ROUTES.map((_, k) => k).filter(k => G.ROUTE_SIDE[k] === s) : [0, 1];
  // (a) Pfeile = Linie, vom Waldrand bis zum Tor
  for (let s = 0; s < G.SIDES; s++) {
    const wege = S.pfade(s), k = nummern(s); ok(wege.length === k.length && wege.length >= 2, name + ': ein Pfad je Weg');
    wege.forEach((w, i) => { const p = G.weglinie(k[i]).p, ab = p.length - w.length, a = w[0], e = w[w.length - 1]; ok(ab >= 0 && w.every((q, n) => q[0] === p[n + ab][0] && q[1] === p[n + ab][1]), name + ': Pfeile liegen nicht auf der Weglinie'); ok(w.every(([x, z]) => !G.blocked(x | 0, z | 0)), name + ': Weg läuft durch Fels'); ok(G.prog(...a) >= .2 && G.prog(...a) < 1.5, name + ': beginnt nicht am Waldrand'); ok(H(e[0] - tor(s).x, e[1] - tor(s).z) < .8, name + ': endet nicht am Tor'); });
    if (wege.length) wege[0][0][0] += 5; // Anzeige bekommt eigene Punkte
  }
  ok(S.save() === T.save() && JSON.stringify(S.pfade(0)) === JSON.stringify(T.pfade(0)), name + ': Anzeigen ändert den Stand');
  // (b) echte Gegner: auf der Linie, stetige Weglänge, alle kommen an, kein Haufen hält den Strom auf
  const los = g => { g.swear && g.swear('ohne'); g.castle = g.castleMax = 1e6; g.startWave({ pluen: 6 * G.SIDES, wolf: 3 * G.SIDES, schild: 2 * G.SIDES, koloss: 1 }); }; los(S); los(T); S.pfade(0);
  let nah = 0, alle = 0, t = 0, n = 0, da = new Map(), seit = 1 / 30; const kam = [];
  for (; S.phase === 'fight' && t < 90; t += seit) {
    S.step(seit); T.step(seit); S.fx.length = T.fx.length = 0; n++;
    for (const e of S.enemies) { const w = da.get(e); if (!w) { ok(e.linie >= 0 && nummern(e.side).includes(e.linie) && Number.isFinite(e.s) && Number.isFinite(e.face), name + ': Gegner ohne Linie'); ok(G.weglinie(e.linie).naechste(e.x, e.z).d < .3, name + ': tritt neben dem Weg ein'); kam.push(t); } else { ok(Math.abs(e.s - w) < .35, name + ': Weglänge springt um ' + Math.abs(e.s - w).toFixed(2)); }
      da.set(e, e.s); if (!e.alive || (n + kam.length) % 12) continue; alle++; if (G.weglinie(e.linie).naechste(e.x, e.z).d < .6) nah++; ok(H(e.x - G.weglinie(e.linie).at(e.s).x, e.z - G.weglinie(e.linie).at(e.s).z) < 1, name + ': e.s passt nicht zum Ort'); }
  }
  ok(S.phase !== 'fight' && S.leaked > 0, name + ': nicht alle erreichen das Tor'); ok(da.size === S.total, name + ': nicht alle sind aufgetreten'); ok(S.leaked === T.leaked, name + ': Anzeigen ändert den Kampf');
  ok(nah / alle >= .97, `${name}: nur ${(nah / alle * 100).toFixed(1)} % der Gegner auf dem Weg`); werte.push((nah / alle * 100).toFixed(1));
}
ok(['wald', 'winter', 'sumpf', 'ruinen'].every(o => orte.has(o)), 'nicht alle vier Orte geprüft');
{ // (c) Der Strom: echte Wellen treten ohne große Lücken auf, benutzen beide Wege und gehen in Blöcken gleicher Art
  let wechsel = 0, paare = 0; for (const [koop, karte] of [[1, 0], [1, 4711], [2, 22]]) { const G = welt(koop, karte), wege = new Set(); for (let seed = 1; seed < 7; seed++) for (const wave of [2, 6, 9, 10]) {
    const S = G.createGame({ seed, heer: true }); S.swear('ohne'); S.wave = wave; S.castle = S.castleMax = 1e6; S.startWave(); const da = new Set(), je = Array.from({ length: G.SIDES }, () => []); for (let t = 0; t < 26 && S.phase === 'fight'; t += .05) { S.step(.05); S.fx.length = 0; for (const e of S.enemies) if (!da.has(e)) { da.add(e); if (e.sold) je[e.side].push([t, e]); } }
    for (const l of je) { for (let i = 1; i < l.length; i++) { const [a, v] = l[i - 1], [b, e] = l[i]; ok(b - a < 4.6, `Lücke von ${(b - a).toFixed(1)} s in Welle ${wave}`); if (!v.big && !e.big) { paare++; if (v.key !== e.key) wechsel++; } } l.forEach(([, e]) => e.linie >= 0 && wege.add(e.linie)); } }
    ok(wege.size === (karte ? G.ROUTES.length : 2), 'nicht alle Wege werden benutzt'); }
  ok(wechsel / paare < .5, `Arten zu wild gemischt: ${(wechsel / paare * 100).toFixed(0)} %`); werte.push('Artwechsel ' + (wechsel / paare).toFixed(2));
}
{ // (d) Wer abgedrängt wird, kommt zur Linie und ans Tor zurück
  for (const [koop, karte] of [[1, 0], [1, 3099821], [1, 1000202], [3, 3000006]]) { const G = welt(koop, karte), S = G.createGame({ seed: 3 }), C = G.CFG, da = []; S.swear('ohne'); S.castle = S.castleMax = 1e6; S.startWave({ pluen: 1 }); const r = G.mulberry(5);
    while (da.length < 90) { const x = .5 + r() * (C.W - 1), z = .5 + r() * (C.H - 1), p = G.prog(x, z); if (G.blocked(x | 0, z | 0) || p < 1 || p > 20 || karte && G.reach(x, z) < 0) continue; const e = S.spawn('pluen', x, z); da.push(e); }
    for (let t = 0; t < 110 && S.phase === 'fight'; t += 1 / 30) { S.step(1 / 30); S.fx.length = 0; } const fest = da.filter(e => !e.gone); ok(!fest.length, `Karte ${karte}: ${fest.length} von 90 stecken fest, etwa bei ${fest.slice(0, 3).map(e => e.x.toFixed(1) + ',' + e.z.toFixed(1)).join(' ')}`); }
}
{ // Gemeinsame Strecke zeigt nur ein Weg, Kreuzen unterbricht nicht (G.WEGSTUECKE)
  const ctx = vm.createContext({ console, G: {} }); ctx.window = ctx; vm.runInContext(fs.readFileSync(path.join(JS, 'wegpfeile.js'), 'utf8'), ctx); const f = (l, a) => JSON.stringify(ctx.G.WEGSTUECKE(l, a)), linie = (n, y) => Array.from({ length: n }, (_, i) => [i * .2, y(i * .2)]), A = linie(200, () => 0);
  ok(f(A, []) === '[[0,200]]', 'allein: ganzer Weg'); ok(f(A, linie(200, x => x - 12)) === '[[0,200]]', 'Kreuzen unterbricht nicht'); const l = JSON.parse(f(linie(200, x => Math.max(.9, 8 - x)), A)); ok(l.length === 1 && l[0][0] === 0 && l[0][1] < 60, 'nach dem Zusammenlaufen keine zweiten Pfeile');
  ok(JSON.parse(f(linie(300, x => Math.max(.5, Math.abs(x - 24) - 8)), A.concat(linie(300, () => 0)))).length === 2, 'trennen sich Wege wieder, bekommt jeder eigene Pfeile');
}
console.log('Wegpfeile: ' + (bad ? bad + ' Fehler' : 'bestanden') + ', auf dem Weg in % ' + werte.join(' ')); process.exitCode = bad ? 1 : 0;
