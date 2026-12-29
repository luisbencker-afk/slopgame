// Wegwahl im Bild (Regeln: S.weg in sim.js, Werte in G.WEG und G.WEGE, data.js). Nur Darstellung, liest den Spielstand und ändert ihn nie.
// G.createWegBild({ scene, world, post, seite }) → { licht(now, dt, weg), nebel (0..1), name }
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
G.createWegBild = ({ scene, world, post, seite = () => 0 }) => {
  const KO = G.KOOP ? G.CENTER : null, W = G.CFG.W, H = G.CFG.H, calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const k = { w_blut: 0, w_nebel: 0, w_flut: 0 }, out = { nebel: 0, name: null, licht, weg() { for (const m of [schwaden, mond]) if (m) { scene.remove(m); m.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); } } }; let was = '', T = 0;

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

  // ---------- Roter Mond: eine Kugel, die an fester Stelle hinter dem Waldrand der betrachteten Seite aufgeht. Hügel und Bäume verdecken sie, beim Schwenken bleibt sie stehen.
  // Der Himmel ist nie im Bild, weil die Kamera von oben blickt; darum steht der Mond tief über dem Boden ----------
  let mond = null, mondSeite = -1, mondDa = 0;
  const MOND = { u: [14.5, 13, 16, 11.5, 17.5, 10], v: -7.5, y: .9, r: 2.9 }; // u vom Wald zur Burg, v auf die Kamera zu, wie in view.js; der flachste trockene Platz gewinnt, bei Gleichstand der erste
  function buildMond() {
    const u = { uO: { value: 0 }, uT: G.SURF.uniforms.uT }, m = (vs, fs, o) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: vs, fragmentShader: fs, ...o });
    mond = new THREE.Group(); mond.name = 'geist-mond';
    const kugel = new THREE.Mesh(new THREE.SphereGeometry(MOND.r, 48, 32), m('varying vec3 vP, vN; void main() { vP = position; vN = normalMatrix * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      'varying vec3 vP, vN; uniform float uO, uT;\n' + G.SURF.GLSL + `void main() {
        vec3 p = vP / ${MOND.r.toFixed(2)}; vec2 q = vec2(p.x + p.z * .35, p.y - p.z * .5); float rand = clamp(normalize(vN).z, 0., 1.), n = sF(q * 1.4 + 4.) * .6 + sF(q * 3.6 + 9.) * .4, dunst = smoothstep(-.55, .5, p.y + (sF(vec2(q.x * 1.5 + uT * .03, 2.)) - .5) * .5);
        vec3 c = mix(vec3(.5, .05, .02), vec3(1.15, .27, .1), smoothstep(.3, .68, n)) * (.4 + .7 * rand); gl_FragColor = vec4(mix(vec3(.3, .03, .015), c, dunst), uO * smoothstep(0., .16, rand) * mix(.25, 1., dunst)); }`));
    // Hof: immer zur Kamera gedreht, liegt als Schein in der Luft
    const hof = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m('varying vec2 vQ; void main() { vQ = position.xy; vec4 c = modelViewMatrix * vec4(0., 0., 0., 1.); gl_Position = projectionMatrix * (c + vec4(position.xy * ' + (MOND.r * 3.4).toFixed(2) + ', 0., 0.)); }',
      'varying vec2 vQ; uniform float uO; void main() { float r = length(vQ); if (r > 1.) discard; float a = pow(1. - r, 2.2); gl_FragColor = vec4(vec3(.48, .065, .024) * a * uO, 1.); }', { blending: THREE.AdditiveBlending, depthTest: false }));
    kugel.renderOrder = 7; hof.renderOrder = 6; hof.frustumCulled = false; mond.add(hof, kugel); scene.add(mond);
  }
  function stelle(s) { // fester Platz in der Welt, je Seite einer
    const ort = u => { if (!KO) return [u, MOND.v]; const a = Math.PI - s * Math.PI / 3, ox = Math.cos(a), oz = Math.sin(a), r = KO.ap + 24.2 - u, q = MOND.v - 6.5; return [KO.x + ox * r + oz * q, KO.z + oz * r - ox * q]; };
    let best = null, wert = 1e9; for (const u of MOND.u) { const [x, z] = ort(u), h = G.height(x, z), w = Math.max(0, h - .5) + (h < -.05 ? 2 : 0); if (w < wert - .05) { wert = w; best = [x, Math.min(h, 2), z]; } }
    mondSeite = s; mond.position.set(best[0], best[1] + MOND.y, best[2]); mond.rotation.y = KO ? s * Math.PI / 3 : 0;
  }

  function licht(now, dt, weg) {
    T += dt; let moving = false; out.name = weg || null;
    for (const w in k) { const z = w === weg ? 1 : 0; if (k[w] !== z) { k[w] = calm ? z : k[w] + clamp(z - k[w], -dt * .8, dt * .8); moving = true; } if (!k[w]) continue; const L = LICHT[w], q = ease(k[w]) * L.mix;
      for (const c of ['sun', 'hemi', 'fog']) now[c].lerp(L[c], q); for (const c of ['si', 'hi', 'air', 'mag']) now[c] += (L[c] - now[c]) * q; now.night = Math.max(now.night, L.night * ease(k[w])); for (const c of ['mul', 'lo', 'top']) now[c].lerp(Z.set(...L[c]), q); }
    // fertig gewechselt: gespeicherte Landschaft genau einmal neu
    const key = moving ? was : (weg || '-'); if (key !== was) { was = key; post.stale = true; }
    out.nebel = ease(k.w_nebel);
    if (k.w_nebel && !schwaden && G.SURF) buildNebel(); if (schwaden) { schwaden.visible = k.w_nebel > 0; if (schwaden.visible) { schwaden.material.uniforms.uO.value = .5 * out.nebel; ziehen(); } }
    if (k.w_blut && !mond && G.SURF) buildMond();
    if (mond) { // dreht die Ansicht zu einer anderen Seite, verblasst er dort und geht hier auf
      mond.visible = k.w_blut > 0; const s = seite(); if (!mond.visible) mondSeite = -1; else { if (mondSeite < 0) { stelle(s); mondDa = 1; } if (s !== mondSeite) { mondDa -= dt * 3; if (mondDa <= 0) { mondDa = 0; stelle(s); } } else if (mondDa < 1) mondDa = Math.min(1, mondDa + dt * 1.5); mond.children[0].material.uniforms.uO.value = ease(k.w_blut) * ease(clamp(mondDa, 0, 1)); }
    }
    if (world.flut) world.flut(ease(k.w_flut));
  }
  return out;
};
}
