// Wucht und Zauber: Explosionen, Funken, die Effekte von Falle, Flöte und Licht, dazu die Fallen auf dem Feld.
// Wird vor effects.js geladen. G.FX_NEU(X) liefert { DUR, start, DRAW, status, boom } und wird dort eingemischt; G.createTraps({ scene }) zeichnet S.traps.
{
const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a, b) => a + Math.random() * (b - a), out = k => 1 - (1 - k) ** 3;
const HOT = 0xffd9a0, SMOKE = 0x2b2825, LIGHT = 0xf0cf8a, GEIST = 0x9fe0cf;
G.FX_NEU = X => {
  const { E, Z, C, soft, P, gy, mid, part, burst, bug } = X, CHIP = 0, DUST = 1, GLOW = 2, WOOD = 3, FUNKE = 4, R = E.rib;
  const nah = n => Math.max(1, Math.round(n * (X.calm ? .35 : X.voll > .7 ? .4 : X.voll > .45 ? .7 : 1))); // bei vollem Bild sparsamer
  // Funken: fliegen kugelig auseinander und ziehen Striche
  const funken = (n, x, y, z, v, c, t = .45, w = .02, up = .6, g = 9) => { for (let i = nah(n); i--;) { const a = Math.random() * TAU, h = rnd(-.25, 1), q = Math.sqrt(1 - h * h * .8), s = v * rnd(.45, 1); part(FUNKE, x, y, z, cos(a) * q * s, h * s * .8 + up * v * .4, sin(a) * q * s, t * rnd(.6, 1.2), w * rnd(.6, 1.2), g, c); } };
  // Explosion: Blitz, Feuerball, Rauch, Splitter, Druckwelle und ein Brandfleck, der langsam verblasst
  const boom = (x, z, r, c, o = {}) => {
    const y = gy(x, z), dirt = o.dirt, big = o.big ? 1.35 : 1, warm = C(c); X.kick(Math.min(.8, (.1 + r * .1) * big)); const sat = (Math.max(warm.r, warm.g, warm.b) - Math.min(warm.r, warm.g, warm.b)) > .6 ? 1 : .5; // helle Farben leuchten von selbst stärker
    if (!dirt) { for (let i = nah(7 * r * sat); i--;) { const a = Math.random() * TAU, d = Math.random() * r * .45, s = rnd(.5, 1.6) * r * .5; part(GLOW, x + cos(a) * d, y + rnd(.15, .5), z + sin(a) * d, cos(a) * s, rnd(.6, 2.2) * big, sin(a) * s, rnd(.3, .7), rnd(.13, .27) * (.6 + r * .22) * big * (sat < 1 ? .7 : 1), -1.4, i % 4 ? warm : C(HOT)); } funken(13 * r * big, x, y + .35, z, 3.6 + r, i2(HOT), .65, .022, .9); }
    for (let i = nah((dirt ? 7 : 6) * r); i--;) { const a = Math.random() * TAU, s = rnd(.3, 1) * r; part(DUST, x + cos(a) * .2, y + rnd(.1, .5), z + sin(a) * .2, cos(a) * s, rnd(.5, 1.5) * big, sin(a) * s, rnd(.9, 1.7), rnd(.35, .62) * (.7 + r * .15), -.25, dirt || i % 3 === 0 ? C(P.path) : C(SMOKE)); }
    for (let i = nah((dirt ? 9 : 5) * r); i--;) { const a = Math.random() * TAU, s = rnd(.7, 1.7) * r; part(i % 3 ? CHIP : WOOD, x, y + .15, z, cos(a) * s, rnd(2, 4.6) * big, sin(a) * s, rnd(.7, 1.1), rnd(.04, .1), 10, C(i % 3 ? P.mud : P.woodDark)); }
    X.go({ t: 'welle', x, z, r: r * 1.15, color: dirt ? P.path : c, flag: !dirt }); X.go({ t: 'fleck', x, z, r: r * .62 });
  };
  const i2 = c => C(c === undefined ? HOT : c);
  // Note: Kopf und Hals, in Bildschirmrichtung
  const note = (S, x, y, z, s, c, a, k) => { S.sign(x, y, z, -.045 * s, 0, .045 * s, .02 * s, .085 * s, c, a); S.sign(x, y, z, .045 * s, .02 * s, .045 * s, .27 * s, .022 * s, c, a); S.sign(x, y, z, .045 * s, .27 * s, .13 * s, k % 2 ? .19 * s : .24 * s, .035 * s, c, a); if (k % 3 === 0) { S.sign(x, y, z, .15 * s, .02 * s, .24 * s, .04 * s, .085 * s, c, a); S.sign(x, y, z, .24 * s, .04 * s, .24 * s, .28 * s, .022 * s, c, a); S.sign(x, y, z, .045 * s, .27 * s, .24 * s, .28 * s, .045 * s, c, a); } };
  const ratte = (x, y, z, dx, dz, s, t, S = E) => { const l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, h = Math.abs(sin(t)) * .05 * s; S.chip.along(x, y + .07 * s + h, z, ux, sin(t) * .15, uz, .24 * s, .11 * s, C(0x5a4d42), 1); S.chip.along(x + ux * .13 * s, y + .075 * s + h, z + uz * .13 * s, ux, -.2, uz, .11 * s, .07 * s, C(0x6b5b4d), 1); S.rib.line(x - ux * .11 * s, y + .06 * s + h, z - uz * .11 * s, x - ux * .3 * s - uz * sin(t) * .05, y + .05 * s, z - uz * .3 * s + ux * sin(t) * .05, .03 * s, .008, C(0x9a7468), .9, .7); };
  const DUR = { welle: .45, fleck: 4, crit: .32, spike: .75, hands: 1.15, notes: 1.35, rats: .5, shine: 1, snare: .7, bite: .34, dance: .7, flash: .35, star: .55, beam: .5, ward: .8, soul: .85, strings: 1.5, cage: 1.8 };
  const start = f => { // true: erledigt oder gleich als laufender Effekt anlegen
    const { x, z } = f, y = x === undefined ? 0 : gy(x, z), c = f.color;
    switch (f.t) {
      case 'dig': burst(CHIP, 6, x, y + .1, z, 1.1, 2.2, .7, .09, 9, C(P.mud)); burst(DUST, 5, x, y + .1, z, .8, .5, .8, .36, 0, C(P.path)); return true;
      case 'snap': funken(16, x, y + .25, z, 3.6, C(HOT), .42, .02, 1); burst(CHIP, 6, x, y + .1, z, 1.4, 2.8, .7, .08, 9, C(P.mud)); part(GLOW, x, y + .3, z, 0, 0, 0, .14, .32, 0, C(HOT)); X.kick(.12); return true;
      case 'blast': boom(x, z, f.r || 2, c ?? P.ember, f); return true;
      case 'smoke': for (let i = nah(22); i--;) { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * f.r * .75; part(DUST, x + cos(a) * d * .4, y + rnd(.15, .7), z + sin(a) * d * .4, cos(a) * d * 1.2, rnd(.1, .5), sin(a) * d * 1.2, rnd(1.3, 2.3), rnd(.5, .85), -.12, soft(c)); } burst(GLOW, 5, x, y + .4, z, 1.2, .7, .6, .16, -.4, C(c)); X.go({ t: 'welle', x, z, r: f.r, color: c }); return true;
      case 'firework': { const h = y + 1.7 + Math.random() * .5; part(GLOW, x, h, z, 0, 0, 0, .2, .32 * f.r, 0, C(c)); part(GLOW, x, h, z, 0, 0, 0, .1, .2, 0, C(0xffffff)); funken(24, x, h, z, 3.1 + f.r * .5, C(c), .8, .028, .1, 3.2); funken(9, x, h, z, 1.9, C(0xfff2d0), .55, .02, .1, 3.2); burst(DUST, 3, x, h, z, .7, .2, 1.1, .4, -.1, C(SMOKE)); X.kick(.14); return true; }
      case 'crit': funken(12, x, y + .6, z, 3.6, C(HOT), .4, .022, .5); X.kick(.1); break;
      case 'spike': if (f.glow) { burst(CHIP, 9, x, y + .3, z, 1.6, 2.2, .7, .07, 7, C(0xbfe6ff)); funken(10, x, y + .5, z, 2.4, C(0xcdeeff), .5, .02, .6); break; } burst(CHIP, 5, x, y + .1, z, 1, 2.4, .6, .08, 9, C(P.mud)); burst(DUST, 3, x, y + .1, z, .8, .5, .7, .32, 0, C(P.path)); break;
      case 'hands': burst(CHIP, 7, x, y + .05, z, 1.1, 1.8, .7, .08, 9, C(P.mud)); break;
      case 'flash': part(GLOW, x, y + .6, z, 0, 0, 0, .22, .5, 0, C(c)); funken(7, x, y + .6, z, 2.2, C(c), .35, .018); break;
      case 'shine': if (!X.calm) for (let i = 0; i < 7; i++) { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * f.r, qx = x + cos(a) * d, qz = z + sin(a) * d; part(GLOW, qx, gy(qx, qz) + .1, qz, 0, .5, 0, rnd(.7, 1.3), .07, -.3, C(c)); } break;
      case 'beam': { const n = nah(16); for (let i = 0; i < n; i++) { const q = (i + Math.random()) / n, qx = x + (f.x2 - x) * q, qz = z + (f.z2 - z) * q, h = gy(qx, qz); part(GLOW, qx, h + .15, qz, rnd(-.3, .3), rnd(.7, 1.7), rnd(-.3, .3), rnd(.35, .8), rnd(.1, .22), -.8, C(i % 3 ? P.ember : HOT)); if (i % 2) part(DUST, qx, h + .2, qz, 0, .6, 0, 1.1, .3, -.2, C(SMOKE)); } X.kick(.12); break; }
      case 'star': break;
      case 'ward': case 'cage': case 'strings': case 'notes': case 'rats': case 'snare': case 'bite': case 'dance': case 'soul': case 'welle': case 'fleck': break;
      default: return false;
    }
    return X.live(f, DUR[f.t]), true;
  };
  const DRAW = {
    welle(o, k) { const r = o.r * (X.calm ? 1 : out(k)), f = (1 - k) ** 1.4, w = o.r * .3 * (1 - k) + .05, n = clamp(14 + o.r * 8 | 0, 16, 40); R.ground(o.x, o.z, Math.max(0, r - w), r, o.c, 0, .85 * f, n); R.ground(o.x, o.z, r, r + .05, C(o.flag ? HOT : P.linen), .8 * f, 0, n); if (o.flag && k < .5) E.glow.put(o.x, o.y + .35, o.z, o.r * (.5 + k), o.r * (.38 + k * .6), 1, 0, 0, o.c, (1 - k * 2) ** 2 * .5); },
    fleck(o, k) { const f = Math.min(1, k * 20) * Math.min(1, (1 - k) * 1.6) * .55, c = C(0x0d0a08); R.ground(o.x, o.z, 0, o.r * .55, c, f, f * .85, 14, o.seed, TAU, .035); R.ground(o.x, o.z, o.r * .55, o.r, c, f * .85, 0, 14, o.seed, TAU, .035); if (k < .3 && !X.calm) for (let i = 0; i < 3; i++) { const a = o.seed + i * 2.4, d = o.r * .4; E.glow.put(o.x + cos(a) * d, o.y + .08, o.z + sin(a) * d, .1, .13, .1, 0, 0, C(P.ember), (1 - k / .3) * (.6 + .4 * sin(X.T * 11 + i))); } },
    crit(o, k) { const s = .25 + out(k) * .55, f = 1 - k, y = o.y + .65, c = C(HOT); for (const [a, l] of [[.5, 1], [2.2, 1], [1.35, .6], [0, .5]]) { R.sign(o.x, y, o.z, cos(a) * s * .15, sin(a) * s * .15, cos(a) * s * l, sin(a) * s * l, .07 * f, c, f); R.sign(o.x, y, o.z, -cos(a) * s * .15, -sin(a) * s * .15, -cos(a) * s * l, -sin(a) * s * l, .07 * f, c, f); } if (k < .4) E.glow.put(o.x, y, o.z, .5, .5, 1, 0, 0, c, 1 - k * 2.5); },
    spike(o, k) {
      if (o.glut || o.flag) { // Eiskristalle und Felszacken, bis o.r um die Mitte
        const n = o.flag ? 13 : 9, h = (k < .12 ? out(k / .12) : k > .75 ? (1 - k) / .25 : 1) * (o.flag ? .85 : 1); for (let i = 0; i < n; i++) { const a = o.seed + i * 2.4, d = o.r * Math.sqrt((i + .4) / n), x = o.x + cos(a) * d, z = o.z + sin(a) * d, l = h * (.55 + .45 * Math.abs(sin(i * 5.3 + o.seed))), t = [cos(a) * .4, 1, sin(a) * .4], g = gy(x, z);
          E.zack.along(x + t[0] * l * .4, g + l * .38, z + t[2] * l * .4, ...t, l, o.flag ? .34 : .24, C(o.flag ? (i % 3 ? 0x4c4a4b : 0x646062) : i % 3 ? 0x7cc0f0 : 0xd4eeff)); }
        if (o.glut && k < .5) E.glow.put(o.x, o.y + .5, o.z, 1.1, .8, 1, 0, 0, C(0x7fc4ff), (1 - k * 2) * .5); return;
      }
      const h = (k < .15 ? out(k / .15) : k > .7 ? (1 - k) / .3 : 1) * .62; for (let i = 0; i < 6; i++) { const a = o.seed + i * 1.05, d = i ? .3 : 0, x = o.x + cos(a) * d, z = o.z + sin(a) * d, g = gy(x, z), t = [cos(a) * .22, 1, sin(a) * .22]; E.wood.along(x + t[0] * h * .5, g + h * .42, z + t[2] * h * .5, ...t, h, .07, C(P.wood)); E.wood.along(x + t[0] * h, g + h * .92, z + t[2] * h, ...t, h * .3, .035, C(P.linen)); } },
    hands(o, k) { const h = (k < .25 ? out(k * 4) : k > .75 ? (1 - k) * 4 : 1) * .5, c = C(P.bone); R.ground(o.x, o.z, 0, .55, C(0x0d0a08), .7 * Math.min(1, (1 - k) * 3), 0, 12); for (let i = 0; i < 5; i++) { const a = o.seed + i * 1.26, x = o.x + cos(a) * .32, z = o.z + sin(a) * .32, g = gy(x, z), w = X.calm ? 0 : sin(X.T * 7 + i * 2) * .12, tx = -cos(a) * .3 + w, tz = -sin(a) * .3 + w; E.wood.along(x + tx * h * .5, g + h * .5, z + tz * h * .5, tx, 1, tz, h, .05, c); const hx = x + tx * h, hy = g + h, hz = z + tz * h; E.chip.put(hx, hy, hz, .08, .07, .08, a, 0, c); for (let j = -1; j < 2; j++) E.wood.along(hx + j * .035, hy + .06, hz, tx + j * .3, 1, tz, .11, .024, c); } },
    notes(o, k) { const f = Math.min(1, (1 - k) * 2.4), n = Math.min(11, 4 + o.r | 0), r = o.r * out(Math.min(1, k * 1.5)); R.ground(o.x, o.z, Math.max(0, r - .1), r, o.c, 0, .38 * (1 - k), 30); if (k > .12) R.ground(o.x, o.z, Math.max(0, r * .7 - .08), r * .7, o.c, 0, .26 * (1 - k), 26); for (let i = 0; i < n; i++) { const a = o.seed + i * 2.4 + (X.calm ? 0 : k * .8), d = (.35 + (i * .37 % 1) * .5) * Math.min(2.6, o.r * .5) * (.4 + .6 * out(k)), x = o.x + cos(a) * d, z = o.z + sin(a) * d, y = Math.max(o.y, gy(x, z)) + .7 + (i * .29 % 1) * .7 + k * .9 + (X.calm ? 0 : sin(X.T * 5 + i) * .07); note(R, x, y, z, 1.15, o.c, f * .95, i); } },
    rats(o, k) { const n = o.n > 1 ? 16 : 8, dx = o.x2 - o.x, dz = o.z2 - o.z, l = Math.hypot(dx, dz) || 1; for (let i = 0; i < n; i++) { const q = clamp(k * 1.4 - (i / n) * .4, 0, 1); if (q <= 0 || q >= 1) continue; const s = sin(o.seed + i * 2.7), w = s * (.35 + .25 * sin(q * PI)) + (X.calm ? 0 : sin(X.T * 11 + i) * .06), x = o.x + dx * q - dz / l * w, z = o.z + dz * q + dx / l * w; ratte(x, gy(x, z), z, dx, dz, .9 + (i % 3) * .15, X.T * 26 + i * 2); } if (!X.calm && Math.random() < .4) { const q = clamp(k * 1.2, 0, 1), x = o.x + dx * q, z = o.z + dz * q; part(DUST, x, gy(x, z) + .1, z, 0, .4, 0, .7, .3, 0, C(P.path)); } },
    shine(o, k) { const r = o.r * out(Math.min(1, k * 1.3)), f = 1 - k, n = clamp(16 + o.r * 4 | 0, 18, 44); R.ground(o.x, o.z, Math.max(0, r - 1.1), r, o.c, 0, .13 * f, n); R.ground(o.x, o.z, r, r + .05, o.c, .3 * f, 0, n); E.glow.put(o.x, o.y + .85, o.z, .6 * f, .6 * f, 1, 0, 0, o.c, .16 * f); },
    snare(o, k) { const c = C(0xa88c5a), q = out(Math.min(1, k * 2.2)), r = .75 * (1 - q) + .24, y = o.y + .1 + q * .75, f = Math.min(1, (1 - k) * 4); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, b = (i + 1) / 12 * TAU; R.line(o.x + cos(a) * r, y, o.z + sin(a) * r, o.x + cos(b) * r, y, o.z + sin(b) * r, .06, .06, c, f, f); } R.line(o.x, y, o.z, o.x + .15, y + 3, o.z - .1, .055, .04, c, f, 0); },
    bite(o, k) { const q = sin(Math.min(1, k * 1.15) * PI), dx = o.x2 - o.x, dz = o.z2 - o.z, l = Math.hypot(dx, dz) || 1, c = C(0x7f9a4a); for (const s of [-1, 1]) { let ax = o.x, ay = o.y + .55, az = o.z; for (let i = 1; i <= 9; i++) { const t = i / 9 * q, w = sin(i * 1.3 + k * 9) * .13 * s + s * .12 * (1 - t), x = o.x + dx * t - dz / l * w, z = o.z + dz * t + dx / l * w, y = Math.max(o.y + .55 + (o.y2 - o.y - .5) * t, gy(x, z) + .15) + sin(t * PI) * .2; R.line(ax, ay, az, x, y, z, .05 + .05 * (i < 8), i > 8 ? .02 : .1, c, 1, 1); ax = x; ay = y; az = z; } if (k > .4 && k < .55) burst(GLOW, 2, ax, ay, az, 1, .6, .4, .1, 2, C(P.poison)); } },
    dance(o, k) { // Gerippe in Geisterfetzen, Hand in Hand im Kreis
      const f = sin(k * PI), c = C(GEIST), b = C(P.bone), t = X.calm ? 0 : X.T * 2.4, n = 9, Q = 1.55, s = .66; R.ground(o.x, o.z, 1.35, 1.6, c, 0, .26 * f, 26); let first, last;
      for (let i = 0; i <= n; i++) {
        if (i === n) { R.line(...last, ...first, .022, .022, b, f, f); break; }
        const a = t + i / n * TAU, hop = Math.abs(sin(t * 2.6 + i * PI / 2)), x = o.x + cos(a) * Q, z = o.z + sin(a) * Q, g = gy(x, z) + hop * .13, tx = -sin(a), tz = cos(a), lean = .09 * s;
        const P3 = (side, up, fwd = 0) => [x + tx * side * s + cos(a) * fwd * s, g + up * s, z + tz * side * s + sin(a) * fwd * s];
        E.chip.put(...P3(lean, .97), .085, .1, .09, -a, sin(t * 2.6 + i) * .25, b, f); E.chip.put(...P3(lean, .89, -.03), .05, .04, .05, -a, 0, b, f);
        R.line(...P3(lean, .86), ...P3(0, .46), .024, .03, b, f, f); for (let q = 0; q < 3; q++) R.line(...P3(-.1 + q * .012 + lean * .7, .79 - q * .085), ...P3(.1 - q * .012 + lean * .7, .79 - q * .085), .02, .02, b, f, f); R.line(...P3(-.07, .46), ...P3(.07, .46), .035, .035, b, f, f);
        for (const q of [-1, 1]) { const step = sin(t * 2.6 + i * PI / 2 + (q > 0 ? PI : 0)) * .16, knee = P3(q * .08 + step * .4, .25, -.12 - Math.abs(step) * .4), foot = P3(q * .08 + step, .02 + Math.max(0, step) * .5); R.line(...P3(q * .06, .45), ...knee, .028, .022, b, f, f); R.line(...knee, ...foot, .022, .016, b, f, f); }
        const hand = q => { const w = a + q * PI / n, r = Q; return [o.x + cos(w) * r, g + (.62 + .12 * sin(t * 2.6 + i)) * s, o.z + sin(w) * r]; }, l = hand(-1), r = hand(1); for (const [q, h] of [[-1, l], [1, r]]) { const el = P3(q * .22, .6); R.line(...P3(q * .11 + lean * .7, .8), ...el, .022, .02, b, f, f); R.line(...el, ...h, .02, .016, b, f, f); }
        if (last) R.line(...last, ...l, .02, .02, b, f, f); else first = l; last = r;
        for (let q = 0; q < 4; q++) { const w = -.12 + q * .08; R.line(...P3(w + lean * .6, .8, .05), ...P3(w * 1.6 - .16 - .05 * sin(t * 5 + q + i), .12 + .07 * (q % 2), .1), .1, .02, c, .34 * f, 0); }
        E.glow.put(...P3(0, .55), .2, .34, 1, 0, 0, c, .16 * f);
      }
    },
    flash(o, k) { const f = 1 - k, y = o.y + .65; for (let i = 0; i < 6; i++) { const a = o.seed + i * PI / 3, l = (.3 + .5 * out(k)) * (i % 2 ? .6 : 1); R.sign(o.x, y, o.z, cos(a) * l * .3, sin(a) * l * .3, cos(a) * l, sin(a) * l, .05 * f, o.c, f); } },
    star(o, k) { const q = k * k, a = o.seed % 1 < .5 ? -1 : 1, p = t => [o.x + a * (1 - t) * 3.2, o.y + .3 + (1 - t) * 9, o.z - (1 - t) * 1.6], h = p(q); let l = h; for (let i = 1; i <= 7; i++) { const t = p(Math.max(0, q - i * .045)); R.line(...l, ...t, .24 * (1 - (i - 1) / 7), .24 * (1 - i / 7), C(i < 3 ? 0xffffff : LIGHT), .95 * (1 - (i - 1) / 7), .95 * (1 - i / 7)); l = t; } E.glow.put(...h, .55, .55, 1, 0, 0, C(0xfff4d8), 1.2); if (!X.calm) part(GLOW, ...h, rnd(-.4, .4), .4, rnd(-.4, .4), .5, .12, 1, C(LIGHT)); R.ground(o.x, o.z, 2.1 - q * 1.2, 2.25 - q * 1.2, C(LIGHT), 0, .6 * q, 22); },
    beam(o, k) { const f = k < .12 ? k / .12 : ((1 - k) / .88) ** .8, L = Math.hypot(o.x2 - o.x, o.z2 - o.z) || 1, N = 10; let ax = o.x, ay = o.y + .95, az = o.z; for (let i = 1; i <= N; i++) { const q = i / N, x = o.x + (o.x2 - o.x) * q, z = o.z + (o.z2 - o.z) * q, y = Math.max(o.y + .95 - q * .45, gy(x, z) + .4), w = (.12 + q * .1) * (.7 + .3 * f); R.line(ax, ay, az, x, y, z, w * 3.6, w * 3.6, C(P.ember), .22 * f, .22 * f); R.line(ax, ay, az, x, y, z, w * 1.9, w * 1.9, o.c, .5 * f, .5 * f); R.line(ax, ay, az, x, y, z, w * .7, w * .7, C(0xffffff), f, f); E.glow.put(x, y, z, .4 * f, .32 * f, 1, 0, 0, o.c, .3); ax = x; ay = y; az = z; } E.glow.put(o.x, o.y + .95, o.z, .34 * f, .34 * f, 1, 0, 0, C(0xfff4d8), .7); },
    ward(o, k) { const f = sin(Math.min(1, k * 1.1) * PI), c = C(LIGHT), u = out(Math.min(1, k * 1.6)); R.ground(o.x, o.z, .55, 1.15, c, 0, .3 * f, 32); R.ground(o.x, o.z, 1.15, 1.2, c, .65 * f, 0, 32); R.hoop(o.x, o.y + .05 + u * .75, o.z, 1.12 - u * .25, .14, c, .2 * f, 32); for (let i = 0; i < 7; i++) { const a = o.seed + i * .9 + k, r = 1.05, h = (k * 1.3 + i * .37) % 1; E.glow.put(o.x + cos(a) * r, o.y + .1 + h * 1.1, o.z + sin(a) * r, .045, .09, 1, 0, 0, c, (1 - h) * .8 * f); } },
    soul(o, k) { const c = C(GEIST), p = t => { const s = sin(t * PI); return [o.x + (o.x2 - o.x) * t + s * sin(o.seed + t * 5) * .5, o.y + .8 + (o.y2 - o.y) * t + s * 1.3, o.z + (o.z2 - o.z) * t + s * cos(o.seed + t * 4) * .4]; }, q = k * k * (3 - 2 * k), h = p(q); E.glow.put(...h, .26, .34, 1, 0, 0, c, 1.2); let l = h; for (let i = 1; i <= 7; i++) { const t = p(Math.max(0, q - i * .04)); R.line(...l, ...t, .16 * (1 - (i - 1) / 7), .16 * (1 - i / 7), c, .7 * (1 - (i - 1) / 7), .7 * (1 - i / 7)); l = t; } if (k > .93) burst(GLOW, 2, ...h, .8, 1, .5, .1, -.5, c); },
    strings(o, k) { const e = o.tgt || o, f = Math.min(1, (1 - k) * 4) * Math.min(1, k * 8), g = gy(e.x, e.z), s = X.calm ? 0 : sin(X.T * 5) * .12, top = g + 3, c = C(P.linen); for (const [dx, dz] of [[-.4, 0], [.4, 0], [0, -.3], [0, .3]]) R.line(e.x + dx * .8 + s, top + dx * s, e.z + dz, e.x + dx, g + .75, e.z + dz, .022, .022, c, .85 * f, .85 * f); E.wood.along(e.x + s, top, e.z, 1, s, 0, 1, .06, C(P.wood), f); E.wood.along(e.x + s, top + .04, e.z, 0, 0, 1, .8, .06, C(P.wood), f); },
    cage(o, k) { const d = k < .14 ? 1 - out(k / .14) : 0, f = Math.min(1, (1 - k) * 4), c = C(0xcfe0ff), n = 16, h = 1.35, y = o.y + d * 4; for (let i = 0; i < n; i++) { const a = i / n * TAU, x = o.x + cos(a) * o.r, z = o.z + sin(a) * o.r, g = gy(x, z) + d * 4; R.line(x, g, z, x, g + h, z, .035, .03, c, .85 * f, .7 * f); if (i % 2) R.line(x, g + h, z, o.x, y + h + .6, o.z, .028, .016, c, .55 * f, .35 * f); } R.hoop(o.x, y + h, o.z, o.r, .035, c, .8 * f, 30); R.hoop(o.x, y + h * .5, o.z, o.r, .024, c, .5 * f, 30); R.ground(o.x, o.z, 0, o.r, C(LIGHT), .03 * f, .16 * f, 26); if (d && k > .11) X.kick(.15); },
  };
  // Dauerzustände; S ist der Satz Z mit eigenen Puffern
  const status = (e, x, y, z, h, t, w, feet, mob, open) => {
    const S = Z, q = S.rib; if (e.beam > 0 && e.unit && X.fight) { open(); // Leuchtturm: Lichtkegel über dem Boden
      const a = e.beam, s = .13, c = C(LIGHT), ly = y + h * 1.18; for (let i = 0; i < 12; i++) { const r0 = .7 + i * .61, f0 = (1 - i / 12) * .2, f1 = (1 - (i + 1) / 12) * .2; q.ground(x, z, r0, r0 + .61, c, f0, f1, 3, a - s, s * 2, .09); q.ground(x, z, r0, r0 + .61, c, f0, f1, 2, a - s * .5, s, .1); } let px = x, py = ly, pz = z; for (let i = 1; i <= 5; i++) { const d = i / 5 * 8, u = x + cos(a) * d, v = z + sin(a) * d, b = Math.max(ly + (gy(u, v) + .25 - ly) * (i / 5) ** .8, gy(u, v) + .25); q.line(px, py, pz, u, b, v, .1 + d * .16 - .25 * (i < 1), .1 + d * .19, c, .1 * (1 - (i - 1) / 5), .1 * (1 - i / 5)); px = u; py = b; pz = v; } S.glow.put(x, ly, z, .3, .3, 1, 0, 0, C(0xfff0c8), .45); }
    if (!(e.sleep > 0 || e.lure > 0 || e.lit > 0 || e.root > 0 || e.motes || e.hoist > 0 || e.guard > 0 || e.tauntT > 0)) return 0; open(); let top = 0; const Y = y + h;
    if (e.sleep > 0) { for (let i = 0; i < 3; i++) { const k = (t * .5 + i / 3) % 1, s = .07 + k * .09, a = sin(k * PI) * .95, X0 = .1 + k * .3, Y0 = .12 + k * .55, c = C(0xc79ad0); q.sign(x, Y, z, X0 - s, Y0 + s, X0 + s, Y0 + s, .035, c, a); q.sign(x, Y, z, X0 + s, Y0 + s, X0 - s, Y0 - s, .035, c, a); q.sign(x, Y, z, X0 - s, Y0 - s, X0 + s, Y0 - s, .035, c, a); } top = .35; }
    if (e.lure > 0) { const c = C(e.walkT ? 0x9fb0e0 : 0xd0607c); for (let i = 0; i < 2; i++) { const k = (t * .7 + i * .5) % 1; note(q, x + sin(t * 2 + i * 3) * .22, Y + .12 + k * .45, z, .9, c, sin(k * PI), i + 1); } top = .35; }
    if (e.lit > 0) { const f = Math.min(1, e.lit) * .3; q.ground(x, z, 0, feet * 1.5, C(LIGHT), f, 0, 12, 0, TAU, .05); for (let i = 0; i < 2; i++) { const k = (t * .6 + i * .5) % 1, a = i * 2.4 + t * .3; S.glow.put(x + cos(a) * w, y + k * h, z + sin(a) * w, .055, .055, 1, 0, 0, C(LIGHT), sin(k * PI)); } }
    if (e.root > 0) for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, r = feet * .95, u = x + cos(a) * r, v = z + sin(a) * r, g = gy(u, v); S.chip.put(u, g + .06, v, .13, .12, .05, -a + PI / 2, i % 2 ? 1.2 : 0, C(P.iron), .85); }
    if (e.motes) for (let i = 0; i < Math.min(8, e.motes); i++) { const a = t * 1.2 + i * 2.4, p = .7 + .3 * sin(t * 5 + i * 2); S.glow.put(x + cos(a) * (w + .1), y + h * (.35 + (i * .37 % 1) * .6), z + sin(a) * (w + .1), .1 * p, .1 * p, 1, 0, 0, C(0xd6e27a), 1.1); }
    if (e.hoist > 0) { const c = C(0xa88c5a); q.line(x, Y - .1, z, x + .1, Y + 2.8, z, .05, .035, c, 1, 0); q.hoop(x, y + h * .55, z, w * .8, .06, c, 1, 12); }
    if (e.guard > 0) { const c = C(LIGHT), a = Math.min(1, e.guard * 2) * .55, r = mob ? 1.05 : w + .3; q.ground(x, z, r * .62, r, c, 0, a * .42, 28); q.ground(x, z, r, r + .05, c, a * .9, 0, 28); const l = (t * .5) % 1; q.hoop(x, y + .05 + l * .7, z, r * (1 - l * .12), .09, c, a * .3 * (1 - l), 28); }
    if (e.tauntT > 0) { const c = C(0xe0593f), b = 1 + .15 * sin(t * 9); q.sign(x, Y + .1, z, 0, .12, 0, .38 * b, .07, c, 1); q.sign(x, Y + .1, z, 0, 0, 0, .05, .07, c, 1); top = .4; }
    return top;
  };
  return { DUR, start, DRAW, status, boom, funken, ratte };
};

// ---------- Fallen auf dem Feld: je Art ein InstancedMesh ----------
G.createTraps = ({ scene }) => {
  const K = G.F, Zg = K.gear, P = K.PAL, A = K.add, root = new THREE.Group(), MAX = 48; root.name = 'traps'; scene.add(root);
  const geo = f => { const g = K.node(null, 'root'); f(g); K.bake(g); return g.children.find(m => m.isMesh && !m.material.userData.glow).geometry; };
  const erde = (g, r, h, n = 16, c = P.mud) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + sin(i * 7) * .15, q = r * (1 + .12 * sin(i * 5)); A(g, 'rock', [i % 4 ? c : K.tint(P.path, .35), 0], [cos(a) * q, h * .2, sin(a) * q], [.13 + .07 * Math.abs(sin(i * 3)), h * (1 + .5 * sin(i * 11)), .13], [0, i, 0]); } };
  const KIND = {
    eisen: g => Zg.at(g, [0, .02, 0], [0, 0, 0], 2.7, h => Zg.eisen(h, 1)),
    eisenZu: g => Zg.at(g, [0, .02, 0], [0, 0, 0], 2.7, h => Zg.eisen(h, 0)),
    draht: g => { for (const s of [-1, 1]) { A(g, K.tube([[0, -.1, s * .85], [.02, .3, s * .86], [0, .62, s * .85]], [.045, .042, .036], { seg: 8, sub: 3 }), P.woodDark); erde(g, .001, .08, 2); } Zg.seil(g, [[0, .2, -.85], [0, .17, 0], [0, .2, .85]], .009, P.linen); for (const s of [-1, 1]) Zg.at(g, [.02, .62, s * .85], [0, -PI / 2, 0], .72, h => Zg.armbrust(h)); for (const z of [-.4, .05, .45]) A(g, 'ball', P.bronze, [0, .17, z], [.05, .05, .05]); },
    pfahl: g => { for (let i = 0; i < 9; i++) { const z = (i % 5 - 2) * .27 + (i > 4 ? .13 : 0), x = i > 4 ? .22 : -.1, h = .5 + .12 * sin(i * 5); A(g, K.tube([[x, -.08, z], [x - .16, h * .6, z + .02 * sin(i * 3)], [x - .3, h, z]], [.05, .044, .002], { seg: 7, sub: 4 }), i % 3 ? P.wood : P.woodDark); } A(g, K.tube([[-.08, .14, -.75], [-.1, .16, 0], [-.08, .14, .75]], .032, { seg: 7, sub: 3 }), P.woodDark); erde(g, .32, .09, 9); },
    fass: g => { Zg.faesschen(g, [0, .1, 0], 1.75, [.16, .4, .12], true); erde(g, .22, .14, 11); },
    nest: g => { Zg.nest(g, [0, .1, 0], 2); erde(g, .24, .13, 12); },
    grab: g0 => Zg.at(g0, [0, .02, 0], [0, 0, 0], .82, g => { erde(g, .62, .12, 24); A(g, 'cyl', [0x0c0908, 0], [0, .035, 0], [1.12, .03, 1.0]); A(g, 'box', P.stoneDark, [.62, .27, 0], [.1, .62, .4], [0, 0, -.14]); A(g, 'cyl', P.stoneDark, [.66, .56, 0], [.4, .1, .4], [0, 0, PI / 2 - .14]); Zg.knochenhand(g, [-.2, .22, .2], [.2, .5, .2], 1.9); Zg.knochenhand(g, [.1, .16, -.24], [-.2, 2, -.3], 1.7); Zg.knochenhand(g, [-.3, .1, -.16], [0, 1, .5], 1.5); }),
    grube: g => { erde(g, 1.12, .15, 36); A(g, 'cyl', [0x0a0807, 0], [0, .04, 0], [2.15, .03, 2.15]); for (let i = 0; i < 7; i++) { const a = i * 2.4; A(g, K.tube([[cos(a) * .9, .1, sin(a) * .9], [cos(a) * .3, .06 + i * .012, sin(a + .6) * .4]], .045, { seg: 6 }), i % 2 ? P.wood : P.woodDark); } },
    schelle: g => { for (const [x, z] of [[-.3, .1], [.28, .16], [0, -.32]]) { A(g, K.tube([[x, -.05, z], [x, .34, z]], .016, { seg: 6 }), P.wood); Zg.bell(g, [x, .33, z], .13); } },
  };
  const mat = K.shine(K.bodyMat.clone()), M = {}, d = new THREE.Object3D(), born = new WeakMap();
  const mesh = k => M[k] || (M[k] = (() => { const m = new THREE.InstancedMesh(geo(KIND[k]), mat, MAX); m.frustumCulled = false; m.count = 0; m.castShadow = m.receiveShadow = true; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3).fill(1.5), 3); root.add(m); return m; })());
  // Schein am Boden unter jeder scharfen Falle: ein Zeichenaufruf für alle, Stärke steckt in der Instanzfarbe; die Mitte bleibt frei, damit die Falle ihre Farbe behält
  const RING = { eisen: .82, draht: 1.2, pfahl: 1, fass: .7, nest: .66, grab: .9, grube: 1.4 }, sc = G.K.show(0x8acee6);
  const schein = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6, uniforms: { c: { value: sc } },
    vertexShader: 'varying vec2 q; varying float s; void main() { q = position.xz; s = instanceColor.r; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform vec3 c; varying vec2 q; varying float s; void main() { float r = length(q), a = (smoothstep(.4, .65, r) * smoothstep(1., .5, r) * .3 + smoothstep(.07, .02, abs(r - .9)) * .48) * s; if (a < .004) discard; gl_FragColor = vec4(c, a); }' }), MAX * 2);
  schein.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 6), 3); schein.frustumCulled = false; schein.count = 0; schein.visible = false; root.add(schein);
  const HOCH = new THREE.Vector3(0, 1, 0), nv = new THREE.Vector3(), dreh = new THREE.Quaternion();
  const lege = (m, x, y, z, ry, s, w = .3) => { nv.set(G.height(x - w, z) - G.height(x + w, z), w * 2, G.height(x, z - w) - G.height(x, z + w)).normalize(); d.position.set(x, y, z); d.quaternion.setFromUnitVectors(HOCH, nv).multiply(dreh.setFromAxisAngle(HOCH, ry)); d.scale.setScalar(s); d.updateMatrix(); m.setMatrixAt(m.count++, d.matrix); }; // liegt am Hang flach auf, egal wie gedreht
  const put = (k, x, y, z, ry, s) => { const m = mesh(k); if (m.count < MAX) lege(m, x, y, z, ry, s); };
  return {
    group: root,
    update(list, dt, T = 0) {
      for (const k in M) M[k].count = 0; schein.count = 0;
      for (const t of list || []) {
        if (!t.alive) continue; let a = born.get(t) || 0; born.set(t, a += dt); const id = t.id || 0, quer = t.kind === 'draht' || t.kind === 'pfahl', ry = quer ? sin(id * 7) * .22 : id * 2.4, q = Math.min(1, a * 3.5), rise = 1 - (1 - q) ** 3, fade = t.sprung ? clamp((t.ttl - .05) * 2.5, 0, 1) : clamp(t.ttl * 2, 0, 1); if (t.sprung && (t.kind === 'fass' || t.kind === 'nest')) continue;
        const y = G.height(t.x, t.z), hop = t.sprung ? Math.max(0, sin(Math.min(1, t.sprung * 4) * PI)) * .32 : t.click > 0 && t.kind !== 'grab' ? sin(t.click * 40) * .02 : 0, zu = t.kind === 'eisen' && t.sprung;
        put(zu ? 'eisenZu' : t.kind, t.x, y + hop - (1 - rise * fade) * .35, t.z, ry, (.8 + .2 * rise) * (fade < 1 ? .6 + .4 * fade : 1)); if (t.kind === 'eisen' && t.owner && t.owner.key === 'glocke+falle' && !zu) put('schelle', t.x, y, t.z, ry, 1);
        if (!t.sprung && schein.count < MAX * 2) { const i = schein.count, r = RING[t.kind] || .9; lege(schein, t.x, y + .1, t.z, 0, r, r * .7); schein.instanceColor.setX(i, rise * fade * (t.wait > .3 ? .4 : .92 + .08 * sin(T * 2 + id))); } // lädt sie nach, glimmt es nur
      }
      schein.visible = schein.count > 0; if (schein.count) schein.instanceMatrix.needsUpdate = schein.instanceColor.needsUpdate = true;
      for (const k in M) { const m = M[k]; m.visible = m.count > 0; if (m.count) m.instanceMatrix.needsUpdate = true; }
    },
    warm() { for (const k in KIND) mesh(k); }, clear() { for (const k in M) { M[k].count = 0; M[k].visible = false; } schein.count = 0; schein.visible = false; },
  };
};
}
