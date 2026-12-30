// Ausrüstung: Waffen und Banner, die im Kampf fallen. Jeder Trupp trägt höchstens ein Stück. Regeln ohne Grafik, geladen vor sim.js
// Ein Stück ist eine Zeichenkette: 'a_beil' gewöhnlich, 'a_beil~1' selten, '~2' episch, '~3' legendär, beim Veteranenbanner dahinter der Zähler: 'a_veteran~2:3'
// u.ding = getragen, S.players[i].ruest = Kammer des Spielers. Jeder Spieler hat jedes Stück höchstens einmal, ein besseres ersetzt das alte an Ort und Stelle
// fuer: 'nah' (Nahkämpfer und Springer), 'fern' (Schützen) oder 'alle'. w = Werte je Seltenheit, held = Name des legendären Stücks, desc(Wert, Seltenheit)
{
const NTE = ['', '', 'zweite', 'dritte', 'vierte', 'fünfte'], jeder = (n, was) => n < 2 ? `Jeder ${was}` : `Jeder ${NTE[n]} ${was}`, um = L => L > 2 ? 'Alle eure Trupps' : 'Der Träger und alle Trupps in seiner Nähe';
G.DINGE = {
  a_beil: { name: 'Henkersbeil', held: 'Kopfernte', fuer: 'nah', w: [45, 70, 110, 250], desc: (v, r) => `${v} % mehr Schaden. Nach jedem getöteten Gegner trifft der nächste Schlag doppelt.${r > 2 ? ' Gegner unter einem Viertel ihres Lebens sterben sofort, außer Anführern und Bossen.' : ''}` },
  a_saeufer: { name: 'Blutsäufer', held: 'Purpurdurst', fuer: 'nah', w: [[10, 15], [15, 25], [25, 40], [50, 70]], desc: ([a, b], r) => `${a} % mehr Schaden. Der Trupp heilt sich um ${b} % des Schadens, den er anrichtet.${r > 2 ? ' Trupps in der Nähe heilen halb so viel mit.' : ''}` },
  a_hammer: { name: 'Donnerhammer', held: 'Weltenbrecher', fuer: 'nah', w: [[2, 90, 2], [2, 170, 2], [1, 190, 2], [1, 420, 3]], desc: ([n, d, w], r) => `${jeder(n, 'Schlag')} bebt: Er trifft ringsum alle mit ${d} % Schaden und betäubt sie kurz.${r > 2 ? ' Das Beben reicht ein Feld weiter.' : ''}` },
  a_schild: { name: 'Schild der Ahnen', held: 'Walburgas Trotz', fuer: 'nah', w: [[60, 3, 1], [110, 6, 1], [260, 12, 3], [500, 20, 5]], desc: ([l, a, b], r) => `${l} % mehr Leben, ${a} mehr Rüstung und hält ${['', 'einen Gegner', 'zwei Gegner', 'drei Gegner', '', 'fünf Gegner'][b]} mehr auf.${r > 2 ? ' Trupps in der Nähe haben 10 mehr Rüstung und 40 % mehr Leben.' : ''}` },
  a_speer: { name: 'Königsspeer', held: 'Kuniberts Urteil', fuer: 'nah', w: [[100, 30, 1, 15], [130, 60, 1, 25], [200, 100, 3, 60], [300, 200, 4, 130]], desc: ([d, b, n, m]) => `${m} % mehr Schaden. Jeder Treffer durchbohrt auch ${['', 'den nächsten', 'die nächsten zwei', 'die nächsten drei', 'die nächsten vier'][n]} Gegner mit ${d} % Schaden. Anführer und Bosse erleiden ${b} % mehr.` },
  a_bogen: { name: 'Knochenbogen', held: 'Langer Arm des Todes', fuer: 'fern', w: [[.5, 80], [1, 110], [1.5, 280], [2, 400]], desc: ([w, d], r) => `Reicht ${['ein halbes Feld', 'ein Feld', 'anderthalb Felder', 'zwei Felder'][r]} weiter. Je ferner das Ziel, desto mehr Schaden, bis ${d} % mehr.${r > 2 ? ' Jeder Schuss trifft auch den fernsten Gegner in Reichweite mit 80 % Schaden.' : ''}` },
  a_koecher: { name: 'Köcher ohne Boden', held: 'Der Himmel fällt', fuer: 'fern', w: [[2, 2, 100], [2, 3, 170], [1, 4, 140], [1, 5, 300]], desc: ([n, z, d]) => `${jeder(n, 'Schuss')} trifft ${['', '', 'zwei', 'drei', 'vier', 'fünf'][z]} weitere Gegner neben dem Ziel mit ${d} % Schaden.` },
  a_glut: { name: 'Glutpfeile', held: 'Mechthilds Zorn', fuer: 'fern', w: [150, 210, 460, 800], desc: (v, r) => `Jeder Treffer setzt das Ziel in Brand. Es erleidet über drei Sekunden ${v} % des Schadens noch einmal.${r > 2 ? ' Stirbt es dabei, explodiert es.' : ''}` },
  a_sichel: { name: 'Mondsichel', held: 'Ewige Nacht', fuer: 'alle', w: [[45, 90], [70, 130], [130, 240], [330, 330]], desc: ([t, n], r) => r > 2 ? `${n} % mehr Schaden, bei Tag und bei Nacht.` : `${t} % mehr Schaden, bei Nacht ${n} % mehr.` },
  a_zahn: { name: 'Frostzahn', held: 'Isoldes Kuss', fuer: 'alle', w: [[15, 5], [35, 4], [90, 3], [250, 2]], desc: ([d, n], r) => `${d} % mehr Schaden. Treffer verlangsamen, jeder ${NTE[n]} friert den Gegner kurz ein${r > 2 ? ' und alle neben ihm gleich mit' : ''}.` },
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
// CHANCE: So oft fällt je Spieler etwas. WURF: Anteile der vier Seltenheiten in Prozent. PREIS: beim Händler
G.FALL = { CHANCE: { kampf: .2, truhe: 1, elite: 1, boss: 1 }, WURF: { kampf: [74, 21, 4.5, .5], truhe: [58, 31, 9.5, 1.5], elite: [50, 35, 12, 3], boss: [30, 42, 22, 6], markt: [58, 32, 9, 1] }, PREIS: [9, 14, 26, 48] };
const NAH = 3.2, KEIN = { dot: 1, shared: 1 }, ID = d => d.split(/[~:]/)[0], rang = d => +(d.split('~')[1] || '0')[0], zahl = d => +d.split(':')[1] || 0, wert = d => G.DINGE[ID(d)].w[rang(d)];
const passt = (d, key) => { const f = G.DINGE[ID(d)].fuer, k = G.def(key).kind; return f === 'alle' || (f === 'fern' ? k === 'ranged' : k === 'melee' || k === 'leap'); };
G.DING = { id: ID, bild: d => ID(d) + (rang(d) > 1 ? '~' + rang(d) : ''), zahl, rang, wert, NAH, passt, kennt: d => typeof d === 'string' && /^a_[a-z]+(~[1-3])?(:[1-8])?$/.test(d) && !!G.DINGE[ID(d)], name: d => G.DINGE[ID(d)][rang(d) > 2 ? 'held' : 'name'], desc: d => G.DINGE[ID(d)].desc(wert(d), rang(d)), selten: d => G.SELTEN[rang(d)] };

G.AUSRUESTUNG = X => {
  const { S, fx, hit, burn, slow, stun, near, foes, dist, rng } = X; let boss = 0, sek = 0;
  const ist = (u, k) => !!u.ding && ID(u.ding) === k, leute = i => [...S.units.filter(u => u.owner === i), ...S.players[i].bench].filter(Boolean);
  const alle = i => [...S.players[i].ruest, ...leute(i).map(u => u.ding).filter(Boolean)], hat = (i, k, r = 0) => alle(i).some(d => ID(d) === ID(k) && rang(d) >= r);
  const ablegen = u => { if (u.ding) S.players[u.owner].ruest.push(u.ding); u.ding = null; };
  const kreis = (u, weit) => S.units.filter(w => w.alive && (dist(w, u) < NAH || weit && w.owner === u.owner)), umfeld = u => kreis(u, rang(u.ding) > 2); // legendäre Banner erreichen alle eigenen Trupps
  const A = {
    alle, hat, ablegen,
    // Erst die Seltenheit, dann ein Stück, das der Spieler so gut noch nicht hat, zuerst nur solche, die einer seiner Trupps tragen kann
    zufall(i, art, ohne = () => false) {
      const W = G.FALL.WURF[art]; let x = rng() * 100, r = 3; for (let k = 0; k < 3; k++) if ((x -= W[k]) < 0) { r = k; break; }
      const l = Object.keys(G.DINGE).filter(k => !hat(i, k, r) && !ohne(k, r)), t = leute(i), p = l.filter(k => t.some(u => passt(k, u.key))), q = p.length ? p : l; return q.length ? q[(rng() * q.length) | 0] + (r ? '~' + r : '') : null;
    },
    gib(i, d) {
      if (!d || hat(i, d, rang(d))) return; const P = S.players[i], k = ID(d), neu = alt => d + (zahl(alt) ? ':' + zahl(alt) : ''), j = P.ruest.findIndex(x => ID(x) === k), w = leute(i).find(u => u.ding && ID(u.ding) === k);
      if (j >= 0) d = P.ruest[j] = neu(P.ruest[j]); else if (w) { d = w.ding = neu(w.ding); S.frisch(w); } else P.ruest.push(d); P.neuDing.push(d);
    },
    fallen(art) { for (let i = 0; i < S.players.length; i++) if (G.FALL.CHANCE[art] >= 1 || rng() < G.FALL.CHANCE[art]) A.gib(i, A.zufall(i, art)); },
    // Trupp u bekommt Stück d aus der Kammer oder von einem anderen eigenen Trupp; der übernimmt dafür, was u trug, wenn es ihm passt. d = null legt ab
    ruesten(u, d) {
      const i = u.owner, P = S.players[i]; if (d === null) { if (!u.ding) return { err: 'Dieser Trupp trägt nichts.' }; ablegen(u); S.frisch(u); return { ok: 1 }; }
      if (!G.DING.kennt(d)) return { err: 'Dieses Stück gibt es nicht.' }; if (!passt(d, u.key)) return { err: 'Damit kann dieser Trupp nicht umgehen.' }; if (u.ding === d) return { ok: 1 };
      const j = P.ruest.indexOf(d), w = j < 0 ? leute(i).find(x => x.ding === d) : null; if (j < 0 && !w) return { err: 'Dieses Stück habt ihr nicht mehr.' };
      const alt = u.ding; u.ding = d; if (w) { w.ding = null; if (alt) { if (passt(alt, w.key)) w.ding = alt; else P.ruest.push(alt); } S.frisch(w); } else { P.ruest.splice(j, 1); if (alt) P.ruest.push(alt); }
      S.frisch(u); return { ok: 1, von: w || undefined };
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
      boss = sek = 0; for (const u of S.units) { u.dn = u.dk = u.wucht = 0; }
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
      if (k === 'a_saeufer') { const gut = (w, h) => { if (w.alive && !(w.dying > 0)) w.hp = Math.min(w.maxHp, w.hp + h); }, h = real * v[1] / 100; gut(u, h); if (L) for (const w of kreis(u)) if (w !== u) gut(w, h / 2); }
      else if (k === 'a_hammer') { if (n % v[0]) return; fx('blast', { x: e.x, z: e.z, r: v[2], color: 0x9fb8d8, dirt: 1 }); for (const x of foes(e, v[2], x => !x.fly)) { stun(x, v[0] < 2 ? .4 : .7); if (x !== e) hit(x, d * v[1] / 100, u, KEIN); } }
      else if (k === 'a_speer') { for (const t of foes(e, L ? 3 : 2.2, x => x !== e).sort((a, b) => dist(a, e) - dist(b, e)).slice(0, v[2])) { pfeil(t, e, .1, 0); hit(t, d * v[0] / 100, u, KEIN); } }
      else if (k === 'a_koecher') { if (n % v[0]) return; for (const x of foes(e, L ? 4 : 3, x => x !== e).sort((a, b) => dist(a, e) - dist(b, e)).slice(0, v[1])) { pfeil(x, u, .25, .5); hit(x, d * v[2] / 100, u, KEIN); } }
      else if (k === 'a_bogen') { if (!L) return; const x = foes(u, u.s.range, x => x !== e).sort((a, b) => dist(b, u) - dist(a, u))[0]; if (x) { pfeil(x, u, .3, .6); hit(x, d * .8, u, KEIN); } }
      else if (k === 'a_glut') burn(e, d * v / 300, 3, u);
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
    sieg(anfuehrer) { for (const u of S.units) if (ist(u, 'a_veteran') && u.alive) u.ding = u.ding.split(':')[0] + ':' + Math.min(8, zahl(u.ding) + 1); A.fallen(boss ? 'boss' : anfuehrer ? 'elite' : 'kampf'); boss = 0; },
  };
  return A;
};
}
