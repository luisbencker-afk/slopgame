// Belagerung: Karte, Kampf, Partie, Speichern, Geheimhaltung, Gleichlauf zweier Rechner
global.G = { KOOP: 1, MAPSEED: +process.argv[2] || 7, DUELL: 1 }; require('./common.js');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FEHLER', m); } }, DT = 1 / 30, B = G.BELAG, P = G.PARTIE;
// ---------- Karte ----------
const c = typeof G.mapCheck === 'function' ? G.mapCheck() : G.mapCheck; ok(c.ok, 'Karte ist spielbar'); ok(G.GATES.length === 3, 'drei Tore');
const len = [0, 1, 2].map(k => G.weglinie(k).len); ok(Math.max(...len) / Math.min(...len) < 1.085, 'Wege sind etwa gleich lang: ' + len.map(n => n.toFixed(1)));
const je = [0, 0, 0]; for (let x = 0; x < G.CFG.W; x++) for (let z = 0; z < G.CFG.H; z++) { const k = G.sammel(x, z); if (k >= 0) je[k]++; } ok(je.every(n => n >= 26), 'Sammelplätze: ' + je);
// ---------- Eine ganze Partie, Computer gegen Computer ----------
const partie = (seed, st, je) => { const M = G.PARTIE_NEU({ seed, erster: seed % 2 }), K = [0, 1].map(p => G.PARTIE_KI(M, p, st[p], seed + p)); let n = 0; while (M.phase !== 'ende' && n++ < 9) { M.weiter(); K[0].aufbau(); K[1].aufbau(); if (je) je(M, 'aufbau'); M.sperren(); K[M.angreifer()].aufbruch(); if (je) je(M, 'aufbruch'); const F = G.PARTIE_KAMPF(M.los()); while (F.phase === 'fight') { for (const p of [0, 1]) { const b = K[p].kampf(F, DT); if (b) F.befehl(p, b, F.schritt + 6); } F.step(DT); F.fx.length = 0; for (const u of F.units) if (!Number.isFinite(u.x + u.z + u.hp + u.cd)) throw Error('NaN ' + u.key); } if (je) je(M, 'kampf', F); M.werten(F.bel.fertig); } return M; };
let gold = 0, geheim = 0, voll = 0;
const M = partie(11, [1, 1], (M, wo, F) => {
  if (wo === 'aufbau') { const v = M.verteidiger(), S = M.spieler[v].S; for (const p of [0, 1]) { ok(M.offen(p).trupps === null, 'im Aufbau sieht niemand den Gegner'); const T = M.spieler[p].S; ok(T.gold >= 0 && T.units.length <= T.cap(), 'Gold und Truppgrenze'); for (const u of T.units) ok(T.darf(u.c, u.r), 'Trupp steht erlaubt'); gold++; }
    if (S.units.length && !S.units.some(u => u.res)) { const u = S.units[0]; ok(M.tat(v, 'reserve', [G.refOf(S, u), true]).ok, 'Reserve melden'); ok(M.tat(1 - v, 'reserve', [['f', u.c, u.r], true]).err, 'Angreifer hat keine Reserve'); if (M.runde !== 2) M.tat(v, 'reserve', [G.refOf(S, u), false]); /* in Runde 2 bleibt immer einer verdeckt */ }
    ok(M.tat(0, 'brief', [['wache']]).err && M.tat(0, 'gibt es nicht', []).err, 'fremde Aktionen sind gesperrt'); }
  if (wo === 'aufbruch') { const v = M.verteidiger(), a = 1 - v, S = M.spieler[v].S, o = M.offen(a), res = S.units.filter(u => u.res); ok(o.trupps.length === S.units.length - res.length && o.reserve === res.length, 'Angreifer sieht die offene Verteidigung'); ok(M.offen(v).trupps === null, 'Verteidiger sieht den Angriff nicht'); ok(M.tat(v, 'reroll', []).err, 'Verteidigung steht fest');
    const zu = M.aufstellung(a).trupps.filter(t => t.res); ok(zu.length === res.length && zu.every(t => t.zu && t.key === 'wache' && t.lvl === 1), 'verdeckte Reserve bleibt geheim'); geheim += zu.length;
    const alt = M.packe(), M2 = G.PARTIE_AUF(alt); ok(M2 && M2.packe() === alt, 'Speichern und Laden'); voll++; }
  if (wo === 'kampf') { const f = F.bel.fertig; ok(['burg', 'abgewehrt', 'zeit'].includes(f.wie) && f.tore.every((t, i) => t >= 0 && t <= F.bel.vorher[i]), 'Ergebnis passt'); ok(Math.abs(f.schaden - F.bel.vorher.reduce((a, t, i) => a + t - f.tore[i], 0)) < .3, 'Schaden gleich Verlust der Tore'); }
});
ok(M.phase === 'ende' && M.sieger !== null && gold >= 4 && voll, 'Partie kommt zum Ende'); ok(geheim > 0, 'die Reserve kam vor');
// ---------- Gleichlauf: Der Angreifer rechnet mit verdeckter Reserve und muss auf dasselbe Ergebnis kommen ----------
{ const spur = F => F.units.map(u => [u.key, u.x, u.z, u.hp, u.done].join()).join(';') + F.bel.tore; let kaempfe = 0, einsatz = 0, lenk = 0;
  for (const seed of [3, 4, 5]) { const M = G.PARTIE_NEU({ seed }), K = [0, 1].map(p => G.PARTIE_KI(M, p, 2, seed + p)); for (let r = 0; r < 5 && M.phase !== 'ende'; r++) { M.weiter(); K[0].aufbau(); K[1].aufbau(); M.sperren(); const a = M.angreifer(); K[a].aufbruch(); const zu = JSON.parse(JSON.stringify(M.aufstellung(a))), F = G.PARTIE_KAMPF(M.los()), H = G.PARTIE_KAMPF(zu), post = [];
      while (F.phase === 'fight') { for (const p of [0, 1]) { const b = K[p].kampf(F, DT); if (b && F.befehl(p, b, F.schritt + 8).ok !== undefined) { const u = b.n === 'reserve' && F.bel.reserve[b.i]; if (b.n === 'lenken') lenk++; if (u) einsatz++; post.push({ ...b, p, at: F.schritt + 8, ...(u ? { key: u.key, lvl: u.lvl } : {}) }); } } F.step(DT); F.fx.length = 0; while (post.length) { const b = post.shift(); if (b.n === 'reserve') H.reserveIst(b.i, b.key, b.lvl); if (b.n === 'pfeile' || b.n === 'schild') H.wirken(b.p, b.n, b.x, b.z, b.at); else H.befehle.push(b); } H.step(DT); H.fx.length = 0; }
      ok(H.phase === F.phase && spur(H) === spur(F), `Gleichlauf Partie ${seed}, Runde ${r + 1}`); kaempfe++; F.bel.fertig.wie = 'zeit'; F.bel.fertig.tore = F.bel.fertig.tore.map(t => Math.max(t, 5)); M.werten(F.bel.fertig); } }
  ok(einsatz > 0 && lenk > 0, `Reserve (${einsatz}) und Umlenken (${lenk}) kamen vor`); console.log('Gleichlauf in', kaempfe, 'Kämpfen,', einsatz, 'Einsätze,', lenk, 'Umlenkungen'); }
// ---------- Gegenwehr: Zwei Trupps mit Gegenwehr dürfen sich nicht endlos gegenseitig auslösen ----------
{ let n = 0; const mit = Object.keys(G.CLASSES).concat(Object.keys(G.FUSIONS)).filter(k => k.includes('wache') || k.includes('assa') || k.includes('imker')), v = G.weglinie(1).p[Math.round(G.weglinie(1).p.length * .7)], w = G.weglinie(1).p[4];
  for (const lvl of [1, 3]) for (const key of mit) { const auf = { v: 0, tore: [30, 60, 30], seed: 5, wave: 9, trupps: [] }; for (const o of [0, 1]) for (let i = 0; i < 4; i++) auf.trupps.push({ owner: o, key, lvl, c: Math.round(o ? w[0] : v[0]) - 1, r: Math.round(o ? w[1] : v[1]) - 2 + i, weg: 1 });
    try { const F = G.PARTIE_KAMPF(auf); while (F.phase === 'fight') { F.step(DT); F.fx.length = 0; } n++; } catch (e) { ok(false, `${key} Stufe ${lvl} gegen sich selbst: ${e.message}`); } }
  const F = G.PARTIE_KAMPF({ v: 0, tore: [30, 60, 30], seed: 5, wave: 9, trupps: [0, 1].map(o => ({ owner: o, key: 'wache+alch', lvl: 3, c: Math.round(o ? w[0] : v[0]) - 1, r: Math.round(o ? w[1] : v[1]) - 1, weg: 1 })) }); // beide schlagen so hart zu, dass jede Explosion die nächste auslösen würde
  try { for (let i = 0; i < 1800 && F.phase === 'fight'; i++) { for (const u of F.units) { u.s.dmg = u.maxHp; u.hp = u.maxHp * 50; } F.step(DT); F.fx.length = 0; } ok(F.units.some(u => u.done > u.maxHp), 'die Pechtrupps haben sich getroffen'); } catch (e) { ok(false, 'Kettenreaktion: ' + e.message); }
  console.log('Spiegelkämpfe', n); }
{ const a = partie(21, [1, 2]).packe(), b = partie(21, [1, 2]).packe(); ok(a === b, 'dieselbe Partie ergibt dasselbe'); }
console.log(bad ? bad + ' Fehler' : 'belagerung: alles in Ordnung'); process.exitCode = bad ? 1 : 0;
