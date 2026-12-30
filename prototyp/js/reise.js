// Die Reise: ein Run als Wegekarte statt zehn Wellen in fester Reihe. Regeln ohne Grafik, läuft auch in Node und auf dem Server. Geladen vor sim.js
// G.reiseKarte(samen, alt) → { liste: { id: Knoten }, kant: [[von, nach]] }, folgt allein aus S.trail (alt: Verteilung bis Dezember 2026, für laufende Runs von damals). Zeile z: 0 erster Kampf, 1..8 Wahl, 9 Lagerfeuer, 10 Boss
//   Knoten: { id: 'k_z_s', z, s, art, dx, dy, w: Wetter aus G.WEGE, std: Tageszeit 0..5 (2 und 3 sind Nacht), kg: Kopfgeld, e: Ereignis }
// S.reise (im Spielstand): { akte: [{ ort, heer, karte }], pos, weg: [ids], ruhm, rast, finster, gefangen: [Gegner], lager, markt, schleich, retter, tag }
// Drei Akte mit eigenem Ort und Heer. Steht im neuen Akt der erste Kampf an, ist S.umzug() wahr (Schrein, Lager und Händler davor brauchen die neue Landschaft nicht): Die Seite (oder der Server) lädt den Spielstand auf der neuen Karte, siehe S.load
{
const Z = G.REISE = {
  ZEILEN: 11, SPALTEN: 5, AKTE: [0, 3, 7], // erste Zeile jedes Akts
  STATION: .7,                              // Anteil des Solds an Stationen ohne Kampf
  ELITE: { HP: 1.2, DMG: 1.1, GOLD: 6 }, NACHT: { GOLD: 2, SPD: 1.08 },
  RAST: 18, RAST_GUT: 26, RAST_BEST: 32, NACHSCHUB: 2,     // je Rast so viele Haufen mehr beim Boss
  RUHM: { kampf: 1, blut: 2, elite: 2, boss: 5, kopf: 1, tat: 3 }, FINSTER_RUHM: .1,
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
// Ahnenbaum: dauerhafte Fähigkeiten, gekauft mit Ruhm (js/chronik.js). Sie wirken über die Aktion 'baum', darum braucht der Server vom Fortschritt nichts zu wissen.
// Je Ast acht Plätze: 1 Wurzel, 2 und 3, 4 Knoten, 5 und 6, 7, 8 Krone. Jeder weitere Rang ist ein eigener Eintrag ('b1_2', 'b1_3') und kostet deutlich mehr. ab: eine davon muss gelernt sein, stamm: Grundfähigkeit eines Rangs
// Kosten: der Bot hat nach 60 Runs gut die Hälfte der Ränge, nach 120 fast alle (werkzeug/balance-baum.cjs)
G.BAUM = {};
{
  const KOST = [0, [5, 13, 26], [8, 21, 40], [10, 24, 44], [15], [24], [20, 36, 56], [36], [65]], AB = { 2: [1], 3: [1], 4: [2, 3], 5: [4], 6: [4], 7: [5, 6], 8: [7] };
  const ast = (g, b, l) => l.forEach(([name, ...raenge], i) => raenge.forEach((desc, r) => { const id = b + (i + 1); G.BAUM[r ? `${id}_${r + 1}` : id] = { ast: g, stamm: id, rang: r + 1, name, desc, kost: KOST[i + 1][r], ab: r ? [r > 1 ? `${id}_${r}` : id] : AB[i + 1] && AB[i + 1].map(n => b + n) }; }));
  ast('balduin', 'b', [
    ['Dickere Mauern', '+10 Burgleben.', 'Noch einmal +5 Burgleben.', 'Noch einmal +5 Burgleben.'], ['Warme Suppe', 'Rasten heilt 26 statt 18.', 'Rasten heilt 32.'], ['Zweiter Ring', 'Noch einmal +10 Burgleben.'], ['Langes Feuer', 'Am Lagerfeuer dürft ihr rasten und drillen.'], ['Letztes Aufgebot', 'Einmal je Run: Fällt die Burg, steht sie mit 20 Leben wieder auf.'],
    ['Steinmetze', 'Jeder gewonnene Kampf heilt die Burg um 1.', 'Jeder gewonnene Kampf heilt die Burg um 2.', 'Jeder gewonnene Kampf heilt die Burg um 3.'], ['Eisernes Tor', 'Jeder Durchbruch kostet 3 Burgleben weniger.'], ['Mit dem Rücken zur Wand', 'Hat die Burg höchstens 40 % ihrer Leben, richten alle Trupps 15 % mehr Schaden an.']]);
  ast('knut', 'k', [
    ['Volle Truhe', '+3 Gold zum Start.', 'Noch einmal +1 Gold zum Start.', 'Noch einmal +1 Gold zum Start.'], ['Glückliche Hand', 'Zweimal kostenlos neu würfeln je Run.', 'Zwei weitere freie Würfe je Run.'], ['Stammkunde', 'Beim Händler kostet alles bis zu 2 Gold weniger.'], ['Schwere Truhe', 'Noch einmal +3 Gold zum Start.'], ['Sechster Stand', 'Der Laden zeigt sechs statt fünf Angebote.'],
    ['Zinsen', 'Nach jeder Etappe 1 Gold, wenn ihr 8 Gold gespart habt.', 'Bis zu 2 Gold Zinsen, eines je 8 gesparte.', 'Bis zu 3 Gold Zinsen, eines je 8 gesparte.'], ['Erste Wahl', 'Nach jeder Etappe habt ihr mindestens einen freien Wurf.'], ['Alter Kamerad', 'Ihr beginnt jeden Run mit einem Trupp der Stufe 2 in der Reserve.']]);
  ast('isolde', 'i', [
    ['Späher', 'Ihr seht vorher, welches Ereignis wartet.', 'Jedes Ereignis bringt zusätzlich 2 Gold.', 'Jedes Ereignis bringt zusätzlich 4 Gold.'], ['Gute Ohren', 'Am Schrein sprechen vier statt drei Ahnen.'], ['Spurenleser', 'In Truhen liegen zusätzlich 6 Gold.', 'In Truhen liegen zusätzlich 10 Gold.'], ['Ruhmreiche Jagd', 'Anführer bringen 1 Ruhm mehr.'], ['Schleichweg', 'Einmal je Run dürft ihr auf jeden Knoten der nächsten Etappe.'],
    ['Kopfgeldjäger', 'Verdiente Kopfgelder bringen jedem 3 Gold.', 'Verdiente Kopfgelder bringen jedem 6 Gold.'], ['Wegzehrung', 'Etappen ohne Kampf bringen den vollen Sold.'], ['Zwiegespräch', 'Am ersten Schrein jedes Runs wählt ihr zwei Segen.']]);
  ast('kunibert', 'h', [
    ['Breite Schultern', 'Eure Nahkämpfer haben 4 % mehr Leben.', 'Eure Nahkämpfer haben 8 % mehr Leben.', 'Eure Nahkämpfer haben 12 % mehr Leben.'], ['Schwere Hiebe', 'Eure Nahkämpfer richten 5 % mehr Schaden an.', 'Eure Nahkämpfer richten 10 % mehr Schaden an.'], ['Geflickte Rüstung', 'Eure Nahkämpfer haben 1 Rüstung mehr.', 'Eure Nahkämpfer haben 2 Rüstung mehr.'], ['Drillmeister', 'Mit jedem neuen Akt steigt ein zufälliger Trupp der Stufe 1 auf Stufe 2.'], ['Volles Aufgebot', 'Ihr dürft einen Trupp mehr aufs Feld stellen.'],
    ['Fester Stand', 'Eure Nahkämpfer halten einen Haufen mehr auf.'], ['Veteranen', 'Eure Trupps der Stufe 3 haben 8 % mehr Leben und Schaden.'], ['Meisterbrief', 'Eure Fusionen haben 10 % mehr Leben und Schaden.']]);
  ast('mechthild', 'm', [
    ['Scharfe Augen', 'Eure Fernkämpfer richten 4 % mehr Schaden an.', 'Eure Fernkämpfer richten 8 % mehr Schaden an.', 'Eure Fernkämpfer richten 12 % mehr Schaden an.'], ['Längere Sehnen', 'Eure Fernkämpfer reichen ein Viertel Feld weiter.', 'Eure Fernkämpfer reichen ein halbes Feld weiter.'], ['Schnelle Boten', 'Eure Befehle sind 10 % schneller wieder bereit.', 'Eure Befehle sind 20 % schneller wieder bereit.', 'Eure Befehle sind 30 % schneller wieder bereit.'], ['Dichter Hagel', 'Euer Pfeilhagel richtet 40 % mehr Schaden an.'], ['Langer Atem', 'Euer Schildwall hält 3 Sekunden länger.'],
    ['Erster Schlag', 'In den ersten 8 Sekunden greifen eure Fernkämpfer 10 % schneller an.', 'In den ersten 8 Sekunden greifen eure Fernkämpfer 20 % schneller an.'], ['Nachtaugen', 'Bei Nacht richten eure Fernkämpfer 12 % mehr Schaden an.'], ['Zweites Horn', 'Jeden Befehl dürft ihr einmal je Kampf sofort noch einmal geben.']]);
  ast('walburga', 'w', [
    ['Segen der Alten', 'Alle eure Trupps haben 2 % mehr Leben.', 'Alle eure Trupps haben 4 % mehr Leben.', 'Alle eure Trupps haben 6 % mehr Leben.'], ['Weihwasser', 'Gegen Anführer und Bosse richten eure Trupps 5 % mehr Schaden an.', 'Gegen Anführer und Bosse richten eure Trupps 10 % mehr Schaden an.'], ['Volle Karren', 'Nach einem Kampf liegen vier statt drei Beutestücke aus.'], ['Letzter Atem', 'Euer erster gefallener Trupp jedes Kampfes steht mit 40 % Leben wieder auf.'], ['Fluchbrecher', 'Der erste Fluch jedes Runs wirkt nicht. Den Gewinn behaltet ihr.'],
    ['Altes Erbe', 'Euer Erbstück wirkt doppelt, der Knappe kommt auf Stufe 2.'], ['Grabbeigabe', 'Ihr beginnt jeden Run mit einem zufälligen Fundstück.'], ['Die Ahnen wachen', 'Ihr beginnt jeden Run mit einem zufälligen Segen.']]);
}
G.FINSTER = ['Gegner haben 25 % mehr Leben.', 'Anführer bringen einen Wurzelkoloss mehr mit.', 'Rasten heilt 6 Leben weniger.', 'Gegner richten 35 % mehr Schaden an.', 'Der Boss kommt mit vier Haufen mehr.', 'Gegner haben noch einmal 25 % mehr Leben.', 'Beim Händler kostet alles 2 Gold mehr, und Gegner laufen 6 % schneller.', 'Die Burg hat 25 Leben weniger, und Gegner haben noch einmal 25 % mehr Leben.', 'In jedem gewöhnlichen Kampf kommen zwei Haufen mehr.', 'Gegner haben noch einmal 30 % mehr Leben und richten 30 % mehr Schaden an.'];

// ---------- Karte: Wege laufen von unten nach oben und kreuzen sich nie ----------
const bekannt = new Map(), kid = (z, s) => `k_${z}_${s}`;
G.reiseKarte = (samen, alt) => {
  const merk = samen + (alt ? 'a' : ''); if (bekannt.has(merk)) return bekannt.get(merk);
  const M = G.MATH, r = G.mulberry(samen * 23 + 1206), C = Z.SPALTEN, OBEN = Z.ZEILEN - 2, da = {}, kanten = new Set(), any = n => M.floor(r() * n);
  for (const s0 of [0, 2, 4, 1 + any(3)]) { let s = s0; for (let z = 1; z < OBEN; z++) { da[kid(z, s)] = 1; let n = M.max(0, M.min(C - 1, s + any(3) - 1)); if (n !== s && kanten.has(kid(z, n) + '>' + kid(z + 1, s))) n = s; kanten.add(kid(z, s) + '>' + kid(z + 1, n)); s = n; } da[kid(OBEN, s)] = 1; }
  const liste = {}, kant = [], nacht = () => r() < .35 ? 2 + any(2) : [0, 1, 4, 5][any(4)], neu = (z, s, art) => liste[kid(z, s)] = { id: kid(z, s), z, s, art, dx: (r() - .5) * .07, dy: (r() - .5) * .3, w: null, std: nacht(), kg: null, e: any(G.EREIGNISSE.length) };
  // Zwischen zwei Stationen ohne Kampf liegt immer mindestens ein Kampf: Etappe 1 bis 3 höchstens eine Station je Weg, 4, 6 und 8 immer Kampf, 5 Truhe, 7 noch eine Station.
  // So hat jeder Weg sieben bis neun Kämpfe auf elf Etappen. Passt die Auswahl nicht, wird neu gewürfelt; auf schmalen Karten zählt die beste. Händler, Schreine und Anführer gibt es immer mindestens zwei
  function stationen() {
    const l = []; for (let z = 1; z <= OBEN; z++) for (let s = 0; s < C; s++) if (da[kid(z, s)]) l.push([z, s, [...kanten].filter(k => k.endsWith('>' + kid(z, s))).map(k => k.split('>')[0])]);
    let art, best, wert = -1; const n = a => Object.values(art).filter(x => x === a).length;
    for (let i = 0; i < 300 || wert < 54 && i < 4000; i++) {
      art = {}; const pause = {};
      for (const [z, s, vor] of l) {
        const id = kid(z, s), war = vor.some(v => pause[v]), q = r(), frei = z === 7 || z < 4 && !war; let a = 'kampf';
        if (z === OBEN) a = 'lager'; else if (z === 5) a = 'truhe'; else if (frei && q < (z === 7 ? .65 : .42)) { const p = r(); a = p < .42 ? 'frage' : p < .72 ? 'schrein' : p < .94 || z < 3 ? 'markt' : 'lager'; } else if (z > 2 && r() < .3 && !vor.some(v => art[v] === 'elite')) a = 'elite';
        art[id] = a; pause[id] = z < 4 && (war || a !== 'kampf' && a !== 'elite');
      }
      const eins = l.filter(x => x[0] === 1), ruhig = eins.filter(x => art[kid(1, x[1])] !== 'kampf').length; if (ruhig * 2 > eins.length) continue; // gleich nach dem ersten Kampf steht immer auch ein Kampf zur Wahl
      const w = 9 * (M.min(2, n('markt')) + M.min(2, n('schrein')) + M.min(2, n('elite'))) + 2 * M.min(2, n('frage')) + (n('elite') < 6 ? 1 : 0); if (w > wert) { wert = w; best = art; } if (w === 59) break;
    }
    for (const [z, s] of l) neu(z, s, best[kid(z, s)]);
  }
  Object.assign(neu(0, 2, 'kampf'), { dx: 0, dy: 0, std: 0 });
  for (let s = 0; s < C; s++) if (da[kid(1, s)]) kant.push([kid(0, 2), kid(1, s)]); kant.push(...[...kanten].map(k => k.split('>')));
  if (!alt) stationen(); else for (let z = 1; z <= OBEN; z++) for (let s = 0; s < C; s++) if (da[kid(z, s)]) {
    const vor = z > 1 ? kant.filter(k => k[1] === kid(z, s)).map(k => liste[k[0]].art) : []; let art, n = 0;
    do { const q = r(); art = z === OBEN ? 'lager' : z === 5 ? 'truhe' : q < .46 ? 'kampf' : q < .62 ? 'elite' : q < .76 ? 'frage' : q < .87 ? 'schrein' : q < .95 ? 'markt' : 'lager'; }
    while (n++ < 40 && z !== OBEN && z !== 5 && (z < 3 && (art === 'elite' || art === 'lager') || z === OBEN - 1 && art === 'lager' || art !== 'kampf' && vor.includes(art)));
    neu(z, s, art);
  }
  // Jede Karte hat mindestens zwei Händler, zwei Schreine und zwei Anführer
  if (alt) for (const [art, a, b] of [['markt', 2, 7], ['schrein', 2, 8], ['elite', 3, 8]]) { let n = Object.values(liste).filter(k => k.art === art).length; const l = Object.values(liste).filter(k => k.z >= a && k.z <= b && k.art === 'kampf'); while (n++ < 2 && l.length) l.splice(any(l.length), 1)[0].art = art; }
  for (const k of Object.values(liste)) if (k.art === 'kampf' && k.z > 1) { if (r() < .4) k.w = ['w_blut', 'w_nebel', 'w_flut'][any(3)]; if (r() < .3) k.kg = ['heil', 'nah', 'klein'][any(3)]; }
  Object.assign(neu(OBEN + 1, 2, 'boss'), { dx: 0, dy: 0, std: 3 }); for (let s = 0; s < C; s++) if (da[kid(OBEN, s)]) kant.push([kid(OBEN, s), kid(OBEN + 1, 2)]);
  if (bekannt.size > 50) bekannt.clear(); const k = { liste, kant }; bekannt.set(merk, k); return k;
};
G.aktVon = z => z >= Z.AKTE[2] ? 2 : z >= Z.AKTE[1] ? 1 : 0;
// Karte des Tages: überall dieselbe, ohne Ahnenbaum und mit allen Fusionen
G.tagesKarte = tag => G.neueKarte('', 0, G.mulberry(+String(tag).replace(/\D/g, '')));

// ---------- Regeln je Spiel, von sim.js eingehängt ----------
G.REISE_REGELN = X => {
  const { S, C, N, rng, pick, each, has, rollGold, silber, reset, summon, out, homeOf, free } = X, M = G.MATH;
  const an = () => !!S.reise && !S.endless && !S.nacht, karte = () => G.reiseKarte(S.trail, S.reise.alt), knoten = () => an() ? karte().liste[S.reise.pos] : null, kampf = k => !!k && (k.art === 'kampf' || k.art === 'elite' || k.art === 'boss');
  const hat = id => S.players.some(p => p.baum && p.baum.includes(id)), von = (i, id) => { const b = S.players[i] && S.players[i].baum; return !!b && b.includes(id); }, selbst = id => von(S.cur, id);
  // Rang einer Fähigkeit, 0 = nicht gelernt: bei Spieler i, oder der höchste in der Gruppe
  // Welches Ereignis an einem Knoten wartet: passend zu Ort und Schwur und in einem Run nie zweimal, solange der Vorrat reicht
  const ereignis = k => {
    const r = G.mulberry(S.trail * 37 + 613), l = G.EREIGNISSE.map((_, i) => i), o = []; while (l.length) o.push(l.splice((r() * l.length) | 0, 1)[0]);
    const eide = S.players.map(p => p.schwur), passt = (i, z) => { const e = G.EREIGNISSE[i]; return (!e.ort || e.ort === S.reise.akte[G.aktVon(z)].ort) && (!e.schwur || eide.includes(e.schwur)); };
    o.sort((a, b) => (G.EREIGNISSE[b].schwur ? 1 : 0) - (G.EREIGNISSE[a].schwur ? 1 : 0)); // Ereignisse eures Schwurs kommen sicher vor
    const fragen = Object.values(karte().liste).filter(q => q.art === 'frage').sort((a, b) => a.z - b.z || a.s - b.s); let w = 0; for (const q of fragen) { let i = o.findIndex(x => passt(x, q.z)); w = i < 0 ? q.e : o.splice(i, 1)[0]; if (q.id === k.id) break; } return w;
  };
  const chefVon = k => G.anfuehrer(S.trail, k, G.aktVon(k.z) > 1 || S.reise.finster > 5 ? 2 : 1);
  const rang = (i, id) => von(i, id + '_3') ? 3 : von(i, id + '_2') ? 2 : von(i, id) ? 1 : 0, bester = id => S.players.reduce((m, _, i) => M.max(m, rang(i, id)), 0);
  const grenze = z => M.max(3, C.cap(M.min(C.WAVES, z + 1)) - 2);
  function neu(tag) { // der erste Akt spielt dort, wo man ist; danach zwei andere Orte, jeder mit einem seiner Heere
    const r = G.mulberry(S.trail * 41 + 77), da = G.HEERE[S.heer].ort || 'wald', orte = Object.keys(G.ORTE).filter(o => o !== da), l = [{ ort: da, heer: S.heer, karte: G.KOOP ? G.MAPSEED : 0 }];
    for (let i = 0; i < 2; i++) { const ort = orte.splice((r() * orte.length) | 0, 1)[0], h = Object.keys(G.HEERE).filter(k => (G.HEERE[k].ort || 'wald') === ort); l.push({ ort, heer: h[(r() * h.length) | 0], karte: G.KOOP ? G.neueKarte(ort, 0, r) : 0 }); }
    S.reise = { regel: 2, akte: l, pos: kid(0, 2), weg: [kid(0, 2)], ruhm: 0, rast: 0, finster: 0, gefangen: [], lager: null, markt: 0, schleich: 0, retter: 0, tag: tag || 0 };
  }
  const naechste = () => { const { pos, schleich } = S.reise, K = karte(), z = K.liste[pos].z + 1; return Object.values(K.liste).filter(k => k.z === z && (schleich || K.kant.some(e => e[0] === pos && e[1] === k.id))).map(k => k.id); };
  const zurKarte = () => { S.phase = 'bless'; S.offerKind = 'karte'; S.offers = naechste(); };
  const fundListe = n => { const l = Object.keys(G.FUNDE).filter(k => !has(k)), o = []; while (o.length < n && l.length) o.push(l.splice((rng() * l.length) | 0, 1)[0]); return o; };
  const fuell = (o, n) => { for (let i = 0; o.length < n && i < 60; i++) { const s = silber(); if (!o.some(x => x.split(':')[0] === s.split(':')[0])) o.push(s); } return o; };
  // Beute nach einem Kampf; null = die übliche
  function beute() {
    const k = knoten(); if (k.art !== 'elite') return null; if (S.reise.element === 1) { S.offerKind = 'element'; return S.dinge.elemente(); } const l = Object.keys(G.HEERE[S.heer].waves[k.z]).filter(e => !G.ENEMIES[e].boss && !G.ENEMIES[e].fly && !G.ENEMIES[e].big);
    S.offerKind = 'anfuehrer'; return [...fuell(fundListe(2), 2), 'g_' + pick(l)];
  }
  // Eine Station ohne Kampf ist vorbei: halber Sold, die nächste Etappe, frische Ware
  function weiter() {
    const k = knoten(); each(() => { S.earned = M.floor(S.einkommen(null).reduce((a, x) => a + x[1], 0) * (hat('i7') ? 1 : Z.STATION)); S.gold += S.earned; }); S.lastReport = [];
    each(ersteWahl); S.reise.lager = null; S.reise.markt = 0; S.reise.stand = S.reise.frisch = null; S.wave = M.min(C.WAVES, k.z + 2); each(() => S.rollShop(true)); zurKarte();
  }
  const leute = i => [...S.units.filter(u => u.owner === i), ...S.players[i].bench].filter(Boolean);
  const bereit = () => { S.phase = 'prep'; S.offers = []; each(() => { S.eis = false; }); S.units.forEach(reset); };
  function betrete(id) {
    const R = S.reise, K = karte(), k = K.liste[id], war = G.aktVon(K.liste[R.pos].z); if (!K.kant.some(e => e[0] === R.pos && e[1] === id)) R.schleich = 0;
    for (const p of S.players) p.neuDing = []; R.pos = id; R.weg.push(id); S.weg = null; S.heer = R.akte[G.aktVon(k.z)].heer; if (G.aktVon(k.z) !== war) { S.fund = null; each(() => { if (!selbst('h4')) return; const l = [...S.units.filter(u => u.owner === S.cur), ...S.bench].filter(u => u && G.CLASSES[u.key] && u.lvl === 1); if (l.length) { const u = pick(l); u.lvl = 2; if (u.c >= 0) reset(u); } }); }
    if (kampf(k)) { S.weg = k.w; return bereit(); }
    if (k.art === 'markt') { R.markt = 1; bereit(); R.stand = auslage(); R.frisch = []; R.stein = 0; return each(() => S.rollShop(true)); }
    S.phase = 'bless';
    if (k.art === 'schrein') { S.offerKind = 'geister'; S.offers = rollGold(hat('i2') ? 4 : 3); if (hat('i8') && !R.zwie && S.offers.length > 1) R.zwie = 1; if (!S.offers.length) { S.offerKind = 'beute'; S.offers = fuell([], 3); } }
    else if (k.art === 'truhe') { S.offerKind = 'truhe'; S.offers = fuell(fundListe(3), 3); S.dinge.fallen('truhe'); if (hat('i3')) each(() => { S.gold += bester('i3') > 1 ? 10 : 6; }); }
    else if (k.art === 'lager') { S.offerKind = 'lager'; S.offers = Object.keys(G.LAGER); }
    else { S.offerKind = 'ereignis'; const n = ereignis(k), kann = o => S.players.every((p, i) => (!(o.gold < 0) || p.gold >= -o.gold) && (!o.opfer || leute(i).length > 1)); S.offers = G.EREIGNISSE[n].o.map((o, i) => [o, `e_${n}_${i}`]).filter(([o]) => kann(o)).map(x => x[1]); } // was sich jemand nicht leisten kann, steht nicht zur Wahl
  }
  // ---------- Händler ----------
  // Was außer Trupps ausliegt: zwei Segen, ein Fundstück, ein Mann fürs Gefolge und unter der Theke ein Geschenk mit Fluch. Es gehört allen Spielern gemeinsam
  function auslage() {
    const l = [...rollGold(2).map(id => [id, 'segen']), ...fundListe(1).map(id => [id, 'fund'])]; for (let i = 0; i < 30; i++) { const s = silber(); if (/^s_(schaden|leben|reichweite|tempo)/.test(s) && !s.endsWith('undefined')) { l.push([s, 'silber']); break; } }
    const f = Object.keys(G.CURSES).filter(k => !has(k) && (k !== 'f_tor' || S.castleMax > 45) && (k !== 'f_ahnen' || rollGold(1).length)); if (f.length) l.push([pick(f), 'fluch']); if (rng() < G.FALL.CHANCE.markt) { const d = S.dinge.zufall(S.cur, 'markt', (k, r) => S.players.some((_, i) => S.dinge.hat(i, k, r))); if (d) l.unshift([d, 'ding']); } return l.map(([id, art]) => ({ id, art }));
  }
  const rabatt = () => S.reise && S.reise.markt ? (selbst('k3') ? Z.RABATT : 0) - (S.reise.finster > 6 ? 2 : 0) : 0;
  // Alles, was der Händler neben den Trupps gerade tut: [{ k, art, id, preis }]. k benennt es für handeln()
  function angebote() {
    const R = S.reise, P = Z.MARKT, preis = (art, mit) => P[art] && M.max(1, P[art] + (mit ? P.MIT * (N - 1) : 0) - rabatt()), l = []; if (!R || !R.markt) return l;
    (R.stand || []).forEach((w, i) => { if (w) l.push({ k: 'w' + i, art: w.art, id: w.id, preis: w.art === 'ding' ? M.max(1, G.FALL.PREIS[G.DING.rang(w.id)] - rabatt()) : preis(w.art, 1) }); });
    for (const id of Object.keys(G.CURSES)) if (X.fluch(id) > (R.frisch || []).filter(k => k === id).length) l.push({ k: id, art: 'bann', id, preis: preis('bann') });
    if (!R.stein && S.castle < S.castleMax) l.push({ k: 'stein', art: 'stein', preis: preis('stein') }); if (R.rast > 0) l.push({ k: 'boten', art: 'boten', preis: preis('boten') }); return l;
  }
  function handeln(k) {
    const R = S.reise; if (!R || !R.markt || S.phase !== 'prep') return { err: 'Hier ist kein Händler.' }; const a = angebote().find(x => x.k === k); if (!a) return { err: 'Das ist schon weg.' }; if (S.gold < a.preis) return { err: 'Nicht genug Gold.' };
    if (a.art === 'ding' && S.dinge.hat(S.cur, a.id, G.DING.rang(a.id))) return { err: 'Das habt ihr schon, und mindestens so gut.' };
    S.gold -= a.preis; if (a.art === 'ding') { R.stand[+k.slice(1)] = null; S.dinge.gib(S.cur, a.id); } else if (a.art === 'stein') { burg(Z.MARKT.STEIN); R.stein = 1; } else if (a.art === 'boten') R.rast--;
    else if (a.art === 'bann') { R.bann = { ...R.bann, [a.id]: ((R.bann || {})[a.id] || 0) + 1 }; X.wall(); }
    else { R.stand[+k.slice(1)] = null; if (a.art === 'fluch') R.frisch.push(a.id); S.addBlessing(a.id); } return { ok: 1, art: a.art, id: a.id }; // ein frischer Fluch lässt sich erst beim nächsten Händler bannen
  }
  const burg = n => { S.castle = M.max(1, M.min(S.castleMax, S.castle + n)); }, ersteWahl = () => { if (selbst('k7') && S.freeRolls < 1) S.freeRolls = 1; }, rast = () => [Z.RAST, Z.RAST_GUT, Z.RAST_BEST][bester('b2')] - (S.reise.finster > 2 ? 6 : 0);
  function wirke(id) {
    const R = S.reise, [k, a, b] = id.split('_');
    if (id === 'r_rast') { burg(rast()); R.rast++; } else if (id === 'r_drill') S.addBlessing('s_drill');
    else if (k === 'g') R.gefangen.push(a);
    else if (k === 'e') {
      const e = G.EREIGNISSE[a].o[b]; let o = e; S.folge = ''; if (e.glueck) { const t = e.glueck[rng() < e.glueck[0] ? 1 : 2]; S.folge = t.text; o = { ...e, ...t, gold: (e.gold || 0) + (t.gold || 0) }; }
      if (o.mauer) { R.mauer = (R.mauer || 0) + o.mauer; X.wall(); burg(o.mauer); } if (o.hinter) R.hinter = (R.hinter || 0) + 1; if (o.segen) S.addBlessing(rollGold(1)[0] || silber()); if (o.silber) S.addBlessing(silber()); for (let i = 0; i < (o.drill || 0); i++) S.addBlessing('s_drill');
      if (o.gefangen) R.gefangen.push(pick(Object.keys(G.HEERE[S.heer].waves[M.min(8, knoten().z)]).filter(x => !G.ENEMIES[x].boss && !G.ENEMIES[x].fly && !G.ENEMIES[x].big)));
      if (o.wuerfe) each(() => { S.freeRolls += o.wuerfe; }); if (o.opfer) each(i => { const u = leute(i).sort((a, b) => S.value(a) - S.value(b) || (a.c < 0 ? -1 : 0) - (b.c < 0 ? -1 : 0))[0], j = S.bench.indexOf(u); if (j >= 0) S.bench[j] = null; else S.units = S.units.filter(w => w !== u); if (u) S.dinge.ablegen(u); });
      if (o.burg) burg(o.burg); if (o.ruhm) R.ruhm += o.ruhm; if (o.fluch) S.addBlessing(o.fluch); if (o.fund) S.addBlessing(fundListe(1)[0] || silber());
      each(() => { if (o.trupp) { const i = S.bench.indexOf(null); if (i < 0 || S.gold + o.gold < 0) return; S.bench[i] = S.makeUnit(pick(X.classPool()), 2); } if (o.gold) S.gold = M.max(0, S.gold + o.gold); }); const g = bester('i1'); if (g > 1) each(() => { S.gold += g > 2 ? 4 : 2; });
    } else S.addBlessing(id);
  }
  // Jede Wahl der Reise läuft über S.chooseBlessing, online also über die Abstimmung. Die Karte selbst, das Lager und Ereignisse kann man nicht ausschlagen
  function wahl(id) {
    const art = S.offerKind, muss = art === 'karte' || art === 'lager' || art === 'ereignis'; if (!S.offers.includes(id)) id = muss ? S.offers[S.offers.length - 1] : null;
    if (art === 'karte') return betrete(id);
    if (art === 'element') { S.reise.element = 0; if (id) S.players.forEach((_, i) => S.dinge.gib(i, id)); S.offers = beute(); return; } // danach die übliche Beute des Anführers
    if (id) wirke(id);
    if (art === 'lager' && hat('b4') && !S.reise.lager) { S.reise.lager = id; S.offers = S.offers.filter(o => o !== id); return; }
    if (art === 'geister' && S.reise.zwie === 1) { S.reise.zwie = 2; S.offers = S.offers.filter(o => o !== id); if (id && S.offers.length) return; } // Zwiegespräch: noch ein Segen vom selben Schrein
    if (kampf(knoten())) zurKarte(); else weiter();
  }
  // Gewonnener Kampf: Ruhm und Kopfgeld. S.kopf = true oder false, wenn eines ausgesetzt war
  function sieg() {
    const k = knoten(), R = S.reise, r = Z.RUHM; R.hinter = 0; R.ruhm += k.art === 'boss' ? r.boss : k.art === 'elite' ? r.elite + (hat('i4') ? 1 : 0) : k.w === 'w_blut' ? r.blut : r.kampf; S.kopf = null;
    if (k.kg) { S.kopf = k.kg === 'heil' ? !S.leaked : k.kg === 'nah' ? !S.units.some(u => G.def(u.key).kind === 'ranged') : S.players.every((_, i) => S.units.filter(u => u.owner === i).length <= grenze(k.z)); if (S.kopf) { R.ruhm += r.kopf; const g = bester('i6') * 3; if (g) each(() => { S.gold += g; S.players[S.cur].sold += g; }); } }
    if (hat('b6')) burg(bester('b6'));
  }
  const mehr = (l, n) => { const o = { ...l }, k = Object.keys(o).filter(e => !G.ENEMIES[e].boss && !G.ENEMIES[e].big).sort((a, b) => o[b] - o[a])[0]; o[k] += n; return o; };
  return {
    ereignis, zeichen: k => chefVon(k).zeichen, anfuehrer: k => chefVon(k).name, von, rang, ersteWahl, angebote, handeln, rabatt, an, knoten, zumKampf: () => kampf(knoten()), neu, beute, wahl, sieg, weiter, hat, selbst, rast, grenze,
    haelt: () => { const R = S.reise; if (!an() || !R.retter) return false; R.retter = 0; S.castle = 20; S.gateT = 4; return true; },
    komposition(l) { const k = knoten(), f = S.reise.finster, schar = X.fluch('f_schar'); if (schar > 0) l = mehr(l, 2 * schar); if (S.reise.hinter > 0) l = mehr(l, 2 * S.reise.hinter); if (k.art === 'kampf' && f > 8) l = mehr(l, 2); if (k.art === 'elite') return { ...l, koloss: (l.koloss || 0) + 1 + (f > 1 ? 1 : 0) }; if (k.art === 'boss' && (S.reise.rast || f > 4)) return mehr(l, S.reise.rast * Z.NACHSCHUB + (f > 4 ? 4 : 0)); return l; },
    gegner(e) { const k = knoten(), f = S.reise.finster; let hp = (f > 0 ? 1.25 : 1) * (f > 5 ? 1.25 : 1) * (f > 7 ? 1.25 : 1) * (f > 9 ? 1.3 : 1), dmg = (f > 3 ? 1.35 : 1) * (f > 9 ? 1.3 : 1); if (f > 6) e.spd *= 1.06; if (k.art === 'elite') { hp *= Z.ELITE.HP; dmg *= Z.ELITE.DMG; } e.maxHp = e.hp *= hp; e.dmg *= dmg; if (G.isNight(k.std + 1)) e.spd *= Z.NACHT.SPD; },
    gold: () => { const k = knoten(); return !k ? [] : [['Beute des Anführers', k.art === 'elite' ? Z.ELITE.GOLD : 0], ['Beute im Dunkeln', kampf(k) && G.isNight(k.std + 1) ? Z.NACHT.GOLD : 0], ['Zinsen', M.min(rang(S.cur, 'k6'), M.floor(S.gold / 8))]]; },
    start() { S.units.forEach(u => { const r = u.s.kind === 'ranged' ? rang(u.owner, 'm6') : 0; if (r) { u.haste = 8; u.hasteF = 1 + .1 * r; u.hasteVon = null; } }); if (has('u_trommel')) S.units.forEach(u => { u.haste = 10; u.hasteF = 1.25; u.hasteVon = null; }); if (!an()) return; // Gefangene stehen vor dem Tor und kämpfen bis zum Ende der Welle
      S.reise.gefangen.forEach((key, i) => { const d = G.ENEMIES[key], g = homeOf(i % N), p = out(g, 4.5), sc = G.waveScale(S.wave), [a, b] = G.outward(p.x, p.z), q = (i % 3 - 1) * 1.6; summon('shadow', p.x - b * q, p.z + a * q, d.hp * sc * 1.5, d.dmg * G.waveDmg(S.wave) * 1.5, null, { ttl: 999, scale: 1.15, von: key }); }); },
    mauer: () => S.reise ? [0, 10, 15, 20][bester('b1')] + (hat('b3') ? 10 : 0) - (S.reise.finster > 7 ? 25 : 0) + (S.reise.mauer || 0) : 0,
    // Freischaltungen eines Spielers, einmal vor der ersten Welle: Fähigkeiten, gelernte Klassen, Stufe der Finsternis
    baum(ids, lehr, finster) {
      const p = S.players[S.cur], R = S.reise; if (!R || R.tag || S.phase !== 'prep' || S.wave !== 1 || R.weg.length > 1 || p.baum) return { err: 'Der Ahnenbaum wirkt nur vor dem ersten Kampf.' };
      if (!Array.isArray(ids) || !Array.isArray(lehr) || !Number.isInteger(finster) || finster < 0 || finster > G.FINSTER.length) return { err: 'Das kennt der Ahnenbaum nicht.' };
      const wund = S.castleMax - S.castle; p.baum = Object.keys(G.BAUM).filter(k => ids.includes(k)); p.lehr = G.CLASS_KEYS.filter(k => Z.START.includes(k) || lehr.includes(k)); R.finster = M.max(R.finster, finster);
      const k1 = rang(S.cur, 'k1'); S.gold += (k1 ? 2 + k1 : 0) + (selbst('k4') ? 3 : 0); S.freeRolls += 2 * rang(S.cur, 'k2'); if (selbst('b5')) R.retter = 1; if (selbst('i5')) R.schleich = 1;
      // Gaben für alle folgen allein aus S.trail und stehen sortiert: Im Koop kommen die Bäume der Mitspieler auf jedem Rechner in anderer Reihenfolge an
      const wurf = (l, n) => l[(G.mulberry(S.trail * 19 + n)() * l.length) | 0], gabe = id => { if (!has(id)) S.addBlessing(id); };
      if (selbst('w7')) gabe(wurf(Object.keys(G.FUNDE), 3)); if (selbst('w8')) gabe(wurf(Object.keys(G.BLESSINGS).filter(k => { const b = G.BLESSINGS[k]; return b.tier === 'a' && !b.duo && !b.cls && b.g !== 'namenlos'; }), 5)); S.blessings.sort();
      X.wall(); S.castle = M.max(1, S.castleMax - wund); S.units.forEach(reset); if (selbst('k5')) S.shop.push(pick(X.classPool()));
      if (selbst('k8')) { const i = S.bench.indexOf(null); if (i >= 0) S.bench[i] = S.makeUnit(pick(X.classPool()), 2); } return { ok: 1 };
    },
    // Lehrbriefe mitten im Run: Klassen lernen, damit eine Fusion sofort geht. Den Ruhm zieht die Oberfläche ab (chronik.js)
    brief(ks) {
      const p = S.players[S.cur]; if (!S.reise || !p.lehr || S.phase !== 'prep' || !Array.isArray(ks) || !ks.length || !ks.every(k => G.CLASS_KEYS.includes(k) && !p.lehr.includes(k))) return { err: 'Diesen Lehrbrief gibt es gerade nicht.' };
      p.lehr = G.CLASS_KEYS.filter(k => p.lehr.includes(k) || ks.includes(k)); return { ok: 1 };
    },
    laden(d) { const r = d.reise, K = r && Array.isArray(r.akte) && r.akte.length === 3 && r.akte.every(a => a && G.HEERE[a.heer]) && G.reiseKarte(S.trail, !r.regel); S.reise = K && K.liste[r.pos] ? r : null; if (S.reise && !r.regel) r.alt = 1; },
    // Neuer Akt: Jeder Trupp nimmt den nächsten freien Platz auf seiner Seite, sonst geht er in die Reserve, sonst gibt es sein Gold
    platz(c, r) { let best = null, bd = 1e9; const s = c < 0 ? 0 : G.sideOf(c + 1, r + 1); for (let a = 0; a < C.W; a++) for (let b = 0; b < C.H; b++) { const d = (a - c) * (a - c) + (b - r) * (b - r); if (d < bd && G.sideOf(a + 1, b + 1) === s && free(null, a, b)) { bd = d; best = [a, b]; } } return best; },
    bild(id) { // Name und Beschreibung für die Oberfläche
      const [k, a, b] = id.split('_'); if (G.FUNDE[id]) return { ...G.FUNDE[id], rank: 'fund', source: 'gilt den ganzen Run' };
      if (G.LAGER[id]) return { ...G.LAGER[id], ...(id === 'r_rast' ? { desc: `Die Burg erhält ${rast()} Leben zurück.`, price: 'Der Wald rückt nach: Beim Boss kommen zwei Haufen mehr.' } : {}), rank: 'fund', source: 'Lagerfeuer' };
      if (k === 'a' && G.DING.kennt(id)) return { name: G.DING.name(id), desc: G.DING.desc(id), rank: 'ding', source: `${G.DING.selten(id)}, Ausrüstung` };
      if (k === 'g' && G.ENEMIES[a]) return { name: `Gefangene: ${G.ENEMIES[a].name}`, desc: 'Ein Haufen von ihnen kämpft vermummt für euch vor dem Tor, in jedem Kampf.', rank: 'fund', source: 'gilt den ganzen Run', bild: 'f_schar' };
      if (k === 'e' && G.EREIGNISSE[a] && G.EREIGNISSE[a].o[b]) return { ...G.EREIGNISSE[a].o[b], desc: G.EREIGNISSE[a].o[b].desc.replace(N > 1 ? '~' : ' für jeden', ''), bild: G.EREIGNISSE[a].bild, rank: 'fund', source: G.EREIGNISSE[a].name };
      const n = k === 'k' && S.reise && karte().liste[id]; return n ? { name: G.ARTEN[n.art].name, desc: '', rank: 'fund', source: 'Wegekarte' } : null;
    },
  };
};
}
