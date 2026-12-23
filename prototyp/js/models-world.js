// Welt: Gelände, Wald, Bach, Felsen, Burg, Dorf, Licht. Farben nur aus K.PAL (Mischungen daraus), Formen aus js/kit.js.
// G.M.world() → { group, sun, hemi, fog:{color,near,far}, sky, update(t,{crows,sway}), setGrid(bool) }
//  - sun.target und hemi liegen in group; sky und fog.color sind Zahlen (0xrrggbb)
//  - crows: Anzahl oder true (= 14), sway: 0..1 oder true (= 1); beide werden weich eingeblendet
{
G.M = G.M || {};
const K = G.K, P = K.PAL, PI = Math.PI;
const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();

// ========== STIMMUNG: alle Licht- und Nebelwerte an einer Stelle ==========
const LOOK = {
  haze: mix(P.linen, P.iron, .5),       // Nebel- und Himmelsfarbe
  fogNear: 32, fogFar: 82,              // Entfernungsnebel, gerechnet ab Kamera
  skyLight: 0xb9c6d2, groundLight: 0x7a7468, hemi: .72,
  sunColor: 0xf4dfc4, sun: .92, sunFrom: [-13, 10, -5.5], // Richtung, aus der die Sonne scheint (links hinter dem Wald, tief)
  forestHaze: .62, hollowHaze: .3, streamHaze: .16,       // Bodendunst: Waldrand, Hohlweg, Bach
  mistSheets: .2, smoke: .2,           // Deckkraft der ziehenden Nebelschwaden und der Rauchsäulen
  ghostLight: .9,                       // fahles Licht vor dem Kapellenfenster
  contour: .17, grid: .34,              // Stärke der Höhenlinien und des Rasters
};

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Im Bild und auf dem Feld exakt G.height; erst weit draußen steigt das Land an und schließt den Horizont.
const ground = (x, z) => G.height(x, z) + smooth(-15, -40, z) * 7 + smooth(-17, -38, x) * 4;
// Hauptweg: Wald, Furt, Hohlweg zwischen den Hügeln, am Felsen vorbei, Burgtor. Zweiter Pfad stößt am Bach dazu.
const pathZ = x => 4.6 + Math.sin(x * .5) * .35 * smooth(21, 17, x) + 1.05 * Math.exp(-(((x - 13.6) / 1.5) ** 2)) - .1 * smooth(17, 21, x);
const path2Z = x => pathZ(x) + 3.1 * smooth(7.6, -1, x) + Math.sin(x * .9) * .25 * smooth(7.6, 5, x);
const pathDist = (x, z) => x > 22.6 ? 9 : Math.min(Math.abs(z - pathZ(x)), x < 7.6 ? Math.abs(z - path2Z(x)) + .12 : 9);
const LANE = [[30.6, 10.4], [31, 6.5], [31, 2.5], [30, -2.2], [26, -3.4], [22, -3.2], [19.4, -5.2]]; // Dorfstraße
const segDist = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
const laneDist = (x, z) => { let d = 9; for (let i = 1; i < LANE.length; i++) d = Math.min(d, segDist(x, z, LANE[i - 1], LANE[i])); return d; };
const WALL = [[22.2, -.5], [25.4, -1.6], [29, -.2], [29.3, 8.4], [25.8, 10], [22.2, 9.4]];
const inYard = (x, z) => { let c = false; for (let i = 0, j = 5; i < 6; j = i++) { const a = WALL[i], b = WALL[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const nearCastle = (x, z) => x > 21.2 && x < 30 && z > -2.4 && z < 10.8;
const FIELDS = [[34.6, 11.6, 6, 4.4, .12], [17.6, -8.6, 3.6, 4.6, -.25], [39, -1.5, 4, 5, .1], [29.8, -11.6, 4, 2.6, .3]]; // x, z, Breite, Tiefe, Drehung
const fieldAt = (x, z) => FIELDS.some(f => { const c = Math.cos(f[4]), s = Math.sin(f[4]), dx = x - f[0], dz = z - f[1]; return Math.abs(dx * c - dz * s) < f[2] / 2 + .2 && Math.abs(dx * s + dz * c) < f[3] / 2 + .2; });
//        x, z, Drehung, Länge, Breite, Rauch
const HOUSES = [[20.2, -3.7, .25, 1.9, 1.35, 1], [23.4, -5.4, -.2, 2.2, 1.45, 0], [26.2, -5.8, .5, 1.8, 1.3, 1], [21.4, -7.6, 1.3, 1.7, 1.25, 0], [32.4, -3.4, 1.2, 2.1, 1.45, 0],
  [32.9, .8, 1.75, 2, 1.4, 1], [32.8, 4.8, 1.4, 1.9, 1.35, 0], [35.8, 2.6, .3, 2.2, 1.5, 0], [35.4, -5.8, -.4, 1.9, 1.35, 0]];
const CHURCH = [29.3, -7.2, .18];
const built = (x, z, m) => HOUSES.some(h => Math.hypot(x - h[0], z - h[1]) < m) || Math.hypot(x - CHURCH[0], z - CHURCH[1]) < m + 1;

// ---------- Werkzeug ----------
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
  K.bake(root); const m = root.children.find(o => o.material === K.bodyMat); m.geometry.computeVertexNormals(); return m;
};
const geoOf = build => { const g = new THREE.Group(); build(g); return fuse(g).geometry; };

// ---------- Materialien: matt wie K.bodyMat, dazu feine Körnung, Mauerfugen, Höhenlinien und Bodendunst nach Weltposition ----------
const TIME = { value: 0 }, SWAY = { value: 0 }, BREEZE = { value: 1 }, fl = v => (+v).toFixed(3);
const WIND = `{ vec4 ip = instanceMatrix * vec4(0., 0., 0., 1.); float e = smoothstep(-9., -1.5, ip.x) * (1. - smoothstep(4., 9., ip.x)), k = max(0., transformed.y - .5);
  float a = uBreeze * (.006 * sin(uT * 1.1 + ip.x * .8 + ip.z * .5) + uSway * e * (.05 * sin(uT * 2.3 + ip.z * 1.7) + .03 * sin(uT * 3.7 + ip.x * 2.)));
  transformed.x += a * k * k; transformed.z += a * .5 * k * k; }`;
const BODY = {
  land: `float n = fbm(vW.xz * 1.3), n2 = vn(vW.xz * 8.), n3 = vn(vW.xz * 23.); diffuseColor.rgb *= .70 + .34 * n + .16 * n2 + .14 * n3;
    float inF = smoothstep(-.6, .4, vW.x) * smoothstep(21.8, 20.6, vW.x) * smoothstep(-.8, .3, vW.z) * smoothstep(9.8, 8.7, vW.z);
    float hy = vW.y / .4, fw = fwidth(hy), cl = 1. - smoothstep(fw * .6, fw * 1.7, abs(fract(hy - .5) - .5)); diffuseColor.rgb *= 1. - cl * ${fl(LOOK.contour)} * inF * (1. - smoothstep(.25, .6, fw));`,
  stone: `vec3 fn = normalize(cross(dFdx(vW), dFdy(vW))); vec2 sp = abs(fn.y) > .6 ? vW.xz * vec2(1., .6) : vec2(vW.x + vW.z, vW.y); // liegende Flächen bekommen Platten
    float row = floor(sp.y / .17); vec2 bp = vec2(sp.x / .36 + mod(row, 2.) * .5, sp.y / .17), bf = abs(fract(bp) - .5); float mort = max(smoothstep(.43, .49, bf.x), smoothstep(.38, .48, bf.y));
    diffuseColor.rgb *= (.82 + .34 * h1(floor(bp))) * (1. - .3 * mort) * (.86 + .42 * fbm(vW.xz * .8 + vW.y));`,
  prop: 'diffuseColor.rgb *= .80 + .36 * vn(vW.xz * 8. + vW.y * 7.);',
  tree: 'diffuseColor.rgb *= .78 + .42 * vn(vW.xz * 5. + vW.y * 4.);',
  water: 'float r1 = vn(vec2(vW.x * 6., vW.z * 2.4 - uT * 1.1)), r2 = vn(vec2(vW.x * 11. + 4., vW.z * 5. - uT * 1.8)); diffuseColor.rgb *= .72 + .34 * r1 + .22 * smoothstep(.45, .95, r1 * .55 + r2 * .5);',
};
// Der Bodendunst nimmt immer die aktuelle Nebelfarbe der Szene; ohne scene.fog entfällt er.
const land = (mat, kind, wind = false) => {
  mat.onBeforeCompile = s => {
    s.uniforms.uT = TIME; s.uniforms.uSway = SWAY; s.uniforms.uBreeze = BREEZE;
    s.vertexShader = 'varying vec3 vW; uniform float uT, uSway, uBreeze;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (wind ? WIND : '')).replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wq = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        wq = instanceMatrix * wq;
      #endif
      vW = (modelMatrix * wq).xyz;`);
    s.fragmentShader = `varying vec3 vW; uniform float uT;
      float h1(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.y * 7.31); }
      float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p) { return vn(p) * .5 + vn(p * 2.3) * .3 + vn(p * 5.1) * .2; }
    ` + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + BODY[kind]).replace('#include <fog_fragment>', `
      #ifdef USE_FOG
      float mi = (smoothstep(1.5, -13., vW.x) + smoothstep(-2., -19., vW.z) * smoothstep(40., 14., vW.x)) * ${fl(LOOK.forestHaze)} + smoothstep(-6., -22., vW.z) * .3;
      vec2 hw = (vW.xz - vec2(9.6, 4.7)) / vec2(4.2, 1.5); mi += ${fl(LOOK.hollowHaze)} * exp(-dot(hw, hw)) * smoothstep(.75, -.05, vW.y);
      float bw = (vW.x - 4.6) / 2.6; mi += ${fl(LOOK.streamHaze)} * exp(-bw * bw) * smoothstep(.5, -.3, vW.y);
      mi *= .5 + fbm(vW.xz * .2 + vec2(uT * .035, uT * .01)); mi *= mix(1., .35, smoothstep(1.2, 5.5, vW.y - max(0., -15. - vW.z) * .25));
      gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, clamp(mi, 0., .85));
      #endif
      #include <fog_fragment>`);
  };
  mat.customProgramCacheKey = () => 'welt-' + kind + wind; return mat;
};
const lambert = o => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
const windDepth = () => { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = s => { s.uniforms.uT = TIME; s.uniforms.uSway = SWAY; s.uniforms.uBreeze = BREEZE; s.vertexShader = 'uniform float uT, uSway, uBreeze;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + WIND); }; m.customProgramCacheKey = () => 'welt-tiefe'; return m; };

G.M.world = () => {
  const rng = G.mulberry(4711), rr = (a, b) => a + rng() * (b - a);
  const group = new THREE.Group(); group.name = 'welt';
  const calm = !!(globalThis.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  BREEZE.value = calm ? 0 : 1; TIME.value = SWAY.value = 0;

  // ---------- Gelände ----------
  const axis = (a, i0, i1, b, fine, far) => { const o = []; for (let v = a; v < i0 - .01; v += far) o.push(v); for (let v = i0; v < i1 - .01; v += fine) o.push(v); for (let v = i1; v <= b; v += far) o.push(v); return o; };
  const xs = axis(-40, -4, 30, 65, .25, 1), zs = axis(-44, -3, 17, 32, .25, 1), nx = xs.length, nz = zs.length;
  // Netzpunkte leicht versetzt (Höhe an der versetzten Stelle exakt), sonst zeigen die Hänge Streifen im Rastermaß
  const vx = new Float32Array(nx * nz), vz = new Float32Array(nx * nz), hs = new Float32Array(nx * nz);
  for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { const a = i && i < nx - 1 ? Math.min(xs[i + 1] - xs[i], xs[i] - xs[i - 1]) * .62 : 0, b = j && j < nz - 1 ? Math.min(zs[j + 1] - zs[j], zs[j] - zs[j - 1]) * .62 : 0; vx[k] = xs[i] + (rng() - .5) * a; vz[k] = zs[j] + (rng() - .5) * b; hs[k] = ground(vx[k], vz[k]); }
  // Herbstgras: Palette ins Graue gezogen
  const C = h => new THREE.Color(h), low = C(mix(P.grassLow, P.stoneDark, .3)), mid = C(mix(P.grass, P.stone, .3)), high = C(mix(P.grassHigh, P.stone, .32)), dry = C(mix(P.grassHigh, P.linen, .5)), steep = C(P.mud), way = C(mix(P.path, P.wool, .15)), rut = C(mix(P.path, P.mud, .7)),
    bank = C(mix(P.mud, P.water, .4)), needle = C(mix(P.pineDark, P.mud, .3)), soil = C(mix(P.mud, P.leatherDark, .35)), yard = C(mix(P.path, P.stoneDark, .5)), c = new THREE.Color();
  // weiches Rauschen, damit die Hügel fleckig statt kuppelglatt wirken
  const ph = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
  const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = smooth(0, 1, x - i), v = smooth(0, 1, z - j); return (ph(i, j) * (1 - u) + ph(i + 1, j) * u) * (1 - v) + (ph(i, j + 1) * (1 - u) + ph(i + 1, j + 1) * u) * v; };
  const earth = (x, z) => noise(x * .85 + 7, z * 1.05) * .65 + noise(x * 2.3, z * 2.6 + 3) * .35; // > .6: kahle, erdige Stellen
  const tone = (x, z, y, sl) => {
    const wob = (noise(x * 2.4, z * 2.4) - .5) * .5, n = noise(x * .55 + 20, z * .7), e = earth(x, z);
    c.copy(low).lerp(mid, smooth(-.35, .3, y + (n - .5) * .5)).lerp(high, smooth(.45, 1.5, y + (n - .5) * .9) * .9).lerp(dry, smooth(1.3, 2.4, y + (n - .5) * .8));
    c.lerp(steep, clamp(smooth(.7, 1.4, sl) * .55 + smooth(.56, .72, e) * (.35 + .4 * smooth(.2, .8, sl)), 0, .8));
    const d = pathDist(x, z) + wob; c.lerp(way, (1 - smooth(.3, .75, d)) * .8); if (Math.abs(Math.abs(d) - .24) < .1 && x < 22) c.lerp(rut, .5);
    c.lerp(way, (1 - smooth(.3, .7, laneDist(x, z) + wob)) * .7);
    if (inYard(x, z)) c.lerp(yard, .85); else if (nearCastle(x, z)) c.lerp(steep, .35);
    if (built(x, z, 1.5)) c.lerp(steep, .45);
    if (fieldAt(x, z)) c.lerp(soil, .85);
    c.lerp(bank, (1 - smooth(.45, 1.05, Math.abs(x - G.streamX(z)) + wob * .6)) * .9);
    const wood = Math.max(smooth(1.4, -1.6, x + wob * 2), smooth(-1.1, -3.6, z + wob * 2) * smooth(19, 15.5, x), smooth(-13, -16, z)); c.lerp(needle, wood * .85 * (d < .5 ? .5 : 1));
    return c;
  };
  const pos = [], col = [];
  const face = (ax, ay, az, bx, by, bz, cx, cy, cz) => {
    pos.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az, sl = Math.hypot(uy * vz - uz * vy, ux * vy - uy * vx) / Math.abs(uz * vx - ux * vz);
    tone((ax + bx + cx) / 3, (az + bz + cz) / 3, (ay + by + cy) / 3, sl); const f = rr(.95, 1.05);
    for (let i = 0; i < 3; i++) col.push(c.r * f, c.g * f, c.b * f);
  };
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, d = a + nx, e = d + 1, f = (p, q, r) => face(vx[p], hs[p], vz[p], vx[q], hs[q], vz[q], vx[r], hs[r], vz[r]);
    if ((i + j) % 2) { f(a, d, b); f(b, d, e); } else { f(a, d, e); f(a, e, b); }
  }
  const landGeo = tri(pos); landGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const terrain = new THREE.Mesh(landGeo, land(lambert({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), 'land')); terrain.receiveShadow = terrain.castShadow = true; terrain.name = 'gelaende'; group.add(terrain);

  // ---------- Raster: genau eine Linie je Kante, nur an bebaubaren Feldern, dem Gelände angeschmiegt ----------
  const gv = [], BR = .02, lift = (x, z) => gv.push(x, G.height(x, z) + .045, z);
  const strip = (x0, z0, x1, z1) => { lift(x0, z0); lift(x0, z1); lift(x1, z0); lift(x1, z0); lift(x0, z1); lift(x1, z1); };
  const cut = i => BR + (1 - 2 * BR) * i / 4; // Kanten enden vor dem Kreuzungspunkt, damit sich nichts überlagert
  for (let q = 0; q <= G.CFG.W; q++) for (let r = 0; r <= G.CFG.H; r++) {
    if (G.canBuild(q, r) || G.canBuild(q, r - 1)) for (let i = 0; i < 4; i++) strip(q + cut(i), r - BR, q + cut(i + 1), r + BR);
    if (G.canBuild(q, r) || G.canBuild(q - 1, r)) for (let i = 0; i < 4; i++) strip(q - BR, r + cut(i), q + BR, r + cut(i + 1));
    if (G.canBuild(q, r) || G.canBuild(q - 1, r) || G.canBuild(q, r - 1) || G.canBuild(q - 1, r - 1)) strip(q - BR, r - BR, q + BR, r + BR);
  }
  const grid = new THREE.Mesh(tri(gv), new THREE.MeshBasicMaterial({ color: mix(P.linen, P.bone, .7), transparent: true, opacity: LOOK.grid, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  grid.visible = false; grid.renderOrder = 1; group.add(grid);

  // ---------- Bach ----------
  const wv = [], wc = [], w0 = C(mix(mix(P.water, P.mud, .3), P.pineDark, .35)), wy = z => ground(G.streamX(z), z) + .17;
  for (let z = -34; z < 30; z += .3) {
    const z2 = z + .3, a = G.streamX(z), b = G.streamX(z2), y0 = wy(z), y1 = wy(z2);
    wv.push(a - .6, y0, z, b - .6, y1, z2, a + .6, y0, z, a + .6, y0, z, b - .6, y1, z2, b + .6, y1, z2); for (let i = 0; i < 6; i++) wc.push(w0.r, w0.g, w0.b);
  }
  const wg = tri(wv); wg.setAttribute('color', new THREE.Float32BufferAttribute(wc, 3));
  const water = new THREE.Mesh(wg, land(lambert(), 'water')); water.receiveShadow = true; group.add(water);

  // ---------- Instanzen ----------
  const dummy = new THREE.Object3D(), tint = new THREE.Color();
  const inst = (geo, mat, list, shadow, sink = 0) => {
    const m = new THREE.InstancedMesh(geo, mat, list.length); m.frustumCulled = false; m.castShadow = !!shadow; m.receiveShadow = true;
    list.forEach((o, i) => { dummy.position.set(o.x, (o.y ?? ground(o.x, o.z)) - sink * o.s, o.z); dummy.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); dummy.scale.set(o.s * (o.w || 1), o.s * (o.h || 1), o.s * (o.w || 1)); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); m.setColorAt(i, o.hex !== undefined ? tint.setHex(o.hex) : tint.setRGB(...o.c)); });
    group.add(m); return m;
  };

  // ---------- Wald ----------
  const fir = (n, r, h, y0, sk = SKIRT) => geoOf(g => {
    K.add(g, 'taper', mix(P.bark, P.cloth, .5), [0, y0 / 2 + .1, 0], [.2, y0 + .5, .2]);
    for (let i = 0; i < n; i++) { const t = i / (n - 1), w = r * (1 - t * .74), lh = h / n * 1.75; K.add(g, sk, mix(P.pineDark, mix(P.pine, P.moss, .3), .1 + t * .8), [Math.sin(i * 2.4) * .03, y0 + (h - lh) * t, Math.cos(i * 2.4) * .03], [w * 2, lh, w * 2], [Math.sin(i * 1.7) * .07, i * 1.1, Math.cos(i * 1.7) * .07]); }
  });
  const limb = (g, a, b, r, hex) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), m = K.add(g, 'taper', hex, [0, 0, 0], [r * 2, d.length(), r * 2]); m.position.copy(A).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); };
  const deadTree = geoOf(g => {
    const w = mix(P.cloth, P.boneDark, .35); limb(g, [0, -.2, 0], [.1, 1.5, .04], .13, w); limb(g, [.1, 1.4, .04], [-.05, 2.7, .1], .085, w); limb(g, [-.05, 2.6, .1], [.12, 3.5, .02], .05, w);
    for (const [y, a, l] of [[1.1, .3, .7], [1.5, 2.5, .95], [1.9, 4.3, .8], [2.3, 1.2, .6], [2.7, 3.4, .5]]) { const x = Math.cos(a) * l, z = Math.sin(a) * l; limb(g, [.03, y, .05], [x, y + l * .55, z], .045, w); limb(g, [x * .6, y + l * .33, z * .6], [x * .8 - z * .3, y + l * .85, z * .8 + x * .3], .025, w); }
  });
  const kinds = [[], [], [], []];
  for (let gz = -40; gz < 28; gz += 1.02) for (let gx = -36; gx < 60; gx += 1.02) {
    const x = gx + rr(-.42, .42), z = gz + rr(-.42, .42), e = Math.sin(z * 1.3) * .3 + Math.sin(z * .47 + 1) * .3, e2 = Math.sin(x * .9) * .35 + Math.sin(x * .37 + 2) * .4, roll = rng(), a = rng(), b = rng(), f = rng(), s0 = rng();
    const left = x < -.75 + e && x < -.75 - Math.max(0, z - 9) * .9, back = z < -2.2 + e2 && x < 16.6 - Math.max(0, -3 - z) * .15, far = z < -15 + e2, right = x > 44 + e && z < 12;
    if (!(left || back || far || right) || Math.abs(x - G.streamX(z)) < .85 || (x > -7 && pathDist(x, z) < .75) || fieldAt(x, z)) continue;
    const out = Math.max(-16 - x, -15 - z, x - 40, z - 16, 0); if (roll < .1 + Math.min(.6, out * .045)) continue;
    const edge = left && x > -2.4 || back && z > -3.6, s = (edge ? .72 + s0 * .4 : .9 + s0 * .55) * (out > 8 ? 1.3 : 1), sh = .72 + f * .5;
    kinds[a < .07 ? 3 : a < .42 ? 0 : a < .8 ? 1 : 2].push({ x, z, s, w: .85 + b * .35, h: .88 + f * .3, ry: b * 6.3, rx: (a - .5) * .09, rz: (b - .5) * .09, c: a < .07 ? [sh, sh, sh] : [sh * (1 + b * .1), sh, sh * (.88 + a * .15)] });
  }
  const treeMat = land(lambert({ side: THREE.DoubleSide }), 'tree', true), treeDepth = windDepth();
  [[6, .95, 4, .7], [7, .68, 4.6, .8], [4, .85, 2.7, .35], null].forEach((a, i) => {
    const near = o => o.x > -11 && o.x < 20 && o.z > -8 && o.z < 13; // nur Bäume nahe am Feld werfen Schatten
    inst(a ? fir(...a) : deadTree, treeMat, kinds[i].filter(near), true, .06).customDepthMaterial = treeDepth; inst(a ? fir(a[0] - 1, a[1], a[2], a[3], SKIRT_FAR) : deadTree, treeMat, kinds[i].filter(o => !near(o)), false, .06);
  });

  // ---------- Gestrüpp, Gras, Steine ----------
  const free = (x, z, m) => Math.abs(x - G.streamX(z)) > .7 && pathDist(x, z) > m && laneDist(x, z) > m && !nearCastle(x, z) && !built(x, z, 1.5) && !fieldAt(x, z) && !G.ROCKS.some(k => Math.hypot(x - k[0] - .5, z - k[1] - .5) < .6);
  const blade = geoOf(g => { for (let i = 0; i < 6; i++) { const a = i * 1.05; K.add(g, new THREE.ConeGeometry(.5, 1, 3), i % 2 ? 0xffffff : 0xd0d0d0, [Math.cos(a) * .06, .09, Math.sin(a) * .06], [.04, .19 + (i % 3) * .05, .04], [Math.sin(a) * .45, 0, -Math.cos(a) * .45]); } });
  const grass = [], bush = [], stones = [];
  for (let i = 0; i < 5200; i++) { const x = rr(-1, 36), z = rr(-3, 15), f = rng(), v = rng(), y = G.height(x, z), e = earth(x, z); if (!free(x, z, .5) || e > .58 + f * .1 || noise(x * 1.3, z * 1.3 + 40) < .28 + f * .35) continue; grass.push({ x, z, ry: f * 6, s: .6 + f * .6, hex: mix(P.grass, y > .7 ? P.straw : P.grassHigh, .2 + v * .55) }); }
  for (let i = 0; i < 80; i++) { const z = -26 + rng() * 40, x = G.streamX(z) + (rng() < .5 ? -1 : 1) * rr(.62, .85); grass.push({ x, z, ry: rng() * 6, s: rr(1, 1.7), h: 1.3, hex: mix(P.straw, P.moss, rng() * .8) }); }
  for (let i = 0; i < 160; i++) { const fr = i % 3, x = fr ? rr(-4, 38) : rr(-1.4, 16.5), z = fr ? rr(9.8, 16) : rr(-2, -1.1); if (!free(x, z, .7)) continue; bush.push({ x, z, ry: rng() * 6, s: rr(.3, .6), h: rr(.6, .9), hex: mix(mix(P.moss, P.grassLow, rng()), P.leather, rng() * .45) }); }
  for (let i = 0; i < 420; i++) { const s = i < 70, z = rr(-2.5, 13), x = s ? G.streamX(z) + (rng() < .5 ? -1 : 1) * rr(.4, .8) : rr(0, 21), a = rng(), b = rng(); if (!s && (!free(x, z, .4) || (earth(x, z) < .5 && a < .8))) continue; stones.push({ x, z, ry: a * 6, rx: b, s: .07 + a * a * .2, h: .7, hex: mix(P.stone, P.stoneDark, b) }); }
  for (const [o, s] of [[-.45, .3], [-.12, .34], [.22, .3], [.5, .28]]) stones.push({ x: G.streamX(pathZ(5.2)) + o, z: pathZ(5.2) + o * .3, y: ground(G.streamX(4.7), 4.7) + .16, ry: o * 9, s, h: .5, hex: P.stone }); // Trittsteine in der Furt
  inst(blade, land(lambert(), 'prop'), grass, false);
  inst(geoOf(g => { K.add(g, 'rock', 0xffffff, [0, .35, 0], [1, .9, 1]); K.add(g, 'rock', 0xdddddd, [.45, .25, .15], [.75, .65, .7], [1, 2, 0]); K.add(g, 'rock', 0xcccccc, [-.4, .24, -.1], [.7, .6, .75], [0, 1, 1]); K.add(g, 'cone', 0xbbbbbb, [.1, .7, 0], [.12, .7, .12], [.3, 0, .4]); K.add(g, 'cone', 0xbbbbbb, [-.25, .65, .1], [.12, .6, .12], [-.2, 0, -.4]); }), land(lambert(), 'prop'), bush, true, .05);
  inst(geoOf(g => K.add(g, 'rock', 0xffffff)), land(lambert(), 'prop'), stones, false);

  // ---------- Feste Bauten: Gemauertes in einem Netz, alles Übrige in einem zweiten ----------
  const S = new THREE.Group(), masonry = new Set(), rock = t => mix(P.stone, P.stoneDark, t), stone = t => { const h = mix(P.stone, P.stoneDark, Math.round(t * 20) / 20); masonry.add(h); return h; };
  const at = (x, z, ry = 0) => { const g = K.node(S, '', [x, ground(x, z), z]); g.rotation.y = ry; return g; };
  G.ROCKS.forEach(([q, r], i) => {
    const g = at(q + .5, r + .5, i * 2.1), moss = mix(P.stone, P.moss, .55);
    K.add(g, 'rock', rock(.11), [0, .3, 0], [1.0, 1.15, .95], [.3, i, .2]); K.add(g, 'rock', rock(.36), [.28, .12, .24], [.6, .62, .55], [1, .4, i]); K.add(g, 'rock', rock(.57), [-.3, .1, .2], [.52, .5, .56], [.2, 1, .8]); K.add(g, 'rock', rock(.42), [-.18, .14, -.3], [.6, .66, .5], [.7, 0, .4]); K.add(g, 'rock', moss, [.06, .72, -.04], [.55, .26, .5], [.1, .5, .15]);
  });

  // Burg
  const Y = G.height(25, 4.5) - .05, TOP = Y + 1.9, tile = mix(P.slate, P.rust, .3), cloth = mix(P.blood, P.cloth, .5);
  const merlons = (x0, z0, x1, z1, y, n, w = .2, d = .16) => { const a = Math.atan2(x1 - x0, z1 - z0); for (let i = 0; i < n; i++) { const t = (i + .5) / n; K.add(S, 'box', stone(rng() * .4), [x0 + (x1 - x0) * t, y + .13, z0 + (z1 - z0) * t], [d, .28, w], [0, a, 0]); } };
  const wall = (a, b) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), an = Math.atan2(dx, dz), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, ux = dz / L, uz = -dx / L, out = (mx - 25.6) * ux + (mz - 4.4) * uz > 0 ? 1 : -1;
    K.add(S, 'box', stone(.15), [mx, TOP - 1.9, mz], [.46, 3.8, L], [0, an, 0]); K.add(S, 'box', stone(.4), [mx, TOP - 2.1, mz], [.6, 1.0, L], [0, an, 0]); K.add(S, 'box', stone(0), [mx, TOP + .03, mz], [.58, .1, L], [0, an, 0]);
    merlons(a[0] + ux * out * .2, a[1] + uz * out * .2, b[0] + ux * out * .2, b[1] + uz * out * .2, TOP + .06, Math.round(L / .44), .26);
    for (let i = 0; i < L * 3; i++) { const t = rng(), y = TOP - .15 - rng() * 1.6; K.add(S, 'box', stone(rng() * .6), [a[0] + dx * t + ux * out * .23, y, a[1] + dz * t + uz * out * .23], [.06, .1, .15 + rng() * .14], [0, an, 0]); } // einzelne vorstehende Quader
  };
  const tower = (x, z, r, h, roof) => {
    K.add(S, 'cyl', stone(.15), [x, Y + h / 2 - 1, z], [r * 2, h + 2, r * 2]); K.add(S, 'taper', stone(.4), [x, Y + .1, z], [r * 2.7, 1.8, r * 2.7]); K.add(S, 'cyl', stone(0), [x, Y + h + .04, z], [r * 2.35, .22, r * 2.35]);
    if (!roof) for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * PI * 2; K.add(S, 'box', stone(rng() * .4), [x + Math.cos(a) * r * 1.02, Y + h + .27, z + Math.sin(a) * r * 1.02], [.15, .28, .24], [0, -a, 0]); }
    for (const a of [PI * .5, PI, PI * .75]) K.add(S, 'box', P.black, [x + Math.cos(a) * r * .95, Y + h * .72, z + Math.sin(a) * r * .95], [.08, .32, .07], [0, -a, 0]);
    if (roof) { K.add(S, 'cone', tile, [x, Y + h + .14 + roof / 2, z], [r * 2.6, roof, r * 2.6]); K.add(S, 'cyl', P.woodDark, [x, Y + h + roof + .4, z], [.03, .5, .03]); }
  };
  const gN = 3.7, gS = 5.3;
  for (let i = 0; i < 5; i++) wall(WALL[i], WALL[i + 1]); wall(WALL[5], [22.2, gS]); wall([22.2, gN], WALL[0]);
  [[.72, 2.9, 1.5], [.55, 2.6, 0], [.65, 2.7, 1.3], [.62, 2.7, 1.2], [.55, 2.4, 0], [.7, 2.35, 0]].forEach((t, i) => tower(...WALL[i], ...t));
  // Torhaus
  const gx = 22.15, GT = Y + 2.75;
  for (const z of [gN, gS]) { K.add(S, 'box', stone(.1), [gx, Y + .7, z], [1.1, 4.1, .74]); K.add(S, 'box', stone(.45), [gx - .04, Y - .2, z], [1.24, 1.5, .86]); K.add(S, 'box', P.black, [gx - .56, Y + 2.15, z], [.04, .34, .07]); K.add(S, 'box', cloth, [gx - .585, Y + 1.5, z], [.025, .75, .3]); K.add(S, 'box', P.woodDark, [gx - .6, Y + 1.89, z], [.04, .04, .4]); }
  K.add(S, 'box', stone(.05), [gx, Y + 2.1, 4.5], [1.0, 1.3, .92]); K.add(S, 'box', stone(0), [gx, GT + .02, 4.5], [1.28, .14, 2.46]);
  for (const s of [-1, 1]) { merlons(gx + s * .56, gN - .34, gx + s * .56, gS + .34, GT + .08, 6, .24); const z = s < 0 ? gN - .42 : gS + .42; merlons(gx - .5, z, gx + .5, z, GT + .08, 3); K.add(S, 'box', stone(0), [gx - .47, Y + 1.36, 4.5 + s * .35], [.14, .34, .2], [s * .75, 0, 0]); }
  K.add(S, 'box', P.black, [gx + .2, Y + .6, 4.5], [.6, 1.9, .88]);
  for (let i = 0; i < 5; i++) K.add(S, 'box', P.ironDark, [gx - .3, Y + 1.05, 4.18 + i * .16], [.04, .9, .04]); for (const y of [.8, 1.1, 1.4]) K.add(S, 'box', P.ironDark, [gx - .3, Y + y, 4.5], [.04, .04, .82]); // Fallgitter, halb hochgezogen
  for (const s of [-1, 1]) { const g = K.node(S, '', [gx - .56, Y, 4.5 + s * .46]); g.rotation.y = s * .3; K.add(g, 'box', P.wood, [-.28, .3, 0], [.56, 1.5, .06]); for (const y of [0, .75]) K.add(g, 'box', P.ironDark, [-.28, y, 0], [.58, .06, .08]); }
  // Bergfried
  const kx = 26.6, kz = 2.3, kh = 5.6, kw = 2.3, hw = kw / 2;
  K.add(S, 'box', stone(.12), [kx, Y + kh / 2, kz], [kw, kh, kw]); K.add(S, 'box', stone(.4), [kx, Y + .3, kz], [kw + .3, 1.1, kw + .3]); K.add(S, 'box', stone(0), [kx, Y + kh + .05, kz], [kw + .34, .22, kw + .34]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.add(S, 'box', stone(.05), [kx + sx * (hw - .04), Y + kh / 2, kz + sz * (hw - .04)], [.24, kh, .24]);
  for (const s of [-1, 1]) { merlons(kx - hw - .1, kz + s * (hw + .06), kx + hw + .1, kz + s * (hw + .06), Y + kh + .15, 5, .28); merlons(kx + s * (hw + .06), kz - hw - .1, kx + s * (hw + .06), kz + hw + .1, Y + kh + .15, 5, .28); }
  for (const [y, o] of [[1.9, .4], [3.1, -.45], [4.5, .1]]) { K.add(S, 'box', P.black, [kx - hw - .01, Y + y, kz + o], [.06, .4, .12]); K.add(S, 'box', P.black, [kx + o, Y + y, kz + hw + .01], [.12, .4, .06]); }
  K.add(S, PYR, tile, [kx, Y + kh + .85, kz], [kw * .82, 1.4, kw * .82]); K.add(S, 'cyl', P.woodDark, [kx, Y + kh + 1.9, kz], [.05, 1.5, .05]); K.add(S, 'box', cloth, [kx + .34, Y + kh + 2.35, kz], [.66, .32, .025], [0, .15, -.06]);
  // Fachwerkhaus: Balken, Streben, Strohdach mit ausgefransten Bahnen
  const hut = (g, L, B, h, roofH, roofC) => {
    const w = P.woodDark, t = .07, over = .2, half = B / 2 + over, k = roofH / (B / 2), sl = Math.atan(k), len = half / Math.cos(sl) + .04;
    K.add(g, 'box', P.plaster, [0, h / 2, 0], [B, h, L]); K.add(g, 'box', rock(.52), [0, -.2, 0], [B + .1, .7, L + .1]);
    for (const x of [-1, 1]) { for (const z of [-1, 0, 1]) K.add(g, 'box', w, [x * B / 2, h / 2, z * (L / 2 - .02)], [t, h, t + .01]); for (const y of [.18, h * .58, h - .03]) K.add(g, 'box', w, [x * B / 2, y, 0], [t - .01, .06, L]); for (const z of [-1, 1]) K.add(g, 'box', w, [x * B / 2, h * .38, z * L * .27], [t - .02, h * .58, .05], [z * .6, 0, 0]); }
    for (const z of [-1, 1]) { K.add(g, PRISM, P.plaster, [0, h, z * (L / 2 - .05)], [B, roofH * .92, .1]); for (const y of [.18, h * .58, h - .03]) K.add(g, 'box', w, [0, y, z * L / 2], [B, .06, t - .01]); K.add(g, 'box', w, [0, h + roofH * .4, z * L / 2], [.06, roofH * .8, .05]); K.add(g, 'box', w, [0, h + roofH * .38, z * L / 2], [B * .6, .05, .05]); for (const x of [-1, 1]) K.add(g, 'box', w, [x * B * .28, h * .38, z * L / 2], [.05, h * .58, t - .02], [0, 0, x * .5]); }
    for (const x of [-1, 1]) { K.add(g, 'box', roofC, [x * half / 2, h + roofH - k * half / 2 + .05, 0], [len, .13, L + .36], [0, 0, -x * sl]); for (let i = 0; i < 6; i++) { const u = half * (.3 + .45 * rng()); K.add(g, 'box', mix(roofC, i % 2 ? P.straw : P.woodDark, .22), [x * u, h + roofH - k * u + .06, (i - 2.5) / 6 * (L + .3)], [len * .45, .15, (L + .36) / 7], [0, 0, -x * sl]); } }
    K.add(g, 'box', mix(roofC, P.woodDark, .4), [0, h + roofH + .08, 0], [.24, .13, L + .42]);
  };
  const hall = K.node(S, '', [24.7, Y, 7]); hall.rotation.y = 1.25; hut(hall, 2, 1.2, 1.15, 1.0, tile);
  const shed = K.node(S, '', [28.2, Y, 5.4]); hut(shed, 1.6, 1, .75, .75, P.thatch);
  // Kapelle mit Ahnengruft: der Giebel mit dem fahl leuchtenden Fenster zeigt nach vorn
  const chap = K.node(S, '', [24.3, Y, 1.15]); chap.rotation.y = -.35; const cw = 1.4, cl = 2.1, ch = 1.75, ca = Math.atan(1.25 / (cw / 2)), front = cl / 2, ghost = mix(P.ghost, P.stoneDark, .12);
  K.add(chap, 'box', stone(.05), [0, ch / 2, 0], [cw, ch, cl]); K.add(chap, PRISM, stone(.05), [0, ch, 0], [cw, 1.25, cl]);
  for (const s of [-1, 1]) { K.add(chap, 'box', P.slate, [s * .4, ch + .6, -.06], [1.56, .09, cl - .02], [0, 0, -s * ca]); for (const z of [-.8, 0, .8]) K.add(chap, 'box', stone(.35), [s * cw * .54, .55, z], [.2, 1.2, .2]); for (const z of [-.4, .4]) K.add(chap, 'box', K.glow(ghost), [s * (cw / 2 + .005), 1.15, z], [.04, .55, .16]); }
  K.add(chap, 'box', rock(.03), [0, ch + 1.5, front - .1], [.07, .55, .07]); K.add(chap, 'box', rock(.03), [0, ch + 1.6, front - .1], [.3, .07, .07]);
  K.add(chap, 'box', rock(.72), [0, 1.4, front + .02], [.6, 1.05, .06]); K.add(chap, PRISM, rock(.72), [0, 1.92, front + .02], [.6, .45, .06]);
  K.add(chap, 'box', K.glow(ghost), [0, 1.4, front + .045], [.42, .96, .05]); K.add(chap, PRISM, K.glow(ghost), [0, 1.88, front + .045], [.42, .34, .05]);
  K.add(chap, 'box', P.stoneDark, [0, 1.5, front + .08], [.04, 1.2, .03]); for (const y of [1.2, 1.65]) K.add(chap, 'box', P.stoneDark, [0, y, front + .08], [.44, .035, .03]);
  for (const [x, z] of [[24.6, 3.3], [25, 3.9], [24.1, 3.9], [25.7, 4.4]]) { K.add(S, 'box', rock(.33), [x, Y + .25, z], [.13, .6, .07], [0, .2, rr(-.12, .12)]); K.add(S, 'box', rock(.33), [x, Y + .36, z], [.34, .09, .07], [0, .2, 0]); }

  // Dorf
  const chimneys = [];
  HOUSES.forEach(([x, z, ry, L, B, smoke], i) => {
    const g = at(x, z, ry), h = .82 + (i % 3) * .08, rh = B * (.82 + (i % 2) * .12); hut(g, L, B, h, rh, mix(P.thatch, i % 2 ? P.straw : P.woodDark, .12 + (i % 3) * .08));
    K.add(g, 'box', P.leatherDark, [B * .18, .32, L / 2 + .03], [.26, .56, .05]); K.add(g, 'box', P.black, [-B * .22, .52, L / 2 + .03], [.17, .17, .04]); for (const s of [-1, 1]) K.add(g, 'box', P.black, [s * (B / 2 + .02), .55, L * .12], [.05, .17, .2]);
    if (smoke) { K.add(g, 'box', stone(.45), [B * .2, h + rh * .95, -L * .2], [.24, .8, .24]); g.updateMatrixWorld(true); chimneys.push(new THREE.Vector3(B * .2, h + rh * .95 + .45, -L * .2).applyMatrix4(g.matrixWorld)); }
  });
  { // Kirche
    const g = at(...CHURCH); K.add(g, 'box', stone(0), [0, .75, 0], [1.6, 1.9, 2.8]); K.add(g, PRISM, stone(0), [0, 1.7, 0], [1.6, 1.35, 2.8]);
    for (const s of [-1, 1]) { K.add(g, 'box', P.slate, [s * .46, 2.36, 0], [1.72, .1, 3], [0, 0, -s * 1.036]); for (const z of [-.9, 0, .9]) K.add(g, 'box', P.black, [s * .8, .95, z], [.04, .65, .2]); }
    K.add(g, 'box', stone(.1), [0, 1.8, 1.7], [1.15, 4.2, 1.15]); K.add(g, 'box', stone(0), [0, 3.92, 1.7], [1.3, .12, 1.3]); K.add(g, PYR, P.slate, [0, 5, 1.7], [1.3, 2.1, 1.3]); K.add(g, 'box', P.black, [0, 3.3, 2.28], [.34, .55, .04]); K.add(g, 'box', P.black, [-.58, 3.3, 1.7], [.04, .55, .34]); K.add(g, 'box', P.leatherDark, [0, .4, 2.29], [.42, .85, .05]);
    K.add(g, 'box', P.ironDark, [0, 6.25, 1.7], [.05, .5, .05]); K.add(g, 'box', P.ironDark, [0, 6.32, 1.7], [.26, .05, .05]);
  }
  const fence = (...pts) => { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / .7)); for (let k = 0; k < n; k++) { const x0 = a[0] + (b[0] - a[0]) * k / n, z0 = a[1] + (b[1] - a[1]) * k / n, x1 = a[0] + (b[0] - a[0]) * (k + 1) / n, z1 = a[1] + (b[1] - a[1]) * (k + 1) / n, y0 = ground(x0, z0), y1 = ground(x1, z1); K.add(S, 'box', P.woodDark, [x0, y0 + .2, z0], [.07, .56, .07], [rr(-.1, .1), rng(), rr(-.1, .1)]); for (const h of [.2, .38]) limb(S, [x0, y0 + h, z0], [x1, y1 + h + rr(-.03, .03), z1], .025, P.wood); } } };
  fence([18.2, -2.2], [19.2, -2], [21, -2]); fence([24.6, -7.6], [24.4, -9.3], [20, -9.9]); fence([31.4, 8.4], [37.8, 8.2], [38, 14]); fence([34.2, -1.1], [36.4, -.7], [36.7, 1]); fence([33.8, -4.2], [34.2, -7.6], [37.2, -7.9]); fence([15.4, -6], [18.8, -6.1]);
  for (const [fx, fz, fw, fd, fr] of FIELDS) { const n = Math.floor(fw / .42), cs = Math.cos(fr), sn = Math.sin(fr); for (let i = 0; i < n; i++) { const u = (i + .5) / n * fw - fw / 2, m = Math.ceil(fd / .9); for (let k = 0; k < m; k++) { const p = v => { const w = v * fd / m - fd / 2, x = fx + u * cs + w * sn, z = fz - u * sn + w * cs; return [x, ground(x, z) + .02, z]; }; limb(S, p(k), p(k + 1), .1, mix(P.mud, i % 3 ? P.leatherDark : P.straw, .3)); } } }
  for (const [x, z, s] of [[22, -4.9, .8], [34, -.9, .9], [18.6, -4.7, .7], [31.9, 7.4, .75]]) { K.add(S, 'cone', P.straw, [x, ground(x, z) + .42 * s, z], [1.1 * s, 1.15 * s, 1.1 * s]); K.add(S, 'cyl', P.woodDark, [x, ground(x, z) + s, z], [.05, .5, .05]); }
  { const g = at(27.8, -4.6); K.add(g, 'cyl', stone(.3), [0, .2, 0], [.6, .55, .6]); K.add(g, 'cyl', P.black, [0, .49, 0], [.42, .02, .42]); for (const s of [-1, 1]) K.add(g, 'box', P.wood, [s * .26, .6, 0], [.06, .9, .06]); K.add(g, PRISM, P.thatch, [0, 1, 0], [.55, .3, .75], [0, PI / 2, 0]); }
  { const g = at(24.4, -3.6, .5); K.add(g, 'box', P.wood, [0, .3, 0], [.5, .12, .95], [.12, 0, 0]); for (const s of [-1, 1]) { K.add(g, 'cyl', P.woodDark, [s * .3, .2, .1], [.44, .05, .44], [0, 0, PI / 2]); K.add(g, 'box', P.wood, [s * .2, .22, .8], [.04, .04, .8], [.12, 0, 0]); } K.add(g, 'rock', P.straw, [0, .42, 0], [.45, .35, .7]); }

  // Fackeln
  const flames = [], torch = (x, y, z, dx = 0) => { K.add(S, 'box', P.woodDark, [x - dx * .5, y - .14, z], [.05, .34, .05], [0, 0, dx * 1.4]); K.add(S, 'cone', P.ironDark, [x, y, z], [.13, .14, .13], [PI, 0, 0]); flames.push({ x, y: y + .13, z }); };
  torch(gx - .72, Y + 1.12, 3.93, -.2); torch(gx - .72, Y + 1.12, 5.07, -.2); torch(22.2, TOP + .5, 1.6); torch(22.2, TOP + .5, 7.4); torch(kx - hw - .16, Y + 1.5, kz + .8, -.2);
  { // Gemauertes heraustrennen
    const ST = new THREE.Group(), list = []; S.updateMatrixWorld(true); S.traverse(o => { if (o.isMesh && !o.material.userData.glow && masonry.has(o.material.color.getHex())) list.push(o); }); for (const o of list) ST.attach(o);
    const a = fuse(ST), b = fuse(S); a.material = land(lambert(), 'stone'); b.material = land(lambert(), 'prop'); a.name = 'mauerwerk'; b.name = 'bauten'; group.add(ST, S);
  }
  const fire = new THREE.InstancedMesh(K.GEO.cone, new THREE.MeshBasicMaterial(), flames.length * 2); fire.frustumCulled = false; group.add(fire);
  flames.forEach((f, i) => { fire.setColorAt(i * 2, tint.setHex(P.ember)); fire.setColorAt(i * 2 + 1, tint.setHex(P.lantern)); });

  // Rauch, Bodennebel, Krähen
  const PUFF = 9, smoke = new THREE.InstancedMesh(K.GEO.ball, new THREE.MeshLambertMaterial({ color: mix(P.linen, P.iron, .5), transparent: true, opacity: LOOK.smoke, depthWrite: false }), chimneys.length * PUFF); smoke.frustumCulled = false; smoke.renderOrder = 3; group.add(smoke);
  const HZ = C(LOOK.haze), dv = [], dc = []; for (let i = 0; i < 14; i++) for (const [r0, a0, r1, a1] of [[0, 1, .4, .74], [.4, .74, .7, .28], [.7, .28, 1, 0]]) { const a = i / 14 * PI * 2, b = (i + 1) / 14 * PI * 2, v = (r, q, al) => { dv.push(Math.cos(q) * r, 0, Math.sin(q) * r); dc.push(HZ.r, HZ.g, HZ.b, al); }; v(r0, a, a0); v(r1, b, a1); v(r1, a, a1); if (r0) { v(r0, a, a0); v(r0, b, a0); v(r1, b, a1); } }
  const mg = tri(dv); mg.setAttribute('color', new THREE.Float32BufferAttribute(dc, 4));
  const MIST = [[-3, 1, 4.6], [-4, 6, 5.5], [-3, 10, 4.5], [-9, 3, 7], [3, -4, 5], [10, -4.6, 6], [16, -6.5, 5], [24, -10.5, 7], [34, -9.5, 7], [-1, -4, 5], [9.6, 4.8, 2.7]]; // letzter Eintrag: Hohlweg
  const mist = new THREE.InstancedMesh(mg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: LOOK.mistSheets, depthWrite: false, side: THREE.DoubleSide, fog: false }), MIST.length * 2); mist.frustumCulled = false; mist.renderOrder = 2; group.add(mist);
  const mistY = MIST.map(([x, z]) => ground(x, z));
  const CROWS = 28, body = geoOf(g => { K.add(g, 'cone', P.black, [0, 0, -.02], [.09, .34, .09], [-PI / 2, 0, 0]); K.add(g, 'rock', P.black, [0, .02, .16], [.1, .09, .12]); K.add(g, 'cone', P.ironDark, [0, .01, .25], [.035, .1, .035], [PI / 2, 0, 0]); });
  const wing = tri([0, 0, .1, .26, 0, .1, 0, 0, -.1, .26, 0, .1, .22, 0, -.13, 0, 0, -.1, .26, 0, .1, .52, 0, -.06, .22, 0, -.13]);
  const birds = new THREE.InstancedMesh(body, lambert(), CROWS), wings = new THREE.InstancedMesh(wing, new THREE.MeshLambertMaterial({ color: P.black, side: THREE.DoubleSide }), CROWS * 2);
  for (const m of [birds, wings]) { m.frustumCulled = false; m.count = 0; m.castShadow = true; group.add(m); }

  // ---------- Licht ----------
  const hemi = new THREE.HemisphereLight(LOOK.skyLight, LOOK.groundLight, LOOK.hemi); group.add(hemi);
  const sun = new THREE.DirectionalLight(LOOK.sunColor, LOOK.sun);
  sun.target.position.set(12.5, 0, 4); sun.position.copy(sun.target.position).addScaledVector(new THREE.Vector3(...LOOK.sunFrom).normalize(), 40); group.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .07;
  { // Ausschnitt genau um Feld, Waldrand und Burg legen
    const cam = sun.shadow.camera, m = new THREE.Matrix4().lookAt(sun.position, sun.target.position, cam.up).setPosition(sun.position).invert(), v = new THREE.Vector3(), b = new THREE.Box3();
    for (const x of [-4, 30]) for (const y of [-.5, 5]) for (const z of [-5, 11]) b.expandByPoint(v.set(x, y, z).applyMatrix4(m));
    Object.assign(cam, { left: b.min.x, right: b.max.x, bottom: b.min.y, top: b.max.y, near: 5, far: 75 }); cam.updateProjectionMatrix();
  }
  const pale = new THREE.PointLight(P.ghost, LOOK.ghostLight, 4.5, 1.5); pale.position.set(23.9, Y + 1.5, 2.9); group.add(pale);

  // ---------- Bewegung ----------
  let lastT = 0, crowsNow = 0;
  const setM = (m, i, x, y, z, rx, ry, rz, sx, sy, sz) => { dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, rz); dummy.scale.set(sx, sy, sz); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); };
  dummy.rotation.order = 'YXZ';
  const NONE = {};
  const update = (time, o = NONE) => {
    const dt = clamp(time - lastT, 0, .1), t = calm ? 0 : time; lastT = time; TIME.value = t % 6283.185;
    const sw = o.sway === true ? 1 : +o.sway || 0; SWAY.value += ((calm ? 0 : clamp(sw, 0, 1)) - SWAY.value) * Math.min(1, dt * 1.5);
    const want = Math.min(CROWS, o.crows === true ? 14 : +o.crows || 0); crowsNow += clamp(want - crowsNow, -dt * 14, dt * 14);
    for (let i = 0; i < flames.length; i++) { const f = flames[i], a = Math.sin(t * 11 + i * 2.3) * .5 + Math.sin(t * 17.3 + i) * .5, h = .3 + a * .05; setM(fire, i * 2, f.x + a * .012, f.y + h * .3, f.z, a * .12, i, a * .1, .13, h, .13); setM(fire, i * 2 + 1, f.x - .03, f.y + h * .2, f.z + .03, 0, i, a * .08, .12, h * .55, .12); }
    fire.instanceMatrix.needsUpdate = true;
    for (let j = 0; j < chimneys.length; j++) for (let i = 0; i < PUFF; i++) { const p = chimneys[j], q = (t * .075 + i / PUFF + j * .37) % 1, s = (.16 + q * .75) * Math.min(1, (1 - q) * 3.5, q * 9); setM(smoke, j * PUFF + i, p.x + q * q * 2 + Math.sin(q * 7 + j + i) * .1, p.y + q * 3.6, p.z - q * .5, i, q * 2 + i, j, s, s * .85, s); }
    smoke.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < MIST.length * 2; i++) { const k = i >> 1, p = MIST[k], u = i & 1, w = p[2] < 3 ? .5 : 1; setM(mist, i, p[0] + (Math.sin(t * .07 + i * 1.7) * 1.2 + u) * w, mistY[k] + (.5 + u * .55) * w, p[1] + (Math.cos(t * .05 + i) * .7 - u) * w * w, 0, 0, 0, p[2], 1, p[2] * (w < 1 ? .42 : .7)); }
    mist.instanceMatrix.needsUpdate = true;
    const n = Math.ceil(crowsNow - .001); birds.count = n; wings.count = n * 2;
    for (let i = 0; i < n; i++) {
      const a = t * (.5 + (i % 5) * .06) + i * 1.7, r = 1.8 + (i % 4) * .9, cx = -.4 + (i % 3) * 1.1, cz = 2.5 + (i * 37 % 60) / 9, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r * .8, y = 3.3 + (i % 6) * .35 + Math.sin(a * 2) * .3, ry = Math.atan2(-Math.sin(a), Math.cos(a) * .8), s = .85 + (i % 3) * .1;
      const flap = calm ? .25 : Math.sin(t * 9 + i * 2) * .6 * (Math.sin(t * .7 + i) > -.2 ? 1 : .25) + .15;
      setM(birds, i, x, y, z, 0, ry, .25, s, s, s); setM(wings, i * 2, x, y, z, 0, ry, .25 + flap, s, s, s); setM(wings, i * 2 + 1, x, y, z, 0, ry, .25 - flap, -s, s, s);
    }
    if (n) birds.instanceMatrix.needsUpdate = wings.instanceMatrix.needsUpdate = true;
  };
  update(0);
  group.traverse(o => { if (o !== sun && o !== sun.target) { o.updateMatrix(); o.matrixAutoUpdate = false; } });
  group.updateMatrixWorld(true);
  return { group, sun, hemi, fog: { color: LOOK.haze, near: LOOK.fogNear, far: LOOK.fogFar }, sky: LOOK.haze, update, setGrid: v => { grid.visible = !!v; } };
};
}
