// Elemente: Feuer, Lava, Blitz, Frost, Wasser und Wind samt ihren Reaktionen mit Gelände und miteinander. Regeln ohne Grafik, geladen vor ausruestung.js
// Quelle sind epische und legendäre Waffen (js/ausruestung.js) und die Schwüre der Elemente (sim.js). Bilder: js/elemente-bild.js
// S.boden = Flächen auf dem Feld: { k, x, z, r, t, ende, d, u }, k: feuer | lava | stein | pfuetze | eis | dampf | welle (wandert). Alles gilt nur in der laufenden Welle.
// Nass ist, wer im Wasser steht (nicht auf Eis), bei Hochwasser im Tal läuft oder getroffen wurde (e.nass = Sekunden)
{
const Math = G.MATH, KEIN = { dot: 1, shared: 1 }, TAKT = .25, MAX = 26;
G.ELEMENTE = {
  feuer: { name: 'Feuer', farbe: 0xff7a2a, umwelt: 'Nasse Gegner verbrüht Dampf. Im Moor explodiert das Gas, auf Eis brechen Gegner ein.' },
  lava: { name: 'Lava', farbe: 0xff4a12, umwelt: 'Im Wasser erstarrt sie zu Fels, an dem Gegner hängen bleiben.' },
  blitz: { name: 'Blitz', farbe: 0x9fc4ff, umwelt: 'Nasse Gegner leiten ihn weiter: Er schockt alle, die mit im Wasser stehen.' },
  frost: { name: 'Frost', farbe: 0x8fd6ff, umwelt: 'Nasse Gegner erstarren sofort, und das Wasser friert zu.' },
  wasser: { name: 'Wasser', farbe: 0x3f9fd0, umwelt: 'Macht Gegner nass. Blitz und Frost wirken dann stärker.' },
  wind: { name: 'Wind', farbe: 0xbfe0d0, umwelt: 'Trägt Feuer und Nässe auf alle Gegner daneben.' },
};
// Kombos: Trifft eine Elementwaffe einen Gegner, den kurz zuvor die Waffe eines ANDEREN Trupps mit einem anderen Element getroffen hat, brechen beide zusammen los.
// Gilt solo wie im Koop, auch zwischen zwei Spielern. Schwüre zählen nicht. Schlüssel: beide Elemente alphabetisch. r = Umkreis, d = Vielfaches des Schadens, boden = [Fläche, Radius, Sekunden], bild = Stöße
G.KOMBOS = {
  ZEIT: 4, PAUSE: 5,
  'blitz+feuer': { name: 'Himmelsbrand', desc: 'Der Blitz setzt alles ringsum in Flammen.', r: 2.6, d: 2, brand: 1, boden: ['feuer', 2, 4], bild: ['donner', 'entfacht'] },
  'blitz+frost': { name: 'Splitterfrost', desc: 'Gefrorene zerspringen und reißen alle daneben mit.', r: 3, d: 3, stun: .8, bild: ['starr', 'schock'] },
  'blitz+lava': { name: 'Weltenriss', desc: 'Der Einschlag reißt die Erde auf.', r: 3, d: 2.5, brand: 1, boden: ['lava', 1.6, 4], bild: ['donner', 'spalt'] },
  'blitz+wasser': { name: 'Gewitterflut', desc: 'Der Strom fährt durch die ganze Flut und betäubt alle darin.', r: 5, d: 2, stun: 1.2, bild: ['donner', 'schock'] },
  'blitz+wind': { name: 'Orkan', desc: 'Der Sturm schleudert Blitze und Gegner davon.', r: 3.6, d: 2, stun: .6, stoss: 1.5, bild: ['boe', 'donner'] },
  'feuer+frost': { name: 'Frostbrand', desc: 'Hitze trifft Eis: Es zerreißt alle ringsum.', r: 2.6, d: 2.8, brand: 1, bild: ['starr', 'entfacht'] },
  'feuer+lava': { name: 'Inferno', desc: 'Ein weiter Kreis steht lange in Flammen.', r: 3, d: 2, brand: 1, boden: ['feuer', 2.6, 6], bild: ['spalt', 'entfacht'] },
  'feuer+wasser': { name: 'Siedende Flut', desc: 'Kochender Dampf verbrüht alle ringsum.', r: 3, d: 2.6, boden: ['dampf', 3, 4], bild: ['dampf'] },
  'feuer+wind': { name: 'Feuersturm', desc: 'Der Wind trägt die Flammen auf alle ringsum.', r: 3.6, d: 2, brand: 1, bild: ['boe', 'entfacht'] },
  'frost+lava': { name: 'Obsidian', desc: 'Die Lava erstarrt um die Füße der Gegner.', r: 2.6, d: 2, stun: 1.8, boden: ['stein', 2.2, 7], bild: ['erstarrt', 'starr'] },
  'frost+wasser': { name: 'Ewiges Eis', desc: 'Die Flut gefriert mit allem, was in ihr steht.', r: 3.2, d: 1.6, stun: 2, eis: 1.6, boden: ['eis', 3, 7], bild: ['starr'] },
  'frost+wind': { name: 'Eissturm', desc: 'Ein Wirbel aus Eis lässt alle ringsum erstarren.', r: 3.6, d: 1.8, stun: 1, eis: 1, bild: ['boe', 'starr'] },
  'lava+wasser': { name: 'Urgewalt', desc: 'Lava und Flut sprengen den Boden.', r: 2.8, d: 2.8, stun: 1, boden: ['stein', 2, 6], bild: ['erstarrt', 'dampf'] },
  'lava+wind': { name: 'Ascheregen', desc: 'Glühende Asche geht auf alle ringsum nieder.', r: 3.6, d: 1.8, brand: 1, bild: ['boe', 'spalt'] },
  'wasser+wind': { name: 'Sturmsee', desc: 'Die Böe peitscht die Flut auf und wirft alle zurück.', r: 3.6, d: 1.8, nass: 1, stoss: 2, bild: ['boe', 'dampf'] },
};
G.kombo = (a, b) => a && b && a !== b ? G.KOMBOS[[a, b].sort().join('+')] || null : null;
G.ELEMENTE_NEU = X => {
  const { S, C, fx, hit, burn, slow, stun, foes, dist, knock } = X; let uhr = 0;
  const eisig = () => !!(G.ORTE && G.ORTE[G.ORT] && G.ORTE[G.ORT].eis), moor = () => G.ORT === 'sumpf';
  const auf = (k, p) => S.boden.some(b => b.k === k && dist(b, p) <= b.r), wasser = p => G.inWater(p.x, p.z);
  const flut = p => S.weg === 'w_flut' && G.height(p.x, p.z) < C.TERRAIN.HILL;
  const nass = e => !e.fly && !auf('eis', e) && (e.nass > 0 || wasser(e) && !eisig() || flut(e) || auf('pfuetze', e));
  // Neue Fläche; liegt dort schon eine gleiche, wird sie nur aufgefrischt
  function flaeche(k, x, z, r, ende, u, d) {
    const da = S.boden.find(b => b.k === k && k !== 'welle' && Math.hypot(b.x - x, b.z - z) < r * .6); if (da) { da.ende = Math.max(da.ende, da.t + ende); da.r = Math.max(da.r, r); da.d = Math.max(da.d, d); return da; }
    if (S.boden.length >= MAX) S.boden.shift(); const b = { k, x, z, r, t: 0, ende, u, d }; S.boden.push(b); return b;
  }
  const um = (p, r) => foes(p, r, x => !x.fly);
  const R = {
    dampf(e, u, d) { e.nass = 0; e.burn = null; fx('dampf', { x: e.x, z: e.z, r: 2 }); flaeche('dampf', e.x, e.z, 2, 2.2, u, d); for (const x of foes(e, 2)) hit(x, d * 1.3, u, KEIN); },
    gas(e, u, d) { fx('gas', { x: e.x, z: e.z, r: 2.8 }); for (const x of foes(e, 2.8)) { hit(x, d * 2, u, KEIN); burn(x, d * .3, 3, u); } },
    bruch(e, u, d) { fx('eisbruch', { x: e.x, z: e.z, r: 1.9 }); flaeche('pfuetze', e.x, e.z, 1.9, 7, u, d); for (const x of um(e, 1.9)) { hit(x, d, u, KEIN); stun(x, 1.2); x.nass = 5; } },
    // läuft von einem Nassen zum nächsten, solange sie nah genug stehen
    schock(e, u, d) {
      const l = [e], n = foes(e, 9, x => x !== e && nass(x)).sort((a, b) => dist(a, e) - dist(b, e)); for (let i = 0; i < l.length && l.length < 14; i++) for (const x of n) if (l.length < 14 && !l.includes(x) && dist(x, l[i]) < 3.2) { l.push(x); fx('kette', { x: l[i].x, z: l[i].z, x2: x.x, z2: x.z }); }
      let r = 1.2; for (const x of l) r = Math.max(r, dist(x, e) + .8); fx('schock', { x: e.x, z: e.z, r: Math.min(5, r) }); for (const x of l) { hit(x, d * 1.4, u, KEIN); stun(x, .7); }
    },
    starr(e, u, d) { e.nass = 0; const im = wasser(e) || auf('pfuetze', e); for (const x of [e, ...foes(e, 1.9, x => x !== e && nass(x))]) { const t = x.big ? .5 : 1.5; stun(x, 1.5); x.frost = Math.max(x.frost || 0, t); x.kalt = 3; x.nass = 0; hit(x, d * .9, u, KEIN); } fx('starr', { x: e.x, z: e.z, r: 1.9 }); if (im) flaeche('eis', e.x, e.z, 2.1, 6, u, d); },
  };
  let pause = {};
  function spur(el, e, d, u) {
    if (!u || !u.ding || G.DING.element(u.ding) !== el || !e.alive) return; const s = e.spur, alt = s && s.bis > S.time;
    if (!alt || s.el === el || s.u === u) { e.spur = { el, u, d, bis: S.time + G.KOMBOS.ZEIT }; return; }
    const K = G.kombo(s.el, el); if (S.time < (pause[K.name] || 0)) return; pause[K.name] = S.time + G.KOMBOS.PAUSE; e.spur = null; const w = Math.max(d, s.d), { x, z } = e;
    for (const t of K.bild) fx(t, { x, z, r: t === 'spalt' || t === 'erstarrt' || t === 'entfacht' ? Math.min(2.2, K.r) : K.r }); fx('kombo', { x, z, name: K.name, a: s.el, b: el }); if (K.boden) flaeche(K.boden[0], x, z, K.boden[1], K.boden[2], u, w);
    for (const q of foes(e, K.r)) { hit(q, w * K.d, u, KEIN); if (!q.alive) continue; if (K.brand) burn(q, w * .3, 3, u); if (K.nass && !q.fly) q.nass = 5; if (K.eis) { q.frost = Math.max(q.frost || 0, q.big ? K.eis / 3 : K.eis); q.kalt = 3; } if (K.stun) stun(q, K.stun); if (K.stoss) knock(q, u, K.stoss); }
  }
  // Element el trifft Gegner e mit Grundschaden d. rein = nur die Reaktion, ohne die eigene Wirkung (für Schwüre)
  function trifft(el, e, d, u, rein) {
    if (!e.alive || e.hp <= 0) return; spur(el, e, d, u); if (!e.alive || e.hp <= 0) return; const bereit = !(e.rk > 0), n = nass(e), los = f => { e.rk = 1.6; R[f](e, u, d); };
    if (el === 'feuer') { if (bereit && !e.fly && moor() && wasser(e)) return los('gas'); if (bereit && !e.fly && eisig() && wasser(e) && !auf('pfuetze', e)) return los('bruch'); if (n) return bereit ? los('dampf') : undefined; if (!rein) burn(e, d / 3, 3, u); }
    else if (el === 'blitz') { if (n && bereit) return los('schock'); if (rein) return; let a = e; const l = [e]; for (let i = 0; i < 2; i++) { const x = foes(a, 3.4, x => !l.includes(x)).sort((p, q) => dist(p, a) - dist(q, a))[0]; if (!x) break; fx('kette', { x: a.x, z: a.z, x2: x.x, z2: x.z }); l.push(x); a = x; } for (const x of l) hit(x, d * .7, u, KEIN); }
    else if (el === 'frost') { if (n && bereit) return los('starr'); if (!rein) { slow(e, .6, 2.5); e.kalt = 2.5; } }
    else if (el === 'wasser') { if (e.burn && bereit) return los('dampf'); e.nass = 6; slow(e, .75, 1.5); }
    else if (el === 'wind') { const l = foes(e, 2.8, x => x !== e); fx('boe', { x: e.x, z: e.z, r: 2.8 }); if (e.burn) for (const x of l) burn(x, e.burn.dps, 3, e.burn.src); if (nass(e) && !e.fly) for (const x of l) x.nass = 5; for (const x of [e, ...l]) { if (x !== e) spur('wind', x, d, u); hit(x, d * .6, u, KEIN); if (x.alive && u) knock(x, u, 1); } }
  }
  // Lava auf den Boden; im Wasser wird daraus sofort Fels
  function lava(x, z, r, ende, u, d) {
    if (x < .3 || z < .3 || x > C.W - 1 || z > C.H - .3 || G.blocked(x | 0, z | 0)) return; const p = { x, z };
    if (wasser(p) && !eisig() || auf('pfuetze', p)) { fx('erstarrt', { x, z, r }); flaeche('stein', x, z, r, ende + 2, u, d); for (const e of um(p, r + .4)) { hit(e, d, u, KEIN); stun(e, .8); } return; }
    if (eisig() && wasser(p)) fx('dampf', { x, z, r: 1.6 }); if (moor() && G.waterDist && G.waterDist(x, z) < 1.4) fx('gas', { x, z, r: 2 }); fx('spalt', { x, z, r }); flaeche('lava', x, z, r, ende, u, d);
  }
  // Flutwelle von u zum Ziel t: wandert weit, spült weg, macht nass
  function welle(u, t, r, weit, d) { const m = dist(u, t) || 1; Object.assign(flaeche('welle', u.x, u.z, r, weit / 5, u, d), { dx: (t.x - u.x) / m * 5, dz: (t.z - u.z) / m * 5, hat: [] }); fx('flut', { x: u.x, z: u.z, r }); }
  const TICK = {
    feuer(b) { for (const e of um(b, b.r)) if (nass(e)) trifft('feuer', e, b.d, b.u); else { spur('feuer', e, b.d, b.u); burn(e, b.d / 3, 1.5, b.u); } },
    lava(b) { for (const e of um(b, b.r)) { spur('lava', e, b.d, b.u); hit(e, b.d * .3, b.u, KEIN); slow(e, .5, .6); burn(e, b.d / 4, 2, b.u); } },
    stein(b) { for (const e of um(b, b.r)) slow(e, .35, .5); }, eis(b) { for (const e of um(b, b.r)) slow(e, .5, .5); }, dampf(b) { for (const e of um(b, b.r)) slow(e, .65, .5); }, pfuetze(b) { for (const e of um(b, b.r)) e.nass = Math.max(e.nass || 0, 1); },
  };
  return {
    trifft, lava, welle, flaeche, nass, leeren() { S.boden = []; uhr = 0; pause = {}; },
    bereit(u, sek) { if (S.time < (u.elT || 0)) return false; u.elT = S.time + sek; return true; },
    step(dt) {
      for (const e of S.enemies) { if (e.rk > 0) e.rk -= dt; if (e.nass > 0) e.nass -= dt; } if (!S.boden.length) return; uhr += dt; const takt = uhr >= TAKT; if (takt) uhr -= TAKT;
      for (const b of [...S.boden]) {
        b.t += dt; if (b.k === 'welle') {
          b.x += b.dx * dt; b.z += b.dz * dt; for (const e of um(b, b.r)) if (!b.hat.includes(e.id)) { b.hat.push(e.id); hit(e, b.d, b.u, KEIN); if (e.alive) { trifft('wasser', e, b.d, b.u); knock(e, b.u, 1.6); } }
          for (const l of S.boden) if (l.k === 'lava' && dist(l, b) < b.r + l.r * .5) { l.k = 'stein'; l.ende = l.t + 5; fx('erstarrt', { x: l.x, z: l.z, r: l.r }); } else if (l.k === 'feuer' && dist(l, b) < b.r + l.r * .5) { l.ende = l.t; fx('dampf', { x: l.x, z: l.z, r: l.r }); }
        } else if (takt) TICK[b.k](b);
      }
      S.boden = S.boden.filter(b => b.t < b.ende);
    },
  };
};
}
