// Welt: Boden, Bach, Felsen, Licht, Himmel, Nebel und Zusammenbau. Bäume und Bauten kommen aus world-nature.js und world-buildings.js.
// G.M.world({ renderer }) → { group, sun, hemi, env, fog:{color,near,far}, sky, update(t,{crows,sway}), setGrid(false | true | 'stark'), gridAt([x,z,stärke]), setQuality(k) }
//  - Höhen, Bach, Felsen und Wege kommen aus js/terrain.js, Oberflächen aus js/surfaces.js
//  - env: Umgebungslicht für scene.environment (nur mit renderer) · sun.target und hemi liegen in group · fog.color und sky sind lineare THREE.Color
//  - crows: Anzahl oder true (= 14), sway: 0..1 oder true (= 1); beide werden weich eingeblendet
//  - Dunst und weiche Schatten stecken in THREE.ShaderChunk und gelten damit für alle Materialien der Szene
G.jeKarte(G => {
G.M = G.M || {};
const K = G.K, P = K.PAL, SURF = G.SURF, PI = Math.PI, W = G.CFG.W, H = G.CFG.H, KO = G.KOOP ? G.CENTER : null; // KO: Koop-Karte, sechseckige Burg in der Mitte (js/terrain-koop.js)
const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
const lin = h => new THREE.Color(h).convertSRGBToLinear();

// ========== STIMMUNG: alle Licht- und Nebelwerte an einer Stelle ==========
G.LOOK3D = { exposure: 1.08, ...G.LOOK3D };
const LOOK = {
  haze: 0x9c9d98, hazeSun: 0xe6bd86,    // Dunst quer zur Sonne und zur Sonne hin
  fogNear: 27, fogFar: 78,              // Entfernungsnebel, gerechnet ab Kamera
  skyLight: 0xa9bdd6, groundLight: 0x6d5a42, hemi: .28,
  sunColor: 0xffd3a0, sun: 2.55, sunFrom: [-13, 10, -5.5], // Richtung, aus der die Sonne scheint (links hinter dem Wald, tief)
  env: 1, shadowSoft: 2.6,              // Stärke des Himmels, Halbschatten in Schattenpunkten
  forestHaze: .5, hollowHaze: .2, streamHaze: .12, // Bodendunst: Waldrand, Hohlweg, Bach
  shafts: .17,                          // Lichtbahnen am Waldrand
  mistSheets: .2, smoke: .2,            // Deckkraft der ziehenden Nebelschwaden und der Rauchsäulen
  ghostLight: 1.4,                      // fahles Licht vor dem Kapellenfenster
  grid: .55, gridStrong: .9, gridNear: 1.4, gridFar: 4.6, // Raster: nur im Umkreis des Zeigers (Felder: voll bis Near, ab Far weg). In Ruhe zart, bei Auswahl und Ziehen kräftig
};
const BI = G.BILD || null; if (BI) Object.assign(LOOK, BI.look); // Schauplatz: js/orte-bild.js
const TOSUN = new THREE.Vector3(...LOOK.sunFrom).normalize();

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const fl = v => (+v).toFixed(4), v3 = c => `vec3(${fl(c.r)}, ${fl(c.g)}, ${fl(c.b)})`, SUNV = `vec3(${TOSUN.toArray().map(fl)})`;

// ---------- Dunst und Schatten für alle Materialien ----------
{
  const C = THREE.ShaderChunk;
  C.fog_pars_vertex = '#ifdef USE_FOG\n varying float fogDepth; varying vec3 vFogP;\n#endif';
  C.fog_vertex = '#ifdef USE_FOG\n fogDepth = -mvPosition.z; vFogP = mvPosition.xyz;\n#endif';
  C.fog_pars_fragment = `#ifdef USE_FOG
    uniform vec3 fogColor; varying float fogDepth; varying vec3 vFogP;
    #ifdef FOG_EXP2
      uniform float fogDensity;
    #else
      uniform float fogNear, fogFar;
    #endif
    float fgH(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.y * 7.31); }
    float fgN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(fgH(i), fgH(i + vec2(1, 0)), f.x), mix(fgH(i + vec2(0, 1)), fgH(i + vec2(1, 1)), f.x), f.y); }
  #endif`;
  C.fog_fragment = `#ifdef USE_FOG
    { vec3 fw = (vFogP - viewMatrix[3].xyz) * mat3(viewMatrix); vec3 fd = normalize(vFogP) * mat3(viewMatrix);
    #ifdef FOG_EXP2
      float ff = 1. - exp(-fogDensity * fogDensity * fogDepth * fogDepth);
    #else
      float ff = smoothstep(fogNear, fogFar, fogDepth);
    #endif
    ${KO ? `float rr = length(fw.xz - vec2(${fl(KO.x)}, ${fl(KO.z)})); float gm = smoothstep(${fl(KO.r - 2)}, ${fl(KO.r + 13)}, rr) * ${fl(LOOK.forestHaze)};` : `float gm = (smoothstep(1.5, -13., fw.x) + smoothstep(-2., -19., fw.z) * smoothstep(40., 14., fw.x)) * ${fl(LOOK.forestHaze)} + smoothstep(-6., -22., fw.z) * .22;
    vec2 hw = (fw.xz - vec2(11.5, 5.8)) / vec2(4.5, 1.6); gm += ${fl(LOOK.hollowHaze)} * exp(-dot(hw, hw)) * smoothstep(.75, -.05, fw.y);
    float bw = (fw.x - 5.) / 2.6; gm += ${fl(LOOK.streamHaze)} * exp(-bw * bw) * smoothstep(.5, -.3, fw.y);`}
    gm *= (.55 + .8 * fgN(fw.xz * .22)) * mix(1., .28, smoothstep(.8, 5.5, fw.y - ${KO ? '0.' : 'max(0., -15. - fw.z) * .25'}));
    float sv = pow(max(dot(fd, ${SUNV}) * .5 + .5, 0.), 3.); vec3 fc = mix(fogColor, fogColor * vec3(2.05, 1.42, .86), clamp(sv * 1.1, 0., .75));
    gl_FragColor.rgb = mix(gl_FragColor.rgb, fc, clamp(1. - (1. - ff) * (1. - clamp(gm, 0., .8)), 0., .96)); }
  #endif`;
  // Weicher Halbschatten: gedrehte Scheibe aus 11 Proben, breiter mit dem Abstand zum Schattenwerfer
  const a = C.shadowmap_pars_fragment, i = a.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'), j = a.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )', i);
  if (!G.VORBAU && i > 0 && j > i) C.shadowmap_pars_fragment = a.slice(0, i) + `#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
      vec2 ts = vec2( 1.0 ) / shadowMapSize; float ph = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832, bd = 0., bn = 0.; shadow = 0.;
      for (int q = 0; q < 6; q ++) { float fq = float(q), an = fq * 2.39996 + ph; float z = unpackRGBAToDepth(texture2D(shadowMap, shadowCoord.xy + vec2(cos(an), sin(an)) * sqrt((fq + .5) / 6.) * ts * 14.)); if (z < shadowCoord.z) { bd += shadowCoord.z - z; bn += 1.; } }
      if (bn < .5) shadow = 1.; else { // nichts dazwischen: voll im Licht, die feinen Proben entfallen
      float wd = ${fl(LOOK.shadowSoft)} * max(1., shadowRadius) * clamp(.55 + bd / bn * 60., .55, 5.);
      for (int q = 0; q < 11; q ++) { float fq = float(q), an = fq * 2.39996 + ph; shadow += texture2DCompare(shadowMap, shadowCoord.xy + vec2(cos(an), sin(an)) * sqrt((fq + .5) / 11.) * ts * wd, shadowCoord.z); }
      shadow /= 11.; }
    ` + a.slice(j);
}

const ground = G.land, KO_AREA = G.KOOP || 0;
// Karge Höhen der Zufallskarten: 0 bis KARG[0], also auf allen Hügeln, 1 ab KARG[1]. Weit draußen steigt der Wald sanft an und bleibt Wald
const KARG = [2.7, 3.5], karg = KO ? (x, z) => { const y = ground(x, z); return y <= KARG[0] ? 0 : smooth(...KARG, y) * smooth(-10, -7, G.prog(x, z)); } : () => 0;
const segDist = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
const curve = p => { const o = []; for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], d = p[i + 2] || c; for (let k = 0; k < 4; k++) { const t = k / 4, f = n => .5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t); o.push([f(0), f(1)]); } } o.push(p[p.length - 1]); return o; };
const lineDist = (L, x, z) => { let d = 9; for (let i = 1; i < L.length; i++) d = Math.min(d, segDist(x, z, L[i - 1], L[i])); return d; };
// Abstände zu Wegen im Koop: vorgerechnetes Raster, die Karte hat bis zu 24 Wege
const gridDist = lines => { const S = .25, A = -8, n = Math.round((W + 16) / S) + 1, d = new Float32Array(n * n).fill(9); // jedes Wegstück trägt sich nur in seiner Nähe ein
  for (const L of lines) for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], c0 = v => clamp(Math.floor((v - 3 - A) / S), 0, n - 1), c1 = v => clamp(Math.ceil((v + 3 - A) / S), 0, n - 1); for (let q = c0(Math.min(a[1], b[1])); q <= c1(Math.max(a[1], b[1])); q++) for (let p = c0(Math.min(a[0], b[0])); p <= c1(Math.max(a[0], b[0])); p++) { const k = q * n + p, v = segDist(A + p * S, A + q * S, a, b); if (v < d[k]) d[k] = v; } }
  return (x, z) => { const u = (x - A) / S, v = (z - A) / S, i = u | 0, j = v | 0; if (u < 0 || v < 0 || i >= n - 1 || j >= n - 1) return 9; const f = u - i, g = v - j, k = j * n + i; return (d[k] * (1 - f) + d[k + 1] * f) * (1 - g) + (d[k + n] * (1 - f) + d[k + n + 1] * f) * g; }; };
// Der gemalte Weg liegt genau auf der Weglinie (js/wegsuche.js), auf der auch Gegner und Pfeile laufen. Auf großen Karten reicht jeder zweite Punkt
const TRACKS = G.ROUTES.map((_, k) => { const p = G.weglinie(k).p; return KO && KO_AREA < 3 ? p : p.filter((_, i) => i % 2 === 0 || i === p.length - 1); }), pathDist = KO ? gridDist(TRACKS) : (x, z) => x < -13 || x > W + .4 ? 9 : Math.min(lineDist(TRACKS[0], x, z), lineDist(TRACKS[1], x, z) + .08);
// Dorfstraße hinter der Burg und Feldweg im Vordergrund
const LANES = [curve([[33.4, 15], [33.4, 10], [33.2, 4], [32.4, -2.6], [28, -4.6], [24.6, -4], [23.2, -5], [22.2, -6.1], [20, -6.2]]), curve([[-9, 17.4], [-3, 16.3], [3, 15.7], [G.streamX(15.6), 15.6], [9, 15.9], [15, 15.3], [21, 15.9], [27, 15.3], [33.4, 15], [42, 16]])];
const laneDist = KO ? () => 9 : (x, z) => Math.min(lineDist(LANES[0], x, z), lineDist(LANES[1], x, z));
const OX = G.GATE.x - 21.2, OZ = G.GATE.z - 4.5; // Burg ist um ihr Tor bei (21.2, 4.5) herum gezeichnet und wird hierhin verschoben
const WALL = [[22.2, -2.3], [25.4, -3.4], [29, -2.2], [29.3, 8.9], [25.8, 11], [22.2, 10.7]];
const inYard = KO ? (x, z) => G.prog(x, z) > 24.4 : (x, z) => { x -= OX; z -= OZ; let c = false; for (let i = 0, j = 5; i < 6; j = i++) { const a = WALL[i], b = WALL[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const nearCastle = KO ? (x, z) => G.prog(x, z) > 23.4 : (x, z) => x > W - .4 && x < 32.4 && z > -2.4 && z < 14;
const FIELDS = KO ? [] : [[36.6, 14.4, 5, 4, .12], [19.4, -9.2, 3.8, 4.6, -.25], [41, .5, 4, 5, .1], [31.8, -12.4, 4, 2.6, .3], [12.5, 20, 7, 3.4, .06]]; // x, z, Breite, Tiefe, Drehung
const fieldAt = (x, z) => FIELDS.some(f => { const c = Math.cos(f[4]), s = Math.sin(f[4]), dx = x - f[0], dz = z - f[1]; return Math.abs(dx * c - dz * s) < f[2] / 2 + .2 && Math.abs(dx * s + dz * c) < f[3] / 2 + .2; });
//        x, z, Drehung, Länge, Breite, Rauch
const HOUSES = [[21.6, -4.2, .25, 1.9, 1.35, 1], [24.8, -6.3, -.2, 2.2, 1.45, 0], [27.9, -6.9, .5, 1.8, 1.3, 1], [22.6, -8.2, 1.3, 1.7, 1.25, 0], [35, -2.4, 1.2, 2.1, 1.45, 0],
  [35, 2, 1.75, 2, 1.4, 1], [35, 6.4, 1.4, 1.9, 1.35, 0], [38, 4, .3, 2.2, 1.5, 0], [37.6, -4.8, -.4, 1.9, 1.35, 0], [35.2, 10.4, 1.5, 1.9, 1.35, 1], [26.4, 18.2, .15, 2, 1.4, 1]];
const CHURCH = [31.2, -8, .18];
const built = KO ? () => false : (x, z, m) => HOUSES.some(h => Math.hypot(x - h[0], z - h[1]) < m) || Math.hypot(x - CHURCH[0], z - CHURCH[1]) < m + 1;

// Waldigkeit im Koop: 1 im Wald (vor der Karte und auf unbenutzten Seiten), 0 im bespielten Gebiet
const wild = (x, z, w = 0) => Math.max(smooth(.6, -2.6, G.prog(x, z) + w), G.prog(x, z) < 23.2 ? smooth(1.4, -1.4, G.reach(x, z) + w) : 0), stream = KO ? G.waterDist : (x, z) => Math.abs(x - G.streamX(z));
// Ausschnitt mit feinem Netz: nur die bespielten Seiten
const BOX = KO && (() => { const b = [1e9, 1e9, -1e9, -1e9]; for (let x = 0; x <= W; x++) for (let z = 0; z <= H; z++) if (G.prog(x, z) > -2 && G.prog(x, z) < 26 && G.reach(x, z) > -2) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], z); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], z); } return b; })();

const tri = v => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; };
const PRISM = tri([-.5, 0, .5, .5, 0, .5, 0, 1, .5, .5, 0, -.5, -.5, 0, -.5, 0, 1, -.5, // Satteldach, First entlang z
  .5, 0, .5, .5, 0, -.5, 0, 1, -.5, .5, 0, .5, 0, 1, -.5, 0, 1, .5, -.5, 0, -.5, -.5, 0, .5, 0, 1, .5, -.5, 0, -.5, 0, 1, .5, 0, 1, -.5,
  -.5, 0, -.5, .5, 0, -.5, .5, 0, .5, -.5, 0, -.5, .5, 0, .5, -.5, 0, .5]);
const PYR = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(PI / 4);
// Zackiger Tannenkranz, unten offen
const skirt = n => { const v = [], p = i => { const a = i / n * PI * 2, r = i % 2 ? .36 : .5; return [Math.cos(a) * r, i % 2 ? .1 : 0, Math.sin(a) * r]; }; for (let i = 0; i < n; i++) v.push(0, 1, 0, ...p((i + 1) % n), ...p(i)); return tri(v); }, SKIRT = skirt(14), SKIRT_FAR = skirt(8);
// Alles unter root in ein einziges Netz mit echten Facetten zusammenfassen (leuchtende Teile bleiben eigene Netze)
const fuse = root => {
  root.updateMatrixWorld(true); const all = []; root.traverse(o => { if (o.isMesh) all.push(o); });
  for (const m of all) root.attach(m);
  for (const c of [...root.children]) if (!c.isMesh) root.remove(c);
  K.bake(root); const m = root.children.find(o => o.material === K.bodyMat); return m;
};
const geoOf = build => { const g = new THREE.Group(); build(g); return fuse(g).geometry; };


const TIME = SURF.uniforms.uT;

// Himmel nur für das Umgebungslicht: kühl von oben, warm um die Sonne, dunkler Boden
const skyLight = (renderer, hdr) => { // hdr: Foto eines Abendhimmels, auf die Sonnenrichtung der Szene gedreht und auf die gemalte Helligkeit geeicht
  const un = { h: { value: null }, uA: { value: 0 }, uK: { value: 1 } };
  if (hdr) { const { data, width: w, height: h } = hdr; let best = 0, bx = 0, sum = 0, n = 0; for (let y = 0; y < h; y++) { const c = Math.sin((y + .5) / h * PI); for (let x = 0; x < w; x++) { const o = (y * w + x) * 4, l = data[o] * .3 + data[o + 1] * .6 + data[o + 2] * .1; if (l > best) { best = l; bx = x; } if (y < h / 2) { sum += Math.min(l, 6) * c; n += c; } } }
    const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; un.h.value = t; un.uA.value = (bx + .5) / w - Math.atan2(TOSUN.z, TOSUN.x) / (2 * PI) ; un.uK.value = .5 / (sum / n); }
  const m = new THREE.ShaderMaterial({ uniforms: un, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 vD; uniform sampler2D h; uniform float uA, uK; void main() { vec3 d = normalize(vD); float s = max(dot(d, ${SUNV}), 0.);
      vec3 c = mix(${v3(lin(0xc9c3b4))} * .95, ${v3(lin(0x7f9cc4))} * .85, smoothstep(0., .7, d.y)); c = mix(c, ${v3(lin(0xffd9a6))} * 1.5, pow(s, 5.) * .55) + vec3(1., .8, .5) * pow(s, 60.) * 2.;
      c = mix(c, ${v3(lin(0x6a5b45))} * .5, smoothstep(.03, -.12, d.y)); ${hdr ? 'if (d.y > -.02) { vec3 p = min(texture2D(h, vec2(atan(d.z, d.x) / 6.28318 + uA, acos(clamp(d.y, -1., 1.)) / 3.14159)).rgb, vec3(6.)) * uK; c = mix(c, mix(p, c, .3), smoothstep(-.02, .06, d.y)); }' : ''} gl_FragColor = vec4(c * ${fl(LOOK.env)}${BI && BI.himmel ? ` * vec3(${BI.himmel.map(fl)})` : ''}, 1.);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n }` });
  const sc = new THREE.Scene(), s = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), m); sc.add(s); const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(sc, .02).texture; g.dispose(); m.dispose(); s.geometry.dispose(); return t;
};

// Verwitterter Felsbrocken: Kugel, von zufälligen Ebenen weich beschnitten, mit Schichtung und Narben. Ein geschlossenes, glattes Netz
const boulder = (rnd, detail, cuts = 11) => {
  const src = new THREE.IcosahedronGeometry(1, detail).attributes.position, ids = new Map(), pos = [], idx = [], pl = Array.from({ length: cuts }, () => { const u = rnd() * 2 - 1, a = rnd() * 6.283, r = Math.sqrt(1 - u * u); return [r * Math.cos(a), u, r * Math.sin(a), .55 + rnd() * .32]; }), o = rnd() * 50;
  for (let i = 0; i < src.count; i++) {
    const x = src.getX(i), y = src.getY(i), z = src.getZ(i), k = Math.round(x * 5e3) + ',' + Math.round(y * 5e3) + ',' + Math.round(z * 5e3); let n = ids.get(k);
    if (n === undefined) {
      ids.set(k, n = pos.length / 3); let r = 1; for (const p of pl) { const d = x * p[0] + y * p[1] + z * p[2]; if (d > .05) { const c = p[3] / d, h = Math.max(.07 - Math.abs(r - c), 0) / .07; r = Math.min(r, c) - h * h * .0175; } }
      const X = x * r + o, Y = y * r, Z = z * r + o; r *= 1 + (G.noise(X * 2.2 + Y * 1.3, Z * 2.2 - Y) - .5) * .16 + (G.noise(X * 6 + Y * 4, Z * 6 - Y * 3) - .5) * .06 + (G.noise(X * 1.5 + Z, Y * 9) - .5) * .05;
      pos.push(x * r, y * r, z * r);
    } idx.push(n);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
};

G.M.world = o => G.amStueck(G.M.weltSchritte(o)); // Schritte: js/math.js
G.M.weltSchritte = function* ({ renderer } = {}) {
  const rng = G.mulberry(4711), rr = (a, b) => a + rng() * (b - a);
  const group = new THREE.Group(); group.name = 'welt';
  const calm = !!(globalThis.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  yield; if (!G.VORBAU) TIME.value = 0; const SWAY = { value: 0 }, noise = G.noise, times = G.LOOK3D.times = {}; let tm = performance.now(); const lap = n => { const t = performance.now(); times[n] = Math.round(t - tm); tm = t; };

  // ---------- Boden: ein glattes Netz, im Feld alle 6 cm ein Punkt. Was wo liegt, steht in den Ecken, gemischt wird im Shader ----------
  const axis = (...s) => { const o = [s[0]]; for (let i = 1; i < s.length; i += 2) { const a = o[o.length - 1], n = Math.round((s[i + 1] - a) / s[i]); for (let k = 1; k <= n; k++) o.push(a + (s[i + 1] - a) * k / n); } return o; };
  const kx = (a, b) => axis(...[-40, 1.6, a - 4, .5, a, .125, b, .5, b + 4, 1.6, W + 40]); const xs = KO ? kx(BOX[0], BOX[2]) : axis(-42, 1.4, -8, .25, -1, .0625, 25, .25, 36, 1.4, 72), zs = KO ? kx(BOX[1], BOX[3]) : axis(-44, 1.4, -9, .25, -1.5, .0625, 14.5, .125, 18, .4, 22, 1.2, 38), nx = xs.length, nz = zs.length;
  const earth = (x, z) => noise(x * .85 + 7, z * 1.05) * .65 + noise(x * 2.3, z * 2.6 + 3) * .35; // > .6: kahle, erdige Stellen
  // RD(name, uv, dx, dy) im Boden-Shader: liest Farbe (cc, um 1) und Relief (pp) einer Schicht mit fertigen Ableitungen
  const layers = src => { let o = '', i = 0, k; while ((k = src.indexOf('RD(', i)) >= 0) { o += src.slice(i, k); let j = k + 3, d = 1; const a = ['']; for (; d; j++) { const c = src[j]; if (c === '(') d++; if (c === ')' && !--d) break; if (c === ',' && d === 1) a.push(''); else a[a.length - 1] += c; } const [n, uv, gx, gy] = a.map(t => t.trim()), t = q => `texture2DGradEXT(${q}_${n}, (${uv}) * i_${n}, (${gx}) * i_${n}, (${gy}) * i_${n})`; o += `cc = dec(${t('m')}.rgb) / a_${n}; pp = ${t('p')};`; i = j + 1; } return o + src.slice(i); };
  const GROUND = ['grass', 'dirt', 'mud', 'rock', 'litter', 'pebbles']; for (const n of GROUND) SURF.tex(n); lap('texturen');
  yield; {
    const N = nx * nz, pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), col = new Float32Array(N * 3), wgt = new Float32Array(N * 4), idx = new Uint32Array((nx - 1) * (nz - 1) * 6), c = new THREE.Color(), hs = new Float32Array(N), feld = yield* G.wegfeld(xs, zs), WB = G.WEGBREITE;
    const [low, mid, high, dry, red] = (BI && BI.farben || [0x3b4524, 0x4d512a, 0x5e5830, 0x706038, 0x6a4f2c]).map(lin);
    yield; for (let j = 0, k = 0; j < nz; j & 7 || (yield), j++) for (let i = 0; i < nx; i++, k++) {
      const x = xs[i], z = zs[j], y = ground(x, z), inner = KO ? x > BOX[0] - 2 && x < BOX[2] + 2 && z > BOX[1] - 2 && z < BOX[3] + 2 : x > -9 && x < 37 && z > -10 && z < 22, d = KO || x > -13 && x < W + .4 ? (feld[k * 4 + 2] < 1.5 ? Math.min(feld[k * 4 + 2], pathDist(x, z)) : pathDist(x, z)) : 9, n = noise(x * .55 + 20, z * .7), n2 = noise(x * 1.7, z * 1.7 + 50), wob = (noise(x * 2.4, z * 2.4) - .5) * .5, ea = earth(x, z);
      const st = stream(x, z), house = built(x, z, 1.5), castle = nearCastle(x, z), ld = inner ? laneDist(x, z) : 9;
      const yardWay = KO && inYard(x, z) ? (() => { const dx = x - KO.x, dz = z - KO.z, r = Math.hypot(dx, dz), a = Math.atan2(dz, dx) + PI / 6 + PI * 2, q = a % (PI / 3) - PI / 6, road = Math.abs(Math.sin(q)) * r; return Math.max(1 - smooth(4, 5.4, r + wob * 2), 1 - smooth(.7, 1.7, road + wob * 1.6), .25 + .5 * smooth(.35, .65, n2)); })() : 0; const way = Math.max(1 - smooth(WB - .22, WB + .16, d + wob * .4), (1 - smooth(.2, .8, ld + wob * .7)) * .95, smooth(.55, .78, ea) * (KO ? .42 : .62) * smooth(.8, 1.8, d), KO && inYard(x, z) ? yardWay : inYard(x, z) ? .95 : castle ? .35 : 0, house ? .55 : 0);
      const spur = d < 1.5 ? Math.abs(Math.abs(feld[k * 4 + 1]) - .33) : 9, track = (1 - smooth(.05, .16, spur)) * (x < W || KO ? 1 : 0), wet = Math.max(1 - smooth(.62, 1.12, st + wob * .5), track * smooth(.45, .7, noise(x * .9 + 3, z * .9)) * .5);
      const wood = KO ? wild(x, z, wob * 3) * (d < .5 ? .5 : 1) : Math.max(smooth(1.6, -1.6, x + wob * 3), smooth(-1.1, -3.6, z + wob * 2) * smooth(20.5, 17, x), smooth(-13, -16, z), smooth(24, 27, z)) * (d < .5 ? .5 : 1);
      // Verformung: Fahrrinnen, Klumpen auf Erde, Grasbulte
      const rut = ld, fine = inner ? (noise(x * 6, z * 6 + 30) - .5) * .035 + (noise(x * 13 + 5, z * 13) - .5) * (.012 + .022 * way) : 0; hs[k] = y + fine - (rut < .5 && x < W + 10 ? .035 * Math.exp(-(((rut - .21) / .07) ** 2)) - .01 : 0) - (d < 1.5 ? .02 * (1 - smooth(WB - .2, WB, d)) + .02 * Math.exp(-((spur / .09) ** 2)) - .03 * Math.exp(-(((d - WB - .14) / .12) ** 2)) * (.5 + n2) : 0); pos.set([x, hs[k], z], k * 3);
      c.copy(low).lerp(mid, smooth(-.3, .25, y + (n - .5) * .7)).lerp(high, smooth(.35, 1.4, y + (n - .5) * 1.1) * .9).lerp(dry, smooth(1.3, 2.3, y + (n2 - .5) * 1.2) * .7).lerp(red, smooth(.62, .85, n2) * .25); col.set([c.r, c.g, c.b], k * 3);
      wgt.set([way, wet, fieldAt(x, z) ? 1 : 0, wood], k * 4);
    }
    yield; for (let j = 0, k = 0; j < nz; j & 7 || (yield), j++) for (let i = 0; i < nx; i++, k++) { const a = i ? k - 1 : k, b = i < nx - 1 ? k + 1 : k, d = j ? k - nx : k, e = j < nz - 1 ? k + nx : k, gx = (hs[a] - hs[b]) / (pos[b * 3] - pos[a * 3]), gz = (hs[d] - hs[e]) / (pos[e * 3 + 2] - pos[d * 3 + 2]), l = 1 / Math.hypot(gx, 1, gz); nor[k * 3] = gx * l; nor[k * 3 + 1] = l; nor[k * 3 + 2] = gz * l; }
    yield; for (let j = 0, q = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++, q += 6) { const a = j * nx + i, b = a + 1, d = a + nx, e = d + 1, u = (i + j) % 2; idx[q] = a; idx[q + 1] = d; idx[q + 2] = u ? b : e; idx[q + 3] = u ? b : a; idx[q + 4] = u ? d : e; idx[q + 5] = u ? e : b; }
    yield; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aW', new THREE.BufferAttribute(wgt, 4)); g.setAttribute('aS', new THREE.BufferAttribute(feld, 4)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    yield; const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    m.onBeforeCompile = s => {
      for (const n of GROUND) { const T = SURF.tex(n); s.uniforms['m_' + n] = T.uMap; s.uniforms['p_' + n] = T.uPack; s.uniforms['a_' + n] = T.uMean; s.uniforms['i_' + n] = T.uInv; } s.uniforms.uT = TIME;
      s.vertexShader = 'attribute vec4 aW, aS; varying vec4 vG, vS; varying vec3 vP, vN;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vG = aW; vS = aS; vP = position; vN = normal;');
      // Jede Schicht wird nur gelesen, wo sie sichtbar ist; dafür stehen die Ableitungen einmal vorn (Verzweigungen dürfen keine eigenen haben)
      s.fragmentShader = layers(`varying vec4 vG, vS; varying vec3 vP, vN; uniform float uT; uniform sampler2D ${GROUND.map(n => 'm_' + n + ', p_' + n).join(', ')}; uniform vec3 ${GROUND.map(n => 'a_' + n).join(', ')}; uniform float ${GROUND.map(n => 'i_' + n).join(', ')};\n` + SURF.GLSL + `
        vec3 dec(vec3 c) { return pow(c, vec3(2.2)); }
      ` + s.fragmentShader.replace('#include <map_fragment>', '').replace('#include <color_fragment>', `
        vec2 q = vP.xz, dx = dFdx(q), dy = dFdy(q); vec3 dPx = dFdx(vP), dPy = dFdy(vP); vec2 sy = vec2(dFdx(vS.y), dFdy(vS.y)); vec3 gn = normalize(vN), cc, dc; vec4 pp, dp; float big = sF(q * .33), med = sN(q * 1.3 + 9.), fine = sN(q * 5.7), slope = 1. - gn.y;
        float inF = ${KO ? `1. - smoothstep(${fl(KO.r - 1)}, ${fl(KO.r + 1)}, length(q - vec2(${fl(KO.x)}, ${fl(KO.z)})))` : `smoothstep(-.6, .6, q.x) * smoothstep(${fl(W)}, ${fl(W - 1.5)}, q.x) * smoothstep(-.8, .4, q.y) * smoothstep(${fl(H + .8)}, ${fl(H - .4)}, q.y)`};
        vec3 col = vColor * (.72 + .56 * big) * (.88 + .24 * med); vec2 nr = vec2(0.); float rg = .9, ht = .5;
        float e0 = max(vG.x + smoothstep(.16, .36, slope + (med - .5) * .1) * .8, vG.z);
        // Gras: je nach großem Rauschen einer von zwei verdrehten Ausschnitten, nur im Übergang beide
        if (e0 < .97) { float k = smoothstep(.42, .58, sN(q * .7 + 3.)); const mat2 Q = mat2(.8, .6, -.6, .8); vec3 gc = vec3(0.); vec4 g4 = vec4(0.);
          if (k < .99) { RD(grass, q, dx, dy) gc += cc * (1. - k); g4 += pp * (1. - k); } if (k > .01) { RD(grass, Q * q * .77 + 1.7, Q * dx * .77, Q * dy * .77) gc += cc * k; g4 += pp * k; }
          gc = mix(vec3(dot(gc, vec3(.35, .5, .15))), gc, .45); col *= mix(vec3(1.), gc, mix(1., .8, inF)) * mix(vec3(1.), vec3(.8, .9, .62), inF); nr = (g4.rg * 2. - 1.) * mix(1., .8, inF); rg = g4.b; ht = g4.a; }
        // Laubstreu unter den Bäumen und in Flecken
        float wl = max(vG.w, smoothstep(.62, .8, sF(q * .8 + 30.)) * .55 * (1. - inF * .6));
        if (wl > .02) { RD(litter, q, dx, dy) wl = smoothstep(.35, .6, wl + (pp.a - ht) * .5 * smoothstep(0., .2, wl) + (fine - .5) * .15); col = mix(col, mix(${v3(lin(0x4a3a22))}, ${v3(lin(0x5f4522))}, med) * mix(vec3(dot(cc, vec3(.33))), cc, .75) * mix(1., .75, vG.w), wl); nr = mix(nr, pp.rg * 2. - 1., wl); rg = mix(rg, pp.b, wl); ht = mix(ht, pp.a, wl); }
        // Erde: Wege, kahle Stellen, Hof. Krumen und Halme greifen nach ihrer Höhe ineinander
        if (e0 > .02) { float kd = smoothstep(.44, .56, sN(q * .9 + 17.)); const mat2 Q = mat2(.6, .8, -.8, .6); dc = vec3(0.); dp = vec4(0.);
          if (kd < .99) { RD(dirt, q, dx, dy) dc += cc * (1. - kd); dp += pp * (1. - kd); } if (kd > .01) { RD(dirt, Q * q * .8, Q * dx * .8, Q * dy * .8) dc += cc * kd; dp += pp * kd; }
          float we = max(smoothstep(.4, .56, e0 + ((dp.a - ht) * .5 + (fine - .5) * .22) * smoothstep(0., .25, e0)), vG.z); vec3 ec = mix(${v3(lin(0x5c4a33))}, ${v3(lin(0x7d694a))}, clamp(big * .9 + vG.x * .25, 0., 1.));
          ec = mix(ec, ${v3(lin(0x4d3b29))}, vG.z) * mix(vec3(dot(dc, vec3(.33))), dc, .6) * (.8 + .4 * med); col = mix(col, ec, we); nr = mix(nr, dp.rg * 2. - 1., we); rg = mix(rg, dp.b, we); ht = mix(ht, dp.a, we); }
        // Schlamm an Ufern und in Fahrspuren (glänzt), Kies im Bachbett
        if (vG.y > .02) { RD(mud, q, dx, dy) float wm = smoothstep(.36, .56, vG.y + ((.5 - ht) * .4 + (.5 - pp.a) * .2) * smoothstep(0., .25, vG.y)); col = mix(col, ${v3(lin(0x4b3d2a))} * mix(vec3(dot(cc, vec3(.33))), cc, .6), wm); nr = mix(nr, pp.rg * 2. - 1., wm); rg = mix(rg, pp.b * .6, wm); ht = mix(ht, pp.a, wm);
          float wp = smoothstep(.55, .95, vG.y); if (wp > .01) { RD(pebbles, q, dx, dy) wp = smoothstep(.35, .6, wp + (pp.a - ht) * .5); col = mix(col, ${v3(lin(0x5f584b))} * cc, wp); nr = mix(nr, pp.rg * 2. - 1., wp); rg = mix(rg, pp.b * .7, wp); } }
        // Hohe Berge: karger, oben Geröll
        float karg = ${KO ? `smoothstep(${fl(KARG[0])}, ${fl(KARG[1])}, vP.y + (big - 1.) * .4) * smoothstep(${fl(KO.r + 10)}, ${fl(KO.r + 7)}, length(q - vec2(${fl(KO.x)}, ${fl(KO.z)})))` : '0.'};
        ${KO ? `if (karg > .01) { RD(pebbles, q, dx, dy) float kg = smoothstep(.3, .62, karg * .75 + ((pp.a - ht) * .4 + (med - .5) * .35) * smoothstep(0., .3, karg)) * (1. - vG.x); col = mix(col * mix(1., .82, karg), ${v3(lin(0x6b6559))} * mix(vec3(dot(cc, vec3(.33))), cc, .5) * (.7 + .5 * big), kg * .85); nr = mix(nr, pp.rg * 2. - 1., kg); rg = mix(rg, pp.b, kg); ht = mix(ht, pp.a, kg); }` : ''}
        // Fels nur an steilen Stellen, dort von der Seite aufgebracht; auf hohen Bergen schon an flacheren
        float wr = smoothstep(.34, .52, slope + karg * .14 + (med - .5) * .16); vec3 sT = vec3(nr.x, 0., nr.y);
        if (wr > .01) { bool sx = abs(gn.x) > abs(gn.z); vec2 u = sx ? vP.zy : vP.xy; vec3 px = dPx, py = dPy; RD(rock, u, sx ? px.zy : px.xy, sx ? py.zy : py.xy) col = mix(col, ${v3(lin(0x615a4e))} * mix(vec3(dot(cc, vec3(.33))), cc, .5) * (.75 + .5 * big), wr); vec2 n = pp.rg * 2. - 1.; sT = mix(sT, sx ? vec3(0., n.y, n.x) : vec3(n.x, n.y, 0.), wr); rg = mix(rg, pp.b, wr); }
        // Wege: wF Fahrbahn, wS Karrenspur, wR Saum daneben (alle 0..1), wL Struktur der Erde. s und q des Wegs stehen in vS (js/wegrand.js), nur der Rand franst aus
        float wF = 0., wS = 0., wR = 0., wL = 0.; if (vS.z < 1.5) { float e = vS.z + (med - .5) * .14 + (sN(q * 3.3 + 4.) - .5) * .2 + (ht - .5) * .22 + (sN(vec2(vS.x * 1.3, sign(vS.y) * 9.)) - .5) * .12; wF = smoothstep(${fl(G.WEGBREITE + .03)}, ${fl(G.WEGBREITE - .1)}, e); wR = smoothstep(${fl(G.WEGBREITE - .1)}, ${fl(G.WEGBREITE + .04)}, e) * smoothstep(${fl(G.WEGBREITE + .42)}, ${fl(G.WEGBREITE + .1)}, e);
          wS = smoothstep(.15, .05, abs(abs(vS.y) - .33) + (fine - .5) * .06) * (.45 + .55 * sN(vec2(vS.x * .8, vS.y * 2.))) * vS.w * wF; wL = (.62 + .55 * ht) * (.84 + .32 * med) * (.9 + .2 * fine); wF *= 1. - .7 * smoothstep(.55, .95, vG.y);
          if (wF > .01) { RD(pebbles, q * .9, dx * .9, dy * .9) float ks = smoothstep(.35, .7, sN(q * 1.9 + 50.) + (pp.a - .5) * .7) * (1. - .6 * wS); wL *= mix(1., dot(cc, vec3(.33)), .3 + .5 * ks); nr = mix(nr, nr * .6 + (pp.rg * 2. - 1.) * (.5 + .7 * ks), wF); sT = vec3(nr.x, 0., nr.y); } } // Kies liegt stellenweise offen
        ${BI && BI.boden || ''}
        vec2 wegQ = vec2(sy.x * dy.y - sy.y * dx.y, sy.y * dx.x - sy.x * dy.x) * (dx.x * dy.y - dx.y * dy.x < 0. ? -1. : 1.); wegQ /= max(length(wegQ), 1e-9); vec2 wegX = vec2(wegQ.y, -wegQ.x); // Richtung quer und längs zum Weg, auf dem Boden
        if (wF + wR > .01) { ${BI && BI.weg || `float narbe = smoothstep(.2, .05, abs(vS.y)) * smoothstep(.5, .75, sN(vec2(vS.x * .6, 71.)) * .6 + ht * .3 + fine * .25) * vS.w; vec3 wc = mix(${v3(lin(0x927a56))}, ${v3(lin(0x7a6446))}, smoothstep(.45, .8, vS.z) * .7 + (big - .5) * .8) * wL; col = mix(col, wc, wF * .9 * (1. - .7 * narbe)); col = mix(col, ${v3(lin(0x4d3e2c))} * wL, wS * .8); col *= 1. - .45 * wR; rg = mix(rg, .92, wF);` /* narbe: zwischen den Spuren hält sich stellenweise Gras */} }
        diffuseColor.rgb = col * sCloud(q);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rg, .1, 1.);')
        .replace('#include <normal_fragment_maps>', 'sT = mat3(viewMatrix) * sT; sT -= normal * dot(sT, normal); normal = normalize(normal + sT * 1.15);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (BI && BI.glut || ''))); s.fragmentShader = SURF.lightShadow(s.fragmentShader, 6, 12);
    };
    m.customProgramCacheKey = () => 'welt-boden';
    const terrain = new THREE.Mesh(g, m); terrain.receiveShadow = true; terrain.name = 'gelaende'; terrain.renderOrder = 5; /* zuletzt: Verdecktes wird vor dem teuren Shader verworfen */ group.add(terrain);
    { // Schatten des Geländes wirft ein grobes Netz aus jedem vierten Punkt, unsichtbar und leicht abgesenkt
      const o = []; for (let j = 0; j + 4 < nz; j += 4) for (let i = 0; i + 4 < nx; i += 4) { if (KO ? xs[i] < BOX[0] - 6 || xs[i] > BOX[2] + 6 || zs[j] < BOX[1] - 6 || zs[j] > BOX[3] + 6 : xs[i] < -6 || xs[i] > 34 || zs[j] < -7 || zs[j] > 18) continue; const a = j * nx + i, d = a + 4 * nx; o.push(a, d, a + 4, a + 4, d, d + 4); }
      const c2 = new THREE.BufferGeometry(); c2.setAttribute('position', g.attributes.position); c2.setIndex(o); const w = new THREE.Mesh(c2, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); w.position.y = -.07; w.castShadow = true; w.name = 'gelaendeschatten'; group.add(w); } lap('boden');
  }

  // ---------- Raster: folgt dem Boden, läuft an Rändern und Hindernissen weich aus. Zu sehen nur im Umkreis des Zeigers ----------
  const can = (q, r) => q >= 0 && r >= 0 && q < W && r < H && G.canBuild(q, r), corner = (q, r) => { let n = 0; for (const a of [-1, 0]) for (const b of [-1, 0]) if (can(q + a, r + b)) n++; let far = 1; for (const a of [-2, 1]) for (const b of [-2, 1]) if (!can(q + a, r + b)) far -= .12; return [0, .12, .4, .75, 1][n] * far; };
  const gridMesh = (color, opacity) => {
    const v = [], a = [], put = (x, z, al) => { v.push(x, G.height(x, z) + .13, z); a.push(1, 1, 1, al); };
    const edge = (q, r, dx, dz) => { if (!can(q, r) && !can(q - dz, r - dx) || Math.abs(G.land(q, r) - G.land(q + dx, r + dz)) > (KO ? 1.15 : .95)) return; /* so steil darf ein Bauplatz an Bergflanken sein */ const A = corner(q, r), B = corner(q + dx, r + dz), n = 6, w = .024, al = t => A + (B - A) * t;
      for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n; if (al(t0) + al(t1) < .01) continue;
        const x0 = q + dx * t0, z0 = r + dz * t0, x1 = q + dx * t1, z1 = r + dz * t1, ox = dz * w, oz = dx * w, Q = [[x0 - ox, z0 + oz, al(t0)], [x1 - ox, z1 + oz, al(t1)], [x0 + ox, z0 - oz, al(t0)], [x1 + ox, z1 - oz, al(t1)]]; for (const k of [0, 1, 2, 2, 1, 3]) put(...Q[k]); } };
    for (let q = 0; q <= W; q++) for (let r = 0; r <= H; r++) { edge(q, r, 1, 0); edge(q, r, 0, 1); }
    const g = tri(v); g.setAttribute('color', new THREE.Float32BufferAttribute(a, 4));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); m.visible = false; m.renderOrder = 1; group.add(m); return m;
  };
  const grid = gridMesh(P.bone, LOOK.grid); let gridArt = false, nacht = 0; const hell = grid.material.color.clone(), dunkel = new THREE.Color(.02, .045, .11), schnee = G.ORT === 'winter'; // auf Schnee bei Tag dunkle Linien (Winter meldet auch tags .7 Dunkelheit)
  const gridTon = () => { const n = schnee ? clamp((nacht - .8) * 6, 0, 1) : nacht; if (schnee) grid.material.color.copy(dunkel).lerp(hell, n); grid.material.opacity = gridArt === 'stark' ? LOOK.gridStrong : LOOK.grid * (1 - .3 * n); };
  const umkreis = { uA: { value: new THREE.Vector3() } }; // Zeiger: x, z, Stärke
  grid.material.onBeforeCompile = s => { Object.assign(s.uniforms, umkreis);
    s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec2 vGrid;\nvoid main() { vGrid = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform vec3 uA; varying vec2 vGrid;\nvoid main() {`).replace('#include <color_fragment>', `#include <color_fragment>\n diffuseColor.a *= uA.z * (1. - smoothstep(${LOOK.gridNear.toFixed(2)}, ${LOOK.gridFar.toFixed(2)}, distance(vGrid, uA.xy)));`); };



  // ---------- Instanzen ----------
  const dummy = new THREE.Object3D(), tint = new THREE.Color();
  const inst = (geo, mat, list, shadow) => {
    const m = new THREE.InstancedMesh(geo, mat, list.length); m.frustumCulled = false; m.castShadow = !!shadow; m.receiveShadow = true;
    list.forEach((o, i) => { dummy.position.set(o.x, o.y ?? ground(o.x, o.z), o.z); dummy.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); dummy.scale.set(o.s, o.s * (o.h || 1), o.s); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); m.setColorAt(i, tint.setHex(o.hex).convertSRGBToLinear()); });
    group.add(m); return m;
  };

  // ---------- Felsen: Brocken im Feld und geschichtete Wände an den Steilkanten, zusammen ein Netz ----------
  yield; {
    const pos = [], col = [], idx = [], ca = lin(0x645f57), cb = lin(0x8d8574), warm = lin(0x7c674c), moss = lin(0x4a5330), mud = lin(0x5a4a35), c = new THREE.Color();
    const shade = (x, y, z, ny, above) => { const n = noise(x * 1.1 + y, z * 1.1 - y * .6), n2 = noise(x * 4 + 9, z * 4 + y * 5); c.copy(ca).lerp(cb, n).lerp(warm, smooth(.55, .8, n2) * .4); c.lerp(moss, smooth(.45, .85, ny + (n2 - .5) * .7) * .8 * (1 - .8 * karg(x, z))); c.lerp(mud, smooth(.22, -.02, above + (n2 - .5) * .15) * .75); return [c.r, c.g, c.b]; };
    const add = (g, m4) => { g.applyMatrix4(m4); const p = g.attributes.position, b = pos.length / 3; for (let i = 0; i < p.count; i++) pos.push(p.getX(i), p.getY(i), p.getZ(i)); for (const i of g.index.array) idx.push(i + b); };
    const M = (x, y, z, r, s) => { dummy.position.set(x, y, z); dummy.rotation.set(...r); dummy.scale.set(...s); dummy.updateMatrix(); return dummy.matrix.clone(); };
    const tief = (x, z, e) => { let h = ground(x, z); if (KO) for (let k = 0; k < 8; k++) h = Math.min(h, ground(x + Math.cos(k * PI / 4) * e, z + Math.sin(k * PI / 4) * e)); return h; }; // am Hang sitzt ein Findling auf der Talseite auf
    yield; for (const [i, [q, r]] of G.ROCKS.entries()) { yield;
      const x = q + .5, z = r + .5, a = i * 2.1; add(boulder(rng, 26, 12), M(x, tief(x, z, .5) + .26, z, [.12, a, .1], [.62, .64, .54]));
      for (const [k, s, e] of [[.5, .36, .42], [2.6, .3, .44], [4.3, .24, .46]]) { const X = x + Math.cos(a + k) * e, Z = z + Math.sin(a + k) * e; add(boulder(rng, 14, 9), M(X, tief(X, Z, s) + s * .3, Z, [k, a, 0], [s, s * .8, s * .9])); }
    };
    // Felswand: Flicken aus einem feinen Raster, waagerecht aus dem Hang geschoben; Bänke, Klüfte, oben und seitlich im Boden verankert
    const st = KO ? .1 : .045, X0 = KO ? BOX[0] : 6.5, X1 = KO ? BOX[2] : 22, Z0 = KO ? BOX[1] : -1, Z1 = KO ? BOX[3] : 13.2, mx = Math.round((X1 - X0) / st), mz = Math.round((Z1 - Z0) / st), id = new Int32Array((mx + 1) * (mz + 1)).fill(-1), b0 = pos.length / 3, mask = new Float32Array(id.length);
    yield; for (let j = 0, k = 0; j <= mz; j & 31 || (yield), j++) for (let i = 0; i <= mx; i++, k++) { const x = X0 + i * st, z = Z0 + j * st, s = G.slope(x, z); mask[k] = s < .7 || KO && G.prog(x, z) > 22.6 ? 0 : (KO ? smooth(.7, .95, s) : 1) * smooth(.8, 1.45, s + (noise(x * 1.4 + 5, z * 1.4) - .5) * .7) * smooth(.3, .55, pathDist(x, z)); }
    const RAND = [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, 2], [2, -2], [-2, -2]];
    yield; for (let j = 1, k; j < mz; j & 31 || (yield), j++) for (let i = 1; i < mx; i++) { k = j * (mx + 1) + i; let near = 0; for (const o of [0, 1, -1, mx + 1, -mx - 1, mx, -mx, mx + 2, -mx - 2]) near = Math.max(near, mask[k + o]); if (near < .01) continue;
      let a = mask[k]; if (KO && a > 0) { let m = 1; for (const [u, v] of RAND) { const p = i + u, q = j + v; m = Math.min(m, p < 0 || q < 0 || p > mx || q > mz ? 0 : mask[q * (mx + 1) + p]); } a *= smooth(0, .35, m); } // zum Rand hin läuft der Versatz aus
      const x = X0 + i * st, z = Z0 + j * st, e = .22, y = ground(x, z), dx = ground(x - e, z) - ground(x + e, z), dz = ground(x, z - e) - ground(x, z + e), l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, along = x * uz - z * ux;
      const v = (y + (noise(x * .7, z * .7) - .5) * .35 + along * .05) / .3, f = v - Math.floor(v), ledge = smooth(0, .3, f) * (1 - smooth(.72, 1, f)), kl = noise(along * 2.6 + 40, Math.floor(v) * 3.7), cleft = smooth(.1, 0, Math.abs(noise(along * 1.5 + 7, y * .5) - .5)); // Bank, Block, Kluft
      const out = a * (.07 + ledge * .1 + kl * .15 + (noise(x * 5, z * 5 + y * 4) - .5) * .07 - cleft * .12) - (1 - a) * .06; id[k] = pos.length / 3; pos.push(x + ux * out, y + a * (.03 + ledge * .035) - (1 - a) * (KO ? .14 : .07), z + uz * out); }
    yield; for (let j = 1; j < mz; j & 63 || (yield), j++) for (let i = 1; i < mx; i++) { const k = j * (mx + 1) + i, a = id[k], b = id[k + 1], d = id[k + mx + 1], e = id[k + mx + 2]; if (a < 0 || b < 0 || d < 0 || e < 0) continue; idx.push(a, d, e, a, e, b); }
    yield; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const n = g.attributes.normal; for (let i = 0; i < n.count; i++) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; col.push(...shade(x, y, z, n.getY(i), i < b0 ? y - ground(x, z) : 1)); } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    yield; const m = new THREE.Mesh(g, SURF.mat('rock', { vertexColors: true, scale: .62, bump: 1.7 })); m.castShadow = m.receiveShadow = true; m.name = 'felsen'; group.add(m);
    // lose Steine: am Bach, im Geröll unter den Wänden, verstreut
    yield; const lists = [[], [], []]; let cnt = 0; const put = (x, z, s, o = {}) => lists[s > .12 ? 2 : cnt++ & 1].push({ x, z, ry: rng() * 6, rx: rng() * .5, s, h: .62 + rng() * .2, hex: mix(0x5f5a50, 0x8c8371, rng()), ...o });
    if (KO) { const bed = 700 * KO_AREA; for (let i = 0; i < 40000 && lists[0].length + lists[1].length < bed; i++) { const x = rr(BOX[0], BOX[2]), z = rr(BOX[1], BOX[3]), s = stream(x, z), a = rng(); if (s > 1.1 || s < .1 && a < .8 || pathDist(x, z) < .85 && (a < .5 || a > .85)) continue; put(x, z, .018 + a ** 5 * .16, { hex: mix(0x47443c, 0x817867, rng()) }); }
      for (let i = 0; i < 700 * KO_AREA; i++) { const x = rr(BOX[0], BOX[2]), z = rr(BOX[1], BOX[3]), a = rng(); if (stream(x, z) < .8 || nearCastle(x, z) || pathDist(x, z) < .85 && (a < .7 || a > .92) || earth(x, z) < .5 && a < .7) continue; put(x, z, .018 + a ** 6 * .12); }
      // Furten: zwei versetzte Reihen Trittsteine quer durchs Wasser, dazwischen Schotter
      const wf = G.mulberry(3107); for (const f of G.FORDS) { const c = Math.cos(f.a), s = Math.sin(f.a), setz = (l, u, v, o) => { const x = f.x + u * c + v * s, z = f.z + u * s - v * c; if (stream(x, z) < .95) l.push({ x, z, ry: wf() * 6, ...o }); };
        for (let k = 0; k < 8; k++) setz(lists[2], (k - 3.5) * .27, (k % 2 ? .17 : -.17) + (wf() - .5) * .1, { y: G.waterY(f.z) + .02, s: .15 + wf() * .06, h: .45, hex: 0x857e71 });
        for (let k = 0; k < 14; k++) setz(lists[k & 1], (wf() - .5) * 2, (wf() - .5) * 1.3, { y: G.waterY(f.z) - .005, s: .035 + wf() * .05, h: .6, hex: mix(0x5f564a, 0x8c8371, wf()) }); } }
    else { for (let i = 0; i < 1500; i++) { const z = rr(-6, 19), sd = rng() < .5 ? -1 : 1, a = rng(); if (Math.abs(z - G.BRIDGE.z) < .7) continue; put(G.streamX(z) + sd * rng() ** .5 * .95, z, .018 + a ** 5 * .16, { hex: mix(0x47443c, 0x817867, rng()) }); }
    yield; for (let i = 0, n2 = 0; i < 9000 && n2 < 600; i++) { const x = rr(7, 21), z = rr(0, 12.6), up = Math.max(G.slope(x, z - .45), G.slope(x, z + .45)); if (up < 1 || G.slope(x, z) > .8 || pathDist(x, z) < .45) continue; n2++; put(x, z, .02 + rng() ** 4 * .2); }
    yield; for (let i = 0; i < 900; i++) { const x = rr(-2, 34), z = rr(-2.5, H + 6), a = rng(); if (Math.abs(x - G.streamX(z)) < .8 || nearCastle(x, z) || built(x, z, 1.2) || earth(x, z) < .5 && a < .7) continue; put(x, z, .018 + a ** 6 * .1); }
    yield; for (const [o, dz, s] of [[-.55, .1, .19], [-.2, -.12, .22], [.18, .08, .2], [.55, -.06, .19], [-.35, .45, .13], [.4, .5, .12]]) lists[2].push({ x: G.FORD.x + o, z: G.FORD.z + dz, y: G.waterY(G.FORD.z) + .015, ry: o * 9, s, h: .42, hex: 0x857e71 }); } // Trittsteine
    const sm = SURF.mat('rock', { color: 0xffffff, scale: .5 }); lists.forEach((l, i) => { inst(boulder(rng, i === 2 ? 6 : 2, 7), sm, l, i === 2); }); lap('felsen');
  }

  // Gescannte Felswände vor die geschichteten legen, sobald sie geladen sind: am Fuß des Hangs aufgestellt, oben auf das Gelände gekappt
  const foot = x => { for (let z = 6.2; z > .5; z -= .05) if (ground(x, z) > .55 && G.slope(x, z) > .7) return z; return null; };
  const scanWalls = async () => {
    if (KO) return; // die gescannten Wände passen nur an den festen Höhenzug der Solo-Karte
    const [A, B] = await Promise.all([SURF.scan('rock_face_01'), SURF.scan('rock_face_02')]);
    //  Scan, x, Größe, Drehung, vor/zurück
    const put = [[A, 9.9, .66, -.28, 0], [B, 11.7, .92, .1, .05], [A, 13.1, .68, .22, 0], [B, 15.4, .62, -.3, 0], [A, 16.9, .4, .1, 0], [B, 18.6, .5, .35, 0]];
    for (const S of [A, B]) {
      const pos = [], nor = [], uv = [], idx = [], P0 = S.geometry.attributes.position, N0 = S.geometry.attributes.normal, U0 = S.geometry.attributes.uv;
      for (const [T, x, k, ry, off] of put) { if (T !== S) continue; const fz = foot(x); if (fz === null) continue; const b = pos.length / 3, c = Math.cos(ry), sn = Math.sin(ry), base = Math.min(ground(x - .6, fz + .35), ground(x + .6, fz + .35), ground(x, fz + .35)) - .12, cx = T === A ? .35 : -.9;
        for (let i = 0; i < P0.count; i++) { const lx = (P0.getX(i) - cx) * k, lz = (P0.getZ(i) - .2) * k, X = x + lx * c + lz * sn, Z = fz + .42 + off - lx * sn + lz * c; let Y = base + P0.getY(i) * k; const top = Math.max(ground(X, Z), ground(X, Z - .35), ground(X, Z - .7)); if (Y > top + .05) Y = top + .05 + (Y - top - .05) * .06; pos.push(X, Y, Z); const nx = N0.getX(i), nz = N0.getZ(i); nor.push(nx * c + nz * sn, N0.getY(i), -nx * sn + nz * c); uv.push(U0.getX(i), U0.getY(i)); }
        for (const i of S.geometry.index.array) idx.push(i + b); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
      const m = new THREE.MeshStandardMaterial({ map: S.map, normalMap: S.normalMap, roughnessMap: S.roughnessMap, roughness: 1, metalness: 0, side: THREE.DoubleSide });
      m.onBeforeCompile = s => { s.vertexShader = 'varying vec3 vP, vN;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vP = position; vN = normal;'); s.uniforms.uT = TIME;
        s.fragmentShader = 'varying vec3 vP, vN; uniform float uT;\n' + SURF.GLSL + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
          float l = dot(diffuseColor.rgb, vec3(.33)); diffuseColor.rgb = mix(vec3(l), diffuseColor.rgb, .55) * ${v3(new THREE.Color(1.12, 1.05, .95))}; // Farbstiche der Aufnahme dämpfen
          float mo = smoothstep(.5, .85, normalize(vN).y + (sF(vP.xz * 3. + vP.y) - .5) * .7); diffuseColor.rgb = mix(diffuseColor.rgb, ${v3(lin(0x4a5330))} * (.6 + 2.2 * l), mo * .75); diffuseColor.rgb *= sCloud(vP.xz);`); }; m.customProgramCacheKey = () => 'welt-scan';
      const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.name = 'felsscan'; o.matrixAutoUpdate = false; group.add(o); o.updateMatrixWorld(true);
    }
  };

  // ---------- Äcker: echte Furchen ----------
  yield; {
    const pos = [], idx = [], col = [], a = lin(0x4b3826), b = lin(0x7a6243), st = lin(0xa18a55), c = new THREE.Color();
    yield; for (const [fx, fz, fw, fd, fr] of FIELDS) { const cs = Math.cos(fr), sn = Math.sin(fr), n = Math.round(fw / .05), m = Math.round(fd / .1), b0 = pos.length / 3;
      for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const w = j / m * fd - fd / 2, u = i / n * fw - fw / 2, x = fx + u * cs + w * sn, z = fz - u * sn + w * cs, ed = smooth(0, .3, Math.min(fw / 2 - Math.abs(u), fd / 2 - Math.abs(w))), f = .5 + .5 * Math.cos((u + (noise(x, z * .6) - .5) * .12) / .4 * PI * 2); pos.push(x, ground(x, z) - .06 + ed * (.08 + f * .1 + noise(x * 7, z * 7) * .05), z); c.copy(a).lerp(b, f * .8).lerp(st, f * smooth(.55, .8, noise(x * 9, z * 3)) * .5); col.push(c.r, c.g, c.b); }
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const k = b0 + j * (n + 1) + i; idx.push(k, k + n + 1, k + n + 2, k, k + n + 2, k + 1); } }
    yield; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, SURF.mat('dirt', { vertexColors: true })); m.receiveShadow = true; m.name = 'aecker'; group.add(m);
  }

  // ---------- Bach: durchsichtig über dem Kiesbett, Strömung, Himmelsglanz, gespiegelter Waldrand, Schaum an Ufer und Steinen ----------
  let flut = null;
  yield; {
    // weit: Hochwasser (js/wege.js), der Spiegel steigt um LIFT und tritt über die Ufer
    const LIFT = .25, wasser = function* (weit) { const pos = [], dep = [], idx = [], ac = weit ? 40 : 18, BW = weit ? 5.6 : 2.2, ls = [];
    if (KO) { // Wasserfläche als Raster über allem, was nass ist: Ring, Nebenarme, Teiche, Zuläufe
      const S = .2, A = -22, n = Math.round((W - 2 * A) / S), id = new Map(), sd = new Map(), get = (i, j) => { const k = j * (n + 1) + i; if (id.has(k)) return id.get(k); const x = A + i * S, z = A + j * S, s = stream(x, z), a = Math.atan2(z - KO.z, x - KO.x), foam = G.FORDS.reduce((m, f) => Math.max(m, Math.exp(-(((x - f.x) ** 2 + (z - f.z) ** 2) / 1.2))), 0), v = pos.length / 3; pos.push(x, G.waterY(z), z); dep.push(G.waterY(z) - ground(x, z), s, foam, a * KO.r); id.set(k, v); return v; };
      const wet = (i, j) => { const k = j * (n + 1) + i; let v = sd.get(k); if (v === undefined) sd.set(k, v = stream(A + i * S, A + j * S)); return v < (weit ? 2.9 : 1.15); };
      for (let j = 0; j < n; j & 15 || (yield), j++) for (let i = 0; i < n; i++) if (wet(i, j) || wet(i + 1, j) || wet(i, j + 1) || wet(i + 1, j + 1)) { const a = get(i, j), b = get(i + 1, j), c = get(i, j + 1), d = get(i + 1, j + 1); idx.push(a, c, d, a, d, b); }
    } else for (let z = -42; z < 36; z += z > -8 && z < 20 ? .12 : .6) ls.push(z);
    ls.forEach((z, j) => { const x0 = G.streamX(z), y = G.waterY(z); for (let i = 0; i <= ac; i++) { const x = x0 + (i / ac - .5) * BW; pos.push(x, y, z); dep.push(y - ground(x, z), (i / ac - .5) * BW, Math.exp(-(((z - G.FORD.z) / 1.1) ** 2)) + .5 * Math.exp(-(((z - G.BRIDGE.z) / .8) ** 2)), z); if (j && i) { const k = j * (ac + 1) + i; idx.push(k - ac - 2, k - 1, k, k - ac - 2, k, k - ac - 1); } } });
    if (weit) for (const R of TRACKS) { let weg = 0, n = 0; for (let i = 1; i < R.length; i++) { const [ax, az] = R[i - 1], [bx, bz] = R[i]; weg += Math.hypot(bx - ax, bz - az); if (weg < 1.5) continue; weg = 0; n++; // Lachen in den Wegen: folgen dem Boden, tauchen mit dem Spiegel auf
      const q = noise(bx * 1.7 + n, bz * 1.7), x0 = bx + (q - .5) * 1.1, z0 = bz + (noise(bx * 2.3, bz + n) - .5) * 1.1, r0 = .55 + q * .75, p = G.prog(x0, z0); if (q < .3 || p < -2 || p > 21.5 || stream(x0, z0) < 2.2 || KO && G.reach(x0, z0) < 0) continue;
      const m = 10, o = pos.length / 3; for (let b = 0; b <= m; b++) for (let a = 0; a <= m; a++) { const x = x0 + (a / m - .5) * 2.6 * r0, z = z0 + (b / m - .5) * 2.6 * r0, e = 1 - Math.hypot(x - x0, (z - z0) * 1.25) / r0 + (noise(x * 2.6, z * 2.6) - .5) * .9; pos.push(x, ground(x, z) + .035 - LIFT, z); dep.push(clamp(e, -.4, .6) * .3 - LIFT, 0, 0, z); if (a && b) { const k = o + b * (m + 1) + a; idx.push(k - m - 2, k - 1, k, k - m - 2, k, k - m - 1); } } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(dep, 4)); g.setIndex(idx); g.computeVertexNormals(); return g; }, uFlut = { value: 0 };
    yield; const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .07, metalness: 0, transparent: true, envMapIntensity: .4, depthWrite: false });
    m.onBeforeCompile = s => {
      s.uniforms.uT = TIME; s.uniforms.uFlut = uFlut; s.vertexShader = 'attribute vec4 aD; varying vec4 vD; varying vec3 vP;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vD = aD; vP = position;');
      s.fragmentShader = 'varying vec4 vD; varying vec3 vP; uniform float uT, uFlut;\n' + SURF.GLSL + `
        float wv(vec2 p) { return sN(vec2(p.x * 3.2, p.y * 1.5 - uT * .85)) * .5 + sN(vec2(p.x * 7.5 + 3., p.y * 3.4 - uT * 1.5)) * .3 + sN(vec2(p.x * 15. - uT * .3, p.y * 9. - uT * 2.3)) * .2; }
      ` + s.fragmentShader.replace('#include <color_fragment>', `
        vec2 q = ${KO ? 'vP.xz * .8' : 'vec2(vD.y, vD.w)'}; float w0 = wv(q); vec2 wn = vec2(wv(q + vec2(.03, 0.)) - w0, wv(q + vec2(0., .03)) - w0) / .03; float d = vD.x + uFlut * ${fl(LIFT)} + (w0 - .5) * .03;
        float fo = sN(vec2(vP.x * 9., vP.z * 4. - uT * 1.4)) * .6 + sN(vec2(vP.x * 23., vP.z * 13. - uT * 2.1)) * .4;
        float foam = smoothstep(.5, .72, fo) * (smoothstep(.09, .015, d) * .55 + vD.z * smoothstep(.55, .8, w0 + fo * .25) * .9) * (1. - .8 * uFlut);
        diffuseColor.rgb = mix(${v3(lin(0x55614c))}, ${v3(lin(0x26363a))}, smoothstep(.05, .32, d)) * (.8 + .5 * w0); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.13, .105, .07) * (.7 + .7 * w0), uFlut * .6); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .64, .6), clamp(foam, 0., 1.));
        diffuseColor.a = smoothstep(0., .05, d) * mix(.5, .9, smoothstep(.03, .3, d)); diffuseColor.a = max(diffuseColor.a, foam * .8 * smoothstep(-.02, .01, d)); ${BI && BI.wasser || ''}`)
        .replace('#include <roughnessmap_fragment>', `float roughnessFactor = mix(roughness, .8, clamp(foam, 0., 1.)); ${G.ORT === 'winter' ? 'roughnessFactor = max(roughnessFactor, .5 * (1. - uFlut));' : ''}`)
        .replace('#include <normal_fragment_maps>', 'normal = normalize(normal - (mat3(viewMatrix) * vec3(wn.x, 0., wn.y)) * .075);')
        .replace('#include <fog_fragment>', `{ // Spiegelbild: Himmel, davor die Umrisse des Waldrands hinten und links
          vec3 V = normalize(-vViewPosition), Rr = reflect(V, normal) * mat3(viewMatrix); float fr = .06 + .94 * pow(1. - max(dot(-V, normal), 0.), 4.);
          vec3 sk = mix(${v3(lin(0xd6cbb4))}, ${v3(lin(0x86a2c6))}, smoothstep(.1, .8, Rr.y)) * 1.1; float t1 = Rr.z < -.05 ? (-3. - vP.z) / Rr.z : 99., t2 = Rr.x < -.05 ? (-1.5 - vP.x) / Rr.x : 99., tt = t1 < 0. ? 99. : min(t1, t2); vec2 hp = vP.xz + Rr.xz * tt; float top = 2.6 + 2.6 * abs(fract((hp.x + hp.y) * .9) - .5) * (1. + sN(hp * 1.3)) + sN(hp * .5) * 1.5;
          sk = mix(sk, vec3(.012, .02, .012), smoothstep(.25, -.25, Rr.y * tt - top) * .92); gl_FragColor.rgb += sk * fr * ${G.ORT === 'winter' ? 'mix(.6, 1.5, uFlut)' : '1.5'} * (1. - clamp(foam, 0., 1.)); }
        #include <fog_fragment>`);
    }; m.customProgramCacheKey = () => 'welt-bach';
    const eng = yield* wasser(false), water = new THREE.Mesh(eng, m); let breit = null;
    flut = k => { if (k === uFlut.value) return; uFlut.value = k; water.geometry = k > 0 ? breit || (breit = G.amStueck(wasser(true))) : eng; water.position.y = LIFT * k; water.updateMatrix(); water.updateMatrixWorld(true); };
    water.receiveShadow = true; water.name = 'bach'; water.renderOrder = 1; group.add(water); lap('bach');
  }

  // ---------- Licht ----------
  yield; const hemi = new THREE.HemisphereLight(lin(LOOK.skyLight), lin(LOOK.groundLight), LOOK.hemi); group.add(hemi);
  yield; const sun = new THREE.DirectionalLight(lin(LOOK.sunColor), LOOK.sun);
  yield; if (KO) { const [x, z] = G.toWorld(0, 11, 6.5); sun.target.position.set(x, 0, z); } else sun.target.position.set(14, 0, 6); sun.position.copy(sun.target.position).addScaledVector(TOSUN, 40); group.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = KO ? -.0009 : -.0005; sun.shadow.normalBias = KO ? .07 : .035; // größerer Ausschnitt, gröbere Schattenpunkte
  yield; { // Ausschnitt genau um Feld, Waldrand und Burg legen
    const cam = sun.shadow.camera, m = new THREE.Matrix4().lookAt(sun.position, sun.target.position, cam.up).setPosition(sun.position).invert(), v = new THREE.Vector3(), b = new THREE.Box3();
    if (KO) for (const x of [-20, 20]) for (const y of [-.5, 6]) for (const z of [-20, 20]) b.expandByPoint(v.set(sun.target.position.x + x, y, sun.target.position.z + z).applyMatrix4(m));
    else for (const x of [-4, 32]) for (const y of [-.5, 5]) for (const z of [-5, 16]) b.expandByPoint(v.set(x, y, z).applyMatrix4(m));
    Object.assign(cam, { left: b.min.x, right: b.max.x, bottom: b.min.y, top: b.max.y, near: 4, far: 80 }); cam.updateProjectionMatrix();
  }
  yield; const env = renderer ? skyLight(renderer) : null; lap('himmel'); let fresh = null;
  const late = Promise.all([scanWalls().catch(e => console.info('Felsscans fehlen:', e.message)), renderer ? SURF.sky().then(h => { fresh = skyLight(renderer, h); }).catch(e => console.info('Himmelsfoto fehlt:', e.message)) : null]);

  // ---------- Bäume und Bauten ----------
  const ctx = { K, SURF, P, OX, OZ, rng, ground, pathDist, laneDist, slope: G.slope, group, TIME, sun, LOOK, noise, HOUSES, CHURCH, FIELDS, WALL, LANES, built, fieldAt, nearCastle, inYard, KO, BOX, wild, stream, karg, boulder };
  const old = {}; // Übergang: alte Bauten, bis world-buildings.js da ist
  const land = (m, kind) => kind === 'stone' ? SURF.mat('stonewall', { vertexColors: true, proj: 'wall' }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), lambert = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  const limb = (g, a, b, r, hex) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), m = K.add(g, 'taper', hex, [0, 0, 0], [r * 2, d.length(), r * 2]); m.position.copy(A).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); };
  const oldBuildings = () => {
  const S = new THREE.Group(), masonry = new Set(), rock = t => mix(P.stone, P.stoneDark, t), stone = t => { const h = mix(P.stone, P.stoneDark, Math.round(t * 20) / 20); masonry.add(h); return h; };
  const at = (x, z, ry = 0) => { const g = K.node(S, '', [x, ground(x, z), z]); g.rotation.y = ry; return g; };
  const B = K.node(S, '', [OX, 0, OZ]), Y = G.land(27, G.GATE.z) - .05, TOP = Y + 1.9, tile = mix(P.slate, P.rust, .3), cloth = mix(P.blood, P.cloth, .5);
  const merlons = (x0, z0, x1, z1, y, n, w = .2, d = .16) => { const a = Math.atan2(x1 - x0, z1 - z0); for (let i = 0; i < n; i++) { const t = (i + .5) / n; K.add(B, 'box', stone(rng() * .4), [x0 + (x1 - x0) * t, y + .13, z0 + (z1 - z0) * t], [d, .28, w], [0, a, 0]); } };
  const wall = (a, b) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), an = Math.atan2(dx, dz), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, ux = dz / L, uz = -dx / L, out = (mx - 25.6) * ux + (mz - 4) * uz > 0 ? 1 : -1;
    K.add(B, 'box', stone(.15), [mx, TOP - 1.9, mz], [.46, 3.8, L], [0, an, 0]); K.add(B, 'box', stone(.4), [mx, TOP - 2.1, mz], [.6, 1.0, L], [0, an, 0]); K.add(B, 'box', stone(0), [mx, TOP + .03, mz], [.58, .1, L], [0, an, 0]);
    merlons(a[0] + ux * out * .2, a[1] + uz * out * .2, b[0] + ux * out * .2, b[1] + uz * out * .2, TOP + .06, Math.round(L / .44), .26);
    for (let i = 0; i < L * 3; i++) { const t = rng(), y = TOP - .15 - rng() * 1.6; K.add(B, 'box', stone(rng() * .6), [a[0] + dx * t + ux * out * .23, y, a[1] + dz * t + uz * out * .23], [.06, .1, .15 + rng() * .14], [0, an, 0]); } // einzelne vorstehende Quader
  };
  const tower = (x, z, r, h, roof) => {
    K.add(B, 'cyl', stone(.15), [x, Y + h / 2 - 1, z], [r * 2, h + 2, r * 2]); K.add(B, 'taper', stone(.4), [x, Y + .1, z], [r * 2.7, 1.8, r * 2.7]); K.add(B, 'cyl', stone(0), [x, Y + h + .04, z], [r * 2.35, .22, r * 2.35]);
    if (!roof) for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * PI * 2; K.add(B, 'box', stone(rng() * .4), [x + Math.cos(a) * r * 1.02, Y + h + .27, z + Math.sin(a) * r * 1.02], [.15, .28, .24], [0, -a, 0]); }
    for (const a of [PI * .5, PI, PI * .75]) K.add(B, 'box', P.black, [x + Math.cos(a) * r * .95, Y + h * .72, z + Math.sin(a) * r * .95], [.08, .32, .07], [0, -a, 0]);
    if (roof) { K.add(B, 'cone', tile, [x, Y + h + .14 + roof / 2, z], [r * 2.6, roof, r * 2.6]); K.add(B, 'cyl', P.woodDark, [x, Y + h + roof + .4, z], [.03, .5, .03]); }
  };
  const gN = 3.7, gS = 5.3;
  for (let i = 0; i < 5; i++) wall(WALL[i], WALL[i + 1]); wall(WALL[5], [22.2, gS]); wall([22.2, gN], WALL[0]);
  [[.72, 2.9, 1.5], [.55, 2.6, 0], [.65, 2.7, 1.3], [.62, 2.7, 1.2], [.55, 2.4, 0], [.7, 2.35, 0]].forEach((t, i) => tower(...WALL[i], ...t));
  // Torhaus
  const gx = 22.15, GT = Y + 2.75;
  for (const z of [gN, gS]) { K.add(B, 'box', stone(.1), [gx, Y + .7, z], [1.1, 4.1, .74]); K.add(B, 'box', stone(.45), [gx - .04, Y - .2, z], [1.24, 1.5, .86]); K.add(B, 'box', P.black, [gx - .56, Y + 2.15, z], [.04, .34, .07]); K.add(B, 'box', cloth, [gx - .585, Y + 1.5, z], [.025, .75, .3]); K.add(B, 'box', P.woodDark, [gx - .6, Y + 1.89, z], [.04, .04, .4]); }
  K.add(B, 'box', stone(.05), [gx, Y + 2.1, 4.5], [1.0, 1.3, .92]); K.add(B, 'box', stone(0), [gx, GT + .02, 4.5], [1.28, .14, 2.46]);
  for (const s of [-1, 1]) { merlons(gx + s * .56, gN - .34, gx + s * .56, gS + .34, GT + .08, 6, .24); const z = s < 0 ? gN - .42 : gS + .42; merlons(gx - .5, z, gx + .5, z, GT + .08, 3); K.add(B, 'box', stone(0), [gx - .47, Y + 1.36, 4.5 + s * .35], [.14, .34, .2], [s * .75, 0, 0]); }
  K.add(B, 'box', P.black, [gx + .2, Y + .6, 4.5], [.6, 1.9, .88]);
  for (let i = 0; i < 5; i++) K.add(B, 'box', P.ironDark, [gx - .3, Y + 1.05, 4.18 + i * .16], [.04, .9, .04]); for (const y of [.8, 1.1, 1.4]) K.add(B, 'box', P.ironDark, [gx - .3, Y + y, 4.5], [.04, .04, .82]); // Fallgitter, halb hochgezogen
  for (const s of [-1, 1]) { const g = K.node(B, '', [gx - .56, Y, 4.5 + s * .46]); g.rotation.y = s * .3; K.add(g, 'box', P.wood, [-.28, .3, 0], [.56, 1.5, .06]); for (const y of [0, .75]) K.add(g, 'box', P.ironDark, [-.28, y, 0], [.58, .06, .08]); }
  // Bergfried
  const kx = 26.6, kz = 2.3, kh = 5.6, kw = 2.3, hw = kw / 2;
  K.add(B, 'box', stone(.12), [kx, Y + kh / 2, kz], [kw, kh, kw]); K.add(B, 'box', stone(.4), [kx, Y + .3, kz], [kw + .3, 1.1, kw + .3]); K.add(B, 'box', stone(0), [kx, Y + kh + .05, kz], [kw + .34, .22, kw + .34]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.add(B, 'box', stone(.05), [kx + sx * (hw - .04), Y + kh / 2, kz + sz * (hw - .04)], [.24, kh, .24]);
  for (const s of [-1, 1]) { merlons(kx - hw - .1, kz + s * (hw + .06), kx + hw + .1, kz + s * (hw + .06), Y + kh + .15, 5, .28); merlons(kx + s * (hw + .06), kz - hw - .1, kx + s * (hw + .06), kz + hw + .1, Y + kh + .15, 5, .28); }
  for (const [y, o] of [[1.9, .4], [3.1, -.45], [4.5, .1]]) { K.add(B, 'box', y > 3 ? K.glow(mix(P.lantern, P.ember, .22)) : P.black, [kx - hw - .01, Y + y, kz + o], [.06, .4, .12]); K.add(B, 'box', y > 3 ? K.glow(mix(P.lantern, P.ember, .22)) : P.black, [kx + o, Y + y, kz + hw + .01], [.12, .4, .06]); }
  K.add(B, PYR, tile, [kx, Y + kh + .85, kz], [kw * .82, 1.4, kw * .82]); K.add(B, 'cyl', P.woodDark, [kx, Y + kh + 1.9, kz], [.05, 1.5, .05]); K.add(B, 'box', cloth, [kx + .34, Y + kh + 2.35, kz], [.66, .32, .025], [0, .15, -.06]);
  // Fachwerkhaus: Balken, Streben, Strohdach mit ausgefransten Bahnen
  const hut = (g, L, B, h, roofH, roofC) => {
    const w = P.woodDark, t = .07, over = .2, half = B / 2 + over, k = roofH / (B / 2), sl = Math.atan(k), len = half / Math.cos(sl) + .04;
    K.add(g, 'box', P.plaster, [0, h / 2, 0], [B, h, L]); K.add(g, 'box', rock(.52), [0, -.4, 0], [B + .1, 1.1, L + .1]);
    for (const x of [-1, 1]) { for (const z of [-1, 0, 1]) K.add(g, 'box', w, [x * B / 2, h / 2, z * (L / 2 - .02)], [t, h, t + .01]); for (const y of [.18, h * .58, h - .03]) K.add(g, 'box', w, [x * B / 2, y, 0], [t - .01, .06, L]); for (const z of [-1, 1]) K.add(g, 'box', w, [x * B / 2, h * .38, z * L * .27], [t - .02, h * .58, .05], [z * .6, 0, 0]); }
    for (const z of [-1, 1]) { K.add(g, PRISM, P.plaster, [0, h, z * (L / 2 - .05)], [B, roofH * .92, .1]); for (const y of [.18, h * .58, h - .03]) K.add(g, 'box', w, [0, y, z * L / 2], [B, .06, t - .01]); K.add(g, 'box', w, [0, h + roofH * .4, z * L / 2], [.06, roofH * .8, .05]); K.add(g, 'box', w, [0, h + roofH * .38, z * L / 2], [B * .6, .05, .05]); for (const x of [-1, 1]) K.add(g, 'box', w, [x * B * .28, h * .38, z * L / 2], [.05, h * .58, t - .02], [0, 0, x * .5]); }
    for (const x of [-1, 1]) { K.add(g, 'box', roofC, [x * half / 2, h + roofH - k * half / 2 + .05, 0], [len, .13, L + .36], [0, 0, -x * sl]); for (let i = 0; i < 6; i++) { const u = half * (.3 + .45 * rng()); K.add(g, 'box', mix(roofC, i % 2 ? P.straw : P.woodDark, .22), [x * u, h + roofH - k * u + .06, (i - 2.5) / 6 * (L + .3)], [len * .45, .15, (L + .36) / 7], [0, 0, -x * sl]); } }
    K.add(g, 'box', mix(roofC, P.woodDark, .4), [0, h + roofH + .08, 0], [.24, .13, L + .42]);
  };
  const hall = K.node(B, '', [24.7, Y, 7]); hall.rotation.y = 1.25; hut(hall, 2, 1.2, 1.15, 1.0, tile);
  const shed = K.node(B, '', [28.2, Y, 5.4]); hut(shed, 1.6, 1, .75, .75, P.thatch);
  // Kapelle mit Ahnengruft: der Giebel mit dem fahl leuchtenden Fenster zeigt nach vorn
  const chap = K.node(B, '', [24.3, Y, 1.15]); chap.rotation.y = -.35; const cw = 1.4, cl = 2.1, ch = 1.75, ca = Math.atan(1.25 / (cw / 2)), front = cl / 2, ghost = mix(P.ghost, P.stoneDark, .12);
  K.add(chap, 'box', stone(.05), [0, ch / 2, 0], [cw, ch, cl]); K.add(chap, PRISM, stone(.05), [0, ch, 0], [cw, 1.25, cl]);
  for (const s of [-1, 1]) { K.add(chap, 'box', P.slate, [s * .4, ch + .6, -.06], [1.56, .09, cl - .02], [0, 0, -s * ca]); for (const z of [-.8, 0, .8]) K.add(chap, 'box', stone(.35), [s * cw * .54, .55, z], [.2, 1.2, .2]); for (const z of [-.4, .4]) K.add(chap, 'box', K.glow(ghost), [s * (cw / 2 + .005), 1.15, z], [.04, .55, .16]); }
  K.add(chap, 'box', rock(.03), [0, ch + 1.5, front - .1], [.07, .55, .07]); K.add(chap, 'box', rock(.03), [0, ch + 1.6, front - .1], [.3, .07, .07]);
  K.add(chap, 'box', rock(.72), [0, 1.4, front + .02], [.6, 1.05, .06]); K.add(chap, PRISM, rock(.72), [0, 1.92, front + .02], [.6, .45, .06]);
  K.add(chap, 'box', K.glow(ghost), [0, 1.4, front + .045], [.42, .96, .05]); K.add(chap, PRISM, K.glow(ghost), [0, 1.88, front + .045], [.42, .34, .05]);
  K.add(chap, 'box', P.stoneDark, [0, 1.5, front + .08], [.04, 1.2, .03]); for (const y of [1.2, 1.65]) K.add(chap, 'box', P.stoneDark, [0, y, front + .08], [.44, .035, .03]);
  for (const [x, z] of [[24.6, 3.3], [25, 3.9], [24.1, 3.9], [25.7, 4.4]]) { K.add(B, 'box', rock(.33), [x, Y + .25, z], [.13, .6, .07], [0, .2, rr(-.12, .12)]); K.add(B, 'box', rock(.33), [x, Y + .36, z], [.34, .09, .07], [0, .2, 0]); }

  // Lagepunkte für js/life.js, alles aus den Baupositionen oben abgeleitet
  const xz = ([x, z]) => ({ x, z }), walk = ([x, z]) => ({ x: x + OX, y: TOP + .08, z: z + OZ }), front2 = LANES[1].findIndex(q => Math.hypot(q[0] - LANES[0][0][0], q[1] - LANES[0][0][1]) < .05);
  G.WORLD_SPOTS = {
    lane: [...LANES[1].slice(0, front2), ...LANES[0]].map(xz), village: [HOUSES[10], HOUSES[1], HOUSES[0], ...HOUSES.slice(2, 10)].map(xz), fields: [FIELDS[1], FIELDS[4], FIELDS[0], FIELDS[2], FIELDS[3]].map(xz),
    chapel: { x: chap.position.x + OX, z: chap.position.z + OZ, ry: chap.rotation.y }, gateTop: { x: gx + OX, y: GT + .09, z: G.GATE.z }, kitchen: { x: hall.position.x + OX, y: Y + 2.2, z: hall.position.z + OZ },
    wall: [[22.2, gS], WALL[5], WALL[4], WALL[3], WALL[2], WALL[1], WALL[0], [22.2, gN]].map(walk),
  };

  // Dorf
  const chimneys = [], warm = K.glow(mix(P.lantern, P.ember, .22));
  HOUSES.forEach(([x, z, ry, L, B, smoke], i) => {
    const g = at(x, z, ry), h = .82 + (i % 3) * .08, rh = B * (.82 + (i % 2) * .12); hut(g, L, B, h, rh, mix(P.thatch, i % 2 ? P.straw : P.woodDark, .12 + (i % 3) * .08));
    K.add(g, 'box', P.leatherDark, [B * .18, .32, L / 2 + .03], [.26, .56, .05]); K.add(g, 'box', P.woodDark, [-B * .22, .54, L / 2 + .03], [.3, .28, .04]); K.add(g, 'box', warm, [-B * .22, .54, L / 2 + .045], [.2, .18, .04]); for (const s of [-1, 1]) K.add(g, 'box', (i + s) % 3 ? warm : P.black, [s * (B / 2 + .03), .56, L * .12], [.05, .18, .22]);
    if (smoke) { K.add(g, 'box', stone(.45), [B * .2, h + rh * .95, -L * .2], [.24, .8, .24]); g.updateMatrixWorld(true); chimneys.push(new THREE.Vector3(B * .2, h + rh * .95 + .45, -L * .2).applyMatrix4(g.matrixWorld)); }
  });
  { // Kirche
    const g = at(...CHURCH); K.add(g, 'box', stone(0), [0, .75, 0], [1.6, 1.9, 2.8]); K.add(g, PRISM, stone(0), [0, 1.7, 0], [1.6, 1.35, 2.8]);
    for (const s of [-1, 1]) { K.add(g, 'box', P.slate, [s * .46, 2.36, 0], [1.72, .1, 3], [0, 0, -s * 1.036]); for (const z of [-.9, 0, .9]) K.add(g, 'box', warm, [s * .8, .95, z], [.04, .65, .2]); }
    K.add(g, 'box', stone(.1), [0, 1.8, 1.7], [1.15, 4.2, 1.15]); K.add(g, 'box', stone(0), [0, 3.92, 1.7], [1.3, .12, 1.3]); K.add(g, PYR, P.slate, [0, 5, 1.7], [1.3, 2.1, 1.3]); K.add(g, 'box', P.black, [0, 3.3, 2.28], [.34, .55, .04]); K.add(g, 'box', P.black, [-.58, 3.3, 1.7], [.04, .55, .34]); K.add(g, 'box', P.leatherDark, [0, .4, 2.29], [.42, .85, .05]);
    K.add(g, 'box', P.ironDark, [0, 6.25, 1.7], [.05, .5, .05]); K.add(g, 'box', P.ironDark, [0, 6.32, 1.7], [.26, .05, .05]);
  }
  const fence = (...pts) => { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / .7)); for (let k = 0; k < n; k++) { const x0 = a[0] + (b[0] - a[0]) * k / n, z0 = a[1] + (b[1] - a[1]) * k / n, x1 = a[0] + (b[0] - a[0]) * (k + 1) / n, z1 = a[1] + (b[1] - a[1]) * (k + 1) / n, y0 = ground(x0, z0), y1 = ground(x1, z1); K.add(S, 'box', P.woodDark, [x0, y0 + .2, z0], [.07, .56, .07], [rr(-.1, .1), rng(), rr(-.1, .1)]); for (const h of [.2, .38]) limb(S, [x0, y0 + h, z0], [x1, y1 + h + rr(-.03, .03), z1], .025, P.wood); } } };
  fence([19.8, -2.6], [20.4, -2.6], [23, -2.9]); fence([26, -8.4], [25.8, -10], [21.4, -10.6]); fence([33.9, 12], [39.4, 11.8], [39.6, 16.6]); fence([36.4, .1], [38.6, .5], [38.9, 2]); fence([36, -3.2], [36.4, -6.6], [39.4, -6.9]); fence([16.8, -6.6], [20.6, -6.7]);
  fence([-1.4, 14.9], [2, 14.75], [3.9, 14.7]); fence([6.8, 14.8], [10.5, 14.9], [13.6, 14.6]); fence([15.4, 14.6], [19, 14.8]); fence([8.6, 17.2], [12.4, 17.6], [16.4, 17.3]); fence([24.4, 16.6], [24.2, 19.4]); fence([28.4, 16.6], [30.4, 16.4]);
  for (const [x, z, s] of [[23.9, -8, .8], [36.4, -.9, .9], [20, -5.2, .7], [34.4, 8.4, .75], [16.8, 18, .8], [8, 19, .75], [24.9, 17.4, .6]]) { K.add(S, 'cone', P.straw, [x, ground(x, z) + .42 * s, z], [1.1 * s, 1.15 * s, 1.1 * s]); K.add(S, 'cyl', P.woodDark, [x, ground(x, z) + s, z], [.05, .5, .05]); }
  { const g = at(29.6, -5.6); K.add(g, 'cyl', stone(.3), [0, .2, 0], [.6, .55, .6]); K.add(g, 'cyl', P.black, [0, .49, 0], [.42, .02, .42]); for (const s of [-1, 1]) K.add(g, 'box', P.wood, [s * .26, .6, 0], [.06, .9, .06]); K.add(g, PRISM, P.thatch, [0, 1, 0], [.55, .3, .75], [0, PI / 2, 0]); }
  { const g = at(22.4, 15.4, 1.3); K.add(g, 'box', P.wood, [0, .3, 0], [.5, .12, .95], [.12, 0, 0]); for (const s of [-1, 1]) { K.add(g, 'cyl', P.woodDark, [s * .3, .2, .1], [.44, .05, .44], [0, 0, PI / 2]); K.add(g, 'box', P.wood, [s * .2, .22, .8], [.04, .04, .8], [.12, 0, 0]); } K.add(g, 'rock', P.straw, [0, .42, 0], [.45, .35, .7]); }

  { // Holzbrücke auf dem Weg durch die Aue
    const b = G.BRIDGE, n = 11, L = b.len + .5; for (let i = 0; i < n; i++) { const u = (i + .5) / n - .5, x = b.x + u * L, h = .16 + .1 * (1 - Math.min(1, (u * L / (b.len / 2)) ** 2)); K.add(S, 'box', mix(P.wood, i % 3 ? P.woodDark : P.straw, .1 + rng() * .35), [x, h - .03, b.z + rr(-.03, .03)], [L / n - .025, .07, b.wide + .22], [rr(-.02, .02), rr(-.03, .03), -u * .3]); }
    for (const s of [-1, 1]) { const z = b.z + s * (b.wide / 2 + .02); limb(S, [b.x - L / 2, -.02, z], [b.x, .13, z], .06, P.woodDark); limb(S, [b.x, .13, z], [b.x + L / 2, -.02, z], .06, P.woodDark); for (const u of [-.42, 0, .42]) K.add(S, 'box', P.woodDark, [b.x + u * L, .12, z + s * .06], [.09, 1.1, .09], [0, .2, 0]); limb(S, [b.x - L * .44, .56, z + s * .06], [b.x, .64, z + s * .06], .035, P.wood); limb(S, [b.x, .64, z + s * .06], [b.x + L * .44, .56, z + s * .06], .035, P.wood); }
    const bx = G.streamX(15.6); for (let i = 0; i < 9; i++) K.add(S, 'box', mix(P.wood, P.woodDark, rng()), [bx - 1.12 + i * .28, .06, 15.6], [.25, .08, 1.1], [0, rr(-.04, .04), 0]); // Steg des Feldwegs
  }
  { // Bildstock mit Kerze und Wegweiser am Feldweg
    const g = at(14.4, 14.5, .1); K.add(g, 'box', rock(.4), [0, .1, 0], [.42, .3, .36]); K.add(g, 'box', P.stone, [0, .55, 0], [.2, .7, .2]); K.add(g, 'box', P.stone, [0, 1.02, 0], [.36, .34, .3]); K.add(g, PRISM, P.slate, [0, 1.18, 0], [.5, .24, .42]); K.add(g, 'box', warm, [0, 1.0, .145], [.17, .2, .03]);
    const w = at(6.9, 14.6, .2); K.add(w, 'box', P.woodDark, [0, .5, 0], [.09, 1.2, .09]); K.add(w, 'box', P.wood, [.2, .92, .03], [.6, .16, .05], [0, 0, .04]); K.add(w, 'box', P.wood, [-.18, .7, .03], [.54, .15, .05], [0, .2, -.05]);
  }

  // Fackeln
  const flames = [], torch = (x, y, z, dx = 0) => { K.add(B, 'box', P.woodDark, [x - dx * .5, y - .14, z], [.05, .34, .05], [0, 0, dx * 1.4]); K.add(B, 'cone', P.ironDark, [x, y, z], [.13, .14, .13], [PI, 0, 0]); flames.push({ x: x + OX, y: y + .13, z: z + OZ }); };
  torch(gx - .72, Y + 1.12, 3.93, -.2); torch(gx - .72, Y + 1.12, 5.07, -.2); torch(22.2, TOP + .5, .6); torch(22.2, TOP + .5, 8.2); torch(kx - hw - .16, Y + 1.5, kz + .8, -.2);
  { // alle leuchtenden Fenster in einem Zeichenaufruf
    S.updateMatrixWorld(true); const L = []; S.traverse(o => { if (o.isMesh && o.material.userData.glow && o.geometry === K.GEO.box) L.push(o); });
    const m = new THREE.InstancedMesh(K.GEO.box, new THREE.MeshBasicMaterial(), L.length); L.forEach((o, i) => { m.setMatrixAt(i, o.matrixWorld); m.setColorAt(i, o.material.color); o.parent.remove(o); }); m.frustumCulled = false; m.name = 'fenster'; group.add(m);
  }
  { // Gemauertes heraustrennen
    const ST = new THREE.Group(), list = []; S.updateMatrixWorld(true); S.traverse(o => { if (o.isMesh && !o.material.userData.glow && masonry.has(o.material.color.getHex())) list.push(o); }); for (const o of list) ST.attach(o);
    const a = fuse(ST), b = fuse(S); a.material = land(lambert(), 'stone'); b.material = land(lambert(), 'prop'); a.name = 'mauerwerk'; b.name = 'bauten'; group.add(ST, S);
  }
  const fire = new THREE.InstancedMesh(K.GEO.cone, new THREE.MeshBasicMaterial(), flames.length * 2); fire.frustumCulled = false; group.add(fire);
  flames.forEach((f, i) => { fire.setColorAt(i * 2, tint.setHex(P.ember)); fire.setColorAt(i * 2 + 1, tint.setHex(P.lantern)); });


    old.flames = flames; old.fire = fire; old.chimneys = chimneys; old.pale = [23.9 + OX, Y + 1.5, 2.9 + OZ];
  };
  // Burgfehde: dieselbe Burg noch einmal, um die Kartenmitte gedreht (js/terrain-koop.js, G.ZWEI). Geometrie und Baustoff sind geteilt, nur die Fahnen bekommen die Farbe des zweiten Spielers
  function zweiteBurg(n) {
    const { x: X, z: Z } = G.ZWEI, dreh = p => ({ ...p, x: 2 * X - p.x, z: 2 * Z - p.z }), g2 = new THREE.Group(); g2.name = 'burg2'; g2.position.set(2 * X, 0, 2 * Z); g2.rotation.y = PI;
    n.group.traverse(o => { if (!o.isMesh || !/^(bau-(ring|innen|hof|burg)-|regung-schaden)/.test(o.name) || o.name.startsWith('regung')) return; const m = o.clone(false); m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow;
      if (/cloth/.test(o.name)) { const [a, b] = [0, 1].map(i => K.lin(G.CFG.PLAYERS[i][1]).toArray()), geo = new THREE.BufferGeometry(), c = o.geometry.attributes.color.array.slice(), nah = Math.hypot(...a);
        for (const k in o.geometry.attributes) geo.setAttribute(k, o.geometry.attributes[k]); geo.setIndex(o.geometry.index); for (let i = 0; i < c.length; i += 3) { const l = Math.hypot(c[i], c[i + 1], c[i + 2]) || 1; if ((c[i] * a[0] + c[i + 1] * a[1] + c[i + 2] * a[2]) / l / nah > .97) for (let j = 0; j < 3; j++) c[i + j] = b[j] * l / nah; }
        geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); geo.boundingSphere = o.geometry.boundingSphere; m.geometry = geo; }
      g2.add(m); });
    group.add(g2); if (n.flames) n.flames.push(...n.flames.map(dreh)); if (n.spots && n.spots.commanders) n.spots.commanders = [n.spots.commanders[0], dreh(n.spots.commanders[0])]; if (n.commanders) n.commanders = [n.commanders[0], dreh(n.commanders[0])];
  }
  yield; const parts = [], take = function* (f) { const n = yield* f(ctx); if (n.group && !n.group.parent) group.add(n.group); parts.push(n); return n; };
  Object.assign(ctx, { quality: G.QUALITY || 'ultra', shade: { pars: SURF.GLSL, color: 'diffuseColor.rgb *= sCloud(vW.xz);' } });
  yield; if (G.buildNature) yield* take(G.naturSchritte); lap('natur');
  yield; if (G.wegrandSchritte) yield* take(G.wegrandSchritte); lap('wegrand');
  yield; if (KO) { const n = yield* take(G.bautenSchritte), s = { ...n, ...n.spots }; if (G.ZWEI) zweiteBurg(n); old.flames = n.flames; old.chimneys = n.chimneys || []; G.WORLD_SPOTS = { lamps: s.lamps, commanders: s.commanders, yard: s.yard, flames: n.flames }; old.flames = null; const beacon = new THREE.PointLight(lin(P.lantern), 3.2, 13, 1.6); beacon.position.set(KO.x, s.yard.keep + 1.9, KO.z); group.add(beacon); } // Flammen zeichnet js/life-koop.js
  else if (G.buildBuildings) { const n = yield* take(G.bautenSchritte), s = { ...n, ...n.spots };
    const xz = ([x, z]) => ({ x, z }), f2 = LANES[1].findIndex(q => Math.hypot(q[0] - LANES[0][0][0], q[1] - LANES[0][0][1]) < .05);
    G.WORLD_SPOTS = { lane: [...LANES[1].slice(0, f2), ...LANES[0]].map(xz), village: [HOUSES[10], HOUSES[1], HOUSES[0], ...HOUSES.slice(2, 10)].map(xz), fields: [FIELDS[1], FIELDS[4], FIELDS[0], FIELDS[2], FIELDS[3]].map(xz) };
    yield; for (const k of ['lane', 'village', 'fields', 'chapel', 'wall', 'gateTop', 'kitchen', 'camp', 'meadow', 'banners', 'bell', 'lamps']) if (s[k]) G.WORLD_SPOTS[k] = s[k];
  } else oldBuildings(); lap('bauten'); if (BI) { yield* take(function* (c) { return G.buildOrt(c); }); yield; BI.ueberziehen(group); lap('ort'); }
  const flames = old.flames || [], fire = old.fire, chimneys = old.chimneys || [];
  yield; if (old.pale) { const pale = new THREE.PointLight(lin(P.ghost), LOOK.ghostLight, 4.5, 1.5); pale.position.set(...old.pale); group.add(pale); }

  // ---------- Rauch, Nebelschwaden, Lichtbahnen, Krähen ----------
  // Weiche Scheiben mit Rauschen: Rauch dreht sich zur Kamera, Nebelschwaden liegen waagerecht
  const soft = (n, color, opacity, flat) => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: TIME, uC: { value: color }, uO: { value: opacity } },
    vertexShader: `varying vec2 vQ; varying vec3 vI; void main() { vQ = position.xy; vec4 c = instanceMatrix * vec4(0., 0., 0., 1.); float s = length(instanceMatrix[0].xyz), t = length(instanceMatrix[2].xyz); vI = vec3(c.xz, 1.);
      vec4 v = viewMatrix * c; ${flat ? 'v = viewMatrix * vec4(c.xyz + vec3(position.x * s, 0., -position.y * t), 1.);' : 'v.xy += position.xy * s;'} gl_Position = projectionMatrix * v; }`,
    fragmentShader: 'varying vec2 vQ; varying vec3 vI; uniform float uT, uO; uniform vec3 uC;\n' + SURF.GLSL + 'void main() { float r = length(vQ); if (r > 1.) discard; float n = sF(vQ * 1.7 + vI.xy * 3.1 + uT * .03); float a = smoothstep(1., .1, r + (n - .5) * .7) * (.45 + .8 * n) * uO; gl_FragColor = vec4(uC, a);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n }' });
    const o = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), m, n); o.frustumCulled = false; group.add(o); return o; };
  const PUFF = 9, smoke = chimneys.length ? soft(chimneys.length * PUFF, lin(0xa8a49c), LOOK.smoke * 2.2, false) : null; if (smoke) smoke.renderOrder = 3;
  const rim = (n, p) => Array.from({ length: n }, (_, i) => { const a = (i + .5) / n * PI * 2, r = KO.r + p; return [KO.x + Math.cos(a) * r, KO.z + Math.sin(a) * r, 5.5]; }).filter(([x, z]) => G.reach(x, z) > -4);
  const MIST = KO ? rim(16, 2) : [[-3, 1, 4.6], [-4, 6, 5.5], [-3, 11, 5], [-9, 4, 7], [3, -4, 5], [10, -4.6, 6], [17, -6.5, 5], [26, -11.5, 7], [36, -10.5, 7], [-1, -4, 5], [11.2, 5.8, 2.7]]; // letzter Eintrag: Hohlweg
  const mist = soft(MIST.length * 2, lin(0xb9b4a6), LOOK.mistSheets, true), mistY = MIST.map(([x, z]) => ground(x, z)); mist.renderOrder = 2; let shafts;
  yield; { // Lichtbahnen: schmale Bänder entlang der Sonnenrichtung, quer zur Kamera gestellt
    const S = KO ? rim(30, .5).map(([x, z], i) => [x, z, .8 + i % 3 * .25]) : [[-1.2, 1.2, 1.1], [.2, 3.4, .7], [-.6, 5.6, 1.4], [1, 7.6, .8], [-.2, 9.6, 1.2], [1.2, 12, .9], [4.4, -1.6, 1], [8.2, -1.4, 1.3], [12.6, -1.2, .9], [16, -1, 1.2]], pos = [], uv = [], w = [];
    S.forEach(([x, z, k], i) => { const y = ground(x, z) - .1, L = 7 + i % 3; for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { pos.push(x + TOSUN.x * L * v, y + TOSUN.y * L * v, z + TOSUN.z * L * v); uv.push(u, v); w.push(k * (1 - v * .35), i); } });
    yield; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aS', new THREE.Float32BufferAttribute(w, 2));
    yield; const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: TIME, uK: { value: 1 } }, vertexShader: `attribute vec2 aS; varying vec2 vU; varying float vI; void main() { vU = uv; vI = aS.y; vec4 p = viewMatrix * vec4(position, 1.); vec3 d = mat3(viewMatrix) * ${SUNV}; p.xyz += normalize(cross(d, normalize(p.xyz))) * uv.x * aS.x; gl_Position = projectionMatrix * p; }`,
      fragmentShader: `varying vec2 vU; varying float vI; uniform float uT, uK;\n${SURF.GLSL} void main() { float e = 1. - vU.x * vU.x; float a = e * e * smoothstep(0., .25, vU.y) * smoothstep(1., .45, vU.y) * (.35 + .65 * sN(vec2(vU.x * 2.3 + vI * 7., vI + uT * .05))) * (.5 + .7 * sN(vec2(vI * 3.7, uT * .07))); gl_FragColor = vec4(${v3(lin(0xffd9a0))} * a * uK * ${fl(LOOK.shafts)}, 1.); }` });
    shafts = new THREE.Mesh(g, m); shafts.frustumCulled = false; shafts.renderOrder = 4; shafts.name = 'lichtbahnen'; group.add(shafts);
  }
  const CROWS = 28, body = geoOf(g => { K.add(g, 'cone', P.black, [0, 0, -.02], [.09, .34, .09], [-PI / 2, 0, 0]); K.add(g, 'rock', P.black, [0, .02, .16], [.1, .09, .12]); K.add(g, 'cone', P.ironDark, [0, .01, .25], [.035, .1, .035], [PI / 2, 0, 0]); });
  const wing = tri([0, 0, .1, .26, 0, .1, 0, 0, -.1, .26, 0, .1, .22, 0, -.13, 0, 0, -.1, .26, 0, .1, .52, 0, -.06, .22, 0, -.13]);
  const birds = new THREE.InstancedMesh(body, lambert(), CROWS), wings = new THREE.InstancedMesh(wing, new THREE.MeshStandardMaterial({ color: K.lin(P.black), roughness: .7, side: THREE.DoubleSide }), CROWS * 2);
  yield; for (const m of [birds, wings]) { m.frustumCulled = false; m.count = 0; m.castShadow = true; group.add(m); }


  // ---------- Bewegung ----------
  yield; for (const m of [fire, smoke, birds, wings]) if (m) m.name = 'regung'; // bewegt sich: gehört nicht ins stehende Landschaftsbild (view.js)
  let lastT = 0, crowsNow = 0, out = null;
  const setM = (m, i, x, y, z, rx, ry, rz, sx, sy, sz) => { dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, rz); dummy.scale.set(sx, sy, sz); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); };
  dummy.rotation.order = 'YXZ';
  const NONE = {};
  const update = (time, o = NONE) => {
    if (fresh && group.parent) { let sc = group; while (sc.parent) sc = sc.parent; sc.environment = out.env = fresh; fresh = null; } // Himmelsfoto kommt nach
    const dt = clamp(time - lastT, 0, .1), t = calm ? 0 : time; lastT = time; TIME.value = t % 6283.185;
    const sw = o.sway === true ? 1 : +o.sway || 0; SWAY.value += ((calm ? 0 : clamp(sw, 0, 1)) - SWAY.value) * Math.min(1, dt * 1.5);
    const want = Math.min(CROWS, o.crows === true ? 14 : +o.crows || 0); crowsNow += clamp(want - crowsNow, -dt * 14, dt * 14);
    for (let i = 0; i < flames.length; i++) { const f = flames[i], a = Math.sin(t * 11 + i * 2.3) * .5 + Math.sin(t * 17.3 + i) * .5, h = .3 + a * .05; setM(fire, i * 2, f.x + a * .012, f.y + h * .3, f.z, a * .12, i, a * .1, .13, h, .13); setM(fire, i * 2 + 1, f.x - .03, f.y + h * .2, f.z + .03, 0, i, a * .08, .12, h * .55, .12); }
    if (fire) fire.instanceMatrix.needsUpdate = true;
    for (let j = 0; j < chimneys.length; j++) for (let i = 0; i < PUFF; i++) { const p = chimneys[j], q = (t * .075 + i / PUFF + j * .37) % 1, s = (.16 + q * .75) * Math.min(1, (1 - q) * 3.5, q * 9); setM(smoke, j * PUFF + i, p.x + q * q * 2 + Math.sin(q * 7 + j + i) * .1, p.y + q * 3.6, p.z - q * .5, i, q * 2 + i, j, s, s * .85, s); }
    if (smoke) smoke.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < MIST.length * 2; i++) { const k = i >> 1, p = MIST[k], u = i & 1, w = p[2] < 3 ? .5 : 1; setM(mist, i, p[0] + (Math.sin(t * .07 + i * 1.7) * 1.2 + u) * w, mistY[k] + (.5 + u * .55) * w, p[1] + (Math.cos(t * .05 + i) * .7 - u) * w * w, 0, 0, 0, p[2], 1, p[2] * (w < 1 ? .42 : .7)); }
    mist.instanceMatrix.needsUpdate = true;
    const cr = KO && out && out.focus ? out.focus : null; const n = Math.ceil(crowsNow - .001); birds.count = n; wings.count = n * 2;
    for (let i = 0; i < n; i++) {
      const a = t * (.5 + (i % 5) * .06) + i * 1.7, r = 1.8 + (i % 4) * .9, cx = (cr ? cr.x : 0) - .4 + (i % 3) * 1.1, cz = (cr ? cr.z : 0) + 2.5 + (i * 37 % 60) / 6, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r * .8, y = 3.3 + (i % 6) * .35 + Math.sin(a * 2) * .3, ry = Math.atan2(-Math.sin(a), Math.cos(a) * .8), s = .85 + (i % 3) * .1;
      const flap = calm ? .25 : Math.sin(t * 9 + i * 2) * .6 * (Math.sin(t * .7 + i) > -.2 ? 1 : .25) + .15;
      setM(birds, i, x, y, z, 0, ry, .25, s, s, s); setM(wings, i * 2, x, y, z, 0, ry, .25 + flap, s, s, s); setM(wings, i * 2 + 1, x, y, z, 0, ry, .25 - flap, -s, s, s);
    }
    if (n) birds.instanceMatrix.needsUpdate = wings.instanceMatrix.needsUpdate = true;
    for (const p of parts) if (p.update) p.update(t, dt, o);
  };
  SURF.load({ mittel: 1024, niedrig: 512 }[ctx.quality] || 2048); out = { group, sun, hemi, env, schaden: (parts.find(p => p.schaden) || {}).schaden, ready: Promise.all([SURF.ready, late]) }; update(0); lap('rest');
    // Koop: Sonne und Schatten auf die betrachtete Seite richten, Krähen kreisen dort am Waldrand
  yield; if (KO) out.lookAt = i => { const [x, z] = G.ZWEI ? [G.ZWEI.x, G.ZWEI.z] : G.toWorld(i, 11, 6.5), [a, b] = G.toWorld(i, G.ZWEI ? 10 : 0, G.ZWEI ? -4 : 6.5); out.focus = { x: a, z: b - 5 }; sun.target.position.set(x, 0, z); sun.position.copy(sun.target.position).addScaledVector(TOSUN, 40); sun.target.updateMatrixWorld(true); sun.updateMatrixWorld(true); };
  group.traverse(o => { if (o !== sun && o !== sun.target) { o.updateMatrix(); o.matrixAutoUpdate = false; } });
  group.updateMatrixWorld(true);
  // Stufen: ultra | hoch | mittel | niedrig. Schattenkarte und Beiwerk, Bäume und Bauten entscheiden selbst
  const setQuality = k => { const n = { ultra: 4096, hoch: 2048, mittel: 2048, niedrig: 1024 }[k]; if (!n) return; if (sun.shadow.mapSize.x !== n) { sun.shadow.mapSize.set(n, n); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } SURF.load({ mittel: 1024, niedrig: 512 }[k] || 2048); shafts.visible = k === 'ultra' || k === 'hoch'; for (const p of parts) if (p.setQuality) p.setQuality(k); };
  return Object.assign(out, { flut, mood: night => { nacht = Math.min(1, night); gridTon(); for (const p of parts) if (p.materials && p.materials.lampe) p.materials.lampe.color.setScalar(.22 + 1.1 * Math.min(1, night * 2.5)); shafts.material.uniforms.uK.value = 1 - .75 * night; mist.material.uniforms.uO.value = LOOK.mistSheets * (1 - .35 * night); }, fog: { color: lin(LOOK.haze), near: LOOK.fogNear, far: LOOK.fogFar }, sky: lin(LOOK.haze), update, setQuality, setGrid: v => { gridArt = v; grid.visible = !!v; gridTon(); }, gridAt: a => { umkreis.uA.value.fromArray(a); } });
};
});
