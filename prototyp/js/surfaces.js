// Oberflächen: kachelbare Texturen und passende Materialien. Lädt nach kit.js.
// Beim Start gemalte Texturen; über http(s) lädt SURF die Fotos aus assets/ nach und tauscht sie in denselben Texturen aus,
// alle Materialien ziehen von selbst nach. Farbe und Helligkeit bleiben auf die gemalte Fassung (Palette) geeicht.
// G.SURF.ready       Promise, erfüllt nach dem Laden (auch wenn Bilder fehlen; dann bleibt die gemalte Fassung) → { photos, failed }
// G.SURF.progress    0..1 für das Ladebild
// G.SURF.load(px)    Fotos mit höchstens px Kantenlänge neu laden (Stufen: 2048, 1024, 512)
// G.SURF.scan(name)  Promise auf { geometry, map, normalMap, roughnessMap } eines Felsscans · G.SURF.sky() Promise auf { data, width, height } (linear)
// Namen: grass litter dirt mud pebbles rock stonewall rubble plaster wood planks thatch shingles bark leaves needles cloth
// G.SURF.tex(name)   → { map, normalMap, roughnessMap, pack, mean, size, uMap, uPack, uMean, uInv }  (entsteht beim ersten Zugriff; u…: gemeinsame Uniforms, uInv = 1/size)
//    map: sRGB, bei leaves/needles mit Alpha als Umriss · mean: mittlere lineare Farbe [r,g,b] · size: Weltmaß einer Kachel
//    pack: r,g = Normale xy, b = Rauheit, a = Höhe (eine Textur statt zwei, für eigene Shader)
// G.SURF.mat(name, o) → MeshStandardMaterial. o:
//    color         sRGB-Hexwert oder lineare THREE.Color. Die Fläche hat im Mittel genau diese Farbe; ohne color und ohne vertexColors die Naturfarbe der Textur
//    vertexColors  Eckenfarben (linear, siehe K.lin) statt color
//    scale         Mustergröße, 1 = Standard, 2 = doppelt so groß
//    proj          'tri' (Standard, drei Richtungen) · 'wall' (u läuft waagerecht an der Wand entlang, v nach oben; für ebene, beliebig gedrehte Mauern und Dächer) · 'uv' (UVs der Geometrie in Weltmaßen; für Türme, Balken, Blattkarten)
//    turn          Muster um 90° drehen (Maserung, Halme und Rinde laufen sonst entlang v)
//    bump, rough   Stärke des Reliefs (1) und Faktor auf die Rauheit (1)
//    vertex, fragment, uniforms   eigener GLSL-Code nach begin_vertex (ändert transformed) bzw. nach der Farbe (ändert diffuseColor, sRough); uT = Zeit
//    side, alphaTest, transparent, opacity ... gehen unverändert an MeshStandardMaterial
//    InstancedMesh: Muster hängt an der Instanz (in Weltmaßen, je Instanz versetzt), instanceColor tönt zusätzlich
// G.SURF.make(name, size, S, paint) eigene Textur anmelden · G.SURF.uniforms.uT.value setzt models-world.js
{
const SURF = G.SURF = {}, PI = Math.PI, cache = {}, defs = {};
SURF.uniforms = { uT: { value: 0 } };
const hash = (i, j, s) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1442695041) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rgb = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255], lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// Malfläche: Höhe h, Farbe r/g/b (sRGB 0..1), Rauheit q, Deckung a; alles läuft an den Rändern herum
class Sheet {
  constructor(S, seed) { const n = S * S; this.S = S; this.n = n; this.seed = seed; for (const k of ['h', 'r', 'g', 'b', 'q', 'a']) this[k] = new Float32Array(n); this.a.fill(1); this.q.fill(.9); let s = seed * 7919 + 13; this.rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // glattes Rauschen mit px×py Zellen je Kachel, 0..1
  noise(px, py = px, seed = 0) {
    const S = this.S, o = new Float32Array(this.n), sd = this.seed * 31 + seed, xi = new Int32Array(S), xf = new Float32Array(S), row = new Float32Array(px + 1), nxt = new Float32Array(px + 1);
    for (let x = 0; x < S; x++) { const u = x / S * px, i = Math.floor(u), f = u - i; xi[x] = i; xf[x] = f * f * (3 - 2 * f); }
    for (let y = 0; y < S; y++) { const v = y / S * py, j = Math.floor(v), g = v - j, w = g * g * (3 - 2 * g); if (y === 0 || Math.floor((y - 1) / S * py) !== j) for (let i = 0; i <= px; i++) { row[i] = hash(i % px, j % py, sd); nxt[i] = hash(i % px, (j + 1) % py, sd); }
      for (let x = 0, n = y * S; x < S; x++, n++) { const i = xi[x], f = xf[x], a = row[i] + (row[i + 1] - row[i]) * f, b = nxt[i] + (nxt[i + 1] - nxt[i]) * f; o[n] = a + (b - a) * w; } }
    return o;
  }
  fbm(px, py = px, oct = 4, seed = 0) { let amp = .5, sum = 0; const o = new Float32Array(this.n); for (let k = 0; k < oct && Math.max(px, py) << k <= this.S / 2; k++, amp *= .5) { const l = this.noise(px << k, py << k, seed + k * 17); for (let i = 0; i < this.n; i++) o[i] += l[i] * amp; sum += amp; } for (let i = 0; i < this.n; i++) o[i] /= sum; return o; }
  each(f) { const S = this.S; for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) f(i, x, y); }
  set(i, c, k = 1) { this.r[i] = c[0] * k; this.g[i] = c[1] * k; this.b[i] = c[2] * k; }
  mul(i, k) { this.r[i] *= k; this.g[i] *= k; this.b[i] *= k; }
  mix(i, c, t) { this.r[i] += (c[0] - this.r[i]) * t; this.g[i] += (c[1] - this.g[i]) * t; this.b[i] += (c[2] - this.b[i]) * t; }
  // Halm oder Strohfaser: gebogene, nach oben ansteigende Linie, verdeckt Tieferes
  stroke(x, y, ang, len, w, h0, h1, c, bend = 0, q = .85) {
    const S = this.S, M = S - 1, n = Math.ceil(len); let a = ang;
    for (let k = 0; k <= n; k++) { const t = k / n, ww = w * (1 - t * t * .75), nx = -Math.sin(a), ny = Math.cos(a), H = h0 + (h1 - h0) * t, m = Math.ceil(ww);
      for (let e = -m; e <= m; e++) { const v = Math.abs(e) / (ww + .6); if (v > 1) continue; const i = (Math.round(y + ny * e) & M) * S + (Math.round(x + nx * e) & M), hh = H - v * v * .1; if (hh > this.h[i]) { this.h[i] = hh; const l = (.62 + .5 * t) * (1 - v * .22); this.r[i] = c[0] * l; this.g[i] = c[1] * l; this.b[i] = c[2] * l; this.a[i] = 1; this.q[i] = q; } }
      x += Math.cos(a); y += Math.sin(a); a += bend / n; }
  }
  // Kiesel, Krume oder Blatt: gewölbter, unrunder Fleck. leaf > 0 läuft spitz zu
  blob(x, y, rx, ry, ang, h0, rise, c, o = {}) {
    const S = this.S, M = S - 1, R = Math.ceil(Math.max(rx, ry) * 1.25), ca = Math.cos(ang), sa = Math.sin(ang), p1 = this.rnd() * 6.3, p2 = this.rnd() * 6.3;
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const u = (i * ca + j * sa) / rx, v0 = (-i * sa + j * ca) / ry, v = o.leaf ? v0 / Math.max(.05, (1 - u * u) * (1 - u * .35)) : v0; let d = o.leaf ? Math.max(Math.abs(u), Math.abs(v)) : Math.sqrt(u * u + v * v); if (!o.leaf) { const t = Math.atan2(v, u); d *= 1 + .12 * Math.sin(t * 2 + p1) + .07 * Math.sin(t * 5 + p2); } if (d >= 1) continue;
      const n = ((y + j) & M) * S + ((x + i) & M), dome = o.leaf ? .55 + .45 * (1 - Math.abs(v)) - (Math.abs(v0) < .06 ? .25 : 0) : Math.sqrt(1 - d * d), hh = h0 + rise * dome; if (hh <= this.h[n]) continue; this.h[n] = hh; const l = o.leaf ? .72 + .3 * dome + u * .08 : .7 + .36 * dome; this.r[n] = c[0] * l; this.g[n] = c[1] * l; this.b[n] = c[2] * l; this.a[n] = 1; this.q[n] = o.q ?? .85; }
  }
}
const finish = (s, bump) => {
  const { S, n, h, q, a } = s, M = S - 1, map = new Uint8Array(n * 4), pack = new Uint8Array(n * 4), mean = [0, 0, 0]; let cover = 0, lo = 1e9, hi = -1e9;
  for (let i = 0; i < n; i++) { if (h[i] < lo) lo = h[i]; if (h[i] > hi) hi = h[i]; } const sc = 1 / Math.max(.001, hi - lo), lin = new Float32Array(256); for (let i = 0; i < 256; i++) lin[i] = (i / 255) ** 2.2;
  for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) {
    const k = i * 4, nx = (h[y * S + (x - 1 & M)] - h[y * S + (x + 1 & M)]) * bump, ny = (h[(y - 1 & M) * S + x] - h[(y + 1 & M) * S + x]) * bump, l = 1 / Math.sqrt(nx * nx + ny * ny + 1);
    map[k] = clamp(s.r[i], 0, 1) * 255; map[k + 1] = clamp(s.g[i], 0, 1) * 255; map[k + 2] = clamp(s.b[i], 0, 1) * 255; map[k + 3] = a[i] * 255; if (a[i] > .5) { cover++; mean[0] += lin[map[k]]; mean[1] += lin[map[k + 1]]; mean[2] += lin[map[k + 2]]; }
    pack[k] = 127.5 + nx * l * 127.5; pack[k + 1] = 127.5 + ny * l * 127.5; pack[k + 2] = clamp(q[i], 0, 1) * 255; pack[k + 3] = (h[i] - lo) * sc * 255;
  }
  return { map, pack, mean: mean.map(v => v / Math.max(1, cover)) };
};
// Liegt eine Textur auf der Grafikkarte, braucht der Arbeitsspeicher ihre Bildpunkte nicht mehr (2048er Foto: 17 MB). Geht die Grafikkarte verloren, lädt view.js die Seite neu
const frei = SURF.frei = t => { t.onUpdate = () => { if (t.image && t.image.data) t.image = { data: null, width: t.image.width, height: t.image.height }; }; return t; };
const texture = (data, S, srgb) => { const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.encoding = THREE.sRGBEncoding; t.needsUpdate = true; return frei(t); };
SURF.make = (name, size, S, paint, bump = 6) => { defs[name] = { size, S, paint, bump }; delete cache[name]; };
SURF.tex = name => {
  if (cache[name]) return cache[name]; const d = defs[name]; if (!d) throw new Error('Oberfläche unbekannt: ' + name);
  let sd = 0; for (const c of name) sd = sd * 31 + c.charCodeAt(0) & 65535; const s = new Sheet(d.S, sd); d.paint(s); const f = finish(s, d.bump), o = cache[name] = { name, size: d.size, mean: f.mean, map: texture(f.map, d.S, true), pack: texture(f.pack, d.S) };
  o.uMap = { value: o.map }; o.uPack = { value: o.pack }; o.uMean = { value: new THREE.Vector3(...f.mean) }; o.uInv = { value: 1 / d.size };
  let nm, rm; const unpack = g => { const q = o.pack.image, d = q.data || new Uint8Array(q.width * q.height * 4).fill(128), u = new Uint8Array(d.length); for (let k = 0; k < u.length; k += 4) g(u, k, d); const t = texture(u, q.width); return t; };
  const N3 = (u, k, d) => { const x = d[k] / 127.5 - 1, y = d[k + 1] / 127.5 - 1; u[k] = d[k]; u[k + 1] = d[k + 1]; u[k + 2] = 127.5 + 127.5 * Math.sqrt(Math.max(0, 1 - x * x - y * y)); u[k + 3] = 255; }, R3 = (u, k, d) => { u[k] = u[k + 1] = u[k + 2] = d[k + 2]; u[k + 3] = 255; };
  Object.defineProperty(o, 'normalMap', { get: () => nm || (nm = unpack(N3)) }); Object.defineProperty(o, 'roughnessMap', { get: () => rm || (rm = unpack(R3)) });
  o.refresh = () => { for (const [t, g] of [[nm, N3], [rm, R3]]) if (t) { t.image = unpack(g).image; t.needsUpdate = true; } };
  if (photos[name] && photos[name].map) swap(name, photos[name]);
  return o;
};

// ---------- Fotos ----------
const photos = {}, BASE = (document.currentScript ? document.currentScript.src : location.href).replace(/js\/[^/]*$/, '') + 'assets/';
//             Ordner, Weltmaß einer Kachel, Zuschnitt oben (Anteil, der wegfällt; die Naht wird überblendet)
const PHOTO = { grass: ['leafy_grass', 2.8], litter: ['leaves_forest_ground', 2.4], dirt: ['forest_ground_04', 3], mud: ['brown_mud_03', 3.2], pebbles: ['river_small_rocks', 2.2], rock: ['mossy_rock', 2.6], stonewall: ['medieval_blocks_03', 1.4], rubble: ['rustic_stone_wall_02', 2.6], plaster: ['clay_plaster', 1.8], planks: ['old_planks_02', 1.3], thatch: ['reed_roof_04', 1.6, .08], bark: ['pine_bark', .9] };
const image = url => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Bild fehlt: ' + url)); i.src = url; });
const pixels = (img, S, cut = 0) => { const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }), w = img.naturalWidth, h = img.naturalHeight, y0 = h * cut; g.setTransform(1, 0, 0, -1, 0, S); g.drawImage(img, 0, y0, w, h - y0, 0, 0, S, S); // Zeile 0 = v 0 = unten
  const d = g.getImageData(0, 0, S, S).data; c.width = c.height = 0; if (cut) { const m = S * .1 | 0, src = d.slice(0, S * m * 4), o = d.slice(); for (let y = 0; y < m; y++) { const t = 1 - y / m, a = (S - m + y) * S * 4, b = y * S * 4; for (let k = 0; k < S * 4; k++) d[b + k] = src[b + k] * (1 - t * .5) + o[((S - 1 - y) * S * 4) + k] * t * .5, d[a + k] = o[a + k] * (1 - .5 * (y / m)) + src[(m - 1 - y) * S * 4 + k] * .5 * (y / m); } } return d; };
const swap = (name, f) => { const o = cache[name]; if (!o) return; o.size = f.size; o.uInv.value = 1 / f.size; o.uMean.value.set(...f.mean); for (const [t, d] of [[o.map, f.map], [o.pack, f.pack]]) { t.image = { data: d, width: f.S, height: f.S }; t.anisotropy = 16; t.needsUpdate = true; } o.refresh(); f.map = f.pack = null; };
let done = 0, todo = 1; Object.defineProperty(SURF, 'progress', { get: () => Math.min(1, done / todo) });
const run = async max => {
  if (location.protocol === 'file:') { done = todo; return { photos: 0, failed: 0 }; }
  const list = Object.entries(PHOTO); todo = list.length * 5; done = 0; let failed = 0;
  await Promise.all(list.map(async ([name, [dir, size, cut]]) => { try {
    const im = await Promise.all(['diff', 'nor', 'arm', 'disp'].map(k => image(BASE + dir + '/' + k + '.jpg').then(i => (done++, i)))), S = Math.min(max, im[0].naturalWidth); await new Promise(f => setTimeout(f, 0));
    const [c, n, a, h] = im.map(i => pixels(i, S, cut)), pack = new Uint8Array(S * S * 4), map = new Uint8Array(c.buffer), mean = [0, 0, 0], hist = new Uint32Array(256); for (let k = 0; k < h.length; k += 16) hist[h[k]]++; let lo = 0, hi = 255; const cutN = h.length / 16 * .02; for (let q = 0; (q += hist[lo]) < cutN;) lo++; for (let q = 0; (q += hist[hi]) < cutN;) hi--; const sc = 255 / Math.max(8, hi - lo);
    for (let k = 0; k < map.length; k += 4) { const ao = .55 + .45 * a[k] / 255; map[k] *= ao; map[k + 1] *= ao; map[k + 2] *= ao; pack[k] = n[k]; pack[k + 1] = n[k + 1]; pack[k + 2] = a[k + 1]; const v = (h[k] - lo) * sc; pack[k + 3] = v < 0 ? 0 : v > 255 ? 255 : v; }
    let m = 0; for (let k = 0; k < map.length; k += 148, m++) { mean[0] += (map[k] / 255) ** 2.2; mean[1] += (map[k + 1] / 255) ** 2.2; mean[2] += (map[k + 2] / 255) ** 2.2; }
    photos[name] = { map, pack, S, size, mean: mean.map(v => v / m) }; swap(name, photos[name]); done++; await new Promise(f => setTimeout(f, 0));
  } catch (e) { failed++; console.warn('Foto nicht nutzbar, gemalte Fassung bleibt:', name, e.message); } }));
  done = todo; return { photos: Object.keys(photos).length, failed };
};
// Leser nur für die beiden Felsscans: ein Netz, ein Puffer, drei Bilder
const scans = {}; SURF.scan = name => scans[name] || (scans[name] = (async () => {
  if (location.protocol === 'file:') throw new Error('Scans nur über http'); const dir = BASE + name + '/', J = await (await fetch(dir + name + '.gltf')).json(), bin = await (await fetch(dir + J.buffers[0].uri)).arrayBuffer(), pr = J.meshes[0].primitives[0];
  const acc = i => { const a = J.accessors[i], b = J.bufferViews[a.bufferView], n = a.count * { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type], T = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array }[a.componentType]; return new T(bin, (b.byteOffset || 0) + (a.byteOffset || 0), n); };
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(acc(pr.attributes.POSITION), 3)); g.setAttribute('normal', new THREE.BufferAttribute(acc(pr.attributes.NORMAL), 3)); g.setAttribute('uv', new THREE.BufferAttribute(acc(pr.attributes.TEXCOORD_0), 2)); g.setIndex(new THREE.BufferAttribute(acc(pr.indices), 1));
  const M = J.materials[0], tx = async (i, srgb) => { const t = new THREE.Texture(await image(dir + J.images[J.textures[i].source].uri)); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; if (srgb) t.encoding = THREE.sRGBEncoding; t.needsUpdate = true; return t; };
  const [map, normalMap, roughnessMap] = await Promise.all([tx(M.pbrMetallicRoughness.baseColorTexture.index, true), tx(M.normalTexture.index), tx(M.pbrMetallicRoughness.metallicRoughnessTexture.index)]); return { geometry: g, map, normalMap, roughnessMap };
})());
// Radiance-Himmel (RGBE, zeilenweise gepackt) → lineare Halbwerte als Float32
let himmel = null; SURF.sky = () => himmel || (himmel = ladeHimmel().catch(e => { himmel = null; throw e; })); // ein Foto für alle Karten
const ladeHimmel = async () => {
  if (location.protocol === 'file:') throw new Error('Himmel nur über http'); const u = new Uint8Array(await (await fetch(BASE + 'sky/sky_1k.hdr')).arrayBuffer()); let p = 0; const line = () => { let t = ''; while (u[p] !== 10) t += String.fromCharCode(u[p++]); p++; return t; }; let l; while ((l = line()) !== ''); const [, hh, , ww] = line().split(' '), H = +hh, W = +ww, out = new Float32Array(W * H * 4), row = new Uint8Array(W * 4);
  for (let y = 0; y < H; y++) { if (u[p] !== 2 || u[p + 1] !== 2) throw new Error('HDR-Format unbekannt'); p += 4; for (let c = 0; c < 4; c++) for (let x = 0; x < W;) { let n = u[p++]; if (n > 128) { n -= 128; const v = u[p++]; while (n--) row[x++ * 4 + c] = v; } else while (n--) row[x++ * 4 + c] = u[p++]; }
    for (let x = 0; x < W; x++) { const e = row[x * 4 + 3], f = e ? 2 ** (e - 136) : 0, o = (y * W + x) * 4; out[o] = row[x * 4] * f; out[o + 1] = row[x * 4 + 1] * f; out[o + 2] = row[x * 4 + 2] * f; out[o + 3] = 1; } }
  return { data: out, width: W, height: H };
};

// Schattenabfrage mit weniger Proben für Flächen, auf denen das Rauschen untergeht. Erst beim Übersetzen aufrufen: view.js tauscht den Baustein aus.
SURF.lightShadow = (frag, find, soft) => { let c = THREE.ShaderChunk.shadowmap_pars_fragment; const n = (a, b) => { c = c.split(`i < ${a};`).join(`i < ${b};`).split(`float(i) + .5) / ${a}.`).join(`float(i) + .5) / ${b}.`).split(`return o / ${a}.`).join(`return o / ${b}.`); }; n(20, soft); n(8, find); return frag.replace('#include <shadowmap_pars_fragment>', () => c); };

// ========== Muster ==========
SURF.make('grass', 3, 512, s => {
  const cl = s.fbm(7, 7, 3, 1), big = s.fbm(3, 3, 3, 2), dirt = [.2, .18, .11], R = s.rnd; s.each(i => { s.h[i] = cl[i] * .25; s.set(i, dirt, .8 + cl[i] * .5); });
  const tones = [rgb(0x5f6f35), rgb(0x73803f), rgb(0x86884a), rgb(0x4e6030), rgb(0xa1955a)];
  for (let k = 0; k < 15000; k++) { const x = R() * 512, y = R() * 512, i = (y | 0) * 512 + (x | 0), c = cl[i], lay = k / 15000; if (c < .34 && R() < .5) continue; const dry = big[i] + (R() - .5) * .5 > .68; s.stroke(x, y, c * 14 + (R() - .5) * 2.4, 11 + R() * 20 * (.5 + c), 1 + R() * .9, .1 + lay * .3 + c * .3, .3 + lay * .45 + c * .5, lerp(dry ? tones[4] : tones[k % 4], tones[2], R() * .4), (R() - .5) * 1.4); }
  s.each(i => s.mul(i, .72 + .42 * smooth(.25, .95, s.h[i])));
}, 5);
SURF.make('dirt', 2.6, 512, s => {
  const f = s.fbm(5, 5, 6, 1), g = s.fbm(3, 3, 3, 5), R = s.rnd, a = rgb(0x6b563c), b = rgb(0x8b7655); s.each(i => { s.h[i] = f[i] * .5; s.set(i, lerp(a, b, g[i]), .7 + f[i] * .55); s.q[i] = .95; });
  for (let k = 0; k < 4200; k++) { const r = 1.5 + R() ** 3 * 7, x = R() * 512 | 0, y = R() * 512 | 0; s.blob(x, y, r, r * (.6 + R() * .4), R() * 3, s.h[y * 512 + x] - .02, .04 + r * .022, lerp(a, b, R() * 1.4 - .2), { q: .95 }); }
  for (let k = 0; k < 90; k++) { const r = 5 + R() ** 2 * 9, x = R() * 512 | 0, y = R() * 512 | 0; s.blob(x, y, r, r * (.6 + R() * .35), R() * 3, s.h[y * 512 + x], .1 + r * .015, lerp([.47, .45, .4], [.63, .59, .52], R()), { q: .75 }); }
}, 5);
SURF.make('mud', 3, 512, s => {
  const f = s.fbm(4, 4, 5, 1), f2 = s.fbm(12, 12, 4, 7), R = s.rnd, a = rgb(0x4a3b29), b = rgb(0x6d5a40); s.each(i => { const h = f[i] * .7 + f2[i] * .3; s.h[i] = Math.max(h, .43); const wet = 1 - smooth(.4, .5, h); s.set(i, lerp(a, b, smooth(.35, .7, h)), .85 + f2[i] * .3 - wet * .25); s.q[i] = .88 - wet * .62; });
  for (let k = 0; k < 420; k++) { const r = 2 + R() ** 3 * 8, x = R() * 512 | 0, y = R() * 512 | 0; s.blob(x, y, r, r * .8, R() * 3, s.h[y * 512 + x] - .02, .03 + r * .012, lerp(a, b, R()), { q: .8 }); }
}, 6);
SURF.make('rock', 3, 512, s => { // gebrochene Flächen in zwei Größen, dazu schwache waagerechte Schichten
  const S = 512, w = s.fbm(3, 4, 4, 1), w2 = s.fbm(4, 3, 4, 2), f = s.fbm(9, 9, 5, 3), band = s.fbm(2, 26, 3, 9), li = s.fbm(6, 6, 4, 40), a = rgb(0x6d6961), b = rgb(0x9a9282), warm = rgb(0x8d7a5f), moss = rgb(0x66703f);
  const chip = (nx, ny, sd, warp) => { const o = new Float32Array(s.n), cx = S / nx, cy = S / ny; s.each((i, x, y) => { const X = x + (w[i] - .5) * warp, Y = y + (w2[i] - .5) * warp, gx = Math.floor(X / cx), gy = Math.floor(Y / cy); let v1 = -9, v2 = -9;
    for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) { const c = gx + q, d = gy + r, m = (c % nx + nx) % nx, n = (d % ny + ny) % ny, dx = (X - (c + .5 + (hash(m, n, sd) - .5) * .8) * cx) / cx, dy = (Y - (d + .5 + (hash(m, n, sd + 1) - .5) * .8) * cy) / cy, v = hash(m, n, sd + 2) * .7 - dx * dx - dy * dy + dx * (hash(m, n, sd + 3) - .5) * 1.1 + dy * (hash(m, n, sd + 4) - .5) * 1.1; if (v > v1) { v2 = v1; v1 = v; } else if (v > v2) v2 = v; } o[i] = v1 - .07 * smooth(.09, 0, v1 - v2); }); return o; };
  const A = chip(4, 6, 11, 70), B = chip(11, 15, 31, 50);
  s.each(i => { const h = A[i] * .75 + B[i] * .34 + f[i] * .6 + band[i] * .4; s.h[i] = h; s.set(i, lerp(lerp(a, b, clamp(A[i] * .5 + band[i] * .6, 0, 1)), warm, smooth(.5, .75, w[i]) * .5), .5 + f[i] * .5 + clamp(A[i] + B[i] * .6, -.3, .7) * .3); s.mix(i, moss, smooth(.6, .74, li[i]) * .4); s.q[i] = .82 + f[i] * .15; });
}, 6);
SURF.make('stonewall', 1.8, 512, s => {
  const R = s.rnd, f = s.fbm(16, 16, 4, 1), big = s.fbm(3, 3, 3, 2), wx = s.fbm(9, 9, 3, 5), wy = s.fbm(9, 9, 3, 6), S = 512, rows = []; let y = 0; const hs = Array.from({ length: 11 }, () => .75 + R() * .55), sum = hs.reduce((a, b) => a + b); for (const h of hs) { const ws = Array.from({ length: 5 + (R() * 3 | 0) }, () => .6 + R()), wsum = ws.reduce((a, b) => a + b); let x = R() * 90; const st = ws.map(w => { const o = { x, w: w / wsum * S, t: R(), c: R(), z: R() }; x += o.w; return o; }); rows.push({ y, h: h / sum * S, st }); y += h / sum * S; }
  const a = rgb(0x7f796c), b = rgb(0xaba38f), warm = rgb(0x9a8566), mort = rgb(0x746b5b), moss = rgb(0x656d42);
  s.each((i, x, yy) => { const py = (yy + (wy[i] - .5) * 9 + S) % S, ro = rows.find(r => py < r.y + r.h) || rows[10], px = x + (wx[i] - .5) * 10; let o = null, u = 0; for (const q of ro.st) { u = ((px - q.x) % S + S) % S; if (u < q.w) { o = q; break; } } if (!o) { o = ro.st[0]; u = 1; }
    const e = Math.min(u, o.w - u, py - ro.y, ro.y + ro.h - py), k = smooth(1.2, 7, e); s.h[i] = k * (.5 + o.z * .22) + f[i] * .3; s.set(i, mort, .62 + f[i] * .4); s.mix(i, lerp(lerp(a, b, o.t), warm, o.c > .75 ? .55 : .1), smooth(1.5, 4, e)); s.mul(i, .78 + f[i] * .42); s.mix(i, moss, smooth(.58, .75, big[i]) * .35); s.q[i] = .92; });
}, 6);
SURF.make('plaster', 1.8, 512, s => {
  const f = s.fbm(5, 5, 6, 1), g = s.fbm(24, 9, 3, 4), d = s.fbm(3, 3, 4, 8), cr = s.fbm(5, 5, 4, 12), a = rgb(0xb5a98e), b = rgb(0xcbc1a8), under = rgb(0x8a7454);
  s.each(i => { const off = smooth(.69, .72, d[i]), c = smooth(.012, 0, Math.abs(cr[i] - .5)) * smooth(.45, .6, d[i]); s.h[i] = f[i] * .35 + g[i] * .18 - off * .3 - c * .2; s.set(i, lerp(a, b, f[i]), .85 + g[i] * .2 - c * .3); s.mix(i, under, off * .85 + smooth(.55, .72, d[i]) * .22); s.q[i] = .94; });
}, 5);
const woodAt = (s, seed) => { const g = s.fbm(38, 2, 3, seed), g2 = s.fbm(110, 5, 2, seed + 5), w = s.fbm(3, 2, 3, seed + 9); return i => .5 * g[i] + .25 * g2[i] + .25 * Math.abs(Math.sin((g[i] * 2 + w[i] * 5) * 6)); };
SURF.make('wood', 1.1, 512, s => { const f = woodAt(s, 1), a = rgb(0x5e472f), b = rgb(0x94764f), R = s.rnd, cr = s.fbm(26, 2, 3, 40); s.each(i => { const v = f(i), c = smooth(.03, 0, Math.abs(cr[i] - .5)); s.h[i] = v * .6 - c * .4; s.set(i, lerp(a, b, v), .9 + v * .2 - c * .35); s.q[i] = .8; }); for (let k = 0; k < 7; k++) { const x = R() * 512 | 0, y = R() * 512 | 0; s.blob(x, y, 6 + R() * 5, 9 + R() * 8, 0, .5, .15, [.27, .19, .12]); } }, 5);
SURF.make('planks', 1.5, 512, s => {
  const f = woodAt(s, 3), g = s.fbm(5, 5, 4, 60), a = rgb(0x614a32), b = rgb(0x97794f), n = 6, B = 512 / n; s.each((i, x, y) => { const k = Math.floor(x / B), u = x - k * B, cut = hash(k, 1, 4) * 512, w = (y - cut + 512) % 512, L2 = 190 + hash(k, 5, 4) * 130, e = Math.min(u, B - u, w, 512 - w, Math.abs(w - L2)), t = hash(k, w > L2 ? 2 : 3, 9), v = f(i), gap = smooth(3.4, .8, e); s.h[i] = v * .22 + t * .18 + .4 - gap * .55; s.set(i, lerp(a, b, clamp(v * .7 + t * .45 - .05, 0, 1)), .8 + t * .25 + (g[i] - .5) * .4); s.mul(i, 1 - gap * .72); s.q[i] = .84; const nail = Math.hypot(Math.abs(u - B / 2) - B * .28, (y - cut + 512) % 512 - 13); if (nail < 3) { s.set(i, [.2, .18, .17]); s.h[i] += .1; } });
}, 6);
SURF.make('thatch', 1.5, 512, s => {
  const R = s.rnd, g = s.fbm(4, 4, 4, 2), a = rgb(0x7d6b47), b = rgb(0xb59e6d), gr = rgb(0x807b67); s.each(i => s.set(i, [.2, .16, .1])); const rows = 4, step = 512 / rows; // Halme hängen entlang v, Lagen überdecken einander
  for (let k = 0; k < 15000; k++) { const lay = (k / 15000 * rows | 0), x = R() * 512, y = lay * step + R() * step, len = 26 + R() * 40, i = (y | 0) * 512 + (x | 0), c = lerp(lerp(a, b, R()), gr, g[i]); s.stroke(x, y, -PI / 2 + (R() - .5) * .28, len, 1 + R() * .8, .3 + R() * .3 + (1 - (y % step) / step) * .3, .15 + R() * .3 + (1 - (y % step) / step) * .3, c, (R() - .5) * .2, .95); }
  s.each((i, x, y) => { const k = (y + (g[i] - .5) * 70 + 512) % step / step; s.mul(i, .72 + .36 * smooth(0, .3, k) - .1 * k); s.h[i] += (1 - k) * .35 * smooth(0, .08, k); });
}, 5);
SURF.make('shingles', 1.5, 512, s => {
  const f = s.fbm(40, 5, 3, 1), g = s.fbm(3, 3, 4, 5), n = 10, B = 512 / n, a = rgb(0x585652), b = rgb(0x827b70), warm = rgb(0x7d634b), moss = rgb(0x5f6a3c); s.each((i, x, y) => { const j = Math.floor(y / B), xx = x + (j % 2) * 27 + hash(j, 7, 7) * 20, m = 9, k = ((Math.floor(xx / (512 / m)) % m) + m) % m, u = xx / (512 / m) - Math.floor(xx / (512 / m)), wob = hash(k, j, 2) * 7, v = (y - j * B) , t = hash(k, j, 11), e = Math.min(u, 1 - u) * (512 / m); // v = 0: untere, dicke Kante
    const gap = smooth(3, .8, e), under = v < wob ? 1 : 0; s.h[i] = (1 - v / B) * .5 + t * .16 + f[i] * .16 - gap * .4 - under * .55; s.set(i, lerp(lerp(a, b, t), warm, hash(j, k, 21) > .7 ? .5 : .08), .72 + f[i] * .45); s.mul(i, (1 - gap * .55) * (under ? .42 : 1)); s.mix(i, moss, smooth(.56, .72, g[i]) * .4); s.q[i] = .8; });
}, 7);
SURF.make('bark', 1, 512, s => { const w = s.fbm(5, 4, 3, 1), r1 = s.fbm(17, 4, 3, 5), r2 = s.fbm(34, 9, 3, 9), m = s.fbm(3, 3, 4, 12), a = rgb(0x3f342a), b = rgb(0x85735c), moss = rgb(0x66713e); s.each(i => { const h = clamp(Math.abs(r1[i] - .5) * 4.2, 0, 1) * .7 + Math.abs(r2[i] - .5) * .8 + w[i] * .15; s.h[i] = h; s.set(i, lerp(a, b, smooth(.1, .85, h)), .8 + r2[i] * .35); s.mix(i, moss, smooth(.6, .75, m[i]) * .45 * smooth(.2, .6, h)); s.q[i] = .95; }); }, 8);
SURF.make('leaves', 1.2, 512, s => { const R = s.rnd, t = [rgb(0x8f5d2c), rgb(0xa9762f), rgb(0x7a6d35), rgb(0xb08d45), rgb(0x6d4a2c)]; s.a.fill(0); s.each(i => s.set(i, [.4, .3, .16])); for (let k = 0; k < 520; k++) { const l = 13 + R() * 12; s.blob(R() * 512 | 0, R() * 512 | 0, l, l * (.42 + R() * .15), R() * 6.3, k / 520 * .5, .18, lerp(t[k % 5], t[(k + 1) % 5], R()), { leaf: 1, q: .75 }); } }, 6);
SURF.make('litter', 2.4, 512, s => { defs.leaves.paint(s); s.each(i => { if (!s.a[i]) s.set(i, [.2, .15, .09]); s.a[i] = 1; }); }, 6);
SURF.make('pebbles', 2.2, 512, s => { const f = s.fbm(6, 6, 4, 1), R = s.rnd; s.each(i => { s.h[i] = f[i] * .3; s.set(i, [.3, .27, .22], .7 + f[i] * .5); }); for (let k = 0; k < 2600; k++) { const q = 4 + R() ** 3 * 16, x = R() * 512 | 0, y = R() * 512 | 0; s.blob(x, y, q, q * (.65 + R() * .3), R() * 3, s.h[y * 512 + x] * .5, .1 + q * .018, lerp([.36, .34, .3], [.62, .57, .49], R()), { q: .7 }); } }, 5);
SURF.make('rubble', 1.8, 512, s => defs.stonewall.paint(s), 6);
SURF.make('needles', 1.2, 512, s => { const R = s.rnd, t = [rgb(0x3c4f30), rgb(0x506239), rgb(0x2f4229), rgb(0x66703f)]; s.a.fill(0); s.each(i => s.set(i, [.2, .26, .15])); for (let k = 0; k < 330; k++) { let x = R() * 512, y = R() * 512; const a = R() * 6.3, z = k / 330 * .5; s.stroke(x, y, a, 46, 1.6, z, z + .1, [.3, .22, .14]); for (let j = 0; j < 24; j++) { const u = j * 1.9, c = t[(k + j) % 4]; for (const d of [-1, 1]) s.stroke(x + Math.cos(a) * u, y + Math.sin(a) * u, a + d * (.75 + R() * .3), 12 - j * .15, 1, z + .1, z + .25, c); } } }, 6);
SURF.make('cloth', .5, 256, s => { const f = s.fbm(4, 4, 4, 1), g = s.fbm(30, 30, 2, 4); s.each((i, x, y) => { const u = Math.sin(x / 256 * PI * 2 * 32), v = Math.sin(y / 256 * PI * 2 * 32), o = ((x / 4 | 0) + (y / 4 | 0)) % 2 ? u * u : v * v; s.h[i] = o * .35 + g[i] * .15 + f[i] * .4; s.set(i, [.7, .68, .64], .74 + o * .2 + f[i] * .28); s.q[i] = .96; }); }, 3);

// ========== Material ==========
const f3 = v => (+v).toFixed(4);
// Ziehende Wolkenlücken, überall gleich, damit Boden, Bäume und Häuser zusammenpassen (vWP = Weltposition)
SURF.GLSL = `
float sH(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.y * 7.31); }
float sN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(sH(i), sH(i + vec2(1, 0)), f.x), mix(sH(i + vec2(0, 1)), sH(i + vec2(1, 1)), f.x), f.y); }
float sF(vec2 p) { return sN(p) * .5 + sN(p * 2.3 + 7.) * .3 + sN(p * 5.1 + 3.) * .2; }
vec3 sCloud(vec2 p) { return mix(vec3(.80, .85, .93), vec3(1.10, 1.05, .97), smoothstep(.3, .62, sN(p * vec2(.11, .16) + vec2(uT * .018, uT * .006)) * .75 + sN(p * .4 + uT * .02) * .25)); }
`;
SURF.mat = (name, o = {}) => {
  const { color, scale = 1, vertexColors = false, proj = 'tri', turn = false, bump = 1, rough = 1, vertex = '', fragment = '', uniforms = {}, cloud = true, ...rest } = o, T = SURF.tex(name);
  const col = color === undefined ? (vertexColors ? new THREE.Color(1, 1, 1) : new THREE.Color(...T.mean)) : color.isColor ? color.clone() : new THREE.Color(color).convertSRGBToLinear();
  const m = new THREE.MeshStandardMaterial({ color: col, vertexColors, roughness: 1, metalness: 0, ...rest }), alpha = !!(rest.alphaTest || rest.transparent);
  m.userData.surf = name;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { sMap: T.uMap, sPack: T.uPack, sMean: T.uMean, sInv: T.uInv, uT: SURF.uniforms.uT }, uniforms);
    s.vertexShader = `varying vec3 sP, sNo, vWP; varying mat3 sAx; uniform float uT; ${proj === 'uv' ? 'varying vec2 sUV;' : ''}\n` + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vertex).replace('#include <project_vertex>', `#include <project_vertex>
      #ifdef USE_INSTANCING
        vec3 sSc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vec4 sI = instanceMatrix[3];
        sP = position * sSc + fract(sI.xyz * vec3(7.31, 3.17, 5.73)) * 9.; sNo = normalize(objectNormal / sSc); mat3 sM = mat3(viewMatrix) * mat3(modelMatrix) * mat3(instanceMatrix); sAx = mat3(normalize(sM[0]), normalize(sM[1]), normalize(sM[2]));
        vWP = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz;
      #else
        vWP = (modelMatrix * vec4(transformed, 1.)).xyz; sP = vWP; sNo = normalize(mat3(modelMatrix) * objectNormal); sAx = mat3(viewMatrix);
      #endif
      ${proj === 'uv' ? 'sUV = uv;' : ''}`);
    const at = (uv, w, U, V) => `{ vec2 q = ${uv} * sInv * ${f3(1 / scale)}; ${turn ? 'q = q.yx;' : ''} vec4 c = texture2D(sMap, q), k = texture2D(sPack, q); sC += ${w} * vec4(pow(c.rgb, vec3(2.2)), c.a); sRough += ${w} * k.b; sHeight += ${w} * k.a; vec2 n = k.rg * 2. - 1.; ${turn ? 'n = n.yx;' : ''} sT += ${w} * (n.x * ${U} + n.y * ${V}); }`;
    const body = proj === 'uv' ? `vec3 dp1 = dFdx(vWP), dp2 = dFdy(vWP); vec2 du1 = dFdx(sUV), du2 = dFdy(sUV); vec3 tU = mat3(viewMatrix) * normalize(dp1 * du2.y - dp2 * du1.y + 1e-9), tV = mat3(viewMatrix) * normalize(dp2 * du1.x - dp1 * du2.x + 1e-9); if (du1.x * du2.y - du2.x * du1.y < 0.) { tU = -tU; tV = -tV; }\n` + at('sUV', '1.', 'tU', 'tV')
      : proj === 'wall' ? `vec3 wn = normalize(cross(dFdx(sP), dFdy(sP))); if (dot(wn, sNo) < 0.) wn = -wn; vec3 wu = abs(wn.y) > .97 ? vec3(1., 0., 0.) : normalize(vec3(wn.z, 0., -wn.x)), wv = abs(wn.y) > .97 ? vec3(0., 0., 1.) : normalize(cross(wn, wu));\n` + at('vec2(dot(sP, wu), dot(sP, wv))', '1.', '(sAx * wu)', '(sAx * wv)')
      : `vec3 sW = pow(abs(normalize(sNo)), vec3(5.)); sW /= sW.x + sW.y + sW.z;\n` + at('sP.zy', 'sW.x', 'sAx[2]', 'sAx[1]') + at('sP.xz', 'sW.y', 'sAx[0]', 'sAx[2]') + at('sP.xy', 'sW.z', 'sAx[0]', 'sAx[1]');
    s.fragmentShader = `varying vec3 sP, sNo, vWP; varying mat3 sAx; uniform float uT; uniform sampler2D sMap, sPack; uniform vec3 sMean; uniform float sInv; ${proj === 'uv' ? 'varying vec2 sUV;' : ''}\n` + SURF.GLSL + s.fragmentShader
      .replace('#include <map_fragment>', `vec4 sC = vec4(0.); vec3 sT = vec3(0.); float sRough = 0., sHeight = 0.;\n${body}\n`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n { vec3 sM0 = sMean; diffuseColor.rgb *= mix(vec3(dot(sC.rgb, vec3(.33)) / dot(sM0, vec3(.33))), sC.rgb / sM0, ${color === undefined && !vertexColors ? '.7' : '.45'}); } ${alpha ? 'diffuseColor.a *= sC.a;' : ''} sRough *= ${f3(rough)};\n ${fragment}\n ${cloud ? 'diffuseColor.rgb *= sCloud(vWP.xz);' : ''}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(roughness * sRough, .04, 1.);')
      .replace('#include <normal_fragment_maps>', `sT -= normal * dot(sT, normal); normal = normalize(normal + sT * ${f3(bump)});`);
  };
  const key = 'surf-' + name + [scale, proj, turn, bump, rough, alpha, cloud, color === undefined, vertexColors].join() + vertex + fragment; m.customProgramCacheKey = () => key; m.defines = { ...m.defines };
  return m;
};
SURF.load = px => { if (px === SURF.px) return SURF.ready; SURF.px = px; return SURF.ready = (SURF.ready || Promise.resolve()).then(() => SURF.px === px ? run(px) : null); }; // nacheinander, nur die letzte Wahl zählt
SURF.load(2048);
}
