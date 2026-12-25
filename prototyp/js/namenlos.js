// Das Rätsel um den Namenlosen und die elfte Nacht: Werte, Texte und Regeln. Zeichnet nichts, speichert nichts (das tun namenlos-bild.js und chronik.js).
// Geladen nach heere-neu.js, vor kampf-neu.js. G.NAMENLOS_NEU(X) wird dort eingehängt.
// S.nacht: 0 nie gerufen · 1 läuft (Welle 11) · 2 überstanden. Steht im Spielstand und im Fingerabdruck, fehlt in Ständen ohne Nacht.
// Die Regeln prüfen nicht, ob jemand den Namen kennt. Wer sie anbieten darf, entscheidet nur die Oberfläche (chronik.js).
{
// Bei jedem Ahnen liegt ein Buchstabe. platz: Stelle im Namen
G.NAME = {
  WORT: 'EBERHART', AB: 7,
  namenlos:  { platz: 0, satz: 'Ihr habt mir lange gedient. Nun sagt mir, wem.' },
  balduin:   { platz: 1, satz: 'Ich habe das Tor zugemauert, als er noch draußen stand.' },
  isolde:    { platz: 2, satz: 'Vom Turm sah ich den letzten Baum fallen. Ich kannte den Mann mit der Axt.' },
  kunibert:  { platz: 3, satz: 'Ich ritt nicht hinaus, um zu kämpfen. Ich wollte ihn heimholen.' },
  mechthild: { platz: 4, satz: 'Meine Burg brannte drei Tage. Es war gutes Holz. Es war seins.' },
  walburga:  { platz: 5, satz: 'Vierzig Jahre stand ich am Tor. Ich habe nie gesagt, dass ich nach innen sah.' },
  knut:      { platz: 6, satz: 'Er zahlte mir jeden Baum einzeln. Beim letzten wollte ich kein Gold mehr.' },
  zwilling:  { platz: 7, satz: 'Einer von uns wollte seinen Namen sagen. Der andere war schneller.' },
};
G.NAME.AHNEN = Object.keys(G.NAME).filter(k => G.NAME[k].satz).sort((a, b) => G.NAME[a].platz - G.NAME[b].platz);

// ort 'nacht': kommt in keinem Heer, nicht im Endlos-Modus und nicht auf dem Übungsplatz vor. nacht: Anführer der elften Nacht, erreicht er das Tor, fällt die Burg
Object.assign(G.ENEMIES, {
  schemen:  { name: 'Der Namenlose', hp: 1440, dmg: 48, int: 1.8, spd: .82, siege: 999, color: 0x2c2a33, scale: 2.2, big: 1, boss: 1, nacht: 1, folgt: 'eberhart', armor: 4, ort: 'nacht', zeichen: 'Kein Laut im Wald. Euer Schatten steht falsch' },
  eberhart: { name: 'Der erste Burgherr', hp: 1690, dmg: 53, int: 1.7, spd: .8, siege: 999, color: 0x3a3330, scale: 2.4, big: 1, boss: 1, nacht: 1, armor: 4, ort: 'nacht' },
  nachhall: { name: 'Eure Gefallenen', hp: 150, dmg: 20, int: 1.3, spd: 1.05, siege: 10, color: 0x23212a, scale: 1, armor: 1, ort: 'nacht', trupp: 9 },
});
const RUF = 2.4;
Object.assign(G.BOSS, { schemen: { RUF, ohne: 1, text: '' }, eberhart: { RUF, ohne: 1, text: '' } }); // ohne: keine Marke im Lebensbalken, die Phasen sind zwei Gestalten
G.NACHT = {
  WELLE: { schemen: 1, wieder: 3, nachhall: 2 }, // je Seite
  BURG: 20, RAGE: 110, // so viele Leben gewinnt die Burg vor der Nacht zurück; ab dieser Sekunde drehen die Gegner durch
  ALLE: 4.2, SICHT: 9, WERDEN: 4.2, ENDE: 5.2, // Pause zwischen zwei Schwüren; so nah muss ein Trupp stehen; Dauer der Verwandlung und des Endes
  // Schaden als Vielfaches seines eigenen Schlags
  SCHATTEN: { ZAHL: 3 }, BEBEN: { R: 4.4, DMG: .75, STARR: 1.2 }, FROST: { ZAHL: 2, DAUER: 3.5 }, RIESE: { DMG: 2.6 }, FEUER: { ZAHL: 3, R: 1.7, T: 4.5, TAKT: .5, DMG: .16 },
  WACHE: { R: 8, T: 7 }, GEIZ: { ZAHL: 3, DMG: .7, HEILT: .5 }, BLITZ: { ZAHL: 5, WEIT: 4.6, DMG: 1.3, WENIGER: .8 },
  AXT: { LANG: 9.5, BREIT: 1.15, DMG: 1.5 }, WURZEL: { ZAHL: 3, R: 1.6, DMG: .9, STARR: 1.6 }, KAHL: { R: 3.6, DMG: 1.2 }, WUT: .35, SCHNELL: .65, // unter WUT des Lebens folgen seine Schläge schneller
};
// Was der Schatten ankündigt: der Schwur und was dagegen hilft. Die Reihenfolge ist die der Buchstaben
const SPRUCH = {
  namenlos: 'Eure Gefallenen stehen auf, gegen euch!', balduin: 'Die Erde bebt! Schildwall auf die Front!', isolde: 'Eis greift nach zwei Trupps. Der Schildwall hält es ab!', kunibert: 'Er wächst und holt aus. Schützt den Trupp im Kreis!',
  mechthild: 'Der Boden fängt Feuer!', walburga: 'Wer jetzt bei ihm fällt, steht noch einmal auf.', knut: 'Er nimmt sich euer Leben!', zwilling: 'Ein Blitz, der von Trupp zu Trupp springt!',
  axt: 'Die Axt vom letzten Baum! Schützt die Schneise!', toten: 'Schatten und Wald stehen mit ihm auf!', kahl: 'Kahlschlag! Rings um ihn fällt alles.', wurzel: 'Wurzeln brechen aus dem Boden!',
};
const FOLGE = ['axt', 'toten', 'kahl', 'wurzel'];

G.NAMENLOS_NEU = X => {
  const { S, C, fx, hit, hurt, dist, frei, beim, schutz } = X, Math = G.MATH, W = G.NACHT; let gefallen = 0, tote = [];
  S.brand = []; const leeren = () => { S.brand = []; gefallen = 0; tote = []; };
  const ziele = (e, r) => S.units.filter(u => u.alive && dist(u, e) <= r).sort((a, b) => dist(a, e) - dist(b, e) || a.c - b.c || a.r - b.r);
  const alle = () => [...S.units, ...S.allies].filter(u => u.alive);
  const marke = (u, r) => ({ x: u.x, z: u.z, r }), im = (u, m) => dist(u, m) <= m.r;
  const starr = (u, t) => { if (u.unit) u.cd = Math.max(u.cd, 0) + t; }; // aus dem Tritt gebracht
  // Schatten stehen dort auf, wo eure Trupps fielen, sonst bei ihm
  const graeber = (e, n) => { const l = S.units.filter(u => !u.alive && !tote.includes(u) && dist(u, e) < 14).sort((a, b) => dist(a, e) - dist(b, e) || a.c - b.c || a.r - b.r).slice(0, n); tote.push(...l); const g = l.map(u => ({ x: u.x, z: u.z, r: 1 })).filter(frei); while (g.length < n) g.push({ ...beim(e, g.length, n), r: 1 }); return g; };
  const wecken = e => { for (const g of e.marken) { S.spawn('nachhall', g.x, g.z, e.side); fx('nachhall', { x: g.x, z: g.z }); } };
  const kreis = (e, B) => { for (const m of e.marken) for (const u of alle()) if (im(u, m)) { hurt(u, e.dmg * B.DMG, null); if (B.STARR) starr(u, B.STARR); } };
  // ruf legt fest, wen oder was es trifft (e.marken, sichtbar), tu führt es RUF Sekunden später aus
  const EID = {
    namenlos: { ruf: e => graeber(e, W.SCHATTEN.ZAHL), tu: wecken },
    balduin: { ruf: e => [marke(e, W.BEBEN.R)], tu: e => { kreis(e, W.BEBEN); fx('blast', { x: e.x, z: e.z, r: W.BEBEN.R, color: 0x7a624a, dirt: 1, big: 1 }); fx('spike', { x: e.x, z: e.z, r: 3.2, flag: 1 }); } },
    isolde: { ruf: e => ziele(e, W.SICHT).slice(0, W.FROST.ZAHL).map(u => ({ ...marke(u, 1.3), u })), tu: e => { for (const { u } of e.marken) { if (!u.alive) continue; if (schutz(u) < 1) { fx('eisbruch', { x: u.x, z: u.z }); fx('proc', { x: u.x, z: u.z, text: 'Der Wall hält!' }); continue; } u.frost = W.FROST.DAUER; fx('eisbann', { x: u.x, z: u.z }); } } },
    kunibert: { ruf: e => ziele(e, W.SICHT).sort((a, b) => b.hp - a.hp).slice(0, 1).map(u => ({ ...marke(u, 1.7), u })), tu: e => { for (const m of e.marken) { if (m.u.alive) hurt(m.u, e.dmg * W.RIESE.DMG, null); fx('blast', { x: m.x, z: m.z, r: 2, color: 0x8a7a5a, dirt: 1, big: 1 }); } e.anim = .3; } },
    mechthild: { ruf: e => ziele(e, W.SICHT).slice(0, W.FEUER.ZAHL).map(u => marke(u, W.FEUER.R)), tu: e => { for (const m of e.marken) { S.brand.push({ ...m, t: W.FEUER.T, takt: 0, dmg: e.dmg * W.FEUER.DMG }); fx('blast', { x: m.x, z: m.z, r: m.r, color: 0xe2642a }); } } },
    walburga: { ruf: e => [marke(e, W.WACHE.R)], tu: e => { if (!S.enemies.some(o => o.alive && !o.big && !o.fly && dist(o, e) <= W.WACHE.R)) for (let i = 0; i < 2; i++) { const p = beim(e, i, 2); S.spawn('nachhall', p.x, p.z, e.side); fx('nachhall', p); } /* allein ruft er sich zwei */ for (const o of S.enemies) if (o.alive && !o.big && !o.fly && dist(o, e) <= W.WACHE.R) { o.revive = 1; o.wach = W.WACHE.T; fx('nachwache', { x: o.x, z: o.z }); } } },
    knut: { ruf: e => ziele(e, W.SICHT).slice(0, W.GEIZ.ZAHL).map(u => ({ ...marke(u, 1.2), u })), tu: e => { for (const { u } of e.marken) { if (!u.alive) continue; const vor = u.hp; hurt(u, e.dmg * W.GEIZ.DMG, null); e.hp = Math.min(e.maxHp, e.hp + Math.max(0, vor - u.hp) * W.GEIZ.HEILT); fx('sog', { x: u.x, z: u.z, x2: e.x, z2: e.z }); fx('soul', { x: u.x, z: u.z, x2: e.x, z2: e.z }); } } },
    zwilling: { ruf: e => { const o = []; let cur = e, w = W.SICHT; while (o.length < W.BLITZ.ZAHL) { const n = ziele(cur, w).find(u => !o.some(q => q.u === u)); if (!n) break; o.push({ ...marke(n, .9), u: n }); cur = n; w = W.BLITZ.WEIT; } return o; }, tu: e => { let cur = e, d = e.dmg * W.BLITZ.DMG; for (const { u } of e.marken) { fx('zap', { x: cur.x, z: cur.z, x2: u.x, z2: u.z }); if (u.alive) hurt(u, d, null); d *= W.BLITZ.WENIGER; cur = u; } } },
    // zweite Gestalt
    axt: { ruf: e => { const u = ziele(e, W.SICHT)[0], d = dist(u, e) || 1, a = (u.x - e.x) / d, b = (u.z - e.z) / d; e.face = Math.atan2(a, b); return [{ x: e.x, z: e.z, r: W.AXT.BREIT, a, b, lang: W.AXT.LANG }]; }, tu: e => { const m = e.marken[0]; for (const u of alle()) { const x = u.x - m.x, z = u.z - m.z, l = x * m.a + z * m.b; if (l > -.5 && l < m.lang && Math.abs(x * m.b - z * m.a) < m.r) hurt(u, e.dmg * W.AXT.DMG, null); } e.anim = .3; fx('schneise', { x: m.x, z: m.z, a: m.a, b: m.b, lang: m.lang }); } },
    toten: { ruf: e => graeber(e, 2), tu: wecken },
    kahl: { ruf: e => [marke(e, W.KAHL.R)], tu: e => { kreis(e, W.KAHL); e.anim = .3; fx('kahlschlag', { x: e.x, z: e.z, r: W.KAHL.R }); } },
    wurzel: { ruf: e => ziele(e, 11).sort((a, b) => b.done - a.done || a.c - b.c || a.r - b.r).slice(0, W.WURZEL.ZAHL).map(u => marke(u, W.WURZEL.R)), tu: e => { kreis(e, W.WURZEL); for (const m of e.marken) fx('wurzeln', { x: m.x, z: m.z, r: m.r }); } },
  };
  // Aus stepEnemy, nur für Anführer: null, wenn er nicht hierher gehört, sonst true, solange er nur ruft
  const boss = (e, dt) => {
    if (!e.nacht) return null; e.sum = 9; if (e.entsteht > 0) return true;
    if (e.ruf > 0) { if ((e.ruf -= dt) > 0) return true; e.ruf = 0; EID[e.eid].tu(e); e.marken = null; e.spruch = ''; return false; }
    if (e.pause === undefined) { e.pause = 2; e.nr = 0; } if ((e.pause -= dt) > 0) return false;
    if (!ziele(e, W.SICHT).length) { e.pause = .5; return false; }
    const l = e.key === 'schemen' ? G.NAME.AHNEN : FOLGE; e.eid = l[e.nr++ % l.length]; e.pause = W.ALLE * (e.key === 'eberhart' && e.hp < e.maxHp * W.WUT ? W.SCHNELL : 1); e.marken = EID[e.eid].ruf(e); e.ruf = RUF; e.tgt = null;
    e.spruch = (G.SCHWUERE[e.eid] ? G.SCHWUERE[e.eid].name + ': ' : '') + SPRUCH[e.eid]; fx('eidRuf', { key: e.key, eid: e.eid, x: e.x, z: e.z, dur: RUF, side: e.side }); return true;
  };
  const fiel = e => {
    if (e.key === 'eberhart') return fx('nameStill', { x: e.x, z: e.z }); if (e.key !== 'schemen') return;
    if (++gefallen < G.SIDES) return fx('schattenFlieht', { x: e.x, z: e.z }); // an jeder Seite steht einer, erst der letzte findet seinen Leib
    const n = S.spawn('eberhart', e.x, e.z, e.side); n.flow = e.flow; n.face = e.face; n.letzter = 1; n.entsteht = W.WERDEN; n.spruch = 'Schatten und Geweih werden eins.'; fx('einswerden', { x: e.x, z: e.z, dur: W.WERDEN });
  };
  // Der letzte Schlag tötet ihn nicht. Erst wird sein Name gerufen, dann legt er sich hin
  const letzter = e => {
    e.letzter = 0; e.hp = 1; e.entsteht = e.ende = W.ENDE; e.ruf = 0; e.marken = null; e.tgt = null; e.bees = []; e.spruch = ''; S.brand = [];
    for (const o of S.enemies) if (o !== e && o.alive) { o.revive = 0; hit(o, 1e9, null, { dot: 1, shared: 1 }); } fx('name', { x: e.x, z: e.z, dur: W.ENDE, side: e.side });
  };
  const step = dt => {
    if (S.brand.length) { for (const q of S.brand) { q.t -= dt; if ((q.takt -= dt) > 0) continue; q.takt += W.FEUER.TAKT; for (const u of alle()) if (im(u, q)) hurt(u, q.dmg, null); } S.brand = S.brand.filter(q => q.t > 0); }
    for (const e of [...S.enemies]) {
      if (e.wach > 0 && (e.wach -= dt) <= 0) e.revive = 0;
      if (e.entsteht > 0 && (e.entsteht -= dt) <= 0) { e.entsteht = 0; e.spruch = ''; if (e.ende) { e.ende = 0; e.alive && hit(e, 1e9, null, { dot: 1, shared: 1 }); } }
    }
  };
  return { leeren, step, boss, fiel, letzter };
};
}
