// Abwechslung auf der Reise: weitere Fundstücke, weitere Ereignisse und Anführer mit Eigenschaften. Regeln ohne Grafik, geladen nach reise.js und vor sim.js
// G.FUNDE und G.EREIGNISSE beginnen in reise.js. Neue Ereignisse nur hinten anhängen: Gespeicherte Runs merken sich ihre Nummer
{
Object.assign(G.FUNDE, {
  u_glut: { name: 'Glutherz', desc: 'Jeder vierte Treffer eines Trupps setzt Gegner in Brand. Brennende Gegner explodieren, wenn sie fallen.', bild: 'mechthild' },
  u_eis: { name: 'Splitter aus Wintereis', desc: 'Jeder dritte Treffer eines Trupps bremst Gegner um 40 %.', bild: 'x_hoehle' },
  u_blitz: { name: 'Blitzfänger', desc: 'Jeder fünfte Treffer eines Trupps springt als Blitz auf zwei weitere Gegner über.', bild: 'x_sturm' },
  u_kelch: { name: 'Kelch der Gier', desc: 'Nahkämpfer heilen sich um 10 % des Schadens, den sie anrichten.', bild: 'f_blut' },
  u_sense: { name: 'Stumpfe Sense', desc: 'Gegner mit weniger als 12 % Leben fallen sofort. Anführer und Bosse trotzen ihr.', bild: 'x_hexen' },
  u_banner: { name: 'Zerfetztes Banner', desc: 'Für jeden gefallenen Trupp richten alle anderen bis zum Ende des Kampfes 15 % mehr Schaden an, höchstens 60 %.', bild: 'x_banner' },
  u_mantel: { name: 'Mantel des Einzelgängers', desc: 'Trupps ohne direkten Nachbarn richten 25 % mehr Schaden an.', bild: 'x_hund' },
  u_kette: { name: 'Kettenglied der Ersten', desc: 'Trupps mit direktem Nachbarn haben 3 Rüstung mehr.', bild: 'x_ritter' },
  u_spiegel: { name: 'Spiegelschild', desc: 'Eure Nahkämpfer werfen ein Viertel des Schadens auf Nahkämpfer zurück.', bild: 'x_lady' },
  u_sarg: { name: 'Leerer Sarg', desc: 'Die ersten drei Haufen, die in einem Kampf fallen, kämpfen 12 Sekunden als Schatten für euch.', bild: 'f_ahnen' },
  u_muenze: { name: 'Münze mit zwei Köpfen', desc: 'Jeder zehnte gefallene Haufen eines Kampfes bringt 1 Gold für jeden.', bild: 'b_gold' },
  u_uhr: { name: 'Sanduhr ohne Boden', desc: 'Eure Befehle sind ein Viertel schneller wieder bereit.', bild: 'x_tisch' },
  u_horn: { name: 'Gesprungenes Horn', desc: 'Nach jedem Befehl greifen die Trupps des Befehlenden 5 Sekunden lang 25 % schneller an.', bild: 'x_reiter' },
  u_fackel: { name: 'Ewige Fackel', desc: 'Bei Nacht richten alle Trupps 15 % mehr Schaden an.', bild: 'walburga' },
  u_zelt: { name: 'Feldscher', desc: 'Alle Trupps heilen sich im Kampf um 1 % ihres Lebens je Sekunde.', bild: 's_leben' },
  u_krone: { name: 'Krone ohne König', desc: 'Trupps der Stufe 3 richten 12 % mehr Schaden an.', bild: 'x_krone' },
  u_hammer: { name: 'Riesentöter', desc: 'Gegen Riesen, Anführer und Bosse richten alle 25 % mehr Schaden an.', bild: 'x_lear' },
  u_netz: { name: 'Altes Fischernetz', desc: 'Gegner laufen in ihren ersten 5 Sekunden nur halb so schnell.', bild: 'x_flut' },
  u_dolch: { name: 'Dolch des Verräters', desc: 'Der erste Treffer auf unverletzte Gegner richtet doppelten Schaden an.', bild: 'b_schaden' },
});
// Wahl (o): name, desc und Wirkungen. gold, wuerfe, trupp, opfer (ein Trupp geht) je Spieler; burg, mauer (dauerhaft), ruhm, fund, segen, silber, drill, gefangen, fluch, hinter (zwei Haufen mehr im nächsten Kampf) gemeinsam
// glueck: [Chance, gut, schlecht], beide mit text. ort: nur dort, schwur: nur wenn jemand ihn geleistet hat
G.EREIGNISSE.push(
  { name: 'Der blinde Würfler', bild: 'b_wurf', text: 'Er sitzt am Wegrand und würfelt gegen sich selbst. Er verliert.', o: [{ name: 'Mitspielen', desc: 'Um 8 Gold für jeden: Die Hälfte der Würfe gewinnt 12.', gold: -8, glueck: [.5, { gold: 20, text: 'Ihr gewinnt. Er lacht, als hätte er es gewusst.' }, { text: 'Ihr verliert. Er hat nicht einmal hingesehen.' }] }, { name: 'Um die Würfel bitten', desc: 'Drei freie Würfe im Laden für jeden.', wuerfe: 3 }] },
  { name: 'Hungriges Dorf', bild: 'x_bach', text: 'Aus den Hütten sehen euch Kinder an. Keines sagt etwas.', o: [{ name: 'Vorräte teilen', desc: '6 Gold bezahlen. Die Leute bauen eure Mauern aus: +10 Burgleben für den ganzen Run.', gold: -6, mauer: 10 }, { name: 'Den Speicher leeren', desc: '9 Gold für jeden. Im nächsten Kampf kommen zwei Haufen mehr.', gold: 9, hinter: 1 }] },
  { name: 'Die vergessene Waffenkammer', bild: 'x_waffen', text: 'Hinter der Tür stehen Rüstungen in Reih und Glied, als warteten sie auf einen Befehl.', o: [{ name: 'Rüstungen verteilen', desc: 'Ein zufälliger Trupp der Stufe 1 steigt auf Stufe 2.', drill: 1 }, { name: 'Einschmelzen', desc: '6 Gold für jeden.', gold: 6 }] },
  { name: 'Der Galgenbaum', bild: 'x_wald', text: 'Einer der Gehenkten hebt den Kopf und bittet höflich, herunterzudürfen.', o: [{ name: 'Losschneiden', desc: 'Vielleicht folgt er euch als Trupp der Stufe 2. Vielleicht verliert die Burg 12 Leben.', glueck: [.6, { trupp: 1, text: 'Er verbeugt sich und reiht sich ein.' }, { burg: -12, text: 'Er war nicht allein am Baum.' }] }, { name: 'Vorbeireiten', desc: '1 Ruhm.', ruhm: 1 }] },
  { name: 'Karren im Schlamm', bild: 'x_muli', text: 'Das Maultier ist tot, der Händler fort. Die Plane bewegt sich ohne Wind.', o: [{ name: 'Den Karren bergen', desc: 'Eine silberne Beute.', silber: 1 }, { name: 'Alles mitnehmen', desc: '10 Gold für jeden. Im nächsten Kampf kommen zwei Haufen mehr.', gold: 10, hinter: 1 }] },
  { name: 'Der Überläufer', bild: 'x_alter', text: 'Ein alter Mann aus dem feindlichen Lager hebt die leeren Hände.', o: [{ name: 'In Ketten mitnehmen', desc: 'Ein Haufen Gegner kämpft den ganzen Run vermummt für euch vor dem Tor.', gefangen: 1 }, { name: 'Ausfragen', desc: '3 Ruhm.', ruhm: 3 }] },
  { name: 'Der stille Handel', bild: 's_sold', text: 'Der Herr am Tisch will kein Gold. Er zählt eure Leute.', o: [{ name: 'Einen Trupp hergeben', desc: 'Euer schwächster Trupp geht, dafür erhaltet ihr ein Fundstück.', opfer: 1, fund: 1 }, { name: 'Aufstehen und gehen', desc: 'Nichts geschieht.' }] },
  { name: 'Die Glocke im Feld', bild: 'x_schwert', text: 'Sie hängt an nichts. Trotzdem schwingt sie, wenn ihr näher kommt.', o: [{ name: 'Läuten', desc: 'Ein zufälliger Segen der Ahnen. Im nächsten Kampf kommen zwei Haufen mehr.', segen: 1, hinter: 1 }, { name: 'Den Klöppel verkaufen', desc: '5 Gold für jeden.', gold: 5 }] },
  { name: 'Die erfrorene Karawane', ort: 'winter', bild: 'x_hund', text: 'Zwölf Reiter sitzen aufrecht im Schnee. Ihr Hund lebt noch.', o: [{ name: 'Die Taschen leeren', desc: '13 Gold für jeden, die Burg verliert 8 Leben.', gold: 13, burg: -8 }, { name: 'Sie begraben', desc: '2 Ruhm, und die Burg erhält 6 Leben zurück.', ruhm: 2, burg: 6 }] },
  { name: 'Das Loch im Eis', ort: 'winter', bild: 'x_hoehle', text: 'Unten leuchtet etwas. Es wird heller, wenn ihr hinseht.', o: [{ name: 'Hinabsteigen', desc: 'Vielleicht ein Fundstück. Vielleicht verliert die Burg 12 Leben.', glueck: [.65, { fund: 1, text: 'Ihr kommt mit klammen Fingern und einem Fund zurück.' }, { burg: -12, text: 'Das Licht hatte Zähne.' }] }, { name: 'Fische fangen', desc: 'Die Burg erhält 12 Leben zurück.', burg: 12 }] },
  { name: 'Irrlichter', ort: 'sumpf', bild: 'x_irr', text: 'Sie tanzen über dem Wasser und rufen eure Namen, jeden einzelnen richtig.', o: [{ name: 'Ihnen folgen', desc: 'Vielleicht ein Fundstück. Vielleicht kommen im nächsten Kampf zwei Haufen mehr.', glueck: [.65, { fund: 1, text: 'Sie führen euch zu einem versunkenen Altar.' }, { hinter: 1, text: 'Sie führen euch im Kreis, und jemand folgt euch.' }] }, { name: 'Die Ohren zuhalten', desc: '3 Gold für jeden.', gold: 3 }] },
  { name: 'Die Moorhexen', ort: 'sumpf', bild: 'x_hexen', text: '„Setzt euch“, sagt die Älteste. „Wir haben für euch mitgekocht.“', o: [{ name: 'Den Trank kaufen', desc: '6 Gold bezahlen, die Burg erhält 26 Leben zurück.', gold: -6, burg: 26 }, { name: 'Um die Zukunft bitten', desc: 'Vier freie Würfe im Laden für jeden.', wuerfe: 4 }, { name: 'Die Suppe essen', desc: 'Ein zufälliger Segen, die Burg verliert 16 Leben.', segen: 1, burg: -16 }] },
  { name: 'Der leere Thron', ort: 'ruinen', bild: 'x_krone', text: 'Staub liegt auf allem, nur nicht auf dem Sitz.', o: [{ name: 'Sich setzen', desc: 'Ein zufälliger Segen, die Burg verliert 15 Leben.', segen: 1, burg: -15 }, { name: 'Die Steine herausbrechen', desc: '8 Gold für jeden.', gold: 8 }] },
  { name: 'Die verbrannte Bibliothek', ort: 'ruinen', bild: 'x_tisch', text: 'Ein einziges Regal steht noch. Alle Bücher tragen denselben Titel.', o: [{ name: 'Über Waffen lesen', desc: 'Zwei zufällige Trupps der Stufe 1 steigen auf Stufe 2.', drill: 2 }, { name: 'Damit heizen', desc: 'Die Burg erhält 14 Leben zurück.', burg: 14 }] },
  { name: 'Der weiße Hirsch', ort: 'wald', bild: 'x_wald', text: 'Er steht auf dem Weg und wartet, bis ihr euch entschieden habt.', o: [{ name: 'Jagen', desc: '11 Gold für jeden. Im nächsten Kampf kommen zwei Haufen mehr.', gold: 11, hinter: 1 }, { name: 'Sich verneigen', desc: 'Die Burg erhält 12 Leben zurück.', burg: 12 }] },
  { name: 'Die Köhlerhütte', ort: 'wald', bild: 'x_alter', text: 'Der Köhler raucht und schweigt. Hinter ihm glüht es, obwohl kein Meiler brennt.', o: [{ name: 'Von der Glut kaufen', desc: '4 Gold bezahlen, dafür eine silberne Beute.', gold: -4, silber: 1 }, { name: 'Am Feuer sitzen', desc: 'Die Burg erhält 9 Leben zurück.', burg: 9 }] },
  { name: 'Die Totenwache', schwur: 'walburga', bild: 'walburga', text: 'Eine Kerze brennt für einen, dessen Namen ihr kennt. Walburga hat sie angezündet.', o: [{ name: 'Mitwachen', desc: 'Ein zufälliger Segen der Ahnen.', segen: 1 }, { name: 'Schlafen', desc: 'Die Burg erhält 20 Leben zurück.', burg: 20 }] },
  { name: 'Knuts vergrabene Truhe', schwur: 'knut', bild: 'knut', text: 'Ein Zettel liegt obenauf: „Finger weg. Das gilt auch für Verwandte.“', o: [{ name: 'Alles nehmen', desc: '14 Gold für jeden.', gold: 14 }, { name: 'Die Hälfte lassen', desc: '6 Gold für jeden und 3 Ruhm.', gold: 6, ruhm: 3 }] },
  { name: 'Die Brandstätte', schwur: 'mechthild', bild: 'mechthild', text: 'Hier hat Mechthild gekocht. Es brennt seit hundert Jahren.', o: [{ name: 'In die Glut greifen', desc: 'Ein Fundstück, die Burg verliert 6 Leben.', fund: 1, burg: -6 }, { name: 'Asche sammeln', desc: 'Eine silberne Beute.', silber: 1 }] },
  { name: 'Isoldes Ausguck', schwur: 'isolde', bild: 'x_schloss', text: 'Von hier oben sieht man jeden Weg. Auch den, den ihr nicht gehen wolltet.', o: [{ name: 'Die Steine umsetzen', desc: '+12 Burgleben für den ganzen Run.', mauer: 12 }, { name: 'Nach Leuten rufen', desc: 'Ein Trupp auf Stufe 2 kommt für jeden in die Reserve.', trupp: 1 }] },
);
// Eigenschaften der Anführer auf der Wegekarte. bei: Beiname
G.ZEICHEN = {
  panzer: { name: 'Gepanzert', desc: 'Er hat 8 Rüstung mehr. Viele schwache Treffer prallen ab.', bei: 'der Eiserne' },
  teilt: { name: 'Teilt sich', desc: 'Fällt er, stehen zwei kleinere Kolosse auf.', bei: 'der Zweifache' },
  heilt: { name: 'Nährt sein Gefolge', desc: 'Alle 4 Sekunden heilt er Gegner in seiner Nähe um 10 %.', bei: 'der Nährende' },
  treibt: { name: 'Peitscht voran', desc: 'Gegner in seiner Nähe laufen und schlagen 20 % schneller.', bei: 'der Treiber' },
  dornen: { name: 'Dornenhaut', desc: 'Nahkämpfer verletzen sich an ihm.', bei: 'der Stachlige' },
  brut: { name: 'Brütet', desc: 'Alle 9 Sekunden kriecht ein Haufen aus ihm, höchstens zwei.', bei: 'der Fruchtbare' },
  schirm: { name: 'Beschirmt', desc: 'Stehen zwei Haufen bei ihm, nimmt er nur halben Schaden. Räumt erst sein Gefolge weg.', bei: 'der Behütete' },
  rache: { name: 'Rachsüchtig', desc: 'Jeder gefallene Haufen macht ihn 5 % stärker.', bei: 'der Rächer' },
  platzt: { name: 'Platzt', desc: 'Fällt er, reißt er Trupps in seiner Nähe mit.', bei: 'der Geschwollene' },
  frost: { name: 'Eishauch', desc: 'Seine Hiebe lähmen: Getroffene Trupps greifen erst später wieder an.', bei: 'der Kalte' },
};
const RUFNAMEN = ['Grimmholz', 'Morschbart', 'Knorrgard', 'Wurzelwin', 'Astolf', 'Faulrinde', 'Dornulf', 'Borkhild', 'Moderich', 'Erlgrim', 'Splintmar', 'Kernfried'];
G.FUNDE_NEU = X => {
  const { S, C, N, fx, hit, hurt, burn, slow, near, foes, dist, out, summon, later, each, has } = X; let tote = 0, gefallen = 0, saerge = 0, chef = {}, uhr = 0, sek = 0;
  const eigen = src => src && (src.unit ? src : src.owner && src.owner.unit ? src.owner : null), z = (e, k) => !!e.zeichen && e.zeichen.includes(k), RUHIG = { dot: 1, shared: 1 };
  const nachbar = u => S.units.some(w => w !== u && dist(w, u) < 3.2);
  return {
    // vor der Welle, nach reset(): Haltungen, die von der Aufstellung abhängen
    start() { tote = gefallen = saerge = uhr = sek = 0; chef = {}; for (const u of S.units) { u.fz = 0; const n = nachbar(u); if (!n && has('u_mantel')) u.s.dmg *= 1.25; if (n && has('u_kette')) u.s.armor += 3; } },
    stats(u, s) { if (u.lvl > 2 && has('u_krone')) s.dmg *= 1.12; if (has('u_fackel') && G.isNight(S.stunde() + 1)) s.dmg *= 1.15; },
    // Schaden an Gegnern, bevor er zählt
    schaden(e, d, src, o) {
      if (z(e, 'schirm') && S.enemies.filter(x => x !== e && x.alive && dist(x, e) < 5).length >= 2) d *= .5;
      if (has('u_hammer') && (e.big || e.boss)) d *= 1.25; if (gefallen && has('u_banner')) d *= 1 + Math.min(.6, .15 * gefallen); if (!o.dot && e.hp >= e.maxHp && has('u_dolch')) d *= 2; return d;
    },
    // direkter Treffer eines Trupps, nach dem Abzug vom Leben
    traf(src, e, real) {
      const u = src && src.unit ? src : null; if (!e.boss && !e.anf && e.hp > 0 && e.hp < e.maxHp * .12 && has('u_sense')) { e.hp = 0; fx('crit', { x: e.x, z: e.z }); } if (!u) return; const n = ++u.fz;
      if (u.s.kind === 'melee') { if (has('u_kelch') && u.alive) u.hp = Math.min(u.maxHp, u.hp + real * .1); if (z(e, 'dornen')) hurt(u, real * .35, null); }
      if (n % 4 === 0 && has('u_glut')) burn(e, u.s.dmg * .3, 3, u);
      if (n % 3 === 0 && has('u_eis')) { slow(e, .6, 2.5); fx('spike', { x: e.x, z: e.z, r: .8, glow: 1 }); }
      if (n % 5 === 0 && has('u_blitz')) { const l = [e]; for (let i = 0; i < 2; i++) { const v = l[l.length - 1], t = near(foes(v, 4, x => !l.includes(x)), v); if (!t) break; fx('zap', { x: v.x, z: v.z, x2: t.x, z2: t.z }); l.push(t); } for (const t of l.slice(1)) hit(t, u.s.dmg * .7, u, RUHIG); }
    },
    // Trupp u wurde von e getroffen
    verletzt(u, d, e) { if (z(e, 'frost')) u.cd = Math.max(u.cd, Math.min(2.2, u.cd + .6)); if (!e.range && u.s.kind === 'melee' && has('u_spiegel')) hit(e, d * .25, u, RUHIG); },
    gefallen() { gefallen++; },
    tod(e) {
      tote++; if (tote % 10 === 0 && has('u_muenze')) { each(() => { S.gold++; S.players[S.cur].sold++; }); fx('proc', { x: e.x, z: e.z, text: '+1 Gold' }); }
      if (e.burn && has('u_glut')) { fx('blast', { x: e.x, z: e.z, r: 2.2, color: 0xe2642a }); const d = 20 + e.maxHp * .12; later(.12, () => foes(e, 2.2).forEach(x => hit(x, d, null, { dot: 1 }))); }
      if (saerge < 3 && !e.big && !e.fly && has('u_sarg')) { saerge++; summon('shadow', e.x, e.z, e.maxHp * .6, e.dmg, null, { ttl: 12, von: e.key }); }
      for (const a of S.enemies) if (a.alive && a !== e && z(a, 'rache')) { a.dmg *= 1.05; a.wut = (a.wut || 0) + 1; }
      if (z(e, 'teilt')) for (const s of [-1, 1]) { const o = out(e, .4), n = S.spawn('koloss', Math.max(.3, Math.min(C.W - .3, o.x + s * .5)), Math.max(.3, Math.min(C.H - .3, o.z + s * .5)), e.side, e); if (G.blocked(n.x | 0, n.z | 0)) { n.x = e.x; n.z = e.z; } n.maxHp = n.hp *= .25; n.dmg *= .6; n.scale = 1.5; }
      if (z(e, 'platzt')) { fx('blast', { x: e.x, z: e.z, r: 3.2, color: 0x7f9a3a, dirt: 1 }); for (const u of [...S.units]) if (u.alive && dist(u, e) < 3.2) hurt(u, u.maxHp * .25, null); }
    },
    // Der erste Koloss einer Seite im Kampf gegen Anführer ist der Anführer selbst
    spawn(e) {
      if (has('u_netz')) slow(e, .5, 5); if (e.key !== 'koloss' || chef[e.side] || !S.regeln.an()) return; const k = S.regeln.knoten(); if (k.art !== 'elite') return;
      chef[e.side] = 1; e.anf = 1; e.zeichen = S.regeln.zeichen(k); e.name = S.regeln.anfuehrer(k); e.maxHp = e.hp *= .75; e.scale = 2.35; e.zt = 0; e.brut = 0; if (z(e, 'panzer')) e.armor += 8;
    },
    step(dt) {
      sek += dt; if (sek >= 1) { sek -= 1; if (has('u_zelt')) for (const u of S.units) if (u.alive && !(u.dying > 0)) u.hp = Math.min(u.maxHp, u.hp + u.maxHp * .01); }
      for (const e of S.enemies) if (e.eil > 0) e.eil -= dt;
      for (const e of [...S.enemies]) if (e.anf && e.alive) {
        e.zt += dt; const bei = r => S.enemies.filter(x => x !== e && x.alive && dist(x, e) < r);
        if (z(e, 'treibt')) for (const x of bei(5.5)) x.eil = .3;
        if (z(e, 'heilt') && Math.floor(e.zt / 4) > Math.floor((e.zt - dt) / 4)) { const l = bei(5).filter(x => x.hp < x.maxHp); if (l.length) { fx('ring', { x: e.x, z: e.z, r: 5, color: 0x7fbf6a }); for (const x of l) x.hp = Math.min(x.maxHp, x.hp + x.maxHp * .1); } }
        if (z(e, 'brut') && e.brut < 2 && Math.floor(e.zt / 9) > Math.floor((e.zt - dt) / 9)) { e.brut++; const l = Object.keys(G.HEERE[S.heer].waves[Math.min(8, S.wave - 1)]).filter(k => !G.ENEMIES[k].big && !G.ENEMIES[k].boss && !G.ENEMIES[k].fly), p = out(e, 1.4), no = p.x < .3 || p.z < .3 || p.x > C.W - .3 || p.z > C.H - .3 || G.blocked(p.x | 0, p.z | 0); fx('ring', { x: e.x, z: e.z, r: 1.6, color: 0x7f9a5a }); S.spawn(l[0] || 'wolf', no ? e.x : p.x, no ? e.z : p.z, e.side, e); }
      }
    },
    befehl(p) { if (has('u_horn')) for (const u of S.units) if (u.owner === p && u.alive && !(u.haste > 5)) { u.haste = 5; u.hasteF = 1.25; u.hasteVon = null; } },
  };
};
// Eigenschaften und Name eines Anführers folgen aus dem Würfel des Runs. n: wie viele
G.anfuehrer = (samen, k, n) => { const r = G.mulberry(samen * 53 + k.z * 7 + k.s * 131 + 9), l = Object.keys(G.ZEICHEN), o = []; while (o.length < n) o.push(l.splice((r() * l.length) | 0, 1)[0]); return { zeichen: o, name: `${RUFNAMEN[(r() * RUFNAMEN.length) | 0]} ${G.ZEICHEN[o[0]].bei}` }; };
}
