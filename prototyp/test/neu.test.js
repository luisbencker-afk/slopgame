// Zustände und Fallen aus acts-neu.js, Aufgebot aus sim.js
const { ok, done, put, FRONT, BACK, run } = require('./common.js');
const day = G.isNight, box = (seed = 3) => { const S = G.createGame({ sandbox: true, seed }); return S; };
const wait = (S, t) => { for (let i = 0; i < t * 30; i++) S.step(1 / 30); };
const field = (key, comp = { pluen: 1 }, lvl = 1) => { const S = box(); const u = put(S, key, lvl, 14, 8); S.startWave(comp); S.step(1 / 30); return { S, u }; };
const foe = (S, key, x, z) => { const e = S.spawn(key, x, z); e.hp = e.maxHp = 1e5; return e; };

{ const { S } = field('falle'); ok(S.traps.length >= 2, 'Fallen liegen nicht von Beginn an'); for (const t of S.traps) ok(!G.blocked(t.x | 0, t.z | 0), 'Falle im Fels');
  const t = S.traps[0]; t.wait = 0; const e = foe(S, 'pluen', t.x, t.z); S.step(1 / 30); ok(e.root > 0 && e.hp < e.maxHp, 'Fangeisen hält nicht fest'); const x = e.x, z = e.z; wait(S, .5); ok(Math.hypot(e.x - x, e.z - z) < .3, 'Gefangener läuft weiter');
  const t2 = S.traps.find(q => !q.sprung); if (t2) { t2.wait = 0; const f = foe(S, 'kraehe', t2.x, t2.z); f.spd = 0; S.step(1 / 30); ok(!t2.sprung || S.enemies.some(q => !q.fly && Math.hypot(q.x - t2.x, q.z - t2.z) < 1.2), 'Flieger löst Falle aus'); } }
{ const { S, u } = field('alch+falle'); const l = S.traps.filter(t => t.kind === 'fass'); ok(l.length >= 3, 'Fässer fehlen'); l[1].x = l[0].x + 1.5; l[1].z = l[0].z; l.forEach(t => t.wait = 0); foe(S, 'pluen', l[0].x, l[0].z); wait(S, .6); ok(l[0].sprung && l[1].sprung, 'Kettenexplosion'); }
{ const { S, u } = field('alch+floete'); const e = foe(S, 'pluen', 11, 9), b = foe(S, 'koloss', 11, 7); wait(S, 1.6); ok(e.sleep > 0, 'schläft nicht'); ok(!(b.sleep > 0), 'Große schlafen ein'); }
{ const S = box(), u = put(S, 'assa', 1, 14, 8); S.startWave({ pluen: 1 }); const e = foe(S, 'pluen', 12, 9); e.sleep = 5; e.armor = 0; const h = e.hp; S.ACT.wache.act(u, e); const a = h - e.hp; S.ACT.wache.act(u, e); ok(Math.abs(a / (h - a - e.hp) - 2) < .01, 'Schlafende nehmen beim ersten Treffer nicht doppelt'); ok(!e.sleep, 'wacht nicht auf'); }
{ const { S, u } = field('floete'); const e = foe(S, 'pluen', 11, 9), b = foe(S, 'koloss', 11, 7); u.cd = 0; S.step(1 / 30); ok(e.lure > 0 && !(b.lure > 0), 'Flöte lockt falsch'); const d = Math.hypot(e.x - u.x, e.z - u.z); wait(S, .6); ok(Math.hypot(e.x - u.x, e.z - u.z) < d, 'läuft nicht nach'); }
{ const { S, u } = field('floete+licht'); const e = foe(S, 'pluen', 11, 9), x = e.x; u.cd = 0; S.step(1 / 30); wait(S, 1.5); ok(e.x < x, 'schlafwandelt nicht zurück'); }
{ const { S, u } = field('wache+floete'); const e = foe(S, 'pluen', 11.5, 9); wait(S, .2); ok(e.taunt === u && u.guard > 0, 'Hofnarr verspottet nicht'); }
for (const n of [0, 1]) { G.isNight = () => n; const { S, u } = field('licht'); const e = foe(S, 'pluen', 11, 9); u.cd = 0; S.step(1 / 30); ok(Math.abs(e.litF - .14 * (n + 1)) < 1e-9, 'Licht ' + (n ? 'nachts' : 'tags') + ' ' + e.litF); }
G.isNight = day; ok([3, 4, 9, 10, 16].every(G.isNight) && ![1, 2, 5, 6, 7, 8].some(G.isNight), 'Nachtwellen');
// niemand bleibt ewig gefangen
{ const S = box(); for (const [k, i] of [['falle+licht', 0], ['alch+floete', 1], ['floete+licht', 2], ['falle+floete', 3]]) put(S, k, 3, ...BACK[i]); S.startWave({ schild: 6, koloss: 2 }); ok(run(S, 150) < 149, 'Patt durch Dauerlähmung'); }

// Aufgebot
const seen = {}; for (let s = 1; s <= 200; s++) { const S = G.createGame({ seed: s, ancestor: s % 2 ? { cls: 'imker', name: 'X', wave: 3 } : null }), p = S.pool; ok(p.length === G.ROSTER && new Set(p).size === p.length, 'Aufgebot ' + p); ok(p.includes('wache') || p.includes('speer'), 'keine Front'); if (s % 2) ok(p.includes('imker'), 'Ahnenklasse fehlt'); p.forEach(k => seen[k] = 1);
  S.wave = 20; for (let i = 0; i < 5; i++) { S.rollShop(); for (const x of S.shop) ok(G.parts(S.offer(x).key).every(k => p.includes(k)), 'Ware außerhalb des Aufgebots: ' + x); } }
ok(Object.keys(seen).length === G.CLASS_KEYS.length, 'Klasse kommt nie vor');
{ const A = G.createGame({ seed: 7 }), B = G.createGame({ seed: 8 }), d = JSON.parse(A.save()); ok(B.load(A.save()) && B.pool.join() === A.pool.join(), 'Aufgebot wird nicht gespeichert'); delete d.pool; ok(B.load(JSON.stringify(d)) && B.pool.length === 8 && !B.pool.includes('licht'), 'alter Stand'); }
done('Neue Klassen und Aufgebot');
