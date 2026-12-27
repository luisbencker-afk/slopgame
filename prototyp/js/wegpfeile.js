// Laufende Pfeile auf den Wegen der Gegner, solange ein Trupp auf dem Feld gewählt ist (view.js, overlays).
// G.WEGPFEILE(scene, { ton, calm }) → { update(dt, T, S, seite) }: seite = Spieler, dessen Wege zu sehen sind, sonst -1. Die Wege kommen aus S.pfade(seite).
{
const G = window.G, LOOK = { HALB: .44, ABSTAND: 1.6, LAUF: .8, WELLE: 11, WELLTEMPO: 4.2, DECK: .92, FARBE: [.86, .2, .12], HELL: [1, .8, .5] };
const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// Feld für Feld gelaufene Ecken zu einer ruhigen Linie glätten, dann in gleichen Abständen abtasten
function glatt(p) {
  let l = []; for (let i = 0; i < p.length; i++) { if (i) l.push([(p[i - 1][0] + p[i][0]) / 2, (p[i - 1][1] + p[i][1]) / 2]); l.push(p[i]); }
  // Von Fels- und Mauerecken hält die Linie .4 Abstand: Wer beim Glätten zu nah kommt, wird vom gesperrten Feld weggeschoben
  const frei = (x, z) => { for (let c = Math.floor(x) - 1, c1 = c + 2; c <= c1; c++) for (let r = Math.floor(z) - 1, r1 = r + 2; r <= r1; r++) { if (!G.blocked(c, r)) continue; const a = Math.max(c, Math.min(c + 1, x)), b = Math.max(r, Math.min(r + 1, z)), d = Math.hypot(x - a, z - b); if (d > 1e-6 && d < .4) { x = a + (x - a) / d * .4; z = b + (z - b) / d * .4; } } return G.blocked(Math.floor(x), Math.floor(z)) ? null : [x, z]; };
  for (let k = 0; k < 40; k++) l = l.map((q, i) => !i || i === l.length - 1 ? q : frei((l[i - 1][0] + 2 * q[0] + l[i + 1][0]) / 4, (l[i - 1][1] + 2 * q[1] + l[i + 1][1]) / 4) || q);
  const o = [l[0]], st = .16; let rest = st;
  for (let i = 1; i < l.length; i++) { const d = len(l[i - 1], l[i]); let t = rest; for (; t <= d; t += st) o.push([l[i - 1][0] + (l[i][0] - l[i - 1][0]) * t / d, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * t / d]); rest = t - d; }
  for (const p of o) { const g = steg(p[0], p[1]); if (g) { p[0] -= g.v * g.s * g.w; p[1] += g.v * g.c * g.w; } } // über Brücken mittig auf den Bohlen
  return o;
}
const weich = t => (t = Math.max(0, Math.min(1, t)), t * t * (3 - 2 * t));
// Brücke an einer Stelle: v Abstand von der Achse, c und s ihre Richtung, w wie stark sie gilt (0..1), y Höhe der Bohlen in der Mitte
function steg(x, z) {
  let t = null; for (const b of G.BRIDGES || []) { const dx = x - b.x, dz = z - b.z, c = Math.cos(b.a), s = Math.sin(b.a), u = dx * c + dz * s, v = dx * s - dz * c, h = b.len / 2, w = weich((h + 2 - Math.abs(u)) / 1.7) * weich((2 - Math.abs(v)) / .8);
    if (w > 0 && (!t || w > t.w)) t = { v, w, c, s, y: Math.max(G.height(b.x + u * c, b.z + u * s), .16 + .1 * (1 - Math.min(1, (u / h) ** 2)) - Math.max(0, Math.abs(u) - h - .25) * .6) }; }
  return t;
}
// Wo ein Weg auf einem schon gezeichneten läuft, reicht einer: Stücke [von, bis) der Linie l, die eigene Pfeile brauchen. Punkte liegen .16 auseinander.
// Kurzes Kreuzen unterbricht nicht, und wer sich nur kurz löst (die Felder der Wege schwanken), bekommt dort keine eigenen. 1.15, weil auf gemeinsamer Strecke oft einer ein Feld neben dem anderen läuft
G.WEGSTUECKE = (l, alt) => {
  const n = l.length, frei = l.map(p => !alt.some(q => len(p, q) < 1.15)), laeufe = []; for (let i = 0; i < n; i++) { const v = laeufe[laeufe.length - 1]; if (v && v[2] === frei[i]) v[1] = i + 1; else laeufe.push([i, i + 1, frei[i]]); }
  const glaette = (art, unter, rand) => { for (const s of laeufe) if (s[2] === art && s[1] - s[0] < unter && (rand || s[0] > 0 && s[1] < n)) s[2] = !art; for (let i = laeufe.length - 1; i > 0; i--) if (laeufe[i][2] === laeufe[i - 1][2]) laeufe.splice(i - 1, 2, [laeufe[i - 1][0], laeufe[i][1], laeufe[i][2]]); };
  glaette(true, 16, false); glaette(false, 24, false);
  return laeufe.filter(s => s[2]).map(([a, b]) => [Math.max(0, a - 3), Math.min(n, b + 3)]).filter(([a, b]) => b - a >= 8);
};
G.WEGPFEILE = (scene, { ton, calm }) => {
  const farbe = c => { const q = ton(c); return new THREE.Vector3(q.r, q.g, q.b); };
  const u = { uT: { value: 0 }, uA: { value: 0 }, uF: { value: farbe(LOOK.FARBE) }, uH: { value: farbe(LOOK.HELL) }, uD: { value: farbe([.07, .03, .02]) } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, extensions: { derivatives: true },
    vertexShader: 'attribute vec3 weg; varying vec3 w; void main() { w = weg; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    // w: Weglänge, quer -1..1, Deckkraft an den Enden. Ein Pfeil ist ein offener Winkel mit dunklem Saum, darüber läuft eine Lichtwelle zur Burg
    fragmentShader: `uniform float uT, uA; uniform vec3 uF, uH, uD; varying vec3 w;
      void main() {
        float s = w.x - uT * ${LOOK.LAUF.toFixed(2)}, q = abs(w.y), v = fract(s / ${LOOK.ABSTAND.toFixed(2)}) * ${LOOK.ABSTAND.toFixed(2)} - .7, f = abs(v + q * .4) , aa = max(fwidth(w.x), .012);
        float rand = 1. - smoothstep(.72, .86, q), saum = 1. - smoothstep(.82, 1., q);
        float strich = (1. - smoothstep(.085 - aa * .5, .085 + aa, f)) * rand, dunkel = (1. - smoothstep(.09, .2 + aa, f)) * saum * .6;
        float welle = pow(.5 + .5 * cos(6.2832 * (w.x - uT * ${LOOK.WELLTEMPO.toFixed(2)}) / ${LOOK.WELLE.toFixed(2)}), 3.);
        float a = max(strich, dunkel) * w.z * uA * mix(.62, 1., welle); if (a < .004) discard;
        gl_FragColor = vec4(mix(uD, mix(uF, uH, welle * .75), strich), a);
      }` });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat); mesh.name = 'wegpfeile'; mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 1; mesh.layers.set(1); scene.add(mesh);
  let von = null, key = '';
  function baue(wege) {
    const pos = [], weg = [], idx = [], alt = [], Q = [-1, -.5, 0, .5, 1];
    for (const roh of wege) {
      const ganz = glatt(roh), stuecke = G.WEGSTUECKE(ganz, alt); alt.push(...ganz);
      for (const [von, bis] of stuecke) { const l = ganz.slice(von, bis), n = l.length, b0 = pos.length / 3; l.forEach((p, i) => { const a = l[Math.max(0, i - 2)], b = l[Math.min(n - 1, i + 2)], d = len(a, b) || 1, nx = -(b[1] - a[1]) / d * LOOK.HALB, nz = (b[0] - a[0]) / d * LOOK.HALB, k = Math.min(1, i / 9, (n - 1 - i) / 7), g = steg(p[0], p[1]);
        Q.forEach((q, j) => { const x = p[0] + nx * q, z = p[1] + nz * q, y = G.height(x, z); pos.push(x, (g ? y + (g.y - y) * g.w : y) + .085, z); weg.push((von + i) * .16, q, k); if (i && j) { const e = b0 + i * 5 + j; idx.push(e, e - 1, e - 6, e, e - 6, e - 5); } }); }); }
    }
    mesh.geometry.dispose(); const g = mesh.geometry = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('weg', new THREE.Float32BufferAttribute(weg, 3)); g.setIndex(idx);
  }
  return { mesh, update(dt, T, S, seite) {
    const an = seite >= 0 && S && S.pfade, k = an ? `${seite}|${G.MAPSEED}|${G.ORT}` : '', neu = an && (von !== S || key !== k);
    if (neu) { von = S; key = k; baue(S.pfade(seite)); u.uA.value = 0; }
    u.uA.value = Math.max(0, Math.min(LOOK.DECK, u.uA.value + (an ? 1 : -1) * (calm ? 1 : dt * 3))); u.uT.value = calm ? 0 : T; mesh.visible = u.uA.value > 0 && !!key;
  } };
};
}
