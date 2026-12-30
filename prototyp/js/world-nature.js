// Vegetation: Wald, Laubbäume, Totholz, Büsche, Farn, Gras, Schilf, Herbstlaub, Blumen, Pilze, Stümpfe.
// G.buildNature(ctx) → { group, update(time, dt, { sway }), setQuality('ultra'|'hoch'|'mittel'|'niedrig'), material, stats() }
//  - ctx wie in SCHNITTSTELLE.md (K, SURF, P, OX, OZ, rng, ground, pathDist, laneDist, slope, group, TIME, sun). Zusätzlich möglich:
//    quality: Stufe · blocked(x,z): weitere Sperrflächen · shade: { uniforms, pars, color, fog } = GLSL, das in alle Pflanzen eingesetzt wird
//    (pars: Funktionen, color: nach der Grundfarbe, fog: vor dem Entfernungsnebel (Dunst selbst kommt aus dem allgemeinen Nebel); verfügbar sind vW = Weltposition und uT = Zeit)
//  - Alles hängt an EINEM gemalten Atlas und EINEM Material; je Pflanzenform ein InstancedMesh, ferne Bäume mit einfacherer Form
//  - group wird zurückgegeben, aber nicht selbst in ctx.group gehängt
G.jeKarte(G => {
const PI = Math.PI, TAU = PI * 2, V3 = THREE.Vector3;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ========== STELLSCHRAUBEN ==========
const LOOK = {
  light: 1,             // Helligkeit aller Pflanzen
  translucent: .4,     // Durchscheinen der Sonne durch Laub und Gras
  sheen: .16,           // Böen laufen als heller Streifen über das Gras
  moss: 1,              // Moos an Stämmen, Stümpfen und Totholz
  wind: 1,
};
// ground: Anteil der Bodenpflanzen · lod: Verschiebung der Baumstufen (0 = feinste Form vorn) · px: Bildpunkte je Atlaszelle
const LEVEL = { ultra: { ground: 1, lod: 0, px: 768 }, hoch: { ground: .55, lod: 1, px: 512 }, mittel: { ground: .22, lod: 2, px: 512 }, niedrig: { ground: .11, lod: 3, px: 256 } };

// ========== ATLAS: 5 × 5 Zellen, einmal gemalt ==========
const N = 5, U0 = 512; // gemalt wird immer im Maß 512 je Zelle, px legt die Auflösung fest
const C = { spruce: 0, fir: 1, pine: 2, twig: 3, oak: 4, beech: 5, birch: 6, bush: 7, grass: 8, tall: 9, reed: 10, fern: 11, litter: 12, flower: 13, bark: 14, misc: 15, sedge: 16, straw: 17, floor: 18, herb: 19, sprig: 20, moss: 21 };
const atlases = G.ATLANTEN = G.ATLANTEN || {}; // für alle Karten dieselben
function atlas(CELL) {
  if (atlases[CELL]) return atlases[CELL]; const SIZE = CELL * N;
  const cv = document.createElement('canvas'); cv.width = cv.height = SIZE; const g = cv.getContext('2d', { willReadFrequently: true });
  const rnd = G.mulberry(99), rr = (a, b) => a + rnd() * (b - a);
  const col = (a, b, t, l = 1) => `rgb(${[0, 1, 2].map(i => clamp(lerp(a[i], b[i], t) * l, 0, 255) | 0)})`;
  // Zelle mit Ursprung unten in der Mitte, y nach oben, Kantenlänge 512
  const cell = (id, f) => { g.save(); g.beginPath(); g.rect(id % N * CELL, (id / N | 0) * CELL, CELL, CELL); g.clip(); g.translate((id % N + .5) * CELL, ((id / N | 0) + 1) * CELL); g.scale(CELL / U0, -CELL / U0); g.lineCap = 'round'; f(); g.restore(); };
  const line = (x0, y0, x1, y1, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };

  // Nadelzweig von oben gesehen: Achse, Seitenzweige, daran einzelne Nadeln
  const frond = (dark, lite, wood, o) => {
    line(0, 0, 0, 470, 9, wood); const n = o.n;
    const twig = (x0, y0, a, L, w) => {
      const dx = Math.sin(a), dy = Math.cos(a), m = Math.max(6, L / 4.4); let px = x0, py = y0; line(x0, y0, x0 + dx * L * .9, y0 + dy * L * .9, 4, wood);
      for (let i = 0; i < m; i++) { const t = i / m; px = x0 + dx * L * t; py = y0 + dy * L * t - t * t * L * .1; for (const s of [-1, 1]) { const b = a + s * rr(.45, .95), l = w * rr(.7, 1.15) * (1 - t * .45); line(px, py, px + Math.sin(b) * l, py + Math.cos(b) * l, rr(2.6, 4.4), col(dark, lite, clamp(t * .75 + rr(-.2, .35), 0, 1), rr(.8, 1.15))); } }
      line(px, py, px + dx * w * .8, py + dy * w * .8, 4, col(dark, lite, .9));
    };
    for (let i = 0; i < n; i++) { const t = i / n, y = 18 + t * 440, L = o.w * Math.pow(1 - t, .62) * smooth(-.18, .2, t); for (const s of [-1, 1]) { if (rnd() < o.gap) continue; twig(0, y + rr(-6, 6), s * rr(o.a - .1, o.a + .12), L * rr(.72, 1.08), o.nl); } }
    twig(0, 430, 0, 62, o.nl);
  };
  cell(C.spruce, () => frond([34, 46, 30], [104, 116, 66], 'rgb(74,58,42)', { n: 15, w: 232, a: 1.02, nl: 25, gap: .05 }));
  cell(C.fir, () => frond([30, 46, 38], [92, 112, 80], 'rgb(66,56,46)', { n: 13, w: 218, a: 1.2, nl: 28, gap: .14 }));
  cell(C.pine, () => { // Kiefer: Nadelbüschel an kurzen Trieben
    for (let i = 0; i < 6; i++) { const a = (i - 2.5) * .36; line(0, 0, Math.sin(a) * 380, Math.cos(a) * 380 + 20, 7, 'rgb(92,62,42)'); }
    for (let i = 0; i < 46; i++) { const a = rr(-1.15, 1.15), r = 90 + Math.sqrt(rnd()) * 330, x = clamp(Math.sin(a) * r * .72, -200, 200), y = clamp(Math.cos(a) * r, 40, 440), b0 = a * .8; for (let k = 0; k < 30; k++) { const b = b0 + rr(-1.5, 1.5), l = rr(30, 58); line(x, y, x + Math.sin(b) * l, y + Math.cos(b) * l, rr(2.4, 4), col([40, 54, 38], [86, 98, 56], clamp(rr(-.1, .7) + i / 90, 0, 1))); } }
  });
  cell(C.twig, () => { const br = (x, y, a, L, w, d) => { const x1 = x + Math.sin(a) * L, y1 = y + Math.cos(a) * L; line(x, y, x1, y1, w, col([82, 70, 58], [134, 122, 104], rnd())); if (d) for (let i = 0; i < 3; i++) { const t = rr(.35, 1); br(x + (x1 - x) * t, y + (y1 - y) * t, a + rr(-.85, .85), L * rr(.45, .7), w * .6, d - 1); } }; for (const a of [-.4, 0, .42]) br(0, 0, a, 215, 13, 3); });

  // Laub: Zweige mit einzelnen Blättern
  const leaf = (x, y, a, L, w, c, vein, lobes) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0);
    if (lobes) { for (let i = 1; i <= 4; i++) { const t = i / 4.4; g.quadraticCurveTo(w * (1.25 - t * .3), L * (t - .12), w * (.55 - t * .2), L * t); } g.quadraticCurveTo(w * .3, L, 0, L); for (let i = 4; i >= 1; i--) { const t = i / 4.4; g.quadraticCurveTo(-w * (1.3 - t * .3), L * (t + .02), -w * (.5 - t * .15), L * (t - .14)); } }
    else { g.bezierCurveTo(w * 1.1, L * .25, w * .8, L * .7, 0, L); g.bezierCurveTo(-w * .8, L * .7, -w * 1.1, L * .25, 0, 0); }
    g.fill(); line(0, -L * .18, 0, L * .85, 2, vein); g.restore(); };
  const spray = (pal, n, L0, L1, wide, lobes, wood) => {
    const ends = []; for (let i = 0; i < 7; i++) { const a = (i - 3) * .42 + rr(-.12, .12), r = rr(300, 420) * (1 - Math.abs(i - 3) * .09); line(0, 30, Math.sin(a) * r * .8, 30 + Math.cos(a) * r, 6, wood); ends.push([a, r]); }
    for (let i = 0; i < n; i++) { const [a, r] = ends[i % 7], t = Math.sqrt(rr(.04, 1)), x = Math.sin(a) * r * .8 * t + rr(-34, 34), y = 40 + Math.cos(a) * r * t + rr(-28, 28), L = rr(L0, L1), p = pal[rnd() * pal.length | 0], l = lerp(.62, 1.12, i / n) * rr(.88, 1.12); leaf(clamp(x, -200, 200), clamp(y, 50, 440), -a + rr(-1.5, 1.5), L, L * wide, col(p, p, 0, l), col(p, p, 0, l * 1.22), lobes); }
  };
  cell(C.oak, () => spray([[122, 82, 46], [138, 96, 52], [104, 70, 42], [116, 98, 56], [94, 84, 48], [140, 84, 44], [92, 66, 44]], 150, 38, 62, .32, true, 'rgb(70,56,44)'));
  cell(C.beech, () => spray([[150, 116, 58], [138, 98, 50], [128, 110, 58], [160, 128, 66], [108, 100, 54], [126, 82, 44]], 165, 34, 56, .36, false, 'rgb(84,74,62)'));
  cell(C.birch, () => spray([[164, 140, 68], [152, 128, 62], [136, 124, 64], [114, 112, 58], [172, 150, 82]], 170, 25, 42, .42, false, 'rgb(92,78,66)'));
  cell(C.bush, () => spray([[84, 88, 48], [102, 100, 54], [122, 96, 50], [70, 78, 44], [140, 88, 46], [94, 82, 48]], 120, 42, 70, .34, false, 'rgb(78,64,52)'));

  // Halme: gebogene, spitz zulaufende Blätter
  const blade = (x, w, h, bend, c0, c1) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.beginPath(); g.moveTo(x - w / 2, 0); g.quadraticCurveTo(x - w * .35 + bend * .2, h * .6, x + bend, h); g.quadraticCurveTo(x + w * .5 + bend * .2, h * .55, x + w / 2, 0); g.fill(); return [x + bend, h]; };
  const GR = [[104, 104, 58], [120, 112, 66], [88, 96, 52], [138, 122, 76], [104, 90, 54], [80, 92, 50]];
  cell(C.grass, () => { for (let i = 0; i < 34; i++) { const p = GR[rnd() * 6 | 0], x = rr(-150, 150), l = lerp(.7, 1.08, i / 34); blade(x, rr(13, 21), rr(230, 470) * (1 - Math.abs(x) / 420), x * rr(.1, .6) + rr(-50, 50), col(p, p, 0, .55 * l), col(p, p, 0, 1.08 * l)); } });
  cell(C.tall, () => { for (let i = 0; i < 30; i++) { const p = GR[rnd() * 6 | 0], x = rr(-130, 130), l = lerp(.7, 1.05, i / 30); blade(x, rr(11, 17), rr(210, 400), x * rr(.2, .7) + rr(-60, 60), col(p, p, 0, .55 * l), col(p, p, 0, 1.05 * l)); }
    for (let i = 0; i < 8; i++) { const x = rr(-100, 100), b = x * .5 + rr(-30, 30), h = rr(380, 480), [tx, ty] = blade(x, 7, h, b, 'rgb(86,76,48)', 'rgb(136,118,78)'); for (let k = 0; k < 34; k++) { const y = ty - k * 3.6; line(tx - b * k * .004, y, tx - b * k * .004 + rr(-11, 11), y + rr(7, 15), 3, col([128, 108, 70], [160, 138, 96], rnd())); } } });
  cell(C.reed, () => { for (let i = 0; i < 20; i++) { const x = rr(-140, 140), p = i % 3 ? [126, 112, 70] : [98, 100, 56]; blade(x, rr(14, 22), rr(300, 480), x * .5 + rr(-70, 70), col(p, p, 0, .6), col(p, p, 0, 1.12)); }
    for (let i = 0; i < 5; i++) { const x = -90 + i * 44 + rr(-10, 10), h = rr(360, 440), b = rr(-24, 24); line(x, 0, x + b, h, 7, 'rgb(150,134,88)'); line(x + b, h - 12, x + b * 1.1, h + 40, 20, 'rgb(84,56,36)'); } });
  cell(C.fern, () => { line(0, 0, 0, 480, 7, 'rgb(112,88,48)'); for (let i = 0; i < 24; i++) { const t = i / 24, y = 26 + t * 446, L = 215 * Math.pow(1 - t, .75) * smooth(-.1, .22, t) + 10; for (const s of [-1, 1]) { const p = rnd() < .55 ? [132, 112, 52] : rnd() < .5 ? [96, 102, 48] : [154, 104, 50], a = -s * 1.22, L1 = L * rr(.86, 1.05); leaf(0, y, a, L1, 13, col(p, p, 0, rr(.8, 1.1)), col(p, p, 0, .8), false); for (let k = 1; k < 7; k++) { const u = k / 7, X = -Math.sin(a) * L1 * u, Y = y + Math.cos(a) * L1 * u; for (const q of [-1, 1]) leaf(X, Y, a + q * .95, 24 * (1 - u * .6), 6, col(p, p, 0, rr(.85, 1.15)), col(p, p, 0, .9), false); } } } });
  cell(C.litter, () => { const pal = [[150, 92, 44], [172, 122, 54], [122, 78, 42], [186, 146, 70], [104, 74, 46], [140, 104, 58]]; for (let i = 0; i < 58; i++) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * 205, p = pal[rnd() * 6 | 0], L = rr(36, 66); leaf(Math.cos(a) * r, 256 + Math.sin(a) * r, rnd() * TAU, L, L * .36, col(p, p, 0, rr(.62, 1.05)), col(p, p, 0, .7), i % 3 === 0); } });
  cell(C.flower, () => { for (let i = 0; i < 20; i++) { const p = GR[i % 6], x = rr(-120, 120); blade(x, 15, rr(140, 290), x * .6 + rr(-30, 30), col(p, p, 0, .55), col(p, p, 0, .95)); }
    for (let i = 0; i < 9; i++) { const x = rr(-90, 90), [tx, ty] = blade(x, 8, rr(260, 440), x * .8 + rr(-20, 20), 'rgb(80,82,44)', 'rgb(120,118,64)'), p = i % 3 ? [196, 186, 164] : [138, 112, 150]; for (let k = 0; k < 9; k++) leaf(tx, ty, k * TAU / 9, 34, 12, col(p, p, 0, rr(.85, 1.1)), col(p, p, 0, .8), false); g.fillStyle = 'rgb(176,134,56)'; g.beginPath(); g.arc(tx, ty, 11, 0, TAU); g.fill(); } });
  cell(C.sedge, () => { for (let i = 0; i < 44; i++) { const p = [[78, 92, 48], [94, 102, 54], [66, 80, 46], [120, 112, 62]][rnd() * 4 | 0], x = rr(-60, 60), l = lerp(.62, 1.08, i / 44), b = x * rr(1, 2.6) + rr(-30, 30); blade(x, rr(9, 14), rr(260, 470) - Math.abs(b) * .7, clamp(b, -190, 190), col(p, p, 0, .5 * l), col(p, p, 0, 1.1 * l)); } });
  cell(C.straw, () => { for (let i = 0; i < 40; i++) { const p = [[140, 120, 76], [126, 108, 68], [152, 134, 90], [112, 96, 60]][rnd() * 4 | 0], x = rr(-130, 130), l = lerp(.66, 1.05, i / 40); blade(x, rr(7, 13), rr(240, 480), x * rr(.1, .6) + rr(-60, 60), col(p, p, 0, .5 * l), col(p, p, 0, 1.05 * l)); } });
  cell(C.floor, () => { // Waldboden: Nadeln, Zweigstücke, einzelne Blätter
    for (let i = 0; i < 620; i++) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * 215, b = rnd() * TAU, l = rr(8, 20), x = Math.cos(a) * r, y = 256 + Math.sin(a) * r; line(x, y, x + Math.cos(b) * l, y + Math.sin(b) * l, rr(2.5, 4.5), col([70, 48, 30], [150, 106, 62], rnd())); }
    for (let i = 0; i < 9; i++) { const b = rnd() * TAU, x = rr(-130, 130), y = 256 + rr(-130, 130), l = rr(50, 120); line(x, y, x + Math.cos(b) * l * .6, y + Math.sin(b) * l * .6, rr(5, 9), col([66, 54, 42], [112, 96, 76], rnd())); }
    for (let i = 0; i < 12; i++) { const a = rnd() * TAU, r = rnd() * 180, L = rr(34, 54); leaf(Math.cos(a) * r, 256 + Math.sin(a) * r, rnd() * TAU, L, L * .35, col([128, 80, 42], [170, 126, 62], rnd()), 'rgb(90,62,38)', i % 2); } });
  cell(C.herb, () => { for (let i = 0; i < 15; i++) { const x = rr(-60, 60), a = rr(-1, 1), L = rr(230, 380), p = [[92, 98, 50], [112, 104, 54], [136, 100, 52], [78, 88, 46]][rnd() * 4 | 0], l = lerp(.65, 1.1, i / 15); leaf(x, 6, -a * .8, L, L * .15, col(p, p, 0, l), col(p, p, 0, l * 1.25), false); } for (let i = 0; i < 3; i++) { const x = rr(-40, 40), h = rr(380, 460); line(x, 0, x * 1.6, h, 6, 'rgb(106,72,46)'); for (let k = 0; k < 40; k++) { const t = rr(.45, 1); line(x * (1 + .6 * t) + rr(-15, 15), h * t, x * (1 + .6 * t) + rr(-18, 18), h * t + 8, 8, col([92, 56, 36], [140, 92, 56], rnd())); } } });
  cell(C.sprig, () => frond([32, 46, 30], [112, 122, 70], 'rgb(74,58,42)', { n: 8, w: 200, a: .9, nl: 40, gap: 0 })); // kleiner Zweig mit gröberen Nadeln für die feinen Kronenkarten
  cell(C.moss, () => { for (let i = 0; i < 1500; i++) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * 200 * (1 + .12 * Math.sin(a * 5)), x = Math.cos(a) * r, y = 256 + Math.sin(a) * r, b = rnd() * TAU; line(x, y, x + Math.cos(b) * 12, y + Math.sin(b) * 12, rr(5, 9), col([58, 68, 30], [122, 128, 58], rnd() * (1 - r / 420))); } });
  const bark = (x0, w, base, dark, lite, birch) => { g.fillStyle = col(base, base, 0); g.fillRect(x0, 0, w, 512);
    for (let i = 0; i < (birch ? 90 : 520) * w / 512; i++) { const x = x0 + rnd() * w, y = rnd() * 512; if (birch) { line(x, y, x + rr(8, 60), y + rr(-4, 4), rr(2, 8), col(dark, lite, rnd() * .6)); } else { const h = rr(26, 100); line(x, y, x + rr(-7, 7), y + h, rr(3, 10), col(dark, lite, rnd() ** 1.4)); if (i % 2) line(x + 6, y, x + 6, y + h * .8, 3, col(dark, dark, 0, .75)); } } };
  cell(C.bark, () => bark(-256, 512, [106, 92, 77], [62, 52, 44], [144, 128, 110], false));
  cell(C.misc, () => { bark(-256, 256, [186, 180, 166], [58, 52, 48], [200, 196, 184], true);
    g.fillStyle = 'rgb(168,138,98)'; g.fillRect(0, 256, 256, 256); for (let r = 124; r > 4; r -= 8) { g.strokeStyle = col([112, 84, 56], [150, 118, 80], rnd()); g.lineWidth = rr(2, 5); g.beginPath(); g.ellipse(128 + rr(-2, 2), 384, r, r * rr(.94, 1), 0, 0, TAU); g.stroke(); } for (let i = 0; i < 6; i++) { const a = rnd() * TAU; line(128, 384, 128 + Math.cos(a) * 110, 384 + Math.sin(a) * 110, 3, 'rgb(92,68,46)'); }
    g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); });

  // Durchsichtige Bildpunkte bekommen die mittlere Farbe ihrer Zelle, sonst entstehen in der Ferne dunkle Säume
  const im = g.getImageData(0, 0, SIZE, SIZE), px = new Uint32Array(im.data.buffer), d = im.data, out = new Uint8Array(d.buffer);
  for (let c = 0; c < N * N; c++) { const X = c % N * CELL, Y = (c / N | 0) * CELL; if (c > 21) continue; let r = 0, gg = 0, b = 0, n = 0; for (let y = 0; y < CELL; y += 3) for (let x = 0; x < CELL; x += 3) { const i = ((Y + y) * SIZE + X + x) * 4; if (d[i + 3] > 200) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; } }
    n = n || 1; const fill = (r / n * .92 | 0) | (gg / n * .92 | 0) << 8 | (b / n * .92 | 0) << 16; for (let y = 0; y < CELL; y++) { let i = (Y + y) * SIZE + X; for (let x = 0; x < CELL; x++, i++) { const a = px[i] >>> 24; if (a < 90) px[i] = fill | a << 24; } } }
  const t = new THREE.DataTexture(out, SIZE, SIZE, THREE.RGBAFormat); t.encoding = THREE.sRGBEncoding; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; t.name = 'pflanzen'; if (G.SURF && G.SURF.frei) G.SURF.frei(t);
  return atlases[CELL] = t;
}
// Zelle → uv; Bild liegt mit Zeile 0 oben in den Daten, v = 0 ist also oben
const UV = (cell, u, v) => [(cell % N + .012 + u * .976) / N, ((cell / N | 0) + 1 - .008 - v * .98) / N];
const uvOf = (cell, u, v) => cell === 'birchbark' ? UV(C.misc, .02 + u * .46, v) : cell === 'ring' ? UV(C.misc, .51 + u * .47, .51 + v * .47) : cell === 'plain' ? UV(C.misc, .75, .25) : UV(cell, u, v);

// ========== FORMENBAUER ==========
class Form {
  constructor() { this.p = []; this.n = []; this.t = []; this.c = []; this.x = []; this.i = []; }
  get next() { return this.p.length / 3; }
  // Farbe als Faktor, aux = Biegung, Laubanteil, Flattern
  v(p, n, uv, col, bend, leaf, flut) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.t.push(uv[0], uv[1]); if (col.length) this.c.push(...col); else this.c.push(col, col, col); this.x.push(bend, leaf, flut); }
  quad(a, b, c, d) { this.i.push(a, b, c, b, d, c); }
  done() { const g = new THREE.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); f('position', this.p, 3); f('normal', this.n, 3); f('uv', this.t, 2); f('color', this.c, 3); f('aux', this.x, 3); g.setIndex(this.i); return g; }
}
const UP = new V3(0, 1, 0), sideOf = d => { const s = new V3().crossVectors(Math.abs(d.y) > .95 ? new V3(1, 0, 0) : UP, d); return s.normalize(); };
// Runder Ast entlang einer Punktliste
function tube(f, pts, rad, sides, cell, o = {}) {
  const start = f.next, col = o.col ?? 1;
  pts.forEach((p, i) => { const d = (pts[i + 1] || p).clone().sub(pts[i - 1] || p).normalize(), s = sideOf(d), u = new V3().crossVectors(d, s);
    for (let k = 0; k <= sides; k++) { const a = k / sides * TAU, n = s.clone().multiplyScalar(Math.cos(a)).addScaledVector(u, Math.sin(a)), r = rad[i] * (o.lump ? 1 + Math.sin(a * 3 + i * 1.3) * o.lump * (i ? .5 : 1) : 1); f.v(p.clone().addScaledVector(n, r), n, uvOf(cell, k / sides, i % 2 ? .97 : .03), o.shade ? o.shade(p, n, i) : col, o.bend ? o.bend(p) : 0, 0, 0); } });
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < sides; k++) { const a = start + i * (sides + 1) + k; f.quad(a, a + 1, a + sides + 1, a + sides + 2); }
  if (o.cap) for (const e of o.cap === 2 ? [0, pts.length - 1] : [pts.length - 1]) { const p = pts[e], d = (pts[1].clone().sub(pts[0])).normalize().multiplyScalar(e ? 1 : -1), s = sideOf(d), u = new V3().crossVectors(d, s), c = f.next; f.v(p, d, uvOf('ring', .5, .5), .85, 0, 0, 0); for (let k = 0; k <= sides; k++) { const a = k / sides * TAU; f.v(p.clone().addScaledVector(s, Math.cos(a) * rad[e]).addScaledVector(u, Math.sin(a) * rad[e]), d, uvOf('ring', .5 + Math.cos(a) * .48, .5 + Math.sin(a) * .48), .8, 0, 0, 0); } for (let k = 1; k <= sides; k++) f.i.push(c, c + k, c + k + 1); }
}
// Blattkarte: at(s) Mittellinie, side Querrichtung, fold senkt die Ränder, normal(p) weiche Normale
function card(f, cell, at, side, width, o) {
  const start = f.next, cols = o.fold ? [-1, 0, 1] : [-1, 1], m = o.segs || 1;
  for (let j = 0; j <= m; j++) { const s = j / m, c = at(s); for (const k of cols) { const p = c.clone().addScaledVector(side, k * width / 2); if (k && o.fold) p.addScaledVector(o.up || UP, -o.fold * width * (.35 + s * .65)); f.v(p, o.normal(p, s), uvOf(cell, k / 2 + .5, s), o.shade(p, s), o.bend(p, s), o.leaf ?? 1, (o.flut ?? .012) * s); } }
  const w = cols.length; for (let j = 0; j < m; j++) for (let k = 0; k < w - 1; k++) { const a = start + j * w + k; f.quad(a, a + 1, a + w, a + w + 1); }
}

// Rinde mit Moos: unten und auf der sonnenabgewandten Seite
const mossy = (p, n, base, k) => { const m = LOOK.moss * smooth(.35, .75, G.noise(p.x * 7 + p.z * 5 + 9, p.y * 3.1) * .7 + (n.z * .6 + n.x * .35) * .35 + Math.max(0, n.y) * .5) * smooth(1.9, .1, p.y); return [.62, .92, .34].map((v, i) => k * lerp(base[i], v, m)); };

// ---------- Fichte und Tanne: Astquirle aus gefalteten, hängenden Fächern ----------
function conifer(o) {
  const f = new Form(), rnd = G.mulberry(o.seed), rr = (a, b) => a + rnd() * (b - a), H = o.h, bend = p => .07 * Math.max(0, p.y / H) ** 2, lean = y => new V3(Math.sin(y * .9 + o.seed) * .03 * y, y, Math.cos(y * .7 + o.seed) * .025 * y);
  const tp = []; for (let i = 0; i <= o.tseg; i++) tp.push(lean(-.25 + (H * .96 + .25) * i / o.tseg)); tube(f, tp, tp.map((p, i) => i ? .012 + o.trunk * (1 - i / o.tseg) ** .8 : o.trunk * 1.5), o.tsides, C.bark, { bend, shade: (p, n) => mossy(p, n, [1, 1, 1], lerp(1, .62, smooth(.1, o.y0 + .5, p.y))) });
  let turn = rnd() * TAU;
  for (let w = 0; w < o.whorls; w++) {
    const t = w / (o.whorls - 1), y = o.y0 + (H * .95 - o.y0) * Math.pow(t, .92), n = Math.max(3, Math.round(o.per * (1 - t * .35))), base = o.r * Math.pow(1 - t, o.taper) * (t < .12 ? .82 : 1) + (o.top || .1); turn += 1.1;
    for (let k = 0; k < n; k++) {
      if (rnd() < o.gap) continue;
      const a = turn + (k + rr(-.22, .22)) / n * TAU, L = base * rr(.74, 1.18), rise = lerp(o.low, .62, t * t) + rr(-.1, .1), drop = o.droop * (1 - t * .7), dir = new V3(Math.cos(a), 0, Math.sin(a)), side = new V3(-dir.z, rr(-.18, .18), dir.x).normalize(), root = lean(y + rr(-.06, .06)), k0 = rr(.86, 1.1);
      card(f, rnd() < o.mix ? o.cell2 : o.cell, s => root.clone().addScaledVector(dir, L * s * (1 - .1 * s)).add(new V3(0, L * (rise * s - drop * s * s + drop * .42 * s * s * s), 0)), side, L * o.wide * rr(.9, 1.1), {
        segs: o.segs, fold: o.fold, bend, flut: .014, leaf: .5,
        normal: (p, s) => new V3(p.x - root.x, 0, p.z - root.z).multiplyScalar(1 / (L + .01)).add(new V3(0, .5 + t * .25, 0)).addScaledVector(dir, .15).normalize(),
        shade: (p, s) => k0 * lerp(.26, 1.08, smooth(-.05, .95, s)) * lerp(.72, 1.05, t),
      });
      // feine Seitenzweige: kleine Karten, die beidseitig aus dem Fächer hängen und ihm Dicke geben
      for (let q = 0; q < (o.twigs || 0); q++) {
        const s0 = lerp(.3, .98, (q + rnd() * .7) / o.twigs), sg = q % 2 ? 1 : -1, r0 = root.clone().addScaledVector(dir, L * s0 * (1 - .1 * s0)).add(new V3(0, L * (rise * s0 - drop * s0 * s0 + drop * .42 * s0 ** 3), 0)).addScaledVector(side, sg * L * .06 * rnd());
        const d = dir.clone().multiplyScalar(rr(.5, 1)).addScaledVector(side, sg * rr(.35, 1)).add(new V3(0, rr(-.75, .12), 0)).normalize(), l = Math.min(.44, L * rr(.34, .5)) + .06, sd = sideOf(d).applyAxisAngle(d, rr(-.9, .9)), k1 = k0 * lerp(.55, 1.12, s0) * rr(.85, 1.15) * lerp(.76, 1.05, t);
        card(f, C.sprig, u => r0.clone().addScaledVector(d, l * u).add(new V3(0, -.18 * l * u * u, 0)), sd, l * .8, { segs: 1, bend, flut: .022, leaf: .5, normal: p => new V3(p.x - root.x, 0, p.z - root.z).multiplyScalar(1 / (L + .01)).add(new V3(0, .45 + t * .25, 0)).addScaledVector(d, .35).normalize(), shade: (p, u) => k1 * lerp(.7, 1.1, u) });
      }
    }
  }
  for (const a of o.segs > 1 ? [0, 1.05, 2.1] : [0, 1.57]) { const r = lean(H * .86), s = new V3(Math.cos(a), 0, Math.sin(a)); card(f, o.cell, u => r.clone().add(new V3(0, H * .17 * u, 0)), s, H * .06, { bend, leaf: .5, normal: () => new V3(0, 1, 0), shade: () => .8 }); }
  return f.done();
}

// ---------- Laubbaum und Kiefer: verzweigtes Astwerk, Blattbüschel an den Enden ----------
function broadleaf(o) {
  const f = new Form(), rnd = G.mulberry(o.seed), rr = (a, b) => a + rnd() * (b - a), H = o.h, bend = p => .06 * Math.max(0, p.y / H) ** 2, tips = [], bark = o.bark || C.bark, tone = o.wood || [1, 1, 1], WHITE = [1, 1, 1], wood = (p, n) => mossy(p, n, WHITE.map((v, i) => lerp(v, tone[i], smooth(.6, 2, p.y))), lerp(1, .66, smooth(o.clear * .8, o.clear + .8, p.y)));
  const grow = (p, d, L, r, depth) => {
    const n = depth === 0 ? 5 : 3, pts = [p], dir = d.clone(), step = L / (n - 1); for (let i = 1; i < n; i++) { dir.add(new V3(rr(-1, 1), rr(-.5, .7), rr(-1, 1)).multiplyScalar(o.crook)).normalize(); pts.push(pts[i - 1].clone().addScaledVector(dir, step)); }
    const rad = pts.map((_, i) => Math.max(.007, r * (1 - i / (n - 1) * (depth ? .62 : .5)))); if (!depth) rad[0] *= 1.55;
    if (depth <= o.woodDepth) tube(f, pts, rad, Math.max(3, o.sides - depth * 2), bark, { bend, shade: wood, lump: depth ? 0 : .08 });
    const end = pts[n - 1], at = t => { const u = t * (n - 1), i = Math.min(n - 2, u | 0); return pts[i].clone().lerp(pts[i + 1], u - i); };
    if (depth === 2) { tips.push([end, dir.clone()]); tips.push([at(.55), dir.clone()]); tips.push([at(.15), dir.clone()]); return; }
    const kids = depth ? 3 : o.limbs, a0 = rnd() * TAU;
    for (let i = 0; i < kids; i++) { const t = depth ? lerp(.4, 1, (i + 1) / kids) : lerp(o.clear / o.stem, 1, (i + rr(.1, .6)) / kids), a = a0 + i * 2.4 + rr(-.3, .3), out = new V3(Math.cos(a), 0, Math.sin(a)), nd = depth ? dir.clone().multiplyScalar(.75).addScaledVector(out, .75).add(new V3(0, rr(-.1, .35), 0)) : out.multiplyScalar(o.spread).add(new V3(0, lerp(.35, 1.15, t), 0)); grow(at(Math.min(1, t)), nd.normalize(), (depth ? L * .62 : o.limb * lerp(1.12, .8, i / kids)) * rr(.8, 1.15), rad[Math.min(n - 1, Math.round(t * (n - 1)))] * (depth ? .66 : .6), depth + 1); }
    if (!depth) grow(end, new V3(rr(-.2, .2), 1, rr(-.2, .2)).normalize(), o.limb * .8, rad[n - 1] * .8, 1);
  };
  grow(new V3(0, -.22, 0), new V3(rr(-.08, .08), 1, rr(-.08, .08)).normalize(), o.stem + .22, o.trunk, 0);
  if (!o.cell && o.cell !== 0) { for (const [p, d] of tips) if (rnd() < .8) card(f, C.twig, s => p.clone().addScaledVector(d, -.05 + s * rr(.4, .42)), sideOf(d), .4, { bend, leaf: 0, normal: () => d.clone().add(UP).normalize(), shade: () => .8 }); return f.done(); }
  const box = new THREE.Box3(); for (const [p] of tips) box.expandByPoint(p); const mid = box.getCenter(new V3()), half = box.getSize(new V3()).multiplyScalar(.5).addScalar(.28);
  for (let q = 0; q < tips.length; q += o.stride || 1) { const [p, d] = tips[q]; for (let k = 0; k < o.cards; k++) {
    const dir = d.clone().multiplyScalar(.7).add(new V3(rr(-1, 1), rr(-.55, .8), rr(-1, 1))).normalize(), side = sideOf(dir).applyAxisAngle(dir, rr(-1.2, 1.2)), S = o.leaf * rr(.8, 1.2), root = p.clone().addScaledVector(dir, -S * .3).add(new V3(rr(-1, 1), rr(-.7, .7), rr(-1, 1)).multiplyScalar(o.loose ?? .16)), nn = new V3().crossVectors(dir, side), k0 = rr(.84, 1.12);
    card(f, o.cell, s => root.clone().addScaledVector(dir, S * s).addScaledVector(nn, -.12 * S * Math.sin(s * PI)), side, S, { bend, segs: o.segs || 1, flut: .03,
      normal: p => { const n = new V3((p.x - mid.x) / half.x, (p.y - mid.y) / half.y + .35, (p.z - mid.z) / half.z); return n.normalize(); },
      shade: p => { const q = Math.hypot((p.x - mid.x) / half.x, (p.y - mid.y) / half.y, (p.z - mid.z) / half.z); return k0 * lerp(.38, 1.06, smooth(.25, 1, q)) * lerp(.72, 1.05, smooth(-1, .6, (p.y - mid.y) / half.y)); } }); } }
  return f.done();
}

// ---------- Kleines ----------
const crossed = (cell, n, w, h, lean, o = {}) => { const f = new Form(); for (let i = 0; i < n; i++) { const a = i / n * PI + .3, s = new V3(Math.cos(a), 0, Math.sin(a)), q = new V3(-s.z, 0, s.x).multiplyScalar((i % 2 ? 1 : -1) * lean); card(f, cell, t => q.clone().multiplyScalar(t * t * h + .12 * w).add(new V3(0, h * t - .015, 0)), s, w, { segs: o.segs || 1, bend: (p, t) => t * t * (o.bend || .03), flut: .008, normal: (p, t) => new V3(p.x * .7, 1, p.z * .7).normalize(), shade: (p, t) => lerp(.55, 1.08, t) }); } return f.done(); };
const fernForm = () => { const f = new Form(), rnd = G.mulberry(5); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + rnd() * .4, d = new V3(Math.cos(a), 0, Math.sin(a)), L = .62 + rnd() * .3, u = .85 + rnd() * .4; card(f, C.fern, s => d.clone().multiplyScalar(L * s).add(new V3(0, L * (u * s - 1.0 * s * s), 0)), new V3(-d.z, 0, d.x), L * .42, { segs: 3, fold: .12, bend: (p, s) => s * .015, normal: p => new V3(p.x * .8, 1, p.z * .8).normalize(), shade: (p, s) => lerp(.35, 1.1, s) }); } return f.done(); };
const bushForm = () => { const f = new Form(), rnd = G.mulberry(8), rr = (a, b) => a + rnd() * (b - a); const put = (cell, y, L, lv) => { const a = rnd() * TAU, d = new V3(Math.cos(a) * rr(.4, 1), rr(.35, 1.1), Math.sin(a) * rr(.4, 1)).normalize(), s = sideOf(d).applyAxisAngle(d, rr(-1, 1)), r = new V3(d.x * y, y * .7, d.z * y); card(f, cell, t => r.clone().addScaledVector(d, L * t).add(new V3(0, -.12 * t * t, 0)), s, L, { bend: p => p.y * .02, leaf: lv, normal: p => new V3(p.x, p.y * .9 + .25, p.z).normalize(), shade: p => lerp(.32, 1.08, smooth(.1, .85, p.length())) }); }; for (let i = 0; i < 5; i++) put(C.twig, .02, .85, 0); for (let i = 0; i < 26; i++) put(C.bush, rr(.05, .42), rr(.42, .6), 1); return f.done(); };
const litterForm = (cell = C.litter, hump = .03) => { const f = new Form(); card(f, cell, s => new V3(0, .012 + hump * Math.sin(s * PI), s - .5), new V3(1, 0, 0), 1, { segs: 2, fold: hump / 2, bend: () => 0, flut: 0, normal: () => UP, shade: () => .92 }); return f.done(); };
const logForm = () => { const f = new Form(), P = [[-1, .1, 0], [-.5, .13, .05], [0, .12, .02], [.5, .11, -.05], [1, .07, -.02]].map(a => new V3(...a)); const moss = (p, n) => n.y > .35 ? [.78, .95, .5] : [.72, .7, .66]; tube(f, P, [.15, .14, .13, .115, .1], 9, C.bark, { shade: moss, lump: .06, cap: 2 }); tube(f, [new V3(-.2, .15, 0), new V3(-.1, .32, .2), new V3(.05, .42, .36)], [.05, .035, .015], 5, C.bark, { col: .8 }); tube(f, [new V3(.45, .12, 0), new V3(.62, .2, -.22), new V3(.7, .22, -.42)], [.04, .03, .012], 5, C.bark, { col: .8 }); return f.done(); };
const stumpForm = () => { const f = new Form(); tube(f, [[-.05, 1.75], [.04, 1.35], [.13, 1.05], [.3, .95]].map(a => new V3(0, a[0], 0)), [.36, .27, .21, .19], 11, C.bark, { lump: .13, cap: 1, shade: (p, n) => p.y < .1 ? [.6, .72, .42] : .85 }); return f.done(); };
const shroomForm = () => { const f = new Form(); [[0, 0, 1], [.13, .05, .7], [-.09, .11, .8], [.04, -.12, .55]].forEach(([x, z, s], i) => { const c = i % 2 ? [.42, .24, .12] : [.5, .3, .15], at = (y) => new V3(x, y * s, z); tube(f, [at(-.02), at(.07), at(.13)], [.022 * s, .018 * s, .016 * s], 6, 'plain', { col: [.62, .55, .42] }); tube(f, [at(.115), at(.13), at(.165), at(.19), at(.198)], [.075 * s, .082 * s, .062 * s, .03 * s, .001], 9, 'plain', { col: c }); }); return f.done(); };

// ========== MATERIAL ==========
function makeMaterial(U, X, px) {
  const SIZE = px * N, map = atlas(px), VPARS = 'attribute vec3 aux; uniform float uT, uSway, uBreeze;\n', WIND = `#include <begin_vertex>
    #ifdef USE_INSTANCING
    { vec4 ip = instanceMatrix * vec4(0., 0., 0., 1.); float ph = ip.x * .7 + ip.z * .45, gust = .3 + .7 * smoothstep(-.3, 1., sin(uT * .9 - ip.x * .42 + ip.z * .2 + sin(ip.z * .5 + ip.x * .13) * 1.3)) * (.6 + .4 * sin(uT * .23 + ip.z * .1));
      float omen = uSway * smoothstep(-9., -1.5, ip.x) * (1. - smoothstep(4., 9., ip.x)) * 2.6;
      vGust = smoothstep(.45, 1., gust) * uBreeze * smoothstep(.012, .02, aux.x) * step(position.y, .8);
      vec3 w = aux.x * (gust + omen) * vec3(.7 + sin(uT * 1.35 + ph), 0., .55 * sin(uT * 1.1 + ph * 1.4)) + aux.z * (gust + omen * .4) * vec3(sin(uT * 4.1 + position.y * 7. + ph), sin(uT * 3.3 + position.x * 8. + ph), sin(uT * 3.7 + position.z * 8.));
      transformed += uBreeze * w * mat3(instanceMatrix) / dot(instanceMatrix[1].xyz, instanceMatrix[1].xyz); }
    #endif`;
  const ALPHA = `#ifdef USE_MAP
      vec4 texelColor = texture2D(map, vUv); vec2 dx = dFdx(vUv) * ${SIZE}., dy = dFdy(vUv) * ${SIZE}.; float mip = max(0., .5 * log2(max(dot(dx, dx), dot(dy, dy)))); texelColor.a *= 1. + mip * .2;`; // in der Ferne nicht ausdünnen
  const mat = new THREE.MeshStandardMaterial({ map, vertexColors: true, side: THREE.DoubleSide, alphaTest: .42, roughness: .92, metalness: 0 }); mat.name = 'pflanzen'; mat.alphaToCoverage = true;
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, X.uniforms || {});
    s.vertexShader = VPARS + 'varying float vGust; varying vec3 vW; varying float vLeaf;\n' + s.vertexShader.replace('#include <begin_vertex>', WIND)
      .replace('#include <color_vertex>', `vColor = color; vLeaf = aux.y;
        #ifdef USE_INSTANCING_COLOR
          vColor.xyz *= mix(vec3(1.), instanceColor.xyz, .25 + .75 * aux.y);
        #endif`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 wq = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          wq = instanceMatrix * wq;
        #endif
        vW = (modelMatrix * wq).xyz;`);
    s.fragmentShader = `varying vec3 vW; varying float vLeaf, vGust; uniform float uT;
      float nH(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.y * 7.31); }
      float nV(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(nH(i), nH(i + vec2(1, 0)), f.x), mix(nH(i + vec2(0, 1)), nH(i + vec2(1, 1)), f.x), f.y); }
      ${X.pars || ''}\n` + s.fragmentShader
      .replace('#include <map_fragment>', ALPHA + `
        texelColor = mapTexelToLinear(texelColor); diffuseColor *= texelColor;
        #endif`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= ${LOOK.light.toFixed(2)} * (.82 + .36 * nV(vW.xz * 2.3 + vW.y * 2.)) * (1. + ${LOOK.sheen.toFixed(2)} * vGust); ${X.color || ''}`)
      .replace('#include <alphatest_fragment>', `if (diffuseColor.a < .42) discard; diffuseColor.a = clamp((diffuseColor.a - .42) / max(fwidth(diffuseColor.a), .001) + .5, 0., 1.);`)
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 geometryNormal = normal;\n if (vLeaf < .3) { float hh = dot(texture2D(map, vUv).rgb, vec3(.33)) * .035; vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), nR1 = cross(sy, normal), nR2 = cross(normal, sx); float de = dot(sx, nR1); normal = normalize(abs(de) * normal - sign(de) * (dFdx(hh) * nR1 + dFdy(hh) * nR2)); }') // Relief für Rinde; gewölbte Normalen gelten für beide Seiten
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.directSpecular *= .25; reflectedLight.indirectSpecular *= .35; // kein weißer Schleier auf Laub
        #if NUM_DIR_LIGHTS > 0
        { vec3 L = directionalLights[0].direction; float back = max(0., -dot(normal, L)) * .45 + pow(max(0., dot(-geometry.viewDir, L)), 3.) * .9; reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * vec3(1.15, 1.05, .6) * back * vLeaf * vColor.g * ${LOOK.translucent.toFixed(2)}; }
        #endif`)
      .replace('#include <fog_fragment>', (X.fog || '') + '\n#include <fog_fragment>');
    if (G.SURF && G.SURF.lightShadow) s.fragmentShader = G.SURF.lightShadow(s.fragmentShader, 4, 6);
  };
  mat.customProgramCacheKey = () => 'natur' + px;
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: .42 });
  depth.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = VPARS + 'varying float vGust;\n' + s.vertexShader.replace('#include <begin_vertex>', WIND); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', ALPHA + ' diffuseColor *= texelColor;\n#endif'); };
  depth.customProgramCacheKey = () => 'natur-tiefe' + px;
  return { mat, depth };
}

// ========== STANDORTE (wie bisher in models-world.js) ==========
const WALL = [[22.2, -2.3], [25.4, -3.4], [29, -2.2], [29.3, 8.9], [25.8, 11], [22.2, 10.7]];
const FIELDS = [[36.6, 14.4, 5, 4, .12], [19.4, -9.2, 3.8, 4.6, -.25], [41, .5, 4, 5, .1], [31.8, -12.4, 4, 2.6, .3], [12.5, 20, 7, 3.4, .06]];
const HOUSES = [[21.6, -4.2], [24.8, -6.3], [27.9, -6.9], [22.6, -8.2], [35, -2.4], [35, 2], [35, 6.4], [38, 4], [37.6, -4.8], [35.2, 10.4], [26.4, 18.2], [31.2, -8]];
const LONE = [[-1.6, 16.2, 1], [1.4, 18.2, 1.1], [7.2, 18.4, 1], [18.2, 18.6, 1.15], [22.6, 18, .9], [29.6, 17.6, 1.1], [33, 18.4, 1.2], [38.6, 9.6, 1.2], [19.2, -2.7, .85], [33.8, -9.4, 1], [33.6, -5.4, 1.15], [25.8, -9.6, 1.2], [36.4, .2, 1], [38.2, 7.4, 1.1], [20.2, -11.6, 1.2], [28.4, -10.4, 1.1], [-.9, -1.4, .9], [16.9, -1.9, .8]];

G.buildNature = ctx => G.amStueck(G.naturSchritte(ctx)); // Schritte: js/math.js
G.naturSchritte = function* (ctx) {
  const t0 = performance.now(), { ground, pathDist, laneDist } = ctx, W = G.CFG.W, H = G.CFG.H, slope = ctx.slope || G.slope, OX = ctx.OX ?? G.GATE.x - 21.2, OZ = ctx.OZ ?? G.GATE.z - 4.5, noise = G.noise;
  const rng = G.mulberry(20451), rr = (a, b) => a + rng() * (b - a);
  const calm = !!(globalThis.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const U = { uT: ctx.TIME || { value: 0 }, uSway: { value: 0 }, uBreeze: { value: calm ? 0 : LOOK.wind } };
  const { mat, depth } = makeMaterial(U, ctx.shade || {}, (LEVEL[ctx.quality] || LEVEL.hoch).px), group = new THREE.Group(); group.name = 'natur';

  // ---------- Sperrflächen ----------
  const inYard = (x, z) => { x -= OX; z -= OZ; let c = false; for (let i = 0, j = 5; i < 6; j = i++) { const a = WALL[i], b = WALL[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const KO = ctx.KO, BOX = ctx.BOX;
  const nearCastle = KO ? ctx.nearCastle : (x, z) => x > W - .4 && x < 32.4 && z > -2.4 && z < 14 && (inYard(x, z) || inYard(x + .8, z) || inYard(x - .8, z) || inYard(x, z + .8) || inYard(x, z - .8) || x < W + .8 && Math.abs(z - G.GATE.z) < 2);
  const fieldAt = KO ? () => false : (x, z) => FIELDS.some(f => { const c = Math.cos(f[4]), s = Math.sin(f[4]), dx = x - f[0], dz = z - f[1]; return Math.abs(dx * c - dz * s) < f[2] / 2 + .2 && Math.abs(dx * s + dz * c) < f[3] / 2 + .2; });
  const built = KO ? () => false : (x, z, m) => HOUSES.some((h, i) => { const dx = x - h[0], dz = z - h[1], r = m + (i === 11 ? 1 : 0); return dx * dx + dz * dz < r * r; });
  const stream = ctx.stream || ((x, z) => Math.abs(x - G.streamX(z))), more = ctx.blocked || (() => false);
  const GX = -8, GZ = -9, GS = .25, NX = 201, NZ = 129, way = new Float32Array(NX * NZ); if (!KO) for (let j = 0, n = 0; j < NZ; j++) for (let i = 0; i < NX; i++, n++) { const x = GX + i * GS, z = GZ + j * GS; way[n] = Math.min(pathDist(x, z), laneDist(x, z)); }
  const wayDist = KO ? pathDist : (x, z) => { const u = (x - GX) / GS, v = (z - GZ) / GS, i = u | 0, j = v | 0; if (u < 0 || v < 0 || i >= NX - 1 || j >= NZ - 1) return Math.min(pathDist(x, z), laneDist(x, z)); const f = u - i, g = v - j, n = j * NX + i; return (way[n] * (1 - f) + way[n + 1] * f) * (1 - g) + (way[n + NX] * (1 - f) + way[n + NX + 1] * f) * g; };
  const karg = ctx.karg || (() => 0), kahl = (x, z, k = 1) => { const a = karg(x, z); return a > 0 && noise(x * 1.9 + 33, z * 1.9 + 5) < a * k; }; // hohe Berge (models-world.js): oben wächst nur noch wenig
  const eben = (x, z) => slope(x, z) < .6 && !karg(x, z) && [[.5, 0], [-.5, 0], [0, .5], [0, -.5]].every(([a, b]) => Math.abs(ground(x + a, z + b) - ground(x, z)) < .35); // Platz für liegende Stämme und Stümpfe, nicht an Felswänden
  const free = (x, z, m) => wayDist(x, z) > m && stream(x, z) > .8 && !nearCastle(x, z) && !built(x, z, 1.45) && !fieldAt(x, z) && !G.ROCKS.some(k => (x - k[0] - .5) ** 2 + (z - k[1] - .5) ** 2 < .42) && !more(x, z) && !kahl(x, z, .85);

  // ---------- Instanzen ----------
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E = new THREE.Euler(), p3 = new V3(), s3 = new V3(), c3 = new THREE.Color(), meshes = [];
  // Koop: je Kartenkachel ein eigenes Netz, damit nur gezeichnet wird, was im Bild (oder im Schattenausschnitt) liegt
  const inst = (name, forms, list, o = {}) => {
    const part = G.BILD ? G.BILD.menge[name] : 1; if (part < 1 && name !== 'schilf') list = list.slice(0, Math.round(list.length * part)); // Listen sind zufällig gemischt
    if (!KO) return inst1(name, forms, list, o); const L = 19, tiles = new Map(); for (const a of list) { const k = Math.floor(a.x / L) * 100 + Math.floor(a.z / L); (tiles.get(k) || tiles.set(k, []).get(k)).push(a); }
    for (const l of tiles.values()) { const m = inst1(name, forms, l, o), b = new THREE.Box3(); for (const a of l) b.expandByPoint(p3.set(a.x, ground(a.x, a.z), a.z)); b.min.y -= 1; b.expandByScalar(2); b.max.y += 7; const s = b.getBoundingSphere(new THREE.Sphere()); m.frustumCulled = true; tileBounds(m, s); }
  };
  const tileBounds = (m, s) => { m.userData.ball = s; for (const g of meshes[meshes.length - 1].forms) if (!g.boundingSphere) g.computeBoundingSphere(); // three r128 nimmt die Kugel der Form: je Netz eine flache Kopie mit eigener Kugel
    const e = meshes[meshes.length - 1]; e.forms = e.forms.map(g => { const c = new THREE.BufferGeometry(); for (const k in g.attributes) c.setAttribute(k, g.attributes[k]); c.setIndex(g.index); c.boundingSphere = s; return c; }); m.geometry = e.forms[0]; };
  const inst1 = (name, forms, list, o = {}) => {
    if (!list.length) return; const m = new THREE.InstancedMesh(forms[0], mat, list.length); m.name = 'natur-' + name; m.frustumCulled = false; m.castShadow = !!o.shadow; m.receiveShadow = true; m.customDepthMaterial = depth;
    list.forEach((a, i) => { E.set(a.rx || 0, a.ry || 0, a.rz || 0); Q.setFromEuler(E);
      if (o.lay) { const e = .25, nx = ground(a.x - e, a.z) - ground(a.x + e, a.z), nz = ground(a.x, a.z - e) - ground(a.x, a.z + e); Q.premultiply(Q2.setFromUnitVectors(UP, p3.set(nx, 2 * e, nz).normalize())); }
      const w = a.s * (a.w || 1); M.compose(p3.set(a.x, (a.y ?? ground(a.x, a.z)) + (o.lift || 0) - (o.sink || 0) * a.s, a.z), Q, s3.set(w, a.s * (a.h || 1), w)); m.setMatrixAt(i, M); m.setColorAt(i, c3.setRGB(...(a.c || [1, 1, 1]))); });
    m.updateMatrix(); m.matrixAutoUpdate = false; group.add(m); meshes.push({ m, forms, full: list.length, thin: !!o.thin }); return m;
  };

  // ---------- Bäume ----------
  yield; const spruce = [
    conifer({ seed: 3, h: 4.7, r: 1.08, y0: .5, whorls: 21, per: 8, taper: .86, trunk: .1, tseg: 9, tsides: 12, cell: C.spruce, cell2: C.fir, mix: .12, gap: .06, low: -.02, droop: .64, wide: .66, segs: 3, fold: .16, twigs: 8 }),
    conifer({ seed: 3, h: 4.7, r: 1.12, y0: .55, whorls: 15, per: 7, taper: .86, trunk: .1, tseg: 5, tsides: 7, cell: C.spruce, cell2: C.fir, mix: .12, gap: .05, low: -.02, droop: .62, wide: .72, segs: 2, fold: .16 }),
    conifer({ seed: 3, h: 4.7, r: 1.14, y0: .5, whorls: 10, per: 6, taper: .86, trunk: .1, tseg: 2, tsides: 4, cell: C.spruce, cell2: C.fir, mix: .12, gap: .03, low: -.1, droop: .4, wide: .86, segs: 1, fold: .16 }),
    conifer({ seed: 3, h: 4.7, r: 1.12, y0: .4, whorls: 9, per: 5, taper: .86, trunk: .1, tseg: 1, tsides: 3, cell: C.spruce, cell2: C.fir, mix: 0, gap: 0, low: -.2, droop: .3, wide: 1.05, segs: 1, fold: 0 })];
  yield; const slim = [
    conifer({ seed: 11, top: .17, h: 5.3, r: .8, y0: .85, whorls: 24, per: 7, taper: .7, trunk: .1, tseg: 9, tsides: 12, cell: C.fir, cell2: C.twig, mix: .06, gap: .1, low: -.18, droop: .5, wide: .74, segs: 3, fold: .18, twigs: 7 }),
    conifer({ seed: 11, top: .17, h: 5.3, r: .86, y0: .8, whorls: 21, per: 6, taper: .7, trunk: .1, tseg: 5, tsides: 7, cell: C.fir, cell2: C.twig, mix: .07, gap: .1, low: -.18, droop: .5, wide: .8, segs: 2, fold: .18 }),
    conifer({ seed: 11, top: .17, h: 5.3, r: .9, y0: .8, whorls: 15, per: 5, taper: .7, trunk: .1, tseg: 2, tsides: 4, cell: C.fir, cell2: C.twig, mix: .04, gap: .05, low: -.3, droop: .3, wide: .98, segs: 1, fold: .18 }),
    conifer({ seed: 11, top: .17, h: 5.3, r: .9, y0: .7, whorls: 11, per: 4, taper: .7, trunk: .1, tseg: 1, tsides: 3, cell: C.fir, cell2: C.fir, mix: 0, gap: 0, low: -.35, droop: .2, wide: 1.2, segs: 1, fold: 0 })];
  const PINE = { seed: 21, h: 4.9, stem: 3.7, clear: 2.35, limbs: 7, limb: .95, spread: 1.05, trunk: .115, crook: .16, cell: C.pine, leaf: .62, wood: [1.5, .98, .7] };
  const OAK = { seed: 31, h: 3.3, stem: 1.75, clear: .8, limbs: 6, limb: 1.0, spread: .95, trunk: .15, crook: .24, cell: C.oak, leaf: .6 };
  const BEECH = { seed: 47, h: 3.7, stem: 2.1, clear: .95, limbs: 7, limb: .95, spread: .7, trunk: .115, crook: .15, cell: C.beech, leaf: .58, wood: [1.15, 1.12, 1.1] };
  const BIRCH = { seed: 58, h: 3.8, stem: 2.6, clear: 1.1, limbs: 8, limb: .72, spread: .55, trunk: .075, crook: .13, cell: C.birch, leaf: .5, bark: 'birchbark' };
  const DEAD = { seed: 64, h: 3.4, stem: 2.4, clear: .9, limbs: 6, limb: .8, spread: .8, trunk: .12, crook: .3, cell: null, wood: [1.25, 1.2, 1.15] };
  const BI = G.BILD || null; if (BI && BI.formen) BI.formen({ PINE, OAK, BEECH, BIRCH, DEAD }); // Schauplatz: js/orte-bild.js
  const lods = o => [broadleaf({ ...o, sides: 12, woodDepth: 2, cards: 7, leaf: o.leaf * .7, segs: 2 }), broadleaf({ ...o, sides: 8, woodDepth: 2, cards: 3, leaf: o.leaf * .9 }), broadleaf({ ...o, sides: 5, woodDepth: 1, cards: 2, stride: 2, leaf: o.leaf * 1.25 }), broadleaf({ ...o, sides: 4, woodDepth: 0, cards: 1, stride: 2, leaf: o.leaf * 1.6 })];
  const KIND = { spruce, slim }; for (const [k, o] of Object.entries({ pine: PINE, oak: OAK, beech: BEECH, birch: BIRCH })) { yield; KIND[k] = lods(o); } yield; KIND.dead = [10, 7, 4].map((n, i) => broadleaf({ ...DEAD, sides: n, woodDepth: i < 2 ? 2 : 1, cards: 1 }));
  const trees = Object.fromEntries(Object.keys(KIND).map(k => [k, [[], [], []]])), stand = []; // stand: Stämme am sichtbaren Rand, für Laub und Unterholz
  const NEEDLE = { spruce: 1, slim: 1, pine: 1 };
  const plant = (kind, x, z, s, o = {}) => {
    const pr = KO ? G.prog(x, z) : 0, far = KO ? G.reach(x, z) : 0, hero = KO ? false : x > -3.4 && x < 27 && z > -5 && z < 20, mid = KO ? pr > -4 && far > -4 : x > -9 && x < 34 && z > -10 && z < 22, L = KIND[kind].length, lod = Math.min(L - 1, hero ? 0 : mid ? 1 : 2), sh = rr(.78, 1.16), w = rr(-.1, .14), a = rng();
    trees[kind][lod].push({ x, z, s, w: rr(.86, 1.16), h: rr(.88, 1.14), ry: rng() * TAU, rx: rr(-.045, .045), rz: rr(-.045, .045), c: NEEDLE[kind] ? [sh * (1 + w), sh, sh * (.92 - w)] : [sh * (1.04 + a * .1), sh * (.86 + a * .2), sh * .9], ...o });
    if (KO ? mid : hero || x > -7 && z > -9 && x < 40) stand.push([x, z, s, kind]);
  };
  const wood1 = (x, z, edge, out) => { const a = rng(), s0 = rng(), patch = noise(x * .22 + 70, z * .22), s = (edge ? .66 + s0 * .46 : .84 + s0 * .56) * (out > 8 ? 1.3 : 1), gold = (edge ? .3 : .13) + (patch > .62 ? .3 : 0);
    if (BI && BI.baum) { const k = BI.baum(a, patch, edge, x, z); return k && plant(k, x, z, s * (NEEDLE[k] || edge ? 1 : 1.15)); }
    if (a < .035) return plant('dead', x, z, s * 1.05); if (a < gold) return plant(['beech', 'birch', 'oak'][(patch * 31 | 0) % 3], x, z, s * (edge ? 1 : 1.22)); const q = (a - gold) / (1 - gold); plant(q < .5 ? 'spruce' : q < .84 ? 'slim' : 'pine', x, z, s); };
  yield; if (KO) for (const [x, z, s] of G.yardTrees()) plant('birch', x, z, s);
  yield; if (KO) { // Wald rundum und auf den unbenutzten Seiten; der Rand franst aus, Wege und Wasser bleiben frei
    for (let gz = -26; gz < H + 26; gz += 1.12) for (let gx = -26; gx < W + 26; gx += 1.12) { const x = gx + rr(-.48, .48), z = gz + rr(-.48, .48), p = G.prog(x, z), e = noise(x * .5 + 11, z * .5) * 1.4 - .7, q = Math.min(p + .9 - e, 99), side = G.reach(x, z) + .3 - e; if (p > 22.3 || q > 0 && side > 0 || stream(x, z) < 1.05 || pathDist(x, z) < 1.25 || kahl(x, z, 1.3) || slope(x, z) > (karg(x, z) > 0 ? .8 : 1.25)) continue; // Baumgrenze, und keiner wächst aus einer Felswand
      const deep = Math.max(-q, -side), out = Math.max(0, -p - 14); if (rng() < .1 + Math.min(.6, out * .05)) continue; wood1(x, z, deep < 1.6, out); }
    for (let i = 0; i < 26 * G.KOOP; i++) { const x = rr(BOX[0], BOX[2]), z = rr(BOX[1], BOX[3]), p = G.prog(x, z); if (p > .5 && p < 2.4 && G.reach(x, z) > 1 && pathDist(x, z) > 1.2 && stream(x, z) > 1.1 && noise(x * .4 + 5, z * .4) > .55) wood1(x, z, true, 0); } // einzelne Bäume vor dem Waldrand
    if (BI) for (const [c, r] of BI.felsen(1)) plant('dead', c + .5, r + .5, rr(.42, .58));
  } else for (let gz = -40; gz < 28; gz += 1.02) for (let gx = -36; gx < 60; gx += 1.02) {
    const x = gx + rr(-.44, .44), z = gz + rr(-.44, .44), e = Math.sin(z * 1.3) * .3 + Math.sin(z * .47 + 1) * .3, e2 = Math.sin(x * .9) * .35 + Math.sin(x * .37 + 2) * .4, roll = rng(), a = rng(), s0 = rng();
    const left = x < -.75 + e && x < -.75 - Math.max(0, z - H) * .8, back = z < -2.2 + e2 && x < 18.2 - Math.max(0, -3 - z) * .15, far = z < -15 + e2, right = x > 46 + e && z < 14 || z > 25 + e2 * 2;
    if (!(left || back || far || right) || stream(x, z) < .95 || (x > -7 && pathDist(x, z) < .85) || laneDist(x, z) < .9 || built(x, z, 2) || fieldAt(x, z) || more(x, z)) continue;
    const out = Math.max(-16 - x, -15 - z, x - 40, z - 16, 0); if (roll < .12 + Math.min(.62, out * .045)) continue;
    const edge = left && x > -2.4 || back && z > -3.6, patch = noise(x * .22 + 70, z * .22), s = (edge ? .66 + s0 * .46 : .84 + s0 * .56) * (out > 8 ? 1.3 : 1), gold = (edge ? .3 : .13) + (patch > .62 ? .3 : 0);
    if (a < .035) plant('dead', x, z, s * 1.05);
    else if (a < gold) plant(['beech', 'birch', 'oak'][(patch * 31 | 0) % 3], x, z, s * (edge ? 1 : 1.22));
    else { const q = (a - gold) / (1 - gold); plant(q < .5 ? 'spruce' : q < .84 ? 'slim' : 'pine', x, z, s); }
  }
  yield; if (!KO) LONE.forEach(([x, z, s], i) => { if (!more(x, z)) plant(['oak', 'beech', 'oak', 'birch'][i % 4], x, z, s * 1.12); });
  // Jungwuchs am Waldrand aus derselben Fichtenform
  yield; for (let i = 0; i < 260; i++) { const L = i % 2, x = L ? rr(-4.5, .3) : rr(-1, 18), z = L ? rr(-2, H + 3) : rr(-5, -1.2); if (!free(x, z, .7)) continue; trees.spruce[1].push({ x, z, s: rr(.14, .36), ry: rng() * TAU, h: rr(.75, 1), c: [1.1, 1.12, .9] }); }
  yield; for (const k in KIND) for (let l = 0; l < 3; l++) inst(k + l, KIND[k].slice(l), trees[k][l].sort((a, b) => b.z - a.z), // von vorn nach hinten: Verdecktes wird früh verworfen
    { shadow: l === 0, sink: .04 });

  // ---------- Unterholz, Totholz ----------
  const bush = [], fern = [], logs = [], stumps = [], shrooms = [], litter = [], grass = [], tall = [], sedge = [], straw = [], herbs = [], floor = [], moss = [], reeds = [], flowers = [];
  const rim = KO ? ctx.wild : (x, z) => Math.max(smooth(1.4, -1.2, x), smooth(-.4, -2.4, z) * smooth(20, 17.5, x)); // 1 = im Wald
  yield; if (KO) { // Bewuchs im Koop: überall dieselben Mischungen wie solo, nach Wald, Ufer und Feld verteilt
    const A = G.KOOP, any = () => [rr(BOX[0] - 5, BOX[2] + 5), rr(BOX[1] - 5, BOX[3] + 5)], fill = (n, f) => { let k = 0; for (let i = 0; i < n * 30 && k < n; i++) { const [x, z] = any(), w = rim(x, z); if (G.prog(x, z) > 23.6 || G.prog(x, z) < -7 || G.reach(x, z) < -6) continue; if (f(x, z, w)) k++; } }, o = (x, z, s, c, h = 1) => ({ x, z, ry: rng() * TAU, s, h, c: [c, c, c * .94] });
    fill(150 * A, (x, z, w) => (w > .3 && w < .98 || w <= .3 && rng() < .015) && free(x, z, 1.2) && bush.push(o(x, z, rr(.38, .86), rr(.8, 1.15), rr(.7, 1.05)))); fill(230 * A, (x, z, w) => w > .4 && noise(x * .8 + 9, z * .8) > .42 && free(x, z, 1.05) && fern.push(o(x, z, rr(.5, .95), rr(.75, 1.15), rr(.7, 1.1))));
    fill(8 * A, (x, z, w) => w > .2 && w < .9 && free(x, z, 1.75) && eben(x, z) && logs.push({ ...o(x, z, rr(.55, 1.1), 1), y: ground(x, z) + .01 })); fill(6 * A, (x, z, w) => w > .1 && w < .9 && free(x, z, 1.4) && eben(x, z) && stumps.push(o(x, z, rr(.7, 1.15), 1)));
    for (const q of [...logs, ...stumps]) if (rng() < .75) shrooms.push({ x: q.x + rr(-.35, .35), z: q.z + rr(.15, .4), ry: rng() * 6, s: rr(.6, 1.05) });
    fill(1500 * A, (x, z, w) => (w > .3 || rng() < .12) && free(x, z, rng() < .12 ? .3 : .85) && litter.push(o(x, z, rr(.3, .8), rr(.65, 1.05)))); fill(900 * A, (x, z, w) => { if (w < .5 || stream(x, z) < .9 || wayDist(x, z) < .9 || kahl(x, z)) return 0; const q = o(x, z, rr(.5, 1.05), rr(.6, 1.05)); return rng() < .75 ? floor.push(q) : (q.s *= .7, moss.push(q)); });
    // Grasnarbe: am Wegrand steht das Gras dichter, das fasst die Fahrbahn ein
    G.ROUTES.forEach((_, k) => { const L = G.weglinie(k); for (let s = 0; s < L.len; s += .17) for (const v of [-1, 1]) { const m = L.at(s), q = v * rr(.92, 1.2), x = m.x - m.dz * q, z = m.z + m.dx * q; if (noise(s * .55 + k * 9, v * 5 + 30) + rng() * .3 < .55 || G.prog(x, z) > 23 || G.prog(x, z) < -7 || !free(x, z, .88) || slope(x, z) > 1) continue; const l = rr(.95, 1.4), t = noise(x * .5 + 20, z * .6); grass.push({ x, z, ry: rng() * TAU, s: rr(.42, .72), h: .75, c: [l * lerp(.92, 1.2, t), l * 1.2, l] }); } });
    fill(9000 * A, (x, z, w) => { const inF = 1 - w, patch = noise(x * .9 + 3, z * .9 + 40) * .6 + noise(x * 2.3, z * 2.3 + 9) * .4, f = rng(); if (patch < lerp(.2, .16, inF) + f * lerp(.3, .46, inF) || rng() < w * .72 || !free(x, z, .84 + rng() * .14) || slope(x, z) > 1.05) return 0;
      const dry = clamp(noise(x * .5 + 20, z * .6) * .9 + (rng() - .5) * .5 + ground(x, z) * .12, 0, 1), l = rr(.82, 1.14) * lerp(1, 1.36, inF), c = [l * lerp(.92, 1.22, dry), l * lerp(1.22, 1.24, dry), l * lerp(.95, 1, dry)], kind = noise(x * .6 + 80, z * .6 + 12) + (rng() - .5) * .35, wet = stream(x, z) < 2.2;
      if (w < .8 && (wet ? kind > .4 : kind > .74) && f > .6) return sedge.push(o(x, z, rr(.5, .85), l)); if (kind < .3 && f > .35) return straw.push(o(x, z, rr(.45, .8), l)); if (w > .3 && w < .95 && f > .5) return tall.push({ x, z, ry: rng() * TAU, s: rr(.75, 1.2) * (.7 + patch * .6), c });
      return grass.push({ x, z, ry: rng() * TAU, s: lerp(rr(.85, 1.45), rr(.45, .7), inF) * (.75 + patch * .5), h: lerp(1.05, .66, inF), c }); });
    fill(260 * A, (x, z, w) => noise(x * .8 + 15, z * .8 + 44) > .5 && free(x, z, .95) && herbs.push(o(x, z, rr(.4, .8), rr(.8, 1.12)))); fill(170 * A * (BI && BI.menge.schilf || 1), (x, z) => { const s = stream(x, z); return s > .62 && s < 1.05 && noise(x * .9, z * .9) > .43 && pathDist(x, z) > 1 && reeds.push(o(x, z, rr(.5, .95), rr(.8, 1.12))); }); fill(110 * A, (x, z, w) => w < .6 && noise(x * .7 + 60, z * .7 + 11) > .6 && free(x, z, .95) && flowers.push({ x, z, ry: rng() * TAU, s: rr(.45, .8) }));
  } else {
  yield; for (let i = 0; i < 620; i++) { const q = i % 5, x = q < 2 ? rr(-5, .1) : q === 2 ? rr(-1, 18.4) : rr(-4, 40), z = q < 2 ? rr(-3, H + 4) : q === 2 ? rr(-4.6, -1) : H + 1.1 + rng() ** 1.3 * 8; if (!free(x, z, .75)) continue; const w = rr(-.12, .16), l = rr(.8, 1.15); bush.push({ x, z, ry: rng() * TAU, s: rr(.38, .86) * (q > 2 ? .8 : 1), h: rr(.7, 1.05), c: [l * (1 + w), l * (1 - w * .4), l * .95] }); }
  yield; for (let i = 0; i < 900; i++) { const L = i % 2, x = L ? rr(-7, .2) : rr(-2, 18.4), z = L ? rr(-4, H + 4) : rr(-8, -.9); if (noise(x * .8 + 9, z * .8) < .42 || !free(x, z, .62)) continue; const l = rr(.75, 1.15); fern.push({ x, z, ry: rng() * TAU, s: rr(.5, .95), h: rr(.7, 1.1), c: [l * rr(.9, 1.2), l, l * .9] }); }
  yield; for (let i = 0; i < 90; i++) { const L = i % 2, x = L ? rr(-6, -.5) : rr(-1, 18), z = L ? rr(-3, H + 2) : rr(-6, -1.4); if (!free(x, z, 1.3)) continue; if (logs.length < 26) logs.push({ x, z, ry: rng() * TAU, s: rr(.55, 1.1), h: 1, y: ground(x, z) + .01 }); else if (stumps.length < 20) stumps.push({ x, z, ry: rng() * TAU, s: rr(.7, 1.15) }); }
  yield; for (const [x, z] of [[5.9, 14.3], [12.9, 15.8], [20.2, 14.4], [2.6, 14.1], [16.4, -1.2], [24.2, 15.9]]) if (free(x, z, .4)) stumps.push({ x, z, ry: x * 3, s: .9 });
  yield; for (const o of [...logs, ...stumps]) if (rng() < .75) shrooms.push({ x: o.x + rr(-.35, .35), z: o.z + rr(.15, .4), ry: rng() * 6, s: rr(.6, 1.05) });
  yield; for (const [x, z, s, k] of stand) { const n = NEEDLE[k] ? 1 : k === 'dead' ? 1 : 9; for (let i = 0; i < n; i++) { const a = rng() * TAU, r = Math.sqrt(rng()) * (n > 1 ? 2.1 : 1) * s, lx = x + Math.cos(a) * r, lz = z + Math.sin(a) * r; if (stream(lx, lz) < .85 || nearCastle(lx, lz) || built(lx, lz, 1.2)) continue; const l = rr(.7, 1.1); litter.push({ x: lx, z: lz, ry: rng() * TAU, s: rr(.4, .85), c: [l, l * rr(.82, 1.05), l * .9] }); } }
  yield; for (let i = 0; i < 1500; i++) { const x = rr(-2, 38), z = rr(-2, 20); if (noise(x * .9 + 33, z * .9) < .5 || !free(x, z, .15)) continue; const l = rr(.65, 1); litter.push({ x, z, ry: rng() * TAU, s: rr(.22, .5), c: [l, l * .95, l * .88] }); }

  // ---------- Gras: im Spielfeld kurz und lückig, am Rand dicht und hoch ----------
  const infield = (x, z) => smooth(-.2, 1.6, x) * smooth(W + .6, W - 1, x) * smooth(-1, .4, z) * smooth(H + 1, H - .2, z);
  yield; for (let i = 0; i < 150000; i++) {
    const x = rr(-3, 41), z = rr(-3.4, 20.5), inF = infield(x, z), patch = noise(x * .9 + 3, z * .9 + 40) * .6 + noise(x * 2.3, z * 2.3 + 9) * .4, f = rng(); if (rng() < inF * .62 || patch < lerp(.2, .16, inF) + f * lerp(.3, .46, inF)) continue;
    const wood = rim(x, z); if (rng() < wood * .72 || !free(x, z, .34 + rng() * .25) || slope(x, z) > 1.05) continue;
    const dry = clamp(noise(x * .5 + 20, z * .6) * .9 + (rng() - .5) * .5 + ground(x, z) * .12, 0, 1), l = rr(.82, 1.14) * lerp(1, 1.36, inF), c = [l * lerp(.92, 1.22, dry), l * lerp(1.22, 1.24, dry), l * lerp(.95, 1, dry)];
    const kind = noise(x * .6 + 80, z * .6 + 12) + (rng() - .5) * .35, wet = stream(x, z) < 2.2;
    if (wood < .8 && (wet ? kind > .4 : kind > .74) && (inF < .5 || f > .8)) sedge.push({ x, z, ry: rng() * TAU, s: rr(.7, 1.2) * lerp(1, .6, inF), c: [l, l, l * .95] });
    else if (kind < .3 && f > .35) straw.push({ x, z, ry: rng() * TAU, s: rr(.7, 1.25) * lerp(1, .55, inF), c: [l, l * .97, l * .92] });
    else if (inF < .35 && f > .62 + wood * .2) tall.push({ x, z, ry: rng() * TAU, s: rr(.75, 1.35) * (.7 + patch * .6), c }); else grass.push({ x, z, ry: rng() * TAU, s: lerp(rr(.85, 1.45), rr(.4, .62), inF) * (.75 + patch * .5), h: lerp(1.05, .62, inF), c });
  }
  yield; for (let i = 0; i < 5200; i++) { const L = i % 2, x = L ? rr(-9, .6) : rr(-3, 18.6), z = L ? rr(-6, H + 5) : rr(-10, -.7); if (stream(x, z) < .9 || wayDist(x, z) < .4) continue; const l = rr(.6, 1.05), q = { x, z, ry: rng() * TAU, s: rr(.5, 1.05), c: [l, l, l] }; if (i % 7 < 5) floor.push(q); else if (noise(x * 1.1, z * 1.1 + 70) > .45) { q.s *= .7; moss.push(q); } }
  yield; for (let i = 0; i < 2200; i++) { const x = rr(-3, 38), z = rr(-3, 20), inF = infield(x, z); if (noise(x * .8 + 15, z * .8 + 44) < .5 || rng() < inF * .8 || !free(x, z, .45)) continue; const l = rr(.8, 1.12); herbs.push({ x, z, ry: rng() * TAU, s: rr(.55, 1.05) * lerp(1, .6, inF), c: [l * rr(.92, 1.2), l, l * .92] }); }
  yield; for (let i = 0; i < 620; i++) { const z = rr(-14, 22), side = rng() < .5 ? -1 : 1, x = G.streamX(z) + side * rr(.62, 1.02); if (noise(z * .9 + side * 7, 3) < .43 || Math.abs(z - G.FORD.z) < 1 || Math.abs(z - G.BRIDGE.z) < 1 || laneDist(x, z) < .8 || pathDist(x, z) < .6) continue; const inF = z > 0 && z < H ? .62 : 1, l = rr(.8, 1.12); reeds.push({ x, z, ry: rng() * TAU, s: rr(.65, 1.15) * inF, c: [l * 1.03, l, l * .85] }); }
  yield; for (let i = 0; i < 900; i++) { const x = rr(-1, 38), z = rr(-1.5, 19), inF = infield(x, z); if (noise(x * .7 + 60, z * .7 + 11) < .66 || rng() < inF * .75 || !free(x, z, .5) || rim(x, z) > .6) continue; flowers.push({ x, z, ry: rng() * TAU, s: rr(.6, 1) * lerp(1, .7, inF) }); }
  }

  yield; inst('gras', [crossed(C.grass, 3, .36, .3, .45, { bend: .025 })], grass, { thin: true });
  yield; inst('hochgras', [crossed(C.tall, 3, .46, .5, .4, { bend: .05 })], tall, { thin: true });
  yield; inst('segge', [crossed(C.sedge, 3, .5, .4, .5, { bend: .03 })], sedge, { thin: true });
  yield; inst('stroh', [crossed(C.straw, 3, .4, .42, .35, { bend: .05 })], straw, { thin: true });
  yield; inst('kraut', [crossed(C.herb, 3, .36, .34, .6, { bend: .02, segs: 2 })], herbs, { thin: true });
  yield; inst('waldboden', [litterForm(C.floor)], floor, { thin: true, lay: true, lift: .015 });
  yield; inst('moos', [litterForm(C.moss, .09)], moss, { thin: true, lay: true, lift: .0 });
  yield; inst('schilf', [crossed(C.reed, 3, .55, .9, .25, { bend: .06, segs: 2 })], reeds, { thin: true });
  yield; inst('blumen', [crossed(C.flower, 2, .34, .36, .3, { bend: .03 })], flowers, { thin: true });
  yield; inst('farn', [fernForm()], fern, { thin: true });
  yield; inst('busch', [bushForm()], bush, { shadow: true, sink: .05 });
  yield; inst('laub', [litterForm()], litter, { thin: true, lay: true, lift: .025 });
  yield; inst('totholz', [logForm()], logs, { shadow: true, lay: true });
  yield; inst('stumpf', [stumpForm()], stumps, { shadow: true });
  yield; inst('pilze', [shroomForm()], shrooms);

  // ---------- Qualität und Bewegung ----------
  let level = 'hoch';
  const setQuality = q => { const L = LEVEL[q]; if (!L) return; level = q; for (const e of meshes) { e.m.geometry = e.forms[Math.min(L.lod, e.forms.length - 1)]; e.m.count = Math.ceil(e.full * (e.thin ? L.ground : 1)); } }; // Listen sind zufällig gemischt, Kürzen dünnt gleichmäßig aus
  setQuality(LEVEL[ctx.quality] ? ctx.quality : 'hoch');
  const update = (time, dt = .016, o) => { if (!ctx.TIME) U.uT.value = calm ? 0 : time % 6283.185; const s = o ? o.sway === true ? 1 : +o.sway || 0 : 0; U.uSway.value += ((calm ? 0 : clamp(s, 0, 1)) - U.uSway.value) * Math.min(1, dt * 1.5); };
  const stats = () => { let tris = 0, shadow = 0; const list = {}; for (const { m } of meshes) { const n = m.geometry.index.count / 3 * m.count; tris += n; if (m.castShadow) shadow += n; list[m.name] = [m.count, m.geometry.index.count / 3]; } return { level, tris, shadowTris: shadow, calls: meshes.length, shadowCalls: meshes.filter(e => e.m.castShadow).length, buildMs, list }; };
  const buildMs = Math.round(performance.now() - t0);
  return { group, update, setQuality, material: mat, uniforms: U, stats };
};
});
