// Koop-Karte: sechseckige Burg in der Mitte, ringsum eine durchgehende Landschaft, eine Seite je Spieler.
// Wirkt nur, wenn G.KOOP (Spielerzahl 1..6) gesetzt ist, 1 = Zufallskarte im Solo. Im Browser: index.html?koop=3. Ersetzt dann alle Funktionen aus terrain.js.
// Begriffe: Tiefe G.prog(x,z) = wie x auf der Solo-Karte (0 Waldrand .. 23.2 Tor). Seite i hat ein eigenes, gedrehtes Koordinatensystem:
// Das Gelände entsteht aus dem Kartensamen G.MAPSEED (?karte=123): Hügel, Wege, Bach, Nebenarme, Teiche, Felsen. Gleicher Samen = gleiche Karte.
// Unfaire oder unpassierbare Entwürfe werden verworfen (G.mapCheck), der nächste Entwurf folgt ebenfalls aus dem Samen.
// G.toLocal(i,x,z) → [lx,lz], G.toWorld(i,lx,lz) → [x,z]; darin liegt die Solo-Karte (24 × 13). Seite 0 schaut nach −x, Seite 1 folgt im Uhrzeigersinn von oben gesehen nach +z.
G.jeKarte(G => {
// Wahl aus der Adresse; auf claude.ai kommen Adressparameter nicht an, dort liegt sie in sessionStorage (siehe goto in js/ui.js)
const Math = G.MATH; // gleiche Ergebnisse auf jedem Rechner, siehe math.js
const C = G.CFG; if (!G.VORBAU) { const web = typeof location !== 'undefined'; G.FRAMED = web && (!!window.claude || window.self !== window.top); let wish = web ? new URLSearchParams(location.search) : null;
if (web && !wish.has('koop') && G.FRAMED) try { wish = new URLSearchParams(sessionStorage.getItem('ahnenwacht.wahl') || ''); } catch { /* kein Speicher: Solo */ }
let ask = web && wish.get('koop'), nr = web && wish.get('karte'); G.WISH = wish;
// Solo ohne Wunsch: weiter auf der Karte des gespeicherten Runs, sonst auf einer neuen Zufallskarte. ?karte=alt und Runs ohne Kartennummer nehmen die feste Karte aus terrain.js
if (web && !ask && nr !== 'alt' && !wish.has('raum') && document.getElementById('titleBtns')) { let run = null; try { run = JSON.parse(JSON.parse(localStorage.getItem('ahnenwacht.v1')).run); } catch { /* nichts gespeichert */ } if (!run || run.karte) { ask = '1'; nr = run ? run.karte : nr || G.neueKarte(); } }
if (web) G.DUELL = +ask === 1 && wish.has('duell') ? 1 : 0; // Burgfehde (js/front.js): zwei Burgen auf einer Karte
if (ask) {
  G.KOOP = Math.max(1, Math.min(6, ask | 0 || 2)); const q = wish, k = parseInt(nr, 10);
  G.MAPSEED = G.neueKarte('', k);
  if (!(k > 0) && !G.FRAMED) { q.set('karte', G.MAPSEED); try { history.replaceState(null, '', '?' + q); } catch { /* aus einer Datei geöffnet */ } } // Neuladen behält die Karte
} }
// Solo: Tiefe ist x, nach außen ist −x
G.prog = (x, z) => x; G.outward = () => [-1, 0]; G.sideOf = () => 0; G.SIDES = 1;
G.faceOut = (x, z) => { const [a, b] = G.outward(x, z); return Math.atan2(a, b); }; // Blickrichtung zum Wald
G.command = () => 0; // Kommandantenbonus 0..1
// Schauplatz (js/orte.js): folgt aus der Kartennummer, die feste Karte liegt im Waldland. G.WASSER = Tempo der Gegner im Wasser
G.ORT = G.KOOP && G.ortVon ? G.ortVon(G.MAPSEED) : 'wald'; const ORT = G.ORTE ? G.ORTE[G.ORT] : { wasser: .55 }, NASS = ORT.wasser === .55 ? 1.8 : 1 / ORT.wasser, BREIT = ORT.nass || 1; G.WASSER = ORT.wasser; G.MAUERN = [];
if (G.KOOP) {
  const N = G.SIDES = G.KOOP, { smooth, clamp, noise: noise0, smax, finish, heightRange, T } = G.TERRA;
  const PI = Math.PI, AP = 6.5 * Math.sqrt(3), WALL = 24.2, R = AP + WALL, O = 38; // AP: Abstand Mitte bis Mauer, Mauerlänge 13; O: Mitte der Karte
  C.W = C.H = O * 2; C.BUILD_MIN = 0; C.BUILD_MAX = C.W - 1;
  G.MAPSEED = G.MAPSEED || 1; let noise = noise0;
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
  G.OUT = OUT;
  G.sideOf = (x, z) => { const s = sideAt(x, z); if (s < N) return s; const t = ((rel(x, z) % 6) + 6) % 6; return t < (N - 1 + 6) / 2 ? N - 1 : 0; };
  const inside = (c, r) => c >= 0 && r >= 0 && c < C.W && r < C.H;
  const SOLO = { ROOM: 236, WAY: 35, HIGH: 95 }; // eine Seite allein: Stellplätze, Weglänge und Anhöhen, die jede Karte ungefähr haben soll
  // Tiefe: innen folgt sie der sechseckigen Mauer, nach außen wird daraus ein Kreis
  G.prog = (x, z) => { const a = x - O, b = z - O, r = Math.hypot(a, b); if (r < .01) return WALL + AP; const t = rel(x, z), q = (t - Math.round(t)) * PI / 3, w = AP / Math.cos(q); return r <= w ? WALL + (w - r) : WALL * (1 - (r - w) / (R - w)); };
  G.outward = (x, z) => { const a = x - O, b = z - O, m = Math.hypot(a, b) || 1; return [a / m, b / m]; };
  // 1 im bespielten Gebiet, fällt an den äußeren Rändern unregelmäßig ab (nur bei weniger als sechs Spielern)
  G.reach = (x, z) => {
    if (N === 6) return 1; let t = ((rel(x, z) % 6) + 6) % 6; const mid = (N - 1) / 2; let d = Math.abs(t - mid); d = Math.min(d, 6 - d) - N / 2; // > 0: außerhalb, in Seiten
    const r = Math.hypot(x - O, z - O); return -d * PI / 3 * r + (noise(x * .22 + 60, z * .22) - .5) * 5 + (noise(x * .7 + 9, z * .7) - .5) * 2 + 1.6; // Abstand zum Rand in Feldern
  };
  const inPlay = (x, z) => N === 6 || G.reach(x, z) > 0;

  // Punkt aus Richtung (in Seiten, 0 = Mitte Seite 0) und Tiefe; side: seitlicher Versatz in Feldern
  const at = (t, p, side = 0) => { const q = (t - Math.round(t)) * PI / 3, w = AP / Math.cos(q), r = p > WALL ? w - (p - WALL) : w + (1 - p / WALL) * (R - w), a = PI - t * PI / 3 - side / r; return [O + Math.cos(a) * r, O + Math.sin(a) * r]; };
  const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
  const lineD = (L, x, z) => { let d = 99; for (let i = 1; i < L.length; i++) d = Math.min(d, segD(x, z, L[i - 1], L[i])); return d; };
  const TAFELN = G.TAFELN = {}, FERTIG = G.FERTIG; // fertige Raster samt Entwurf aus js/vorbau-rechner.js
  let offen = {}, ganz = !!FERTIG; const fertigTafeln = () => { ganz = true; for (const k in offen) offen[k](); };
  const table = (name, x0, z0, x1, z1, st, f) => { // Raster mit weichem Zwischenwert. Beim Suchen einer Karte entstehen Punkte erst beim ersten Zugriff, so kosten verworfene Entwürfe wenig; fertigTafeln() rechnet am Ende den Rest
    const nx = Math.round((x1 - x0) / st) + 1, nz = Math.round((z1 - z0) / st) + 1, da = FERTIG && FERTIG[name], d = TAFELN[name] = da || new Float32Array(nx * nz).fill(NaN), k = 1 / st, hol = n => { const v = d[n]; return v === v ? v : (d[n] = f(x0 + n % nx * st, z0 + (n / nx | 0) * st), d[n]); }; rest = () => { for (let n = 0; n < nx * nz; n++) hol(n); }; if (!da) ganz ? rest() : offen[name] = rest;
    return (x, z) => { const u = clamp((x - x0) * k, 0, nx - 1.001), v = clamp((z - z0) * k, 0, nz - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, n = j * nx + i; return (hol(n) * (1 - f) + hol(n + 1) * f) * (1 - g) + (hol(n + nx) * (1 - f) + hol(n + nx + 1) * f) * g; };
  };
  // ---------- Tore und Kommandanten: auf jeder Karte gleich ----------
  const W2 = (i, p) => G.toWorld(i, ...p);
  G.GATES = Array.from({ length: N }, (_, i) => { const [x, z] = W2(i, [C.CASTLE_X, 6.5]); return { x, z }; }); G.GATE = G.GATES[0];
  // Burgfehde: Die Kartenhälfte vor der Burg liegt ein zweites Mal gespiegelt gegenüber (Punktspiegelung um ZWEI.x, O). Beide Spieler haben dadurch genau dasselbe Gelände.
  // Tiefe, Richtung nach außen und Rand gelten danach je Hälfte für die eigene Burg. Welt: +x führt zur Burg von Spieler 0, −x zu der von Spieler 1
  const ZWEI = G.ZWEI = G.DUELL && N === 1 ? { x: 12.5, z: O } : null, SX = ZWEI ? ZWEI.x * 2 : 0, SZ = O * 2;
  const prog0 = G.prog, outward0 = G.outward, reach0 = G.reach, doppelt = f => !ZWEI ? f : (x, z) => { const w = smooth(-2, 2, x - ZWEI.x); return w >= 1 ? f(x, z) : w <= 0 ? f(SX - x, SZ - z) : f(x, z) * w + f(SX - x, SZ - z) * (1 - w); }; // an der Naht weich gemischt
  if (ZWEI) { G.reach = (x, z) => Math.min(reach0(x, z), reach0(SX - x, SZ - z)); G.GATES.push({ x: SX - G.GATE.x, z: SZ - G.GATE.z }); }
  G.COMMANDERS = Array.from({ length: N }, (_, i) => { const [x, z] = W2(i, [WALL + .5, 6.5]); return { x, z }; }); if (ZWEI) G.COMMANDERS.push({ x: SX - G.COMMANDERS[0].x, z: SZ - G.COMMANDERS[0].z });
  G.command = (owner, x, z) => { const k = G.COMMANDERS[owner]; return k ? clamp((C.COMMAND.REACH - Math.hypot(x - k.x, z - k.z)) / (C.COMMAND.REACH - C.COMMAND.FULL), 0, 1) * (N === 1 && !ZWEI ? C.COMMAND.SOLO : 1) : 0; };
  const BORDERS = Array.from({ length: N === 6 ? 6 : N - 1 }, (_, b) => b); // Grenze b liegt zwischen Seite b und b + 1
  G.routesOf = i => G.ROUTES.filter((_, k) => G.ROUTE_SIDE[k] === i);
  G.streamX = () => -1e3; G.waterY = () => -.2;

  const build = (seed, last) => { offen = {}; G.prog = prog0; G.outward = outward0;
  const rng = G.mulberry(seed), rr = (a, b) => a + rng() * (b - a), nx = rr(0, 400), nz = rr(0, 400); noise = (x, z) => noise0(x + nx, z + nz);

  // ---------- Bach: schlängelt sich als Ring um die Burg, mal nah, mal fern; dazu Nebenarme und Teiche ----------
  const base = rr(4.4, 7), waves = [[2, rr(.2, .9)], [3, rr(.2, .9)], [5, rr(.3, .8)], [11, rr(.2, .4)], [17, rr(.1, .2)]].map(([n, k]) => [n, k, rr(0, 6.28)]);
  const bend = a => Math.max(3.4, base + waves.reduce((s, [n, k, q]) => s + Math.sin(a * n + q) * k, 0));
  const dirOf = t => PI - t * PI / 3, ringAt = t => bend(dirOf(t));
  G.WATERS = []; G.PONDS = []; // Nebenarme { line, w (halbe Breite) }, Teiche { x, z, r }
  for (let i = 0; i < 6; i++) { const kind = rng(), t = i + rr(-.3, .3), s = rng() < .5 ? -1 : 1, deep = rr(10, 14.5), k0 = rr(0, 6), wob = (k, n) => Math.sin(k * n + k0) * .9;
    const vary = [rng(), rng(), rng()];
    if (kind < .4) { const L = [], n = 14; for (let k = 0; k <= n; k++) { const q = k / n, u = t + s * q * .16; L.push(at(u, ringAt(u) + (deep - ringAt(u)) * q, wob(k, .8))); } const [x, z] = L[n]; G.WATERS.push({ line: L, w: .5 }); G.PONDS.push({ x, z, r: 1.3 + vary[0] * .8 }); } // Teich mit Abfluss
    else if (kind < .75) { const L = [], n = 26, wide = .3 + vary[0] * .16; for (let k = 0; k <= n; k++) { const q = k / n, u = t + (q - .5) * 2 * wide, up = Math.pow(Math.sin(q * PI), .7); L.push(at(u, ringAt(u) + (deep - ringAt(u)) * up, wob(k, .7) * up)); } G.WATERS.push({ line: L, w: .6 }); } // Nebenarm, der eine Insel umschließt
    { const L = []; for (let k = 0; k <= 16; k++) { const u = i + .15 + vary[1] * .7; L.push(at(u + (vary[2] - .5) * k * .012, ringAt(u) - k * 2.4, wob(k, .9) * 1.2)); } if (vary[2] < .6) G.WATERS.push({ line: L, w: .5 }); } // Zulauf aus dem Wald
  }
  // Orte mit viel Wasser: alles breiter, dazu Tümpel quer über das Feld. Der Würfel dafür liegt hinter allen anderen des Bachs und läuft im Waldland nie
  if (BREIT > 1) { for (const w of G.WATERS) w.w *= BREIT; for (const p of G.PONDS) p.r *= BREIT; }
  for (let i = 0; i < 6; i++) for (let k = 0; k < (ORT.teiche || 0); k++) { const [x, z] = at(i + (k + rr(.1, .9)) / ORT.teiche - .5, rr(8, 18)); G.PONDS.push({ x, z, r: rr(.8, 1.7) }); }
  for (const w of G.WATERS) { const X = w.line.map(p => p[0]), Z = w.line.map(p => p[1]); w.x0 = Math.min(...X); w.x1 = Math.max(...X); w.z0 = Math.min(...Z); w.z1 = Math.max(...Z); } // Rahmen: weit entfernte Arme überspringen
  // Abstand zum Wasser: < .72 = nass, außen in Feldern ab der Bachmitte gezählt
  const wetness = (x, z) => { let s = Math.abs(G.prog(x, z) - bend(Math.atan2(z - O, x - O))); if (BREIT > 1) s /= BREIT; const add = e => { s = Math.min(s, e); };
    for (const { line, w, x0, x1, z0, z1 } of G.WATERS) { if (Math.hypot(Math.max(0, x0 - x, x - x1), Math.max(0, z0 - z, z - z1)) - w >= s) continue; const e = lineD(line, x, z) - w; add(e < 0 ? .72 * (1 + e / w) : .72 + e); } for (const p of G.PONDS) { const e = Math.hypot(x - p.x, z - p.z) * (1 + (noise(x * .7, z * .7) - .5) * .4) - p.r; add(e < 0 ? .72 * (1 + e / p.r) : .72 + e); } return s; };
  const nassen = doppelt(wetness); let water = null; G.waterDist = (x, z) => x > 0 && z > 0 && x < C.W && z < C.H ? (water || (water = table('wasser', 0, 0, C.W, C.H, .2, nassen)))(x, z) : nassen(x, z);

  // ---------- Berge (js/berge.js) stehen zuerst, dann suchen sich die Wege ihren Lauf dazwischen (js/wegsuche.js) ----------
  const swell = rr(.3, .8), berge = G.BERGE({ N, rng, rr, at, lineD, smooth, nass: G.waterDist }), { HILLS, hill } = berge; G.MOUNDS = berge.MOUNDS; G.FORM = berge.form;
  const hoehe = (x, z) => { let h = 0; for (const H of HILLS) { const q = hill(H, x, z); if (q > .01) h = smax(h, q, .35); } return h; };
  Object.assign(G, G.WEGSUCHE({ N, BORDERS, rng, rr, at, W2, clamp, noise, smooth, prog: G.prog, reach: G.reach, ringAt, nass: G.waterDist, hoehe, bremse: NASS, ziel: SOLO.WAY, genau: N === 1 ? .02 : .03 }));
  if (ZWEI) { // Jeder Weg führt von Tor zu Tor: die Hälfte vor der Burg, zur Mitte hin zusammengeführt, und ihr Spiegelbild
    G.ROUTES = G.ROUTES.map(L => { const h = L.filter(([x]) => x > ZWEI.x + .8).map(([x, z]) => [x, O + (z - O) * smooth(0, 6, x - ZWEI.x)]); return [...h.map(([x, z]) => [SX - x, SZ - z]).reverse(), [ZWEI.x, O], ...h]; });
    G.prog = (x, z) => x < ZWEI.x ? prog0(SX - x, SZ - z) : prog0(x, z); G.outward = (x, z) => { if (x >= ZWEI.x) return outward0(x, z); const [a, b] = outward0(SX - x, SZ - z); return [-a, -b]; };
  }

  // Brücken und Furten: jede Stelle, an der ein Weg durchs Wasser führt. Zuerst die Querung des Bachrings, dahinter Nebenarme und Teiche. a zeigt dem Weg entlang nach außen
  const quert = L => { const P = [], o = []; let ring = 0, n = -1; for (let i = 1; i < L.length; i++) { const [x, z] = L[i - 1], u = L[i][0] - x, v = L[i][1] - z, m = Math.ceil(Math.hypot(u, v) / .1); for (let k = 0; k < m; k++) P.push([x + u * k / m, z + v * k / m]); }
    const stelle = i => { const [x, z] = P[i], [u, v] = P[Math.max(0, i - 13)], [c, d] = P[Math.min(P.length - 1, i + 13)]; return { x, z, a: Math.atan2(v - d, u - c) }; };
    for (let i = 0; i < P.length; i++) { const [x, z] = P[i], p = G.prog(x, z); if (!ring && p > bend(Math.atan2(z - O, x - O))) ring = i; if (p > -1 && p < 21 && G.waterDist(x, z) < .72) { if (n < 0) n = i; } else if (n >= 0) { o.push([n, i]); n = -1; } }
    const k = o.findIndex(([a, b]) => a <= ring && ring <= b), haupt = k < 0 ? stelle(ring) : stelle(o[k][1] - o[k][0] < 30 ? (o[k][0] + o[k][1]) >> 1 : ring); return [haupt, ...o.filter((_, i) => i !== k).map(([a, b]) => stelle((a + b) >> 1))]; };
  // Eine Brücke reicht von Ufer zu Ufer: kleinste Verschiebung und Verlängerung, bei der beide Enden trocken liegen; sonst die mit den trockensten Enden
  const spannt = b => { const c = Math.cos(b.a), s = Math.sin(b.a), tief = u => G.waterDist(b.x + c * u, b.z + s * u); let gut = null, wert = 1e9; for (let n = 0; n < 13; n++) for (let k = -12; k <= 12; k++) { const len = 2.7 + n * .2, v = k * .1, e = Math.min(tief(v + len / 2), tief(v - len / 2)), w = Math.abs(v) + n * .3 + Math.max(0, .9 - e) * 50; if (w < wert) { wert = w; gut = { ...b, x: b.x + c * v, z: b.z + s * v, len, wide: 1.1 }; } } return gut; };
  const QUER = G.ROUTES.map(quert); G.BRIDGES = ZWEI ? [] : Array.from({ length: N }, (_, i) => spannt(QUER[i * 2][0])); G.BRIDGE = G.BRIDGES[0];
  const bridgeAt = (x, z) => { for (const b of G.BRIDGES) { const dx = x - b.x, dz = z - b.z; if (dx * dx + dz * dz > b.len * b.len / 4 + .4) continue; const c = Math.cos(b.a), s = Math.sin(b.a), u = dx * c + dz * s, v = dx * s - dz * c; if (Math.abs(u) < b.len / 2 && Math.abs(v) < b.wide / 2) return 1 - Math.pow(u / (b.len / 2), 2); } return -1; };
  G.FORDS = []; QUER.forEach((l, k) => l.forEach((f, n) => { if (ZWEI && G.waterDist(f.x, f.z) >= .72) return; if ((ZWEI || !(k < N * 2 && k % 2 === 0 && !n)) && bridgeAt(f.x, f.z) < 0 && [...G.BRIDGES, ...G.FORDS].every(g => Math.hypot(g.x - f.x, g.z - f.z) > 1.3)) G.FORDS.push(f); })); G.FORD = G.FORDS[0] || G.BRIDGE || G.GATE; // Wege, die sich schon vor dem Bach treffen, teilen sich die Stelle
  G.inWater = (x, z) => G.waterDist(x, z) < .72 && bridgeAt(x, z) < 0;

  // Aufschlag für ein Feld im Wegfeld der Gegner (flowField in sim.js und way unten): Abstand d zum gezeichneten Weg, dazu Wasser abseits von Brücke und Furt
  G.wegKosten = (x, z, d) => Math.min(3, d) * .9 + (G.inWater(x, z) && G.FORDS.every(f => Math.hypot(f.x - x, f.z - z) > .9) ? 3 : 0);

  // Allein: Entwürfe, für die die Wegsuche keine passende Länge fand, fallen schon hier durch, bevor das teure Gelände entsteht
  if (N === 1 && !ZWEI && !last && G.ROH > .04) return false;

  // ---------- Höhen ----------
  function raw(x, z) {
    const p0 = G.prog(x, z); if (p0 > WALL + 2) return 1.8;
    const wx = x + (noise(x * .5 + 3, z * .5) - .5) * 1.5 + (noise(x * 1.3, z * 1.3 + 9) - .5) * .55, wz = z + (noise(x * .5, z * .5 + 17) - .5) * 1.4 + (noise(x * 1.3 + 31, z * 1.3) - .5) * .55;
    let h = 0;
    if (p0 > -8) for (const H of HILLS) { const q = hill(H, wx, wz); if (q > .01) h = smax(h, q, .35); }
    h *= smooth(-5, 3, p0);
    const p = G.prog(wx, wz);
    h = smax(h, smooth(16.2, 23.4, p) * 1.75, .7);
    h += (noise(x * .33 + 8, z * .33) - .5) * .34 + (noise(x * .13 + 2, z * .13) - .5) * swell + (noise(x * .9, z * .9 + 4) - .5) * .2 + (noise(x * 2.6 + 1, z * 2.6) - .5) * .09;
    h += smooth(2.5, -9, p) * 1.3 + smooth(-14, -40, p0) * 4;
    const plate = smooth(23, 24, p0); h += (1.8 - h) * plate;
    const s = G.waterDist(x, z), au = Math.exp(-(Math.pow(s / 2.1, 2))); h += ((noise(x * .8, z * .8) - .5) * .12 - h) * au;
    h -= .5 * Math.exp(-(Math.pow(s / .68, 4)));
    if (s < 1.5) for (const f of G.FORDS) { const d = Math.abs((x - f.x) * Math.sin(f.a) - (z - f.z) * Math.cos(f.a)); if (d < 2.5 && Math.pow(x - f.x, 2) + Math.pow(z - f.z, 2) < 9) h += .2 * Math.exp(-(Math.pow(d / .75, 2)) - Math.pow(s / .9, 4)); }
    return h;
  }
  const boden = doppelt(raw); let near = null, wide = null;
  G.land = (x, z) => x > 0 && z > 0 && x < C.W && z < C.H ? (near || (near = table('nah', 0, 0, C.W, C.H, .2, boden)))(x, z) : (wide || (wide = table('fern', -40, -40, C.W + 40, C.H + 40, .8, boden)))(x, z);
  G.height = (x, z) => { const h = G.land(x, z), b = bridgeAt(x, z); return b < 0 ? ORT.eis && h < -.17 && G.waterDist(x, z) < 1.2 ? -.17 : h : Math.max(h, .16 + .1 * b); }; // auf Eis steht man oben, nicht im Bachbett

  G.slopeRaw = (x, z) => Math.hypot(G.land(x + .3, z) - G.land(x - .3, z), G.land(x, z + .3) - G.land(x, z - .3)) / .6;
  // ---------- Felder ----------
  const key = (c, r) => c * 128 + r, memo = f => { const m = new Map(); return (c, r) => { const k = key(c, r); let v = m.get(k); if (v === undefined) m.set(k, v = f(c, r)); return v; }; };
  // jeder zweite Fels ist ein Paar: erst zwei nebeneinander geben einem Trupp Deckung
  const felsFrei = (c, r) => G.waterDist(c + .5, r + .5) > 1 && G.ROUTES.every(L => lineD(L, c + .5, r + .5) > 1.25) && G.slopeRaw(c + .5, r + .5) < .5 && [[0, 0], [1, 0], [0, 1], [1, 1]].every(([a, b]) => G.slopeRaw(c + a, r + b) < .7); // trocken, neben dem Pflaster und auf ebenem Grund, gilt für jedes Feld eines Felsens
  G.ROCKS = []; for (let i = 0; i < N; i++) for (let k = 0, n = 0; k < 90 && n < 6; k++) { const [x, z] = at(i + rr(-.5, .5), rr(7, 20.5)); if (G.ROCKS.every(q => Math.hypot(q[0] - x, q[1] - z) > 3) && felsFrei(Math.floor(x), Math.floor(z)) && G.waterDist(x, z) > 1.2) { const c = Math.floor(x), r = Math.floor(z); G.ROCKS.push([c, r]); if (n++ % 2) { const l = rng() < .5 ? [[c + 1, r], [c, r + 1]] : [[c, r + 1], [c + 1, r]], q = l.find(q => felsFrei(...q)); if (q) G.ROCKS.push(q); } } }
  if (ZWEI) { G.ROCKS = G.ROCKS.filter(([c]) => c > ZWEI.x + 1); G.ROCKS.push(...G.ROCKS.map(([c, r]) => [SX - 1 - c, SZ - 1 - r])); }
  // Mauerreste: gerade Stücke quer zu den Wegen der Gegner. Sie sperren wie Felsen und geben daneben Deckung
  // Sie halten Abstand von Brücken und Furten, und zwei kurz hintereinander stehen nie auf derselben Seite eines Wegs, sonst drängen sie ihn über den Hügel
  const seite = (L, x, z) => { let d = 99, s = 0; for (let i = 1; i < L.length; i++) { const e = segD(x, z, L[i - 1], L[i]); if (e < d) { d = e; s = (L[i][0] - L[i - 1][0]) * (z - L[i - 1][1]) - (L[i][1] - L[i - 1][1]) * (x - L[i - 1][0]); } } return s > 0 ? 1 : -1; };
  G.MAUERN = []; if (ORT.mauern) for (let i = 0; i < N; i++) for (let k = 0, n = 0; k < 300 && n < ORT.mauern; k++) {
    const own = G.ROUTES.filter((_, j) => G.ROUTE_SIDE[j] === i), L = own[(rng() * own.length) | 0], q = 3 + ((rng() * (L.length - 6)) | 0), f = rng(), x = L[q][0] + (L[q + 1][0] - L[q][0]) * f + rr(-1.2, 1.2), z = L[q][1] + (L[q + 1][1] - L[q][1]) * f + rr(-1.2, 1.2), p = G.prog(x, z), len = 3 + ((rng() * 3) | 0), [ox, oz] = G.outward(x, z), quer = Math.abs(ox) > Math.abs(oz), cells = [];
    for (let j = 0; j < len; j++) { const d = j - (len >> 1); cells.push(quer ? [x | 0, (z | 0) + d] : [(x | 0) + d, z | 0]); }
    if (p < 7.5 || p > 17.5 || G.MAUERN.some(m => { const e = Math.hypot(m.x - x, m.z - z); return e < 4.6 || e < 6.5 && seite(L, m.x, m.z) === seite(L, x, z); }) || cells.some(([c, r]) => [...G.BRIDGES, ...G.FORDS].some(b => Math.hypot(b.x - c - .5, b.z - r - .5) < 3.5)) || cells.some(([c, r]) => G.waterDist(c + .5, r + .5) < 1.5 || G.slopeRaw(c + .5, r + .5) > .7 || N < 6 && G.reach(c + .5, r + .5) < 2 || G.ROCKS.some(b => Math.abs(b[0] - c) < 2 && Math.abs(b[1] - r) < 2))) continue;
    G.MAUERN.push({ x: cells[0][0] + (quer ? .5 : len / 2), z: cells[0][1] + (quer ? len / 2 : .5), len, quer, cells }); n++; }
  if (ZWEI) { G.MAUERN = G.MAUERN.filter(m => m.cells.every(([c]) => c > ZWEI.x + 1)); G.MAUERN.push(...G.MAUERN.map(m => ({ ...m, x: SX - m.x, z: SZ - m.z, cells: m.cells.map(([c, r]) => [SX - 1 - c, SZ - 1 - r]) }))); }
  const SPERRE = [...G.ROCKS, ...G.MAUERN.flatMap(m => m.cells)], anMauer = (c, r) => G.MAUERN.some(m => m.cells.some(([a, b]) => Math.abs(a - c) + Math.abs(b - r) === 1));
  const rocks = new Set(SPERRE.map(k => key(...k)));
  G.isRock = (c, r) => rocks.has(key(c, r));
  G.slope = G.slopeRaw;
  G.isSteep = memo((c, r) => { if (!inside(c, r) || G.prog(c + .5, r + .5) > 22) return false; let s = 0; for (const a of [.25, .5, .75]) for (const b of [.25, .5, .75]) s += G.slope(c + a, r + b); return s / 9 > 1.12; });
  const atGate = (x, z) => G.GATES.some(g => Math.hypot(x - g.x, z - g.z) < 1.3);
  G.blocked = memo((c, r) => { if (!inside(c, r)) return true; const x = c + .5, z = r + .5, p = G.prog(x, z); return p < -1.6 || p > 23.4 && !atGate(x, z) || !inPlay(x, z) || G.isRock(c, r) || G.isSteep(c, r); });
  const wet = memo((c, r) => { let n = 0; for (const a of [.2, .5, .8]) for (const b of [.2, .5, .8]) if (G.waterDist(c + a, r + b) < .72) n++; return n >= 4; });
  // Bauland: depth = Tiefe des Feldes (−9 = nie bebaubar), front = ab welcher Tiefe die Seite bauen darf.
  // Ausgleich: Seiten mit wenig Platz dürfen weiter vorn bauen, Seiten mit viel Platz weniger weit, bis alle fast gleich viele Stellplätze haben
  const depth = new Float32Array(C.W * C.H).fill(-9), owner = new Uint8Array(C.W * C.H), front = Array(N).fill(3);
  for (let c = 0; c < C.W; c++) for (let r = 0; r < C.H; r++) { const x = c + .5, z = r + .5, p = G.prog(x, z), k = c * C.H + r; owner[k] = G.sideOf(x, z); if (p > 1 && p <= 22.9 && (N === 6 || G.reach(x, z) > .8) && !G.blocked(c, r) && !wet(c, r)) depth[k] = p - noise(x * .4, z * .4 + 30) * .8; }
  if (ZWEI) front[0] = 0; const free = k => depth[k] >= front[owner[k]];
  G.canBuild = (c, r) => inside(c, r) && free(c * C.H + r);
  for (let n = 0; n < 90 && !ZWEI; n++) {
    const room = Array(N).fill(0); for (let c = 0; c < C.W - 1; c++) for (let r = 0; r < C.H - 1; r++) { const k = c * C.H + r; if (free(k) && free(k + 1) && free(k + C.H) && free(k + C.H + 1)) room[G.sideOf(c + 1, r + 1)]++; }
    const lo = Math.min(...room), hi = Math.max(...room), a = room.indexOf(lo), b = room.indexOf(hi); if (N === 1) { const d = room[0] / SOLO.ROOM; if (Math.abs(d - 1) < .03 || front[0] < 2 || front[0] > 8) break; front[0] += d > 1 ? .1 : -.1; continue; } if (hi <= lo * 1.07) break;
    if (n % 2 === 0 && front[a] > 1.8) front[a] -= .2; else if (front[b] < 8) front[b] += .2; else break;
  }
  G.FRONT = front;
  // Burgfehde: Die Front f steht auf einer von fünf Linien, −2 = am Tor von Spieler 1, 2 = am Tor von Spieler 0. zone: Darf Spieler p dort einen Trupp (Feld oben links) aufstellen?
  G.linie = f => ZWEI ? ZWEI.x + f * 3.5 : 0;
  G.zone = (p, f, c, r) => { if (!ZWEI) return false; const x = p ? SX - c - 2 : c, d = x - (ZWEI.x + (p ? -f : f) * 3.5); return d >= 1.5 && d <= 8.5; };

  // ---------- Boni: gleiche Regeln wie solo, nur entlang der Seite gemessen ----------
  G.terrain = memo((c, r) => {
    const x = c + .5, z = r + .5, h = G.land(x, z), p = G.prog(x, z), [ox, oz] = G.outward(x, z), t = { key: 'wiese', name: 'Wiese', lines: [], range: heightRange(h), dmg: 1, armor: 0, heal: 0 };
    const wall = d => Math.max(...[1, 2, 3].map(i => G.land(x - oz * d * i, z + ox * d * i))) > h + T.WALL;
    if (wet(c, r)) { const b = bridgeAt(x, z) >= 0; Object.assign(t, b ? { key: 'furt', name: 'Holzbrücke' } : { key: 'furt', name: G.FORDS.some(f => Math.hypot(f.x - x, f.z - z) < 1.3) ? 'Furt' : G.PONDS.some(q => Math.hypot(q.x - x, q.z - z) < q.r + .5) ? 'Teich' : 'Bach' }); if (!b) { t.note = 'Gegner waten hier nur langsam'; const w = ORT.worte; if (w) { t.name = w[t.name] || t.name; t.note = w.note; } } }
    else if (G.ROCKS.some(([a, b]) => Math.abs(a - c) + Math.abs(b - r) === 1)) Object.assign(t, { key: 'deckung', name: 'Deckung am Fels', armor: T.COVER_ARMOR });
    else if (anMauer(c, r)) Object.assign(t, { key: 'deckung', name: 'Deckung an der Mauer', armor: T.COVER_ARMOR });
    else if (p >= T.CASTLE_COL) Object.assign(t, { key: 'burg', name: 'Im Schutz der Burg', heal: T.CASTLE_HEAL });
    else if (h >= T.HILL) Object.assign(t, { key: 'hoehe', name: G.MOUNDS.some(m => Math.hypot(m.x - x, m.z - z) < 3.4) ? 'Grenzhügel' : 'Anhöhe', armor: T.HILL_ARMOR });
    else if (p < 18 && wall(-1) && wall(1)) Object.assign(t, { key: 'weg', name: 'Hohlweg', armor: T.PASS_ARMOR, dmg: T.PASS_DMG, melee: true });
    else if (wet(c - 1, r) || wet(c + 1, r) || wet(c, r - 1) || wet(c, r + 1)) { Object.assign(t, { key: 'ufer', name: 'Bachufer' }); t.note = 'Gegner im Wasser sind langsamer'; if (ORT.worte) { t.name = ORT.worte.ufer; t.note = ORT.worte.note; } }
    return finish(t);
  });
  };

  // Weglänge, wie Gegner sie laufen (Feld für Feld, siehe flowField in sim.js, mit fester Streuung); Wasser zählt nach seiner Bremse
  const way = (L, q, spur = []) => {
    const W = C.W, cost = new Float32Array(W * C.H).fill(-1), d = new Float32Array(W * C.H).fill(1e9), end = L[L.length - 1], goal = (end[1] | 0) * W + (end[0] | 0), rows = [[goal]]; d[goal] = 0;
    const price = (c, r) => { const k = r * W + c; if (cost[k] < 0) cost[k] = G.blocked(c, r) ? 1e6 : 1 + q() * .8 + G.wegKosten(c + .5, r + .5, lineD(L, c + .5, r + .5)); return cost[k]; }, H1 = (c, r) => G.height(c + .5, r + .5);
    let s = null; for (let i = 1; i < L.length && !s; i++) for (let k = 0; k <= 10; k++) { const x = L[i - 1][0] + (L[i][0] - L[i - 1][0]) * k / 10, z = L[i - 1][1] + (L[i][1] - L[i - 1][1]) * k / 10; if (G.prog(x, z) >= .3) { s = [x | 0, z | 0]; break; } } const an = s[1] * W + s[0];
    for (let b = 0; b < rows.length && d[an] >= b / 2; b++) /* fertig, sobald der Waldrand erreicht ist */ for (const n of rows[b] || []) { if (d[n] < b / 2) continue; const c = n % W, r = (n / W) | 0; for (const [e, f] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = c + e, z = r + f; if (!inside(x, z) || price(x, z) > 1e5) continue; const q = d[n] + price(x, z) + Math.max(0, H1(c, r) - H1(x, z)) * 2.5, k = z * W + x; if (q < d[k] - 1e-6) { d[k] = q; (rows[q * 2 | 0] = rows[q * 2 | 0] || []).push(k); } } }
    let [c, r] = s, sum = 0; for (let n = 0; n < 200 && r * W + c !== goal; n++) { let to = null, best = d[r * W + c]; for (const [e, f] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (r + f) * W + c + e; if (d[k] < best) { best = d[k]; to = [c + e, r + f]; } } if (!to) return 999; spur.push([c, r]); const up = Math.max(0, H1(...to) - H1(c, r)); sum += (G.inWater(c + .5, r + .5) ? NASS : 1) * (1 + up * 1.1); [c, r] = to; } return sum;
  };
  // ---------- Prüfung: jede Seite braucht ähnlich viel Platz und Anhöhen, jeder Waldrand muss jedes eigene Tor erreichen ----------
  const platz = (c, r) => G.canBuild(c, r) && G.canBuild(c + 1, r) && G.canBuild(c, r + 1) && G.canBuild(c + 1, r + 1); // wie G.canPlace, das in sim.js erst später zur neuen Karte gehört
  G.mapCheck = () => {
    const room = Array(N).fill(0), high = Array(N).fill(0); for (let c = 0; c < C.W; c++) for (let r = 0; r < C.H; r++) if (platz(c, r)) { const i = G.sideOf(c + 1, r + 1); room[i]++; if (G.land(c + 1, r + 1) >= T.HILL) high[i]++; }
    const seen = new Set(), todo = G.GATES.slice(0, 1).map(g => [g.x | 0, g.z | 0]); for (const [c, r] of todo) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (c + a) * 128 + r + b; if (!seen.has(k) && !G.blocked(c + a, r + b)) { seen.add(k); todo.push([c + a, r + b]); } }
    let cut = 0, all = 0; for (let c = 0; c < C.W; c++) for (let r = 0; r < C.H; r++) if (!G.blocked(c, r)) { all++; if (!seen.has(c * 128 + r)) cut++; }
    if (ZWEI) { // jede Stellung der Front (js/front.js) braucht auf beiden Seiten genug Platz; dank der Spiegelung genügt es, eine Seite zu zählen
      const je = [-2, -1, 0, 1, 2].map(f => { let n = 0; for (let c = 0; c < C.W; c++) for (let r = 0; r < C.H; r++) if (G.zone(0, f, c, r) && platz(c, r)) n++; return n; }), da = G.GATES.every(g => seen.has((g.x | 0) * 128 + (g.z | 0))); return { room, high, cut, je, open: da, uneven: Math.max(0, 60 - je[4]) / 60 + cut / all, ok: da && cut < all * .01 && je[4] >= 34 && Math.min(...je) >= 34 && je[2] >= 80 }; }
    const gates = G.GATES.every(g => seen.has((g.x | 0) * 128 + (g.z | 0))), lo = Math.min(...room), hi = Math.max(...room);
    if (N === 1) { const spur = [[], []], len = [1, 2, 3].reduce((s, j) => s + G.ROUTES.reduce((s, L) => s + way(L, G.mulberry(j), j === 1 ? spur[G.ROUTES.indexOf(L)] : []), 0), 0) / 3 / G.ROUTES.length, fern = [0, 1].reduce((s, k) => s + spur[k].filter(([a, b]) => spur[1 - k].every(([c, d]) => Math.hypot(a - c, b - d) >= 4)).length / Math.max(1, spur[k].length) / 2, 0), off = Math.max(Math.abs(room[0] / SOLO.ROOM - 1), Math.abs(len / SOLO.WAY - 1) * .85, Math.abs(high[0] / SOLO.HIGH - 1) / 5); return { room, high, cut, len, fern, open: gates, uneven: off + Math.max(0, .28 - fern), ok: gates && cut < all * .01 && off <= .04 && fern >= .28 }; } // allein gibt es keine Nachbarn zum Vergleich, dort gelten feste Zielwerte; fern: Anteil der Strecke, auf dem die Gegner beider Wege 4 Felder Abstand haben, Mauern können sie zusammendrängen; Länge bis ±4,7 %, weil die Wege jetzt wirklich verschieden laufen
    const sonst = gates && cut < all * .01 && lo > 190 && hi / lo <= 1.1 && Math.min(...high) >= 45 && Math.max(...high) / Math.min(...high) < 2.2, weg = Array(N).fill(0); G.ROUTES.forEach((L, k) => { const i = G.ROUTE_SIDE[k]; weg[i] += way(L, G.mulberry(1)) / G.routesOf(i).length; }); const weit = Math.max(...weg) / Math.min(...weg); // Wege je Seite im Mittel ähnlich lang; je mehr Seiten, desto weiter liegen die äußersten von selbst auseinander
    return { room, high, weg, weit, cut, open: gates, uneven: Math.max(hi / Math.max(1, lo), weit), ok: sonst && weit <= 1.04 + N * .015 };
  };
  // Besteht keiner der Entwürfe, gilt der gerechteste mit offenen Wegen
  if (FERTIG) { build(FERTIG.samen, true); G.MAPTRIES = FERTIG.versuche; return; }
  let tries = 0, best = null, samen = 0; for (; tries < (ZWEI ? 60 : N === 1 ? 400 : 24); tries++) { const s = G.MAPSEED * 13 + tries * 7919; if (build(s) === false) continue; const m = G.mapCheck(); if (m.ok) { best = null; samen = s; break; } if (m.open && (!best || m.uneven < best.uneven)) best = { s, uneven: m.uneven }; }
  if (best) build(samen = best.s, true); fertigTafeln(); G.MAPTRIES = tries; G.MAPSAMEN = samen;
}
});
