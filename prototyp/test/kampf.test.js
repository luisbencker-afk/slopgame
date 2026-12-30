// Bosskämpfe (G.BOSS) und Befehle der Kommandanten (G.BEFEHLE): Regeln in kampf-neu.js
const { put, C, ok, done, FRONT } = require('./common.js');
const spiel = (heer = 'wolf', o = {}) => { const S = G.createGame({ seed: 3, heer, ...o }); S.swear('ohne'); return S; };
const lauf = (S, bis, max = 9000) => { const alle = []; for (let i = 0; i < max && S.phase === 'fight'; i++) { S.castle = S.castleMax; S.step(1 / 60); alle.push(...S.fx.splice(0)); if (bis && bis(S)) return alle; } return alle; };
const mitBoss = (heer, comp = {}) => { const S = spiel(heer); S.wave = 10; put(S, 'wache', 3, ...FRONT[0]); S.startWave({ [G.HEERE[heer].boss]: 1, ...comp }); lauf(S, s => s.enemies.some(e => e.boss && e.x > 3)); return [S, S.enemies.find(e => e.boss)]; };
const ruf = l => l.find(f => f.t === 'bossRuf');
{ // Ankündigung: erst ab halbem Leben, der Anführer steht dabei still, danach genau einmal
  for (const [k, H] of Object.entries(G.HEERE)) {
    const [S, e] = mitBoss(k), B = G.BOSS[H.boss]; ok(!e.phase, k + ': vorher nichts'); e.hp = e.maxHp * .49; const f = lauf(S, () => e.phase === 1), x = e.x; ok(ruf(f) && ruf(f).text === B.text && ruf(f).dur >= 2, k + ': angekündigt, mit Zeit zu reagieren');
    let t = 0; lauf(S, () => { t += 1 / 60; return e.phase === 2 || !e.alive; }); ok(e.phase === 2 && Math.abs(t - B.RUF) < .1 && Math.abs(e.x - x) < .1, k + ': steht still beim Rufen'); ok(!ruf(lauf(S, null, 900)), k + ': nur einmal');
  }
}
{ // Graue Mutter: das Rudel kommt vom Waldrand
  const [S, e] = mitBoss('wolf'); e.sum = 99; e.hp = e.maxHp * .4; lauf(S, () => e.phase === 1); const n = S.enemies.length; lauf(S, () => e.phase === 2); const neu = new Set(); let rand = 0; lauf(S, () => { for (const w of S.enemies.slice(n)) if (w !== e && !neu.has(w)) { neu.add(w); if (w.key === 'wolf' && w.x < 1.5 && !w.sold && w.linie === e.linie) rand++; } }, 300); ok(neu.size === G.BOSS.leitwolf.ZAHL && rand === neu.size, 'vier Wölfe hintereinander vom Waldrand, auf dem Weg der Mutter');
}
{ // Hirschkönig: weckt Gefallene an ihrem Platz; stirbt er vorher, bleibt es aus
  for (const tot of [0, 1]) {
    const [S, e] = mitBoss('toten', { wieder: 3 }); e.sum = 99; e.spd = 0; lauf(S, s => s.enemies.filter(o => o.key === 'wieder').length === 3); for (const o of S.enemies) if (!o.boss) { o.revive = 0; o.hp = .01; o.burn = { dps: 99, t: 3 }; } lauf(S, s => s.enemies.length === 1);
    e.hp = e.maxHp * .4; lauf(S, () => e.phase === 1); const g = e.graeber; ok(g && g.length === G.BOSS.koenig.ZAHL && g.every(p => !G.blocked(p.x | 0, p.z | 0)), 'Gräber stehen fest');
    if (tot) { e.hp = .01; e.burn = { dps: 99, t: 3 }; ok(!lauf(S).some(f => f.t === 'bossErweckt'), 'sein Tod bricht es ab'); continue; }
    lauf(S, () => e.phase === 2); const w = S.enemies.filter(o => o.erweckt); ok(w.length === 4 && w.every(o => o.hp <= o.maxHp * .5 && !o.revive), 'vier stehen halb verwundet auf');
  }
}
{ // Hauptmann: Wall schützt ihn und seine Leute für kurze Zeit
  const [S, e] = mitBoss('legion'); e.sum = 99; e.hp = e.maxHp * .4; lauf(S, () => e.phase === 2); const l = S.enemies.filter(o => o.wall > 0); ok(l.includes(e) && l.length >= 1 + G.BOSS.hauptmann.ZAHL, 'mindestens zwei Söldner im Wall');
  const a = l.find(o => o !== e), hp = a.hp; a.burn = { dps: 60, t: .4 }; lauf(S, null, 6); const mit = hp - a.hp; ok(Math.abs(mit - 6 * (1 - G.BOSS.hauptmann.SCHUTZ)) < .01, 'weniger Schaden: ' + mit); const t = S.time; lauf(S, () => !(e.wall > 0)); ok(S.time - t < G.BOSS.hauptmann.DAUER, 'endet wieder');
}
{ // Alte Stände und Runs ohne Heer: keine zweite Phase
  const S = spiel(); ok(S.bosse === 1, 'neuer Run'); const d = JSON.parse(S.save()); ok(d.bosse === 1, 'gespeichert'); delete d.bosse; const T = G.createGame({ seed: 1, heer: true }); ok(T.load(JSON.stringify(d)) && T.bosse === 0 && T.heer === 'wolf', 'alter Stand');
  T.wave = 10; put(T, 'wache', 3, ...FRONT[0]); T.startWave({ leitwolf: 1 }); lauf(T, s => s.enemies.length); T.enemies[0].hp *= .4; ok(!ruf(lauf(T, null, 600)), 'alter Stand läuft wie bisher'); ok(G.createGame({ seed: 1 }).bosse === 0, 'ohne Heer');
}
{ // Befehle: Prüfung, Abklingzeit, Wirkung
  const S = spiel(); const u = put(S, 'wache', 1, ...FRONT[0]); ok(S.wirken(0, 'pfeile', 5, 5).err, 'nicht vor der Welle'); S.startWave({ pluen: 3 });
  for (const a of [[0, '__proto__', 5, 5], [1, 'pfeile', 5, 5], [0, 'pfeile', NaN, 5], [0, 'pfeile', 99, 5], [0, 'pfeile', 5, 5, .5], [0, 'pfeile', '5', 5]]) ok(S.wirken(...a).err, 'abgelehnt: ' + a);
  lauf(S, s => s.enemies.length === 3); const e = S.enemies[0]; ok(S.wirken(0, 'pfeile', e.x, e.z).ok && S.wirken(0, 'pfeile', e.x, e.z).err && S.wirken(0, 'schild', u.x, u.z).ok, 'jeder Befehl hat seine eigene Abklingzeit'); e.spd = 0; const hp = e.hp, f = lauf(S, null, 220);
  ok(f.filter(x => x.t === 'pfeilsalve').length === G.BEFEHLE.pfeile.SALVEN && Math.abs(hp - e.hp - 6 * 11) < .01, 'sechs Salven: ' + (hp - e.hp)); ok(S.abkling(0, 'pfeile') > 20 && S.wirken(0, 'pfeile', 5, 5, S.schritt - 1).spaet, 'zu spät');
  const at = S.auftraege[0].at; ok(S.wirken(0, 'pfeile', 5, 5, at + 25 * 60 - 1).err && S.wirken(0, 'pfeile', 5, 5, at + 25 * 60).ok, 'nach der Abklingzeit wieder');
}
{ // Schildwall: genau 40 % weniger, nur im Kreis, nur solange er steht
  const verlust = wo => { const S = spiel(); const u = put(S, 'wache', 2, ...FRONT[0]); S.wave = 6; S.startWave({ pluen: 6 }); let n = 0; lauf(S, () => u.hp < u.maxHp); if (wo) S.wirken(0, 'schild', u.x + wo, u.z); const hp = u.hp; lauf(S, null, 240); return hp - u.hp; }; const ohne = verlust(0), mit = verlust(.5), fern = verlust(5); ok(mit < ohne * .8 && mit > 0, `im Wall ${mit | 0} statt ${ohne | 0}`); ok(fern === ohne, 'außerhalb wirkungslos');
}
{ // Ohne Befehle bleibt alles gleich; mit denselben Befehlen auch nach neuem Anlauf bitgleich
  const kampf = (l, heer) => { const S = spiel(heer); S.wave = 10; for (const p of FRONT) put(S, 'speer', 3, ...p); S.startWave(); for (const a of l || []) ok(S.wirken(a.p, a.k, a.x, a.z, a.at).ok, 'nachgereicht'); while (S.phase === 'fight') S.step(1 / 60); return [JSON.stringify([S.castle, S.kills, S.schritt, S.units.map(u => u.total)]), S.auftraege]; };
  for (const h in G.HEERE) { const S = spiel(h); S.wave = 10; for (const p of FRONT) put(S, 'speer', 3, ...p); S.startWave(); while (S.phase === 'fight') { if (S.schritt === 300 || S.schritt === 2000) { const e = S.enemies.find(o => o.alive) || { x: 6, z: 6.5 }; S.wirken(0, 'pfeile', e.x, e.z, S.schritt + 12); } if (S.schritt === 500) S.wirken(0, 'schild', 15, 7); S.step(1 / 60); } const a = JSON.stringify([S.castle, S.kills, S.schritt, S.units.map(u => u.total)]); ok(kampf(S.auftraege, h)[0] === a, h + ': bitgleich nachgespielt'); ok(kampf(null, h)[0] !== a, h + ': Befehle bewirken etwas'); }
}
done('kampf');
