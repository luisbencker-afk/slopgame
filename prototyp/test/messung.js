// Leistungsmessung für die Testseite: await mess(700), await mess(1000). Nur von test/view.html geladen.
window.mess = async (n, sec = 8) => {
  q.set('n', n); szene.masse(); S.enemies.forEach(e => { e.hp = e.maxHp = e.maxHp * 4; }); S.castle = 1e9; hand = true; tempo = 0;
  for (let i = 0; i < 60; i++) { V.frame(1 / 60); await new Promise(r => requestAnimationFrame(r)); }
  const gp = [], fr = [], vf = [], st = []; let lt = performance.now(), calls = 0, tris = 0, men = 0, fal = 0; const t0 = lt;
  while (lt - t0 < sec * 1000) {
    await new Promise(r => requestAnimationFrame(r)); const a = performance.now(), d = Math.min(.1, (a - lt) / 1000); fr.push(a - lt); lt = a;
    S.step(Math.min(d, 1 / 30)); const b = performance.now(); st.push(b - a); V.frame(d); vf.push(performance.now() - b); if (V.stats.gpuMs) gp.push(V.stats.gpuMs);
    const x = V.stats; calls = Math.max(calls, x.calls); tris = Math.max(tris, x.tris); men = Math.max(men, x.trupps.men); fal = Math.max(fal, x.trupps.fallen);
  }
  hand = false; const m = a => { a = [...a].sort((x, y) => x - y); return [a[a.length >> 1], a[a.length * .99 | 0], a[a.length - 1]].map(x => +x.toFixed(1)); };
  return { n, trupps: S.units.length + S.enemies.length, men, gefallen: fal, bildabstand: m(fr), gpu: V.stats.gpu, px: V.stats.px, gpuMs: gp.length ? m(gp) : null, darstellung: m(vf), logik: m(st), calls, tris, dichte: V.density, stufe: V.quality, phase: S.phase };
};
// Dauerlast ohne Bildtakt: Bild rechnen, auf die Karte warten, nächstes Bild. Liefert ms je Bild (CPU + GPU nacheinander), unabhängig von Drosselung des Fensters.
window.dauer = (bilder = 60, dt = 1 / 60) => { const g = c.getContext('webgl2') || c.getContext('webgl'), p = new Uint8Array(4), t = []; for (let i = 0; i < bilder; i++) { if (dt) S.step(dt); const a = performance.now(); V.frame(dt || .001); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, p); t.push(performance.now() - a); } const u = t.slice(8).sort((a, b) => a - b); return [u[u.length >> 1], u[u.length * .95 | 0], u[u.length - 1]].map(x => +x.toFixed(1)); };
