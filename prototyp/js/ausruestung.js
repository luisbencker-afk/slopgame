// Ausrüstung: Waffen und Banner, die im Kampf fallen. Jeder Trupp trägt höchstens ein Stück. Regeln ohne Grafik, geladen vor sim.js
// Ein Stück ist eine Zeichenkette: 'a_beil' gewöhnlich, 'a_beil~1' selten, '~2' episch, '~3' legendär, beim Veteranenbanner dahinter der Zähler: 'a_veteran~2:3'
// u.ding = getragen, S.players[i].ruest = Kammer des Spielers. Jeder Spieler hat jedes Stück höchstens einmal, ein besseres ersetzt das alte an Ort und Stelle
// Jedes Stück sucht sich selbst einen Trupp (verteile). S.players[i].hand = Kennungen der Stücke, über die der Spieler selbst entschieden hat: Die trägt, wem er sie gab, und was er ablegte, bleibt liegen
// fuer: 'nah' (Nahkämpfer und Springer), 'fern' (Schützen) oder 'alle'. w = Werte je Seltenheit, held = Name des legendären Stücks, desc(Wert, Seltenheit)
{
const NTE = ['', '', 'zweite', 'dritte', 'vierte', 'fünfte'], jeder = (n, was) => n < 2 ? `Jeder ${was}` : `Jeder ${NTE[n]} ${was}`, um = L => L > 2 ? 'Alle eure Trupps' : 'Der Träger und alle Trupps in seiner Nähe';
// el = Element der epischen und legendären Fassung (js/elemente.js), k = dessen Stärke in Prozent des Schadens, episch und legendär
G.DINGE = {
  a_beil: { name: 'Henkersbeil', held: 'Kopfernte', fuer: 'nah', w: [45, 70, 110, 250], desc: (v, r) => `${v} % mehr Schaden. Nach jedem getöteten Gegner trifft der nächste Schlag doppelt.${r > 2 ? ' Gegner unter einem Viertel ihres Lebens sterben sofort, außer Anführern und Bossen.' : ''}` },
  a_saeufer: { name: 'Blutsäufer', held: 'Purpurdurst', fuer: 'nah', w: [[10, 15], [15, 25], [25, 40], [50, 70]], desc: ([a, b], r) => `${a} % mehr Schaden. Der Trupp heilt sich um ${b} % des Schadens, den er anrichtet.${r > 2 ? ' Trupps in der Nähe heilen halb so viel mit.' : ''}` },
  a_hammer: { name: 'Vulkanhammer', held: 'Weltenbrecher', fuer: 'nah', el: 'lava', k: [80, 150], kurz: ['Schläge beben. Lava bricht aus dem Boden.', 'Reißt Lavagräben quer durch den Weg.'], w: [[2, 90, 2], [2, 170, 2], [1, 190, 2], [1, 320, 3]], desc: ([n, d, w], r) => `${jeder(n, 'Schlag')} bebt: Er trifft ringsum alle mit ${d} % Schaden und betäubt sie kurz.${r > 2 ? ' Alle 3 Sekunden reißt ein Lavagraben quer durch den Weg auf.' : r > 1 ? ' Alle 4 Sekunden bricht dabei Lava aus dem Boden.' : ''}` },
  a_schild: { name: 'Schild der Ahnen', held: 'Walburgas Trotz', fuer: 'nah', w: [[60, 3, 1], [110, 6, 1], [260, 12, 3], [500, 20, 5]], desc: ([l, a, b], r) => `${l} % mehr Leben, ${a} mehr Rüstung und hält ${['', 'einen Gegner', 'zwei Gegner', 'drei Gegner', '', 'fünf Gegner'][b]} mehr auf.${r > 2 ? ' Trupps in der Nähe haben 10 mehr Rüstung und 40 % mehr Leben.' : ''}` },
  a_speer: { name: 'Königsspeer', held: 'Kuniberts Urteil', fuer: 'nah', el: 'blitz', k: [90, 160], kurz: ['Durchbohrt Reihen. Blitze springen über.', 'Ruft ein Gewitter auf das ganze Feld herab.'], w: [[100, 30, 1, 15], [130, 60, 1, 25], [180, 100, 3, 45], [200, 160, 4, 60]], desc: ([d, b, n, m], r) => `${m} % mehr Schaden. Jeder Treffer durchbohrt auch ${['', 'den nächsten', 'die nächsten zwei', 'die nächsten drei', 'die nächsten vier'][n]} Gegner mit ${d} % Schaden. Anführer und Bosse erleiden ${b} % mehr.${r > 2 ? ' Jeder zweite Treffer ruft ein Gewitter: Blitze fahren in drei Gegner irgendwo auf dem Feld.' : r > 1 ? ' Jeder zweite Treffer schleudert einen Blitz, der überspringt.' : ''}` },
  a_bogen: { name: 'Knochenbogen', held: 'Langer Arm des Todes', fuer: 'fern', el: 'wind', k: [80, 120], kurz: ['Schießt weiter. Böen werfen Gegner zurück.', 'Trifft auch den fernsten Gegner. Böen fegen alle zurück.'], w: [[.5, 80], [1, 110], [1.5, 280], [2, 400]], desc: ([w, d], r) => `Reicht ${['ein halbes Feld', 'ein Feld', 'anderthalb Felder', 'zwei Felder'][r]} weiter. Je ferner das Ziel, desto mehr Schaden, bis ${d} % mehr.${r > 2 ? ' Jeder Schuss trifft auch den fernsten Gegner, egal wo er steht. Jeder zweite wirft mit einer Böe alle zurück.' : r > 1 ? ' Jeder dritte Schuss wirft mit einer Böe alle am Ziel zurück.' : ''}` },
  a_koecher: { name: 'Köcher ohne Boden', held: 'Der Himmel fällt', fuer: 'fern', w: [[2, 2, 100], [2, 3, 170], [1, 4, 140], [1, 5, 300]], desc: ([n, z, d]) => `${jeder(n, 'Schuss')} trifft ${['', '', 'zwei', 'drei', 'vier', 'fünf'][z]} weitere Gegner neben dem Ziel mit ${d} % Schaden.` },
  a_glut: { name: 'Glutpfeile', held: 'Mechthilds Zorn', fuer: 'fern', el: 'feuer', k: [90, 160], kurz: ['Treffer setzen Gegner und Boden in Brand.', 'Jeder Treffer entfacht einen Flächenbrand.'], w: [150, 210, 460, 800], desc: (v, r) => `Jeder Treffer setzt das Ziel in Brand. Es erleidet über drei Sekunden ${v} % des Schadens noch einmal.${r > 2 ? ' Stirbt es dabei, explodiert es. Jeder Treffer entfacht einen Flächenbrand.' : r > 1 ? ' Jeder zweite Treffer setzt den Boden in Brand.' : ''}` },
  a_sichel: { name: 'Mondsichel', held: 'Ewige Nacht', fuer: 'alle', el: 'wasser', k: [120, 120], kurz: ['Eine Flutwelle spült Gegner zurück.', 'Eine Sturmflut rollt über das halbe Feld.'], w: [[45, 90], [70, 130], [50, 90], [65, 65]], desc: ([t, n], r) => r > 2 ? `${n} % mehr Schaden, bei Tag und bei Nacht. Alle 3 Sekunden rollt eine Sturmflut über das halbe Feld.` : `${t} % mehr Schaden, bei Nacht ${n} % mehr.${r > 1 ? ' Alle 5 Sekunden spült eine Flutwelle Gegner zurück.' : ''}` },
  a_zahn: { name: 'Frostzahn', held: 'Isoldes Kuss', fuer: 'alle', el: 'frost', k: [90, 160], kurz: ['Treffer verlangsamen und frieren ein.', 'Friert ganze Haufen ein, der Boden wird zu Eis.'], w: [[15, 5], [35, 4], [130, 3], [300, 2]], desc: ([d, n], r) => `${d} % mehr Schaden. Treffer verlangsamen, jeder ${NTE[n]} friert den Gegner kurz ein${r > 2 ? ' und alle neben ihm gleich mit. Unter ihnen wird der Boden zu Eis, auf dem niemand vorankommt' : ''}.` },
  a_zorn: { name: 'Banner des Zorns', held: 'Der Rote Schwur', fuer: 'alle', banner: 1, w: [10, 15, 30, 60], desc: (v, r) => `${um(r)} richten ${v} % mehr Schaden an.` },
  a_wacht: { name: 'Banner der Wacht', held: 'Der Letzte Wall', fuer: 'alle', banner: 1, w: [[3, 20], [5, 30], [10, 65], [18, 130]], desc: ([a, l], r) => `${um(r)} haben ${a} mehr Rüstung und ${l} % mehr Leben.` },
  a_hast: { name: 'Banner der Eile', held: 'Das Sturmtuch', fuer: 'alle', banner: 1, w: [12, 20, 35, 75], desc: (v, r) => `${um(r)} greifen ${v} % schneller an.` },
  a_heil: { name: 'Banner der Heilung', held: 'Gnade der Ahnen', fuer: 'alle', banner: 1, w: [2, 4, 8, 11], desc: (v, r) => `${um(r)} heilen jede Sekunde ${String(v).replace('.', ',')} % ihres Lebens.` },
  a_letzt: { name: 'Totenbanner', held: 'Das Leichentuch', fuer: 'alle', banner: 1, w: [[3, 60], [5, 80], [7, 180], [10, 280]], desc: ([s, h], r) => `Fällt der Träger, sind Trupps in seiner Nähe ${s} Sekunden unverwundbar, und alle eure Trupps greifen 8 Sekunden lang ${h} % schneller an.${r > 2 ? ' Gegner ringsum trifft das Dreißigfache seines Schadens.' : ''}` },
  a_allein: { name: 'Banner des Verstoßenen', held: 'Einer gegen alle', fuer: 'alle', w: [[45, 45], [70, 70], [130, 140], [190, 180]], desc: ([l, d], r) => `Steht kein anderer Trupp in der Nähe, hat der Träger ${l} % mehr Leben und richtet ${d} % mehr Schaden an.${r > 2 ? ' Er greift dann auch 40 % schneller an.' : ''}` },
  a_beute: { name: 'Banner der Plünderer', held: 'Knuts Erbe', fuer: 'alle', w: [[4, 4], [3, 5], [2, 8], [1, 12]], desc: ([n, m]) => `${n > 1 ? `Je ${['', '', 'zwei', 'drei', 'vier'][n]} Gegner, die der Träger tötet, bringen` : 'Jeder Gegner, den der Träger tötet, bringt'} 1 Gold, höchstens ${m} in jedem Kampf.` },
  a_veteran: { name: 'Banner der Veteranen', held: 'Die Alte Garde', fuer: 'alle', w: [9, 14, 24, 45], desc: v => `Mit jedem gewonnenen Kampf, den der Träger übersteht, bekommt er ${v} % mehr Leben und Schaden, bis ${v * 8} %.` },
};
G.SELTEN = ['Gewöhnlich', 'Selten', 'Episch', 'Legendär'];
// Es fallen nur Waffen mit Element, episch oder legendär. Alles andere pausiert: Es lädt und wirkt weiter, kommt aber nicht mehr vor. Zurückholen: IM_TOPF ändern und in WURF Anteile für die ersten beiden Seltenheiten vergeben
// CHANCE: So oft fällt je Spieler etwas oder hat der Händler ein Stück. WURF: Anteile der vier Seltenheiten in Prozent. PREIS: beim Händler
G.FALL = { IM_TOPF: k => !!G.DINGE[k].el, CHANCE: { kampf: .01, truhe: .1, elite: .5, boss: .4, markt: .08 }, WURF: { kampf: [0, 0, 88, 12], truhe: [0, 0, 88, 12], elite: [0, 0, 96, 4], boss: [0, 0, 80, 20], markt: [0, 0, 92, 8] }, PREIS: [9, 14, 26, 48] };
const NAH = 3.2, KEIN = { dot: 1, shared: 1 }, ID = d => d.split(/[~:]/)[0], rang = d => +(d.split('~')[1] || '0')[0], zahl = d => +d.split(':')[1] || 0, wert = d => G.DINGE[ID(d)].w[rang(d)];
const passt = (d, key) => { const f = G.DINGE[ID(d)].fuer, k = G.def(key).kind; return f === 'alle' || (f === 'fern' ? k === 'ranged' : k === 'melee' || k === 'leap'); };
G.DING = { id: ID, bild: d => ID(d) + (rang(d) > 1 ? '~' + rang(d) : ''), zahl, rang, wert, NAH, passt, kennt: d => typeof d === 'string' && /^a_[a-z]+(~[1-3])?(:[1-8])?$/.test(d) && !!G.DINGE[ID(d)], name: d => G.DINGE[ID(d)][rang(d) > 2 ? 'held' : 'name'], desc: d => G.DINGE[ID(d)].desc(wert(d), rang(d)), selten: d => G.SELTEN[rang(d)], element: d => rang(d) > 1 && G.DINGE[ID(d)].el || null };
const kraft = d => G.DINGE[ID(d)].k[rang(d) - 2] / 100;

G.AUSRUESTUNG = X => {
  const { S, fx, hit, burn, slow, stun, near, foes, dist, rng, ELEM } = X; let boss = 0, sek = 0;
  const ist = (u, k) => !!u.ding && ID(u.ding) === k, leute = i => [...S.units.filter(u => u.owner === i), ...S.players[i].bench].filter(Boolean);
  const alle = i => [...S.players[i].ruest, ...leute(i).map(u => u.ding).filter(Boolean)], hat = (i, k, r = 0) => alle(i).some(d => ID(d) === ID(k) && rang(d) >= r);
  const merke = (i, d, an) => { const P = S.players[i], k = ID(d); P.hand = P.hand.filter(x => x !== k); if (an) { P.hand.push(k); P.hand.sort(); } }, fest = (i, d) => S.players[i].hand.includes(ID(d));
  const ablegen = u => { if (u.ding) { merke(u.owner, u.ding, 0); S.players[u.owner].ruest.push(u.ding); } u.ding = null; };
  // Der stärkste Trupp zuerst. Gleichstand entscheidet der Platz, denn die Reihenfolge in S.units ist auf jedem Rechner anders
  const staerke = (a, b) => S.value(b) - S.value(a) || b.lvl - a.lvl || a.c - b.c || a.r - b.r;
  // Wer Stück d bekäme: erst das Feld, dann die Reserve, jeweils erst wer nichts trägt, mit tausch auch wer von selbst etwas von niedrigerer Seltenheit trägt
  function suche(i, d, tausch) {
    for (const l of [S.units.filter(u => u.owner === i), S.players[i].bench.filter(Boolean)]) {
      const p = l.filter(u => passt(d, u.key)).sort(staerke), u = p.find(u => !u.ding) || tausch && p.filter(u => rang(u.ding) < rang(d) && !fest(i, u.ding)).sort((a, b) => rang(a.ding) - rang(b.ding))[0]; if (u) return u;
    }
    return null;
  }
  const melde = m => { S.zuteilung.push(m); if (S.zuteilung.length > 24) S.zuteilung.shift(); };
  // Stück d aus der Kammer anlegen. Was es verdrängt, sucht sich selbst noch einen freien Trupp
  function vergib(i, d, tausch) {
    const P = S.players[i], u = suche(i, d, tausch); if (!u) return false; const alt = u.ding; P.ruest.splice(P.ruest.indexOf(d), 1); u.ding = d; S.frisch(u); melde({ p: i, d, alt });
    if (alt) { P.ruest.push(alt); vergib(i, alt); } return true;
  }
  const kreis = (u, weit) => S.units.filter(w => w.alive && (dist(w, u) < NAH || weit && w.owner === u.owner)), umfeld = u => kreis(u, rang(u.ding) > 2); // legendäre Banner erreichen alle eigenen Trupps
  // Was epische und legendäre Waffen mit ihrem Element anrichten; n = Treffer des Trupps in dieser Welle
  function macht(k, u, e, n, d, L) {
    if (k === 'a_glut') { ELEM.trifft('feuer', e, d, u, 1); if (L || n % 2 === 0) { fx('entfacht', { x: e.x, z: e.z, r: L ? 1.9 : 1.3 }); ELEM.flaeche('feuer', e.x, e.z, L ? 1.9 : 1.3, L ? 5 : 3.5, u, d); } }
    else if (k === 'a_hammer') { if (!ELEM.bereit(u, L ? 3 : 4)) return; const [a, b] = G.outward(e.x, e.z); if (L) for (const q of [-2.4, -.8, .8, 2.4]) ELEM.lava(e.x - b * q, e.z + a * q, 1, 4.5, u, d); else ELEM.lava(e.x, e.z, 1.3, 4, u, d); }
    else if (k === 'a_speer') { if (n % 2) return; if (!L) return ELEM.trifft('blitz', e, d, u); const l = S.enemies.filter(x => x.alive && x !== e), z = [e]; while (z.length < 3 && l.length) z.push(l.splice((rng() * l.length) | 0, 1)[0]); for (const x of z) { fx('donner', { x: x.x, z: x.z }); ELEM.trifft('blitz', x, d, u); } }
    else if (k === 'a_zahn') { ELEM.trifft('frost', e, d, u); if (L && ELEM.bereit(u, 4)) ELEM.flaeche('eis', e.x, e.z, 2.4, 4, u, d); }
    else if (k === 'a_sichel') { if (ELEM.bereit(u, L ? 3 : 5)) ELEM.welle(u, e, L ? 2.5 : 1.6, L ? 12 : 7, d); }
    else if (k === 'a_bogen') { if (n % (L ? 2 : 3) === 0) ELEM.trifft('wind', e, d, u); }
  }
  const A = {
    // Drei epische Waffen zur Wahl, jede mit einem anderen Element; zuerst solche, die einer der Trupps tragen kann
    elemente() { const l = Object.keys(G.DINGE).filter(k => G.DINGE[k].el), o = []; for (const f of [k => S.units.some(u => passt(k, u.key)), () => true]) { const p = l.filter(k => !o.includes(k + '~2') && f(k)); while (o.length < 3 && p.length) o.push(p.splice((rng() * p.length) | 0, 1)[0] + (rng() * 100 < G.FALL.WURF.elite[3] ? '~3' : '~2')); } return o; },
    alle, hat, ablegen,
    // Was in der Kammer wartet, geht an freie Trupps, das Seltenste zuerst. vor = Kammer vor der Aktion: Was seitdem dazukam, darf auch Schwächeres ersetzen
    verteile(i, vor) { for (const d of S.players[i].ruest.filter(d => !fest(i, d)).sort((a, b) => rang(b) - rang(a) || (a < b ? -1 : 1))) if (S.players[i].ruest.includes(d)) vergib(i, d, vor && !vor.includes(d)); },
    // Vorschau für die Oberfläche, ändert nichts: { hat } schon mindestens so gut da, { u, alt } Trupp und was er dafür ablegt, u = null: wartet in der Kammer
    ziel(i, d) { if (hat(i, d, rang(d))) return { hat: 1 }; const u = leute(i).find(u => u.ding && ID(u.ding) === ID(d)) || suche(i, d, 1); return { u, alt: u && u.ding || null }; },
    // Erst die Seltenheit, dann ein Stück, das der Spieler so gut noch nicht hat, zuerst nur solche, die einer seiner Trupps tragen kann
    zufall(i, art, ohne = () => false) {
      const W = G.FALL.WURF[art]; let x = rng() * 100, r = 3; for (let k = 0; k < 3; k++) if ((x -= W[k]) < 0) { r = k; break; }
      const l = Object.keys(G.DINGE).filter(k => G.FALL.IM_TOPF(k) && !hat(i, k, r) && !ohne(k, r)), t = leute(i), p = l.filter(k => t.some(u => passt(k, u.key))), q = p.length ? p : l; return q.length ? q[(rng() * q.length) | 0] + (r ? '~' + r : '') : null;
    },
    gib(i, d) {
      if (!d || hat(i, d, rang(d))) return; const P = S.players[i], k = ID(d), neu = alt => d + (zahl(alt) ? ':' + zahl(alt) : ''), j = P.ruest.findIndex(x => ID(x) === k), w = leute(i).find(u => u.ding && ID(u.ding) === k);
      if (j >= 0) d = P.ruest[j] = neu(P.ruest[j]); else if (w) { d = w.ding = neu(w.ding); S.frisch(w); } else P.ruest.push(d); P.neuDing.push(d);
      if (w) return melde({ p: i, d, alt: null }); merke(i, d, 0); if (!vergib(i, d, 1)) melde({ p: i, d, alt: null });
    },
    fallen(art) { for (let i = 0; i < S.players.length; i++) if (G.FALL.CHANCE[art] >= 1 || rng() < G.FALL.CHANCE[art]) A.gib(i, A.zufall(i, art)); },
    // Trupp u bekommt Stück d aus der Kammer oder von einem anderen eigenen Trupp; der übernimmt dafür, was u trug, wenn es ihm passt. d = null legt ab. Beides gilt als Wunsch des Spielers und bleibt so
    ruesten(u, d) {
      const i = u.owner, P = S.players[i]; if (d === null) { if (!u.ding) return { err: 'Dieser Trupp trägt nichts.' }; const x = u.ding; ablegen(u); merke(i, x, 1); S.frisch(u); return { ok: 1 }; }
      if (!G.DING.kennt(d)) return { err: 'Dieses Stück gibt es nicht.' }; if (!passt(d, u.key)) return { err: 'Damit kann dieser Trupp nicht umgehen.' }; if (u.ding === d) { merke(i, d, 1); return { ok: 1 }; }
      const j = P.ruest.indexOf(d), w = j < 0 ? leute(i).find(x => x.ding === d) : null; if (j < 0 && !w) return { err: 'Dieses Stück habt ihr nicht mehr.' };
      const alt = u.ding; let frei = null; merke(i, d, 1); if (alt) merke(i, alt, 0); u.ding = d; if (w) { w.ding = null; if (alt) { if (passt(alt, w.key)) { w.ding = alt; merke(i, alt, 1); } else P.ruest.push(frei = alt); } S.frisch(w); } else { P.ruest.splice(j, 1); if (alt) P.ruest.push(frei = alt); }
      S.frisch(u); if (frei) vergib(i, frei); return { ok: 1, von: w || undefined };
    },
    // a geht in b auf: Das Stück von b bleibt, das von a rückt nach oder kommt in die Kammer
    vereint(a, b) { if (b.ding && !passt(b.ding, b.key)) ablegen(b); if (!a.ding) return; if (!b.ding && passt(a.ding, b.key)) { b.ding = a.ding; a.ding = null; } else ablegen(a); },
    stats(u, s) {
      if (!u.ding) return s; const k = ID(u.ding), n = zahl(u.ding), v = wert(u.ding), mehr = p => { s.dmg *= 1 + p / 100; }, leben = p => { s.hp = Math.round(s.hp * (1 + p / 100)); };
      if (k === 'a_beil') mehr(v); else if (k === 'a_saeufer' || k === 'a_zahn') mehr(v[0]); else if (k === 'a_schild') { leben(v[0]); s.armor += v[1]; s.block += v[2]; } else if (k === 'a_speer') mehr(v[3]); else if (k === 'a_bogen') s.range += v[0];
      else if (k === 'a_sichel') mehr(v[G.isNight(S.stunde() + 1) ? 1 : 0]); else if (k === 'a_veteran' && n) { leben(v * n); mehr(v * n); } return s;
    },
    // vor der Welle, nach reset(): was von der Aufstellung abhängt
    start() {
      boss = sek = 0; for (const u of S.units) { u.elT = 0; u.dn = u.dk = u.wucht = 0; }
      for (const u of S.units) if (u.ding) {
        const v = wert(u.ding), L = rang(u.ding) > 2; if (ist(u, 'a_allein') && kreis(u).length < 2) { u.maxHp = u.hp = Math.round(u.maxHp * (1 + v[0] / 100)); u.s.dmg *= 1 + v[1] / 100; if (L) u.s.int /= 1.4; }
        if (L && ist(u, 'a_schild')) for (const w of kreis(u)) if (w !== u) { w.s.armor += 10; w.maxHp = w.hp = Math.round(w.maxHp * 1.4); }
        if (ist(u, 'a_zorn')) for (const w of umfeld(u)) w.s.dmg *= 1 + v / 100; if (ist(u, 'a_wacht')) for (const w of umfeld(u)) { w.s.armor += v[0]; w.maxHp = w.hp = Math.round(w.maxHp * (1 + v[1] / 100)); } if (ist(u, 'a_hast')) for (const w of umfeld(u)) w.s.int /= 1 + v / 100;
      }
    },
    schaden(e, d, src, o) {
      if (!src || !src.unit || !src.ding || o.dot) return d; const k = ID(src.ding), v = wert(src.ding);
      if (k === 'a_beil') { if (src.wucht) { src.wucht = 0; d *= 2; fx('crit', { x: e.x, z: e.z }); } return rang(src.ding) > 2 && !e.boss && !e.anf && e.hp < e.maxHp / 4 ? Math.max(d, e.hp) : d; } if (k === 'a_speer' && (e.boss || e.anf)) return d * (1 + v[1] / 100);
      if (k === 'a_bogen') return d * (1 + v[1] / 100 * Math.min(1, dist(src, e) / Math.max(1, src.s.range))); return d;
    },
    traf(u, e, real) {
      if (!u || !u.unit || !u.ding) return; const k = ID(u.ding), n = ++u.dn, d = u.s.dmg, v = wert(u.ding), L = rang(u.ding) > 2, pfeil = (x, von, dur, arc) => fx('shot', { x: von.x, z: von.z, tgt: x, x2: x.x, z2: x.z, dur, color: 0xd8c08a, arc });
      if (rang(u.ding) > 1 && G.DINGE[k].el) macht(k, u, e, n, d * kraft(u.ding), L);
      if (k === 'a_saeufer') { const gut = (w, h) => { if (w.alive && !(w.dying > 0)) w.hp = Math.min(w.maxHp, w.hp + h); }, h = real * v[1] / 100; gut(u, h); if (L) for (const w of kreis(u)) if (w !== u) gut(w, h / 2); }
      else if (k === 'a_hammer') { if (n % v[0]) return; fx('blast', { x: e.x, z: e.z, r: v[2], color: 0x9fb8d8, dirt: 1 }); for (const x of foes(e, v[2], x => !x.fly)) { stun(x, v[0] < 2 ? .4 : .7); if (x !== e) hit(x, d * v[1] / 100, u, KEIN); } }
      else if (k === 'a_speer') { for (const t of foes(e, L ? 3 : 2.2, x => x !== e).sort((a, b) => dist(a, e) - dist(b, e)).slice(0, v[2])) { pfeil(t, e, .1, 0); hit(t, d * v[0] / 100, u, KEIN); } }
      else if (k === 'a_koecher') { if (n % v[0]) return; for (const x of foes(e, L ? 4 : 3, x => x !== e).sort((a, b) => dist(a, e) - dist(b, e)).slice(0, v[1])) { pfeil(x, u, .25, .5); hit(x, d * v[2] / 100, u, KEIN); } }
      else if (k === 'a_bogen') { if (!L) return; const x = foes(u, 99, x => x !== e).sort((a, b) => dist(b, u) - dist(a, u))[0]; if (x) { pfeil(x, u, .3, .6); hit(x, d * .8, u, KEIN); } }
      else if (k === 'a_glut') { if (!ELEM.nass(e)) burn(e, d * v / 300, 3, u); }
      else if (k === 'a_zahn') { slow(e, .7, 2); if (n % v[1] || e.hp <= 0) return; for (const x of L ? foes(e, 1.8) : [e]) { const t = x.big ? .35 : .9; stun(x, .9); x.frost = Math.max(x.frost || 0, t); } fx('spike', { x: e.x, z: e.z, r: L ? 1.8 : .9, glow: 1 }); }
    },
    tod(e, u) {
      if (!u || !u.unit || !u.ding) return; const v = wert(u.ding), L = rang(u.ding) > 2; if (ist(u, 'a_beil')) u.wucht = 1;
      if (L && e.burn && ist(u, 'a_glut')) { fx('blast', { x: e.x, z: e.z, r: 1.8, color: 0xff8a3a }); for (const x of foes(e, 1.8)) hit(x, u.s.dmg, u, KEIN); }
      if (ist(u, 'a_beute') && ++u.dk % v[0] === 0 && u.dk <= v[0] * v[1]) { const P = S.players[u.owner]; P.gold++; P.sold++; fx('proc', { x: e.x, z: e.z, text: '+1 Gold' }); }
    },
    gefallen(u) {
      if (!ist(u, 'a_letzt')) return; const v = wert(u.ding); fx('ring', { x: u.x, z: u.z, r: NAH, color: 0x9a7fd0 }); fx('proc', { x: u.x, z: u.z, text: 'Rächt das Banner!' });
      for (const w of S.units) if (w.alive && w !== u && w.owner === u.owner) { if (dist(w, u) < NAH) w.inv = Math.max(w.inv, v[0]); w.haste = Math.max(w.haste, 8); w.hasteF = Math.max(w.hasteF, 1 + v[1] / 100); w.hasteVon = u; }
      if (rang(u.ding) > 2) { fx('blast', { x: u.x, z: u.z, r: NAH, color: 0x9a7fd0 }); for (const x of foes(u, NAH)) hit(x, u.s.dmg * 30, u, KEIN); }
    },
    spawn(e) { if (e.boss) boss = 1; },
    step(dt) { sek += dt; if (sek < 1) return; sek -= 1; for (const u of S.units) if (u.alive && ist(u, 'a_heil')) for (const w of umfeld(u)) if (!(w.dying > 0)) w.hp = Math.min(w.maxHp, w.hp + w.maxHp * wert(u.ding) / 100); },
    // Gewonnen: Veteranen lernen dazu, und mit Glück fällt etwas. Anführer und Bosse lassen immer etwas fallen
    sieg(anfuehrer) { for (const u of S.units) if (ist(u, 'a_veteran') && u.alive) u.ding = u.ding.split(':')[0] + ':' + Math.min(8, zahl(u.ding) + 1); if (!anfuehrer || boss) A.fallen(boss ? 'boss' : 'kampf'); else if (rng() < G.FALL.CHANCE.elite) S.reise.element = 1; /* eine von dreien, die Gruppe wählt */ boss = 0; },
  };
  return A;
};
}
