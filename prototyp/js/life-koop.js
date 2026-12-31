// Leben in der Koop-Burg: Leute auf den Straßen und in den sechs Vierteln, Wachen auf den Mauern, Tiere, Feuer.
// G.M.lifeKoop() → { group, update(t, {phase, threat}), clear(), camp() }, Lage aus G.WORLD_SPOTS.yard. Reine Stimmung, kein Einfluss auf Regeln.
G.jeKarte(G => {
const K = G.K, P = K.PAL, PI = Math.PI, TAU = PI * 2, MAN = .56, { sin, cos, abs, min, max } = Math;
const hash = n => { const s = sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }, clamp = (v, a, b) => v < a ? a : v > b ? b : v, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const turn = a => { a = (a + PI) % TAU; return a < 0 ? a + PI : a - PI; };
G.M.lifeKoop = () => {
  const F = G.M.lifeShapes(), O = G.CENTER, S = G.WORLD_SPOTS.yard, FLOOR = S.y + .05, N = G.KOOP, group = new THREE.Group(); group.name = 'burgleben';
  const calm = !!(globalThis.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches), cloth = new THREE.MeshLambertMaterial({ vertexColors: true }), dyed = cloth.clone(), pools = [];
  const pool = (geo, n, { tinted = false, shadow = false, mat = null } = {}) => { const m = new THREE.InstancedMesh(geo, mat || (tinted ? dyed : cloth), n); m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = !mat; m.count = 0; m.userData.sieb = !mat; if (tinted) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(m); pools.push(m); return m; };
  const WALK = 26, GUARD = 24, WORK = 22, ALL = WALK + GUARD + WORK, I = { torso: pool(F.torso, ALL, { tinted: true, shadow: true }), head: pool(F.head, ALL), arm: pool(F.arm, ALL * 2, { tinted: true }), leg: pool(F.leg, ALL * 2, { shadow: true }), hood: pool(F.hood, ALL, { tinted: true }), helmet: pool(F.helmet, ALL), axe: pool(F.axe, 8), hoe: pool(F.hoe, 4), spear: pool(F.spear, GUARD + 12), basket: pool(F.basket, WALK), hen: pool(F.hen, 9, { tinted: true }), sheep: pool(F.sheep, 5, { tinted: true, shadow: true }), sheepHead: pool(F.sheepHead, 5), paw: pool(F.paw, 24, { tinted: true }), dog: pool(F.dog, 2) };
  const put = (m, x) => { const i = m.count++; x.toArray(m.instanceMatrix.array, i * 16); return i; }, tint = (m, i, c) => { const a = m.instanceColor.array; if (a[i * 3] !== c.r || a[i * 3 + 1] !== c.g || a[i * 3 + 2] !== c.b) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; m.instanceColor.needsUpdate = true; } };
  const R = new THREE.Matrix4(), T = new THREE.Matrix4(), A = new THREE.Matrix4(), B = new THREE.Matrix4(), E = new THREE.Euler(0, 0, 0, 'YXZ');
  const set = (m, x, y, z, rx, ry, rz, s) => { E.set(rx, ry, rz); m.makeRotationFromEuler(E); const e = m.elements; for (let i = 0; i < 11; i++) e[i] *= s; e[12] = x; e[13] = y; e[14] = z; return m; };
  // Haltung: h Beugung, l und r Arme, w Schrittweite 0..1
  const man = (m, h, l, r, w, prop, hat) => {
    const st = sin(m.ph) * .62 * w; set(R, m.x, m.y + abs(cos(m.ph)) * .02 * w, m.z, 0, m.face, 0, MAN); for (const k of [-1, 1]) put(I.leg, B.multiplyMatrices(R, set(A, k * .07, .48, 0, st * k, 0, 0, 1)));
    T.multiplyMatrices(R, set(A, 0, .48, 0, h, 0, 0, 1)); tint(I.torso, put(I.torso, T), m.coat); B.multiplyMatrices(T, set(A, 0, .4, 0, h * -.4, 0, 0, 1)); put(I.head, B); if (hat) { const i = put(hat, B); if (hat === I.hood) tint(hat, i, m.coat); }
    B.multiplyMatrices(T, set(A, .165, .33, 0, l - st * .5, 0, .08, 1)); tint(I.arm, put(I.arm, B), m.coat); B.multiplyMatrices(T, set(A, -.165, .33, 0, r + st * .5, 0, -.08, 1)); tint(I.arm, put(I.arm, B), m.coat);
    if (prop === I.basket) put(prop, B.multiplyMatrices(T, set(A, 0, .12, .24, -h, 0, 0, 1))); else if (prop) put(prop, B.multiply(set(A, 0, -.34, 0, prop === I.spear ? -r - st * .5 : 0, 0, 0, 1)));
  };
  const COATS = [P.wool, P.leather, P.rust, P.linen, P.blood, P.moss, 0x4a5f74, 0x8a6a34].filter(c => c !== undefined).map(c => K.lin(c)), own = k => K.lin(k < N ? G.CFG.PLAYERS[k][1] : P.iron).multiplyScalar(.6);
  const gate = k => PI - k * PI / 3, folk = [], work = [], guards = [];

  // Fußgänger: Straße hinein, um den Platz, eine andere Straße hinaus
  for (let i = 0; i < WALK; i++) { const k = i % 6; folk.push({ i, r: 4 + hash(i) * 5, a: gate(k), to: gate((k + 1 + (hash(i + 5) * 5 | 0)) % 6), goal: 5 + hash(i + 9) * 4.4, leg: 0, wait: hash(i + 2) * 5, side: (i % 2 ? 1 : -1) * (.2 + hash(i + 3) * .25), sp: .42 + hash(i + 4) * .25, load: i % 4 === 0, hood: i % 3 === 0, n: i, ph: i, x: O.x, z: O.z, y: FLOOR, face: 0, v: 0, coat: COATS[i % COATS.length] }); }
  const walk = (m, dt, rush) => {
    const R0 = G.YARD.ring + m.side * .8, px = m.x, pz = m.z, k = calm ? 0 : m.sp * (rush ? 2.1 : 1) * dt; if (m.wait > 0) m.wait -= dt * (rush ? 4 : 1);
    else if (m.leg === 0) { m.r -= k; if (m.r <= R0) { m.r = R0; m.leg = 1; } }
    else if (m.leg === 1) { const d = turn(m.to - m.a), s = k / R0; if (abs(d) <= s) { m.a = m.to; m.leg = 2; } else m.a += Math.sign(d) * s; }
    else { m.r += k; if (m.r >= m.goal) { m.leg = 0; m.n++; m.wait = 1 + hash(m.n * 3.3 + m.i) * 7; m.to = gate((Math.round((PI - m.a) / (PI / 3)) + 1 + (hash(m.n + m.i * 7) * 5 | 0) + 12) % 6); m.goal = 5 + hash(m.n + m.i) * 4.4; } }
    const c = cos(m.a), s = sin(m.a), off = m.leg === 1 ? 0 : m.side; m.x += (O.x + c * m.r - s * off - m.x) * (dt ? min(1, dt * 8) : 1); m.z += (O.z + s * m.r + c * off - m.z) * (dt ? min(1, dt * 8) : 1);
    const dx = m.x - px, dz = m.z - pz, d = Math.hypot(dx, dz), sp = dt ? min(2, d / dt) : 0; m.v += (sp - m.v) * min(1, dt * 8); m.ph += dt * m.v * 9.5; if (sp > .08) m.face += turn(Math.atan2(dx, dz) - m.face) * min(1, dt * 7);
    const w = clamp(m.v * 2.2, 0, 1); if (m.load) man(m, -.05, -.95, -.95, w, I.basket, m.hood ? I.hood : null); else man(m, rush ? .14 : 0, -.12, -.12, w, null, m.hood ? I.hood : null);
  };
  // Leute in den Vierteln: [Viertel, x, z, Blickpunkt x, z, Tätigkeit]
  const JOBS = [[0, .5, 6.45, .45, 5.95, 'hammer'], [0, -.45, 6.1, -.45, 6.7, 'steh'], [0, -1, 6.6, -1.4, 6.6, 'hacken'], [1, -.35, 5.6, 0, 8, 'beten'], [1, .35, 5.6, 0, 8, 'beten'], [1, 0, 6.1, 0, 8, 'beten'],
    [2, -1.35, 6.65, -1, 5, 'reden'], [2, -.75, 5.7, -1.15, 6.2, 'reden'], [2, 1.4, 6.65, 1, 5, 'reden'], [2, .7, 5.75, 1.2, 6.2, 'reden'], [2, 0, 8.05, 0, 6, 'reden'], [2, .3, 7, 0, 7.6, 'steh'], [3, -.7, 7.7, -.6, 8.3, 'harken'], [3, 1, 7.2, 0, 6, 'steh'],
    [4, -1, 5.72, -1, 6.2, 'fechten'], [4, -.25, 6.02, -.25, 6.5, 'fechten'], [4, .5, 5.72, .5, 6.2, 'fechten'], [4, 1.45, 7.6, 1, 7.75, 'steh'], [4, .7, 8.15, 1, 7.75, 'reden'], [5, .1, 6.25, 0, 5.75, 'steh'], [5, -.9, 6.75, -.9, 7.6, 'harken'], [5, 1, 6.75, 1, 7.6, 'harken']];
  JOBS.forEach(([k, x, z, tx, tz, job], i) => { const [X, Z] = G.quarterAt(k, x, z), [U, V] = G.quarterAt(k, tx, tz); work.push({ x: X, z: Z, y: FLOOR - .03, face: Math.atan2(U - X, V - Z), ph: 0, job, i, coat: job === 'fechten' ? own(i % N) : job === 'beten' ? K.lin(P.linen) : COATS[(i * 3 + 1) % COATS.length] }); });
  const labour = (m, t) => {
    const q = t + m.i * 1.7, c = q * .9 % 1, hit = c < .6 ? smooth(0, .6, c) : 1 - smooth(.6, .7, c);
    if (m.job === 'hammer' || m.job === 'hacken') man(m, .3 - hit * .3, -.5, -.6 - hit * 1.7, 0, I.axe, m.job === 'hacken' ? I.hood : null); else if (m.job === 'harken') man(m, .4 - sin(q * 2.2) * .12, -.8 - sin(q * 2.2) * .35, -.7 - sin(q * 2.2) * .35, 0, I.hoe, I.hood);
    else if (m.job === 'fechten') man(m, .08 + hit * .12, -.7, -.5 - hit * .9, .25, I.spear, I.helmet); else if (m.job === 'beten') man(m, .35 + sin(q * .5) * .05, -1.1, -1.1, 0, null, I.hood); else if (m.job === 'reden') man(m, 0, -.2 - max(0, sin(q * 1.3)) * .9, -.2 - max(0, sin(q * .9 + 2)) * .7, 0, null, m.i % 2 ? I.hood : null); else man(m, .04, -.2, -.25, 0, null, null);
  };
  // Wachen: je Mauerhälfte zwei, dazu Farbe des Spielers
  const onWall = (k, lat) => { const a = gate(k), c = cos(a), s = sin(a); return [O.x + c * (S.ap - .02) - s * lat, O.z + s * (S.ap - .02) + c * lat]; };
  for (let i = 0; i < GUARD; i++) { const k = i % 6, h = i / 6 | 0; guards.push({ k, lo: h % 2 ? 1.3 : -5.4, hi: h % 2 ? 5.4 : -1.3, lat: 0, u: (h > 1 ? .75 : .2) + hash(i) * .15, dir: i % 2 ? 1 : -1, wait: hash(i) * 6, y: S.top, x: 0, z: 0, face: 0, ph: i, v: 0, i, coat: own(k) }); }
  const patrol = (g, dt, t, alarm) => {
    let sp = 0; if (g.wait > 0) g.wait -= dt; else if (!calm) { sp = alarm ? .8 : .32; g.u += g.dir * sp * dt / 4.1; if (g.u > .96 || g.u < .04) { g.u = clamp(g.u, .04, .96); g.dir *= -1; g.wait = alarm ? 1 : 3 + hash(g.i + g.ph) * 5; } }
    g.lat = g.lo + (g.hi - g.lo) * g.u; if (G.SCHADEN) { const z = G.SCHADEN.posten(4.5 - g.lat); if (z === null) return; if (abs(4.5 - z - g.lat) > .001) { g.lat = 4.5 - z; sp = 0; } } [g.x, g.z] = onWall(g.k, g.lat); const a = gate(g.k), out = Math.atan2(cos(a), sin(a)), face = sp ? Math.atan2(-sin(a) * g.dir, cos(a) * g.dir) : out + sin(t * .4 + g.i) * .5; g.face += turn(face - g.face) * min(1, dt * 4 || 1); g.v += (sp - g.v) * min(1, dt * 6); g.ph += dt * g.v * 9.5; man(g, 0, -.15, alarm ? -.9 : -.45, clamp(g.v * 2.5, 0, 1), I.spear, I.helmet);
  };
  // Tiere: Hühner, Schafe, zwei Hunde
  const beasts = []; const beast = (kind, k, x, z, r, sp, col) => { const [X, Z] = G.quarterAt(k, x, z); beasts.push({ kind, hx: X, hz: Z, x: X, z: Z, tx: X, tz: Z, r, sp, wait: hash(beasts.length) * 4, n: 0, id: beasts.length, face: hash(X) * 6, ph: 0, v: 0, col: K.lin(col) }); };
  for (let i = 0; i < 9; i++) beast('hen', i < 5 ? 5 : 3, i < 5 ? -1.2 : -.5, i < 5 ? 6.6 : 7.6, .6, .5, i % 3 ? P.rust : P.linen); for (let i = 0; i < 5; i++) beast('sheep', 3, (i % 3 - 1) * .5, 5.9 + (i > 2 ? .15 : -.15), .3, .2, P.linen); beast('dog', 2, 0, 5.6, .7, .9, P.leather); beast('dog', 4, 1.6, 6.8, .5, .8, P.leather);
  const roam = (b, dt) => { const dx = b.tx - b.x, dz = b.tz - b.z, d = Math.hypot(dx, dz); b.v = 0; if (b.wait > 0 || calm) b.wait -= dt; else if (d < .03) { b.n++; const a = hash(b.id * 7 + b.n) * TAU, r = Math.sqrt(hash(b.id * 13 + b.n)) * b.r; b.tx = b.hx + cos(a) * r; b.tz = b.hz + sin(a) * r; b.wait = 1 + hash(b.n + b.id) * 5; } else { const s = min(d, b.sp * dt); b.v = b.sp; b.x += dx / d * s; b.z += dz / d * s; b.ph += dt * b.sp * 12; b.face += turn(Math.atan2(dx, dz) - b.face) * min(1, dt * 6); }
    const nod = b.v ? 0 : max(0, sin(b.ph + b.wait * 2)) * .4, s = b.kind === 'sheep' ? .72 : b.kind === 'dog' ? .7 : .62; set(R, b.x, FLOOR - .03 + abs(sin(b.ph)) * .012, b.z, b.kind === 'hen' ? nod : 0, b.face, 0, s); if (b.kind === 'dog') { put(I.dog, R); return; } tint(I[b.kind], put(I[b.kind], R), b.col); if (b.kind === 'sheep') { put(I.sheepHead, B.multiplyMatrices(R, set(A, 0, .44, .26, nod * 1.4, 0, 0, 1))); for (let i = 0; i < 4; i++) { set(A, i & 1 ? .08 : -.08, .24, i & 2 ? .15 : -.15, sin(b.ph + i * 2) * (b.v ? .4 : 0), 0, 0, .26); tint(I.paw, put(I.paw, B.multiplyMatrices(R, A)), DARK); } } };
  const DARK = K.lin(P.leatherDark);

  // ---------- Feuer: Flammenzungen und Lichtschein aus Scheiben, die sich zur Kamera drehen ----------
  const TIME = { value: 0 }, NIGHT = { value: 0 }, amTor = f => [0, 1, 2, 3, 4, 5].some(k => { const c = cos(gate(k)), s = sin(gate(k)), x = f.x - O.x, z = f.z - O.z, d = x * c + z * s - S.ap; return d > -1 && d < 1.6 && abs(z * c - x * s) < 2.3; }), alle = G.WORLD_SPOTS.flames || [], amEnde = alle.filter(amTor), spots = [...alle.filter(f => !amEnde.includes(f)), ...amEnde], feuer = [], quad = new THREE.PlaneGeometry(1, 1), glsl = 'float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1., 1.)), f.x), f.y); }\n';
  const sheet = (vertex, fragment) => { const g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute('position', quad.attributes.position); const a = new Float32Array(spots.length * 4); spots.forEach((f, i) => a.set([f.x, f.y, f.z, f.s || .8], i * 4)); g.setAttribute('aF', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = spots.length;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: TIME, uN: NIGHT }, vertexShader: 'attribute vec4 aF; uniform float uT, uN; varying vec2 vQ; varying float vS; void main() { vQ = position.xy; vS = fract(aF.x * 3.7 + aF.z * 5.3) * 40.; ' + vertex + ' }', fragmentShader: glsl + 'uniform float uT, uN; varying vec2 vQ; varying float vS; void main() { ' + fragment + ' }' })); m.frustumCulled = false; m.renderOrder = 5; group.add(m); feuer.push(g); return m; };
  if (spots.length) {
    sheet('vec3 r = normalize(cross(vec3(0., 1., 0.), cameraPosition - aF.xyz)); vec3 p = aF.xyz + r * position.x * aF.w * .34 + vec3(0., (position.y + .44) * aF.w * .5, 0.); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);',
      `float y = vQ.y + .5, t = uT * 1.7 + vS; float w = (n2(vec2(vQ.x * 4., y * 3.2 - t * 1.6)) - .5) * .7 + (n2(vec2(vQ.x * 9., y * 7. - t * 3.)) - .5) * .35; float x = abs(vQ.x + w * y * .7) * 2.; float body = (1. - y) * (.5 + .9 * smoothstep(0., .22, y)) + .06; float a = smoothstep(body, body * .25, x) * smoothstep(1., .55, y + w * .5) * smoothstep(0., .07, y);
      vec3 c = mix(vec3(1.6, .28, .03), vec3(2.6, 1.25, .3), smoothstep(.15, .75, a)); c = mix(c, vec3(3., 2.3, 1.2), smoothstep(.7, 1., a) * smoothstep(.55, .1, y)); gl_FragColor = vec4(c, a * .95);`);
    sheet('vec4 v = viewMatrix * vec4(aF.xyz + vec3(0., aF.w * .16, 0.), 1.); v.xy += position.xy * aF.w * (1.6 + uN * 1.6); v.z += aF.w * .25; gl_Position = projectionMatrix * v;',
      'float d = length(vQ) * 2.; if (d > 1.) discard; float k = 1. - d; gl_FragColor = vec4(vec3(1.3, .5, .13), k * k * (.12 + .34 * uN) * (.9 + .1 * sin(uT * 9. + vS) * sin(uT * 5.3 + vS * 2.)));');
  }
  const SPARKS = 14, RISE = 26, sparks = pool(K.GEO.ball, SPARKS + RISE, { mat: new THREE.MeshBasicMaterial({ color: K.show(P.lantern).multiplyScalar(1.8) }) }), [ax, az] = G.quarterAt(0, .45, 5.95), [cx, cz] = G.quarterAt(4, 1, 7.75);

  let last = 0;
  const update = (time, o = {}) => {
    const dt = clamp(time - last, 0, .1), t = calm ? 0 : time, fight = o.phase === 'fight' || o.phase === 'lost'; last = time; TIME.value = t % 6283.185; for (const p of pools) p.count = 0; for (const g of feuer) g.instanceCount = spots.length - (G.SCHADEN && G.SCHADEN.offen ? amEnde.length : 0); // Fackeln am eingestürzten Tor sind aus
    for (const m of folk) walk(m, dt, fight); for (const m of work) labour(m, t); for (const g of guards) patrol(g, dt, t, fight); for (const b of beasts) roam(b, dt);
    NIGHT.value = o.night || 0; for (let i = 0; i < RISE && !calm; i++) { const u = (t * (.16 + hash(i) * .12) + hash(i + 40)) % 1, a = i * 2.4 + u * 2; put(sparks, set(R, O.x + cos(a) * (.2 + u * .7) + u * u * 1.6, S.keep + 1.2 + u * 4.2, O.z + sin(a) * (.2 + u * .7), 0, 0, 0, .035 * (1 - u))); } // Funken über dem Leuchtfeuer
    const c = (t + JOBS.findIndex(j => j[5] === 'hammer') * 1.7) * .9 % 1, u = c > .68 ? (c - .68) / .32 : 1; for (let i = 0; i < SPARKS; i++) { const a = hash(i) * TAU, v = .3 + hash(i + 7) * .5; put(sparks, set(R, ax + cos(a) * v * u, FLOOR + .45 + u * (.5 + hash(i + 3) * .4) - u * u * .9, az + sin(a) * v * u, 0, 0, 0, calm ? 0 : .022 * (1 - u))); }
    for (const p of pools) p.instanceMatrix.needsUpdate = true;
  };
  update(0);
  return { group, update, clear() {}, camp: () => ({ x: cx, y: FLOOR, z: cz }) };
};
});
