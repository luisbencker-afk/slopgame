// Die Reise: ein Run als Wegekarte statt zehn Wellen in fester Reihe. Regeln ohne Grafik, läuft auch in Node und auf dem Server. Geladen vor sim.js
// G.reiseKarte(samen) → { liste: { id: Knoten }, kant: [[von, nach]] }, folgt allein aus S.trail. Zeile z: 0 erster Kampf, 1..8 Wahl, 9 Lagerfeuer, 10 Boss
//   Knoten: { id: 'k_z_s', z, s, art, dx, dy, w: Wetter aus G.WEGE, std: Tageszeit 0..5 (2 und 3 sind Nacht), kg: Kopfgeld, e: Ereignis }
// S.reise (im Spielstand): { akte: [{ ort, heer, karte }], pos, weg: [ids], ruhm, rast, finster, gefangen: [Gegner], lager, markt, schleich, retter, tag }
// Drei Akte mit eigenem Ort und Heer. Steht im neuen Akt der erste Kampf an, ist S.umzug() wahr (Schrein, Lager und Händler davor brauchen die neue Landschaft nicht): Die Seite (oder der Server) lädt den Spielstand auf der neuen Karte, siehe S.load
{
const Z = G.REISE = {
  ZEILEN: 11, SPALTEN: 5, AKTE: [0, 3, 7], // erste Zeile jedes Akts
  STATION: .7,                              // Anteil des Solds an Stationen ohne Kampf
  ELITE: { HP: 1.2, DMG: 1.1, GOLD: 4 }, NACHT: { GOLD: 2, SPD: 1.08 },
  RAST: 18, RAST_GUT: 26, NACHSCHUB: 2,     // je Rast so viele Haufen mehr beim Boss
  RUHM: { kampf: 1, blut: 2, elite: 3, boss: 8, kopf: 2, tat: 5 }, FINSTER_RUHM: .2,
  // Preise beim Händler. MIT: Aufschlag je weiterem Spieler, weil die Ware für alle wirkt. STEIN: Burgleben
  MARKT: { segen: 15, fund: 12, silber: 7, fluch: 0, bann: 12, stein: 6, boten: 5, MIT: 2, STEIN: 15 },
  RABATT: 2, LEHR: 4, START: ['wache', 'bogen', 'speer', 'alch', 'glocke'],
};
G.ARTEN = {
  kampf: { name: 'Kampf' }, elite: { name: 'Anführer' }, markt: { name: 'Händler' }, schrein: { name: 'Ahnenschrein' }, lager: { name: 'Lagerfeuer' }, frage: { name: 'Ereignis' }, truhe: { name: 'Truhe' }, boss: { name: 'Boss' },
};
G.KOPFGELD = { heil: 'Kein Gegner erreicht die Burg.', nah: 'Gewinnt ohne Fernkämpfer auf dem Feld.', klein: 'Gewinnt mit höchstens ANZAHL Trupps auf dem Feld.' };
// Fundstücke wirken den ganzen Run und stehen in S.blessings
G.FUNDE = {
  u_helm: { name: 'Zerbeulter Topfhelm', desc: 'Nahkämpfer: +2 Rüstung.', bild: 'b_ruestung' },
  u_pfeife: { name: 'Wolfspfeife', desc: 'Alle Gegner laufen 7 % langsamer.', bild: 'f_eile' },
  u_glas: { name: 'Glas voller Glühwürmchen', desc: 'Licht wirkt auch am Tag doppelt.', bild: 'w_nebel' },
  u_riegel: { name: 'Rostiger Torriegel', desc: 'Der erste Durchbruch jedes Kampfes kostet kein Burgleben.', bild: 'b_burg' },
  u_trommel: { name: 'Gestohlene Kriegstrommel', desc: 'In den ersten 10 Sekunden greifen alle Trupps 25 % schneller an.', bild: 's_tempo' },
  u_geweih: { name: 'Hirschgeweih', desc: 'Trupps auf Anhöhen: +15 % Schaden.', bild: 's_schaden' },
};
// Ereignisse: o = Wahl mit name, desc und Wirkung (gold je Spieler, burg, ruhm, fund, trupp: Trupp auf Stufe 2 je Spieler)
G.EREIGNISSE = [
  { name: 'Der Fremde am Brunnen', bild: 'namenlos', text: 'Ein Mann ohne Schatten bietet euch einen Beutel an. Er will nur wissen, wie eure Burg heißt.', o: [{ name: 'Den Namen nennen', desc: '12 Gold für jeden, die Burg verliert 10 Leben.', gold: 12, burg: -10 }, { name: 'Weitergehen', desc: 'Nichts geschieht.' }] },
  { name: 'Versprengte Söldner', bild: 'b_trupp', text: 'Ein zerlumpter Haufen sucht Brot und einen Hauptmann.', o: [{ name: 'Aufnehmen', desc: '5 Gold bezahlen, ein Trupp auf Stufe 2 kommt in die Reserve.', gold: -5, trupp: 1 }, { name: 'Brot mitgeben', desc: 'Zum Dank gibt es 3 Gold.', gold: 3 }] },
  { name: 'Das offene Grab', bild: 'f_ahnen', text: 'Auf dem Deckel steht: Nimm, aber nimm nicht alles.', o: [{ name: 'Hineingreifen', desc: 'Ein Fundstück, die Burg verliert 14 Leben.', fund: 1, burg: -14 }, { name: 'Das Grab schließen', desc: '2 Ruhm.', ruhm: 2 }] },
  { name: 'Verlassener Steinbruch', bild: 's_burg', text: 'Gute Quader liegen herum. Doch hinten im Schatten rührt sich etwas.', o: [{ name: 'Steine holen', desc: 'Die Burg erhält 14 Leben zurück.', burg: 14 }, { name: 'Den Schatten jagen', desc: '7 Gold für jeden, die Burg verliert 6 Leben.', gold: 7, burg: -6 }] },
  { name: 'Die Eiche voller Münzen', bild: 'f_rinde', text: 'Zwischen den Wurzeln glänzt es. Aus der Rinde starren Gesichter, und jedes sieht euch an.', o: [{ name: 'Die Münzen nehmen', desc: '+4 Gold nach jeder Etappe. Fluch: Gegner laufen 12 % schneller. Ein Händler kann ihn bannen.', fluch: 'f_eile' }, { name: 'Liegen lassen', desc: 'Nichts geschieht.' }] },
  { name: 'Der rote Kelch', bild: 'f_blut', text: 'Auf einem Stein steht ein voller Kelch. Er ist noch warm.', o: [{ name: 'Austrinken', desc: 'Alle Trupps: +16 % Schaden. Fluch: Gegner haben 15 % mehr Leben. Ein Händler kann ihn bannen.', fluch: 'f_blut' }, { name: 'Ausgießen', desc: 'Zum Dank gibt es 1 Ruhm.', ruhm: 1 }] },
];
G.LAGER = { r_rast: { name: 'Rasten', bild: 'r_rast' }, r_drill: { name: 'Drillen', desc: 'Ein zufälliger Trupp der Stufe 1 steigt auf Stufe 2.', bild: 's_drill' } };
// Ahnenbaum: dauerhafte Fähigkeiten, gekauft mit Ruhm (js/chronik.js). Sie wirken über die Aktion 'baum', darum braucht der Server vom Fortschritt nichts zu wissen. ab: eine davon muss gelernt sein
G.BAUM = {
  b1: { ast: 'balduin', name: 'Dickere Mauern', desc: '+10 Burgleben.', kost: 3 }, b2: { ast: 'balduin', name: 'Warme Suppe', desc: 'Rasten heilt 26 statt 18.', kost: 4, ab: ['b1'] }, b3: { ast: 'balduin', name: 'Zweiter Ring', desc: 'Noch einmal +10 Burgleben.', kost: 5, ab: ['b1'] }, b4: { ast: 'balduin', name: 'Langes Feuer', desc: 'Am Lagerfeuer dürft ihr rasten und drillen.', kost: 6, ab: ['b2', 'b3'] }, b5: { ast: 'balduin', name: 'Letztes Aufgebot', desc: 'Einmal je Run: Fällt die Burg, steht sie mit 20 Leben wieder auf.', kost: 8, ab: ['b4'] },
  k1: { ast: 'knut', name: 'Volle Truhe', desc: '+3 Gold zum Start.', kost: 3 }, k2: { ast: 'knut', name: 'Glückliche Hand', desc: 'Zweimal kostenlos neu würfeln je Run.', kost: 4, ab: ['k1'] }, k3: { ast: 'knut', name: 'Stammkunde', desc: 'Beim Händler kostet alles bis zu 2 Gold weniger.', kost: 5, ab: ['k1'] }, k4: { ast: 'knut', name: 'Schwere Truhe', desc: 'Noch einmal +3 Gold zum Start.', kost: 6, ab: ['k2', 'k3'] }, k5: { ast: 'knut', name: 'Sechster Stand', desc: 'Der Laden zeigt sechs statt fünf Angebote.', kost: 8, ab: ['k4'] },
  i1: { ast: 'isolde', name: 'Späher', desc: 'Ihr seht vorher, welches Ereignis wartet.', kost: 3 }, i2: { ast: 'isolde', name: 'Gute Ohren', desc: 'Am Schrein sprechen vier statt drei Ahnen.', kost: 4, ab: ['i1'] }, i3: { ast: 'isolde', name: 'Spurenleser', desc: 'In Truhen liegen zusätzlich 6 Gold.', kost: 5, ab: ['i1'] }, i4: { ast: 'isolde', name: 'Ruhmreiche Jagd', desc: 'Anführer bringen 2 Ruhm mehr.', kost: 6, ab: ['i2', 'i3'] }, i5: { ast: 'isolde', name: 'Schleichweg', desc: 'Einmal je Run dürft ihr auf jeden Knoten der nächsten Etappe.', kost: 8, ab: ['i4'] },
};
G.FINSTER = ['Gegner haben 10 % mehr Leben.', 'Anführer bringen einen Wurzelkoloss mehr mit.', 'Rasten heilt 6 Leben weniger.', 'Gegner richten 10 % mehr Schaden an.', 'Der Boss kommt mit vier Haufen mehr.'];

// ---------- Karte: Wege laufen von unten nach oben und kreuzen sich nie ----------
const bekannt = new Map(), kid = (z, s) => `k_${z}_${s}`;
G.reiseKarte = samen => {
  if (bekannt.has(samen)) return bekannt.get(samen);
  const M = G.MATH, r = G.mulberry(samen * 23 + 1206), C = Z.SPALTEN, OBEN = Z.ZEILEN - 2, da = {}, kanten = new Set(), any = n => M.floor(r() * n);
  for (const s0 of [0, 2, 4, 1 + any(3)]) { let s = s0; for (let z = 1; z < OBEN; z++) { da[kid(z, s)] = 1; let n = M.max(0, M.min(C - 1, s + any(3) - 1)); if (n !== s && kanten.has(kid(z, n) + '>' + kid(z + 1, s))) n = s; kanten.add(kid(z, s) + '>' + kid(z + 1, n)); s = n; } da[kid(OBEN, s)] = 1; }
  const liste = {}, kant = [], nacht = () => r() < .35 ? 2 + any(2) : [0, 1, 4, 5][any(4)], neu = (z, s, art) => liste[kid(z, s)] = { id: kid(z, s), z, s, art, dx: (r() - .5) * .07, dy: (r() - .5) * .3, w: null, std: nacht(), kg: null, e: any(G.EREIGNISSE.length) };
  Object.assign(neu(0, 2, 'kampf'), { dx: 0, dy: 0, std: 0 });
  for (let s = 0; s < C; s++) if (da[kid(1, s)]) kant.push([kid(0, 2), kid(1, s)]); kant.push(...[...kanten].map(k => k.split('>')));
  for (let z = 1; z <= OBEN; z++) for (let s = 0; s < C; s++) if (da[kid(z, s)]) {
    const vor = z > 1 ? kant.filter(k => k[1] === kid(z, s)).map(k => liste[k[0]].art) : []; let art, n = 0;
    do { const q = r(); art = z === OBEN ? 'lager' : z === 5 ? 'truhe' : q < .46 ? 'kampf' : q < .62 ? 'elite' : q < .76 ? 'frage' : q < .87 ? 'schrein' : q < .95 ? 'markt' : 'lager'; }
    while (n++ < 40 && z !== OBEN && z !== 5 && (z < 3 && (art === 'elite' || art === 'lager') || z === OBEN - 1 && art === 'lager' || art !== 'kampf' && vor.includes(art)));
    neu(z, s, art);
  }
  // Jede Karte hat mindestens zwei Händler, zwei Schreine und zwei Anführer
  for (const [art, a, b] of [['markt', 2, 7], ['schrein', 2, 8], ['elite', 3, 8]]) { let n = Object.values(liste).filter(k => k.art === art).length; const l = Object.values(liste).filter(k => k.z >= a && k.z <= b && k.art === 'kampf'); while (n++ < 2 && l.length) l.splice(any(l.length), 1)[0].art = art; }
  for (const k of Object.values(liste)) if (k.art === 'kampf' && k.z > 1) { if (r() < .4) k.w = ['w_blut', 'w_nebel', 'w_flut'][any(3)]; if (r() < .3) k.kg = ['heil', 'nah', 'klein'][any(3)]; }
  Object.assign(neu(OBEN + 1, 2, 'boss'), { dx: 0, dy: 0, std: 3 }); for (let s = 0; s < C; s++) if (da[kid(OBEN, s)]) kant.push([kid(OBEN, s), kid(OBEN + 1, 2)]);
  if (bekannt.size > 50) bekannt.clear(); const k = { liste, kant }; bekannt.set(samen, k); return k;
};
G.aktVon = z => z >= Z.AKTE[2] ? 2 : z >= Z.AKTE[1] ? 1 : 0;
// Karte des Tages: überall dieselbe, ohne Ahnenbaum und mit allen Fusionen
G.tagesKarte = tag => G.neueKarte('', 0, G.mulberry(+String(tag).replace(/\D/g, '')));

// ---------- Regeln je Spiel, von sim.js eingehängt ----------
G.REISE_REGELN = X => {
  const { S, C, N, rng, pick, each, has, rollGold, silber, reset, summon, out, homeOf, free } = X, M = G.MATH;
  const an = () => !!S.reise && !S.endless && !S.nacht, karte = () => G.reiseKarte(S.trail), knoten = () => an() ? karte().liste[S.reise.pos] : null, kampf = k => !!k && (k.art === 'kampf' || k.art === 'elite' || k.art === 'boss');
  const hat = id => S.players.some(p => p.baum && p.baum.includes(id)), selbst = id => { const p = S.players[S.cur]; return !!p.baum && p.baum.includes(id); };
  const grenze = z => M.max(3, C.cap(M.min(C.WAVES, z + 1)) - 2);
  function neu(tag) { // der erste Akt spielt dort, wo man ist; danach zwei andere Orte, jeder mit einem seiner Heere
    const r = G.mulberry(S.trail * 41 + 77), da = G.HEERE[S.heer].ort || 'wald', orte = Object.keys(G.ORTE).filter(o => o !== da), l = [{ ort: da, heer: S.heer, karte: G.KOOP ? G.MAPSEED : 0 }];
    for (let i = 0; i < 2; i++) { const ort = orte.splice((r() * orte.length) | 0, 1)[0], h = Object.keys(G.HEERE).filter(k => (G.HEERE[k].ort || 'wald') === ort); l.push({ ort, heer: h[(r() * h.length) | 0], karte: G.KOOP ? G.neueKarte(ort, 0, r) : 0 }); }
    S.reise = { akte: l, pos: kid(0, 2), weg: [kid(0, 2)], ruhm: 0, rast: 0, finster: 0, gefangen: [], lager: null, markt: 0, schleich: 0, retter: 0, tag: tag || 0 };
  }
  const naechste = () => { const { pos, schleich } = S.reise, K = karte(), z = K.liste[pos].z + 1; return Object.values(K.liste).filter(k => k.z === z && (schleich || K.kant.some(e => e[0] === pos && e[1] === k.id))).map(k => k.id); };
  const zurKarte = () => { S.phase = 'bless'; S.offerKind = 'karte'; S.offers = naechste(); };
  const fundListe = n => { const l = Object.keys(G.FUNDE).filter(k => !has(k)), o = []; while (o.length < n && l.length) o.push(l.splice((rng() * l.length) | 0, 1)[0]); return o; };
  const fuell = (o, n) => { for (let i = 0; o.length < n && i < 60; i++) { const s = silber(); if (!o.some(x => x.split(':')[0] === s.split(':')[0])) o.push(s); } return o; };
  // Beute nach einem Kampf; null = die übliche
  function beute() {
    const k = knoten(); if (k.art !== 'elite') return null; const l = Object.keys(G.HEERE[S.heer].waves[k.z]).filter(e => !G.ENEMIES[e].boss && !G.ENEMIES[e].fly && !G.ENEMIES[e].big);
    S.offerKind = 'anfuehrer'; return [...fuell(fundListe(2), 2), 'g_' + pick(l)];
  }
  // Eine Station ohne Kampf ist vorbei: halber Sold, die nächste Etappe, frische Ware
  function weiter() {
    const k = knoten(); each(() => { S.earned = M.floor(S.einkommen(null).reduce((a, x) => a + x[1], 0) * Z.STATION); S.gold += S.earned; }); S.lastReport = [];
    S.reise.lager = null; S.reise.markt = 0; S.reise.stand = S.reise.frisch = null; S.wave = M.min(C.WAVES, k.z + 2); each(() => S.rollShop(true)); zurKarte();
  }
  const bereit = () => { S.phase = 'prep'; S.offers = []; each(() => { S.eis = false; }); S.units.forEach(reset); };
  function betrete(id) {
    const R = S.reise, K = karte(), k = K.liste[id], war = G.aktVon(K.liste[R.pos].z); if (!K.kant.some(e => e[0] === R.pos && e[1] === id)) R.schleich = 0;
    R.pos = id; R.weg.push(id); S.weg = null; S.heer = R.akte[G.aktVon(k.z)].heer; if (G.aktVon(k.z) !== war) S.fund = null;
    if (kampf(k)) { S.weg = k.w; return bereit(); }
    if (k.art === 'markt') { R.markt = 1; bereit(); R.stand = auslage(); R.frisch = []; R.stein = 0; return each(() => S.rollShop(true)); }
    S.phase = 'bless';
    if (k.art === 'schrein') { S.offerKind = 'geister'; S.offers = rollGold(hat('i2') ? 4 : 3); if (!S.offers.length) { S.offerKind = 'beute'; S.offers = fuell([], 3); } }
    else if (k.art === 'truhe') { S.offerKind = 'truhe'; S.offers = fuell(fundListe(3), 3); if (hat('i3')) each(() => { S.gold += 6; }); }
    else if (k.art === 'lager') { S.offerKind = 'lager'; S.offers = Object.keys(G.LAGER); }
    else { S.offerKind = 'ereignis'; S.offers = G.EREIGNISSE[k.e].o.map((_, i) => `e_${k.e}_${i}`); }
  }
  // ---------- Händler ----------
  // Was außer Trupps ausliegt: zwei Segen, ein Fundstück, ein Mann fürs Gefolge und unter der Theke ein Geschenk mit Fluch. Es gehört allen Spielern gemeinsam
  function auslage() {
    const l = [...rollGold(2).map(id => [id, 'segen']), ...fundListe(1).map(id => [id, 'fund'])]; for (let i = 0; i < 30; i++) { const s = silber(); if (/^s_(schaden|leben|reichweite|tempo)/.test(s) && !s.endsWith('undefined')) { l.push([s, 'silber']); break; } }
    const f = Object.keys(G.CURSES).filter(k => !has(k) && (k !== 'f_tor' || S.castleMax > 45) && (k !== 'f_ahnen' || rollGold(1).length)); if (f.length) l.push([pick(f), 'fluch']); return l.map(([id, art]) => ({ id, art }));
  }
  const rabatt = () => S.reise && S.reise.markt && selbst('k3') ? Z.RABATT : 0;
  // Alles, was der Händler neben den Trupps gerade tut: [{ k, art, id, preis }]. k benennt es für handeln()
  function angebote() {
    const R = S.reise, P = Z.MARKT, preis = (art, mit) => P[art] && M.max(1, P[art] + (mit ? P.MIT * (N - 1) : 0) - rabatt()), l = []; if (!R || !R.markt) return l;
    (R.stand || []).forEach((w, i) => { if (w) l.push({ k: 'w' + i, art: w.art, id: w.id, preis: preis(w.art, true) }); });
    for (const id of Object.keys(G.CURSES)) if (X.fluch(id) > (R.frisch || []).filter(k => k === id).length) l.push({ k: id, art: 'bann', id, preis: preis('bann') });
    if (!R.stein && S.castle < S.castleMax) l.push({ k: 'stein', art: 'stein', preis: preis('stein') }); if (R.rast > 0) l.push({ k: 'boten', art: 'boten', preis: preis('boten') }); return l;
  }
  function handeln(k) {
    const R = S.reise; if (!R || !R.markt || S.phase !== 'prep') return { err: 'Hier ist kein Händler.' }; const a = angebote().find(x => x.k === k); if (!a) return { err: 'Das ist schon weg.' }; if (S.gold < a.preis) return { err: 'Nicht genug Gold.' };
    S.gold -= a.preis; if (a.art === 'stein') { burg(Z.MARKT.STEIN); R.stein = 1; } else if (a.art === 'boten') R.rast--;
    else if (a.art === 'bann') { R.bann = { ...R.bann, [a.id]: ((R.bann || {})[a.id] || 0) + 1 }; X.wall(); }
    else { R.stand[+k.slice(1)] = null; if (a.art === 'fluch') R.frisch.push(a.id); S.addBlessing(a.id); } return { ok: 1, art: a.art, id: a.id }; // ein frischer Fluch lässt sich erst beim nächsten Händler bannen
  }
  const burg = n => { S.castle = M.max(1, M.min(S.castleMax, S.castle + n)); }, rast = () => (hat('b2') ? Z.RAST_GUT : Z.RAST) - (S.reise.finster > 2 ? 6 : 0);
  function wirke(id) {
    const R = S.reise, [k, a, b] = id.split('_');
    if (id === 'r_rast') { burg(rast()); R.rast++; } else if (id === 'r_drill') S.addBlessing('s_drill');
    else if (k === 'g') R.gefangen.push(a);
    else if (k === 'e') {
      const o = G.EREIGNISSE[a].o[b]; if (o.burg) burg(o.burg); if (o.ruhm) R.ruhm += o.ruhm; if (o.fluch) S.addBlessing(o.fluch); if (o.fund) S.addBlessing(fundListe(1)[0] || silber());
      each(() => { if (o.trupp) { const i = S.bench.indexOf(null); if (i < 0 || S.gold + o.gold < 0) return; S.bench[i] = S.makeUnit(pick(X.classPool()), 2); } if (o.gold) S.gold = M.max(0, S.gold + o.gold); });
    } else S.addBlessing(id);
  }
  // Jede Wahl der Reise läuft über S.chooseBlessing, online also über die Abstimmung. Die Karte selbst, das Lager und Ereignisse kann man nicht ausschlagen
  function wahl(id) {
    const art = S.offerKind, muss = art === 'karte' || art === 'lager' || art === 'ereignis'; if (!S.offers.includes(id)) id = muss ? S.offers[S.offers.length - 1] : null;
    if (art === 'karte') return betrete(id); if (id) wirke(id);
    if (art === 'lager' && hat('b4') && !S.reise.lager) { S.reise.lager = id; S.offers = S.offers.filter(o => o !== id); return; }
    if (kampf(knoten())) zurKarte(); else weiter();
  }
  // Gewonnener Kampf: Ruhm und Kopfgeld. S.kopf = true oder false, wenn eines ausgesetzt war
  function sieg() {
    const k = knoten(), R = S.reise, r = Z.RUHM; R.ruhm += k.art === 'boss' ? r.boss : k.art === 'elite' ? r.elite + (hat('i4') ? 2 : 0) : k.w === 'w_blut' ? r.blut : r.kampf; S.kopf = null;
    if (k.kg) { S.kopf = k.kg === 'heil' ? !S.leaked : k.kg === 'nah' ? !S.units.some(u => G.def(u.key).kind === 'ranged') : S.players.every((_, i) => S.units.filter(u => u.owner === i).length <= grenze(k.z)); if (S.kopf) R.ruhm += r.kopf; }
  }
  const mehr = (l, n) => { const o = { ...l }, k = Object.keys(o).filter(e => !G.ENEMIES[e].boss && !G.ENEMIES[e].big).sort((a, b) => o[b] - o[a])[0]; o[k] += n; return o; };
  return {
    angebote, handeln, rabatt, an, knoten, zumKampf: () => kampf(knoten()), neu, beute, wahl, sieg, weiter, hat, selbst, rast, grenze,
    haelt: () => { const R = S.reise; if (!an() || !R.retter) return false; R.retter = 0; S.castle = 20; S.gateT = 4; return true; },
    komposition(l) { const k = knoten(), f = S.reise.finster, schar = X.fluch('f_schar'); if (schar > 0) l = mehr(l, 2 * schar); if (k.art === 'elite') return { ...l, koloss: (l.koloss || 0) + 1 + (f > 1 ? 1 : 0) }; if (k.art === 'boss' && (S.reise.rast || f > 4)) return mehr(l, S.reise.rast * Z.NACHSCHUB + (f > 4 ? 4 : 0)); return l; },
    gegner(e) { const k = knoten(), f = S.reise.finster; let hp = f > 0 ? 1.1 : 1, dmg = f > 3 ? 1.1 : 1; if (k.art === 'elite') { hp *= Z.ELITE.HP; dmg *= Z.ELITE.DMG; } e.maxHp = e.hp *= hp; e.dmg *= dmg; if (G.isNight(k.std + 1)) e.spd *= Z.NACHT.SPD; },
    gold: () => { const k = knoten(); return !k ? [] : [['Beute des Anführers', k.art === 'elite' ? Z.ELITE.GOLD : 0], ['Beute im Dunkeln', kampf(k) && G.isNight(k.std + 1) ? Z.NACHT.GOLD : 0]]; },
    start() { if (has('u_trommel')) S.units.forEach(u => { u.haste = 10; u.hasteF = 1.25; u.hasteVon = null; }); if (!an()) return; // Gefangene stehen vor dem Tor und kämpfen bis zum Ende der Welle
      S.reise.gefangen.forEach((key, i) => { const d = G.ENEMIES[key], g = homeOf(i % N), p = out(g, 4.5), sc = G.waveScale(S.wave), [a, b] = G.outward(p.x, p.z), q = (i % 3 - 1) * 1.6; summon('shadow', p.x - b * q, p.z + a * q, d.hp * sc * 1.5, d.dmg * G.waveDmg(S.wave) * 1.5, null, { ttl: 999, scale: 1.15, von: key }); }); },
    mauer: () => S.reise ? (hat('b1') ? 10 : 0) + (hat('b3') ? 10 : 0) : 0,
    // Freischaltungen eines Spielers, einmal vor der ersten Welle: Fähigkeiten, gelernte Klassen, Stufe der Finsternis
    baum(ids, lehr, finster) {
      const p = S.players[S.cur], R = S.reise; if (!R || R.tag || S.phase !== 'prep' || S.wave !== 1 || R.weg.length > 1 || p.baum) return { err: 'Der Ahnenbaum wirkt nur vor dem ersten Kampf.' };
      if (!Array.isArray(ids) || !Array.isArray(lehr) || !Number.isInteger(finster) || finster < 0 || finster > G.FINSTER.length) return { err: 'Das kennt der Ahnenbaum nicht.' };
      const vorher = X.voll(); p.baum = Object.keys(G.BAUM).filter(k => ids.includes(k)); p.lehr = G.CLASS_KEYS.filter(k => Z.START.includes(k) || lehr.includes(k)); R.finster = M.max(R.finster, finster);
      S.gold += (selbst('k1') ? 3 : 0) + (selbst('k4') ? 3 : 0); if (selbst('k2')) S.freeRolls += 2; if (selbst('b5')) R.retter = 1; if (selbst('i5')) R.schleich = 1;
      X.wall(); S.castle += X.voll() - vorher; if (selbst('k5')) S.shop.push(pick(X.classPool())); return { ok: 1 };
    },
    // Lehrbriefe mitten im Run: Klassen lernen, damit eine Fusion sofort geht. Den Ruhm zieht die Oberfläche ab (chronik.js)
    brief(ks) {
      const p = S.players[S.cur]; if (!S.reise || !p.lehr || S.phase !== 'prep' || !Array.isArray(ks) || !ks.length || !ks.every(k => G.CLASS_KEYS.includes(k) && !p.lehr.includes(k))) return { err: 'Diesen Lehrbrief gibt es gerade nicht.' };
      p.lehr = G.CLASS_KEYS.filter(k => p.lehr.includes(k) || ks.includes(k)); return { ok: 1 };
    },
    laden(d) { const r = d.reise, K = r && Array.isArray(r.akte) && r.akte.length === 3 && r.akte.every(a => a && G.HEERE[a.heer]) && G.reiseKarte(S.trail); S.reise = K && K.liste[r.pos] ? r : null; },
    // Neuer Akt: Jeder Trupp nimmt den nächsten freien Platz auf seiner Seite, sonst geht er in die Reserve, sonst gibt es sein Gold
    platz(c, r) { let best = null, bd = 1e9; const s = c < 0 ? 0 : G.sideOf(c + 1, r + 1); for (let a = 0; a < C.W; a++) for (let b = 0; b < C.H; b++) { const d = (a - c) * (a - c) + (b - r) * (b - r); if (d < bd && G.sideOf(a + 1, b + 1) === s && free(null, a, b)) { bd = d; best = [a, b]; } } return best; },
    bild(id) { // Name und Beschreibung für die Oberfläche
      const [k, a, b] = id.split('_'); if (G.FUNDE[id]) return { ...G.FUNDE[id], rank: 'fund', source: 'gilt den ganzen Run' };
      if (G.LAGER[id]) return { ...G.LAGER[id], ...(id === 'r_rast' ? { desc: `Die Burg erhält ${rast()} Leben zurück.`, price: 'Der Wald rückt nach: Beim Boss kommen zwei Haufen mehr.' } : {}), rank: 'fund', source: 'Lagerfeuer' };
      if (k === 'g' && G.ENEMIES[a]) return { name: `Gefangene: ${G.ENEMIES[a].name}`, desc: 'Ein Haufen von ihnen kämpft vermummt für euch vor dem Tor, in jedem Kampf.', rank: 'fund', source: 'gilt den ganzen Run', bild: 'f_schar' };
      if (k === 'e' && G.EREIGNISSE[a] && G.EREIGNISSE[a].o[b]) return { ...G.EREIGNISSE[a].o[b], desc: G.EREIGNISSE[a].o[b].desc.replace(N > 1 ? '~' : ' für jeden', ''), bild: G.EREIGNISSE[a].bild, rank: 'fund', source: G.EREIGNISSE[a].name };
      const n = k === 'k' && S.reise && karte().liste[id]; return n ? { name: G.ARTEN[n.art].name, desc: '', rank: 'fund', source: 'Wegekarte' } : null;
    },
  };
};
}
