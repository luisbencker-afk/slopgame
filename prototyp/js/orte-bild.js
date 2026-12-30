// Wie die Schauplätze aussehen (js/orte.js: was sie sind). Geladen nach surfaces.js und vor world-nature.js. Nur Darstellung.
// G.BILD = null im Waldland, sonst die Beschreibung des Orts G.ORT. Es lebt immer nur dieser eine Ort, neue Bilddateien braucht keiner:
//   look      Werte für LOOK in models-world.js (Dunst, Sonne, Himmel) · himmel [r,g,b]: Tönung des Umgebungslichts
//   tag(t)    färbt eine Tageszeit aus DAY (view.js) um · luft: { near, far } verschiebt den Entfernungsnebel
//   farben    Grundfarben des Bodens [tief, mittel, hoch, trocken, rötlich] · weg: GLSL der Fahrbahn, nach boden (wF, wS, wR, wL, vS: siehe models-world.js) · boden, glut: GLSL am Ende der Bodenfarbe und als Eigenleuchten · wasser: GLSL nach der Wasserfarbe
//   (Achtung: r0, r1, v0, m0 … sind in three.js Makros)
//   mantel    GLSL je Stoff ('fest', 'pflanze', 'tuch'), wird allen Welt-Materialien übergezogen (Schnee, Moos, Asche): oN Normale und oP Lage in der Welt, oA Rauschen 0..1
//   baum(a, fleck, rand, x, z) → Baumart oder '' (kein Baum) · formen(o) ändert die Baumformen, bevor sie wachsen · menge { gras: .3, … } Anteil je Pflanzenart, 1 = wie im Wald, schilf: Faktor
//   bau(ctx)  zusätzliche Bauten → { group, update?, setQuality? } · wetter: Teilchen, siehe flocken()
G.jeKarte(G => {
const K = G.K, P = K.PAL, SURF = G.SURF, PI = Math.PI, lin = h => new THREE.Color(h).convertSRGBToLinear();
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const calm = !!(globalThis.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const v3 = (h, k = 1) => { const c = lin(h); return `vec3(${(c.r * k).toFixed(4)}, ${(c.g * k).toFixed(4)}, ${(c.b * k).toFixed(4)})`; };
// Tageszeit umfärben: Sonne, Himmel und Dunst zu festen Tönen hin, Belichtung und Tönung als Faktoren, night: so dunkel ist es mindestens (dann brennen Laternen und Fackeln)
const faerben = (t, o) => { t.sun.lerp(lin(o.sun), o.k); t.hemi.lerp(lin(o.hemi), o.k); t.fog.lerp(lin(o.fog), o.fk ?? .7).multiplyScalar(.35 + .65 * Math.min(1, t.mul.y)); t.si *= o.si; t.hi *= o.hi; t.mul.multiply(new THREE.Vector3(...o.mul)); t.lo.multiply(new THREE.Vector3(...o.lo)); t.top.multiply(new THREE.Vector3(...o.top)); t.night = Math.max(t.night, o.night); t.air *= o.air ?? 1; t.mag *= o.mag ?? 1; };

// ---------- Teilchen in der Luft: ein Würfel aus Punkten wandert mit dem Blick, alles rechnet die Grafikkarte ----------
// n Menge, fall/wind Tempo, size Größe in Feldern, glut Anteil glimmender Teilchen (steigen auf), farbe, box [x, y, z]
const flocken = o => {
  const n = o.n, pos = new Float32Array(n * 3), aux = new Float32Array(n * 2), r = G.mulberry(77); for (let i = 0; i < n; i++) { pos.set([r(), r(), r()], i * 3); aux.set([r(), r()], i * 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aX', new THREE.BufferAttribute(aux, 2));
  const U = { uT: SURF.uniforms.uT, uC: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector3(...o.box) }, uP: { value: 500 }, uF: { value: lin(o.farbe) }, uO: { value: o.deck } };
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U,
    vertexShader: `attribute vec2 aX; uniform float uT, uP; uniform vec3 uC, uB; varying float vA, vG; void main() { vG = step(1. - ${(o.glut || 0).toFixed(3)}, aX.y); float s = .6 + .8 * aX.x, up = mix(-${o.fall.toFixed(2)}, .55, vG);
      vec3 v = vec3(${o.wind[0].toFixed(2)} * (.7 + .6 * aX.y), up * s, ${o.wind[1].toFixed(2)}), p = position * uB + v * uT + vec3(sin(uT * (.5 + aX.x) + aX.y * 40.), 0., cos(uT * (.4 + aX.y) + aX.x * 40.)) * ${o.taumel.toFixed(2)};
      vec3 lo = uC - uB * vec3(.5, 0., .5); lo.y = -.3; p = lo + mod(p - lo, uB); vec4 q = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; float e = min(p.x - lo.x, lo.x + uB.x - p.x), h = (p.y - lo.y) / uB.y;
      vA = smoothstep(0., 2., e) * smoothstep(1., .75, h) * mix(1., (.55 + .45 * sin(uT * (3. + 5. * aX.x) + aX.y * 90.)) * smoothstep(.65, .2, h), vG); gl_PointSize = clamp(uP * s * mix(${o.size.toFixed(3)}, .045, vG) / -q.z, 1.2, 14.); }`,
    fragmentShader: `uniform vec3 uF; uniform float uO; varying float vA, vG; void main() { vec2 q = gl_PointCoord * 2. - 1.; float r = dot(q, q); if (r > 1.) discard; gl_FragColor = vec4(mix(uF, vec3(3.2, .95, .16), vG), (1. - r) * vA * mix(uO, 1., vG)); }` });
  const p = new THREE.Points(g, m), d = new THREE.Vector3(); p.name = 'regung-luft'; p.frustumCulled = false; p.renderOrder = 7; p.visible = !calm;
  p.onBeforeRender = (rd, sc, cam) => { cam.getWorldDirection(d); const k = Math.min(46, cam.position.y / Math.max(.2, -d.y)) * .82; U.uC.value.set(cam.position.x + d.x * k, 0, cam.position.z + d.z * k); const t = rd.getRenderTarget(); U.uP.value = cam.projectionMatrix.elements[5] * (t ? t.height : 700) * .5; };
  return { mesh: p, setQuality: q => { g.setDrawRange(0, Math.round(n * ({ ultra: 1, hoch: .8, mittel: .6, niedrig: .4 }[q] || .8))); } };
};

//   felsen() → Felder mit Felsen, auf denen ein kleiner toter Baum steht
// ---------- Behauener, verwitterter Stein: alles landet in einem Netz ----------
const steinmetz = seed => {
  const rng = G.mulberry(seed), pos = [], nor = [], col = [], idx = [], rr = (a, b) => a + rng() * (b - a), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), n3 = new THREE.Matrix3(), a3 = new THREE.Vector3(), HELL = lin(0xa39a8e), DUNKEL = lin(0x6a625a), RUSS = lin(0x26211f), c = new THREE.Color();
  let basis = new THREE.Matrix4();
  // g liegt in eigenen Maßen; pos/rot/scale setzen es an seinen Platz. Unten dunkler, oben Asche (macht der Mantel)
  const add = (g, p, r = [0, 0, 0], sc = [1, 1, 1], ton = rng()) => {
    m4.compose(a3.set(...p), q4.setFromEuler(e4.set(...r)), new THREE.Vector3(...sc)).premultiply(basis); g.applyMatrix4(m4); const P0 = g.attributes.position, N0 = g.attributes.normal, b = pos.length / 3;
    for (let i = 0; i < P0.count; i++) { const x = P0.getX(i), y = P0.getY(i), z = P0.getZ(i), n = G.noise(x * 1.7 + 30, z * 1.7 + y * 1.3); pos.push(x, y, z); nor.push(N0.getX(i), N0.getY(i), N0.getZ(i)); c.copy(DUNKEL).lerp(HELL, clamp(.25 + ton * .45 + (n - .5) * .9, 0, 1)).lerp(RUSS, smooth(.6, .85, G.noise(x * .8 + 9, z * .8 + y)) * .6).multiplyScalar(.62 + .38 * smooth(-.05, .45, y - G.land(x, z))); col.push(c.r, c.g, c.b); }
    for (const i of g.index.array) idx.push(i + b);
  };
  // Quader mit abgestoßenen Kanten
  const block = (p, s, r, rauh = .1, ton) => { const g = new THREE.BoxGeometry(1, 1, 1, 2, 2, 2), P0 = g.attributes.position, k = new Map(), m = Math.min(...s); for (let i = 0; i < P0.count; i++) { const v = [P0.getX(i), P0.getY(i), P0.getZ(i)], id = v.join(), e = v.filter(a => Math.abs(a) > .4).length; if (!k.has(id)) k.set(id, [rr(-1, 1), rr(-1, 1), rr(-1, 1), rr(.4, 1)]); const w = k.get(id), ein = (e > 1 ? .07 : 0) + (e > 2 ? .1 : 0); for (let a = 0; a < 3; a++) v[a] = v[a] * s[a] - Math.sign(v[a]) * ein * m * w[3] * 1.5 + w[a] * rauh * m * .35; P0.setXYZ(i, ...v); } g.computeVertexNormals(); add(g, p, r, undefined, ton); };
  // Säulentrommel mit Rillen; bruch: abgebrochenes Ende
  const trommel = (p, r, h, rot, bruch = 0) => { const n = 28, g = new THREE.CylinderGeometry(r, r * 1.03, h, n, 3), P0 = g.attributes.position, ph = rr(0, 9); for (let i = 0; i < P0.count; i++) { let x = P0.getX(i), y = P0.getY(i), z = P0.getZ(i); const l = Math.hypot(x, z); if (l > .01) { const a = Math.round((Math.atan2(z, x) / PI + 1) * n / 2), k = (a % 2 ? .9 : 1) * (1 - .1 * smooth(.75, .95, G.noise(a * .4 + ph, y * 5))); x *= k; z *= k; } if (y > h * .4) y -= bruch * (G.noise(x * 7 + ph, z * 7) - .1); P0.setXYZ(i, x, y, z); } g.computeVertexNormals(); add(g, p, rot); };
  const saeule = (x, z, h, r = .2) => { const y = G.land(x, z); in4(x, y, z, [rr(-.05, .05), rr(0, 6), rr(-.05, .05)], () => { block([0, .06, 0], [r * 3, .3, r * 3]); trommel([0, .27, 0], r * 1.22, .14); let t = .34; while (t < h) { const k = Math.min(rr(.42, .62), h - t + .08), ende = t + k >= h; trommel([rr(-.012, .012), t + k / 2, rr(-.012, .012)], r * (1 - t * .035), k - .012, [0, rr(0, 6), 0], ende ? .32 : 0); t += k; } }); };
  const liegend = (x, z, n, r, a) => { for (let i = 0, d = 0; i < n; i++) { const l = rr(.45, .75), px = x + Math.cos(a) * (d + l / 2), pz = z + Math.sin(a) * (d + l / 2); trommel([px, G.land(px, pz) + r * .72, pz], r, l, [PI / 2 + rr(-.06, .06), 0, a - PI / 2 + rr(-.1, .1)], i === n - 1 ? .3 : 0); d += l + rr(.02, .3); } };
  const in4 = (x, y, z, r, f) => { const b = basis; basis = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(1, 1, 1)).premultiply(b); f(); basis = b; };
  const schutt = (x, z, n, r, s = .2) => { for (let i = 0; i < n; i++) { const a = rng() * 7, d = Math.sqrt(rng()) * r, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, k = s * rr(.4, 1.2); block([px, G.land(px, pz) + k * .25, pz], [k * rr(.8, 1.5), k * .8, k], [rr(-.4, .4), rng() * 6, rr(-.4, .4)], .3); } };
  // Gemauertes Stück längs x, hoch(u) gibt die Kronenhöhe an der Stelle u (0..1), loch(x, y) lässt Steine weg
  const mauer = (L, d, hoch, loch = () => false, sh = .17) => { for (let j = 0; j < 40; j++) { let x = -L / 2 - (j % 2 ? .16 : 0), da = false; while (x < L / 2 - .02) { const w = rr(.3, .5), x0 = Math.max(x, -L / 2), x1 = Math.min(x + w, L / 2), m = (x0 + x1) / 2; x += w; if (x1 - x0 < .08 || (j + .6) * sh > hoch(m / L + .5) || loch(m, (j + .5) * sh)) continue; da = true; const voll = rng() < .25; for (const q of voll ? [0] : [-1, 1]) if (voll || (j + 2) * sh < hoch(m / L + .5) || rng() < .6) block([m, (j + .5) * sh, q * d / 4 + rr(-.02, .02)], [x1 - x0 - .012, sh - .01, voll ? d : d / 2 * rr(.94, 1.06)], [0, rr(-.05, .05), 0], .14); } if (!da && j > 3) break; } };
  // Spitzbogen über der Öffnung w, Kämpfer auf Höhe y; teil: wie viel davon noch steht (0..1, von links)
  const bogen = (x0, w, y, d, teil = 1) => { const R = w * .92, n = 7, end = Math.acos((R - w / 2) / R); for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const t = (i + .5) / n, lauf = s < 0 ? t / 2 : 1 - t / 2; if (lauf > teil) continue; const a = t * end, cx = x0 - s * (R - w / 2), px = cx + s * Math.cos(a) * (R + .13), py = y + Math.sin(a) * (R + .13); block([px, py, 0], [.3, R * end / n * 1.12, d * 1.08], [0, 0, s < 0 ? -a : a], .08, .8); } };
  // Standbild eines Kriegers im Mantel, beide Hände auf dem Schwert; ohne Kopf, wenn gebrochen
  const standbild = (x, z, ry, s, kopf) => in4(x, G.land(x, z), z, [0, ry, rr(-.05, .05)], () => {
    block([0, .12 * s, 0], [1.15 * s, .4 * s, 1.0 * s]); block([0, .5 * s, 0], [.86 * s, .5 * s, .74 * s]); block([0, .8 * s, 0], [1 * s, .14 * s, .86 * s]);
    const prof = [[.4, 0], [.37, .3], [.31, .75], [.27, 1.1], [.33, 1.42], [.37, 1.62], [.27, 1.78], [.12, 1.86], [.1, 1.95], [.001, 1.97]], g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 40), P0 = g.attributes.position; for (let i = 0; i < P0.count; i++) { const x = P0.getX(i), y = P0.getY(i), z = P0.getZ(i), a = Math.atan2(z, x), f = 1 + .11 * smooth(1.3, .2, y) * Math.sin(a * 9 + y * 1.6) + .05 * Math.sin(a * 17 - y * 3) * smooth(1.5, .4, y); P0.setXYZ(i, x * f * (y > 1.25 ? 1.12 : 1), y, z * f * .74); } g.computeVertexNormals(); add(g, [0, .86 * s, 0], [0, 0, 0], [s, s, s], .8);
    for (const q of [-1, 1]) { block([q * .4 * s, 2.38 * s, 0], [.26 * s, .22 * s, .34 * s], [0, 0, q * -.35], .12, .8); const arm = (a, b, r) => { const v = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), g = new THREE.CylinderGeometry(r, r * 1.15, v.length(), 10, 1), q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize())); add(g, a.map((t, i) => (t + b[i]) / 2 * s), [q.x, q.y, q.z], [s, s, s], .8); }; arm([q * .42, 2.34, .02], [q * .38, 1.95, .2], .085); arm([q * .38, 1.95, .2], [q * .05, 1.92, .42], .075); }
    block([0, 1.36 * s, .42 * s], [.13 * s, 1.0 * s, .05 * s], [0, 0, 0], .04, .9); block([0, 1.86 * s, .42 * s], [.46 * s, .07 * s, .08 * s], [0, 0, 0], .04, .9); block([0, 2.0 * s, .42 * s], [.07 * s, .24 * s, .07 * s], [0, 0, 0], .04, .9);
    if (kopf) { const g = new THREE.SphereGeometry(.2, 18, 14), P0 = g.attributes.position; for (let i = 0; i < P0.count; i++) { let x = P0.getX(i), y = P0.getY(i), z = P0.getZ(i); if (z > .06 && y < .08) { z -= .07; } P0.setXYZ(i, x * .95, y * 1.25, z * 1.08); } g.computeVertexNormals(); add(g, [0, 2.96 * s, .02 * s], [.25, 0, 0], [s, s, s], .8); } });
  const netz = name => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, SURF.mat('rock', { vertexColors: true, scale: .7, bump: .8 })); m.name = name; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; return m; };
  return { rng, rr, block, trommel, saeule, liegend, schutt, mauer, bogen, standbild, in4, netz };
};
const FB = o => G.ROCKS.filter((_, i) => i % 3 === o); // jeder dritte Fels trägt etwas Hohes: auf gesperrten Feldern steht es keinem Trupp im Weg
let WL = null; const wegAb = (x, z) => { WL = WL || G.ROUTES.map((_, k) => { const p = G.weglinie(k).p; return p.filter((_, i) => i % 3 === 0 || i === p.length - 1); }); let d = 99; for (const L of WL) for (let i = 1; i < L.length; i++) { const [a, b] = L[i - 1], [c, e] = L[i], u = c - a, v = e - b, t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v || 1), 0, 1); d = Math.min(d, Math.hypot(a + u * t - x, b + v * t - z)); } return d; }; // Abstand zur Weglinie
// Plätze für große Bauten, wo niemand bauen kann und kein Weg läuft, dann am Waldrand, einmal gesucht, fest je Karte. Die Bäume lassen sie frei
let PL = null; const bau = (x, z) => { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const c = (x | 0) + a, r = (z | 0) + b; if (c >= 0 && r >= 0 && c < G.CFG.W && r < G.CFG.H && G.canBuild(c, r)) return true; } return false; }; // Arkaden und Säulenreihen stehen quer zur Burgrichtung und reichen gut zwei Felder weit: Auch dort muss der Boden eben sein
const ebenLang = (x, z) => { const [ox, oz] = G.outward(x, z); let lo = 1e9, hi = -1e9; for (const d of [-2.2, -1.1, 0, 1.1, 2.2]) for (const e of [-.6, .6]) { const a = x - oz * d + ox * e, b = z + ox * d + oz * e, h = G.land(a, b); if (G.slopeRaw(a, b) > .6) return false; lo = Math.min(lo, h); hi = Math.max(hi, h); } return hi - lo < .6; };
const plaetze = () => { if (PL) return PL; PL = []; const r = G.mulberry(4141), n = 11 * Math.max(1, G.KOOP); for (let k = 0; k < 9000 && PL.length < n; k++) { const x = -8 + r() * (G.CFG.W + 16), z = -8 + r() * (G.CFG.H + 16), q = G.reach(x, z), p = G.prog(x, z); if ((k < 5000 ? p < 2 || q < -2.4 || bau(x, z) : p < -2 || q > -.7 || q < -3.6) || p > 21 || G.waterDist(x, z) < 1.5 || wegAb(x, z) < 1.9 || G.slopeRaw(x, z) > .7 || G.prog(x, z) > 23 || G.ROCKS.some(o => Math.hypot(o[0] + .5 - x, o[1] + .5 - z) < 1.6) || PL.some(o => Math.hypot(o.x - x, o.z - z) < 4.6) || !ebenLang(x, z)) continue; PL.push({ x, z, art: PL.length % 4 }); } return PL; };

const ORTE = {
  // ========== WINTER ==========
  winter: {
    look: { haze: 0x9fb0c6, hazeSun: 0xcfd6e2, skyLight: 0x9dbce8, groundLight: 0x8ea2c0, hemi: .34, sunColor: 0xffe2c4, forestHaze: .62, streamHaze: .1, shafts: .08, mistSheets: .26 }, himmel: [.86, .96, 1.1],
    tag: t => faerben(t, { sun: 0xe0dcec, k: .6, hemi: 0x86a8ea, fog: 0x6c83a6, si: .66, hi: 1.15, mul: [.5, .6, .76], lo: [.9, .98, 1.1], top: [1, 1, 1.03], night: .7, mag: .15 }),
    farben: [0x3a3a36, 0x44403a, 0x4c463e, 0x565044, 0x483f36],
    // Schnee liegt auf allem Flachen, Wege sind zertreten und schmutzig, Wind hat feine Wellen gezogen
    boden: `{ float fl = smoothstep(.42, .2, slope + (med - .5) * .12), weg = smoothstep(.3, .8, vG.x + (fine - .5) * .35), nass = smoothstep(.35, .75, vG.y);
        vec2 rq = vec2(q.x * .8 + q.y * .5, q.y * 2.6 - q.x * 1.2); float rip = sN(rq * 2.2 + sF(q * .7) * 3.), tuft = smoothstep(.62, .85, ht + (med - .5) * .4) * (1. - vG.w * .5);
        float deck = fl * (1. - .8 * weg) * (1. - .8 * nass) * smoothstep(.12, .42, big + (med - .5) * .35 + .22 * vG.w) ; deck *= 1. - .5 * tuft * (1. - weg); deck = max(deck, weg * fl * smoothstep(.5, .66, sN(q * 3.1 + 40.)) * .5); deck = max(deck, fl * karg * (1. - weg) * smoothstep(.2, .45, big + med * .3)); // Gipfel tragen eine geschlossene Decke
        vec3 sc = mix(${v3(0x586d92)}, ${v3(0x9facc2)}, clamp(big * .7 + rip * .35 + (1. - ht) * .1, 0., 1.)); sc = mix(sc, ${v3(0x7f7a74)}, weg * .7); col = mix(col * mix(1., .62, weg), sc, deck); rg = mix(rg, .7, deck); sT *= 1. - .8 * deck; sT += vec3(sN(rq * 2.2 + vec2(.12, 0.)) - rip, 0., sN(rq * 2.2 + vec2(0., .12)) - rip) * .26 * deck; }`,
    // Ausgetretene, nasse Erde, auf dem Kamm zwischen den Spuren festgetretener schmutziger Schnee, am Rand der weggeschobene Schnee
    weg: `{ float matsch = smoothstep(.5, .7, sN(vec2(vS.x * 1.7, vS.y * 3.4) + 8.) * .6 + fine * .4 - .3 * wS) * smoothstep(.25, .1, slope); vec3 wc = mix(${v3(0x54483c)}, ${v3(0x3a3029)}, wS) * wL; wc = mix(wc, ${v3(0x7d8390)} * (.8 + .3 * ht), matsch * .5); col = mix(col, wc, wF * .92); rg = mix(rg, mix(.85, .4, wS), wF); sT *= 1. - .3 * wF; col = mix(col, ${v3(0xb4c0d2)}, wR * .5 * smoothstep(.45, .25, slope)); }`,
    // Eis: dunkle, klare Flecken mit Rissen, darüber angewehter Schnee. Hochwasser taut es auf
    wasser: `{ float eis = 1. - uFlut; vec2 e = vP.xz; float k1 = abs(sN(e * .8 + sN(e * 2.1) * .7) - .5), k2 = abs(sN(e * 2.1 + 5. + sN(e * 4.3) * .5) - .5), riss = max(smoothstep(.022, .0, k1), .55 * smoothstep(.03, .0, k2)), tr = sF(e * 1.4 + 3.);
        float weh = smoothstep(.5, .68, sF(vec2(e.x * .9 + e.y * .5, e.y * 1.7) + 11.) + smoothstep(.2, .02, d) * .42); vec3 ec = mix(${v3(0x0f232f)}, ${v3(0x47697a)}, smoothstep(.3, .75, tr)) + riss * vec3(.16, .21, .24); ec = mix(ec, ${v3(0x93a2b8)}, weh * .9); { float furt = smoothstep(.3, .75, vD.z + (sN(e * 3.3) - .5) * .5) * smoothstep(.25, .6, sN(e * 9.)); ec = mix(ec, mix(${v3(0x3d362d)}, ${v3(0x6f665a)}, sN(e * 21.)), furt * .85); } /* Schotter und Tritte auf der Furt */
        diffuseColor.rgb = mix(diffuseColor.rgb, ec, eis); diffuseColor.a = mix(diffuseColor.a, smoothstep(-.05, .03, d) * .97, eis); wn *= 1. - .94 * eis; foam = mix(foam, weh, eis); }`,
    mantel: {
      fest: `float oS = smoothstep(.36, .7, oN.y + (oA - .5) * .5); diffuseColor.rgb = mix(diffuseColor.rgb * vec3(.86, .92, 1.), mix(${v3(0x586d92)}, ${v3(0x9facc2)}, oA), oS * .96); roughnessFactor = mix(roughnessFactor, .75, oS);`,
      tuch: `diffuseColor.rgb = mix(diffuseColor.rgb, ${v3(0xd5deea)}, .35 * smoothstep(.55, .9, oN.y + (oA - .5) * .4));`,
      pflanze: `float oS = smoothstep(.5, .95, oN.y + (oA - .5) * 1.1) * mix(.95, .84, vLeaf); diffuseColor.rgb = mix(diffuseColor.rgb * vec3(.5, .62, .7), mix(${v3(0x4f6689)}, ${v3(0x9facc2)}, clamp(oN.y * .7 + oA * .4, 0., 1.)), oS);`,
    },
    baum: (a, fleck, rand) => a < (rand ? .2 : .1) ? ['birch', 'dead', 'beech'][(fleck * 31 | 0) % 3] : a < .62 ? 'spruce' : 'slim',
    formen: o => { for (const f of [o.OAK, o.BEECH, o.BIRCH]) f.cell = null; },
    menge: { gras: .3, hochgras: .3, segge: .5, stroh: .8, kraut: .12, blumen: 0, farn: .15, busch: .75, laub: .06, waldboden: .2, moos: 0, pilze: 0, schilf: .8 },
    wetter: { n: 2600, fall: .95, wind: [1.15, .35], size: .062, taumel: .35, farbe: 0xf2f6ff, deck: .85, box: [38, 12, 30] },
  },
  // ========== SUMPF ==========
  sumpf: {
    look: { haze: 0x5f7060, hazeSun: 0x9a9f72, skyLight: 0x8fae98, groundLight: 0x5e6a4a, hemi: .3, sunColor: 0xe6e0a8, forestHaze: 1.2, streamHaze: .75, hollowHaze: .6, shafts: .16, mistSheets: .85 }, himmel: [.86, 1.04, .9],
    tag: t => faerben(t, { sun: 0xc6cbb0, k: .75, hemi: 0x7c9a92, fog: 0x5c6f66, si: .62, hi: 1.2, mul: [.76, .83, .75], lo: [.95, 1.03, .98], top: [1, 1.01, .96], night: .6, air: 1.6, mag: 1.5 }),
    farben: [0x20261a, 0x2b301c, 0x373820, 0x454026, 0x3a3020],
    // Nasser Torf mit Moospolstern, in den Senken steht schwarzes Wasser
    boden: `{ float weg = smoothstep(.35, .8, vG.x), poly = smoothstep(.45, .7, sF(q * 1.1 + 60.) - .06 + (ht - .5) * .35) * (1. - .85 * weg) * smoothstep(.5, .3, slope); poly *= 1. - .7 * karg; vec3 mo = mix(${v3(0x2a331e)}, ${v3(0x4f5a30)}, clamp(fine * .5 + ht * .5, 0., 1.)); col = mix(col * vec3(.7, .72, .66), mo * (.55 + .7 * ht), poly * .75); sT *= 1. + .5 * poly;
        float lache = smoothstep(.53, .59, sF(q * .75 + 21.) - (ht - .5) * .12 + .1 * weg) * smoothstep(.16, .06, slope) * (1. - vG.w * .4) * (1. - karg); lache = max(lache, smoothstep(.55, .9, vG.y) * .6); col = mix(col, ${v3(0x0d120e)}, lache * .9); rg = mix(rg, .1, lache); sT *= 1. - .92 * lache; rg = mix(rg, .8, weg * .5 * (1. - lache)); float ufer = smoothstep(.25, .5, vG.y); col = mix(col, ${v3(0x1c1d14)} * (.6 + .8 * ht), ufer * .9); rg = max(rg, .6 * ufer); sT *= 1. - .6 * ufer; }`,
    // Festgetretener Lehm, heller als der Torf, in den Spuren steht Wasser, daneben ein nasser Graben
    weg: `{ vec3 wc = mix(${v3(0x6b5d43)}, ${v3(0x4a412f)}, smoothstep(.4, .85, vS.z)) * wL; col = mix(col, wc, wF * .9); rg = mix(rg, .75, wF); float pf = wS * smoothstep(.45, .65, sN(vec2(vS.x * .7, 3.)) + (.5 - ht) * .3); col = mix(col, ${v3(0x1d1c14)}, max(pf * .85, wS * .45)); rg = mix(rg, .12, pf); sT *= 1. - .9 * pf; col = mix(col, ${v3(0x11150e)}, wR * .62); rg = mix(rg, .35, wR * .6); }`,
    // Stehendes schwarzes Wasser, darauf Teppiche aus Entengrütze und ein paar Seerosenblätter
    wasser: `{ float st = 1. - uFlut * .7; vec2 e = vP.xz; float g = sF(e * .9 + 8.) + (sN(e * 7.) - .5) * .18 + smoothstep(.35, .05, d) * .12, gr = smoothstep(.6, .68, g) * st; vec3 sw = mix(${v3(0x141a12)}, ${v3(0x060a09)}, smoothstep(.05, .35, d)); float furt = smoothstep(.35, .8, vD.z + (sN(e * 3.3) - .5) * .5) * st; sw = mix(sw, mix(${v3(0x2c281d)}, ${v3(0x57503f)}, sN(e * 14.)), furt * .75); gr *= 1. - furt; diffuseColor.rgb = mix(diffuseColor.rgb, sw, .94);
        vec2 z = e * 2.6, iz = floor(z), fz = fract(z) - .5 - (vec2(sH(iz), sH(iz + 31.)) - .5) * .5; float rad = length(fz), an = abs(atan(fz.y, fz.x) - (sH(iz + 7.) - .5) * 5.), blatt = smoothstep(.27, .24, rad) * step(.16, an) * step(.72, sH(iz + 3.)) * smoothstep(.42, .5, g) * smoothstep(.1, .2, d) * st;
        vec3 gc = mix(${v3(0x333f22)}, ${v3(0x5b673a)}, sN(e * 17.)) * (.75 + .5 * sN(e * 3.)); diffuseColor.rgb = mix(diffuseColor.rgb, gc, gr * .92); diffuseColor.rgb = mix(diffuseColor.rgb, mix(${v3(0x2a3f26)}, ${v3(0x5d7040)}, rad * 3.), blatt); diffuseColor.a = mix(max(diffuseColor.a, smoothstep(-.03, .08, d) * .93), .97, max(gr, blatt) * smoothstep(-.02, .02, d)); wn *= mix(1., .3, st); wn *= 1. - max(gr, blatt); foam = max(gr, blatt) * .9; }`,
    mantel: {
      fest: `float oS = smoothstep(.45, .95, oN.y * .75 + (oA - .4) * .9); diffuseColor.rgb = mix(diffuseColor.rgb * vec3(.68, .72, .62), mix(${v3(0x262f1a)}, ${v3(0x4c5730)}, oA) * (.6 + .6 * oA), oS * .8); roughnessFactor = mix(roughnessFactor * .8, .95, oS);`,
      tuch: `diffuseColor.rgb *= vec3(.78, .8, .7);`,
      pflanze: `float oL = dot(diffuseColor.rgb, vec3(.3, .55, .15)); diffuseColor.rgb = mix(vec3(oL) * vec3(.92, 1., .78), diffuseColor.rgb, .3) * vec3(.62, .68, .58); diffuseColor.rgb = mix(diffuseColor.rgb, ${v3(0x3b4526)} * (.4 + .8 * oA), smoothstep(.5, .85, oA + .25 * oN.y) * .7 * (1. - vLeaf));`,
    },
    baum: (a, fleck, rand) => a < (rand ? .16 : .08) ? '' : a < (rand ? .74 : .5) ? 'dead' : a < .66 ? 'birch' : a < .8 ? 'oak' : 'slim',
    formen: o => { Object.assign(o.DEAD, { h: 3.9, stem: 2.9, clear: .7, limbs: 9, limb: 1.15, spread: 1.05, trunk: .17, crook: .62, wood: [.72, .7, .62] }); o.BIRCH.cell = null; Object.assign(o.OAK, { cell: null, crook: .5, wood: [.7, .7, .6] }); },
    menge: { gras: .75, hochgras: 1, segge: 1, stroh: .4, kraut: .5, blumen: 0, farn: 1, busch: .8, laub: .15, waldboden: .6, moos: 1, pilze: 1, schilf: 5 },
    wetter: { n: 380, fall: .02, wind: [.12, .04], size: .03, taumel: .8, farbe: 0xb8c68a, deck: .35, box: [34, 5, 28] },
    bau: () => { // Irrlichter über dem Wasser: ein Punkt mit weitem Schein, zieht langsame Schleifen
      const r = G.mulberry(909), n = 22 * Math.max(1, G.KOOP), p = [], a = []; for (let k = 0; k < 12000 && p.length < n * 3; k++) { const x = -3 + r() * (G.CFG.W + 6), z = -3 + r() * (G.CFG.H + 6), w = G.waterDist(x, z), q = G.reach(x, z); if (G.prog(x, z) > 21 || !(w < .5 && (q > -1 || r() < .1) || q < -.3 && q > -3 && k > 6000)) continue; let nah = false; for (let i = 0; i < p.length; i += 3) if (Math.hypot(p[i] - x, p[i + 2] - z) < 2.2) nah = true; if (nah) continue; p.push(x, G.height(x, z) + .5 + r() * .6, z); a.push(r() * 60, r()); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aX', new THREE.Float32BufferAttribute(a, 2)); const uP = { value: 300 }, uT = calm ? { value: 7 } : SURF.uniforms.uT, m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uT, uP }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: 'attribute vec2 aX; uniform float uT, uP; varying float vA, vC; void main() { float t = uT, q = aX.x; vec3 p = position + vec3(sin(t * .23 + q) * .8 + sin(t * .61 + q * 2.) * .25, sin(t * .47 + q * 3.) * .16, cos(t * .19 + q * 1.7) * .7); vA = .35 + .65 * smoothstep(-.5, .7, sin(t * .5 + q * 5.)); vC = aX.y; vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = 1.9 * uP / -v.z; }',
        fragmentShader: 'varying float vA, vC; void main() { float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard; float h = 1. - d, k = smoothstep(.11, .03, d); vec3 c = mix(vec3(.2, 1., .55), vec3(.45, .9, 1.), vC * .7); gl_FragColor = vec4((c * (h * h * .5 + .9 * smoothstep(.3, .0, d) * h) + vec3(.85, 1., .9) * k * 2.4) * vA, 1.); }' }));
      m.name = 'regung-irrlicht'; m.frustumCulled = false; m.renderOrder = 6; m.onBeforeRender = (rd, sc, cam) => { const t = rd.getRenderTarget(); uP.value = cam.projectionMatrix.elements[5] * (t ? t.height : 700) * .5; }; const group = new THREE.Group(); group.add(m); return { group }; },
  },
  // ========== RUINEN ==========
  ruinen: {
    look: { haze: 0x8f8a8a, hazeSun: 0xc9ab95, skyLight: 0xa99fb0, groundLight: 0x77706c, hemi: .32, sunColor: 0xffdcc0, forestHaze: .62, streamHaze: .06, shafts: .3, mistSheets: .22 }, himmel: [.97, .98, 1.04],
    tag: t => faerben(t, { sun: 0xf0c4a4, k: .75, hemi: 0x8890a8, fog: 0x77726f, si: .82, hi: 1.15, mul: [.64, .635, .66], lo: [.97, .98, 1.04], top: [1.03, 1, .96], night: .5, air: 1.3, mag: .3 }),
    farben: [0x3a3733, 0x48433d, 0x57504a, 0x665d54, 0x4c4038],
    // Aschgraue Erde; auf den Wegen liegt altes Pflaster, stellenweise verschüttet, daneben schwelt es in Rissen
    boden: `{ float gl = dot(col, vec3(.3, .55, .15)); col = mix(vec3(gl) * vec3(1.05, 1.01, .97), col, .1) * .9; float asche = smoothstep(.42, .72, sF(q * .6 + 44.) + (.5 - ht) * .25) * smoothstep(.45, .25, slope); col = mix(col, mix(${v3(0x6a6560)}, ${v3(0x8d877f)}, fine), asche * .5 * smoothstep(1., 1.6, vS.z)); col *= 1. - .3 * smoothstep(1.6, 1.15, vS.z) * (1. - wF); }`,
    // Altes Pflaster aus unregelmäßigen Steinen, das jedem Weg folgt (vS: Länge und Versatz). verf: wie verfallen die Stelle ist; an der Naht zweier Wege liegt nur Erde
    weg: `{ vec3 ec = mix(${v3(0x958b80)}, ${v3(0x746a60)}, smoothstep(.3, .85, vS.z)) * wL; col = mix(col, ec, wF * .9); rg = mix(rg, .9, wF); col *= 1. - .5 * wR; sT *= 1. - .3 * wF;
        float verf = sF(vec2(vS.x * .3, vS.y * .45 + 7.)) * .75 + sN(vec2(vS.x * 1.1, vS.y * 1.6 + 30.)) * .35 + .3 * smoothstep(.5, .95, vS.z) + .8 * (1. - vS.w) + .3 * smoothstep(.2, .5, slope), ganz = wF * smoothstep(.82, .64, verf);
        if (ganz > .01) { RD(rock, q * 1.3, dx * 1.3, dy * 1.3) float rau = dot(cc, vec3(.33)); vec2 g = vec2(vS.x * 2.45, vS.y * 3.) + (vec2(sN(vS.xy * 1.3), sN(vS.xy * 1.3 + 9.)) - .5) * 1.1, gi = floor(g), gf = g - gi, n1 = vec2(0.), n2 = vec2(0.), id = gi; float a1 = 9., a2 = 9.;
          for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) { vec2 o = vec2(float(i), float(j)), c = gi + o; float h = sH(c), h2 = sH(c + 57.3); vec2 r = o + .5 + (vec2(h, h2) - .5) * .86 - gf; float a = length(r) - .4 * fract(h * 7.7); if (a < a1) { a2 = a1; n2 = n1; a1 = a; n1 = r; id = c; } else if (a < a2) { a2 = a; n2 = r; } }
          float bh = sH(id + 11.), bk = fract(bh * 13.7), kante = (a2 - a1) * .5 + (pp.a - .5) * .16 + (fine - .5) * .05, riss = step(.7, bk) * smoothstep(.035, .01, abs(dot(n1, normalize(vec2(bh - .5, bk - .85))) + (med - .5) * .25)); float st = smoothstep(.03, .075, kante) * step(.12 + .55 * smoothstep(.4, .75, verf), bh) * ganz * (1. - .85 * riss);
          vec3 pc = mix(${v3(0x5d5e60)}, ${v3(0xb9b8b5)}, clamp(bh * .85 + (med - .5) * .3, 0., 1.)) * mix(vec3(1.), vec3(1.05, .97, .87), bk) * mix(1., rau, .85) * mix(.62, 1.04, smoothstep(.04, .2, kante)) * (1. - .2 * wS); float staub = smoothstep(.4, .75, sF(q * 1.7 + 5.) * .8 + (.5 - pp.a) * .5 + (verf - .5) * .6) * .6; pc = mix(pc, ec, staub);
          col = mix(col * mix(1., .42, ganz * smoothstep(.12, .0, kante) * step(.2, bh)), pc, st); rg = mix(rg, .72, st);
          vec2 ab = normalize(n2 - n1 + 1e-4) * smoothstep(.15, .05, kante) * .7, nn = wegX * (ab.x + (bh - .5) * .42) + wegQ * (ab.y + (bk - .5) * .42) + (pp.rg * 2. - 1.) * .9 * (1. - staub * .6); sT = mix(sT, vec3(nn.x, 0., nn.y), st); } }`,
    glut: `{ float herd = smoothstep(.7, .8, sF(q * .42 + 71.)) * (1. - smoothstep(.2, .5, vG.x)) * (1. - smoothstep(.1, .4, vG.y)), gr1 = abs(sN(q * 2.3 + sN(q * 5.) * .8) - .5); diffuseColor.rgb *= 1. - .72 * herd; totalEmissiveRadiance += (vec3(1.5, .3, .04) * smoothstep(.028, .0, gr1) + vec3(.22, .03, .004) * smoothstep(.14, .0, gr1)) * herd * 1.5 * smoothstep(.35, .8, sN(q * 1.9 + 4.)); }`,
    wasser: `{ diffuseColor.rgb = mix(diffuseColor.rgb, mix(${v3(0x4a4640)}, ${v3(0x24262a)}, smoothstep(.05, .32, d)) * (.8 + .5 * w0), .75 * (1. - uFlut) * (1. - clamp(foam, 0., 1.))); }`,
    mantel: {
      fest: `float oS = smoothstep(.45, .85, oN.y + (oA - .5) * .5); float oL = dot(diffuseColor.rgb, vec3(.3, .55, .15)); diffuseColor.rgb = mix(mix(vec3(oL) * vec3(1.05, 1., .95), diffuseColor.rgb, .62) * .92, mix(${v3(0x5f5a55)}, ${v3(0x8a837b)}, oA), oS * .55); roughnessFactor = mix(roughnessFactor, .95, oS);`,
      tuch: `diffuseColor.rgb *= vec3(.86, .82, .8);`,
      pflanze: `float oL = dot(diffuseColor.rgb, vec3(.3, .55, .15)); diffuseColor.rgb = mix(vec3(oL) * vec3(1.16, 1., .82), diffuseColor.rgb, .22) * mix(.62, .95, vLeaf); diffuseColor.rgb = mix(diffuseColor.rgb, ${v3(0x7d766e)}, smoothstep(.45, .95, oN.y + (oA - .5) * .6) * .3);`,
    },
    baum: (a, fleck, rand, x, z) => plaetze().some(p => Math.hypot(p.x - x, p.z - z) < 3.1) || a < .38 ? '' : a < .8 ? 'dead' : a < .92 ? 'oak' : 'slim',
    formen: o => { Object.assign(o.DEAD, { crook: .42, limbs: 8, limb: .95, wood: [.5, .46, .44] }); for (const f of [o.OAK, o.BEECH, o.BIRCH]) f.cell = null; o.OAK.wood = [.5, .46, .44]; },
    menge: { gras: .35, hochgras: .5, segge: .4, stroh: 1, kraut: .2, blumen: 0, farn: .1, busch: .45, laub: .1, waldboden: .2, moos: .1, pilze: 0, schilf: .5 },
    wetter: { n: 900, fall: .32, wind: [.55, .2], size: .055, taumel: .6, farbe: 0xb9b0a6, deck: .6, glut: .2, box: [36, 9, 30] },
    bau: () => {
      const s = steinmetz(6006), { rr, rng } = s, group = new THREE.Group();
      // Mauerreste auf ihren gesperrten Feldern: ein hohes, ein abgebrochenes Ende, Fensterbogen in den langen
      for (const m of G.MAUERN) { const L = m.len - .12, f = rng() < .5 ? -1 : 1, ph = rng() * 20; let y = 1e9; for (const [c, r] of m.cells) y = Math.min(y, G.land(c + .5, r + .5)); const fen = m.len > 3; s.in4(m.x, y - .22, m.z, [0, (m.quer ? PI / 2 : 0) + (f > 0 ? PI : 0), 0], () => { s.mauer(L, .6, u => .45 + 1.7 * smooth(.95, .05, u) + (G.noise(u * 7 + ph, ph) - .5) * 1.3, (x, h) => fen && Math.abs(x + L * .14) < .3 && h > .75 && h < 1.5); s.block([-L / 2 + .16, .75, 0], [.42, 1.5, .72], [0, 0, 0], .1); s.block([-L / 2 + .16, 1.62, 0], [.5, .16, .8], [0, 0, 0], .1, .9); });
        for (const [c, r] of m.cells) s.schutt(c + .5, r + .5, 5, .52, .17); }
      for (const [c, r] of FB(0)) s.saeule(c + .5, r + .5, rr(1.1, 2.1), .19); for (const [c, r] of FB(1)) s.schutt(c + .5, r + .5, 8, .6, .24);
      // Große Bauten am Rand: Arkaden, Säulenreihen, Standbilder, umgestürzte Säulen
      const C0 = G.CENTER; for (const p of plaetze()) { const zu = Math.atan2(C0.x - p.x, C0.z - p.z), [ox, oz] = G.outward(p.x, p.z), quer = Math.atan2(ox, oz) + PI / 2;
        if (p.art === 0) s.in4(p.x, G.land(p.x, p.z) - .25, p.z, [0, quer + PI / 2 + rr(-.3, .3), 0], () => { const w = 1.05, h = 1.7; for (let i = 0; i < 4; i++) { const x = (i - 1.5) * (w + .45), hh = i === 3 ? h * .55 : h; for (let j = 0; j < hh / .25; j++) s.block([x, (j + .5) * .25, 0], [.45 + rr(-.02, .02), .24, .55], [0, rr(-.02, .02), 0], .09); if (i < 3) s.bogen(x + (w + .45) / 2, w, h, .5, i === 2 ? .3 : 1); } s.in4(-.75, h + 1.05, 0, [0, 0, 0], () => s.mauer(3.1, .46, u => .75 * smooth(1, .35, u) + .15, (x, y) => y < .08 && Math.abs(Math.abs(x) - .75) > .3)); });
        else if (p.art === 1) { for (let i = 0; i < 4; i++) { const a = quer + PI / 2, d = (i - 1.5) * 1.25, x = p.x + Math.cos(a) * d, z = p.z - Math.sin(a) * d; if (i === 2) s.liegend(x, z, 3, .2, rng() * 6); else s.saeule(x, z, [2.6, 2.2, 0, 1.1][i], .21); } }
        else if (p.art === 2) s.standbild(p.x, p.z, zu, 1.4, PL.indexOf(p) % 8 === 2);
        else { s.liegend(p.x, p.z, 5, .27, zu + rr(-.8, .8)); s.saeule(p.x - Math.cos(zu) * .9, p.z - .7, .8, .27); }
        s.schutt(p.x, p.z, 12, 2, .22); }
      group.add(s.netz('ort-ruinen')); return { group };
    },
  },
};
for (const o of Object.values(ORTE)) o.felsen = FB; ORTE.ruinen.felsen = () => [];
const B = G.BILD = ORTE[G.ORT] || null; // Waldland: alles bleibt, wie es ist
if (B) {
  const HEAD = 'float orH(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.y * 7.31); }\nfloat orN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(orH(i), orH(i + vec2(1, 0)), f.x), mix(orH(i + vec2(0, 1)), orH(i + vec2(1, 1)), f.x), f.y); }\n';
  // Zieht jedem Material der Welt den Mantel des Orts über, ohne dessen Datei zu ändern
  B.ueberziehen = root => { const seen = new Set(); root.traverse(o => { const m = o.material; if (!o.isMesh || !m || Array.isArray(m) || !m.isMeshStandardMaterial || m.transparent || m.userData.ohneMantel || seen.has(m) || m === K.bodyMat || /^(gelaende|regung)/.test(o.name)) return; seen.add(m);
    const art = m.name === 'pflanzen' ? 'pflanze' : /cloth/.test(m.name) ? 'tuch' : 'fest', glsl = B.mantel[art]; if (!glsl) return; const old = m.onBeforeCompile, own = Object.hasOwn(m, 'customProgramCacheKey') && m.customProgramCacheKey, base = String(old);
    m.onBeforeCompile = function (s, r) { old.call(this, s, r); s.fragmentShader = HEAD + s.fragmentShader.replace('#include <clearcoat_normal_fragment_begin>', `{ vec3 oN = normalize(normal * mat3(viewMatrix)), oP = cameraPosition - vViewPosition * mat3(viewMatrix); float oA = orN(oP.xz * 1.6 + oP.y) * .6 + orN(oP.xz * 6.3 - oP.y * 2.) * .4; ${glsl} }\n#include <clearcoat_normal_fragment_begin>`); };
    m.customProgramCacheKey = function () { return (own ? own.call(this) : base) + '|' + G.ORT + art; }; m.needsUpdate = true; }); };
  // Alles, was der Ort zusätzlich mitbringt, aufgerufen von models-world.js wie buildNature und buildBuildings
  G.buildOrt = ctx => { const group = new THREE.Group(), l = []; group.name = 'ort'; if (B.bau) { const b = B.bau(ctx); group.add(b.group); l.push(b); } if (B.wetter) { const f = flocken(B.wetter); group.add(f.mesh); l.push(f); }
    const setQuality = q => { for (const b of l) if (b.setQuality) b.setQuality(q); }; setQuality(ctx.quality); return { group, setQuality, update: (t, dt, o) => { for (const b of l) if (b.update) b.update(t, dt, o); } }; };
}
});
