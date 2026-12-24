// Hände und Griffe. F.hand(hand, side, c) baut eine Hand aus Knochen, darüber liegt eine weiche Haut.
//  - Griff kommt aus c.griff[side] oder c.look.griff[side]: Name oder { art, achse, arm, r, at, dreh }, alles in Handkoordinaten:
//    achse Richtung des Schafts zur Daumenseite (bei flach: vom Handteller zum Gegenstand), arm Richtung zum Ellbogen, r Halbmesser des Schafts, at Mitte des Schafts, dreh Drehung um die Achse
//  - F.griff(side, rest, r, o) rechnet achse und arm aus Armhaltung und Waffendrehung aus; F.griffZiel legt die Hand an einen Punkt am Rumpf (Flöte, Sehne)
//  - Rechnen im Musterraum der rechten Hand: x aus dem Handteller heraus, y zum Daumen, z zu den Fingern, Ursprung = Schaftmitte. Links wird gespiegelt
//  - c.handschuh = Farbe: Leder statt Haut; c.platten = Farbe: Metallplättchen darauf
{
const F = G.F, K = G.K, P = F.PAL, V3 = THREE.Vector3, PI = Math.PI, TAU = PI * 2, { sin, cos, abs, sqrt, min, max, exp } = Math;
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const add = (a, b, t = 1) => [a[0] + b[0] * t, a[1] + b[1] * t, a[2] + b[2] * t], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => sqrt(dot(a, a)), unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, lerp = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

// ---------- Griffrichtung ----------
const REICH = 1.1 * .34, quat = e => new THREE.Quaternion().setFromEuler(new THREE.Euler(...e)), arr = v => [v.x, v.y, v.z];
// Richtung Hand → Ellbogen in Handkoordinaten, gleiche Rechnung wie F.bend
const armDir = (side, rest, reach) => { const x = side === 'L' ? 1 : -1, Q0 = quat(rest), D = new V3(0, -1, 0).applyQuaternion(Q0), H = new V3(x * .55, -.75, -.6); H.addScaledVector(D, -H.dot(D)).normalize(); const AX = new V3().crossVectors(D, H).normalize(); return arr(new V3(0, 1, 0).applyQuaternion(Q0).applyAxisAngle(AX, -Math.acos(reach)).applyQuaternion(Q0.clone().invert())); };
F.griff = (side, rest, r = [0, 0, 0], o = {}) => {
  const q = quat(o.halt || rest).invert().multiply(quat(r)), v = a => arr(new V3(...a).applyQuaternion(q));
  return { art: o.art || 'faust', r: o.r, dreh: o.dreh, kugel: o.kugel, achse: v(o.achse || [0, 1, 0]), at: v(o.at || [0, 0, 0]), arm: armDir(side, rest, o.reach || (side === 'L' ? .93 : .92)) };
};
// Punkt und Achse im Rumpf (Schulter bei ±.165·b, .33), Hand bleibt an ihrem Platz, die Finger greifen dorthin
F.griffZiel = (side, rest, b, punkt, achse, o = {}) => {
  const Q = quat(rest), x = side === 'L' ? 1 : -1, reach = o.reach || .93, h = new V3(0, -REICH * reach, 0).applyQuaternion(Q).add(new V3(x * .165 * b, .33, 0)), i = Q.clone().invert();
  return { ...o, achse: arr(new V3(...achse).applyQuaternion(i)), at: arr(new V3(...punkt).sub(h).applyQuaternion(i)), arm: armDir(side, rest, reach) };
};
F.handOrt = (side, rest, b, reach) => arr(new V3(0, -REICH * reach, 0).applyQuaternion(quat(rest)).add(new V3((side === 'L' ? 1 : -1) * .165 * b, .33, 0)));

// ---------- Knochen ----------
const LEN = [[.0315, .0195, .0125], [.035, .0225, .0135], [.0325, .021, .013], [.0255, .0155, .0115]], RAD = [[.0092, .0084, .0074, .0061], [.0095, .0087, .0077, .0063], [.0091, .0083, .0074, .0061], [.0081, .0073, .0065, .0054]];
const FLEX = { // Beugung je Gelenk für Finger ohne Schaft, Zeigefinger zuerst
  offen: [[.30, .42, .22], [.40, .52, .28], [.48, .60, .32], [.52, .66, .34]], faust: [[1.24, 1.48, 1.05], [1.27, 1.50, 1.05], [1.30, 1.50, 1.05], [1.34, 1.52, 1.0]] };
// Finger legt jedes Glied als Tangente an den Schaft
const wrap = (p, lens, R, cx, dir) => {
  const out = [p]; let a = null;
  lens.forEach((l, j) => {
    const q = out[j], x = q[0] - cx, z = q[2], rho = max(1e-5, sqrt(x * x + z * z)), er = [x / rho, z / rho], et = [-er[1] * -dir, er[0] * -dir], s = min(1, R[j] / rho), k = sqrt(1 - s * s); let d = [et[0] * s - er[0] * k, et[1] * s - er[1] * k];
    if (a) { const c = d[0] * a[0] + d[1] * a[1], lim = j === 1 ? 1.75 : 1.2, w = Math.atan2(a[0] * d[1] - a[1] * d[0], c); if (abs(w) > lim) { const t = Math.sign(w) * lim; d = [a[0] * cos(t) - a[1] * sin(t), a[0] * sin(t) + a[1] * cos(t)]; } }
    a = d; out.push([q[0] + d[0] * l, q[1], q[2] + d[1] * l]);
  }); return out;
};
const curl = (p, lens, flex, splay, up = 0) => { const out = [p]; let a = -up; lens.forEach((l, j) => { a += flex[j]; out.push(add(out[j], unit([sin(a), splay * cos(a), cos(a)]), l)); }); return out; };
const chain = (pts, lens) => { const out = [pts[0]]; for (let i = 1; i < pts.length; i++) out.push(add(out[i - 1], unit(sub(pts[i], out[i - 1])), lens[i - 1])); return out; };

const skeleton = (art, r, W, o, f) => {
  const g = f.dick, L = LEN.map(l => l.map(v => v * f.lang)), R = RAD.map(l => l.map(v => v * g)), y = i => (1.5 - i) * .0177 * f.breit, S = [], M = [], pr = max(r, art === 'spann' ? .003 : .0065); let T;
  const pol = (phi, rho, y, cx = 0) => [cx - rho * cos(phi), y, rho * sin(phi)];
  if (art === 'offen') {
    for (let i = 0; i < 4; i++) { M[i] = [[.002, -.002, -.001, .003][i], y(i), W[2] + [.069, .0715, .068, .061][i] * f.lang]; S[i] = curl(M[i], L[i], FLEX.offen[i], [.10, .02, -.05, -.13][i]); }
    T = [[W[0] + .006, W[1] + .010, W[2] + .016], [.016, .033, W[2] + .040], [.026, .043, W[2] + .061], [.031, .042, W[2] + .082]];
  } else if (art === 'flach') {
    const fan = [.0055, .0015, -.003, -.0085]; for (let i = 0; i < 4; i++) { const yy = y(i) * 1.08, rr = o.kugel ? sqrt(max(r * r * .3, r * r - yy * yy)) : r, a0 = clamp(.020 / r, .1, .6) - (i === 3 ? .007 / r : 0); M[i] = pol(a0, rr + R[i][0] * 1.15, yy); S[i] = wrap(M[i], L[i], [1, 2, 3].map(j => rr + R[i][j]), 0, 1).map((p, j) => [p[0], p[1] + fan[i] * j, p[2]]); }
    const rt = o.kugel ? sqrt(max(r * r * .3, r * r - .0016)) : r, a = -.012 / r; T = [[W[0] + .004, W[1] + .015, W[2] + .012], pol(a, rt + .011 * g, .040), pol(a + .012 / r, rt + .0095 * g, .064), pol(a + .030 / r, rt + .008 * g, .080)];
  } else if (art === 'floete') {
    const lift = [0, .004, 0, .0065]; for (let i = 0; i < 4; i++) { M[i] = [-.034, y(i) * .98, [-.010, -.008, -.010, -.014][i]]; S[i] = wrap(M[i], L[i], [1, 2, 3].map(j => r + R[i][j] * (j < 3 ? 1.9 : .95) + lift[i] * (j - 1) * .7), 0, 1); }
    T = [[W[0] - .006, W[1] + .013, W[2] + .012], [-.026, .030, -.030], [-.012, .034, -.026 - r * .4], [.010, .031, -.008 * g - r]];
  } else if (art === 'spann') {
    for (let i = 0; i < 4; i++) { M[i] = [-.013, y(i), [-.046, -.048, -.045, -.050][i]]; S[i] = i < 3 ? wrap(M[i], L[i], [1, 2, 3].map(j => pr + R[i][j]), 0, 1) : curl(M[i], L[i], [1.0, 1.35, .8], .02); }
    T = [[W[0] + .008, W[1] + .013, W[2] + .012], [.012, .028, -.075], [.017, .018, -.055], [.019, .004, -.042]];
  } else if (r < .011 && art === 'faust') { // dünner Griff verschwindet in der geschlossenen Faust
    const x = -.0095 * g - r, z = r + .006; for (let i = 0; i < 4; i++) { M[i] = [x, y(i), z - [.001, 0, .001, .004][i]]; S[i] = curl(M[i], L[i], FLEX.faust[i], [-.04, 0, .02, .05][i]); }
    T = [[min(-.002, W[0] + .006), W[1] * .8 + .014, W[2] + .012], [x + .024, .035 * f.breit, z - .040], [x + .049 * g, .030 * f.breit, z - .020], [x + .053 * g, .009, z - .009]];
  } else { // faust, stab, dolch, zeige
    const pull = art === 'stab' ? .0012 : 0, a0 = [.50, .56, .50, .38]; for (let i = 0; i < 4; i++) { const R0 = [1, 2, 3].map(j => pr + R[i][j] * .97 + pull * j); M[i] = pol(a0[i], sqrt((pr + R[i][1]) ** 2 + (L[i][0] * .47) ** 2), y(i)); S[i] = wrap(M[i], L[i], R0, 0, 1).map((p, j) => [p[0], p[1] - j * (art === 'stab' ? .0022 : .0009), p[2]]); }
    if (art === 'zeige') { M[0] = pol(.42, pr + R[0][0] * 1.25, y(0)); S[0] = curl(M[0], L[0], [.16, .20, .10], .16); }
    const tr = pr + .0088 * g, l1 = .026 * f.lang, l2 = .0205 * f.lang, t0 = -1.18, C = [min(-.002, W[0] + .006), W[1] * .8 + .016, W[2] + .012], A = pol(t0, tr + .0035, .036 * f.breit);
    if (art === 'dolch') T = [C, A, add(pol(t0 - .45, tr + .001, .060), [0, 0, 0]), pol(t0 - .75, tr - .001, .082)];
    else { const e = S[0][3], end = Math.atan2(e[2], -e[0]), t1 = t0 - 2 * Math.asin(min(.9, l1 / 2 / (tr + .002))); let t2 = t1 - 2 * Math.asin(min(.9, l2 / 2 / (tr + .002))); const over = art !== 'zeige' && t2 + TAU < (end < 0 ? end + TAU : end) + .55, h = over ? .0115 : 0; t2 = max(t2, -PI - .5); T = [C, A, pol(t1, tr + .002 + h * .55, art === 'stab' ? .036 : .031), pol(t2, tr + h, art === 'stab' ? .029 : over ? .020 : .024)]; }
  }
  T = chain(T, [len(sub(T[1], T[0])), .028 * f.lang, .0195 * f.lang]);
  return { S, M, T, R, TR: [.0108, .0104, .0094, .0078].map(v => v * g) };
};

// ---------- Weiche Haut: Abstand zu den Knochen, sanft verschmolzen ----------
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
const cone = (c, x, y, z) => { const ax = c[0], ay = c[1], az = c[2], bx = c[4], by = c[5], bz = c[6], px = x - ax, py = y - ay, pz = z - az, t = clamp((px * bx + py * by + pz * bz) * c[8], 0, 1), dx = px - bx * t, dy = py - by * t, dz = pz - bz * t; return sqrt(dx * dx + dy * dy + dz * dz) - c[3] - c[7] * t; };
const prim = (a, ra, b, rb) => { const d = sub(b, a); return [a[0], a[1], a[2], ra, d[0], d[1], d[2], rb - ra, 1 / max(1e-9, dot(d, d))]; };
const fold = (l, k, x, y, z) => { let d = cone(l[0], x, y, z); for (let i = 1; i < l.length; i++) d = smin(d, cone(l[i], x, y, z), k); return d; };
const march = (f, o, d, far, fall) => { let t = far; for (let i = 0; i < 24; i++) { const v = f(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t); if (i === 0 && v < 0) return fall; if (v < 5e-5) return t; t -= v * .95; if (t <= 0) return fall; } return t; };
const grad = (f, p) => { const e = 4e-4, a = f(p[0] + e, p[1] - e, p[2] - e), b = f(p[0] - e, p[1] - e, p[2] + e), c = f(p[0] - e, p[1] + e, p[2] - e), d = f(p[0] + e, p[1] + e, p[2] + e); return unit([a - b - c + d, -a - b + c + d, -a + b - c + d]); };

const mesher = () => { const pos = [], nor = [], col = [], idx = []; return { pos, nor, col, idx, v: (p, n, c) => { pos.push(...p); nor.push(...n); col.push(...c); return pos.length / 3 - 1; }, band: (a, b, n, zu = true) => { for (let k = 0; k < (zu ? n : n - 1); k++) { const j = (k + 1) % n; idx.push(a + k, b + k, a + j, a + j, b + k, b + j); } }, fan: (a, m, n, top) => { for (let k = 0; k < n; k++) { const j = (k + 1) % n; top ? idx.push(m, a + k, a + j) : idx.push(m, a + j, a + k); } } }; };
const finish = (m, d) => { // d: Windung aus den Normalen prüfen
  const { pos, nor, idx } = m; for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3], u = [pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]], v = [pos[c] - pos[a], pos[c + 1] - pos[a + 1], pos[c + 2] - pos[a + 2]], n = cross(u, v), s = [0, 1, 2].map(k => nor[a + k] + nor[b + k] + nor[c + k]); if (dot(n, s) < 0) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); if (m.col.length) g.setAttribute('color', new THREE.Float32BufferAttribute(m.col, 3)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new V3(), .1); return g; // F.thin wirft Kleinkram weg, die Hand soll bleiben
};

// Ringe entlang einer Fingerkette: [Punkt, Richtung, Halbmesser, Gelenknummer|-1, Neigung zur Kuppe]
const stations = (S, R, q) => {
  const l = [], n = S.length - 1, dir = j => unit(sub(S[j + 1], S[j]));
  if (q < .5) return [...[0, 1].map(j => [S[j], dir(j), R[j], -1, 0]), [S[n], dir(n - 1), R[n], -1, 0]]; // Mannschaft
  for (let j = 0; j < n; j++) {
    const a = S[j], b = S[j + 1], d = dir(j), L = len(sub(b, a)), at = t => [lerp(a, b, t), d, mix(R[j], R[j + 1], t), -1, 0];
    if (j === 0) { if (q > .5) l.push([a, d, R[0], -1, -.8]); l.push(at(.0)); if (q > 1) l.push(at(.2)); } else { const m = unit(add(dir(j - 1), d)); if (q > 1) l.push([a, m, R[j], j, 0], at(min(.3, .0032 / L))); else l.push([a, m, R[j], j, 0]); }
    if (q > 1) { l.push(at(j === 0 ? .48 : .55)); if (j < n - 1) l.push(at(1 - min(.3, .0032 / L))); } else if (q > .5) l.push(at(.5));
  }
  const e = S[n], d = dir(n - 1), r = R[n]; l.push([e, d, r, -1, 0]); if (q > 1) l.push([e, d, r, -1, .55], [e, d, r, -1, 1.05]); else if (q > .5) l.push([e, d, r, -1, .8]); return l;
};
const skin = (sk, W, f, q, base, look, art) => {
  const { S, M, T, R, TR } = sk, m = mesher(), chains = [...S.map((s, i) => [s, R[i]]), [T, TR]], nailC = look.nagel;
  const fing = chains.map(([s, r], c) => { const l = []; for (let j = 0; j < s.length - 1; j++) l.push(prim(s[j], r[j], s[j + 1], r[j + 1])); for (let j = 1; j < s.length - 1; j++) l.push(prim(s[j], r[j] * f.gelenk, s[j], r[j] * f.gelenk)); return l; });
  const K0 = i => add(W, [-.001, (1.5 - i) * .0085 * f.breit, .004]), mc = M.map((p, i) => prim(K0(i), .0125 * f.dick, p, R[i][0] * 1.06));
  const palm = [...mc, ...M.map((p, i) => prim(p, R[i][0] * 1.13 * (f.gelenk * .5 + .5), p, R[i][0] * 1.13 * (f.gelenk * .5 + .5))), prim(add(W, [0, .0075 * f.breit, 0]), .0148 * f.dick, add(W, [0, .0075 * f.breit, .006]), .0140 * f.dick), prim(add(W, [0, -.0075 * f.breit, 0]), .0148 * f.dick, add(W, [0, -.0075 * f.breit, .006]), .0145 * f.dick)];
  { const h = lerp(W, M[3], .28), e = lerp(W, M[3], .75); palm.push(prim(add(h, [.003, -.004, 0]), .0118 * f.dick, add(e, [.001, -.002, 0]), .0095 * f.dick)); } // Handballen
  const tk = .011, own = i => (x, y, z) => smin(fold(fing[i], .003, x, y, z), fold(palm, .007, x, y, z), i === 4 ? tk : .006), P0 = (x, y, z) => fold(palm, .007, x, y, z);
  const web = (x, y, z) => { let d = P0(x, y, z); for (let i = 0; i < 5; i++) d = smin(d, fold(fing[i], .003, x, y, z), i === 4 ? tk : .006); return d; };
  const web4 = (x, y, z) => { let d = P0(x, y, z); for (let i = 0; i < 4; i++) d = smin(d, fold(fing[i], .003, x, y, z), .006); return d; }; // ohne Daumen, sonst springen Strahlen auf ihn über
  const tone = (red, dark) => [base.r * (1 + red * .10) * dark, base.g * (1 - red * .16) * dark, base.b * (1 - red * .20) * dark];
  // Finger
  chains.forEach(([s, r], c) => {
    const st = stations(s, r, q), n = q > 1 ? 10 : q > .5 ? 7 : c < 4 ? 4 : 4, g = own(c), d0 = unit(sub(s[1], s[0])), thumb = c === 4;
    let pl; { let x = cross(unit(sub(s[1], s[0])), unit(sub(s[2], s[1]))); if (len(x) < .15 || thumb) x = thumb ? cross(unit(sub(s[2], s[1])), unit(sub(s[3], s[2]))) : [0, 1, 0]; pl = unit(len(x) < .05 ? [0, 1, 0] : x); if (thumb) { const e = art === 'offen' ? [-.35, -.93, 0] : art === 'spann' ? [-.6, -.8, 0] : art === 'flach' ? [1, -.25, 0] : [-s[2][0], 0, -s[2][2]]; pl = unit(cross(unit(sub(s[3], s[1])), e)); } } let last = -1, tipN = d0; const sides = []; for (let i = st.length - 1, s0 = pl; i >= 0; i--) { const d = st[i][1]; s0 = sides[i] = unit(add(s0, d, -dot(s0, d))); } // Rahmen von der Kuppe her mitführen, sonst verdrehen sich die Ringe
    st.forEach(([p, d, rr, joint, tilt], si) => {
      const side = sides[si], back = unit(cross(side, d)); const at = m.pos.length / 3, sink = si === 0 && q > .5 ? .003 : 0; tipN = d; const ft = si / (st.length - 1);
      for (let k = 0; k < n; k++) {
        const a = (k + .5) / n * TAU, rad = add(add([0, 0, 0], side, cos(a)), back, sin(a)), e = tilt ? unit(add(add([0, 0, 0], rad, cos(tilt)), d, sin(tilt))) : rad; let t = q > .5 ? march(g, p, e, rr * 1.7, rr) : rr * 1.05; const inner = sin(a) * look.innen[c]; // + = Beugeseite
        if (joint > 0 && q > 1) t -= inner > .3 ? .0009 : inner < -.3 ? .0004 * look.falten : 0; t -= sink; const v = add(p, e, t), N = q > .5 ? grad(g, v) : e;
        const j = joint > 0 ? 1 : 0, dorsal = max(0, -inner); m.v(v, N, look.leder ? [base.r * (j ? .8 : 1), base.g * (j ? .8 : 1), base.b * (j ? .8 : 1)] : tone((j ? .75 * dorsal : 0) + ft * .35 + .1, (j ? inner > .3 ? .72 : .93 : 1) * (1 + .05 * dorsal)));
      }
      if (last >= 0) m.band(last, at, n); last = at;
    });
    if (q > .5 || true) { const e = st[st.length - 1], t = q > .5 ? march(g, e[0], tipN, e[2] * 1.7, e[2]) : e[2] * .8, v = add(e[0], tipN, t); m.fan(last, m.v(v, tipN, look.leder ? [base.r, base.g, base.b] : tone(.45, 1)), n, true); }
    // Nagel
    if (q > .5 && nailC) {
      const a = s[s.length - 2], b = s[s.length - 1], d = unit(sub(b, a)), side = unit(add(pl, d, -dot(pl, d))), back = unit(cross(side, d)), up = back.map(v => v * -look.innen[c]), nx = q > 1 ? 4 : 2, nz = q > 1 ? 3 : 2, rr = r[r.length - 1], w = rr * (thumb ? .86 : .80), l0 = -.0045 * f.lang * (thumb ? 1.25 : 1), l1 = rr * .80 + look.kralle, base0 = m.pos.length / 3;
      for (let z = 0; z <= nz; z++) for (let x = 0; x <= nx; x++) { const u = x / nx * 2 - 1, t = z / nz, s0 = mix(l0, l1, t), ww = w * (t === 0 ? .78 : t === 1 ? (look.kralle ? .35 : .74) : 1), o = add(b, d, min(s0, rr * .4)), e = unit(add(add([0, 0, 0], up, 1), side, u * .95)), g0 = march(g, o, e, rr * 1.7, rr), p = add(add(o, up, dot(e, up) * g0 + (t === 0 ? .0002 : abs(u) > .9 ? .0004 : .0014) - (s0 > rr * .4 ? (s0 - rr * .4) * (look.kralle ? .45 : .55) : 0)), side, dot(e, side) * g0 * ww / w * .98); const p2 = s0 > rr * .4 ? add(p, d, s0 - rr * .4) : p; m.v(p2, unit(add(add(up, side, u * .7), d, t * .3)), t === 0 ? nailC.map(v => v * .72) : t === 1 && !look.kralle ? nailC.map(v => v * 1.22) : nailC); }
      for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) { const i = base0 + z * (nx + 1) + x; m.idx.push(i, i + 1, i + nx + 1, i + 1, i + nx + 2, i + nx + 1); }
    }
  });
  // Mittelhand: Strahlen vom Mittelblatt nach außen
  const n = q > 1 ? 32 : q > .5 ? 16 : 5, row = u => { const x = clamp((1 - u) * 1.5, 0, 3), i = min(2, x | 0), t = x - i; return lerp(M[i], M[i + 1], t); }, sheet = (t, u) => lerp(add(W, [0, u * .0105 * f.breit, 0]), row(u), t);
  const steps = q > 1 ? [[0, -1.05], [0, -.5], [0, 0], [.16, 0], [.34, 0], [.52, 0], [.70, 0], [.86, 0], [1, 0], [1, .5], [1, 1.1]] : q > .5 ? [[0, -.8], [0, 0], [.3, 0], [.6, 0], [.85, 0], [1, 0], [1, .8]] : [[0, 0], [1, 0]]; let last = -1, first = -1;
  for (const [t, tilt] of steps) {
    const at = m.pos.length / 3; for (let k = 0; k < n; k++) {
      const a = (k + .5) / n * TAU, u = cos(a) * .88, o = sheet(t, u), d = unit(sub(row(u), W)), y = unit(sub(row(.6), row(-.6))), x = unit(cross(y, d)), c = cos(a), rad = unit(add(add([0, 0, 0], x, sin(a)), y, c * abs(c) ** 1.5)), e = tilt ? unit(add(add([0, 0, 0], rad, cos(tilt)), d, sin(tilt))) : rad, dors = e[0] < .15;
      const s = q > .5 ? march(dors && tilt < .9 ? web4 : P0, o, e, .032, .009) - (t === 1 && tilt > .9 ? .0045 : 0) : .0115, v = add(o, e, s), N = q > .5 ? grad(web, v) : e, kn = exp(-((t - 1) ** 2) / .012) * max(0, -e[0]); m.v(v, N, look.leder ? [base.r, base.g, base.b] : tone(kn * .8 + .12, 1 - .10 * (1 - abs(cos(clamp((1 - u) * 1.5, 0, 3) * PI))) * max(0, -e[0]) * t));
    }
    if (last >= 0) m.band(last, at, n); else first = at; last = at;
  }
  { const N = [0, 0, -1], v = add(W, N, .0135 * f.dick); m.fan(first, m.v(v, N, tone(0, 1)), n, false); const c = row(0), e = unit(sub(c, W)); m.fan(last, m.v(add(c, e, .0092), e, look.leder ? [base.r, base.g, base.b] : tone(.2, .8)), n, true); }
  return finish(m);
};

// Knochenhand: jedes Glied einzeln, mit verdickten Enden
const bones = (sk, W, f, q, base) => {
  const m = mesher(), n = q > 1 ? 6 : 5, rod = (a, b, r0, r1) => { const d = unit(sub(b, a)), L = len(sub(b, a)), x = unit(cross(d, abs(d[1]) < .8 ? [0, 1, 0] : [1, 0, 0])), y = cross(d, x), pr = q > 1 ? [[-.04, .35], [.0, 1.05], [.16, .86], [.5, .55], [.84, .82], [.99, 1], [1.03, .35]] : [[0, .9], [.5, .55], [1, .9]]; let last = -1; for (const [t, w] of pr) { const at = m.pos.length / 3, c = add(a, d, L * t), r = mix(r0, r1, t) * w; for (let k = 0; k < n; k++) { const h = k / n * TAU, e = add(add([0, 0, 0], x, cos(h)), y, sin(h)), dk = t > .1 && t < .9 ? .92 : 1; m.v(add(c, e, r), unit(add(e, d, t <= 0 ? -1 : t >= 1 ? 1 : 0)), [base.r * dk, base.g * dk, base.b * dk]); } if (last >= 0) m.band(last, at, n); last = at; } };
  sk.S.forEach((s, i) => { rod(add(W, [-.002, (1.5 - i) * .0075, .012]), s[0], .0062, .0072); for (let j = 0; j < 3; j++) rod(s[j], j === 2 ? add(s[3], unit(sub(s[3], s[2])), .004) : s[j + 1], [.0068, .006, .005][j], [.0062, .0054, .0030][j]); }); for (let j = 0; j < 3; j++) rod(sk.T[j], sk.T[j + 1], [.0066, .0066, .0058][j], [.0066, .006, .0034][j]);
  for (const [x, y, z, r] of [[0, .008, .004, .0085], [0, -.007, .004, .0085], [-.001, .001, .012, .008], [0, .0005, -.006, .0085]]) { const c = add(W, [x, y, z]); rod(add(c, [0, 0, -r]), add(c, [0, 0, r]), r, r); }
  return finish(m);
};
// Metallplättchen auf Handrücken und Fingern
const plates = (sk, W, f, q, hex) => {
  const m = mesher(), pc = K.lin(hex), NEUTRAL = [pc.r, pc.g, pc.b], pl = (fn, nx, nz) => { const at = m.pos.length / 3, p = []; for (let z = 0; z <= nz; z++) for (let x = 0; x <= nx; x++) p.push(fn(x / nx * 2 - 1, z / nz)); p.forEach(([v, n]) => m.v(v, n, NEUTRAL)); for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) { const i = at + z * (nx + 1) + x; m.idx.push(i, i + 1, i + nx + 1, i + 1, i + nx + 2, i + nx + 1); } };
  const bow = (a, b, r0, r1, w, nx = 4, nz = 2) => { const d = unit(sub(b, a)); let s = [0, 1, 0]; s = unit(add(s, d, -dot(s, d))); const up0 = unit(cross(s, d)), up = dot(up0, [-1, 0, 0]) + dot(up0, a) * 20 > 0 ? up0 : up0.map(v => -v); pl((u, t) => { const h = u * w, e = add(add([0, 0, 0], up, cos(h)), s, sin(h)), r = mix(r0, r1, t) + (t === 0 ? .0016 : .0004) - (abs(u) > .9 ? .0012 : 0); return [add(lerp(a, b, t), e, r), unit(add(e, d, (t - .5) * .7))]; }, nx, nz); };
  sk.S.forEach((s, i) => { bow(lerp(s[0], s[1], .22), lerp(s[0], s[1], .80), sk.R[i][0] * 1.16, sk.R[i][1] * 1.16, 1.15); bow(lerp(s[1], s[2], .16), lerp(s[1], s[2], .88), sk.R[i][1] * 1.16, sk.R[i][2] * 1.17, 1.1, 4, 1); bow(add(s[0], unit(sub(s[0], W)), -.010), add(s[0], unit(sub(s[0], W)), .003), sk.R[i][0] * 1.34, sk.R[i][0] * 1.46, .95, 4, 1); });
  const c = add(lerp(sk.M[1], sk.M[2], .5), [-.0125, 0, 0]), w = add(W, [-.0165, 0, .002]), hw = .030 * f.breit; for (let k = 0; k < 3; k++) pl((u, t) => { const s = .20 + (k + t * 1.12) * .20, p = lerp(w, c, s), y = u * mix(.017, hw, s); return [add(p, [abs(u) ** 2.4 * .0085 - (t === 0 ? -.0006 : .0012), y, -abs(u) * .003]), unit([-1, u * .6, (t - .5) * .5])]; }, 6, 1);
  return finish(m);
};
const HEMD = K.tint(P.linen, .45);
// Hemdsaum: schließt den Spalt zwischen Stulpe und Handgelenk. C Mitte der Stulpe, u Richtung zum Ellbogen
const hem = (sk, W, f, q, C, u) => {
  const m = mesher(), lc = K.lin(HEMD), cl = [lc.r, lc.g, lc.b], n = q > 1 ? 22 : 12, d = unit(sub(lerp(sk.M[1], sk.M[2], .5), W)), t = clamp(dot(sub(add(C, u, -.007), W), d), -.004, .03), o = add(W, d, t), s = unit(add([0, 1, 0], d, -dot([0, 1, 0], d))), b = cross(s, d), S = unit(add([0, 1, 0], u, -u[1])), T = unit(cross(S, u.map(v => -v))); let last = -1;
  for (const [k, z] of [[1, .010], [1, 0], [.55, -.0015], [.12, .0005], [0, .006]]) { const at = m.pos.length / 3; for (let i = 0; i < n; i++) { const a = i / n * TAU, c = cos(a), e = sin(a), w = 1 + (k > .3 ? .05 * sin(a * 7 + 1) + .03 * sin(a * 4) : .02 * sin(a * 5)), out = add(add(C, S, c * .0318), T, e * .0318), inn = add(add(o, s, c * (.0225 + t * .10) * f.breit * w), b, e * (.0172 + t * .06) * w), v = add(lerp(inn, out, k), u, z); const N = unit(add(sub(out, C).map(x => x / .032), u, k > .9 ? 0 : -1.1)); m.v(v, k === 0 ? N : N, cl.map(x => x * (1 - .35 * k))); } if (last >= 0) m.band(last, at, n); last = at; }
  return finish(m);
};

// ---------- Hand ----------
let store = {}, zahl = 0; const GRIFFR = .0175; // die letzten Hände; fertige Figuren sind an anderer Stelle gespeichert
const frame = (g, side) => { // Achsen des Musterraums in Handkoordinaten
  const f = unit(g.arm || [0, 1, 0]), k = side === 'R' ? 1 : -1; let a, d, n;
  if (g.art === 'flach') { n = unit(g.achse || [0, 0, 1]); d = add(f, n, -dot(f, n)); if (len(d) < .1) d = [0, 1, 0]; d = unit(d).map(v => -v); a = cross(d, n).map(v => v * k); }
  else if (g.art === 'offen') { d = f.map(v => -v); a = add(g.achse, d, -dot(g.achse, d)); a = unit(a); n = cross(a, d).map(v => v * k); }
  else { a = unit(g.achse || [0, 0, 1]); const h = g.art === 'spann' && g.at ? sub(f.map(v => v * .052), g.at) : f; d = add(h, a, -dot(h, a)); if (g.art === 'spann') d = unit(d); if (len(d) < .15) { d = abs(a[1]) > .7 ? [0, 0, -1] : [0, 1, 0]; d = add(d, a, -dot(d, a)); } d = unit(d).map(v => -v); if (g.dreh) d = unit(add(d.map(v => v * cos(g.dreh)), cross(a, d), sin(g.dreh))); n = cross(a, d).map(v => v * k); }
  return { a, d, n, f, k };
};
F.hand = (hand, side, c) => {
  hand.userData.faust = 1; const lk = c.look || {}, w = c.griff && c.griff[side] || lk.griff && lk.griff[side] || 'faust', g = typeof w === 'string' ? { art: w } : { ...w }, q = !F.fine ? 0 : F.mq === 1 ? 2 : F.mq > .5 ? 1 : .4;
  if (!g.achse && g.art === 'offen') { g.arm = g.arm || [0, 1, 0]; g.achse = [side === 'R' ? .25 : -.25, 0, .97]; } if (!g.achse && q < .5) g.achse = [0, .45, .9];
  const { a, d, n, f, k } = frame(g, side), at = g.at || f.map(v => v * (g.art === 'spann' ? -.058 : g.art === 'floete' ? -.018 : 0)), bone = c.skin === P.bone || c.skin === P.boneDark, tot = c.skin === P.skinDead, hautF = bone || tot ? c.skin : lk.haut ?? c.skin, glove = c.handschuh, frau = lk.frau || 0, alt = clamp((lk.alter || 0) * 1.1 - .2, 0, 1);
  const r = g.r || GRIFFR, wr = add(f.map(v => v * .052), at, -1); let W = [dot(wr, n), dot(wr, a), dot(wr, d)];
  // Handgelenk in erreichbarer Lage halten; den Rest überbrückt der Stumpf am Unterarm
  if (g.art === 'faust' || g.art === 'stab' || g.art === 'dolch' || g.art === 'zeige' || !g.art) { const z = -clamp(-W[2], .044, .060); W = [clamp(W[0], -max(.030, r + .004), -.008), clamp(W[1], -.030, .030), z]; } else if (g.art === 'flach') W = [clamp(W[0], -r - .036, -r - .006), clamp(W[1], -.03, .03), -clamp(-W[2], .044, .060)]; else if (g.art === 'offen') W = [0, 0, clamp(W[2], -.06, -.044)]; else if (g.art === 'floete') W = [clamp(W[0], -.055, -.012), clamp(W[1], -.03, .03), -clamp(-W[2], .062, .078)]; else W = [clamp(W[0], -.024, -.004), clamp(W[1], -.03, .03), -clamp(-W[2], .108, .124)];
  const luecke = len(sub(W, [dot(wr, n), dot(wr, a), dot(wr, d)]));
  const sh = { dick: (1 - .13 * frau) * (tot ? .84 : 1 - .06 * alt) * (glove !== undefined ? 1.07 : 1), breit: 1 - .10 * frau, lang: tot ? 1.08 : 1 - .03 * frau, gelenk: tot ? 1.22 : 1.07 + .10 * alt - .04 * frau };
  const id = [g.art, r.toFixed(4), g.kugel ? 1 : 0, W.map(v => v.toFixed(4)), Object.values(sh).map(v => v.toFixed(2)), q, bone, tot, glove, c.platten, hautF, c.sleeves === c.skin, ...[at, f].flatMap(u => [n, a, d].map(v => dot(u, v).toFixed(3)))].join('|'); // Lage im Musterraum: davon hängen Spalt und Hemdsaum ab
  let geo = store[id]; if (!geo) {
    if (++zahl > 48) { store = {}; zahl = 1; }
    const sk = skeleton(g.art || 'faust', r, W, g, sh), base = K.lin(glove ?? hautF), nb = K.lin(hautF), nail = tot ? [.10, .085, .06] : [nb.r * .82 + .115, nb.g * .85 + .085, nb.b * .85 + .068].map(v => v * (1 - .2 * alt));
    geo = store[id] = q === 0 ? [lump(sk, W, base)] : bone && q > .5 ? [bones(sk, W, sh, q, base)] : [skin(sk, W, sh, q, base, { leder: glove !== undefined, nagel: glove !== undefined || bone ? null : nail, kralle: tot ? .008 : 0, falten: 1 + alt * 1.5, innen: [1, 1, 1, 1, 1] }, g.art || 'faust'), glove !== undefined && c.platten !== undefined && q > .5 ? plates(sk, W, sh, q, c.platten) : null];
    if (q > .5 && !bone && luecke < .02 && glove === undefined && c.sleeves !== c.skin) { const C = add(f.map(v => v * .036), at, -1), t = v => [dot(v, n), dot(v, a), dot(v, d)]; geo[2] = hem(sk, W, sh, q, t(C), t(f)); }
  }
  geo.forEach((o, i) => { if (!o) return; const m = F.add(hand, o, i === 2 ? [HEMD, 0] : i ? [c.platten, 1] : glove !== undefined ? [glove, -1] : [hautF, 3], at); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V3(...n).multiplyScalar(k), new V3(...a), new V3(...d))); if (k < 0) m.scale.x = -1; });
  // Handgelenk am Unterarm: bleibt stehen, wenn die Faust im Schlag kippt
  if (q > 0 && hand.parent) { const R = (bone ? .010 : .0165) * sh.dick, y1 = hand.position.y + .034, m = F.add(hand.parent, F.loft([[y1 - .011, R * .45], [y1 - .007, R * .8], [y1, R], [hand.position.y + .06, R * 1.12, R]], { seg: q > .5 ? 12 : 6 }), glove !== undefined ? [glove, -1] : [hautF, 3]); m.geometry.boundingSphere = new THREE.Sphere(new V3(), .1); m.userData.fest = 1; }
};
// Schatten und schwache Rechner: ein kantiger Klumpen um den Schaft
const lump = (sk, W, b) => { const m = mesher(), c = [b.r, b.g, b.b], ring = (o, x, y) => { const at = m.pos.length / 3; for (const [i, j] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) m.v(add(o, [x * i, y * j, 0]), unit([i, j, 0]), c); return at; }, mid = lerp(sk.M[1], sk.M[2], .5), tip = lerp(sk.S[1][3], sk.S[2][3], .5), r0 = ring(W, .013, .018), a = ring(lerp(lerp(W, mid, .6), lerp(W, tip, .6), .35), .021, .034), z = ring(lerp(mid, tip, .5), .019, .033); m.band(r0, a, 4); m.band(a, z, 4); m.fan(z, m.v(add(lerp(mid, tip, .5), [0, 0, .014]), [0, 0, 1], c), 4, true); return finish(m); };
}
