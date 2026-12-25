// Schadensstufen der Burg: Eckturm (WALL[0], der Turm im Bild der Spielkamera), angrenzende Mauer und Torhaus. Aufgerufen von js/world-buildings.js.
// Stufe nach Anteil des Burglebens, siehe G.SCHADEN.stufen: 0 heil · 1 angeschlagen · 2 beschädigt · 3 schwer beschädigt · 4 fast zerstört
//  - Alles entsteht einmal beim Aufbau. Ein Wechsel ändert nur Zeichenbereiche, Sichtbarkeit und Uniforms, baut also nichts neu.
//  - Ausbrüche: feld(k, …) sagt in Metern, wie weit ein Punkt ab Stufe k im Ausbruch liegt. schnitt() sortiert die Dreiecke der fertigen Burgnetze danach, wann sie ganz verschwinden
//    (erst bleibende, dann Stufe 4, 3, 2, 1); die Stufe legt nur noch fest, bis wohin gezeichnet wird. Angebrochene Steine schneidet der Baustoff je Bildpunkt mit rauer Kante ab (aBruch).
//  - Neues (Füllmauerwerk, Risse, Schutt, Gebälk, eingesacktes Dach) liegt in eigenen Zonen "<zone>-schaden-<art>", Arten siehe ART.
//  - Ruß (aRuss) und Feuerschein (aLicht) sind Eckeneigenschaften mit vier Werten, je Stufe einer; uRuss wählt die Stufe aus.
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
  uTuch: { value: 9 }, // ab welcher Länge die Fahnen auf den Masten (js/life.js) abgerissen sind
  posten: z => z, // wo Wachen auf der Mauer stehen dürfen, siehe unten
};

// Zonen: von/bis = Stufen, in denen sie zu sehen sind; schnitt = wird von späteren Stufen weiter abgetragen; kern = Füllmauerwerk hinter der Außenschale
const ART = { kern: { von: 1, bis: 4, schnitt: 1, kern: 1 }, s1: { von: 1, bis: 4, schnitt: 1 }, s2: { von: 2, bis: 4, schnitt: 1 }, s3: { von: 3, bis: 4, schnitt: 1 }, s4: { von: 4, bis: 4 }, o1: { von: 1, bis: 1 }, o2: { von: 2, bis: 2 }, o3: { von: 3, bis: 3 }, o4: { von: 4, bis: 4 }, o23: { von: 2, bis: 3 } };

G.buildSchaden = T => {
  const { within, box, beam, lathe, sheet, bat, centre, vary, mix, mul, rr, rng, C, OAK, PLANK, STONE, STONE2, TILE, OX, OZ, Y, TOP, GT, KO, WALL, TOWERS, turn6, ground, vert, quad, zone } = T, noise = G.noise;
  const [tx, tz] = WALL[0], [r, h, roof] = TOWERS[0], basis = KO ? 'ring' : 'burg', M = r / .72, A0 = PI * 1.27; // A0: Richtung der Bruchstelle, zum Feld und zur Kamera
  const CHAR = [.012, .010, .009], KOHLE = () => vary([.024, .02, .017], .45), GLUT = [2.2, .42, .05], MOERTEL = mix(C.path, C.plaster, .35);
  const KERN = () => vary(rng() < .22 ? mix(MOERTEL, STONE, .4) : mix(STONE2, STONE, rng()), .28);
  const w0 = (a, v, s = 1) => noise(cos(a) * 3.1 * s + 20, v * 3.4 * s + sin(a) * 3.1 * s + 20) - .5;

  // ==================== Was fehlt ab Stufe k? Orte örtlich (ohne OX/OZ) ====================
  // feld(k, …) liefert in Metern, wie weit ein Punkt im Ausbruch liegt (> 0 fehlt). Der Baustoff schneidet daran je Bildpunkt mit rauer Kante, siehe material().
  // Krater in ebenen Mauern: Mauerflucht x, Mitte z, y, Halbmesser je Stufe 1 bis 4
  const KRATER = [[21.98, KO ? 2.75 : -.35, TOP - 1.05, [0, 0, .2, .3]], [21.6, 4.98, Y + 2.3, [.2, .23, .27, .33]], [21.98, KO ? 6.3 : 8.6, TOP - .8, [.12, .18, .24, .34]], [21.6, 3.72, Y + 1.95, [0, .13, .17, .2]]];
  // Kerben: von der Krone her ausgebrochene Mauer. Mitte z, halbe Breite und Tiefe je Stufe. Der Wehrgang dahinter bleibt stehen
  const KERBEN = [KO ? [1.45, [.42, .52, .76, 1.0], [.46, .66, 1.04, 1.45]] : [1.95, [.48, .62, .9, 1.2], [.52, .75, 1.12, 1.5]], [-.85, [0, 0, .34, .56], [0, 0, .5, .95]], KO ? [9.6, [.22, .3, .4, .55], [.24, .4, .65, 1.05]] : [7.0, [.42, .5, .68, 1.0], [.42, .6, .92, 1.35]]];
  const ECKE = [[.32, .26], [.42, .36], [.6, .55], [.92, .88]]; // Torhausecke zum Turm hin: Weite und Tiefe je Stufe
  const ZINNEN = [[KO ? 1.3 : 1.75, KO ? 1.7 : 2.15, 1, TOP], [-.95, -.55, 1, TOP], [6.85, 7.25, KO ? 9 : 1, TOP], [4.75, 5.1, 1, GT], [-1.35, -.4, 2, TOP], [3.2, 3.62, 2, GT], [-1.35, .1, 3, TOP], [5.35, 5.8, 3, GT], [2.6, 3.3, 4, TOP], [4.6, 5.3, 4, GT], [KO ? 9.2 : 8.7, 10.1, 3, TOP]]; // z von, bis, ab Stufe, Höhe der Mauerkrone
  const LOCH = [null, null, [.42, .125], [.56, .17], [.8, .2]], LA = -.38, LV = .53; // Loch im Turm: halbe Breite (Bogenmaß), halbe Höhe (Anteil h)
  const krone = (k, da, a) => { // Höhe des stehenden Mauerrings als Anteil von h
    const z = w0(a, 1.7, 2.1) * .15 + w0(a, 6.1, 5) * .11;
    if (k === 2) return abs(da - .5) < .36 ? .955 + z * .35 : 9; if (k === 3) { const q = 1 - smooth(.06, 1.12, abs(da - .06)); return q > .03 ? 1.03 - .47 * q + z * .8 : 9; } if (k === 4) return .43 + .47 * smooth(.35, 2.5, abs(da)) + z * 1.35; return 9;
  };
  const feldTurm = (k, da, a, v) => {
    if (v > h + .19) { if (k > 2) return 1; const t = (v - h - .2) / roof, zack = w0(a, v * 2, 2.2), q = hypot((da + .3) / .62, (t - .4) / .2); return k === 2 ? (1 + zack * 1.1 - q) * .5 : max(.5 + zack * .9 - q, .8 + zack - hypot((da - .75) / .3, (t - .2) / .1)) * .35; } // Dach; ab Stufe 3 steht dort das eingesackte
    let f = v - krone(k, da, a) * h; const L = LOCH[k]; if (L) f = max(f, (1 - hypot((da - LA) / L[0], (v / h - LV) / L[1]) - w0(a, v, 2.4) * .8) * min(L[0] * r, L[1] * h) * 1.1); return f;
  };
  const feldMauer = (k, x, y, z) => { let f = -1;
    if ((z < 3.31 || z > 5.69) && x > 21.6 && x < (y > TOP - .02 && y < TOP + .09 ? 22.13 : 22.07)) for (const [c, W, D] of KERBEN) { const w = W[k - 1], d = D[k - 1]; if (!w || abs(z - c) > w * 1.35 + .1 || TOP - y > d * 1.5 + .1) continue; const n = noise(z * 4.6 + 9, y * 4.6 + 9) - .5, q = abs(z - c - n * .12) / w, u = (TOP - y) / d; f = max(f, u < 0 ? (1.04 - q) * w : (1 - q ** 1.35 - u - n * .55) * min(w, d) * .9); }
    if (z > 3.1 && z < 4.6 && x < 22.8 && y > GT - 1.2) { const [w, d] = ECKE[k - 1], t = hypot((z - 3.24) / w, (x - 21.5) / (w * 1.5)); f = max(f, min((1 - t) * w, y - (GT - d * (1 - t) * 1.25 + (noise(z * 5 + x * 5 + 9, y * 5 + 9) - .5) * .24))); }
    if (x < 22.02) for (const [X, cz, cy, R] of KRATER) { const q = R[k - 1]; if (q && abs(x - X) < .15 && abs(z - cz) < q * 1.8 && abs(y - cy) < q * 1.8) f = max(f, (1 - hypot((z - cz) / q, (y - cy) / q / .85) - (noise(z * 6 + 9, y * 6 + 9) - .5) * .9) * q); }
    return f; };
  const R2 = (r * 1.62) ** 2, amTurm = (x, z) => (x - tx) * (x - tx) + (z - tz) * (z - tz) < R2;
  const feld1 = (k, x, y, z) => { if (amTurm(x, z)) { const a = atan2(tz - z, x - tx); return feldTurm(k, wrap(a - A0), a, y - Y); } return feldMauer(k, x, y, z); };
  const feld = (k, x, y, z) => { let f = -1; for (; k > 0; k--) f = max(f, feld1(k, x, y, z)); return f; }; // was einmal fehlt, fehlt auch später
  // Einzelne Steine, Zinnen und Bohlen, die als Ganzes fehlen. art: 0 großes Netz (je Viereck), 1 einzelnes Teil
  const einzel = (k, x, y, z, art, name, ext) => {
    if (amTurm(x, z)) { const a = atan2(tz - z, x - tx), da = wrap(a - A0), v = y - Y; if (!art || name !== 'stone') return false;
      if (k > 2 && abs(wrap(a - PI * 1.5)) < .2 && abs(v / h - .66) < .1) return true; // Schießscharte am Rand des Ausbruchs
      if (v < h - .1 && v > .1) return hash(round(a * 40), round(v * 40), 1) < (1 - smooth(.7, 1.9, abs(da))) * [0, .08, .12, .16, .2][k] * (.5 + 1.2 * smooth(.35, .7, noise(a * 2.2 + 7, v * 1.6 + 3)));
      return k === 1 && v > h + .04 && v < h + .19 && abs(da - .5) < .2; }
    if (name === 'stone' && abs(y - TOP + .04) < .05 && ext > 2 && abs(x - 22.2) < .1) return true; if (name === 'stone' && art === 0 && abs(y - GT + .03) < .055 && x > 21.4) return true; // durchgehende Deckplatten ersetzt das Füllmauerwerk
    if (name === 'stone' && art === 1) { for (const [a, b, s, o] of ZINNEN) if (k >= s && y > o + .1 && z > a && z < b && (o === GT ? x < 21.85 : x < 22.35)) return y > o + .24 || hash(round(z * 9), 3, s) < .6; if (k === 1 && y > TOP + .27 && z > -1.3 && z < -.75) return true;
      if (ext < .5 && y < (x < 21.8 ? GT : TOP) - .06 && z > -1.7 && z < 10.6 && x < 22) return hash(round(z * 40), round(y * 40), 2) < [0, .05, .06, .08, .11][k] * smooth(.35, .7, noise(z * 1.3 + 5, y * 1.3 + 5)); }
    if (x < 21.58 && y < Y + 1.45 && y > Y - .1 && z > 3.7 && z < 4.15) { // linker Torflügel: erst einzelne Bohlen, am Ende ganz herausgebrochen
      const holz = name === 'wood' && ext > .7, eisen = name === 'metal' && abs(ext - .4) < .06; if (k === 4) return holz || eisen || name === 'metal' && ext < .1; if (k === 3) return holz && x > 21.12 && x < 21.32; }
    return k === 4 && name === 'wood' && ext > .7 && x > 21.28 && x < 21.4 && y < Y + 1.45 && z > 4.85 && z < 5.2; // rechts fehlt eine Bohle
  };
  // Ruß 0..1: Fahnen, die von Öffnungen und Feuerstellen nach oben ziehen; die Streifen macht der Baustoff
  const fahne = (q, u, w, st) => u < -.1 || u > 1 ? 0 : st * (1 - smooth(.25, 1, abs(q) / (w * (.75 + .55 * u)))) * (1 - smooth(.4, 1, u)) * smooth(-.1, .05, u);
  const MF = [[KERBEN[0][0], Y + .35, .5, 2.2, [0, 0, .85, 1]], [KERBEN[2][0], Y + .35, .42, 2.0, [0, 0, .35, 1]], [KERBEN[0][0] + .15, TOP - .75, .3, .9, [.55, .6, .5, .5]], [KERBEN[2][0] - .1, TOP - .7, .25, .8, [.5, .5, .5, .4]], [4.98, Y + 2.3, .2, .75, [.7, .8, .8, .8]], [3.72, Y + 1.95, .16, .7, [0, .6, .7, .8]], [4.45, Y + 1.15, .62, 1.7, [0, 0, .5, 1]], [KRATER[2][1], TOP - .8, .2, .7, [.6, .7, .7, .7]], [3.5, GT - .8, .4, .9, [0, 0, .7, .8]]]; // z, y, Breite, Länge, Stärke je Stufe
  const russ = (k, x, y, z, innen) => { const dx = x - tx, dz = z - tz, d = hypot(dx, dz), n = noise(x * 3 + z * 2 + 30, y * 1.7 + 30); let s = 0;
    if (d < r * 1.9) { const a = atan2(-dz, dx), da = wrap(a - A0), v = y - Y; if (d < r * .84 && v < h) return clamp([0, .5, .42, .5][k - 1] * (.4 + .9 * smooth(h * .35, h, v)) + (n - .5) * .7, 0, .85); // Innenwand
      s = fahne(wrap(da - LA), (v - h * LV - .05) / (h * [.3, .5, .6, .4][k - 1]), [.3, .45, .6, .8][k - 1], [.35, .8, .85, .8][k - 1]); s = max(s, fahne(wrap(da - .75), (v - h * .62) / (h * .35), .3, [0, .4, .7, .8][k - 1]), fahne(wrap(da + 1.25), (v - h * .3) / (h * .5), .3, [0, 0, .7, .8][k - 1]));
      if (v > h) s = max(s, [.15, .7, 1, 1][k - 1] * (1 - smooth(.35, [.9, 1.1, 2.3, 4][k - 1], abs(da + .25)))); if (k > 2) s = max(s, .5 * smooth(-.35, .1, feld(k, x, y, z))); return clamp(s * (.6 + .8 * n), 0, 1); }
    if (x < 22.35) for (const [cz, cy, w, l, S] of MF) if (S[k - 1]) s = max(s, fahne(z - cz, (y - cy) / l, w, S[k - 1])); if (k > 2) s = max(s, .42 * smooth(-.3, .1, feld(k, x, y, z)));
    return clamp(s * (.6 + .8 * n), 0, 1); };

  // ==================== Neue Teile ====================
  const Z = (art, f) => { zone(basis + '-schaden-' + art, 0); f(); }, pol = (a, d, v) => [tx + cos(a) * d, Y + v, tz - sin(a) * d]; // a wie bei drum: Winkel gegen den Uhrzeigersinn von +x nach −z
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], norm = a => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  // Gebrochene Steine: ein Quader, von zufälligen Ebenen beschnitten. Einmal als Vorrat gebaut, dann gedreht und gestreckt gesetzt
  const form = (n, lo, hi) => { let P = []; for (let a = 0; a < 3; a++) for (const s of [-1, 1]) { const N = [0, 0, 0], e = [(a + 1) % 3, (a + 2) % 3], p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => { const q = [0, 0, 0]; q[a] = s * .5; q[e[0]] = u * .5 * s; q[e[1]] = v * .5; return q; }); N[a] = s; P.push({ N, p, alt: 1 }); }
    for (let i = 0; i < n; i++) { const N = norm([rng() - .5, rng() - .5, rng() - .5]), D = (abs(N[0]) + abs(N[1]) + abs(N[2])) * .5 * rr(lo, hi), neu = [], rand = []; for (const F of P) { const o = []; F.p.forEach((a, j) => { const b = F.p[(j + 1) % F.p.length], da = a[0] * N[0] + a[1] * N[1] + a[2] * N[2] - D, db = b[0] * N[0] + b[1] * N[1] + b[2] * N[2] - D; if (da <= 0) o.push(a); if (da * db < 0) { const t = da / (da - db), q = [0, 1, 2].map(c => lerp(a[c], b[c], t)); o.push(q); rand.push(q); } }); if (o.length > 2) neu.push({ ...F, p: o }); }
      if (rand.length > 2) { const m = [0, 1, 2].map(c => rand.reduce((s, q) => s + q[c], 0) / rand.length), u = norm(cross(N, abs(N[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), v = cross(N, u), w = q => { const d = sub(q, m); return atan2(d[0] * v[0] + d[1] * v[1] + d[2] * v[2], d[0] * u[0] + d[1] * u[1] + d[2] * u[2]); }; rand.sort((a, b) => w(a) - w(b)); neu.push({ N, p: rand.filter((q, j) => { const b = rand[(j + 1) % rand.length]; return hypot(...sub(q, b)) > .02; }), alt: 0 }); }
      P = neu; } return P.filter(F => F.p.length > 2); };
  const QUADER = Array.from({ length: 14 }, () => form(3, .62, .86)), BRUCH = Array.from({ length: 24 }, () => form(7, .42, .74)), SPLITT = Array.from({ length: 10 }, () => form(3, .1, .5));
  const brocken = (x, y, z, S, c, { satz = BRUCH, stoff = 'fels', rot = [rng() * 6, rng() * 6, rng() * 6], f = stoff === 'fels' ? .84 : 1 } = {}) => { const b = bat(stoff), [ou, ov] = centre(stoff); within(x, y, z, rot, () => { for (const F of satz[floor(rng() * satz.length)]) { const N = norm([F.N[0] / S[0], F.N[1] / S[1], F.N[2] / S[2]]), a = abs(N[0]) > abs(N[1]) ? abs(N[0]) > abs(N[2]) ? 0 : 2 : abs(N[1]) > abs(N[2]) ? 1 : 2, u = (a + 1) % 3, v = (a + 2) % 3, hell = f * (F.alt ? .92 : rr(1, 1.22)), id = F.p.map(q => vert(b, q[0] * S[0], q[1] * S[1], q[2] * S[2], N[0], N[1], N[2], q[u] * S[u] + ou, q[v] * S[v] + ov, c, hell)); for (let i = 2; i < id.length; i++) T.tri(b, id[0], id[i - 1], id[i]); } }); };
  const feuer = [], rauch = [], schein = [], licht = [], flecken = []; // feuer: [x, y, z, Größe, von, bis] · licht: [x, y, z, Stärke, von, bis] · flecken: [x, z, Rx, Rz, von, bis, Farbe, Deckung]
  const ug = (x, z) => ground(x + OX, z + OZ), dx0 = cos(A0), dz0 = -sin(A0);
  const SCHUTT = q => { const u = rng(); return u < .2 ? vary(mix(MOERTEL, STONE, .45), .2) : u < .34 + q * .1 ? mul(KERN(), rr(.22, .5)) : u < .55 ? vary(mix(STONE2, C.path, .55), .25) : vary(mix(STONE2, STONE, rng()), .28); };
  const stein = (x, y, z, s, c = SCHUTT(0)) => rng() < .4 && s < .2 ? brocken(x, y, z, [s * rr(1, 1.45), s * rr(.6, .85), s * rr(.75, 1.05)], c, { satz: QUADER, stoff: 'stone', rot: [rr(-.6, .6), rng() * 6, rr(-.6, .6)] }) : brocken(x, y, z, [s * rr(.9, 1.5), s * rr(.65, 1), s * rr(.75, 1.15)], c);
  const ziegel = (x, y, z, s = 1) => brocken(x, y, z, [.09 * s * rr(.5, 1.1), .018, .13 * s * rr(.4, 1.05)], rng() < .28 ? KOHLE() : vary(mul(TILE, 1.5), .35), { satz: QUADER, stoff: 'wood', rot: [rr(-.45, .45), rng() * 6, rr(-.45, .45)] });
  // Schutthaufen: buckliger, flach auslaufender Kegel aus Mörtelstaub, darin große Brocken bis Splitt, halb eingesunken. dx, dz: Mitte; Rx, Rz: Ausdehnung; H: Höhe; n: Zahl der Steine; gr: Größe; zi: Dachziegelscherben
  const haufen = (cx, cz, Rx, Rz, H, n, gr, { frei = null, von = 1, bis = 4, zi = 0, russig = 0 } = {}) => { n = max(n, round(Rx * Rz * 100)); const sd = cx * 3 + cz, um = a => .74 + .5 * noise(cos(a) * 1.6 + 20 + sd, sin(a) * 1.6 + 20), Q = (x, z) => { const u = (x - cx) / Rx, v = (z - cz) / Rz; return hypot(u, v) / um(atan2(v, u)); }, hoehe = (x, z) => { const q = Q(x, z); return H * max(0, 1 - q) ** 1.55 * (.62 + .76 * noise(x * 3.4 + 11, z * 3.4 + 11)) * 1.25; }, ok = (x, z) => !frei || frei(x, z);
    const ton = (x, z) => .5 + 1.0 * noise(x * 2.6 + 40, z * 2.6 + 40) - .35 * smooth(.45, .75, noise(x * 7 + 50, z * 7 + 50)), ort = (u, v) => { const a = -u * TAU, q = (1 - v) * um(a) * 1.08; return [cx + cos(a) * Rx * q, cz + sin(a) * Rz * q]; };
    sheet(bat('plaster'), 34, 13, (u, v, o) => { const [x, z] = ort(u, v); o[0] = x; o[2] = z; o[1] = ok(x, z) ? ug(x, z) + hoehe(x, z) - .055 * smooth(.35, 0, v) + (v > .15 ? (noise(x * 9 + 60, z * 9 + 60) - .5) * .1 * smooth(.1, .4, v) : 0) : ug(x, z) - .25; }, mul(mix(MOERTEL, STONE2, .6), russig ? .34 : .5), { wrap: true, uv: (u, v) => { const [x, z] = ort(u, v); return [x, z]; }, col: (u, v) => ton(...ort(u, v)) });
    const setz = (lim, f, m) => { for (let i = 0; i < m; i++) { const a = rng() * TAU, q = sqrt(rng()) * lim * um(a), x = cx + cos(a) * Rx * q, z = cz + sin(a) * Rz * q; if (ok(x, z)) f(x, z, q, ug(x, z) + hoehe(x, z)); } };
    setz(1.08, (x, z, q, y) => { const u = rng(), s = gr * (.3 + .5 * u + .75 * u ** 6); stein(x, y - s * rr(.02, .24), z, s, SCHUTT(russig)); }, n * 2);
    setz(1.3, (x, z, q, y) => { const s = rr(.025, .08); brocken(x, y + s * .15, z, [s * 1.3, s * .8, s], SCHUTT(russig), { satz: SPLITT }); }, n * 6); setz(1.25, (x, z, q, y) => ziegel(x, y + .015, z, rr(.7, 1.2)), zi);
    flecken.push([cx, cz, Rx * 1.75, Rz * 1.75, von, bis, mix(MOERTEL, STONE2, .35), .85, frei]); if (russig) flecken.push([cx, cz, Rx * 1.35, Rz * 1.35, von, bis, [.02, .017, .014], .7, frei]); return hoehe; };
  const KC = KERBEN[0][0], KD = KERBEN[2][0], davor = { frei: (x, z) => x < 21.92 }; // Schutt unter den Kerben
  const aussen = { frei: (x, z) => hypot(x - tx, z - tz) > r * 1.12 && x < 22.0 }, imTurm = aussen.frei; // Schutt nur außen
  const balken = (p, q, w = .07, c = KOHLE()) => { beam(bat('wood'), p, q, w, w * 1.15, c, { rough: w * .3, bev: w * .16 }); };
  const glut = (x, y, z, s) => brocken(x, y, z, [s, s * .5, s * .7], mul(GLUT, rr(.25, 1)), { satz: SPLITT, stoff: 'glow' });
  // Verkohltes, abgebrochenes Holz mit Glutnestern und Flammen: die Flammen sitzen auf dem Balken. s = Flammengröße (0 = nur Glut), n = Zahl
  const brandholz = (p, q, w, s, n, von, bis) => { balken(p, q, w); const P = (t, d = 0) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t) + w * .5 + d, lerp(p[2], q[2], t)]; for (let i = 0; i < n * 2 + 2; i++) { const t = rr(.12, .88), [x, y, z] = P(t); glut(x + rr(-.4, .4) * w, y + .004, z + rr(-.4, .4) * w, w * rr(.25, .6)); } for (let i = 0; i < n && s; i++) { const t = (i + rr(.2, .8)) / n * .8 + .1; feuer.push([...P(t, -.02), s * (.35 + .75 * rng() ** 1.6), von, bis]); } if (s) licht.push([...P(.5, .15), s * 1.1, von, bis]); };
  // Feuerstelle im Schutt: gekreuzte Balkenstücke, Asche, Glut und Flammen verschiedener Größe
  const brandstelle = (x, y, z, R, s, n, von, bis) => { for (let i = 0; i < 3; i++) { const a = i * 1.15 + x * 3, l = R * rr(.75, 1.15); brandholz([x - cos(a) * l, y - .03 + i * .03, z - sin(a) * l], [x + cos(a) * l, y + .07 + i * .045, z + sin(a) * l], .05 + .03 * R, 0, 2, von, bis); }
    for (let i = 0; i < n; i++) { const a = i * 2.4 + z, d = R * .75 * sqrt(i / n); feuer.push([x + cos(a) * d, y + .03 + .05 * (1 - d / R), z + sin(a) * d, s * (i ? .28 + .5 * rng() : 1) * (1 - .3 * d / R), von, bis]); } licht.push([x, y + s * .35, z, s * 1.5, von, bis]); };

  // Risse: gezackte, dunkle Linien, die den Fugen folgen; at(u, v, d) liefert einen Punkt auf der Fläche
  const riss = (at, u, v, l, w, ku, ast = 1) => { const b = bat('stone'), n = max(5, round(l / .05)), p = []; const uu = u, vv = v; let sinn = rng() < .5 ? -1 : 1; for (let i = 0; i <= n; i++) { p.push([u, v]); const quer = rng() < .4; if (rng() < .3) sinn = -sinn; u += (quer ? rr(.03, .09) * sinn : rr(-.014, .014)) * ku; v -= (quer ? rr(.004, .025) : rr(.04, .08)); if (ast && i === floor(n * .35)) riss(at, u, v, l * .5, w * .6, ku, 0); }
    const F = (q, s, i) => { const t = i / n, ww = w * (1 - t * .9) * (.6 + .8 * hash(i, vv * 9, uu * 9)) / 2, P = at(q[0] + s * ww * ku, q[1] + s * ww * .6, .036); return vert(b, P.x, P.y, P.z, P.n[0], P.n[1], P.n[2], q[0] * .7, q[1], CHAR); }; let L = null; for (let i = 0; i < p.length; i++) { const N = [F(p[i], -1, i), F(p[i], 1, i)]; if (L) { quad(b, N[0], N[1], L[1], L[0]); } L = N; } };
  const drumAt = (a, v, d) => { const R = r * (1 + .34 * smooth(.95, -.95, v)) + d; return { x: tx + cos(a) * R, y: Y + v, z: tz - sin(a) * R, n: [cos(a), 0, -sin(a)] }; };
  const wandAt = X => (u, v, d) => ({ x: X - d - .1 * smooth(TOP - 1.35, TOP - 2.1, v), y: v, z: u, n: [-1, 0, 0] });
  // Saum: Bruchsteine und Mörtelbrocken entlang der Bruchkante der Stufe k. F(u, v) = Feld, ort(u, v) = Lage; dazu Risse, die an der Kante beginnen
  const saum = (k, F, u0, u1, du, v0, v1, dv, ort, gr, at, ku, risse) => { const P = []; for (let u = u0; u <= u1; u += du) for (let v = v0; v < v1; v += dv) { const f = F(u, v); if (f * F(u, v + dv) < 0 || f * F(u + du, v) < 0) P.push([u, v]); }
    for (const [u, v] of P) { if (rng() < .25) continue; const s = gr * (.5 + rng() ** 2), [x, y, z] = ort(u + rr(-.5, .5) * du, v + rr(-.03, .02)); brocken(x, y, z, [s * 1.25, s * .85, s], KERN()); }
    for (let i = 0; i < risse && P.length; i++) { const [u, v] = P[floor(rng() * P.length)]; let y = v; while (F(u, y) > -.03 && y > v - 1.2) y -= .04; riss(at, u, y + .03, rr(.35, .8), rr(.028, .046), ku); } };

  within(OX, 0, OZ, 0, () => {
    // ----- Füllmauerwerk: Bruchstein in Mörtel zwischen Außenschale und Innenschale -----
    Z('kern', () => {
      for (const [R, st, sv, gr] of [[r - .185, .15, .14, .2], [r - .28, .19, .17, .19]]) { const m = round(TAU * R / st); for (let v = h * .3, j = 0; v < h * 1.01; v += sv, j++) for (let i = 0; i < m; i++) { const a = (i + (j & 1) / 2 + rr(-.2, .2)) / m * TAU, [x, y, z] = pol(a, R + rr(-.03, .02), v + rr(-.03, .03)), s = gr * rr(.8, 1.2); brocken(x, y, z, [s * 1.15, s * .85, s], KERN()); } }
      const wand = (R, c, flip) => sheet(bat('stone'), 64, 34, (u, v, o) => { const [x, y, z] = pol(u * TAU, R, lerp(h * .28, h * 1.0, v)); o[0] = x; o[1] = y; o[2] = z; }, c, { wrap: true, flip, uv: (u, v) => [u * 4.2 * M, v * h * .72] }); wand(r - .37, mul(STONE2, .85), true); wand(r - .1, mul(MOERTEL, .5), false); // Innenschale; Mörtel hinter der Außenschale
      lathe(bat('bruch'), tx, Y + h * .36, tz, [[r * .8, 0], [r * .5, .05], [r * .2, .1], [.001, .12]], 18, mul(MOERTEL, .4), { wob: .1 });
      sheet(bat('wood'), 40, 20, (u, v, o) => { const [x, , z] = pol(u * TAU, max(.01, r * 1.32 * (1 - v) * (1 - .22 * sin(PI * v)) - .035), 0); o[0] = x; o[1] = Y + h + .19 + v * roof; o[2] = z; }, mul(OAK, .3), { wrap: true, flip: true }); // Innenseite des Dachs
      const lage = (x, y, z, sx, sz) => box(bat('stone'), x, y, z, sx, .148, sz, KERN(), { rough: .035, bev: .02 }), voll = (x, y, z, s) => brocken(x + rr(-.03, .03), y + rr(-.02, .02), z + rr(-.03, .03), [s * rr(1.1, 1.4), s * rr(.8, 1.1), s * rr(1, 1.4)], KERN());
      for (const [a, b] of [[tz + r * .82, 3.3], [5.75, KO ? 10.2 : 10]]) for (let z = a + .1; z < b; z += .2) for (let i = 0; i < 2; i++) lage(22.1 + i * .205, TOP - .045, z, .2, .197); // Lage unter dem Wehrgang
      for (const [c, W, D] of KERBEN) { const w = W[3] * 1.15; box(bat('bruch'), 22.27, TOP - .13 - D[3] / 2, c, .1, D[3] + .1, w * 2, mul(MOERTEL, .55), { bev: .01 }); for (let y = TOP - .12, j = 0; y > TOP - D[3] - .12; y -= .125, j++) for (let z = -w; z < w; z += .15) { voll(22.13, y, c + z + (j & 1) * .075, .15); voll(22.24, y - .03, c + z + (j & 1 ? 0 : .075), .16); } }
      for (let x = 21.62; x < 22.8; x += .2) for (let z = 3.36; z < 5.68; z += .2) box(bat('stone'), x, GT - .035, z, .196, .08, .196, KERN(), { rough: .012, bev: .012 }); for (let y = GT - .16; y > GT - 1.3; y -= .13) for (let x = 21.76; x < 22.7; x += .155) for (let z = 3.42; z < 4.35; z += .155) voll(x, y, z, .16);
      for (const [X, cz, cy, Q] of KRATER) { const q = max(...Q) * 1.4; box(bat('bruch'), X + .2, cy, cz, .06, q * 2, q * 2, mul(MOERTEL, .35), { bev: .01 }); for (let y = -q; y < q; y += .105) for (let z = -q; z < q; z += .115) { const e = hypot(z, y) / q; if (e < 1.05) voll(X + .15 - .07 * smooth(.2, 1, e), cy + y, cz + z, .13); } }
    });
    const turmF = k => (u, v) => feldTurm(k, wrap(u - A0), u, v), mauerF = k => (z, y) => feldMauer(k, 21.98, y, z), torF = k => (z, y) => feldMauer(k, 21.6, y, z);
    for (const k of [1, 2, 3, 4]) Z('o' + k, () => {
      if (k > 1) saum(k, turmF(k), A0 - PI, A0 + PI, .07, h * .3, h, .07, (u, v) => pol(u, r - rr(.09, .24), v), .14, drumAt, 1 / r, k * 2);
      for (const [c, W, D] of KERBEN) if (W[k - 1]) saum(k, mauerF(k), c - W[k - 1] * 1.2, c + W[k - 1] * 1.2, .06, TOP - D[k - 1] * 1.3, TOP + .02, .06, (z, y) => [22.07 + rr(0, .16), y, z], .12, wandAt(21.98), 1, k < 3 ? 2 : 3);
      for (let x = 21.55; x < 22.7; x += .13) saum(k, (z, y) => feldMauer(k, x, y, z), 3.3, 4.6, .1, GT - 1.2, GT + .02, .08, (z, y) => [max(21.72, x + rr(-.05, .05)), y - .02, z], .13, wandAt(21.6), 1, 0);
    });

    // ----- Stufe 1: Risse, abgeschlagene Zinnen, erste Brocken am Fuß -----
    Z('s1', () => {
      riss(drumAt, A0 - .1, h * .93, h * .56, .055, 1 / r); riss(drumAt, A0 + .66, h * .8, h * .5, .04, 1 / r); riss(wandAt(21.98), -.55, TOP - .12, .95, .045, 1); riss(wandAt(21.6), 4.05, Y + 2.62, .9, .034, 1); riss(wandAt(21.6), 5.1, Y + 2.1, .9, .036, 1);
      for (let i = 0; i < 15; i++) { const a = A0 + rr(-.75, .6), d = r * 1.42 + rr(0, .4) * M, [x, , z] = pol(a, d, 0), s = rr(.05, .13); if (imTurm(x, z)) stein(x, ug(x, z) + s * .1, z, s); }
      haufen(21.62, KC, .62, .9, .2, 32, .17, davor); haufen(21.64, KD, .54, .78, .17, 26, .17, davor); haufen(21.3, 5.05, .34, .46, .09, 13, .15); haufen(21.38, 3.4, .34, .4, .1, 12, .14);
    });
    Z('o1', () => lathe(bat('glow'), tx, Y + h + .2, tz, [[r * 1.02, .05], [r * .8, roof * .2], [r * .4, roof * .5], [.03, roof * .8]], 20, [.007, .006, .005])); // dunkles Inneres hinter den ersten Dachlöchern
    // ----- Stufe 2: Loch, Loch im Dach, erster Schutt -----
    const HX = tx + dx0 * r * 1.55, HZ = tz + dz0 * r * 1.55; // Schutt unter der Bruchstelle
    Z('s2', () => {
      riss(drumAt, A0 - .85, h * .86, h * .62, .038, 1 / r); riss(wandAt(21.98), 1.2, TOP - .12, 1.1, .034, 1); riss(wandAt(21.98), 7.6, TOP - .12, 1.1, .034, 1); riss(wandAt(21.6), 5.45, Y + 2.6, 1.2, .03, 1);
      haufen(HX, HZ, .8 * M, .66 * M, .24 * M, 46, .17, { ...aussen, von: 2, zi: 26 }); haufen(21.55, KC, .66, .85, .24, 48, .18, { ...davor, von: 2 }); haufen(21.62, KD, .5, .68, .19, 32, .17, { ...davor, von: 2 }); haufen(21.42, 3.45, .3, .36, .1, 12, .13, { von: 2 });
    });
    // Im Turm: Zwischenboden, dessen Balken in der Wand stecken. e1 = Tiefe zur Bruchstelle hin, e2 = quer
    const ri = r - .35, inn = (e1, e2, v) => [tx + dx0 * e1 - dz0 * e2, Y + v, tz + dz0 * e1 + dx0 * e2], sehne = o => sqrt(max(0, ri * ri - o * o)), BODEN = h * .66;
    const boden = (kohle, vorn, reihen) => { for (const [o, a, b] of reihen) { const s = sehne(o); balken(inn(o, -s * a - (a === 1 ? .08 : 0), BODEN), inn(o, s * b + (b === 1 ? .08 : 0), BODEN - (b < 1 ? .05 : 0)), .07 * sqrt(M), kohle ? KOHLE() : vary(mul(OAK, .8), .2)); }
      for (let e = -ri + .05; e < ri - .03; e += .1) { const l = sehne(e), end = min(l, vorn + (noise(e * 5 + 30, 3) - .5) * 1.1 * r + rr(-.08, .08)); if (end > -l + .06) beam(bat('wood'), inn(-l, e, BODEN + .055), inn(end, e, BODEN + .055 - (end > 0 ? .03 : 0)), .092, .025, kohle || rng() < .35 ? KOHLE() : vary(mul(PLANK, .7), .3), { bev: .004, rough: .008 }); } };
    // Dachstuhl der Stufe 2: Kaiserstiel, Zerrbalken und Sparren unter der Dachhaut
    const auf = Y + h + .2, sparren = a => { const P = t => { const R = max(.03, r * 1.32 * (1 - t) * (1 - .22 * sin(PI * t))) - .075; return [tx + cos(a) * R, auf + roof * t - .02, tz - sin(a) * R]; }; for (let i = 0; i < 4; i++) balken(P(i / 4 * .97), P((i + 1) / 4 * .97), .052 * sqrt(M)); };
    Z('o2', () => { balken([tx, Y + h * .9, tz], [tx, auf + roof * .93, tz], .085 * M); for (const a of [.35, .35 + PI / 2]) balken([tx + cos(a) * r * .97, auf - .06, tz + sin(a) * r * .97], [tx - cos(a) * r * .97, auf - .06, tz - sin(a) * r * .97], .08); for (let i = 0; i < 14; i++) sparren(A0 + (i + .5) / 14 * TAU); boden(0, .1 * r, [[-.55 * r, 1, 1], [-.15 * r, 1, 1], [.25 * r, 1, .2]]); });
    // ----- Stufe 3: Das Dach ist eingesackt: schiefe Spitze, vorn gebrochene Sparren, hinten Latten und Reste der Ziegel -----
    Z('o3', () => {
      const haut = (a, t, ab = 0) => { const R = max(.02, r * 1.32 * (1 - t) * (1 - .22 * sin(PI * t))) + ab, da = wrap(a - A0), vorn = 1 - smooth(.5, 2.2, abs(da - .2)), l = max(0, t) ** 1.35; return [tx + cos(a) * R + l * .44 * M, auf + roof * (t * .7 - vorn * .34 * sin(PI * min(1, t * 1.05)) * .8 - (noise(cos(a) * 2 + 9, sin(a) * 2 + t * 2 + 9) - .5) * .13 * smooth(0, .3, t)), tz - sin(a) * R + l * .28 * M]; };
      const top = haut(0, 1), da = a => abs(wrap(a - A0 - .1)); balken([tx - .03, Y + BODEN + .05, tz], top, .085 * M); beam(bat('metal'), top, [top[0] + .1, top[1] + .3 * sqrt(M), top[2] + .05], .02, .02, C.ironDark, {});
      balken([tx + cos(.9) * r * .97, auf - .07, tz + sin(.9) * r * .97], [tx - cos(.9) * r * .97, auf - .07, tz - sin(.9) * r * .97], .08); balken(inn(-.5 * r, -sehne(-.5 * r) - .15, h + .1), inn(-.5 * r, sehne(-.5 * r) + .15, h + .1), .08);
      const m = 15, ende = Array.from({ length: m }, (_, i) => { const d = da(A0 + (i + .5) / m * TAU); return d > 1.25 ? .97 : d > .8 ? rr(.4, .7) : d > .45 ? rr(.12, .3) : 0; }); ende[1] = .97; // ein einzelner Sparren vorn hält noch
      const S = i => A0 + (i + .5) / m * TAU, P = (i, t) => haut(S(i), t, -.06); ende.forEach((e, i) => { if (!e) return; const n = max(1, round(e * 5)); for (let j = 0; j < n; j++) balken(P(i, e * j / n), P(i, e * (j + 1) / n), .055 * sqrt(M)); if (e < .9) for (let j = 0; j < 3; j++) { const q = P(i, e); glut(q[0] + rr(-.02, .02), q[1] + rr(-.02, .03), q[2] + rr(-.02, .02), .04); } });
      for (let j = 0; j < 13; j++) { const t = .03 + j * .07; for (let i = 0; i < m; i++) { const k = (i + 1) % m; if (min(ende[i], ende[k]) > t + rr(-.02, .1)) beam(bat('wood'), P(i, t).map((v, c) => v + (c === 1 ? .035 : 0)), P(k, t).map((v, c) => v + (c === 1 ? .035 : 0)), .022, .018, KOHLE(), { bev: .003 }); } } // Dachlatten
      for (let j = 0; j < 15; j++) { const t = .01 + j * .062, R = r * 1.32 * (1 - t) * (1 - .22 * sin(PI * t)), n = max(4, round(R * TAU / .115)); for (let i = 0; i < n; i++) { const a = (i + (j & 1) / 2) / n * TAU, d = da(a), w = d - (t < .07 ? .55 : 1.3 + t * .5) + (noise(cos(a) * 3 + 20, sin(a) * 3 + t * 6 + 20) - .5) * 1.5; if (w < 0 || rng() < .07) continue;
        const eA = norm(sub(haut(a + .06, t), haut(a - .06, t))), eT = sub(haut(a, t + .03), haut(a, t - .03)), n0 = norm(cross(eT, eA)), e2 = cross(eA, n0), [x, y, z] = haut(a, t + .03, .012); box(bat('wood'), x, y, z, .118, .02, .075 * roof * 1.25, w < .28 || rng() < .12 ? KOHLE() : vary(mul(TILE, lerp(.55, 1, smooth(.2, 1, w))), .25), { R: [...eA, ...n0, ...e2], bev: .005, rough: .014 }); } }
      boden(1, -.12 * r, [[-.55 * r, 1, 1], [-.15 * r, 1, 1], [.25 * r, 1, -.25]]);
      // Balken, die vom Zwischenboden herabhängen und unten im Schutt stehen
      brandholz(inn(-.2 * r, -.35 * r, BODEN + .03), inn(.42 * r, -.12 * r, h * .4), .07 * sqrt(M), .3, 3, 3, 3); brandholz(inn(-.5 * r, .3 * r, BODEN + .05), inn(.2 * r, .5 * r, h * .39), .06 * sqrt(M), .22, 2, 3, 3); brandholz(inn(-.1 * r, .1 * r, h * .98), inn(.05 * r, .55 * r, BODEN), .06, .28, 3, 3, 3);
      for (let i = 0; i < 40; i++) { const a = rng() * TAU, d = sqrt(rng()) * ri * .9, s = rr(.05, .15); stein(tx + cos(a) * d, Y + h * .38 + (1 - d / ri) * .16, tz + sin(a) * d, s, SCHUTT(1)); } brandstelle(...inn(.1 * r, .05, h * .4 + .12), .24 * M, .5 * M, 7, 3, 3); brandstelle(...inn(-.35 * r, -.2 * r, BODEN + .08), .17 * M, .42 * M, 5, 3, 3);
      for (const [i, s] of [[3, .3], [12, .34], [2, .2]]) for (let j = 0; j < 3; j++) feuer.push([...P(i, ende[i] * (.1 + .17 * j)), s * rr(.5, 1), 3, 3]);
    });
    Z('s3', () => {
      riss(drumAt, A0 + 1.15, h * .9, h * .7, .042, 1 / r); riss(wandAt(21.98), .35, TOP - .15, 1.3, .036, 1);
      const H = haufen(HX - .04, HZ + .06, 1.2 * M, .98 * M, .46 * M, 90, .21, { ...aussen, von: 3, zi: 90, russig: 1 }), auf2 = (x, z) => ug(x, z) + H(x, z);
      for (const [a, b, c, d, e] of [[-.55, .1, .35, .5, 0], [-.1, -.35, -.65, .35, .24], [.25, .3, -.35, .62, 0]]) { const x0 = HX + a * M, z0 = HZ + b * M, x1 = HX + c * M, z1 = HZ + d * M; brandholz([x0, auf2(x0, z0) + .05, z0], [x1, auf2(x1, z1) + .02, z1], .075, e, 3, 3, 3); }
      haufen(21.66, -.8, .5, .62, .2, 26, .17, { ...aussen, von: 3 }); const H1 = haufen(21.4, KC, 1.05, 1.3, .42, 95, .22, { ...davor, von: 3, russig: 1 }); haufen(21.5, KD, .8, 1.05, .32, 56, .2, { ...davor, von: 3 }); haufen(21.32, 3.42, .5, .48, .2, 26, .18, { von: 3 }); haufen(21.35, 5.2, .3, .42, .1, 14, .14, { von: 3 });
      const g1 = (x, z) => ug(x, z) + H1(x, z); balken([20.95, g1(20.95, KC - .5) + .05, KC - .5], [21.75, g1(21.75, KC + .35) + .16, KC + .35], .08); Z('o3', () => { brandstelle(21.5, g1(21.5, KC - .05) + .03, KC - .05, .22, .46, 7, 3, 3); brandstelle(21.72, g1(21.72, KC + .42) + .02, KC + .42, .13, .28, 4, 3, 3); });
    });
    // ----- Stufe 4: Turmstumpf, verkohltes Gebälk, großer Schuttkegel, Torflügel am Boden -----
    Z('s4', () => {
      for (let y = Y - .3, j = 0; y < TOP - .12; y += .15, j++) for (let i = 0; i < 4; i++) box(bat('stone'), 22.1 + (i & 1) * .2 + (j % 2 ? .03 : 0), y + .07, tz + r * .93 - .06 - (i >> 1) * .17 + rr(-.03, .03), .2, .147, .2, KERN(), { rough: .04, bev: .02 }); // Mauerende, das sonst im Turm steckt
      const grund = Y + h * .4, H = haufen(HX - .12 * M, HZ + .16 * M, 1.6 * M, 1.35 * M, .7 * M, 160, .24, { ...aussen, von: 4, zi: 150, russig: 1 }), auf2 = (x, z) => ug(x, z) + H(x, z);
      lathe(bat('bruch'), tx, grund - .1, tz, [[r * .74, 0], [r * .55, .13], [r * .28, .25], [.001, .3]], 18, mul(MOERTEL, .35), { wob: .3 }); for (let i = 0; i < 70; i++) { const a = rng() * TAU, d = sqrt(rng()) * r * .66; stein(tx + cos(a) * d, grund + .17 - d * .3, tz + sin(a) * d, rr(.05, .2), SCHUTT(1)); }
      const s1 = sehne(-.55 * r); for (const [a, b] of [[-1, -.2], [.35, 1]]) balken(inn(-.55 * r, s1 * a * 1.05, BODEN), inn(-.55 * r, s1 * b * 1.05, BODEN - .04), .07 * sqrt(M)); for (let e = -.5; e < .5; e += .12) { const l = sehne(e * r); if (rng() < .75) beam(bat('wood'), inn(-l - .03, e * r, BODEN + .05), inn(-l + rr(.12, .34) * M, e * r + rr(-.03, .03), BODEN + rr(-.02, .05)), .09, .025, KOHLE(), { bev: .004 }); } // Reste des Zwischenbodens an der Rückwand
      const rand = a => krone(4, wrap(a - A0), a) * h; // Balken lehnen vom Schutt im Inneren über den Mauerrand
      for (const [a, ua, f, w, s] of [[A0 + .5, A0 + 2.6, .1, .085, .42], [A0 - .75, A0 + 1.7, .16, .075, .34], [A0 + 1.5, A0 - 1.2, .08, .08, .3], [A0 + 2.7, A0 + .2, .12, .09, .36]]) { const v1 = rand(a) + .06, k = 1.12 + f, p0 = r * .35 * cos(wrap(ua - a)), v0 = h * .4 + .05, v2 = v1 + (v1 - v0) / max(.3, r - p0) * (r * k - r) * .7; brandholz(pol(ua, r * .35, v0), pol(a, r * k, v2), w * sqrt(M), s * sqrt(M), 4, 4, 4); }
      brandstelle(...inn(.12 * r, 0, h * .4 + .16), .3 * M, .72 * M, 10, 4, 4); brandstelle(...inn(-.3 * r, -.3 * r, h * .4 + .1), .2 * M, .48 * M, 6, 4, 4);
      for (const [a, b, c, d, e] of [[-.95, -.1, .15, .55, .3], [-.35, .75, -.05, -.25, 0], [.45, .75, -.55, .3, .26], [-.8, .55, -.35, .1, .22]]) { const x0 = HX + a * M, z0 = HZ + b * M, x1 = HX + c * M, z1 = HZ + d * M; brandholz([x0, auf2(x0, z0) + .04, z0], [x1, auf2(x1, z1) + .07, z1], .09, e * sqrt(M), 3, 4, 4); }
      // Brocken aus einem Stück: mehrere Steinlagen noch im Verband
      for (const [a, d, ry, kip] of [[-.42, 1.02, .5, .5], [.28, 1.0, 2.1, -.42]]) { const [x, , z] = pol(A0 + a, r + d * M * .72, 0); if (imTurm(x, z)) within(x, auf2(x, z) - .02, z, [kip, ry, .25], () => { for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) if (j * 3 + i !== 8 && j * 3 + i !== 2) brocken((i - 1 + (j % 2) * .4) * .2, j * .14, 0, [.21, .15, .23], KERN(), { satz: QUADER, stoff: 'stone', rot: [0, 0, rr(-.04, .04)] }); for (let i = 0; i < 9; i++) brocken(rr(-.25, .25), rr(-.02, .3), .1, [.14, .1, .1], KERN()); }); }
      haufen(21.55, -.7, .8, .92, .36, 50, .21, { ...aussen, von: 4 }); const H2 = haufen(21.3, KC, 1.45, 1.75, .62, 170, .25, { ...davor, von: 4, russig: 1 }), H3 = haufen(21.42, KD, 1.1, 1.4, .46, 95, .23, { ...davor, von: 4, russig: 1 }); haufen(21.2, 3.32, .7, .6, .32, 44, .21, { von: 4 }); haufen(21.3, 5.3, .42, .52, .14, 20, .16, { von: 4 });
      const g2 = (x, z) => ug(x, z) + H2(x, z), g3 = (x, z) => ug(x, z) + H3(x, z); for (const [a, b, c, d, e] of [[-.65, -.75, .3, .1, .3], [.1, .8, -.5, -.05, .26]]) brandholz([21.3 + a, g2(21.3 + a, KC + b) + .04, KC + b], [21.3 + c, g2(21.3 + c, KC + d) + .08, KC + d], .085, e, 3, 4, 4);
      brandstelle(21.45, g2(21.45, KC - .1) + .03, KC - .1, .3, .62, 9, 4, 4); brandstelle(21.68, g2(21.68, KC + .6) + .02, KC + .6, .18, .4, 5, 4, 4); brandstelle(21.55, g3(21.55, KD) + .03, KD, .24, .52, 7, 4, 4); brandstelle(21.98, GT - .72, 3.62, .17, .4, 5, 4, 4);
      // herausgebrochener Torflügel, liegt vor dem linken Pfosten und schwelt
      const gx = 20.62, gz = 3.85, gy = ug(gx, gz) + .06, nx = (ug(gx + .3, gz) - ug(gx - .3, gz)) / .6, nz = (ug(gx, gz + .4) - ug(gx, gz - .4)) / .8; within(gx, gy, gz, [Math.atan(nz) + .03, .35, Math.atan(nx)], () => { for (let i = 0; i < 5; i++) { if (i === 3) continue; const l = 1.3 - (i === 1 ? .3 : i * .05); box(bat('wood'), (i - 2) * .09, 0, l / 2 - .65, .083, .05, l, rng() < .4 ? KOHLE() : vary(mul(PLANK, .6), .2), { r: [0, rr(-.05, .05), 0], bev: .008 }); } for (const z of [-.42, .05]) box(bat('metal'), 0, .03, z, .42, .02, .045, mul(C.ironDark, .7), { bev: .005 }); });
      for (let i = 0; i < 5; i++) feuer.push([gx + rr(-.12, .12), gy + .02, gz + rr(-.45, .4), rr(.14, .34), 4, 4]); licht.push([gx, gy + .2, gz, .45, 4, 4]); flecken.push([gx, gz, .7, .9, 4, 4, [.02, .017, .014], .75, null]);
    });
    for (let i = 0; i < 6; i++) flecken.push([20.9 - hash(i, 1, 8) * 1.4, 1 + i * 1.5, .3 + .25 * hash(i, 2, 8), .3 + .3 * hash(i, 3, 8), 2 + i % 3, 4, [.025, .02, .016], .6, null]); // Brandflecken vor der Mauer

    // ----- Rauchsäulen: x, y, z, Größe, von, bis, Dichte -----
    const S = sqrt(M); rauch.push([...inn(.55 * r, .1, h * .6), .42 * S, 2, 2, .5], [...inn(0, .1, h + .2 + roof * .45), .5 * S, 2, 2, .5], [...inn(.1 * r, 0, h * .75), .8 * S, 3, 3, .8], [...inn(0, 0, h + .3), 1.0 * S, 3, 3, .9], [...inn(0, 0, h * .4 + .5), 1.3 * S, 4, 4, 1], [HX, ug(HX, HZ) + .4, HZ, .6 * S, 4, 4, .6], [20.7, Y + .25, 3.85, .6, 4, 4, -.7], [21.8, TOP - .4, KC, .38, 1, 1, -.55], [21.5, GT - .5, 4.98, .26, 1, 2, -.45], [21.8, TOP - .3, KD, .32, 1, 1, -.5], [21.8, TOP - .5, KC, .6, 2, 2, -.65], [21.8, TOP - .3, KD, .5, 2, 2, -.7], [21.5, Y + .75, KC, 1.0, 3, 3, -.78], [21.45, Y + .85, KC, 1.3, 4, 4, -.75], [21.65, TOP - .7, KD, .8, 3, 3, -.85], [21.5, Y + .7, KD, 1.15, 4, 4, -.75], [21.95, GT - .5, 3.6, .55, 3, 3, .6], [21.95, GT - .5, 3.6, .8, 4, 4, .85]);
    for (const f of licht) schein.push([f[0], f[1], f[2], f[3] * 1.5, f[4], f[5]]);
  });

  // ==================== Fertige Netze: sortieren, Bruchkante, Ruß und Feuerschein je Ecke ====================
  const zaehler = [], art = b => { if (b.zone === basis) return { von: 0, schnitt: 1 }; const m = b.zone.startsWith(basis + '-schaden-') && ART[b.zone.slice(basis.length + 9)]; return m || null; };
  const RT = r * 1.95, nahe = (x, z) => (x - tx) * (x - tx) + (z - tz) * (z - tz) < RT * RT || x > 20.4 && x < 22.95 && z > -2 && z < 10.9, KLIP = { stone: 1, bruch: 1, fels: 1, wood: 1 };
  const byte = f => clamp(round((.5 + f / .8) * 255), 0, 255), WEG = .115; // aBruch: 0,5 = Bruchkante, 1 = 40 cm im Ausbruch; ab WEG fehlt ein Dreieck ganz
  const schnitt = (b, g) => {
    const A = art(b); if (!A) return; const p = b.p, q = b.q, n = b.n, id = g.index.array, N = id.length / 3, ort = i => [p[i * 3] - OX, p[i * 3 + 1], p[i * 3 + 2] - OZ];
    if (b.name !== 'glow' && b.name !== 'metal' && b.name !== 'leaf') { const LI = new Float32Array(licht.filter(l => l[3] > .3 && l[5] >= A.von && l[4] <= (A.bis || 4)).flat()), ru = new Uint8Array(n * 4), li = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const x = p[i * 3] - OX, y = p[i * 3 + 1], z = p[i * 3 + 2] - OZ; if (!nahe(x, z)) continue;
        if (A.von < 1 || A.kern) for (let k = 1; k < 5; k++) ru[i * 4 + k - 1] = russ(k, x, y, z) * 255;
        for (let j = 0; j < LI.length; j += 6) { const s = LI[j + 3], von = LI[j + 4], bis = LI[j + 5], X = LI[j] - x, Y1 = LI[j + 1] - y, Z1 = LI[j + 2] - z, D = X * X + Y1 * Y1 + Z1 * Z1; if (D > 5 * s) continue; const w = (.3 + .7 * max(0, (X * q[i * 3] + Y1 * q[i * 3 + 1] + Z1 * q[i * 3 + 2]) / sqrt(D + .001))) * s * s * .16 / (D + .06) * (1 - D / (5 * s)); for (let k = von; k <= bis; k++) li[i * 4 + k - 1] = min(255, li[i * 4 + k - 1] + w * 255); } }
      g.setAttribute('aRuss', new THREE.BufferAttribute(ru, 4, true)); g.setAttribute('aLicht', new THREE.BufferAttribute(li, 4, true)); }
    if (!A.schnitt) return;
    // zusammenhängende Teile finden (Vereinigung über gemeinsame Ecken), nur im Bereich der Schäden
    const up = new Int32Array(n).fill(-1), find = i => { while (up[i] >= 0) { if (up[up[i]] >= 0) up[i] = up[up[i]]; i = up[i]; } return i; }, drin = new Uint8Array(N); let any = 0;
    for (let t = 0; t < N; t++) { const a = id[t * 3], x = p[a * 3] - OX, z = p[a * 3 + 2] - OZ; if (!nahe(x, z)) continue; drin[t] = 1; any++; const u = find(a); for (const c of [id[t * 3 + 1], id[t * 3 + 2]]) { const v = find(c); if (v !== find(u)) up[v] = find(u); } } if (!any) return;
    const nr = new Int32Array(n).fill(-1), B = []; for (let t = 0; t < N; t++) if (drin[t]) for (let q = 0; q < 3; q++) { const i = id[t * 3 + q], o = find(i); let k = nr[o]; if (k < 0) { k = nr[o] = B.length; B.push([1e9, 1e9, 1e9, -1e9, -1e9, -1e9, 0, 0, 0]); } const c = B[k]; for (let e = 0; e < 3; e++) { const w = p[i * 3 + e]; if (w < c[e]) c[e] = w; if (w > c[e + 3]) c[e + 3] = w; } }
    const klip = KLIP[b.name] && (!A.von || A.kern), erst = f => { for (let k = max(1, A.von); k < 5; k++) if (f(k)) return k; return 5; };
    // je Teil: c[6] = ab hier fehlt es ganz, c[7] = großes Netz, c[8] = Versatz der Bruchkante
    B.forEach((c, j) => { const e = [c[3] - c[0], c[4] - c[1], c[5] - c[2]].sort((a, b) => b - a), x = (c[0] + c[3]) / 2 - OX, y = b.name === 'stone' && c[4] - c[1] > .25 ? c[4] - .05 : (c[1] + c[4]) / 2, z = (c[2] + c[5]) / 2 - OZ;
      c[7] = +(e[1] > .45 || b.name === 'stone' && e[0] > .4 && e[2] < .1 /* Lage der glatten Mauerfläche */ || e[0] > .4 && (b.fine || A.von && !A.kern && b.name === 'stone')); const oben = !A.von && b.name === 'stone' && !c[7] && !amTurm(x, z) ? y - (z > 3.05 && z < 5.95 ? GT : TOP) : -1; c[9] = +(oben > 0); // Zinnen und Deckplatten fallen nur als ganze Steine, die oberen vor denen, auf denen sie liegen
      c[8] = A.kern ? -.1 : c[7] ? 0 : (hash(j, 1, 7) - .5) * .11; const weg = c[7] ? 0 : 1;
      c[6] = A.kern ? c[7] ? 5 : erst(k => feld(k, x, y, z) > (b.name === 'wood' ? 0 : .07 + .1 * hash(j, 2, 7))) : A.von ? weg ? erst(k => k > A.von && feld(k, x, y, z) > 0) : 5 : weg ? erst(k => einzel(k, x, y, z, 1, b.name, e[0]) || oben > 0 && feld(k, oben > .1 && x < 22.25 ? min(x, 22.05) : x, y, z) > (oben > .26 ? -.17 : oben > .14 ? -.13 : -.02) || !(klip && b.name !== 'wood') && feld(k, x, y, z) > 0) : 5; });
    const F4 = new Float32Array(n * 4), da = new Uint8Array(n), wert = i => { if (!da[i]) { da[i] = 1; const [x, y, z] = ort(i), c = B[nr[find(i)]], v = c ? c[8] : 0; let f = -1; for (let k = 1; k < 5; k++) { f = max(f, feld1(k, x, y, z)); F4[i * 4 + k - 1] = f + v; } } return i * 4 - 1; };
    const G5 = new Uint8Array(N).fill(5); for (let t = 0; t < N; t++) if (drin[t]) { const j = t * 3, c = B[nr[find(id[j])]]; let k = c[6]; const a = wert(id[j]), d = wert(id[j + 1]), e = wert(id[j + 2]), kl = klip && (c[7] || b.name !== 'wood') && !(A.kern && !c[7]) && !c[9];
      if (kl || c[7]) k = min(k, erst(s => min(F4[a + s], F4[d + s], F4[e + s]) > (kl ? WEG : -.04))); // Efeu, Risse und Feinheiten enden schon vor der Kante
      if (c[7] && !A.von) { const m = [0, 1, 2].map(w => (p[id[j] * 3 + w] + p[id[j + 1] * 3 + w] + p[id[j + 2] * 3 + w]) / 3); k = min(k, erst(s => einzel(s, m[0] - OX, m[1], m[2] - OZ, 0, b.name, 0))); } G5[t] = k; }
    if (klip) { const br = new Uint8Array(n * 4); for (let i = 0; i < n; i++) if (da[i]) { const c = B[nr[find(i)]]; if (c && (c[7] || b.name !== 'wood') && !(A.kern && !c[7]) && !c[9]) for (let k = 0; k < 4; k++) br[i * 4 + k] = byte(F4[i * 4 + k]); } g.setAttribute('aBruch', new THREE.BufferAttribute(br, 4, true)); }
    ordnen(g, G5);
  };
  const ordnen = (g, G5) => { const id = g.index.array, N = G5.length, neu = new id.constructor(id.length), von = [0, 0, 0, 0, 0]; let j = 0; for (let k = 5; k > 0; k--) { for (let t = 0; t < N; t++) if (G5[t] === k) { neu[j++] = id[t * 3]; neu[j++] = id[t * 3 + 1]; neu[j++] = id[t * 3 + 2]; } von[k - 1] = j; } g.index.array = neu; g.index.needsUpdate = true; zaehler.push([g, von]); }; // von[k] = so viele Ecken sind in Stufe k zu zeichnen
  // Banner: von unten her zerrissen, durchlöchert und am Riss verkohlt; die Fahne auf dem Bergfried vom Ende her
  const stoff = (g, flags) => { const id = g.index.array, G5 = new Uint8Array(id.length / 3).fill(5), n = g.attributes.position.count, ru = new Uint8Array(n * 4); let t = 0;
    const riss = (f, i, u, v, k) => { const l = f.fly ? u : v, s = f.fly ? v : u, L = [.97, .8, .56, .34][k - 1] + (noise(s * 7 + i * 7 + 3, 5) - .5) * .6 + (noise(s * 24 + i * 5 + 3, 9) - .5) * .3 - (abs(s - .3 - .4 * hash(i, 4, 1)) < .05 ? .22 : 0); let d = l - L; if (k > 1) for (let q = 0; q < k; q++) d = max(d, (.028 + .022 * k * hash(i, q, 5) + (noise(s * 16 + i + q * 5, l * 16) - .5) * .06 - hypot((s - .15 - .7 * hash(i, q, 1)) * f.w, (l - .12 - .5 * hash(i, q, 2)) * f.h)) * 2.2); return l < .05 ? -1 : d; };
    flags.forEach((f, i) => { if (f.at[1] < Y + 1.2) { t += f.nv * f.nu * 2; return; } for (let j = 0; j < f.nv; j++) for (let q = 0; q < f.nu; q++, t += 2) for (let k = 1; k < 5; k++) if (riss(f, i, (q + .5) / f.nu, (j + .5) / f.nv, k) > 0) { G5[t] = G5[t + 1] = k; break; }
      for (let j = 0; j <= f.nv; j++) for (let q = 0; q <= f.nu; q++) for (let k = 2; k < 5; k++) ru[(f.s + j * (f.nu + 1) + q) * 4 + k - 1] = 255 * clamp(smooth(-.05 - .05 * k, .0, riss(f, i, q / f.nu, j / f.nv, k)) + (k - 2) * .22 * noise(q * .3 + i, j * .3), 0, 1); });
    g.setAttribute('aRuss', new THREE.BufferAttribute(ru, 4, true)); ordnen(g, G5); };

  // ==================== Baustoff: raue Bruchkante, Ruß, Feuerschein ====================
  const uRuss = { value: new THREE.Vector4() }, uFl = { value: 1 };
  const N3 = 'float sH(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); } float sN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0., 1.); return mix(mix(mix(sH(i), sH(i + e.yxx), f.x), mix(sH(i + e.xyx), sH(i + e.yyx), f.x), f.y), mix(mix(sH(i + e.xxy), sH(i + e.yxy), f.x), mix(sH(i + e.xyy), sH(i + e.yyy), f.x), f.y), f.z); }\n';
  const material = m => { const vorher = m.onBeforeCompile, key = m.customProgramCacheKey(); m.defaultAttributeValues = { aRuss: [0, 0, 0, 0], aBruch: [0, 0, 0, 0], aLicht: [0, 0, 0, 0] }; // Häuser und Hof haben diese Werte nicht
    m.onBeforeCompile = (s, ...a) => { vorher.call(m, s, ...a); s.uniforms.uRuss = uRuss; s.uniforms.uFl = uFl;
      s.vertexShader = 'attribute vec4 aRuss, aBruch, aLicht; uniform vec4 uRuss; varying vec3 vSch, vSp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSch = vec3(dot(aRuss, uRuss), dot(aBruch, uRuss), dot(aLicht, uRuss)); vSp = position;');
      s.fragmentShader = 'uniform float uFl; varying vec3 vSch, vSp;\n' + N3 + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
 if (vSch.y > .2) { float bn = vSch.y + (sN(vSp * 8.) - .5) * .2 + (sN(vSp * 23.) - .5) * .13; if (bn > .5) discard; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.3 + vec3(.035, .031, .024), smoothstep(.41, .49, bn) * .75); }
 if (vSch.x > .01) { float st = sN(vec3(vSp.x * 7. + vSp.z * 7., vSp.y * .8, 3.)) * .65 + sN(vSp * vec3(19., 6., 19.)) * .35, ru = smoothstep(.12, .75, vSch.x * 1.25 + (st - .55) * .75 * (1. - vSch.x * .5)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.33))) * vec3(.13, .115, .1), ru * .92); }`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += (diffuseColor.rgb + .012) * vec3(1., .36, .08) * vSch.z * 2.6 * uFl;'); };
    m.customProgramCacheKey = () => key + 'schaden2'; return m; };
  // Staub, Asche und verschüttetes Gras um den Schutt: durchscheinende Flecken auf dem Boden
  const boeden = group => { const je = {}; for (const [cx, cz, Rx, Rz, von, bis, c, a, frei] of flecken) { const k = von + '-' + bis, o = je[k] = je[k] || { von, bis, p: [], c: [], i: [] }, U = 28, V = 7, s = o.p.length / 3; for (let j = 0; j <= V; j++) for (let i = 0; i < U; i++) { const w = i / U * TAU, q = j / V, e = q * (.75 + .5 * noise(cos(w) * 1.8 + cx, sin(w) * 1.8 + cz)), x = cx + cos(w) * Rx * e, z = cz + sin(w) * Rz * e, ok = !frei || frei(x, z); o.p.push(x + OX, ug(x, z) + .022, z + OZ); o.c.push(...c.map(v => v * (.7 + .6 * noise(x * 6, z * 6))), ok ? a * (1 - q) ** .8 * clamp(.35 + 1.3 * noise(x * 5 + 7, z * 5 + 7) - q * .3, 0, 1) : 0); if (j < V) { const n = (i + 1) % U, A = s + j * U + i, B = s + j * U + n; o.i.push(A, B, A + U, B, B + U, A + U); } } }
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
    for (const k in je) { const o = je[k], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 4)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.p.map((_, i) => +(i % 3 === 1)), 3)); g.setIndex(o.i);
      for (let q = 0; q < (KO ? 6 : 1); q++) { const m = new THREE.Mesh(g, mat); m.name = 'bau-schadenstaub'; m.receiveShadow = true; m.renderOrder = 1; if (q) { const [x, z] = turn6(0, 0, q); m.position.set(x, 0, z); m.rotation.y = q * PI / 3; } m.updateMatrix(); m.matrixAutoUpdate = false; group.add(m); netze.push([m, o.von, o.bis]); } } };

  // ==================== Rauch, Feuer, Staub ====================
  const uT = { value: 0 }, uS = { value: 0 }, uB = { value: 9 }, regung = [];
  const GL = 'float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1., 1.)), f.x), f.y); }\n';
  const wolken = (name, liste, vs, fs, blend, ord) => { // liste: [x, y, z, Größe, von, bis, Phase, Wert]
    const alle = []; for (const e of liste) for (let k = 0; k < (KO ? 6 : 1); k++) { let x = e[0] + OX, z = e[2] + OZ; if (KO) [x, z] = turn6(x, z, k); alle.push([x, e[1], z, ...e.slice(3)]); }
    alle.sort((a, b) => a[8] - b[8]); // sparsame Stufen zeichnen nur den Anfang der Liste
    const quad = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute('position', quad.attributes.position); const a = new Float32Array(alle.length * 4), b = new Float32Array(alle.length * 4); alle.forEach((e, i) => { a.set(e.slice(0, 4), i * 4); b.set(e.slice(4, 8), i * 4); }); g.setAttribute('aF', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aG', new THREE.InstancedBufferAttribute(b, 4)); g.instanceCount = alle.length;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: blend, uniforms: { uT, uS, uB }, vertexShader: 'attribute vec4 aF, aG; uniform float uT, uS, uB; varying vec2 vQ, vD; varying float vS, vL, vA; void main() { vD = vec2(0.); vQ = position.xy; vS = aG.z * 40.; vL = 0.; vA = aG.w; if (uS < aG.x - .5 || uS > aG.y + .5) { gl_Position = vec4(2., 2., 2., 1.); return; } ' + vs + ' }', fragmentShader: GL + 'uniform float uT, uB; varying vec2 vQ, vD; varying float vS, vL, vA; void main() { ' + fs + ' }' }));
    m.name = 'regung-schaden-' + name; m.frustumCulled = false; m.renderOrder = ord; m.visible = false; m.userData.n = alle.length; regung.push(m); return m;
  };
  // Rauchsäule: Ballen steigen, werden vom Wind (nach +x) mitgenommen (vor der Mauer, Dichte < 0, drückt sie der Wirbel im Windschatten erst aufs Feld hinaus), breiten sich aus und werden heller und dünner
  const RP = 24, puffs = []; rauch.forEach((e, j) => { for (let i = 0; i < RP; i++) puffs.push([e[0] + (hash(i, j, 6) - .5) * e[3] * .5, e[1], e[2] + (hash(i, j, 8) - .5) * e[3] * .5, e[3], e[4], e[5], i / RP + hash(j, 1, 2) / RP, e[6], i % 3 === 0 ? 0 : i % 3 === 1 ? 2 : 1]); });
  wolken('rauch', puffs, `float q = fract(uT * .062 + aG.z), sz = sqrt(aF.w), hoch = (1.6 + 5.2 * aF.w) * (1. - (1. - q) * (1. - q) * .35 - .65 * (1. - q)); vL = q; vA = abs(aG.w); vec2 raus = ${KO ? `normalize(aF.xz - vec2(${G.CENTER.x.toFixed(3)}, ${G.CENTER.z.toFixed(3)})) * 2.4` : 'vec2(-2.3, .7)'}; vec3 p = aF.xyz + vec3((aG.w < 0. ? raus.x * q : q * q * 2.4) * sz + sin(q * 7. + vS) * .16 * sz * q, hoch * (aG.w < 0. ? .72 : 1.), (aG.w < 0. ? raus.y * q : -q * q * .7) + cos(q * 6. + vS) * .14 * sz * q); vec4 v = viewMatrix * vec4(p, 1.); float s = aF.w * (.5 + 2.1 * pow(q, .8)), w = vS + q * 1.1; v.xy += mat2(cos(w), sin(w), -sin(w), cos(w)) * position.xy * s; vQ = position.xy; vD = mat2(cos(w), sin(w), -sin(w), cos(w)) * position.xy; v.z += .12; gl_Position = projectionMatrix * v;`,
    `float d = length(vQ) * 2.; if (d > 1.) discard; vec2 q = vQ * 2.6 + vS; float n = n2(q + n2(q * 1.9 + uT * .12) * .9) * .6 + n2(vQ * 8. + vS * 1.7 - uT * .1) * .4; float a = smoothstep(1., .25, d + (n - .5) * (1. + .9 * vL)) * smoothstep(0., .05, vL) * pow(1. - vL, .9) * vA * .8; if (a < .004) discard; float hell = clamp(.5 + (vD.y * .9 - vD.x * .7) + (n - .5) * .9, 0., 1.); vec3 c = mix(vec3(.01, .009, .008), vec3(.095, .09, .085), smoothstep(.02, .8, vL)) * (.4 + 1.2 * hell); c += vec3(.5, .13, .02) * (1. - smoothstep(0., .13, vL)) * n * .4 * step(.72, vA); gl_FragColor = vec4(c, a);`, THREE.NormalBlending, 3);
  wolken('schein', schein.map((e, i) => [...e, hash(i, 3, 3), 1, i % 2]), `vec4 v = viewMatrix * vec4(aF.xyz, 1.); v.xy += position.xy * aF.w * 2.2; v.z += aF.w * .2; gl_Position = projectionMatrix * v;`,
    `float d = length(vQ) * 2.; if (d > 1.) discard; float k = 1. - d; gl_FragColor = vec4(vec3(1.2, .36, .06) * k * k * .085 * (.72 + .18 * sin(uT * 9. + vS) + .16 * sin(uT * 14.3 + vS * 2.) * sin(uT * 5.3 + vS)), 1.);`, THREE.AdditiveBlending, 4);
  // Flammen: schmale Zungen, die sich oben ablösen. Unten durchscheinend und gelb, außen und oben rot
  const zungen = []; feuer.forEach((e, j) => { for (let i = 0; i < 2; i++) { const a = hash(j, i, 9) * 6.28, d = i ? e[3] * .13 : 0; zungen.push([e[0] + cos(a) * d, e[1], e[2] + sin(a) * d, e[3] * (i ? .6 : 1), e[4], e[5], hash(j, i, 5), .75 + .5 * hash(j, i, 7), i ? 1 + j % 2 : 0]); } });
  wolken('feuer', zungen, `vec3 r = normalize(cross(vec3(0., 1., 0.), cameraPosition - aF.xyz)); float hh = aF.w * aG.w * (1. + .16 * sin(uT * 6.1 + vS) + .1 * sin(uT * 11.7 + vS * 3.)); vec3 p = aF.xyz + r * position.x * aF.w * .5 + vec3(0., (position.y + .47) * hh * 1.12, 0.) + vec3(.1, 0., 0.) * aF.w * (position.y + .5); vec4 v = viewMatrix * vec4(p, 1.); v.z += .05; gl_Position = projectionMatrix * v;`,
    `float y = vQ.y + .5, t = uT * 1.7 + vS; float w = (n2(vec2(vQ.x * 3. + vS, y * 2.4 - t * 1.5)) - .5) * 1.0 + (n2(vec2(vQ.x * 8., y * 6. - t * 3.1)) - .5) * .45; float x = abs(vQ.x + w * y * .8) * 2.; float body = (1. - y) * (.42 + .62 * smoothstep(0., .22, y)) ; float loch = n2(vec2(vQ.x * 7. + vS, y * 5. - t * 2.6)); float a = smoothstep(body, body * .3, x + (loch - .5) * .5 * (.35 + y)) * smoothstep(0., .07, y) * smoothstep(1., .6, y + (loch - .5) * .7);
    float heiss = a * (1. - y * .9); vec3 c = mix(vec3(.55, .045, .004), vec3(1.5, .42, .05), smoothstep(.12, .55, heiss)); c = mix(c, vec3(1.7, .85, .2), smoothstep(.55, .95, heiss)); gl_FragColor = vec4(c, a * (.45 + .4 * y) * .8);`, THREE.AdditiveBlending, 5);
  // Funken über den größeren Feuern
  const funken = []; licht.forEach((e, j) => { if (e[3] > .5) for (let i = 0; i < 7; i++) funken.push([e[0], e[1], e[2], e[3], e[4], e[5], hash(j, i, 4), hash(j, i, 6), i % 3]); });
  wolken('funken', funken, `float q = fract(uT * (.22 + .2 * aG.w) + aG.z); vL = q; vec3 p = aF.xyz + vec3(sin(vS + q * 5.) * .22 + q * q * .8, q * (1.1 + 1.3 * aG.w) * (.6 + aF.w), cos(vS * 1.7 + q * 4.) * .22) * (.4 + q); vec4 v = viewMatrix * vec4(p, 1.); v.xy += position.xy * .034 * (1. - q * .6); gl_Position = projectionMatrix * v;`,
    `float d = length(vQ) * 2.; if (d > 1.) discard; gl_FragColor = vec4(vec3(2.4, .75, .12) * (1. - d) * (1. - vL), 1.);`, THREE.AdditiveBlending, 5);
  const staub = []; for (let i = 0; i < 30; i++) { const a = A0 + (hash(i, 1, 1) - .5) * 2.4, [x, y, z] = pol(a, r * 1.1, h * (.05 + .95 * hash(i, 2, 1))); staub.push([x, y, z, (.5 + .7 * hash(i, 3, 1)) * M, 0, 9, hash(i, 4, 1), 1, i % 3]); } for (let i = 0; i < 10; i++) staub.push([21.6, Y + 2.6 * hash(i, 6, 1), 3 + 3 * hash(i, 5, 1), .7, 0, 9, hash(i, 4, 2), .8, i % 3]);
  const wolke = wolken('staub', staub, `if (uB > 2.6) { gl_Position = vec4(2., 2., 2., 1.); return; } float q = clamp(uB / 2.6, 0., 1.), e = 1. - pow(1. - q, 3.); vL = q; vec3 o = vec3(sin(vS), .2, cos(vS * 1.3)); vec4 v = viewMatrix * vec4(aF.xyz + o * e * .5 * aF.w + vec3(q * q * .6, -e * .35 + q * .2, 0.), 1.); v.xy += position.xy * aF.w * (.4 + 1.5 * e); v.z += .25; gl_Position = projectionMatrix * v;`,
    `float d = length(vQ) * 2.; if (d > 1.) discard; float n = n2(vQ * 3. + vS) * .65 + n2(vQ * 8. + vS) * .35; float a = smoothstep(1., .1, d + (n - .5) * .8) * smoothstep(0., .06, vL) * (1. - vL) * (1. - vL) * .75 * vA; gl_FragColor = vec4(vec3(.34, .3, .25) * (.6 + .6 * n), a);`, THREE.NormalBlending, 6);

  // ==================== Zustand ====================
  let stufe = 0, spiel, sparsam = 1, seit = -9, jetzt = 0, warm = 2; // warm: im ersten Bild (hinter dem Ladebild) wird alles einmal gezeichnet, damit Netze und Shader schon auf der Karte liegen
  const netze = []; // [Netz, von, bis]
  const zeige = () => { for (const [g, v] of zaehler) g.setDrawRange(0, v[stufe]); for (const [m, a, b] of netze) m.visible = stufe >= a && stufe <= b; uRuss.value.set(+(stufe === 1), +(stufe === 2), +(stufe === 3), +(stufe === 4)); uS.value = stufe; SCH.uTuch.value = [9, 9, .72, .5, .3][stufe]; for (const m of regung) if (m !== wolke) { m.visible = stufe > 0; m.geometry.instanceCount = floor(m.userData.n * sparsam); } };
  // Wo auf der Mauer eine Wache stehen darf (örtliches z), je Stufe: [Mauer zum Turm hin, Torhaus, andere Mauer]. null = der Abschnitt ist geräumt
  const POSTEN = KO ? [null, [[2.1, 3.3], 0, [5.7, 9.1]], [[2.3, 3.3], 0, [5.7, 9.0]], [null, 0, [5.9, 8.7]], [null, 0, null]] : [null, [[-1.4, 1.3], [3.7, 5.3], [7.6, 10]], [[-1.4, 1.1], [3.7, 5.3], [7.8, 10]], [null, [4.7, 5.3], [8.1, 10]], [null, null, null]];
  SCH.posten = z => { const p = stufe && POSTEN[stufe]; if (!p) return z; const a = p[z < 3.4 ? 0 : z < 5.6 ? 1 : 2]; return a === 0 ? z : a ? clamp(z, a[0], a[1]) : null; };
  return {
    schnitt, stoff, material,
    // Nach dem Aufstellen aller Netze (auch der gedrehten Kopien im Koop)
    fertig(group) { for (const m of group.children) { const q = m.name.match(/^bau-.*-schaden-(\w+?)-/); if (q) netze.push([m, ART[q[1]].von, ART[q[1]].bis]); } boeden(group); for (const m of regung) group.add(m); zeige(); },
    // Je Bild von view.js mit dem Spielstand gerufen (null = Titelbild). true, wenn das Landschaftsbild neu gezeichnet werden muss
    folge(S) { if (warm && warm--) { if (warm) { for (const [m] of netze) m.visible = true; for (const m of regung) m.visible = true; return false; } zeige(); return true; }
      const neu = SCH.fest !== null ? SCH.fest : S && S.castleMax > 0 ? SCH.stufe(S.castle / S.castleMax) : 0, wechsel = S !== spiel; spiel = S; if (neu === stufe) return false; if (neu > stufe && !wechsel) seit = jetzt; stufe = neu; zeige(); return true; },
    get stufe() { return stufe; },
    update(t) { jetzt = performance.now() / 1000; uT.value = t % 6283.185; uB.value = jetzt - seit; wolke.visible = warm > 0 || uB.value < 2.6 && t > 0; },
    setQuality(k) { sparsam = { mittel: .67, niedrig: .34 }[k] || 1; zeige(); },
  };
};
}
