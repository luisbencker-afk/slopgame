// Aura für Trupps der Stufen 2 und 3: Runenkreis am Boden, Heiligenschein über dem Hauptmann, aufsteigende Funken. Nur Bild, keine Regeln.
// G.createAura(scene) -> { mesh, begin(t), trupp(e, lvl, x, z, kopf), end() }; kopf = { x, y, z } über dem Hauptmann. Ein einziger Zeichenaufruf für alle Trupps
(() => {
  const MAX = 90, G1 = 7, FUNKEN = 9, NV = G1 * G1 + 4 + FUNKEN * 4, NI = (G1 - 1) * (G1 - 1) * 6 + 6 + FUNKEN * 6, R = [0, 0, 1.12, 1.42];
  // Bild: links Siegel Stufe 2, rechts Siegel Stufe 3; r = Linien, g = weicher Schein
  function siegel() {
    const N = 512, cv = document.createElement('canvas'); cv.width = N * 2; cv.height = N; const x = cv.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, N * 2, N); x.globalCompositeOperation = 'lighter';
    const RUNEN = ['M0-9V9M0-9L6-3M0-2L6 4', 'M-5-9V9M-5-9L5 0L-5 9', 'M-5-9V9M5-9V9M-5-4L5 4', 'M0-9V9M-6-4L0-9L6-4', 'M-4-9V9M-4-9L5-4L-4 1L5 9', 'M-5-9L5 9M5-9L-5 9', 'M0-9V9M-6 0L6-5', 'M-5 9V-4L0-9L5-4V9'];
    for (const s of [0, 1]) {
      const cx = N * s + N / 2, cy = N / 2, kreis = (r, w, a = 1) => { x.globalAlpha = a; x.lineWidth = w; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke(); };
      const g = x.createRadialGradient(cx, cy, 20, cx, cy, 250); g.addColorStop(0, 'rgb(0,60,0)'); g.addColorStop(.62, 'rgb(0,95,0)'); g.addColorStop(.8, 'rgb(0,150,0)'); g.addColorStop(1, 'rgb(0,0,0)'); x.globalAlpha = 1; x.fillStyle = g; x.beginPath(); x.arc(cx, cy, 250, 0, 7); x.fill();
      x.strokeStyle = '#f00'; x.lineCap = 'round'; x.lineJoin = 'round'; const ra = s ? 196 : 206; kreis(ra, 7); kreis(ra - 44, 4, .9); if (s) { kreis(ra + 9, 2.5, .8); kreis(92, 3, .5); }
      const n = s ? 20 : 14; for (let i = 0; i < n; i++) { x.save(); x.translate(cx, cy); x.rotate(i / n * Math.PI * 2); x.translate(0, -(ra - 22)); x.scale(1.45, 1.45); x.globalAlpha = 1; x.lineWidth = 2.6; x.stroke(new Path2D(RUNEN[(i * 5 + s * 3) % 8])); x.restore(); }
      if (s) for (let i = 0; i < 16; i++) { x.save(); x.translate(cx, cy); x.rotate(i / 16 * Math.PI * 2); const l = i % 4 ? i % 2 ? 222 : 232 : 248; x.globalAlpha = 1; x.fillStyle = '#f00'; x.beginPath(); x.moveTo(-6, -ra - 10); x.lineTo(0, -l); x.lineTo(6, -ra - 10); x.fill(); x.restore(); } // Strahlenkranz
      for (let i = 0; i < (s ? 8 : 4); i++) { x.save(); x.translate(cx, cy); x.rotate(i / (s ? 8 : 4) * Math.PI * 2); x.globalAlpha = .75; x.fillStyle = '#f00'; const r = ra - 44; x.beginPath(); x.moveTo(0, -r); x.lineTo(9, -r + 16); x.lineTo(0, -r + 36); x.lineTo(-9, -r + 16); x.fill(); x.restore(); }
    }
    const t = new THREE.CanvasTexture(cv); t.anisotropy = 8; return t;
  }
  G.createAura = scene => {
    const g = new THREE.BufferGeometry(), attr = (n, k) => { const a = new THREE.BufferAttribute(new Float32Array(MAX * NV * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    const aP = attr('position', 3), aU = attr('uv', 2), aI = attr('art', 4), ix = new Uint32Array(MAX * NI); // art: Teil (0 Kreis, 1 Schein, 2 Funke), Stufe, Zufall, Stärke
    for (let q = 0, k = 0; q < MAX; q++) {
      const b = q * NV; for (let i = 0; i < G1 - 1; i++) for (let j = 0; j < G1 - 1; j++) { const a = b + i * G1 + j; ix.set([a, a + 1, a + G1, a + 1, a + G1 + 1, a + G1], k); k += 6; }
      for (let f = 0; f <= FUNKEN; f++) { const a = b + G1 * G1 + f * 4; ix.set([a, a + 1, a + 2, a, a + 2, a + 3], k); k += 6; }
    }
    g.setIndex(new THREE.BufferAttribute(ix, 1));
    const m = new THREE.ShaderMaterial({ uniforms: { bild: { value: siegel() }, zeit: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 art; varying vec4 a; varying vec2 u; uniform float zeit;
void main() { a = art; u = uv; vec4 p = vec4(position, 1.);
 if (art.x > .5 && art.x < 1.5) { float s = .31 + .012 * sin(zeit * 2.1 + art.z * 9.); p.xyz += vec3(uv.x * s, uv.x * .05 + .02 * sin(zeit * 1.6 + art.z * 7.), uv.y * s); }
 p = modelViewMatrix * p;
 if (art.x > 1.5) { float l = fract(zeit * (.22 + .12 * fract(art.z * 7.)) + art.z); vec4 h = modelViewMatrix * vec4(sin(zeit * 1.3 + art.z * 40.) * .08, l * 1.7, cos(zeit * 1.1 + art.z * 31.) * .08, 0.); p.xyz += h.xyz + vec3(uv * (.05 + .035 * fract(art.z * 13.)), 0.); a.w *= sin(l * 3.1416); }
 gl_Position = projectionMatrix * p; }`,
      fragmentShader: `uniform sampler2D bild; uniform float zeit; varying vec4 a; varying vec2 u;
void main() { bool gold = a.y > 2.5; vec3 c = gold ? vec3(1., .52, .10) : vec3(.38, .62, 1.), hell = gold ? vec3(1., .78, .34) : vec3(.72, .86, 1.); float l, s;
 if (a.x < .5) { float w = zeit * (gold ? .16 : -.10) + a.z * 6.; vec2 q = mat2(cos(w), -sin(w), sin(w), cos(w)) * u; if (dot(q, q) > 1.) discard; vec4 t = texture2D(bild, vec2((q.x * .5 + .5) * .5 + (gold ? .5 : 0.), q.y * .5 + .5));
  float puls = .86 + .14 * sin(zeit * 1.7 + a.z * 8.); l = t.r * puls; s = t.g * (gold ? .62 : .42) * puls; gl_FragColor = vec4((mix(c, hell, .5) * l * .95 + c * s * .8) * a.w, clamp(l * .75 + t.g * .34, 0., 1.) * a.w); }
 else if (a.x < 1.5) { float r = length(u); l = smoothstep(.13, .02, abs(r - .74)); s = smoothstep(.36, 0., abs(r - .74)); gl_FragColor = vec4((hell * l * 1.05 + c * s * .6) * a.w, l * .8 * a.w); }
 else { float r = length(u); l = smoothstep(.45, .1, r); s = smoothstep(1., 0., r); gl_FragColor = vec4((hell * l * 1.3 + c * s * .7) * a.w, l * .4 * a.w); } }` });
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.layers.set(1); mesh.visible = false; scene.add(mesh);
    const P = aP.array, U = aU.array, A = aI.array, ZU = e => { const s = Math.sin((e.id || 1) * 12.9898) * 43758.5453; return s - Math.floor(s); }; let n = 0;
    const setz = (k, x, y, z, u, v, t, l, r, a) => { P[k * 3] = x; P[k * 3 + 1] = y; P[k * 3 + 2] = z; U[k * 2] = u; U[k * 2 + 1] = v; A[k * 4] = t; A[k * 4 + 1] = l; A[k * 4 + 2] = r; A[k * 4 + 3] = a; };
    const ECK = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    return { mesh, begin(t) { n = 0; m.uniforms.zeit.value = t; },
      trupp(e, lvl, x, z, kopf) {
        if (n >= MAX || lvl < 2) return; const r = ZU(e), R1 = R[lvl], gold = lvl > 2; let k = n++ * NV;
        for (let i = 0; i < G1; i++) for (let j = 0; j < G1; j++) { const u = i / (G1 - 1) * 2 - 1, v = j / (G1 - 1) * 2 - 1, a = x + u * R1, b = z + v * R1; setz(k++, a, G.height(a, b) + .045, b, u, v, 0, lvl, r, 1); }
        for (const [u, v] of ECK) setz(k++, kopf.x, kopf.y, kopf.z, u, v, 1, lvl, r, gold ? 1 : 0);
        for (let f = 0; f < FUNKEN; f++) { const q = (r * 7 + f * .618) % 1, w = f * 2.4 + r * 6, d = .3 + .7 * ((f * .37 + r) % 1), a = x + Math.cos(w) * d, b = z + Math.sin(w) * d, h = G.height(a, b) + .05; for (const [u, v] of ECK) setz(k++, a, h, b, u, v, 2, lvl, q, gold ? 1 : 0); }
      },
      end() { mesh.visible = n > 0; if (!n) return; g.setDrawRange(0, n * NI); for (const a of [aP, aU, aI]) { a.updateRange.count = n * NV * a.itemSize; a.needsUpdate = true; } } };
  };
})();
