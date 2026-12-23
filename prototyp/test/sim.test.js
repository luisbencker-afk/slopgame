// Aufruf: node prototyp/test/sim.test.js
// 1) Jede Klasse und Fusion löst ihre Besonderheit aus  2) jeder Segen läuft fehlerfrei  3) ein Bot spielt ganze Runs
require('../js/data.js'); require('../js/sim.js');
const C = G.CFG; let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FEHLER', m); } };
const run = (S, max = 200) => { let t = 0; while (S.phase === 'fight' && t < max) { S.step(1 / 30); S.fx.length = 0; t += 1 / 30; for (const e of S.enemies) if (!Number.isFinite(e.x + e.z + e.hp)) throw Error('NaN ' + e.key); } return t; };
const COMP = { pluen: 9, wolf: 4, schuetz: 3, koloss: 1 };
const verbose = process.argv.includes('-v');

const rows = [];
for (const key of [...Object.keys(G.CLASSES), ...Object.keys(G.FUSIONS)]) {
  let done = 0, procs = 0, leak = 0, time = 0;
  for (let s = 0; s < 6; s++) {
    const S = G.createGame({ sandbox: true, seed: s + 1 }); S.wave = 3;
    S.place(key, 1, 12, 4); S.place('wache', 2, 10, 4); S.place('bogen', 2, 12, 3); S.place('speer', 1, 11, 5);
    const u = S.units[0]; S.startWave(COMP); time += run(S); procs += S.procs[key] || 0; leak += S.leaked; done += u.total;
    ok(S.phase === 'prep', key + ' Welle endet nicht');
  }
  rows.push({ key, name: G.def(key).name, dmg: Math.round(done / 6), procs: +(procs / 6).toFixed(1), leak: Math.round(leak / 6), sek: Math.round(time / 6) });
  if (G.FUSIONS[key]) ok(procs > 0, key + ' Mechanik nie ausgelöst');
}
if (verbose) console.table(rows);
ok(Object.keys(G.FUSIONS).length === 28, '28 Fusionen');
for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) ok(G.FUSIONS[G.fuseKey(G.CLASS_KEYS[j], G.CLASS_KEYS[i])], 'Fusion fehlt');

// Jeder Segen muss messbar wirken. Kampfsegen: weniger Durchbruch als derselbe Trupp ohne Segen, gemittelt über viele Wellen.
const HILL = [11, 1]; // Hügelkuppe
const TEAM = cls => [['wache', 10, 4], [cls, 11, 3], [cls, ...HILL], [cls, 11, 5], ['bogen', 12, 4], ['speer', 11, 4], ['alch', 12, 2]];
function fight(ids, cls = 'bogen') {
  let leak = 0, gold = 0;
  for (const w of [3, 4, 5]) for (let s = 0; s < 10; s++) {
    const S = G.createGame({ sandbox: true, seed: s + 1, ancestor: { name: 'X', cls: 'wache', wave: 3 } }); S.wave = w; S.gold = 30;
    TEAM(cls).forEach(([k, c, r]) => S.place(k, 2, c, r)); ids.forEach(S.addBlessing); S.startWave({ pluen: 9, wolf: 5, schuetz: 3, wieder: 4 }); run(S);
    ok(S.phase === 'prep', ids + ' Welle endet nicht'); leak += S.leaked; gold += S.gold - 30;
  }
  return { leak: leak / 30, gold: gold / 30 };
}
const base = {}, eff = [], GOLD = ['knut_k', 'duo_gold'], PREP = ['knut_a', 'zwilling_a', 'zwilling_u'];
for (const id of [...Object.keys(G.BLESSINGS), 'ahne']) {
  if (PREP.includes(id)) continue;
  const cls = (G.BLESSINGS[id] || {}).cls || 'wache', b = base[cls] = base[cls] || fight([], cls), f = fight([id], cls);
  eff.push({ id, cls, ohne: +b.leak.toFixed(1), mit: +f.leak.toFixed(1), gold: +f.gold.toFixed(1) });
  ok(GOLD.includes(id) ? f.gold > 1 : f.leak < b.leak * .97, id + ' wirkt nicht messbar');
}
if (verbose) console.table(eff);
{
  const S = G.createGame({ seed: 5 }); S.addBlessing('knut_a'); S.place('bogen', 3, 12, 3); S.place('bogen', 3, 12, 5); S.gold = 17; S.startWave({ pluen: 1 }); run(S); ok(S.earned === C.income(1) + 4, 'knut_a Zins');
  const Z = G.createGame({ seed: 5 }); Z.addBlessing('zwilling_a'); let n = 0; for (let i = 0; i < 300; i++) { Z.gold = 3; Z.shop[0] = 'bogen'; if (Z.buy(0).copy) n++; Z.bench.fill(null); } ok(n > 35 && n < 90, 'zwilling_a Kopien: ' + n);
  Z.addBlessing('zwilling_u'); Z.combine(Z.bench[0] = Z.makeUnit('bogen', 2), Z.bench[1] = Z.makeUnit('assa', 2)); ok(Z.bench[0].key === 'bogen' && Z.bench[0].lvl === 1, 'zwilling_u Rest');
  Z.addBlessing('namenlos_a'); ok(Z.castle === 80, 'namenlos_a Preis'); Z.addBlessing('namenlos_a'); ok(Z.castle === 80, 'namenlos_a nur einmal');
}

// Bewegen, Aufwerten, Fusionieren, Speichern
{
  const S = G.createGame({ seed: 1 }); const mk = (k, l, i) => (S.bench[i] = S.makeUnit(k, l));
  let a = mk('bogen', 1, 0), b = mk('bogen', 1, 1); S.move(a, { bench: 1 }); ok(b.lvl === 2 && !S.bench[0], 'Aufwerten');
  let c = mk('assa', 2, 2); S.move(b, { c: 10, r: 4 }); const r = S.move(c, { c: 10, r: 4 }); ok(r.res && r.res.key === 'bogen+assa' && S.units.length === 1, 'Fusion');
  ok(S.move(S.units[0], { c: 13, r: 4 }).err, 'Fels blockiert'); ok(S.move(S.units[0], { c: 2, r: 4 }).err, 'Waldrand gesperrt');
  const w = mk('wache', 1, 3); S.move(w, { c: 10, r: 4 }); ok(S.bench[3].key === 'bogen+assa' && S.units[0] === w, 'Tauschen');
  const T = G.createGame({ seed: 2 }); ok(T.load(S.save()) && T.units[0].key === 'wache' && T.bench[3].key === 'bogen+assa', 'Speichern');
  T.shop[1] = null; const U = G.createGame({ seed: 9 }); U.load(T.save()); ok(JSON.stringify(U.shop) === JSON.stringify(T.shop) && U.save() === T.save(), 'Laden übernimmt die Angebote');
  const before = T.save(); T.startWave({ pluen: 9 }); for (let i = 0; i < 900 && T.phase === 'fight'; i++) T.step(1 / 30); T.phase === 'fight' && ok(T.save() === before, 'Speichern in der Welle liefert den Stand davor');
  T.castle = 0; T.phase = 'lost'; ok(!G.createGame().load(T.save()) && !G.createGame().load('kaputt'), 'Verlorene oder kaputte Stände werden abgelehnt');
}

// Einzelne Mechaniken
{
  const duel = (list, comp, sec, each) => { const S = G.createGame({ sandbox: true, seed: 4 }); list.forEach(a => S.place(...a)); S.startWave(comp); for (let i = 0; i < sec * 30 && S.phase === 'fight'; i++) { S.step(1 / 30); if (each) each(S); } return S; };
  let shot = 0; duel([['bogen', 1, 12, 4]], { koloss: 2 }, 40, S => { const m = S.enemies[1]; if (m && m.alive) { m.mark = 9; S.enemies[0].x = Math.max(S.enemies[0].x, 9); m.x = Math.max(m.x, 9); S.fx.forEach(f => { if (f.t === 'shot' && f.tgt === m) shot++; }); } S.fx.length = 0; }); ok(shot > 5, 'Markierte zuerst: ' + shot);
  const H = duel([['speer+imker', 1, 11, 4], ['wache+alch', 1, 11, 5], ['alch+glocke', 1, 12, 4]], { pluen: 30 }, 60); ok(H.procs['speer+imker'] > 0, 'Verklebt mit Feuer läuft durch');
  const O = duel([['alch+toten', 1, 11, 4], ['bogen+toten', 1, 12, 4], ['imker+toten', 1, 12, 5]], { pluen: 12 }, 60); ok(O.procs['bogen+toten'] > 0 && O.procs['imker+toten'] > 0, 'Seelen trotz Leichendieb in der Nähe');
}
// Ein Neuling mit 4 beliebigen Einheiten übersteht die ersten beiden Wellen
{
  let worst = 100; for (let s = 1; s <= 60; s++) { const S = G.createGame({ seed: s }), R = G.mulberry(s); S.units = []; for (let i = 0; i < 4; i++) S.place(S.shop[i], 1, 9 + (R() * 4 | 0), 1 + i * 2); for (let w = 0; w < 2 && S.phase !== 'lost'; w++) { S.startWave(); run(S); S.chooseBlessing(null); } worst = Math.min(worst, S.phase === 'lost' ? 0 : S.castle); }
  console.log('Neuling: schlechteste Burg nach Welle 2:', worst); ok(worst > 0, 'Anfang zu hart');
}

// Bot: kauft passend, kombiniert, stellt grob sinnvoll auf
function bot(seed, log) {
  const S = G.createGame({ seed }); const R = G.mulberry(seed + 99); let front = [[11, 4], [11, 5], [11, 3], [12, 6], [10, 4], [12, 2]], back = [[13, 3], [14, 4], [13, 5], [12, 1], [13, 1], [14, 5], [14, 3], [15, 4]];
  for (let guard = 0; guard < 60; guard++) {
    if (S.phase === 'bless') { S.chooseBlessing(S.offers[(R() * S.offers.length) | 0]); continue; }
    if (S.phase !== 'prep') break;
    for (let k = 0; k < 30; k++) {
      let did = false; const all = () => [...S.units, ...S.bench].filter(Boolean);
      for (const a of all()) for (const b of all()) if (!did && S.canCombine(a, b)) { const f = S.canCombine(a, b); if (f.type === 'fuse' && S.units.length < 4) continue; S.combine(a, b); did = true; }
      if (did) continue;
      const want = S.shop.findIndex(x => x && all().some(u => u.key === x && u.lvl === 1)); const any = S.shop.findIndex(x => x);
      const i = want >= 0 ? want : all().length < S.cap() + 1 ? any : -1;
      if (i >= 0 && S.buy(i).ok) continue;
      if (S.gold > C.UNIT_COST && S.bench.includes(null) && S.reroll()) continue;
      break;
    }
    const pool = [...S.units, ...S.bench].filter(Boolean).sort((a, b) => S.value(b) - S.value(a));
    for (const u of pool.slice(0, S.cap())) if (u.c < 0) { const d = G.def(u.key), l = d.kind === 'melee' ? [...front, ...back] : [...back, ...front]; const p = l.find(([c, r]) => !S.unitAt(c, r)); if (S.units.length >= S.cap()) { const weak = [...S.units].sort((a, b) => S.value(a) - S.value(b))[0]; S.sell(weak); } if (p) S.move(u, { c: p[0], r: p[1] }); }
    const w = S.wave; S.startWave(); const t = run(S); if (log) console.log('Welle', w, 'Burg', S.castle, 'Zeit', Math.round(t), 'Einheiten', S.units.map(u => G.def(u.key).name + u.lvl).join(', '));
  }
  return S;
}
const res = []; for (let s = 1; s <= 40; s++) res.push(bot(s, verbose && s < 3));
const wins = res.filter(s => s.phase === 'won').length; const hist = {}; res.forEach(s => { const k = s.phase === 'won' ? 'Sieg' : 'Welle ' + s.wave; hist[k] = (hist[k] || 0) + 1; });
res.forEach(s => ok(s.phase === 'won' || s.phase === 'lost', 'Run hängt'));
ok(wins >= 8 && wins <= 24, 'Siegquote außerhalb von 20-60 %');
console.log('Bot:', wins + '/40 Siege', JSON.stringify(hist));
console.log(bad ? bad + ' Fehler' : 'Alle Tests bestanden'); process.exitCode = bad ? 1 : 0;
