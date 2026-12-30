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
    starr(e, u, d) { e.nass = 0; const im = wasser(e) || auf('pfuetze', e); for (const x of [e, ...foes(e, 1.9, x => x !== e && nass(x))]) { const t = x.big ? .5 : 1.5; stun(x, 1.5); x.frost = Math.max(x.frost || 0, t); x.kalt = 3; x.nass = 0; hit(x, d * .9, u, KEIN); } fx('spike', { x: e.x, z: e.z, r: 1.7, glow: 1 }); if (im) flaeche('eis', e.x, e.z, 2.1, 6, u, d); },
  };
  // Element el trifft Gegner e mit Grundschaden d. rein = nur die Reaktion, ohne die eigene Wirkung (für Schwüre)
  function trifft(el, e, d, u, rein) {
    if (!e.alive || e.hp <= 0) return; const bereit = !(e.rk > 0), n = nass(e), los = f => { e.rk = 1.6; R[f](e, u, d); };
    if (el === 'feuer') { if (bereit && !e.fly && moor() && wasser(e)) return los('gas'); if (bereit && !e.fly && eisig() && wasser(e) && !auf('pfuetze', e)) return los('bruch'); if (n) return bereit ? los('dampf') : undefined; if (!rein) burn(e, d / 3, 3, u); }
    else if (el === 'blitz') { if (n && bereit) return los('schock'); if (rein) return; let a = e; const l = [e]; for (let i = 0; i < 2; i++) { const x = foes(a, 3.4, x => !l.includes(x)).sort((p, q) => dist(p, a) - dist(q, a))[0]; if (!x) break; fx('kette', { x: a.x, z: a.z, x2: x.x, z2: x.z }); l.push(x); a = x; } for (const x of l) hit(x, d * .7, u, KEIN); }
    else if (el === 'frost') { if (n && bereit) return los('starr'); if (!rein) { slow(e, .6, 2.5); e.kalt = 2.5; } }
    else if (el === 'wasser') { if (e.burn && bereit) return los('dampf'); e.nass = 6; slow(e, .75, 1.5); }
    else if (el === 'wind') { const l = foes(e, 2.8, x => x !== e); fx('boe', { x: e.x, z: e.z, r: 2.8 }); if (e.burn) for (const x of l) burn(x, e.burn.dps, 3, e.burn.src); if (nass(e) && !e.fly) for (const x of l) x.nass = 5; for (const x of [e, ...l]) { hit(x, d * .6, u, KEIN); if (x.alive && u) knock(x, u, 1); } }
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
    feuer(b) { for (const e of um(b, b.r)) if (nass(e)) trifft('feuer', e, b.d, b.u); else burn(e, b.d / 3, 1.5, b.u); },
    lava(b) { for (const e of um(b, b.r)) { hit(e, b.d * .3, b.u, KEIN); slow(e, .5, .6); burn(e, b.d / 4, 2, b.u); } },
    stein(b) { for (const e of um(b, b.r)) slow(e, .35, .5); }, eis(b) { for (const e of um(b, b.r)) slow(e, .5, .5); }, dampf(b) { for (const e of um(b, b.r)) slow(e, .65, .5); }, pfuetze(b) { for (const e of um(b, b.r)) e.nass = Math.max(e.nass || 0, 1); },
  };
  return {
    trifft, lava, welle, flaeche, nass, leeren() { S.boden = []; uhr = 0; },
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
