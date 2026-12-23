// Laden: wächst die Ware mit den Wellen, stimmen Preis und Lieferung?
const { ok, done, C } = require('./common.js'), M = C.MARKET;
const kind = (S, x) => { const o = S.offer(x); return G.CLASSES[o.key] ? (o.lvl > 1 ? 'lvl2' : 'eins') : o.lvl > 1 ? 'fuse2' : 'fuse'; };
const share = w => { const n = { eins: 0, lvl2: 0, fuse: 0, fuse2: 0 }; for (let s = 1; s <= 300; s++) { const S = G.createGame({ seed: s }); S.wave = w; S.rollShop(); for (const x of S.shop) n[kind(S, x)] += 1 / 1500; } return n; };
const a = share(3), b = share(5), c = share(10), d = share(20);
ok(a.eins > .999, 'Welle 3 nur einfache Trupps'); ok(b.lvl2 > .1 && !b.fuse && !b.fuse2, 'Welle 5: Stufe 2, keine Fusion'); ok(c.fuse > .08 && !c.fuse2 && c.lvl2 > b.lvl2, 'Welle 10: Fusionen'); ok(d.fuse2 > .08 && d.eins > .05 && d.eins < c.eins, 'Welle 20: Fusionen Stufe 2');
console.log('Anteile Welle 5/10/20:', [b, c, d].map(n => Object.values(n).map(x => Math.round(x * 100)).join(' ')).join(' | '));
for (const k of Object.keys(M)) for (let s = 1; s <= 20; s++) { const S = G.createGame({ seed: s }); S.wave = M[k].FROM; S.rollShop(true); ok(S.shop.some(x => kind(S, x) === k), 'neue Ware fehlt ' + k); }
for (const [x, key, lvl, cost] of [['imker', 'imker', 1, 3], ['imker:2', 'imker', 2, 5], [Object.keys(G.FUSIONS)[0] + ':1', Object.keys(G.FUSIONS)[0], 1, 10], [Object.keys(G.FUSIONS)[0] + ':2', Object.keys(G.FUSIONS)[0], 2, 20]]) {
  const S = G.createGame({ seed: 2 }); S.shop[0] = x; S.gold = cost - 1; ok(S.buy(0).err && S.shop[0] === x, 'zu wenig Gold ' + x); S.gold = cost; ok(S.buy(0).ok && S.gold === 0 && S.shop[0] === null, 'Kauf ' + x);
  const u = S.bench[0]; ok(u.key === key && u.lvl === lvl && S.value(u) <= cost, 'Lieferung ' + x); const T = G.createGame({ seed: 7 }); S.shop[1] = x; ok(T.load(S.save()) && T.shop[1] === x, 'Speichern ' + x);
}
{ const S = G.createGame({ seed: 4 }); S.wave = 20; S.banned = 'imker'; for (let i = 0; i < 200; i++) { S.rollShop(); ok(!S.shop.some(x => G.parts(S.offer(x).key).includes('imker')), 'verbannte Klasse im Laden'); } }
done('Laden');
