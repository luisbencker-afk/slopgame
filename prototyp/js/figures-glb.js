// Alle Figuren des Spiels: fertige Modelle aus Unreal, Blender usw. als GLB. Liste: assets/figuren/liste.json, Anleitung: assets/figuren/LIESMICH.md
// Für Porträts und einzelne Figuren gilt das Modell in voller Güte. Für die Trupps (crowd.js) wird es verkleinert: Farbe aus den Texturen in die Ecken, jede Ecke an ihren stärksten Knochen.
// G.GLB.laden (Promise, scheitert nie; nur was zum Start nötig ist) · G.GLB.hole(key, rang, karte) lädt nach, melden(f) ruft danach f(key, 'feld'|'karte') · G.GLB.figur(id) → Object3D wie aus G.M.unit oder null · id: 'unit:wache', 'unit:wache:2', 'unit:wache+bogen', 'man:wache', 'foe:pluen', 'ally:skel'
{
const WURZEL = G.WURZEL || '', DIR = WURZEL + 'assets/figuren/', /* G.WURZEL: '../' auf den Testseiten */ Q = {}, TAU = Math.PI * 2, GANG = TAU / 9, files = {};
const NAMEN = { stehen: /idle|stehen|stand|breath/i, laufen: /walk|laufen|jog|run|gehen/i, angriff: /attack|angriff|slash|swing|strike|punch|shoot|fire|hit/i };
const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(Error(src + ' fehlt')); document.head.append(s); });
// Der Lader legt je Werkstoff eine eigene Textur an, auch bei gleichem Bild. Eine genügt, sonst liegt es mehrfach auf der Grafikkarte
const teilen = g => { const da = {}, T = g.parser.json.textures || [], M = g.parser.json.materials || []; g.scene.traverse(m => { if (!m.isMesh) return; const d = M.find(x => x.name === m.material.name); if (!d) return; for (const [k, t] of [['map', d.pbrMetallicRoughness && d.pbrMetallicRoughness.baseColorTexture], ['normalMap', d.normalTexture]]) if (t && m.material[k] && !t.extensions) { const q = k + T[t.index].source + ':' + T[t.index].sampler; m.material[k] = da[q] || (da[q] = m.material[k]); } }); };
// Kleine Dateien speichern Ecken als ganze Zahlen; three r128 rechnet sie nur auf der Grafikkarte zurück, wir brauchen sie auch hier
const TEILER = { Int8Array: 127, Uint8Array: 255, Int16Array: 32767, Uint16Array: 65535 };
const echt = g => { const da = new Map(); g.scene.traverse(m => { if (m.isMesh) for (const [n, a] of Object.entries(m.geometry.attributes)) { const t = a.normalized && TEILER[a.array.constructor.name]; if (!t) continue; let b = da.get(a); if (!b) { const k = a.itemSize, F = new Float32Array(a.count * k), W = [a.getX, a.getY, a.getZ, a.getW]; for (let i = 0; i < a.count; i++) for (let j = 0; j < k; j++) F[i * k + j] = Math.max(-1, W[j].call(a, i) / t); da.set(a, b = new THREE.BufferAttribute(F, k)); } m.geometry.setAttribute(n, b); } }); };
const glut = g => g.scene.traverse(m => { if (m.isMesh && /^mini-(glut|licht)$/.test(m.material.name)) { m.material.emissive = new THREE.Color(1, 1, 1); m.material.emissiveMap = m.material.map; m.material.emissiveIntensity = 1.6; } }); // Augen, Flammen und Laternen leuchten selbst
// Holen darf man jederzeit, zerlegt wird im Hintergrund nur außerhalb der Schlacht: Das hält das Bild kurz an
const warte = ms => new Promise(r => setTimeout(r, ms));
const holen = async (f, noch = 1) => { let a; try { a = await fetch(DIR + f); } catch (x) { a = null; } if (a && a.ok) return a.arrayBuffer(); if (noch && (!a || a.status >= 500)) { await warte(3000); return holen(f, noch - 1); } throw Error(f + (a ? ' fehlt (' + a.status + ')' : ': keine Verbindung')); };
const datei = f => files[f] || (files[f] = (async () => { const b = await holen(f); while (!G.GLB.ruhe() && !eilt()) await warte(200); const g = await new Promise((ok, no) => new THREE.GLTFLoader().parse(b, DIR, ok, e => no(Error(f + ': ' + (e && e.message || 'nicht lesbar'))))); teilen(g); echt(g); glut(g); return g; })().catch(e => { delete files[f]; throw e; }));

// Kopie samt Skelett; clone() allein ließe alle Kopien am selben Skelett hängen
const kopie = src => { const map = new Map(), o = src.clone(true), a = [], b = []; src.traverse(x => a.push(x)); o.traverse(x => b.push(x)); a.forEach((x, i) => map.set(x, b[i])); a.forEach((x, i) => { if (x.isSkinnedMesh) b[i].bind(new THREE.Skeleton(x.skeleton.bones.map(k => map.get(k)), x.skeleton.boneInverses), x.bindMatrix); b[i].frustumCulled = false; }); return o; };
// Läuft ein Clip von der Stelle, bleibt die Figur trotzdem stehen: gleichmäßigen Vortrieb abziehen
const amOrt = (clip, scene) => { const c = clip.clone(); for (const t of c.tracks) { if (!/\.position$/.test(t.name)) continue; const n = t.times.length, v = t.values, d = [0, 1, 2].map(k => v[(n - 1) * 3 + k] - v[k]), T = t.times[n - 1] - t.times[0] || 1; if (Math.hypot(...d) < 1e-3) continue; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) v[i * 3 + k] -= d[k] * (t.times[i] - t.times[0]) / T; } return c; };

// gleich: die Kartenfassung selbst; sonst vertritt sie zunächst die Feldfassung
async function eintrag(id, e, gleich) {
  if (typeof e === 'string') e = { datei: e };
  if (e.feld && !gleich) {
    for (const k of ['feld', 'fern']) if (e[k]) await eintrag(id + '|' + k, Object.assign({}, e, { datei: e[k], feld: null, fern: null })).catch(x => console.warn(id + ', Fassung ' + k + ':', x.message)); // eigene Fassungen fürs Schlachtfeld
    if (Q[id + '|feld']) { Q[id] = Q[id + '|feld']; return; }
  }
  const g = await datei(e.datei), scene = kopie(g.scene), clips = {}, w = e.clips || {};
  if (e.ton) scene.traverse(m => { if (!m.isMesh) return; const licht = /^mini-(glut|licht)$/.test(m.material.name), q = m.material = m.material.clone(); q.color.setRGB(...(licht && e.licht || e.ton)); if (licht) q.emissive.setRGB(...(e.licht || e.ton)); }); // ton: Farbstich, licht: Farbe von Augen und Glut; so werden Helfer aus vorhandenen Modellen
  if (e.hell) scene.traverse(m => { const q = m.isMesh && m.material; if (q && q.map && !q.emissiveMap) { q.emissive = new THREE.Color(e.hell, e.hell, e.hell); q.emissiveMap = q.map; } }); // hell: 0..1, dunkle Figuren bleiben auch nachts lesbar
  for (const k in NAMEN) { // Name im Modell, eigene Datei (Unreal legt jede Animation in eine eigene) oder am üblichen Namen erkannt
    const v = w[k]; let c = null; if (v && /\.glb$/i.test(v)) c = (await datei(v)).animations[0]; else if (v) { c = g.animations.find(a => a.name === v); if (!c) console.warn(`${id}: Clip „${v}“ gibt es nicht. Vorhanden: ${g.animations.map(a => a.name).join(', ') || 'keiner'}`); } else c = g.animations.find(a => NAMEN[k].test(a.name));
    if (c) clips[k] = k === 'laufen' ? amOrt(c) : c;
  }
  for (const t of e.teile || []) { // Waffe oder Schild an einen Knochen hängen
    const b = scene.getObjectByName(t.knochen); if (!b) { console.warn(`${id}: Knochen „${t.knochen}“ gibt es nicht`); continue; }
    const p = (await datei(t.datei)).scene.clone(true), s = new THREE.Vector3(); scene.updateMatrixWorld(true); b.getWorldScale(s); p.scale.multiplyScalar((t.mass || 1) / (s.x || 1)); if (t.ort) p.position.set(...t.ort).divideScalar(s.x || 1); if (t.drehen) p.rotation.set(...t.drehen.map(a => a * Math.PI / 180)); b.add(p);
  }
  if (e.fern && !e.feld) await eintrag(id + '|fern', Object.assign({}, e, { datei: e.fern, feld: null, fern: null })).catch(x => console.warn(id + ', Fassung fern:', x.message));
  Q[id] = { scene, clips, e };
  // Maß nehmen: stehende Figur auf `hoehe`, Füße auf den Boden, Mitte über den Ursprung
  const o = figur(id), v = new THREE.Vector3(), box = new THREE.Box3(); o.userData.animate(o, {}); o.updateMatrixWorld(true);
  o.traverse(m => { if (!m.isMesh) return; const P = m.geometry.attributes.position, st = Math.max(1, P.count / 4000 | 0), I = m.isSkinnedMesh && m.geometry.attributes.skinIndex, W = I && m.geometry.attributes.skinWeight; for (let i = 0; i < P.count; i += st) { v.fromBufferAttribute(P, i); if (I) { const j = gelenk(I, W, i); v.applyMatrix4(m.bindMatrix).applyMatrix4(m.skeleton.boneInverses[j]).applyMatrix4(m.skeleton.bones[j].matrixWorld); } else v.applyMatrix4(m.matrixWorld); box.expandByPoint(v); } });
  const s = (e.hoehe || 1.1) / Math.max(1e-6, box.max.y - box.min.y); Object.assign(Q[id], { mass: [box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z].map(v => v * s), s, y: -box.min.y * s + (e.luft || 0), x: e.mittig === false ? 0 : -(box.min.x + box.max.x) / 2 * s, z: e.mittig === false ? 0 : -(box.min.z + box.max.z) / 2 * s });
}
const wert = (a, i, k) => k === 0 ? a.getX(i) : k === 1 ? a.getY(i) : k === 2 ? a.getZ(i) : a.getW(i); // auch für verschränkte Daten
const best = (W, i) => { let b = 0; for (let k = 1; k < 4; k++) if (wert(W, i, k) > wert(W, i, b)) b = k; return b; }, gelenk = (I, W, i) => wert(I, i, best(W, i));

function figur(id) {
  const q = Q[id]; if (!q) return null; const o = new THREE.Group(), halt = new THREE.Group(), innen = kopie(q.scene); o.name = 'root'; o.add(halt); halt.add(innen);
  innen.rotation.y += (q.e.drehen || 0) * Math.PI / 180; if (q.s) { halt.scale.setScalar(q.s); halt.position.set(q.x, q.y, q.z); }
  const mixer = new THREE.AnimationMixer(innen), akt = {}; for (const k in q.clips) akt[k] = mixer.clipAction(q.clips[k]); let an = null;
  const animate = (_, { walk = 0, t = 0, attack = 0 } = {}) => {
    const k = attack > 0 && akt.angriff ? 'angriff' : walk > .3 && akt.laufen ? 'laufen' : akt.stehen ? 'stehen' : akt.laufen ? 'laufen' : null; if (!k) return; const a = akt[k], d = a.getClip().duration || 1;
    if (an !== k) { mixer.stopAllAction(); a.play(); an = k; } a.time = Math.min(d * .9999, k === 'angriff' ? (1 - attack) * d : k === 'laufen' && walk > .3 ? (t / GANG % 1 + 1) % 1 * d : k === 'laufen' ? 0 : t % d); mixer.update(0);
  };
  o.userData = { rig: q.e.tier ? {} : { legL: innen, head: innen }, style: q.e.art || 'swing', rest: {}, height: q.e.hoehe || 1.1, animate, glb: { fassung: ziel => (ziel <= 800 && figur(id + '|fern')) || figur(id + '|feld') || o, mass: q.mass, blick: (q.e.blick === undefined ? 14 : q.e.blick) * Math.PI / 180, netz: (B, ziel) => netz(o, B, id.includes('|') ? Infinity : ziel) } }; animate(o, {}); return o;
}

// ---------- Truppfassung ----------
const pix = new Map(); const bild = t => { if (!t || !t.image) return null; if (pix.has(t.image)) return pix.get(t.image); const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.drawImage(t.image, 0, 0, n, n); const r = { n, d: x.getImageData(0, 0, n, n).data }; pix.set(t.image, r); return r; };
const tex = (b, u, v, k) => { const n = b.n, x = Math.min(n - 1, (u - Math.floor(u)) * n | 0), y = Math.min(n - 1, (v - Math.floor(v)) * n | 0); return b.d[(y * n + x) * 4 + k] / 255; }, lin = v => v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4);
function netz(o, B, ziel) {
  // Alle Teile mit demselben Bild und klein genug: Bild behalten statt Farben an die Ecken zu schreiben
  let zahl = 0; const bilder = new Set(); o.traverse(m => { if (m.isMesh && m.visible) { const g = m.geometry; zahl += (g.index || g.attributes.position).count / 3; bilder.add(g.attributes.uv && !Array.isArray(m.material) && m.material.map ? m.material.map.image : null); if (!B.map) { B.map = m.material.map; B.normalMap = m.material.normalMap; B.normalScale = m.material.normalScale; } } });
  const mitBild = zahl <= ziel && bilder.size === 1 && !bilder.has(null); if (!mitBild) B.map = B.normalMap = null; // schreibt in die Listen von template() (crowd.js): Ecken im Raum ihres Knochens
  const uv = [], pos = [], nor = [], col = [], glied = [], sf = [], ix = [], lager = [], v = new THREE.Vector3(), n3 = new THREE.Matrix3(), Z = new THREE.Matrix4(); o.updateMatrixWorld(true);
  const knochen = (b, inv) => { let i = lager.findIndex(l => l.b === b); if (i < 0) i = lager.push({ b, inv }) - 1; return i; };
  o.traverse(m => {
    if (!m.isMesh || !m.visible) return; const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color, I = m.isSkinnedMesh && g.attributes.skinIndex, W = I && g.attributes.skinWeight, at = pos.length / 3, gross = C && C.normalized ? { Uint8Array: 255, Uint16Array: 65535 }[C.array.constructor.name] || 1 : 1;
    const mats = Array.isArray(m.material) ? m.material : [m.material], M = mats[0], karte = bild(M.map), rau = bild(M.metalnessMap); if (!N) g.computeVertexNormals(); const NN = g.attributes.normal; n3.getNormalMatrix(m.matrixWorld);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); if (I) v.applyMatrix4(m.bindMatrix); else v.applyMatrix4(m.matrixWorld); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(NN, i); if (!I) v.applyMatrix3(n3); v.normalize(); nor.push(v.x, v.y, v.z);
      const c = M.color || { r: 1, g: 1, b: 1 }, u = U ? U.getX(i) : 0, w = U ? U.getY(i) : 0; for (const [k, f] of [[0, c.r], [1, c.g], [2, c.b]]) col.push(f * (karte && !mitBild ? lin(tex(karte, u, w, k)) : 1) * (C && M.vertexColors ? wert(C, i, k) / gross : 1));
      const met = (M.metalness || 0) * (rau ? tex(rau, u, w, 2) : 1); sf.push(met > .5 ? 1 : 0, /^mini-(glut|licht)$/.test(M.name) ? 1 : 0, 0); if (mitBild) uv.push(u, w);
      if (I) { const j = gelenk(I, W, i); glied.push(knochen(m.skeleton.bones[j], m.skeleton.boneInverses[j])); } else glied.push(knochen(m, Z.copy(m.matrixWorld).invert().clone()));
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) ix.push(at + g.index.getX(i)); else for (let i = 0; i < P.count; i++) ix.push(at + i);
  });
  const r = G.K.simplify({ index: ix, pos, nor, rest: [[col, 3], [glied, 1, true], [sf, 3, true]], part: i => glied[i] }, ziel), gl = r.rest[1][0]; let b0 = B.bones.length; for (const l of lager) { B.bones.push(l.b); l.n = new THREE.Matrix3().getNormalMatrix(l.inv); }
  for (let i = 0; i < gl.length; i++) { const l = lager[gl[i]]; v.set(r.pos[i * 3], r.pos[i * 3 + 1], r.pos[i * 3 + 2]).applyMatrix4(l.inv); B.pos.push(v.x, v.y, v.z); v.set(r.nor[i * 3], r.nor[i * 3 + 1], r.nor[i * 3 + 2]).applyMatrix3(l.n).normalize(); B.nor.push(v.x, v.y, v.z); B.bi.push(b0 + gl[i], r.rest[2][0][i * 3 + 1] > .5 ? 1 : 0); }
  for (const x of r.rest[0][0]) B.col.push(x); for (const x of r.rest[2][0]) B.sf.push(x); for (const x of r.index) B.ix.push(x); B.uv = mitBild ? uv : null;
}

// Solange ein Modell unterwegs ist, steht ein geladenes für es ein: erst die Klasse der Fusion, dann Wache oder Plünderer. Ist noch gar nichts da, bleibt der Platz leer
const leer = () => { const o = new THREE.Group(), g = new THREE.BufferGeometry(), m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true })); for (const n of ['position', 'normal', 'color']) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(9), 3)); o.name = 'root'; o.add(m); o.userData = { rig: {}, rest: {}, style: 'swing', height: 1.1, animate() {} }; return o; };
const erste = (...l) => { for (const id of l) { const o = figur(id); if (o) return o; } return leer(); };
G.M.unit = (key, lvl = 1) => erste(`unit:${key}:${lvl}`, 'unit:' + key, 'unit:' + key.split('+')[0], 'unit:wache');
G.M.mann = key => erste('man:' + key, 'unit:' + key, 'man:' + key.split('+')[0], 'man:wache');
G.M.enemy = key => erste('foe:' + key, 'foe:pluen');
G.M.ally = kind => G.M.ding(kind) || erste('ally:' + kind, 'man:toten', 'man:wache');

// ---------- Laden nach Bedarf ----------
// Je Figur (Schlüssel wie 'wache', 'pluen', 'wache+bogen') zwei Aufträge: 'feld' (alles fürs Schlachtfeld) und 'karte' (großes Modell für die Karten).
// Vor dem Start kommt nur, was gleich zu sehen ist. Alles andere fordert view.js mit hole() an; abgearbeitet wird einzeln, das Dringendste zuerst.
const gruppe = {}, fertig = new Set(), offen = new Map(), imGang = new Set(), gesperrt = new Map(); let melde = null, dran = false, jetzt = 9, liste = false;
// Steht die Figur schon auf dem Feld (Rang 0), wird sie auch mitten in der Schlacht ausgepackt: ein kurzer Ruck statt einer Welle mit der Ersatzfigur
const eilt = () => jetzt === 0 || [...offen.values()].includes(0);
const TITEL = ['wache', 'speer', 'bogen', 'toten', 'glocke', 'pluen']; // stehen auf der Startansicht oder springen für andere ein
async function tu(key, was) {
  const j = was + ':' + key; imGang.add(j); let neu = false, fehlt = false;
  for (const [id, e] of gruppe[key]) {
    if (was === 'karte' && !(e.feld && Q[id] && Q[id] === Q[id + '|feld'])) continue; const vor = Q[id];
    try { await eintrag(id, e, was === 'karte'); neu = true; } catch (x) { if (vor) Q[id] = vor; else { delete Q[id]; fehlt = true; } console.warn('Figur ' + id + ':', x.message); }
  }
  imGang.delete(j); if (fehlt) { gesperrt.set(j, performance.now() + 10000); return; } fertig.add(j); if (neu && melde) melde(key, was); // fehlt sie, fordert view.js sie wieder an: nächster Versuch in 10 Sekunden
}
async function arbeite() {
  if (dran || !melde) return; dran = true;
  while (offen.size) { let j = null, p = 1e9; for (const [k, v] of offen) if (v < p) { p = v; j = k; } offen.delete(j); jetzt = p; const i = j.indexOf(':'); await tu(j.slice(i + 1), j.slice(0, i)); await warte(p < 3 ? 30 : 250); }
  dran = false; jetzt = 9;
}
// rang: 0 steht schon da … 5 irgendwann. Mehrfach anfordern ist erlaubt, es zählt der dringendste Rang
function hole(key, rang = 1, karte = false) {
  if (!gruppe[key]) return;
  for (const [was, r] of karte ? [['feld', rang], ['karte', rang + .5]] : [['feld', rang]]) { const j = was + ':' + key; if (fertig.has(j) || !(r < (offen.has(j) ? offen.get(j) : 1e9)) || imGang.has(j) || gesperrt.get(j) > performance.now()) continue; offen.set(j, r); }
  if (offen.size) arbeite();
}
// true: Das Modell ist noch unterwegs, Bilder und Vorlagen warten darauf
const kommt = key => (liste ? !!gruppe[key] : !G.GLB.fehler && !!(G.def(key) || G.ENEMIES[key])) && !fertig.has('feld:' + key);
// Wer beim Start sofort zu sehen ist: Startansicht, Aufgebot des gespeicherten Runs, Gegner der nächsten zwei Wellen
function anfang() {
  const l = new Set(TITEL); let w = 1; try { const d = JSON.parse(JSON.parse(localStorage.getItem('ahnenwacht.v1' + (G.KOOP > 1 ? '.koop' : ''))).run); (d.pool || []).forEach(k => l.add(k)); w = d.wave || 1; } catch { /* kein Run gespeichert */ }
  for (const i of [w, w + 1]) for (const k in G.WAVES[(i - 1) % G.WAVES.length]) l.add(k); return [...l].filter(k => gruppe[k]);
}
// Ohne Modelle gibt es keine Figuren: sichtbar sagen, woran es liegt
const scheitern = t => { G.GLB.fehler = t; const p = document.createElement('p'); p.setAttribute('role', 'alert'); p.textContent = t; p.style.cssText = 'position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:9999;margin:0;padding:10px 16px;max-width:min(90vw,520px);background:#2a1a12;color:#f4e6bd;border:1px solid #a8743a;border-radius:6px;font:16px/1.4 Georgia,serif'; document.body.append(p); };
G.GLB = { figur, fehler: '', geladen: Q, hole, kommt, namen: () => Object.keys(gruppe), ruhe: () => true, melden(f) { melde = f; arbeite(); }, laden: (async () => {
  await null; if (typeof THREE === 'undefined') return; if (location.protocol === 'file:') return scheitern('Die Figuren lassen sich so nicht laden. Öffnet das Spiel über einen Webserver oder das Artefakt, nicht per Doppelklick auf die Datei.');
  for (let n = 0; ; n++) try {
    const a = await fetch(DIR + 'liste.json', { cache: 'no-cache' }); if (!a.ok) throw Error('liste.json fehlt (' + a.status + ')'); const l = Object.entries((await a.json()).figuren || {}); if (!THREE.GLTFLoader) await script(WURZEL + 'js/lib/GLTFLoader.js');
    for (const [id, e] of l) { const k = id.split(':')[1]; (gruppe[k] || (gruppe[k] = [])).push([id, typeof e === 'string' ? { datei: e } : e]); } liste = true; break;
  } catch (e) { console.warn('Figuren aus assets/figuren:', e.message); if (n >= 3) return scheitern('Die Figuren konnten nicht geladen werden. Prüft die Verbindung und ladet die Seite neu.'); await warte(1500 * (n + 1)); }
  await Promise.all(anfang().map(k => tu(k, 'feld')));
})() };
}
