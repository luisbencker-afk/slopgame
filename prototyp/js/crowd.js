// Trupps: zeichnet eine Einheit der Logik als Gruppe von Männern. Vertrag siehe SCHNITTSTELLE.md, "Trupps statt Einzelfiguren".
// CR = G.createCrowd({ scene })
//   begin(dt) · squad(entity, {x,y,z,face,walk,t,attack,lvl,ghost,dead,tint}) · end() · clear() · isSquad(entity) · height(entity)
//   zusätzlich: warm(keys?) Vorlagen über mehrere Bilder verteilt vorab bauen (ohne Angabe alles Übliche) · clearFallen() Gefallene versinken lassen (Wellenende) · shadows = true|false (false: nur Bodenflecken) · stats
// Verfahren: Je Vorlage EIN InstancedMesh über alle Gelenke. Die Haltungen (Stehen, Gehen, Angriff, Liegen) sind je Vorlage einmal
// in eine kleine Textur gerechnet, der Vertexshader blendet zwischen zwei Phasen. Pro Mann bleibt auf der CPU nur Ort, Drehung und Phase.
// Köpfe: aKopf mischt je Mann drei Schädelformen und färbt Haut und Haar, ohne eigenes Netz und ohne eigenen Zeichenaufruf.
G.M = G.M || {};
{
const K = G.F, Z = K.gear, P = K.PAL, PI = Math.PI, TAU = PI * 2;
// Größe der Männer: man = einfacher Mann, Hauptmann und Fahnenträger stehen im festen Verhältnis dazu. 1 wäre die alte Größe.
// Truppweite, Balkenhöhe und Abstände hängen daran; zur Laufzeit änderbar.
G.CFG_VIEW = Object.assign({ man: .55, captain: .68 / .55, flag: 1.05 }, G.CFG_VIEW);
const CV = G.CFG_VIEW, MAN = .76, CAPTAIN = .95; // Grundmaße; Einzelfiguren stehen in view.js bei 1.38
const MAXFALLEN = 500, SPAN = 1.6;    // Breite eines Trupps in Feldern; der Zwischenraum zum Nachbarn ist größer als der Abstand der Glieder
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a, b) => a + Math.random() * (b - a);
const turn = d => { d %= TAU; return d > PI ? d - TAU : d < -PI ? d + TAU : d; };

// ---------- Truppstärke ----------
const FOE = { pluen: 10, schild: 22, wieder: 23, schuetz: 20, wolf: 20 }, HIER = k => (G.ENEMIES[k].ort || G.ORT || 'wald') === (G.ORT || 'wald'), /* HIER: kommt an diesem Schauplatz vor */ ALLY = { skel: 7, shadow: 6, pavese: 5 };
for (const k in G.ENEMIES) if (G.ENEMIES[k].trupp) FOE[k] = G.ENEMIES[k].trupp; // neue Heere, heere-neu.js
const typeOf = e => e.kind && !e.key ? 'ally' : G.ENEMIES[e.key] ? 'enemy' : 'unit';
const kindOf = k => (G.def(k) || {}).kind;
G.squadSize = e => { const t = typeOf(e); if (t !== 'unit') return (t === 'ally' ? ALLY[e.kind] : FOE[e.key]) || 1; const l = clamp(e.lvl || 1, 1, 3) - 1, p = G.parts(e.key); return Math.max(p.length > 1 ? 6 : 1, Math.round(p.reduce((a, c) => a + (MEN[c] || MEN.wache)[l], 0) / p.length * (e.riese ? .6 : 1))); }; // Riesen (Kuniberts Schwur): weniger, dafür größere Männer
const MEN = { wache: [13, 14, 16], speer: [13, 14, 16], bogen: [13, 14, 15], assa: [10, 12, 14], toten: [10, 12, 14], alch: [8, 10, 12], imker: [8, 10, 12], glocke: [5, 6, 7], falle: [9, 11, 13], floete: [8, 10, 12], licht: [7, 8, 9] }; // je Stufe; Fusionen nehmen die Mitte

const UP = new THREE.Vector3(0, 1, 0), A = K.add;
const rod = (g, c, a, b, w) => { const p = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(p), m = A(g, 'box', c, [0, 0, 0], [w, d.length(), w]); m.position.copy(p.addScaledVector(d, .5)); m.quaternion.setFromUnitVectors(UP, d.normalize()); };

// ---------- Vorlage: ein Netz, Gelenknummer je Ecke, Haltungstextur ----------
const IDLE = 0, NI = 4, WALK = 4, NW = 8, HIT = 12, NH = 8, LIE = 20, ROWS = 21, GAIT = { wolf: TAU / 11 };
// aKopf je Mann: Anteil hager, Anteil rund, Haut (−1 hell .. 1 dunkel, 0 wie gebaut), Haarton 0..1 + Bartlänge 0..3 (−1 wie gebaut). aBone.y: 1 Glut, −1 Bart, −2 Haar
const VERT = `attribute vec3 aHager; attribute vec3 aRund; attribute vec4 aKopf; uniform vec3 uHaar; attribute vec3 aSurf; attribute vec2 aBone; attribute vec4 aPose; attribute vec2 aMix; uniform sampler2D boneTex; uniform vec2 boneSize; varying vec2 vMan; varying float vRim; varying vec3 vSurf; varying vec3 vObj; varying float vUp;
  vec3 kopfForm() { vec3 p = position; if (aBone.y > -.5 || aBone.y < -2.5) return p; p += aHager * aKopf.x + aRund * aKopf.y; if (aBone.y > -1.5 && aKopf.w >= 0.) p = vec3(0., .055, .012) + (p - vec3(0., .055, .012)) * (aKopf.w < 1. ? .3 : .7 + .1 * floor(aKopf.w)); return p; }
  vec3 kopfTon(vec3 c) { if (aSurf.x > 2.5 && aKopf.z != 0.) c *= aKopf.z < 0. ? mix(vec3(1.), vec3(1.24, 1.2, 1.2), -aKopf.z) : mix(vec3(1.), vec3(.24, .18, .15), aKopf.z);
    if (aBone.y < -.5 && aBone.y > -2.2 && aKopf.w >= 0.) { float t = fract(aKopf.w) * 5.; vec3 h = t < 1. ? mix(vec3(.018, .013, .011), vec3(.055, .03, .017), t) : t < 2. ? mix(vec3(.055, .03, .017), vec3(.17, .07, .03), t - 1.) : t < 3. ? mix(vec3(.24, .085, .03), vec3(.36, .25, .13), t - 2.) : mix(vec3(.17, .16, .15), vec3(.48, .46, .42), (t - 3.) * .5); vec3 lw = vec3(.3, .55, .15); c = h * dot(c, lw) / dot(uHaar, lw); } return c; }
  mat4 boneRow(float row) { float y = (row + .5) / boneSize.y, x = aBone.x * 3.; vec4 a = texture2D(boneTex, vec2((x + .5) / boneSize.x, y)), b = texture2D(boneTex, vec2((x + 1.5) / boneSize.x, y)), c = texture2D(boneTex, vec2((x + 2.5) / boneSize.x, y));
    return mat4(a.x, b.x, c.x, 0., a.y, b.y, c.y, 0., a.z, b.z, c.z, 0., a.w, b.w, c.w, 1.); }
  mat4 boneNow() { mat4 m = boneRow(aPose.x) * (1. - aPose.z) + boneRow(aPose.y) * aPose.z; return aMix.x > 0. ? m * (1. - aMix.x) + boneRow(aPose.w) * aMix.x : m; }
`;
const patch = (mat, U, depth) => {
  mat.onBeforeCompile = s => {
    s.uniforms.boneTex = U.boneTex; s.uniforms.boneSize = U.boneSize; s.uniforms.uFoe = { value: U.foe }; s.uniforms.uNacht = G.NACHT || (G.NACHT = { value: 0 }); s.uniforms.uHaar = { value: U.haar };
    s.vertexShader = VERT + s.vertexShader.replace('void main() {', 'void main() { mat4 bone = boneNow(); vec3 ort = kopfForm(); vMan = vec2(max(aBone.y, 0.), aMix.y); vSurf = aSurf; vObj = position + aBone.x;');
    if (!depth) s.vertexShader = s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n vColor = kopfTon(vColor);').replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(mat3(bone) * normal);').replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n vec3 rn = normalize(transformedNormal); vRim = smoothstep(.3, .95, 1. - abs(rn.z)) * (.4 + .6 * max(rn.y, 0.));'); // helle Kante, hebt die Männer vom dunklen Grund ab
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = (bone * vec4(ort, 1.)).xyz; vUp = transformed.y;');
    s.fragmentShader = 'varying vec2 vMan; varying float vRim; varying vec3 vSurf; varying vec3 vObj; varying float vUp; uniform float uFoe; uniform float uNacht;\n' + s.fragmentShader.replace('#include <fog_fragment>', 'vec3 klar = gl_FragColor.rgb;\n#include <fog_fragment>\n gl_FragColor.rgb = mix(klar, gl_FragColor.rgb, .4);'); // im Dunst bleiben die Männer deutlicher als die Landschaft
    // Geisterfigur beim Ziehen: Raster statt Durchsichtigkeit, braucht keine Sortierung. Glut und Augen bleiben unbeleuchtet.
    if (!depth) s.fragmentShader = s.fragmentShader.replace('void main() {', 'void main() { if (vMan.y > .5 && vMan.y < 1.5 && mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.) < 1.) discard;').replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', 'gl_FragColor = vec4(mix(outgoingLight + diffuseColor.rgb * (uFoe > .5 ? .10 : uFoe > .2 ? .10 : .12) + (diffuseColor.rgb * .8 + ' + (mat.map ? '(uFoe > .5 ? vec3(.17, .09, .06) : vec3(.20, .19, .17))' : '(uFoe > .5 ? vec3(.34, .055, .03) : vec3(.30, .28, .23))') + ') * vRim * offen, diffuseColor.rgb * 2.2, vMan.x), diffuseColor.a); gl_FragColor.rgb += uNacht * (1. - vMan.x) * ((diffuseColor.rgb + .012) * (.45 + .55 * smoothstep(0., .7, vUp)) * (uFoe > .5 ? vec3(.62, .40, .36) : vec3(1.05, .84, .60)) + (uFoe > .5 ? vec3(.34, .13, .10) : vec3(.20, .30, .52)) * vRim * offen); if (vMan.y > 4.5) gl_FragColor.rgb += (vMan.y > 5.5 ? vec3(1.1, .52, .1) : vec3(.34, .52, .95)) * vRim * (vMan.y > 5.5 ? .5 : .4); else if (vMan.y > 1.5) { float art = vMan.y, hell = 3.4 * dot(outgoingLight + diffuseColor.rgb * .35, vec3(.33)); gl_FragColor.rgb = art < 2.5 ? vec3(.14, .6, .48) * (.07 + hell) + vec3(.3, .95, .78) * vRim * .75 : art < 3.5 ? vec3(.36, .7, 1.) * (.14 + hell) + vec3(.6, .9, 1.2) * vRim * .7 : vec3(.3, .1, .56) * (.12 + hell) + vec3(.7, .28, 1.15) * vRim * .95; }'), s.fragmentShader = mat.map ? BILD(s.fragmentShader) : K.frag(s.fragmentShader).replace('#include <roughnessmap_fragment>', 'diffuseColor.rgb *= mix(vec3(.62, .57, .5), vec3(1.), smoothstep(.0, .42, vUp)); diffuseColor.rgb = max(vec3(0.), mix(vec3(dot(diffuseColor.rgb, vec3(.3, .6, .1))), diffuseColor.rgb, 1.35)) * (uFoe > .5 ? vec3(.92, .70, .62) : vec3(uFoe > .2 ? .8 : .72));\n#include <roughnessmap_fragment>');
    else s.fragmentShader = s.fragmentShader.replace('void main() {', 'void main() { if (vMan.y > .5 && vMan.y < 4.5) discard;');
  };
  mat.customProgramCacheKey = () => depth ? 'trupp-tiefe' : mat.map ? 'trupp-bild' : 'trupp'; return mat;
};
const sc = { walk: 0, t: 0, attack: 0, style: 'swing' };
// Fertige Modelle mit eigenem Bild: Schwärze, Kerben und Kanten stecken schon darin, hier kommen nur Metall und Bodenschatten dazu
// Blankes Metall dunkler und kontrastreicher, sonst überstrahlt es in der Sonne
const BILD = f => f.replace('#include <color_fragment>', '#include <color_fragment>\n float offen = 1.; float blank = step(.5, vSurf.x); diffuseColor.rgb = mix(diffuseColor.rgb * 1.12, pow(diffuseColor.rgb, vec3(1.35)) * .62, blank) * mix(.55, 1., smoothstep(.0, .5, vUp));').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = vSurf.x > .5 ? .40 : .8;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = vSurf.x > .5 ? .7 : 0.;');
function template(id, o, ziel) {
  if (o.userData.glb) o = o.userData.glb.fassung(ziel);
  const u = o.userData, bones = [], teile = [], kopf = u.rig && u.rig.head, az = kopf && kopf.userData.antlitz, mischt = !!az && az.mix.length > 0; let nv = 0, ni = 0;
  o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1);
  const roh = u.glb && { bones, pos: [], nor: [], col: [], bi: [], sf: [], ix: [] }; if (roh) { u.glb.netz(roh, ziel); nv = roh.pos.length / 3; ni = roh.ix.length; } // fertiges Modell: figures-glb.js
  else o.traverse(m => { if (!m.isMesh) return; let b = bones.indexOf(m.parent); if (b < 0) b = bones.push(m.parent) - 1; m.updateMatrix(); const g = m.geometry, n = g.attributes.position.count; teile.push([m, b, nv]); nv += n; ni += g.index ? g.index.count : n; });
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), sf = new Float32Array(nv * 3), bi = new Float32Array(nv * 2), ix = new Uint32Array(ni), mixe = mischt ? [new Float32Array(nv * 3), new Float32Array(nv * 3)] : null; let ii = 0; if (roh) { pos.set(roh.pos); nor.set(roh.nor); col.set(roh.col); sf.set(roh.sf); bi.set(roh.bi); ix.set(roh.ix); }
  for (const [m, b, at] of teile) {
    const g = m.geometry.clone().applyMatrix4(m.matrix), n = g.attributes.position.count, c = m.material.vertexColors && g.attributes.color, S = g.attributes.aSurf, glow = m.material.userData.glow ? 1 : 0, mc = m.material.color, gf = glow ? 1 / 2.2 : 1, art = m.parent === kopf && az && !glow ? az.art : null;
    pos.set(g.attributes.position.array, at * 3); nor.set(g.attributes.normal.array, at * 3); if (S) sf.set(S.array, at * 3);
    for (let i = 0; i < n; i++) {
      const t = (at + i) * 3, q = i * 3; if (c) { col[t] = c.array[q] * gf; col[t + 1] = c.array[q + 1] * gf; col[t + 2] = c.array[q + 2] * gf; } else { col[t] = mc.r * gf; col[t + 1] = mc.g * gf; col[t + 2] = mc.b * gf; }
      const teil = art && i < art.length ? art[i] || -3 : 0; bi[(at + i) * 2] = b; bi[(at + i) * 2 + 1] = glow || (teil === -3 ? mischt ? -2.4 : 0 : teil);
      if (teil && mischt) for (const k of [0, 1]) if (az.mix[k]) for (let e = 0; e < 3; e++) mixe[k][t + e] = az.mix[k][q + e];
    }
    if (g.index) { const I = g.index.array; for (let i = 0; i < I.length; i++) ix[ii++] = at + I[i]; } else for (let i = 0; i < n; i++) ix[ii++] = at + i;
  }
  const W = bones.length * 3, data = new Float32Array(W * ROWS * 4), r = u.rig || {}, key = id.split(':')[1], gait = GAIT[key] || TAU / 9;
  const bake = (row, walk, t, attack, extra) => {
    sc.walk = walk; sc.t = t; sc.attack = attack; sc.style = u.style || 'swing'; if (u.animate) u.animate(o, sc); else K.pose(o, sc); if (r.orbit) r.orbit.rotation.y = walk ? Math.sin(t / gait * TAU) * .5 : t * .6; if (extra) extra(); o.updateMatrixWorld(true);
    bones.forEach((b, i) => { const e = b.matrixWorld.elements; for (let k = 0; k < 3; k++) { const q = (row * W + i * 3 + k) * 4; data[q] = e[k]; data[q + 1] = e[4 + k]; data[q + 2] = e[8 + k]; data[q + 3] = e[12 + k]; } });
  };
  for (let i = 0; i < NI; i++) bake(IDLE + i, 0, i * .45, 0); for (let i = 0; i < NW; i++) bake(WALK + i, 1, i / NW * gait, 0); for (let i = 0; i < NH; i++) bake(HIT + i, 0, 0, 1 - i / (NH - 1));
  bake(LIE, 0, 0, 0, () => { if (!u.glb) K.limp(o); }); // schlaff
  const tex = new THREE.DataTexture(data, W, ROWS, THREE.RGBAFormat, THREE.FloatType); tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
  const U = { foe: /^(foe|mob):/.test(id) ? 1 : /^unit:/.test(id) ? .3 : 0, // 1 Gegner, .3 eigener Hauptmann, 0 eigene Mannschaft
    haar: (h => new THREE.Vector3(h.r, h.g, h.b))(az ? az.haar : { r: 1, g: 1, b: 1 }), boneTex: { value: tex }, boneSize: { value: new THREE.Vector2(W, ROWS) } }, F = (a, n) => new THREE.BufferAttribute(a, n);
  return { id, pos: F(pos, 3), nor: F(nor, 3), col: F(col, 3), bone: F(bi, 2), surf: F(sf, 3), uv: roh && roh.uv ? F(new Float32Array(roh.uv), 2) : null, mix: mixe && mixe.map(l => F(l, 3)), boneTex: tex, idx: new THREE.BufferAttribute(ix, 1), mat: patch(new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: .86, metalness: 0 }, roh && roh.uv ? { map: roh.map, normalMap: roh.normalMap || null, normalScale: roh.normalScale || new THREE.Vector2(1, 1) } : null)), U, false), depth: patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), U, true), beast: !r.legL, tris: ix.length / 3 };
}
const temps = {}; // Vorlagen gelten für alle Spiele; gebaut wird erst bei Bedarf
// Jede Vorlage gibt es fein (Bild) und sparsam (Schatten, schwache Rechner)
const pair = (id, name, build, fine) => { if (temps[id]) return temps[id]; const hi = template(name, fine(build), /^(unit|foe):/.test(id) ? 6000 : 3000); hi.lo = template(name, K.low(build), 800); /* Zahl: höchstens so viele Dreiecke bei fertigen Modellen */ hi.lo.lo = hi.lo; return temps[id] = hi; };
const GUTE = .7, mid = f => K.mid(f, .34); // Güte der Hauptleute und der Mannschaft
const pick = {
  captain: (key, lvl) => { const id = 'unit:' + key + ':' + lvl, Q = G.GLB && G.GLB.geladen; if (lvl > 1 && !temps[id] && Q && Q['unit:' + key] && !Q[id] && !Q['unit:' + key + ':1']) return temps[id] = pick.captain(key, 1); return pick.eigen(key, lvl); }, // fertiges Modell ohne eigene Stufen: eine Vorlage genügt
  eigen: (key, lvl) => pair('unit:' + key + ':' + lvl, 'unit:' + key, () => G.M.unit(key, lvl), f => K.mid(f, GUTE)),
  man: (cls, rare) => pair('man:' + cls + (rare ? ':r' : ''), 'man:' + cls, () => G.M.mann(cls), mid),
  ally: kind => pair('ally:' + kind, 'ally:' + kind, () => G.M.ally(kind), mid),
  mob: (key, v) => { v = key === 'pluen' ? v % 2 : 0; return pair('mob:' + key + ':' + v, 'mob:' + key, () => G.M.enemy(key, v), mid); },
  foe: (key, v) => { v = key === 'pluen' ? v % 2 : 0; return pair('foe:' + key + ':' + v, 'foe:' + key, () => G.M.enemy(key, v), f => K.mid(f, .8)); },
};

// ---------- Formationen: Plätze [nach vorn, zur Seite], Platz 0 gehört dem Hauptmann ----------
const forms = {};
// Jede Klasse steht anders und füllt ihre 2 × 2 Felder (Mitte 0, Kante 1) bis RAND aus. m = Männer ohne Hauptmann; Platz 1 trägt die Fahne, die letzten Plätze fallen zuerst weg
const RAND = .8, reihe = (k, f, breit = RAND, off = 0, bogen = 0) => Array.from({ length: k }, (_, i) => { const q = k > 1 ? (i / (k - 1) * 2 - 1) * breit : 0; return [f - bogen * q * q, q + off]; }).sort((a, b) => Math.abs(a[1]) - Math.abs(b[1])), kreis = (k, r, w0 = 0) => Array.from({ length: k }, (_, i) => { const w = w0 + i / k * TAU; return [Math.cos(w) * r, Math.sin(w) * r]; });
const PLATZ = {
  wache: m => { const a = Math.min(7, Math.ceil(m * .55)); return [[.8, 0], ...reihe(a, .38), ...reihe(m - a, -.32, m - a > 6 ? .82 : .66)]; },                                                    // Schildwall: vorn Schulter an Schulter, dahinter die zweite Reihe
  speer: m => { const a = Math.ceil(m / 3), b = Math.ceil((m - a) / 2); return [[.82, 0], ...reihe(a, .36, .72), ...reihe(b, -.2, .72), ...reihe(m - a - b, -.76, .72)]; },         // tiefes Karree mit Gassen
  bogen: m => { const a = Math.ceil(m / 2); return [[.1, 0], ...reihe(a, .74, .84, 0, .6), ...reihe(m - a, -.22, .7, 0, .7)]; },                                                   // zwei weite Bögen, der Hauptmann dazwischen
  assa: m => { const l = [[.84, 0]]; for (let i = 0; i < m; i++) { const r = (i >> 1) + 1, t = r / Math.ceil(m / 2), s = i % 2 ? 1 : -1; l.push([.84 - 1.6 * t + (s > 0 ? .1 : 0), s * (.1 + .72 * t)]); } return l; }, // Keil, die Spitze zum Feind
  toten: m => { const l = []; for (let i = 0; i <= m; i++) { const w = i * 2.39996 + 2.2, r = .84 * Math.sqrt((i + .5) / (m + .5)); l.push([Math.cos(w) * r, Math.sin(w) * r]); } let b = 0; l.forEach((p, i) => { if (p[0] - Math.abs(p[1]) * .5 > l[b][0] - Math.abs(l[b][1]) * .5) b = i; }); l.unshift(l.splice(b, 1)[0]); return l; },              // loser Haufen
  alch: m => { const a = m >> 1; return [[.66, 0], ...kreis(a, .3, .6).map(p => [p[0] - .2, p[1] - .52]), ...kreis(m - a, .3, 0).map(p => [p[0] - .2, p[1] + .52])]; },              // zwei Kesselgruppen
  imker: m => { const a = Math.max(1, m - 6); return [[.06, 0], ...kreis(m - a, .78), ...kreis(a, a > 1 ? .42 : 0, .5).map(p => a > 1 ? p : [-.4, 0])]; },                             // Wabe: Sechseck um den Hauptmann
  falle: m => { const l = [[.8, 0]], e = [[.62, -.76], [.62, .76], [-.74, -.76], [-.74, .76], [-.74, 0], [-.06, -.8], [-.06, .8], [-.4, -.4], [-.4, .4], [.3, -.4], [.3, .4], [-.06, 0], [.66, -.3], [.66, .3], [-.74, -.4]]; return [...l, ...e.slice(0, m)]; }, // offenes Viereck um die Fallen
  floete: m => { const l = [[.8, 0]], c = []; for (let k = 2, r = m; r > 0; k++) { c.push(Math.min(r, k)); r -= c[c.length - 1]; } c.forEach((k, i) => l.push(...reihe(k, .8 - (i + 1) * 1.58 / c.length, k > 1 ? .3 + .5 * (i + 1) / c.length : 0))); return l; },                 // der Spieler vorn, der Zug fächert hinter ihm auf
  licht: m => [[0, 0], ...kreis(m, .8, Math.PI / m)],                                                                                                                               // weiter Lichtkreis
};
function form(role, n) {
  const id = role + n; if (forms[id]) return forms[id]; if (PLATZ[role]) return forms[id] = PLATZ[role](n - 1).slice(0, n); const l = [];
  const row = (k, f, gap, off = 0) => { const s = []; for (let i = 0; i < k; i++) s.push([f, (i - (k - 1) / 2) * gap + off]); return s.sort((a, b) => Math.abs(a[1]) - Math.abs(b[1])); };
  // Platz 0 Hauptmann, Platz 1 Fahne; die hinteren Glieder stehen am Ende der Liste und dünnen zuerst aus
  const ranks = (sizes, f0, pitch, gap, shift = 0) => sizes.forEach((k, i) => l.push(...row(k, f0 - i * pitch, gap, shift * (i % 2 ? .25 : -.25) * gap)));
  const split = (m, per) => { const o = []; while (m > 0) { o.push(Math.min(per, m)); m -= per; } return o; };
  if (role === 'line' || role === 'order') { const weit = n > 10 && n < 18, per = n > 17 ? 6 : 4, c = split(n - 1, per); l.push([.74, 0]); ranks(c, .4, Math.min(.36, 1.08 / Math.max(1, c.length - 1)), weit ? .45 : SPAN / 5 * (per < 6 ? 1.1 : 1)); if (weit) for (const p of l.slice(1)) p[0] = .4 - (.4 - p[0]) * 1.2; }
  else if (role === 'loose') { const q = n > 13 ? 3 : 2, c = []; for (let i = 0, m = n - 1; i < q; i++) { const k = Math.ceil(m / (q - i)); c.push(k); m -= k; } l.push([.74, 0]); ranks(c, .34, .45, n < 18 ? .45 : Math.min(.36, SPAN / (c[0] - .5)), 1); }
  else if (role === 'karren') { l.push([.66, 0]); for (let i = 1; i < n; i++) { const w = i / n * TAU; l.push([Math.cos(w) * .76, Math.sin(w) * .76]); } } // um den Glockenkarren
  else if (role === 'bund') { l.push([.06, 0]); const m = n - 1, a = m > 8 ? Math.round(m * .36) : 0, b = m - a; for (let i = 0; i < b; i++) { const w = (i + .5) / b * TAU, r = (a ? .72 : .52) + (i % 3 - 1) * .05; l.push([Math.cos(w) * r, Math.sin(w) * r]); } for (let i = 0; i < a; i++) { const w = i / a * TAU + .3; l.push([Math.cos(w) * .38, Math.sin(w) * .38]); } } // lockere Gruppe um den Hauptmann
  else if (role === 'scatter') { l.push([.8, 0]); let m = n - 1, k = 2; while (m > 0) { const c = Math.min(m, k, 6); l.push(...row(c, 1.07 - k * .27, .32)); m -= c; k++; } }
  else if (role === 'wand') { for (let i = 0; i < n; i++) l.push([(i - (n - 1) / 2) * .38, 0]); }
  else { const w = n > 7 && n < 13 ? .88 : Math.min(.8, .2 * Math.sqrt(n) + .02); for (let i = 0; i < n; i++) { const a = i * 2.39996 + .5, r = w * Math.sqrt((i + .35) / n); l.push([Math.cos(a) * r, Math.sin(a) * r * 1.02]); } let b = 0; l.forEach((p, i) => { if (p[0] - Math.abs(p[1]) * .5 > l[b][0] - Math.abs(l[b][1]) * .5) b = i; }); const p = l[b]; l[b] = l[0]; l[0] = p; }
  return forms[id] = l;
}
G.aufstellung = (key, lvl) => { const n = G.squadSize({ key, lvl }); return form(roleOf(key, n), n); };
// Feldzeichen: Farben und Sinnbild aus G.WAPPEN (wappen.js), je Trupptyp ein fertiges Fahnenbild in einem gemeinsamen Atlas.
// Einfache Klasse: ein großes Sinnbild, unten ein Streifen Zweitfarbe. Fusion: obere Hälfte a, untere b. Die Bilder entstehen einmal für alle Spiele
const FW = .72, FH = .62, SPALTEN = 12, ZEILEN = 6, FB = 2048, FZ = FB / SPALTEN, FY = 1024 / ZEILEN, feldNr = {}; let fahnen = null, stift = null; // FW × FH: Tuch in Fahnenmaß; FZ × FY: ein Bild im Atlas
const hellig = h => { const c = new THREE.Color(h); return c.r * .3 + c.g * .59 + c.b * .11; };
function sinnbild(x, w, mx, my, g) { // Mitte und Größe in Fahnenmaß; Rand hell um dunkle, dunkel um helle Zeichen
  const p = new Path2D(w.pfad), l = w.linie && new Path2D(w.linie); x.save(); x.translate(mx, my); x.scale(g / 24, g / 24); x.translate(-12, -12); x.lineJoin = x.lineCap = 'round';
  x.strokeStyle = hellig(w.zeichen) < .52 ? '#fff0cf' : '#17110d'; x.lineWidth = 1.7; x.stroke(p); if (l) { x.lineWidth = 3; x.stroke(l); }
  x.fillStyle = x.strokeStyle = w.zeichen; x.fill(p, 'evenodd'); if (l) { x.lineWidth = 1.5; x.stroke(l); } x.restore();
}
function fahnenbild(key) {
  let i = feldNr[key]; if (i !== undefined) return i; i = Object.keys(feldNr).length; if (i >= SPALTEN * ZEILEN) return 0; feldNr[key] = i;
  const x = stift, [a, b] = G.parts(key).map(k => G.WAPPEN[k] || G.WAPPEN.wache), grund = (c, y, h) => { x.fillStyle = c; x.fillRect(0, y, FW, h); };
  x.save(); x.translate(i % SPALTEN * FZ, (i / SPALTEN | 0) * FY); x.beginPath(); x.rect(0, 0, FZ, FY); x.clip(); x.scale(FZ / FW, FY / FH); // das Tuch ist breiter als hoch, das Bild quadratisch
  if (b) { grund(a.farbe, 0, FH / 2); grund(b.farbe, FH / 2, FH / 2); grund('#17110d', FH / 2 - .007, .014); sinnbild(x, a, FW / 2, FH * .25, FH * .43); sinnbild(x, b, FW / 2, FH * .75, FH * .43); }
  else { grund(a.farbe, 0, FH); grund(a.zweit, FH * .74, FH * .26); sinnbild(x, a, FW / 2, FH * .5, FH * .86); }
  x.restore(); fahnen.needsUpdate = true; return i;
}
function fahnenAtlas() {
  if (fahnen) return fahnen; const c = document.createElement('canvas'); c.width = FB; c.height = 1024; stift = c.getContext('2d'); fahnen = new THREE.CanvasTexture(c); fahnen.encoding = THREE.sRGBEncoding; fahnen.anisotropy = 4; // der Shader rechnet nach linear um, wie K.lin
  for (const k of G.CLASS_KEYS) fahnenbild(k); for (const k in G.FUSIONS) fahnenbild(k); return fahnen;
}
// Tuch mit Bildkoordinaten: u vom Mast weg, v von oben nach unten
const fahnenTuch = () => { const uv = [], g = K.sheet(18, 14, (u, v) => { uv.push(.03 + u * .94, .03 + v * .94); const l = FW * (1 - .03 * Math.sin(v * 9) - .13 * v * Math.pow(Math.sin(v * PI * 2.5), 2)); return [.045 * Math.sin(u * 8 + v * 1.6) * u, 1.845 - FH * v - .05 * u * u, -.14 - u * l]; }, .008); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv.concat(uv)), 2)); return g; };
// aFeld: Nummer im Atlas. Von der Rückseite gesehen läuft u andersherum, damit das Sinnbild nie gespiegelt ist
const fahnenStoff = () => { const t = fahnenAtlas(), m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0x2a2a2a, roughness: .85, metalness: 0, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.vertexShader = 'attribute float aFeld;\n' + s.vertexShader.replace('#include <uv_vertex>', `mat4 tuchMat = modelViewMatrix * instanceMatrix; float seite = dot(tuchMat[0].xyz, (tuchMat * vec4(0., 1.5, -.55, 1.)).xyz); vUv = vec2((mod(aFeld, ${SPALTEN}.) + (seite < 0. ? uv.x : 1. - uv.x)) / ${SPALTEN}., 1. - (floor(aFeld / ${SPALTEN}. + .001) + uv.y) / ${ZEILEN}.);`); }; m.customProgramCacheKey = () => 'fahne'; return m; };
const JIT = { line: .022, order: .022, loose: .03, bund: .04, karren: .02, mob: .06, scatter: .035, wand: 0 };
const MASSE = { wache: 1, speer: 1, bogen: 1, assa: 1, toten: 1, karren: 1 }; // hier bleibt der Hauptmann so groß wie bisher
const ROLE = { ranged: 'loose', leap: 'scatter', support: 'bund', melee: 'line' };
// Fusionen stehen wie der Elternteil, dessen Kampfweise sie haben
const roleOf = (key, n) => { if (key === 'glocke') return 'karren'; const p = G.parts(key).filter(k => PLATZ[k]); return p.find(k => kindOf(k) === kindOf(key)) || p[0] || altRolle(key, n); };
const altRolle = (key, n) => n > 12 || kindOf(key) === 'leap' ? ROLE[kindOf(key)] || 'line' : 'bund';

// ---------- Marschweise der Gegner: Kolonne auf der Weglinie (e.linie, e.s aus sim.js) ----------
// lang: Länge der Kolonne in Feldern, zugleich der Abstand, bei dem zwei Haufen nahtlos aneinander schließen. Sie reicht von VOR vor dem Gegner bis lang − VOR dahinter
// je: Männer je Reihe, 0 = loser Strom ohne Reihen · breit: halbe Breite, höchstens .72, die Fahrbahn misst 1.5 bis 1.8 · js, jq: Streuung längs und quer · takt: Gleichschritt 0 bis 1
// nach: so weit fallen die letzten Nachzügler zurück · irr: Schlingern quer · stufe: der zweite Mann jeder Reihe geht um diesen Teil des Reihenabstands versetzt · schritt: Weg je Doppelschritt
const VOR = .6, MARSCH = {
  schild:   { lang: 2.8, je: 4, breit: .57, js: .02, jq: .02, takt: 1 },                          // Söldner und Schildträger: geschlossene Viererreihen
  steinw:   { lang: 2.8, je: 2, breit: .36, js: .02, jq: .02, takt: 1, schritt: .62 },            // Steinerne Garde: schwere Zweierreihen
  nachhall: { lang: 2.8, je: 2, breit: .34, js: .03, jq: .03, takt: 1 },                          // eure Gefallenen halten noch immer Reih und Glied
  frostg:   { lang: 2.8, je: 3, breit: .52, js: .05, jq: .05, takt: .5 },
  priester: { lang: 2.6, je: 2, breit: .3, js: .04, jq: .04, takt: .6 },                          // Prozession
  schuetz:  { lang: 2.9, je: 2, breit: .4, js: .05, jq: .13, takt: 0, irr: .05, stufe: .5 },      // lockere Zweierreihen, versetzt
  pluen:    { lang: 2.6, je: 0, breit: .62, js: .26, jq: .16, takt: 0, irr: .1 },
  brocken:  { lang: 2.5, je: 0, breit: .6, js: .26, jq: .16, takt: 0, irr: .06 },
  wieder:   { lang: 3, je: 0, breit: .64, js: .3, jq: .2, takt: 0, irr: .14, nach: .5, schritt: .44 },
  leiche:   { lang: 3, je: 0, breit: .64, js: .3, jq: .2, takt: 0, irr: .14, nach: .5, schritt: .44 },
  wolf:     { lang: 3, je: 0, breit: .6, js: .34, jq: .16, takt: 0, irr: .1, schritt: 1.05 },       // Rudel mit wechselnden Abständen
  luchs:    { lang: 3, je: 0, breit: .55, js: .34, jq: .16, takt: 0, irr: .12, schritt: 1.05 },
  unke:     { lang: 2.8, je: 0, breit: .6, js: .26, jq: .16, takt: 0, irr: .08, schritt: .8 },
};
const TIEF = 1.4; // so tief im Wald beginnt die Spitze eines neuen Haufens, damit niemand am Kartenrand aufploppt
G.MARSCH = MARSCH;
const zuege = {};
// Plan für n Mann: Platz längs (0 = beim Gegner) und quer je Nummer, folgt = wer aufrückt, wenn dieser Platz frei wird
function zugplan(key, n) {
  const id = key + n; if (zuege[id]) return zuege[id]; const m = MARSCH[key] || MARSCH.pluen, off = [], q = [], folgt = [];
  if (!m.je) for (let i = 0; i < n; i++) { off.push(VOR - (i + .5) / n * m.lang); q.push(0); }
  else { const r = [Math.min(n, m.je % 2 ? m.je : m.je - 1)]; for (let u = n - r[0]; u > 0; u -= m.je) r.push(Math.min(m.je, u)); // vorn ungerade, der Hauptmann geht in der Mitte
    r.forEach((k, i) => { for (const v of Array.from({ length: k }, (_, j) => m.je > 1 ? (j - (k - 1) / 2) * 2 * m.breit / (m.je - 1) : 0).sort((a, b) => Math.abs(a) - Math.abs(b))) { off.push(VOR - (i + .5 + (m.stufe && v > 0 ? m.stufe : 0)) * m.lang / r.length); q.push(v); } });
    for (let i = 0, a = 0; i < r.length; i++) { const b = a + r[i]; for (let k = a; k < b; k++) { let f = 999; for (let j = b; j < b + (r[i + 1] || 0); j++) if (f === 999 || Math.abs(q[j] - q[k]) < Math.abs(q[f] - q[k])) f = j; folgt.push(f); } a = b; } }
  return zuege[id] = { m, off, q, folgt };
}
// Punkt der Weglinie ohne neues Objekt je Aufruf: Ergebnis in WO. Mitte und Richtung sind über gut einen Schritt geglättet, sonst schwenken die Äußeren einer Reihe in engen Biegungen zu schnell herum. Vor dem Anfang geht es geradeaus weiter in den Wald
const WO = { x: 0, z: 0, dx: 0, dz: 1 };
function glatt(L) {
  const p = L.p, n = p.length, m = n - 1, F = new Float32Array(n * 4), P = (i, k) => i < 0 ? p[0][k] * 2 - p[Math.min(m, -i)][k] : i > m ? p[m][k] * 2 - p[Math.max(0, 2 * m - i)][k] : p[i][k];
  for (let i = 0; i < n; i++) { let x = 0, z = 0, c = 0, dx = 0, dz = 0; for (let j = -2; j <= 2; j++) { const w = 3 - Math.abs(j); x += P(i + j, 0) * w; z += P(i + j, 1) * w; c += w; } for (let j = 1; j <= 6; j++) { dx += P(i + j, 0) - P(i - j, 0); dz += P(i + j, 1) - P(i - j, 1); } const l = Math.hypot(dx, dz) || 1; F[i * 4] = x / c; F[i * 4 + 1] = z / c; F[i * 4 + 2] = dx / l; F[i * 4 + 3] = dz / l; }
  linien.set(L, F); return F;
}
const linien = new WeakMap();
function wo(L, s) {
  const F = linien.get(L) || glatt(L), n = L.p.length - 1, f = s / L.len * n, i = f < 0 ? 0 : f >= n ? n - 1 : f | 0, t = Math.min(f - i, 1), a = i * 4;
  WO.x = F[a] + (F[a + 4] - F[a]) * t; WO.z = F[a + 1] + (F[a + 5] - F[a + 1]) * t; WO.dx = F[a + 2] + (F[a + 6] - F[a + 2]) * t; WO.dz = F[a + 3] + (F[a + 7] - F[a + 3]) * t;
}
// Je Linie einmal: kante = Weglänge am Rand des Spielfelds, li und re = freie Breite links und rechts (Felsen, Mauern, Brücken), 1 = volle Fahrbahn
const engen = new WeakMap(), BAHN = .97, SAUM = .82; // SAUM: weiter außen geht keiner
function engeOf(L) {
  let g = engen.get(L); if (g) return g; const n = L.p.length, li = new Float32Array(n).fill(1), re = new Float32Array(n).fill(1); let k = 0; while (k < n - 1 && G.prog(L.p[k][0], L.p[k][1]) < .3) k++;
  for (let i = k; i < n; i++) { wo(L, i / (n - 1) * L.len); const { x, z, dx, dz } = WO; if (G.prog(x, z) > 22) break;
    for (const [v, l] of [[-1, li], [1, re]]) for (let w = .4; w < BAHN + .15; w += .1) if (G.blocked(Math.floor(x - dz * v * w), Math.floor(z + dx * v * w))) { l[i] = Math.max(.35, w - .2) / BAHN; break; }
    for (const b of G.BRIDGES || []) { const u = x - b.x, w = z - b.z; if (Math.abs(u * Math.cos(b.a) + w * Math.sin(b.a)) < b.len / 2 + .3 && Math.abs(u * Math.sin(b.a) - w * Math.cos(b.a)) < 1) li[i] = re[i] = Math.min(li[i], re[i], Math.max(.35, (b.wide || 1.6) / 2 - .16) / BAHN); } }
  for (const l of [li, re]) { const a = l.map((_, i) => { let m = 1; for (let j = Math.max(0, i - 5); j <= Math.min(n - 1, i + 5); j++) m = Math.min(m, l[j]); return m; }); for (let i = 0; i < n; i++) { let m = 0, c = 0; for (let j = Math.max(0, i - 4); j <= Math.min(n - 1, i + 4); j++) { m += a[j]; c++; } l[i] = m / c; } }
  g = { li, re, kante: k / (n - 1) * L.len, lag: 0 }; engen.set(L, g); return g;
}
// Die Regeln setzen einen Haufen erst am Kartenrand ins Spiel, seine Männer kommen aber aus der Tiefe des Waldes. Darum hängt das Bild dort um lag zurück und holt es bis AUFHOLEN
// Felder hinter dem Rand auf. Das hängt nur am Ort, nicht an der Zeit: Alle Haufen dehnen sich dort gleich, und der Zug reißt nicht ab. wahr ist die Umkehrung von sicht
const AUFHOLEN = 8, sicht = (g, s) => s - g.lag * clamp((g.kante + AUFHOLEN - s) / AUFHOLEN, 0, 1), wahr = (g, s) => s <= g.kante - g.lag ? s + g.lag : s < g.kante + AUFHOLEN ? g.kante + (s - g.kante + g.lag) * AUFHOLEN / (AUFHOLEN + g.lag) : s;

// Glockenkarren der Glöckner: zweirädrig, Fahrtrichtung +z; die Glocke hängt drehbar bei BELL_Y
const BELL_Y = .92; let cartGeo = null;
const bellCart = () => cartGeo || (cartGeo = (() => {
  const a = K.node(null, 'root'), b = K.node(null, 'root'), wd = P.woodDark, w = P.wood;
  A(a, 'box', w, [0, .3, 0], [.5, .06, .78]); for (const x of [-.24, .24]) { A(a, 'box', wd, [x, .36, 0], [.04, .08, .8]); A(a, 'box', wd, [x * .8, .3, .68], [.045, .045, .7], [-.12, 0, 0]); }
  for (const x of [-.32, .32]) { A(a, 'cyl', wd, [x, .26, -.04], [.52, .05, .52], [0, 0, PI / 2]); A(a, 'cyl', w, [x * 1.06, .26, -.04], [.4, .04, .4], [0, 0, PI / 2]); A(a, 'cyl', P.ironDark, [x * 1.12, .26, -.04], [.12, .06, .12], [0, 0, PI / 2]); }
  for (const x of [-.26, .26]) for (const z of [-1, 1]) rod(a, wd, [x, .32, z * .26], [x, .98, 0], .05);
  rod(a, wd, [-.34, .98, 0], [.34, .98, 0], .07);
  Z.bell(b, [0, .03, 0], .44);
  const g = o => { K.bake(o); return o.children.find(m => m.isMesh).geometry; }; return { karren: g(a), glocke: g(b) };
})());

const spot = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.35, 'rgba(0,0,0,.7)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); };

G.createCrowd = function ({ scene }) {
  const root = new THREE.Group(); root.name = 'crowd'; scene.add(root);
  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const batches = new Map(), squads = new Map(), fallen = [], d = new THREE.Object3D(); d.rotation.order = 'YXZ';
  let density = 1, dt = 0, frame = 0, shadows = true, fine = true, klar = true, men = 0, sinking = false;

  // ----- Zeichenpakete -----
  const NONE = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  function grow(b, max) {
    const t = b.t, geo = q => { const g = new THREE.BufferGeometry(); g.setAttribute('position', q.pos); g.setAttribute('normal', q.nor); g.setAttribute('color', q.col); g.setAttribute('aBone', q.bone); g.setAttribute('aSurf', q.surf); if (q.uv) g.setAttribute('uv', q.uv); if (q.mix) { g.setAttribute('aHager', q.mix[0]); g.setAttribute('aRund', q.mix[1]); } g.setIndex(q.idx); return g; }, g = geo(t), g2 = geo(t.lo);
    const I = (k, n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * n), n).setUsage(THREE.DynamicDrawUsage); if (b.m) a.array.set((k ? b.m.geometry.attributes[k] : b.m.instanceColor).array); if (k) { g.setAttribute(k, a); g2.setAttribute(k, a); } return a; };
    const pose = I('aPose', 4), mix = I('aMix', 2), kopf = I('aKopf', 4), m = new THREE.InstancedMesh(g, t.mat, max), s = new THREE.InstancedMesh(g2, NONE, max), color = I('', 3); if (b.m) m.instanceMatrix.array.set(b.m.instanceMatrix.array); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor = color; s.instanceMatrix = m.instanceMatrix; s.instanceColor = color;
    s.customDepthMaterial = t.lo.depth; m.frustumCulled = s.frustumCulled = false; m.receiveShadow = s.receiveShadow = true; m.castShadow = false; for (const o of [b.m, b.s]) if (o) { root.remove(o); o.geometry.dispose(); o.dispose(); } root.add(m, s); b.m = m; b.s = s; b.max = max; b.pose = pose; b.mix = mix; b.kopf = kopf;
  }
  // Blickfeld (sechs Ebenen, von view.js): Männer außerhalb füllen das Paket von hinten. Sie werden nicht gezeichnet, werfen aber weiter Schatten
  let ebenen = null; const blick = (x, y, z, s) => { if (!ebenen || s < 1e-4) return true; const r = 2.6 * Math.sqrt(s) + .6; for (let i = 0; i < 6; i++) { const p = ebenen[i], n = p.normal; if (n.x * x + n.y * (y + .5) + n.z * z + p.constant < -r) return false; } return true; };
  const felder = b => [b.m.instanceMatrix, b.m.instanceColor, b.pose, b.mix, b.kopf];
  // Die Verdeckten hinter die Sichtbaren rücken, damit alles in einem Stück liegt
  function schieben(b) { const alle = b.n + b.rest, von = b.max - b.rest; if (b.rest && von > b.n) for (const a of felder(b)) a.array.copyWithin(b.n * a.itemSize, von * a.itemSize, b.max * a.itemSize); return alle; }
  const BAU = [0, 0, 0, -1]; // Hauptleute sehen aus wie gebaut
  function put(t, matrix, r, g, bl, a, b, f, c, w, ghost, kopf) {
    let q = batches.get(t); if (!q) { q = { t, n: 0, rest: 0, max: 0, m: null }; grow(q, 16); batches.set(t, q); } if (q.n + q.rest >= q.max) { const o = q.max; grow(q, o * 2); if (q.rest) for (const a of felder(q)) a.array.copyWithin((q.max - q.rest) * a.itemSize, (o - q.rest) * a.itemSize, o * a.itemSize); }
    const e = matrix.elements, i = blick(e[12], e[13], e[14], e[0] * e[0] + e[1] * e[1] + e[2] * e[2]) ? q.n++ : q.max - ++q.rest; matrix.toArray(q.m.instanceMatrix.array, i * 16); let k = i * 3; const C = q.m.instanceColor.array; C[k] = r; C[k + 1] = g; C[k + 2] = bl; k = i * 4; const A = q.pose.array; A[k] = a; A[k + 1] = b; A[k + 2] = f; A[k + 3] = c; q.mix.array[i * 2] = w; q.mix.array[i * 2 + 1] = ghost; q.kopf.array.set(kopf || BAU, i * 4);
  }
  const still = (color, geo, max, opacity) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: K.lin(color), roughness: .85, metalness: 0, transparent: opacity < 1, opacity, depthWrite: opacity === 1, side: THREE.DoubleSide, polygonOffset: opacity < 1, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }), max); m.frustumCulled = false; m.count = 0; m.castShadow = opacity === 1; root.add(m); return m; };
  const blob = still(0x000000, new THREE.PlaneGeometry(.62, .62).rotateX(-PI / 2), 1400, .5), pole = still(P.woodDark, new THREE.BoxGeometry(.034, 1.28, .034).translate(0, 1.205, -.13), 64, 1), cloth = new THREE.InstancedMesh(fahnenTuch(), fahnenStoff(), 64), feld = new THREE.InstancedBufferAttribute(new Float32Array(64), 1); cloth.geometry.setAttribute('aFeld', feld); cloth.frustumCulled = false; cloth.count = 0; cloth.castShadow = true; root.add(cloth); const auge = new THREE.Vector3(0, 0, 1e4); cloth.onBeforeRender = (r, s, c) => auge.setFromMatrixPosition(c.matrixWorld);
  const cartMat = K.shine(K.bodyMat.clone()); const [cart, bell] = ['karren', 'glocke'].map(k => { const m = new THREE.InstancedMesh(bellCart()[k], cartMat, 24); m.frustumCulled = false; m.count = 0; m.castShadow = m.receiveShadow = true; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(72).fill(k === 'glocke' ? 1.7 : 1.3), 3); root.add(m); return m; }); // so aufgehellt wie die Figuren
  const stills = [blob, pole, cloth, cart, bell];
  blob.material = new THREE.MeshBasicMaterial({ color: 0x000000, map: spot(), transparent: true, opacity: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }); blob.layers.set(1); blob.renderOrder = -1;
  const flat = (m, s) => { if (blob.count >= 1400) return; const x = m.x, z = m.z; if (Math.abs(x - m.bx) + Math.abs(z - m.bz) > .05) { m.bx = x; m.bz = z; m.rx = Math.atan((G.height(x, z + .15) - G.height(x, z - .15)) / .3) * -1; m.rz = Math.atan((G.height(x + .15, z) - G.height(x - .15, z)) / .3); } d.position.set(x, m.hy + .03, z); d.rotation.set(m.rx, 0, m.rz); d.scale.setScalar(s); d.updateMatrix(); blob.setMatrixAt(blob.count++, d.matrix); };
  // Der Wind dreht das Tuch so weit zur Kamera, dass das Sinnbild lesbar bleibt (höchstens .45 schräg); weich, damit es beim Kameraschwenk nicht springt
  const flag = (e, m, sway) => { const i = pole.count; if (i >= 64) return; let q = turn(Math.atan2(auge.x - m.x, auge.z - m.z) - m.yaw - PI / 2); if (q > PI / 2) q -= PI; else if (q < -PI / 2) q += PI; q -= clamp(q, -.45, .45); m.wind = m.wind === undefined || calm ? q : m.wind + (q - m.wind) * Math.min(1, dt * 3); d.scale.setScalar(CV.flag); d.updateMatrix(); pole.setMatrixAt(i, d.matrix); d.rotation.y += m.wind + sway; d.updateMatrix(); cloth.setMatrixAt(i, d.matrix); const nr = fahnenbild(e.key); if (feld.array[i] !== nr) { feld.array[i] = nr; feld.needsUpdate = true; } pole.count = cloth.count = i + 1; };

  const hang = new THREE.Matrix4(), bigBell = new THREE.Vector3(1.25, 1.25, 1.25);
  // ----- Männer -----
  const tintC = new THREE.Color(), WHITE = new THREE.Color(1, 1, 1);
  const tintOf = v => v === undefined || v === null || v === false ? WHITE : v.isColor ? v : Array.isArray(v) ? tintC.setRGB(v[0], v[1], v[2]) : tintC.set(v);
  const newMan = (i, x, z, face) => { const l = rnd(.84, 1.08); return { i, x, z, y: 0, yaw: face, hx: 1e9, hz: 0, hy: 0, bx: 1e9, bz: 0, rx: 0, rz: 0, v: 0, ph: Math.random(), idle: Math.random() * 6, atk: 0, wait: -1, lie: 0, back: Math.random() < .5 ? 1 : -1, roll: rnd(-.5, .5), size: rnd(.94, 1.06), dy: rnd(-.16, .16), jf: rnd(-1, 1), js: rnd(-1, 1), wurf: Math.random(), pace: rnd(.85, 1.2), r: l * rnd(.97, 1.04), g: l, b: l * rnd(.94, 1.03), pop: 0, w: 0, off: 0, q: 0, ex: 0, ez: 0, clip: 0, last: 0, fade: 0, flash: 0, sink: 0, flag: false, t: null, tr: 1, tg: 1, tb: 1 }; };
  // Eigenes Gesicht je Mann: eine der drei Kopfformen mit Streuung, Hautton, Haarfarbe, Bartlänge (0 glatt rasiert)
  const antlitz = (S, i) => {
    if (i === 0 || S.type === 'ally') return null; const w = Math.random(), k = Math.random() * 3 | 0, a = rnd(-.25, .35), b = rnd(-.25, .35), foe = S.type === 'enemy';
    const haut = S.e.key === 'wieder' ? rnd(-.5, .3) : foe ? rnd(-.35, .4) : w < .72 ? rnd(-.9, .3) : w < .88 ? rnd(.25, .5) : rnd(.5, .8), dunkel = haut > .45, haar = foe ? rnd(0, .62) : dunkel ? rnd(0, .16) : Math.random() < .22 ? rnd(.62, .98) : rnd(.02, .6);
    return [k === 1 ? 1 + a : a, k === 2 ? 1 + b : b, haut, Math.min(.99, haar) + (S.type === 'enemy' ? 1 + Math.random() * 3 | 0 : [0, 0, 1, 2, 3, 3][Math.random() * 6 | 0])];
  };
  function drawMan(m, t, scale, tint, ghost, e) {
    let a, b, f; const lying = m.lie > .3;
    if (lying) { a = b = LIE; f = 0; } else if (m.atk > 0) { const q = (1 - m.atk) * (NH - 1), i = Math.min(NH - 2, q | 0); a = HIT + i; b = a + 1; f = q - i; }
    else if (m.v > (e && e.key && G.ENEMIES[e.key] ? .15 : .3)) { const q = m.ph * NW, i = (q | 0) % NW; a = WALK + i; b = WALK + (i + 1) % NW; f = q - (q | 0); }
    else { const q = calm ? 0 : Math.abs(m.idle % 6 - 3), i = Math.min(NI - 2, q | 0); a = IDLE + i; b = a + 1; f = clamp(q - i, 0, 1); }
    const clip = lying ? 3 : m.atk > 0 ? 2 : a >= WALK && a < HIT ? 1 : 0; if (clip !== m.clip) { m.clip = clip; m.from = m.last; m.fade = 1; } m.last = f > .5 ? b : a; if (m.fade > 0) m.fade = Math.max(0, m.fade - dt * 7);
    const s = scale * m.size * (.55 + .45 * m.pop), l = m.lie * m.lie, fl = m.flash > 0 ? 1.7 : 1, dim = 1 - l * .22;
    if (e && !m.lie && !(e.hp <= 0)) { m.tr = tint.r; m.tg = tint.g; m.tb = tint.b; }
    d.position.set(m.x, m.y + l * .07 * s / MAN - m.sink, m.z); d.scale.setScalar(s); if (t.beast) d.rotation.set(0, m.yaw, l * m.back * 1.45); else d.rotation.set(-l * m.back * PI / 2 * .97, m.yaw + l * m.roll, 0);
    if (e && e.stun > 0 && !calm && !lying) d.rotation.z += Math.sin(m.idle * 7) * .12; d.updateMatrix();
    put(m.lie >= 1 && !e ? t.lo : t, d.matrix, m.r * m.tr * fl * dim, m.g * m.tg * fl * dim, m.b * m.tb * fl * dim, a, b, f, m.from || 0, m.fade, +ghost, m.kopf); men++;
    if (m.flag && !lying && e) flag(e, m, calm ? 0 : Math.sin(m.idle * 2.1) * .22 + m.v * .1); if ((!ghost || ghost > 4) && !m.sink) flat(m, s / MAN * (lying ? 1.6 : 1.45));
  }
  const drop = (m, scale) => { m.scale = scale; m.atk = 0; m.fly = m.lie; fallen.push(m); if (fallen.length > MAXFALLEN) fallen.shift(); };
  const tplOf = (S, m, lvl) => S.type === 'ally' ? pick.ally(S.e.kind) : S.type === 'enemy' ? (m.i === 0 ? pick.foe(S.e.key, 0) : pick.mob(S.e.key, m.i)) : m.i === 0 ? pick.captain(S.e.key, lvl) : S.eigen && temps[S.eigen] ? temps[S.eigen] : pick.man(S.parts[m.i % S.parts.length], m.i % 3 === 1);
  const STUFE = [1, 1, 1.06, 1.14], KOPF_ORT = { x: 0, y: 0, z: 0 }, aura = G.createAura ? G.createAura(root) : null; // höhere Stufe: größerer Hauptmann, dazu die Aura (aura.js)
  const scaleOf = (S, m) => S.key2 === 'pavese' ? .62 : CV.man * (m.i === 0 && S.type !== 'ally' ? CAPTAIN * CV.captain * (S.type === 'enemy' ? .95 : S.role === 'bund' || S.type === 'unit' && !MASSE[S.role] ? 1.12 : 1) * (S.type === 'unit' ? STUFE[S.lvl] || 1 : 1) : m.flag ? MAN * CV.captain : MAN) * (S.type === 'enemy' ? Math.min(1.15, S.e.scale || 1) : S.e.riese ? 1.4 : 1);

  // ----- Vorlagen vorab bauen: je Bild etwa 4 ms, damit beim ersten Auftritt nichts stockt -----
  // todo: muss vor der ersten Schlacht stehen, entsteht hinter dem Ladebild. spaeter: höhere Stufen und Fusionen, entstehen danach in Pausen (idle), Gewünschtes (want) zuerst
  const todo = [], spaeter = new Set(); let primed = false, frisch = null;
  function warm(keys) {
    todo.length = 0; const add = (f, ...a) => todo.push([f, ...a]), da = k => !(G.GLB && G.GLB.kommt(k)), /* noch unterwegs: erneuern() baut die Vorlagen nach dem Laden */ KL = G.CLASS_KEYS.filter(da), dann = (k, l) => { if (!temps['unit:' + k + ':' + l] && da(k)) spaeter.add(k + ':' + l); };
    if (keys) for (const k of keys) { if (G.def(k)) { G.parts(k).forEach(c => add(pick.man, c)); add(pick.captain, k, 1); } else if (FOE[k]) { add(pick.foe, k, 0); add(pick.mob, k, 0); if (k === 'pluen') add(pick.mob, k, 1); } else if (ALLY[k]) add(pick.ally, k); }
    else { KL.forEach(c => add(pick.man, c)); KL.forEach(c => add(pick.captain, c, 1)); for (const k in FOE) if (HIER(k) && da(k)) { add(pick.foe, k, 0); add(pick.mob, k, 0); } if (da('pluen')) add(pick.mob, 'pluen', 1); KL.forEach(c => add(pick.man, c, true)); for (const k in ALLY) if (da(k)) add(pick.ally, k); for (const l of [2, 3]) KL.forEach(c => dann(c, l)); for (const k in G.FUSIONS) dann(k, 1); }
  }
  let dran = null; const wunsch = [], neu = [];
  // Für `key` ist ein Modell angekommen: alle Vorlagen in Pausen neu bauen, bis dahin gelten die alten
  function erneuern(key) {
    const l = [], Q = G.GLB.geladen;
    if (G.def(key)) { for (const s of [1, 2, 3]) l.push(['unit:' + key + ':' + s, pick.captain, key, s]); if (G.CLASSES[key] || Q['man:' + key]) l.push(['man:' + key, pick.man, key]); if (G.CLASSES[key]) l.push(['man:' + key + ':r', pick.man, key, true]); }
    else if (ALLY[key]) l.push(['ally:' + key, pick.ally, key]); else if (FOE[key]) for (const v of key === 'pluen' ? [0, 1] : [0]) l.push(['foe:' + key + ':' + v, pick.foe, key, v], ['mob:' + key + ':' + v, pick.mob, key, v]);
    for (const x of l) if (!neu.some(n => n[0] === x[0])) neu.push(x); for (let i = todo.length - 1; i >= 0; i--) if (todo[i][1] === key) todo.splice(i, 1);
  }
  function weg(t) { // alte Vorlage von der Grafikkarte nehmen, sobald sie niemand mehr braucht
    if (fallen.some(m => m.t === t) || Object.values(temps).includes(t)) return; const b = batches.get(t); if (b) { for (const o of [b.m, b.s]) { root.remove(o); o.geometry.dispose(); o.dispose(); } batches.delete(t); }
    for (const q of [t, t.lo]) { q.mat.dispose(); q.depth.dispose(); if (q.boneTex) q.boneTex.dispose(); }
  }
  function want(key, lvl) { const id = key + ':' + lvl; if (!temps['unit:' + id] && !wunsch.includes(id) && id !== dran) wunsch.push(id); }
  // Ein Schritt im Hintergrund: erst die rohe Figur, beim nächsten Mal die fertige Vorlage. false = nichts zu tun
  function idle() {
    if (!dran && neu.length) { const [id, f, ...a] = neu.shift(), alt = temps[id]; delete temps[id]; try { frisch = f(...a); } catch (e) { if (alt) temps[id] = alt; console.warn('Vorlage ' + id + ':', e); return true; } if (alt && alt !== frisch) weg(alt); return true; }
    if (!dran) { do { dran = wunsch.shift(); if (!dran) { for (dran of spaeter) break; } if (!dran) return false; spaeter.delete(dran); if (temps['unit:' + dran]) dran = null; } while (!dran); const [k, l] = dran.split(':'); if (!K.halb(() => K.mid(() => G.M.unit(k, +l), GUTE))) return true; }
    const [k, l] = dran.split(':'); dran = null; frisch = pick.captain(k, +l); return true;
  }
  let ready = false; // hinter dem Ladebild darf der Aufbau das Bild anhalten, danach nicht mehr
  function warmStep() {
    const t0 = performance.now();
    do {
      const j = todo.shift(), t = j[0](j[1], j[2]);
      if (!primed) { primed = true; d.position.set(G.CFG.W / 2, -5, G.CFG.H / 2); d.rotation.set(0, 0, 0); d.scale.setScalar(.001); d.updateMatrix(); put(t, d.matrix, 1, 1, 1, 0, 0, 0, 0, 0, 0); } // ein unsichtbarer Mann, damit der Shader gleich übersetzt wird
    } while (todo.length && performance.now() - t0 < (ready ? 4 : 70));
  }

  const countOf = e => { const n = G.squadSize(e); return n < 9 ? n : Math.max(6, Math.round(n * density)); }; // Dichte: weniger Männer, Verluste bleiben anteilig
  // ----- Kolonne -----
  const abzug = []; // Haufen, deren Mitte schon im Tor ist: der Rest läuft hinterher
  // Führt S.zug: L Weglinie, s geglättete Weglänge, v Tempo, q seitlicher Versatz, marsch = in Kolonne. null: kein Weg bekannt, dann gilt die Kampfform wie früher
  function zugOf(S, e, x, z, n) {
    const L = S.type === 'enemy' && !(e.fly || e.big) && e.linie >= 0 && e.s >= 0 && G.weglinie ? G.weglinie(e.linie) : null; let Z = S.zug; if (!L) return S.zug = null;
    if (!Z || Z.L !== L) { const g = engeOf(L), neu = !Z && S.first && e.s < g.kante + 1.5; Z = S.zug = { L, g, s: e.s, v: 0, q: 0, steh: 0, ruh: 9, marsch: neu, neu, saat: Math.random(), plan: null }; if (neu) g.lag = Math.max(g.lag, Math.min(4, e.s + VOR - g.kante + TIEF)); for (const m of S.men) m.w = 0; } else if (S.first) Z.neu = Z.marsch; // Dichte umgestellt: gleich wieder in die Kolonne
    Z.plan = zugplan(e.key, n); const fest = e.stun > 0 || e.sleep > 0 || e.frost > 0 || e.root > 0 || e.down > 0; Z.fest = fest;
    const ziel = e.s, sprung = ziel - Z.s; if (Math.abs(sprung) > 1.5) { for (const m of S.men) m.off -= sprung; Z.s = ziel; } // versetzt: die Männer bleiben, wo sie sind, und laufen nach
    else { const d = sprung * (1 - Math.exp(-dt * (sprung < 0 ? 6 : 15))); Z.s += d; if (dt > 1e-4) Z.v += (Math.max(0, d / dt) - Z.v) * Math.min(1, dt * 10); }
    wo(L, Z.s); const ax = x - WO.x, az = z - WO.z, q = ax * -WO.dz + az * WO.dx; Z.q += (clamp(q, -.25, .25) - Z.q) * Math.min(1, dt * 3);
    if (!fest) { Z.steh = Z.v < .12 ? Z.steh + dt : 0; Z.ruh = e.tgt || e.conf > 0 || e.lure > 0 || ax * ax + az * az > 1.2 ? 0 : Z.ruh + dt; Z.marsch = Z.ruh > .3 && Z.steh < .7; }
    return Z;
  }
  // Ein Mann in der Kolonne. true: er steht auf der Linie, false: er gehört in die Kampfform
  function marschiere(S, Z, m, k, spd) {
    const p = Z.plan, a = p.m;
    if (Z.marsch) {
      const lose = !a.je, irr = a.irr || 0; let off = (p.off[k] ?? -a.lang + VOR) + m.jf * a.js, q = lose ? m.i ? ((m.i * .618 + Z.saat) % 1 * 2 - 1) * a.breit : 0 : p.q[k] || 0;
      if (a.nach && m.wurf < .3) off -= (.3 - m.wurf) / .3 * a.nach; if (irr) { q += Math.sin(m.idle * .9 + m.i * 2.4) * irr; off += Math.sin(m.idle * .6 + m.i * 1.7) * irr; }
      q = clamp(q + m.js * a.jq + Z.q * (a.takt ? .4 : 1), -SAUM, SAUM);
      if (!m.w) { m.w = 1; if (Z.neu && S.first) { m.off = off; m.q = q; m.ex = m.ez = 0; } else { wo(Z.L, Z.s); const ax = m.x - WO.x, az = m.z - WO.z; m.off = wahr(Z.g, Z.s + ax * WO.dx + az * WO.dz) - Z.s; m.q = clamp(ax * -WO.dz + az * WO.dx, -1, 1); anlegen(Z, m); m.ex = m.x - WO.x; m.ez = m.z - WO.z; } }
      if (!Z.fest && dt > 1e-4) { const g = (1 - Math.exp(-dt * 2.2)) / dt; m.off += clamp((off - m.off) * g, -Z.v * .8, spd * .45 + .35) * dt; m.q += clamp((q - m.q) * g, -.5, .5) * dt; }
    } else if (m.w) { if (!Z.fest) m.off += Math.max(.3, spd * 1.25 + .5 - Z.v) * dt; if (m.off > -.75) { m.w = 0; return false; } } // aufschließen auf dem Weg, dann auffächern
    if (!m.w) return false;
    const f = Math.exp(-dt * 3.5); m.ex *= f; m.ez *= f; anlegen(Z, m); return true;
  }
  function anlegen(Z, m) { const s = sicht(Z.g, Z.s + m.off), l = m.q < 0 ? Z.g.li : Z.g.re, f = clamp(s / Z.L.len, 0, .9999) * (l.length - 1), i = f | 0; wo(Z.L, s); const q = m.q * (l[i] + (l[i + 1] - l[i]) * (f - i)); WO.x -= WO.dz * q; WO.z += WO.dx * q; }
  function schritt(m, Z, a, v) { // Beine passend zum Weg; Gleichschritt zieht die Phase aller auf die Weglänge
    const l = a.schritt || .52; m.v += (v - m.v) * Math.min(1, dt * 9); m.ph = (m.ph + dt * Math.min(3.4, m.v / l)) % 1; if (a.takt && m.w && Math.abs(v - Z.v) < .35 && Z.v > .2) { let d = ((Z.s / l + m.jf * .5 * (1 - a.takt)) % 1 + 1) % 1 - m.ph; d -= Math.round(d); m.ph = (m.ph + d * Math.min(1, dt * 5) + 1) % 1; }
  }
  function abziehen() {
    for (let i = abzug.length - 1; i >= 0; i--) { const S = abzug[i], Z = S.zug, v = Math.max(.7, S.e.spd || 1); Z.s += v * dt; Z.alt += dt;
      for (let k = S.men.length - 1; k >= 0; k--) { const m = S.men[k]; if (Z.s + m.off >= Z.L.len - .15 || !m.t) { S.men.splice(k, 1); continue; } const x = m.x, z = m.z, f = Math.exp(-dt * 3.5); m.ex *= f; m.ez *= f; anlegen(Z, m); m.x = WO.x + m.ex; m.z = WO.z + m.ez; m.yaw += turn(Math.atan2(WO.dx, WO.dz) - m.yaw) * Math.min(1, dt * 9); m.y = m.hy = G.height(m.x, m.z); m.atk = 0; schritt(m, Z, Z.plan.m, dt > 1e-4 ? Math.hypot(m.x - x, m.z - z) / dt : 0); drawMan(m, m.t, scaleOf(S, m), WHITE, 0, S.e); }
      if (!S.men.length || Z.alt > 6) abzug.splice(i, 1); }
  }
  // Mann k fällt aus: In der Kolonne rückt der Hintermann nach, sonst nimmt der Letzte den Platz ein
  function luecke(S, M, k) {
    const m = M[k], p = S.zug && S.zug.plan; if (p && m.w && k) { if (!p.m.je) { M.splice(k, 1); return m; } for (let j; (j = p.folgt[k]) < M.length; k = j) M[k] = M[j]; }
    const last = M.pop(); if (k < M.length) M[k] = last; return m;
  }
  function squad(e, o) {
    const n = countOf(e), x = o.x, z = o.z, lvl = clamp(o.lvl || e.lvl || 1, 1, 3); let S = squads.get(e);
    if (S && S.key !== e.key) { squads.delete(e); S = null; }
    if (!S) { const type = typeOf(e), kind = type === 'unit' && (G.def(e.key) || {}).kind; S = { e, key: e.key, key2: e.kind, fa: 0, type, parts: type === 'unit' ? G.parts(e.key) : null, eigen: type === 'unit' && G.parts(e.key).length > 1 ? 'man:' + e.key : '', /* eigene Mannschaft einer Fusion, sonst mischen sich beide Klassen */ role: type === 'enemy' ? (e.key === 'schild' ? 'order' : e.key === 'schuetz' ? 'loose' : 'mob') : type === 'ally' ? (e.kind === 'pavese' ? 'wand' : 'mob') : roleOf(e.key, G.squadSize(e)), melee: type === 'enemy' ? e.key !== 'schuetz' : type === 'ally' || kind === 'melee' || kind === 'leap' || kind === 'support', men: [], face: o.face, seen: 0, was: 0, hot: 0, hp: e.hp, first: true, x, z, moved: 0 }; squads.set(e, S); }
    if (S.type === 'unit' && S.lvl !== lvl) { S.lvl = lvl; S.role = roleOf(e.key, G.squadSize(e)); }
    S.seen = frame; const form0 = form(S.role, n), M = S.men, down = e.down > 0, tint = tintOf(o.tint);
    // Eigene Trupps halten ihre Front und schwenken höchstens etwas ein; nur die Männer drehen sich ganz zum Gegner
    const front = G.faceOut(x, z), axis = S.type === 'unit' ? front + clamp(turn(o.face - front), -.4, .4) : o.face; S.face += turn(axis - S.face) * (S.first ? 1 : Math.min(1, dt * 2.4)); const fx = Math.sin(S.face), fz = Math.cos(S.face), hop = Math.max(0, (o.y ?? 0) - G.height(x, z)), jump = Math.hypot(x - S.x, z - S.z); S.x = x; S.z = z;
    const Z = o.ghost ? null : zugOf(S, e, x, z, n), mspd = e.spd || 1, tempo = Z ? Math.max(1.7, mspd * 1.5) * dt : 0;
    // Stärke nach Lebenspunkten: Verluste fallen, Geheilte rücken von hinten nach
    const full = !(e.maxHp > 0) || e.hp === undefined, want = o.ghost || full ? n : o.dead && !down ? 0 : down ? M.length : clamp(Math.ceil(e.hp / e.maxHp * n - 1e-6), 0, n);
    while (M.length > want) { let k = M.length - 1; if (want > 0 && M.length > 1) { k = 1 + Math.random() * (M.length - 1) | 0; if (M[k].flag && M.length > 2) k = k > 1 ? k - 1 : k + 1; } const m = luecke(S, M, k); if (!m.t) m.t = tplOf(S, m, lvl); drop(m, scaleOf(S, m)); }
    while (M.length < want) {
      const used = M.map(m => m.i); let i = 0; while (used.includes(i)) i++; const s = form0[M.length] || [0, 0], b = S.first ? 0 : .55, m = newMan(i, x + fx * (s[0] - b) - fz * -s[1], z + fz * (s[0] - b) - fx * s[1], S.face);
      m.kopf = antlitz(S, i); m.flag = S.type === 'unit' && i === 1 && !M.some(q => q.flag); if (S.first && (S.type === 'enemy' || o.ghost)) m.pop = 1; if (i === 0) M.unshift(m); else M.push(m);
    }
    // Hieb oder Salve: jeder Mann etwas versetzt
    const atk = o.attack || 0; if (atk > S.was + .05) { S.hot = 1.4; M.forEach((m, k) => { if (!S.melee || k < n * .55) m.wait = k === 0 ? 0 : Math.random() * (S.melee ? .45 : .16); }); } S.was = atk; S.hot = Math.max(0, S.hot - dt);
    if (e.hp < S.hp - (e.maxHp || 1) * .012 && M.length) { M[Math.random() * M.length | 0].flash = .1; M[0].flash = Math.max(M[0].flash, .05); } S.hp = e.hp;
    // Nahkampf: vordere Glieder rücken bis an die Mitte zwischen beiden Trupps vor, hintere schließen auf; niemand überschreitet sie
    const jit = JIT[S.role] ?? .035; let near = 0, lim = 9; if (e.tgt && e.tgt.x !== undefined && !o.ghost) { const ax = e.tgt.x - x, az = e.tgt.z - z, D = Math.hypot(ax, az), al = ax * fx + az * fz; if (D < 2.6 && al > D * .6) { lim = al / 2 - .07; near = 1; } }
    S.fa += ((near && S.hot > 0 && S.melee ? clamp(lim - form0[Math.min(2, n - 1)][0], -.3, .55) : 0) - S.fa) * Math.min(1, dt * 3); const close = S.fa !== 0 && near ? 1 : 0;
    const hurry = jump > .5 ? 1 : 0; if (hurry) S.rush = .5; S.rush = Math.max(0, (S.rush || 0) - dt);
    for (let k = 0; k < M.length; k++) {
      const m = M[k], s = form0[k] || form0[0], f = Math.min(s[0] + m.jf * jit + S.fa * (.72 + .28 * clamp(s[0] / .5, -1, 1)), lim - (m.jf + 1) * .05), q = s[1] + m.js * jit, tx = x + fx * f + fz * q, tz = z + fz * f - fx * q;
      if (Z && !down && marschiere(S, Z, m, k, mspd)) {
        const ox = m.x, oz = m.z, yaw = Math.atan2(WO.dx, WO.dz) + m.dy * (Z.plan.m.takt ? .15 : .6); m.x = WO.x + m.ex; m.z = WO.z + m.ez; if (S.first) { m.yaw = yaw; m.v = mspd; } else { schritt(m, Z, Z.plan.m, dt > 1e-4 ? Math.hypot(m.x - ox, m.z - oz) / dt : m.v); m.yaw += turn(yaw - m.yaw) * Math.min(1, dt * 7); }
      } else if (o.ghost || S.first) { m.x = tx; m.z = tz; m.yaw = o.face + m.dy; }
      else if (!down) {
        let ax = tx - m.x, az = tz - m.z; if (Z && Z.s > Z.g.kante + 1 && G.blocked(Math.floor(tx), Math.floor(tz))) { ax = (tx + x) / 2 - m.x; az = (tz + z) / 2 - m.z; if (G.blocked(Math.floor(m.x + ax), Math.floor(m.z + az))) { ax = x - m.x; az = z - m.z; } } // kein Platz im Fels
        const a = Math.hypot(ax, az); let step = Math.min(a, a * (1 - Math.exp(-dt * (S.rush > 0 ? 13 : 6.5) * m.pace))); if (Z && step > tempo && !(S.rush > 0)) step = tempo; if (a > 1e-4) { m.x += ax / a * step; m.z += az / a * step; }
        const v = dt > 1e-4 ? step / dt : 0; if (Z) schritt(m, Z, Z.plan.m, v); else m.v += (v - m.v) * Math.min(1, dt * 9); const look = v > .45 && !close ? S.type === 'enemy' || a > .5 ? Math.atan2(ax, az) : o.face : o.face; m.yaw += turn(look + m.dy * (m.v > .3 ? .4 : 1) - m.yaw) * Math.min(1, dt * 9);
      }
      if (Math.abs(m.x - m.hx) + Math.abs(m.z - m.hz) > .012) { m.hx = m.x; m.hz = m.z; m.hy = G.height(m.x, m.z); } m.y = m.hy + hop; m.pop = Math.min(1, m.pop + dt * 4); m.idle += dt * m.pace; if (!Z) m.ph = (m.ph + dt * (.55 + Math.min(1.5, m.v) * .75) * m.pace) % 1; m.flash = Math.max(0, m.flash - dt);
      if (m.wait >= 0 && (m.wait -= dt) < 0) { m.wait = -1; m.atk = 1; } else if (m.atk > 0) m.atk = Math.max(0, m.atk - dt * 2.7);
      m.lie = clamp(m.lie + (down ? dt * 3.6 : -dt * 2.6), 0, 1); m.t = tplOf(S, m, lvl); drawMan(m, m.t, scaleOf(S, m), tint, o.art || o.ghost || (S.type === 'unit' && lvl > 1 ? lvl + 3 : 0), e); // art: 3 Eis, 4 Schatten, 5 und 6 Lichtkante der Stufen 2 und 3
    }
    if (aura && S.type === 'unit' && lvl > 1 && !o.ghost && !o.dead && !down && M.length) { const c = M[0]; KOPF_ORT.x = c.x; KOPF_ORT.z = c.z; KOPF_ORT.y = c.y + scaleOf(S, c) * (c.t && c.t.hoch || 1.5); aura.trupp(e, lvl, x, z, KOPF_ORT); }
    S.first = false; if (S.role === 'karren') drawCart(S, o, M[0]);
  }
  function drawCart(S, o, cap) { // fährt mit dem Trupp, läutet mit dem Hauptmann, kippt mit dem letzten Mann
    const i = cart.count; if (i >= 24) return; const s = .84 * CV.man / .55, up = cap && !(S.e.down > 0); S.tilt = clamp((S.tilt || 0) + (up ? -dt * 3 : dt * 3), 0, 1); S.ring = cap && cap.atk > 0 ? 1 : Math.max(0, (S.ring || 0) - dt * .7);
    const h = G.height(S.x, S.z), sl = Math.atan2(G.height(S.x + Math.sin(S.face) * .3, S.z + Math.cos(S.face) * .3) - G.height(S.x - Math.sin(S.face) * .3, S.z - Math.cos(S.face) * .3), .6);
    d.position.set(S.x, h + S.tilt * .16, S.z); d.rotation.set(-sl, S.face, S.tilt * 1.25); d.scale.setScalar(s); d.updateMatrix(); cart.setMatrixAt(i, d.matrix);
    hang.makeRotationX(calm ? 0 : Math.sin(cap ? cap.idle * 6 : 0) * .55 * S.ring).setPosition(0, BELL_Y, 0).scale(bigBell); hang.premultiply(d.matrix); bell.setMatrixAt(i, hang); cart.count = bell.count = i + 1;
  }

  const begin = t => { dt = clamp(t || 0, 0, .25); frame++; men = 0; if (aura) aura.begin(calm ? 0 : uhr += dt); for (const b of batches.values()) b.n = b.rest = 0; for (const m of stills) m.count = 0; if (todo.length) warmStep(); else ready = true; };
  let uhr = 0;
  const NIX = new THREE.Matrix4().makeScale(0, 0, 0);
  function end() { if (aura) aura.end();
    if (frisch) { put(frisch, NIX, 1, 1, 1, 0, 0, 0, 0, 0, 0); frisch = null; } // unsichtbar klein: Netz und Shader sind auf der Karte, bevor man sie braucht
    // Trupps, die nicht mehr gezeichnet werden: Getötete fallen, alles andere (verkauft, Burg erreicht) verschwindet
    for (const [e, S] of squads) if (S.seen !== frame) { squads.delete(e); if (e.gone && e.hp > 0 && S.zug && S.men.some(m => m.w)) { S.men = S.men.filter(m => m.w); S.zug.alt = 0; abzug.push(S); } else if (e.hp <= 0 && !e.gone) for (const m of S.men) if (m.t) drop(m, scaleOf(S, m)); }
    if (abzug.length) abziehen();
    for (let i = fallen.length - 1; i >= 0; i--) { const m = fallen[i]; m.fly = Math.min(1, m.fly + dt * 3); m.lie = m.fly; m.v = 0; m.y = m.hy; if (m.gone) { m.sink += dt * .16 * m.pace; if (m.sink > .5) { fallen.splice(i, 1); continue; } } drawMan(m, m.t, m.scale, WHITE, false, null); }
    for (const b of batches.values()) { const m = b.m, s = b.s, alle = schieben(b); m.count = b.n; s.count = alle; const gut = fine || klar && !!b.t.uv; m.visible = b.n > 0 && gut; s.visible = alle > 0 && (shadows || !gut); s.castShadow = shadows; s.material = gut ? NONE : b.t.lo.mat; if (!alle) continue; for (const a of felder(b)) { a.updateRange.count = alle * a.itemSize; a.needsUpdate = true; } }
    for (const m of stills) { m.visible = m.count > 0; if (!m.count) continue; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
  // Schattenwurf: sparsame Fassung mit Tiefenmaterial zeichnen lassen, danach alles wie vorher (view.js, Truppenschatten)
  const cast = (draw) => { const was = []; for (const o of root.children) { was.push(o, o.visible); o.visible = false; } const on = []; for (const b of batches.values()) if (b.n + b.rest) { on.push(b, b.s.material); b.s.visible = true; b.s.material = b.t.lo.depth; } if (cart.count) cart.visible = true; draw(); for (let i = 0; i < on.length; i += 2) on[i].s.material = on[i + 1]; for (let i = 0; i < was.length; i += 2) was[i].visible = was[i + 1]; };
  return {
    set blickfeld(e) { ebenen = e; }, cast, group: root, begin, squad, end, warm, want, erneuern, idle, get neue() { return neu.length; }, get wanted() { return neu.length + wunsch.length + (dran ? 1 : 0); }, get waiting() { return neu.length + spaeter.size + wunsch.length + (dran ? 1 : 0); }, prime() { const z = new THREE.Matrix4().makeScale(0, 0, 0); for (const k in temps) put(temps[k], z, 1, 1, 1, 0, 0, 0, 0, 0, 0); }, /* jede Vorlage einmal unsichtbar klein: lädt Netze und Shader auf die Karte */ get warming() { return todo.length; }, isSquad: e => G.squadSize(e) > 1,
    height: e => CV.man * CV.captain * CAPTAIN * (e.key === 'wolf' || e.beast ? .9 : 1.25) * (G.ENEMIES[e.key] ? Math.min(1.15, e.scale || 1) : 1),
    get density() { return density; }, set density(v) { v = clamp(+v || 1, .25, 1); if (v === density) return; density = v; for (const S of squads.values()) { S.men.length = 0; S.first = true; } }, // Trupps stellen sich sofort neu auf, ohne Gefallene
    clearFallen() { for (const m of fallen) m.gone = true; },
    clear() { squads.clear(); fallen.length = abzug.length = 0; begin(0); end(); },
    get klar() { return klar; }, set klar(v) { klar = !!v; }, // fertige Modelle sind so sparsam, dass sie auch in der Stufe mittel gut gezeichnet werden
    get fine() { return fine; }, set fine(v) { fine = !!v; }, // false: überall die sparsame Fassung
    get shadows() { return shadows; }, set shadows(v) { shadows = !!v; },
    get stats() { let tris = 0, n = 0; for (const b of batches.values()) if (b.n) { n++; tris += (fine ? b.t.tris : 0) * b.n + (shadows || !fine ? b.t.lo.tris * b.n : 0); } return { squads: squads.size, men, fallen: fallen.length, batches: n, tris }; },
    temps, get truppen() { return squads; }, // nur zum Prüfen
  };
};
}
