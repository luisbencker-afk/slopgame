// Drei Heere für die Schauplätze Winter, Sumpf und Ruinen: Gegner, Wellen, Texte und ihre Regeln. Geladen nach data.js, vor kampf-neu.js.
// Ein Heer mit Feld ort kommt nur dort vor (G.ORT), eines ohne nur im Wald. G.HEERE_NEU(X) wird von kampf-neu.js eingehängt und zeichnet nichts.
// Alles hier gilt nur innerhalb einer Welle und beginnt mit jeder Welle neu, darum steht nichts davon im Spielstand.
// Felder der Gegner: trupp Männer je Haufen im Bild · kaelte Sekunden Klammheit für Getroffene · sprung setzt einmal über die Front · gift hinterlässt eine Lache
//   sog heilt sich um diesen Anteil des Schadens · zerfall wird beim Tod zu zwei davon · segen stärkt andere · eigen: hat eine Regel in eigen() · zeichen Vorzeichen
// Zustände: u.kalt (greift langsamer an), u.frost (eingefroren), e.ziele (wen die Winterwitwe einfriert), e.graeber (Nester der Moorbrut), S.lachen { x, z, r, t }, S.brocken { x, z, x2, z2, t, dur }
{
Object.assign(G.ENEMIES, {
  frostg:   { name: 'Frostgänger', hp: 205, dmg: 21, int: 1.5, spd: .86, siege: 16, color: 0x6f8494, scale: 1.1, armor: 2, ort: 'winter', trupp: 16, kaelte: 3, zeichen: 'Schritte knirschen im Harsch' },
  luchs:    { name: 'Eisluchs', hp: 90, dmg: 17, int: .75, spd: 2.5, siege: 9, color: 0x8d949c, scale: 1, beast: 1, ort: 'winter', trupp: 14, sprung: 1, eigen: 1, zeichen: 'Fauchen zwischen den Schneewehen' },
  witwe:    { name: 'Die Winterwitwe', hp: 1080, dmg: 40, int: 1.7, spd: .88, siege: 100, color: 0x8fa3b4, scale: 2.5, big: 1, boss: 1, armor: 3, ort: 'winter', calls: 'frostg', selbst: 'sie selbst', kaelte: 2, zeichen: 'Ein Klagelied, und jedes Feuer brennt kleiner' },
  leiche:   { name: 'Moorleiche', hp: 158, dmg: 20, int: 1.25, spd: 1.02, siege: 14, color: 0x4d4a32, scale: 1, ort: 'sumpf', trupp: 20, gift: 1, zeichen: 'Blasen steigen aus dem Moor' },
  unke:     { name: 'Blutunke', hp: 128, dmg: 19, int: 1.1, spd: 1.55, siege: 11, color: 0x5a5a38, scale: 1, beast: 1, ort: 'sumpf', trupp: 11, sog: .8, zeichen: 'Dumpfe Rufe aus dem Schilf' },
  hydra:    { name: 'Die Dreizüngige', hp: 1150, dmg: 40, int: 1.4, spd: .85, siege: 100, color: 0x47543f, scale: 2.4, big: 1, boss: 1, armor: 2, beast: 1, ort: 'sumpf', calls: 'unke', selbst: 'sie selbst', zeichen: 'Drei Stimmen zischen denselben Namen' },
  steinw:   { name: 'Steinwächter', hp: 170, dmg: 23, int: 1.6, spd: .84, siege: 20, color: 0x77746a, scale: 1.15, armor: 6, ort: 'ruinen', trupp: 9, zerfall: 'brocken', zeichen: 'Alte Mauern knirschen' },
  brocken:  { name: 'Brocken', hp: 50, dmg: 9, int: 1.1, spd: 1.25, siege: 6, color: 0x77746a, scale: .8, armor: 3, ort: 'ruinen', trupp: 7 },
  priester: { name: 'Aschepriester', hp: 112, dmg: 15, int: 2, spd: 1.02, siege: 10, color: 0x5a4a44, scale: 1.05, range: 4.2, ort: 'ruinen', trupp: 6, segen: 1, eigen: 1, zeichen: 'Asche fällt ohne Feuer' },
  mauerlos: { name: 'Der König ohne Mauern', hp: 1000, dmg: 44, int: 1.8, spd: .86, siege: 100, color: 0x6b655a, scale: 2.4, big: 1, boss: 1, armor: 5, ort: 'ruinen', calls: 'steinw', zeichen: 'Steine rollen bergauf' },
});
Object.assign(G.SCHWUR.SOLD, { frostg: 2, steinw: 2, priester: 2 });

// kam: Satzteile für die Sage der Chronik
Object.assign(G.HEERE, {
  winter: { ort: 'winter', name: 'Die Weiße Schar', boss: 'witwe', desc: 'Frostgänger lassen eure Trupps erstarren, Luchse setzen über die Front hinweg. Schützt eure Schützen.', fall: 'Die Winterwitwe liegt vor euren Mauern.', kam: ['zog gegen eure Mauern', 'kam mit dem ersten Schnee', 'trat lautlos aus dem Schneetreiben'], waves: [
    { frostg: 2, pluen: 1 }, { frostg: 2, luchs: 2 }, { frostg: 2, luchs: 2, schuetz: 1 }, { frostg: 3, luchs: 3 }, { koloss: 1, frostg: 2, luchs: 3 },
    { frostg: 4, luchs: 4, wolf: 1 }, { frostg: 5, luchs: 4 }, { koloss: 1, luchs: 5, frostg: 4 }, { koloss: 2, frostg: 4, luchs: 4 }, { witwe: 1, frostg: 4, luchs: 4 }] },
  sumpf: { ort: 'sumpf', name: 'Die Moorbrut', boss: 'hydra', desc: 'Moorleichen hinterlassen giftige Lachen, Blutunken trinken sich gesund. Tötet schnell und haltet Abstand.', fall: 'Die Dreizüngige liegt vor euren Mauern.', kam: ['kroch gegen eure Mauern', 'stieg mit dem Nebel aus dem Moor', 'kam lautlos durch das Schilf'], waves: [
    { leiche: 2, pluen: 1 }, { leiche: 2, unke: 1 }, { leiche: 3, unke: 2 }, { leiche: 3, unke: 2, kraehe: 2 }, { koloss: 1, leiche: 3, unke: 1 },
    { leiche: 5, unke: 3 }, { leiche: 5, unke: 4 }, { koloss: 1, leiche: 5, unke: 4 }, { koloss: 2, leiche: 4, unke: 4 }, { hydra: 1, leiche: 5, unke: 3 }] },
  ruinen: { ort: 'ruinen', name: 'Die Steinerne Garde', boss: 'mauerlos', desc: 'Schwer gerüstete Wächter zerfallen in Brocken, Aschepriester heilen sie. Die Priester müssen zuerst fallen.', fall: 'Der König ohne Mauern liegt vor den euren.', kam: ['zog gegen eure Mauern', 'erhob sich aus dem Schutt', 'kam aus dem Staub der alten Stadt'], waves: [
    { steinw: 1, pluen: 1 }, { steinw: 1, wieder: 2 }, { steinw: 2, priester: 1 }, { steinw: 2, wieder: 1, priester: 1 }, { koloss: 1, steinw: 2, wieder: 2 },
    { steinw: 3, priester: 1, wieder: 2 }, { steinw: 3, priester: 2, wieder: 3 }, { steinw: 4, priester: 2, wieder: 2 }, { koloss: 2, steinw: 3, priester: 2 }, { mauerlos: 1, steinw: 3, priester: 1, wieder: 2 }] },
});
// Heere, die am Schauplatz dieses Runs vorkommen
G.HEERE_HIER = () => { const o = G.ORT || 'wald', l = Object.keys(G.HEERE).filter(k => (G.HEERE[k].ort || 'wald') === o); return l.length ? l : Object.keys(G.HEERE).filter(k => !G.HEERE[k].ort); };

// Zweite Phase der drei Anführer, Aufbau wie in data.js
Object.assign(G.BOSS, {
  witwe: { RUF: 3, ZAHL: 3, R: 12, DAUER: 5, text: 'Die Winterwitwe singt. Schützt die Trupps im Eiskreis mit dem Schildwall!' },
  hydra: { RUF: 2.8, ZAHL: 4, LEBEN: .7, text: 'Die Dreizüngige weckt ihre Brut!' },
  mauerlos: { RUF: 2.6, ALLE: 3.6, FLUG: 1.5, DMG: 4, text: 'Der König ohne Mauern beschießt die Burg!' }, // wirft alle ALLE Sekunden, bis er fällt
});
G.SONDER = {
  KALT: .35,                                  // so viel langsamer greifen Klamme an
  LACHE: { R: 1.8, T: 6, DMG: 5, TAKT: .5 },  // Schaden je Takt, wächst wie der Schaden der Gegner
  SPRUNG: { WEIT: 2.9, RUHE: .5 },
  SEGEN: { ALLE: 3, R: 5, ZAHL: 4, HEILT: .09, GROSS: .03, EIFER: .3 }, // EIFER: so viel schneller greifen Gesegnete an
};

G.HEERE_NEU = X => {
  const { S, C, fx, hurt, later, dist, P, out, frei, beim, schutz } = X, W = G.SONDER; S.lachen = []; S.brocken = [];
  const leeren = () => { S.lachen = []; S.brocken = []; };
  // Ein Gegner hat getroffen; u ist ein Trupp oder ein Verbündeter
  const traf = (u, n, e) => {
    if (e.kaelte && u.unit) u.kalt = Math.max(u.kalt || 0, e.kaelte);
    if (e.sog && e.alive && e.hp < e.maxHp) { e.hp = G.MATH.min(e.maxHp, e.hp + n * e.sog); fx('sog', { x: u.x, z: u.z, x2: e.x, z2: e.z }); }
  };
  const fiel = e => {
    if (e.gift) { S.lachen.push({ x: e.x, z: e.z, r: W.LACHE.R, t: W.LACHE.T, takt: W.LACHE.TAKT, dmg: W.LACHE.DMG * G.waveDmg(S.wave, S.ziel) }); if (S.lachen.length > 24) S.lachen.shift(); fx('lache', { x: e.x, z: e.z, r: W.LACHE.R }); }
    if (e.zerfall) { fx('zerfall', { x: e.x, z: e.z }); for (const s of [-.55, .55]) { const [a, b] = G.outward(e.x, e.z), p = { x: e.x - b * s, z: e.z + a * s }, q = frei(p) ? p : e; S.spawn(e.zerfall, q.x, q.z, e.side).flow = e.flow; } }
  };
  // Aus stepEnemy, nur für Gegner mit eigen: true, wenn er in diesem Schritt nichts weiter tut
  const eigen = (e, dt) => {
    if (e.segen) {
      e.seg = (e.seg === undefined ? 1.5 : e.seg) - dt; if (e.seg > 0) return false; e.seg = W.SEGEN.ALLE;
      const l = S.enemies.filter(o => o.alive && o !== e && !o.segen && dist(o, e) <= W.SEGEN.R).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp).slice(0, W.SEGEN.ZAHL); if (!l.length) return false;
      for (const o of l) { o.hp = G.MATH.min(o.maxHp, o.hp + o.maxHp * (o.big ? W.SEGEN.GROSS : W.SEGEN.HEILT)); o.eifer = W.SEGEN.ALLE + .2; fx('segnen', { x: e.x, z: e.z, x2: o.x, z2: o.z }); } e.anim = .3; return false;
    }
    if (e.sprung && !e.wild && !(e.root > 0)) { // sobald ihn ein Trupp aufhält, der im Nahkampf steht
      const t = e.bump || e.tgt; if (!t || !t.alive || dist(t, e) > 2.4 || t.unit && t.s.kind !== 'melee') return false;
      for (const w of [W.SPRUNG.WEIT, W.SPRUNG.WEIT + .8, W.SPRUNG.WEIT - .6]) for (const q of [0, 1.2, -1.2]) {
        const [a, b] = G.outward(t.x, t.z), p = { x: t.x - a * w - b * q, z: t.z - b * w + a * q }; if (!frei(p) || P(p) > 21.5 || [...S.units, ...S.allies].some(o => o.alive && !o.out && dist(o, p) < C.TOUCH)) continue;
        fx('satz', { x: e.x, z: e.z, x2: p.x, z2: p.z }); e.x = p.x; e.z = p.z; e.sprung = 0; e.bump = e.tgt = null; e.cd = W.SPRUNG.RUHE; return true;
      }
    }
    return false;
  };
  // Zweite Phase, eingehängt in PHASE (kampf-neu.js)
  const PHASE = {
    // Wen es trifft, steht schon mit dem Ruf fest: die nächsten Trupps. Der Schildwall bewahrt davor
    witwe: {
      ruf: (e, B) => { e.ziele = S.units.filter(u => u.alive && dist(u, e) <= B.R).sort((a, b) => dist(a, e) - dist(b, e) || a.c - b.c || a.r - b.r).slice(0, B.ZAHL); },
      tu: (e, B) => { for (const u of e.ziele) { if (!u.alive) continue; if (schutz(u) < 1) { fx('eisbruch', { x: u.x, z: u.z }); fx('proc', { x: u.x, z: u.z, text: 'Der Wall hält!' }); continue; } u.frost = B.DAUER; fx('eisbann', { x: u.x, z: u.z }); } e.ziele = null; },
    },
    hydra: {
      ruf: (e, B) => { e.graeber = []; for (let i = 0; i < B.ZAHL; i++) e.graeber.push(beim(e, i, B.ZAHL)); },
      tu: (e, B) => { for (const g of e.graeber) { const n = S.spawn('unke', g.x, g.z, e.side); n.hp *= B.LEBEN; fx('brut', { x: g.x, z: g.z }); } e.graeber = null; },
    },
    mauerlos: { tu: e => { e.wurf = .4; } },
  };
  const werfen = e => {
    const B = G.BOSS.mauerlos, g = G.KOOP ? G.GATES[e.side] : G.GATE, q = { x: e.x, z: e.z, x2: g.x, z2: g.z, t: 0, dur: B.FLUG }; S.brocken.push(q); e.anim = .3; fx('mauerwurf', { x: e.x, z: e.z });
    later(B.FLUG, () => { S.brocken = S.brocken.filter(o => o !== q); fx('mauertreffer', { x: g.x, z: g.z }); if (S.gateT > 0) return; S.castle = G.MATH.max(0, S.castle - B.DMG); S.leaked += B.DMG; fx('castle', { x: G.KOOP ? g.x : undefined, z: g.z, n: B.DMG, side: e.side, key: e.key }); });
  };
  const step = dt => {
    for (const u of S.units) if (u.kalt > 0) { u.kalt -= dt; u.cd += dt * W.KALT; }
    for (const q of S.brocken) q.t += dt;
    for (const e of S.enemies) { if (e.eifer > 0) { e.eifer -= dt; if (e.alive && !(e.stun > 0)) e.cd -= dt * W.SEGEN.EIFER; } if (e.wurf > 0 && e.alive && !(e.stun > 0) && (e.wurf -= dt) <= 0) { e.wurf = G.BOSS.mauerlos.ALLE; werfen(e); } }
    if (S.lachen.length) {
      for (const q of S.lachen) { q.t -= dt; if ((q.takt -= dt) > 0) continue; q.takt += W.LACHE.TAKT; for (const u of [...S.units, ...S.allies]) if (u.alive && dist(u, q) <= q.r) hurt(u, q.dmg, null); }
      S.lachen = S.lachen.filter(q => q.t > 0);
    }
  };
  return { leeren, step, traf, fiel, eigen, PHASE };
};
}
