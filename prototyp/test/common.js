// Gemeinsames für alle Logiktests
const fs = require('fs'), path = require('path');
for (const f of ['math', 'data', 'terrain', 'orte', 'berge', 'wegsuche', 'terrain-koop', 'acts-neu', 'heere-neu', 'namenlos', 'kampf-neu', 'reise', 'funde', 'elemente', 'ausruestung', 'belagerung-kampf', 'sim', 'netz-regeln', 'belagerung', 'belagerung-ki']) { const p = path.join(__dirname, '../js', f + '.js'); if (fs.existsSync(p)) require(p); }
const C = G.CFG; let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FEHLER', m); } };
const run = (S, max = 200) => { let t = 0; while (S.phase === 'fight' && t < max) { S.step(1 / 30); S.fx.length = 0; t += 1 / 30; for (const e of S.enemies) if (!Number.isFinite(e.x + e.z + e.hp)) throw Error('NaN ' + e.key); } return t; };
const COMP = { pluen: 4, wolf: 2, schuetz: 2, koloss: 1 };
const verbose = process.argv.includes('-v');
const done = name => { console.log(name + ': ' + (bad ? bad + ' Fehler' : 'bestanden')); process.exitCode = bad ? 1 : 0; };
// Freie Stellflächen einer Geländeart, das kräftigste zuerst; so hängen Tests nicht an festen Koordinaten
const cells = []; for (let c = C.BUILD_MIN; c <= C.BUILD_MAX; c++) for (let r = 0; r < C.H; r++) if (G.canPlace(c, r)) cells.push([c, r]);
const cell = key => cells.filter(([c, r]) => G.terrainAt(c, r).key === key).sort((a, b) => G.terrainAt(...b).range - G.terrainAt(...a).range);
// Aufstellen, das laut scheitert: S.place liefert bei ungültigem Platz nur null
const put = (S, key, lvl, c, r) => { const u = S.place(key, lvl, c, r); if (!u) throw Error(`Ungültige Testaufstellung: ${key} auf ${c},${r}`); return u; };
// Aufstellung: Nahkämpfer quer über beide Straßen, Schützen dahinter vor dem Tor
const FRONT = [[15, 6], [16, 10], [13, 6], [14, 10], [16, 8], [11, 6]], BACK = [[18, 8], [18, 6], [18, 10], [20, 8], [20, 6], [20, 10], [18, 4], [14, 8]];
// Bot: kauft passend, kombiniert, stellt grob sinnvoll auf. opts.front und opts.back: eigene Plätze für andere Karten
function bot(seed, log, far, opts = {}) {
  const vorn = opts.front || FRONT, hinten = opts.back || BACK, S = G.createGame({ seed, ...opts }); if (opts.baum) S.baum(opts.baum, G.CLASS_KEYS, opts.finster || 0); if (opts.schwur) S.swear(opts.schwur); S.times = []; if (opts.nackt) S.dinge.verteile = S.dinge.gib = () => {}; const R = G.mulberry(seed + 99);
  for (let guard = 0; guard < (far ? 400 : 60); guard++) {
    if (S.phase === 'bless') { S.chooseBlessing(S.offers[(R() * S.offers.length) | 0]); continue; }
    if (far && S.phase === 'won') { S.goOn(); continue; }
    if (S.phase !== 'prep') break;
    for (let k = 0; k < 30; k++) {
      let did = false; const all = () => [...S.units, ...S.bench].filter(Boolean);
      for (const a of all()) for (const b of all()) if (!did && S.canCombine(a, b)) { const f = S.canCombine(a, b); if (f.type === 'fuse' && S.units.length < 4) continue; S.combine(a, b); did = true; }
      if (did) continue;
      const want = S.shop.findIndex(x => x && S.offer(x).cost <= S.gold && all().some(u => u.key === S.offer(x).key && u.lvl === S.offer(x).lvl)); const any = S.shop.reduce((b, x, j) => x && S.offer(x).cost <= S.gold && (b < 0 || S.offer(x).cost > S.offer(S.shop[b]).cost) ? j : b, -1);
      const i = want >= 0 ? want : all().length < S.cap() + 1 ? any : -1;
      if (i >= 0 && S.buy(i).ok) continue;
      if (S.gold > C.UNIT_COST && S.bench.includes(null) && S.reroll()) continue;
      break;
    }
    const pool = [...S.units, ...S.bench].filter(Boolean).sort((a, b) => S.value(b) - S.value(a));
    for (const u of pool.slice(0, S.cap())) if (u.c < 0) { const d = G.def(u.key), l = d.kind === 'melee' ? [...vorn, ...hinten] : [...hinten, ...vorn]; const p = l.find(([c, r]) => !S.unitAt(c, r)); if (S.units.length >= S.cap()) { const weak = [...S.units].sort((a, b) => S.value(a) - S.value(b))[0]; S.sell(weak); } if (p) S.move(u, { c: p[0], r: p[1] }); }
    // Ausrüstung: das Beste zuerst an die wertvollsten Trupps auf dem Feld
    if (!opts.nackt) for (const u of [...S.units].sort((a, b) => S.value(b) - S.value(a))) { const d = S.players[0].ruest.filter(x => G.DING.passt(x, u.key)).sort((a, b) => G.DING.rang(b) - G.DING.rang(a))[0]; if (d && (!u.ding || G.DING.rang(d) > G.DING.rang(u.ding))) S.ruesten(u, d); }
    const w = S.wave; S.startWave(); const t = run(S); S.times.push(t); if (log) console.log('Welle', w, 'Burg', S.castle, 'Zeit', Math.round(t), 'Einheiten', S.units.map(u => G.def(u.key).name + u.lvl).join(', '));
  }
  return S;
}
if (!G.KOOP) for (const [c, r] of [...FRONT, ...BACK]) if (!G.canPlace(c, r)) throw Error(`Testaufstellung passt nicht mehr zum Gelände: ${c},${r}`);
module.exports = { put, FRONT, BACK, C, ok, run, verbose, done, COMP, cells, cell, bot };
