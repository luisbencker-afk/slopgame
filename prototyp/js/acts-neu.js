// Fallensteller, Rattenfänger, Laternenträger und ihre 27 Fusionen: Verhalten und Fallen. sim.js ruft G.ACTS_NEU(X) je Spiel einmal auf.
// Zurück kommen acts (wie ACT in sim.js), step(dt) für Fallen und Strahlen, die(e, src) bei jedem Tod.
// Zustände am Gegner: root (kann nicht laufen), sleep (wehrlos, erster Treffer doppelt), lure + lureTo (läuft wehrlos dorthin), lit + litF (nimmt mehr Schaden),
//   taunt + tauntT (greift nur ihn an), hoist (hängt in der Schlinge), motes (Glühwürmchen, nur Anzeige und Zähler), cage (nur Anzeige)
// S.traps: { id, kind, x, z, r, owner, uses, wait, sprung, ttl, alive }. sprung läuft nach dem Auslösen hoch und dient der Anzeige
globalThis.G = globalThis.G || {};
G.ACTS_NEU = X => {
  const Math = G.MATH;
  const { S, C, HALF, rng, dist, clamp, P, out, later, proc, fx, dmgOf, foes, near, burn, bees, stun, slow, hit, heal, mine, L, shoot, lineFoes, boom, melee, spear } = X;
  const TEAL = 0x7fc4b4, RED = 0xb8506a, LIGHT = 0xf0cf8a, walk = e => !e.fly, night = () => G.isNight(S.stunde() + 1), dark = () => night() || S.blessings.includes('u_glas') ? 2 : 1;

  // ---------- Zustände; wer schon oft gefangen war, lässt sich immer kürzer halten, sonst gäbe es ein Patt ----------
  const tire = (e, t) => { e.tired = (e.tired || 0) + 1; return t * Math.max(.3, Math.pow(.85, e.tired - 1)); };
  const root = (e, t) => { if (e.fly) return; e.root = Math.max(e.root || 0, tire(e, e.big ? t * .4 : t)); };
  const lure = (e, to, t) => { if (e.big || e.conf > 0) return false; e.lure = Math.max(e.lure || 0, tire(e, t)); e.lureTo = to; e.tgt = null; return true; };
  const sleep = (e, t) => { if (e.big) return false; e.sleep = Math.max(e.sleep || 0, tire(e, t)); e.tgt = null; return true; };
  const lit = (e, f, t = 2, u) => { if (u) e.litVon = u; e.litF = e.lit > 0 ? Math.max(e.litF, f) : f; e.lit = Math.max(e.lit || 0, t); };
  const glow = u => (.1 + .04 * u.lvl) * dark();
  const speed = (n, f, t, u) => { n.hasteVon = u; n.hasteF = n.haste > 0 ? Math.max(n.hasteF, f) : f; n.haste = Math.max(n.haste, t); };

  // ---------- Fallen ----------
  // Stützpunkte auf den Wegen, damit Fallen dort liegen, wo Gegner laufen
  const road = []; for (const R of G.ROUTES) for (let i = 1; i < R.length; i++) { const [ax, az] = R[i - 1], [bx, bz] = R[i], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / .6)); for (let k = 0; k < n; k++) road.push({ x: ax + (bx - ax) * k / n, z: az + (bz - az) * k / n }); }
  const own = (u, kind) => S.traps.filter(t => t.alive && t.owner === u && t.kind === kind && !(t.sprung && t.uses <= 0));
  const RAD = { eisen: .9, draht: 1.3, pfahl: 1.2, fass: 1, nest: 1, grab: 1.4, grube: 1.8 };
  const put = (u, kind, x, z, o = {}) => { const t = { id: X.id(), kind, x, z, r: RAD[kind], owner: u, uses: 1, wait: .3, sprung: 0, ttl: 999, alive: true, seen: {}, ...o }; S.traps.push(t); fx('dig', { x, z }); return t; };
  // Platz vor dem Trupp auf dem Weg, mit Abstand zu Trupps und anderen Fallen
  const spot = u => {
    const ok = p => dist(p, u) <= u.s.range && dist(p, u) > 1.8 && !G.blocked(p.x | 0, p.z | 0) && !S.traps.some(t => t.alive && dist(t, p) < 1.5) && !S.units.some(n => n.alive && dist(n, p) < 1.5);
    let b = null, bs = -1e9;
    for (let k = 0; k < 14; k++) { const q = road[(rng() * road.length) | 0], p = { x: q.x + rng() * 1.4 - .7, z: q.z + rng() * 1.4 - .7 }; if (!ok(p)) continue; const s = P(u) - P(p) > -.5 ? 3 - Math.abs(dist(p, u) - 3.4) * .5 : -4; if (s > bs) { bs = s; b = p; } }
    // Zufallskarten: Wege biegen ab, geradeaus vor dem Trupp läuft oft keiner. Dann ein Stück Weg in Reichweite, das nicht hinter ihm liegt
    if (!b && G.KOOP) { const l = road.filter(q => dist(q, u) < u.s.range && P(u) - P(q) > -.5); for (let k = 0; k < 6 && l.length; k++) { const q = l[(rng() * l.length) | 0], p = { x: q.x + rng() * 1.4 - .7, z: q.z + rng() * 1.4 - .7 }; if (ok(p)) return p; } }
    if (!b) for (let k = 0; k < 6; k++) { const p = out(u, 2 + rng() * (u.s.range - 2.5)); p.x = clamp(p.x + rng() - .5, .5, C.W - 1); p.z = clamp(p.z + rng() * 3 - 1.5, .5, C.H - .5); if (ok(p)) return p; }
    return b;
  };
  const lay = (u, kind, max, o) => { if (own(u, kind).length >= max) return null; const p = spot(u); return p && put(u, kind, p.x, p.z, o); };
  const sow = (u, kind, n, o) => { for (let i = 0; i < n; i++) lay(u, kind, n, o); };
  // Was beim Auslösen passiert; e ist, wer hineintritt
  const GO = {
    eisen: (t, u, e) => { fx('snap', { x: t.x, z: t.z }); root(e, 1.7); hit(e, u.s.dmg * 2.6, u); foes(t, 1.7, x => x !== e && walk(x)).forEach(x => { hit(x, u.s.dmg * 1.1, u); root(x, .8); }); proc(u, 'Schnapp!'); },
    draht: (t, u) => { proc(u, 'Selbstschuss'); for (let i = 0; i < 3; i++) later(i * .22, () => { const l = foes(t, 5); const x = l[(rng() * l.length) | 0]; if (x) { fx('shot', { x: t.x, z: t.z, tgt: x, x2: x.x, z2: x.z, dur: .18, color: 0xd9cfae, arc: .15 }); later(.18, () => hit(x, u.s.dmg * 1.15, u, { shot: 1 })); } }); t.wait = 3.2; },
    fass: (t, u) => { proc(u, 'Kettenexplosion'); fx('blast', { x: t.x, z: t.z, r: 2.5, color: 0xe2642a, big: 1 }); foes(t, 2.5, walk).forEach(x => { hit(x, u.s.dmg * 2.3, u); burn(x, u.s.dmg * .25, 2, u); }); for (const o of S.traps) if (o !== t && o.alive && o.kind === 'fass' && !o.sprung && dist(o, t) < 4) later(.16, () => { if (o.alive && !o.sprung) fire(o, null); }); },
    nest: (t, u, e) => { proc(u, 'Aufgeweckt!'); foes(t, 2.8).slice(0, 5).concat(e).forEach(x => { fx('swarm', { x: t.x, z: t.z, x2: x.x, z2: x.z }); bees(x, u.s.dmg, u); }); t.wait = 1.6; },
  };
  const ALWAYS = { // wirkt auf alle, die darin stehen, jeden höchstens alle every Sekunden
    pfahl: { every: 1.1, go: (t, u, e) => { hit(e, u.s.dmg * (e.big ? 2.6 : .9), u); slow(e, .5, 1.2); fx('spike', { x: e.x, z: e.z }); if (e.big) proc(u, 'Aufgespießt'); t.uses--; } },
    grab: { every: 1.3, go: (t, u, e) => { root(e, 1.1); hit(e, u.s.dmg * .55, u); fx('hands', { x: e.x, z: e.z }); } },
    grube: { every: 9, go: (t, u, e) => { root(e, 2.2); hit(e, u.s.dmg * 1.6, u); } },
  };
  function fire(t, e) {
    const u = t.owner; t.uses--; if (t.uses <= 0) { t.sprung = .001; t.ttl = Math.min(t.ttl, 1.2); } else t.click = .4;
    GO[t.kind](t, u, e || near(foes(t, 2.5, walk), t) || t);
    for (const n of S.units) if (n.alive && n.key === 'glocke+falle') { proc(n, 'Schellenklang'); fx('ring', { x: t.x, z: t.z, r: 1.4, color: 0xd9c98a }); S.units.forEach(w => { if (!w.alive) return; speed(w, 1.22 + .08 * n.lvl, 2.6, n); heal(w, n.s.dmg * .55, n); }); }
  }
  function step(dt) {
    for (const t of S.traps) {
      if ((t.ttl -= dt) <= 0 || (t.uses <= 0 && !t.sprung)) { t.alive = false; continue; }
      if (t.sprung) { t.sprung += dt; continue; }
      if (t.click > 0) t.click -= dt; if (t.wait > 0) { t.wait -= dt; continue; }
      const a = ALWAYS[t.kind], l = foes(t, t.r, walk); if (!l.length) continue;
      if (!a) { fire(t, near(l, t)); continue; }
      for (const e of l) if (!(t.seen[e.id] > S.time)) { t.seen[e.id] = S.time + a.every; a.go(t, t.owner, e); }
    }
    S.traps = S.traps.filter(t => t.alive);
  }
  const burstMotes = (e, u) => { const n = e.motes || 0; e.motes = 0; if (!n) return; proc(u, 'Funkenregen'); fx('blast', { x: e.x, z: e.z, r: 2, color: 0xd6e27a }); foes(e, 2).forEach(x => { hit(x, u.s.dmg * .62 * n, u, { dot: 1 }); lit(x, .1 * dark(), 1.5, u); }); };
  const die = (e, src) => {
    if (e.motes && e.moteSrc) burstMotes(e, e.moteSrc);
    if (e.dance && e.dance.alive !== false) reel(e.dance, e);
  };
  // Reigen der Gefallenen: ein Kreis, der Gegner hineinzieht
  const reel = (u, e) => { if ((u.reels || 0) >= 2 + u.lvl) return; u.reels = (u.reels || 0) + 1; proc(u, 'Totentanz'); const p = { x: e.x, z: e.z }; for (let i = 0; i < 4; i++) later(i * .6, () => { fx('dance', p); foes(p, 2.7, walk).forEach(x => { x.dance = u; lure(x, p, .7); hit(x, u.s.dmg * .5, u); }); }); later(2.4, () => u.reels--); };

  // ---------- Verhalten ----------
  const acts = {
    falle: { start: u => sow(u, 'eisen', 2 + u.lvl), act: u => { lay(u, 'eisen', 2 + u.lvl); } },
    floete: {
      act: u => { const l = foes(u, u.s.range, e => !e.big && !(e.lure > 0)).sort((a, b) => P(b) - P(a)).slice(0, 2 + u.lvl); fx('notes', { x: u.x, z: u.z, r: u.s.range, color: RED }); l.forEach(e => { if (lure(e, u, 1.5)) { fx('rats', { x: u.x, z: u.z, x2: e.x, z2: e.z }); later(.4, () => hit(e, u.s.dmg * 1.6, u)); } }); if (l.length) proc(u, 'Mir nach!'); else { const e = near(foes(u, u.s.range), u); if (e) { fx('rats', { x: u.x, z: u.z, x2: e.x, z2: e.z }); later(.4, () => hit(e, u.s.dmg * 2, u)); } } },
    },
    licht: { act: u => { fx('shine', { x: u.x, z: u.z, r: u.s.range, color: LIGHT }); foes(u, u.s.range).forEach(e => { lit(e, glow(u), 2, u); hit(e, u.s.dmg * dark(), u, { dot: 1 }); }); if (night()) proc(u); } },

    'wache+falle': { act: (u, t) => { melee(u, t); if (++u.n % 4) return; proc(u, 'Eingebrochen!'); fx('blast', { x: t.x, z: t.z, r: 1.8, color: 0x7a624a, dirt: 1 }); put(u, 'grube', t.x, t.z, { ttl: 2.6, wait: 0 }); } },
    'bogen+falle': { start: u => sow(u, 'draht', 1 + u.lvl, { uses: 99 }), act: (u, t) => { shoot(u, t, 0xd9cfae, () => hit(t, dmgOf(u, t), u, { shot: 1 })); if (++u.n % 5 === 0) lay(u, 'draht', 1 + u.lvl, { uses: 99 }); } },
    'assa+falle': {
      land: (u, t) => { proc(u, 'In der Schlinge'); if (!t.big) t.hoist = 1.5; stun(t, 1.5); fx('snare', { x: t.x, z: t.z }); u.fresh = 1; },
      act: (u, t) => { const m = u.fresh ? 3 : 1; u.fresh = 0; melee(u, t, m); if (m > 1) fx('crit', { x: t.x, z: t.z }); if (++u.n % 4 === 0) u.tgt = null; },
    },
    'speer+falle': { start: u => sow(u, 'pfahl', 1 + u.lvl, { uses: 10 }), act: (u, t) => { spear(u, t); if (++u.n % 4 === 0 && lay(u, 'pfahl', 1 + u.lvl, { uses: 10 })) proc(u, 'Neue Pfähle'); } },
    'alch+falle': { start: u => sow(u, 'fass', 3 + u.lvl), act: u => { lay(u, 'fass', 3 + u.lvl); } },
    'glocke+falle': { start: u => sow(u, 'eisen', 2 + u.lvl), act: u => { lay(u, 'eisen', 3 + u.lvl); } },
    'imker+falle': { start: u => sow(u, 'nest', 2 + u.lvl, { uses: 3 }), act: u => { lay(u, 'nest', 2 + u.lvl, { uses: 3 }); } },
    'toten+falle': { start: u => { const p = spot(u); if (p) put(u, 'grab', p.x, p.z, { ttl: 14, uses: 99 }); }, act: (u, t) => melee(u, t), corpseR: 6.5, corpse: (u, e) => { if (e.fly || own(u, 'grab').length >= 2 + u.lvl) return; proc(u, 'Offenes Grab'); put(u, 'grab', e.x, e.z, { ttl: 9, uses: 99 }); return true; } },

    'wache+floete': { tick: (u, dt) => { if (u.bellCd > 0) return; const l = foes(u, 5.5, walk); if (!l.length) return; u.bellCd = 5; proc(u, 'Ätsch!'); fx('notes', { x: u.x, z: u.z, r: 5.5, color: RED }); l.forEach(e => { e.taunt = u; e.tauntT = 3.2; }); u.guard = Math.max(u.guard, 3.2); }, act: (u, t) => melee(u, t) },
    'bogen+floete': { act: (u, t) => shoot(u, t, 0xc4506a, () => { const p = { x: t.x, z: t.z }, l = foes(p, 3.6); if (l.length > 1) proc(u, 'Zusammengelockt'); fx('notes', { x: p.x, z: p.z, r: 2.4, color: RED }); l.forEach(e => { if (e !== t) lure(e, p, .7); if (dist(e, p) < 2) hit(e, dmgOf(u, e) * (e === t ? 1 : .5), u, { shot: 1 }); }); }, .5) },
    'assa+floete': { act: (u, t) => { melee(u, t); const p = t.poison, dps = Math.min(u.s.dmg * .8, (p && p.src === u ? p.dps : 0) + u.s.dmg * .2); if (!p || p.dps <= dps) t.poison = { dps, t: 4, src: u }; fx('bite', { x: u.x, z: u.z, x2: t.x, z2: t.z }); t.bites = (t.bites || 0) + 1; if (t.bites % 3 === 0) { proc(u, 'Gelähmt'); stun(t, 1.1); } if (++u.n % 6 === 0) u.tgt = null; } },
    'speer+floete': {
      tick: u => { if (u.bellCd > 0) return; const l = foes(u, 6, e => walk(e) && !e.big && dist(e, u) > 2.4).slice(0, 3 + u.lvl); if (!l.length) return; u.bellCd = 4.2; proc(u, 'Zum Tanz!'); fx('notes', { x: u.x, z: u.z, r: 4, color: RED }); const p = out(u, 1.8); l.forEach(e => { lure(e, p, 1.8); e.jig = S.time + 2.4; }); },
      act: (u, t) => { fx('thrust', { x: u.x, z: u.z, x2: t.x, z2: t.z, len: u.s.range }); lineFoes(u, t, u.s.range + .2, .9).forEach(e => hit(e, dmgOf(u, e) * (e.big ? 1.8 : e.jig > S.time ? 1.6 : 1), u)); },
    },
    'alch+floete': { act: (u, t) => shoot(u, t, 0xb06a8c, () => { const l = foes(t, 2.4), p = { x: t.x, z: t.z }; fx('smoke', { x: p.x, z: p.z, r: 2.4, color: 0xb06a8c }); l.forEach(e => hit(e, dmgOf(u, e) * .8, u)); if (l.filter(e => e.alive && sleep(e, 2.6)).length) proc(u, 'Eingeschlafen'); }, 1.6) },
    'glocke+floete': { hurt: u => { if (u.n > 1) { u.n = (u.n / 2) | 0; fx('miss', { x: u.x, z: u.z }); } }, act: u => { u.n = Math.min(10, u.n + 1); if (u.n === 4 || u.n === 10) proc(u, u.n > 9 ? 'Fortissimo!' : 'Crescendo'); const f = 1.12 + u.n * (.035 + .01 * u.lvl); fx('notes', { x: u.x, z: u.z, r: u.s.range, color: LIGHT }); S.units.forEach(n => { if (n.alive && dist(n, u) <= u.s.range) { speed(n, f, 2.1, u); heal(n, u.s.dmg * .5, u); } }); } },
    'imker+floete': { act: (u, t) => { fx('rats', { x: u.x, z: u.z, x2: t.x, z2: t.z, n: 2 }); later(.45, () => { const l = foes(t, 2.2, walk); if (!l.length && t.alive) l.push(t); let k = 0; l.forEach(e => { if (e.armor > -6) { e.armor -= 1 + u.lvl * .5; k++; } bees(e, u.s.dmg * .6, u, 3, 2); hit(e, dmgOf(u, e), u); }); if (k) proc(u, 'Rüstung zernagt'); }); } },
    'toten+floete': { act: (u, t) => { melee(u, t); t.dance = u; }, corpseR: 6.5, corpse: (u, e) => { if (e.fly || e.dance === u) return; reel(u, e); return true; } },

    'wache+licht': {
      tick: (u, dt) => { const a0 = u.beam || 0, a = u.beam = a0 + dt * 1.5; for (const e of S.enemies) { if (!e.alive || u.used['b' + e.id] > S.time) continue; const d = dist(e, u); if (d > 8 || d < .3) continue; const w = Math.atan2(e.z - u.z, e.x - u.x) - a, q = Math.abs(Math.atan2(Math.sin(w), Math.cos(w))); if (q * d > .8) continue; u.used['b' + e.id] = S.time + 2.5; proc(u, 'Geblendet'); fx('flash', { x: e.x, z: e.z, color: LIGHT }); stun(e, .8 * dark()); lit(e, glow(u), 2.5, u); hit(e, u.s.dmg * .8, u, { dot: 1 }); } },
      act: (u, t) => melee(u, t),
    },
    'bogen+licht': { act: (u, t) => { shoot(u, t, 0xe8dcae, () => { hit(t, dmgOf(u, t), u, { shot: 1 }); lit(t, .1 * dark(), 1.5, u); }); if (++u.n % (night() ? 3 : 6) === 0) { proc(u, 'Sternschnuppe'); const p = { x: t.x, z: t.z }; fx('star', p); later(.55, () => { fx('blast', { x: p.x, z: p.z, r: 2.4, color: LIGHT, big: 1 }); foes(p, 2.4).forEach(e => { hit(e, u.s.dmg * 2.4, u); lit(e, glow(u), 2, u); }); }); } } },
    'assa+licht': { pref: e => (e.lit > 0 ? 8 : 0) - e.hp / 200, act: (u, t) => { const b = t.lit > 0; if (b) proc(u, 'Aufgeflackert'); melee(u, t, b ? 2 : 1); fx('flash', { x: t.x, z: t.z, color: 0x9fd0ff }); foes(t, 2).forEach(e => lit(e, glow(u) * .7, 3, u)); u.tgt = null; u.cd = u.s.int; } },
    'speer+licht': { act: (u, t) => { const m = dist(u, t) || 1, R = u.s.range + 2, l = lineFoes(u, t, R, .9); if (l.length > 1) proc(u, l.length + ' versengt'); else proc(u); fx('beam', { x: u.x, z: u.z, x2: u.x + (t.x - u.x) / m * R, z2: u.z + (t.z - u.z) / m * R, color: LIGHT }); l.forEach(e => { hit(e, dmgOf(u, e), u); burn(e, u.s.dmg * .3 * dark(), 2.5, u); lit(e, .1 * dark(), 1.5, u); }); } },
    'alch+licht': { act: (u, t) => shoot(u, t, 0xe2642a, () => { const p = { x: t.x, z: t.z }, col = [0xe2642a, 0x7fb4e0, 0xd6e27a, 0xc46ab0, LIGHT]; proc(u, 'Bunt!'); fx('firework', { x: p.x, z: p.z, r: 2, color: LIGHT }); foes(p, 1.8).forEach(e => hit(e, dmgOf(u, e), u)); for (let i = 0; i < 4; i++) { const a = rng() * 6.28, q = { x: p.x + Math.cos(a) * 1.5, z: p.z + Math.sin(a) * 1.5 }; later(.14 + i * .11, () => { fx('firework', { x: q.x, z: q.z, r: 1.6, color: col[i] }); foes(q, 1.6).forEach(e => { hit(e, u.s.dmg * .5, u); lit(e, .08 * dark(), 1.5, u); }); }); } }, 2.6) },
    'glocke+licht': { act: u => { const n = night(); proc(u, n ? 'Hört, ihr Leut!' : 'Alles wohl!'); fx('shine', { x: u.x, z: u.z, r: 9, color: LIGHT }); S.units.forEach(w => { if (!w.alive) return; if (n) w.inv = Math.max(w.inv, 2.4); else w.guard = Math.max(w.guard, 3); heal(w, u.s.dmg, u); fx('ward', { x: w.x, z: w.z }); }); } },
    'imker+licht': { act: (u, t) => { fx('swarm', { x: u.x, z: u.z, x2: t.x, z2: t.z, glow: 1 }); later(.35, () => { if (!t.alive) return; t.moteSrc = u; t.motes = (t.motes || 0) + dark(); hit(t, dmgOf(u, t) * .5, u, { dot: 1 }); if (t.alive && t.motes >= 5) burstMotes(t, u); }); } },
    'toten+licht': {
      soul: u => { const l = S.units.filter(n => n.alive && n.hp < n.maxHp).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp).slice(0, 3); if (!l.length) return; proc(u, 'Heimgeleuchtet'); l.forEach(n => { fx('soul', { x: u.x, z: u.z, x2: n.x, z2: n.z }); heal(n, u.s.dmg * 1.7 * (night() ? 1.5 : 1), u); }); },
      act: u => { fx('shine', { x: u.x, z: u.z, r: u.s.range, color: 0x9fe0cf }); foes(u, u.s.range).forEach(e => { lit(e, glow(u), 2.4, u); hit(e, u.s.dmg * .8, u, { dot: 1 }); }); },
    },

    'falle+floete': { act: (u, t) => { const l = [t, ...foes(t, 4, e => e !== t)].filter(e => !e.big && !(e.conf > 0)).slice(0, 1 + u.lvl); l.forEach(e => { e.conf = 2.8; e.confSrc = u; e.tgt = null; fx('strings', { x: e.x, z: e.z, tgt: e }); hit(e, dmgOf(u, e) * .6, u); }); if (l.length) proc(u, 'Tanzt, Puppen!'); else { fx('strings', { x: t.x, z: t.z, tgt: t }); hit(t, dmgOf(u, t) * 1.8, u); } } },
    'falle+licht': { act: (u, t) => { const l = foes(t, 1.7), p = { x: t.x, z: t.z }; proc(u, 'Eingesperrt'); fx('cage', { x: p.x, z: p.z, r: 1.6 }); l.forEach(e => { stun(e, tire(e, 1.7)); lit(e, glow(u) * 1.2, 2.6, u); hit(e, dmgOf(u, e), u); }); } },
    'floete+licht': { act: u => { const l = foes(u, u.s.range, e => !e.big && !(e.lure > 0)).sort((a, b) => P(b) - P(a)).slice(0, 2 + u.lvl); fx('notes', { x: u.x, z: u.z, r: u.s.range, color: 0x9fb0e0 }); l.forEach(e => { if (!lure(e, out(e, 9), 2.6)) return; e.walkT = 1; hit(e, u.s.dmg * .6, u); e.lit = 0; lit(e, 1, 2.2, u); }); if (l.length) proc(u, 'Schlafwandler'); else foes(u, u.s.range).slice(0, 2).forEach(e => hit(e, u.s.dmg * 1.5, u)); } },
  };
  return { acts, step, die };
};
