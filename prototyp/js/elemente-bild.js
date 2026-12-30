// Bilder zu elemente.js, Rahmen: Shader-Bausteine für Flächen am Boden, Tafeln und Bänder. Die Effekte selbst stehen in el-feuer.js, el-blitz.js, el-wasser.js und el-frost.js,
// geladen nach dieser Datei. Jede hängt sich mit G.FX_EL.push(A => ({ flaeche, stoss, draw })) ein:
//   flaeche: { k: (b, k, dt, S) => … }  zeichnet jeden Frame eine Fläche aus S.boden; k = 0..1 Ein- und Ausblenden
//   stoss:   { t: { dauer, start(f), draw(o, k, dt) } }  einmaliges Ereignis; o = { ...f, saat }, k = 0..1. dauer 0: nur start
//   draw(S, dt): alles, was am Stand selbst hängt (nasse Gegner)
// Alle Shader geben vormultiplizierte Farbe aus: rgb linear und beliebig hell (über 1 leuchtet es und strahlt aus), a deckt den Grund ab. rgb ohne a ist reines Licht.
G.FX_EL = [];
G.FX_ELEMENTE = X => {
  const GLSL = `uniform float uT;
    float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    vec2 h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
    float rau(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + vec2(1., 1.)), f.x), f.y); }
    float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * rau(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= .5; } return s; }
    float grat(vec2 p) { return 1. - abs(rau(p) * 2. - 1.); }
    vec2 zellen(vec2 p) { vec2 i = floor(p), f = fract(p); float a = 8., b = 8.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), d = g + h2(i + g) - f; float l = dot(d, d); if (l < a) { b = a; a = l; } else if (l < b) b = l; } return sqrt(vec2(a, b)); }
    vec4 fertig(vec3 c, float a) { if (!(c.r + c.g + c.b + a < 1e6)) discard; return vec4(clamp(c, 0., 30.), clamp(a, 0., 1.)); }`; // ein einziger ungültiger Punkt würde über das Leuchten das ganze Bild schwarz machen
  const root = new THREE.Group(), zeit = { value: 0 }; X.root.add(root); const pools = [];
  const stoff = (vert, frag, o = {}) => new THREE.ShaderMaterial({ uniforms: { uT: zeit, ...o.uniforms }, vertexShader: vert, fragmentShader: 'varying vec2 q; varying vec4 P; varying vec3 F, W;\n' + GLSL + '\n' + (o.kopf || '') + '\nvoid main() {' + frag + '}', transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 });
  const dazu = (m, order) => { m.frustumCulled = false; m.layers.set(1); m.renderOrder = order; m.visible = false; root.add(m); return m; };
  const F1 = new THREE.Color(1, 1, 1), farbe = c => c === undefined ? F1 : typeof c === 'number' ? X.C(c) : c;
  // Fläche am Gelände: runde Scheibe, die der Bodenhöhe folgt. frag: q = Ort in -1..1 (Rand bei length(q) = 1), P = freie Werte, F = Farbe, W = Ort in der Welt
  // put(wer, x, z, r, [p0, p1, p2, p3], farbe): wer = beliebiges Objekt, das die Fläche über die Frames wiedererkennt
  const spiegel = (x, z) => { const y = X.gy(x, z); return G.waterDist && G.waterY && G.waterDist(x, z) < 1.3 ? Math.max(y, G.waterY(z)) : y; }; // im Bach zählt der Wasserspiegel, nicht das Bachbett
  const boden = (frag, { max = 10, order = 3, lift = .06, kopf, ringe = 9, ecken = 34, maske } = {}) => {
    const vert = (maske ? 'attribute float mk; varying float M; ' : '') + 'attribute vec2 lok; uniform vec4 uP; uniform vec3 uF; varying vec2 q; varying vec4 P; varying vec3 F, W; void main() { q = lok; P = uP; F = uF; W = position; ' + (maske ? 'M = mk; ' : '') + ' gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }';
    const frei = [], an = new Map(), idx = []; for (let j = 0; j < ringe; j++) for (let i = 0; i < ecken; i++) { const a = j * (ecken + 1) + i, b = a + ecken + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const lok = []; for (let j = 0; j <= ringe; j++) for (let i = 0; i <= ecken; i++) { const w = i / ecken * Math.PI * 2, d = j / ringe; lok.push(Math.cos(w) * d, Math.sin(w) * d); }
    const bau = () => { const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('lok', new THREE.Float32BufferAttribute(lok, 2)); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(lok.length / 2 * 3), 3)); if (maske) g.setAttribute('mk', new THREE.BufferAttribute(new Float32Array(lok.length / 2), 1)); return dazu(new THREE.Mesh(g, stoff(vert, frag, { kopf: (maske ? 'varying float M; ' : '') + (kopf || ''), uniforms: { uP: { value: new THREE.Vector4() }, uF: { value: new THREE.Color() } } })), order); };
    frei.push(bau()); const pool = { neu() { for (const o of an.values()) o.da = false; }, ende() { for (const [k, o] of an) if (!o.da) { o.m.visible = false; an.delete(k); frei.push(o.m); } }, put(wer, x, z, r, p = [1, 0, 0, 0], c) {
      let o = an.get(wer); if (!o) { if (an.size >= max) return; o = { m: frei.pop() || bau(), da: true, x: NaN, r: 0 }; an.set(wer, o); } o.da = true; const m = o.m; m.visible = true;
      if (o.x !== x || o.z !== z || o.r !== r) { o.x = x; o.z = z; o.r = r; const A = m.geometry.attributes.position, d = A.array; for (let i = 0; i < lok.length / 2; i++) { const u = x + lok[i * 2] * r, v = z + lok[i * 2 + 1] * r; d[i * 3] = u; d[i * 3 + 1] = spiegel(u, v) + lift; d[i * 3 + 2] = v; if (maske) m.geometry.attributes.mk.array[i] = maske(u, v); } A.needsUpdate = true; if (maske) m.geometry.attributes.mk.needsUpdate = true; }
      m.material.uniforms.uP.value.set(p[0] || 0, p[1] || 0, p[2] || 0, p[3] || 0); m.material.uniforms.uF.value.copy(farbe(c)); } }; pools.push(pool); return pool;
  };
  // Tafeln, immer zur Kamera gedreht. frag wie oben, q.y = 1 oben. put(x, y, z, breite, höhe, p, farbe): Mitte und halbe Maße. steht: true dreht nur um die Hochachse (Flammen, Gischt)
  const tafeln = (frag, { max = 200, order = 5, kopf, steht = false } = {}) => {
    const vert = `attribute vec4 ort, wert; attribute vec3 ton; varying vec2 q; varying vec4 P; varying vec3 F, W; void main() { q = position.xy; P = wert; F = ton; W = ort.xyz; vec2 s = vec2(ort.w, ton.z * 0. + hoch); ${steht ? 'vec3 r = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0])); vec4 v = viewMatrix * vec4(ort.xyz + r * q.x * s.x + vec3(0., q.y * s.y, 0.), 1.);' : 'vec4 v = viewMatrix * vec4(ort.xyz, 1.); v.xy += q * s;'} gl_Position = projectionMatrix * v; }`.replace('attribute vec4 ort', 'attribute float hoch; attribute vec4 ort');
    const g = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(2, 2); g.setIndex(pl.index); g.setAttribute('position', pl.attributes.position); const att = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * k), k).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }, O = att('ort', 4), W = att('wert', 4), T = att('ton', 3), H = att('hoch', 1);
    const m = dazu(new THREE.Mesh(g, stoff(vert, frag, { kopf })), order); let n = 0; const pool = { neu() { n = 0; }, ende() { g.instanceCount = n; m.visible = n > 0; if (n) for (const a of [O, W, T, H]) { a.updateRange.count = n * a.itemSize; a.needsUpdate = true; } },
      put(x, y, z, b, h, p = [1, 0, 0, 0], c) { if (n >= max) return; const f = farbe(c); O.array.set([x, y, z, b], n * 4); H.array[n] = h; W.array.set([p[0] || 0, p[1] || 0, p[2] || 0, p[3] || 0], n * 4); T.array.set([f.r, f.g, f.b], n * 3); n++; } }; pools.push(pool); return pool;
  };
  // Bänder zwischen Punkten, zur Kamera gedreht. q.x = -1..1 quer, q.y = Lauf entlang des Bands (0 am Anfang, wächst in Weltmaß). zug(punkte [[x, y, z, breite], …], p, farbe)
  const baender = (frag, { max = 700, order = 5, kopf } = {}) => {
    const vert = `attribute vec4 a4, b4, wert; attribute vec3 ton; attribute vec2 lauf; varying vec2 q; varying vec4 P; varying vec3 F, W; void main() { float e = position.y * .5 + .5; vec3 w = mix(a4.xyz, b4.xyz, e); q = vec2(position.x, mix(lauf.x, lauf.y, e)); P = wert; F = ton; W = w; vec4 A = viewMatrix * vec4(a4.xyz, 1.), B = viewMatrix * vec4(b4.xyz, 1.), v = mix(A, B, e); vec2 d = B.xy - A.xy; float l = length(d); d = l > 1e-5 ? d / l : vec2(0., 1.); v.xy += vec2(-d.y, d.x) * position.x * mix(a4.w, b4.w, e); gl_Position = projectionMatrix * v; }`;
    const g = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(2, 2); g.setIndex(pl.index); g.setAttribute('position', pl.attributes.position); const att = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * k), k).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }, A = att('a4', 4), B = att('b4', 4), W = att('wert', 4), T = att('ton', 3), L = att('lauf', 2);
    const m = dazu(new THREE.Mesh(g, stoff(vert, frag, { kopf })), order); let n = 0; const pool = { neu() { n = 0; }, ende() { g.instanceCount = n; m.visible = n > 0; if (n) for (const a of [A, B, W, T, L]) { a.updateRange.count = n * a.itemSize; a.needsUpdate = true; } },
      zug(l, p = [1, 0, 0, 0], c) { const f = farbe(c); let s = 0; for (let i = 1; i < l.length; i++) { if (n >= max) return; const a = l[i - 1], b = l[i], d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); A.array.set(a.slice(0, 4), n * 4); B.array.set(b.slice(0, 4), n * 4); W.array.set([p[0] || 0, p[1] || 0, p[2] || 0, p[3] || 0], n * 4); T.array.set([f.r, f.g, f.b], n * 3); L.array.set([s, s + d], n * 2); s += d; n++; } } }; pools.push(pool); return pool;
  };
  const A = { ...X, X, get T() { return X.calm ? 0 : X.T; }, get calm() { return X.calm; }, root, stoff, dazu, zeit, boden, tafeln, baender, rnd: (a, b) => a + Math.random() * (b - a), clamp: (v, a, b) => v < a ? a : v > b ? b : v, h1: n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }, nr: b => b.nr || (b.nr = Math.random() * 90 + 1), CHIP: 0, DUST: 1, GLOW: 2, WOOD: 3, FUNKE: 4 };
  const teile = G.FX_EL.map(f => f(A)), flaeche = Object.assign({}, ...teile.map(t => t.flaeche)), stoss = Object.assign({}, ...teile.map(t => t.stoss)); let laeuft = [];
  const alle = f => { for (const p of pools) p[f](); };
  // Die Grafikkarte übersetzt einen Shader erst, wenn er zum ersten Mal gezeichnet wird, und stockt dabei. Darum kommt schon in der Vorbereitung je Bild einer an die Reihe, mit leerem Netz
  const kalt = []; root.traverse(m => { if (m.isMesh || m.isPoints) kalt.push(m); }); let warm = null, takt = 0;
  const waermen = () => { if (warm) { warm.m.geometry.setDrawRange(0, warm.n); warm.m.visible = warm.v; warm = null; } if (!kalt.length || ++takt % 3) return; const m = kalt.pop(); if (m.visible) return; warm = { m, n: m.geometry.drawRange.count, v: false }; m.geometry.setDrawRange(0, 0); m.visible = true; };
  return {
    clear() { laeuft = []; for (const t of teile) if (t.clear) t.clear(); alle('neu'); alle('ende'); },
    start(f) { const s = stoss[f.t]; if (!s) return false; if (s.start) s.start(f); if (s.dauer && laeuft.length < 60) laeuft.push({ ...f, saat: Math.random() * 90, k: 0 }); return true; },
    draw(S, dt) {
      waermen(); zeit.value = (X.calm ? 0 : X.T) % 600; alle('neu'); for (const b of S.boden || []) if (flaeche[b.k]) flaeche[b.k](b, A.clamp(Math.min(b.t * 4 + .1, (b.ende - b.t) * 2), 0, 1), dt, S);
      for (const o of laeuft) { stoss[o.t].draw(o, o.k, dt); o.k += dt / stoss[o.t].dauer; } if (laeuft.some(o => o.k >= 1)) laeuft = laeuft.filter(o => o.k < 1); for (const t of teile) if (t.draw) t.draw(S, dt); alle('ende');
    },
  };
};
