const { C, ok, run, verbose, done, FRONT, BACK, cell, put } = require('./common.js');
// Jeder Segen muss messbar wirken. Kampfsegen: weniger Durchbruch als derselbe Trupp ohne Segen, gemittelt über viele Wellen.
const HILL = cell('hoehe').find(([c]) => c > 10 && c < 15); // Kuppe über der Nordstraße
const TEAM = cls => [['wache', ...FRONT[0]], [cls, ...FRONT[1]], [cls, ...HILL], [cls, 16, 8], ['bogen', ...BACK[0]], ['speer', ...FRONT[2]], ['alch', ...BACK[1]]];
function fight(ids, cls = 'bogen') {
  let leak = 0, gold = 0;
  for (const w of [3, 4, 5, 6]) for (let s = 0; s < 20; s++) {
    const S = G.createGame({ sandbox: true, seed: s + 1, ancestor: { name: 'X', cls: 'wache', wave: 3 } }); S.wave = w; S.gold = 30;
    TEAM(cls).forEach(([k, c, r]) => put(S, k, 2, c, r)); ids.forEach(S.addBlessing); S.startWave({ pluen: 5, wolf: 2, schuetz: 2, wieder: 2 }); run(S);
    ok(S.phase === 'prep', ids + ' Welle endet nicht'); leak += S.leaked; gold += S.gold - 30;
  }
  return { leak: leak / 80, gold: gold / 80 };
}
const [part, parts] = [+process.argv[2] || 0, +process.argv[3] || 1]; // Teil i von n, damit es parallel läuft
const base = {}, eff = [], GOLD = ['knut_k', 'duo_gold'], PREP = ['knut_a', 'zwilling_a', 'zwilling_u'];
for (const id of [...Object.keys(G.BLESSINGS), 'ahne'].filter((_, i) => i % parts === part)) {
  if (PREP.includes(id)) continue;
  const cls = (G.BLESSINGS[id] || {}).cls || 'wache', b = base[cls] = base[cls] || fight([], cls), f = fight([id], cls);
  eff.push({ id, cls, ohne: +b.leak.toFixed(1), mit: +f.leak.toFixed(1), gold: +f.gold.toFixed(1) });
  ok(GOLD.includes(id) ? f.gold > 1 : f.leak < b.leak * .97, id + ' wirkt nicht messbar');
}
if (verbose) console.table(eff);
{
  const S = G.createGame({ seed: 5 }); S.addBlessing('knut_a'); put(S, 'bogen', 3, ...BACK[0]); put(S, 'bogen', 3, ...BACK[1]); S.gold = 17; S.startWave({ pluen: 1 }); run(S); ok(S.earned === C.income(1) + 5, 'knut_a Zins');
  const Z = G.createGame({ seed: 5 }); Z.addBlessing('zwilling_a'); let n = 0; for (let i = 0; i < 300; i++) { Z.gold = 3; Z.shop[0] = 'bogen'; if (Z.buy(0).copy) n++; Z.bench.fill(null); } ok(n > 35 && n < 90, 'zwilling_a Kopien: ' + n);
  Z.addBlessing('zwilling_u'); Z.combine(Z.bench[0] = Z.makeUnit('bogen', 2), Z.bench[1] = Z.makeUnit('assa', 2)); ok(Z.bench[0].key === 'bogen' && Z.bench[0].lvl === 1, 'zwilling_u Rest');
  Z.addBlessing('namenlos_a'); ok(Z.castle === 80, 'namenlos_a Preis'); Z.addBlessing('namenlos_a'); ok(Z.castle === 80, 'namenlos_a nur einmal');
}
done('Segen der Geister');
