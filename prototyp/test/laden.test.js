// Laden: wächst die Ware mit den Wellen, stimmen Preis und Lieferung?
const { ok, done, C } = require('./common.js'), M = C.MARKET; require('../js/netz-regeln.js');
const kind = (S, x) => { const o = S.offer(x); return G.CLASSES[o.key] ? (o.lvl > 1 ? 'lvl2' : 'eins') : o.lvl > 1 ? 'fuse2' : 'fuse'; };
const share = w => { const n = { eins: 0, lvl2: 0, fuse: 0, fuse2: 0 }; for (let s = 1; s <= 300; s++) { const S = G.createGame({ seed: s }); S.wave = w; S.rollShop(); for (const x of S.shop) n[kind(S, x)] += 1 / 1500; } return n; };
const a = share(3), b = share(7), c = share(12), d = share(20);
ok(a.eins > .999, 'Welle 3 nur einfache Trupps'); ok(b.lvl2 > .1 && !b.fuse && !b.fuse2, 'Welle 7: Stufe 2, keine Fusion'); ok(c.fuse > .06 && !c.fuse2 && c.lvl2 > b.lvl2, 'Welle 12: Fusionen'); ok(d.fuse2 > .05 && d.eins > .05 && d.eins < c.eins, 'Welle 20: Fusionen Stufe 2');
console.log('Anteile Welle 7/12/20:', [b, c, d].map(n => Object.values(n).map(x => Math.round(x * 100)).join(' ')).join(' | '));
ok(C.CLASS_COST[1] >= 2 * C.CLASS_COST[0] && C.FUSION_COST[0] >= 4 * C.CLASS_COST[0] && C.FUSION_COST[1] >= 2 * C.FUSION_COST[0], 'starke Ware nie billiger als selbst kombiniert');
for (const k of Object.keys(M)) for (let s = 1; s <= 20; s++) { const S = G.createGame({ seed: s }); S.wave = M[k].FROM; S.rollShop(true); ok(S.shop.some(x => kind(S, x) === k), 'neue Ware fehlt ' + k); }
for (const [x, key, lvl, cost] of [['imker', 'imker', 1, 3], ['imker:2', 'imker', 2, 6], [Object.keys(G.FUSIONS)[0] + ':1', Object.keys(G.FUSIONS)[0], 1, 13], [Object.keys(G.FUSIONS)[0] + ':2', Object.keys(G.FUSIONS)[0], 2, 26]]) {
  const S = G.createGame({ seed: 2 }); S.shop[0] = x; S.gold = cost - 1; ok(S.buy(0).err && S.shop[0] === x, 'zu wenig Gold ' + x); S.gold = cost; ok(S.buy(0).ok && S.gold === 0 && S.shop[0] === null, 'Kauf ' + x);
  const u = S.bench[0]; ok(u.key === key && u.lvl === lvl && S.value(u) <= cost, 'Lieferung ' + x); const T = G.createGame({ seed: 7 }); S.shop[1] = x; ok(T.load(S.save()) && T.shop[1] === x, 'Speichern ' + x);
}
{ const S = G.createGame({ seed: 4 }); S.wave = 20; S.banned = 'imker'; for (let i = 0; i < 200; i++) { S.rollShop(); ok(!S.shop.some(x => G.parts(S.offer(x).key).includes('imker')), 'verbannte Klasse im Laden'); } }
// Einfrieren: hält genau einen Wellenwechsel, füllt Lücken, übersteht Speichern, Verbanntes fliegt raus
{ const neu = s => { const S = G.createGame({ seed: s }); S.wave = 5; S.rollShop(); return S; }, welle = S => { S.phase = 'won'; S.goOn(); };
  for (let s = 1; s <= 30; s++) {
    const S = neu(s); S.gold = 99; ok(!G.TAT(S, 0, 'eis', [true]).err && S.eis, 'einfrieren'); ok(S.gold === 99, 'kostenlos'); S.buy(2); const vor = S.shop.slice(); ok(S.eis, 'Kauf taut nicht auf');
    const T = G.createGame({ seed: s }); ok(T.load(S.save()) && T.eis, 'Eis gespeichert'); welle(S); ok(S.shop.every((x, i) => i === 2 ? !!x : x === vor[i]), 'Angebote bleiben'); const nach = S.shop.join(); S.chooseBlessing(null); ok(!S.eis && S.shop.join() === nach, 'taut danach auf'); welle(S); ok(S.shop.join() !== nach, 'nächste Welle neu');
  }
  { const S = neu(3); S.frieren(true); S.gold = 9; S.reroll(); ok(!S.eis, 'Würfeln taut auf'); S.shop.fill(null); ok(G.TAT(S, 0, 'eis', [true]).err && !S.eis, 'leerer Laden'); ok(G.TAT(S, 0, 'eis', ['x']).err, 'Unsinn abgelehnt'); }
  { const S = neu(4); S.frieren(true); const alt = S.shop.slice(); welle(S); S.addBlessing('namenlos_k'); ok(S.banned && S.shop.every((x, i) => G.parts(S.offer(x).key).includes(S.banned) ? false : x === alt[i] || G.parts(S.offer(alt[i]).key).includes(S.banned)), 'Verbanntes ersetzt, Rest bleibt'); }
}
done('Laden');
