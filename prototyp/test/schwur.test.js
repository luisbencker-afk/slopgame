// Schwüre und Heere: Regeln, Speichern, und dass ohne beides alles beim Alten bleibt
const { put, C, ok, run, done, bot } = require('./common.js');
const spiel = (schwur, heer = 'wolf', seed = 3) => { const S = G.createGame({ seed, heer }); if (schwur) ok(S.swear(schwur).ok, 'Schwur ' + schwur); return S; };
{ // Heere
  const seen = new Set(); for (let i = 0; i < 60; i++) seen.add(G.createGame({ seed: i, heer: true }).heer); ok(seen.size === 3, 'alle Heere kommen vor');
  ok(G.createGame({ seed: 5 }).heer === null && G.createGame({ seed: 5 }).composition(1) === G.WAVES[0], 'ohne Heer die alten Wellen');
  for (const [k, H] of Object.entries(G.HEERE)) { ok(H.waves.length === C.WAVES, k + ' hat zehn Wellen'); ok(H.waves[9][H.boss] === 1, k + ' endet mit dem Anführer'); for (const w of H.waves) for (const e in w) ok(G.ENEMIES[e], k + ' kennt ' + e); }
}
{ // einmalig, nur vor der ersten Welle, übersteht das Speichern
  const S = spiel('knut'); ok(S.swear('walburga').err, 'kein zweiter Schwur'); const T = G.createGame({ seed: 1 }); ok(T.load(S.save()) && T.schwur === 'knut' && T.heer === 'wolf', 'gespeichert');
  const alt = JSON.parse(G.createGame({ seed: 1 }).save()); delete alt.schwur; delete alt.heer; const U = G.createGame({ seed: 1, heer: true }); ok(U.load(JSON.stringify(alt)) && U.heer === null && !U.canSwear(), 'alte Stände laufen ohne weiter');
  ok(spiel().swear('quatsch').err, 'unbekannter Schwur');
}
{ // Kunibert
  const S = spiel('kunibert'), O = spiel('ohne'); ok(S.cap() === 4, 'vier Trupps'); S.wave = O.wave = 9; ok(S.cap() === 4 && O.cap() > 4, 'bleibt bei vier');
  const a = S.stats({ key: 'wache', lvl: 2 }), b = O.stats({ key: 'wache', lvl: 2 }); ok(Math.abs(a.hp - 2 * b.hp) < 2 && Math.abs(a.dmg - 2 * b.dmg) < .01, 'doppelt so stark');
}
{ // Knut: kein Sold, Gold je Haufen, Gerufene zählen nicht
  const S = spiel('knut'); S.gold = 0; for (const [c, r] of [[15, 6], [15, 8], [15, 10], [18, 8]]) put(S, 'wache', 3, c, r); S.startWave({ wolf: 3 }); run(S); ok(S.gold === 3 && S.earned === 3, 'drei Haufen, drei Gold, nicht ' + S.gold);
  const O = spiel('ohne'); O.gold = 0; for (const [c, r] of [[15, 6], [15, 8], [15, 10], [18, 8]]) put(O, 'wache', 3, c, r); O.startWave({ wolf: 3 }); run(O); ok(O.gold === C.income(1), 'sonst der übliche Sold');
}
{ // Walburga: gefallen, kämpft weiter, wird nicht mehr angegriffen, steht danach wieder
  const S = spiel('walburga'), u = put(S, 'speer', 1, 15, 8); S.wave = 8; S.startWave({ schild: 3 }); let t = 0; while (S.phase === 'fight' && u.alive && t++ < 6000) S.step(1 / 60);
  ok(!u.alive && u.geist, 'wird Geist'); const was = u.done; let ziel = false; for (let i = 0; i < 400 && S.phase === 'fight'; i++) { S.step(1 / 60); ziel = ziel || S.enemies.some(e => e.tgt === u && e.alive); }
  ok(!ziel, 'Gegner beachten Geister nicht'); ok(S.phase !== 'fight' || u.done >= was, 'richtet noch Schaden an'); S.castle = S.castleMax; while (S.phase === 'fight') { S.castle = S.castleMax; S.step(1 / 60); } ok(u.alive && !u.geist, 'nach der Welle wieder da');
}
{ // Elemente: jedes hinterlässt seine Spur
  const kampf = (id, key, comp, seh) => { const S = spiel(id); for (const [c, r] of [[15, 6], [15, 8], [15, 10]]) put(S, key, 2, c, r); S.wave = 5; S.startWave(comp); let da = false; for (let i = 0; i < 5000 && S.phase === 'fight' && !da; i++) { S.castle = S.castleMax; S.step(1 / 60); da = seh(S); S.fx.length = 0; } return da; };
  ok(kampf('mechthild', 'speer', { pluen: 4 }, S => S.enemies.some(e => e.burn && e.burn.src.key === 'speer')), 'Flammen: Brand');
  ok(kampf('isolde', 'speer', { pluen: 4 }, S => S.enemies.some(e => e.frost > 0 && e.stun > 0)), 'Frost: eingefroren');
  ok(kampf('balduin', 'wache', { pluen: 5 }, S => S.fx.some(f => f.t === 'blast' && f.r === 2.8)), 'Stein: Beben');
  ok(kampf('zwilling', 'speer', { pluen: 5 }, S => S.fx.some(f => f.t === 'zap')), 'Sturm: Blitz');
  ok(kampf('namenlos', 'speer', { pluen: 4 }, S => S.allies.some(a => a.schwur && a.kind === 'shadow')), 'Schatten: Gefallene kämpfen mit');
  ok(!kampf('ohne', 'speer', { pluen: 4 }, S => S.fx.some(f => f.t === 'zap') || S.allies.length || S.enemies.some(e => e.burn || e.frost > 0)), 'ohne Schwur nichts davon');
  const S = spiel('namenlos'); ok(S.castle === S.castleMax - 25, 'Schatten kosten 25 Burgleben');
}
{ // Angebot: drei verschiedene, nach dem Laden dieselben, über viele Runs alle
  const alle = new Set(); for (let i = 0; i < 80; i++) { const S = spiel(null, 'wolf', i), l = S.schwuere(); ok(new Set(l).size === 3, 'drei verschiedene'); l.forEach(x => alle.add(x)); const T = G.createGame({ seed: 999 }); T.load(S.save()); ok(String(T.schwuere()) === String(l), 'nach dem Laden dieselben'); } ok(alle.size === Object.keys(G.SCHWUERE).length, 'alle kommen vor');
}
{ // Segen des eigenen Ahnen kommen öfter
  const zahl = s => { let n = 0; for (let i = 0; i < 150; i++) { const S = spiel(s, 'wolf', i); S.wave = 4; n += S.rollBlessings().filter(id => G.BLESSINGS[id] && G.BLESSINGS[id].g === 'walburga').length; } return n; };
  const a = zahl('walburga'), b = zahl('ohne'); ok(a > b * 1.4, `Walburga ${a} statt ${b}`);
}
for (const heer of Object.keys(G.HEERE)) for (const schwur of Object.keys(G.SCHWUERE)) { const S = bot(11, 0, 0, { heer, schwur }); ok(['won', 'lost'].includes(S.phase), `Run ${heer}/${schwur} läuft durch`); }
done('schwur');
