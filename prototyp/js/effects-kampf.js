// Bilder zu kampf-neu.js: zweite Phase der Anführer, Pfeilhagel und Schildwall. Wird vor effects.js geladen und dort eingemischt.
// draw(S, dt) liest den Stand (S.zonen, e.ruf, e.graeber, e.wall), darum stimmt das Bild auch nach einem Wiedereinstieg. start(f) macht einmalige Stöße aus Ereignissen.
{
const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a, b) => a + Math.random() * (b - a), out = k => 1 - (1 - k) ** 3, h1 = n => { const s = sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const GEIST = 0x9fe0cf, FARBE = { leitwolf: 0xa9bfd6, koenig: 0x6fae98, hauptmann: 0xc4512e, ...(G.HEERE_BILD || {}).FARBE }, CHIP = 0, DUST = 1, GLOW = 2, FLUG = .6, WEG = 1.1;
G.FX_KAMPF = X => {
  const { E, C, P, gy, part, burst } = X, R = E.rib; let bilder = []; const uhr = new WeakMap(), H = G.FX_HEERE ? G.FX_HEERE(X) : null, EL = G.FX_ELEMENTE ? G.FX_ELEMENTE(X) : null; // H: Bilder der neuen Heere, heere-bild.js
  const start = f => {
    const { x, z } = f, y = x === undefined ? 0 : gy(x, z);
    switch (f.t) {
      case 'bossRuf': X.kick(.55); X.go({ t: 'welle', x, z, r: 4.5, color: FARBE[f.key] }); burst(DUST, 22, x, y + .2, z, 3.6, .7, 1.6, .6, -.05, C(P.path)); return true;
      case 'bossRudel': X.kick(.3); return true;
      case 'bossErweckt': X.go({ t: 'welle', x, z, r: 1.7, color: GEIST }); burst(CHIP, 14, x, y + .1, z, 1.6, 3.4, .9, .12, 9, C(P.mud)); burst(DUST, 8, x, y + .2, z, 1.3, .8, 1.2, .5, -.1, C(P.path)); burst(GLOW, 9, x, y + .3, z, .7, 1.8, .9, .13, -.8, C(GEIST)); return true;
      case 'bossWall': X.kick(.5); X.go({ t: 'welle', x, z, r: f.r, color: FARBE.hauptmann }); burst(DUST, 18, x, y + .2, z, 4, .5, 1.3, .5, 0, C(P.path)); return true;
      case 'schildwall': X.kick(.25); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, u = x + cos(a) * f.r, v = z + sin(a) * f.r; part(DUST, u, gy(u, v) + .1, v, cos(a) * .8, rnd(.3, .8), sin(a) * .8, rnd(.7, 1.2), rnd(.3, .5), 0, C(P.path)); part(CHIP, u, gy(u, v) + .1, v, cos(a) * 1.2, rnd(1.4, 2.6), sin(a) * 1.2, .7, .08, 9, C(P.mud)); } return true;
      case 'pfeilsalve': X.kick(.09); return true;
      case 'bossWallEnde': case 'schildwallEnde': burst(DUST, 9, x, y + .2, z, 1.6, .4, 1, .4, 0, C(P.path)); return true;
      case 'befehl': case 'pfeilhagel': return true;
      default: return !!(EL && EL.start(f)) || (H ? H.start(f) : false);
    }
  };
  // Setzschild: Bohlen, Eisenrand, Buckel. a = Blickrichtung nach außen, k 0..1 aus dem Boden gestemmt
  const schild = (x, z, a, k, s, holz, rand, wild) => {
    const dx = cos(a), dz = sin(a), ry = Math.atan2(dx, dz), g = gy(x, z) + (.5 * k - (1 - k) * .55) * s, W = E.wood, lehn = -.16 + wild * .1, q = (u, v, w) => [x - dz * u * s + dx * w * s, g + v * s, z + dx * u * s + dz * w * s];
    for (const u of [-.17, 0, .17]) W.put(...q(u, u ? -.02 : .03, 0), .165 * s, (u ? .92 : 1.02) * s, .06 * s, ry, lehn, holz, u ? .9 : 1.08);
    W.put(...q(0, .3, .035), .54 * s, .07 * s, .05 * s, ry, lehn, rand, 1); W.put(...q(0, -.26, .035), .54 * s, .07 * s, .05 * s, ry, lehn, rand, 1); E.chip.put(...q(0, .03, .07), .2 * s, .2 * s, .13 * s, ry, 0, rand, 1.2);
  };
  // Kuppel aus schwachem Licht mit Rippen; unten kräftiger, damit sie am Boden sitzt
  const kuppel = (x, z, r, c, f) => {
    const N = 22, M = 5, y0 = gy(x, z), y = (u, v, up) => Math.max(gy(u, v), y0 - .3) + up; let l = null;
    for (let j = 0; j <= M; j++) { const w = j / M * PI / 2, q = []; for (let i = 0; i <= N; i++) { const a = i / N * TAU, u = x + cos(a) * cos(w) * r, v = z + sin(a) * cos(w) * r; q.push([u, y0 + (y(u, v, 0) - y0) * (1 - j / M) + sin(w) * r * .72, v]); }
      if (l) for (let i = 0; i < N; i++) { const a0 = .13 * f * (1 - (j - 1) / M) ** 1.5 + .02 * f, a1 = .13 * f * (1 - j / M) ** 1.5 + .02 * f; R.quad(...l[i], ...l[i + 1], ...q[i + 1], ...q[i], c, a0, a0, a1, a1); if (i % 2 === 0) R.line(...l[i], ...q[i], .035, .035, c, .5 * f * (1 - (j - 1) / M), .5 * f * (1 - j / M)); } l = q; }
  };
  const pfeil = (x, y, z, dx, dy, dz, s) => { const e = s / (Math.hypot(dx, dy, dz) || 1); E.wood.along(x, y, z, dx, dy, dz, .7 * s, .021 * s, C(P.straw)); E.wood.along(x - dx * e * .26, y - dy * e * .26, z - dz * e * .28, dx, dy, dz, .2 * s, .042 * s, C(P.linen)); E.wood.along(x + dx * e * .32, y + dy * e * .32, z + dz * e * .37, dx, dy, dz, .09 * s, .04 * s, C(P.iron)); };
  const ZEICHNE = {
    pfeile(b, q, weg, dt) {
      const B = G.BEFEHLE.pfeile, t = q.t + weg, c = C(0xc8632e), auf = Math.min(1, t * 5), f = auf * (1 - weg / WEG), r = q.r, [ax, az] = G.outward(q.x, q.z), n = X.calm ? 36 : 110, vx = ax * 5, vz = az * 5, vy = -13;
      R.ground(q.x, q.z, 0, r, C(0x0d0a08), .12 * f, .34 * f, 36); R.ground(q.x, q.z, r - .09, r, c, .85 * f, .85 * f, 48, 0, TAU, .075); if (t < B.VOR) { const k = 1 - t / B.VOR; R.ground(q.x, q.z, r * k, r * k + .1, c, .75, .15, 40, 0, TAU, .08); }
      for (let i = 0; i < n; i++) {
        const an = i * 2.39996, d = r * .97 * Math.sqrt((i + .5) / n), x = q.x + cos(an) * d, z = q.z + sin(an) * d, ti = B.VOR + (Math.floor(h1(i) * B.SALVEN) + h1(i + 50) * .75) * B.DAUER / B.SALVEN, s = t - ti; if (s < -FLUG) continue; const g = gy(x, z);
        if (s < 0) { const px = x + vx * s, py = g + vy * s, pz = z + vz * s; pfeil(px, py + .2, pz, vx, vy, vz, 1); R.line(px - vx * .11, py - vy * .11, pz - vz * .11, px, py, pz, .012, .07, C(P.linen), 0, .42); continue; }
        if (s < dt && !X.calm) { part(DUST, x, g + .08, z, vx * .08, .6, vz * .08, .7, .3, 0, C(P.path)); if (i % 3 === 0) part(CHIP, x, g + .1, z, rnd(-1, 1), 2, rnd(-1, 1), .5, .07, 9, C(P.mud)); }
        const zit = s < .25 ? sin(s * 70) * (.25 - s) * .4 : 0; pfeil(x, g + .2 - weg * .5, z, vx * (1 + zit), vy, vz * (1 + zit), .95);
      }
    },
    schild(b, q, weg) {
      const t = q.t, k = out(Math.min(1, t * 3)) * (1 - out(Math.min(1, weg / WEG * 1.3))), c = C(0xb9a67e), r = q.r, n = Math.round(r * TAU / .52), puls = X.calm ? 1 : .88 + .12 * sin(X.T * 2.2);
      R.ground(q.x, q.z, 0, r, c, .05 * k, .2 * k, 40); R.ground(q.x, q.z, r - .06, r + .02, c, .8 * k, .5 * k, 48, 0, TAU, .075); if (k < .02) return;
      for (let i = 0; i < n; i++) { const a = i / n * TAU, kk = clamp(k * 1.35 - h1(i) * .35, 0, 1); schild(q.x + cos(a) * r, q.z + sin(a) * r, a, kk, .74, C(i % 3 ? P.wood : P.woodDark), C(P.iron), h1(i + 9) - .5); }
      kuppel(q.x, q.z, r, c, k * puls);
    },
  };
  // ---------- Anführer ----------
  const alle = (e, sek, dt) => { const u = (uhr.get(e) || 0) + dt; if (u >= sek || !uhr.has(e)) { uhr.set(e, 0); return true; } uhr.set(e, u); return false; }; // alle sek Sekunden einmal
  const RUFT = {
    leitwolf(e, k, c, y) { const a = PI / 2 - (e.face || 0), mx = e.x + cos(a) * 1.5, mz = e.z + sin(a) * 1.5; E.glow.put(mx, y + 2.3, mz, .3, .25, 1, 0, 0, c, .22); if (!X.calm) for (let i = 0; i < 3; i++) { const w = a + rnd(-.5, .5), v = rnd(1.6, 3.4); part(DUST, mx, y + 2.2, mz, cos(w) * v, rnd(.3, 1.4), sin(w) * v, rnd(.6, 1.1), rnd(.22, .45), -.08, C(0x8e9296)); const u = Math.random() * TAU, d = rnd(1, 3.6); part(DUST, e.x + cos(u) * d, y + .15, e.z + sin(u) * d, cos(u) * 1.5, .25, sin(u) * 1.5, 1.3, rnd(.4, .7), 0, C(0x7c8894)); } },
    koenig(e, k, c, y, dt) {
      const neu = alle(e, .95, dt);
      for (const g of e.graeber || []) {
        const a = Math.min(1, k * 4), dreh = X.calm ? 0 : X.T * .5, gx = g.x, gz = g.z, gh = gy(gx, gz); R.ground(gx, gz, 0, 1.05, C(0x070605), .85 * a, .55 * a, 24); R.ground(gx, gz, 1.05, 1.11, c, .75 * a, .4 * a, 30, 0, TAU, .08); R.ground(gx, gz, 1.32, 1.35, c, .5 * a, .5 * a, 30, 0, TAU, .08); R.ground(gx, gz, 1.35, 2.1, c, .22 * a, 0, 30, 0, TAU, .08);
        for (let i = 0; i < 9; i++) { const w = i / 9 * TAU + dreh; R.ground(gx, gz, 1.17, 1.28, c, .6 * a, .6 * a, 1, w, .04 + .14 * (i % 3 === 0), .08); }
        for (let i = 0; i < 3; i++) { const h = (k * 2.4 + i / 3) % 1; E.glow.put(gx + cos(i * 2.4) * .5, gh + .1 + h * 1.5, gz + sin(i * 2.4) * .5, .09, .2, 1, 0, 0, c, sin(h * PI) * .9); }
        let l = null; for (let i = 0; i <= 12; i++) { const q = i / 12 * Math.min(1, k * 3), x = e.x + (gx - e.x) * q, z = e.z + (gz - e.z) * q, w = sin(i * 1.9 + X.T * 5) * .16, p = [x + w, gy(x, z) + .16 + sin(q * PI) * .5, z - w]; if (l) R.line(...l, ...p, .05, .05, c, .1 + .3 * q, .1 + .3 * q); l = p; }
        if (neu) X.go({ t: 'hands', x: gx, z: gz });
      }
    },
    hauptmann(e, k, c) { const r = G.BOSS.hauptmann.R; R.ground(e.x, e.z, r - .1, r, c, .9, .6, 64, 0, TAU, .08); R.ground(e.x, e.z, r * k * .98, r * k, c, 0, .7, 56, 0, TAU, .08); },
  };
  if (H) Object.assign(RUFT, H.RUFT);
  const anfuehrer = (e, dt) => {
    const B = G.BOSS[e.key], c = C(FARBE[e.key]), y = gy(e.x, e.z), k = clamp(1 - e.ruf / B.RUF, 0, 1), f = Math.min(1, k * 8);
    R.ground(e.x, e.z, 0, 3.2, C(0x070605), .5 * f, 0, 32); for (let i = 0; i < 3; i++) { const q = X.calm ? (i + 1) / 3 : (k * 2.2 + i / 3) % 1, r = .9 + q * 3.4; R.ground(e.x, e.z, r - .5, r, c, 0, .5 * (1 - q) * f, 44, 0, TAU, .07); }
    RUFT[e.key](e, k, c, y, dt);
  };
  const ZEICHEN = { panzer: 0xa9b4c0, teilt: 0xc79a4c, heilt: 0x6fbf5a, treibt: 0xe2642a, dornen: 0xb04a6a, brut: 0x9aa84a, schirm: 0xe8c860, rache: 0xd0301f, platzt: 0x8fae3a, frost: 0x86c8f0 };
  const wall = e => { const s = e.boss ? 1 : .78, n = e.boss ? 9 : 5, r = e.boss ? 1.75 : 1.02, k = Math.min(1, (G.BOSS.hauptmann.DAUER - e.wall) * 5, e.wall * 4), c = C(FARBE.hauptmann), a = PI / 2 - (e.face || 0); // face: Winkel um y, 0 zeigt nach +z
    R.ground(e.x, e.z, r * .5, r * 1.15, c, 0, .45 * k, 26); for (let i = 0; i < n; i++) { const w = a + (i - (n - 1) / 2) * (e.boss ? .27 : .4); schild(e.x + cos(w) * r, e.z + sin(w) * r, w, k, s, C(i % 2 ? P.ironDark : 0x33302e), C(P.rust), 0); } };
  return {
    start, clear() { bilder = []; if (EL) EL.clear(); },
    draw(S, dt) {
      for (const q of S.zonen || []) if (!bilder.some(b => b.q === q)) bilder.push({ q, weg: 0 });
      for (const b of bilder) { if (!(S.zonen || []).includes(b.q)) b.weg += dt; if (b.weg < WEG) ZEICHNE[b.q.k](b, b.q, b.weg, dt); } if (bilder.some(b => b.weg >= WEG)) bilder = bilder.filter(b => b.weg < WEG);
      if (S.bosse) for (const e of S.enemies) { if (!e.alive) continue; if (e.ruf > 0 && G.BOSS[e.key]) anfuehrer(e, dt); if (e.wall > 0) wall(e); }
      for (const e of S.enemies) if (e.anf && e.alive) for (const [i, z] of e.zeichen.entries()) { const c = C(ZEICHEN[z]), r = 1.75 + i * .42, p = X.calm ? 0 : S.time * (i ? -.5 : .4); R.ground(e.x, e.z, r - .5, r, c, 0, .5, 44, 0, TAU, .07); for (let q = 0; q < 6; q++) R.ground(e.x, e.z, r - .16, r + .1, c, .9, .9, 8, p + q * TAU / 6, .42, .09); }
      if (H) H.draw(S); if (EL) EL.draw(S, dt);
    },
  };
};
}
