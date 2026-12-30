// Koop-Karte und -Regeln. Aufruf: node koop.test.js [Spielerzahl] [Runs] [-v]; ohne Zahl für 2 bis 6 Spieler, jeweils in eigenem Prozess
const n = +process.argv[2];
if (!n) {
  const { spawnSync, spawn } = require('child_process'), extra = process.argv.slice(2);
  Promise.all([2, 3, 4, 6].map(k => new Promise(res => { const p = spawn(process.execPath, [__filename, String(k), k > 3 ? '3' : '8', ...extra]); let o = ''; p.stdout.on('data', d => o += d); p.stderr.on('data', d => o += d); p.on('exit', c => { process.stdout.write(o); res(c); }); }))).then(l => { process.exitCode = l.some(Boolean) ? 1 : 0; });
} else {
  globalThis.G = { KOOP: n, MAPSEED: +process.env.KARTE || n };
  for (const f of ['math', 'data', 'terrain', 'orte', 'berge', 'wegsuche', 'terrain-koop', 'acts-neu', 'heere-neu', 'namenlos', 'kampf-neu', 'reise', 'funde', 'elemente', 'ausruestung', 'sim']) require('../js/' + f + '.js');
  const C = G.CFG, RUNS = +process.argv[3] || 6, verbose = process.argv.includes('-v'); let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FEHLER', m); } };
  const seen = {};
  const fight = S => { let t = 0; while (S.phase === 'fight' && t < 200) { S.step(1 / 30); for (const f of S.fx) if (f.t === 'castle') seen[f.side] = 1; S.fx.length = 0; t += 1 / 30; for (const e of S.enemies) { if (!Number.isFinite(e.x + e.z + e.hp)) throw Error('NaN ' + e.key); e.pX === undefined && (e.pX = 1, ok(!G.blocked(e.x | 0, e.z | 0), 'Gegner erscheint auf gesperrtem Feld')); } } return t; };

  // Karte: jede Seite hat genug Plätze, die Wege sind frei, Koordinaten passen zusammen
  const room = Array(n).fill(0); for (let c = 0; c < C.W; c++) for (let r = 0; r < C.H; r++) if (G.canPlace(c, r)) room[G.sideOf(c + 1, r + 1)]++;
  ok(Math.min(...room) > 180 && Math.max(...room) / Math.min(...room) <= 1.1, 'Seiten ungleich groß: ' + room);
  for (let i = 0; i < n; i++) { const [x, z] = G.toWorld(i, 12, 4), [a, b] = G.toLocal(i, x, z); ok(Math.abs(a - 12) + Math.abs(b - 4) < 1e-6, 'Umrechnung'); ok(G.sideOf(x, z) === i, 'Seite ' + i); ok(Math.abs(G.prog(...G.toWorld(i, 23.2, 6.5)) - 23.2) < .01, 'Tiefe am Tor'); }

  // Ohne Verteidigung kommt jede Gruppe an, an jedem Tor
  { const S = G.createGame({ seed: 5 }); S.castle = 1e6; S.startWave(); const t = fight(S); ok(S.phase !== 'fight', 'Gegner bleiben stecken: ' + S.enemies.map(e => e.key + ' ' + e.x.toFixed(1) + ',' + e.z.toFixed(1))); ok(Object.keys(seen).length === n, 'Nicht jedes Tor wird angegriffen'); if (verbose) console.log('freier Durchmarsch', t.toFixed(0), 's'); }

  // Kommandant: nah stark, am fremden Tor fast nichts; Besitz
  { const S = G.createGame({ seed: 1 }), spot = (i, x, z) => { for (const d of [0, 1, -1, 2, -2, 3, -3]) { const [a, b] = G.toWorld(i, x, z + d), p = S.snap({ id: -1 }, Math.round(a - 1), Math.round(b - 1)); if (p) return p; } }; // dort kann auf mancher Karte ein Fels liegen
    const a = spot(0, 20.5, 6.5), b = spot(1, 20.5, 6.5), far = spot(0, 8, 6), ua = S.place('bogen', 1, a.c, a.r, 0), ub = S.place('bogen', 1, b.c, b.r, 0), uf = S.place('bogen', 1, far.c, far.r, 0);
    ok(ua.command > .8 && uf.command < .15 && ub.command < .5 && ub.command < ua.command / 2, `Kommandantenbonus ${ua.command} ${ub.command} ${uf.command}`); ok(ua.hp > uf.hp, 'Leben mit Bonus');
    S.cur = 1; ok(S.move(ua, { bench: 0 }).err, 'fremder Trupp lässt sich bewegen'); const g = S.gold; S.sell(ua); ok(S.gold === g && S.units.includes(ua), 'fremder Trupp lässt sich verkaufen');
    S.buy(0); ok(S.players[1].bench[0] && !S.players[0].bench[0] && S.players[0].gold === C.START_GOLD, 'Kauf trifft den Falschen');
    const T = G.createGame({ seed: 2 }); ok(T.load(S.save()), 'Laden'); ok(JSON.stringify(JSON.parse(T.save()).players) === JSON.stringify(JSON.parse(S.save()).players) && T.units.every((u, i) => u.owner === S.units[i].owner), 'Spielstand unvollständig'); }

  // Bots: je Spieler einer, jeder verteidigt seine Seite
  const LOCAL = { melee: [[15, 6], [16, 10], [18, 8], [13, 6], [19, 6], [16, 8]], other: [[18, 8], [19, 6], [19, 10], [21, 8], [21, 5], [18, 4], [14, 9], [16, 3]] }, hist = {}, times = [];
  for (let seed = 1; seed <= RUNS; seed++) {
    const S = G.createGame({ seed }), R = G.mulberry(seed + 99);
    for (let guard = 0; guard < 60; guard++) {
      if (S.phase === 'bless') { S.chooseBlessing(S.offers[(R() * S.offers.length) | 0]); continue; } if (S.phase !== 'prep') break;
      for (let p = 0; p < n; p++) {
        S.cur = p; const all = () => [...S.units.filter(u => u.owner === p), ...S.bench].filter(Boolean);
        for (let k = 0; k < 30; k++) {
          let did = false; for (const a of all()) for (const b of all()) if (!did && S.canCombine(a, b)) { if (S.canCombine(a, b).type === 'fuse' && S.fielded() < 4) continue; S.combine(a, b); did = true; } if (did) continue;
          const can = S.shop.map((x, i) => x && S.offer(x).cost <= S.gold ? i : -1).filter(i => i >= 0), want = can.find(i => all().some(u => u.key === S.offer(S.shop[i]).key && u.lvl === S.offer(S.shop[i]).lvl)), i = want ?? (all().length < S.cap() + 1 ? can.sort((a, b) => S.offer(S.shop[b]).cost - S.offer(S.shop[a]).cost)[0] : undefined);
          if (i !== undefined && S.buy(i).ok) continue; if (S.gold > C.UNIT_COST && S.bench.includes(null) && S.reroll()) continue; break;
        }
        for (const u of S.bench.filter(Boolean).sort((a, b) => S.value(b) - S.value(a))) {
          const l = G.def(u.key).kind === 'melee' ? [...LOCAL.melee, ...LOCAL.other] : [...LOCAL.other, ...LOCAL.melee];
          if (S.fielded() >= S.cap()) { const weak = S.units.filter(w => w.owner === p).sort((a, b) => S.value(a) - S.value(b))[0]; if (S.value(weak) >= S.value(u)) continue; S.sell(weak); }
          for (const q of l) { const [x, z] = G.toWorld(p, ...q), at = S.snap(u, Math.round(x - 1), Math.round(z - 1)); if (at && S.move(u, at).ok) break; }
        }
      }
      S.cur = 0; const w = S.wave; S.startWave(); const t = fight(S); times.push(t); if (verbose) console.log('Welle', w, 'Burg', Math.round(S.castle), 'Zeit', Math.round(t), 'Trupps', S.units.length, 'hart', S.pressed(w));
    }
    ok(S.phase === 'won' || S.phase === 'lost', 'Run hängt'); ok(!(S.phase === 'lost' && S.wave < 3), 'Niederlage in Welle 1 oder 2'); const k = S.phase === 'won' ? 'Sieg' : 'Welle ' + S.wave; hist[k] = (hist[k] || 0) + 1;
  }
  console.log(`Koop ${n} Spieler:`, bad ? bad + ' Fehler' : 'bestanden', `Plätze ${room}`, JSON.stringify(hist), `Wellen im Mittel ${Math.round(times.reduce((a, b) => a + b, 0) / times.length)} s, längste ${Math.round(Math.max(...times))} s`); process.exitCode = bad ? 1 : 0;
}
