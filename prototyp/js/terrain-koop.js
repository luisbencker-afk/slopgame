// Koop-Karte: sechseckige Burg in der Mitte, ringsum eine durchgehende Landschaft, eine Seite je Spieler.
// Wirkt nur, wenn G.KOOP (Spielerzahl 2..6) gesetzt ist. Im Browser: index.html?koop=3. Ersetzt dann alle Funktionen aus terrain.js.
// Begriffe: Tiefe G.prog(x,z) = wie x auf der Solo-Karte (0 Waldrand .. 23.2 Tor). Seite i hat ein eigenes, gedrehtes Koordinatensystem:
// G.toLocal(i,x,z) → [lx,lz], G.toWorld(i,lx,lz) → [x,z]; darin liegt die Solo-Karte (24 × 13). Seite 0 schaut nach −x, Seite 1 folgt im Uhrzeigersinn von oben gesehen nach +z.
{
const C = G.CFG, ask = typeof location !== 'undefined' && new URLSearchParams(location.search).get('koop');
if (ask) G.KOOP = Math.max(2, Math.min(6, ask | 0 || 2));
// Solo: Tiefe ist x, nach außen ist −x
G.prog = (x, z) => x; G.outward = () => [-1, 0]; G.sideOf = () => 0; G.SIDES = 1;
G.command = () => 0; // Kommandantenbonus 0..1
if (G.KOOP) {
  const N = G.SIDES = G.KOOP, { ridge, smooth, clamp, noise, smax, finish, heightRange, T, RIDGE, SOUTH, ROUTES, ROCKS } = G.TERRA;
  const PI = Math.PI, AP = 6.5 * Math.sqrt(3), WALL = 24.2, R = AP + WALL, O = 38; // AP: Abstand Mitte bis Mauer, Mauerlänge 13; O: Mitte der Karte
  C.W = C.H = O * 2; C.BUILD_MIN = 0; C.BUILD_MAX = C.W - 1;
  G.CENTER = { x: O, z: O, ap: AP, r: R };

  // ---------- Seiten ----------
  const ang = i => PI - i * PI / 3, OUT = [], LAT = [];
  for (let i = 0; i < 6; i++) { OUT.push([Math.cos(ang(i)), Math.sin(ang(i))]); LAT.push([Math.sin(ang(i)), -Math.cos(ang(i))]); }
  const wrap = a => a - 2 * PI * Math.round(a / (2 * PI));
  const flip = i => i % 2 === 0; // Nachbarn sind gespiegelt: ihre Höhenzüge wachsen an der gemeinsamen Grenze zusammen
  G.toLocal = (i, x, z) => { const a = x - O, b = z - O, l = a * LAT[i][0] + b * LAT[i][1]; return [WALL - (a * OUT[i][0] + b * OUT[i][1] - AP), 6.5 + (flip(i) ? -l : l)]; };
  G.toWorld = (i, lx, lz) => { const d = AP + WALL - lx, l = flip(i) ? 6.5 - lz : lz - 6.5; return [O + OUT[i][0] * d + LAT[i][0] * l, O + OUT[i][1] * d + LAT[i][1] * l]; };
  const rel = (x, z) => wrap(PI - Math.atan2(z - O, x - O)) / (PI / 3); // Winkel in Seiten: 0 = Mitte Seite 0, .5 = Grenze zu Seite 1
  const sideAt = (x, z) => ((Math.round(rel(x, z)) % 6) + 6) % 6;
  G.sideOf = (x, z) => { const s = sideAt(x, z); if (s < N) return s; const t = ((rel(x, z) % 6) + 6) % 6; return t < (N - 1 + 6) / 2 ? N - 1 : 0; };
  // Tiefe: innen folgt sie der sechseckigen Mauer, nach außen wird daraus ein Kreis
  G.prog = (x, z) => { const a = x - O, b = z - O, r = Math.hypot(a, b); if (r < .01) return WALL + AP; const t = rel(x, z), q = (t - Math.round(t)) * PI / 3, w = AP / Math.cos(q); return r <= w ? WALL + (w - r) : WALL * (1 - (r - w) / (R - w)); };
  G.outward = (x, z) => { const a = x - O, b = z - O, m = Math.hypot(a, b) || 1; return [a / m, b / m]; };
  // 1 im bespielten Gebiet, fällt an den äußeren Rändern unregelmäßig ab (nur bei weniger als sechs Spielern)
  G.reach = (x, z) => {
    if (N === 6) return 1; let t = ((rel(x, z) % 6) + 6) % 6; const mid = (N - 1) / 2; let d = Math.abs(t - mid); d = Math.min(d, 6 - d) - N / 2; // > 0: außerhalb, in Seiten
    const r = Math.hypot(x - O, z - O); return -d * PI / 3 * r + (noise(x * .22 + 60, z * .22) - .5) * 5 + (noise(x * .7 + 9, z * .7) - .5) * 2 + 1.6; // Abstand zum Rand in Feldern
  };
  const inPlay = (x, z) => N === 6 || G.reach(x, z) > 0;

  // ---------- Tore, Wege, Grenzland ----------
  const W2 = (i, p) => G.toWorld(i, ...p);
  G.GATES = Array.from({ length: N }, (_, i) => { const [x, z] = W2(i, [C.CASTLE_X, 6.5]); return { x, z }; }); G.GATE = G.GATES[0];
  G.COMMANDERS = Array.from({ length: N }, (_, i) => { const [x, z] = W2(i, [WALL + .5, 6.5]); return { x, z }; });
  G.command = (owner, x, z) => { const k = G.COMMANDERS[owner]; return k ? clamp((C.COMMAND.REACH - Math.hypot(x - k.x, z - k.z)) / (C.COMMAND.REACH - C.COMMAND.FULL), 0, 1) : 0; };
  // Grenze b liegt zwischen Seite b und b + 1; along: Abstand von der Burgecke, off: seitlicher Versatz
  const CORNER = AP / Math.cos(PI / 6), borderAng = b => ang(b) - PI / 6;
  const onBorder = (b, along, off = 0) => { const a = borderAng(b), r = CORNER + along; return [O + Math.cos(a) * r + Math.sin(a) * off, O + Math.sin(a) * r - Math.cos(a) * off]; };
  const BORDERS = Array.from({ length: N === 6 ? 6 : N - 1 }, (_, b) => b);
  G.MOUNDS = BORDERS.map(b => { const [x, z] = onBorder(b, 10.5); return { x, z, a: b, b: (b + 1) % 6 }; });
  G.ROUTE_SIDE = []; G.ROUTES = [];
  const route = (side, pts) => { G.ROUTES.push(pts); G.ROUTE_SIDE.push(side); };
  for (let i = 0; i < N; i++) for (const r of ROUTES) route(i, r.map(p => W2(i, p)));
  // Grenzwege laufen links und rechts am Grenzhügel vorbei zum Tor der jeweiligen Seite
  for (const b of BORDERS) for (const [side, s] of [[b, -1], [(b + 1) % 6, 1]]) {
    const lz = v => { const [x, z] = onBorder(b, 6, s * 6); return G.toLocal(side, x, z)[1] > 6.5 ? 6.5 + v : 6.5 - v; };
    route(side, [onBorder(b, 34), onBorder(b, 26), onBorder(b, 19, s * .6), onBorder(b, 14.5, s * 3.6), onBorder(b, 9, s * 4.8), W2(side, [18, lz(6)]), W2(side, [21.2, lz(2.4)]), W2(side, [23.8, 6.5])]);
  }
  G.routesOf = i => G.ROUTES.filter((_, k) => G.ROUTE_SIDE[k] === i);

  // ---------- Bach: schlängelt sich als Ring um die Burg ----------
  const bend = a => 5 + Math.sin(a * 5 + .4) * .75 + Math.sin(a * 11 + 1) * .4 + Math.sin(a * 17 + 2) * .18;
  G.streamOff = (x, z) => G.prog(x, z) - bend(Math.atan2(z - O, x - O)); // Abstand zur Bachmitte
  G.streamPoint = a => { // Punkt der Bachmitte in Richtung a
    const dx = Math.cos(a), dz = Math.sin(a), want = bend(a); let lo = CORNER, hi = R; for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (G.prog(O + dx * m, O + dz * m) > want) lo = m; else hi = m; } return [O + dx * lo, O + dz * lo];
  };
  const cross = (i, lz) => { const [x, z] = W2(i, [5, lz]), a = Math.atan2(z - O, x - O), p = G.streamPoint(a); return { x: p[0], z: p[1], a }; };
  G.BRIDGES = Array.from({ length: N }, (_, i) => ({ ...cross(i, 10.5), len: 2.7, wide: 1.1 })); G.BRIDGE = G.BRIDGES[0];
  G.FORDS = [...Array.from({ length: N }, (_, i) => cross(i, 5.6)), ...BORDERS.map(b => { const p = G.streamPoint(borderAng(b)); return { x: p[0], z: p[1], a: borderAng(b) }; })]; G.FORD = G.FORDS[0];
  const bridgeAt = (x, z) => { for (const b of G.BRIDGES) { const dx = x - b.x, dz = z - b.z; if (dx * dx + dz * dz > 4) continue; const c = Math.cos(b.a), s = Math.sin(b.a), u = dx * c + dz * s, v = dx * s - dz * c; if (Math.abs(u) < b.len / 2 && Math.abs(v) < b.wide / 2) return 1 - (u / (b.len / 2)) ** 2; } return -1; };
  G.streamX = () => -1e3; G.waterY = () => -.2;
  G.inWater = (x, z) => Math.abs(G.streamOff(x, z)) < .72 && bridgeAt(x, z) < 0;

  // ---------- Höhen ----------
  function raw(x, z) {
    const p0 = G.prog(x, z); if (p0 > WALL + 2) return 1.8;
    const wx = x + (noise(x * .5 + 3, z * .5) - .5) * 1.5 + (noise(x * 1.3, z * 1.3 + 9) - .5) * .55, wz = z + (noise(x * .5, z * .5 + 17) - .5) * 1.4 + (noise(x * 1.3 + 31, z * 1.3) - .5) * .55;
    let h = 0;
    if (p0 > 1) {
      for (let i = 0; i < 6; i++) { const [lx, lz] = G.toLocal(i, wx, wz); if (lx < 3 || lx > 24 || lz < -8 || lz > 13) continue; h = smax(h, Math.max(ridge(lx, Math.max(lz, -.2), RIDGE), ridge(lx, lz, SOUTH)), .3); }
      for (let b = 0; b < 6; b++) { // Grenzhügel: länglicher Rücken quer zur Grenze, oben flach
        const a = borderAng(b), dx = wx - O, dz = wz - O, u = dx * Math.cos(a) + dz * Math.sin(a) - CORNER - 10.5, v = dx * Math.sin(a) - dz * Math.cos(a), d = Math.hypot(u, Math.max(0, Math.abs(v) - .9));
        if (d < 5) h = smax(h, 1.75 * (1 - smooth(1.35, 3.5, d)), .4);
      }
    }
    const p = G.prog(wx, wz);
    h = smax(h, smooth(16.2, 23.4, p) * 1.75, .7);
    h += (noise(x * .33 + 8, z * .33) - .5) * .34 + (noise(x * .9, z * .9 + 4) - .5) * .2 + (noise(x * 2.6 + 1, z * 2.6) - .5) * .09;
    h += smooth(2.5, -9, p) * 1.3 + smooth(-14, -40, p0) * 4;
    const plate = smooth(23, 24, p0); h += (1.8 - h) * plate;
    const s = Math.abs(G.streamOff(x, z)), au = Math.exp(-((s / 2.1) ** 2)); h += ((noise(x * .8, z * .8) - .5) * .12 - h) * au;
    h -= .5 * Math.exp(-((s / .68) ** 4));
    if (s < 1.5) for (const f of G.FORDS) { const d = Math.abs((x - f.x) * Math.sin(f.a) - (z - f.z) * Math.cos(f.a)); if (d < 2.5 && (x - f.x) ** 2 + (z - f.z) ** 2 < 9) h += .2 * Math.exp(-((d / .75) ** 2) - (s / .9) ** 4); }
    return h;
  }
  const table = (x0, z0, x1, z1, st) => {
    const nx = Math.round((x1 - x0) / st) + 1, nz = Math.round((z1 - z0) / st) + 1, d = new Float32Array(nx * nz), k = 1 / st; for (let j = 0, n = 0; j < nz; j++) for (let i = 0; i < nx; i++) d[n++] = raw(x0 + i * st, z0 + j * st);
    return (x, z) => { const u = clamp((x - x0) * k, 0, nx - 1.001), v = clamp((z - z0) * k, 0, nz - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, n = j * nx + i; return (d[n] * (1 - f) + d[n + 1] * f) * (1 - g) + (d[n + nx] * (1 - f) + d[n + nx + 1] * f) * g; };
  };
  let near = null, wide = null;
  G.land = (x, z) => x > 0 && z > 0 && x < C.W && z < C.H ? (near || (near = table(0, 0, C.W, C.H, .2)))(x, z) : (wide || (wide = table(-40, -40, C.W + 40, C.H + 40, .8)))(x, z);
  G.height = (x, z) => { const h = G.land(x, z), b = bridgeAt(x, z); return b < 0 ? h : Math.max(h, .16 + .1 * b); };

  // ---------- Felder ----------
  const cellOf = p => p.map(Math.floor), key = (c, r) => c * 128 + r, memo = f => { const m = new Map(); return (c, r) => { const k = key(c, r); let v = m.get(k); if (v === undefined) m.set(k, v = f(c, r)); return v; }; };
  G.ROCKS = []; for (let i = 0; i < N; i++) for (const [c, r] of ROCKS) G.ROCKS.push(cellOf(W2(i, [c + .5, r + .5])));
  for (const b of BORDERS) for (const [a, o] of [[4, 0], [17.5, -2.4], [17, 2.6]]) G.ROCKS.push(cellOf(onBorder(b, a, o)));
  const rocks = new Set(G.ROCKS.map(k => key(...k))), inside = (c, r) => c >= 0 && r >= 0 && c < C.W && r < C.H;
  G.isRock = (c, r) => rocks.has(key(c, r));
  G.slope = (x, z) => Math.hypot(G.land(x + .3, z) - G.land(x - .3, z), G.land(x, z + .3) - G.land(x, z - .3)) / .6;
  G.isSteep = memo((c, r) => { if (!inside(c, r) || G.prog(c + .5, r + .5) > 22) return false; let s = 0; for (const a of [.25, .5, .75]) for (const b of [.25, .5, .75]) s += G.slope(c + a, r + b); return s / 9 > 1.12; });
  const atGate = (x, z) => G.GATES.some(g => Math.hypot(x - g.x, z - g.z) < 1.3);
  G.blocked = memo((c, r) => { if (!inside(c, r)) return true; const x = c + .5, z = r + .5, p = G.prog(x, z); return p < -1.6 || p > 23.4 && !atGate(x, z) || !inPlay(x, z) || G.isRock(c, r) || G.isSteep(c, r); });
  const wet = memo((c, r) => { let n = 0; for (const a of [.2, .5, .8]) for (const b of [.2, .5, .8]) if (Math.abs(G.streamOff(c + a, r + b)) < .72) n++; return n >= 4; });
  G.canBuild = memo((c, r) => { const x = c + .5, z = r + .5, p = G.prog(x, z); return p >= 3 + noise(x * .4, z * .4 + 30) * .8 && p <= 22.9 && (N === 6 || G.reach(x, z) > .8) && !G.blocked(c, r) && !wet(c, r); });

  // ---------- Boni: gleiche Regeln wie solo, nur entlang der Seite gemessen ----------
  G.terrain = memo((c, r) => {
    const x = c + .5, z = r + .5, h = G.land(x, z), p = G.prog(x, z), [ox, oz] = G.outward(x, z), t = { key: 'wiese', name: 'Wiese', lines: [], range: heightRange(h), dmg: 1, armor: 0, heal: 0 };
    const wall = d => Math.max(...[1, 2, 3].map(i => G.land(x - oz * d * i, z + ox * d * i))) > h + T.WALL;
    if (wet(c, r)) { const b = bridgeAt(x, z) >= 0; Object.assign(t, b ? { key: 'furt', name: 'Holzbrücke' } : { key: 'furt', name: G.FORDS.some(f => Math.hypot(f.x - x, f.z - z) < 1.3) ? 'Furt' : 'Bach' }); if (!b) t.note = 'Gegner waten hier nur langsam'; }
    else if (G.ROCKS.some(([a, b]) => Math.abs(a - c) + Math.abs(b - r) === 1)) Object.assign(t, { key: 'deckung', name: 'Deckung am Fels', armor: T.COVER_ARMOR });
    else if (p >= T.CASTLE_COL) Object.assign(t, { key: 'burg', name: 'Im Schutz der Burg', heal: T.CASTLE_HEAL });
    else if (h >= T.HILL) Object.assign(t, { key: 'hoehe', name: G.MOUNDS.some(m => Math.hypot(m.x - x, m.z - z) < 3.4) ? 'Grenzhügel' : 'Anhöhe', armor: T.HILL_ARMOR });
    else if (p < 18 && wall(-1) && wall(1)) Object.assign(t, { key: 'weg', name: 'Hohlweg', armor: T.PASS_ARMOR, dmg: T.PASS_DMG, melee: true });
    else if (wet(c - 1, r) || wet(c + 1, r) || wet(c, r - 1) || wet(c, r + 1)) { Object.assign(t, { key: 'ufer', name: 'Bachufer' }); t.note = 'Gegner im Wasser sind langsamer'; }
    return finish(t);
  });
}
}
