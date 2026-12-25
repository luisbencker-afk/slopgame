// Auswertung (abgefangen, geholfen) und Einkommen: Anzeige gleich Auszahlung
const { put, FRONT, BACK, C, ok, run, done, bot } = require('./common');
{ // Schilde fangen ab, Helfer helfen
  const S = G.createGame({ seed: 7 }); put(S, 'wache', 2, ...FRONT[0]); put(S, 'wache', 2, ...FRONT[1]); put(S, 'bogen', 2, ...BACK[0]); put(S, 'glocke', 2, ...BACK[1]); S.startWave({ pluen: 8, wolf: 3 }); run(S);
  const l = S.lastReport, w = l.filter(r => r.key === 'wache'), g = l.find(r => r.key === 'glocke'); ok(l.length === 4, 'vier Zeilen');
  ok(w.some(r => r.fing > 50), 'Schildwache fängt ab: ' + w.map(r => r.fing)); ok(g.half > 0, 'Glöckner hilft: ' + g.half); ok(l.every(r => [r.done, r.fing, r.half].every(n => Number.isInteger(n) && n >= 0)), 'ganze Zahlen');
  ok(l.find(r => r.key === 'bogen').half === 0, 'Bogenschütze hilft nicht');
  const d = JSON.parse(S.save()); d.lastReport.forEach(r => { delete r.fing; delete r.half; }); ok(G.createGame({ seed: 1 }).load(JSON.stringify(d)), 'alter Spielstand lädt');
}
{ // Zehn Wellen und Endlos: Was vorher angezeigt wird, kommt auch an
  let n = 0; const S = G.createGame({ seed: 11 }); ['s_sold', 'f_eile'].forEach(S.addBlessing);
  for (let w = 1; w <= 14; w++) {
    S.castle = S.castleMax; if (!S.units.length) { put(S, 'wache', 3, ...FRONT[0]); put(S, 'bogen', 3, ...BACK[0]); }
    const soll = S.einkommen().reduce((a, x) => a + x[1], 0), gold = S.gold, zahlt = S.zahltag(), welle = S.wave; S.startWave({ pluen: 1 }); run(S);
    if (!zahlt) { ok(S.phase === 'won' && S.gold === gold, 'letzte Welle ohne Sold'); S.goOn(); } else { ok(S.earned === soll && S.gold === gold + soll, `Welle ${welle}: ${soll} angezeigt, ${S.gold - gold} bekommen`); n++; }
    S.chooseBlessing(null);
  }
  ok(n === 13, 'Auszahlungen: ' + n);
  const K = G.createGame({ seed: 5 }); K.addBlessing('knut_a'); K.gold = 17; ok(K.einkommen().some(x => x[1] === 5), 'Zinsen'); K.gold = 3; ok(K.einkommen().some(x => x[1] === 1), 'Zinsen folgen dem Gold');
}
{ // Wirkung der Beutekarten: rechnet richtig und lässt den Stand unverändert
  const ids = Object.keys(G.BOONS).concat(Object.keys(G.CURSES)).map(k => G.BOONS[k] && G.BOONS[k].line ? k + ':bogen' : k);
  for (const id of ids) {
    const S = G.createGame({ seed: 9 }); put(S, 'wache', 1, ...FRONT[0]); put(S, 'bogen', 2, ...BACK[0]); S.castle = 60; const vor = S.save(), w = S.wirkung(id); ok(S.save() === vor, id + ' ändert nichts');
    if (id === 'f_ahnen') { ok(w === null, 'f_ahnen ohne Zahl'); continue; } ok(w && w.auf !== w.von, id + ' zeigt eine Wirkung'); if (!w) continue; const u = w.u; S.addBlessing(id);
    const ist = { Gold: () => S.gold, Burgleben: () => S.castle, 'Freie Würfe': () => S.freeRolls, 'Trupps in der Reserve': () => S.bench.filter(Boolean).length, 'Sold je Welle': () => S.einkommen().reduce((a, x) => a + x[1], 0), 'Trupps auf dem Feld': () => S.cap(), Stufe: () => u.lvl, Leben: () => S.stats(u).hp, Schaden: () => S.stats(u).dmg, 'Rüstung': () => S.stats(u).armor, Reichweite: () => S.stats(u).range, 'Sekunden je Angriff': () => S.stats(u).int }[w.was]();
    ok(Math.abs(ist - w.auf) < 1e-9, `${id}: ${w.auf} angezeigt, ${ist} bekommen`);
  }
}
done('Auswertung und Einkommen');
