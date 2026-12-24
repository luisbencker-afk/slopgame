// Haupthaar, Brauen, Bärte. F.haar(head, c); c.look.haar / c.look.bart siehe SCHNITTSTELLE.md „Köpfe und Hände“
// Aufbau: „Karte“ tastet den fertigen Schädel ab (Abstand von C je Richtung), darauf liegen eine gerillte Kappe und einzelne Strähnen, die über die Haut laufen und dann frei fallen.
// Netze tragen userData.haar = 'haupt' | 'bart' | 'braue'. Hüte kürzen danach mit F.stutz(head, bleibt(x, y, z), art) und schmiegen sich mit F.haut an.
{
const F = G.F, P = F.PAL, PI = Math.PI, TAU = PI * 2, RAD = PI / 180, { sin, cos, abs, min, max, sqrt, hypot, atan2, asin, exp, floor, round, pow } = Math;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, stufe = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const linie = (l, x) => { if (x <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (x <= l[i][0]) return mix(l[i - 1][1], l[i][1], stufe(0, 1, (x - l[i - 1][0]) / (l[i][0] - l[i - 1][0]))); return l[l.length - 1][1]; };
const wuerfel = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ h >>> 15, 2246822519); h = Math.imul(h ^ h >>> 13, 3266489917); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; };
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// ---------- Schädelkarte ----------
const karten = new WeakMap(), kopfhaut = new WeakMap(); // nicht in userData: clone() würde alles als JSON kopieren
F.haarFrei = head => { karten.delete(head); kopfhaut.delete(head); };
const C = [0, .07, 0], NA = 90, NE = 52;
const ei = d => { const q = [d[0] / .0625, d[1] / .085, d[2] / .0725], o = [0, (C[1] - .08) / .085, -.005 / .0725], a = dot(q, q), b = dot(q, o), c = dot(o, o) - 1; return (-b + sqrt(max(0, b * b - a * c))) / a; };
const karte = head => {
  const g = new Float32Array(NA * NE), v = new THREE.Vector3(), put = (x, y, z) => { if (y < -.012 && z < .03) return; const X = x - C[0], Y = y - C[1], Z = z - C[2], r = hypot(X, Y, Z); if (r < .03) return; let i = round((atan2(X, Z) / TAU + 1) * NA) % NA, j = clamp(round((asin(Y / r) / PI + .5) * (NE - 1)), 0, NE - 1), k = j * NA + i; const e = ei([X / r, Y / r, Z / r]); const w = abs(atan2(X, Z)) / RAD, seite = w > 55 && y < (w < 130 ? .118 : .06); g[k] = max(g[k], min(r, e * (seite ? 1.05 : 1.45))); };
  for (const m of head.children) if (m.isMesh && !m.material.userData.glow && !m.userData.haar) {
    m.updateMatrix(); const p = m.geometry.attributes.position, I = m.geometry.index && m.geometry.index.array, n = I ? I.length : p.count, q = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrix); q[i * 3] = v.x; q[i * 3 + 1] = v.y; q[i * 3 + 2] = v.z; put(v.x, v.y, v.z); }
    for (let i = 0; i < n; i += 3) { // Flächen, die über eine Zelle der Karte hinausreichen, auch dazwischen abtasten
      const a = (I ? I[i] : i) * 3, b = (I ? I[i + 1] : i + 1) * 3, c = (I ? I[i + 2] : i + 2) * 3, l = (x, y) => (q[x] - q[y]) ** 2 + (q[x + 1] - q[y + 1]) ** 2 + (q[x + 2] - q[y + 2]) ** 2, ab = l(a, b), bc = l(b, c), ca = l(c, a), G2 = 1.6e-5; if (ab < G2 && bc < G2 && ca < G2) continue;
      const mi = (u, w, x) => put(q[a] * u + q[b] * w + q[c] * x, q[a + 1] * u + q[b + 1] * w + q[c + 1] * x, q[a + 2] * u + q[b + 2] * w + q[c + 2] * x); mi(.34, .33, .33); if (ab >= G2) mi(.5, .5, 0); if (bc >= G2) mi(0, .5, .5); if (ca >= G2) mi(.5, 0, .5);
    }
  }
  const o = g.slice(); for (let j = 0; j < NE; j++) for (let i = 0; i < NA; i++) if (!g[j * NA + i]) { let s = 0, w = 0; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) { const k = g[clamp(j + y, 0, NE - 1) * NA + (i + x + NA) % NA]; if (k) { s += k; w++; } } const e = (j / (NE - 1) - .5) * PI, a = i / NA * TAU; o[j * NA + i] = w ? s / w : ei([sin(a) * cos(e), sin(e), cos(a) * cos(e)]); }
  return o;
};
const radius = (K, d) => { if (!K) return ei(d); const x = ((atan2(d[0], d[2]) / TAU + 1) * NA) % NA, y = (asin(clamp(d[1], -1, 1)) / PI + .5) * (NE - 1), i = floor(x), j = min(NE - 2, floor(y)), u = x - i, w = y - j, i0 = i % NA, i1 = (i + 1) % NA; return mix(mix(K[j * NA + i0], K[j * NA + i1], u), mix(K[(j + 1) * NA + i0], K[(j + 1) * NA + i1], u), w); };
const heb = (K, d, off) => add(C, d, radius(K, d) + off); // Punkt über der Haut in Richtung d
const hoehe = (K, a, y) => { let e = 0; for (let k = 0; k < 5; k++) { const d = [sin(a) * cos(e), sin(e), cos(a) * cos(e)]; e = asin(clamp((y - C[1]) / radius(K, d), -.98, .98)); } return [sin(a) * cos(e), sin(e), cos(a) * cos(e)]; }; // Richtung bei Winkel a (0 = vorn) und Höhe y
F.haut = (head, d, off = 0) => heb(karten.get(head), norm(d), off); F.hautHoehe = (head, a, y, off = 0) => heb(karten.get(head), hoehe(karten.get(head), a, y), off);

// ---------- Netz sammeln ----------
const netz = () => ({ pos: [], idx: [], col: [], nor: [] }); // nor: vorgegebene Normalen der Strähnen (runder als die Ecken hergeben), Lücken werden gerechnet
const fertig = (head, b, art, kind = -2) => {
  if (!b.idx.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3)); g.setIndex(b.idx); g.userData.haar = 1; g.computeVertexNormals(); { const n = g.attributes.normal.array; for (let i = 0; i < n.length; i += 3) if (b.nor[i] !== undefined) { n[i] = b.nor[i]; n[i + 1] = b.nor[i + 1]; n[i + 2] = b.nor[i + 2]; } }
  const m = F.add(head, g, [0x888888, F.KIND.haar ?? kind]); m.userData.haar = art; return m;
};
const PROFIL = [[.62, 0], [1, .42], [.0, 1], [-.35, 0], [.0, -1], [1, -.42]], PROFIL4 = [[1, 0], [0, 1], [-.35, 0], [0, -1]], FLACH = [[-.3, 1], [.68, .6], [1, 0], [.68, -.6], [-.3, -1]], DACH = [[-.1, 1], [1, 0], [-.1, -1]]; FLACH.auf = DACH.auf = 1; FLACH.t = [.5, 1.12, .7, 1.05, .46]; DACH.t = [.72, 1.15, .72]; PROFIL.t = [.8, 1.08, .7, .7, .7, 1.08]; PROFIL4.t = [1.08, .74, .7, .74];
// Strähne entlang fertiger Punkte: w halbe Breite, h Dicke, N Hautnormale je Punkt, col(t) → [r, g, b]
const straehne = (b, pts, nor, w, h, col, form, profil = PROFIL) => {
  const n = profil.length, m = pts.length, at = b.pos.length / 3;
  for (let i = 0; i < m; i++) {
    const T = norm(add(pts[min(m - 1, i + 1)], pts[max(0, i - 1)], -1)), N = norm(add(nor[i], T, -dot(nor[i], T))), B = cross(N, T), t = i / (m - 1), q = form ? form(t) : (t < .3 ? .72 + t * .93 : 1) * pow(1 - t, .8) + .012, c = col(t);
    profil.forEach(([x, y], k) => { const p = add(add(pts[i], N, x * h * q), B, y * w * q); { const z = b.pos.length, q = x < -.32 && y === 0 ? [-N[0], -N[1], -N[2]] : norm(add([N[0] * (.42 + .4 * max(0, x)), N[1] * (.42 + .4 * max(0, x)), N[2] * (.42 + .4 * max(0, x))], B, y * .62)); b.nor[z] = q[0]; b.nor[z + 1] = q[1]; b.nor[z + 2] = q[2]; } b.pos.push(p[0], p[1], p[2]); const f = profil.t[k]; b.col.push(c[0] * f, c[1] * f, c[2] * f); });
    if (i) for (let k = 0; k < (profil.auf ? n - 1 : n); k++) { const a = at + (i - 1) * n + k, d = at + (i - 1) * n + (k + 1) % n; profil.auf ? b.idx.push(a, d, a + n, d, d + n, a + n) : b.idx.push(a, a + n, d, d, a + n, d + n); }
  }
};
// Schulter und Hals: lange Haare und Bärte bleiben draußen
const RX = [[0, .05], [.03, .078], [.07, .115], [.13, .17]], RZ = [[0, .056], [.03, .085], [.06, .11], [.1, .132], [.15, .148]];
const schulter = (p, brust) => { if (p[1] > -.004) return p; const y = -p[1], rx = linie(RX, y), rz = linie(RZ, y), q = hypot(p[0] / rx, p[2] / rz); if (brust && p[2] > 0) { const x = clamp(p[0], -rx * .9, rx * .9); return [x, p[1], max(p[2], rz * sqrt(1 - (x / rx) ** 2) + .004)]; } return q >= 1 || q < .05 ? p : [p[0] / q, p[1], p[2] / q]; };
// Strähne wachsen lassen: von p0 in Richtung d; liegt an (hug), bis y unter o.los fällt, dann Schwerkraft
const wachse = (b, K, p0, d, len, w, h, o) => {
  const n = o.n || 4, s = len / n, pts = [p0], nor = [norm(add(p0, C, -1))]; let p = p0; d = norm(d);
  for (let i = 1; i <= n; i++) {
    const q0 = norm(add(p, C, -1)), frei = p[1] < (o.los ?? .0), g = o.grav ?? .35; d = add(d, [0, -1, 0], g); if (o.zieh) d = add(d, o.zieh(p, i / n)); if (!frei && (o.hug ?? 1)) { const k = dot(d, q0); d = add(d, q0, -k * (o.hug ?? 1)); } d = norm(d);
    if (o.welle) { const B = cross(q0, d); d = norm(add(d, B, sin(i * 1.9 + (o.ph || 0)) * o.welle)); }
    p = add(p, d, s); const q = add(p, C, -1), r = hypot(q[0], q[1], q[2]), u = norm(q), R = radius(K, u) + (o.lift ?? .003) * (1 - (i / n) * (o.senk ?? .5));
    if (p[1] > -.02 && (r < R || !frei && (o.hug ?? 1) > .8)) p = add(C, u, R); p = schulter(p, o.brust); pts.push(p); nor.push(frei ? norm([u[0], u[1] * .2, u[2]]) : u);
  }
  straehne(b, pts, nor, w, h, o.col, o.form, o.profil); return pts;
};

// ---------- Farbe ----------
const farbe = (hex, alter, R) => { const k = F.lin(hex), hell = k.r * .3 + k.g * .55 + k.b * .15, grau = F.lin(0xa8a49a), f = hell > .32 ? 0 : clamp((alter - .42) * 1.7, 0, .95);
  return (extra = 0, streu = .28) => { const g = clamp((R() < clamp(f + extra * min(1, f * 4), 0, .97) ? .35 + R() * .35 : f * .6), 0, 1), l = 1 + (R() - .5) * 2 * streu, w = 1 + (R() - .5) * .16; const c = [mix(k.r, grau.r, g) * l * w, mix(k.g, grau.g, g) * l, mix(k.b, grau.b, g) * l / w]; return t => { const q = .55 + .62 * min(1, t * 1.7); return [c[0] * q, c[1] * q, c[2] * q]; }; }; };
// Haut unter Haar und Bart einfärben: dichte(x, y, z) 0..1
const toenen = (head, hex, dichte, merk) => {
  let hd = null; for (const m of head.children) if (m.isMesh && !m.userData.haar && (m.material.userData.kind === 3 || m.geometry.attributes.color) && (!hd || m.geometry.attributes.position.count > hd.geometry.attributes.position.count)) hd = m; if (!hd) return;
  hd.updateMatrix(); const g = hd.geometry = hd.geometry.clone(), p = g.attributes.position, v = new THREE.Vector3(), k = F.lin(hex), m = hd.material.color; if (!g.attributes.color) { const c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { c[i * 3] = m.r; c[i * 3 + 1] = m.g; c[i * 3 + 2] = m.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  const c = g.attributes.color.array; if (merk) kopfhaut.set(head, { netz: hd, roh: c.slice() }); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(hd.matrix); const q = clamp(dichte(v.x, v.y, v.z), 0, 1); if (q <= 0) continue; c[i * 3] = mix(c[i * 3], k.r * .8, q); c[i * 3 + 1] = mix(c[i * 3 + 1], k.g * .8, q); c[i * 3 + 2] = mix(c[i * 3 + 2], k.b * .8, q); }
};

// ---------- Haupthaar ----------
// Ansatz: Winkel von vorn (Grad) → Höhe. Schläfen springen zurück, vor dem Ohr ein Zipfel, dahinter hinab in den Nacken
const ANSATZ = [[0, .137], [18, .139], [36, .143], [50, .128], [62, .112], [72, .088], [79, .062], [85, .066], [90, .098], [102, .1], [112, .07], [124, .04], [150, .018], [180, .012]];
const faser = i => { const v = sin(i * 127.1 + 3.7) * 43758.5; return v - floor(v); }; // Ton je Längsfaser auf Kappe, Vorhang und Bartgrund
const FORM = {
  kurz: { wirbel: [.012, .8, -.6], dick: .0082, laenge: .038, zahl: 130, w: .0066, flach: .8 },
  strubbel: { wirbel: [-.01, .85, -.5], dick: .0095, laenge: .043, zahl: 120, w: .0066, hug: .72, wirr: .85, grav: .2, welle: .3, ab: 0, lose: 1 },
  zottel: { wirbel: [.02, .95, -.25], dick: .012, laenge: .085, zahl: 92, w: .0072, hang: [106, -.004], wirr: .4, hug: 1, grav: .7, welle: .2, los: .03, lift: .8 },
  lang: { wirbel: [.004, 1, .12], dick: .0105, laenge: .19, zahl: 84, w: .0078, hang: [100, -.055], scheitel: 1, grav: .6, welle: .1, los: .05, n: 6, lift: .45 },
  zopf: { wirbel: [0, .32, -.95], dick: .0085, zu: 1, zahl: 80, w: .0062 },
  geflochten: { wirbel: [0, -.1, -1], dick: .0085, zu: 1, zahl: 80, w: .0062 },
  dutt: { wirbel: [0, .22, -.97], dick: .009, zu: 1, zahl: 80, w: .0062 },
  knoten: { wirbel: [0, .97, -.3], dick: .0085, zu: 1, zahl: 80, w: .0062 },
  kranz: { wirbel: [0, 1, -.2], oben: a => .1 + .022 * stufe(100, 170, a), ab: 66, dick: .0085, laenge: .034, zahl: 60, w: .0065, grav: .5 },
  tonsur: { wirbel: [0, 1, -.1], oben: () => .143, dick: .0115, laenge: .034, zahl: 96, w: .0068, grav: .5, vorn: -.012 },
};
const haupt = (head, K, form, hex, L, R, platz = 5400) => {
  const f = FORM[form]; if (!f) return; const b = netz(), voll = F.fine && F.mq >= 1, frau = L.frau || 0, alter = L.alter || 0, col = farbe(hex, alter, R), W = norm(f.wirbel), ph = R() * 9;
  const licht = f.oben ? 0 : clamp((alter - .4) * .02, 0, .012) * (1 - frau) * (f.scheitel ? .25 : 1); // Geheimratsecken
  const ansatz = a => { const g = abs(a) / RAD; return linie(ANSATZ, g) + (f.vorn || 0) * stufe(60, 30, g) - frau * .004 * stufe(60, 20, g) + licht * (stufe(50, 32, g) * stufe(4, 26, g) * 1.4 + .3 * stufe(50, 30, g)) + (voll ? .0032 * sin(a * 23 + ph) + .0022 * sin(a * 41 + ph * 2) : 0); };
  const weg = (a, v) => { const g = abs(a) / RAD; if (f.ab && g < f.ab) return null; let e = hoehe(K, a, ansatz(a)); if (!f.zu && !f.oben) e = norm(add(e, hoehe(K, a, .06), 2 * (1 - v) * (1 - v))); let s = W; /* am Wirbel gleichmäßig gefächert, sonst falten sich die Bahnen über dem Ohr */ if (f.oben) { const y = f.oben(g); s = hoehe(K, a, y); } const th = Math.acos(clamp(dot(s, e), -1, 1)), S = sin(th) || 1e-4; return th < .02 ? s : norm(add([0, 0, 0].map((_, i) => s[i] * sin((1 - v) * th) / S), e, sin(v * th) / S)); };
  // gerillte Kappe
  const U = !F.fine ? 7 : voll ? 56 : 14, V = !F.fine ? 2 : voll ? 7 : 5, a0 = f.ab ? f.ab * RAD : 0, spann = TAU - a0 * 2, at = 0, rund = f.ab ? U : U; 
  for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
    const a = a0 + i / U * spann, w = a > PI ? a - TAU : a, v = pow(j / V, .85), d = weg(w, v), rill = voll ? .45 + .35 * sin(a * 17 + ph + 1.1 * sin(v * 3 + a * 2)) + .2 * sin(a * 11 + v * 5 + ph * 2) : .4, rand = (j === V ? -.25 : 1 - .45 * pow(v, 3)) * (f.oben && j === 0 ? -.2 : 1) * (f.ab && (i === 0 || i === U) ? -.2 : 1);
    const p = heb(K, d, f.dick * (voll ? 1 : F.fine ? 1.35 : 1.9) * rand * (.7 + rill * .5)), c = col.k || (col.k = col(0, 0)(.35)), q = (.62 + rill * .3) * (.72 + .5 * faser(i % U)); b.pos.push(p[0], p[1], p[2]); b.col.push(c[0] * q, c[1] * q, c[2] * q);
  }
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const p = j * (U + 1) + i, q = p + U + 1; for (const [x, y, z] of [[p, q, p + 1], [p + 1, q, q + 1]]) { const o = k => b.pos.slice(k * 3, k * 3 + 3), A = o(x); dot(cross(add(o(y), A, -1), add(o(z), A, -1)), add(A, C, -1)) < 0 ? b.idx.push(x, z, y) : b.idx.push(x, y, z); } } // gefaltete Bahnen nach außen drehen
  // Strähnen
  const seg = f.n || (f.laenge > .06 ? 5 : 3), n = !F.fine ? 0 : voll ? min(f.zahl, round((platz - b.idx.length / 3 - (f.hang ? 384 : form === 'zopf' ? 1330 : f.zu ? form === 'geflochten' ? 880 : 1290 : 0)) / (seg * 8))) : 0, KP = heb(K, W, f.dick);
  for (let i = 0, k = 0; k < n && i < n * 6; i++) {
    const a = ((i * .618034 + R() * .04) % 1 * 2 - 1) * PI, g = abs(a) / RAD, vorn = f.scheitel ? .1 : 0; if (f.ab && g < f.ab + 3) continue; 
    let v = f.zu ? .8 + R() * .19 : vorn + sqrt((i * .7548777 + R() * .06) % 1) * (.98 - vorn); if (f.oben) v = R() * .8; const d0 = weg(a, v), p0 = heb(K, d0, f.dick * (f.zu ? .15 : .35)); let d, len = f.laenge * (.7 + R() * .6), hug = f.hug ?? 1;
    if (f.zu) { d = add(KP, p0, -1); len = hypot(...d) * (.75 + R() * .3); } else { const d1 = weg(a, v + .08); d = add(heb(K, d1, 0), heb(K, d0, 0), -1); d = norm(d); if (f.scheitel && p0[2] > -.03) d = norm([(p0[0] < .004 ? -1 : 1) * 1, -.2, -.25 - (p0[2] > .02 ? .35 : 0)]); d = add(d, [R() - .5, R() - .5, R() - .5], f.wirr || .28); if (f.lose) d = add(d, d0, .12 + R() * .4); if (!f.scheitel && p0[1] > .115 && p0[2] > .015) len *= f.laenge > .06 ? .5 : .8; }
    const z = f.zu ? { zieh: p => add([0, 0, 0], norm(add(KP, p, -1)), .9) } : {}; k++;
    if (f.scheitel && p0[1] < .06) len *= .75;
    wachse(b, K, p0, d, len, f.w * (.75 + R() * .5), f.dick * (.34 + R() * .22), { n: voll ? seg : 2, hug, grav: f.zu ? 0 : f.grav ?? .25, los: f.los ?? -.01, lift: f.dick * (f.lift || 1) * (.55 + R() * .45), senk: f.lose ? -.55 : .5, welle: f.welle || (f.zu ? 0 : .12), ph: R() * 6, col: col(p0[1] < .1 && p0[2] > -.02 ? .35 : 0), profil: voll ? f.lose ? PROFIL4 : FLACH : DACH, form: f.zu ? t => .55 + .5 * sin(t * PI) : f.scheitel ? t => t < .2 ? .12 + t * 4.4 : pow((1 - t) / .8, .8) + .012 : null, ...z });
  }
  if (f.hang && F.fine) { // Vorhang im Nacken und an den Seiten
    const u = voll ? 32 : 8, w = voll ? 3 : 2, k0 = b.pos.length / 3, c = col.k, g0 = f.hang[0] * RAD; for (let j = 0; j <= w; j++) for (let i = 0; i <= u; i++) { const a = mix(g0, TAU - g0, i / u), v = j / w, rill = .6 * abs(sin(a * 13 + ph + v)) + .4 * abs(sin(a * 21 + v * 3)), A = a > PI ? a - TAU : a, e = hoehe(K, A, max(.06, ansatz(A) + .014)), q = heb(K, e, f.dick * (.25 + rill * .5)), kante = i === 0 || i === u ? .8 : 1, auf = stufe(4, 0, min(i, u - i) * 32 / u) * (.16 * (q[1] - f.hang[1])); const p = schulter([q[0] * (1 + .1 * v) * kante, mix(q[1], f.hang[1] - (voll ? .02 * abs(sin(a * 17 + ph)) : 0) + auf, v), q[2] * (1 + .16 * v) * kante - .004 * v]); b.pos.push(...p); const z = (.6 + rill * .3) * (.68 + .5 * faser(i)); b.col.push(c[0] * z, c[1] * z, c[2] * z); }
    for (let j = 0; j < w; j++) for (let i = 0; i < u; i++) { const p = k0 + j * (u + 1) + i, q = p + u + 1; b.idx.push(p, q, p + 1, p + 1, q, q + 1); const P0 = p + (w + 1) * (u + 1), Q0 = q + (w + 1) * (u + 1); b.idx.push(P0, P0 + 1, Q0, P0 + 1, Q0 + 1, Q0); }
    const L0 = k0 * 3, E0 = b.pos.length; for (let i = L0; i < E0; i++) { b.pos.push(b.pos[i]); b.col.push(b.col[i] * .8); }
  }
  // Zopf, Dutt, Knoten
  const band = (p, r, s) => { if (voll) { const l = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * TAU; l.push(add(add(p, s[0], cos(a) * r), s[1], sin(a) * r)); } const m = F.add(head, F.tube(l, .0022, { seg: 5, sub: 1 }), [P.leatherDark, -1]); m.userData.haar = 'haupt'; } };
  const E = heb(K, W, f.dick * .9);
  if (F.fine && form === 'zopf') { band(add(E, W, .006), .0085, [[1, 0, 0], norm(cross(W, [1, 0, 0]))]); for (let i = 0; i < (voll ? 16 : 3); i++) { const a = i * 2.4, r = .007 * sqrt(i / 16), q = add(add(E, [1, 0, 0], cos(a) * r), [0, 1, 0], sin(a) * r); wachse(b, null, q, [cos(a) * .25, .35, -1], .1 + R() * .035, .0062 * (voll ? 1 : 1.6), .004 * (voll ? 1 : 1.6), { n: voll ? 6 : 2, profil: voll ? PROFIL : PROFIL4, hug: 0, grav: .5, los: 1, lift: .012, welle: .1, ph: R() * 6, col: col() }); } }
  if (F.fine && form === 'geflochten') flechte(b, [E, add(E, [0, -.02, -.012]), schulter([.006, -.065, -.082]), schulter([.014, -.12, -.1])], .0125, voll ? 9 : 3, col);
  if (F.fine && (form === 'dutt' || form === 'knoten')) { const M = add(E, W, form === 'dutt' ? .012 : .014), X = [1, 0, 0], Y = norm(cross(W, X)), r0 = form === 'dutt' ? .021 : .016; band(add(E, W, .002), r0 * .75, [X, Y]); for (let k = 0; k < (voll ? 9 : 3); k++) { const pts = [], no = [], t0 = k * 1.9, neig = (k % 3 - 1) * .8; if (!k && voll) { const m = F.add(head, 'ball', [F.tint(hex, -.1), F.KIND.haar ?? -2], add(M, W, r0 * .1), [r0 * 1.7, r0 * 1.7, r0 * 1.7]); m.userData.haar = 'haupt'; } for (let i = 0, I = voll ? 7 : 3; i <= I; i++) { const a = t0 + i / I * 3.6, h = sin(a * 1 + k) * neig * .6, e = norm(add(add([0, 0, 0].map((_, q) => X[q] * cos(a) + Y[q] * sin(a)), W, h + .25), [0, 0, 0])); pts.push(add(M, e, r0 * (.72 + .1 * (k % 2)))); no.push(e); } straehne(b, pts, no, r0 * .42, r0 * .42, col(), t => .45 + .75 * sin(t * PI), voll ? PROFIL : PROFIL4); } }
  fertig(head, b, 'haupt');
  toenen(head, hex, (x, y, z) => { const a = atan2(x, z), g = abs(a) / RAD; if (f.ab && g < f.ab) return 0; const h = ansatz(a); return stufe(h - .003, h + .012, y) * (f.oben ? stufe(f.oben(g) + .008, f.oben(g) - .004, y) : 1) * .85; }, 1);
};
// Dreisträhniger Zopf entlang Punkten
const flechte = (b, pts, w, n, col) => {
  const voll = F.mq >= 1, K = voll ? 4 : 2, kurve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), v = new THREE.Vector3(), at = t => { kurve.getPointAt(clamp(t, 0, 1), v); return [v.x, v.y, v.z]; };
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const t0 = (i + (s > 0 ? .5 : 0)) / (n + .6), t1 = min(1, t0 + 1.9 / (n + .6)), W = w * (1 - .45 * t0), l = [], no = []; for (let k = 0; k <= K; k++) { const t = mix(t0, t1, k / K), p = at(t), q = add(at(min(1, t + .02)), at(t - .02), -1), T = norm(q), aus = norm(add(add(p, [C[0], p[1], C[2]], -1), T, -dot(add(p, [C[0], p[1], C[2]], -1), T))), S = cross(aus, T); l.push(add(add(p, S, s * W * mix(.95, -.12, k / K)), aus, W * (.25 + .35 * sin(k / K * PI)))); no.push(aus); } straehne(b, l, no, W * .62, W * .62, col(), t => .35 + .8 * sin(min(1, t * 1.15) * PI * .92), voll ? PROFIL : PROFIL4); }
  const e = at(1), T = norm(add(at(1), at(.95), -1)); for (let i = 0; i < (voll ? 4 : 1); i++) { const a = i * 1.6; straehne(b, [add(e, T, -.004), add(add(e, T, .01), [cos(a), 0, sin(a)], .0035), add(add(e, T, .026), [cos(a), 0, sin(a)], .003)], [[cos(a), 0, sin(a)], [cos(a), 0, sin(a)], [cos(a), 0, sin(a)]], w * .3, w * .3, col()); }
};

// ---------- Brauen ----------
const brauen = (head, hex, L, R) => {
  const br = L.brauen || {}, au = L.augen || {}, dick = br.dick || 0, zorn = br.zorn || 0, frau = L.frau || 0, col = farbe(hex, (L.alter || 0) * .85, R), b = netz(), n = round(17 + dick * 4), ab = (au.abstand || 0) * .003;
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const t = i / (n - 1), reihe = i % 2, x = .0085 + ab + t * .0305, y = .1005 + (br.hoehe || 0) * .004 + .0045 * sin(t * PI * .72) - .0035 * t * t + (t - .42) * zorn * .008 * 1 + (reihe - .5) * .0035 * (1 - t * .7) * (1 + dick * .4) + (R() - .5) * .0012, p = F.punkt(L, s * x, y), q = F.punkt(L, s * (x + .0065), y + mix(.0062, -.0008, min(1, t * 1.5)) + zorn * .0016 * (t - .3));
    const no = [p[3], p[4], p[5]], len = (.0085 + R() * .003) * (1 + dick * .2), d = norm(add([q[0], q[1], q[2]], [p[0], p[1], p[2]], -1)), w = .0016 * (1 + dick * .45 - frau * .35), l = [add([p[0], p[1], p[2]], no, -.0006), add(add([p[0], p[1], p[2]], d, len * .5), no, .0022 + dick * .0008), add(add([p[0], p[1], p[2]], d, len), no, .0008)];
    const e = F.punkt(L, l[2][0], l[2][1]); l[2][2] = max(l[2][2], e[2] + .0004); const m = F.punkt(L, l[1][0], l[1][1]); l[1][2] = max(l[1][2], m[2] + .0014); straehne(b, l, [no, no, no], w, w * .95, col(.1, .2), t => t < .3 ? .75 : t < .7 ? 1 : .2, DACH);
  }
  fertig(head, b, 'braue');
};

// ---------- Bart ----------
// Oberkante (Winkel von vorn → Höhe): unter der Lippe, um den Mundwinkel, über die Wange zum Ohr; Unterkante am Kiefer
const OBEN = [[0, .0165], [11, .017], [19, .026], [25, .038], [36, .041], [50, .046], [64, .06], [75, .086], [86, .09]], UNTEN = [[0, -.004], [20, -.003], [45, .004], [65, .016], [80, .036], [88, .05]];
const BART = {
  voll: { len: .05, dick: .0125, zahl: 48 }, lang: { len: .125, dick: .0135, zahl: 34, spitz: .75, welle: .16, w: .0098 }, geflochten: { len: .036, dick: .012, zahl: 26, zopf: 1 }, gabel: { len: .08, dick: .0125, zahl: 34, gabel: 1, w: .0092 },
  ziegen: { len: .055, dick: .0085, zahl: 26, bis: 17, spitz: 1 }, backen: { len: .012, dick: .011, zahl: 44, ab: 27 }, schnauz: {}, stoppel: {},
};
const bart = (head, K, form, hex, L, R) => {
  const f = BART[form]; if (!f) return; const b = netz(), voll = F.fine && F.mq >= 1, col = farbe(hex, min(1, (L.alter || 0) * 1.12), R), ph = R() * 9, bis = f.bis || 86, ab = f.ab || 0;
  const oben = g => linie(OBEN, g) - (form === 'ziegen' ? .002 : 0), unten = g => linie(UNTEN, g), profil = g => ab ? 1 : pow(max(0, cos(min(g, 85) * RAD)), 1.3) * .85 + .15;
  if (form === 'stoppel') {
    toenen(head, hex, (x, y, z) => { const g = abs(atan2(x, z)) / RAD; if (g > 92 || z < -.01) return 0; const lippe = exp(-pow(x / .024, 4) - pow((y - .03) / .0085, 4)), schn = g < 24 ? stufe(.052, .045, y) * stufe(.03, .038, y) : 0; return max(stufe(oben(g) + .008, oben(g) - .006, y), schn) * (1 - lippe) * (.5 + .34 * (sin(x * 2900 + y * 1700) * sin(y * 3100 - x * 900 + z * 2300) * .5 + .5)) * stufe(-.05, -.015, y); });
    return;
  }
  if (!F.fine) { if (form !== 'schnauz' && form !== 'backen') { const l = f.len; F.add(head, F.loft([[-.012 - l, .006, .006, 0, .072], [.03, .046, .03, 0, .032]], { seg0: 5, open: true }), [hex, -2]).userData.haar = 'bart'; } return; }
  if (form !== 'schnauz') {
    // Grundkörper: läuft oben in die Haut aus, hängt unter dem Kiefer frei und schließt zum Hals
    const U = voll ? 38 : 8, seiten = ab ? [-1, 1] : [0];
    for (const s of seiten) { const at = b.pos.length / 3, u = ab ? U / 2 : U, V = voll ? 5 : 3, k0 = col(0, 0)(.4);
      for (let j = 0; j <= V; j++) for (let i = 0; i <= u; i++) {
        const g0 = s ? (s > 0 ? mix(ab, bis, i / u) : mix(-bis, -ab, i / u)) : mix(-bis, bis, i / u), a = g0 * RAD, g = abs(g0), v = j / V, rand = i === 0 || i === u ? 0 : 1, y0 = oben(g) + (voll ? .0018 * sin(a * 31 + ph) : 0), y1 = unten(g), rill = voll ? .45 + .35 * sin(a * 17 + ph + sin(v * 4 + a * 3)) + .15 * sin(a * 9 + v * 6 + ph * 2) : .4, D = f.dick * (.45 + rill * .8) * rand; let p;
        if (v < .58) { const t = v / .58; p = heb(K, hoehe(K, a, mix(y0, y1, t)), j ? D * pow(t, .7) : -.0012); } else { const t = (v - .58) / .42, l = f.len * profil(g) * .8 * rand * (f.gabel ? .22 + .78 * stufe(6, 20, g) * stufe(60, 34, g) : f.w ? .7 : 1), q = heb(K, hoehe(K, a, y1), D * (1 - t * .55)); p = schulter([q[0] * (1 - t * .4), q[1] - l * t, q[2] * (1 - t * .06)], 1); }
        const q = (.62 + rill * .35) * (.66 + .55 * faser(i)) * (v < .2 ? .85 : 1); b.pos.push(...p); b.col.push(k0[0] * q, k0[1] * q, k0[2] * q);
      }
      for (let j = 0; j < V; j++) for (let i = 0; i < u; i++) { const p = at + j * (u + 1) + i, q = p + u + 1; b.idx.push(p, q, p + 1, p + 1, q, q + 1); } }
    const n = voll ? f.zahl : 5;
    for (let i = 0; i < n; i++) {
      const s = R() < .5 ? -1 : 1, g = ab ? mix(ab + 2, bis - 2, R()) : bis * pow(R(), voll ? 1.05 : 1.5) * .97, a = s * g * RAD, v = (i / n) * .95, y = mix(unten(g) - .002, oben(g) - .001, v), d = hoehe(K, a, y), p0 = heb(K, d, f.dick * .25 * (1 - v)), hang = profil(g), len = mix(f.len * hang, .024 + f.len * .12, v) * (.75 + R() * .45) + .01;
      wachse(b, K, p0, add(add([-sin(a) * .15 * (g < 60 ? 1 : -.6), -1, 0], d, .3), [R() - .5, 0, R() - .5], .4), len, (f.w || .0076) * (.7 + R() * .6) * (form === 'ziegen' ? .75 : 1), f.dick * (.36 + R() * .22), { brust: 1, n: voll ? f.len > .07 ? 6 : 4 : 2, hug: .7, grav: .4, los: y - .006 < unten(g) + .004 ? 1 : unten(g) + .002, lift: f.dick * (.62 + R() * .32) * (.45 + .55 * (1 - v)), senk: -.3, welle: f.welle || .14, ph: R() * 6, col: col(g < 30 ? .2 : .06, .2), profil: voll ? FLACH : PROFIL4,
        zieh: (p, t) => f.gabel && p[1] < .0 ? [(s * .024 - p[0]) * 22, 0, .1] : f.spitz && p[1] < -.01 ? [-p[0] * 14 * f.spitz, 0, .05] : f.zopf && p[1] < -.005 ? [-p[0] * 22, 0, 0] : [0, 0, .06] });
    }
    if (f.zopf) { const e = heb(K, hoehe(K, 0, -.003), .006), w = [0, e[1] - .026, e[2] + .004]; flechte(b, [w, add(w, [0, -.03, .006]), add(w, [.002, -.062, .009]), add(w, [0, -.088, .01])].map(q => { const z = schulter(q, 1); return [z[0], z[1], z[2] + .008]; }), .0135, voll ? 6 : 2, col); if (voll) for (const y of [-.004, -.074]) F.add(head, F.lathe([[.0085, -.004], [.0105, -.0025], [.0105, .0025], [.0085, .004]].map(q => [q[0] * (y < -.05 ? .8 : 1.15), q[1]]), { seg: 12 }), P.bronze, (z => [z[0], z[1], z[2] + .008])(schulter([w[0], w[1] + y, w[2] + (y < -.05 ? .009 : .001)], 1))).userData.haar = 'bart'; }
    toenen(head, hex, (x, y, z) => { const g = abs(atan2(x, z)) / RAD; if (g > 90 || g > bis + 4 || g < ab - 4 || z < -.02) return 0; return stufe(oben(g) + .007, oben(g) - .005, y) * .75; });
  }
  // Schnauz: aus der Mitte unter der Nase nach außen, um die Mundwinkel hinab; die Lippen bleiben frei
  if (form !== 'backen') {
    const kraeftig = form === 'schnauz' ? 1.25 : form === 'ziegen' ? .7 : 1, n = voll ? 10 : 2, ende = form === 'schnauz' ? .006 : form === 'ziegen' ? .012 : .014;
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
      const t = i / max(1, n - 1), r = (R() - .5) * .0014, x0 = .0012 + t * .017, l = [], no = [], W = [[x0, .0462 - t * .0035 + r], [x0 + .008, .0425 - t * .003 + r], [min(.0305, x0 + .0165), .036 - t * .002], [min(.034, x0 + .0215 + t * .002), mix(.028, ende, t) - R() * .003]];
      W.forEach(([x, y], k) => { const p = F.punkt(L, s * x, y), h = [.0012, .0055, .0058, .004][k] * kraeftig + (k ? (i * 2 % 5) * .00075 : 0); l.push([p[0] + p[3] * h, p[1] + p[4] * h * .5, p[2] + p[5] * h]); no.push([p[3], p[4], p[5]]); }); straehne(b, l, no, .0041 * kraeftig * (.8 + R() * .4), .0042 * kraeftig, col(.25), q => q < .1 ? .7 : q < .7 ? 1.05 : .3, voll ? FLACH : DACH);
    }
  }
  fertig(head, b, 'bart');
};

// ---------- Eintritt ----------
// Teile neu setzen, auch von Hüten aus: F.frisur(head, { haar: {form, farbe}, bart: {form, farbe} }); vorhandene gleiche Art wird ersetzt
F.frisur = (head, o) => {
  const L = head.userData.look || {}, K = karten.get(head), weg = a => { for (const m of [...head.children]) if (m.userData.haar === a) head.remove(m); };
  if (o.haar) { weg('haupt'); haupt(head, K, o.haar.form || 'kurz', o.haar.farbe ?? P.leatherDark, L, wuerfel(o.haar.form + o.haar.farbe + (L.alter || 0)), o.platz); }
  if (o.bart) { weg('bart'); bart(head, K, o.bart.form || 'voll', o.bart.farbe ?? P.leatherDark, L, wuerfel(o.bart.form + o.bart.farbe + (L.alter || 0))); }
};
F.haar = (head, c) => {
  const L = c.look || {}, tot = c.skin === P.bone; karten.set(head, F.fine ? karte(head) : null); if (c.hair === null && c.beard === null && !L.haar && !L.bart) return;
  const hf = (L.haar && L.haar.farbe) ?? c.hair ?? P.leatherDark, bf = (L.bart && L.bart.farbe) ?? c.beard ?? hf;
  if (c.face && F.fine && F.mq > .5 && !tot && c.hair !== null) brauen(head, F.tint(hf, .12), L, wuerfel('b' + hf + JSON.stringify(L.brauen || 0)));
  if (c.hair !== null) F.frisur(head, { platz: (L.bart ? !/keiner|stoppel|schnauz/.test(L.bart.form) : c.beard !== null) ? 2600 : 4700, haar: { form: (L.haar && L.haar.form) || 'kurz', farbe: hf } });
  if (L.bart ? L.bart.form !== 'keiner' : c.beard !== null) F.frisur(head, { bart: { form: (L.bart && L.bart.form) || 'voll', farbe: bf } });
};
// Gefärbte Kopfhaut zurücknehmen: gewicht(x, y, z) 0..1
F.blank = (head, gewicht) => { const k = kopfhaut.get(head); if (!k || k.netz.geometry.attributes.color.array.length !== k.roh.length) return; const m = k.netz, p = m.geometry.attributes.position, c = m.geometry.attributes.color.array, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrix); if (v.y < .098) continue; const q = clamp(gewicht(v.x, v.y, v.z), 0, 1); if (q) for (let e = 0; e < 3; e++) c[i * 3 + e] = mix(c[i * 3 + e], k.roh[i * 3 + e], q); } };
// Kürzen für Kopfbedeckungen: bleibt(x, y, z) → false verschwindet unter dem Hut (Ecken rutschen in den Schädel, ganz verdeckte Flächen fallen weg)
F.stutz = (head, bleibt, art = 'haupt') => {
  for (const m of [...head.children]) if (m.userData.haar === art) {
    if (!m.geometry.userData.haar) { m.geometry = m.geometry.clone(); m.geometry.userData = { haar: 1 }; } /* Grundformen gehören allen Figuren; clone() teilt userData, daher ein neues */ const g = m.geometry, p = g.attributes.position, I = g.index && g.index.array; if (!I) continue; const ok = new Uint8Array(p.count), out = [], K = karten.get(head);
    for (let i = 0; i < p.count; i++) { const v = [p.getX(i) + m.position.x, p.getY(i) + m.position.y, p.getZ(i) + m.position.z]; ok[i] = bleibt(...v) ? 1 : 0; }
    for (let i = 0; i < I.length; i += 3) if ((ok[I[i]] && ok[I[i + 1]] && ok[I[i + 2]]) || art === 'haupt' && p.getZ(I[i]) < .04 && (ok[I[i]] || ok[I[i + 1]] || ok[I[i + 2]])) out.push(I[i], I[i + 1], I[i + 2]);
    for (let i = 0; i < p.count; i++) if (!ok[i]) { const d = norm([p.getX(i) - C[0], p.getY(i) - C[1], p.getZ(i) - C[2]]), q = add(C, d, radius(K, d) * .93); p.setXYZ(i, q[0], q[1], q[2]); }
    const u = new Int32Array(p.count).map((_, i) => i), wurzel = i => { while (u[i] !== i) i = u[i] = u[u[i]]; return i; }, zahl = {}; for (let i = 0; i < out.length; i += 3) { u[wurzel(out[i])] = wurzel(out[i + 1]); u[wurzel(out[i + 1])] = wurzel(out[i + 2]); }
    for (let i = 0; i < out.length; i += 3) { const w = wurzel(out[i]); zahl[w] = (zahl[w] || 0) + 1; } const rest = []; for (let i = 0; i < out.length; i += 3) if (!F.fine || F.mq < 1 || zahl[wurzel(out[i])] > 23) rest.push(out[i], out[i + 1], out[i + 2]); // Schnipsel fallen weg
    if (!rest.length) { head.remove(m); continue; } g.setIndex(rest);
  }
};
}
