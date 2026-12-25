// Schadensstufen der Burg: Eckturm (WALL[0], der Turm im Bild der Spielkamera), angrenzende Mauer und Torhaus. Aufgerufen von js/world-buildings.js.
// Stufe nach Anteil des Burglebens, siehe G.SCHADEN.stufen: 0 heil · 1 angeschlagen · 2 beschädigt · 3 schwer beschädigt · 4 fast zerstört
//  - Alles entsteht einmal beim Aufbau. Ein Wechsel ändert nur Zeichenbereiche, Sichtbarkeit und Uniforms, baut also nichts neu.
//  - Ausbrüche: weg(k, ...) sagt, was ab Stufe k fehlt. schnitt() sortiert die Dreiecke der fertigen Burgnetze danach, wann sie verschwinden
//    (erst bleibende, dann Stufe 4, 3, 2, 1); die Stufe legt nur noch fest, bis wohin gezeichnet wird. Ganze Steine fallen als Ganzes, große Flächen je Viereck (sobald seine Mitte oder zwei Ecken im Ausbruch liegen).
//  - Neues (Mauerkern, Risse, Schutt, Gebälk) liegt in eigenen Zonen "<zone>-schaden-<art>", Arten siehe ART.
//  - Ruß ist eine Eckeneigenschaft aRuss (vier Werte, je Stufe einer), die der Baustoff mit uRuss verrechnet.
//  - Rauch, Flammen, Glutschein und Staub sind Netze namens "regung-schaden…" und gehören damit nicht ins gespeicherte Landschaftsbild.
//  - Koop: das Mauerstück samt Schäden steht sechsmal um die Mitte (Netze "bau-ring-…"), Rauch und Feuer werden hier selbst verteilt.
{
const PI = Math.PI, TAU = PI * 2, { sin, cos, abs, max, min, hypot, floor, round, sqrt, atan2 } = Math;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const wrap = a => a - TAU * round(a / TAU), hash = (a, b, c) => { const s = sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - floor(s); };

const SCH = G.SCHADEN = {
  namen: ['heil', 'angeschlagen', 'beschädigt', 'schwer beschädigt', 'fast zerstört'],
  stufen: [.9, .7, .45, .2], // ab diesem Anteil des Burglebens und darüber gilt Stufe 0, 1, 2, 3; darunter Stufe 4
  stufe: q => { const i = SCH.stufen.findIndex(s => q >= s - 1e-9); return i < 0 ? 4 : i; },
  fest: null, // zum Prüfen: 0..4 hält die Stufe fest, null folgt dem Burgleben
};

// Zonen: von/bis = Stufen, in denen sie zu sehen sind; schnitt = wird von späteren Stufen weiter abgetragen; kern = Mauerkern
const ART = { kern: { von: 2, bis: 4, schnitt: 1, kern: 1 }, s1: { von: 1, bis: 4, schnitt: 1 }, s2: { von: 2, bis: 4, schnitt: 1 }, s3: { von: 3, bis: 4, schnitt: 1 }, s4: { von: 4, bis: 4 }, o1: { von: 1, bis: 1 }, o2: { von: 2, bis: 2 }, o3: { von: 3, bis: 3 }, o23: { von: 2, bis: 3 } };

G.buildSchaden = T => {
  const { within, box, beam, lathe, sheet, bat, vary, mix, mul, rr, rng, C, OAK, PLANK, STONE, STONE2, TILE, OX, OZ, Y, TOP, GT, KO, WALL, TOWERS, turn6, ground, boulder, zone } = T, noise = G.noise;
  const [tx, tz] = WALL[0], [r, h, roof] = TOWERS[0], basis = KO ? 'ring' : 'burg', M = r / .72, A0 = PI * 1.27; // A0: Richtung der Bruchstelle, zum Feld und zur Kamera
  const CHAR = [.012, .010, .009], KOHLE = () => vary([.022, .018, .015], .4), GLUT = [2.6, .62, .1], KERN = () => vary(mix(STONE2, STONE, rng() * .7), .2);
  const w0 = (a, v, s = 1) => noise(cos(a) * 3.1 * s + 20, v * 3.4 * s + sin(a) * 3.1 * s + 20) - .5;

  // ==================== Was fehlt ab Stufe k? Orte örtlich (ohne OX/OZ) ====================
  // Krater in ebenen Mauern: Mitte z, y, halbe Breite je Stufe [2, 3, 4]; x = Mauerflucht
  const KRATER = [[21.98, KO ? 2.75 : -.35, TOP - 1.05, [0, .2, .3]], [21.6, 4.98, Y + 2.3, [.15, .22, .3]], [21.98, KO ? 6.3 : 8.6, TOP - .8, [.18, .24, .34]]];
  // Kerben: von der Krone her ausgebrochene Mauer. Mitte z, halbe Breite und Tiefe je Stufe [2, 3, 4]. Der Wehrgang dahinter bleibt begehbar, dort gehen Wachen
  const KERBEN = [KO ? [1.45, [.36, .66, .92], [.5, .95, 1.4]] : [1.95, [.42, .78, 1.12], [.55, 1.0, 1.45]], [-.85, [0, .34, .56], [0, .5, .95]], KO ? [9.6, [0, .36, .52], [0, .6, 1.0]] : [7.0, [.3, .55, .95], [.4, .8, 1.3]]];
  const ECKE = [[0, 0], [.52, .5], [.85, .82]]; // Torhausecke zum Turm hin: Weite und Tiefe je Stufe
  const inKerbe = (k, y, z, s = 1) => { if (k < 2) return false; for (const [c, W, D] of KERBEN) { const w = W[k - 2] * s, d = D[k - 2] * (s < 1 ? .8 : 1); if (!w) continue; const q = abs(z - c) / w, u = (TOP - y) / d; if (u < 0 ? q < 1.04 : q ** 1.4 + u + (noise(z * 4.6 + 9, y * 4.6 + 9) - .5) * .5 < 1) return true; } return false; };
  const inEcke = (k, x, y, z, s = 1) => { if (k < 3) return false; const [w, d] = ECKE[k - 2], t = hypot((z - 3.24) / w, (x - 21.5) / (w * 1.5)) / s; return t < 1 && y > GT - d * (1 - t) * 1.25 + (noise(z * 5 + x * 5 + 9, y * 5 + 9) - .5) * .22; };
  const ZINNEN = [[KO ? 1.3 : 1.75, KO ? 1.7 : 2.15, 1, TOP], [-.95, -.55, 1, TOP], [6.85, 7.25, KO ? 9 : 1, TOP], [-1.35, -.4, 2, TOP], [3.2, 3.62, 2, GT], [4.75, 5.1, 2, GT], [-1.35, .1, 3, TOP], [5.35, 5.8, 3, GT], [2.6, 3.3, 4, TOP], [4.6, 5.3, 4, GT], [KO ? 9.2 : 8.7, 10.1, 3, TOP]]; // z von, bis, ab Stufe, Höhe der Mauerkrone
  const LOCH = [null, null, [.40, .125], [.62, .175], [.8, .2]], LA = -.38, LV = .53; // Loch im Turm: halbe Breite (Bogenmaß), halbe Höhe (Anteil h)
  const krone = (k, da, a) => { // Höhe des stehenden Mauerrings als Anteil von h
    const z = (w0(a, 1.7, 2.1) * .13 + w0(a, 6.1, 5) * .09);
    if (k === 2) return abs(da - .5) < .34 ? .965 + z * .3 : 9; if (k === 3) { const q = 1 - smooth(.3, 1.0, abs(da - .12)); return q > .02 ? 1.02 - .4 * q + z : 9; } if (k === 4) return .43 + .49 * smooth(.45, 2.5, abs(da)) + z * 1.2; return 9;
  };
  // art: 0 großes Netz (je Viereck), 1 einzelner Stein oder Brett, 2 Mauerkern; name = Baustoff
  const wegTurm = (k, da, a, v, art, name) => {
    if (v > h + .19) { const t = (v - h - .2) / roof, zack = w0(a, v * 2, 2.2); // Dach
      if (k === 4) return true; if (k === 3) return t < .9 && abs(da + .12) < 1.18 - .35 * t + zack * .7;
      const q = hypot((da + .3) / .62, (t - .4) / .2); if (k === 2) return q < 1 + zack * 1.1; return q < .5 + zack * .9 || hypot((da - .75) / .3, (t - .2) / .1) < .8 + zack; }
    const kr = krone(k, da, a) * h; if (v > (art === 2 ? kr - .03 + w0(a, 3, 4) * .26 : kr)) return true;
    const L = LOCH[k]; if (L) { const q = hypot((da - LA) / L[0], (v / h - LV) / L[1]) + w0(a, v, 2.4) * .75; if (q < (art === 2 ? .86 : 1)) return true; }
    if (k > 2 && art === 1 && name === 'stone' && abs(wrap(a - PI * 1.5)) < .2 && abs(v / h - .66) < .1) return true; // Schießscharte am Rand des Ausbruchs
    if (art === 1 && name === 'stone' && v < h - .1 && v > .1) { const f = (1 - smooth(.7, 1.9, abs(da))) * [0, .07, .12, .17, .22][k] * (.5 + 1.2 * smooth(.35, .7, noise(a * 2.2 + 7, v * 1.6 + 3))); return hash(round(a * 40), round(v * 40), 1) < f; }
    if (art === 1 && k === 1 && name === 'stone' && v > h + .04 && v < h + .19) return abs(da - .5) < .2; return false;
  };
  const wegMauer = (k, x, y, z, art, name, ext) => {
    if (k > 1 && name === 'stone' && abs(y - TOP + .04) < .05 && ext > 2 && abs(x - 22.2) < .1) return true; if (k > 2 && name === 'stone' && art === 0 && abs(y - GT + .03) < .055 && x > 21.4) return true; // durchgehende Deckplatten ersetzt der Mauerkern
    if (art === 2) { if (inEcke(k, x, y, z, .86)) return true; return x < 22.2 && x > 21.95 && y < TOP + .1 && inKerbe(k, y, z, .76); }
    if (name !== 'metal' && !(name === 'wood' && art === 1)) { if (z > 3.1 && z < 4.6 && x < 22.8 && y > GT - 1.1 && inEcke(k, x, y, z)) return true; if ((z < 3.31 || z > 5.69) && x < (y > TOP - .02 && y < TOP + .09 ? 22.13 : 22.07) && x > 21.6 && inKerbe(k, y, z)) return true; }
    if (name === 'stone' && art === 1) { for (const [a, b, s, o] of ZINNEN) if (k >= s && y > o + .1 && z > a && z < b && (o === GT ? x < 21.85 : x < 22.35)) return y > o + .24 || hash(round(z * 9), 3, s) < .6; if (k === 1 && y > TOP + .27 && z > -1.3 && z < -.75) return true; }
    if (art < 2 && (name === 'stone' || name === 'bruch') && x < 22.02) for (const [X, cz, cy, R] of KRATER) { const q = R[k - 2]; if (!q || abs(x - X) > .13 || k < 2) continue; if (hypot((z - cz) / q, (y - cy) / q / .85) + (noise(z * 6 + 9, y * 6 + 9) - .5) * .9 < 1) return true; }
    if (art === 1 && name === 'stone' && ext < .5 && y < TOP - .06 && z > -1.7 && z < 10.6) { const f = [0, .015, .035, .07, .1][k] * smooth(.3, .7, noise(z * 1.3 + 5, y * 1.3 + 5)); return x < 22 && hash(round(z * 40), round(y * 40), 2) < f; }
    if (x < 21.58 && y < Y + 1.45 && y > Y - .1 && z > 3.7 && z < 4.15) { // linker Torflügel: erst einzelne Bohlen, am Ende ganz herausgebrochen
      const holz = name === 'wood' && ext > .7, eisen = name === 'metal' && abs(ext - .4) < .06; if (k === 4) return holz || eisen || name === 'metal' && ext < .1; if (k === 3) return holz && x > 21.12 && x < 21.32; }
    if (k === 4 && name === 'wood' && ext > .7 && x > 21.28 && x < 21.4 && y < Y + 1.45 && z > 4.85 && z < 5.2) return true; // rechts fehlt eine Bohle
    return false;
  };
  const weg = (k, x, y, z, art, name, ext) => { const dx = x - tx, dz = z - tz, d = hypot(dx, dz); if (d < r * 1.62) { const a = atan2(-dz, dx); return wegTurm(k, wrap(a - A0), a, y - Y, art, name); } return wegMauer(k, x, y, z, art, name, ext); };
  const russ = (k, x, y, z) => { // Ruß 0..1
    const dx = x - tx, dz = z - tz, d = hypot(dx, dz), n = noise(x * 3 + z * 2 + 30, y * 1.7 + 30), n2 = noise(x * 9 + 30 + y * 3, z * 9 + 30);
    if (d < r * 1.9) { const a = atan2(-dz, dx), da = wrap(a - A0), v = y - Y; let s = 0; if (d < r * .82 && v < h) s = [0, .95, .9, .8][k - 1];
      const fahne = (a0, v0, w, l, st) => { const u = (v - v0) / l; if (u > -.12 && u < 1) s = max(s, st * (1 - smooth(.35, 1, abs(wrap(da - a0)) / (w * (1 + u * .5)))) * (1 - smooth(.35, 1, u)) * smooth(-.12, .05, u)); }; // Rußfahne über einer Öffnung
      fahne(LA, h * LV - .1, [.3, .5, .75, .95][k - 1], h * [.35, .55, .75, .8][k - 1], [.35, .8, .95, 1][k - 1]); if (k > 1) fahne(.75, h * .62, .25 + .1 * k, h * .35, .25 * k - .1); if (k > 2) fahne(-1.25, h * .3, .4, h * .6, .6);
      if (v > h) s = max(s, [.12, .55, .9, 1][k - 1] * (1 - smooth(.5, [.9, 1.3, 2.3, 4][k - 1], abs(da + .25)))); if (k === 4) s = max(s, .8 * smooth(-.55, .1, v - krone(4, da, a) * h)); if (k === 3 && v < h + .2) s = max(s, .75 * smooth(-.5, .05, v - krone(3, da, a) * h));
      return clamp(s * (.55 + .8 * n + .35 * (n2 - .5)), 0, 1); }
    let s = 0; for (const [X, cz, cy, R] of KRATER) { const q = k > 1 && R[k - 2] || 0; if (q && abs(x - X) < .5 && (X < 21.8) === (z > 3.3 && z < 5.7)) { const u = (y - cy) / (q * 3.6); s = max(s, (1 - smooth(.6, 1.7, abs(z - cz) / q)) * (u < 0 ? 1 - smooth(0, .35, -u) : 1 - smooth(.2, 1, u)) * .85); } }
    if (k > 1 && (z < 3.32 || z > 5.68)) for (const [c, W, D] of KERBEN) { const w = W[k - 2], d = D[k - 2]; if (w) s = max(s, [.6, .85, 1][k - 2] * (1 - smooth(.85, 1.75, abs(z - c) / w)) * (1 - smooth(.8, 1.75, (TOP - y) / d))); }
    if (k > 2 && z > 3.2 && z < 4.9) s = max(s, .9 * (1 - smooth(.6, 1.7, hypot((z - 3.24) / ECKE[k - 2][0], (x - 21.5) / ECKE[k - 2][0] / 2))) * smooth(GT - 1.5, GT - .7, y)); if (k === 1 && x < 22.1) s = max(s, .45 * (1 - smooth(.1, .5, abs(z - (KO ? 1.5 : 1.95)))) * smooth(TOP - 1.1, TOP - .3, y));
    if (k > 1 && x < 22.1) { const g = abs(z - 4.5); s = max(s, [0, .3, .6, .95][k - 1] * (1 - smooth(.35, .95, g)) * smooth(Y + .5, Y + 1.3, y) * (1 - smooth(Y + 1.5, Y + 2.7, y))); } // über dem Torbogen
    return clamp(s * (.5 + .9 * n + .3 * (n2 - .5)), 0, 1);
  };

  // ==================== Neue Teile ====================
  const Z = (art, f) => { zone(basis + '-schaden-' + art, 0); f(); }, pol = (a, d, v) => [tx + cos(a) * d, Y + v, tz - sin(a) * d]; // a wie bei drum: Winkel gegen den Uhrzeigersinn von +x nach −z
  const stein = (x, y, z, s, c = KERN()) => box(bat('stone'), x, y, z, s * rr(.8, 1.35), s * rr(.55, .85), s * rr(.7, 1.05), c, { r: [rr(-.5, .5), rng() * 6, rr(-.5, .5)], rough: s * .16, bev: s * .13 });
  const feuer = [], rauch = [], schein = []; // [x, y, z, Größe, von, bis]
  const ug = (x, z) => ground(x + OX, z + OZ), dx0 = cos(A0), dz0 = -sin(A0);
  // Schutthaufen: buckliger Haufen, Steine stecken halb darin. dx, dz: Mitte; Rx, Rz: Ausdehnung; H: Höhe
  const haufen = (cx, cz, Rx, Rz, H, n, gr, frei = null) => { const hoehe = (x, z) => { const q = hypot((x - cx) / Rx, (z - cz) / Rz); return H * max(0, 1 - q) ** 1.25 * (.72 + .56 * noise(x * 4 + 11, z * 4 + 11)); }, ok = (x, z) => !frei || frei(x, z);
    sheet(bat('bruch'), 22, 9, (u, v, o) => { const a = -u * TAU, q = 1 - v, x = cx + cos(a) * Rx * q, z = cz + sin(a) * Rz * q; o[0] = x; o[2] = z; o[1] = (ok(x, z) ? ug(x, z) : ug(x, z) - .2) - .05 + hoehe(x, z); }, mul(mix(STONE2, C.path, .45), .75), { wrap: true, uv: (u, v) => [cos(u * TAU) * Rx * (1 - v), sin(u * TAU) * Rz * (1 - v)] });
    for (let i = 0; i < n; i++) { const a = rng() * TAU, q = sqrt(rng()) * 1.12, x = cx + cos(a) * Rx * q, z = cz + sin(a) * Rz * q; if (!ok(x, z)) continue; const s = gr * (rng() < .16 ? rr(1.25, 1.7) : rr(.45, 1.05)); stein(x, ug(x, z) + hoehe(x, z) + s * .12, z, s, rng() < .25 ? mul(KERN(), .45) : KERN()); } return hoehe; };
  const KC = KERBEN[0][0], KD = KERBEN[2][0], davor = (x, z) => x < 21.92; // Schutt unter den Kerben
  const imTurm = (x, z) => hypot(x - tx, z - tz) > r * 1.12 && x < 22.0; // Schutt nur außen
  const balken = (p, q, w = .07) => { beam(bat('wood'), p, q, w, w * 1.15, KOHLE(), { rough: .018, bev: .012 }); };
  const glut = (x, y, z, s) => box(bat('glow'), x, y, z, s, s * .5, s * .7, mul(GLUT, rr(.5, 1.1)), { r: [rr(-.4, .4), rng() * 6, rr(-.4, .4)], rough: s * .3 });

  // Risse: gezackte, dunkle Linien, die den Fugen folgen; at(u, v, d) liefert einen Punkt auf der Fläche
  const riss = (at, u, v, l, w, ku, ast = 1) => { const b = bat('stone'), n = max(5, round(l / .055)), p = []; const uu = u, vv = v; for (let i = 0; i <= n; i++) { p.push([u, v]); const quer = rng() < .42; u += (quer ? rr(.035, .1) * (rng() < .5 ? -1 : 1) + (uu - u) * .1 : rr(-.012, .012)) * ku; v -= (quer ? rr(.004, .02) : rr(.05, .085)); if (ast && i === floor(n * .4)) riss(at, u, v, l * .45, w * .65, ku, 0); }
    const F = (q, s, i) => { const t = i / n, ww = w * (1 - t * .85) * (.7 + .6 * hash(i, vv * 9, uu * 9)) / 2, P = at(q[0] + s * ww * ku, q[1] + s * ww * .6, .042); return T.vert(b, P.x, P.y, P.z, P.n[0], P.n[1], P.n[2], q[0] * .7, q[1], CHAR); }; let L = null; for (let i = 0; i < p.length; i++) { const N = [F(p[i], -1, i), F(p[i], 1, i)]; if (L) { T.quad(b, N[0], N[1], L[1], L[0]); } L = N; } };
  const drumAt = (a, v, d) => { const R = r * (1 + .34 * smooth(.95, -.95, v)) + d; return { x: tx + cos(a) * R, y: Y + v, z: tz - sin(a) * R, n: [cos(a), 0, -sin(a)] }; };
  const wandAt = X => (u, v, d) => ({ x: X - d - .1 * smooth(TOP - 1.35, TOP - 2.1, v), y: v, z: u, n: [-1, 0, 0] });

  within(OX, 0, OZ, 0, () => {
    // ----- Mauerkern des Turms: Steinlagen hinter der Außenhaut, dunkle Innenwand, Boden im Inneren -----
    Z('kern', () => {
      const R = r - .135, m = round(TAU * R / .22), lagen = floor((h * .99 - .5) / .15);
      for (let j = 0; j < lagen; j++) for (let i = 0; i < m; i++) { const a = (i + (j % 2) / 2) / m * TAU, v = .5 + (j + .5) * .15, [x, y, z] = pol(a, R + rr(-.012, .012), v); box(bat('stone'), x, y, z, TAU * R / m * rr(1.0, 1.08), .149, .22, KERN(), { r: PI / 2 + a, rough: .022, bev: .016 }); }
      sheet(bat('stone'), 44, 26, (u, v, o) => { const [x, y, z] = pol(u * TAU, r - .035, lerp(.4, h, v)); o[0] = x; o[1] = y; o[2] = z; }, mul(STONE2, .3), { wrap: true, flip: true });
      lathe(bat('bruch'), tx, Y + h * .36, tz, [[r * .8, 0], [r * .5, .05], [r * .2, .1], [.001, .12]], 18, mul(STONE2, .35), { wob: .1 });
      sheet(bat('wood'), 40, 20, (u, v, o) => { const [x, , z] = pol(u * TAU, max(.01, r * 1.32 * (1 - v) * (1 - .22 * sin(PI * v)) - .035), 0); o[0] = x; o[1] = Y + h + .19 + v * roof; o[2] = z; }, mul(OAK, .3), { wrap: true, flip: true }); // Innenseite des Dachs
      // Krater in Mauer und Torhaus: zurückgesetzter Kern
      const mz = (z, y, q = 1) => { for (let i = 0; i < 2; i++) box(bat('stone'), 22.09 + i * .215 + rr(-.012, .006), y, z, .21, .148, .2, mul(KERN(), q), { rough: .03, bev: .02 }); };
      for (const [a, b] of [[tz + r * .82, 3.3], [5.75, KO ? 10.2 : 10]]) for (let z = a + .1; z < b; z += .2) mz(z, TOP - .045); // Lage unter dem Wehrgang
      for (const [c, W, D] of KERBEN) for (let j = 0; j * .15 < D[2]; j++) for (let z = -W[2] * 1.1; z < W[2] * 1.1; z += .2) mz(c + z + (j & 1) * .1, TOP - .195 - j * .15, .85);
      for (let x = 21.62; x < 22.8; x += .2) for (let z = 3.36; z < 5.68; z += .2) box(bat('stone'), x, GT - .035, z, .196, .08, .196, KERN(), { rough: .012, bev: .012 }); for (let y = GT - .16; y > GT - 1.15; y -= .15) for (let x = 21.72; x < 22.6; x += .21) for (let z = 3.44; z < 4.2; z += .21) box(bat('stone'), x + rr(-.01, .01), y, z, .2, .146, .205, KERN(), { rough: .03, bev: .02 });
      for (const [X, cz, cy, Q] of KRATER) { const q = max(...Q) * 1.35; sheet(bat('stone'), 1, 1, (u, v, o) => { o[0] = X + .2; o[1] = cy + (v * 2 - 1) * q; o[2] = cz + (u * 2 - 1) * q; }, CHAR); for (let y = -q; y < q; y += .13) for (let z = -q; z < q; z += .17) { const e = hypot(z, y) / q; if (e > 1.05) continue; box(bat('stone'), X + .16 - .075 * smooth(.35, 1, e) + rr(-.03, .03), cy + y + .065, cz + z + .085 + (round(y / .13) & 1 ? .08 : 0), .13, .126, .168, mul(KERN(), lerp(.55, .95, e)), { rough: .035, bev: .02, r: [rr(-.1, .1), rr(-.15, .15), rr(-.1, .1)] }); } }
    });

    // ----- Stufe 1: Risse, ein paar Steine am Fuß -----
    Z('s1', () => {
      riss(drumAt, A0 - .1, h * .93, h * .56, .055, 1 / r); riss(drumAt, A0 + .66, h * .8, h * .5, .04, 1 / r); riss(wandAt(21.98), -.55, TOP - .12, .95, .045, 1); riss(wandAt(21.6), 4.05, Y + 2.62, .7, .024, 1, 0);
      for (let i = 0; i < 15; i++) { const a = A0 + rr(-.75, .6), d = r * 1.42 + rr(0, .4) * M, [x, , z] = pol(a, d, 0), s = rr(.05, .13); if (imTurm(x, z)) stein(x, ug(x, z) + s * .2, z, s); }
      for (let i = 0; i < 26; i++) { const x = 21.75 - rng() * rng() * 1.1, z = i % 3 ? KC + rr(-.6, .6) : KD + rr(-.5, .5), s = rr(.06, .17); stein(x, ug(x, z) + s * .2, z, s); }
    });
    Z('o1', () => lathe(bat('glow'), tx, Y + h + .2, tz, [[r * 1.02, .05], [r * .8, roof * .2], [r * .4, roof * .5], [.03, roof * .8]], 20, [.007, .006, .005])); // dunkles Inneres hinter den ersten Dachlöchern
    // ----- Stufe 2: Loch, Loch im Dach, erster Schutt -----
    const HX = tx + dx0 * r * 1.55, HZ = tz + dz0 * r * 1.55; // Schutt unter der Bruchstelle
    Z('s2', () => {
      riss(drumAt, A0 - .85, h * .86, h * .62, .038, 1 / r); riss(drumAt, A0 + .3, h * .42, h * .3, .036, 1 / r, 0); riss(wandAt(21.98), 1.35, TOP - .12, 1.1, .034, 1); riss(wandAt(21.98), 7.55, TOP - .12, 1.1, .034, 1); riss(wandAt(21.6), 5.45, Y + 2.6, 1.2, .028, 1);
      haufen(HX, HZ, .62 * M, .5 * M, .2 * M, 34, .15, imTurm); haufen(21.52, KC, .52, .62, .2, 34, .17, davor); haufen(21.6, KD, .36, .5, .15, 20, .15, davor); for (const [z, n] of [[-.35, 5], [3.45, 5], [5.5, 5]]) for (let i = 0; i < n; i++) { const x = (z > 3 && z < 5.7 ? 21.4 : 21.72) - rr(0, .3), q = z + rr(-.35, .35), s = rr(.07, .16); stein(x, ug(x, q) + s * .2, q, s); }
    });
    // Dachstuhl: Kaiserstiel, Zerrbalken und Sparren unter der Dachhaut; in Stufe 3 sind die vorderen Sparren gebrochen
    const auf = Y + h + .2, spitze = auf + roof * .93, sparren = (a, t0, t1) => { const P = t => { const q = roof * t, R = max(.03, r * 1.32 * (1 - t) * (1 - .22 * sin(PI * t))) - .075; return [tx + cos(a) * R, auf + q - .02, tz - sin(a) * R]; }; const n = 4; for (let i = 0; i < n; i++) balken(P(lerp(t0, t1, i / n)), P(lerp(t0, t1, (i + 1) / n)), .052 * sqrt(M)); return P; };
    Z('o23', () => { beam(bat('wood'), [tx, Y + h * .9, tz], [tx, spitze, tz], .085 * M, .085 * M, KOHLE(), { rough: .01 }); for (const a of [.35, .35 + PI / 2]) balken([tx + cos(a) * r * .97, auf - .06, tz + sin(a) * r * .97], [tx - cos(a) * r * .97, auf - .06, tz - sin(a) * r * .97], .08); for (let i = 0; i < 14; i++) { const a = A0 + (i + .5) / 14 * TAU, d = abs(wrap(a - A0 - .12)); if (d > .75) sparren(a, 0, .97); } });
    Z('o2', () => { for (let i = 0; i < 14; i++) { const a = A0 + (i + .5) / 14 * TAU; if (abs(wrap(a - A0 - .12)) <= .75) sparren(a, 0, .97); } });
    Z('o3', () => { for (let i = 0; i < 14; i++) { const a = A0 + (i + .5) / 14 * TAU; if (abs(wrap(a - A0 - .12)) <= .75) { const t = rr(.35, .62), P = sparren(a, t, .97)(t); glut(...P, .05); } } });
    // ----- Stufe 3: Krone eingebrochen, Dach zur Hälfte offen, Schutt und Balken -----
    const schindel = (x, z, y, s = 1) => box(bat('wood'), x, y, z, .085 * s, .02, .15 * s, rng() < .5 ? KOHLE() : vary(mul(TILE, .7), .25), { r: [rr(-.35, .35), rng() * 6, rr(-.35, .35)], bev: .004 });
    Z('s3', () => {
      riss(drumAt, A0 + 1.15, h * .9, h * .7, .042, 1 / r); riss(drumAt, A0 - .35, h * .36, h * .32, .046, 1 / r); riss(wandAt(21.98), .35, TOP - .15, 1.3, .036, 1);
      const H = haufen(HX - .04, HZ + .06, .92 * M, .74 * M, .4 * M, 70, .19, imTurm), auf2 = (x, z) => ug(x, z) + H(x, z); for (let i = 0; i < 46; i++) { const a = A0 + rr(-.9, .75), [x, , z] = pol(a, r * 1.4 + rr(0, .75) * M, 0); if (imTurm(x, z)) schindel(x, z, auf2(x, z) + .03); }
      for (const [a, b, c, d] of [[-.55, .1, .35, .5], [-.1, -.35, -.65, .35], [.25, .3, -.35, .62]]) { const x0 = HX + a * M, z0 = HZ + b * M, x1 = HX + c * M, z1 = HZ + d * M; balken([x0, auf2(x0, z0) + .07, z0], [x1, auf2(x1, z1) + .05, z1], .075); }
      haufen(21.66, -.8, .42, .5, .2, 20, .16, imTurm); const H1 = haufen(21.42, KC, .8, 1.0, .36, 70, .2, davor); haufen(21.5, KD, .6, .8, .27, 42, .18, davor); haufen(21.35, 3.42, .36, .34, .18, 18, .18); balken([20.95, ug(20.95, KC - .5) + H1(20.95, KC - .5) + .06, KC - .5], [21.75, ug(21.75, KC + .35) + H1(21.75, KC + .35) + .16, KC + .35], .08); for (let i = 0; i < 9; i++) { const x = 21.45 - rr(0, .35), z = rng() < .5 ? rr(3.25, 3.85) : rr(5.1, 5.75), s = rr(.08, .17); stein(x, ug(x, z) + s * .2, z, s); }
    });
    Z('s4', () => { for (let y = Y - .3, j = 0; y < TOP - .12; y += .15, j++) for (let i = 0; i < 4; i++) box(bat('stone'), 22.1 + (i & 1) * .2 + (j % 2 ? .03 : 0), y + .07, tz + r * .93 - .06 - (i >> 1) * .17 + rr(-.03, .03), .2, .147, .2, KERN(), { rough: .04, bev: .02 }); }); // Mauerende, das sonst im Turm steckt
    // ----- Stufe 4: Turmstumpf, verkohltes Gebälk, großer Schuttkegel, Torflügel am Boden -----
    Z('s4', () => {
      const boden = Y + h * .4, H = haufen(HX - .12 * M, HZ + .16 * M, 1.25 * M, 1.05 * M, .62 * M, 120, .22, imTurm), auf2 = (x, z) => ug(x, z) + H(x, z);
      lathe(bat('bruch'), tx, boden - .1, tz, [[r * .74, 0], [r * .55, .13], [r * .28, .25], [.001, .3]], 18, mul(STONE2, .4), { wob: .3 }); for (let i = 0; i < 26; i++) { const a = rng() * TAU, d = sqrt(rng()) * r * .6; stein(tx + cos(a) * d, boden + .2 - d * .3, tz + sin(a) * d, rr(.09, .19), mul(KERN(), .5)); }
      const lehn = (a, ua, d1, v1, w) => { const p = pol(ua, r * .35, h * .4 + .05), q = pol(a, d1, v1); balken(p, q, w); return [p, q]; }; // vom Schutt im Inneren über den Mauerrand
      const rand = a => krone(4, wrap(a - A0), a) * h; for (const [a, ua, f, w] of [[A0 + .5, A0 + 2.6, .1, .085], [A0 - .75, A0 + 1.7, .16, .075], [A0 + 1.5, A0 - 1.2, .08, .08], [A0 + 2.7, A0 + .2, .12, .09]]) { const R = rand(a), v1 = R + .1, k = 1.25, p0 = [r * .35 * cos(wrap(ua - a)), h * .4 + .05], q = lerp(p0[0], r, 1); const v2 = v1 + (v1 - p0[1]) / max(.3, q - p0[0]) * (r * k - r) * .7; const [p, e] = lehn(a, ua, r * k, v2, w * sqrt(M)); const t = .55 + f; glut(lerp(p[0], e[0], t), lerp(p[1], e[1], t) + w * .45, lerp(p[2], e[2], t), .055); glut(lerp(p[0], e[0], .3), lerp(p[1], e[1], .3) + w * .45, lerp(p[2], e[2], .3), .07); }
      for (let i = 0; i < 12; i++) { const a = rng() * TAU, d = sqrt(rng()) * r * .5; glut(tx + cos(a) * d, boden + .24 - d * .3, tz + sin(a) * d, rr(.05, .1)); }
      for (let i = 0; i < 80; i++) { const a = A0 + rr(-1, .75), [x, , z] = pol(a, r * 1.4 + rr(0, 1.15) * M, 0); if (imTurm(x, z)) schindel(x, z, auf2(x, z) + .035, rr(.9, 1.3)); }
      for (const [a, b, c, d] of [[-.95, -.1, .15, .55], [-.35, .75, -.05, -.25], [.45, .75, -.55, .3], [-.8, .55, -.35, .1]]) { const x0 = HX + a * M, z0 = HZ + b * M, x1 = HX + c * M, z1 = HZ + d * M; balken([x0, auf2(x0, z0) + .06, z0], [x1, auf2(x1, z1) + .09, z1], .09); glut(lerp(x0, x1, .6), lerp(auf2(x0, z0), auf2(x1, z1), .6) + .13, lerp(z0, z1, .6), .05); }
      // Brocken aus einem Stück: mehrere Steinlagen noch im Verband
      for (const [a, d, ry, kip] of [[-.42, 1.02, .5, .5], [.28, 1.0, 2.1, -.42]]) { const [x, , z] = pol(A0 + a, r + d * M * .72, 0); if (imTurm(x, z)) within(x, auf2(x, z) + .06, z, [kip, ry, .25], () => { for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) if (j * 3 + i !== 8) box(bat('stone'), (i - 1 + (j % 2) * .4) * .2, j * .145, 0, .195, .14, .22, KERN(), { rough: .02, bev: .018 }); }); }
      haufen(21.55, -.7, .65, .75, .34, 40, .2, imTurm); const H2 = haufen(21.3, KC, 1.15, 1.35, .56, 130, .23, davor); haufen(21.42, KD, .85, 1.05, .4, 70, .21, davor); haufen(21.25, 3.32, .5, .42, .3, 30, .2);
      for (const [a, b, c, d] of [[-.65, -.75, .3, .1], [.1, .8, -.5, -.05]]) balken([21.3 + a, ug(21.3 + a, KC + b) + H2(21.3 + a, KC + b) + .06, KC + b], [21.3 + c, ug(21.3 + c, KC + d) + H2(21.3 + c, KC + d) + .1, KC + d], .085);
      // herausgebrochener Torflügel, liegt vor dem linken Pfosten
      const gx = 20.62, gz = 3.85, gy = ug(gx, gz) + .06, nx = (ug(gx + .3, gz) - ug(gx - .3, gz)) / .6, nz = (ug(gx, gz + .4) - ug(gx, gz - .4)) / .8; within(gx, gy, gz, [Math.atan(nz) + .03, .35, Math.atan(nx)], () => { for (let i = 0; i < 5; i++) { if (i === 3) continue; const l = 1.3 - (i === 1 ? .3 : i * .05); box(bat('wood'), (i - 2) * .09, 0, l / 2 - .65, .083, .05, l, rng() < .4 ? KOHLE() : vary(mul(PLANK, .6), .2), { r: [0, rr(-.05, .05), 0], bev: .008 }); } for (const z of [-.42, .05]) box(bat('metal'), 0, .03, z, .42, .02, .045, mul(C.ironDark, .7), { bev: .005 }); });
      for (let i = 0; i < 14; i++) { const x = 21.4 - rr(0, .5), z = rng() < .6 ? rr(3.0, 4.0) : rr(5.1, 5.9), s = rr(.09, .2); stein(x, ug(x, z) + s * .2, z, s); }
    });

    // ----- Rauch, Feuer, Glutschein: x, y, z, Größe, von, bis -----
    const [lx, ly, lz] = pol(A0 + LA, r * .86, h * (LV - .02)), dach = pol(A0 - .1, r * .55, h + .1), innen = pol(A0, r * .1, h * .4 + .2), rand = pol(A0 + LA * .9, r * .5, h * .42), S = M;
    rauch.push([lx, ly + .1, lz, .5 * S, 2, 4, .55], [...pol(A0 - .25, r * .7, h + .2 + roof * .4), .55 * S, 2, 2, .45], [...dach, .95 * S, 3, 3, .8], [...innen, 1.25 * S, 4, 4, 1], [HX, ug(HX, HZ) + .3, HZ, .55 * S, 4, 4, .5], [20.7, Y + .3, 3.85, .6, 4, 4, .7], [21.9, TOP - .35, KC, .42, 2, 2, .5], [21.75, TOP - .7, KC + .1, .8, 3, 3, .85], [21.6, TOP - .8, KC, 1.15, 4, 4, 1], [21.85, TOP - .4, KD, .6, 3, 3, .55], [21.7, TOP - .7, KD, .9, 4, 4, .8], [21.9, GT - .4, 3.5, .75, 4, 4, .8]);
    feuer.push([21.42, ug(21.42, KC - .05) + .3, KC - .05, .6, 3, 3], [21.7, ug(21.7, KC + .3) + .3, KC + .3, .42, 3, 3], [21.35, ug(21.35, KC - .1) + .48, KC - .1, .9, 4, 4], [21.62, ug(21.62, KC + .45) + .45, KC + .45, .65, 4, 4], [21.5, ug(21.5, KD) + .33, KD, .65, 4, 4], [21.88, GT - .52, 3.52, .6, 4, 4]);
    feuer.push([...pol(A0 + LA, r * .7, h * .42), .62 * S, 3, 3], [...pol(A0 - .1, r * .45, h * .93), .8 * S, 3, 3], [...pol(A0 + .7, r * .55, h * .93), .55 * S, 3, 3], [...pol(A0 - .9, r * .8, h + .22), .5 * S, 3, 3]);
    feuer.push([...pol(A0 + .2, r * .12, h * .4 + .16), 1.25 * S, 4, 4], [...pol(A0 - 1.1, r * .42, h * .4 + .1), .9 * S, 4, 4], [...pol(A0 + 1.6, r * .4, h * .4 + .1), .85 * S, 4, 4], [...pol(A0 + LA, r * .62, h * .4 + .02), .7 * S, 4, 4], [HX - .3 * M, ug(HX - .3 * M, HZ + .3 * M) + .22 * M, HZ + .3 * M, .55 * S, 4, 4], [HX + .15 * M, ug(HX, HZ) + .42 * M, HZ, .45 * S, 4, 4], [20.65, ug(20.65, 3.75) + .08, 3.75, .5, 4, 4]);
    for (const f of feuer) schein.push([f[0], f[1] + f[3] * .2, f[2], f[3] * 1.9, f[4], f[5]]);
  });

  // ==================== Fertige Netze: sortieren und berußen ====================
  const zaehler = [], sichtbar = [], art = b => { if (b.zone === basis) return { von: 0, schnitt: 1 }; const m = b.zone.startsWith(basis + '-schaden-') && ART[b.zone.slice(basis.length + 9)]; return m || null; };
  const RT = r * 1.95, nahe = (x, z) => hypot(x - tx, z - tz) < RT || x > 20.4 && x < 22.45 && z > -2 && z < 10.9;
  const schnitt = (b, g) => {
    const A = art(b); if (!A) return; const p = b.p, n = b.n, id = g.index.array, N = id.length / 3;
    if (b.name !== 'glow' && b.name !== 'metal' && b.name !== 'leaf') { const ru = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const x = p[i * 3] - OX, y = p[i * 3 + 1], z = p[i * 3 + 2] - OZ; if (nahe(x, z)) for (let k = max(1, A.von); k < 5; k++) ru[i * 4 + k - 1] = russ(k, x, y, z) * 255; } g.setAttribute('aRuss', new THREE.BufferAttribute(ru, 4, true)); }
    if (!A.schnitt) return;
    // zusammenhängende Teile finden (Vereinigung über gemeinsame Ecken), nur im Bereich der Schäden
    const up = new Int32Array(n).fill(-1), find = i => { while (up[i] >= 0) { if (up[up[i]] >= 0) up[i] = up[up[i]]; i = up[i]; } return i; }, drin = new Uint8Array(N); let any = 0;
    for (let t = 0; t < N; t++) { const a = id[t * 3], x = p[a * 3] - OX, z = p[a * 3 + 2] - OZ; if (!nahe(x, z)) continue; drin[t] = 1; any++; const u = find(a); for (const c of [id[t * 3 + 1], id[t * 3 + 2]]) { const v = find(c); if (v !== find(u)) up[v] = find(u); } } if (!any) return;
    const nr = new Int32Array(n).fill(-1), B = []; for (let t = 0; t < N; t++) if (drin[t]) for (let q = 0; q < 3; q++) { const i = id[t * 3 + q], o = find(i); let k = nr[o]; if (k < 0) { k = nr[o] = B.length; B.push([1e9, 1e9, 1e9, -1e9, -1e9, -1e9, 0]); } const c = B[k]; for (let e = 0; e < 3; e++) { const w = p[i * 3 + e]; if (w < c[e]) c[e] = w; if (w > c[e + 3]) c[e + 3] = w; } }
    const erst = (x, y, z, a, e) => { for (let k = A.von + !A.kern; k < 5; k++) if (weg(k, x - OX, y, z - OZ, a, b.name, e)) return k; return 5; };
    for (const c of B) { const e = [c[3] - c[0], c[4] - c[1], c[5] - c[2]].sort((a, b) => b - a); c[6] = e[1] > .45 || b.name === 'stone' && e[0] > .4 && e[2] < .1 /* Lage der glatten Mauerfläche */ || e[0] > .4 && (b.fine || A.von && !A.kern && b.name === 'stone') ? 0 : erst((c[0] + c[3]) / 2, b.name === 'stone' && c[4] - c[1] > .25 ? c[4] - .05 : (c[1] + c[4]) / 2, (c[2] + c[5]) / 2, A.kern ? 2 : 1, e[0]); }
    const G5 = new Uint8Array(N).fill(5); for (let t = 0; t < N; t++) if (drin[t]) { const c = B[nr[find(id[t * 3])]]; if (c[6]) { G5[t] = c[6]; continue; } const j = t * 3, paar = t + 1 < N && id[j + 3] === id[j] && id[j + 4] === id[j + 2], l = paar ? [id[j], id[j + 1], id[j + 2], id[j + 5]] : [id[j], id[j + 1], id[j + 2]]; let x = 0, y = 0, z = 0; for (const i of l) { x += p[i * 3]; y += p[i * 3 + 1]; z += p[i * 3 + 2]; } const e = l.map(i => erst(p[i * 3], p[i * 3 + 1], p[i * 3 + 2], A.kern ? 2 : 0, 0)).sort(); G5[t] = min(e[1], erst(x / l.length, y / l.length, z / l.length, A.kern ? 2 : 0, 0)); if (paar) G5[++t] = G5[t - 1]; }
    ordnen(g, G5);
  };
  const ordnen = (g, G5) => { const id = g.index.array, N = G5.length, neu = new id.constructor(id.length), von = [0, 0, 0, 0, 0]; let j = 0; for (let k = 5; k > 0; k--) { for (let t = 0; t < N; t++) if (G5[t] === k) { neu[j++] = id[t * 3]; neu[j++] = id[t * 3 + 1]; neu[j++] = id[t * 3 + 2]; } von[k - 1] = j; } g.index.array = neu; g.index.needsUpdate = true; zaehler.push([g, von]); }; // von[k] = so viele Ecken sind in Stufe k zu zeichnen
  // Banner fransen von unten her aus, die Fahne auf dem Bergfried vom Ende her
  const stoff = (g, flags) => { const id = g.index.array, G5 = new Uint8Array(id.length / 3).fill(5); let t = 0; flags.forEach((f, i) => { for (let j = 0; j < f.nv; j++) for (let q = 0; q < f.nu; q++, t += 2) { if (f.at[1] < Y + 1.2) continue; const u = (q + .5) / f.nu, v = (j + .5) / f.nv, l = f.fly ? u : v, s = f.fly ? v : u; for (let k = 1; k < 5; k++) { const L = [1.02, .84, .64, .42][k - 1] + (noise(s * 9 + i * 7 + 3, 5) - .5) * .42 + (noise(s * 26 + i * 5 + 3, 9) - .5) * .2; if (l > L || k > 1 && l > .12 && hypot((s - .35 - .3 * hash(i, 1, 1)) * f.w, (l - .3 - .2 * hash(i, 2, 1)) * f.h) < (k - 1) * .02 + noise(s * 14 + i, l * 14) * .035) { G5[t] = G5[t + 1] = k; break; } } } }); ordnen(g, G5); };

  // ==================== Baustoff: Ruß ====================
  const uRuss = { value: new THREE.Vector4() };
  const material = m => { const vorher = m.onBeforeCompile, key = m.customProgramCacheKey(); m.defaultAttributeValues = { aRuss: [0, 0, 0, 0] }; // Häuser und Hof haben kein aRuss
    m.onBeforeCompile = (s, ...a) => { vorher.call(m, s, ...a); s.uniforms.uRuss = uRuss; s.vertexShader = 'attribute vec4 aRuss; uniform vec4 uRuss; varying float vRuss;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRuss = dot(aRuss, uRuss);'); s.fragmentShader = 'varying float vRuss;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.33))) * vec3(.13, .115, .1), clamp(vRuss, 0., 1.) * .93);'); };
    m.customProgramCacheKey = () => key + 'russ'; return m; };

  // ==================== Rauch, Feuer, Staub ====================
  const uT = { value: 0 }, uS = { value: 0 }, uB = { value: 9 }, regung = [];
  const GL = 'float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1., 1.)), f.x), f.y); }\n';
  const wolken = (name, liste, vs, fs, blend, ord) => { // liste: [x, y, z, Größe, von, bis, Phase, Wert]
    const alle = []; for (const e of liste) for (let k = 0; k < (KO ? 6 : 1); k++) { let x = e[0] + OX, z = e[2] + OZ; if (KO) [x, z] = turn6(x, z, k); alle.push([x, e[1], z, ...e.slice(3)]); }
    alle.sort((a, b) => a[8] - b[8]); // sparsame Stufen zeichnen nur den Anfang der Liste
    const quad = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute('position', quad.attributes.position); const a = new Float32Array(alle.length * 4), b = new Float32Array(alle.length * 4); alle.forEach((e, i) => { a.set(e.slice(0, 4), i * 4); b.set(e.slice(4, 8), i * 4); }); g.setAttribute('aF', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aG', new THREE.InstancedBufferAttribute(b, 4)); g.instanceCount = alle.length;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: blend, uniforms: { uT, uS, uB }, vertexShader: 'attribute vec4 aF, aG; uniform float uT, uS, uB; varying vec2 vQ; varying float vS, vL, vA; void main() { vQ = position.xy; vS = aG.z * 40.; vL = 0.; vA = aG.w; if (uS < aG.x - .5 || uS > aG.y + .5) { gl_Position = vec4(2., 2., 2., 1.); return; } ' + vs + ' }', fragmentShader: GL + 'uniform float uT, uB; varying vec2 vQ; varying float vS, vL, vA; void main() { ' + fs + ' }' }));
    m.name = 'regung-schaden-' + name; m.frustumCulled = false; m.renderOrder = ord; m.visible = false; m.userData.n = alle.length; regung.push(m); return m;
  };
  const RP = 15, puffs = []; rauch.forEach((e, j) => { for (let i = 0; i < RP; i++) puffs.push([e[0], e[1], e[2], e[3], e[4], e[5], i / RP + hash(j, 1, 2), e[6], i % 3 === 0 ? 0 : i % 3 === 1 ? 2 : 1]); });
  wolken('rauch', puffs, `float q = fract(uT * .085 + aG.z); vL = q; vec3 p = aF.xyz + vec3(q * q * 1.9 + sin(q * 6. + vS) * .12, q * 2.9 * sqrt(aF.w), -q * .55 + cos(q * 5. + vS) * .1) ; vec4 v = viewMatrix * vec4(p, 1.); float s = aF.w * (.7 + q * 2.6), w = vS + q * 1.4; v.xy += mat2(cos(w), sin(w), -sin(w), cos(w)) * position.xy * s; v.z += .15; gl_Position = projectionMatrix * v;`,
    `float d = length(vQ) * 2.; if (d > 1.) discard; float n = n2(vQ * 3.4 + vS) * .6 + n2(vQ * 7.5 + vS * 1.7) * .4; float a = smoothstep(1., .12, d + (n - .5) * .85) * smoothstep(0., .07, vL) * pow(1. - vL, 1.3) * (.35 + .65 * vA) * .8; vec3 c = mix(vec3(.012, .011, .01), vec3(.12, .115, .11), smoothstep(.05, .9, vL)) * (.65 + .7 * n + .25 * vQ.y); gl_FragColor = vec4(c, a);`, THREE.NormalBlending, 3);
  wolken('schein', schein.map((e, i) => [...e, hash(i, 3, 3), 1, i % 2]), `vec4 v = viewMatrix * vec4(aF.xyz, 1.); v.xy += position.xy * aF.w * 1.5; v.z += aF.w * .22; gl_Position = projectionMatrix * v;`,
    `float d = length(vQ) * 2.; if (d > 1.) discard; float k = 1. - d; gl_FragColor = vec4(vec3(1.3, .46, .1) * k * k * .13 * (.88 + .12 * sin(uT * 9. + vS) * sin(uT * 5.3 + vS * 2.)), 1.);`, THREE.AdditiveBlending, 4);
  const zungen = []; feuer.forEach((e, j) => { for (let i = 0; i < 3; i++) { const a = i * 2.1 + j, d = i ? e[3] * .17 : 0; zungen.push([e[0] + cos(a) * d, e[1] - i * .02, e[2] + sin(a) * d, e[3] * (i ? .72 : 1), e[4], e[5], hash(j, i, 5), 1, i]); } });
  wolken('feuer', zungen, `vec3 r = normalize(cross(vec3(0., 1., 0.), cameraPosition - aF.xyz)); vec3 p = aF.xyz + r * position.x * aF.w * .62 + vec3(0., (position.y + .44) * aF.w * .86, 0.); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);`,
    `float y = vQ.y + .5, t = uT * 1.5 + vS; float w = (n2(vec2(vQ.x * 4., y * 3.2 - t * 1.6)) - .5) * .8 + (n2(vec2(vQ.x * 9., y * 7. - t * 3.)) - .5) * .42; float x = abs(vQ.x + w * y * .75) * 2.; float body = (1. - y) * (.55 + .8 * smoothstep(0., .25, y)) + .05; float a = smoothstep(body, body * .2, x + (n2(vec2(vQ.x * 13. + vS, y * 9. - t * 4.)) - .5) * .35) * smoothstep(1., .5, y + w * .6) * smoothstep(0., .1, y);
    vec3 c = mix(vec3(.42, .05, .006), vec3(.95, .3, .045), smoothstep(.15, .8, a)); c = mix(c, vec3(1.25, .7, .2), smoothstep(.75, 1., a) * smoothstep(.45, .1, y)); gl_FragColor = vec4(c, a * .85);`, THREE.AdditiveBlending, 5);
  const staub = []; for (let i = 0; i < 30; i++) { const a = A0 + (hash(i, 1, 1) - .5) * 2.4, [x, y, z] = pol(a, r * 1.1, h * (.05 + .95 * hash(i, 2, 1))); staub.push([x, y, z, (.5 + .7 * hash(i, 3, 1)) * M, 0, 9, hash(i, 4, 1), 1, i % 3]); } for (let i = 0; i < 10; i++) staub.push([21.6, Y + 2.6 * hash(i, 6, 1), 3 + 3 * hash(i, 5, 1), .7, 0, 9, hash(i, 4, 2), .8, i % 3]);
  const wolke = wolken('staub', staub, `if (uB > 2.6) { gl_Position = vec4(2., 2., 2., 1.); return; } float q = clamp(uB / 2.6, 0., 1.), e = 1. - pow(1. - q, 3.); vL = q; vec3 o = vec3(sin(vS), .2, cos(vS * 1.3)); vec4 v = viewMatrix * vec4(aF.xyz + o * e * .5 * aF.w + vec3(q * q * .6, -e * .35 + q * .2, 0.), 1.); v.xy += position.xy * aF.w * (.4 + 1.5 * e); v.z += .25; gl_Position = projectionMatrix * v;`,
    `float d = length(vQ) * 2.; if (d > 1.) discard; float n = n2(vQ * 3. + vS) * .65 + n2(vQ * 8. + vS) * .35; float a = smoothstep(1., .1, d + (n - .5) * .8) * smoothstep(0., .06, vL) * (1. - vL) * (1. - vL) * .75 * vA; gl_FragColor = vec4(vec3(.34, .3, .25) * (.6 + .6 * n), a);`, THREE.NormalBlending, 6);

  // ==================== Zustand ====================
  let stufe = 0, spiel, sparsam = 1, seit = -9, jetzt = 0, warm = 2; // warm: im ersten Bild (hinter dem Ladebild) wird alles einmal gezeichnet, damit Netze und Shader schon auf der Karte liegen
  const netze = []; // [Netz, von, bis]
  const zeige = () => { for (const [g, v] of zaehler) g.setDrawRange(0, v[stufe]); for (const [m, a, b] of netze) m.visible = stufe >= a && stufe <= b; uRuss.value.set(+(stufe === 1), +(stufe === 2), +(stufe === 3), +(stufe === 4)); uS.value = stufe; for (const m of regung) if (m !== wolke) { m.visible = stufe > 1; m.geometry.instanceCount = floor(m.userData.n * sparsam); } };
  return {
    schnitt, stoff, material,
    // Nach dem Aufstellen aller Netze (auch der gedrehten Kopien im Koop)
    fertig(group) { for (const m of group.children) { const q = m.name.match(/^bau-.*-schaden-(\w+?)-/); if (q) netze.push([m, ART[q[1]].von, ART[q[1]].bis]); } for (const m of regung) group.add(m); zeige(); },
    // Je Bild von view.js mit dem Spielstand gerufen (null = Titelbild). true, wenn das Landschaftsbild neu gezeichnet werden muss
    folge(S) { if (warm && warm--) { if (warm) { for (const [m] of netze) m.visible = true; for (const m of regung) m.visible = true; return false; } zeige(); return true; }
      const neu = SCH.fest !== null ? SCH.fest : S && S.castleMax > 0 ? SCH.stufe(S.castle / S.castleMax) : 0, wechsel = S !== spiel; spiel = S; if (neu === stufe) return false; if (neu > stufe && !wechsel) seit = jetzt; stufe = neu; zeige(); return true; },
    get stufe() { return stufe; },
    update(t) { jetzt = performance.now() / 1000; uT.value = t % 6283.185; uB.value = jetzt - seit; wolke.visible = warm > 0 || uB.value < 2.6 && t > 0; },
    setQuality(k) { sparsam = { mittel: .67, niedrig: .34 }[k] || 1; zeige(); },
  };
};
}
