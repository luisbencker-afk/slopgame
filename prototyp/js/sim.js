// Spiellogik ohne jede Grafik. Läuft im Browser und in Node (siehe test/).
G.jeKarte(G => {
const C = G.CFG, Math = G.MATH; // gleiche Ergebnisse auf jedem Rechner, siehe math.js
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const T = C.TERRAIN, FOOT = C.FOOT, HALF = FOOT / 2;

// ---------- Stellfläche ----------
// (c, r) ist immer das obere linke von 2×2 Feldern
const footprint = (c, r) => { const o = []; for (let i = 0; i < FOOT; i++) for (let j = 0; j < FOOT; j++) o.push([c + i, r + j]); return o; };
G.canPlace = (c, r) => footprint(c, r).every(([a, b]) => G.canBuild(a, b));
// Geländeart, die mindestens zwei der vier Felder teilen, sonst Wiese; die Reichweite ist der Mittelwert
const grounds = {};
G.terrainAt = (c, r) => grounds[c + ',' + r] || (grounds[c + ',' + r] = (() => {
  const l = footprint(c, r).map(([a, b]) => G.terrain(a, b)), n = k => l.filter(t => t.key === k).length;
  const t = l.filter(t => t.key !== 'wiese' && n(t.key) >= 2).sort((a, b) => n(b.key) - n(a.key))[0];
  const range = Math.round(l.reduce((a, x) => a + x.range, 0) / l.length * 100) / 100, lines = (t ? t.lines : []).filter(x => !x.includes('Reichweite'));
  if (range > 1) lines.unshift(`+${Math.round(range * 100 - 100)} % Reichweite`);
  return { key: 'wiese', name: 'Wiese', dmg: 1, armor: 0, heal: 0, ...t, range, lines };
})());

// Rückweg für alle, die neben ihrer Weglinie stehen: je Weg ein Feld, das um Hindernisse herum zu ihr und dann an ihr entlang zum Tor führt. Ohne Zufall, damit es nie vom Weg wegführt
const zurLinie = (x, z, p) => { let b = 1e9; for (let i = 0; i < p.length; i += 3) { const u = p[i][0] - x, v = p[i][1] - z, d = u * u + v * v; if (d < b) b = d; } return Math.sqrt(b); };
function flowField(k) {
  const W = C.W, H = C.H, route = G.ROUTES[k], p = G.weglinie(k).p, cost = [], d = new Array(W * H).fill(1e9), end = route[route.length - 1];
  for (let i = 0; i < W * H; i++) { const x = i % W + .5, z = (i / W | 0) + .5, a = zurLinie(x, z, p); cost[i] = 1.4 + (G.wegKosten ? G.wegKosten(x, z, a) : Math.min(3, a) * .6); } // wegKosten: Zufallskarten, siehe terrain-koop.js
  const goal = G.KOOP ? (end[1] | 0) * W + (end[0] | 0) : (G.GATE.z | 0) * W + W - 1, open = [goal]; d[goal] = 0;
  while (open.length) {
    let bi = 0; for (let i = 1; i < open.length; i++) if (d[open[i]] < d[open[bi]]) bi = i;
    const n = open.splice(bi, 1)[0], c = n % W, r = (n / W) | 0;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const c2 = c + dc, r2 = r + dr;
      if (c2 < 0 || r2 < 0 || c2 >= W || r2 >= H || G.blocked(c2, r2)) continue;
      const up = Math.max(0, G.height(c + .5, r + .5) - G.height(c2 + .5, r2 + .5)); // Gegner geht von (c2,r2) nach (c,r)
      const nd = d[n] + cost[r2 * W + c2] + up * 2.5, k = r2 * W + c2;
      if (nd < d[k]) { d[k] = nd; if (!open.includes(k)) open.push(k); }
    }
  }
  return d;
}
// Alle Wege der Karte: { L Weglinie, d Rückweg, s0 Weglänge am Waldrand }. Einmal je Karte, beim Anlegen des ersten Spiels
let wegNetz = null, netzVon = null;
const wegeDerKarte = () => {
  if (netzVon === G.ROUTES) return wegNetz; netzVon = G.ROUTES;
  return wegNetz = G.ROUTES.map((_, k) => { const L = G.weglinie(k), d = flowField(k); let s0 = 0; for (; s0 < L.len; s0 += .1) { const p = L.at(s0); if (p.x >= .2 && p.z >= .2 && p.x < C.W && p.z < C.H - .2 && G.prog(p.x, p.z) >= .3 && d[(p.z | 0) * C.W + (p.x | 0)] < 1e8) break; } return { L, d, s0 }; });
};

G.createGame = function (opts = {}) {
  const seed = opts.seed ?? (Math.random() * 1e9) | 0, dice = G.mulberry(seed); let own = null;
  const rng = () => (own || dice)(); // own: Würfel des Spielers, der gerade handelt (S.as)
  const pick = a => a[(rng() * a.length) | 0];
  const N = opts.belag === 'kampf' ? 2 : G.SIDES, FULL = C.CASTLE_HP + C.KOOP.CASTLE * (N - 1);
  let BEL = null; // Belagerung: Trupps gegen Trupps, js/belagerung-kampf.js
  const S = {
    // Gold, Reserve, Laden und Gratiswürfe hat jeder Spieler selbst; S.gold usw. meinen immer den Spieler S.cur (solo der einzige)
    players: Array.from({ length: N }, (_, i) => ({ gold: C.START_GOLD, bench: new Array(C.BENCH).fill(null), shop: [], eis: false, freeRolls: 0, earned: 0, schwur: null, sold: 0, ruest: [], hand: [], neuDing: [], dice: (seed + 7919 * (i + 1)) | 0 })), cur: 0,
    phase: 'prep', wave: 1, castle: FULL, castleMax: FULL,
    units: [], blessings: [], offers: [], zuteilung: [], // zuteilung: Ausrüstung, die sich gerade selbst einen Trupp gesucht hat, nur für die Anzeige
    enemies: [], allies: [], fx: [], procs: {}, time: 0, sandbox: !!opts.sandbox,
    chosen: null, banned: null, ancestor: opts.ancestor || null, kills: 0, lastReport: [], picks: {}, leaked: 0, offerKind: 'beute',
    heer: G.HEERE[opts.heer] ? opts.heer : opts.heer ? (l => l[(G.mulberry(seed + 60606)() * l.length) | 0])(G.HEERE_HIER()) : null, // eigener Würfel, damit alles andere gleich fällt
    wege: !!opts.heer && opts.wege !== false && !opts.sandbox, weg: null, fund: null, // Wegwahl zwischen den Wellen: weg gilt für die kommende Welle, fund ist die Beute des Blutmonds
    bosse: opts.heer ? 1 : 0, // 1: Anführer mit zweiter Phase (kampf-neu.js), fehlt in älteren Ständen
    nacht: 0, // elfte Nacht, siehe namenlos.js
    wellen: opts.wellen && opts.heer && !opts.sandbox ? 1 : 0, get ziel() { return S.wellen ? C.WELLEN.ZIEL : C.WAVES; }, tag: opts.wellen && opts.tag || 0, // Wellenspiel auf einer Karte; ziel = Welle des Sieges, tag = Karte des Tages
    endless: false, trail: (G.mulberry(seed + 4711)() * 1e6) | 0, // trail: Würfel für die Wellen des Endlos-Modus, wird mitgespeichert
  };
  for (const k of ['gold', 'bench', 'shop', 'eis', 'freeRolls', 'earned', 'schwur']) Object.defineProperty(S, k, { enumerable: true, get: () => S.players[S.cur][k], set: v => { S.players[S.cur][k] = v; } });
  const each = fn => { const was = S.cur; for (let i = 0; i < N; i++) { S.cur = i; fn(i); } S.cur = was; };
  // Handeln als Spieler p. Im Koop würfelt dabei jeder mit eigenem Würfel: Aktionen verschiedener Spieler stören sich nicht, egal in welcher Reihenfolge sie eintreffen
  S.as = (p, fn) => { const was = S.cur, w = S.players[p]; S.cur = p; if (N > 1) own = G.mulberry(w.dice); try { return fn(); } finally { if (own) w.dice = own.get(); own = null; S.cur = was; } };
  const benches = () => S.players.flatMap(p => p.bench).filter(Boolean), mineNow = u => u.owner === S.cur;
  // Richtung: Tiefe P (solo x), step geht m Felder zum Wald hinaus
  S.richt = 1; // −1: aus der Sicht eines Angreifers bei der Belagerung
  const P = o => S.richt < 0 ? 25 - G.prog(o.x, o.z) : G.prog(o.x, o.z), out = (o, m) => { const [a, b] = G.outward(o.x, o.z); m *= S.richt; return { x: o.x + a * m, z: o.z + b * m }; };
  const homeOf = side => G.KOOP ? G.GATES[side] : G.GATE;
  // Aufgebot: jeder Run zieht G.ROSTER Klassen, mit eigenem Würfel. Immer dabei: jemand für die Front, jemand mit Reichweite, zwei der neuen und die Klasse des Ahnen
  S.pool = opts.pool || (() => {
    const q = G.mulberry(seed + 90210), any = (l, a) => a.some(k => l.includes(k)); let l;
    do { l = [...G.CLASS_KEYS]; while (l.length > G.ROSTER) l.splice((q() * l.length) | 0, 1); } while (!any(l, ['wache', 'speer']) || !any(l, ['bogen', 'alch', 'imker']) || ['falle', 'floete', 'licht'].filter(k => l.includes(k)).length < 2 || S.ancestor && !l.includes(S.ancestor.cls));
    return l;
  })();
  S.traps = [];
  let nid = 1, born = 0, timers = [], queue = []; const netz = wegeDerKarte(), lanes = []; // lanes: Nummern der Wege je Seite
  if (G.KOOP) G.ROUTES.forEach((_, i) => (lanes[G.ROUTE_SIDE[i]] = lanes[G.ROUTE_SIDE[i]] || []).push(i)); else lanes[0] = [0, 1];
  const oath = (p, id) => S.players[p].schwur === id;
  const has = id => S.blessings.includes(id);
  // Stapel einer Belohnung; bei Klassenlinien ('s_leben:bogen') nur die, die für u gelten
  const count = (id, u) => S.blessings.reduce((n, b) => { const [k, cls] = b.split(':'); return n + (k === id && (!u || line(u, cls || S.topClass())) ? 1 : 0); }, 0);
  const fluch = id => count(id) - (S.reise && S.reise.bann && S.reise.bann[id] || 0); // Flüche, die noch wirken; der Händler kann sie bannen, der Gewinn bleibt
  const line = (u, cls) => G.parts(u.key).includes(cls);
  const fx = (t, o) => { if (S.fx.length < 400) S.fx.push({ t, ...o }); };
  const later = (t, fn) => timers.push({ t, fn: BEL ? BEL.merke(fn) : fn });
  const proc = (u, text) => { S.procs[u.key] = (S.procs[u.key] || 0) + 1; if (text) fx('proc', { x: u.x, z: u.z, text }); };
  const hAt = o => G.height(o.x, o.z) + (o.unit && has('isolde_u') ? 1 : 0);

  // ---------- Einheiten ----------
  S.stats = u => {
    const d = G.def(u.key), m = Math.pow(C.LVL_MULT, u.lvl - 1);
    let hp = d.hp * m, dmg = d.dmg * m, block = d.block, armor = d.armor + (u.lvl - 1) * 2;
    if (has('kunibert_a')) { hp *= 0.8; dmg *= 1.3; }
    if (has('namenlos_a')) dmg *= 1.3;
    if (has('knut_u')) dmg *= 1 + Math.min(0.4, S.players[u.owner ?? S.cur].gold * 0.02);
    if (has('balduin_k') && line(u, 'wache')) { block += 1; hp *= 1.4; }
    if (S.chosen && line(u, S.chosen)) { hp *= 1.5; dmg *= 1.25; }
    if (oath(u.owner ?? S.cur, 'kunibert')) { hp *= G.SCHWUR.HP; dmg *= G.SCHWUR.DMG; }
    const W = G.SCHWUR, eid = S.players[u.owner ?? S.cur].schwur; if (eid === 'mechthild') hp *= W.FEUER.HP; else if (eid === 'zwilling') hp *= W.STURM.HP; else if (eid === 'isolde') dmg *= W.FROST.DMG;
    const w = u.owner ?? S.cur; if (S.players[w].baum) { // Ahnenbaum
      const R = k => REISE.rang(w, k), nah = d.kind === 'melee', fern = d.kind === 'ranged', k = REISE.knoten();
      hp *= 1 + .02 * R('w1'); if (nah) { hp *= 1 + .04 * R('h1'); dmg *= 1 + .05 * R('h2'); armor += R('h3'); block += R('h6'); } if (fern) dmg *= (1 + .04 * R('m1')) * (R('m7') && k && G.isNight(k.std + 1) ? 1.12 : 1);
      if (R('h7') && u.lvl > 2) { hp *= 1.08; dmg *= 1.08; } if (R('h8') && G.parts(u.key).length > 1) { hp *= 1.1; dmg *= 1.1; } if (k && (k.art === 'elite' || k.art === 'boss')) dmg *= 1 + .05 * R('w2');
    }
    if (S.reise && REISE.hat('b8') && S.castle <= S.castleMax * .4) dmg *= 1.15;
    { const s = { dmg }; FUND.stats(u, s); dmg = s.dmg; }
    if (S.ancestor && has('ahne') && line(u, S.ancestor.cls)) { dmg *= 1.4; hp *= 1.2; }
    hp *= 1 + .03 * count('b_leben') + .1 * count('s_leben', u); dmg *= 1 + .03 * count('b_schaden') + .08 * count('s_schaden', u); hp *= 1 + .18 * count('f_klauen'); dmg *= 1 + .16 * count('f_blut');
    if (d.kind === 'melee') armor += count('b_ruestung') + (has('u_helm') ? 2 : 0);
    return DING.stats(u, { hp: Math.round(hp), dmg, block, armor, int: d.int * (eid === 'balduin' ? W.STEIN.INT : 1) / (1 + .04 * count('s_tempo') + .12 * count('f_rinde')), range: (d.range + (d.kind === 'ranged' ? .5 * count('s_reichweite') + .25 * REISE.rang(u.owner ?? S.cur, 'm2') : 0)) * (d.kind === 'ranged' && S.weg === 'w_nebel' ? G.WEG.NEBEL.SICHT : 1), kind: d.kind });
  };
  S.makeUnit = (key, lvl = 1, owner = S.cur) => ({ id: nid++, key, lvl, owner, unit: 1, c: -1, r: -1, x: 0, z: 0, alive: true, hp: 1, maxHp: 1, done: 0, fing: 0, half: 0, total: 0 });
  // Reichweite am Platz: Gelände, dazu Isoldes ein Meter
  const reachAt = (range, c, r) => range * (G.terrainAt(c, r).range + (has('isolde_u') ? T.RANGE_PER_M : 0));
  S.rangeAt = (key, lvl, c, r, u) => G.canPlace(c, r) ? reachAt(S.stats(u && u.key === key && u.lvl === lvl ? u : { key, lvl }).range, c, r) : 0;
  // Kommandantenbonus am Platz, 0..1
  S.commandAt = (owner, c, r) => opts.belag ? 0 : G.command(owner, c + HALF, r + HALF);
  const reset = u => {
    const s = S.stats(u), t = G.terrainAt(u.c, u.r), fits = !t.melee || s.kind === 'melee', near = S.commandAt(u.owner, u.c, u.r);
    if (near) { s.dmg *= 1 + C.COMMAND.DMG * near; s.hp = Math.round(s.hp * (1 + C.COMMAND.HP * near)); } u.command = near;
    s.range = reachAt(s.range, u.c, u.r); if (fits) s.dmg *= t.dmg; if (t.key === 'hoehe' && has('u_geweih')) s.dmg *= 1.15;
    Object.assign(u, { geist: false, ladung: 0, wut: 0, riese: oath(u.owner, 'kunibert'), s, ground: { armor: fits ? t.armor : 0, heal: t.heal }, maxHp: s.hp, hp: s.hp, x: u.c + HALF, z: u.r + HALF, alive: true, cd: rng() * 0.4 + 0.1, tgt: null, out: false, eng: 0,
      haste: 0, hasteF: 1, inv: 0, guard: 0, dying: 0, grave: 0, temp: 0, n: 0, still: 0, kalt: 0, frost: 0, store: 0, bellCd: 0, souls: 0, moths: 1, beam: 0, k: 0, reels: 0, fresh: 0, landed: 0, used: {}, back: 0, reach: 0 });
  };
  const covers = (u, c, r) => c >= u.c && c < u.c + FOOT && r >= u.r && r < u.r + FOOT;
  S.unitAt = (c, r) => S.units.find(u => covers(u, c, r)) || null;
  S.darf = G.canPlace; // Belagerung: je nach Rolle die eigene Hälfte oder die Sammelplätze am Waldrand
  const free = (u, c, r) => S.darf(c, r) && !S.units.some(w => w !== u && Math.abs(w.c - c) < FOOT && Math.abs(w.r - r) < FOOT);
  // Nächster freier Platz in höchstens einem Feld Abstand
  S.snap = (u, c, r) => {
    let best = null, bd = 9;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (i * i + j * j < bd && free(u, c + i, r + j)) { bd = i * i + j * j; best = { c: c + i, r: r + j }; }
    return best;
  };
  S.cap = () => S.sandbox ? 40 : (oath(S.cur, 'kunibert') ? G.SCHWUR.RIESE : C.cap(S.wave)) + count('f_schar') + REISE.rang(S.cur, 'h5');
  S.fielded = () => N < 2 ? S.units.length : S.units.filter(mineNow).length; // eigene Trupps auf dem Feld, die Obergrenze gilt je Spieler

  // Lehrbriefe (js/reise.js): Eine Fusion geht, sobald der Spieler beide Klassen gelernt hat. Ohne Eintrag gehen alle
  S.kennt = (key, p = S.cur) => { const l = S.players[p] && S.players[p].lehr; return !l || G.parts(key).every(k => l.includes(k)); };
  // Beide Trupps wären so weit, nur Lehrbriefe fehlen: [Klassen] oder null
  S.fehlt = (a, b) => a && b && a !== b && a.owner === b.owner && G.CLASSES[a.key] && G.CLASSES[b.key] && a.key !== b.key && a.lvl >= C.FUSION_LVL && b.lvl >= C.FUSION_LVL && !S.kennt(G.fuseKey(a.key, b.key), a.owner) ? [a.key, b.key].filter(k => !S.kennt(k, a.owner)) : null;
  S.canCombine = (a, b) => {
    if (!a || !b || a === b || a.owner !== b.owner) return null;
    if (a.key === b.key && a.lvl === b.lvl && a.lvl < C.MAX_LVL) return { type: 'level', key: a.key, lvl: a.lvl + 1 };
    if (G.CLASSES[a.key] && G.CLASSES[b.key] && a.key !== b.key && a.lvl >= C.FUSION_LVL && b.lvl >= C.FUSION_LVL && S.kennt(G.fuseKey(a.key, b.key), a.owner))
      return { type: 'fuse', key: G.fuseKey(a.key, b.key), lvl: a.lvl === 3 && b.lvl === 3 ? 2 : 1 };
    return null;
  };
  const removeUnit = u => { for (const p of S.players) { const i = p.bench.indexOf(u); if (i >= 0) p.bench[i] = null; } S.units = S.units.filter(x => x !== u); };
  // a wird auf b gezogen; das Ergebnis steht dort, wo b war
  S.combine = (a, b) => {
    const res = S.canCombine(a, b); if (!res || S.phase !== 'prep' || !mineNow(a)) return null;
    const other = a.key, vor = [...S.players[b.owner].ruest]; removeUnit(a);
    b.key = res.key; b.lvl = res.lvl; b.total += a.total; DING.vereint(a, b);
    if (b.c >= 0) { reset(b); fx('ring', { x: b.x, z: b.z, r: 1.4, color: res.type === 'fuse' ? 0x9fe0cf : 0xd8d2b0 }); }
    if (res.type === 'fuse') {
      S.picks[res.key] = 1;
      if (has('zwilling_u')) { const i = S.bench.indexOf(null); if (i >= 0) S.bench[i] = S.makeUnit(other, 1); }
    }
    DING.verteile(b.owner, vor); return res;
  };
  // Ziel: {c,r} oder {bench:i}. Tauscht oder kombiniert automatisch.
  S.move = (u, to) => {
    if (S.phase !== 'prep') return { err: 'Während der Welle kann nicht umgestellt werden.' };
    if (!mineNow(u)) return { err: 'Dieser Trupp gehört einem anderen Spieler.' };
    const onBench = S.bench.indexOf(u);
    const other = to.bench !== undefined ? S.bench[to.bench] : S.units.find(w => w !== u && covers(w, to.c, to.r)) || null;
    if (other === u) return { ok: 1 };
    if (other && !mineNow(other)) return { err: 'Hier steht schon ein Trupp eines Mitspielers.' };
    if (to.bench === undefined && !other && !(to = S.snap(u, to.c, to.r))) return { err: 'Hier ist kein Platz für einen Trupp.' };
    if (other) { const res = S.combine(u, other); if (res) return { ok: 1, res, unit: other }; } const fremd = S.fehlt(u, other);
    if (to.bench === undefined && onBench >= 0 && !other && S.fielded() >= S.cap()) return { err: `Höchstens ${S.cap()} Trupps auf dem Feld.` };
    const from = { c: u.c, r: u.r }; if (other && to.bench === undefined) to = { c: other.c, r: other.r };
    removeUnit(u); if (other) removeUnit(other);
    const put = (w, t) => {
      if (t.bench !== undefined) { S.bench[t.bench] = w; w.c = w.r = -1; }
      else { w.c = t.c; w.r = t.r; S.units.push(w); reset(w); }
    };
    put(u, to); if (other) put(other, onBench >= 0 ? { bench: onBench } : from);
    return fremd ? { ok: 1, hinweis: 'Diese Fusion ist noch gesperrt. Tippt einen der beiden Trupps an, dort könnt ihr den Lehrbrief lernen.' } : { ok: 1 };
  };
  S.place = (key, lvl, c, r, owner) => { if (!free(null, c, r)) return null; const u = S.makeUnit(key, lvl, owner); u.c = c; u.r = r; S.units.push(u); reset(u); return u; };
  S.value = u => G.parts(u.key).length > 1 ? 10 * Math.pow(2, u.lvl - 1) : (u.lvl === 1 ? 2 : u.lvl === 2 ? 5 : 11);
  S.sell = u => { if (S.phase !== 'prep' || !mineNow(u)) return; const vor = [...S.players[u.owner].ruest]; S.gold += S.value(u); removeUnit(u); DING.ablegen(u); DING.verteile(u.owner, vor); };
  S.ruesten = (u, d) => !u || S.phase !== 'prep' || !mineNow(u) ? { err: 'Das geht gerade nicht.' } : DING.ruesten(u, d);
  S.frisch = u => { if (u.c >= 0) reset(u); };
  if (opts.belag === 'vor') Object.assign(S, { belag: 1, schwur: 'ohne', frei: free, stelleHin: (u, c, r) => { u.c = c; u.r = r; if (c >= 0) reset(u); }, wuerfel: v => { if (v !== undefined) dice.set(v); return dice.get(); } }); // Vorbereitung bei der Belagerung, js/belagerung.js

  // ---------- Laden ----------
  const inPool = k => S.pool.includes(k) && k !== S.banned, classPool = () => S.pool.filter(inPool);
  // Ein Angebot ist 'klasse' (Stufe 1) oder 'schlüssel:stufe'. Bessere Ware kostet mindestens so viel wie selbst kombiniert, sonst wird man durch Kaufen zu schnell stark
  S.offer = o => { const [key, l] = o.split(':'), lvl = +l || 1; return { key, lvl, cost: Math.max(S.value({ key, lvl }), (G.parts(key).length > 1 ? C.FUSION_COST[lvl - 1] : C.CLASS_COST[lvl - 1]) - REISE.rabatt()) }; }; // nie unter dem Verkaufswert
  const odds = k => { const m = C.MARKET[k]; return S.wave < m.FROM ? 0 : Math.min(m.MAX, m.START + m.STEP * (S.wave - m.FROM)); };
  const fusionWare = lvl => { const ok = Object.keys(G.FUSIONS).filter(k => G.parts(k).every(inPool) && S.kennt(k)); if (!ok.length) return pick(classPool()) + ':2'; const mine = [...S.units.filter(mineNow), ...S.bench].filter(u => u && ok.includes(u.key) && u.lvl < C.MAX_LVL).map(u => u.key); return (mine.length && rng() < .4 ? pick(mine) : pick(ok)) + ':' + lvl; };
  // fresh: neue Welle; was in ihr zum ersten Mal ausliegt, ist sicher einmal dabei. Eingefrorene Ware (S.eis) bleibt liegen, nur leere Plätze und Verbanntes werden ersetzt
  S.rollShop = fresh => {
    // leichte Hilfe: ein Angebot passt immer zu etwas, das ihr schon habt
    const own = [...S.units.filter(mineNow), ...S.bench].filter(u => u && G.CLASSES[u.key] && u.key !== S.banned).map(u => u.key);
    const alt = S.eis ? S.shop : [];
    S.shop = Array.from({ length: C.SHOP + (REISE.selbst('k5') ? 1 : 0) }, (_, i) => {
      if (alt[i] && !G.parts(S.offer(alt[i]).key).includes(S.banned)) return alt[i];
      if (S.reise && S.reise.markt) { const a = G.aktVon(REISE.knoten().z); return i < 2 ? fusionWare(a > i ? 2 : 1) : i === 2 ? (own.length ? pick(own) : pick(classPool())) + (a ? ':3' : ':2') : pick(classPool()) + ':2'; } // Händler: nur ausgebildete Ware, mit jedem Akt besser
      const last = fresh && i === C.SHOP - 1, neu = k => last && S.wave === C.MARKET[k].FROM, q = S.wave < C.MARKET.lvl2.FROM ? 1 : rng(), f2 = odds('fuse2'), f = f2 + odds('fuse'), l2 = f + odds('lvl2');
      if (neu('fuse2') || (i && q < f2)) return fusionWare(2);
      if (neu('fuse') || (i && q < f)) return fusionWare(1);
      return (i === 0 && own.length ? pick(own) : pick(classPool())) + (neu('lvl2') || q < l2 ? ':2' : '');
    });
  };
  S.reroll = () => { if (S.freeRolls > 0) S.freeRolls--; else if (S.gold < C.REROLL) return false; else S.gold -= C.REROLL; S.eis = false; S.rollShop(); return true; };
  // Laden einfrieren: kostet nichts und hält bis zur nächsten Welle, danach taut er auf. Neu würfeln taut ihn sofort auf
  S.frieren = an => { if (an && !S.shop.some(Boolean)) return { err: 'Der Laden ist leer.' }; S.eis = an; return { ok: true }; };
  // to: gleich an einen Platz, {c, r} oder {bench}. Steht dort ein passender Trupp, werden beide sofort vereint. Bei err bleibt alles, wie es war
  S.buy = (i, to) => {
    let slot = S.bench.indexOf(null), ziel = null;
    if (!S.shop[i]) return { err: 'Schon angeheuert.' };
    const { key, lvl, cost } = S.offer(S.shop[i]);
    if (S.gold < cost) return { err: 'Nicht genug Gold.' };
    if (to) {
      const probe = { key, lvl, owner: S.cur, c: -1, r: -1 }, feld = to.bench === undefined;
      ziel = feld ? S.units.find(w => covers(w, to.c, to.r)) || null : S.bench[to.bench]; if (ziel && !S.canCombine(probe, ziel)) { if (feld) return { err: 'Hier steht schon ein Trupp.' }; ziel = to = null; }
      else if (!ziel && !feld) slot = to.bench;
      else if (!ziel) { if (!(to = S.snap(probe, to.c, to.r))) return { err: 'Hier ist kein Platz für einen Trupp.' }; if (S.fielded() >= S.cap()) return { err: `Höchstens ${S.cap()} Trupps auf dem Feld.` }; }
    }
    const direkt = to && (ziel || to.bench === undefined); if (slot < 0 && !direkt) return { err: 'Die Reserve ist voll.' };
    const neu = S.makeUnit(key, lvl); let res = null; S.gold -= cost; S.shop[i] = null; if (!direkt) S.bench[slot] = neu; else if (ziel) res = S.combine(neu, ziel); else { neu.c = to.c; neu.r = to.r; S.units.push(neu); reset(neu); } if (!S.shop.some(Boolean)) S.eis = false;
    S.picks[key] = (S.picks[key] || 0) + 1;
    let copy = false;
    if (lvl === 1 && G.CLASSES[key] && has('zwilling_a') && rng() < 0.2) { const j = S.bench.indexOf(null); if (j >= 0) { S.bench[j] = S.makeUnit(key, lvl); copy = true; } }
    DING.verteile(S.cur); return { ok: 1, copy, res, slot: direkt ? -1 : slot };
  };

  // ---------- Schaden ----------
  const dmgOf = (u, t) => {
    let d = u.s.dmg;
    const drop = Math.max(0, hAt(u) - hAt(t));
    return d * (1 + drop * (has('isolde_a') ? 0.35 : 0.1));
  };
  const foes = (p, r, f) => S.enemies.filter(e => e.alive && dist(e, p) <= r && (!f || f(e)));
  const near = (list, p) => { let b = null, bd = 1e9; for (const o of list) { const d = dist(o, p); if (d < bd) { bd = d; b = o; } } return b; };
  const burn = (e, dps, t = 3, src) => { if (!e.burn || e.burn.dps <= dps) e.burn = { dps, t, src }; else e.burn.t = Math.max(e.burn.t, t); };
  const bees = (e, dps, src, t = 4, moth) => { e.bees = e.bees || []; if (e.bees.length < 8) return void e.bees.push({ dps, t, src, moth }); const w = e.bees.reduce((a, b) => b.dps < a.dps ? b : a); if (w.dps < dps) Object.assign(w, { dps, t, src, moth }); else w.t = Math.max(w.t, t); };
  const stun = (e, t) => { e.stun = Math.max(e.stun, e.big ? t * 0.35 : t); };
  const slow = (e, f, t) => { e.slowF = e.slow > 0 ? Math.min(e.slowF, f) : f; e.slow = Math.max(e.slow, t); };

  // Nur für die Auswertung, ohne Einfluss auf den Kampf: u.fing = abgefangener Schaden, u.half = Heilung und Schaden, den andere dank u mehr machen
  const helfer = (w, u, n) => { if (w && w.unit && w !== u && n > 0) w.half += n; };
  const HONEY = 0.5; // Anteil, den jeder Mitverklebte erleidet; geteilter Schaden wird nicht noch einmal geteilt
  function hit(e, amount, src, o = {}) {
    if (BEL) return BEL.treffer(e, amount, src, o);
    if (!e.alive || amount <= 0 || e.entsteht > 0) return;
    if (!o.dot) amount = Math.max(amount * 0.25, amount - e.armor * (o.shot ? 1.5 : 1));
    if (e.mark > 0) amount *= 1.35;
    if (e.wall > 0) amount *= 1 - G.BOSS.hauptmann.SCHUTZ;
    if (e.lit > 0) amount *= 1 + e.litF;
    amount = DING.schaden(e, FUND.schaden(e, amount, src, o), src, o);
    if (e.sleep > 0 && !o.dot && !o.shared) { amount *= 2; e.sleep = 0; fx('crit', { x: e.x, z: e.z }); }
    if (e.honey && !o.shared) {
      const g = S.enemies.filter(x => x.alive && x !== e && x.honey === e.honey);
      if (g.length) { const part = amount * HONEY; for (const x of g) hit(x, part, src, { dot: 1, shared: 1 }); }
    }
    const real = Math.min(e.hp, amount);
    if (src) { src.done += real; if (!src.unit && src.owner) src.owner.done += real; }
    { const w = src && (src.unit ? src : src.owner); if (w && w.unit) { if (src.unit && w.haste > 0 && w.hasteF > 1) helfer(w.hasteVon, w, real * (1 - 1 / w.hasteF)); if (e.lit > 0) helfer(e.litVon, w, real * (1 - 1 / (1 + e.litF))); if (e.mark > 0) helfer(e.markVon, w, real * (1 - 1 / 1.35)); } }
    e.hp -= amount; e.flash = 0.12;
    if (!o.dot && has('mechthild_a') && rng() < 0.3) burn(e, 7 + S.wave * 1.5, 3, src);
    if (!o.dot && src) { const w = src.unit ? src : src.owner; if (w && w.unit) element(w, e); if (e.alive) FUND.traf(src, e, real); if (e.alive) DING.traf(src, e, real); }
    if (e.alive && e.hp <= 0) die(e, src);
  }
  // Schwüre mit Elementen: wirken bei jedem direkten Treffer eines Trupps oder seiner Beschworenen
  function element(u, e) {
    const id = S.players[u.owner].schwur, W = G.SCHWUR;
    if (id === 'mechthild') { if (ELEM.nass(e)) ELEM.trifft('feuer', e, u.s.dmg * .5, u, 1); else burn(e, u.s.dmg * W.FEUER.DPS, 3, u); }
    else if (id === 'isolde') {
      slow(e, W.FROST.SLOW, 2); e.kalt = 2; if (++u.ladung % W.FROST.EVERY || e.hp <= 0) return;
      const t = e.big ? W.FROST.TIME * .35 : W.FROST.TIME; stun(e, W.FROST.TIME); e.frost = Math.max(e.frost || 0, t); fx('ring', { x: e.x, z: e.z, r: 1.3, color: 0x9fd8ff }); fx('spike', { x: e.x, z: e.z, r: 1, glow: 1 }); ELEM.trifft('frost', e, u.s.dmg * .5, u, 1);
    } else if (id === 'zwilling') {
      if (++u.ladung % W.STURM.EVERY) return; ELEM.trifft('blitz', e, u.s.dmg * .5, u, 1); const seen = [e]; let cur = e;
      for (let i = 0; i < W.STURM.JUMPS; i++) { const n = near(foes(cur, 4, x => !seen.includes(x)), cur); if (!n) break; fx('zap', { x: cur.x, z: cur.z, x2: n.x, z2: n.z }); seen.push(n); cur = n; }
      for (const x of seen.slice(1)) hit(x, u.s.dmg * W.STURM.DMG, u, { dot: 1, shared: 1 }); if (seen.length < 2) { fx('zap', { x: u.x, z: u.z, x2: e.x, z2: e.z }); hit(e, u.s.dmg * W.STURM.DMG, u, { dot: 1, shared: 1 }); }
    }
  }
  function die(e, src) {
    if (e.letzter) return KAMPF.letzter(e);
    e.hp = 0;
    if (e.revive) { e.revive = 0; e.down = 2.2; e.alive = false; fx('puff', { x: e.x, z: e.z, color: 0x6d7a68 }); return; }
    e.alive = false; e.gone = true; S.kills++; KAMPF.fiel(e); FUND.tod(e); DING.tod(e, src && (src.unit ? src : src.owner));
    fx('death', { x: e.x, z: e.z, scale: e.scale });
    if (e.burn && has('mechthild_u')) { fx('ring', { x: e.x, z: e.z, r: 2.4, color: 0xe2642a }); const d = 30 + e.maxHp * 0.15; later(0.12, () => foes(e, 2.4).forEach(x => { hit(x, d, null, { dot: 1 }); burn(x, 10, 2); })); }
    if (e.burn && has('duo_gold') && rng() < 0.5) { const w = src && (src.unit ? src : src.owner); S.players[w && w.unit ? w.owner : e.side].gold++; fx('proc', { x: e.x, z: e.z, text: '+1 Gold' }); }
    if (e.poison) { const p = e.poison, n = foes(e, 2.9); if (n.length) { proc(p.src, 'Die Pest springt über'); fx('ring', { x: e.x, z: e.z, r: 2.9, color: 0x7f9a3a }); n.forEach(x => { if (!x.poison || x.poison.dps < p.dps) x.poison = { ...p, t: 5 }; }); } }
    for (const b of e.bees || []) { const n = near(foes(e, 4), e); if (n) { bees(n, b.dps, b.src, Math.max(2, b.t), b.moth); fx('swarm', { x: e.x, z: e.z, x2: n.x, z2: n.z, moth: b.moth }); } }
    const k = src && (src.unit ? src : src.owner);
    // Knuts Kopfgeld: wer tötet, kassiert; bei Bränden ohne Urheber der Spieler dieser Seite. Von Anführern Gerufene bringen nichts
    const p = k && k.unit ? k.owner : e.side; if (e.sold && oath(p, 'knut')) { const n = G.SCHWUR.SOLD[e.boss ? 'boss' : e.big ? 'big' : e.key] || 1; S.players[p].gold += n; S.players[p].sold += n; fx('proc', { x: e.x, z: e.z, text: `+${n} Gold` }); }
    if (k && k.unit) {
      const a = ACT[k.key]; if (a.kill) a.kill(k, e);
      if (has('knut_k') && line(k, 'assa') && rng() < 0.6) { S.players[k.owner].gold++; fx('proc', { x: e.x, z: e.z, text: '+1 Gold' }); }
    }
    if (e.burn && e.burn.src && e.burn.src.unit && oath(e.burn.src.owner, 'mechthild')) { const b = e.burn; fx('ring', { x: e.x, z: e.z, r: 2.4, color: 0xe2642a }); foes(e, 2.6).forEach(x => burn(x, b.dps, 3, b.src)); }
    if (k && k.unit && oath(k.owner, 'namenlos') && !e.fly && S.allies.filter(a => a.alive && a.schwur && a.owner.owner === k.owner).length < G.SCHWUR.SCHATTEN.MAX) { const W = G.SCHWUR.SCHATTEN; summon('shadow', e.x, e.z, e.maxHp * W.HP, e.dmg * W.DMG, k, { ttl: W.TTL, schwur: 1 }); }
    NEU.die(e, src);
    // Seelen sind für alle da, die Leiche bekommt nur einer
    for (const u of S.units) if (u.alive && ACT[u.key].soul && dist(u, e) <= u.s.range) ACT[u.key].soul(u);
    for (const u of S.units) if (u.alive && ACT[u.key].corpse && dist(u, e) <= (ACT[u.key].corpseR || 4)) { if (ACT[u.key].corpse(u, e)) break; }
  }

  function hurt(u, amount, e) {
    if (!u.alive) return; if (S.zonen.length) amount *= KAMPF.schutz(u);
    const roh = amount;
    if (!u.unit) { if (u.owner && u.owner.unit) u.owner.fing += Math.min(roh, Math.max(0, u.hp) + (u.armor || 0)); u.hp -= Math.max(1, amount - (u.armor || 0)); u.flash = 0.1; if (e) KAMPF.traf(u, amount, e); if (u.hp <= 0) { u.alive = false; fx('puff', { x: u.x, z: u.z, color: 0xb8b2a0 }); } return; }
    if (u.inv > 0 || u.dying > 0) return;
    if (u.s.kind === 'leap' && rng() < 0.5) { fx('miss', { x: u.x, z: u.z }); return; }
    const a = ACT[u.key];
    if (a.parry && a.parry(u, e)) return;
    let armor = u.s.armor + (u.out ? 0 : u.ground.armor) + (has('balduin_a') && !u.out ? Math.min(5, Math.floor(u.still / 4)) : 0);
    amount = Math.max(amount * 0.2, amount - armor);
    if (S.allies.some(w => w.alive && w.kind === 'pavese' && P(u) > P(w) - 0.2 && dist(w, u) < 3.2)) amount *= 0.5;
    if (u.guard > 0) amount *= .5;
    u.fing += Math.max(0, roh - amount) + Math.min(amount, Math.max(0, u.hp)); u.hp -= amount; u.flash = 0.1;
    if (a.hurt) a.hurt(u, amount, e); if (e) { KAMPF.traf(u, amount, e); FUND.verletzt(u, amount, e); }
    if (e && oath(u.owner, 'balduin')) { // Dornen, und nach je einem Viertel verlorenen Lebens ein Beben
      const W = G.SCHWUR.STEIN; if (!e.range) hit(e, amount * W.BACK, u, { dot: 1, shared: 1 }); u.wut += amount;
      if (u.wut >= u.maxHp * W.AT) { u.wut = 0; fx('blast', { x: u.x, z: u.z, r: 2.8, color: 0x7a624a, dirt: 1 }); fx('spike', { x: u.x, z: u.z, r: 2.5, flag: 1 }); foes(u, 2.8, x => !x.fly).forEach(x => { hit(x, u.s.dmg * W.DMG, u, { dot: 1, shared: 1 }); stun(x, W.STUN); }); }
    }
    if (has('duo_gefecht') && u.hp < u.maxHp * 0.3 && !u.used.gefecht) { u.used.gefecht = 1; u.hp = Math.max(1, u.hp); u.inv = 2; fx('proc', { x: u.x, z: u.z, text: 'Letztes Gefecht' }); return; }
    if (u.hp <= 0) fall(u);
  }
  function fall(u) {
    u.hp = 0;
    if (u.key === 'wache+toten' && !u.used.grave) { u.used.grave = 1; u.alive = false; u.grave = 3; proc(u, 'Grabstein'); return; }
    if (has('walburga_u') && !S.wakeUsed) { S.wakeUsed = true; u.hp = u.maxHp; u.inv = 2; fx('proc', { x: u.x, z: u.z, text: 'Noch nicht!' }); return; }
    const z = S.units.find(t => t !== u && t.alive && t.key === 'alch+glocke' && (t.used.rew || 0) < t.lvl && dist(t, u) <= t.s.range);
    if (z) { z.used.rew = (z.used.rew || 0) + 1; u.hp = u.maxHp; u.inv = 1; proc(z, 'Zeit zurück!'); fx('ring', { x: u.x, z: u.z, r: 1.2, color: 0x9fc4e0 }); return; }
    if (has('kunibert_u') && !u.used.headless) { u.used.headless = 1; u.dying = 4; u.hp = 1; fx('proc', { x: u.x, z: u.z, text: 'Kopflos weiter' }); return; }
    if (REISE.von(u.owner, 'w4') && !S.atem[u.owner]) { S.atem[u.owner] = 1; u.hp = u.maxHp * .4; u.inv = 1; fx('proc', { x: u.x, z: u.z, text: 'Letzter Atem' }); return; }
    kill(u);
  }
  function kill(u) {
    u.alive = false; u.hp = 0; u.dying = 0; u.temp = 0; FUND.gefallen(); DING.gefallen(u);
    fx('death', { x: u.x, z: u.z, scale: 1 });
    if (oath(u.owner, 'walburga') && !u.geist) { u.geist = true; u.s.dmg *= G.SCHWUR.GEIST; u.cd = Math.max(u.cd, .6); fx('proc', { x: u.x, z: u.z, text: 'Wacht weiter' }); }
    if (has('walburga_a')) S.units.forEach(n => { if (n.alive && n !== u && dist(n, u) < 3) heal(n, n.maxHp * 0.5); });
    if (has('duo_grab') && !u.used.grab) { u.used.grab = 1; for (const s of [-.35, .35]) summon('skel', u.x, u.z + s, 120 * Math.pow(C.LVL_MULT, u.lvl - 1), 16 * Math.pow(C.LVL_MULT, u.lvl - 1), u); }
  }
  function heal(u, a, von) { if (!u.alive || u.hp >= u.maxHp || u.dying > 0) return; if (von && von.unit) von.half += Math.min(a, u.maxHp - u.hp); u.hp = Math.min(u.maxHp, u.hp + a); fx('heal', { x: u.x, z: u.z }); }
  function summon(kind, x, z, hp, dmg, owner, o = {}) {
    if (has('walburga_k')) { hp *= 1.8; dmg *= 1.8; }
    const a = { id: nid++, kind, x: clamp(x, .3, C.W - 1.2), z: clamp(z, .3, C.H - .3), hp, maxHp: hp, dmg, owner, alive: true, eng: 0, block: 1, spd: 1.3, int: 1, cd: 0.3, ttl: 25, scale: 1, done: 0, ...o };
    if (BEL) BEL.neu(a); S.allies.push(a); fx('puff', { x: a.x, z: a.z, color: kind === 'shadow' ? 0x2a2433 : 0x8f8a78 }); return a;
  }
  const mine = (u, kind) => S.allies.filter(a => a.alive && a.owner === u && a.kind === kind);
  const L = u => Math.pow(C.LVL_MULT, u.lvl - 1);
  const shoot = (u, t, color, fn, arc = 0.4) => { const d = 0.08 + dist(u, t) * 0.045; fx('shot', { x: u.x, z: u.z, tgt: t, x2: t.x, z2: t.z, dur: d, color, arc }); later(d, fn); };
  // Alles in einer Linie von u durch t
  const lineFoes = (u, t, len, w) => { const dx = t.x - u.x, dz = t.z - u.z, m = Math.hypot(dx, dz) || 1; return S.enemies.filter(e => { if (!e.alive || (e.fly && u.s.kind !== 'ranged')) return false; const ex = e.x - u.x, ez = e.z - u.z, a = (ex * dx + ez * dz) / m, b = Math.abs(ex * dz - ez * dx) / m; return a > -0.2 && a < len && b < w; }); };
  const boom = (u, p, r, d, bd, color = 0xe2642a) => { fx('ring', { x: p.x, z: p.z, r, color }); foes(p, r).forEach(e => { hit(e, d, u); if (bd) burn(e, bd, 3, u); }); };
  const melee = (u, t, m = 1) => { fx('slash', { x: u.x, z: u.z, x2: t.x, z2: t.z }); hit(t, dmgOf(u, t) * m, u); };
  const spear = (u, t, m = 1, len = u.s.range) => { fx('thrust', { x: u.x, z: u.z, x2: t.x, z2: t.z, len }); lineFoes(u, t, len + .2, .9).forEach(e => hit(e, dmgOf(u, e) * m * (e.big ? 1.8 : 1), u)); };
  const knock = (e, u, f) => { if (e.boss) return; if (e.big) f *= .4; const m = dist(e, u) || 1, nx = clamp(e.x + (e.x - u.x) / m * f, .1, C.W - 1), nz = clamp(e.z + (e.z - u.z) / m * f, .2, C.H - .2); if (!G.blocked(nx | 0, nz | 0)) { e.x = nx; e.z = nz; } };

  // ---------- Verhalten jeder Klasse und Fusion ----------
  // Reihe des Bannerherrn: solo dieselben Zeilen, im Koop gleich weit seitlich auf derselben Seite und nicht zu weit weg
  const sameRow = (n, u) => { if (!G.KOOP) return Math.abs(n.r - u.r) < FOOT; const i = G.sideOf(u.c + HALF, u.r + HALF), lz = w => G.toLocal(i, w.c + HALF, w.r + HALF)[1]; return Math.abs(lz(n) - lz(u)) < FOOT && dist(n, u) < 20; };
  const ACT = {
    wache: { act: (u, t) => melee(u, t) },
    bogen: { act: (u, t) => shoot(u, t, 0xd9cfae, () => hit(t, dmgOf(u, t), u, { shot: 1 })) },
    assa: { act: (u, t) => { melee(u, t, u.fresh ? 2 : 1); u.fresh = 0; } },
    speer: { act: (u, t) => spear(u, t) },
    alch: { act: (u, t) => shoot(u, t, 0xe2642a, () => boom(u, t, 2, dmgOf(u, t), u.s.dmg * .35), 1.6) },
    glocke: { act: u => { fx('ring', { x: u.x, z: u.z, r: u.s.range, color: 0xd9c98a }); S.units.forEach(n => { if (n.alive && dist(n, u) <= u.s.range) { heal(n, u.s.dmg * 1.2, u); n.hasteVon = u; n.hasteF = n.haste > 0 ? Math.max(n.hasteF, 1.1 + .12 * u.lvl) : 1.1 + .12 * u.lvl; n.haste = 3.2; } }); } },
    imker: { act: (u, t) => { fx('swarm', { x: u.x, z: u.z, x2: t.x, z2: t.z }); later(.4, () => { if (t.alive) bees(t, u.s.dmg, u); }); } },
    toten: {
      act: (u, t) => melee(u, t), corpseR: 6.5,
      corpse: (u, e) => { if (mine(u, 'skel').length >= 3) return; summon('skel', e.x, e.z, 160 * L(u), 24 * L(u), u); proc(u, 'Steh auf!'); return true; },
    },

    'wache+bogen': {
      start: u => { const p = out(u, 1.4); summon('pavese', Math.max(p.x, .5), p.z, 380 * L(u), 0, u, { spd: 0, block: 2, ttl: 999, armor: 5 }); proc(u, 'Setzschild'); },
      act: (u, t) => shoot(u, t, 0xd9cfae, () => hit(t, dmgOf(u, t), u, { shot: 1 })),
    },
    'wache+assa': {
      act: (u, t) => melee(u, t),
      parry: (u, e) => { if (!e || ++u.n % 3) return false; proc(u, 'Pariert'); { const p = out(e, .5); fx('dash', { x: u.x, z: u.z, x2: p.x, z2: p.z }); } hit(e, dmgOf(u, e) * 3, u); stun(e, 1); return true; },
    },
    'wache+speer': {
      act: (u, t) => spear(u, t),
      engage: (u, e) => { proc(u, 'Aufgespießt'); fx('thrust', { x: u.x, z: u.z, x2: e.x, z2: e.z, len: 1.6 }); hit(e, u.s.dmg * (1 + e.spd * 1.3), u); },
    },
    'wache+alch': {
      act: (u, t) => { melee(u, t); burn(t, u.s.dmg * .3, 2, u); },
      hurt: (u, a) => { u.store += a; const need = u.maxHp * .1; if (u.store >= need) { u.store = 0; proc(u, 'Pech!'); boom(u, u, 2.7, u.s.dmg * 1.6 + need * .5, u.s.dmg * .6); } },
    },
    'wache+glocke': {
      act: (u, t) => melee(u, t),
      hurt: u => { if (u.bellCd > 0) return; u.bellCd = 2.2; proc(u, 'DONG'); fx('ring', { x: u.x, z: u.z, r: 2.7, color: 0xd9c98a }); foes(u, 2.7).forEach(e => { stun(e, 1.2); hit(e, u.s.dmg * .9, u); }); },
    },
    'wache+imker': {
      act: (u, t) => melee(u, t),
      hurt: (u, a, e) => { if (u.bellCd > 0 || !e || !e.alive) return; u.bellCd = .5; proc(u, 'Hornissen!'); fx('swarm', { x: u.x, z: u.z, x2: e.x, z2: e.z }); bees(e, u.s.dmg * .55, u); },
    },
    'wache+toten': { act: (u, t) => melee(u, t) },
    'bogen+assa': {
      act: (u, t) => shoot(u, t, 0x9a8fc0, () => hit(t, dmgOf(u, t), u, { shot: 1 }), .15),
      kill: (u, e) => { if (u.back > 0 || !u.alive || e.fly) return; proc(u, 'Aus dem Schatten'); fx('dash', { x: u.x, z: u.z, x2: e.x, z2: e.z }); u.x = e.x; u.z = e.z; u.back = .7; u.out = true; u.inv = Math.max(u.inv, .7); fx('ring', { x: e.x, z: e.z, r: 2.2, color: 0x9a8fc0 }); later(.15, () => foes(e, 2.2, x => !x.fly).forEach(x => hit(x, u.s.dmg * .8, u))); },
    },
    'bogen+speer': {
      act: (u, t) => { const l = lineFoes(u, t, 15, .9); const m = dist(u, t) || 1; fx('bolt', { x: u.x, z: u.z, x2: u.x + (t.x - u.x) / m * 15, z2: u.z + (t.z - u.z) / m * 15 }); if (l.length > 1) proc(u, l.length + ' durchbohrt'); else proc(u); l.forEach(e => later(dist(u, e) * .03, () => hit(e, dmgOf(u, e) * (e.big ? 1.5 : 1), u))); },
    },
    'bogen+alch': { act: (u, t) => shoot(u, t, 0xe2642a, () => { proc(u); boom(u, t, 2.3, dmgOf(u, t), u.s.dmg * .3); }, .8) },
    'bogen+glocke': {
      act: (u, t) => shoot(u, t, 0xd9c98a, () => {
        const seen = [t]; let cur = t, m = 1; hit(t, dmgOf(u, t), u, { shot: 1 });
        for (let i = 1; i <= 4; i++) { const n = near(foes(cur, 3.8, e => !seen.includes(e)), cur); if (!n) break; seen.push(n); m += .4; const a = cur, mm = m; later(i * .12, () => { fx('shot', { x: a.x, z: a.z, tgt: n, x2: n.x, z2: n.z, dur: .12, color: 0xd9c98a, arc: .3 }); hit(n, dmgOf(u, n) * mm, u, { shot: 1 }); }); cur = n; }
        if (seen.length > 2) proc(u, seen.length + 'er-Klang');
      }),
    },
    'bogen+imker': { act: (u, t) => shoot(u, t, 0xe0b040, () => { if (!t.alive) return; if (!(t.mark > 0)) proc(u, 'Markiert'); t.mark = 5; t.markVon = u; bees(t, u.s.dmg * .3, u); S.enemies.forEach(e => { if (e !== t && e.alive && e.bees && e.bees.length && dist(e, t) < 5) { bees(t, e.bees[0].dps * .5, e.bees[0].src); fx('swarm', { x: e.x, z: e.z, x2: t.x, z2: t.z }); } }); hit(t, dmgOf(u, t), u, { shot: 1 }); }) },
    'bogen+toten': {
      soul: u => { u.souls = Math.min(6 + u.lvl * 2, u.souls + 4); },
      act: (u, t) => { shoot(u, t, 0xd9cfae, () => hit(t, dmgOf(u, t), u, { shot: 1 })); if (u.souls) { proc(u, u.souls + ' Seelen'); for (let i = 0; i < u.souls; i++) later(i * .07, () => { const l = foes(u, u.s.range + 2), e = l[i % l.length]; if (e) shoot(u, e, 0x9fe0cf, () => hit(e, u.s.dmg * .7, u), 1.4); }); u.souls = 0; } },
    },
    'assa+speer': {
      land: (u, t, h0) => { const drop = Math.max(0, h0 - G.height(t.x, t.z)) + (has('isolde_u') ? 1 : 0), m = 1.2 + drop * .8; proc(u, drop > .7 ? 'Sturzflug!' : 'Einschlag'); fx('ring', { x: t.x, z: t.z, r: 2.3, color: 0xc9b48a }); foes(t, 2.3, e => !e.fly).forEach(e => { hit(e, u.s.dmg * m, u); stun(e, .5); }); u.landed = 1; },
      act: (u, t) => { spear(u, t, 1, 2.6); if (++u.n % 3 === 0) u.tgt = null; },
    },
    'assa+alch': { act: (u, t) => { const dps = u.s.dmg * .6; if (!t.poison || t.poison.dps <= dps) t.poison = { dps, t: 5, src: u }; melee(u, t); if (u.n++ % 3 === 2) u.tgt = null; } },
    'assa+glocke': {
      act: (u, t) => { melee(u, t); if (++u.n % 12 === 0) { const l = S.enemies.filter(e => e.alive && !e.big && e.hp < e.maxHp * .35); proc(u, 'Mitternacht'); fx('midnight', {}); l.forEach(e => { fx('ring', { x: e.x, z: e.z, r: .6, color: 0xc9d6e8 }); hit(e, e.hp + 1, u, { dot: 1 }); }); S.enemies.forEach(e => { if (e.alive) stun(e, .8); }); } },
    },
    'assa+imker': { pref: e => (e.sting || 0) * 2 + Math.min(e.hp, 900) / 80, act: (u, t) => { t.sting = (t.sting || 0) + 1; if (t.sting % 10 === 0) { proc(u, 'Zehnter Stich'); fx('ring', { x: t.x, z: t.z, r: .8, color: 0xe0b040 }); hit(t, u.s.dmg * 14, u, { dot: 1 }); } else melee(u, t); } },
    'assa+toten': { act: (u, t) => melee(u, t), kill: (u, e) => { if (mine(u, 'shadow').length < 4 + u.lvl) { proc(u, 'Schatten gestohlen'); summon('shadow', e.x, e.z, e.maxHp * .5 + 60 * L(u), 16 * L(u), u, { spd: 2, scale: Math.min(1.8, e.scale) }); } } },
    'speer+alch': {
      act: (u, t) => { const seen = []; let cur = u, n = t; for (let i = 0; i < 6 && n; i++) { fx('zap', { x: cur.x, z: cur.z, x2: n.x, z2: n.z }); seen.push(n); cur = n; n = near(foes(cur, 3.4, e => !seen.includes(e)), cur); } if (seen.length > 1) proc(u, 'Kettenblitz'); seen.forEach((e, i) => { hit(e, dmgOf(u, e) * Math.pow(.92, i), u); stun(e, .25); }); },
    },
    'speer+glocke': {
      act: u => { const row = S.units.filter(n => n !== u && n.alive && sameRow(n, u) && n.s.kind !== 'support'); let k = 0; for (const n of row) { heal(n, u.s.dmg * .6, u); const t = n.s.kind === 'leap' ? (n.tgt && n.tgt.alive && dist(n, n.tgt) < 2.4 ? n.tgt : null) : target(n); if (t) { ACT[n.key].act(n, t); k++; } } const t = near(foes(u, u.s.range, e => !e.fly), u); if (t) spear(u, t, 1.4); if (k) proc(u, 'Angriff!'); fx('row', { x: u.x, z: u.z }); },
    },
    'speer+imker': {
      act: (u, t) => { spear(u, t); const l = foes(t, 2.7).slice(0, 4 + u.lvl); if (l.length > 1) { const free = l.filter(e => !e.honey); if (free.length) proc(u, l.length + ' verklebt'); const id = (l.find(e => e.honey) || {}).honey || nid++; l.forEach(e => { e.honey = id; e.honeyT = 5; }); } l.forEach(e => slow(e, .45, 5)); },
    },
    'speer+toten': {
      act: (u, t) => spear(u, t), corpseR: 6.5,
      corpse: (u, e) => { if (e.fly || mine(u, 'wall').length >= 2 + u.lvl) return; proc(u, 'Knochenwall'); summon('wall', e.x, e.z, 260 * L(u), 0, u, { spd: 0, block: 1, ttl: 20 }); return true; },
    },
    'alch+glocke': { act: u => { fx('ring', { x: u.x, z: u.z, r: u.s.range, color: 0x9fc4e0 }); foes(u, u.s.range).forEach(e => { slow(e, .55, 2.2); hit(e, u.s.dmg, u); }); } },
    'alch+imker': { act: (u, t) => shoot(u, t, 0xa07ac0, () => { fx('ring', { x: t.x, z: t.z, r: 2.2, color: 0xa07ac0 }); const l = foes(t, 2.2); l.forEach(e => { if (!e.big) { e.conf = 2; e.confSrc = u; e.tgt = null; } hit(e, dmgOf(u, e), u); }); proc(u, 'Wahn'); }, 1.6) },
    'alch+toten': {
      act: (u, t) => melee(u, t), corpseR: 6.5,
      corpse: (u, e) => { let m = mine(u, 'patch')[0]; proc(u, m ? 'Angenäht' : 'Es lebt!'); if (!m) { summon('patch', e.x, e.z, 300 * L(u), 32 * L(u), u, { spd: 1.1, block: 2, ttl: 999, scale: 1.2, int: 1.3, aoe: 1.9 }); return true; } const g = e.big ? 4 : 2; m.maxHp += 45 * g * L(u); m.hp = Math.min(m.maxHp, m.hp + 90 * g * L(u)); m.dmg += 5 * g * L(u); m.scale = Math.min(2.6, m.scale + .09 * g); return true; },
    },
    'glocke+imker': { act: u => { const l = foes(u, u.s.range).sort((a, b) => (a.bees ? a.bees.length : 0) - (b.bees ? b.bees.length : 0)).slice(0, 3); if (!l.length) return; proc(u, 'Crescendo'); fx('ring', { x: u.x, z: u.z, r: 1.5, color: 0xe0b040 }); l.forEach(t => { fx('swarm', { x: u.x, z: u.z, x2: t.x, z2: t.z }); later(.4, () => { if (t.alive) bees(t, u.s.dmg, u); }); }); } },
    'glocke+toten': {
      act: u => { fx('ring', { x: u.x, z: u.z, r: u.s.range, color: 0x9fe0cf }); S.units.forEach(n => { if (n.alive && dist(n, u) <= u.s.range) heal(n, u.s.dmg * 1.6, u); }); foes(u, u.s.range).forEach(e => hit(e, u.s.dmg, u)); },
      tick: (u, dt) => { u.store += dt; if (u.store < 12) return; const l = S.units.filter(n => !n.alive && !n.grave); if (!l.length) return; u.store = 0; proc(u, 'Das Geläut ruft'); l.forEach(n => { n.alive = true; n.hp = n.maxHp * .6; n.temp = 8; { const p = heim(n); n.x = p.x; n.z = p.z; } n.tgt = null; n.cd = .3; n.out = false; fx('ring', { x: n.x, z: n.z, r: 1, color: 0x9fe0cf }); }); },
    },
    'imker+toten': {
      soul: u => { if (u.moths < 6 + u.lvl) { u.moths += 2; proc(u, u.moths + ' Schwärme'); } },
      act: (u, t) => { const l = foes(u, u.s.range + 1).sort((a, b) => P(a) < P(b) ? 1 : -1); for (let i = 0; i < Math.min(u.moths, Math.max(3, l.length * 2)); i++) { const e = l[i % l.length] || t; fx('swarm', { x: u.x, z: u.z, x2: e.x, z2: e.z, moth: 1 }); later(.4 + i * .05, () => { if (e.alive) bees(e, u.s.dmg, u, 3, 1); }); } },
    },
  };
  const NEU = G.ACTS_NEU({ S, C, HALF, FOOT, rng, dist, clamp, P, out, later, proc, fx, dmgOf, foes, near, burn, bees, stun, slow, hit, heal, summon, mine, L, shoot, lineFoes, boom, melee, spear, id: () => nid++ });
  S.ACT = Object.assign(ACT, NEU.acts);
  const FUND = G.FUNDE_NEU({ S, C, N, fx, hit, hurt, burn, slow, near, foes, dist, out, summon, later, each, has }); S.fundBefehl = FUND.befehl;
  S.boden = []; const ELEM = G.ELEMENTE_NEU({ S, C, fx, hit, burn, slow, stun, foes, dist, knock });
  const DING = S.dinge = G.AUSRUESTUNG({ S, fx, hit, burn, slow, stun, near, foes, dist, rng, ELEM });
  const KAMPF = G.KAMPF_NEU({ S, C, fx, hit, hurt, later, dist, clamp, P, out, rng });

  // ---------- Zielwahl ----------
  const rangeTo = (u, e) => (BEL ? BEL.reichweite(u, u.s.range) : u.s.range) + (e.big ? .4 : 0);
  function target(u) {
    const k = u.s.kind;
    if (k === 'ranged') { let b = null, bs = -1e9; for (const e of S.enemies) { if (!e.alive) continue; const d = dist(u, e); if (d > rangeTo(u, e)) continue; const s = P(e) + (e.fly ? 3 : 0) + (e.mark > 0 ? 2 : 0) + (BEL ? BEL.lockt(e) : 0) - d * .15; if (s > bs) { bs = s; b = e; } } return b; }
    if (k === 'melee') return near(S.enemies.filter(e => e.alive && !e.fly && dist(u, e) <= rangeTo(u, e)), u);
    return null;
  }
  function act(u, t) {
    const a = ACT[u.key];
    a.act(u, t); u.k = (u.k || 0) + 1; u.anim = .3;
    if (t) { u.face = Math.atan2(t.x - u.x, t.z - u.z); }
    if ((has('mechthild_k') && line(u, 'alch')) || (has('zwilling_k') && line(u, 'glocke'))) later(.35, () => { const t2 = t && !t.alive ? target(u) : t; if ((u.alive || u.geist) && (t2 || !t)) a.act(u, t2); });
    if (t && has('isolde_k') && line(u, 'bogen')) { const n = near(foes(t, 3.4, e => e !== t), t); if (n) later(.3, () => { fx('shot', { x: t.x, z: t.z, tgt: n, x2: n.x, z2: n.z, dur: .1, color: 0xd9cfae, arc: .1 }); hit(n, dmgOf(u, n) * .45, u, { shot: 1 }); }); }
    if (!t && has('kunibert_k')) t = near(foes(u, 5, e => !e.fly), u); // der Bannerherr greift ohne festes Ziel an
    if (t && has('kunibert_k') && line(u, 'speer') && u.k % 3 === 0) { fx('thrust', { x: u.x, z: u.z, x2: t.x, z2: t.z, len: 5 }); lineFoes(u, t, 5, .9).forEach(e => { hit(e, dmgOf(u, e), u); knock(e, u, 1.3); }); }
  }

  // ---------- Welle ----------
  const bossWave = w => S.endless && w > S.ziel && (w - S.ziel) % C.ENDLESS.BOSS === 0, ORT = () => S.heer && G.HEERE[S.heer].ort, EIGEN = b => Object.keys(G.ENEMIES).filter(k => G.ENEMIES[k].ort === ORT() && !G.ENEMIES[k].boss === !b && k !== 'brocken'), BOSSES = () => [...(ORT() ? EIGEN(1) : []), 'leitwolf', 'hauptmann', 'koenig']; // Heere mit eigenem Ort mischen sich auch im Endlos-Modus ein
  S.bossWave = bossWave;
  // Endlos: aus Wellennummer und trail gewürfelt, damit Vorschau, Welle und Spielstand übereinstimmen
  S.composition = w => { const l = grund(w); return REISE.an() && w === S.wave ? REISE.komposition(l) : l; };
  // Wellenspiel: Die zehn Wellen des Heeres auf ZIEL gestreckt, der Anführer kommt zuletzt
  const lang = w => {
    const L = C.WELLEN, H = G.HEERE[S.heer].waves, n = H.length; if (w < n) return H[w - 1]; const ende = w >= L.ZIEL, i = w - n, mehr = ende ? L.BOSS : L.MEHR[i];
    return Object.fromEntries(Object.entries(H[ende ? n - 1 : L.VORLAGE[i] - 1]).map(([k, z]) => [k, G.ENEMIES[k].big ? z : Math.round(z * mehr)]));
  };
  const grund = w => {
    if (S.nacht === 1 && w > S.ziel) return G.NACHT.WELLE;
    if (!S.endless || w <= S.ziel) {
      const l = S.wellen && S.heer ? lang(w) : (S.heer ? G.HEERE[S.heer].waves : G.WAVES)[(w - 1) % G.WAVES.length]; if (S.weg !== 'w_flut' || w !== S.wave) return l;
      return Object.fromEntries(Object.entries(l).map(([k, n]) => [k, G.ENEMIES[k].big ? n : Math.round(n * G.WEG.FLUT.MEHR)])); // Hochwasser: mehr Haufen, Große bleiben gleich viele
    }
    const r = G.mulberry(S.trail * 31 + w * 7919), k = w - S.ziel, out = {}, add = (key, n) => { if (n > 0) out[key] = (out[key] || 0) + n; }; let n = Math.min(C.ENDLESS.MAX, 10 + Math.floor(k / 2) + 2 * count('f_schar'));
    if (bossWave(w)) { const i = k / C.ENDLESS.BOSS - 1; for (let b = 0; b <= Math.min(2, Math.floor(i / 3)); b++) add(BOSSES()[(i + b) % BOSSES().length], 1); n = Math.max(6, n - 4); }
    else if (k > 1 && r() < .5) { const c = Math.min(4, 1 + Math.floor(k / 5)); add('koloss', c); n -= c * 2; }
    const pool = ['pluen', 'wolf', 'schuetz', 'schild', 'wieder', 'kraehe'], kinds = ORT() ? EIGEN() : []; while (kinds.length < 3) kinds.push(...pool.splice((r() * pool.length) | 0, 1)); if (ORT()) { const [x, y, z] = kinds; kinds.splice(0, 3, ...(r() < .5 ? [x, z, y] : [z, x, y])); }
    const a = Math.ceil(n * (.4 + r() * .15)), b = Math.ceil((n - a) * .6); add(kinds[0], a); add(kinds[1], b); add(kinds[2], n - a - b); return out;
  };
  // Koop: jede Seite bekommt ihre eigene Schar. Ab KOOP.FROM trifft es eine Seite härter, dort hilft man sich aus
  S.pressed = w => { if (N < 2 || w < C.KOOP.FROM || S.nacht === 1) return -1; let s = 0, was = -1; for (let i = C.KOOP.FROM; i <= w; i++) { s = (G.mulberry(S.trail + i * 7919)() * N) | 0; if (s === was && N > 2) s = (s + 1) % N; was = s; } return s; };
  S.sideComp = w => {
    const base = S.composition(w); if (N < 2) return [base]; if (S.nacht === 1) return S.players.map(() => base); const hard = S.pressed(w);
    return S.players.map((_, i) => { const o = {}; for (const [k, n] of Object.entries(base)) { const boss = G.ENEMIES[k].boss, m = hard < 0 ? n : boss ? (i === hard ? n : 0) : Math.max(1, Math.round(n * (i === hard ? C.KOOP.PRESS : C.KOOP.CALM))); if (m) o[k] = m; } return o; });
  };
  S.preview = () => Object.entries(S.composition(S.wave)).map(([k, n]) => ({ key: k, name: G.ENEMIES[k].name, much: G.ENEMIES[k].boss ? G.ENEMIES[k].selbst || 'er selbst' : G.ENEMIES[k].big ? (n === 1 ? 'einer' : 'mehrere') : n === 1 ? 'ein Haufen' : n <= 2 ? 'wenige Haufen' : n <= 4 ? 'mehrere Haufen' : 'viele Haufen' }));
  S.signs = () => { const c = S.composition(S.wave), n = Object.values(c).reduce((a, b) => a + b, 0), o = []; if (c.koenig) o.push('Der Wald verstummt'); if (c.leitwolf) o.push('Ein einzelnes Heulen, tiefer als alle anderen'); if (c.hauptmann) o.push('Kriegstrommeln schlagen im Gleichschritt'); if (c.koloss) o.push('Baumkronen wanken'); if (c.kraehe) o.push('Krähen kreisen'); if (c.wolf) o.push('Geheul im Unterholz'); if (c.wieder) o.push('Modergeruch zieht herüber'); for (const k in c) if (G.ENEMIES[k].zeichen) o.push(G.ENEMIES[k].zeichen); if (n >= 10) o.push('Vögel fliehen in Scharen'); if (!o.length) o.push('Äste knacken'); return o; };
  // von: wer ihn ruft (oder { linie }); er übernimmt dessen Weg, solange er in der Nähe steht. Ohne Ort tritt er am Waldrand auf den Weg
  S.spawn = (key, x, z, side, von) => {
    if (G.KOOP) { if (side === undefined) side = x === undefined ? (rng() * N) | 0 : G.sideOf(x, z); } else side = 0;
    const fly = G.ENEMIES[key].fly, rand = x === undefined; let k = von && von.linie >= 0 ? von.linie : -1, s = 0;
    if (rand) { if (k < 0) k = lanes[side][(rng() * lanes[side].length) | 0]; s = netz[k].s0; const p = netz[k].L.at(s); x = p.x; z = p.z; if (fly) { const [a, b] = G.outward(x, z), w = (rng() - .5) * 5; for (const f of [w, w * .4]) { const q = { x: x - b * f, z: z + a * f }; if (q.x > .3 && q.z > .3 && q.x < C.W - .3 && q.z < C.H - .3) { x = q.x; z = q.z; break; } } } }
    else if (!fly) { let n = k < 0 ? null : netz[k].L.naechste(x, z); if (!n || n.d > 3) for (const j of lanes[side]) { const m = netz[j].L.naechste(x, z); if (!n || m.d < n.d) { n = m; k = j; } } s = n.s; }
    const d = G.ENEMIES[key], sc = G.waveScale(S.wave, S.ziel) * C.STROM.KRAFT * (has('namenlos_u') ? .88 : 1), ds = G.waveDmg(S.wave, S.ziel) * (has('namenlos_u') ? .88 : 1);
    const id = nid++, sway = ++born, o = fly ? null : netz[k].L.at(s), tor = homeOf(side), e = { id, sway, key, ...d, x, z, maxHp: d.hp * sc, hp: d.hp * sc, dmg: d.dmg * ds, armor: d.armor || 0, alive: true, cd: rng() * .5, tgt: null, stun: 0, slow: 0, slowF: 1, mark: 0, conf: 0, side, linie: fly ? -1 : k, s: fly ? 0 : s, ab: 0, quer: d.big ? 0 : ((sway * .618) % 1 - .5) * 2 * C.STROM.VERSATZ, brems: 1, marsch: false, face: fly ? Math.atan2(tor.x - x, tor.z - z) : Math.atan2(o.dx, o.dz), met: null, sum: 6, shots: 0 };
    e.maxHp = e.hp *= (1 + .15 * fluch('f_blut')) * (d.boss ? 1 + .25 * fluch('f_ahnen') : 1); e.dmg *= 1 + .15 * fluch('f_klauen'); e.spd *= 1 + .12 * fluch('f_eile'); e.armor += 3 * fluch('f_rinde');
    if (S.weg === 'w_blut') { e.maxHp = e.hp *= G.WEG.BLUT.HP; e.dmg *= G.WEG.BLUT.DMG; } else if (S.weg === 'w_nebel') { e.spd *= G.WEG.NEBEL.SPD; if (e.range) e.range *= G.WEG.NEBEL.SICHT; }
    if (REISE.an()) REISE.gegner(e); if (has('u_pfeife')) e.spd *= .93; FUND.spawn(e); DING.spawn(e);
    if (!fly) { e.ab = dist(e, o); e.vx = x; e.vz = z; e.hs = s; e.ht = 0; }
    S.enemies.push(e); return e;
  };
  // Rudel, das am Waldrand nachrückt: n Haufen hintereinander auf dem Weg des Rufers
  S.ruf = (key, n, von) => { for (let i = 0; i < n; i++) queue.push({ k: key, side: von.side, von, t: S.time + i * C.STROM.LAENGE / (G.ENEMIES[key].spd * C.STROM.MARSCH), ruf: 1 }); queue.sort((a, b) => a.t - b.t); };
  // Wege, die die Gegner einer Seite nehmen: die Weglinien vom Waldrand bis zum Tor als Punkte im Abstand .2, nur zum Anzeigen (js/wegpfeile.js)
  S.pfade = side => (lanes[side] || []).map(k => { const { L, s0 } = netz[k]; return L.p.slice(Math.ceil(s0 / .2)).map(p => [p[0], p[1]]); });
  // Marschordnung einer Seite: ein Strom statt einzelner Schübe. Gleiche Art geht in Blöcken hintereinander, Anführer mit Gefolge davor und dahinter.
  // Es sind immer nur so viele Wege zugleich benutzt, dass die Kolonnen auf jedem fast aneinander anschließen; bei vielen Haufen wechselt der Strom unterwegs auf die übrigen Wege
  const marschordnung = (c, side) => {
    const B = C.STROM, bloecke = [], chefs = [], list = [];
    for (const [k, n] of Object.entries(c)) { const d = G.ENEMIES[k]; if (d.boss) { for (let i = 0; i < n; i++) chefs.push(k); continue; } const m = d.big ? n : Math.ceil(n / B.BLOCK); for (let i = 0; i < m; i++) bloecke.push(new Array(Math.floor((i + 1) * n / m) - Math.floor(i * n / m)).fill(k)); }
    for (let i = bloecke.length - 1; i > 0; i--) { const j = (rng() * (i + 1)) | 0;[bloecke[i], bloecke[j]] = [bloecke[j], bloecke[i]]; }
    for (const b of bloecke) list.push(...b); chefs.forEach((k, n) => list.splice(3 + n * 3, 0, k));
    const n = list.length, frei = k => B.LAENGE / (G.ENEMIES[k].spd * B.MARSCH) * (G.ENEMIES[k].fly ? .4 : 1), dauer = (n - 1) * Math.max(.8, 2 - n * .1) + (n > 2 ? 2 : 0); // dauer: so lange treten sie zusammen auf
    let summe = 0; for (let i = 0; i < n - 1; i++) summe += frei(list[i]);
    const alle = side === undefined ? [] : [...lanes[side]]; for (let i = alle.length - 1; i > 0; i--) { const j = (rng() * (i + 1)) | 0;[alle[i], alle[j]] = [alle[j], alle[i]]; }
    const zuFuss = list.filter(k => !G.ENEMIES[k].fly).length, breit = clamp(Math.round(summe / dauer || 0), 1, alle.length || 1), zuege = clamp(Math.floor(zuFuss / (2 * breit)), 1, Math.ceil(alle.length / breit) || 1);
    let t = .5, i = 0; return list.map(k => { const q = { k, side, t }; t += summe ? frei(k) / summe * dauer : 0; if (!G.ENEMIES[k].fly && alle.length) { q.von = { linie: alle[(Math.floor(i * zuege / zuFuss) * breit + i % breit) % alle.length] }; i++; } return q; });
  };
  S.startWave = comp => {
    if (S.phase !== 'prep') return false; if (S.reise && S.reise.markt) { REISE.weiter(); return true; } // vom Händler geht es ohne Kampf weiter
    if (N > 1) S.units.sort((a, b) => a.owner - b.owner || a.c - b.c || a.r - b.r); // gleiche Reihenfolge auf jedem Rechner
    S.players.forEach((_, i) => DING.verteile(i)); snap = S.save(); S.phase = 'fight'; S.time = 0; S.enemies = []; S.allies = []; S.traps = []; timers = []; S.wakeUsed = false; S.gateT = 0; S.gateUsed = false; S.leaked = 0; S.riegel = has('u_riegel'); S.atem = {}; KAMPF.start(); ELEM.leeren();
    S.units.forEach(u => { u.done = u.fing = u.half = 0; u.hasteVon = null; reset(u); });
    S.units.forEach(u => { const a = ACT[u.key]; if (a.start) a.start(u); }); REISE.start(); FUND.start(); DING.start(); S.players.forEach(p => { p.neuDing = []; });
    queue = []; S.total = 0; born = 0; // Versatz und Schlängeln der Gegner: je Welle gezählt, Kennnummern sind auf jedem Rechner anders
    (comp ? [comp] : S.sideComp(S.wave)).forEach((c, side) => { const l = marschordnung(c, comp && N > 1 ? undefined : side); queue.push(...l); S.total += l.length; }); queue.sort((a, b) => a.t - b.t);
    return true;
  };
  S.remaining = () => queue.length + S.enemies.filter(e => !e.gone).length;

  const heim = u => BEL ? BEL.heim(u) : { x: u.c + HALF, z: u.r + HALF };
  function stepUnit(u, dt) {
    if (u.grave > 0) { u.grave -= dt; if (u.grave <= 0) { u.grave = 0; u.alive = true; u.hp = u.maxHp; u.cd = .2; fx('ring', { x: u.x, z: u.z, r: 2.5, color: 0x9fe0cf }); foes(u, 2.5).forEach(e => { hit(e, u.s.dmg * 2, u); stun(e, 1.5); }); } return; }
    if (!u.alive && !u.geist) return;
    if (u.temp > 0 && (u.temp -= dt) <= 0) return kill(u);
    if (u.dying > 0 && (u.dying -= dt) <= 0) return kill(u);
    u.haste = Math.max(0, u.haste - dt); u.inv = Math.max(0, u.inv - dt); u.guard = Math.max(0, u.guard - dt); u.bellCd = Math.max(0, u.bellCd - dt); u.still = u.out ? 0 : u.still + dt; u.anim = Math.max(0, (u.anim || 0) - dt);
    if (u.back > 0 && (u.back -= dt) <= 0) { const p = heim(u); fx('dash', { x: u.x, z: u.z, x2: p.x, z2: p.z }); u.x = p.x; u.z = p.z; u.out = false; }
    if (u.alive && u.ground.heal && !u.out && !u.dying) u.hp = Math.min(u.maxHp, u.hp + u.maxHp * u.ground.heal * dt);
    if (u.frost > 0) { u.frost -= dt; return; } // eingefroren
    const a = ACT[u.key]; if (a.tick) a.tick(u, dt);
    u.cd -= dt * (u.haste > 0 ? u.hasteF : 1) * (u.s.kind === 'ranged' && u.eng > 0 ? C.PRESSED : 1);
    if (u.s.kind === 'leap') return stepLeap(u, dt);
    if (u.cd > 0) return;
    if (u.s.kind === 'support') { if (S.enemies.some(e => e.alive && P(e) > 1.5 && (!G.KOOP || dist(e, u) < 16))) { act(u, null); u.cd = u.s.int; } return; }
    const t = target(u); if (t) { act(u, t); u.cd = u.s.int; }
  }
  function stepLeap(u, dt) {
    const home = heim(u);
    if (u.tgt && (!u.tgt.alive || dist(u.tgt, home) > u.s.range + 1.5)) u.tgt = null;
    if (!u.tgt) {
      if (u.cd > 0) return;
      let b = null, bs = -1e9; const pref = ACT[u.key].pref || (e => (e.range ? 6 : 0) - e.hp / 80);
      for (const e of S.enemies) { if (!e.alive || e.fly || P(e) < 1.5 || dist(e, home) > u.s.range) continue; const s = pref(e) - (e.poison ? 5 : 0) + dist(e, home) * .2; if (s > bs) { bs = s; b = e; } }
      if (b) { const h0 = G.height(u.x, u.z), p = out(b, 1.4); fx('dash', { x: u.x, z: u.z, x2: p.x, z2: p.z }); u.x = Math.max(.3, p.x); u.z = p.z; u.out = true; u.tgt = b; u.cd = .2; u.inv = Math.max(u.inv, .6); u.fresh = 1; const a = ACT[u.key]; if (a.land) a.land(u, b, h0); }
      else if (u.out && !(u.back > 0)) { fx('dash', { x: u.x, z: u.z, x2: home.x, z2: home.z }); u.x = home.x; u.z = home.z; u.out = false; u.cd = .3; }
      return;
    }
    const t = u.tgt, d = dist(u, t), reach = t.big ? 2.3 : 1.9;
    if (d > reach) { const s = 3.2 * dt / d; u.x += (t.x - u.x) * s; u.z += (t.z - u.z) * s; }
    else if (u.cd <= 0) { act(u, t); u.cd = u.s.int; }
  }
  function stepAlly(a, dt) {
    if (!a.alive) return;
    a.ttl -= dt; if (a.ttl <= 0) { a.alive = false; return; }
    if (!a.spd) return;
    const dir = S.units.some(u => u.alive && u.key === 'glocke+imker'); const bf = dir ? 1.6 : 1;
    a.cd -= dt * bf;
    const t = near(S.enemies.filter(e => e.alive && !e.fly && P(e) > .8 && dist(e, a) < 7), a); if (!t) return;
    const d = dist(a, t), reach = 1.4 + (t.big ? .5 : 0) + (a.scale > 1.5 ? .3 : 0);
    if (d > reach) { const s = a.spd * dt / d; a.x += (t.x - a.x) * s; a.z += (t.z - a.z) * s; a.face = Math.atan2(t.x - a.x, t.z - a.z); }
    else if (a.cd <= 0) { a.cd = a.int; a.anim = .3; if (a.aoe) foes(t, a.aoe).forEach(e => hit(e, a.dmg, a)); else hit(t, a.dmg, a); fx('slash', { x: a.x, z: a.z, x2: t.x, z2: t.z }); }
    if (a.anim) a.anim = Math.max(0, a.anim - dt);
  }
  function dots(e, dt) {
    if (e.burn) { const b = e.burn; hit(e, b.dps * dt, b.src, { dot: 1 }); b.t -= dt; if (b.t <= 0) e.burn = null; }
    if (e.alive && e.poison) { hit(e, e.poison.dps * dt, e.poison.src, { dot: 1 }); if (e.alive && (e.poison.t -= dt) <= 0) e.poison = null; }
    if (e.alive && e.bees && e.bees.length) { const f = S.units.some(u => u.alive && u.key === 'glocke+imker') ? 1.6 : 1; for (const b of [...e.bees]) { if (!e.alive) break; hit(e, b.dps * f * dt, b.src, { dot: 1 }); b.t -= dt; } if (e.alive) e.bees = e.bees.filter(b => b.t > 0); }
  }
  function stepEnemy(e, dt) {
    if (e.down > 0) { e.down -= dt; if (e.down <= 0) { e.alive = true; e.hp = e.maxHp * .5; e.burn = e.poison = null; e.bees = null; e.down = 0; } return; }
    e.marsch = false; if (!e.alive) return;
    e.flash = Math.max(0, (e.flash || 0) - dt); e.anim = Math.max(0, (e.anim || 0) - dt); e.mark = Math.max(0, e.mark - dt); e.slow = Math.max(0, e.slow - dt); e.lit = Math.max(0, (e.lit || 0) - dt); if (e.kalt > 0) e.kalt -= dt; if (e.frost > 0) e.frost -= dt; if (e.hoist > 0) e.hoist -= dt;
    if (e.honey && (e.honeyT -= dt) <= 0) e.honey = null;
    dots(e, dt); if (!e.alive) return;
    const rage = Math.max(0, S.time - (S.nacht === 1 ? G.NACHT.RAGE : C.RAGE_AT)) / 15, sf = e.slow > 0 ? e.slowF : 1;
    if (e.stun > 0) { e.stun -= dt * (1 + rage); return; }
    if (e.root > 0) e.root -= dt * (1 + rage);
    if (e.sleep > 0) { e.sleep -= dt * (1 + rage); return; }
    if (e.lure > 0) { // folgt der Flöte: läuft, greift aber nicht an
      e.lure -= dt * (1 + rage); e.tgt = null; const p = e.lureTo, d = dist(p, e); if (d > .9) { if (e.fly) { e.x += (p.x - e.x) / d * e.spd * dt; e.z = clamp(e.z + (p.z - e.z) / d * e.spd * dt, .3, C.H - .3); e.face = Math.atan2(p.x - e.x, p.z - e.z); } else walkTo(e, p, dt, sf); } return;
    }
    if (e.boss && KAMPF.boss(e, dt)) return;
    if (e.eigen && KAMPF.eigen(e, dt)) return;
    e.cd -= dt * (sf < 1 ? .75 : 1) * (e.eil > 0 ? 1.2 : 1);
    if (e.conf > 0) {
      e.conf -= dt; const t = near(S.enemies.filter(o => o !== e && o.alive && !o.fly && dist(o, e) < 4), e);
      if (t) { if (dist(t, e) > C.TOUCH + .15) walkTo(e, t, dt, sf); else if (e.cd <= 0) { e.cd = e.int; e.anim = .3; fx('slash', { x: e.x, z: e.z, x2: t.x, z2: t.z }); hit(t, Math.max(8, e.dmg) * .7 * (e.confSrc ? L(e.confSrc) : 1), e.confSrc); } return; }
    }
    if (e.boss && (e.sum -= dt) <= 0) { e.sum = 8; fx('ring', { x: e.x, z: e.z, r: 2, color: 0x7f9a5a }); { const p = out(e, 1.8), x = Math.max(.3, p.x), no = G.blocked(x | 0, p.z | 0); S.spawn(S.heer && !S.endless && G.HEERE[S.heer].calls || e.calls || 'wolf', no ? e.x : x, no ? e.z : p.z, e.side, e); } }
    if (!e.fly) {
      const blockers = [...S.units, ...S.allies];
      const range = e.range && Math.max(C.TOUCH + .1, e.range - e.shots * .3); // Schützen rücken mit jedem Schuss vor, sonst droht ein Patt
      e.wild = rage >= 2.5; // letzter Ausweg gegen ein Patt: Sie brechen durch die Reihen
      if (e.wild) e.tgt = e.bump = null;
      if (e.bump) { if (e.bump.alive && e.tgt !== e.bump && !(range > 2.5)) e.tgt = null; if (!e.bump.alive) e.bump = null; }
      if (e.tgt && (!e.tgt.alive || dist(e.tgt, e) > (range || C.AGGRO) + .9)) e.tgt = null;
      if (!e.tgt && !e.wild) {
        if (e.bump) e.tgt = e.bump;
        else if (range) e.tgt = near(blockers.filter(b => b.alive && dist(b, e) <= range), e);
        else e.tgt = near(blockers.filter(b => b.alive && !(b.out && b.s && b.s.kind === 'ranged') && b.eng < (b.s ? b.s.block : b.block) && dist(b, e) < C.AGGRO + (e.big ? .4 : 0)), e);
        if (e.tgt && !e.range) { e.tgt.eng++; const a = e.tgt.unit && ACT[e.tgt.key]; if (a && a.engage && e.met !== e.tgt.id) { e.met = e.tgt.id; a.engage(e.tgt, e); if (!e.alive) return; } }
      }
      if (e.taunt) { if ((e.tauntT -= dt) > 0 && e.taunt.alive && !e.wild) e.tgt = e.taunt; else e.taunt = null; }
      const t = e.tgt;
      if (t) {
        e.face = Math.atan2(t.x - e.x, t.z - e.z);
        const reach = Math.max(range || 0, touch(e, t) + .1);
        if (dist(t, e) > reach) return walkTo(e, t, dt, sf);
        if (e.cd <= 0) {
          e.cd = e.int; e.anim = .3; const d = e.dmg * (1 + rage + rage * rage);
          if (e.range) { e.shots++; fx('shot', { x: e.x, z: e.z, tgt: t, x2: t.x, z2: t.z, dur: .3, color: 0x8a5a4a, arc: .5 }); later(.3, () => hurt(t, d, e)); }
          else if (e.big) { fx('ring', { x: t.x, z: t.z, r: 2, color: 0x8a7a5a }); blockers.filter(b => b.alive && dist(b, t) < 2.2).forEach(b => hurt(b, b === t ? d : d * .5, e)); }
          else { fx('slash', { x: e.x, z: e.z, x2: t.x, z2: t.z, foe: 1 }); hurt(t, d, e); }
        }
        return;
      }
      marschiere(e, dt, sf * (1 + rage), sf);
    } else if (G.KOOP) { // Flieger: gerade aufs eigene Tor zu, leicht schlängelnd
      const g = homeOf(e.side), m = dist(e, g) || 1, dx = (g.x - e.x) / m, dz = (g.z - e.z) / m, w = Math.sin(S.time * 2 + e.sway) * .4 * Math.min(1, m / 4); e.x += (dx * e.spd * sf - dz * w) * dt; e.z += (dz * e.spd * sf + dx * w) * dt; e.face = Math.atan2(dx, dz);
    } else { e.x += e.spd * sf * dt; e.z += (Math.sin(S.time * 2 + e.sway) * .4 + (G.GATE.z - e.z) * .06) * dt; e.z = clamp(e.z, .3, C.H - .3); e.face = Math.PI / 2; }
    if (G.KOOP ? dist(e, homeOf(e.side)) < .45 : e.x >= C.CASTLE_X) {
      e.alive = false; e.gone = true;
      if (has('balduin_u') && !S.gateUsed) { S.gateUsed = true; S.gateT = 2; { const g = homeOf(e.side), p = out(g, 1); fx('proc', { x: p.x, z: p.z, text: 'Das Tor hält!' }); } }
      if (e.nacht && S.gateT > 0) { const { L } = netz[e.linie], p = L.at(L.len - 7); e.alive = true; e.gone = false; e.x = e.vx = p.x; e.z = e.vz = p.z; e.s = L.len - 7; e.ab = 0; return; } // das Tor hält und wirft ihn zurück, vorbei kommt er nicht
      if (S.riegel && !(S.gateT > 0) && !e.nacht) { S.riegel = false; const p = out(homeOf(e.side), 1); fx('proc', { x: p.x, z: p.z, text: 'Der Riegel hält!' }); return; }
      if (!(S.gateT > 0)) { const n = Math.max(1, e.siege - (REISE.hat('b7') ? 3 : 0)); S.castle = Math.max(0, S.castle - n); S.leaked += n; fx('castle', { x: G.KOOP ? e.x : undefined, z: e.z, n, side: e.side, key: e.key }); }
    }
  }
  // Trupps und Wälle sind fest: Wer anstößt, bleibt an der Vorderkante stehen und greift an (e.bump)
  const solid = o => o.alive && !o.out && (o.unit || !o.spd);
  const touch = (e, o) => (o.unit ? C.TOUCH : C.TOUCH * .8) + (e.big ? .4 : 0);
  function step(e, nx, nz) {
    if (G.blocked(nx | 0, nz | 0)) return false;
    if (!e.wild) for (const l of [S.units, S.allies]) for (const o of l) if (solid(o)) { const d = Math.hypot(nx - o.x, nz - o.z); if (d < touch(e, o) - .05 && d < dist(e, o)) { e.bump = o; return false; } }
    e.x = nx; e.z = nz; return true;
  }
  function walkTo(e, p, dt, f) {
    if (e.root > 0) { e.bump = null; return; }
    let dx = p.x - e.x, dz = p.z - e.z; const m = Math.hypot(dx, dz) || 1; dx /= m; dz /= m;
    const up = (G.height(e.x + dx * .3, e.z + dz * .3) - G.height(e.x, e.z)) / .3;
    const s = Math.min(m, e.spd * (e.eil > 0 ? 1.2 : 1) * f * dt * (up > 0 ? 1 / (1 + up * 1.1) : Math.min(1.25, 1 - up * .25)) * (G.inWater(e.x, e.z) ? S.weg === 'w_flut' ? G.WEG.FLUT.WASSER : G.WASSER || .55 : S.weg === 'w_flut' && G.height(e.x, e.z) < T.HILL ? G.WEG.FLUT.TAL : 1));
    const nx = e.x + dx * s, nz = clamp(e.z + dz * s, .2, C.H - .2);
    e.face = Math.atan2(dx, dz); e.bump = null;
    if (step(e, nx, nz) || e.bump) return;
    if (Math.abs(dz) > .2 && step(e, e.x, nz)) return; // am Hindernis entlang
    if (Math.abs(dx) > .2 && step(e, nx, e.z)) return;
    const c = (e.x | 0) + .5 - e.x, r = (e.z | 0) + .5 - e.z; step(e, e.x + Math.sign(c) * Math.min(s, Math.abs(c)), e.z + Math.sign(r) * Math.min(s, Math.abs(r)));
  }
  // ---------- Marsch auf der Weglinie (G.weglinie) ----------
  const luft = (e, p) => { const m = dist(e, p), n = Math.ceil(m / .25); for (let i = 1; i <= n; i++) if (G.blocked((e.x + (p.x - e.x) * i / n) | 0, (e.z + (p.z - e.z) * i / n) | 0)) return false; return true; };
  // Zwischen Felsen eingeschlossen, etwa nach einem Stoß: Er steigt geradewegs über sie zur Linie
  const steige = (e, dt, f) => { if (e.root > 0) return; const o = netz[e.linie].L.at(e.s), m = dist(e, o) || 1, s = Math.min(m, e.spd * f * dt); e.face = Math.atan2(o.x - e.x, o.z - e.z); e.bump = null; e.x += (o.x - e.x) / m * s; e.z += (o.z - e.z) / m * s; };
  // Ziel ist ein Punkt ein Stück voraus auf der Linie. Wer abgedrängt wurde, kehrt schräg nach vorn zurück; ist die Linie weit weg oder etwas dazwischen, führt das Rückwegfeld um die Hindernisse
  function marschiere(e, dt, f, sf) {
    const { L, d } = netz[e.linie], g = homeOf(e.side), W = C.W; let p;
    e.marsch = !(e.root > 0); e.tempo = e.spd * sf; f *= C.STROM.MARSCH * e.brems; e.brems = 1;
    if (e.marsch && (e.ht += dt) > 3) { if (e.s - e.hs < .15 && e.s < L.len - 2) e.um = 2; e.hs = e.s; e.ht = 0; } // kommt nicht voran: eine Weile über das Rückwegfeld
    if (e.um > 0) e.um -= dt;
    if (G.KOOP ? dist(e, g) < 1.6 : e.x >= W - 1) p = G.KOOP ? g : { x: W + .5, z: G.GATE.z };
    else {
      const o = L.at(e.s + .8 + Math.min(e.ab, 1.2)), q = e.quer * clamp((L.len - e.s - 1.5) / 2, 0, 1); p = { x: o.x - o.dz * q, z: o.z + o.dx * q };
      if (e.um > 0 || e.ab > 1.4 || e.ab > .4 && !luft(e, p)) {
        const c = clamp(e.x | 0, 0, W - 1), r = clamp(e.z | 0, 0, C.H - 1); if (!(d[r * W + c] < 1e8)) return steige(e, dt, f); let bc = -1, br = 0, bd = 1e9;
        for (const [dc, dr] of [[1, 0], [0, 1], [0, -1], [-1, 0]]) { const c2 = c + dc, r2 = r + dr; if (c2 < 0 || r2 < 0 || r2 >= C.H || c2 >= W || G.blocked(c2, r2)) continue; if (d[r2 * W + c2] < bd) { bd = d[r2 * W + c2]; bc = c2; br = r2; } }
        if (bc >= 0) p = { x: bc + .5, z: br + .5 };
      }
    }
    walkTo(e, p, dt, f);
  }
  // Weglänge nachführen: gesucht wird nur nahe am letzten Wert, damit niemand an Kreuzungen oder in engen Bögen auf ein anderes Stück springt. Nur nach einem Satz oder Wurf darf sie springen
  function folge(e, dt) {
    const { L } = netz[e.linie], satz = Math.hypot(e.x - e.vx, e.z - e.vz) > 1.5; e.vx = e.x; e.vz = e.z; const w = satz ? 9 : e.ab > 2 ? 4 : 1.2, n = L.naechste(e.x, e.z, e.s - w, e.s + w), o = L.at(n.s), s = clamp(n.s + clamp((e.x - o.x) * o.dx + (e.z - o.z) * o.dz, -.12, .12), 0, L.len), m = 10 * dt;
    e.s = satz ? s : clamp(s, e.s - m, e.s + m); e.ab = n.d;
  }
  // Wer marschiert, weicht nicht zur Seite, sondern hält Abstand nach vorn: Kolonnen gehen hintereinander. Deutlich Schnellere ziehen vorbei. Ist einer von beiden aufgehalten, drängen sie einander auseinander; wer kämpft, weicht kaum
  function spread(dt) {
    const l = S.enemies.filter(e => e.alive && !e.fly);
    for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) {
      const a = l[i], b = l[j]; let dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz); const zug = a.marsch && b.marsch, want = (zug ? C.STROM.ABSTAND : C.TOUCH) + (a.big || b.big ? .3 : 0); if (d >= want) continue;
      if (zug) { const [vorn, h] = netz[a.linie].L.len - a.s < netz[b.linie].L.len - b.s ? [a, b] : [b, a]; if (h.tempo < vorn.tempo * 1.4) h.brems = Math.min(h.brems, clamp((d - .6) / (want - .6), .3, 1)); continue; }
      if (d < .05) { dx = .01; dz = i % 2 ? .05 : -.05; d = .05; }
      const wa = a.tgt ? .15 : 1, wb = b.tgt ? .15 : 1, p = Math.min((want - d), 2.4 * dt) / (wa + wb), z = v => clamp(v, .2, C.H - .2), x = v => clamp(v, .05, C.W);
      const ka = a.bump, kb = b.bump; step(a, x(a.x + dx / d * p * wa), z(a.z + dz / d * p * wa)); step(b, x(b.x - dx / d * p * wb), z(b.z - dz / d * p * wb)); a.bump = ka; b.bump = kb;
    }
  }

  if (opts.belag === 'kampf') BEL = G.BELAGERUNG_KAMPF({ S, C, HALF, rng, dist, clamp, fx, near, proc, bees, ACT, NEU, KAMPF, fall, reset, target, stepUnit, stepAlly, dots,
    zeiten: dt => { const due = []; timers = timers.filter(t => (t.t -= dt) > 0 || (due.push(t), false)); due.forEach(t => t.fn()); }, leere: () => { timers = []; } });
  S.step = dt => {
    if (S.phase !== 'fight') return; if (BEL) return BEL.step(dt);
    S.time += dt; if (S.gateT > 0) S.gateT -= dt; KAMPF.step(dt); FUND.step(dt); DING.step(dt); ELEM.step(dt);
    while (queue.length && queue[0].t <= S.time) { const q = queue.shift(); const e = S.spawn(q.k, undefined, undefined, q.side, q.von); if (!q.ruf) e.sold = 1; }
    const due = []; timers = timers.filter(t => (t.t -= dt) > 0 || (due.push(t), false)); due.forEach(t => t.fn());
    for (const b of S.units) b.eng = 0; for (const b of S.allies) b.eng = 0;
    for (const e of S.enemies) if (e.alive && e.tgt && !e.range && e.tgt.alive) e.tgt.eng++;
    for (const u of [...S.units]) stepUnit(u, dt);
    for (const a of [...S.allies]) stepAlly(a, dt);
    NEU.step(dt);
    for (const e of [...S.enemies]) stepEnemy(e, dt);
    spread(dt); for (const e of S.enemies) if (e.alive && e.linie >= 0) folge(e, dt);
    S.enemies = S.enemies.filter(e => !e.gone); S.allies = S.allies.filter(a => a.alive);
    if (S.castle <= 0 && !S.sandbox && !REISE.haelt()) return end('lost');
    if (S.sandbox && S.castle <= 0) S.castle = S.castleMax;
    if (!queue.length && !S.enemies.length) end('won');
  };
  function end(res) {
    timers = []; S.allies = []; S.enemies = []; S.traps = []; queue = []; KAMPF.leeren(); ELEM.leeren(); const weg = S.weg; S.weg = S.fund = null;
    S.units.forEach(u => u.total += u.done);
    S.lastReport = S.units.map(u => ({ owner: u.owner, key: u.key, lvl: u.lvl, done: Math.round(u.done), fing: Math.round(u.fing), half: Math.round(u.half), fell: !u.alive })).sort((a, b) => b.done - a.done);
    if (res === 'won' && !S.sandbox && S.heer) DING.sieg(REISE.an() && REISE.knoten().art === 'elite');
    S.units.forEach(reset);
    if (S.sandbox) { S.phase = 'prep'; S.result = res; return; }
    if (res === 'lost') { S.phase = 'lost'; return; }
    if (REISE.an()) REISE.sieg(); if (S.wave === S.ziel && !S.endless) { S.phase = 'won'; return; } if (S.nacht === 1) { S.nacht = 2; S.phase = 'won'; return; }
    advance(weg);
  }
  // Was der Spieler am Zug nach dieser Welle sicher bekommt, als [Name, Gold]. Anzeige und Auszahlung nutzen dieselbe Liste
  S.einkommen = (weg = S.weg) => [['Grundsold', S.schwur === 'knut' ? 0 : C.income(S.wave)], [G.CURSES.f_eile.name, 4 * count('f_eile')], [has('knut_a') ? G.BLESSINGS.knut_a.name : '', has('knut_a') ? Math.min(6, Math.floor(S.gold / 3)) : 0], [G.BOONS.s_sold.name, count('s_sold')], [G.WEGE.w_blut.name, weg === 'w_blut' ? G.WEG.BLUT.GOLD : 0], ...REISE.gold()].filter(x => x[1]);
  // Nach der letzten Welle folgt der Sieg und keine Auszahlung
  S.zahltag = () => !S.sandbox && S.nacht !== 1 && (S.wave !== S.ziel || S.endless);
  function advance(weg) {
    each(() => { S.earned = S.einkommen(weg || null).reduce((a, x) => a + x[1], 0); S.gold += S.earned; const p = S.players[S.cur]; S.earned += p.sold; p.sold = 0; });
    S.wave++; if (weg === 'w_blut') { const id = pick(Object.keys(G.BOONS).filter(k => G.BOONS[k].rank === 'silber' && (!useful[k] || useful[k]()))); S.fund = G.BOONS[id].line ? id + ':' + pick([...new Set(owned().flatMap(u => G.parts(u.key)))]) : id; S.addBlessing(S.fund); }
    S.phase = 'bless'; S.offers = S.rollBlessings(); each(() => { REISE.ersteWahl(); S.rollShop(true); });
  }
  // Nach dem Sieg weiterkämpfen: der erste Handel eröffnet den Endlos-Modus
  S.goOn = () => { if (S.phase !== 'won') return false; if (S.nacht) S.wave = S.ziel; S.endless = true; advance(); return true; };
  // Elfte Nacht: nach dem Sieg, statt des Endlos-Modus. Die Ahnen segnen noch einmal, dann kommt der Namenlose selbst
  S.elfte = () => { if (S.phase !== 'won' || S.wellen || S.endless || S.nacht || !S.bosse || !S.heer) return false; S.nacht = 1; S.castle = Math.min(S.castleMax, S.castle + G.NACHT.BURG); advance(); return true; };
  S.abort = () => { if (S.sandbox && S.phase === 'fight') end('stopped'); };

  // ---------- Segen ----------
  S.topClass = () => { const n = {}; [...S.units, ...benches()].forEach(u => u && G.parts(u.key).forEach(p => n[p] = (n[p] || 0) + u.lvl)); const e = Object.entries(n).sort((a, b) => b[1] - a[1]); return e.length ? e[0][0] : 'wache'; };
  const rollGold = n => {
    const cnt = g => S.blessings.filter(b => G.BLESSINGS[b] && G.BLESSINGS[b].g === g).length;
    const own = new Set([...S.units, ...benches()].flatMap(u => u ? G.parts(u.key) : []));
    const pool = Object.entries(G.BLESSINGS).filter(([id, b]) => !has(id) && (b.tier !== 'u' || cnt(b.g) >= 1) && (!b.duo || b.duo.every(g => cnt(g) >= 1)) && (!b.cls || own.has(b.cls)) && !(id === 'namenlos_a' && S.castle <= 30) && !(id === 'knut_a' && S.wave >= S.ziel && !S.endless))
      .map(([id, b]) => ({ id, w: (b.tier === 'u' || b.duo ? 5 : 1 + cnt(b.g) * .8) * (S.players.some(p => p.schwur === b.g) ? G.SCHWUR.LOCK : 1) }));
    if (S.ancestor && !has('ahne') && S.wave >= 3) pool.push({ id: 'ahne', w: 4 });
    const out = [];
    while (out.length < n && pool.length) { let r = rng() * pool.reduce((a, p) => a + p.w, 0), i = 0; while (i < pool.length - 1 && (r -= pool[i].w) > 0) i++; const p = pool.splice(i, 1)[0]; out.push(p.id); }
    return out;
  };
  // Belohnungen ohne Wirkung werden gar nicht erst angeboten
  const useful = {
    b_burg: () => S.castle <= S.castleMax - 8, s_burg: () => S.castle <= S.castleMax - 18, s_drill: () => recruits().length, s_sold: () => S.wave < S.ziel || S.endless,
    b_ruestung: () => owned().some(u => G.def(u.key).kind === 'melee'), s_reichweite: () => owned().some(u => G.def(u.key).kind === 'ranged'),
    s_schaden: () => owned().length, s_leben: () => owned().length,
  };
  const owned = () => [...S.units, ...benches()];
  const recruits = () => owned().filter(u => G.CLASSES[u.key] && u.lvl === 1);
  // Nach den Wellen in C.GHOST_WAVES kommen die Geister, sonst gibt es Beute; selten mischt sich ein Geist darunter
  const geister = () => S.wellen ? [...C.GHOST_WAVES, ...C.WELLEN.GEISTER] : C.GHOST_WAVES;
  S.rollBlessings = () => {
    const done = S.wave - 1; if (REISE.an()) { const l = REISE.beute(); if (l) return l; } else if (S.wege && !S.endless && (G.WEG.NACH.includes(done) || S.wellen && C.WELLEN.WEGE.includes(done))) { S.offerKind = 'weg'; return S.gabelung(done); }
    S.offerKind = geister().includes(done) && !REISE.an() ? 'geister' : 'beute';
    if (S.endless && done >= S.ziel) { const k = (done - S.ziel) % C.ENDLESS.BOSS; S.offerKind = k === 0 ? 'fluch' : k === C.ENDLESS.BOSS - 1 ? 'geister' : 'beute'; }
    if (S.nacht === 1) S.offerKind = 'geister';
    if (S.offerKind === 'fluch') { const l = Object.keys(G.CURSES).filter(k => (k !== 'f_tor' || S.castleMax > 45) && (k !== 'f_ahnen' || rollGold(1).length)), o = []; while (o.length < 3) o.push(...l.splice((rng() * l.length) | 0, 1)); return o; }
    if (S.offerKind === 'geister') { const g = rollGold(3); if (g.length || !S.endless && !S.nacht) return g; S.offerKind = 'beute'; } // im Endlos-Modus gehen die Segen irgendwann aus
    const out = [], lines = [...new Set(owned().flatMap(u => G.parts(u.key)))];
    while (out.length < (REISE.hat('w3') ? 4 : 3)) {
      const rank = rng() < C.SILVER(done) ? 'silber' : 'bronze';
      const id = pick(Object.keys(G.BOONS).filter(k => G.BOONS[k].rank === rank && !out.some(o => o.startsWith(k)) && (!useful[k] || useful[k]())));
      out.push(G.BOONS[id].line ? id + ':' + pick(lines) : id);
    }
    if (rng() < C.STRAY_GHOST) out.splice((rng() * 3) | 0, 1, ...rollGold(1));
    return out;
  };
  // Zwei Wege zur Wahl, aus dem gespeicherten Würfel: nach dem Laden dieselben, und in jedem Run kommt jeder Weg mindestens einmal vor
  S.gabelung = done => { const r = G.mulberry(S.trail * 17 + 8231), l = Object.keys(G.WEGE), o = []; while (l.length) o.push(l.splice((r() * l.length) | 0, 1)[0]); const i = G.WEG.NACH.indexOf(done); if (i < 0) for (let j = C.WELLEN.WEGE.indexOf(done); j >= 0; j--) { r(); r(); } return i === 0 ? [o[0], o[1]] : i === 1 ? [o[2], o[3]] : [o[(r() * 2) | 0], o[2 + ((r() * 2) | 0)]]; };
  // Wellen bis zum nächsten sicheren Geisterbesuch, 1 = nach dieser Welle, 0 = keiner mehr
  S.nextGhost = () => { if (REISE.an()) return 0; if (S.endless && S.wave > S.ziel) return C.ENDLESS.BOSS - (S.wave - S.ziel) % C.ENDLESS.BOSS; const w = geister().find(x => x >= S.wave); return w ? w - S.wave + 1 : 0; };
  // Was eine Beute oder ein Handel jetzt ändern würde, als { was, von, auf, u, mehr }. Rechnet nur und ändert nichts; null, wenn es nichts zu vergleichen gibt
  S.wirkung = id => {
    const k = id.split(':')[0], mein = owned().filter(mineNow), probe = f => { S.blessings.push(id); try { return f(); } finally { S.blessings.pop(); } }, summe = () => S.einkommen().reduce((a, x) => a + x[1], 0);
    if (k === 'b_gold' || k === 's_gold' || k === 'f_tor') return { was: 'Gold', von: S.gold, auf: S.gold + { b_gold: 4, s_gold: 8, f_tor: 18 }[k] };
    if (k === 'b_burg' || k === 's_burg') return { was: 'Burgleben', von: Math.ceil(S.castle), auf: Math.ceil(Math.min(S.castleMax, S.castle + (k === 'b_burg' ? 8 : 18))) };
    if (k === 'b_wurf') return { was: 'Freie Würfe', von: S.freeRolls, auf: S.freeRolls + 2 };
    if (k === 'b_trupp') return S.bench.includes(null) ? { was: 'Trupps in der Reserve', von: S.bench.filter(Boolean).length, auf: S.bench.filter(Boolean).length + 1 } : { was: 'Reserve voll, Gold', von: S.gold, auf: S.gold + C.UNIT_COST };
    if (k === 's_sold' || k === 'f_eile') return { was: 'Sold je Welle', von: summe(), auf: probe(summe) };
    if (k === 'f_schar') return { was: 'Trupps auf dem Feld', von: S.cap(), auf: probe(S.cap) };
    if (k === 's_drill') { const l = recruits().filter(mineNow); return l.length ? { was: 'Stufe', von: 1, auf: 2, u: l[0], mehr: l.length - 1, los: 1 } : null; }
    const [feld, was] = { b_leben: ['hp', 'Leben'], s_leben: ['hp', 'Leben'], f_klauen: ['hp', 'Leben'], b_schaden: ['dmg', 'Schaden'], s_schaden: ['dmg', 'Schaden'], f_blut: ['dmg', 'Schaden'], b_ruestung: ['armor', 'Rüstung'], s_reichweite: ['range', 'Reichweite'], s_tempo: ['int', 'Sekunden je Angriff'], f_rinde: ['int', 'Sekunden je Angriff'] }[k] || []; if (!feld) return null;
    const l = mein.map(u => ({ u, von: S.stats(u)[feld] })); probe(() => l.forEach(x => { x.auf = S.stats(x.u)[feld]; })); const t = l.filter(x => x.auf !== x.von).sort((a, b) => Math.abs(b.auf - b.von) - Math.abs(a.auf - a.von)); return t.length ? { was, von: t[0].von, auf: t[0].auf, u: t[0].u, mehr: t.length - 1 } : null;
  };
  const known = id => G.WEGE[id] || REISE.bild(id) ? true : id === 'ahne' ? !!S.ancestor : !!(G.BLESSINGS[id] || G.BOONS[id.split(':')[0]] || G.CURSES[id]);
  // Einmalige Belohnungen wirken sofort und tauchen nicht in S.blessings auf
  const ONCE = {
    b_gold: () => each(() => { S.gold += 4; }), s_gold: () => each(() => { S.gold += 8; }), b_wurf: () => each(() => { S.freeRolls += 2; }),
    b_burg: () => { S.castle = Math.min(S.castleMax, S.castle + 8); }, s_burg: () => { S.castle = Math.min(S.castleMax, S.castle + 18); },
    b_trupp: () => each(() => { const i = S.bench.indexOf(null); if (i >= 0) S.bench[i] = S.makeUnit(pick(classPool())); else S.gold += C.UNIT_COST; }),
    s_drill: () => { each(() => { const l = recruits().filter(mineNow); if (!l.length) return; const u = pick(l); u.lvl = 2; if (u.c >= 0) reset(u); }); },
  };
  const boon = id => {
    const [k, cls] = id.split(':'), b = G.BOONS[k] || G.CURSES[k];
    return { ...b, cls, source: b.rank === 'fluch' ? 'Handel mit dem Wald' : b.rank === 'silber' ? 'Gefolge' : 'Beute', desc: b.line ? b.desc.replace('LINIE', cls ? G.CLASSES[cls].name + ' samt Fusionen' : 'Eure häufigste Klasse samt Fusionen') : b.desc };
  };
  S.blessing = id => REISE.bild(id) || (G.WEGE[id] ? { ...G.WEGE[id], rank: 'weg', source: 'Gabelung' } : G.BOONS[id.split(':')[0]] || G.CURSES[id] ? boon(id) : id === 'ahne' && S.ancestor
    ? { rank: 'gold', source: S.ancestor.name,  g: 'ahne', tier: 'k', name: 'Euer eigenes Blut', desc: `${G.CLASSES[S.ancestor.cls].name}-Linie: +40 % Schaden, +20 % Leben.`, ghost: { name: S.ancestor.name, death: `Euer letzter Burgherr. Fiel in Welle ${S.ancestor.wave}.` } }
    : { ...G.BLESSINGS[id], rank: 'gold', source: G.GHOSTS[G.BLESSINGS[id].g].name, ghost: G.GHOSTS[G.BLESSINGS[id].g] });
  S.addBlessing = id => {
    if (G.WEGE[id]) { if (S.offerKind !== 'weg') return; S.weg = id; if (id === 'w_ruhe') S.castle = Math.min(S.castleMax, S.castle + G.WEG.BURG); return S.units.forEach(reset); }
    if (ONCE[id]) return ONCE[id]();
    if (!known(id) || (has(id) && !G.BOONS[id.split(':')[0]] && !G.CURSES[id])) return;
    S.blessings.push(id); if (G.CURSES[id] && S.reise && REISE.hat('w5') && !S.reise.frei) { S.reise.frei = 1; S.reise.bann = { ...S.reise.bann, [id]: ((S.reise.bann || {})[id] || 0) + 1 }; } wall();
    if (id === 'f_tor') each(() => { S.gold += 18; });
    if (id === 'f_ahnen') { const g = rollGold(1)[0]; if (g) { S.gift = g; S.addBlessing(g); } }
    if (id === 'namenlos_a' && !S.sandbox) { S.castle = Math.max(1, S.castle - 20); }
    if (id === 'namenlos_k') { S.chosen = S.topClass(); S.banned = pick(S.pool.filter(k => k !== S.chosen)); each(() => S.rollShop()); }
    S.units.forEach(reset);
  };
  const voll = () => FULL + REISE.mauer(), wall = () => { S.castleMax = Math.max(25, voll() - 15 * fluch('f_tor')); S.castle = Math.min(S.castle, S.castleMax); };
  S.dropBlessing = id => { const i = S.blessings.indexOf(id); if (i >= 0) S.blessings.splice(i, 1); wall(); if (id === 'namenlos_k') S.chosen = S.banned = null; S.units.forEach(reset); };
  S.chooseBlessing = id => { if (S.phase !== 'bless') return; const vor = S.players.map(p => [...p.ruest]); waehle(id); S.players.forEach((_, i) => DING.verteile(i, vor[i])); }; // neue Trupps und Opfer
  const waehle = id => { if (REISE.an()) return REISE.wahl(id); S.phase = 'prep'; S.offers = []; if (id) S.addBlessing(id); each(() => { S.eis = false; }); };

  // ---------- Reise über die Wegekarte (js/reise.js) ----------
  const silber = () => { const id = pick(Object.keys(G.BOONS).filter(k => G.BOONS[k].rank === 'silber' && (!useful[k] || useful[k]()))); return G.BOONS[id].line ? id + ':' + pick([...new Set(owned().flatMap(u => G.parts(u.key)))]) : id; };
  const REISE = G.REISE_REGELN({ S, C, N, rng, pick, each, has, rollGold, silber, reset, summon, out, homeOf, free, classPool, wall, voll, fluch }); S.regeln = REISE; S.baum = REISE.baum; S.brief = REISE.brief;
  if (opts.reise && S.heer && !S.sandbox) REISE.neu(opts.tag);
  S.umzug = () => REISE.an() && soll() !== G.MAPSEED; const soll = () => G.KOOP && REISE.an() && S.phase === 'prep' && REISE.zumKampf() ? S.reise.akte[G.aktVon(REISE.knoten().z)].karte : G.MAPSEED;
  // Tageszeit 0..5 (siehe G.DAYTIME), auf der Reise vom Knoten, sonst von der Welle
  S.stunde = () => { const k = REISE.knoten(); return k ? k.std : S.nacht === 1 ? 3 : (S.wave - 1) % 6; };

  // ---------- Schwur ----------
  // Jeder Spieler einmal, vor der ersten Welle. 'ohne' = bewusst keiner
  S.canSwear = () => S.phase === 'prep' && S.wave === 1 && !S.schwur;
  S.swear = id => {
    if (!S.canSwear()) return { err: 'Der Schwur ist schon geleistet.' }; if (id !== 'ohne' && !G.SCHWUERE[id]) return { err: 'Diesen Schwur kennt niemand.' };
    if (id === 'kunibert' && S.fielded() > G.SCHWUR.RIESE) return { err: 'Dafür stehen schon zu viele Trupps auf dem Feld.' };
    S.schwur = id; S.units.filter(mineNow).forEach(reset); if (id === 'namenlos') S.castle = Math.max(1, S.castle - G.SCHWUR.SCHATTEN.BURG); return { ok: 1 };
  };
  // Drei Ahnen stehen zur Wahl, je Spieler andere; aus dem gespeicherten Würfel, damit Neuladen nichts ändert
  // Ein Erbstück je Spieler, nur vor der ersten Welle
  S.erben = id => {
    const e = Object.hasOwn(G.ERBE, id) && G.ERBE[id], p = S.players[S.cur]; if (!e || S.phase !== 'prep' || S.wave !== 1 || p.erbe || !S.heer) return { err: 'Dieses Erbstück geht jetzt nicht.' };
    const i = S.bench.indexOf(null); if (e.trupp && i < 0) return { err: 'Die Reserve ist voll.' };
    p.erbe = id; const mal = REISE.selbst('w6') ? 2 : 1; S.gold += (e.gold || 0) * mal; S.freeRolls += (e.wuerfe || 0) * mal; if (e.trupp) S.bench[i] = S.makeUnit(pick(classPool()), mal); DING.verteile(S.cur); return { ok: 1 };
  };
  S.schwuere = (l = Object.keys(G.SCHWUERE)) => { l = [...l]; const r = G.mulberry(S.trail * 13 + S.cur * 977 + 5), o = []; while (o.length < 3) o.push(l.splice((r() * l.length) | 0, 1)[0]); return o; };

  // ---------- Speichern ----------
  // Während der Welle gilt der Stand vor ihrem Beginn, sonst ließen sich Gold und Burgschaden verfälschen
  let snap = null; const platz = u => u && [u.key, u.lvl, Math.round(u.total), ...(u.ding ? [u.ding] : [])], trag = (u, d) => { if (d && G.DING.kennt(d) && G.DING.passt(d, u.key)) { u.ding = d; S.frisch(u); } return u; };
  S.save = () => S.phase === 'fight' ? snap : JSON.stringify({ v: 2, pool: S.pool, endless: S.endless, trail: S.trail, wave: S.wave, heer: S.heer, bosse: S.bosse, ...(S.wellen ? { wellen: 1, tag: S.tag } : {}), ...(S.wege ? { wege: 1, weg: S.weg, fund: S.fund } : {}), ...(S.nacht ? { nacht: S.nacht } : {}), schwur: S.schwur, ...(S.reise ? { reise: S.reise, umzug: S.umzug() ? 1 : 0, baum: S.players[0].baum, lehr: S.players[0].lehr } : {}), erbe: S.players[0].erbe, gold: S.gold, castle: S.castle, blessings: S.blessings, chosen: S.chosen, banned: S.banned, shop: S.shop, ...(S.eis ? { eis: true } : {}), phase: S.phase, freeRolls: S.freeRolls, offerKind: S.offerKind, earned: S.earned, lastReport: S.lastReport, offers: S.offers, ...(N > 1 ? { wuerfel: dice.get(), koop: N, karte: soll(), players: S.players.map(p => ({ ...p, bench: p.bench.map(platz) })) } : G.KOOP ? { karte: soll() } : {}), ancestor: S.ancestor, picks: S.picks, kills: S.kills,
    units: S.units.map(u => [u.key, u.lvl, u.c, u.r, Math.round(u.total), ...(N > 1 || u.ding ? [u.owner] : []), ...(u.ding ? [u.ding] : [])]), bench: S.bench.map(platz), ...(N < 2 && S.players[0].ruest.length ? { ruest: S.players[0].ruest } : {}), ...(N < 2 && S.players[0].neuDing.length ? { neuDing: S.players[0].neuDing } : {}), ...(N < 2 && DING.alle(0).length ? { hand: S.players[0].hand } : {}) });
  S.load = str => {
    let d; try { d = JSON.parse(str); } catch { return false; }
    if (!d || d.v !== 2 || (d.koop || 1) !== N || (d.karte || 0) !== (G.KOOP ? G.MAPSEED : 0) || !(d.castle > 0) || !['prep', 'bless', 'won'].includes(d.phase)) return false; // beendete Runs und Stände des alten, kleinen Feldes passen nicht mehr
    if (d.units.some(([k, , c, r, , o = 0]) => !G.def(k) || !S.players[o] || !Number.isInteger(c) || !Number.isInteger(r))) return false;
    // Dieselbe Kartennummer kann seit dem Speichern ein anderes Gelände bekommen haben: Wer noch gut steht, bleibt, alle anderen rücken unten auf den nächsten freien Platz ihrer Seite
    const bleibt = []; if (!d.umzug) for (const u of d.units) if (G.canPlace(u[2], u[3]) && !bleibt.some(w => Math.abs(w[2] - u[2]) < FOOT && Math.abs(w[3] - u[3]) < FOOT)) bleibt.push(u);
    if (!G.KOOP && bleibt.length < d.units.length) return false; // die feste Karte bleibt, wie sie ist: Dort ist so ein Stand kaputt
    for (const k of ['endless', 'trail', 'wave', 'gold', 'castle', 'blessings', 'chosen', 'banned', 'shop', 'phase', 'offers', 'ancestor', 'picks', 'kills', 'earned', 'lastReport', 'freeRolls', 'offerKind']) if (d[k] !== undefined) S[k] = d[k];
    REISE.laden(d); (N > 1 ? d.players : [d]).forEach((p, i) => { S.players[i].baum = Array.isArray(p.baum) ? p.baum : undefined; S.players[i].lehr = Array.isArray(p.lehr) ? p.lehr : undefined; });
    S.pool = Array.isArray(d.pool) && d.pool.length ? d.pool.filter(k => G.CLASSES[k]) : G.CLASS_KEYS.slice(0, 8); // Stände von vor dem Aufgebot kennen nur die ersten acht
    S.heer = G.HEERE[d.heer] ? d.heer : null; S.bosse = d.bosse ? 1 : 0; S.wellen = d.wellen && S.heer ? 1 : 0; S.tag = S.wellen && d.tag || 0; S.nacht = d.nacht === 1 || d.nacht === 2 ? d.nacht : 0; S.wege = !!d.wege; S.weg = G.WEGE[d.weg] ? d.weg : null; S.fund = d.fund || null; // Runs von vor den Wegen laufen ohne weiter
    if (N < 2) { S.eis = d.eis === true; S.schwur = d.schwur === undefined ? 'ohne' : d.schwur; S.players[0].erbe = d.erbe; } // Runs von vor den Schwüren laufen ohne weiter
    S.blessings = S.blessings.filter(known); S.offers = S.offers.filter(known); wall(); // ältere Stände kennen manches nicht oder anders
    if (d.offerKind === undefined) S.offerKind = 'geister';
    S.units = []; const unpack = l => l.map(b => { if (!b) return null; const u = S.makeUnit(b[0], b[1]); u.total = b[2]; return trag(u, b[3]); });
    if (N > 1) each(i => { const p = d.players[i]; for (const k of ['gold', 'shop', 'freeRolls', 'earned']) S[k] = p[k]; S.eis = p.eis === true; if (p.dice !== undefined) S.players[i].dice = p.dice; S.schwur = p.schwur === undefined ? 'ohne' : p.schwur; S.players[i].erbe = p.erbe; S.bench = unpack(p.bench); }); else S.bench = unpack(d.bench);
    (N > 1 ? d.players : [d]).forEach((p, i) => { S.players[i].ruest = Array.isArray(p.ruest) ? p.ruest.filter(G.DING.kennt) : []; S.players[i].neuDing = Array.isArray(p.neuDing) ? p.neuDing.filter(G.DING.kennt) : []; S.players[i].hand = Array.isArray(p.hand) ? p.hand.filter(k => typeof k === 'string' && Object.hasOwn(G.DINGE, k)) : []; });
    for (const [k, l, c, r, t, o, x] of bleibt) trag(S.place(k, l, c, r, o), x).total = t;
    const rueckt = d.units.filter(u => !bleibt.includes(u)); S.verlegt = d.umzug ? 0 : rueckt.length; // verlegt: so viele stehen anders als gespeichert
    rueckt.forEach(([k, l, c, r, t, o = 0, x]) => { const q = REISE.platz(c, r), w = S.players[o], i = w.bench.indexOf(null), u = q ? S.place(k, l, q[0], q[1], o) : S.makeUnit(k, l, o); u.total = t; trag(u, x); if (!q) { if (i >= 0) w.bench[i] = u; else { w.gold += S.value(u); DING.ablegen(u); } } });
    (N > 1 ? d.players : [d]).forEach((p, i) => { if (!Array.isArray(p.hand)) S.players[i].hand = [...S.units.filter(u => u.owner === i), ...S.players[i].bench].filter(u => u && u.ding).map(u => G.DING.id(u.ding)).sort(); }); // Ältere Stände: Damals gab der Spieler jedes Stück selbst
    if (d.wuerfel !== undefined) dice.set(d.wuerfel); // sonst liefen Mitspieler nach dem Wiedereinstieg auseinander
    return true;
  };
  each(() => S.rollShop());
  return S;
};
});
