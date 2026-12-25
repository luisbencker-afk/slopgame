// Heere für Winter, Sumpf und Ruinen (heere-neu.js): Auslosung nach Ort, eigene Regeln der Gegner, zweite Phase, Endlos-Modus, Laden
const { put, C, ok, done, bot, FRONT, BACK } = require('./common.js');
const NEU = ['winter', 'sumpf', 'ruinen'], spiel = (heer, o = {}) => { const S = G.createGame({ seed: 3, heer, ...o }); S.swear('ohne'); return S; };
const lauf = (S, bis, max = 9000) => { const alle = []; for (let i = 0; i < max && S.phase === 'fight'; i++) { S.castle = S.castleMax; S.step(1 / 60); alle.push(...S.fx.splice(0)); if (bis && bis(S)) return alle; } return alle; };
// Welle aus einem Gegner, der gleich vor dem Trupp u steht
const vor = (S, key, u) => { S.startWave({ [key]: 1 }); lauf(S, s => s.enemies.length); const e = S.enemies[0]; e.x = u.x - .9; e.z = u.z; return e; };
{ // Auslosung: jedes Heer nur an seinem Ort, im Wald dieselben drei wie bisher
  const zieh = ort => { G.ORT = ort; const l = Array.from({ length: 60 }, (_, i) => G.createGame({ seed: i, heer: true }).heer); delete G.ORT; return l; };
  const wald = zieh(); ok(String([...new Set(wald)].sort()) === 'legion,toten,wolf' && String(zieh('wald')) === String(wald), 'Wald'); ok(wald.every((h, i) => h === ['wolf', 'toten', 'legion'][G.mulberry(i + 60606)() * 3 | 0]), 'Wald wie früher');
  for (const o of NEU) ok(zieh(o).every(h => G.HEERE[h].ort === o), o); ok(zieh('mond').every(h => !G.HEERE[h].ort), 'unbekannter Ort: die alten');
}
for (const k of NEU) { // Daten
  const H = G.HEERE[k], arten = new Set(H.waves.flatMap(w => Object.keys(w))); ok(H.waves.length === C.WAVES && H.waves[9][H.boss] === 1 && G.ENEMIES[H.boss].boss && G.BOSS[H.boss], k); ok([...arten].every(e => G.ENEMIES[e] && (!G.ENEMIES[e].ort || G.ENEMIES[e].ort === k)), k + ': nur passende Gegner'); ok([...arten].filter(e => G.ENEMIES[e].ort === k).length === 3 && H.desc && H.fall && H.kam.length === 3, k + ': drei eigene Figuren');
}
for (const H of ['wolf', 'toten', 'legion']) ok(G.HEERE[H].waves.every(w => Object.keys(w).every(e => !G.ENEMIES[e].ort)), H + ' ohne die neuen');
{ // Frostgänger: Getroffene greifen langsamer an, das vergeht wieder
  const klamm = () => { const S = spiel('winter'), U = FRONT.map(p => put(S, 'wache', 3, ...p)); S.startWave({ frostg: 1 }); lauf(S, s => s.enemies.length); const e = S.enemies[0]; e.maxHp = e.hp = 1e6; lauf(S, () => U.some(u => u.kalt > 0)); const u = U.find(u => u.kalt > 0); for (const o of U) if (o !== u) { o.alive = false; o.out = true; } u.maxHp = u.hp = 1e6; return [S, u, e]; };
  const n = [0, 1].map(i => { const [S, u, e] = klamm(); if (i) { e.kaelte = 0; u.kalt = 0; } const d = u.done; lauf(S, null, 1500); return u.done - d; }); ok(n[0] < n[1] * .85 && n[0] > n[1] * .5, 'klamm: weniger Schaden ' + n);
  const [S, u, e] = klamm(); e.kaelte = 0; lauf(S, () => !(u.kalt > 0), 400); ok(!(u.kalt > 0), 'vergeht');
}
{ // Eisluchs: setzt genau einmal über die Front, landet dahinter auf freiem Grund
  const S = spiel('winter'), W = FRONT.slice(0, 5).map(p => put(S, 'wache', 3, ...p)); S.startWave({ luchs: 3 }); const f = lauf(S, s => s.fx.length > 390, 2400).filter(x => x.t === 'satz'); ok(f.length >= 1 && f.length <= 3, 'Sätze: ' + f.length); ok(f.every(x => x.x2 > x.x + 1 && !G.blocked(x.x2 | 0, x.z2 | 0) && W.every(u => Math.hypot(u.x - x.x2, u.z - x.z2) >= C.TOUCH)), 'landet frei dahinter');
}
{ // Moorleiche: Lache schadet, solange sie steht
  const S = spiel('sumpf'), u = put(S, 'speer', 3, ...FRONT[0]); const e = vor(S, 'leiche', u); u.maxHp = u.hp = 1e5; e.hp = .01; e.burn = { dps: 99, t: 3 }; S.spawn('pluen', 1, 6.5).spd = 0; lauf(S, s => s.lachen.length); ok(S.lachen.length === 1, 'Lache'); const hp = u.hp, near = Math.hypot(S.lachen[0].x - u.x, S.lachen[0].z - u.z) <= S.lachen[0].r; ok(near, 'liegt an der Front'); lauf(S, null, 200); ok(u.hp < hp, 'schadet'); lauf(S, s => !s.lachen.length, 400); ok(!S.lachen.length, 'trocknet'); const h2 = u.hp; lauf(S, null, 100); ok(u.hp >= h2, 'danach nicht mehr');
}
{ // Blutunke heilt sich beim Treffen
  const S = spiel('sumpf'), u = put(S, 'wache', 1, ...FRONT[0]); u.s.dmg = 0; const e = vor(S, 'unke', u); u.s.dmg = 0; e.hp = e.maxHp * .5; const hp = e.hp; lauf(S, () => e.hp > hp, 3000); ok(e.hp > hp && e.hp <= e.maxHp, 'trinkt');
}
{ // Steinwächter zerfällt in zwei Brocken, die bringen Knut kein Gold und zerfallen nicht weiter
  const S = spiel('ruinen'); put(S, 'wache', 3, ...FRONT[0]); S.startWave({ steinw: 1 }); lauf(S, s => s.enemies.some(e => e.x > 5)); S.enemies[0].hp = .01; S.enemies[0].burn = { dps: 99, t: 3 }; lauf(S, s => s.enemies.some(e => e.key === 'brocken')); const b = S.enemies.filter(e => e.key === 'brocken'); ok(b.length === 2 && b.every(e => !e.sold && !e.zerfall && !G.blocked(e.x | 0, e.z | 0)) && S.phase === 'fight', 'zwei Brocken'); for (const e of b) { e.hp = .01; e.burn = { dps: 99, t: 3 }; } lauf(S, null, 60); ok(S.phase !== 'fight', 'danach ist Schluss');
}
{ // Aschepriester heilt andere, nicht sich
  const S = spiel('ruinen'); put(S, 'wache', 3, 20, 8); S.startWave({ steinw: 1, priester: 1 }); lauf(S, s => s.enemies.length === 2); const [a, p] = ['steinw', 'priester'].map(k => S.enemies.find(e => e.key === k)); a.spd = p.spd = 0; a.x = p.x = 5; a.z = 6; p.z = 7.8; a.hp = a.maxHp * .5; p.hp = p.maxHp * .5; const hp = a.hp, php = p.hp; const f = lauf(S, null, 200); ok(a.hp > hp && p.hp === php && a.eifer > 0 && f.some(x => x.t === 'segnen'), 'segnet'); const h = a.hp; p.hp = .01; p.burn = { dps: 99, t: 3 }; lauf(S, null, 400); ok(a.hp === h && !(a.eifer > 0), 'fällt er, ist Schluss');
}
const mitBoss = (heer, trupps = [FRONT[0]]) => { const S = spiel(heer); S.wave = 10; const U = trupps.map(p => put(S, 'wache', 3, ...p)); S.startWave({ [G.HEERE[heer].boss]: 1 }); lauf(S, s => s.enemies.some(e => e.boss && e.x > 9)); const e = S.enemies.find(e => e.boss); e.sum = 999; e.hp = e.maxHp * .45; return [S, e, U]; };
{ // Winterwitwe: friert die nächsten drei ein, der Schildwall bewahrt davor
  for (const wall of [0, 1]) {
    const [S, e, U] = mitBoss('winter', FRONT.slice(0, 4)); for (const u of U) { u.maxHp = u.hp = 1e6; } lauf(S, () => e.phase === 1); ok(e.ziele.length === 3 && new Set(e.ziele).size === 3, 'drei Ziele stehen fest'); const z = [...e.ziele]; if (wall) ok(S.wirken(0, 'schild', z[0].x, z[0].z).ok, 'Wall'); lauf(S, () => e.phase === 2);
    ok((z[0].frost > 0) === !wall, wall ? 'Wall hält das Eis ab' : 'eingefroren'); if (wall) continue; ok(U.filter(u => u.frost > 0).length === 3, 'genau drei'); const d = z.map(u => u.done); lauf(S, null, 280); ok(z.every((u, i) => u.done === d[i]), 'Eingefrorene handeln nicht'); lauf(S, null, 40); ok(z.every(u => !(u.frost > 0)), 'taut nach fünf Sekunden');
  }
}
{ // Dreizüngige: vier Nester beim Ruf, daraus Blutunken; ihr Tod bricht es ab
  const [S, e] = mitBoss('sumpf'); lauf(S, () => e.phase === 1); ok(e.graeber.length === 4 && e.graeber.every(p => !G.blocked(p.x | 0, p.z | 0)), 'Nester'); const n = S.enemies.filter(o => o.key === 'unke').length, f0 = lauf(S, () => e.phase === 2); ok(f0.filter(x => x.t === 'brut').length === 4 && S.enemies.filter(o => o.key === 'unke').length === n + 4, 'vier schlüpfen');
  const [T, f] = mitBoss('sumpf'); lauf(T, () => f.phase === 1); f.hp = .01; f.burn = { dps: 99, t: 3 }; ok(!lauf(T).some(x => x.t === 'brut'), 'Tod bricht es ab');
}
{ // König ohne Mauern: beschießt die Burg, bis er fällt
  const [S, e, [u]] = mitBoss('ruinen'); u.maxHp = u.hp = 1e6; e.maxHp *= 1e3; e.hp = e.maxHp * .4; lauf(S, () => e.phase === 2); const burg = S.castleMax, B = G.BOSS.mauerlos; S.castle = burg; let n = 0; for (let i = 0; i < 60 * 9; i++) { S.step(1 / 60); n += S.fx.splice(0).filter(f => f.t === 'castle').length; } ok(n >= 2 && n <= 3 && S.castle === burg - n * B.DMG, 'Treffer: ' + n + ', Burg ' + S.castle);
  e.hp = .01; e.burn = { dps: 99, t: 3 }; S.spawn('pluen', 1, 6.5).spd = 0; for (let i = 0; i < 120; i++) S.step(1 / 60); const c = S.castle; for (let i = 0; i < 600; i++) S.step(1 / 60); ok(S.castle === c && !S.brocken.length, 'fällt er, hört es auf');
}
for (const k of NEU) { // nach der Welle ist nichts davon übrig; Laden; Endlos-Modus mit eigenen Gegnern und Anführern
  const S = spiel(k); for (const p of [...FRONT, ...BACK]) put(S, 'speer', 3, ...p); S.wave = 9; S.startWave(); lauf(S); ok(S.phase === 'bless' && !S.lachen.length && !S.brocken.length && S.units.every(u => !u.frost && !u.kalt), k + ': aufgeräumt'); const T = G.createGame({ seed: 1 }); ok(T.load(S.save()) && T.heer === k, k + ': geladen');
  S.wave = 10; S.phase = 'won'; ok(S.goOn(), 'weiter'); S.chooseBlessing(null); T.load(S.save()); const alle = new Set(); for (let w = 11; w < 50; w++) { const c = S.composition(w); ok(JSON.stringify(c) === JSON.stringify(T.composition(w)) && Object.keys(c).some(e => G.ENEMIES[e].boss) === ((w - 10) % 3 === 0) && Object.values(c).every(n => n > 0), k + ' Welle ' + w); for (const e in c) alle.add(e); } ok(Object.keys(G.ENEMIES).filter(e => G.ENEMIES[e].ort === k && e !== 'brocken').every(e => alle.has(e)) && alle.has('koenig') && alle.has('wolf'), k + ': eigene und alte'); ok(![...alle].some(e => G.ENEMIES[e].ort && G.ENEMIES[e].ort !== k), k + ': keine fremden');
  let n = 0; for (let s = 1; s <= 8; s++) { const E = bot(s, 0, 1, { heer: k, schwur: 'ohne' }); ok(E.phase === 'lost', k + ' Endlos hängt'); n = Math.max(n, E.wave); } ok(n > 10, k + ': Endlos erreicht, Welle ' + n);
}
done('heere');
