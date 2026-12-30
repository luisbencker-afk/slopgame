// Gleichlauf im Online-Koop: Ein Spiel läuft durch, eine Kopie wird vor jeder Welle aus dem Spielstand neu geladen, wie nach einem Wiedereinstieg.
// Beide bekommen dieselben Aktionen und müssen Schritt für Schritt denselben Stand haben. Befehle der Kommandanten kommen mitten in der Welle dazu,
// bei der Kopie mit schwankender Verzögerung. Ein Dritter steigt am Ende ein und rechnet die Welle mit der Liste der Befehle nach. Aufruf: node netz.test.js [Spielerzahl] [Runs]
const n = +process.argv[2];
if (!n) { const { spawn } = require('child_process'); Promise.all([[2, 5, 22], [2, 3, 1000022], [3, 4, 2000023], [6, 1, 3000026]].map(([k, runs, karte]) => new Promise(res => spawn(process.execPath, [__filename, String(k), String(runs)], { stdio: 'inherit', env: { KARTE: karte, ...process.env } }).on('exit', res)))).then(l => { process.exitCode = l.some(Boolean) ? 1 : 0; }); }
else {
  globalThis.G = { KOOP: n, MAPSEED: +process.env.KARTE || n + 20 }; for (const f of ['math', 'data', 'terrain', 'orte', 'berge', 'wegsuche', 'terrain-koop', 'acts-neu', 'heere-neu', 'namenlos', 'kampf-neu', 'reise', 'funde', 'elemente', 'ausruestung', 'sim', 'netz-regeln']) require('../js/' + f + '.js');
  const RUNS = +process.argv[3] || 4; let bad = 0, waves = 0, rufe = 0, phasen = 0, naechte = 0; const used = new Set(), wege = new Set();
  const live = S => JSON.stringify([S.castle, S.enemies.map(e => [e.key, e.x, e.z, e.hp, e.wall, e.ruf, e.eid, e.entsteht, e.revive]), S.zonen, S.lachen, S.brand, S.brocken, S.units.map(u => [u.x, u.z, u.hp, u.alive, u.geist, u.kalt, u.frost])]);
  for (let seed = 1; seed <= RUNS && !bad; seed++) {
    const S = G.createGame({ seed, heer: true }), R = G.mulberry(seed + 5), all = [S, G.createGame({ seed, heer: true })];
    const act = (p, name, args) => { const l = all.map(s => G.TAT(s, p, name, args)); if (JSON.stringify(l[0].err) !== JSON.stringify(l[1].err)) { bad++; console.log('FEHLER Aktion', name, l.map(x => x.err)); } return l[0]; };
    for (let p = 0; p < n; p++) if (act(p, 'erbe', [['beutel', 'becher', 'knappe'][(p + seed) % 3]]).err || !act(p, 'erbe', ['beutel']).err) { bad++; console.log('FEHLER Erbstück'); }
    for (let p = 0; p < n; p++) if (act(p, 'schwur', [['walburga', 'mechthild', 'isolde', 'knut', 'balduin', 'zwilling', 'kunibert', 'namenlos', 'ohne'][(p + seed * n) % 9]]).err || !act(p, 'schwur', ['knut']).err) { bad++; console.log('FEHLER Schwur'); }
    for (let w = 1; w <= 14 && !bad; w++) {
      const T = G.createGame({ seed }); if (!T.load(S.save())) { bad++; console.log('FEHLER Laden, Welle', w); break; } all[1] = T;
      for (const s of all) { s.castle = s.castleMax; for (const p of s.players) p.gold += 25; } // damit viele Wellen und Fusionen vorkommen
      for (let p = 0; p < n; p++) for (let k = 0; k < 45; k++) {
        const P = S.players[p], mine = [...S.units.filter(u => u.owner === p), ...P.bench.filter(Boolean)]; S.cur = p; let pair = null; for (const a of mine) for (const b of mine) if (!pair && S.canCombine(a, b)) pair = [a, b];
        const refs = pair && pair.map(u => G.refOf(S, u)); const i = P.bench.findIndex(Boolean); S.cur = 0; if (refs) { act(p, 'combine', refs); continue; }
        if (i >= 0 && S.units.filter(u => u.owner === p).length < S.cap()) { const [x, z] = G.toWorld(p, 12 + R() * 9, 2 + R() * 9), s = S.snap({ id: -1 }, Math.round(x - 1), Math.round(z - 1)); if (s) act(p, 'move', [['b', i], s]); continue; }
        const j = P.shop.findIndex(x => x && S.offer(x).cost <= P.gold); if (j >= 0 && P.bench.includes(null)) act(p, 'buy', [j]); else if (P.gold > 4) act(p, 'reroll', []); else break;
      }
      for (let p = 0; p < n; p++) if (R() < .4 && S.players[p].shop.some(Boolean)) act(p, 'eis', [true]);
      const vorher = S.save(); for (const s of all) { s.units.forEach(u => used.add(u.key)); s.startWave(); } let t = 0, post = [];
      while (S.phase === 'fight' && t < 12000) {
        if (R() < .02) { // Befehl: gilt ab Schritt t + 12 * Tempo, trifft bei der Kopie erst kurz vorher ein; dieselbe Prüfung gilt für alle
          const v = [1, 2, 4][R() * 3 | 0], e = S.enemies[R() * S.enemies.length | 0], a = [R() * n | 0, R() < .5 ? 'pfeile' : 'schild', e ? e.x : 5, e ? e.z : 5, t + 12 * v]; if (e && S.wirken(...a).ok) { rufe++; post.push([t + (R() * 12 * v | 0), a]); }
        }
        for (const [, a] of post.filter(q => q[0] <= t)) if (T.wirken(...a).err) { bad++; console.log('FEHLER Befehl bei der Kopie abgelehnt'); } post = post.filter(q => q[0] > t);
        for (const s of all) { s.step(1 / 60); phasen += s.fx.some(f => f.t === 'bossRuf'); s.fx.length = 0; } if (++t % 60 === 0 && live(S) !== live(T)) { bad++; console.log(`FEHLER ${n} Spieler, Run ${seed}, Welle ${w}: auseinander nach ${t} Schritten`); break; } }
      const D = G.createGame({ seed }); D.load(vorher); D.startWave(); for (const a of S.auftraege) if (D.wirken(a.p, a.k, a.x, a.z, a.at).err) { bad++; console.log('FEHLER Befehl beim Wiedereinstieg abgelehnt'); } while (D.phase === 'fight' && D.schritt < 12000) { D.step(1 / 60); D.fx.length = 0; }
      if (!bad && (G.fingerprint(S) !== G.fingerprint(D) || S.schritt !== D.schritt)) { bad++; console.log(`FEHLER ${n} Spieler, Run ${seed}, Welle ${w}: Wiedereinstieg mit ${S.auftraege.length} Befehlen`); }
      if (!bad && G.fingerprint(S) !== G.fingerprint(T)) { bad++; console.log(`FEHLER ${n} Spieler, Run ${seed}: Fingerabdruck nach Welle ${w}`); } waves++;
      if (S.phase === 'lost') break; if (S.phase === 'won') { const nacht = !S.nacht && seed % 2; for (const s of all) nacht ? s.elfte() : s.goOn(); if (nacht) { naechte++; w--; } } /* jeder zweite Run geht durch die elfte Nacht */ const id = S.offerKind === 'weg' && S.offers.find(o => !wege.has(o)) || S.offers[(R() * S.offers.length) | 0]; /* ungeprüfte Wege zuerst */ for (const s of all) s.chooseBlessing(id); if (S.weg) wege.add(S.weg); if (S.weg !== all[1].weg) { bad++; console.log('FEHLER Weg'); }
    }
  }
  if (!bad && wege.size < (RUNS > 3 ? 4 : 2)) { bad++; console.log('FEHLER zu wenige Wege geprüft:', [...wege]); }
  console.log(`netz ${n} Spieler, ${G.ORT}: ${bad ? bad + ' Fehler' : 'bestanden'} (${waves} Wellen, ${used.size} Truppenarten, ${rufe} Befehle, ${phasen / 2} Bossphasen, ${naechte} elfte Nächte, ${wege.size} Wege)`); process.exitCode = bad ? 1 : 0;
}
