// Ausrüstung: Waffen und Banner, die Anführer und Bosse fallen lassen. Jeder Trupp trägt höchstens ein Stück. Regeln ohne Grafik, geladen vor sim.js
// Ein Stück ist eine Zeichenkette: 'a_beil', beim Veteranenbanner mit Zähler 'a_veteran:3'. u.ding = getragen, S.players[i].ruest = Kammer des Spielers. Jeder Spieler hat jedes Stück höchstens einmal
// fuer: 'nah' (Nahkämpfer und Springer), 'fern' (Schützen) oder 'alle'
{
G.DINGE = {
  a_beil: { name: 'Henkersbeil', fuer: 'nah', desc: '35 % mehr Schaden. Nach jedem getöteten Gegner trifft der nächste Schlag doppelt.' },
  a_saeufer: { name: 'Blutsäufer', fuer: 'nah', desc: '25 % mehr Schaden. Der Trupp heilt sich um 40 % des Schadens, den er anrichtet.' },
  a_hammer: { name: 'Donnerhammer', fuer: 'nah', desc: 'Jeder zweite Schlag bebt: Er trifft ringsum alle mit vollem Schaden und betäubt sie kurz.' },
  a_schild: { name: 'Schild der Ahnen', fuer: 'nah', desc: '60 % mehr Leben, 4 mehr Rüstung und hält einen Gegner mehr auf.' },
  a_speer: { name: 'Königsspeer', fuer: 'nah', desc: 'Jeder Treffer durchbohrt auch den nächsten Gegner mit vollem Schaden. Anführer und Bosse erleiden 50 % mehr.' },
  a_bogen: { name: 'Knochenbogen', fuer: 'fern', desc: 'Reicht ein Feld weiter. Je ferner das Ziel, desto mehr Schaden, bis 60 % mehr.' },
  a_koecher: { name: 'Köcher ohne Boden', fuer: 'fern', desc: 'Jeder zweite Schuss trifft zwei weitere Gegner neben dem Ziel mit vollem Schaden.' },
  a_glut: { name: 'Glutpfeile', fuer: 'fern', desc: 'Jeder Treffer setzt das Ziel drei Sekunden lang in Brand.' },
  a_sichel: { name: 'Mondsichel', fuer: 'alle', desc: '25 % mehr Schaden, bei Nacht 75 % mehr.' },
  a_zahn: { name: 'Frostzahn', fuer: 'alle', desc: '15 % mehr Schaden. Treffer verlangsamen, jeder vierte friert den Gegner kurz ein.' },
  a_zorn: { name: 'Banner des Zorns', fuer: 'alle', banner: 1, desc: 'Der Träger und alle Trupps in seiner Nähe richten 15 % mehr Schaden an.' },
  a_wacht: { name: 'Banner der Wacht', fuer: 'alle', banner: 1, desc: 'Der Träger und alle Trupps in seiner Nähe haben 4 mehr Rüstung.' },
  a_hast: { name: 'Banner der Eile', fuer: 'alle', banner: 1, desc: 'Der Träger und alle Trupps in seiner Nähe greifen 15 % schneller an.' },
  a_heil: { name: 'Banner der Heilung', fuer: 'alle', banner: 1, desc: 'Der Träger und alle Trupps in seiner Nähe heilen jede Sekunde 2 % ihres Lebens.' },
  a_letzt: { name: 'Totenbanner', fuer: 'alle', banner: 1, desc: 'Fällt der Träger, sind Trupps in seiner Nähe 3 Sekunden unverwundbar, und alle eure Trupps greifen 8 Sekunden lang 40 % schneller an.' },
  a_allein: { name: 'Banner des Verstoßenen', fuer: 'alle', desc: 'Steht kein anderer Trupp in der Nähe, hat der Träger 60 % mehr Leben und richtet 50 % mehr Schaden an.' },
  a_beute: { name: 'Banner der Plünderer', fuer: 'alle', desc: 'Je drei Gegner, die der Träger tötet, bringen 1 Gold, höchstens 5 in jedem Kampf.' },
  a_veteran: { name: 'Banner der Veteranen', fuer: 'alle', desc: 'Mit jedem gewonnenen Kampf, den der Träger übersteht, bekommt er 8 % mehr Leben und Schaden, bis 64 %.' },
};
const NAH = 3.2, KEIN = { dot: 1, shared: 1 };
G.DING = { id: d => d.split(':')[0], zahl: d => +d.split(':')[1] || 0, NAH, kennt: d => typeof d === 'string' && !!G.DINGE[d.split(':')[0]] && /^a_[a-z]+(:[1-8])?$/.test(d),
  passt: (d, key) => { const f = G.DINGE[d.split(':')[0]].fuer, k = G.def(key).kind; return f === 'alle' || (f === 'fern' ? k === 'ranged' : k === 'melee' || k === 'leap'); } };
const { id: ID, zahl, passt } = G.DING;

G.AUSRUESTUNG = X => {
  const { S, fx, hit, burn, slow, stun, near, foes, dist, rng } = X; let boss = 0, sek = 0;
  const ist = (u, k) => !!u.ding && ID(u.ding) === k, leute = i => [...S.units.filter(u => u.owner === i), ...S.players[i].bench].filter(Boolean);
  const alle = i => [...S.players[i].ruest, ...leute(i).map(u => u.ding).filter(Boolean)], hat = (i, k) => alle(i).some(d => ID(d) === k);
  const ablegen = u => { if (u.ding) S.players[u.owner].ruest.push(u.ding); u.ding = null; };
  const kreis = u => S.units.filter(w => w.alive && dist(w, u) < NAH);
  const A = {
    alle, hat, ablegen,
    // Was der Spieler noch nicht hat, zuerst nur Stücke, die einer seiner Trupps tragen kann
    zufall(i, ohne = () => false) { const l = Object.keys(G.DINGE).filter(k => !hat(i, k) && !ohne(k)), t = leute(i), p = l.filter(k => t.some(u => passt(k, u.key))), q = p.length ? p : l; return q.length ? q[(rng() * q.length) | 0] : null; },
    gib(i, d) { if (!d || hat(i, ID(d))) return; S.players[i].ruest.push(d); S.players[i].neuDing.push(d); },
    fallen() { for (let i = 0; i < S.players.length; i++) A.gib(i, A.zufall(i)); },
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
      if (!u.ding) return s; const k = ID(u.ding), n = zahl(u.ding), leben = f => { s.hp = Math.round(s.hp * f); };
      if (k === 'a_beil') s.dmg *= 1.35; else if (k === 'a_saeufer') s.dmg *= 1.25; else if (k === 'a_zahn') s.dmg *= 1.15; else if (k === 'a_schild') { leben(1.6); s.armor += 4; s.block += 1; } else if (k === 'a_bogen') s.range += 1;
      else if (k === 'a_sichel') s.dmg *= G.isNight(S.stunde() + 1) ? 1.75 : 1.25; else if (k === 'a_veteran' && n) { leben(1 + .08 * n); s.dmg *= 1 + .08 * n; } return s;
    },
    // vor der Welle, nach reset(): was von der Aufstellung abhängt
    start() {
      boss = sek = 0; for (const u of S.units) { u.dn = u.dk = u.wucht = 0; }
      for (const u of S.units) {
        if (ist(u, 'a_allein') && kreis(u).length < 2) { u.maxHp = u.hp = Math.round(u.maxHp * 1.6); u.s.dmg *= 1.5; }
        if (ist(u, 'a_zorn')) for (const w of kreis(u)) w.s.dmg *= 1.15; if (ist(u, 'a_wacht')) for (const w of kreis(u)) w.s.armor += 4; if (ist(u, 'a_hast')) for (const w of kreis(u)) w.s.int /= 1.15;
      }
    },
    schaden(e, d, src, o) {
      if (!src || !src.unit || !src.ding || o.dot) return d; const k = ID(src.ding);
      if (k === 'a_beil' && src.wucht) { src.wucht = 0; fx('crit', { x: e.x, z: e.z }); return d * 2; } if (k === 'a_speer' && (e.boss || e.anf)) return d * 1.5;
      if (k === 'a_bogen') return d * (1 + .6 * Math.min(1, dist(src, e) / Math.max(1, src.s.range))); return d;
    },
    traf(u, e, real) {
      if (!u || !u.unit || !u.ding) return; const k = ID(u.ding), n = ++u.dn, d = u.s.dmg;
      if (k === 'a_saeufer') { if (u.alive && !(u.dying > 0)) u.hp = Math.min(u.maxHp, u.hp + real * .4); }
      else if (k === 'a_hammer') { if (n % 2) return; fx('blast', { x: e.x, z: e.z, r: 2, color: 0x9fb8d8, dirt: 1 }); for (const x of foes(e, 2, x => !x.fly)) { stun(x, .7); if (x !== e) hit(x, d, u, KEIN); } }
      else if (k === 'a_speer') { const t = near(foes(e, 2.2, x => x !== e), e); if (t) { fx('shot', { x: e.x, z: e.z, tgt: t, x2: t.x, z2: t.z, dur: .1, color: 0xd8c08a, arc: 0 }); hit(t, d, u, KEIN); } }
      else if (k === 'a_koecher') { if (n % 2) return; const l = foes(e, 3, x => x !== e).sort((a, b) => dist(a, e) - dist(b, e)).slice(0, 2); for (const x of l) { fx('shot', { x: u.x, z: u.z, tgt: x, x2: x.x, z2: x.z, dur: .25, color: 0xd8c08a, arc: .5 }); hit(x, d, u, KEIN); } }
      else if (k === 'a_glut') burn(e, d * .4, 3, u);
      else if (k === 'a_zahn') { slow(e, .7, 2); if (n % 4 || e.hp <= 0) return; const t = e.big ? .35 : .9; stun(e, .9); e.frost = Math.max(e.frost || 0, t); fx('spike', { x: e.x, z: e.z, r: .9, glow: 1 }); }
    },
    tod(e, u) {
      if (!u || !u.unit || !u.ding) return; if (ist(u, 'a_beil')) u.wucht = 1;
      if (ist(u, 'a_beute') && ++u.dk % 3 === 0 && u.dk <= 15) { const P = S.players[u.owner]; P.gold++; P.sold++; fx('proc', { x: e.x, z: e.z, text: '+1 Gold' }); }
    },
    gefallen(u) { if (!ist(u, 'a_letzt')) return; fx('ring', { x: u.x, z: u.z, r: NAH, color: 0x9a7fd0 }); fx('proc', { x: u.x, z: u.z, text: 'Rächt das Banner!' }); for (const w of S.units) if (w.alive && w !== u && w.owner === u.owner) { if (dist(w, u) < NAH) w.inv = Math.max(w.inv, 3); w.haste = Math.max(w.haste, 8); w.hasteF = Math.max(w.hasteF, 1.4); w.hasteVon = u; } },
    spawn(e) { if (e.boss) boss = 1; },
    step(dt) { sek += dt; if (sek < 1) return; sek -= 1; for (const u of S.units) if (u.alive && ist(u, 'a_heil')) for (const w of kreis(u)) if (!(w.dying > 0)) w.hp = Math.min(w.maxHp, w.hp + w.maxHp * .02); },
    // Gewonnen: Veteranen lernen dazu, Anführer und Bosse lassen etwas fallen
    sieg(anfuehrer) { for (const u of S.units) if (ist(u, 'a_veteran') && u.alive) u.ding = 'a_veteran:' + Math.min(8, zahl(u.ding) + 1); if (anfuehrer || boss) A.fallen(); boss = 0; },
  };
  return A;
};
}
