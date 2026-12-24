// Endlos-Modus: läuft er weiter, wird er härter, übersteht er das Speichern?
const { bot, ok, done, C } = require('./common.js');
const near = (a, b, m) => ok(Math.abs(a - b) < 1e-6, m + ': ' + a + ' statt ' + b), fresh = () => { const S = G.createGame({ seed: 3 }); S.place('wache', 2, 15, 6); S.wave = C.WAVES; S.phase = 'won'; return S; };
{ const S = fresh(), gold = S.gold; ok(!G.createGame().goOn(), 'Weiterkämpfen nur nach dem Sieg'); const W = G.createGame(); ok(W.load(S.save()) && W.phase === 'won', 'Sieg ist gespeichert');
  ok(S.goOn() && S.endless && S.wave === 11 && S.phase === 'bless' && S.offerKind === 'fluch' && S.offers.length === 3 && S.gold > gold, 'Einstieg'); S.chooseBlessing(null);
  const T = G.createGame({ seed: 99 }); ok(T.load(S.save()) && T.endless && [11, 12, 13, 20].every(w => JSON.stringify(T.composition(w)) === JSON.stringify(S.composition(w))), 'Wellen überstehen das Speichern');
  for (let w = 11; w < 60; w++) { const c = S.composition(w), n = Object.values(c).reduce((a, b) => a + b, 0), boss = Object.keys(c).some(k => G.ENEMIES[k].boss); ok(boss === ((w - 10) % 3 === 0) && n >= 6 && n <= 26 && Object.values(c).every(x => x > 0), 'Welle ' + w + ' ' + JSON.stringify(c)); ok(G.waveScale(w) > G.waveScale(w - 1) && G.waveDmg(w) > G.waveDmg(w - 1), 'Härte'); S.wave = w; S.preview(); S.signs(); }
  near(G.waveScale(10), 7.84, 'Übergang'); }
{ const S = fresh(); S.goOn(); S.chooseBlessing(null); const e0 = S.spawn('pluen'), u0 = { ...S.units[0].s }, cap = S.cap(); for (const k in G.CURSES) S.addBlessing(k); const e = S.spawn('pluen'), u = S.units[0].s;
  near(e.spd, e0.spd * 1.12, 'Tempo'); near(e.maxHp / e0.maxHp, S.blessings.includes('namenlos_u') ? 1.15 * .88 : 1.15, 'Leben'); near(e.armor, e0.armor + 3, 'Rüstung'); ok(S.cap() === cap + 1 && S.castleMax === 85 && S.castle <= 85 && u.dmg > u0.dmg && u.int < u0.int, 'Gegenwert');
  const T = G.createGame(); T.load(S.save()); ok(T.castleMax === 85, 'Burgleben nach dem Laden'); for (const k in G.CURSES) ok(S.blessing(k).desc.includes('Fluch:') && S.blessing(k).rank === 'fluch', k); }
{ const l = []; for (let s = 1; s <= 48; s++) { const S = bot(s, false, true); if (S.endless) { l.push(S.wave); ok(S.phase === 'lost', 'Endlos-Run hängt ' + s + ' ' + S.phase + S.wave); } } l.sort((a, b) => a - b); console.log('Endlos erreicht: ' + l.join(' ')); ok(l.length > 7, 'zu wenige Siege'); }
done('Endlos');
