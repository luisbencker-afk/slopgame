// Wegwahl im Bild (Regeln: S.weg in sim.js, Werte in G.WEG und G.WEGE, data.js). Nur Darstellung, liest den Spielstand und ändert ihn nie.
// G.createWegBild({ scene, world, cam, post, oben }) → { licht(now, dt, weg), nebel (0..1), name }
//  licht mischt Blutmond, Nebel und Hochwasser in die Tageszeit (view.js, daylight). Gewechselt wird nur zwischen den Wellen;
//  ist der Wechsel fertig, wird die gespeicherte Landschaft einmal neu verlangt (post.stale), während der Welle bleibt sie stehen
{
const lin = h => new THREE.Color(h).convertSRGBToLinear(), clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = k => k * k * (3 - 2 * k);
// sun..night wie bei DAY in view.js; mix: wie weit der Weg die Tageszeit verdrängt
const LICHT = {
  w_blut:  { sun: lin(0xf0503c), si: .72, hemi: lin(0x8a6a90), hi: 1.7, fog: lin(0x3a171c), mul: [.7, .54, .6], lo: [1.04, .92, 1.05], top: [1.07, .97, .92], air: .02, mag: .5, night: .8, mix: .86 },
  w_nebel: { sun: lin(0xd8dde0), si: .5, hemi: lin(0xa9b6c2), hi: 1.7, fog: lin(0x98a3a8), mul: [.86, .89, .92], lo: [1, 1.01, 1.04], top: [.98, 1, 1.01], air: .01, mag: .2, night: .3, mix: .75 },
  w_flut:  { sun: lin(0xb9cbe0), si: .7, hemi: lin(0x86a0c0), hi: 1.5, fog: lin(0x627482), mul: [.8, .87, .95], lo: [.9, 1, 1.1], top: [.98, 1.01, 1.02], air: .014, mag: .2, night: .35, mix: .6 },
};
G.createWegBild = ({ scene, world, cam, post, oben = () => 0 }) => {
  const KO = G.KOOP ? G.CENTER : null, W = G.CFG.W, H = G.CFG.H, calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const k = { w_blut: 0, w_nebel: 0, w_flut: 0 }, out = { nebel: 0, name: null, licht, weg() { for (const m of [schwaden, mond]) if (m) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); } } }; let was = '', T = 0;

  // ---------- Schwaden: weiche, flache Scheiben, die dicht über dem Boden ziehen; über Kuppen und Trupps bleibt die Sicht frei ----------
  let schwaden = null; const PL = [];
  function buildNebel() {
    const hash = i => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); };
    for (let i = 0; PL.length < (KO ? 46 * G.SIDES : 58) && i < 6000; i++) { const x = KO ? hash(i) * W : -5 + hash(i) * (W + 5), z = KO ? hash(i + 9000) * H : -5 + hash(i + 9000) * (H + 7); if (KO && (G.prog(x, z) < -5 || G.prog(x, z) > 22.6 || G.reach(x, z) < -3)) continue; const y = G.height(x, z); if (y > 1.1 && hash(i + 77) < .7) continue; PL.push([x, y + .35 + hash(i + 5) * .5, z, 2.4 + hash(i + 3) * 2.8, hash(i + 8)]); }
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: G.SURF.uniforms.uT, uC: { value: lin(0xb4bec4) }, uO: { value: 0 } },
      vertexShader: 'varying vec2 vQ; varying vec3 vI; void main() { vQ = position.xy; vec4 c = instanceMatrix * vec4(0., 0., 0., 1.); float s = length(instanceMatrix[0].xyz); vI = vec3(c.xz, instanceMatrix[1].y); gl_Position = projectionMatrix * viewMatrix * vec4(c.xyz + vec3(position.x * s, 0., -position.y * s * .62), 1.); }',
      fragmentShader: 'varying vec2 vQ; varying vec3 vI; uniform float uT, uO; uniform vec3 uC;\n' + G.SURF.GLSL + 'void main() { float r = length(vQ); if (r > 1.) discard; float n = sF(vQ * 1.5 + vI.xy * 2.3 + vec2(uT * .05, 0.)); float a = smoothstep(1., .05, r + (n - .5) * .9) * smoothstep(.25, .75, n) * uO; gl_FragColor = vec4(uC * (.85 + .3 * n), a); }' });
    schwaden = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), m, PL.length); schwaden.name = 'geist-nebel'; schwaden.frustumCulled = false; schwaden.renderOrder = 6; scene.add(schwaden);
  }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), Z = new THREE.Vector3();
  function ziehen() { PL.forEach(([x, y, z, s, a], i) => { const t = calm ? 0 : T; P.set(x + Math.sin(t * .09 + a * 40) * 1.6, y + Math.sin(t * .2 + a * 9) * .06, z + Math.cos(t * .06 + a * 23) * .9); schwaden.setMatrixAt(i, M.compose(P, Q, Z.set(s, 1, s))); }); schwaden.instanceMatrix.needsUpdate = true; }

  // ---------- Roter Mond: Die Kamera blickt von oben, der Himmel liegt über dem Bildrand. Deshalb versinkt die Ferne oben in rotem Dunst, darin steht der Mond ----------
  let mond = null;
  function buildMond() {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { uO: { value: 0 }, uA: { value: 1 }, uTop: { value: 1 }, uT: G.SURF.uniforms.uT },
      vertexShader: 'varying vec2 vQ; void main() { vQ = position.xy; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: 'varying vec2 vQ; uniform float uO, uA, uTop, uT;\n' + G.SURF.GLSL + `void main() {
        float dy = uTop - vQ.y, R = .15; if (dy > .75) discard; vec2 q = vec2((vQ.x - .3) * uA, dy - R * 1.25) / R; float r = length(q), d = smoothstep(1.02, .96, r), n = sF(q * 1.4 + 4.) * .6 + sF(q * 3.6 + 9.) * .4, rand = sqrt(max(0., 1. - r * r));
        float zug = sF(vec2(vQ.x * uA * 1.6 + uT * .012, dy * 5.)), band = smoothstep(.62, .16, dy + (zug - .5) * .2) * .94;
        vec3 him = mix(vec3(.05, .008, .012), vec3(.2, .03, .022), exp(-r * .28)) * (.7 + .6 * zug), c = mix(vec3(.5, .05, .02), vec3(1.15, .27, .1), smoothstep(.3, .68, n)) * (.45 + .65 * rand);
        float hof = exp(-max(0., r - 1.) * 1.1) * .55 * (.75 + .5 * zug); him += vec3(.75, .1, .04) * hof; float wolke = smoothstep(.55, .75, sF(vec2(q.x * .5 + uT * .02, q.y * 2.2))) * .55;
        gl_FragColor = vec4(mix(him, mix(c, him, wolke), d), max(max(band, d * .97), hof * .8) * uO); }` });
    mond = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); mond.name = 'geist-mond'; mond.frustumCulled = false; mond.renderOrder = 7; scene.add(mond);
  }

  function licht(now, dt, weg) {
    T += dt; let moving = false; out.name = weg || null;
    for (const w in k) { const z = w === weg ? 1 : 0; if (k[w] !== z) { k[w] = calm ? z : k[w] + clamp(z - k[w], -dt * .8, dt * .8); moving = true; } if (!k[w]) continue; const L = LICHT[w], q = ease(k[w]) * L.mix;
      for (const c of ['sun', 'hemi', 'fog']) now[c].lerp(L[c], q); for (const c of ['si', 'hi', 'air', 'mag']) now[c] += (L[c] - now[c]) * q; now.night = Math.max(now.night, L.night * ease(k[w])); for (const c of ['mul', 'lo', 'top']) now[c].lerp(Z.set(...L[c]), q); }
    // fertig gewechselt: gespeicherte Landschaft genau einmal neu
    const key = moving ? was : (weg || '-'); if (key !== was) { was = key; post.stale = true; }
    out.nebel = ease(k.w_nebel);
    if (k.w_nebel && !schwaden && G.SURF) buildNebel(); if (schwaden) { schwaden.visible = k.w_nebel > 0; if (schwaden.visible) { schwaden.material.uniforms.uO.value = .5 * out.nebel; ziehen(); } }
    if (k.w_blut && !mond && G.SURF) buildMond(); if (mond) { mond.visible = k.w_blut > 0; if (mond.visible) { mond.material.uniforms.uO.value = ease(k.w_blut); mond.material.uniforms.uA.value = cam.aspect; mond.material.uniforms.uTop.value = 1 - 2 * oben(); } }
    if (world.flut) world.flut(ease(k.w_flut));
  }
  return out;
};
}
