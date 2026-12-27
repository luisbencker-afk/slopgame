// Wellenspiel: 15 Wellen auf einer Karte, der Anführer zuletzt, danach endlos. Kein Ruhm, keine Taten
globalThis.localStorage = { d: {}, getItem(k) { return this.d[k] || null; }, setItem(k, v) { this.d[k] = v; } };
const { C, ok, done } = require('./common.js'); require('../js/chronik.js');
const Z = C.WELLEN.ZIEL, neu = (o = {}) => G.createGame({ seed: 5, heer: true, wellen: true, ...o });
ok(Z === 15 && G.createGame({ seed: 5, heer: true }).ziel === C.WAVES && neu().ziel === Z, 'Ziel');
ok(!neu().reise && !neu({ sandbox: true }).wellen, 'keine Reise, nicht auf dem Übungsplatz');
for (const k in G.HEERE) {
  const S = neu({ heer: k }), H = G.HEERE[k], l = Array.from({ length: Z }, (_, i) => S.composition(i + 1)), zahl = w => Object.values(w).reduce((a, b) => a + b, 0);
  for (let i = 0; i < 9; i++) ok(l[i] === H.waves[i], `${k}: Welle ${i + 1} wie im Heer`);
  ok(l.every((w, i) => !!w[H.boss] === (i === Z - 1)), k + ': Anführer nur in der letzten Welle'); ok(l.every(w => Object.values(w).every(n => Number.isInteger(n) && n > 0)), k + ': ganze Haufen'); ok(zahl(l[13]) >= zahl(H.waves[8]), k + ': Welle 14 nicht kleiner als 9');
}
ok(G.waveScale(12) === G.waveScale(12, 10) && G.waveScale(15, Z) > G.waveScale(14, Z) && Math.abs(G.waveScale(16, Z) / G.waveScale(15, Z) - C.ENDLESS.HP) < 1e-9, 'Stärke wächst über das Ziel');
{ // alle Wellen gewinnen, ohne zu kämpfen
  const S = neu({ tag: '2026-12-27' }), arten = {}; let siege = 0;
  const weiter = () => { S.startWave(); for (let i = 0; i < 4000 && S.phase === 'fight'; i++) { S.castle = S.castleMax; S.enemies.length = 0; S.step(1 / 30); S.fx.length = 0; } };
  for (let i = 0; i < 80 && S.phase !== 'won'; i++) { if (S.phase === 'bless') { arten[S.wave - 1] = S.offerKind; ok(S.offers.length > 0, 'Angebot nach Welle ' + (S.wave - 1)); G.CHRONIK.nach(S); S.chooseBlessing(S.offers[0]); continue; } const w = S.wave; weiter(); if (S.phase === 'fight') { ok(false, 'Welle ' + w + ' endet nicht'); break; } siege++; }
  ok(S.phase === 'won' && S.wave === Z && siege === Z, `Sieg erst nach Welle ${Z}: ${S.phase} ${S.wave} ${siege}`);
  for (const w of [2, 4, 7, 10, 12]) ok(arten[w] === 'weg', 'Weg nach ' + w); for (const w of [3, 5, 8, 11, 14]) ok(arten[w] === 'geister', 'Geister nach ' + w);
  const vor = G.CHRONIK.baum.stand.ruhm; ok(G.CHRONIK.nach(S).length === 0, 'keine Taten'); const e = G.CHRONIK.ende(S, true); ok(!e.lohn && !e.taten.length && G.CHRONIK.baum.stand.ruhm === vor && !Object.keys(G.CHRONIK.taten).length, 'kein Ruhm'); ok(G.CHRONIK.baum.stand.tage['2026-12-27'] === Z, 'Karte des Tages gemerkt');
  ok(!S.elfte(), 'keine elfte Nacht'); const T = G.createGame({}); ok(T.load(S.save()) && T.wellen === 1 && T.ziel === Z && T.tag === '2026-12-27' && T.phase === 'won', 'Speichern');
  ok(T.goOn() && T.endless && T.wave === Z + 1 && T.offerKind === 'fluch', 'endlos'); ok(!T.bossWave(Z) && T.bossWave(Z + C.ENDLESS.BOSS), 'Anführer alle drei Wellen'); const U = G.createGame({}); ok(U.load(T.save()) && U.endless && U.ziel === Z, 'Speichern im Endlos-Modus');
}
{ const S = G.createGame({ seed: 5, heer: true }), T = G.createGame({}); ok(T.load(S.save()) && T.ziel === C.WAVES && !T.wellen, 'alte Stände behalten zehn Wellen'); }
done('Wellenspiel');
