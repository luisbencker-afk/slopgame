const { C, ok, run, done, FRONT, BACK, cells, put } = require('./common.js');
// Bewegen, Aufwerten, Fusionieren, Speichern
{
  const S = G.createGame({ seed: 1 }), mk = (k, l, i) => (S.bench[i] = S.makeUnit(k, l)), at = (c, r) => ({ c, r });
  const a = mk('bogen', 1, 0), b = mk('bogen', 1, 1); S.move(a, { bench: 1 }); ok(b.lvl === 2 && !S.bench[0], 'Aufwerten');
  const c = mk('assa', 2, 2); S.move(b, at(15, 6)); const r = S.move(c, at(16, 7)); ok(r.res && r.res.key === 'bogen+assa' && S.units.length === 1 && b.c === 15 && b.r === 6, 'Fusion, auch auf dem unteren rechten Feld des Trupps');
  ok(b.x === 16 && b.z === 7, 'Mitte der Stellfläche'); for (const [x, y] of [[15, 6], [16, 6], [15, 7], [16, 7]]) ok(S.unitAt(x, y) === b, 'unitAt deckt vier Felder'); ok(!S.unitAt(14, 6) && !S.unitAt(17, 7), 'unitAt daneben');
  const rock = G.ROCKS.find(([x, y]) => [-1, 0, 1].every(i => [-1, 0, 1].every(j => !G.canPlace(x + i, y + j)))); if (rock) ok(S.move(b, at(...rock)).err, 'Fels blockiert'); ok(S.move(b, at(0, 4)).err, 'Waldrand gesperrt');
  ok(!G.canPlace(G.ROCKS[0][0] - 1, G.ROCKS[0][1]), 'canPlace prüft alle vier Felder');
  ok(!S.place('wache', 1, 16, 7) && !S.place('wache', 1, 14, 5), 'Überlappen verboten');
  const w = mk('wache', 1, 3); const n = S.snap(w, 16, 5); ok(n && Math.abs(n.c - 16) < 2 && Math.abs(n.r - 5) < 2 && (Math.abs(n.c - 15) > 1 || Math.abs(n.r - 6) > 1), 'Einrasten neben dem Nachbarn'); ok(S.snap(w, 18, 8).c === 18, 'Freier Platz bleibt'); ok(!S.snap(w, 15, 6), 'Genau auf einem Trupp ist kein Platz');
  ok(S.move(b, at(16, 6)).ok && b.c === 16, 'Um ein Feld verschieben, eigene Fläche zählt nicht'); S.move(b, at(15, 6));
  S.move(w, at(16, 7)); ok(S.bench[3] === b && S.units[0] === w && w.c === 15 && w.r === 6, 'Tauschen mit der Reserve');
  const v = put(S, 'speer', 1, 18, 8); S.move(v, at(15, 6)); ok(v.c === 15 && v.r === 6 && w.c === 18 && w.r === 8, 'Tauschen auf dem Feld');
  const T = G.createGame({ seed: 2 }); ok(T.load(S.save()) && T.units.length === 2 && T.units.some(u => u.key === 'wache' && u.c === 18) && T.bench[3].key === 'bogen+assa', 'Speichern');
  const bad = x => { const d = JSON.parse(S.save()); x(d); return !G.createGame().load(JSON.stringify(d)); }; ok(bad(d => d.v = 1) && bad(d => d.units[1][2] = d.units[0][2] + 1 - 0 * (d.units[1][3] = d.units[0][3])) && bad(d => d.units[0][2] = 0), 'Unpassende Stände werden verworfen');
  T.shop[1] = null; const U = G.createGame({ seed: 9 }); U.load(T.save()); ok(JSON.stringify(U.shop) === JSON.stringify(T.shop) && U.save() === T.save(), 'Laden übernimmt die Angebote');
  const before = T.save(); T.startWave({ pluen: 4 }); for (let i = 0; i < 900 && T.phase === 'fight'; i++) T.step(1 / 30); T.phase === 'fight' && ok(T.save() === before, 'Speichern in der Welle liefert den Stand davor');
  T.castle = 0; T.phase = 'lost'; ok(!G.createGame().load(T.save()) && !G.createGame().load('kaputt'), 'Verlorene oder kaputte Stände werden abgelehnt');
}

// Einzelne Mechaniken
{
  const duel = (list, comp, sec, each) => { const S = G.createGame({ sandbox: true, seed: 4 }); list.forEach(a => put(S, ...a)); S.startWave(comp); for (let i = 0; i < sec * 30 && S.phase === 'fight'; i++) { S.step(1 / 30); if (each) each(S); } return S; };
  let shot = 0; duel([['bogen', 1, 18, 8]], { koloss: 2 }, 40, S => { const m = S.enemies[1]; if (m && m.alive) { m.mark = 9; S.enemies[0].x = Math.max(S.enemies[0].x, 13); m.x = Math.max(m.x, 12); S.fx.forEach(f => { if (f.t === 'shot' && f.tgt === m) shot++; }); } S.fx.length = 0; }); ok(shot > 5, 'Markierte zuerst: ' + shot);
  const H = duel([['speer+imker', 1, 15, 6], ['wache+alch', 1, 16, 10], ['alch+glocke', 1, 16, 8]], { pluen: 14 }, 60); ok(H.procs['speer+imker'] > 0, 'Verklebt mit Feuer läuft durch');
  const O = duel([['alch+toten', 1, 15, 6], ['bogen+toten', 1, 18, 6], ['imker+toten', 1, 16, 8]], { pluen: 6 }, 60); ok(O.procs['bogen+toten'] > 0 && O.procs['imker+toten'] > 0, 'Seelen trotz Leichendieb in der Nähe');
}
// Dichte Front: Haufen laufen nicht in Trupps hinein, überlappen sich kaum und kommen an einer geschlossenen Reihe nicht vorbei
{
  const S = G.createGame({ sandbox: true, seed: 6 }); let wall = 0, inside = 0, near = 0, pairs = 0;
  for (let col = 17; col < 21 && wall < 6; col++) { S.units = []; wall = 0; for (let r = 0; r < C.H; r++) if (G.canPlace(col, r) && S.place('wache', 3, col, r)) wall++; }
  const gaps = Array.from({ length: C.H }, (_, r) => r).filter(r => !S.units.some(u => r >= u.r && r < u.r + 2) && !G.blocked(S.units[0].c, r));
  S.startWave({ pluen: 8 }); let passed = 0;
  for (let i = 0; i < 30 * 35 && S.phase === 'fight'; i++) { S.step(1 / 30); S.units.forEach(u => { u.hp = u.maxHp; }); const l = S.enemies.filter(e => e.alive); l.forEach(e => { S.units.forEach(u => { if (Math.hypot(u.x - e.x, u.z - e.z) < C.TOUCH - .15) inside++; }); if (e.x > S.units[0].x + 1) passed++; }); l.forEach((a, k) => l.slice(k + 1).forEach(b => { pairs++; if (Math.hypot(a.x - b.x, a.z - b.z) < 1.1) near++; })); }
  ok(wall >= 5 && gaps.length < 2, 'Reihe geschlossen: ' + wall + ' Lücken ' + gaps); ok(!inside, 'Gegner im Trupp: ' + inside); ok(!passed, 'Durch die Front gekommen: ' + passed); ok(near < pairs * .06, 'Haufen überlappen: ' + near + '/' + pairs);
}
// Ein Neuling mit 4 beliebigen Einheiten übersteht die ersten beiden Wellen
{
  let worst = 100; for (let s = 1; s <= 60; s++) { const S = G.createGame({ seed: s }), R = G.mulberry(s); for (let i = 0; i < 4; i++) { let p; do p = cells[R() * cells.length | 0]; while (p[0] < 8 || !S.place(S.shop[i], 1, ...p)); } for (let w = 0; w < 2 && S.phase !== 'lost'; w++) { S.startWave(); run(S); S.chooseBlessing(null); } worst = Math.min(worst, S.phase === 'lost' ? 0 : S.castle); }
  console.log('Neuling: schlechteste Burg nach Welle 2:', worst); ok(worst > 0, 'Anfang zu hart');
}
done('Regeln');
