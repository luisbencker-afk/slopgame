// Formenbaukasten: Körper, Werkstoffe und Kleinteile für die Burgleute (life.js), Fallen und Gerät (geraet.js). Die Figuren des Spiels sind fertige Modelle, siehe figures-glb.js.
// G.F erbt alles aus G.K (kit.js). Eigen sind Formen, Körperbau, Zusammenfassen, Material und Haltung; kit.js bleibt für Welt und Dorf, wie es ist.
//  - Formen: F.loft (Querschnitte entlang y), F.lathe (Drehprofil [Radius, y], von unten außen herum nach oben), F.tube (Schlauch entlang Punkten), F.sheet (Tuch, beidseitig)
//  - Stoffe: F.add(eltern, form, Farbe | [Farbe, Art] | Leuchtmaterial, ...). Art: siehe KIND. Ohne Angabe entscheidet die Palettenfarbe
//  - Gelenke zusätzlich zu kit.js: foreL/R (Unterarm), shinL/R, footL/R. F.raw setzt Schultern und Hüften wie gewohnt, F.bend beugt danach Ellbogen und Knie;
//    die Hand behält dabei ihre Ausrichtung, Waffen müssen also nichts davon wissen
//  - F.low(bauen): dieselbe Figur mit wenigen Ecken, gleiche Gelenke in gleicher Reihenfolge (Schattenwurf, schwache Rechner)
{
// Vorbild der Nutzer: gegossene Sammlerfiguren in Altsilber, Messing und Kupfer, schwarze Vertiefungen, blanke Kanten, gedrungene Körper, reicher Zierrat
const K = G.K, P = { ...K.PAL, iron: 0x9da1a6, ironDark: 0x53565b, bronze: 0x7d6238, rust: 0x5e3b2a, bone: 0xb5ab90, leather: 0x573c29, leatherDark: 0x33251c }, V3 = THREE.Vector3, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs;
const F = G.F = Object.create(K); F.PAL = P;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;
let HI = true, MQ = 1; // HI false: sparsame Fassung; MMQ < 1: Mannschaft, gleiche Formen mit weniger Unterteilung
const KIND = F.KIND = { stoff: 0, metall: 1, kette: 2, haut: 3, leder: -1, fell: -2, holz: -3 };
const kindOf = new Map([[P.iron, 1], [P.ironDark, 1], [P.bronze, 1], [P.rust, 1], [P.leather, -1], [P.leatherDark, -1], [P.wood, -3], [P.woodDark, -3], [P.wicker, -3], [P.bark, -3], [P.skin, 3], [P.skinDead, 3], [P.bone, 3], [P.boneDark, 3]]);
const wob = (x, y, z) => sin(x * 1.7 + sin(y * 1.3 + 1.1) * 1.4) * .5 + sin(y * 2.1 + z * 1.6 + 2.3) * .3 + sin(z * 2.7 - x * 1.2) * .2; // weiches Rauschen für Falten und Beulen

// ---------- Formen ----------
const finish = (pos, idx, o = {}) => {
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  if (o.flat) g = g.toNonIndexed(); g.computeVertexNormals(); return g;
};
const rich = () => HI && MQ > .5; // Zierrat nur bei Hauptleuten und Einzelfiguren, in der Menge sieht ihn niemand
const segs = n => HI ? Math.max(6, Math.round(n * MQ / 2) * 2) : Math.max(4, Math.round(n * .3 / 2) * 2);
const cat = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const smooth = (l, n) => { if (n < 2 || l.length < 3) return l; const out = []; for (let i = 0; i < l.length - 1; i++) { const a = l[Math.max(0, i - 1)], b = l[i], c = l[i + 1], d = l[Math.min(l.length - 1, i + 2)]; for (let k = 0; k < n; k++) out.push(b.map((v, j) => cat(a[j], v, c[j], d[j], k / n))); } out.push(l[l.length - 1]); return out; };
// Ringe [y, rx, rz, cx, cz]; o: seg, sub (weiche Zwischenringe), pow (1 Raute, 2 Ellipse, 4 kastig), disp(Winkel, Anteil, y) → Faktor, dy(Winkel, Anteil) → Verschiebung, open, flat
F.loft = (rings, o = {}) => {
  const n = o.seg0 || segs(o.seg || 20), pos = [], idx = [], e = 2 / (o.pow || 2), strips = [[]];
  for (const r of rings) if (r === null) { const s = strips[strips.length - 1]; strips.push([s[s.length - 1]]); } else strips[strips.length - 1].push([r[0], r[1], r[2] ?? r[1], r[3] || 0, r[4] || 0]);
  const y0 = Math.min(...rings.filter(Boolean).map(r => r[0])), y1 = Math.max(...rings.filter(Boolean).map(r => r[0])), d = HI || o.keep ? o.disp : null;
  const ring = (r, v) => { const at = pos.length / 3; for (let i = 0; i < n; i++) { const a = i / n * TAU, c = cos(a), s = sin(a), q = d ? d(a, v, r[0]) : 1; pos.push(r[3] + Math.sign(c) * Math.pow(abs(c), e) * r[1] * q, r[0] + (o.dy ? o.dy(a, v) : 0), r[4] + Math.sign(s) * Math.pow(abs(s), e) * r[2] * q); } return at; };
  const v = r => (r[0] - y0) / (y1 - y0 || 1), cap = (r, top) => { const at = ring(r, v(r)), c = pos.length / 3; pos.push(r[3], r[0], r[4]); for (let i = 0; i < n; i++) { const j = (i + 1) % n; top ? idx.push(c, at + j, at + i) : idx.push(c, at + i, at + j); } };
  strips.forEach((s, k) => {
    s = smooth(s, HI ? Math.max(1, Math.round((o.sub || 1) * MQ)) : 1); let last = -1;
    for (const r of s) { const at = ring(r, v(r)); if (last >= 0) for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(last + i, at + i, last + j, last + j, at + i, at + j); } last = at; }
    if (!o.open) { if (k === 0 && s[0][1] > .004) cap(s[0], false); if (k === strips.length - 1 && s[s.length - 1][1] > .004) cap(s[s.length - 1], true); }
  });
  return finish(pos, idx, o);
};
// Drehprofil [r, y]; scharfe Knicke bleiben scharf
F.lathe = (l, o = {}) => {
  const r = []; l.forEach((p, i) => { r.push([p[1], p[0]]); if (i && i < l.length - 1 && !o.soft) { const a = Math.atan2(p[1] - l[i - 1][1], p[0] - l[i - 1][0]), b = Math.atan2(l[i + 1][1] - p[1], l[i + 1][0] - p[0]); let q = abs(a - b); if (q > PI) q = TAU - q; if (q > .7) r.push(null); } });
  return F.loft(r, { open: true, ...o });
};
// Schlauch entlang Punkten; r = Zahl | Liste je Punkt | Funktion(0..1); flach = Verhältnis zweite zu erste Achse; disp(Winkel, Anteil)
F.tube = (pts, r, o = {}) => {
  const rad = Array.isArray(r) ? r : null, l = smooth(pts.map((p, i) => [...p, rad ? rad[i] : 0]), HI ? Math.max(1, Math.round((o.sub || 3) * MQ)) : 1), n = o.seg0 || (HI ? Math.max(4, Math.round((o.seg || 8) * MQ)) : 4), pos = [], idx = [], T = new V3(), N = new V3(), B = new V3(), Q = new V3();
  const p = l.map(q => new V3(q[0], q[1], q[2])), m = p.length, flat = o.flach || 1, d = HI ? o.disp : null;
  T.subVectors(p[1], p[0]).normalize(); N.set(abs(T.x) < .8 ? 1 : 0, 0, abs(T.x) < .8 ? 0 : 1); if (o.up) N.set(...o.up);
  for (let i = 0; i < m; i++) {
    T.subVectors(p[Math.min(m - 1, i + 1)], p[Math.max(0, i - 1)]).normalize(); N.addScaledVector(T, -N.dot(T)).normalize(); B.crossVectors(N, T); const t = i / (m - 1), w = rad ? l[i][3] : typeof r === 'function' ? r(t) : r;
    for (let k = 0; k < n; k++) { const a = k / n * TAU, q = w * (d ? d(a, t) : 1); Q.copy(p[i]).addScaledVector(N, cos(a) * q).addScaledVector(B, sin(a) * q * flat); pos.push(Q.x, Q.y, Q.z); }
    if (i) for (let k = 0; k < n; k++) { const a = (i - 1) * n + k, b = (i - 1) * n + (k + 1) % n; idx.push(a, a + n, b, b, a + n, b + n); }
  }
  for (const [i, top] of [[0, 0], [m - 1, 1]]) { const c = pos.length / 3; pos.push(p[i].x, p[i].y, p[i].z); for (let k = 0; k < n; k++) { const a = i * n + k, b = i * n + (k + 1) % n; top ? idx.push(c, b, a) : idx.push(c, a, b); } }
  return finish(pos, idx, o);
};
// Tuch: fn(u, v) → [x, y, z], u und v 0..1; beide Seiten, am Rand geschlossen
F.sheet = (nx, ny, fn, dick = .006, o = {}) => {
  if (!HI || MQ < 1) { const k = HI ? MQ : .3; nx = Math.max(2, Math.round(nx * k)); ny = Math.max(2, Math.round(ny * k)); } const pos = [], idx = [], w = nx + 1;
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) pos.push(...fn(i / nx, j / ny)); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * w + i; idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  const f = finish(pos, idx), n = f.attributes.normal.array, c = pos.length / 3, back = pos.slice(); for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const k = (j * w + i) * 3, t = i && j && i < nx && j < ny ? dick : dick * .25; for (let q = 0; q < 3; q++) back[k + q] -= n[k + q] * t; }
  const all = pos.concat(back), id = idx.slice(); for (let i = 0; i < idx.length; i += 3) id.push(idx[i] + c, idx[i + 2] + c, idx[i + 1] + c); return finish(all, id, o);
};
// Farbe je Fläche (scharfe Grenzen): fn(x, y, z, ny) → Hexwert
F.paint = (g, fn) => { g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position.array, n = g.attributes.normal.array, c = new Float32Array(p.length), memo = {}; for (let i = 0; i < p.length; i += 9) { const h = fn((p[i] + p[i + 3] + p[i + 6]) / 3, (p[i + 1] + p[i + 4] + p[i + 7]) / 3, (p[i + 2] + p[i + 5] + p[i + 8]) / 3, n[i + 1]), k = memo[h] || (memo[h] = K.lin(h)); for (let q = 0; q < 3; q++) { c[i + q * 3] = k.r; c[i + q * 3 + 1] = k.g; c[i + q * 3 + 2] = k.b; } } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
// Farbe je Ecke (weiche Übergänge): fn(x, y, z) → Helligkeit
F.shade = (g, hex, fn) => { const p = g.attributes.position, c = new Float32Array(p.count * 3), k = K.lin(hex); for (let i = 0; i < p.count; i++) { const q = fn(p.getX(i), p.getY(i), p.getZ(i)); c[i * 3] = k.r * q; c[i * 3 + 1] = k.g * q; c[i * 3 + 2] = k.b * q; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };

// Grundformen für Kleinteile, gleiche Maße wie in kit.js
const sphere = (n, m, f) => { const g = new THREE.SphereGeometry(.5, n, m); g.deleteAttribute('uv'); if (f) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = f(x, y, z); p.setXYZ(i, x * q, y * q, z * q); } g.computeVertexNormals(); } return g; };
const bricks = q => { HI = q; const S = q ? 16 : 7, l = {
  box: q ? K.GEO.box : new THREE.BoxGeometry(1, 1, 1),
  cyl: q ? F.lathe([[0, -.5], [.47, -.5], [.5, -.46], [.5, .46], [.47, .5], [0, .5]], { seg0: S }) : new THREE.CylinderGeometry(.5, .5, 1, S),
  taper: q ? F.lathe([[0, -.5], [.47, -.5], [.5, -.46], [.345, .46], [.32, .5], [0, .5]], { seg0: S }) : new THREE.CylinderGeometry(.34, .5, 1, S),
  cone: q ? F.lathe([[0, -.5], [.48, -.5], [.5, -.47], [.26, 0], [.03, .47], [0, .5]], { seg0: 12 }) : new THREE.ConeGeometry(.5, 1, 6),
  ball: q ? sphere(18, 12) : sphere(7, 5), rock: q ? sphere(14, 10, (x, y, z) => 1 + .11 * wob(x * 7, y * 7, z * 7)) : sphere(6, 4),
  dome: new THREE.SphereGeometry(.5, q ? 20 : 7, q ? 8 : 3, 0, TAU, 0, PI / 2), ring: new THREE.TorusGeometry(.5, .06, q ? 8 : 3, q ? 24 : 8) }; HI = true; return l; };
const FINE = bricks(true), LEAN = bricks(false); F.GEO = { ...FINE };

// ---------- Farben und Stoffe ----------
const stuffs = {};
F.stuff = (hex, kind) => { const k = kind ?? kindOf.get(hex) ?? 0, id = hex + '|' + k; return stuffs[id] || (stuffs[id] = { color: K.lin(hex), userData: { kind: k } }); };
F.add = (parent, geo, c, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0]) => {
  const m = new THREE.Mesh(typeof geo === 'string' ? geo === 'ball' && Math.max(...s) < .035 ? LEAN.ball : F.GEO[geo] : geo); m.material = typeof c === 'number' ? F.stuff(c) : Array.isArray(c) ? F.stuff(c[0], c[1]) : c;
  m.position.set(...p); m.scale.set(...s); m.rotation.set(...r); parent.add(m); return m;
};
const A = F.add, node = K.node;

// ---------- Material ----------
// aSurf = [Art, Verdeckung, Kante]; die Verdeckung ist beim Zusammenfassen vorgerechnet und hält Achseln, Falten und Helmränder dunkel
const NOISE = `float n13(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float nz(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(n13(i), n13(i + vec3(1., 0., 0.)), f.x), mix(n13(i + vec3(0., 1., 0.)), n13(i + vec3(1., 1., 0.)), f.x), f.y), mix(mix(n13(i + vec3(0., 0., 1.)), n13(i + vec3(1., 0., 1.)), f.x), mix(n13(i + vec3(0., 1., 1.)), n13(i + vec3(1.)), f.x), f.y), f.z); }
  float korn(vec3 p, float k, float fein, float px) { // Höhe der Oberfläche je Art; px = Weg über einen Bildpunkt, Linien werden nie schmaler als das
    if (k > 2.5) return nz(p * 55.) * .0005 + nz(p * 260.) * .00024 * (1. - smoothstep(.0012, .0035, px));
    if (k > 1.5) { // Ringe liegen in der Ebene, der die Fläche am nächsten kommt, sonst ziehen sie sich zu Augen; zwei versetzte Lagen greifen ineinander. Zu kleine Ringe gehen in raues, dunkles Grau über
      float ring = 1. - smoothstep(.0016, .0034, px), rau = .0021 + nz(p * 85.) * .0005; if (ring < .01) return rau; vec3 n = abs(cross(dFdx(p), dFdy(p))); n /= max(max(n.x, n.y), max(n.z, 1e-12)); float s = max(n.x, n.z);
      vec2 q = (n.y > s ? p.xz : n.x > n.z ? p.zy : p.xy) * 46.; ring *= smoothstep(.0, .08, n.y > s ? 1. - s : min(1. - min(n.x, n.z), 1. - n.y + .02)); float br = max(.125, px * 60.);
      float r1 = 1. - smoothstep(br * .45, br, abs(length(fract(q) - .5) - .37)), r2 = 1. - smoothstep(br * .45, br, abs(length(fract(q + .5) - .5) - .37)); return mix(rau, .0018 + .0012 * max(r1, r2 * .8), ring); }
    if (k > .5) { float a = abs(nz(vec3(p.x * 14. + p.y * 78., p.y * 2. - p.x * 9., p.z * 22.)) - .5), b = abs(nz(vec3(p.z * 20. - p.y * 40. + p.x * 52., p.x * 6. + p.y * 9., p.z * 14. + 5.)) - .5), wo = smoothstep(.52, .8, nz(p * 13. + 3.)); float w = max(.03, px * 110.); return nz(p * 24.) * .0016 + .0012 - ((1. - smoothstep(.0, w, a)) + (1. - smoothstep(.0, w, b))) * wo * .0009 * fein * .03 / w; }
    if (k > -.5) { vec2 w = vec2(p.x + p.z, p.y) * 210.; return nz(p * vec3(60., 11., 60.)) * .0014 + nz(p * 34.) * .0012 + (sin(w.x) * sin(w.y) * .5 + nz(p * 190.)) * .0006 * fein; }
    if (k > -1.5) return (nz(p * 70.) + .5 * nz(p * 150.) * fein) * .0016;
    if (k > -2.5) return nz(p * vec3(75., 20., 75.)) * .011;
    return nz(p * vec3(80., 9., 80.)) * .0045; }\n`;
F.frag = f => NOISE + f.replace('#include <color_fragment>', `#include <color_fragment>
  float art = floor(vSurf.x + .5), offen = 1. - clamp(vSurf.y, 0., 1.), punkt = length(fwidth(vObj)), fein = 1. - smoothstep(.004, .016, punkt), mt = art > .5 && art < 2.5 ? 1. : 0., haut = art > 2.5 ? smoothstep(.86, .74, diffuseColor.g / max(diffuseColor.r, .001)) * smoothstep(.02, .06, diffuseColor.r) : 0., grob = nz(vObj * 10.);
  float hoch = korn(vObj, art, fein, punkt), nah = 1. - smoothstep(.008, .034, punkt);
  { float fleck = nz(vObj * vec3(17., 13., 17.) + 7.), str = art < -1.5 ? nz(vObj * (art < -2.5 ? vec3(70., 8., 70.) : vec3(80., 17., 80.))) : .5;
    diffuseColor.rgb *= (.80 + .34 * grob) * (1. + (str - .5) * .7 * nah);
    if (art > 1.5 && art < 2.5) diffuseColor.rgb *= mix(.5, mix(.14, 1., smoothstep(.0018, .0030, hoch)), nah);
    float kante = clamp(vSurf.z, 0., 1.), fuge = clamp(-vSurf.z * 1.4, 0., 1.), ritz = art > .5 && art < 1.5 ? smoothstep(.0011, .0005, hoch) * nah : 0.;
    float lum = dot(diffuseColor.rgb, vec3(.3, .55, .15)); if (mt < .5) diffuseColor.rgb = mix(vec3(lum), diffuseColor.rgb, .86 + .1 * haut) * .82;
    if (haut > .01) { float rot = nz(vObj * 44. + 3.) - .5; diffuseColor.rgb *= mix(vec3(1.), vec3(1. + rot * .16, 1. - rot * .20, 1. - rot * .24) * (.93 + .14 * nz(vObj * 150.)), haut); } // Haut: rötliche und fahle Flecken, feine Sprenkel
    if (mt > .5) { diffuseColor.rgb *= mix(1., .45, smoothstep(.42, .85, fleck)) * (.72 + .28 * nz(vObj * 41.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.13, .07, .04), smoothstep(.62, .9, nz(vObj * 23. + 11.)) * (1. - offen * .6) * .8); diffuseColor.rgb = mix(diffuseColor.rgb, sqrt(diffuseColor.rgb) * .95, kante * .75); } // Patina in Flecken, blank geriebene Kanten
    if (mt < .5 && art < 2.5) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.085, .062, .04), smoothstep(.55, .9, fleck) * .32); // Schmutz
    if (mt < .5) diffuseColor.rgb *= .9 + kante * .3 * (1. - haut);
    if (mt < .5) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.30, .27, .22) * (.45 + lum), kante * .32 * (1. - haut)); // abgegriffene Kanten schimmern silbrig
    diffuseColor.rgb *= (1. - fuge * .75) * (1. - ritz * .3);
    if (haut > .01) { float satt = dot(diffuseColor.rgb, vec3(.3, .55, .15)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(satt) * vec3(1.06, .99, .93), haut * (.16 + .26 * smoothstep(.55, .28, diffuseColor.g / max(diffuseColor.r, .001)))); } // kein Orange, keine roten Lippen
    diffuseColor.rgb *= mix(mt > .5 ? .035 : mix(.10, .34, haut), 1.1, smoothstep(.22 - .14 * haut, 1., offen)); }`)
  .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mt > .5 ? (art > 1.5 ? .58 - .14 * smoothstep(.0024, .003, hoch) : .30 + .30 * grob) + (1. - offen) * .35 : art < -.5 && art > -1.5 ? .50 + .24 * grob : art > 2.5 ? .56 + .1 * grob - haut * .16 * smoothstep(.028, .006, abs(vObj.x)) * smoothstep(.055, .072, vObj.z) * smoothstep(.035, .06, vObj.y) : art > -.5 ? .86 + .1 * grob : .8;')
  .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = mt > .5 ? .88 : 0.;')
  .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  if (nah > .02) { vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition), qa = cross(sy, normal), qb = cross(normal, sx); float det = dot(sx, qa); vec3 gr = sign(det) * (dFdx(hoch) * qa + dFdy(hoch) * qb) * (art > 1.5 && art < 2.5 ? .55 : 1.); normal = normalize(mix(normal, normalize(abs(det) * normal + gr * -1.), nah)); }`)
  .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n if (haut > .01) {\n #if NUM_DIR_LIGHTS > 0\n float nl = dot(normal, directionalLights[0].direction); reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * max(0., (nl + .45) / 1.45 - max(nl, 0.)) * .55 * offen * haut;\n #endif\n float l = dot(reflectedLight.directDiffuse, vec3(.33)) / max(dot(diffuseColor.rgb, vec3(.33)), .001); reflectedLight.directDiffuse *= mix(vec3(1.), mix(vec3(1.2, .94, .86), vec3(1.), smoothstep(.0, .42, l)), haut); reflectedLight.indirectDiffuse *= mix(vec3(1.), mix(vec3(1.14, .95, .87), vec3(1.), smoothstep(.0, .3, l)), haut); } // Licht schimmert am Schattenrand rötlich durch die Haut\n reflectedLight.indirectDiffuse *= mix(.35, .6, haut) + mix(.65, .4, haut) * offen; reflectedLight.indirectSpecular *= offen * offen; reflectedLight.directSpecular *= smoothstep(.1, .8, offen);');
const patch = s => { s.vertexShader = 'attribute vec3 aSurf; varying vec3 vSurf; varying vec3 vObj;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSurf = aSurf; vObj = position;'); s.fragmentShader = 'varying vec3 vSurf; varying vec3 vObj;\n' + F.frag(s.fragmentShader); };
F.shine = m => { m.onBeforeCompile = patch; m.customProgramCacheKey = () => 'figur-fein'; m.userData = { ...m.userData, figure: true }; return m; }; // nach clone() erneut aufrufen
F.bodyMat = F.shine(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .86, metalness: 0 }));

// ---------- Körperbau ----------
// Maße wie K.human (1 Einheit hoch, Blick +z, Hand bei −0.34). Zusätzliche Wünsche in o: body 'coat' | 'gambeson' | 'mail' | 'plate', hair, beard (Farbe oder null), wrap (Beinwickel), belly, face: false
// Körperbau nach echten Maßen: Glieder strecken sich beim Zusammenfassen (stretch), der Kopf ist etwa ein Siebtel der Größe
const LEG = 1.17, ARM = 1.1, HIP = .468 * LEG - .012, HEADS = .8;
const fold = (n, amp, sh = 0) => (a, v) => 1 + amp * (1 - v) * (sin(a * n + sh + sin(a * 2 + sh) * 1.2) * .7 + sin(a * (n * 2 + 1) + sh * 2) * .3);
F.fold = fold; F.wob = wob; F.rich = rich; F.segs = segs; F.LOOK = {};
F.human = (o = {}) => {
  const c = { skin: P.skin, coat: P.wool, coat2: null, trousers: P.cloth, boots: P.leatherDark, belt: P.leather, sleeves: null, bulk: 1, hunch: 0, skirt: true, body: 'coat', hair: P.leatherDark, beard: null, wrap: false, face: true, ...o }, b = c.bulk, sl = c.sleeves ?? c.coat, dead = c.skin === P.bone;
  const root = node(null, 'root'), hip = node(root, 'hip', [0, .48 * LEG - .012, 0]), torso = node(hip, 'torso'); torso.rotation.x = c.hunch; hip.userData.hoch = HIP;
  const kind = c.body === 'mail' ? 2 : c.body === 'plate' ? 1 : c.coat === c.skin ? 3 : kindOf.get(c.coat) === -1 ? -1 : 0, quilt = c.body === 'gambeson';
  const surf = quilt ? (a, v) => 1 + .05 * Math.pow(abs(sin(a * 9)), .6) - .025 * Math.pow(abs(cos(v * 15)), 14) : (a, v, y) => 1 + .028 * wob(cos(a) * 5, y * 26 + sin(a * 2) * 2, sin(a) * 5) * (1.25 - v) ;
  const two = g => c.coat2 === null ? g : F.paint(g, x => x > 0 ? c.coat2 : c.coat);
  A(torso, two(F.loft([[-.03, .128 * b, .097], [.045, .117 * b, .088], [.11, .127 * b, .095, 0, .003], [.19, .147 * b, .106, 0, .009], [.26, .157 * b, .101, 0, .005], [.32, .152 * b, .084], [.362, .108 * b, .068, 0, -.006], [.392, .06, .054, 0, -.008], [.405, .05, .048, 0, -.008]], { seg: quilt ? 72 : 36, sub: 4, pow: 2.35, disp: surf })), [c.coat, kind]);
  if (c.skirt) A(torso, two(F.loft([[-.2, .178 * b, .142], [-.13, .163 * b, .128], [-.05, .143 * b, .108], [.02, .124 * b, .092], [.05, .119 * b, .089]], { seg: 48, sub: 3, pow: 2.2, disp: quilt ? (a, v) => 1 + .045 * Math.pow(abs(sin(a * 9)), .6) + .02 * sin(a * 5) * (1 - v) : fold(8, .075), dy: a => HI ? .008 * sin(a * 5 + 1) + .005 * sin(a * 13) : 0 })), [c.coat, kind]);
  // Gürtel mit Schnalle und hängendem Ende
  A(torso, F.loft([[.03, .124 * b, .094], [.034, .128 * b, .099], [.058, .127 * b, .098], [.062, .122 * b, .093]], { seg: 32, pow: 2.3, open: true }), [c.belt, -1]);
  if (HI) { A(torso, F.tube([[-.02, .03, 0], [-.02, .062, 0], [.02, .062, 0], [.02, .03, 0], [-.02, .03, 0]], .0042, { seg: 6, sub: 1 }), P.bronze, [0, 0, .104]); A(torso, F.sheet(3, 8, (u, v) => [.03 + u * .02 + v * .012, .042 - v * .12, .104 + sin(v * 2.4) * .018 + v * .018], .005), [c.belt, -1]); }
  // Kopf und Hals
  const head = node(torso, 'head', [0, .395, 0]); head.scale.setScalar((c.headSize || 1.26) * HEADS); 
  head.userData.look = c.look = { ...F.LOOK, ...c.look }; F.gesicht(head, c); F.haar(head, c);
  // Arme: Schulter, Ärmel mit Falten am Ellbogen, Stulpe, Hand
  const slk = c.sleeves === c.skin ? 3 : c.body === 'mail' && c.sleeves === null ? 2 : kindOf.get(sl) === -1 ? -1 : 0, crease = slk === 3 || slk === 2 ? null : (a, t) => 1 + .07 * sin(t * 26 + a * 2) * (.4 + t * .6), bare = slk === 3 ? .82 : 1;
  for (const [side, sx] of [['R', -1], ['L', 1]]) {
    const arm = node(torso, 'arm' + side, [sx * .165 * b, .33, 0]);
    A(arm, F.tube([[-sx * .035, .018, 0], [-sx * .008, .012, 0], [sx * .004, -.03, 0], [0, -.09, .002], [0, -.15, 0], [0, -.176, 0]], [.03, .046 * b, .048 * b, .04 * b * bare, .036 * bare, .03 * bare], { seg: 16, sub: 3, disp: crease }), [sl, slk]);
    const fore = node(arm, 'fore' + side, [0, -.17, 0]);
    A(fore, F.tube([[0, .012, 0], [0, -.01, 0], [0, -.05, .002], [0, -.1, 0], [0, -.13, 0]], [.025 * bare, .036 * bare, .037 * bare, .03 * bare, .026 * bare], { seg: 16, sub: 3, disp: crease }), [sl, slk]);
    if (slk !== 3) A(fore, F.loft([[-.138, .031, .031], [-.134, .034, .034], [-.095, .037, .037], [-.09, .033, .033]], { seg: 16 }), [c.belt, -1]);
    const hand = node(fore, 'hand' + side, [0, -.17, 0]); // Faust mit Fingern
    F.hand(hand, side, c);
    // Beine: Oberschenkel, Wade mit Wickel, Stiefel mit Umschlag und Sohle
    const leg = node(hip, 'leg' + side, [sx * .07 * b, 0, 0]), tk = c.trousers === c.skin ? 3 : kindOf.get(c.trousers) === -1 ? -1 : 0, th = dead ? .55 : 1;
    A(leg, F.tube([[0, .04, 0], [0, 0, 0], [0, -.08, .004], [0, -.16, .003], [0, -.215, 0]], [.05 * b * th, .064 * b * th, .06 * b * th, .049 * th, .04 * th], { seg: 16, sub: 3, disp: tk === 3 ? null : (a, t) => 1 + .05 * sin(t * 21 + a * 2) }), [c.trousers, tk]);
    const shin = node(leg, 'shin' + side, [0, -.2, 0]); A(shin, F.tube([[0, .02, 0], [0, -.01, .002], [0, -.06, -.008], [0, -.12, -.005], [0, -.19, 0]], [.034 * th, .045 * th, .046 * th, .036 * th, .03 * th], { seg: 16, sub: 3, disp: c.wrap ? (a, t) => 1 + .1 * Math.pow(abs(sin(t * 15 + a * .5)), .5) : tk === 3 ? null : (a, t) => 1 + .05 * sin(t * 17 + a * 3) }), c.wrap ? [c.wrap === true ? P.linen : c.wrap, 0] : [c.trousers, tk]);
    const foot = node(shin, 'foot' + side, [0, -.2, 0]), bk = c.boots === c.skin || dead ? 3 : -1;
    if (bk === -1) { A(shin, F.loft([[-.2, .034, .036], [-.15, .036, .038], [-.11, .043, .045], [-.085, .047, .049], null, [-.08, .052, .054], [-.1, .055, .057], [-.104, .05, .052]], { seg: 18, open: true, disp: (a, v) => 1 + .05 * sin(v * 14 + a) }), [c.boots, -1]); if (HI) A(shin, F.loft([[-.158, .036, .038], [-.156, .04, .042], [-.144, .04, .042], [-.142, .036, .038]], { seg: 16, open: true }), P.leather); }
    const h = (z, w, t) => [z, w, t / 2, 0, .078 - t / 2]; // Querschnitt entlang des Fußes, Unterkante am Boden
    A(foot, F.loft([h(-.052, .012, .02), h(-.046, .028, .05), h(-.02, .034, .085), h(.02, .034, .082), h(.055, .038, .056), h(.09, .037, .042), h(.115, .024, .032), h(.124, .006, .012)], { seg: 16, sub: 2, pow: 2.6 }), [c.boots, bk], [0, 0, 0], [1, 1, 1], [PI / 2, 0, 0]);
    if (HI && bk === -1) A(foot, F.loft([[-.05, .02, .006], [-.03, .037, .007], [.05, .041, .007], [.09, .04, .007], [.122, .018, .006]], { seg: 14, sub: 2, pow: 3 }), P.black, [0, -.074, 0], [1, 1, 1], [PI / 2, 0, 0]);
  }
  return root;
};

// ---------- Zusammenfassen: je Gelenk ein Netz, dazu die vorgerechnete Verdeckung ----------
// Richtungen als flache Liste, dazu die vier Tastpunkte je Richtung in Zellen des Gitters: diese Schleife läuft je Figur einige Millionen Mal
const DIRS = (() => { const l = []; for (let i = 0; i < 26; i++) { const y = 1 - (i + .5) / 13, r = Math.sqrt(1 - y * y), a = i * 2.39996; l.push([cos(a) * r, y, sin(a) * r]); } return l; })(), RICHT = new Float64Array(DIRS.flat()), STEPS = [1.9, 3.2, 5, 8], TAST = new Float64Array(26 * 12);
for (let i = 0; i < 26; i++) for (let k = 0; k < 4; k++) for (let e = 0; e < 3; e++) TAST[i * 12 + k * 3 + e] = DIRS[i][e] * STEPS[k];
let GITTER = new Uint8Array(0); // wird wiederverwendet
const occlude = (root, meshes) => {
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), M = new THREE.Matrix4(), mi = [1e9, 1e9, 1e9], ma = [-1e9, -1e9, -1e9];
  const all = meshes.map(m => { const e = M.multiplyMatrices(inv, m.matrixWorld).elements, p = m.geometry.attributes.position.array, q = new Float32Array(p.length); for (let i = 0; i < p.length; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2]; for (let k = 0; k < 3; k++) { const v = q[i + k] = e[k] * x + e[4 + k] * y + e[8 + k] * z + e[12 + k]; if (v < mi[k]) mi[k] = v; if (v > ma[k]) ma[k] = v; } } return { m, q, r: new THREE.Matrix3().setFromMatrix4(M).elements }; });
  if (ma[0] < mi[0]) return; for (let k = 0; k < 3; k++) { mi[k] -= .03; ma[k] += .03; }
  const sx = ma[0] - mi[0], sy = ma[1] - mi[1], sz = ma[2] - mi[2], C = Math.max(.0115, Math.cbrt(sx * sy * sz / 7e5)), mx = sx / C, my = sy / C, mz = sz / C, X = Math.ceil(mx) + 1, Y = Math.ceil(my) + 1, Z = Math.ceil(mz) + 1, XY = X * Y, ground = -1 - mi[1] / C;
  if (GITTER.length < XY * Z) GITTER = new Uint8Array(XY * Z); else GITTER.fill(0, 0, XY * Z); const g = GITTER;
  for (const { m, q } of all) {
    for (let i = 0; i < q.length; i += 3) { q[i] = (q[i] - mi[0]) / C; q[i + 1] = (q[i + 1] - mi[1]) / C; q[i + 2] = (q[i + 2] - mi[2]) / C; } // ab hier in Zellen
    const I = m.geometry.index.array;
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ax = q[a], ay = q[a + 1], az = q[a + 2], bx = q[b], by = q[b + 1], bz = q[b + 2], cx = q[c], cy = q[c + 1], cz = q[c + 2], A = (ax | 0) + X * (ay | 0) + XY * (az | 0);
      if (A === (bx | 0) + X * (by | 0) + XY * (bz | 0) && A === (cx | 0) + X * (cy | 0) + XY * (cz | 0)) { g[A] = 1; continue; } // liegt ganz in einer Zelle
      const k = Math.min(24, 1 + Math.ceil(Math.max(abs(ax - bx) + abs(ay - by) + abs(az - bz), abs(ax - cx) + abs(ay - cy) + abs(az - cz))));
      for (let x = 0; x <= k; x++) for (let y = 0; y <= k - x; y++) { const f = x / k, h = y / k, e = 1 - f - h; g[(ax * e + bx * f + cx * h | 0) + X * (ay * e + by * f + cy * h | 0) + XY * (az * e + bz * f + cz * h | 0)] = 1; }
    }
  }
  for (const { m, q, r } of all) {
    const N = m.geometry.attributes.normal.array, S = m.geometry.attributes.aSurf.array, P3 = m.geometry.attributes.position.array;
    for (let i = 0; i < q.length; i += 3) {
      if (i > 5) { let j = 0; for (let b = 3; b <= 6; b += 3) if (P3[i] === P3[i - b] && P3[i + 1] === P3[i + 1 - b] && P3[i + 2] === P3[i + 2 - b] && N[i] === N[i - b] && N[i + 1] === N[i + 1 - b] && N[i + 2] === N[i + 2 - b]) { j = b; break; } if (j) { S[i + 1] = S[i + 1 - j]; continue; } }
      let nx = r[0] * N[i] + r[3] * N[i + 1] + r[6] * N[i + 2], ny = r[1] * N[i] + r[4] * N[i + 1] + r[7] * N[i + 2], nz = r[2] * N[i] + r[5] * N[i + 1] + r[8] * N[i + 2]; const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l;
      const x = q[i] + nx * .9, y = q[i + 1] + ny * .9, z = q[i + 2] + nz * .9; let o = 0, w = 0;
      for (let d = 0; d < 26; d++) {
        const f = RICHT[d * 3] * nx + RICHT[d * 3 + 1] * ny + RICHT[d * 3 + 2] * nz; if (f < .18) continue; w += f;
        for (let k = 0, t = d * 12; k < 4; k++, t += 3) { const y0 = y + TAST[t + 1]; if (y0 < ground) { o += f * .5; break; } const x0 = x + TAST[t], z0 = z + TAST[t + 2]; if (x0 < 0 || y0 < 0 || z0 < 0 || x0 >= mx || y0 >= my || z0 >= mz) break; if (g[(x0 | 0) + X * (y0 | 0) + XY * (z0 | 0)]) { o += f * (1 - k * .17); break; } }
      }
      S[i + 1] = clamp(o / (w || 1) * 1.35 - .05, 0, .97);
    }
  }
};
// Teile, die unterhalb von Ellbogen, Knie oder Knöchel an Arm und Bein hängen, wandern ans richtige Gelenk
const settle = r => { for (const s of ['L', 'R']) for (const [a, b, y, d] of [['arm', 'fore', -.175, .17], ['leg', 'shin', -.215, .2], ['shin', 'foot', -.215, .2]]) { const j = r[a + s], k = r[b + s]; if (!j || !k) continue; for (const m of [...j.children]) if (m.isMesh && !m.userData.fest && m.position.y < y) { m.position.y += d; k.add(m); } } };
// Wölbung je Ecke: ragt sie gegenüber ihren Nachbarn heraus, wird sie später blank
const edges = (P3, N3, I, S, a, n, b, c) => {
  if (!HI) return; const w = new Float32Array(n * 2);
  for (let i = b; i < b + c; i += 3) for (let e = 0; e < 3; e++) { // jede Dreiecksseite einmal, zählt für beide Enden
    const p = I[i + e] * 3, q = I[i + (e + 1) % 3] * 3, x = P3[p] - P3[q], y = P3[p + 1] - P3[q + 1], z = P3[p + 2] - P3[q + 2], l = Math.sqrt(x * x + y * y + z * z); if (l < 1e-6) continue;
    const k = (I[i + e] - a) * 2, j = (I[i + (e + 1) % 3] - a) * 2; w[k] += (x * N3[p] + y * N3[p + 1] + z * N3[p + 2]) / l; w[k + 1]++; w[j] -= (x * N3[q] + y * N3[q + 1] + z * N3[q + 2]) / l; w[j + 1]++;
  }
  for (let k = 0; k < n; k++) S[(a + k) * 3 + 2] = clamp((w[k * 2] / (w[k * 2 + 1] || 1) - .05) * 3, -1, 1);
};
const stretch = r => { if (!r.hip || !r.hip.userData.hoch || r.hip.userData.lang) return; r.hip.userData.lang = 1; for (const s of ['L', 'R']) for (const [a, b, k] of [['leg', 'shin', LEG], ['shin', 'foot', LEG], ['arm', 'fore', ARM], ['fore', 'hand', ARM]]) { const j = r[a + s], c = r[b + s]; if (c) c.position.y *= k; if (j) j.userData.zieh = k; } r.torso.userData.zieh = -LEG; };
F.bake = root => {
  settle(K.rig(root)); stretch(K.rig(root)); const rest = root.userData.rest, rig = rest && K.rig(root); if (rest) { rig.armL.rotation.set(...rest.armL); rig.armR.rotation.set(...rest.armR); }
  root.updateMatrixWorld(true); const joints = [], out = []; root.traverse(o => { if (!o.isMesh) joints.push(o); });
  for (const j of joints) {
    const zy = j.userData.zieh || 1; if (zy < 0) for (const o of j.children) if (o.isMesh && o.material.userData.glow && o.position.y < 0) o.position.y *= -zy;
    const parts = j.children.filter(o => o.isMesh && !o.material.userData.glow); if (!parts.length) continue; let nv = 0, ni = 0;
    for (const m of parts) { const g = m.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), sf = new Float32Array(nv * 3), idx = new Uint32Array(ni), M3 = new THREE.Matrix3(); let a = 0, b = 0;
    for (const m of parts) {
      m.updateMatrix(); M3.getNormalMatrix(m.matrix); const g = m.geometry, p = g.attributes.position.array, n = g.attributes.normal.array, k = g.attributes.color, c = m.material.color, kind = m.material.userData.kind ?? 0, N = p.length / 3, flip = m.matrix.determinant() < 0;
      const E = m.matrix.elements, R = M3.elements, ka = k && k.array;
      for (let q = 0, t = a * 3; q < N * 3; q += 3, t += 3) {
        const x = p[q], y = p[q + 1], z = p[q + 2], h = E[1] * x + E[5] * y + E[9] * z + E[13], u = n[q], v = n[q + 1], w = n[q + 2], X = R[0] * u + R[3] * v + R[6] * w, Y = R[1] * u + R[4] * v + R[7] * w, Z = R[2] * u + R[5] * v + R[8] * w, l = Math.sqrt(X * X + Y * Y + Z * Z) || 1;
        pos[t] = E[0] * x + E[4] * y + E[8] * z + E[12]; pos[t + 1] = zy > 0 ? h * zy : h < 0 ? h * -zy : h; pos[t + 2] = E[2] * x + E[6] * y + E[10] * z + E[14]; nor[t] = X / l; nor[t + 1] = Y / l; nor[t + 2] = Z / l;
        if (ka) { col[t] = ka[q]; col[t + 1] = ka[q + 1]; col[t + 2] = ka[q + 2]; } else { col[t] = c.r; col[t + 1] = c.g; col[t + 2] = c.b; } sf[t] = kind;
      }
      const cnt = g.index ? g.index.count : N; const ga = g.index && g.index.array, f1 = flip ? 2 : 1, f2 = 3 - f1; for (let i = 0; i < cnt; i += 3) { idx[b + i] = a + (ga ? ga[i] : i); idx[b + i + 1] = a + (ga ? ga[i + f1] : i + f1); idx[b + i + 2] = a + (ga ? ga[i + f2] : i + f2); }
      edges(pos, nor, idx, sf, a, N, b, cnt); a += N; b += cnt; j.remove(m);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aSurf', new THREE.BufferAttribute(sf, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    const mesh = new THREE.Mesh(g, F.bodyMat); mesh.castShadow = mesh.receiveShadow = true; j.add(mesh); out.push(mesh);
  }
  for (const j of joints) for (const m of j.children) if (m.isMesh && m.material.userData.glow && m.material.color === undefined) m.visible = false;
  root.updateMatrixWorld(true); if (HI) occlude(root, out); if (rest) { rig.armL.rotation.set(0, 0, 0); rig.armR.rotation.set(0, 0, 0); } return root;
};
// F.halb(f): baut für f höchstens die rohe Figur und bricht vor dem Zusammenfassen ab (false); der nächste Aufruf verwendet sie. So verteilt sich eine Figur auf zwei Bilder
const cache = {}, roh = {}, HALB = {}; let halb = false;
F.halb = f => { halb = true; try { f(); return true; } catch (e) { if (e !== HALB) throw e; return false; } finally { halb = false; } };
F.make = (id, build) => {
  let t = HI && MQ >= 1 && cache[id];
  if (!t) { const k = id + '|' + MQ; let o; if (HI) { o = roh[k]; if (!o) { o = build(); if (halb) { roh[k] = o; throw HALB; } } delete roh[k]; } else o = F.thin(build()); t = F.bake(o); { const h = K.rig(t).head; if (h && h.userData.look) { delete h.userData.look; if (F.haarFrei) F.haarFrei(h); } } /* Rechenstand des Kopfes freigeben, sonst hält ihn jede fertige Figur fest */ if (HI && MQ >= 1) cache[id] = t; else { t.userData = { rig: K.rig(t), id }; return t; } }
  const o = t.clone(true); o.userData = { rig: K.rig(o), id }; return o;
};
F.thin = o => { const x = []; o.traverse(m => { if (!m.isMesh || m.material.userData.glow) return; if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); if (m.geometry.boundingSphere.radius * Math.max(m.scale.x, m.scale.y, m.scale.z) < .05) x.push(m); }); for (const m of x) m.parent.remove(m); return o; }; // Kleinkram flimmert aus der Ferne nur
F.low = build => { HI = false; Object.assign(F.GEO, LEAN); try { return build(); } finally { HI = true; Object.assign(F.GEO, FINE); } };
F.mid = (build, q = .5) => { MQ = q; try { return build(); } finally { MQ = 1; } };
Object.defineProperty(F, 'fine', { get: () => HI });
Object.defineProperty(F, 'mq', { get: () => MQ });

// ---------- Haltung ----------
// Schlagverlauf: attack läuft 1 → 0. w = Ausholen (kurz), h = Treffer und Nachschwung
const ease = t => t * t * (3 - 2 * t);
F.curve = attack => { const p = 1 - clamp(attack, 0, 1), on = attack > 0 && attack < 1 ? 1 : 0, w = on * (p < .24 ? ease(p / .24) : p < .42 ? 1 - ease((p - .24) / .18) : 0), h = on * (p < .24 ? 0 : p < .42 ? ease((p - .24) / .18) : 1 - ease((p - .42) / .58)); return { p, w, h, on }; };
// Schultern, Hüften, Rumpf; Knie und Ellbogen folgen in F.bend
F.raw = (o, { walk = 0, t = 0, attack = 0, style = 'swing' } = {}) => {
  const u = o.userData, r = u.rig; if (!r || !r.legL) return null; const q = F.curve(attack), { w, h } = q, s = sin(t * 9) * .55 * walk, still = 1 - walk, rest = u.rest || {}, L = rest.armL || [-.15, 0, .08], R = rest.armR || [-.15, 0, -.08], br = sin(t * 1.9) * .02 * still;
  if (u.hunch === undefined) u.hunch = r.torso.rotation.x;
  const lunge = h * (style === 'ring' ? .25 : style === 'shoot' ? .1 : 1) * still; // Ausfallschritt mit links
  r.legL.rotation.set(s - (.2 + lunge * .42) * still, .12, .05); r.legR.rotation.set(-s + (.16 + lunge * .3 + w * .08) * still, -.2, -.05);
  r.kneeL = (.13 + lunge * .5) * still + Math.max(0, -cos(t * 9)) * .75 * walk + .06; r.kneeR = (.12 + lunge * .1) * still + Math.max(0, cos(t * 9)) * .75 * walk + .06;
  r.hip.position.set(0, (r.hip.userData.hoch || .468) + abs(cos(t * 9)) * .022 * walk - lunge * .035, lunge * .06); r.hip.rotation.set(0, s * .16, 0);
  r.torso.rotation.set(u.hunch + br * .5 + walk * .07, -s * .3, 0); r.head.rotation.y = still * sin(t * .7) * .12;
  r.armL.rotation.set(L[0] - s * .4 + br, L[1], L[2]); r.armR.rotation.set(R[0] + s * .4 + br, R[1], R[2]); r.handL.rotation.set(0, 0, 0); r.handR.rotation.set(0, 0, 0); r.reachL = .93; r.reachR = .92;
  if (style === 'swing') { r.armR.rotation.x += -1.55 * w - .5 * h; r.armR.rotation.z += -.35 * w + .45 * h; r.handR.rotation.x = -.25 * w + 1.55 * h; r.torso.rotation.y += -.5 * w + .5 * h; r.torso.rotation.x += -.12 * w + .24 * h; r.armL.rotation.x += .2 * w - .15 * h; r.reachR += .06 * h - .2 * w; }
  else if (style === 'thrust') { const low = Math.max(w, h); r.handR.rotation.x = 1.42 * low; r.armR.rotation.x += .55 * w - .62 * h; r.armL.rotation.x += .1 * w - .5 * h; r.torso.rotation.y += -.45 * w + .55 * h; r.torso.rotation.x += .06 * w + .26 * h; r.reachR += -.3 * w + .07 * h; r.reachL += .05 * h; }
  else if (style === 'shoot') { const p = q.p, on = q.on, nock = on * (p > .18 && p < .62 ? sin((p - .18) / .44 * PI) : 0), loose = on * (p < .62 ? 1 : 1 - ease((p - .62) / .38)); r.reachR = .56 + .3 * loose; r.armR.rotation.x += .75 * nock; r.armR.rotation.z -= .5 * nock + .12 * loose; r.torso.rotation.y += -.12 * nock; r.torso.rotation.x += on * (p < .16 ? -.07 * sin(p / .16 * PI) : 0); }
  else if (style === 'bolt') { const k = q.on * (q.p < .3 ? 1 - ease(q.p / .3) : 0); r.reachR = .8 - .12 * k; r.reachL = .82 - .1 * k; r.armR.rotation.x -= .16 * k; r.armL.rotation.x -= .16 * k; r.torso.rotation.x -= .12 * k; }
  else if (style === 'throw') { r.armR.rotation.x += -1.75 * w - .85 * h; r.armR.rotation.z -= .25 * w; r.torso.rotation.y += -.6 * w + .55 * h; r.torso.rotation.x += -.2 * w + .3 * h; r.reachR += -.28 * w + .07 * h; r.armL.rotation.x -= .5 * w; }
  else if (style === 'ring') { const z = h * sin(q.p * 26) * .5; r.armR.rotation.x += -.55 * w - .5 * h; r.handR.rotation.x = .3 * h + z * .7; r.handR.rotation.z = z * .5; r.torso.rotation.x += -.1 * w + .1 * h; r.armL.rotation.x -= .5 * h; }
  else if (style === 'flute') { r.reachR = .8 - .03 * h; r.reachL = .96; const k = sin(t * 2.6) * still; r.torso.rotation.y += k * .1; r.torso.rotation.x += -.05 * w - .12 * h + .03 * sin(t * 5.2) * still; r.head.rotation.y = 0; if (q.on) { r.torso.rotation.z = sin(q.p * 12) * .1 * (1 - q.p); r.armR.rotation.x -= .08 * sin(q.p * 24); r.armL.rotation.x += .08 * sin(q.p * 24); } else r.torso.rotation.z = 0; }
  else if (style === 'lift') { r.armR.rotation.x += .15 * w - .62 * h; r.torso.rotation.x += .08 * w - .13 * h; r.armL.rotation.x -= .5 * h; r.armL.rotation.z += .45 * h; r.reachR += .06 * h; }
  else if (style === 'set') { const k = Math.max(w * .8, h); r.torso.rotation.x += .85 * k; r.hip.position.y -= .13 * k; r.kneeL += .9 * k; r.kneeR += .75 * k; r.legL.rotation.x -= .25 * k; r.armL.rotation.x += .1 * k; r.armR.rotation.x += .5 * k - .2 * h; r.head.rotation.x = 0; }
  return r;
};
const D = new V3(), H = new V3(), AX = new V3(), Q0 = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), QH = new THREE.Quaternion();
F.bend = o => {
  const r = o.userData.rig; if (!r || !r.foreL) return;
  for (const [s, x] of [['L', 1], ['R', -1]]) {
    const a = r['arm' + s], f = r['fore' + s], h = r['hand' + s], k = clamp(r['reach' + s] ?? .93, .4, .999), th = Math.acos(k); Q0.copy(a.quaternion); QH.copy(h.quaternion);
    D.set(0, -1, 0).applyQuaternion(Q0); H.set(x * .55, -.75, -.6); H.addScaledVector(D, -H.dot(D)).normalize(); AX.crossVectors(D, H).normalize();
    a.quaternion.copy(Q1.setFromAxisAngle(AX, th)).multiply(Q0); Q2.setFromAxisAngle(AX, -th).multiply(Q0); f.quaternion.copy(a.quaternion).invert().multiply(Q2); h.quaternion.copy(Q2).invert().multiply(Q0).multiply(QH);
    const l = r['leg' + s], kn = r['knee' + s] ?? .08; l.rotation.x -= kn * .5; r['shin' + s].rotation.x = kn; r['foot' + s].rotation.x = -(l.rotation.x + kn) * .75;
  }
};
F.pose = (o, p) => { if (F.raw(o, p)) F.bend(o); };
// Liegend: schlaffe Glieder
F.limp = o => { const r = o.userData.rig; if (!r.legL) return; for (const k of ['handL', 'handR']) r[k].rotation.set(0, 0, 0); r.armL.rotation.set(-.25, 0, 1.25); r.armR.rotation.set(-.1, 0, -.95); r.legL.rotation.set(-.35, 0, .24); r.legR.rotation.set(.05, 0, -.14); r.head.rotation.set(0, .7, .15); r.torso.rotation.set(0, .1, .08); r.hip.position.set(0, .468, 0); if (r.foreL) { r.foreL.rotation.set(-.8, 0, .3); r.foreR.rotation.set(-.4, 0, -.4); r.shinL.rotation.set(.75, 0, 0); r.shinR.rotation.set(.1, 0, 0); r.footL.rotation.set(.5, 0, 0); r.footR.rotation.set(.5, 0, 0); } };

// ---------- Ausrüstung (Ursprung = Griff bzw. Aufhängung), für Gerät und Fallen (geraet.js, effects-neu.js) ----------
const Z = F.gear = {};
const rivets = (g, c, pts, s = .009) => { if (HI && MQ === 1) for (const p of pts) A(g, 'ball', c, p, [s, s, s]); };
const circle = (n, r, y, z = 1, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + i / n * TAU; return [cos(a) * r, y, sin(a) * r * z]; });
Z.rivets = rivets; Z.circle = circle;
Z.shaft = (g, a, b, r = .017, c = P.woodDark) => A(g, F.tube([[0, a, 0], [.002, mix(a, b, .33), .002], [-.002, mix(a, b, .66), 0], [0, b, 0]], [r * .92, r, r, r * .88], { seg: 9, sub: 3, disp: (q, t) => 1 + .05 * sin(t * 40 + q * 2) }), c);
Z.arrow = (g, a, b, tip = null, fletch = P.linen) => {
  const q = new THREE.Group(), d = new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(); A(q, F.tube([[0, 0, 0], [0, L, 0]], .0062, { seg: 6, sub: 1 }), P.straw); for (let i = 0; i < 3; i++) A(q, F.sheet(3, 4, (u, v) => [u * .024 * (1 - v * .6), .02 + v * .1, 0], .003), fletch, [0, 0, 0], [1, 1, 1], [0, i * TAU / 3, 0]);
  if (tip) A(q, 'cone', K.glow(tip), [0, L + .05, 0], [.07, .15, .07]); else A(q, F.loft([[L - .01, .008, .008], [L + .012, .021, .006], [L + .075, .001, .001]], { seg0: 6, pow: 1.2, flat: true }), P.iron); q.position.set(...a); q.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize()); q.updateMatrix(); for (const m of [...q.children]) { m.updateMatrix(); new THREE.Matrix4().multiplyMatrices(q.matrix, m.matrix).decompose(m.position, m.quaternion, m.scale); g.add(m); }
};
Z.bell = (g, p, s, color = K.tint(P.bronze, .15), clap = P.ironDark) => {
  const [x, y, z] = p; A(g, F.tube([[-.1 * s, -.12 * s, 0], [-.09 * s, .03 * s, 0], [0, .09 * s, 0], [.09 * s, .03 * s, 0], [.1 * s, -.12 * s, 0]], .032 * s, { seg: 7 }), P.ironDark, [x, y, z]);
  A(g, F.lathe([[.5, -1.02], [.6, -1.03], [.62, -.99], [.56, -.9], [.5, -.78], [.505, -.76], [.49, -.72], [.43, -.52], [.375, -.34], [.38, -.32], [.36, -.29], [.33, -.2], [.24, -.13], [0, -.1]].map(q => [q[0] * s, q[1] * s]), { seg: 28 }), [color, 1], [x, y, z]); A(g, F.lathe([[0, -.3], [.36, -.45], [.5, -1.02]].reverse().map(q => [q[0] * s * .97, q[1] * s]), { seg: 20 }), P.black, [x, y, z]); if (HI) for (const h of [.84, .42]) A(g, F.lathe([[.01, -.012], [.02, 0], [.01, .012]].map(q => [(h > .5 ? .53 : .4) * s + q[0] * s, -h * s + q[1] * s]), { seg: 24 }), P.rust, [x, y, z]);
  A(g, F.tube([[x, y - .3 * s, z], [x, y - 1.02 * s, z]], .025 * s, { seg: 6, sub: 1 }), P.ironDark); A(g, 'ball', clap, [x, y - 1.05 * s, z], [.2 * s, .22 * s, .2 * s]);
};
Z.skull = (g, p, s = 1, eyes, c = P.bone) => {
  const k = new THREE.SphereGeometry(.5, HI ? 22 : 8, HI ? 18 : 6), a = k.attributes.position; k.deleteAttribute('uv'); for (let i = 0; i < a.count; i++) { let x = a.getX(i), y = a.getY(i), z = a.getZ(i); const X = abs(x), f = Math.max(0, z) * 2; if (y < -.1) { x *= 1 + (y + .1) * .9; z += (-.1 - y) * .25; } if (HI) z += f * (-.17 * Math.exp(-((X - .18) ** 2) / .008 - ((y + .02) ** 2) / .008) - .1 * Math.exp(-(X * X) / .003 - ((y + .19) ** 2) / .006) + .05 * Math.exp(-((X - .2) ** 2) / .02 - ((y - .12) ** 2) / .003) + .05 * Math.exp(-((X - .28) ** 2) / .01 - ((y + .14) ** 2) / .004)); a.setXYZ(i, x, y, z); } k.computeVertexNormals();
  const [x, y, z] = p; A(g, F.shade(k, c, (u, v, w) => w > .15 ? 1 - .75 * Math.exp(-((abs(u) - .18) ** 2) / .008 - ((v + .02) ** 2) / .009) - .7 * Math.exp(-(u * u) / .002 - ((v + .19) ** 2) / .005) : .92), c, [x, y, z - .004 * s], [.112 * s, .136 * s, .142 * s]);
  A(g, F.loft([[-.018, .026, .03, 0, .02], [0, .036, .038, 0, .016], [.02, .034, .036, 0, .012]].map(q => q.map(e => e * s)), { seg: 14, pow: 2.4 }), P.boneDark, [x, y - .068 * s, z + .012 * s]); if (HI) for (let i = -3; i <= 3; i++) A(g, 'box', c, [x + i * .0085 * s, y - .05 * s, z + (.056 - i * i * .0016) * s], [.0068 * s, .016 * s, .006 * s]);
  for (const q of [-1, 1]) { A(g, F.tube([[x + q * .004 * s, y + .01 * s, z + .069 * s], [x + q * .024 * s, y + .021 * s, z + .064 * s], [x + q * .046 * s, y + .012 * s, z + .042 * s]], [.006 * s, .009 * s, .005 * s], { seg: 6 }), c); A(g, F.tube([[x + q * .016 * s, y - .026 * s, z + .06 * s], [x + q * .042 * s, y - .02 * s, z + .042 * s], [x + q * .054 * s, y - .012 * s, z + .006 * s]], [.005 * s, .009 * s, .004 * s], { seg: 6 }), c); }
  if (HI) A(g, 'cone', P.black, [x, y - .026 * s, z + .061 * s], [.022 * s, .032 * s, .016 * s]);
  for (const q of [-1, 1]) A(g, 'ball', eyes ? K.glow(eyes) : P.black, [x + q * .0225 * s, y - .004 * s, z + (eyes ? .053 : .043) * s], eyes ? [.02 * s, .017 * s, .014 * s] : [.043 * s, .04 * s, .034 * s]);
};

// ---------- Zierrat nach den Vorbildern ----------
const join = (T, g) => { g.updateMatrix(); for (const m of [...g.children]) { m.updateMatrix(); new THREE.Matrix4().multiplyMatrices(g.matrix, m.matrix).decompose(m.position, m.quaternion, m.scale); T.add(m); } };
const at = (T, p, r, s, build) => { const g = new THREE.Group(); g.position.set(...p); g.rotation.set(...r); g.scale.setScalar(s); build(g); join(T, g); };
Z.at = at;
// Bestiengesicht: Brauen, Schnauze, Fänge, Mähnenlocken
Z.beast = (T, p, r, s, c = P.rust, eye = P.bronze) => at(T, p, r, s, g => {
  A(g, 'ball', c, [0, 0, 0], [.2, .19, .1]); A(g, F.loft([[-.045, .05, .03], [-.02, .062, .045], [.015, .045, .04], [.05, .022, .02]], { seg: 16, sub: 3 }), c, [0, -.01, .045]); A(g, 'ball', c, [0, -.004, .092], [.05, .034, .03]);
  for (const q of [-1, 1]) { A(g, F.tube([[q * .008, .028, .075], [q * .035, .05, .07], [q * .075, .068, .035], [q * .098, .1, .01]], [.013, .02, .014, .003], { seg: 8, sub: 3 }), c); A(g, 'ball', eye, [q * .04, .026, .055], [.03, .024, .02]); A(g, F.tube([[q * .02, -.045, .07], [q * .06, -.05, .055], [q * .083, -.018, .03]], [.012, .014, .006], { seg: 7 }), c); A(g, F.tube([[q * .03, -.045, .075], [q * .032, -.085, .078]], [.009, .001], { seg: 6, sub: 1 }), P.bone); for (let i = 0; i < (rich() ? 5 : HI ? 3 : 1); i++) { const a = -.7 + i * .5, x = cos(a) * .095 * q, y = sin(a) * .095; A(g, F.tube([[x * .9, y * .9, .01], [x * 1.25, y * 1.2, .02], [x * 1.32, y * 1.45 + .02, .0], [x * 1.12, y * 1.4 + .03, -.004]], [.018, .017, .011, .004], { seg: 7, sub: 2 }), c); } }
});
Z.chain = (g, pts, r = .014, c = P.bronze) => { const l = smooth(pts, 8), d = []; let left = 0; for (let i = 1; i < l.length; i++) { const a = new V3(...l[i - 1]), b = new V3(...l[i]), L = a.distanceTo(b); while (left <= L) { d.push([a.clone().lerp(b, left / L), b.clone().sub(a).normalize()]); left += r * 1.55; } left -= L; } const T0 = HI ? new THREE.TorusGeometry(r, r * .3, 5, 9).scale(.72, 1, 1) : null; if (T0) T0.deleteAttribute('uv'); d.forEach(([p, t], i) => { if (!HI) { if (i % 3 === 0) A(g, 'box', c, [p.x, p.y, p.z], [r, r * 3, r]); return; } const m = A(g, T0, c, [p.x, p.y, p.z]); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), t).multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), i % 2 ? PI / 2 : 0)); }); };
Z.spine = (T, pts, c = P.iron, s = .1) => { for (const [x, y, z, dx, dy, dz] of pts) A(T, F.tube([[x, y, z], [x + dx * s * .5, y + dy * s * .6, z + dz * s * .5], [x + dx * s, y + dy * s, z + dz * s]], [s * .17, s * .12, .001], { seg: 7, sub: 2 }), c); };
}
