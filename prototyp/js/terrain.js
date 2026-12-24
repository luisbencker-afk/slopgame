// Gelände: einzige Quelle für Höhen, Bach, Felsen, Steilhänge, Bebaubarkeit und Geländeboni. Ohne Grafik, läuft auch in Node.
// G.height(x,z)   Standhöhe für Figuren (auf der Brücke: Bohlen). Schnell: vorberechnetes Raster.
// G.land(x,z)     nackter Boden ohne Brücke · G.waterY(z) Wasserspiegel
// G.blocked(c,r)  für Gegner unpassierbar (Fels oder Steilwand) · G.isSteep · G.isRock · G.canBuild · G.inWater
// G.terrain(c,r)  → { key, name, lines, range, dmg, armor, heal, melee? }, key: hoehe | deckung | burg | weg | ufer | furt | wiese
// G.canPlace(c,r) / G.terrainAt(c,r) Stellfläche eines Trupps: 2×2 Felder mit (c,r) als Ecke oben links
// G.GATE {x,z} Burgtor · G.BRIDGE {x,z,len,wide} · G.FORD {x,z} · G.ROUTES zwei Wege vom Wald zum Tor als Punktlisten
{
const Math = G.MATH; // gleiche Ergebnisse auf jedem Rechner, siehe math.js
G.mulberry = s => { const f = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.get = () => s | 0; f.set = v => { s = v; }; return f; }; // Zufall mit Samen, auch für js/terrain-koop.js und js/sim.js
const C = G.CFG, T = { FLAT: .3, RANGE_PER_M: .15, HILL: .7, HILL_ARMOR: 1, COVER_ARMOR: 3, CASTLE_COL: 19, CASTLE_HEAL: .015, WALL: .7, PASS_ARMOR: 2, PASS_DMG: 1.1, ...C.TERRAIN };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hash = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
G.noise = noise; // 0..1, auch für Farbflecken der Darstellung

// ---------- Bach, Übergänge, Wege ----------
G.streamX = z => 5 + Math.sin(z * .5 + .4) * .7 + Math.sin(z * 1.15 + 1) * .25;
G.GATE = { x: C.CASTLE_X, z: C.H / 2 };
G.FORD = { x: G.streamX(5.6), z: 5.6 };
G.BRIDGE = { x: G.streamX(10.5), z: 10.5, len: 2.7, wide: 1.1 };
G.ROUTES = [
  [[-12, 3.5], [-5, 4.6], [0, 5.4], [G.FORD.x, G.FORD.z], [8, 5.9], [11, 6.3], [14, 6.2], [17.5, 5.9], [21, 6.4], [G.GATE.x + .6, G.GATE.z]],
  [[-12, 11], [-5, 9.6], [0, 9.9], [3.4, 10.4], [G.BRIDGE.x, G.BRIDGE.z], [6.8, 10.8], [9.5, 11.7], [13, 11.9], [16.5, 11.2], [19.4, 9], [21.3, 7.2], [G.GATE.x + .6, G.GATE.z]],
];
const far = (x, z) => smooth(-4, -40, z) * 8; // der Wald hinten steigt an, der Bach kommt von dort
G.waterY = z => -.2 + far(0, z);
G.inWater = (x, z) => Math.abs(x - G.streamX(z)) < .72 && !onBridge(x, z);
const onBridge = (x, z) => Math.abs(z - G.BRIDGE.z) < G.BRIDGE.wide / 2 && Math.abs(x - G.BRIDGE.x) < G.BRIDGE.len / 2;

// ---------- Höhen ----------
// Kammlinie: Punkte [x, z, Höhe, flacher Rücken, Auslauf nach hinten, Auslauf nach vorn]. Kurzer Auslauf = Steilhang.
const RIDGE = [[7.6, 1.2, .5, .3, 2.6, 2], [9.3, 2.1, 1.7, .5, 3, 1.5], [10.8, 2.2, 2.3, 1.25, 3.4, 1.05], [13, 2.3, 2.3, 1.25, 3.4, 1.05], [14.4, 2.4, 1.3, .6, 3, 2.3], [16.2, 1.7, 1.95, .7, 3, 1.9], [18.2, .9, 1.7, .8, 3, 2.6], [20.5, -.5, 1.5, .8, 3, 3]];
const SOUTH = [[8.3, 9.2, .5, .3, 1.6, 1.8], [10, 8.9, 1.25, .55, 1.5, 1.9], [11.8, 8.8, 1.5, .6, 1.35, 1.9], [13.4, 8.9, 1.05, .9, 1.4, 1.5], [15.6, 8.8, .95, 1.15, 1.5, 1.3], [17.4, 8.6, .9, .8, 1.8, 2]];
function ridge(x, z, P) {
  let best = 0;
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1), m = k => a[k] + (b[k] - a[k]) * t;
    const px = x - a[0] - dx * t, pz = z - a[1] - dz * t, d = Math.hypot(px, pz), run = m(pz < 0 ? 4 : 5);
    best = Math.max(best, m(2) * (1 - smooth(m(3), m(3) + run, d)));
  }
  return best;
}
const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * .25; };
function raw(x, z) {
  // verbogene Koordinaten geben den Hängen ausgefranste, unregelmäßige Ränder
  const wx = x + (noise(x * .5 + 3, z * .5) - .5) * 1.5 + (noise(x * 1.3, z * 1.3 + 9) - .5) * .55, wz = z + (noise(x * .5, z * .5 + 17) - .5) * 1.4 + (noise(x * 1.3 + 31, z * 1.3) - .5) * .55;
  let h = Math.max(ridge(wx, wz, RIDGE), ridge(wx, wz, SOUTH));
  const rise = smooth(16.2, 23.4, wx + (noise(z * .4, 5) - .5) * 2) * 1.75; h = smax(h, rise, .7);
  h += (noise(x * .33 + 8, z * .33) - .5) * .34 + (noise(x * .9, z * .9 + 4) - .5) * .2 + (noise(x * 2.6 + 1, z * 2.6) - .5) * .09; // Wellen, Buckel, Krume
  h += smooth(2.5, -9, wx) * 1.3 + smooth(-14, -40, x) * 4; // Waldrand
  h += smooth(15, 26, z) * -.5;
  const plate = smooth(23, 24, x) * smooth(33.5, 31.5, x) * smooth(-.8, .6, z) * smooth(14.4, 12.8, z); h += (1.8 - h) * plate; // Burgplateau
  // Aue: am Bach ist das Land flach, dann das Bett
  const s = Math.abs(x - G.streamX(z)), au = Math.exp(-(Math.pow(s / 2.1, 2))); h += ((noise(x * .8, z * .8) - .5) * .12 - h) * au;
  h -= .5 * Math.exp(-(Math.pow(s / .68, 4)));
  const fd = Math.exp(-(Math.pow((z - G.FORD.z) / .75, 2)) - Math.pow(s / .9, 4)); h += .2 * fd; // Furt: Kiesbank
  return h + far(x, z);
}
// Zwei Raster: fein für Feld und Nähe, grob für die Ferne. Entstehen beim ersten Zugriff.
const table = (x0, z0, x1, z1, st) => {
  const nx = Math.round((x1 - x0) / st) + 1, nz = Math.round((z1 - z0) / st) + 1, d = new Float32Array(nx * nz), k = 1 / st;
  for (let j = 0, n = 0; j < nz; j++) for (let i = 0; i < nx; i++) d[n++] = raw(x0 + i * st, z0 + j * st);
  return (x, z) => { const u = clamp((x - x0) * k, 0, nx - 1.001), v = clamp((z - z0) * k, 0, nz - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, n = j * nx + i; return (d[n] * (1 - f) + d[n + 1] * f) * (1 - g) + (d[n + nx] * (1 - f) + d[n + nx + 1] * f) * g; };
};
const F = [-4, -4, C.W + 6, C.H + 4]; let near = null, wide = null;
G.land = (x, z) => {
  if (x > F[0] && x < F[2] && z > F[1] && z < F[3]) return (near || (near = table(...F, .125)))(x, z);
  return (wide || (wide = table(-50, -50, 80, 45, .5)))(x, z);
};
G.height = (x, z) => {
  const h = G.land(x, z), b = G.BRIDGE, dz = Math.abs(z - b.z), dx = Math.abs(x - b.x); if (dz > b.wide / 2 || dx > b.len / 2) return h;
  return Math.max(h, .16 + .1 * (1 - Math.pow(dx / (b.len / 2), 2)));
};

// ---------- Felder ----------
G.ROCKS = [[8, 4], [14, 4], [17, 4], [8, 7], [13, 10], [19, 3]];
const memo = f => { const m = {}; return (c, r) => { const k = c * 128 + r; return k in m ? m[k] : (m[k] = f(c, r)); }; };
const inside = (c, r) => c >= 0 && r >= 0 && c < C.W && r < C.H;
G.isRock = memo((c, r) => G.ROCKS.some(k => k[0] === c && k[1] === r));
G.slope = (x, z) => Math.hypot(G.land(x + .3, z) - G.land(x - .3, z), G.land(x, z + .3) - G.land(x, z - .3)) / .6;
G.isSteep = memo((c, r) => { if (!inside(c, r)) return false; let s = 0; for (const a of [.25, .5, .75]) for (const b of [.25, .5, .75]) s += G.slope(c + a, r + b); return s / 9 > 1.12; });
G.blocked = (c, r) => G.isRock(c, r) || G.isSteep(c, r);
const wet = memo((c, r) => { let n = 0; for (const a of [.2, .5, .8]) for (const b of [.2, .5, .8]) if (Math.abs(c + a - G.streamX(r + b)) < .72) n++; return n >= 4; }); // Feld liegt überwiegend im Bach
G.canBuild = (c, r) => c >= C.BUILD_MIN && c <= C.BUILD_MAX && r >= 0 && r < C.H && !G.blocked(c, r) && !wet(c, r);

// ---------- Boni: Logik und Anzeige lesen beide von hier ----------
const heightRange = h => 1 + Math.round(T.RANGE_PER_M * 100 * Math.max(0, h - T.FLAT)) / 100;
const finish = t => {
  const who = t.melee ? 'Nahkämpfer: ' : '';
  if (t.range > 1) t.lines.push(`+${Math.round(t.range * 100 - 100)} % Reichweite`);
  if (t.dmg > 1) t.lines.push(`${who}+${Math.round(t.dmg * 100 - 100)} % Schaden`);
  if (t.armor) t.lines.push(`${who}+${t.armor} Rüstung`);
  if (t.heal) t.lines.push(`Heilt im Kampf ${String(t.heal * 100).replace('.', ',')} % Leben je Sekunde`);
  if (t.note) t.lines.push(t.note);
  return t;
};
G.terrain = memo((c, r) => {
  const at = z => G.land(c + .5, z + .5), h = at(r), t = { key: 'wiese', name: 'Wiese', lines: [], range: heightRange(h), dmg: 1, armor: 0, heal: 0 };
  const wall = d => Math.max(...[1, 2, 3].map(i => r + d * i).filter(z => z >= 0 && z < C.H).map(at), -9) > h + T.WALL; // steigt der Hang auf dieser Seite an?
  if (wet(c, r)) { const b = Math.abs(r + .5 - G.BRIDGE.z) < .6; Object.assign(t, b ? { key: 'furt', name: 'Holzbrücke' } : { key: 'furt', name: Math.abs(r + .5 - G.FORD.z) < 1 ? 'Furt' : 'Bach' }); if (!b) t.note = 'Gegner waten hier nur langsam'; }
  else if (G.ROCKS.some(([a, b]) => Math.abs(a - c) + Math.abs(b - r) === 1)) Object.assign(t, { key: 'deckung', name: 'Deckung am Fels', armor: T.COVER_ARMOR });
  else if (c >= T.CASTLE_COL) Object.assign(t, { key: 'burg', name: 'Im Schutz der Burg', heal: T.CASTLE_HEAL });
  else if (h >= T.HILL) Object.assign(t, { key: 'hoehe', name: 'Anhöhe', armor: T.HILL_ARMOR });
  else if (c < 18 && wall(-1) && wall(1)) Object.assign(t, { key: 'weg', name: 'Hohlweg', armor: T.PASS_ARMOR, dmg: T.PASS_DMG, melee: true });
  else if (wet(c - 1, r) || wet(c + 1, r)) { Object.assign(t, { key: 'ufer', name: 'Bachufer' }); t.note = 'Gegner im Wasser sind langsamer'; }
  return finish(t);
});
G.TERRA = { ridge, smooth, clamp, noise, smax, finish, heightRange, T, RIDGE, SOUTH, ROUTES: G.ROUTES, ROCKS: G.ROCKS }; // Bausteine für terrain-koop.js
// ---------- Stellfläche eines Trupps (2×2) ----------
G.canPlace = (c, r) => G.canBuild(c, r) && G.canBuild(c + 1, r) && G.canBuild(c, r + 1) && G.canBuild(c + 1, r + 1);
const RANK = ['weg', 'hoehe', 'deckung', 'burg', 'ufer', 'furt', 'wiese'];
// Reichweite nach mittlerer Höhe; sonst zählt die Geländeart, die mindestens zwei der vier Felder haben (Fels: ein Feld genügt)
G.terrainAt = memo((c, r) => {
  const F4 = [[c, r], [c + 1, r], [c, r + 1], [c + 1, r + 1]].map(([a, b]) => G.terrain(a, b)), n = k => F4.filter(t => t.key === k).length;
  const key = RANK.find(k => n(k) >= 2 && k !== 'wiese') || (n('deckung') ? 'deckung' : 'wiese'), main = F4.find(t => t.key === key) || F4[0];
  return finish({ ...main, lines: [], range: heightRange(G.land(c + 1, r + 1) * .5 + (G.land(c + .5, r + .5) + G.land(c + 1.5, r + .5) + G.land(c + .5, r + 1.5) + G.land(c + 1.5, r + 1.5)) * .125) });
});
}
