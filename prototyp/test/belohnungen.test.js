// Bronze, Silber, Gold: Ablauf, Stapeln, Wirkung, Speichern. Dazu Gelände und Reichweite.
const { C, ok, run, verbose, done, cells, cell, FRONT, BACK, put } = require('./common.js');
const near = (a, b, m) => ok(Math.abs(a - b) < 1e-6, `${m}: ${a} statt ${b}`);
const fresh = (seed = 1, list = []) => { const S = G.createGame({ seed }); list.forEach(([k, l], i) => put(S, k, l, ...[...FRONT, ...BACK][i])); return S; };
const MIX = [['bogen', 1], ['wache', 1], ['assa', 2], ['speer', 2]];
const plain = cell('wiese').sort((a, b) => G.terrainAt(...a).range - G.terrainAt(...b).range);

// Ablauf
{
  const rank = {}; let stray = 0, loot = 0;
  for (let s = 1; s <= 150; s++) for (let w = 1; w < C.WAVES; w++) {
    const S = fresh(s, MIX); S.wave = w; S.castle = 100 - (s % 4) * 10; const full = S.castle === 100;
    S.wave = w + 1; const o = S.rollBlessings(), ranks = o.map(id => S.blessing(id).rank), ghosts = [3, 5, 8].includes(w);
    ok(o.length === 3 && new Set(o).size === 3, 'Drei verschiedene Angebote');
    ok(S.offerKind === (ghosts ? 'geister' : 'beute'), 'offerKind nach Welle ' + w);
    const gold = ranks.filter(r => r === 'gold').length; ok(ghosts ? gold === 3 : gold <= 1, 'Gold nach Welle ' + w);
    if (!ghosts) { loot++; stray += gold; rank[w] = (rank[w] || 0) + ranks.filter(r => r === 'silber').length; }
    if (full) ok(!o.includes('b_burg') && !o.includes('s_burg'), 'Heilung bei voller Burg');
    if (w === 9) ok(!o.includes('s_sold') && !o.includes('knut_a'), 'Sold ohne Nutzen');
    o.forEach(id => { const b = S.blessing(id); ok(b.name && b.desc && b.source && !/LINIE|undefined/.test(b.desc) && !!b.ghost === (b.rank === 'gold'), 'Beschreibung ' + id); });
  }
  ok(stray / loot > .05 && stray / loot < .16, 'Seltener Geist: ' + stray / loot); ok(rank[9] > rank[1] * 1.5, 'Silber wird häufiger');
  const S = fresh(); ok([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(w => (S.wave = w, S.nextGhost())).join() === '3,2,1,2,1,3,2,1,0,0', 'nextGhost');
  S.wave = 4; S.addBlessing('balduin_a'); let u = 0; for (let i = 0; i < 200; i++) if (S.rollBlessings().includes('balduin_u')) u++; ok(u > 0, 'Ultimativ nach einem Segen');
}
// Jede Belohnung wirkt
const stat = (S, k, f) => S.stats({ key: k, lvl: 1 })[f], base = fresh();
const LASTING = {
  b_leben: S => near(stat(S, 'wache', 'hp'), Math.round(G.CLASSES.wache.hp * 1.06), 'b_leben'), b_schaden: S => near(stat(S, 'bogen', 'dmg'), G.CLASSES.bogen.dmg * 1.06, 'b_schaden'),
  b_ruestung: S => { near(stat(S, 'wache', 'armor'), G.CLASSES.wache.armor + 2, 'b_ruestung'); near(stat(S, 'bogen', 'armor'), 0, 'b_ruestung nur Nahkampf'); },
  's_schaden:bogen': S => { near(stat(S, 'bogen+assa', 'dmg'), G.FUSIONS['bogen+assa'].dmg * 1.16, 's_schaden'); near(stat(S, 'wache', 'dmg'), G.CLASSES.wache.dmg, 's_schaden nur Linie'); },
  's_leben:wache': S => near(stat(S, 'wache', 'hp'), Math.round(G.CLASSES.wache.hp * 1.2), 's_leben'),
  s_reichweite: S => { near(stat(S, 'bogen', 'range'), G.CLASSES.bogen.range + 1, 's_reichweite'); ok(S.rangeAt('bogen', 1, ...plain[0]) > base.rangeAt('bogen', 1, ...plain[0]) + .9, 's_reichweite in rangeAt'); },
  s_tempo: S => near(stat(S, 'bogen', 'int'), G.CLASSES.bogen.int / 1.08, 's_tempo'),
  s_sold: S => { S.startWave({ pluen: 1 }); run(S); near(S.earned, C.income(1) + 2, 's_sold'); },
};
for (const [id, test] of Object.entries(LASTING)) { const S = fresh(2, [['bogen', 3], ['bogen', 3], ['wache', 3]]); S.addBlessing(id); S.addBlessing(id); ok(S.blessings.length === 2, id + ' stapelt'); test(S); }
{
  const once = (id, f, S = fresh(3, MIX)) => { f(S, () => S.addBlessing(id)); ok(!S.blessings.length, id + ' bleibt nicht liegen'); };
  once('b_gold', (S, go) => { const g = S.gold; go(); near(S.gold, g + 4, 'b_gold'); }); once('s_gold', (S, go) => { const g = S.gold; go(); near(S.gold, g + 8, 's_gold'); });
  once('b_burg', (S, go) => { S.castle = 50; go(); near(S.castle, 58, 'b_burg'); S.castle = 97; go(); near(S.castle, 100, 'b_burg Grenze'); }); once('s_burg', (S, go) => { S.castle = 50; go(); near(S.castle, 68, 's_burg'); });
  once('b_trupp', (S, go) => { go(); ok(S.bench.filter(Boolean).length === 1, 'b_trupp'); while (S.bench.includes(null)) go(); const g = S.gold; go(); near(S.gold, g + 3, 'b_trupp bei voller Reserve'); });
  once('s_drill', (S, go) => { const n = () => S.units.filter(u => u.lvl === 1).length; go(); near(n(), 1, 's_drill'); go(); near(n(), 0, 's_drill zweimal'); go(); });
  once('b_wurf', (S, go) => { go(); S.gold = 0; ok(S.freeRolls === 2 && S.reroll() && S.reroll() && S.gold === 0 && S.freeRolls === 0, 'Gratiswürfe ohne Gold'); ok(!S.reroll(), 'Ohne Gold kein dritter Wurf'); S.addBlessing('b_wurf'); S.gold = 5; S.reroll(); near(S.gold, 5, 'Gratis zuerst'); });
  ok(Object.keys(G.BOONS).length === 15, 'Jede Belohnung ist hier geprüft');
}
// Speichern mitten in der Auswahl, alte Stände, Entfernen
{
  const S = fresh(4, MIX); ['b_leben', 'b_leben', 's_leben:bogen', 'b_wurf'].forEach(S.addBlessing); S.phase = 'bless'; S.wave = 4; S.offers = S.rollBlessings();
  const T = G.createGame({ seed: 8 }); ok(T.load(S.save()) && T.phase === 'bless' && T.offerKind === 'geister' && T.freeRolls === 2 && T.offers.join() === S.offers.join() && T.blessings.length === 3, 'Auswahl gespeichert');
  near(T.units[0].maxHp, S.stats(S.units[0]).hp, 'Stapel gelten nach dem Laden'); T.chooseBlessing(T.offers[0]); ok(T.phase === 'prep' && T.blessings.length === 4, 'Wahl nach dem Laden');
  const old = JSON.parse(S.save()); delete old.offerKind; delete old.freeRolls; delete old.earned; delete old.lastReport; old.blessings = ['balduin_a', 'gibtsnicht']; old.offers = ['isolde_a', 'knut_a', 'weg'];
  const O = G.createGame({ seed: 9 }); ok(O.load(JSON.stringify(old)) && O.freeRolls === 0 && O.blessings.join() === 'balduin_a' && O.offers.length === 2, 'Alter Stand'); O.chooseBlessing('isolde_a'); O.startWave(); run(O); ok(O.phase !== 'fight', 'Alter Stand spielbar');
  S.dropBlessing('b_leben'); while (S.blessings.filter(b => b === 'b_leben').length < 1) S.addBlessing('b_leben'); ok(S.blessings.filter(b => b === 'b_leben').length === 1, 'Stapel verringern');
}
// Gelände: Anzeige gleich Wirkung
{
  const S = fresh(), top = cell('hoehe')[0], low = plain[0]; ok(S.rangeAt('bogen', 1, ...top) >= S.rangeAt('bogen', 1, ...low) * 1.2, 'Kuppe reicht weiter');
  for (const c of cells) { const t = G.terrainAt(...c), txt = t.lines.join(); ok((t.range > 1) === txt.includes('Reichweite') && (t.armor > 0) === txt.includes('Rüstung') && (t.heal > 0) === txt.includes('Heilt') && (t.dmg > 1) === txt.includes('Schaden'), 'Geländetext ' + c); }
  // Ein Trupp allein gegen Plünderer: überlebte Zeit und Restleben im Vergleich zu denselben Werten ohne Bonus
  const hold = (c, neutral) => { let hp = 0; for (let s = 1; s <= 12; s++) { const S = G.createGame({ sandbox: true, seed: s }), u = put(S, 'wache', 1, ...c); S.startWave({ pluen: 2 }); if (neutral) u.ground = { armor: 0, heal: 0 }; const e = []; for (let i = 0; i < 60; i++) S.step(1 / 30); S.enemies.forEach(x => { x.x = u.x - 1.8; x.z = u.z; }); for (let i = 0; i < 240 && S.phase === 'fight'; i++) { S.step(1 / 30); if (u.alive) hp += u.hp / u.maxHp; } } return hp; };
  for (const key of ['hoehe', 'deckung', 'burg', 'weg']) { const c = cell(key).find(([c, r]) => !G.blocked(c - 1, r + 1)); ok(c, 'Geländeart fehlt: ' + key); if (c) { const a = hold(c), b = hold(c, true); if (verbose) console.log(key, c, 'mit', Math.round(a), 'ohne', Math.round(b)); ok(a > b * 1.01, key + ' wirkt nicht'); } }
  // Bogenschütze sechs Spalten hinter der Front, auf ebener Wiese
  const flat = plain.find(([c, r]) => c >= C.BUILD_MAX - 5 && c <= C.BUILD_MAX - 2 && !G.blocked(c - 6, r)); ok(flat, 'Wiese hinten');
  const B = G.createGame({ sandbox: true, seed: 1 }), u = put(B, 'bogen', 1, ...flat); B.startWave({ pluen: 1 }); for (let i = 0; i < 30; i++) B.step(1 / 30);
  let far = 0; for (let i = 0; i < 90 && B.enemies.length; i++) { const e = B.enemies[0]; e.x = u.x - 6; e.z = u.z; e.hp = e.maxHp = 9999; B.step(1 / 30); } far = u.done; ok(far > 20, 'Hinterer Schütze trifft sechs Felder vor sich: ' + far);
}
done('Belohnungen und Gelände');
