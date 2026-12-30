// Chronik, Taten und Erbstücke
const box = {}; globalThis.localStorage = { getItem: k => box[k] ?? null, setItem: (k, v) => { box[k] = String(v); } };
globalThis.G = {}; for (const f of ['math', 'data', 'terrain', 'orte', 'berge', 'wegsuche', 'terrain-koop', 'acts-neu', 'heere-neu', 'namenlos', 'kampf-neu', 'reise', 'funde', 'elemente', 'ausruestung', 'sim', 'netz-regeln', 'chronik']) require('../js/' + f + '.js');
const ok = (b, t) => { if (!b) { console.error('FEHLER:', t); process.exit(1); } }, C = G.CHRONIK, neu = (seed, heer = 'wolf') => G.createGame({ seed, heer });
for (const id of Object.keys(G.ERBE)) for (let i = 0; i < 20; i++) {
  const a = neu(i), b = neu(i), g = a.gold, f = a.freeRolls; ok(!G.TAT(a, 0, 'erbe', [id]).err && !G.TAT(b, 0, 'erbe', [id]).err, id); ok(a.save() === b.save(), 'gleich');
  ok(a.gold - g === (G.ERBE[id].gold || 0) && a.freeRolls - f === (G.ERBE[id].wuerfe || 0) && a.bench.filter(Boolean).length === (G.ERBE[id].trupp || 0), 'Wirkung ' + id);
  const vor = a.save(); ok(G.TAT(a, 0, 'erbe', ['beutel']).err && a.save() === vor, 'nur eines'); const l = neu(i + 50); ok(l.load(vor), 'laden'); ok(G.TAT(l, 0, 'erbe', ['beutel']).err, 'nach dem Laden nur eines'); ok(l.canSwear() && !G.TAT(l, 0, 'schwur', ['knut']).err, 'Schwur danach');
}
for (const x of ['toString', '__proto__', 7, null]) ok(G.TAT(neu(1), 0, 'erbe', [x]).err, 'Unsinn ' + x); ok(G.createGame({ seed: 1 }).erben('beutel').err, 'nur in Runs mit Heer');
ok(C.schwuere().length === 5 && !C.erbe().length, 'Anfang'); for (let i = 0; i < 60; i++) { const S = neu(i), a = S.schwuere(C.schwuere()); ok(new Set(a).size === 3 && a.every(k => C.schwuere().includes(k)), 'Angebot'); }
{ const S = neu(3); S.swear('knut'); S.place('wache', 1, ...(() => { for (let c = 0; c < 40; c++) for (let r = 0; r < 40; r++) if (G.canPlace(c, r)) return [c, r]; })()); let n = 0, neue = [];
  while (S.phase !== 'lost' && n++ < 12) { C.vor(S); S.startWave(); let i = 0; while (S.phase === 'fight' && i++ < 60000) S.step(1 / 60); neue.push(...C.nach(S)); if (S.phase === 'bless') S.chooseBlessing(null); }
  ok(S.phase === 'lost', 'verloren'); const e = C.ende(S, false); ok(/Wolfsrudel/.test(e.text) && /Schwur/.test(e.text) && !/undefined|NaN/.test(e.text), e.text); C.ende(S, false); ok(C.runs.length === 1, 'ein Run, ein Eintrag'); console.log(e.text); }
{ const S = neu(9, 'toten'); S.swear('walburga'); C.vor(S); S.wave = 10; S.phase = 'won'; const t = C.nach(S); ok(t.includes('sieg') && t.includes('toten') && t.includes('welle5') && t.includes('mauer') && !t.includes('wolf'), t.join()); ok(!C.nach(S).length, 'nur einmal'); const e = C.ende(S, true); ok(e.taten.length === t.length && !/undefined|NaN/.test(e.text), 'Taten am Ende'); ok(C.erbe().join() === 'knappe' && C.schwuere().includes('namenlos') && !C.schwuere().includes('balduin'), 'frei'); console.log(e.text); }
ok(JSON.parse(box['ahnenwacht.chronik']).runs.length === 2, 'gespeichert'); console.log('chronik: bestanden');
