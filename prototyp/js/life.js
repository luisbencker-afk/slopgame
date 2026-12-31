// Leben auf der Karte: Bewohner, Wachen, Tiere, Irrlichter, Ahnen, Augen im Wald. Reine Stimmung, kein Einfluss auf Regeln.
// G.M.life() → { group, update(t, {phase, threat}), clear() }
//  - Lagepunkte aus G.WORLD_SPOTS (alle Felder wahlfrei, Weltkoordinaten), sonst Vorgaben relativ zum Burgtor:
//    lane [{x,z}] Straße als EIN Zug: Feldweg vorn von links nach rechts, um die Burg herum, Dorfstraße hinten · village [{x,z}] Häuser · fields [{x,z}] Äcker · chapel {x,z,ry}
//    wall [{x,y,z}] Wehrgang der Reihe nach · gateTop {x,y,z} · bell {x,y,z} Aufhängung · kitchen {x,y,z} Rauchabzug
//  - G.M.world() muss vorher gelaufen sein; ändert sich G.WORLD_SPOTS später, wird neu angeordnet
{
G.M = G.M || {};
const K = G.K, P = K.PAL, PI = Math.PI, MAN = .56;
const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const turn = a => { a = (a + PI) % (2 * PI); return a < 0 ? a + PI : a - PI; };

// ---------- Formen ----------
const join = list => { // [[Geometrie, dx, dy, dz], ...] zu einer Geometrie
  const out = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'color']) { const a = []; for (const [g, x = 0, y = 0, z = 0] of list) { const v = g.attributes[k].array; for (let i = 0; i < v.length; i += 3) k === 'position' ? a.push(v[i] + x, v[i + 1] + y, v[i + 2] + z) : a.push(v[i], v[i + 1], v[i + 2]); } out.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); }
  return out;
};
const EMPTY = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) EMPTY.setAttribute(k, new THREE.Float32BufferAttribute(new Float32Array(9), 3));
const geoOf = build => { // alles in ein Netz mit Eckpunktfarben
  const g = new THREE.Group(); build(g); g.updateMatrixWorld(true); const all = []; g.traverse(o => { if (o.isMesh) all.push(o); });
  if (!all.length) return EMPTY; const flat = new THREE.Group(); for (const m of all) flat.attach(m);
  K.bake(flat); return flat.children[0].geometry;
};
// Kopf und Hand aus dem Figurenbaukasten (js/figures.js) in der leichten Fassung der Mannschaft. Fehlt er, bleiben die einfachen Formen aus kit.js
const gesicht = (look, bau) => {
  const B = G.F; if (!B || !B.gesicht || !B.haar || !B.hand) return null;
  return B.mid(() => { const n = K.node(null, 'root'), L = { ...B.LOOK, ...look }, c = { skin: P.skin, face: true, hair: L.haar.farbe, beard: L.bart.farbe, look: L }; n.userData.look = L; bau(B, n, c); const g = B.bake(n).children.find(o => o.isMesh).geometry.toNonIndexed(), a = g.attributes.aSurf.array, k = g.attributes.color.array; for (let i = 0; i < k.length; i++) k[i] *= 1 - .55 * a[(i / 3 | 0) * 3 + 1]; return g; }, .2); // Verdeckung gleich in die Farbe, hier gibt es kein eigenes Material
};
const BAUER = { alter: .5, breite: .2, kiefer: .4, wangen: -.2, stirn: .3, nase: { lang: .2, breit: .6, hoecker: .4, spitz: -.3, krumm: .3 }, haar: { form: 'zottel', farbe: 0x4b3423 }, bart: { form: 'voll', farbe: 0x55391f }, schmutz: .5, roete: .5 }, MAGD = { frau: 1, alter: .3, breite: -.1, wangen: .3, haar: { form: 'dutt', farbe: 0x8a5a34 }, bart: { form: 'keiner', farbe: 0x8a5a34 }, roete: .5 };
let shapes = null;
const getShapes = () => {
  if (shapes) return shapes; const F = shapes = {}, W = 0xffffff;
  const r = K.rig(K.bake(K.human({ coat: W, sleeves: 0xe6e6e6, trousers: P.cloth }))), part = n => r[n].children.find(o => o.isMesh).geometry;
  const kopf = (B, n, c) => { B.gesicht(n, c); B.haar(n, c); };
  F.torso = part('torso'); F.head = gesicht(BAUER, kopf) || join([[part('head')], [geoOf(g => K.add(g, 'dome', P.leatherDark, [0, .1, -.012], [.145, .15, .155]))]]); F.head2 = gesicht(MAGD, kopf) || F.head; F.arm = join([[part('armR')], [gesicht(BAUER, (B, n, c) => B.hand(n, 'R', c)) || part('handR'), 0, -.34, 0]]); F.leg = part('legR');
  F.hood = geoOf(g => { K.add(g, 'dome', W, [0, .085, -.018], [.2, .24, .22], [-.42, 0, 0]); K.add(g, 'taper', W, [0, .04, -.05], [.2, .14, .13]); K.add(g, 'taper', W, [0, -.02, -.01], [.25, .1, .22]); });
  F.helmet = geoOf(g => { K.add(g, 'dome', P.iron, [0, .09, 0], [.17, .22, .18]); K.add(g, 'cyl', P.ironDark, [0, .1, 0], [.23, .025, .24]); });
  // Handgerät, Griff im Ursprung; der Arm hängt nach −y, "vorn" ist +z
  F.axe = geoOf(g => { K.add(g, 'cyl', P.wood, [0, 0, .14], [.03, .5, .03], [PI / 2, 0, 0]); K.add(g, 'box', P.iron, [0, -.06, .36], [.03, .17, .1]); });
  F.hoe = geoOf(g => { K.add(g, 'cyl', P.wood, [0, 0, .2], [.03, .95, .03], [PI / 2, 0, 0]); K.add(g, 'box', P.ironDark, [0, -.09, .66], [.13, .18, .03]); });
  F.spear = geoOf(g => { K.add(g, 'cyl', P.woodDark, [0, .3, 0], [.032, 1.5, .032]); K.add(g, 'cone', P.iron, [0, 1.13, 0], [.075, .2, .05]); });
  F.basket = geoOf(g => { K.add(g, 'taper', P.wicker, [0, 0, 0], [.3, .2, .26], [PI, 0, 0]); K.add(g, 'dome', P.straw, [0, .09, 0], [.27, .13, .23]); });
  // Tiere, Blick nach +z
  F.hen = geoOf(g => { K.add(g, 'rock', W, [0, .15, 0], [.14, .14, .2]); K.add(g, 'cone', 0xc8c8c8, [0, .2, -.11], [.09, .15, .06], [-.7, 0, 0]); K.add(g, 'rock', W, [0, .25, .1], [.07, .1, .07]); K.add(g, 'box', P.blood, [0, .31, .1], [.02, .04, .05]); K.add(g, 'cone', P.straw, [0, .25, .15], [.03, .05, .03], [PI / 2, 0, 0]); for (const s of [-1, 1]) K.add(g, 'box', P.straw, [s * .03, .05, 0], [.02, .1, .02]); });
  F.sheep = geoOf(g => { K.add(g, 'ball', W, [0, .34, 0], [.3, .29, .46]); K.add(g, 'rock', 0xdedede, [0, .42, .1], [.26, .2, .26]); K.add(g, 'rock', 0xdedede, [0, .4, -.14], [.24, .2, .24]); });
  F.sheepHead = geoOf(g => { K.add(g, 'taper', P.leatherDark, [0, 0, .09], [.11, .2, .12], [1.9, 0, 0]); K.add(g, 'rock', P.linen, [0, .05, .02], [.13, .1, .12]); for (const s of [-1, 1]) K.add(g, 'box', P.leatherDark, [s * .08, .02, .03], [.09, .03, .05], [0, 0, -s * .5]); });
  F.dog = geoOf(g => { K.add(g, 'taper', P.leather, [0, .3, 0], [.15, .42, .17], [PI / 2, 0, 0]); K.add(g, 'rock', P.leatherDark, [0, .41, .25], [.13, .13, .16]); K.add(g, 'cone', P.leatherDark, [0, .39, .36], [.07, .15, .06], [PI / 2, 0, 0]); for (const s of [-1, 1]) K.add(g, 'cone', P.black, [s * .045, .49, .22], [.045, .08, .03]); K.add(g, 'cone', P.leatherDark, [0, .38, -.27], [.04, .24, .04], [-.8, 0, 0]); });
  F.deer = geoOf(g => {
    const c = mix(P.leather, P.straw, .35), d = P.leather; K.add(g, 'taper', c, [0, .66, 0], [.24, .62, .28], [PI / 2, 0, 0]); K.add(g, 'taper', c, [0, .86, .34], [.13, .42, .14], [.6, 0, 0]); K.add(g, 'rock', d, [0, 1.06, .46], [.12, .13, .15]); K.add(g, 'cone', d, [0, 1.03, .57], [.08, .18, .08], [PI / 2, 0, 0]); K.add(g, 'rock', P.linen, [0, .72, -.31], [.12, .14, .06]);
    for (const s of [-1, 1]) { K.add(g, 'cone', d, [s * .09, 1.13, .42], [.05, .14, .03], [0, 0, -s]); K.add(g, 'cyl', P.boneDark, [s * .07, 1.24, .42], [.022, .26, .022], [-.2, 0, -s * .35]); K.add(g, 'cyl', P.boneDark, [s * .13, 1.32, .46], [.02, .14, .02], [.6, 0, -s * .5]); }
  });
  F.paw = geoOf(g => K.add(g, 'taper', W, [0, -.5, 0], [.17, 1, .17], [PI, 0, 0])); // Bein der Länge 1, hängt am Ursprung
  F.raven = geoOf(g => { K.add(g, 'cone', P.black, [0, .1, -.05], [.12, .34, .1], [-PI / 2 + .3, 0, 0]); K.add(g, 'rock', P.black, [0, .17, .13], [.1, .1, .12]); K.add(g, 'cone', P.ironDark, [0, .16, .22], [.04, .12, .04], [PI / 2, 0, 0]); });
  { const v = [0, 0, .09, .22, 0, .07, 0, 0, -.1, .22, 0, .07, .2, 0, -.14, 0, 0, -.1, .22, 0, .07, .44, 0, -.08, .2, 0, -.14], w = F.wing = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); w.computeVertexNormals(); w.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(v.length).fill(.14), 3)); }
  F.cart = geoOf(g => { K.add(g, 'box', P.wood, [0, .3, 0], [.42, .05, .7]); for (const s of [-1, 1]) { K.add(g, 'box', P.wood, [s * .22, .4, 0], [.035, .2, .72]); K.add(g, 'box', P.woodDark, [s * .18, .33, .6], [.035, .035, .65], [-.12, 0, 0]); } K.add(g, 'box', P.wood, [0, .4, -.35], [.42, .2, .035]); K.add(g, 'rock', P.straw, [0, .45, -.05], [.4, .3, .6]); K.add(g, 'taper', P.wool, [.08, .52, .12], [.16, .22, .16]); });
  F.wheel = geoOf(g => { K.add(g, 'ring', P.woodDark, [0, 0, 0], [.42, .42, .5], [0, PI / 2, 0]); for (let i = 0; i < 3; i++) K.add(g, 'box', P.wood, [0, 0, 0], [.03, .42, .035], [i * PI / 3, 0, 0]); K.add(g, 'cyl', P.woodDark, [0, 0, 0], [.09, .07, .09], [0, 0, PI / 2]); });
  F.bell = geoOf(g => { K.add(g, 'taper', P.bronze, [0, -.17, 0], [.25, .24, .25]); K.add(g, 'cyl', P.bronze, [0, -.3, 0], [.31, .05, .31]); K.add(g, 'dome', P.bronze, [0, -.06, 0], [.17, .1, .17]); K.add(g, 'rock', P.ironDark, [0, -.35, 0], [.08, .09, .08]); K.add(g, 'cyl', P.woodDark, [0, 0, 0], [.06, .34, .06], [0, 0, PI / 2]); });
  F.leaf = geoOf(g => K.add(g, new THREE.ConeGeometry(.5, 1, 3), W, [0, 0, 0], [.07, .13, .012]));
  { // Banner: Tuch entlang +x mit Schwalbenschwanz, heller Streifen in der Mitte
    const n = 8, v = [], c = [], A = K.lin(mix(P.blood, P.cloth, .3)), B = K.lin(P.boneDark), pt = (i, y) => { const cut = i === n ? 1 - .22 * (1 - Math.abs(y) / .19) : i / n; v.push(cut * .85, y * (1 - .25 * i / n), 0); };
    for (let i = 0; i < n; i++) for (const [y0, y1, col] of [[-.19, -.05, A], [-.05, .05, B], [.05, .19, A]]) { pt(i, y0); pt(i + 1, y0); pt(i + 1, y1); pt(i, y0); pt(i + 1, y1); pt(i, y1); for (let k = 0; k < 6; k++) c.push(col.r, col.g, col.b); }
    const g = F.banner = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
  }
  { // Ahn: geschlossene Silhouette aus Helm, Schultern und langem Mantel, davor das Schwert mit der Spitze nach unten
    const pts = [[.23, 0], [.21, .2], [.185, .45], [.18, .62], [.19, .74], [.16, .81], [.09, .86], [.065, .88], [.075, .93], [.09, .95], [.085, 1.01], [.055, 1.07], [0, 1.1]].map(a => new THREE.Vector2(...a)), v = [], n = [];
    const add = (g, m) => { g = g.toNonIndexed().applyMatrix4(m); v.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); }, M = (x, y, z, sx, sy, sz) => new THREE.Matrix4().makeScale(sx, sy, sz).setPosition(x, y, z);
    add(new THREE.LatheGeometry(pts, 12), M(0, 0, 0, 1.05, 1, .72)); add(new THREE.BoxGeometry(1, 1, 1), M(0, .34, .17, .04, .52, .02)); add(new THREE.BoxGeometry(1, 1, 1), M(0, .61, .17, .17, .035, .03));
    const g = F.ghost = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  }
  return F;
};

G.M.lifeShapes = getShapes;
G.M.life = () => {
  const F = getShapes(), group = new THREE.Group(); group.name = 'leben';
  const calm = !!(globalThis.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const TIME = { value: 0 }, PIX = { value: 1 }, Q = new THREE.Color();
  // Getrennte Materialien: r128 verwechselt sonst Instanzen mit und ohne Farbe
  const cloth = new THREE.MeshLambertMaterial({ vertexColors: true }), dyed = cloth.clone(), plain = cloth.clone(), thin = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });

  // ---------- Instanzen: jeden Frame von vorn gefüllt, Reihenfolge und Farben fest ----------
  const pools = [];
  const pool = (geo, max, { mat = cloth, shadow = false, tinted = false } = {}) => {
    const m = new THREE.InstancedMesh(geo, mat === cloth && tinted ? dyed : mat, max); m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = mat === cloth; m.count = 0; m.matrixAutoUpdate = false; m.userData.sieb = mat === cloth;
    if (tinted) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(m); pools.push(m); return m;
  };
  const put = (m, mx) => { const i = m.count++; mx.toArray(m.instanceMatrix.array, i * 16); return i; };
  const tint = (m, i, c) => { const a = m.instanceColor.array; if (a[i * 3] !== c.r || a[i * 3 + 1] !== c.g || a[i * 3 + 2] !== c.b) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; m.instanceColor.needsUpdate = true; } };
  const I = {
    torso: pool(F.torso, 26, { shadow: true, tinted: true }), head: pool(F.head, 26), head2: pool(F.head2, 26), arm: pool(F.arm, 52, { tinted: true }), leg: pool(F.leg, 52, { shadow: true }), hood: pool(F.hood, 20, { tinted: true }), helmet: pool(F.helmet, 10),
    axe: pool(F.axe, 3), hoe: pool(F.hoe, 4), spear: pool(F.spear, 8), basket: pool(F.basket, 5),
    hen: pool(F.hen, 9, { tinted: true }), sheep: pool(F.sheep, 8, { shadow: true, tinted: true }), sheepHead: pool(F.sheepHead, 8), dog: pool(F.dog, 1), deer: pool(F.deer, 2, { shadow: true }), paw: pool(F.paw, 48, { tinted: true }),
    raven: pool(F.raven, 3), wing: pool(F.wing, 6, { mat: thin }), cart: pool(F.cart, 1, { shadow: true }), wheel: pool(F.wheel, 2), bell: pool(F.bell, 1), leaf: pool(F.leaf, 36, { tinted: true }),
  };
  I.leaf.userData.sieb = false; // Farben liegen fest auf ihren Plätzen
  const flag = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  flag.onBeforeCompile = s => { s.uniforms.uT = TIME; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    { float f = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z, k = position.x; transformed.z += k * (.13 * sin(k * 7. - uT * 5.2 + f) + .06 * sin(k * 12. - uT * 8.3 + f)); transformed.y += k * (.05 * sin(k * 4. - uT * 3.1 + f) - .14); }`); };
  if (G.SCHADEN) { const vor = flag.onBeforeCompile; flag.onBeforeCompile = s => { vor(s); s.uniforms.uTuch = G.SCHADEN.uTuch; s.vertexShader = 'varying vec2 vTuch;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vTuch = position.xy;'); s.fragmentShader = 'uniform float uTuch; varying vec2 vTuch;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float riss = vTuch.x - uTuch + .09 * sin(vTuch.y * 31.) + .05 * sin(vTuch.y * 83. + 1.); if (riss > 0. || uTuch < 1. && length((vTuch - vec2(uTuch * .55, .06)) * vec2(1., 1.6)) < .055 + .015 * sin(vTuch.y * 90.)) discard; diffuseColor.rgb *= 1. - .85 * smoothstep(-.12, 0., riss);'); }; } // bei beschädigter Burg zerrissen und angesengt (js/world-schaden.js)
  flag.customProgramCacheKey = () => 'leben-banner';
  I.banner = pool(F.banner, 4, { mat: flag });
  const fire = I.fire = pool(K.GEO.cone, 3, { mat: new THREE.MeshBasicMaterial(), tinted: true });
  [P.ember, P.ember, P.lantern].forEach((h, i) => tint(fire, i, Q.copy(K.show(h)).multiplyScalar(1.6)));
  const smoke = I.smoke = pool(K.GEO.ball, 9, { mat: new THREE.MeshLambertMaterial({ color: K.lin(mix(P.linen, P.iron, .5)), transparent: true, opacity: .22, depthWrite: false }) }); smoke.renderOrder = 3;
  // Fester Kleinkram und Runen, werden beim Anordnen gebacken
  const fixed = new THREE.Mesh(EMPTY, plain); fixed.castShadow = fixed.receiveShadow = true; group.add(fixed);
  const torMast = new THREE.Mesh(EMPTY, plain), amTor = p => Math.abs(p.z - G.GATE.z) < 2.6 && Math.abs(p.x - G.GATE.x) < 2.5; torMast.castShadow = torMast.receiveShadow = true; group.add(torMast); // Fahnenmasten am Tor fallen mit der Burg
  const runeMat = new THREE.MeshBasicMaterial({ color: K.show(P.ghost), transparent: true, opacity: .5, depthWrite: false }), runes = new THREE.Mesh(EMPTY, runeMat); group.add(runes);

  // Ahnen: durchscheinend, unten verwehend, Rand heller
  const GHOSTS = 10, gGeo = F.ghost.clone(), gFade = new THREE.InstancedBufferAttribute(new Float32Array(GHOSTS), 1); gGeo.setAttribute('aFade', gFade);
  const ghosts = I.ghost = pool(gGeo, GHOSTS, { mat: new THREE.ShaderMaterial({
    uniforms: { uC: { value: K.show(P.ghost) }, uT: TIME }, transparent: true, depthWrite: false,
    vertexShader: `attribute float aFade; uniform float uT; varying float vA, vY; varying vec3 vN, vV;
      void main() { vec3 p = position; float low = 1. - smoothstep(0., .6, p.y); p.x += low * .06 * sin(uT * 1.4 + p.y * 9. + instanceMatrix[3].x * 5.); vec4 mv = modelViewMatrix * instanceMatrix * vec4(p, 1.);
        vN = normalize(normalMatrix * mat3(instanceMatrix) * normal); vV = normalize(-mv.xyz); vA = aFade; vY = position.y; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uC; varying float vA, vY; varying vec3 vN, vV;
      void main() { float rim = 1. - abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(uC * (.82 + .35 * rim), vA * (.42 + .45 * rim * rim) * smoothstep(-.02, .55, vY)); }`,
  }) }); ghosts.renderOrder = 4;

  // Lichtpunkte (Irrlichter, Augen, Funken, Schein) in EINEM Zeichenaufruf
  const WISPS = 14, EYES = 18, SPARKS = 7, DOTS = WISPS + EYES * 2 + SPARKS + 1, dPos = new Float32Array(DOTS * 3), dCol = new Float32Array(DOTS * 3), dInf = new Float32Array(DOTS * 3); // aInf: Größe, Deckkraft, Härte
  const dots = new THREE.Points(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
    uniforms: { uPix: PIX }, transparent: true, depthWrite: false,
    vertexShader: `attribute vec3 aCol, aInf; uniform float uPix; varying vec3 vC, vI;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.); vC = aCol; vI = aInf; gl_Position = projectionMatrix * mv; gl_PointSize = aInf.y < .004 ? 0. : max(1.5, aInf.x * uPix * projectionMatrix[1][1] / gl_Position.w);
        vec4 near = projectionMatrix * vec4(mv.xyz * (1. - aInf.z * 1.3 / length(mv.xyz)), 1.); gl_Position.z = near.z / near.w * gl_Position.w; } // Augen scheinen durch die vordersten Zweige`,
    fragmentShader: `varying vec3 vC, vI; void main() { float d = length(gl_PointCoord - .5) * 2.; if (d > 1. || vI.y < .004) discard; float h = 1. - d, soft = h * h * .5 + smoothstep(.3, .12, d) * .8, hard = smoothstep(1., .55, d);
      gl_FragColor = vec4(mix(vC, vec3(1.), (1. - vI.z) * smoothstep(.25, .05, d) * .5), min(1., mix(soft, hard, vI.z)) * vI.y); }`,
  }));
  for (const [k, a] of [['position', dPos], ['aCol', dCol], ['aInf', dInf]]) dots.geometry.setAttribute(k, new THREE.BufferAttribute(a, 3).setUsage(THREE.DynamicDrawUsage));
  dots.frustumCulled = false; dots.renderOrder = 5; group.add(dots);
  const size = new THREE.Vector2(); dots.onBeforeRender = r => { const t = r.getRenderTarget(); PIX.value = (t ? t.height : r.getDrawingBufferSize(size).y) / 2; dots.material.uniformsNeedUpdate = true; };
  const dot = (i, x, y, z, s, a, hard) => { const k = i * 3; dPos[k] = x; dPos[k + 1] = y; dPos[k + 2] = z; dInf[k] = s; dInf[k + 1] = a; dInf[k + 2] = hard; };
  const dotCol = (i, hex) => { Q.copy(K.show(hex)); dCol[i * 3] = Q.r; dCol[i * 3 + 1] = Q.g; dCol[i * 3 + 2] = Q.b; };
  for (let i = 0; i < DOTS; i++) dotCol(i, i < WISPS ? (i % 5 === 4 ? mix(P.ghost, P.lantern, .55) : P.ghost) : i < WISPS + EYES * 2 ? ((i - WISPS >> 1) % 4 === 3 ? P.ember : mix(P.lantern, P.poison, .35)) : P.ember);

  // ---------- Anordnung ----------
  let used, L; // L: alles, was aus der Lage folgt
  const H = (x, z) => G.height(x, z);
  const curve = p => { const o = []; for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], d = p[i + 2] || c; for (let k = 0; k < 4; k++) { const t = k / 4, f = n => .5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t); o.push({ x: f('x'), z: f('z') }); } } o.push(p[p.length - 1]); return o; };
  const layout = () => {
    used = G.WORLD_SPOTS; const S = used || {}, C = G.CFG, W = C.W, D = C.H, gate = G.GATE || { x: C.CASTLE_X ?? W, z: D / 2 };
    const ox = gate.x - 21.2, oz = gate.z - 4.5, rel = (x, z) => ({ x: x + gate.x - 23.2, z: z + gate.z - 6.5 }), // Burg ist wie in models-world.js um ihr Tor gezeichnet, das Dorf in Weltmaß
       some = (a, n) => Array.isArray(a) && a.length >= n;
    const build = (x, z) => { for (const dx of [-.2, .2]) for (const dz of [-.2, .2]) if (G.canBuild(Math.floor(x + dx), Math.floor(z + dz))) return true; return false; };
    const wet = (x, z) => G.inWater ? G.inWater(x, z) : Math.abs(x - G.streamX(z)) < .8;
    const houses = some(S.village, 3) ? S.village : [[26.4, 18.2], [24.8, -6.3], [21.6, -4.2], [27.9, -6.9], [35, -2.4], [35, 2], [35, 6.4], [35.2, 10.4]].map(a => rel(...a));
    const fields = some(S.fields, 1) ? S.fields : [[19.4, -9.2], [12.5, 20], [36.6, 14.4]].map(a => rel(...a));
    const houseDist = (x, z) => { let d = 99; for (const h of houses) d = Math.min(d, Math.hypot(x - h.x, z - h.z)); return d; };

    // Straße als Tabelle, s ist die Weglänge
    const way = some(S.lane, 2) ? S.lane : curve([[9, 15.9], [15, 15.3], [21, 15.9], [27, 15.3], [33.4, 15], [33.4, 10], [33.2, 4], [32.4, -2.6], [28, -4.9], [24, -4.2], [20.6, -6]].map(a => rel(...a)));
    const lane = { x: [], y: [], z: [], a: [], n: 0, step: .2, len: 0 }; let carry = 0;
    for (let i = 1; i < way.length; i++) { const a = way[i - 1], b = way[i], l = Math.hypot(b.x - a.x, b.z - a.z), q = Math.atan2(b.x - a.x, b.z - a.z); let s = carry; for (; s < l; s += lane.step) { const x = a.x + (b.x - a.x) * s / l, z = a.z + (b.z - a.z) * s / l; lane.x.push(x); lane.z.push(z); lane.y.push(H(x, z)); lane.a.push(q); } carry = s - l; }
    lane.n = lane.x.length; lane.len = (lane.n - 1) * lane.step;
    const nearS = (x, z) => { let b = 0, d = 1e9; for (let i = 0; i < lane.n; i++) { const q = Math.hypot(x - lane.x[i], z - lane.z[i]); if (q < d) { d = q; b = i; } } return b * lane.step; };
    const gateS = nearS(gate.x - .15, D + 2.6), at = s => { const i = clamp(Math.round(s / lane.step), 0, lane.n - 1); return { x: lane.x[i], z: lane.z[i], a: lane.a[i] }; };
    // Platz am Wegrand: möglichst weit weg von Häusern, nie auf bebaubarem Feld
    const roadside = (h, off = .85) => { let best = null, score = -1e9; const s0 = nearS(h.x, h.z); for (let i = -6; i <= 6; i++) for (const sd of [-1, 1]) { const s = clamp(s0 + i * .3, 0, lane.len), p = at(s), x = p.x + Math.cos(p.a) * off * sd, z = p.z - Math.sin(p.a) * off * sd, v = Math.min(houseDist(x, z), 2.2) - Math.abs(i) * .04 - (build(x, z) ? 9 : 0) - (wet(x, z) ? 9 : 0); if (v > score) { score = v; best = { x, z, s }; } } return best; };
    // Türen: vom Haus ein Stück zur Straße hin
    const doors = houses.map(h => { const s = nearS(h.x, h.z), p = at(s), d = Math.hypot(p.x - h.x, p.z - h.z) || 1, k = Math.min(.7, d * .5) / d, x = h.x + (p.x - h.x) * k, z = h.z + (p.z - h.z) * k; return { s, x, z, y: H(x, z) }; }).filter(d => { const p = at(d.s); return Math.hypot(p.x - d.x, p.z - d.z) < 5; });
    const keep = { s: gateS, x: gate.x + .7, z: gate.z, y: H(gate.x, gate.z), far: true }; // Zuflucht im Burgtor
    const shelter = s => { let b = keep, d = Math.abs(s - gateS) + 2; for (const o of doors) if (Math.abs(o.s - s) < d) { d = Math.abs(o.s - s); b = o; } return b; };

    // ---- Bewohner ----
    const folk = [], coats = [P.wool, P.leather, mix(P.linen, P.wool, .5), mix(P.moss, P.wool, .5), mix(P.slate, P.wool, .4), mix(P.rust, P.wool, .5)];
    const person = (job, o) => { const i = folk.length; folk.push({ job, i, coat: K.lin(mix(coats[i % coats.length], P.linen, .22)), cap: K.lin(mix(coats[(i * 5 + 2) % coats.length], P.linen, .1)), frau: i % 2 === 1, hood: i % 3 !== 1, seed: hash(i + 3), wait: 0, dir: i % 2 ? 1 : -1, side: (i % 2 ? .16 : -.16), speed: .42 + hash(i) * .16, x: 0, y: 0, z: 0, face: 0, v: 0, ph: i, seg: 0, f: 0, spur: null, ...o }); };
    for (let i = 0; i < 6; i++) { const k = i < 3, a = k ? lane.step : lane.len * .62, b = k ? lane.len * .42 : lane.len, s = a + (b - a) * (i % 3 + .5) / 3; person('walk', { s, ws: s, load: i % 2 === 0, lo: a, hi: b, home: i < 2 ? keep : shelter(s) }); }
    const cartHi = Math.max(3, gateS - 3.2), cartS = cartHi * .45; person('cart', { s: cartS, ws: cartS, lo: .8, hi: cartHi, speed: .3, side: 0, dir: 1, home: shelter(cartS) });
    const chop = [roadside(houses[0]), roadside(houses[1])]; for (const p of chop) person('chop', { s: p.s, ws: p.s, spur: { x: p.x, y: H(p.x, p.z), z: p.z, a: .6 }, home: shelter(p.s) });
    fields.slice(0, 2).forEach((f, k) => { for (let i = 0; i < (k ? 1 : 2); i++) { const x = f.x + (i ? .9 : -.7), z = f.z + (i ? -.8 : .7), s = nearS(x, z); person('hoe', { s, ws: s, spur: { x, y: H(x, z), z, a: i ? 1.2 : -.4 }, home: shelter(s) }); } });
    let camp = S.camp || { x: gate.x - .8, z: gate.z + 2.7 }; for (let i = 0; i < 12 && build(camp.x, camp.z); i++) camp = { x: camp.x + .1, z: camp.z + .15 }; camp = { x: camp.x, z: camp.z, y: H(camp.x, camp.z) };
    for (let i = 0; i < 2; i++) { const x = camp.x + (i ? .12 : .3), z = camp.z + (i ? .5 : -.42); person('rest', { s: gateS, ws: gateS, direct: true, guard: i === 0, spur: { x, y: H(x, z), z, a: Math.atan2(camp.x - x, camp.z - z) }, home: keep }); }

    // ---- Wachen ----
    const Y = H(gate.x + 3.8, gate.z) - .05, top = Y + 1.98, runs = [], p3 = (x, y, z) => ({ x: x + ox, y, z: z + oz });
    if (some(S.wall, 2)) for (let i = 1; i < S.wall.length; i++) { const a = S.wall[i - 1], b = S.wall[i], l = Math.hypot(a.x - b.x, a.z - b.z); if (l > 2.2 && l < 16) { const k = .9 / l, on = q => ({ x: a.x + (b.x - a.x) * q, y: a.y + (b.y - a.y) * q, z: a.z + (b.z - a.z) * q }); runs.push([on(k), on(1 - k)]); } } // Abstand zu den Ecktürmen
    if (runs.length > 2) runs.unshift(runs.pop()); // beide Mauern zum Feld zuerst besetzen
    if (!runs.length) runs.push([p3(22.2, top, 9.8), p3(22.2, top, 6.2)], [p3(22.2, top, -1.3), p3(22.2, top, 2.9)], [p3(23.1, top, -2.62), p3(24.7, top, -3.17)], [p3(23.1, top, 10.78), p3(25.1, top, 10.94)]);
    const guards = runs.slice(0, 5).map(([a, b], i) => ({ a, b, l: Math.hypot(a.x - b.x, a.z - b.z), f: hash(i + 20), dir: i % 2 ? 1 : -1, wait: 0, face: -PI / 2, v: 0, ph: i, coat: K.lin(mix(P.blood, P.wool, .55)) }));
    const gt = S.gateTop || p3(22, Y + 2.86, 4.5); for (const s of [-.6, .6]) guards.push({ a: { x: gt.x, y: gt.y, z: gt.z + s }, b: null, face: -PI / 2 + s * .3, v: 0, ph: s, f: 0, coat: K.lin(mix(P.blood, P.wool, .4)) });
    const poles = (some(S.banners, 1) ? S.banners : [...runs.slice(0, 3).map(([a, b]) => ({ x: a.x * .5 + b.x * .5 + .16, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 })), { x: gt.x + .4, y: gt.y, z: gt.z }]).slice(0, 4);

    // ---- Kapelle, Glocke, Küche ----
    const ch = S.chapel || { x: 24.3 + ox, z: 1.15 + oz, ry: -.35 }, ry = ch.ry ?? -.35, fx = Math.sin(ry), fz = Math.cos(ry), cy = H(ch.x + fx * 2, ch.z + fz * 2);
    const anc = []; for (let i = 0; i < GHOSTS; i++) { const row = i < 4 ? 0 : i < 7 ? 1 : 2, k = i < 4 ? i - 1.5 : i < 7 ? i - 5 : i - 8, d = 1.75 + row * .62, x = ch.x + fx * d + fz * k * .62, z = ch.z + fz * d - fx * k * .62; anc.push({ x, z, y: H(x, z) + .1, a: ry + k * -.12, on: 0 }); }
    const bell = S.bell ? { ...S.bell, frame: false } : { x: ch.x - fx * .25, z: ch.z - fz * .25, y: Y + 3.68, frame: true }; // sonst eigener Dachreiter auf dem First
    const kitchen = S.kitchen || p3(24.7, Y + 2.2, 7);

    // ---- Tiere ----
    const beast = (x, z, r, o) => ({ hx: x, hz: z, r, x, z, y: H(x, z), tx: x, tz: z, ty: H(x, z), sx: x, sz: z, sy: H(x, z), f: 1, l: 1, wait: hash(x + z) * 5, face: hash(x) * 6, v: 0, ph: 0, n: 0, ...o });
    const hens = [], yard = roadside(houses[2], .75); for (let i = 0; i < 9; i++) { const c = i < 5 ? chop[0] : yard; hens.push(beast(c.x + (hash(i) - .5) * 1.1, c.z + (hash(i + 9) - .5) * 1.1, .55, { id: i, speed: .5, col: K.lin(i % 3 === 0 ? P.linen : i % 3 === 1 ? P.rust : mix(P.leather, P.straw, .3)) })); }
    const laneDist = (x, z) => { let d = 99; for (let i = 0; i < lane.n; i += 2) d = Math.min(d, Math.hypot(x - lane.x[i], z - lane.z[i])); return d; }, open = (x, z) => !build(x, z) && !wet(x, z) && houseDist(x, z) > 1.5 && laneDist(x, z) > .9 && Math.abs(H(x + .4, z) - H(x - .4, z)) < .7;
    const find = (list, r) => { for (const [x, z] of list) if (open(x, z) && open(x + r, z) && open(x - r, z)) return { x, z }; return { x: list[0][0], z: list[0][1] }; };
    const m1 = S.meadow || find([[W * .83, D + 1.1], [W * .4, D + 1.1], [W * .74, D + 4.8]], .9), sheep = []; for (let i = 0; i < 7; i++) sheep.push(beast(m1.x + (i % 4 - 1.5) * .85 + hash(i + 40) * .4, m1.z + (i >> 2) * .6 - .1 + hash(i + 50) * .2, .5, { id: i + 20, speed: .22, graze: 0, col: K.lin(mix(P.linen, i === 3 ? P.leatherDark : P.bone, i === 3 ? .75 : .4)) }));
    const d1 = find([[W * .05, D + .1], [W * .4, D + 4.6], [W * .34, D + 4.4], [W * .5, D + 5]], .6), deer = [beast(d1.x, d1.z, .5, { id: 40, speed: .3, away: 0 }), beast(d1.x + 1, d1.z + .5, .4, { id: 41, speed: .3, away: 0 })];

    // ---- Steine, Vogelscheuche, Lager, Hackklotz: ein Netz ----
    const stones = []; for (const [x, z] of [[W * .16, D + .75], [W * .47, D + .8], [W * .8, D + .75], [W * .3, -.95], [W * .62, -1], [2.2, D * .5 - 2.6]]) if (!build(x, z) && !wet(x, z)) stones.push({ x, z, y: H(x, z), a: (hash(x) - .5) * .5 });
    const ch2 = fields[0], crow = { x: ch2.x + .4, z: ch2.z + .3, a: .3 }, node = (g, x, z, a = 0) => { const n = K.node(g, '', [x, H(x, z), z]); n.rotation.y = a; return n; };
    const old = [fixed.geometry, runes.geometry];
    fixed.geometry = geoOf(g => {
      stones.forEach((s, i) => { const n = node(g, s.x, s.z, s.a); n.rotation.z = (hash(i + 7) - .5) * .25; const t = .4 + hash(i) * .25; K.add(n, 'box', mix(P.stone, P.stoneDark, t), [0, .2, 0], [.27, .62, .15], [0, 0, 0]); K.add(n, 'rock', mix(P.stone, P.stoneDark, t), [0, .5, 0], [.3, .2, .16]); K.add(n, 'rock', mix(P.stone, P.moss, .6), [.08, .02, .07], [.3, .16, .24]); });
      { const n = node(g, crow.x, crow.z, crow.a); K.add(n, 'cyl', P.woodDark, [0, .4, 0], [.045, 1, .045]); K.add(n, 'cyl', P.woodDark, [0, .62, 0], [.035, .8, .035], [0, 0, PI / 2 + .08]); K.add(n, 'taper', P.wool, [0, .5, 0], [.3, .42, .16]); for (const s of [-1, 1]) { K.add(n, 'box', P.wool, [s * .24, .57, 0], [.28, .13, .05]); K.add(n, 'cone', P.straw, [s * .42, .6, 0], [.09, .14, .06], [0, 0, s * 1.6]); } K.add(n, 'ball', P.linen, [0, .88, 0], [.17, .2, .17], [0, 0, .25]); K.add(n, 'cone', P.leatherDark, [.02, 1.02, 0], [.34, .17, .34], [0, 0, .2]); }
      { const n = node(g, camp.x, camp.z); for (let i = 0; i < 7; i++) K.add(n, 'rock', i % 2 ? P.stone : P.stoneDark, [Math.cos(i * .9) * .2, .03, Math.sin(i * .9) * .2], [.12, .1, .12], [i, i, 0]); for (let i = 0; i < 3; i++) K.add(n, 'cyl', P.woodDark, [0, .06, 0], [.05, .34, .05], [PI / 2 - .25, i * 2.1, 0]); K.add(n, 'cyl', P.bark, [.42, .07, .25], [.13, .5, .13], [PI / 2, .5, 0]); }
      for (const c of chop) { const n = node(g, c.x, c.z, .6); K.add(n, 'cyl', P.bark, [0, .07, .3], [.22, .24, .22]); K.add(n, 'cyl', P.wood, [0, .23, .3], [.08, .14, .08], [0, 0, .12]); for (let i = 0; i < 6; i++) K.add(n, 'cyl', i % 2 ? P.wood : P.bark, [.42 + (i % 3) * .1 - (i > 2 ? .05 : 0), .05 + (i > 2 ? .09 : 0), .1], [.1, .36, .1], [PI / 2, 0, 0]); }
      if (bell.frame) { const n = K.node(g, '', [bell.x, bell.y, bell.z]); n.rotation.y = ry; for (const a of [-1, 1]) for (const b of [-1, 1]) K.add(n, 'box', P.woodDark, [a * .23, -.36, b * .23], [.06, .95, .06]); K.add(n, 'box', P.woodDark, [0, .03, 0], [.52, .06, .06]); for (const y of [-.52, .1]) for (const b of [-1, 1]) { K.add(n, 'box', P.wood, [0, y, b * .23], [.54, .07, .08]); K.add(n, 'box', P.wood, [b * .23, y, 0], [.08, .07, .54]); } K.add(n, new THREE.ConeGeometry(.5, .6, 4), P.slate, [0, .42, 0], [1, 1, 1], [0, PI / 4, 0]); }
      for (const p of poles) if (!amTor(p)) { K.add(g, 'cyl', P.woodDark, [p.x, p.y + .75, p.z], [.04, 1.5, .04]); K.add(g, 'rock', P.bronze, [p.x, p.y + 1.52, p.z], [.08, .08, .08]); }
    });
    const STROKES = [[[0, 0, .2, 0], [.035, .05, .1, .7], [.035, -.03, .1, .7]], [[-.04, 0, .2, 0], [.03, .03, .1, -.8], [.04, 0, .2, 0]], [[0, 0, .2, 0], [-.035, .06, .1, -.7], [.035, .06, .1, .7]]];
    runes.geometry = geoOf(g => stones.forEach((s, i) => { const n = node(g, s.x, s.z, s.a); n.rotation.z = (hash(i + 7) - .5) * .25; for (const [x, y, l, r] of STROKES[i % 3]) K.add(n, 'box', 0xffffff, [x, .3 + y, .08], [.024, l, .012], [0, 0, r]); }));
    for (const g of old) if (g !== EMPTY) g.dispose();

    // Irrlichter: Waldrand links und hinten, dazu über dem Bach außerhalb des Kampfgeschehens
    const wisps = []; for (let i = 0; i < WISPS; i++) { let x, z; if (i < 6) { x = -.7 - hash(i) * 1.1; z = D * (i + .3) / 6; } else if (i < 9) { x = W * (.14 + (i - 6) * .16); z = -1.3 - hash(i) * .7; } else { z = i < 12 ? -1.6 + (i - 9) * 1.1 : D + .4 + (i - 12) * 1.1; x = G.streamX(z); } wisps.push({ x, z, y: H(x, z) + .5, q: hash(i + 60) * 6.3 }); }
    const stone = stones[stones.length > 1 ? 1 : 0], perch = [{ x: crow.x, y: H(crow.x, crow.z) + 1.08, z: crow.z }]; if (stone) perch.push({ x: stone.x, y: stone.y + .56, z: stone.z });
    const ravens = perch.map((p, i) => ({ ...p, away: 0, i, a: .6 - i }));
    torMast.geometry = geoOf(g => { for (const p of poles) if (amTor(p)) { K.add(g, 'cyl', P.woodDark, [p.x, p.y + .75, p.z], [.04, 1.5, .04]); K.add(g, 'rock', P.bronze, [p.x, p.y + 1.52, p.z], [.08, .08, .08]); } });
    L = { W, D, lane, folk, guards, poles, camp, anc, bell, kitchen, hens, sheep, deer, dog: { s: folk[0].s, x: 0, y: 0, z: 0, face: 0, v: 0, ph: 0, show: 1 }, cart: { s: cartS + .5, side: 0, dir: 1, roll: 0 }, wisps, ravens, eyes: Array.from({ length: EYES }, () => ({ n: -1, x: 0, y: 0, z: 0 })) };
  };

  // ---------- Zeichnen von Menschen ----------
  const R = new THREE.Matrix4(), T = new THREE.Matrix4(), A = new THREE.Matrix4(), B = new THREE.Matrix4(), E = new THREE.Euler(0, 0, 0, 'YXZ');
  const set = (m, x, y, z, rx, ry, rz, sx, sy = sx, sz = sx) => { E.set(rx, ry, rz); m.makeRotationFromEuler(E); const e = m.elements; e[0] *= sx; e[1] *= sx; e[2] *= sx; e[4] *= sy; e[5] *= sy; e[6] *= sy; e[8] *= sz; e[9] *= sz; e[10] *= sz; e[12] = x; e[13] = y; e[14] = z; return m; };
  const J = { hunch: 0, lx: 0, lz: 0, rx: 0, rz: 0, nod: 0 }; // Haltung, wird wiederverwendet
  const ONE = new THREE.Color(1, 1, 1);
  const man = (m, s, walk, prop, hat) => {
    const st = Math.sin(m.ph) * .62 * walk; set(R, m.x, m.y + Math.abs(Math.cos(m.ph)) * .02 * walk, m.z, 0, m.face, 0, s);
    for (const k of [-1, 1]) put(I.leg, B.multiplyMatrices(R, set(A, k * .07, .48, 0, st * k, 0, 0, 1)));
    T.multiplyMatrices(R, set(A, 0, .48, 0, J.hunch, 0, 0, 1)); tint(I.torso, put(I.torso, T), m.coat);
    B.multiplyMatrices(T, set(A, 0, .4, 0, J.nod, 0, 0, 1)); put(m.frau ? I.head2 : I.head, B); if (hat) { const i = put(hat, B); if (hat === I.hood) tint(hat, i, m.cap || ONE); }
    B.multiplyMatrices(T, set(A, .165, .33, 0, J.lx - st * .5, 0, J.lz, 1)); tint(I.arm, put(I.arm, B), m.coat);
    B.multiplyMatrices(T, set(A, -.165, .33, 0, J.rx + st * .5, 0, J.rz, 1)); tint(I.arm, put(I.arm, B), m.coat);
    if (prop === I.basket) put(prop, B.multiplyMatrices(T, set(A, 0, .12, .24, -J.hunch, 0, 0, 1)));
    else if (prop) put(prop, B.multiply(set(A, 0, -.34, 0, prop === I.spear ? -J.rx - st * .5 : 0, 0, prop === I.spear ? -J.rz : 0, 1)));
  };
  const pose = (h, lx, rx, lz = .08, nod = 0) => { J.hunch = h; J.lx = lx; J.rx = rx; J.lz = lz; J.rz = -lz; J.nod = nod; };
  const laneAt = (o, s, side) => { const l = L.lane, q = clamp(s / l.step, 0, l.n - 1.001), i = q | 0, f = q - i, a = l.a[i]; o.x = l.x[i] + (l.x[i + 1] - l.x[i]) * f + Math.cos(a) * side; o.z = l.z[i] + (l.z[i + 1] - l.z[i]) * f - Math.sin(a) * side; o.y = l.y[i] + (l.y[i + 1] - l.y[i]) * f; return a; };
  const P0 = { x: 0, y: 0, z: 0 }, base = v => { if (v.direct) { P0.x = v.spur.x; P0.y = v.spur.y; P0.z = v.spur.z; } else laneAt(P0, v.home.s, v.side); }; // wo der Weg zur Tür beginnt

  // ---------- Bewohner. Abschnitte: 0 Arbeit · 1 Zugang zum Arbeitsplatz · 2 Straße · 3 Haustür · 4 drinnen ----------
  const stepFolk = (v, dt, t, flee) => {
    const run = flee ? v.speed * 3.6 : v.speed * 2.6, ox = v.x, oz = v.z; let face = v.face, gone = 0;
    if (calm) { v.seg = flee ? 4 : 0; v.s = v.ws; }
    else if (v.wait > 0 && (v.seg === 0 || v.seg === 4)) v.wait -= dt;
    else if (flee) {
      if (v.seg === 0) { v.ws = v.s; v.f = 0; v.seg = v.direct ? 3 : v.spur ? 1 : 2; }
      else if (v.seg === 1) { laneAt(P0, v.ws, v.side); v.f += run * dt / Math.max(.3, Math.hypot(P0.x - v.spur.x, P0.z - v.spur.z)); if (v.f >= 1) { v.seg = 2; v.s = v.ws; } }
      else if (v.seg === 2) { const d = v.home.s - v.s, k = run * dt; if (Math.abs(d) <= k) { v.s = v.home.s; v.seg = 3; v.f = 0; } else v.s += Math.sign(d) * k; }
      else if (v.seg === 3) { base(v); v.f += run * dt / Math.max(.3, Math.hypot(P0.x - v.home.x, P0.z - v.home.z)); if (v.f >= 1) { v.seg = 4; v.wait = .5 + v.seed * 4; } }
    } else {
      if (v.seg === 4) { v.seg = 3; v.f = 1; }
      else if (v.seg === 3) { base(v); v.f -= run * dt / Math.max(.3, Math.hypot(P0.x - v.home.x, P0.z - v.home.z)); if (v.f <= 0) { v.seg = v.direct ? 0 : 2; v.s = v.home.s; } }
      else if (v.seg === 2) { const d = v.ws - v.s, k = run * dt; if (Math.abs(d) <= k) { v.s = v.ws; v.seg = v.spur ? 1 : 0; v.f = 1; } else v.s += Math.sign(d) * k; }
      else if (v.seg === 1) { laneAt(P0, v.ws, v.side); v.f -= run * dt / Math.max(.3, Math.hypot(P0.x - v.spur.x, P0.z - v.spur.z)); if (v.f <= 0) v.seg = 0; }
      else if (!v.spur) { v.s += v.dir * v.speed * dt; if (v.s > v.hi || v.s < v.lo) { v.s = clamp(v.s, v.lo, v.hi); v.dir = -v.dir; v.wait = v.job === 'cart' ? 4 : 2 + v.seed * 4; } }
    }
    // Ort
    if (v.seg === 0 && v.spur) { v.x = v.spur.x; v.y = v.spur.y; v.z = v.spur.z; face = v.spur.a; }
    else { if (v.seg >= 3) { base(v); v.x = P0.x; v.y = P0.y; v.z = P0.z; } else laneAt(v, v.seg === 1 ? v.ws : v.s, v.side); const e = v.seg === 1 ? v.spur : v.seg >= 3 ? v.home : null, k = v.seg === 1 ? 1 - v.f : v.seg === 4 ? 1 : v.f; if (e) { v.x += (e.x - v.x) * k; v.y += (e.y - v.y) * k; v.z += (e.z - v.z) * k; if (v.seg === 3 && e.far) v.y = H(v.x, v.z); } if (v.seg === 3) gone = smooth(v.home.far ? .94 : .8, 1, v.f); }
    const dx = v.x - ox, dz = v.z - oz, d = Math.hypot(dx, dz); if (d > .0008 && d < .5) face = Math.atan2(dx, dz);
    v.face += turn(face - v.face) * Math.min(1, dt * 7); const sp = dt ? Math.min(d / dt, 3) : 0; v.v += (sp - v.v) * Math.min(1, dt * 8); v.ph += dt * v.v * 9.5;
    if (v.seg === 4) return;
    const walk = clamp(v.v * 2.2, 0, 1), work = v.seg === 0 && v.wait <= 0, q = t + v.seed * 9; let prop = null;
    if (flee && v.job !== 'rest') pose(.24, -.5, -.5, .2); // geduckt rennen, Gerät bleibt liegen
    else if (v.job === 'cart') pose(.16, -.5, -.5, .05);
    else if (v.load) { pose(-.05, -.95, -.95, -.18); prop = I.basket; }
    else if (v.job === 'chop') { const c = (q * .55) % 1, up = c < .55 ? smooth(0, .55, c) : 1 - smooth(.55, .64, c), k = work ? up : 0; pose(.32 - k * .38, -.75 - k * 1.7, -.75 - k * 1.7, -.2); prop = I.axe; }
    else if (v.job === 'hoe') { const c = Math.sin(q * 2.6) * .5 + .5, k = work ? c : 0; pose(.5 - k * .2, -.7 - k * .75, -.55 - k * .75, -.12); prop = I.hoe; }
    else if (v.job === 'rest') { pose(.1, v.guard ? -.15 : -.8 + Math.sin(q * .8) * .05, -.5, .04, .15); if (v.guard) prop = I.spear; }
    else pose(0, -.12, -.12);
    if (v.guard && G.SCHADEN && G.SCHADEN.uTuch.value < .4) return; // vor der brennenden Mauer wärmt sich keiner mehr
    man(v, MAN * (1 - gone), walk, prop, v.guard ? I.helmet : v.hood ? I.hood : null);
  };
  const stepGuard = (g, dt, t, alarm) => {
    let face = -PI / 2 + Math.sin(t * .35 + g.ph * 3) * .5; const a = g.a, b = g.b; let sp = 0;
    if (b && !calm) { if (g.wait > 0) g.wait -= dt; else { sp = alarm ? .75 : .3; g.f += g.dir * sp * dt / g.l; if (g.f > .9 || g.f < .1) { g.f = clamp(g.f, .1, .9); g.dir = -g.dir; g.wait = alarm ? 1.5 : 3 + hash(g.ph + g.f) * 4; } face = Math.atan2((b.x - a.x) * g.dir, (b.z - a.z) * g.dir); } }
    g.x = b ? a.x + (b.x - a.x) * g.f : a.x; g.y = b ? a.y + (b.y - a.y) * g.f : a.y; g.z = b ? a.z + (b.z - a.z) * g.f : a.z; if (G.SCHADEN && G.GATE && Math.abs(g.x - G.GATE.x - .8) < .9) { const o = G.GATE.z - 4.5, z = G.SCHADEN.posten(g.z - o); if (z === null) return; if (Math.abs(z - g.z + o) > .001) { g.z = z + o; sp = 0; } } // Bresche und Feuer meiden (js/world-schaden.js)
    g.v += (sp - g.v) * Math.min(1, dt * 6); g.ph += dt * g.v * 9.5; g.face += turn(face - g.face) * Math.min(1, dt * 4);
    pose(alarm ? .08 : 0, -.15, alarm ? -.9 : -.45, .08); man(g, MAN, clamp(g.v * 2.5, 0, 1), I.spear, I.helmet);
  };

  // ---------- Tiere: laufen zwischen Zufallspunkten um ihren Platz ----------
  const wander = (b, dt, scare) => {
    if (calm) return; if (b.f >= 1) { b.v *= 1 - Math.min(1, dt * 6); b.wait -= dt * (scare ? 5 : 1); if (b.wait > 0) return; b.n++; const a = hash(b.id * 7 + b.n) * 6.283, r = Math.sqrt(hash(b.id * 13 + b.n)) * b.r; b.sx = b.x; b.sy = b.y; b.sz = b.z; b.tx = b.hx + Math.cos(a) * r; b.tz = b.hz + Math.sin(a) * r; b.ty = H(b.tx, b.tz); b.l = Math.max(.05, Math.hypot(b.tx - b.x, b.tz - b.z)); b.f = 0; b.wait = 1.5 + hash(b.n + b.id) * 6; }
    const sp = b.speed * (scare ? 2.6 : 1); b.f = Math.min(1, b.f + sp * dt / b.l); b.v = sp; b.x = b.sx + (b.tx - b.sx) * b.f; b.y = b.sy + (b.ty - b.sy) * b.f; b.z = b.sz + (b.tz - b.sz) * b.f; b.face += turn(Math.atan2(b.tx - b.sx, b.tz - b.sz) - b.face) * Math.min(1, dt * 6); b.ph += dt * sp * 12;
  };
  const DARK = K.lin(P.leatherDark), FAWN = K.lin(mix(P.leather, P.straw, .25));
  const legs = (len, w, y, xw, zl, swing, ph, col) => { for (let i = 0; i < 4; i++) { const sx = i & 1 ? 1 : -1, sz = i & 2 ? 1 : -1; tint(I.paw, put(I.paw, B.multiplyMatrices(R, set(A, sx * xw, y, sz * zl, Math.sin(ph + (sx * sz > 0 ? 0 : PI)) * swing, 0, 0, w, len, w))), col); } };

  let last = 0, phase = '', bellAt = -99, bless = 0, threatNow = 0;
  const NONE = {};
  const update = (time, o = NONE) => {
    if (!L || used !== G.WORLD_SPOTS) layout();
    const dt = clamp(time - last, 0, .1), t = calm ? 0 : time, now = o.phase || 'prep', flee = now === 'fight' || now === 'lost', threat = clamp(+o.threat || 0, 0, 1); last = time;
    if (now === 'fight' && phase !== 'fight') bellAt = time; phase = now; TIME.value = t % 6283.185;
    const ease = calm ? 1 : Math.min(1, dt * 1.2); bless += ((now === 'bless' ? 1 : 0) - bless) * ease; threatNow += (threat - threatNow) * ease;
    for (let i = 0; i < pools.length; i++) pools[i].count = 0;

    for (let i = 0; i < L.folk.length; i++) stepFolk(L.folk[i], dt, t, flee);
    for (let i = 0; i < L.guards.length; i++) stepGuard(L.guards[i], dt, t, flee);

    { // Karren: folgt seinem Mann, bleibt bei Gefahr stehen
      const c = L.cart, m = L.folk[6]; if (m.seg === 0) { const was = c.s; c.s += (m.s - m.dir * .52 - c.s) * Math.min(1, dt * 3); c.roll += Math.abs(c.s - was) / .12; c.dir += (m.dir - c.dir) * Math.min(1, dt * 2.5); }
      const a = laneAt(P0, c.s, 0), ry = a + PI * (1 - c.dir) / 2; set(R, P0.x, P0.y, P0.z, 0, ry, 0, .8); put(I.cart, R); for (const s of [-1, 1]) put(I.wheel, B.multiplyMatrices(R, set(A, s * .27, .21, -.05, c.roll, 0, 0, 1)));
    }
    { // Hund läuft dem ersten Bewohner nach
      const d = L.dog, m = L.folk[0], hide = m.seg >= 3; d.show += ((hide ? 0 : 1) - d.show) * (calm ? 1 : Math.min(1, dt * 5)); const gap = m.s - d.s, go = Math.abs(gap) > .75 ? clamp(gap * 1.4, -2.2, 2.2) : 0, ox = d.x, oz = d.z;
      d.s += go * dt; laneAt(d, d.s, .34); d.v += (Math.abs(go) - d.v) * Math.min(1, dt * 6); d.ph += dt * (4 + d.v * 9); const mx = d.x - ox, mz = d.z - oz; if (Math.hypot(mx, mz) > .002) d.face += turn(Math.atan2(mx, mz) - d.face) * Math.min(1, dt * 8);
      if (d.show > .03) { const w = clamp(d.v * 1.5, 0, 1); set(R, d.x, d.y + Math.abs(Math.sin(d.ph)) * .025 * w, d.z, 0, d.face, 0, .62 * d.show); put(I.dog, R); legs(.28, .3, .28, .055, .15, .7 * w, d.ph, DARK); }
    }
    for (let i = 0; i < L.hens.length; i++) { const b = L.hens[i]; wander(b, dt, flee); const pk = b.v < .1 ? Math.max(0, Math.sin(t * 5 + i * 2)) * (Math.sin(t * .8 + i * 1.7) > 0 ? .55 : 0) : 0; set(R, b.x, b.y + (b.v > .1 ? Math.abs(Math.sin(b.ph * 1.6)) * .02 : 0), b.z, pk, b.face, 0, .72); tint(I.hen, put(I.hen, R), b.col); }
    for (let i = 0; i < L.sheep.length; i++) {
      const b = L.sheep[i]; wander(b, dt, flee); const g = b.v < .08 && !flee && Math.sin(t * .23 + i * 2.1) > -.5 ? 1 : 0; b.graze += (g - b.graze) * (calm ? 1 : Math.min(1, dt * 2)); set(R, b.x, b.y, b.z, 0, b.face, 0, .72); tint(I.sheep, put(I.sheep, R), b.col);
      put(I.sheepHead, B.multiplyMatrices(R, set(A, 0, .43 - b.graze * .27, .24 + b.graze * .05, b.graze * (.7 + Math.sin(t * 4 + i) * .06), Math.sin(t * .4 + i) * .3 * (1 - b.graze), 0, 1))); legs(.24, .26, .24, .08, .14, b.v > .05 ? .45 : 0, b.ph, DARK);
    }
    for (let i = 0; i < L.deer.length; i++) { // Rehe: bei Gefahr in Sprüngen nach vorn aus dem Bild, danach langsam zurück
      const b = L.deer[i]; b.away = calm ? +flee : clamp(b.away + (flee ? dt / 5 : -dt / 14), 0, 1); if (!b.away) wander(b, dt, false); else if (b.gy === undefined || b.f < 1) { b.f = 1; b.gx = b.x - 3; b.gz = b.z + 13; b.gy = H(b.gx, b.gz); }
      if (b.away >= 1) continue; const k = b.away * b.away * .4 + b.away * .6, m = b.away > 0, bound = flee && m && !calm; b.ph += m ? dt * (flee ? 9 : 6) : 0; let x = b.x, y = b.y, z = b.z; if (m) { x += (b.gx - x) * k; z += (b.gz - z) * k; y = H(x, z); b.face += turn(Math.atan2(b.gx - b.x, b.gz - b.z) + (flee ? 0 : PI) - b.face) * Math.min(1, dt * 6); }
      set(R, x, y + (bound ? Math.abs(Math.sin(b.ph * .5)) * .42 : 0), z, bound ? Math.cos(b.ph * .5) * -.16 : 0, b.face, 0, .62); put(I.deer, R); legs(.62, .3, .62, .08, .24, m || b.v > .05 ? (bound ? .9 : .45) : 0, b.ph, FAWN);
    }
    for (let i = 0; i < L.ravens.length; i++) { // Raben fliegen vor der Welle auf
      const r = L.ravens[i]; r.away = calm ? +flee : clamp(r.away + (flee ? dt / 4 : -dt / 7), 0, 1); if (r.away >= 1) continue; const k = r.away, fly = smooth(0, .06, k), flap = fly * Math.sin(t * 15 + i) * .7, hop = fly ? 0 : Math.max(0, Math.sin(t * .9 + i * 2) - .97) * 1.5, dir = flee ? 1 : -1;
      set(R, r.x + k * k * 9 * (i ? 1 : -1), r.y + k * 6 + hop, r.z - k * 7, 0, fly ? Math.atan2((i ? 1 : -1) * dir, -dir) : r.a + Math.sin(t * .5 + i) * .3, 0, .85); put(I.raven, R);
      for (const s of [-1, 1]) put(I.wing, B.multiplyMatrices(R, set(A, s * .04, .14, .02, fly ? 0 : -.35, fly ? 0 : s * 1.25, s * (fly ? flap : -.5), s * (fly ? 1 : .75), 1, 1)));
    }

    { // Banner, Glocke, Feuer, Küchenrauch
      const offen = !!(G.SCHADEN && G.SCHADEN.offen); torMast.visible = !offen;
      for (let i = 0; i < L.poles.length; i++) { const p = L.poles[i]; put(I.banner, set(R, p.x, p.y + 1.24, p.z, 0, -.25, 0, offen && amTor(p) ? 0 : 1)); }
      const b = L.bell, q = time - bellAt, sw = calm || q > 12 ? 0 : Math.sin(q * 5.2) * .85 * Math.min(1, q * 2) * Math.exp(-q * .28); put(I.bell, set(R, b.x, b.y, b.z, 0, 0, sw, 1));
      const c = L.camp, f = Math.sin(t * 11) * .5 + Math.sin(t * 17.3) * .5; put(fire, set(R, c.x, c.y + .2, c.z, f * .1, 0, .06, .2, .36 + f * .05, .2)); put(fire, set(R, c.x + .06, c.y + .15, c.z + .05, 0, 1, -.15 - f * .08, .14, .25, .14)); put(fire, set(R, c.x - .01, c.y + .14, c.z + .07, 0, 2, f * .08, .12, .2 + f * .03, .12));
      const k = L.kitchen; for (let i = 0; i < 9; i++) { const u = (t * .08 + i / 9) % 1, s = (.13 + u * .6) * Math.min(1, (1 - u) * 3.5, u * 9); put(smoke, set(R, k.x + u * u * 1.7 + Math.sin(u * 7 + i) * .1, k.y + u * 3, k.z - u * .4, i, u * 2 + i, 0, s, s * .85, s)); }
    }
    for (let i = 0; i < 36; i++) { // Blätter treiben mit dem Wind vom Wald zur Burg
      const u = (t * (.028 + hash(i) * .02) + hash(i + 70)) % 1, x = -1.5 + u * (L.W * .8), z = hash(i + 90) * (L.D + 3) - 1.5 + Math.sin(u * 9 + i) * .7, y = 2.9 - u * 2.1 + Math.sin(u * 23 + i) * .28, s = Math.min(1, u * 12, (1 - u) * 12) * .85;
      const j = put(I.leaf, set(R, x, y, z, t * (1 + hash(i) * 1.5) + i, i + t * .7, t * .9 + i * 2, s)); if (!leafed) tint(I.leaf, j, Q.copy(K.lin([P.rust, P.straw, P.leather, P.bronze][i & 3])));
    } leafed = true;

    // Ahnen: sonst zwei, kaum zu sehen; wenn die Geister kommen, die ganze Schar
    for (let i = 0; i < GHOSTS; i++) { const g = L.anc[i], base = i === 1 || i === 6 ? .3 * (.65 + .35 * Math.sin(t * .4 + i)) : 0, on = Math.max(base, smooth(i * .06, i * .06 + .4, bless) * .85); gFade.array[i] = on; put(ghosts, set(R, g.x + Math.sin(t * .3 + i * 2) * .08, g.y + .12 + Math.sin(t * .8 + i * 1.3) * .06 + bless * .15, g.z + Math.cos(t * .25 + i) * .08, 0, g.a + Math.sin(t * .2 + i) * .15, 0, on < .01 ? 0 : .78)); }
    gFade.needsUpdate = true;
    runeMat.opacity = .38 + Math.sin(t * .7) * .1 + bless * .35 + threatNow * .15;

    // Lichtpunkte
    for (let i = 0; i < WISPS; i++) { const w = L.wisps[i], q = t * .22 + w.q, a = clamp(.35 + .45 * Math.sin(t * .5 + w.q * 3) + bless * .3, 0, .85); dot(i, w.x + Math.sin(q * 1.3) * .55, w.y + Math.sin(q * 2.9) * .16, w.z + Math.cos(q) * .5, .48 + .05 * Math.sin(t * 2.3 + i), a, 0); }
    const open = 2.5 + threatNow * (EYES - 2.5);
    for (let i = 0; i < EYES; i++) {
      const e = L.eyes[i], per = 7 + hash(i + 5) * 6, c = t / per + hash(i + 30), n = Math.floor(c), u = (c - n) * per, len = 2.6 + threatNow * 2;
      if (e.n !== n) { e.n = n; const h1 = hash(n * 3.1 + i), h2 = hash(n * 5.7 + i * 2); if (i % 4 === 1) { e.x = h1 * L.W * .6; e.z = -2.3 - h2 * .9; } else { e.x = -1 - h2 * 1.4; e.z = -1 + h1 * (L.D + 1); } e.y = H(e.x, e.z) + .35 + hash(n + i * 9) * .45; }
      const blink = Math.abs(u - len * .55) < .07 ? 0 : 1, a = calm ? (i < open ? .7 : 0) : clamp(open - i, 0, 1) * smooth(0, .35, u) * (1 - smooth(len - .3, len, u)) * blink * .95;
      dot(WISPS + i * 2, e.x - .07, e.y, e.z, .075, a, 1); dot(WISPS + i * 2 + 1, e.x + .07, e.y, e.z, .075, a, 1);
    }
    const c = L.camp, k0 = WISPS + EYES * 2; for (let i = 0; i < SPARKS; i++) { const u = (t * .45 + i / SPARKS) % 1; dot(k0 + i, c.x + Math.sin(u * 6 + i * 2) * .1 + u * .15, c.y + .25 + u * .9, c.z + Math.cos(i * 3) * .06, .045, calm ? 0 : (1 - u) * .9, 1); }
    dot(k0 + SPARKS, c.x, c.y + .2, c.z, 1.5, .34 + Math.sin(t * 9) * .03, 0);
    const ga = dots.geometry.attributes; ga.position.needsUpdate = ga.aInf.needsUpdate = true;
    for (let i = 0; i < pools.length; i++) pools[i].instanceMatrix.needsUpdate = true;
  };
  let leafed = false;
  const clear = () => { L = null; phase = ''; bellAt = -99; bless = threatNow = 0; };
  layout();
  return { group, update, clear, camp: () => L && L.camp };
};
}
