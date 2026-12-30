// Karte aus der Hand direkt aufs Feld, in die Reserve oder auf einen passenden Trupp ziehen (S.buy mit Ziel, über G.TAT wie online). Aufruf: node hand.test.js
globalThis.G = { KOOP: 2, MAPSEED: 22 }; for (const f of ['math', 'data', 'terrain', 'orte', 'berge', 'wegsuche', 'terrain-koop', 'acts-neu', 'heere-neu', 'namenlos', 'kampf-neu', 'reise', 'funde', 'elemente', 'ausruestung', 'sim', 'netz-regeln']) require('../js/' + f + '.js');
let bad = 0; const ok = (b, t) => { if (!b) { bad++; console.log('FEHLER', t); } };
const S = G.createGame({ seed: 3, heer: true }); for (const p of [0, 1]) { G.TAT(S, p, 'erbe', ['ohne']); G.TAT(S, p, 'schwur', ['ohne']); }
const P = S.players[0], tat = (...a) => G.TAT(S, 0, 'buy', a), laden = k => { P.shop[0] = k; P.gold = 50; }, stand = () => S.save();
const alt = P.shop.find(Boolean), eine = P.shop.findIndex(Boolean), art = S.offer(alt).key, frei = []; for (let r = 0; r < G.CFG.H; r++) for (let c = 0; c < G.CFG.W; c++) { const p = S.as(0, () => S.snap({ key: art, lvl: 1, owner: 0, c: -1, r: -1 }, c, r)); if (p && !frei.some(q => Math.abs(q.c - p.c) < 5 && Math.abs(q.r - p.r) < 5)) frei.push(p); }
P.gold = 50; const kosten = S.offer(alt).cost, [A, B] = frei; ok(eine >= 0 && A && B, 'Aufbau'); laden(alt);
let r = tat(0, { c: A.c, r: A.r }); ok(!r.err && S.units.length === 1 && S.units[0].owner === 0 && P.gold === 50 - kosten && !P.shop[0] && !P.bench.some(Boolean), 'direkt aufs Feld ' + r.err);
laden(alt); r = tat(0, { c: A.c, r: A.r }); ok(r.res && r.res.lvl === 2 && S.units.length === 1 && S.units[0].lvl === 2 && P.gold === 50 - kosten, 'auf gleichen Trupp: Stufe 2');
laden(alt); let v = stand(); r = tat(0, { c: A.c, r: A.r }); ok(r.err && stand() === v, 'unpassender Trupp: abgelehnt, nichts bezahlt');
r = tat(0, { bench: 3 }); ok(!r.err && P.bench[3] && P.bench.filter(Boolean).length === 1, 'in den gewählten Reserveplatz');
laden(alt); r = tat(0, { bench: 3 }); ok(r.res && P.bench[3].lvl === 2 && P.bench.filter(Boolean).length === 1, 'in der Reserve vereint');
laden(alt); r = tat(0, { bench: 3 }); ok(!r.err && !r.res && P.bench.filter(Boolean).length === 2, 'besetzter Reserveplatz: nächster freier');
for (let i = 0; i < P.bench.length; i++) if (!P.bench[i]) { laden(alt); tat(0, { bench: i }); } laden(alt); v = stand(); ok(tat(0).err && stand() === v, 'volle Reserve lehnt ab'); r = tat(0, { c: B.c, r: B.r }); ok(!r.err && S.units.length === 2, 'volle Reserve: aufs Feld geht trotzdem ' + r.err);
laden(alt); P.gold = 0; v = stand(); ok(tat(0, { c: B.c, r: B.r }).err && stand() === v, 'ohne Gold'); P.gold = 50; v = stand();
for (const z of [7, 'x', [], {}, { c: -1, r: 0 }, { c: 1e9, r: 0 }, { bench: 99 }, { bench: 'a' }, { c: 1.5, r: 2 }]) ok(tat(0, z).err && stand() === v, 'Unsinn: ' + JSON.stringify(z));
let voll = S.units.length; for (const p of frei.slice(2)) { laden(alt); const q = tat(0, { c: p.c, r: p.r }); if (!q.err) voll++; } ok(voll === S.as(0, () => S.cap()) && S.units.length === voll, `Obergrenze ${voll}`);
console.log(bad ? bad + ' Fehler' : 'hand: alles in Ordnung'); process.exitCode = bad ? 1 : 0;
