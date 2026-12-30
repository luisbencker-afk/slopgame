// Zufallskarten im Solo (Koop-Karte mit einer Seite): gleich viel Platz und Weg, gleiche Nummer gleiche Karte, Spielstände bleiben auf ihrer Karte
// Aufruf: node solokarte.test.js [Karten]
const fs = require('fs'), path = require('path'), vm = require('vm'), JS = path.join(__dirname, '../js');
const scripts = ['math', 'data', 'terrain', 'orte', 'berge', 'wegsuche', 'terrain-koop', 'acts-neu', 'heere-neu', 'namenlos', 'kampf-neu', 'reise', 'funde', 'elemente', 'ausruestung', 'sim'].map(f => new vm.Script(fs.readFileSync(path.join(JS, f + '.js'), 'utf8'), { filename: f + '.js' }));
const welt = (karte, extra = {}) => { const ctx = vm.createContext({ console, ...extra }); vm.runInContext(`globalThis.G = ${karte ? `{ KOOP: 1, MAPSEED: ${karte} }` : '{}'}`, ctx); for (const s of scripts) s.runInContext(ctx); return ctx.G; };
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FEHLER', m); } }, n = +process.argv[2] || 14, room = [], len = [], bilder = new Set();
const bild = G => { let s = ''; for (let c = 0; c < G.CFG.W; c++) for (let r = 0; r < G.CFG.H; r++) s += G.blocked(c, r) ? '#' : G.canBuild(c, r) ? '.' : ' '; return s; };
for (let k = 1; k <= n; k++) { const G = welt(k * 101), m = G.mapCheck(); ok(m.open && m.ok, `Karte ${k * 101} besteht die Prüfung nicht`); room.push(m.room[0]); len.push(m.len); bilder.add(bild(G)); }
const weit = l => Math.max(...l) / Math.min(...l); ok(weit(room) <= 1.1, 'Bauplatz schwankt ' + weit(room).toFixed(2)); ok(weit(len) <= 1.1, 'Weg schwankt ' + weit(len).toFixed(2)); ok(bilder.size === n, 'Karten unterscheiden sich');
{
  const A = welt(4711), B = welt(4711), alt = welt(0), S = A.createGame({ seed: 5, heer: 'legion' }); ok(bild(A) === bild(B), 'gleiche Nummer, gleiche Karte'); S.swear('ohne');
  let c = 0, r = 0; A: for (c = 0; c < A.CFG.W; c++) for (r = 0; r < A.CFG.H; r++) if (A.canPlace(c, r)) break A; S.gold = 99; S.place('wache', 2, c, r); const s = S.save();
  ok(JSON.parse(s).karte === 4711, 'Stand kennt die Karte'); const T = B.createGame({ seed: 1 }); ok(T.load(s) && T.units.length === 1 && T.save() === s, 'lädt auf derselben Karte'); ok(!welt(4712).createGame({ seed: 1 }).load(s) && !alt.createGame({ seed: 1 }).load(s), 'aber auf keiner anderen');
  const O = alt.createGame({ seed: 5, heer: 'legion' }), o = O.save(); ok(!('karte' in JSON.parse(o)) && alt.createGame({ seed: 1 }).load(o) && !B.createGame({ seed: 1 }).load(o), 'alte Stände nur auf der festen Karte');
  S.startWave(); let t = 0; for (; S.phase === 'fight' && t < 60 * 200; t++) S.step(1 / 60); ok(S.phase !== 'fight', 'Welle geht zu Ende'); ok(A.command(0, A.GATE.x, A.GATE.z) > 0 && A.command(0, A.GATE.x, A.GATE.z) <= A.CFG.COMMAND.SOLO, 'Kommandant steht am Tor');
}
{ // Startansicht: neue Karte ohne Run, Karte des Runs, feste Karte für alte Runs und auf Wunsch
  const seite = (suche, run) => { const G = welt(0, { location: { search: suche }, history: { replaceState() {} }, document: { getElementById: () => ({}) }, URLSearchParams, localStorage: { getItem: () => run === undefined ? null : JSON.stringify({ run }) }, window: {} }); return [G.KOOP || 0, G.MAPSEED || 0]; };
  // Fenster: self und top sind gleich, also kein eingebetteter Rahmen
  const [k, m] = seite('', undefined); ok(k === 1 && m > 0, 'ohne Run eine Zufallskarte'); ok(String(seite('', JSON.stringify({ karte: 77 }))) === '1,77', 'Karte des Runs'); ok(seite('', JSON.stringify({ wave: 3 }))[0] === 0, 'alter Run: feste Karte'); ok(seite('?karte=alt')[0] === 0, 'alte Karte auf Wunsch'); ok(seite('?raum=ABCDE')[0] === 0, 'Einladung bleibt'); ok(String(seite('?koop=1&karte=5', JSON.stringify({ wave: 3 }))) === '1,5', 'gewählte Nummer'); ok(String(seite('?koop=3&karte=5')) === '3,5', 'Koop wie bisher');
}
console.log(`solokarte: ${bad ? bad + ' Fehler' : 'bestanden'} (${n} Karten, Bauplatz ${Math.min(...room)} bis ${Math.max(...room)}, Weg ${Math.min(...len).toFixed(1)} bis ${Math.max(...len).toFixed(1)})`); process.exitCode = bad ? 1 : 0;
