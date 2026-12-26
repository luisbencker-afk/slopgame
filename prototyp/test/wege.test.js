// Wegwahl zwischen den Wellen: Angebot, Laden, jede Wirkung, Abstimmung, und dass alte Runs ohne sie weiterlaufen
const { put, C, ok, run, done, bot } = require('./common.js');
const W = G.WEG, neu = (seed = 3, heer = 'legion') => G.createGame({ seed, heer });
// bringt einen Run ans Ende von Welle w
const nach = (S, w) => { S.wave = w; if (!S.units.length) put(S, 'wache', 3, 15, 6); S.startWave({ kraehe: 1 }); S.castle = S.castleMax; run(S); return S; };
{ // Angebot: an den richtigen Stellen, zwei verschiedene, nach dem Laden dieselben, jeder Weg in jedem Run
  ok(!W.NACH.some(w => C.GHOST_WAVES.includes(w)), 'Gabelung und Geister nie zugleich');
  const erste = new Set(); for (let i = 0; i < 60; i++) { const S = neu(i), alle = new Set(); for (const w of W.NACH) { const l = S.gabelung(w); ok(l.length === 2 && l[0] !== l[1] && l.every(k => G.WEGE[k]), 'zwei verschiedene Wege'); l.forEach(k => alle.add(k)); } ok(alle.size === 4, 'jeder Weg kommt vor'); erste.add(String(S.gabelung(W.NACH[0]))); } ok(erste.size > 6, 'Angebote wechseln je Run');
  for (let w = 1; w < C.WAVES; w++) { const S = nach(neu(), w); ok(S.phase === 'bless' && (S.offerKind === 'weg') === W.NACH.includes(w), `Welle ${w}: ${S.offerKind}`); }
  const S = nach(neu(7), 2), T = G.createGame({ seed: 99 }); ok(T.load(S.save()) && T.offerKind === 'weg' && String(T.offers) === String(S.offers) && String(T.gabelung(4)) === String(S.gabelung(4)) && String(T.gabelung(7)) === String(S.gabelung(7)), 'Angebot stabil nach dem Laden');
  for (const s of [S, T]) s.chooseBlessing(s.offers[1]); ok(S.weg === S.offers[1] || S.weg && S.phase === 'prep', 'Weg gewählt'); const U = G.createGame({ seed: 5 }); ok(U.load(S.save()) && U.weg === S.weg, 'gewählter Weg übersteht das Laden');
}
const mit = (id, S = nach(neu(), 2)) => { S.offers = [id, id === 'w_ruhe' ? 'w_blut' : 'w_ruhe']; S.chooseBlessing(id); return S; };
{ // Ruhige Nacht
  const S = nach(neu(), 2); S.castle = 40; mit('w_ruhe', S); ok(S.castle === 40 + W.BURG, 'Burg erholt sich'); const T = nach(neu(), 2); mit('w_ruhe', T); ok(T.castle === T.castleMax, 'nicht über voll');
}
{ // Blutmond: stärker, danach Gold und ein silbernes Geschenk
  const S = mit('w_blut'), O = mit('w_ruhe'); S.phase = O.phase = 'fight'; const a = S.spawn('schild'), b = O.spawn('schild'); ok(Math.abs(a.hp / b.hp - W.BLUT.HP) < 1e-9 && Math.abs(a.dmg / b.dmg - W.BLUT.DMG) < 1e-9, 'stärkere Gegner');
  const T = mit('w_blut'), gold = T.gold; T.startWave({ kraehe: 1 }); run(T); ok(T.weg === null && T.earned >= C.income(3) + W.BLUT.GOLD, 'Gold extra: ' + (T.gold - gold)); ok(T.fund && G.BOONS[T.fund.split(':')[0]].rank === 'silber', 'silbernes Geschenk'); const L = G.createGame({ seed: 1 }); ok(L.load(T.save()) && L.fund === T.fund, 'Geschenk steht im Spielstand');
}
{ // Nebel: langsamer, Fernkämpfer beider Seiten sehen kürzer, Nahkämpfer nicht
  const S = mit('w_nebel'), O = mit('w_ruhe'), q = (s, k) => s.stats({ key: k, lvl: 1 }).range; ok(Math.abs(q(S, 'bogen') / q(O, 'bogen') - W.NEBEL.SICHT) < 1e-9 && q(S, 'wache') === q(O, 'wache'), 'eigene Sicht');
  ok(Math.abs(S.rangeAt('bogen', 1, 15, 8) / O.rangeAt('bogen', 1, 15, 8) - W.NEBEL.SICHT) < .01, 'Anzeige stimmt'); S.phase = O.phase = 'fight'; const a = S.spawn('schuetz'), b = O.spawn('schuetz'); ok(Math.abs(a.range / b.range - W.NEBEL.SICHT) < 1e-9 && Math.abs(a.spd / b.spd - W.NEBEL.SPD) < 1e-9, 'Gegner im Nebel');
}
{ // Hochwasser: mehr Haufen, im Tal und im Wasser langsamer
  const S = mit('w_flut'), O = mit('w_ruhe'), n = s => Object.values(s.composition(s.wave)).reduce((a, b) => a + b, 0); S.wave = O.wave = 8; ok(n(S) > n(O), 'mehr Haufen'); S.wave = O.wave = 5; ok(S.composition(5).koloss === O.composition(5).koloss, 'nicht mehr Große'); ok(S.composition(6) === O.composition(6), 'nur die kommende Welle');
  const weit = s => { s.units = []; s.startWave({ pluen: 2 }); for (let i = 0; i < 60 * 11; i++) s.step(1 / 60); return Math.max(...s.enemies.map(e => e.x)); }; const a = weit(S), b = weit(O); ok(a < b * .85, `kommt langsamer voran: ${a.toFixed(1)} statt ${b.toFixed(1)}`);
}
{ // wirkt nur eine Welle; ohne Heer, auf dem Übungsplatz und in alten Ständen gibt es keine Wege
  const S = mit('w_nebel'); S.startWave({ kraehe: 1 }); run(S); ok(S.weg === null, 'danach vorbei'); ok(!G.createGame({ seed: 1 }).wege && !G.createGame({ seed: 1, heer: true, sandbox: true }).wege, 'nur neue Runs mit Heer');
  const alt = JSON.parse(nach(neu(), 1).save()); delete alt.wege; delete alt.weg; delete alt.fund; const T = neu(); ok(T.load(JSON.stringify(alt)) && !T.wege, 'alter Stand lädt'); T.chooseBlessing(null); nach(T, 2); ok(T.offerKind === 'beute', 'und bekommt weiter Beute');
}
{ // Abstimmung im Raum: Mehrheit, bei Gleichstand die frühere Stimme
  const { Raum, rules } = require('../../server/raum.js'); const R = new Raum('TESTX'), ws = [0, 1, 2].map(i => ({ readyState: 1, post: [], send(t) { this.post.push(JSON.parse(t)); }, close() {} })); ws.forEach((w, i) => R.join(w, 'Spieler' + i)); R.begin(7, ws[0]); ws.forEach(w => R.got(w, { t: 'da' }));
  R.S = R.G.createGame({ seed: 7, heer: true }); const S = R.S; S.wave = 2; /* ohne Reise: Dort hängt das Wetter an den Knoten der Karte, siehe reise.test.js */ S.phase = 'fight'; S.step(1 / 60); S.enemies = []; ok(S.phase === 'bless' && S.offerKind === 'weg', 'Gabelung im Raum'); const [a, b] = S.offers;
  R.got(ws[0], { t: 'wahl', id: 'w_quatsch' }); ok(R.seats[0].vote === undefined, 'nur Angebotenes zählt'); R.got(ws[0], { t: 'wahl', id: a }); R.got(ws[1], { t: 'wahl', id: b }); ok(S.phase === 'bless', 'wartet auf alle'); R.got(ws[2], { t: 'wahl', id: b }); ok(S.phase === 'prep' && S.weg === b && ws[0].post.some(m => m.t === 'segen' && m.id === b), 'Mehrheit entscheidet'); const U = R.G.createGame({ seed: 5 }); ok(U.load(S.save()) && R.G.fingerprint(S) === R.G.fingerprint(U), 'gleicher Fingerabdruck nach dem Laden'); U.weg = null; ok(R.G.fingerprint(S) !== R.G.fingerprint(U), 'Fingerabdruck kennt den Weg'); R.stop();
}
for (const heer of Object.keys(G.HEERE)) ok(['won', 'lost'].includes(bot(4, 0, 0, { heer, schwur: 'ohne' }).phase), 'Run läuft durch: ' + heer);
done('wege');
