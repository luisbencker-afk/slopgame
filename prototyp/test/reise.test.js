// Die Reise: Karte, jede Station, Akte, Ahnenbaum, Lehrbriefe, Kopfgeld, Gefangene, Speichern, Umzug auf dem Server. Mit -v: Siegquoten alt gegen neu
const { put, C, ok, run, done, bot, verbose } = require('./common.js'); const { Raum, rules } = require('../../server/raum.js');
require('../js/netz-regeln.js');
const Z = G.REISE, neu = (seed = 3, o = {}) => G.createGame({ seed, heer: 'legion', reise: true, ...o });
{ // Karte: immer durchgehend, ohne Kreuzung, mit allem, was dazugehört
  for (let i = 1; i <= 400; i++) {
    const { liste, kant } = G.reiseKarte(i), L = Object.values(liste), von = id => kant.filter(k => k[0] === id), zu = id => kant.filter(k => k[1] === id), n = a => L.filter(k => k.art === a).length;
    for (const k of L) { ok(k.art === 'boss' || von(k.id).length, `Karte ${i}: ${k.id} führt weiter`); ok(k.z === 0 || zu(k.id).length, `Karte ${i}: ${k.id} erreichbar`); if (k.z === 9) ok(k.art === 'lager', 'Lager vor dem Boss'); }
    for (const [a, b] of kant) { const p = liste[a], q = liste[b]; ok(q.z === p.z + 1, 'eine Etappe weiter'); ok(p.z === 0 || q.z === 10 || !kant.some(([c, d]) => liste[c].z === p.z && (liste[c].s - p.s) * (liste[d].s - q.s) < 0), `Karte ${i}: gekreuzt`); }
    ok(n('markt') >= 2 && n('schrein') >= 2 && n('elite') >= 2 && n('boss') === 1, `Karte ${i}: ${n('markt')} Händler, ${n('schrein')} Schreine, ${n('elite')} Anführer`); ok(!L.some(k => k.z < 3 && k.art === 'elite'), 'kein früher Anführer');
  }
  const K = JSON.stringify(G.reiseKarte(5)); for (let i = 1000; i < 1100; i++) G.reiseKarte(i); ok(JSON.stringify(G.reiseKarte(5)) === K, 'gleicher Samen, gleiche Karte');
}
const siegt = S => { if (!S.units.length) put(S, 'wache', 3, 15, 6); S.startWave({ kraehe: 1 }); run(S); if (S.offerKind !== 'karte') S.chooseBlessing(null); return S; };
// stellt den Run auf einen Knoten der gewünschten Art
const auf = (S, art, f = () => true) => { for (let t = 1; t < 400; t++) { const { liste, kant } = G.reiseKarte(t), k = Object.values(liste).find(k => k.art === art && k.z > 0 && f(k)); if (!k) continue; S.trail = t; const v = kant.find(e => e[1] === k.id)[0]; S.reise.pos = v; S.wave = Math.min(10, k.z + 1); S.phase = 'bless'; S.offerKind = 'karte'; S.offers = kant.filter(e => e[0] === v).map(e => e[1]); S.chooseBlessing(k.id); return k; } throw Error('kein ' + art); };
const kopie = (S, o) => { const T = G.createGame({ seed: 77, ...o }); ok(T.load(S.save()), 'lädt'); return T; };
{ // Ablauf: Kampf, Beute, Karte, nächste Station
  const S = neu(); ok(S.phase === 'prep' && S.reise.pos === 'k_0_2' && S.reise.akte.length === 3 && new Set(S.reise.akte.map(a => a.ort)).size === 3, 'Start'); put(S, 'wache', 3, 15, 6); S.startWave({ kraehe: 1 }); run(S); ok(S.offerKind === 'beute' && S.offers.length === 3 && S.reise.ruhm === 1, 'erst Beute');
  S.chooseBlessing(S.offers[0]); ok(S.phase === 'bless' && S.offerKind === 'karte' && S.offers.length > 1 && S.wave === 2, 'dann Karte'); const T = kopie(S); ok(String(T.offers) === String(S.offers) && T.offerKind === 'karte' && T.reise.pos === S.reise.pos, 'Karte übersteht das Laden');
  S.chooseBlessing(null); ok(S.reise.weg.length === 2, 'die Karte lässt sich nicht ausschlagen'); ok(!neu(3, { reise: false }).reise && !G.createGame({ seed: 1, reise: true }).reise, 'nur mit Heer und Wunsch');
}
{ // Stationen
  let S = neu(), k = auf(S, 'lager', k => k.z < 9); S.castle = 50; const g = S.gold; S.chooseBlessing('r_rast'); ok(S.castle === 50 + Z.RAST && S.reise.rast === 1 && S.offerKind === 'karte' && S.gold > g && S.wave === k.z + 2, 'Rasten');
  S = neu(); auf(S, 'markt'); ok(S.phase === 'prep' && S.reise.markt && S.shop.slice(0, 2).every(w => S.offer(w).key.includes('+')) && S.shop.slice(2).every(w => S.offer(w).lvl === 2), 'Händler: ' + S.shop); ok(kopie(S).reise.markt === 1, 'Händler übersteht das Laden'); S.startWave(); ok(S.phase === 'bless' && S.offerKind === 'karte' && !S.reise.markt, 'weiterziehen ohne Kampf');
  S = neu(); put(S, 'wache', 1, 15, 6); auf(S, 'schrein'); ok(S.offerKind === 'geister' && S.offers.length === 3 && S.offers.every(o => G.BLESSINGS[o]), 'Schrein'); S.chooseBlessing(S.offers[0]); ok(S.blessings.length >= 1 && S.offerKind === 'karte', 'Segen gilt');
  S = neu(); auf(S, 'truhe'); ok(S.offers.length === 3 && S.offers.every(o => G.FUNDE[o]), 'Truhe'); const f = S.offers[0]; S.chooseBlessing(f); ok(S.blessings.includes(f) && kopie(S).blessings.includes(f) && S.blessing(f).name === G.FUNDE[f].name, 'Fundstück gilt');
  for (let e = 0; e < G.EREIGNISSE.length; e++) for (let i = 0; i < 2; i++) { S = neu(); S.gold = 20; auf(S, 'frage', k => k.e === e); S.castle = 60; const o = G.EREIGNISSE[e].o[i]; S.chooseBlessing(`e_${e}_${i}`); ok(S.castle === 60 + (o.burg || 0) && S.offerKind === 'karte', `${G.EREIGNISSE[e].name}: ${o.name}`); if (o.trupp) ok(S.bench.some(u => u && u.lvl === 2), 'Trupp kommt'); if (o.fund) ok(S.blessings.some(b => G.FUNDE[b]), 'Fund'); if (o.ruhm) ok(S.reise.ruhm === o.ruhm, 'Ruhm'); }
}
{ // Anführer, Gefangene, Kopfgeld, Nacht, Boss
  let S = neu(); const k = auf(S, 'elite'), base = G.HEERE[S.heer].waves[k.z]; ok(S.phase === 'prep' && S.composition(S.wave).koloss === (base.koloss || 0) + 1, 'Koloss kommt dazu'); siegtNur(S); ok(S.offerKind === 'anfuehrer' && S.offers[2].startsWith('g_') && S.reise.ruhm === 3, 'Lohn des Anführers ' + S.offers); S.chooseBlessing(S.offers[2]); ok(S.reise.gefangen.length === 1, 'Gefangene'); S.phase = 'prep'; S.startWave({ kraehe: 1 }); ok(S.allies.length === 1 && S.allies[0].von === S.reise.gefangen[0], 'stehen im Kampf'); for (let i = 0; i < 300 && S.phase === 'fight'; i++) S.step(1 / 30);
  S = neu(); auf(S, 'kampf', k => k.kg === 'heil' && !k.w); siegtNur(S); ok(S.kopf === true && S.reise.ruhm === 3, 'Kopfgeld verdient'); S = neu(); auf(S, 'kampf', k => k.kg === 'nah' && !k.w); put(S, 'bogen', 1, 18, 8); siegtNur(S); ok(S.kopf === false && S.reise.ruhm === 1, 'Kopfgeld verpasst');
  S = neu(); const N = auf(S, 'kampf', k => k.std === 2 && !k.w); ok(S.stunde() === 2 && S.einkommen().some(x => x[0] === 'Beute im Dunkeln'), 'Nacht bringt Gold');
  S = neu(); auf(S, 'boss'); const n = () => Object.values(S.composition(10)).reduce((a, b) => a + b, 0), a = n(); S.reise.rast = 2; ok(n() === a + 4, 'der Wald rückt nach'); ok(G.ENEMIES[G.HEERE[S.reise.akte[2].heer].boss].boss && S.composition(10)[G.HEERE[S.reise.akte[2].heer].boss] === 1, 'Boss des dritten Akts'); siegtNur(S); ok(S.phase === 'won' && S.reise.ruhm >= 8, 'Sieg'); S.goOn(); ok(S.endless && S.offerKind === 'fluch', 'Endlos geht weiter');
}
function siegtNur(S) { if (!S.units.length) for (const z of [4, 6, 8]) put(S, 'wache', 3, 20, z); S.startWave({ pluen: 1 }); run(S); }
{ // Fundstücke
  const mit = f => { const S = neu(); put(S, 'wache', 1, 15, 6); S.blessings = f ? [f] : []; return S; }, st = f => mit(f).stats({ key: 'wache', lvl: 1 }); ok(st('u_helm').armor === st().armor + 2, 'Helm'); const v = f => { const S = mit(f); S.phase = 'fight'; return S.spawn('pluen').spd; }; ok(v('u_pfeife') < v(), 'Pfeife'); const T = mit('u_trommel'); T.startWave({ kraehe: 1 }); ok(T.units[0].hasteF === 1.25 && T.units[0].haste > 9, 'Trommel');
  const R = f => { const S = mit(f); S.startWave({ kraehe: 1 }); for (let i = 0; i < 30 && !S.enemies.length; i++) S.step(1 / 30); S.enemies[0].x = 23.19; S.step(1 / 30); return S.leaked; }; ok(R('u_riegel') === 0 && R() > 0, 'Riegel');
}
{ // Ahnenbaum und Lehrbriefe
  const S = neu(), alle = Object.keys(G.BAUM), r = S.baum(alle, [], 0), p = S.players[0]; ok(r.ok && S.castleMax === 120 && S.castle === 120 && S.gold === C.START_GOLD + 6 && S.freeRolls === 2 && S.shop.length === 6 && S.reise.retter === 1, 'alles wirkt'); ok(S.baum([], [], 0).err, 'nur einmal'); S.rollShop(); ok(S.shop.length === 6, 'sechster Stand bleibt');
  ok(neu().baum('x', [], 0).err && neu().baum([], [], 9).err && neu(3, { tag: '2026-12-26' }).baum(alle, [], 0).err, 'Unsinn und Karte des Tages');
  const T = kopie(S); ok(T.castleMax === 120 && T.players[0].baum.length === alle.length && T.players[0].lehr.length === 5, 'übersteht das Laden'); const u = (k, c) => { const x = put(S, k, 2, c, 8); return x; }; ok(S.canCombine(u('wache', 15), u('bogen', 18)), 'gelernte Fusion'); ok(!S.canCombine(S.units[0], u('assa', 13)) && S.canCombine(S.units[0], S.units[1]), 'fremde Fusion gesperrt'); for (let i = 0; i < 40; i++) { S.reise.markt = 1; S.rollShop(); for (const w of S.shop) ok(!S.offer(w).key.includes('+') || S.kennt(S.offer(w).key), 'Laden kennt nur Gelerntes'); }
  const L = neu(); L.baum(alle, [], 0); auf(L, 'lager', k => k.z < 9); L.chooseBlessing('r_rast'); ok(L.offerKind === 'lager' && String(L.offers) === 'r_drill', 'langes Feuer'); L.chooseBlessing('r_drill'); ok(L.offerKind === 'karte', 'danach weiter'); ok(L.offers.length === Object.values(G.reiseKarte(L.trail).liste).filter(k => k.z === G.reiseKarte(L.trail).liste[L.reise.pos].z + 1).length, 'Schleichweg');
  const H = neu(); H.baum(['b5'], [], 0); put(H, 'wache', 1, 15, 6); H.startWave(); H.castle = 0; H.step(1 / 60); ok(H.phase === 'fight' && H.castle === 20, 'letztes Aufgebot'); H.castle = 0; H.step(1 / 60); ok(H.phase === 'lost', 'nur einmal');
  const F = neu(), O = neu(); F.baum([], [], 5); F.phase = O.phase = 'fight'; ok(Math.abs(F.spawn('schild').hp / O.spawn('schild').hp - 1.1) < 1e-9, 'Finsternis');
}
{ // Lehrbrief mitten im Run: Totengräber auf dem Feld, Alchemist in der Reserve
  const S = neu(); S.baum([], [], 0); const t = put(S, 'toten', 2, 15, 6), a = S.bench[0] = S.makeUnit('alch', 2, 0); ok(!S.canCombine(a, t) && String(S.fehlt(a, t)) === 'toten', 'nennt den fehlenden Lehrbrief');
  ok(G.TAT(S, 0, 'brief', [['alch']]).err && G.TAT(S, 0, 'brief', [['quatsch']]).err && G.TAT(S, 0, 'brief', [[]]).err && G.TAT(S, 0, 'brief', []).err, 'nur fehlende Klassen'); ok(G.TAT(S, 0, 'brief', [['toten']]).ok && !S.fehlt(a, t), 'gelernt');
  ok(kopie(S).players[0].lehr.includes('toten'), 'übersteht das Laden'); const r = G.TAT(S, 0, 'combine', [G.refOf(S, a), G.refOf(S, t)]); ok(r.ok && r.res.key === G.fuseKey('alch', 'toten') && S.units.some(u => u.key === r.res.key), 'verschmolzen');
}
{ // Neuer Akt: Erst ein Kampf braucht die neue Landschaft
  const S = neu(); S.reise.akte.forEach((a, i) => { a.karte = G.MAPSEED + i * 7; }); const l = Object.values(G.reiseKarte(S.trail).liste).filter(k => G.aktVon(k.z) === 1), k0 = l.find(k => k.art !== 'kampf' && k.art !== 'elite' && k.art !== 'markt'), k1 = l.find(k => k.art === 'kampf'), KO = G.KOOP; G.KOOP = 1; S.reise.pos = k0.id; S.phase = 'bless'; ok(!S.umzug(), 'Station ohne Kampf lädt nicht'); S.phase = 'prep'; ok(!S.umzug(), 'auch danach nicht'); S.reise.pos = k1.id; ok(S.umzug(), 'Kampf lädt'); G.KOOP = KO;
}
{ // Zwei Spieler online: abstimmen, Händler, Umzug in den zweiten Akt, danach gleicher Stand auf neuer Karte
  const R = new Raum('TESTR'), ws = [0, 1].map(() => ({ readyState: 1, post: [], send(t) { this.post.push(JSON.parse(t)); }, close() {} })); ws.forEach((w, i) => R.join(w, 'S' + i)); R.begin(7, ws[0]); const da = () => ws.forEach(w => R.got(w, { t: 'da' })); da(); let S = R.S; ok(S.reise && S.reise.akte[0].karte === 7, 'Raum reist');
  R.got(ws[0], { t: 'tat', n: 'baum', a: [['b1'], ['assa'], 0] }); R.got(ws[1], { t: 'tat', n: 'baum', a: [['b1', 'k1'], [], 0] }); ok(S.castleMax === 160 && S.players[1].gold === C.START_GOLD + 3 && S.players[0].lehr.includes('assa') && !S.players[1].lehr.includes('assa'), 'jeder mit eigenem Baum');
  let [x, z] = R.G.toWorld(0, 15, 6), q = null; for (let i = 0; !q && i < 40; i++) q = S.snap({ id: -1 }, (x | 0) + i % 7 - 3, (z | 0) + (i / 7 | 0) - 3); S.place('wache', 2, q.c, q.r, 0);
  const K = R.G.reiseKarte(S.trail), kampfweg = K.kant.find(e => K.liste[e[0]].z === 2 && K.liste[e[1]].art === 'kampf'), z2 = K.liste[kampfweg[0]], z3 = kampfweg[1]; S.reise.pos = z2.id; S.phase = 'bless'; S.offerKind = 'karte'; S.offers = K.kant.filter(e => e[0] === z2.id).map(e => e[1]);
  ws.forEach(w => R.got(w, { t: 'wahl', id: z3 })); ok(R.karte === S.reise.akte[1].karte && R.S !== S && R.S.units.length === 1 && R.S.units[0].lvl === 2 && R.G.canPlace(R.S.units[0].c, R.S.units[0].r) && R.G.sideOf(R.S.units[0].x, R.S.units[0].z) === 0, 'Umzug mit Trupps'); ok(!R.seats[0].loaded && ws[0].post.at(-1).karte === R.karte, 'Mitspieler laden neu'); da();
  const m = ws[1].post.filter(p => p.t === 'stand').at(-1), Gx = rules(2, R.karte), T = Gx.createGame({ seed: m.seed }); ok(T.load(m.save) && Gx.fingerprint(T) === R.G.fingerprint(R.S) && !R.S.umzug() && T.castleMax === 160, 'gleicher Stand beim Mitspieler');
}
// ganze Runs laufen durch
const q = (o, n) => { let w = 0, r = 0, e = 0; for (let s = 1; s <= n; s++) { const S = bot(s, 0, 0, { heer: true, schwur: 'ohne', ...o }); ok(['won', 'lost'].includes(S.phase), `Run ${s} endet: ${S.phase} ${S.offerKind}`); w += S.phase === 'won'; r += S.reise ? S.reise.ruhm : 0; e += S.reise ? S.reise.weg.length : S.wave; } return `${w} von ${n} gewonnen, Etappe ${(e / n).toFixed(1)}, Ruhm ${(r / n).toFixed(1)}`; };
const n = verbose ? 60 : 12; console.log('Reise:', q({ reise: true }, n)); if (verbose) console.log('bisher:', q({}, n));
done('reise');
