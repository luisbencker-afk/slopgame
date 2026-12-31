// Belagerung: der Kampf Trupps gegen Trupps. Wird von sim.js eingemischt, wenn createGame({ belag: 'kampf', … }) läuft; zeichnet nichts.
// Beide Seiten sind gewöhnliche Trupps (S.makeUnit), darum wirken alle Klassen und Fusionen auf beiden Seiten. Jede Fähigkeit rechnet aus der Sicht ihrer Seite:
// als(p, fn) legt S.units, S.allies, S.enemies und S.traps auf die Sicht von Spieler p und dreht die Richtung (S.richt), danach gilt wieder die Sicht davor.
// Außerhalb eines Schritts stehen in S.units und S.allies die Trupps beider Seiten (u.owner 0 oder 1), S.enemies ist leer.
// S.bel = { v, a (Verteidiger, Angreifer), zeit, tore: [Leben je Tor], schaden, lenk (übrige Umlenkungen), reserve: [verdeckte Trupps], fertig }
{
const Math = G.MATH;
G.BELAG = {
  ZEIT: 75, TORE: [30, 60, 30], TORNAMEN: ['Nordtor', 'Haupttor', 'Wassertor'], WEGE: ['Bergpfad', 'Straße', 'Moor'], LENKEN: 3, RESERVE: 2,
  TEMPO: { melee: 1.3, leap: 1.6, ranged: 1.2, support: 1.2 }, SCHILD: 1.12, // Felder je Sekunde; SCHILD: Schildwachen gehen etwas langsamer
  TOR: { melee: .42, leap: .32, ranged: .25, support: .15 }, TORSTUFE: 1.45, // Schaden am Tor je Sekunde und Trupp, Faktor je Stufe
  AUSFALL: 3.4, SUCHE: 3, // so weit läuft ein Verteidiger von seinem Platz weg; so weit weicht ein Angreifer vom Weg ab
  FELS: { VON: 5, BIS: 18, SCHUTZ: .5 }, // Bergpfad: Anteil, den Schüsse dort verlieren
  NEBEL: { BIS: 15, SICHT: 4.5 }, // Moor: bis zu dieser Tiefe sieht der Verteidiger nur, wer ihm so nahe kommt
  FLANKE: 2, FLANKENZEIT: 7, // Wer über einen Querweg kommt, trifft ab dem ersten Schlag so viele Sekunden lang doppelt, auch ein Tor. Ohne Bonus kostet Umlenken 2 bis 3 Schaden je Angriff, bei 5 s gleicht es sich aus
  LOHN: { BRUCH: 1.25, GOLD: 2 }, // Gefallene Tore wirken bis zum Ende der Partie: Haupttor = Schaden an den übrigen Toren, Wassertor = Gold je Runde für den Angreifer, Nordtor = kein Pfeilhagel mehr
  VORTEIL: ['Felsen halbieren Schüsse', 'Führt zum stärksten Tor', 'Nebel verbirgt den Angreifer'],
  ANGRIFF: { HP: 1.25, DMG: 1.1 }, // Regler für die Balance zwischen Angriff und Verteidigung
};
const LEER = { armor: 0, mark: 0, stun: 0, slow: 0, slowF: 1, root: 0, sleep: 0, lure: 0, conf: 0, lit: 0, litF: 0, tired: 0, burn: null, poison: null, bees: null, honey: null, motes: 0, hoist: 0, kalt: 0, frost: 0, sting: 0, dance: null, big: false, fly: false, range: 0 };
G.BELAGERUNG_KAMPF = X => {
  const { S, C, HALF, rng, dist, clamp, fx, near, ACT, NEU, KAMPF } = X, B = G.BELAG;
  const U = [[], []], A = [[], []], T = [[], []]; let E = [[], []], sicht = -1, schritt = 0;
  const seite = e => e.unit ? e.owner : e.owner.owner, frei = o => ({ units: U[o], allies: A[o] });
  const feinde = p => { const l = [...U[1 - p], ...A[1 - p]]; return p === S.bel.v ? l.filter(e => !e.nebel) : l; };
  const lies = p => { S.units = U[p]; S.allies = A[p]; S.traps = T[p]; S.enemies = E[p]; S.richt = p === S.bel.a ? -1 : 1; S.cur = p; }, merk = () => { if (sicht >= 0) { U[sicht] = S.units; A[sicht] = S.allies; T[sicht] = S.traps; } };
  const als = (p, fn) => { if (p === sicht) return fn(); const war = sicht; merk(); sicht = p; lies(p); try { return fn(); } finally { merk(); sicht = war; if (war >= 0) lies(war); } };
  const merke = fn => { const p = sicht; return p < 0 ? fn : () => als(p, fn); };

  // ---------- Wege ----------
  const kette = p => { // Punktfolge im Abstand .2 mit denselben Fragen wie G.weglinie
    const ST = .2, len = (p.length - 1) * ST, at = s => { const f = clamp(s / ST, 0, p.length - 1.001), i = Math.floor(f), t = f - i, a = p[Math.max(0, i - 2)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 3)], l = Math.hypot(d[0] - a[0], d[1] - a[1]) || 1; return { x: b[0] + (c[0] - b[0]) * t, z: b[1] + (c[1] - b[1]) * t, dx: (d[0] - a[0]) / l, dz: (d[1] - a[1]) / l }; };
    const naechste = (x, z, von = 0, bis = len) => { let b = 1e9, j = 0; for (let i = Math.max(0, Math.floor(von / ST)), e = Math.min(p.length - 1, Math.ceil(bis / ST)); i <= e; i++) { const u = p[i][0] - x, v = p[i][1] - z, d = u * u + v * v; if (d < b) { b = d; j = i; } } return { s: j * ST, d: Math.sqrt(b) }; };
    return { p, len, at, naechste };
  };
  const LINIE = [0, 1, 2].map(k => kette(G.weglinie(k).p)), QUER = [3, 4].map(k => G.weglinie(k).p);
  // Querweg n verbindet Weg n mit Weg n + 1. ab: Weglänge der Kreuzung auf beiden Wegen
  const ab = QUER.map((q, n) => [LINIE[n].naechste(...q[0]).s, LINIE[n + 1].naechste(...q[q.length - 1]).s]);
  const zuege = {}; // 'von>nach': der ganze Weg über den Querweg, der Anfang ist gleich lang wie auf dem alten Weg. ende: ab da ist man auf dem neuen
  const ueber = (a, b) => zuege[a + '>' + b] || (zuege[a + '>' + b] = (() => { const n = Math.min(a, b), q = a < b ? QUER[n] : [...QUER[n]].reverse(), i = Math.round(ab[n][a - n] / .2), j = Math.round(ab[n][b - n] / .2), L = kette([...LINIE[a].p.slice(0, i), ...q, ...LINIE[b].p.slice(j)]); L.ende = (i + q.length) * .2; L.neu = j * .2; return L; })());
  const bahn = u => u.um >= 0 ? ueber(u.linie, u.um) : LINIE[u.linie];
  // Tor, auf das u gerade geht: das eigene, und ist es gefallen, das nächste, das noch steht
  const torVon = u => { const k = u.um >= 0 ? u.um : u.linie; if (S.bel.tore[k] > 0) return k; let b = -1; for (let i = 0; i < 3; i++) if (S.bel.tore[i] > 0 && (b < 0 || Math.abs(i - k) < Math.abs(b - k) || Math.abs(i - k) === Math.abs(b - k) && S.bel.tore[i] < S.bel.tore[b])) b = i; return b; };

  // ---------- Schaden: für beide Seiten derselbe Weg ----------
  const imFels = u => { if (u.um >= 0 || u.linie !== 0) return false; const p = G.prog(u.x, u.z); return p > B.FELS.VON && p < B.FELS.BIS; };
  let antwort = 0; // Gegenwehr (parry, hurt) löst beim anderen keine weitere aus, sonst schaukeln sich zwei gleiche Trupps endlos hoch
  const wehr = fn => { antwort++; try { return fn(); } finally { antwort--; } };
  // Flanke: Die Zeit läuft ab dem ersten Schlag, auf Trupps wie auf ein Tor
  const schwung = (u, e) => { if (!u.flanke) return 1; if (u.flankeAb < 0) { u.flankeAb = S.schritt; fx('crit', { x: e.x, z: e.z }); } if (S.schritt - u.flankeAb <= B.FLANKENZEIT * 30) return B.FLANKE; u.flanke = false; return 1; };
  function treffer(e, amount, src, o = {}) {
    if (!e.alive || !(amount > 0)) return; const w = src && (src.unit ? src : src.owner), vs = seite(e);
    if (e.unit && (e.inv > 0 || e.dying > 0)) return;
    if (e.mark > 0) amount *= 1.35; if (e.lit > 0) amount *= 1 + e.litF;
    if (w && w.flanke && vs === S.bel.v && !o.dot && !o.shared) amount *= schwung(w, e);
    if (e.sleep > 0 && !o.dot && !o.shared) { amount *= 2; e.sleep = 0; fx('crit', { x: e.x, z: e.z }); }
    if (e.honey && !o.shared) { const g = [...U[vs], ...A[vs]].filter(x => x.alive && x !== e && x.honey === e.honey), t = amount * .5; for (const x of g) treffer(x, t, src, { dot: 1, shared: 1 }); if (!e.alive) return; }
    if (vs === S.bel.v && S.zonen.length) amount *= KAMPF.schutz(e);
    if (o.shot && e.unit && vs === S.bel.a && imFels(e)) amount *= 1 - B.FELS.SCHUTZ;
    if (!e.unit) {
      if (!o.dot) amount = Math.max(1, amount - (e.owner && e.kind === 'pavese' ? 5 : 0)); const real = Math.min(e.hp, amount); if (src) src.done += real; if (w && w !== src) w.done += real; e.owner.fing += real; e.hp -= amount; e.flash = .1;
      if (e.hp <= 0) { e.alive = false; fx('puff', { x: e.x, z: e.z, color: 0xb8b2a0 }); } return;
    }
    const a = ACT[e.key], roh = amount;
    if (!o.dot) {
      if (e.s.kind === 'leap' && rng() < .5) return fx('miss', { x: e.x, z: e.z });
      if (!antwort && a.parry && w && !o.shot && wehr(() => als(vs, () => a.parry(e, w)))) return;
      const r = e.s.armor + (e.post && dist(e, e.post) < .6 ? e.ground.armor : 0) + e.armor; amount = Math.max(amount * .25, amount - r * (o.shot ? 1.5 : 1));
    }
    if (A[vs].some(q => q.alive && q.kind === 'pavese' && dist(q, e) < 3.2)) amount *= .5;
    if (e.guard > 0) amount *= .5;
    const real = Math.min(Math.max(0, e.hp), amount); e.fing += Math.max(0, roh - amount) + real; if (src) src.done += real; if (w && w !== src) w.done += real; e.hp -= amount; e.flash = .12; e.kampf = 1.2;
    if (!antwort && a.hurt && !o.dot) wehr(() => als(vs, () => a.hurt(e, amount, w))); if (e.alive && e.hp <= 0) stirb(e, src, w);
  }
  function stirb(e, src, w) {
    const vs = seite(e); als(vs, () => X.fall(e)); if (e.alive || e.grave > 0) return; S.kills++;
    als(1 - vs, () => {
      const foes = (p, r) => S.enemies.filter(x => x.alive && dist(x, p) <= r);
      if (e.poison) { const p = e.poison; for (const x of foes(e, 2.9)) if (!x.poison || x.poison.dps < p.dps) x.poison = { ...p, t: 5 }; }
      for (const b of e.bees || []) { const n = near(foes(e, 4), e); if (n) { X.bees(n, b.dps, b.src, Math.max(2, b.t), b.moth); fx('swarm', { x: e.x, z: e.z, x2: n.x, z2: n.z, moth: b.moth }); } }
      if (w && w.unit && ACT[w.key].kill) ACT[w.key].kill(w, e); NEU.die(e, src);
      for (const u of S.units) if (u.alive && ACT[u.key].soul && dist(u, e) <= u.s.range) ACT[u.key].soul(u);
      for (const u of S.units) if (u.alive && ACT[u.key].corpse && dist(u, e) <= (ACT[u.key].corpseR || 4)) { if (ACT[u.key].corpse(u, e)) break; }
    });
    Object.assign(e, LEER);
  }

  // ---------- Bewegung ----------
  const zu = (x, z) => G.blocked(Math.floor(x), Math.floor(z));
  const luft = (a, b) => { const m = dist(a, b), n = Math.ceil(m / .3); for (let i = 1; i < n; i++) if (zu(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n)) return false; return true; };
  // Ein Schritt auf p zu; Felsen werden entlang der Achsen umgangen, Wälle und gegnerische Trupps halten auf. true: hat sich bewegt
  function geh(u, p, dt, f = 1) {
    if (u.root > 0) return false; const dx = p.x - u.x, dz = p.z - u.z, m = Math.hypot(dx, dz); if (m < .03) return false;
    const x1 = u.x + dx / m * .3, z1 = u.z + dz / m * .3, up = (G.height(x1, z1) - G.height(u.x, u.z)) / .3, w = Math.min(m, u.spd * f * (u.slow > 0 ? u.slowF : 1) * (u.haste > 0 ? 1.15 : 1) * dt * (up > 0 ? 1 / (1 + up * .8) : 1) * (G.inWater(u.x, u.z) ? Math.min(1, (G.WASSER || .55) + .15) : 1));
    const hin = (x, z) => { if (zu(x, z) && !zu(u.x, u.z) && !(u.fest > 2)) return false; for (const e of E[seite(u)]) if (e.alive && (e.unit || !e.spd)) { const d = Math.hypot(x - e.x, z - e.z); if (d < 1.25 && d < dist(u, e)) return false; } u.x = clamp(x, .3, C.W - .3); u.z = clamp(z, .3, C.H - .3); return true; };
    u.face = Math.atan2(dx, dz); u.geht = .25; const nx = u.x + dx / m * w, nz = u.z + dz / m * w;
    return hin(nx, nz) || Math.abs(dz) > .1 && hin(u.x, u.z + Math.sign(dz) * w) || Math.abs(dx) > .1 && hin(u.x + Math.sign(dx) * w, u.z);
  }
  const vorn = u => u.um >= 0 ? u.gang - ueber(u.linie, u.um).len : u.gang - LINIE[u.linie].len; // 0 = am Tor, davor negativ
  const wegziel = u => u.um >= 0 ? u.um : u.linie;
  function marsch(u, dt) {
    const L = bahn(u), k = torVon(u), g = G.GATES[k]; if (k < 0) return; const [ox, oz] = G.outward(g.x, g.z), vorm = { x: g.x + ox * 1.1, z: g.z + oz * 1.1 }, nah = u.s.kind === 'ranged' ? 5 : 1.9;
    if (dist(u, g) < nah) { // am Tor: schlagen, bis es fällt
      u.face = Math.atan2(g.x - u.x, g.z - u.z); u.kampf = Math.max(u.kampf, .4); u.torCd = (u.torCd || 0) - dt; if (u.torCd > 0) return; u.torCd = .9; u.anim = .3; u.wucht = u.wucht || B.TOR[u.s.kind] * Math.pow(B.TORSTUFE, u.lvl - 1) * (G.parts(u.key).length > 1 ? 1.5 : 1);
      if (u.s.kind === 'ranged') fx('shot', { x: u.x, z: u.z, x2: g.x, z2: g.z, dur: .25, color: 0xd9cfae, arc: .4 }); else fx('slash', { x: u.x, z: u.z, x2: g.x, z2: g.z });
      const n = Math.min(S.bel.tore[k], u.wucht * .9 * schwung(u, g) * (S.bel.tore[1] <= 0 ? B.LOHN.BRUCH : 1)); S.bel.tore[k] -= n; S.bel.schaden += n; S.bel.je[k] += n; u.tor = (u.tor || 0) + n; fx('tor', { k, x: g.x, z: g.z, n, zu: S.bel.tore[k] <= 0 }); if (S.bel.tore[k] < .01) S.bel.tore[k] = 0; return;
    }
    if (vorn(u) > -4 && (k !== wegziel(u) || vorn(u) > -1.6)) return void geh(u, vorm, dt);
    // Leichte und Schützen bleiben hinter den Nahkämpfern ihres Wegs
    let f = 1; const s0 = vorn(u); if (u.s.kind === 'ranged' || u.s.kind === 'support') { let v = -99; for (const w of U[u.owner]) if (w.alive && w !== u && (w.s.kind === 'melee' || w.s.kind === 'leap') && wegziel(w) === wegziel(u)) v = Math.max(v, vorn(w)); if (v > -99 && s0 > v - 1.6) { u.geht = 0; return; } }
    for (const w of U[u.owner]) if (w !== u && w.alive && w.geht > 0 && wegziel(w) === wegziel(u)) { const v = vorn(w) - s0; if (v > 0 && v < 1.9) f = Math.min(f, clamp((v - .7) / 1.2, .25, 1) * Math.max(.8, w.spd / u.spd)); }
    const o = L.at(u.gang + .9 + Math.min(u.neben, 1.2)), q = u.quer, x = u.x, z = u.z; geh(u, { x: o.x - o.dz * q, z: o.z + o.dx * q }, dt, f);
    if (Math.hypot(u.x - x, u.z - z) < u.spd * dt * .15 && f > .5) u.fest += dt; else u.fest = Math.max(0, u.fest - dt * (u.fest > 2 ? .5 : 2)); // hängt fest: steigt nach zwei Sekunden über den Fels
  }
  const folge = u => { const L = bahn(u), n = L.naechste(u.x, u.z, u.gang - 2, u.gang + (u.neben > 2 ? 6 : 2)); u.gang = n.s; u.neben = n.d; if (u.um >= 0 && u.gang >= L.ende) { const s = u.gang - L.ende; u.linie = u.um; u.um = -1; u.gang = L.neu + s; u.flanke = true; u.flankeAb = -1; } };

  // ---------- Ein Trupp, ein Schritt ----------
  function zustand(u, dt) { // Nachwirkungen; true: tut in diesem Schritt nichts mehr
    u.flash = Math.max(0, (u.flash || 0) - dt); u.mark = Math.max(0, u.mark - dt); u.slow = Math.max(0, u.slow - dt); u.lit = Math.max(0, u.lit - dt); if (u.hoist > 0) u.hoist -= dt; if (u.root > 0) u.root -= dt; if (u.kampf > 0) u.kampf -= dt; if (u.geht > 0) u.geht -= dt; if (u.tauntT > 0) u.tauntT -= dt;
    if (u.honey && (u.honeyT -= dt) <= 0) u.honey = null;
    if (u.burn || u.poison || u.bees) { als(1 - seite(u), () => X.dots(u, dt)); if (!u.alive) return true; }
    if (u.stun > 0) { u.stun -= dt; return true; } if (u.sleep > 0) { u.sleep -= dt; return true; }
    if (u.lure > 0) { u.lure -= dt; if (dist(u, u.lureTo) > 1.2) geh(u, u.lureTo, dt); return true; }
    if (u.conf > 0) { u.conf -= dt; const t = near([...U[seite(u)], ...A[seite(u)]].filter(o => o !== u && o.alive && dist(o, u) < 4), u); if (t) { if (dist(t, u) > 1.7) geh(u, t, dt); else if ((u.cd -= dt) <= 0) { u.cd = u.int; u.anim = .3; fx('slash', { x: u.x, z: u.z, x2: t.x, z2: t.z }); treffer(t, u.dmg * .7, u.confSrc); } return true; } }
    return false;
  }
  const kontakt = (u, t) => { if (t.unit && ACT[t.key].engage && u.met !== t.id) { u.met = t.id; als(t.owner, () => ACT[t.key].engage(t, u)); } };
  function trupp(u, dt) {
    if (!u.alive || u.grave > 0) return void X.stepUnit(u, dt);
    if (zustand(u, dt)) return; const an = u.owner === S.bel.a, K = u.s.kind, cd = u.cd;
    if (an && !u.out) { u.hx = u.x; u.hz = u.z; }
    X.stepUnit(u, dt); if (!u.alive) return; if (u.cd > cd && (K !== 'support' || S.enemies.some(e => e.alive && dist(e, u) < 7))) u.kampf = Math.max(u.kampf, .9); // wer nur die eigenen Leute stützt, kämpft noch nicht und lässt sich umlenken
    if (K === 'leap') { if (an) { if (u.tgt) { u.out = false; u.kampf = Math.max(u.kampf, .5); } else marsch(u, dt); folge2(u, an); } return; }
    const naht = u.taunt && u.tauntT > 0 && u.taunt.alive ? u.taunt : null, ziel = naht && dist(u, naht) > u.s.range ? naht : K === 'melee' || K === 'ranged' ? X.target(u) : null;
    if (K === 'melee') {
      if (ziel && dist(u, ziel) <= u.s.range) { u.face = Math.atan2(ziel.x - u.x, ziel.z - u.z); u.kampf = Math.max(u.kampf, .3); kontakt(u, ziel); }
      else { const heim = u.post, t = naht || near(S.enemies.filter(e => e.alive && dist(e, an ? u : heim) < (an ? B.SUCHE : B.AUSFALL) && luft(u, e)), u); if (t) { geh(u, t, dt); u.kampf = Math.max(u.kampf, .3); } else if (an) marsch(u, dt); else if (dist(u, heim) > .15) geh(u, heim, dt); }
    } else if (an) { if (!(K === 'ranged' && ziel)) marsch(u, dt); else u.kampf = Math.max(u.kampf, .3); }
    else if (dist(u, u.post) > .15 && !(u.back > 0)) geh(u, u.post, dt);
    folge2(u, an);
  }
  const folge2 = (u, an) => { if (an) folge(u); };
  // Niemand steht im anderen: eigene und fremde Trupps schieben sich auseinander, wer kämpft, weicht kaum
  function abstand(dt) {
    const l = [...U[0], ...U[1], ...A[0], ...A[1]].filter(u => u.alive && (u.unit || u.spd) && !(u.back > 0));
    for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) {
      const a = l[i], b = l[j], dx = a.x - b.x, dz = a.z - b.z, want = a.unit && b.unit ? 1.45 : .9; if (Math.abs(dx) > want || Math.abs(dz) > want) continue; let d = Math.hypot(dx, dz); if (d >= want) continue; const nx = d < .05 ? 0 : dx / d, nz = d < .05 ? i % 2 ? 1 : -1 : dz / d; d = Math.max(d, .05);
      const ruht = u => u.post && !(u.geht > 0) ? 0 : u.kampf > 0 ? .3 : 1, wa = ruht(a), wb = ruht(b), s = wa + wb; if (!s) continue; const p = Math.min(want - d, 2 * dt); const schieb = (u, k) => { const x = u.x + nx * p * k, z = u.z + nz * p * k; if (!zu(x, z)) { u.x = clamp(x, .3, C.W - .3); u.z = clamp(z, .3, C.H - .3); } }; schieb(a, wa / s); schieb(b, -wb / s);
    }
  }

  // ---------- Befehle ----------
  // S.befehl(p, { n, … }, schritt): n = 'pfeile' | 'schild' (x, z) für den Verteidiger, 'reserve' (i, c, r) für den Verteidiger, 'lenken' (i = Nummer des Trupps, nach = Weg) für den Angreifer
  S.befehle = [];
  const platzFrei = (c, r) => Number.isInteger(c) && Number.isInteger(r) && G.canPlace(c, r) && !U[S.bel.v].some(u => u.alive && Math.abs(u.x - c - HALF) < 1.4 && Math.abs(u.z - r - HALF) < 1.4);
  S.darfLenken = (u, nach) => {
    if (!u || !u.alive || u.owner !== S.bel.a) return 'Diesen Trupp könnt ihr nicht umlenken.'; if (S.bel.lenk < 1) return 'Ihr habt eure drei Umlenkungen verbraucht.'; if (u.um >= 0) return 'Dieser Trupp wechselt schon den Weg.';
    if (!Number.isInteger(nach) || Math.abs(nach - u.linie) !== 1 || nach < 0 || nach > 2) return 'Ein Querweg führt nur zum Nachbarweg.'; if (u.kampf > 0) return 'Wer kämpft, kann nicht weg.'; if (u.gang > ab[Math.min(nach, u.linie)][u.linie - Math.min(nach, u.linie)] + .4) return 'Dieser Trupp ist schon am Querweg vorbei.'; return '';
  };
  S.gesperrt = n => n === 'pfeile' && S.bel.tore[0] <= 0;
  S.prueft = (p, b) => {
    if (S.phase !== 'fight') return 'Der Kampf läuft nicht.'; const D = S.bel; if (!b || typeof b !== 'object') return 'Unbekannter Befehl.';
    if (b.n === 'pfeile' || b.n === 'schild') { if (p !== D.v) return 'Diesen Befehl hat nur der Verteidiger.'; if (!Number.isFinite(b.x) || !Number.isFinite(b.z) || b.x < 0 || b.z < 0 || b.x > C.W || b.z > C.H) return 'Dort reicht der Befehl nicht hin.'; if (S.gesperrt(b.n)) return 'Euer Nordtor ist gefallen, es gibt keinen Pfeilhagel mehr.'; return S.abkling(p, b.n) > 0 ? `${G.BEFEHLE[b.n].name} ist noch nicht wieder bereit.` : ''; }
    if (b.n === 'reserve') { if (p !== D.v) return 'Nur der Verteidiger hat eine Reserve.'; if (!Number.isInteger(b.i) || !D.reserve[b.i]) return 'Dieser Trupp ist schon im Feld.'; return platzFrei(b.c, b.r) ? '' : 'Dort ist kein Platz für einen Trupp.'; }
    if (b.n === 'lenken') return p !== D.a ? 'Nur der Angreifer lenkt um.' : S.darfLenken(U[D.a][b.i], b.nach);
    return 'Unbekannter Befehl.';
  };
  S.befehl = (p, b, at = S.schritt) => {
    if (S.phase !== 'fight') return { err: 'Der Kampf läuft nicht.' }; if (!Number.isInteger(at) || at < S.schritt) return { err: 'Der Befehl kam zu spät.', spaet: 1 };
    const err = S.prueft(p, b); if (err) return { err }; S.befehle.push({ ...b, p, at }); if (b.n === 'pfeile' || b.n === 'schild') return S.wirken(p, b.n, b.x, b.z, at); return { ok: 1 };
  };
  S.nummer = u => U[S.bel.a].indexOf(u); // Nummer eines Angreifers für 'lenken'
  function wirke(b) { // die Lage kann sich seit dem Auftrag geändert haben: dann verfällt er ohne Kosten
    if (b.n === 'pfeile' || b.n === 'schild' || S.prueft(b.p, b)) return;
    if (b.n === 'lenken') { const u = U[S.bel.a][b.i]; u.um = b.nach; S.bel.lenk--; fx('umgelenkt', { x: u.x, z: u.z, von: u.linie, nach: b.nach }); }
    else { const u = S.bel.reserve[b.i]; S.bel.reserve[b.i] = null; S.bel.offen = 1; u.c = b.c; u.r = b.r; als(S.bel.v, () => { stelle(u); S.units.push(u); u.cd += .6; if (ACT[u.key].start) ACT[u.key].start(u); }); fx('reserve', { x: u.x, z: u.z, key: u.key }); }
  }

  // ---------- Beginn, Schritt, Ende ----------
  function stelle(u) {
    X.reset(u); const an = u.owner === S.bel.a, k = u.s.kind; Object.assign(u, LEER, { nr: u.id, int: u.s.int, range: k === 'ranged' ? u.s.range : 0, scale: 1, met: null, taunt: null, tauntT: 0, kampf: 0, geht: 0, fest: 0, neben: 0, torCd: 0, wucht: 0, tor: 0, nebel: false, flanke: false, flankeAb: -1, post: an ? null : { x: u.x, z: u.z }, spd: B.TEMPO[k] * (G.parts(u.key).includes('wache') ? B.SCHILD / B.TEMPO.melee : 1) });
    if (an) { u.s.dmg *= B.ANGRIFF.DMG; u.maxHp = u.hp = Math.round(u.hp * B.ANGRIFF.HP); u.ground = { armor: 0, heal: 0 }; u.linie = clamp(u.weg | 0, 0, 2); u.um = -1; const n = LINIE[u.linie].naechste(u.x, u.z); u.gang = n.s; u.neben = n.d; u.quer = ((u.id * .618) % 1 - .5) * .7; u.hx = u.x; u.hz = u.z; }
    u.dmg = u.s.dmg; u.done = u.fing = u.half = 0;
  }
  // trupps: [{ key, lvl, owner, c, r, weg?, res? }] in fester Reihenfolge, auf jedem Rechner dieselbe
  S.kampfAuf = ({ v, trupps, tore }) => {
    S.bel = { v, a: 1 - v, zeit: B.ZEIT, tore: [...tore], vorher: [...tore], schaden: 0, je: [0, 0, 0], lenk: B.LENKEN, reserve: [], offen: 0, fertig: null };
    U[0] = []; U[1] = []; A[0] = []; A[1] = []; T[0] = []; T[1] = []; sicht = -1; schritt = 0; S.befehle = []; S.time = 0; S.kills = 0; KAMPF.start(); S.phase = 'fight';
    for (const t of trupps) { const u = S.makeUnit(t.key, t.lvl, t.owner); u.c = t.c; u.r = t.r; u.weg = t.weg; if (t.res) { S.bel.reserve.push(u); continue; } stelle(u); U[t.owner].push(u); }
    E = [feinde(0), feinde(1)]; for (const p of [0, 1]) als(p, () => { for (const u of [...S.units]) if (ACT[u.key].start) ACT[u.key].start(u); }); zeige();
  };
  // Reserve, deren Trupps der Angreifer noch nicht kennt (online): erst mit dem Einsatz kommen Klasse und Stufe
  S.reserveIst = (i, key, lvl) => { const u = S.bel.reserve[i]; if (u) { u.key = key; u.lvl = lvl; } };
  const zeige = () => { S.units = [...U[0], ...U[1]]; S.allies = [...A[0], ...A[1]]; S.traps = [...T[0], ...T[1]]; S.enemies = []; S.richt = 1; };
  const nebel = () => { const v = U[S.bel.v].concat(A[S.bel.v]).filter(u => u.alive); for (const u of U[S.bel.a]) u.nebel = u.alive && u.um < 0 && u.linie === 2 && G.prog(u.x, u.z) < B.NEBEL.BIS && !(u.kampf > 0) && !v.some(w => dist(w, u) < B.NEBEL.SICHT); };
  function step(dt) {
    const { v, a } = S.bel; S.time += dt; if (schritt++ % 6 === 0) nebel(); for (const b of S.befehle) if (b.at === S.schritt) wirke(b);
    E = [feinde(0), feinde(1)]; als(v, () => KAMPF.step(dt)); X.zeiten(dt);
    for (const p of [0, 1]) { for (const u of U[p]) u.eng = 0; } for (const p of [0, 1]) for (const u of U[p]) if (u.alive && u.s.kind === 'melee') { const t = near(E[p].filter(e => e.alive && e.unit && dist(e, u) < 1.9), u); if (t) t.eng++; }
    for (const p of schritt % 2 ? [v, a] : [a, v]) als(p, () => { for (const u of [...S.units]) trupp(u, dt); for (const q of [...S.allies]) if (q.alive && !zustand(q, dt)) X.stepAlly(q, dt); entschaerfe(p); NEU.step(dt); });
    abstand(dt); for (const p of [0, 1]) A[p] = A[p].filter(q => q.alive); zeige();
    const lebt = U[a].some(u => u.alive || u.grave > 0), burg = S.bel.tore.some(t => t > 0); if (!burg) ende('burg'); else if (!lebt) ende('abgewehrt'); else if (S.time >= B.ZEIT) ende('zeit');
  }
  const entschaerfe = p => { for (const u of S.units) if (u.alive && G.parts(u.key).includes('falle')) for (const t of T[1 - p]) if (t.alive && !t.sprung && dist(t, u) < 2.8) { t.alive = false; fx('puff', { x: t.x, z: t.z, color: 0x7fc4b4 }); X.proc(u, 'Falle entschärft'); } };
  function ende(wie) {
    const D = S.bel; S.phase = 'aus'; X.leere(); KAMPF.leeren(); D.schaden = Math.round(D.schaden * 10) / 10; D.tore = D.tore.map(t => Math.round(t * 10) / 10);
    D.fertig = { wie, schaden: D.schaden, tore: D.tore, je: D.je.map(n => Math.round(n * 10) / 10), zeit: Math.round(S.time), bericht: S.units.map(u => ({ owner: u.owner, key: u.key, lvl: u.lvl, done: Math.round(u.done), fing: Math.round(u.fing), half: Math.round(u.half), tor: Math.round((u.tor || 0) * 10) / 10, weg: u.owner === D.a ? u.linie : -1, fell: !u.alive })).sort((x, y) => y.done - x.done) };
  }
  return { als, merke, treffer, step, neu: q => Object.assign(q, LEER, { nr: q.id, met: null, kampf: 0, geht: 0, haste: 0, fest: 0, post: null }), heim: u => u.post || { x: u.hx, z: u.hz }, reichweite: (u, r) => u.owner === S.bel.a ? Math.max(2.6, r - .25 * (u.k || 0)) : r, lockt: e => e.unit && G.parts(e.key).includes('wache') ? 2.5 : 0 };
};
}
