// Wege im Bild: Weg-Koordinaten für den Boden-Shader und der Wegrand aus einzelnen Steinen und Hölzern. Geladen nach surfaces.js und vor models-world.js. Nur Darstellung, keine Regeln.
// Grundlage ist allein G.weglinie(k) (js/wegsuche.js), darum liegt alles genau auf der Linie, auf der auch Gegner und Pfeile laufen.
//   G.WEGBREITE       halbe Breite der Fahrbahn in Feldern, von Rand zu Rand also rund 1.7
//   G.wegfeld(xs, zs) Generator → Float32Array, je Netzpunkt [s, q, d, naht]: Weglänge (je Weg versetzt, damit keine Straße der anderen gleicht), Versatz zur Seite mit Vorzeichen,
//                     Abstand zur nächsten Linie (höchstens FERN), naht 0 genau zwischen zwei Wegen, 1 abseits davon. Dort springen s und q, der Shader muss also mit naht ausblenden
//   G.wegrandSchritte(ctx) Generator → { group, update }: Randsteine je Ort, dazu im Sumpf Knüppeldamm und Pflöcke, in den Ruinen lose Platten, im Winter Wegstangen
G.jeKarte(G => {
const PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, lin = h => new THREE.Color(h).convertSRGBToLinear();
const FERN = 1.6, NAHE = .3, WEIT = .55; G.WEGBREITE = .84;
// Stücke der Linien, auf denen Pflaster und Rand liegen. Läuft ein Weg auf einem früheren mit (näher als NAHE, bis er sich wieder über WEIT entfernt), gehört die Stelle dem früheren
let ST = null; const stuecke = () => {
  if (ST) return ST; ST = []; G.ROUTES.forEach((_, k) => { const p = G.weglinie(k).p, frei = new Uint8Array(p.length); let mit = false;
    for (let i = 0; i < p.length; i++) { let d = 1e9; const [x, z] = p[i]; for (const L of ST) for (let j = 0; j < L.p.length; j++) { const u = L.p[j][0] - x, v = L.p[j][1] - z, e = u * u + v * v; if (e < d) d = e; } mit = d < (mit ? WEIT * WEIT : NAHE * NAHE); frei[i] = mit ? 0 : 1; }
    ST.push({ k, p, frei }); }); return ST; };
const schwung = s => (G.noise(s * .33 + 5, 2.5) - .5) * .16; // die Karrenspuren pendeln ein wenig, die Mitte des Wegs nicht

G.wegfeld = function* (xs, zs) {
  const nx = xs.length, nz = zs.length, o = new Float32Array(nx * nz * 4), zwei = new Float32Array(nx * nz).fill(9), wer = new Int16Array(nx * nz).fill(-1); for (let i = 0; i < o.length; i += 4) { o[i + 2] = FERN; o[i + 3] = 1; }
  const ab = (a, v) => { let l = 0, h = a.length; while (l < h) { const m = l + h >> 1; if (a[m] < v) l = m + 1; else h = m; } return l; };
  for (const { k, p, frei } of stuecke()) { yield; for (let i = 1; i < p.length; i++) { if (!frei[i] && !frei[i - 1]) continue;
    const [ax, az] = p[i - 1], [bx, bz] = p[i], ux = bx - ax, uz = bz - az, ll = ux * ux + uz * uz || 1e-9, l = Math.sqrt(ll), s0 = k * 41.7 + (i - 1) * l, i0 = ab(xs, Math.min(ax, bx) - FERN), i1 = ab(xs, Math.max(ax, bx) + FERN), j0 = ab(zs, Math.min(az, bz) - FERN), j1 = ab(zs, Math.max(az, bz) + FERN);
    for (let j = j0; j < j1; j++) for (let c = i0; c < i1; c++) { const x = xs[c] - ax, z = zs[j] - az, t = clamp((x * ux + z * uz) / ll, 0, 1), u = x - ux * t, v = z - uz * t, dd = u * u + v * v; if (dd >= FERN * FERN) continue;
      const n = j * nx + c, m = n * 4, d = Math.sqrt(dd), s = s0 + t * l, fremd = wer[n] >= 0 && (wer[n] !== k || Math.abs(o[m] - s) > 3);
      if (d < o[m + 2]) { if (fremd) zwei[n] = o[m + 2]; o[m] = s; o[m + 1] = z * ux - x * uz < 0 ? -d : d; o[m + 2] = d; wer[n] = k; } else if (fremd && d < zwei[n]) zwei[n] = d; } } }
  yield; for (let n = 0, m = 0; n < zwei.length; n++, m += 4) if (wer[n] >= 0) { o[m + 1] += schwung(o[m]); o[m + 3] = smooth(.34, .62, zwei[n] - o[m + 2]); }
  return o;
};

// ---------- Formen ----------
// Behauener Quader mit ausgebrochenen Ecken, Maße 1 × 1 × 1
const quader = r => { const g = new THREE.BoxGeometry(1, 1, 1, 3, 2, 2), P = g.attributes.position, k = new Map(); for (let i = 0; i < P.count; i++) { const v = [P.getX(i), P.getY(i), P.getZ(i)], id = v.map(a => a.toFixed(2)).join(), e = v.filter(a => Math.abs(a) > .45).length; if (!k.has(id)) { const w = e > 2 ? .05 + r() * .16 : e > 1 ? .03 + r() * .05 : 0; k.set(id, v.map(a => a - Math.sign(a) * (Math.abs(a) > .45 ? w : 0) + (r() - .5) * .06)); } P.setXYZ(i, ...k.get(id)); }
  const q = new Map(), pos = [], idx = []; for (const i of g.index.array) { const id = [P.getX(i), P.getY(i), P.getZ(i)].map(a => a.toFixed(4)).join(); if (!q.has(id)) { q.set(id, pos.length / 3); pos.push(P.getX(i), P.getY(i), P.getZ(i)); } idx.push(q.get(id)); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setIndex(idx); const f = o.toNonIndexed(); f.computeVertexNormals(); o.computeVertexNormals(); // halb weich, halb kantig
  const fp = f.attributes.position, fn = f.attributes.normal; for (let i = 0; i < idx.length; i++) { const n = o.attributes.normal, j = idx[i], a = fn.getX(i) + n.getX(j) * .7, b = fn.getY(i) + n.getY(j) * .7, c = fn.getZ(i) + n.getZ(j) * .7, l = Math.hypot(a, b, c) || 1; fn.setXYZ(i, a / l, b / l, c / l); } void fp; return f; };
// Knüppel längs x, Länge 1, Halbmesser 1: leicht krumm, Enden abgesägt
const knueppel = r => { const g = new THREE.CylinderGeometry(1, 1, 1, 8, 3).rotateZ(PI / 2), P = g.attributes.position, a = r() * 6, b = r() * 6; for (let i = 0; i < P.count; i++) { const x = P.getX(i), k = 1 - .12 * x + .1 * Math.sin(x * 9 + a); P.setXYZ(i, x, P.getY(i) * k + Math.sin(x * 4 + b) * .16, P.getZ(i) * k + Math.sin(x * 3 + a) * .5); } g.computeVertexNormals(); return g; };

const ART = { // je Ort: Abstand der Steine, Anteil besetzter Stellen, Farben
  wald: { schritt: .3, voll: .52, a: 0x4f4a42, b: 0x857d6d }, winter: { schritt: .31, voll: .52, a: 0x4c4d50, b: 0x767576 }, sumpf: { schritt: .42, voll: .3, a: 0x3f4037, b: 0x666454 }, ruinen: { schritt: .48, voll: .78, a: 0x7b7976, b: 0xb4b1ab } };

G.wegrandSchritte = function* (ctx) {
  const { ground, pathDist, stream, noise, SURF, KO } = ctx, ort = ART[G.ORT] ? G.ORT : 'wald', A = ART[ort], group = new THREE.Group(), rng = G.mulberry(7117), rr = (a, b) => a + rng() * (b - a), R = G.WEGBREITE; group.name = 'wegrand';
  const amSteg = (x, z) => (G.BRIDGES || [G.BRIDGE]).some(b => { const dx = x - b.x, dz = z - b.z, a = b.a || 0, c = Math.cos(a), s = Math.sin(a); return Math.abs(dx * c + dz * s) < (b.len || 2.4) / 2 + .35 && Math.abs(dx * s - dz * c) < (b.wide || 1.1) / 2 + .6; });
  const tor = (x, z) => KO ? G.prog(x, z) > 22.7 : x > G.GATE.x - .9, fels = (x, z) => G.ROCKS.some(k => (x - k[0] - .5) ** 2 + (z - k[1] - .5) ** 2 < .5) || G.prog(x, z) > .3 && G.prog(x, z) < 22 && x > 0 && z > 0 && x < G.CFG.W && z < G.CFG.H && G.blocked(Math.floor(x), Math.floor(z));
  const geht = (x, z, frei) => !(pathDist(x, z) < frei || stream(x, z) < 1.02 || amSteg(x, z) || tor(x, z) || G.prog(x, z) < -7 || G.slope(x, z) > 1 || fels(x, z));
  const seiten = Array.from({ length: Math.max(1, G.KOOP || 1) }, () => ({ gross: [], klein: [], holz: [], platte: [] })), ca = lin(A.a), cb = lin(A.b), farbe = k => { const t = clamp(k, 0, 1); return [ca.r + (cb.r - ca.r) * t, ca.g + (cb.g - ca.g) * t, ca.b + (cb.b - ca.b) * t]; };
  for (const { k, p, frei } of stuecke()) { yield; const T = seiten[Math.min(seiten.length - 1, (G.ROUTE_SIDE || [])[k] || 0)], L = G.weglinie(k), schritt = L.len / (p.length - 1), da = s => frei[clamp(Math.round(s / schritt), 0, p.length - 1)], ph = k * 13.7;
    const ort2 = (s, q) => { const o = L.at(s); return { x: o.x - o.dz * q, z: o.z + o.dx * q, ry: Math.atan2(-o.dz, o.dx) }; };
    // Randsteine: reihenweise, dazwischen Lücken, wo sie versunken oder weggetragen sind
    for (const v of [-1, 1]) for (let s = .2; s < L.len; s += A.schritt * rr(.75, 1.3)) { if (!da(s)) continue; const dicht = noise(s * .42 + ph, v * 7 + 20) * .7 + noise(s * 1.4 + ph, v * 3 + 60) * .3; if (dicht + (rng() - .5) * .3 < .92 - A.voll) continue;
      if (ort === 'ruinen') { const l = rr(.32, .58), q = v * (R + .07 + rr(-.03, .05)), o = ort2(s, q); if (!geht(o.x, o.z, R - .04)) continue; const kipp = rng() < .22, h = rr(.06, .125); T.gross.push({ ...o, y: h - .11, sx: l, sy: .22, sz: rr(.15, .21), ry: o.ry + rr(-.09, .09) + (kipp ? rr(-.5, .5) : 0), rx: v * (kipp ? rr(.2, .5) : rr(-.08, .14)), rz: rr(-.1, .1), c: farbe(rng() * .8 + noise(s, ph) * .3) }); if (rng() < .5) { const e = ort2(s + rr(-.3, .3), v * (R + rr(.12, .34))); if (geht(e.x, e.z, R)) T.klein.push({ ...e, s: rr(.03, .075), h: .7, ry: rng() * 6, tief: .3, c: farbe(rng()) }); } continue; }
      const gr = rng() ** 1.7 * (.45 + .9 * noise(s * .8 + ph, v * 11 + 40)), sz = .055 + gr * .13, o = ort2(s, v * (R + .06 + rr(-.08, .13))); if (!geht(o.x, o.z, R - .07)) continue; (sz > .092 ? T.gross : T.klein).push({ ...o, s: sz, h: rr(.55, .85), ry: rng() * 6, rx: rr(-.3, .3), tief: rr(.15, .5), c: farbe(rng() * .7 + noise(s * .7, ph) * .4) });
      if (rng() < .45) { const e = ort2(s + rr(-.14, .14), v * (R + rr(.1, .3))); if (geht(e.x, e.z, R)) T.klein.push({ ...e, s: rr(.022, .055), h: .7, ry: rng() * 6, tief: .3, c: farbe(rng()) }); } }
    // Lose Platten der alten Straße: verrutscht, gekippt, halb verschüttet
    if (ort === 'ruinen') for (let s = .5; s < L.len; s += rr(.18, .62)) { if (!da(s) || noise(s * .5 + ph, 91) < .4) continue; const v = rng() < .5 ? -1 : 1, q = v * (.12 + .62 * Math.sqrt(rng())), o = ort2(s, q); if (stream(o.x, o.z) < 1.1 || amSteg(o.x, o.z) || tor(o.x, o.z) || G.slope(o.x, o.z) > .8) continue; T.platte.push({ ...o, y: rr(-.034, -.012), sx: rr(.2, .4), sy: .08, sz: rr(.17, .3), ry: o.ry + rr(-.7, .7), rx: rr(-.1, .1), rz: rr(-.1, .1), c: farbe(rng() * .75) }); }
    // Knüppeldamm: quer gelegte Stämme, wo es nass ist, an den Enden von Pflöcken gehalten
    if (ort === 'sumpf') { let pf = 0; for (let s = .3; s < L.len - .3; s += rr(.1, .175)) { const m = L.at(s); if (!da(s) || noise(s * .24 + ph, 33) + smooth(3.4, 1.4, stream(m.x, m.z)) * .3 < .46 || rng() < .06) continue; const kurz = rng() < .12, l = kurz ? rr(.7, 1.1) : rr(1.35, 1.8), v = kurz ? rr(-.35, .35) : rr(-.08, .08), a = ort2(s, v - l / 2), b = ort2(s, v + l / 2), ha = ground(a.x, a.z), hb = ground(b.x, b.z), hm = ground(m.x, m.z), r = .042 + .042 * rng() ** 1.5, nah = [a, b].some(e => pathDist(e.x, e.z) < l / 2 - Math.abs(v) - .22); // nah: dort liegt schon ein anderer Weg
        if (nah || [a, m, b].some(e => stream(e.x, e.z) < .98 || amSteg(e.x, e.z) || tor(e.x, e.z)) || Math.abs(ha - hb) > .5 || Math.abs((ha + hb) / 2 - hm) > .09 || G.prog(m.x, m.z) < -7) continue; const o = ort2(s, v), t = rng();
        T.holz.push({ ...o, Y: Math.max(hm, (ha + hb) / 2) + .05 - r * rr(.9, 1.15), frei: true, sx: l, sy: r, sz: r, ry: o.ry + PI / 2 + rr(-.07, .07), rz: Math.atan2(ha - hb, l), c: [.105 + .12 * t, .08 + .092 * t, .055 + .062 * t] });
        if (s > pf) { pf = s + rr(.45, .8); for (const e of [a, b]) if (rng() < .85 && geht(e.x, e.z, R - .1)) T.holz.push({ ...e, y: .02, sx: .26, sy: .032, sz: .032, rz: PI / 2 + rr(-.18, .18), rx: 0, ry: rng() * 6, c: [.11, .09, .062] }); } } }
    if (ort === 'winter') for (let s = 1; s < L.len; s += rr(2.2, 3.4)) { const v = rng() < .5 ? -1 : 1, o = ort2(s, v * (R + .2)); if (da(s) && geht(o.x, o.z, R + .08)) T.holz.push({ ...o, y: .1, sx: .46, sy: .02, sz: .02, rz: PI / 2 + rr(-.14, .14), ry: rng() * 6, c: [.13, .095, .065] }); }
  }
  // ---------- Netze: je Seite und Form eines, ab zwei Spielern mit eigener Hüllkugel, damit nur Sichtbares gezeichnet wird ----------
  yield; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E = new THREE.Euler(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), C = new THREE.Color(), stein = SURF.mat('rock', { color: 0xffffff, scale: ort === 'ruinen' ? .6 : .5, bump: 1.1 }), holz = SURF.mat('wood', { color: 0xffffff, scale: .5, fragment: ort === 'sumpf' ? 'float wn = sF(vWP.xz * 1.1 + 40.); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.05, .062, .022) * (.6 + sN(vWP.xz * 17.)), smoothstep(.5, .72, wn) * .7); diffuseColor.rgb *= .75 + .5 * sN(vWP.xz * 4.3); sRough *= .8;' : '' }); holz.userData.ohneMantel = ort === 'sumpf'; // der Moosmantel des Orts machte die Stämme giftgrün
  const netz = (name, form, mat, list, shadow) => { if (!list.length) return; const m = new THREE.InstancedMesh(form, mat, list.length), box = new THREE.Box3();
    list.forEach((o, i) => { const g = o.Y ?? ground(o.x, o.z), e = .2; E.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); Q.setFromEuler(E); if (!o.frei) Q.premultiply(Q2.setFromUnitVectors(UP, P3.set(ground(o.x - e, o.z) - ground(o.x + e, o.z), 2 * e, ground(o.x, o.z - e) - ground(o.x, o.z + e)).normalize()));
      if (o.s) S3.set(o.s, o.s * o.h, o.s * .86); else S3.set(o.sx, o.sy, o.sz); const y = o.Y ?? g + (o.s ? Math.min(o.s * o.h * (.5 - o.tief), .105 - o.s * o.h) : o.y); /* kein Stein ragt höher als etwa .13 auf */ M.compose(P3.set(o.x, y, o.z), Q, S3); m.setMatrixAt(i, M); m.setColorAt(i, C.setRGB(...o.c)); box.expandByPoint(P3); });
    if (G.KOOP > 1) { const c = new THREE.BufferGeometry(); for (const k in form.attributes) c.setAttribute(k, form.attributes[k]); c.setIndex(form.index); c.boundingSphere = box.expandByScalar(1).getBoundingSphere(new THREE.Sphere()); m.geometry = c; } else m.frustumCulled = false;
    m.castShadow = !!shadow; m.receiveShadow = true; m.name = 'wegrand-' + name; group.add(m); };
  const gross = ort === 'ruinen' ? quader(rng) : ctx.boulder(rng, 2, 8), klein = ctx.boulder(rng, 1, 7), kn = knueppel(rng);
  for (const T of seiten) { yield; if (ort === 'ruinen') netz('quader', gross, stein, [...T.gross, ...T.platte], true); else netz('gross', gross, stein, T.gross, true); netz('klein', klein, stein, T.klein); netz('holz', kn, holz, T.holz); }
  return { group };
};
});
