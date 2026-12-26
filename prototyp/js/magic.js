// Zauber auf der Karte: Glühwürmchen, Lichthöfe, Blütenstaub, leuchtende Pilze. Reine Stimmung, kein Einfluss auf Regeln.
// G.M.magic() → { group, update(t, { phase, dusk, lamps, lit }), setQuality(k) }   dusk: wie viel Zauber unterwegs ist, 0 am Mittag bis 1 in der Nacht
G.jeKarte(G => {
G.M = G.M || {};
const K = G.K, PI = Math.PI, TAU = PI * 2;
const hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

G.M.magic = () => {
  const group = new THREE.Group(), W = G.CFG.W, D = G.CFG.H; group.name = 'zauber';
  const calm = !!(globalThis.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches), size = new THREE.Vector2();
  const U = { uT: { value: 0 }, uPix: { value: 1 }, uDusk: { value: 0 }, uFight: { value: 0 }, uBless: { value: 0 } };
  const points = (n, fill, vertex, fragment) => {
    const p = new Float32Array(n * 3), s = new Float32Array(n * 4), c = new Float32Array(n * 3); for (let i = 0; i < n; i++) fill(i, (x, y, z) => p.set([x, y, z], i * 3), (...v) => s.set(v, i * 4), (...v) => c.set(v, i * 3));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 4)); g.setAttribute('aC', new THREE.BufferAttribute(c, 3));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute vec4 aS; attribute vec3 aC; uniform float uT, uPix, uDusk, uFight, uBless; varying vec3 vC; varying float vA;
      void put(vec3 p, float s, float a, float vor) { vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; vA = a; vC = aC; gl_PointSize = a < .004 ? 0. : max(1.5, s * uPix * projectionMatrix[1][1] / gl_Position.w); vec4 n = projectionMatrix * vec4(mv.xyz * (1. - vor / length(mv.xyz)), 1.); gl_Position.z = n.z / n.w * gl_Position.w; }
      ${vertex}`, fragmentShader: `varying vec3 vC; varying float vA; void main() { float d = length(gl_PointCoord - .5) * 2.; if (d > 1. || vA < .004) discard; float h = 1. - d; ${fragment} }` }));
    m.frustumCulled = false; m.renderOrder = 6; m.layers.set(1); m.onBeforeRender = r => { const t = r.getRenderTarget(); U.uPix.value = (t ? t.height : r.getDrawingBufferSize(size).y) / 2; m.material.uniformsNeedUpdate = true; }; group.add(m); return m;
  };

  // ---------- Schwärme: Waldrand, hinten, Bachufer, Wiese vorn, wenige über dem Feld ----------
  const wet = []; if (G.KOOP) for (let i = 0; wet.length < 60 && i < 4000; i++) { const x = hash(i) * W, z = hash(i + 5000) * D, s = G.waterDist(x, z); if (s > .8 && s < 2 && G.reach(x, z) > 0 && G.prog(x, z) > 1) wet.push([x, z]); }
  const rim = (i, p) => { for (let k = 0; ; k++) { const a = hash(i * 3.1 + k * 7.7) * TAU, C = G.CENTER, r = C.r - p, x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r; if (k > 40 || G.reach(x, z) > -1) return [x, z]; } };
  const spot = (i, k) => { if (G.KOOP) return k === 2 ? wet[i % wet.length] : rim(i, k === 4 ? 4 + hash(i + 8) * 14 : -2 + hash(i + 8) * 4); const a = hash(i * 1.7 + 3), b = hash(i * 2.9 + 8); return k === 0 ? [-4 + a * 5.2, -1 + b * 15] : k === 1 ? [1 + a * 19, -3.2 + b * 2.8] : k === 2 ? [G.streamX(-2 + b * 17) + (a < .5 ? -1 : 1) * (.5 + a * 1.5), -2 + b * 17] : k === 3 ? [a * 22, D + .3 + b * 3.6] : [3 + a * 16, .8 + b * (D - 1.6)]; };
  const FLIES = 44, HALOS = 5, DUST = 150, zone = i => i % 15 === 7 ? 4 : [0, 1, 2, 3, 3, 2, 0][i % 7];
  const GOLD = [1, .78, .2], GREEN = [.72, 1, .24], GHOST = [.3, 1, .78], LILA = [.78, .5, 1];
  // aS: Zeitversatz, Größe, Schwelle (ab welcher Dämmerung es fliegt), liegt über dem Feld
  const flies = points(FLIES, (i, pos, s, c) => { const k = zone(i), [x, z] = spot(i, k), q = hash(i + 41), t = hash(i + 77); pos(x, G.height(x, z) + .22 + hash(i + 5) ** 1.6 * 1.5, z); s(hash(i + 19) * 60, .3 + q * .22, i % 6 ? .3 + hash(i + 31) * .6 : .14, k === 4 ? 1 : 0); c(...(t < .68 ? GOLD : t < .9 ? GREEN : t < .95 ? GHOST : LILA)); },
    `void main() { float q = aS.x, t = uT; vec3 p = position; p += vec3(sin(t * .31 + q) * .7 + sin(t * .83 + q * 2.) * .22, sin(t * .57 + q * 3.) * .26 + sin(t * 1.3 + q) * .07, cos(t * .27 + q * 1.7) * .6 + sin(t * .91 + q) * .2); p.y += uBless * (.5 + .9 * fract(q * 3.7));
      float wach = smoothstep(aS.z - .12, aS.z + .12, uDusk + uBless * .4), blink = .22 + .78 * pow(.5 + .5 * sin(t * (.9 + fract(q) * .9) + q * 5.), 2.2); put(p, aS.y * (.85 + .3 * blink), wach * blink * mix(.6, .85, uDusk) * (1. - aS.w * uFight), .25); }`,
    'float hof = h * h * h * .34, kern = smoothstep(.2, .06, d); gl_FragColor = vec4((vC * (hof + kern * 2.6) + vec3(1.) * kern * kern * 1.6) * vA, 1.);');
  // Lichthöfe: der Schein eines ganzen Schwarms auf Gras und Dunst
  points(HALOS, (i, pos, s, c) => { const k = [0, 1, 2, 3][i % 4], [x, z] = spot(i * 9 + 2, k); pos(x, G.height(x, z) + .5, z); s(hash(i + 3) * 60, 3.4 + hash(i + 9) * 2.4, 0, 0); c(...(i % 5 === 4 ? GHOST : GOLD)); },
    'void main() { float q = aS.x; put(position + vec3(sin(uT * .13 + q), 0., cos(uT * .11 + q)) * .5, aS.y, (.006 + .024 * uDusk + .02 * uBless) * (.75 + .25 * sin(uT * .5 + q)), 1.4); }', 'gl_FragColor = vec4(vC * h * h * vA, 1.);');
  // Weglaternen, Lagerfeuer, Fackeln am Tor: Flamme und Schein, Plätze kommen von view.js
  const MAXL = 32, lamps = points(MAXL, (i, pos, s, c) => { s(i * 7.3, 0, 0, 0); c(1, .55, .2); }, 'void main() { put(position, 1.5, aS.y * (.9 + .07 * sin(uT * 9. + aS.x) + .04 * sin(uT * 17. + aS.x * 3.)), .3); }',
    'float kern = smoothstep(.1, .03, d); gl_FragColor = vec4((vC * h * h * h * .24 + vec3(1., .72, .38) * kern * 3.2) * vA, 1.);'), lp = lamps.geometry.attributes; for (const k of ['position', 'aS']) lp[k].setUsage(THREE.DynamicDrawUsage);
  // Blütenstaub: treibt mit dem Wind vom Wald zur Burg und blitzt im Licht auf
  const dust = points(DUST, (i, pos, s, c) => { pos(hash(i) * (W + 6) - 4, .3 + hash(i + 50) * 3.2, hash(i + 90) * (D + 7) - 3); s(hash(i + 13) * 60, .05 + hash(i + 23) * .06, .12 + hash(i + 33) * .2, 0); c(1, .86, .58); },
    `void main() { float q = aS.x; vec3 p = position; p.x = mod(p.x + 4. + uT * aS.z, ${(W + 6).toFixed(1)}) - 4.; p.y += sin(uT * .5 + q) * .35; p.z += sin(uT * .23 + q * 2.) * .5; float rand = smoothstep(-4., -2., p.x) * smoothstep(${(W + 2).toFixed(1)}, ${W.toFixed(1)}, p.x); put(p, aS.y, rand * mix(.75, .4, uDusk) * (.2 + .8 * pow(.5 + .5 * sin(uT * 1.7 + q * 7.), 5.)), .1); }`, 'gl_FragColor = vec4(vC * smoothstep(1., .1, d) * vA * 1.5, 1.);');

  // ---------- Leuchtende Pilze: Grüppchen am Rand und ein Hexenring auf der Wiese vorn ----------
  const caps = [], nest = (x, z, n, r, s) => { for (let i = 0; i < n; i++) { const q = caps.length, a = i * 2.4 + x, d = r * Math.sqrt((i + .3) / n); caps.push([x + Math.cos(a) * d, z + Math.sin(a) * d, s * .72 * (.55 + hash(q) * .75), q]); } };
  (G.KOOP ? Array.from({ length: 14 }, (_, i) => rim(i + 200, -1.5 + hash(i) * 1.6)) : [[-.6, 1.6], [-1.3, 4.6], [-.4, 8.1], [-1.1, 11.6], [2.6, -1], [7.3, -1.3], [11.6, -.9], [16.4, -1.2], [1.4, 13.9], [6.9, 14.4], [18.9, 14.1], [21.3, 13.7]]).forEach(([x, z], i) => nest(x, z, 4 + i % 4, .42, .3));
  const ring = G.KOOP ? rim(77, -.8) : [11.4, 14.7]; for (let i = 0; i < 13; i++) { const a = i / 13 * TAU; caps.push([ring[0] + Math.cos(a) * 1.05, ring[1] + Math.sin(a) * .8, .15 + hash(i + 4) * .1, caps.length]); }
  const lathe = p => new THREE.LatheGeometry(p.map(a => new THREE.Vector2(...a)), 14), paint = (g, f) => { const p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) c.push(...f(p.getX(i), p.getY(i), p.getZ(i))); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; };
  const hut = paint(lathe([[.02, .66], [.3, .62], [.46, .6], [.5, .66], [.44, .82], [.28, .96], [.1, 1.02], [0, 1.03]]), (x, y) => { const k = y < .64 ? 1.5 : .1 + .5 * (1 - (y - .64) / .4) ** 2; return [k, k, k]; }), stiel = lathe([[.1, -.15], [.09, .1], [.065, .4], [.08, .64]]);
  const glowing = (geo, base, power) => { const m = new THREE.MeshStandardMaterial({ color: K.lin(base), roughness: .6, emissive: 0xffffff }); m.userData.power = power;
    m.onBeforeCompile = s => { s.uniforms.uT = U.uT; s.vertexShader = 'uniform float uT; varying vec3 vE;\n' + (geo.attributes.color ? 'attribute vec3 color;\n' : '') + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vE = instanceColor * (.8 + .2 * sin(uT * 1.1 + instanceMatrix[3].x * 3.))${geo.attributes.color ? ' * color' : ' * .3'};`); s.fragmentShader = 'varying vec3 vE;\n' + s.fragmentShader.replace('#include <color_fragment>', '').replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = emissive * vE;'); };
    m.customProgramCacheKey = () => 'pilz' + (geo.attributes.color ? 1 : 0); const o = new THREE.InstancedMesh(geo, m, caps.length); o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(caps.length * 3), 3); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; group.add(o); return o; };
  const pilze = [glowing(hut, 0x35504f, 1), glowing(stiel, 0x8f8a74, .5)], o3 = new THREE.Object3D(), col = new THREE.Color();
  caps.forEach(([x, z, s, q], i) => { o3.position.set(x, G.height(x, z) + .02, z); o3.rotation.set((hash(q + 2) - .5) * .5, hash(q + 6) * TAU, (hash(q + 3) - .5) * .5); o3.scale.set(s * .8, s, s * .8); o3.updateMatrix(); col.setRGB(...(q % 7 === 3 ? LILA : q % 5 === 1 ? GREEN : GHOST)); for (const m of pilze) { m.setMatrixAt(i, o3.matrix); m.setColorAt(i, col); } });

  let last = 0, fight = 0, bless = 0;
  const update = (time, o = {}) => {
    const dt = Math.min(.1, Math.max(0, time - last)), zu = (v, w, k) => v + (w - v) * Math.min(1, dt * k); last = time; U.uT.value = calm ? 20 : time % 6283;
    fight = zu(fight, o.phase === 'fight' ? 1 : 0, 1); bless = zu(bless, o.phase === 'bless' || o.phase === 'won' ? 1 : 0, .8); U.uFight.value = fight; U.uBless.value = bless; U.uDusk.value = o.dusk || 0;
    const n = Math.min(MAXL, o.lit || 0); lamps.visible = n > 0; lamps.geometry.setDrawRange(0, n); for (let i = 0; i < n; i++) { const l = o.lamps[i]; lp.position.setXYZ(i, l.x, l.y, l.z); lp.aS.setY(i, l.on); } if (n) lp.position.needsUpdate = lp.aS.needsUpdate = true;
    for (const m of pilze) m.material.emissiveIntensity = (.35 + (o.dusk || 0) * 1.5 + bless * .6) * m.material.userData.power;
  };
  update(0);
  return { group, update, setQuality: k => { const q = { ultra: 1, hoch: 1, mittel: .7, niedrig: .45 }[k] || 1; flies.geometry.setDrawRange(0, Math.round(FLIES * q)); dust.geometry.setDrawRange(0, Math.round(DUST * q)); dust.visible = k !== 'niedrig'; } };
};
});
