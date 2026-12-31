// Belagerung: Ablauf und Bedienung. Regeln: js/belagerung.js (Partie), js/belagerung-kampf.js (Kampf), js/belagerung-ki.js (Computer), server/duell.js (Schiedsrichter online).
// G.UI_DUELL(X) wird in ui.js eingehängt. Vorbereitung und Kampf sind zwei Spielstände, zeige() stellt den passenden auf die Bühne; Laden, Reserve und Ziehen kommen unverändert aus ui.js.
// S.ich = eigene Nummer, S.schau = sichtbare Trupps des Gegners vor dem Kampf (view.js zeichnet beide)
{
const KEY = 'ahnenwacht.duell', DT = 1 / 30, LAG = 5, STUFEN = [['0', 'Leicht'], ['1', 'Normal'], ['2', 'Schwer']];
G.UI_DUELL = X => {
  const { h, btn, sureBtn, face, icon, dhead, shut, num, segment } = G.UI, B = G.BELAG, P = G.PARTIE, { say } = X, V = () => X.V(), ui = X.ui, summe = t => Math.ceil(t.reduce((a, n) => a + n, 0) - 1e-6), VOLL = summe(B.TORE || []);
  let M = null, ich = 0, stufe = 1, ki = null, F = null, acc = 0, rest = 0, tote = [], nah = null, setzt = null, uhr = 0, takt5 = 0;
  let on = null; // online: { bereit, gegner, bis, ziel, spaeter, k }
  const er = () => 1 - ich, rolle = () => M.rolle(ich), S = () => M.spieler[ich].S, name = p => M.namen[p], zielBurg = () => M.spieler[M.verteidiger()].tore;
  const lies = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); return d && d.m ? d : null; } catch { return null; } }, schreib = d => { try { d ? localStorage.setItem(KEY, JSON.stringify(d)) : localStorage.removeItem(KEY); } catch { /* kein Speicher: die Partie läuft trotzdem */ } };
  const sichern = () => { if (M && !on) schreib(M.phase === 'ende' ? null : { m: M.packe(), ich, stufe, karte: G.MAPSEED }); };

  // ---------- Beginn ----------
  const los = (karte, st) => X.goto({ koop: 1, duell: 1, karte, los: 1, staerke: st });
  function menue() {
    const alt = lies(), nr = h('input', { id: 'karte', inputmode: 'numeric', maxlength: 7, autocomplete: 'off', placeholder: 'zufällig' }), wahl = h('div', {}); let st = '1';
    const zeig = () => wahl.replaceChildren(segment('Stärke des Gegners', STUFEN, st, v => { st = v; zeig(); wahl.querySelector('[aria-pressed=true]').focus(); }), h('p', { class: 'note-line' }, ['Der Gegner bekommt etwas weniger Gold als ihr.', 'Ihr bekommt beide gleich viel Gold.', 'Der Gegner plant voraus und bekommt etwas mehr Gold als ihr.'][st])); zeig();
    const start = () => { schreib(null); los(parseInt(nr.value, 10) || G.neueKarte(), st); };
    X.dialog('dKoop', [dhead('Belagerung', 'dKoop'), h('p', {}, `Zwei Burgen, sechs Runden. Abwechselnd verteidigt ihr eure Tore und stürmt die des Gegners. Beide sehen dieselben Angebote im Laden.`), h('p', { class: 'note-line' }, 'Es gewinnt, wer mehr Schaden an den Toren macht. Fallen alle drei, ist es sofort vorbei.'),
      alt && h('div', { class: 'stack' }, btn('Angefangene Belagerung fortsetzen', () => X.goto({ koop: 1, duell: 1, karte: alt.karte, weiter: 1 }), 'main')),
      h('div', { class: 'field' }, h('b', {}, 'Gegen den Computer'), wahl), h('div', { class: 'field' }, h('label', { for: 'karte' }, 'Kartennummer'), nr),
      h('div', { class: 'stack' }, alt ? sureBtn('Neue Belagerung', 'Die alte verwerfen?', start) : btn('Belagerung beginnen', start, 'main'), btn('Online gegen einen Freund', () => { shut(); X.online(); }))], { label: 'Belagerung' });
  }
  const kiNeu = () => { ki = G.PARTIE_KI(M, er(), stufe, M.seed + M.runde * 13); };
  function neu(st) {
    const seed = 1 + Math.floor(Math.random() * 1e9); on = null; stufe = [0, 1, 2].includes(+st) ? +st : 1; ich = 0;
    M = G.PARTIE_NEU({ seed, erster: 0, namen: ['Ihr', 'Der Gegner'] }); kiNeu(); runde(); // die erste Runde verteidigt ihr, so lernt man die Karte kennen
  }
  function weiter() {
    const d = lies(); M = d && G.PARTIE_AUF(d.m); if (!M || d.karte !== G.MAPSEED) { M = null; schreib(null); X.showTitle(); return say('Diese Belagerung lässt sich nicht mehr laden.', 'bad'); }
    on = null; ich = d.ich; stufe = d.stufe; kiNeu(); if (M.phase === 'bilanz') return runde(); if (M.phase === 'aufbruch' && rolle() === 'v') { ki.aufbruch(); return kampf(M.los()); } zeige();
  }
  function runde() { M.weiter(); if (ki) { ki.aufbau(); if (rolle() === 'a') M.sperren(); } zeige(); sichern(); }

  // ---------- Bühne ----------
  function schmuecke(T) { // was die Darstellung zusätzlich wissen muss
    T.ich = ich; T.castleMax = VOLL; T.castle = Math.max(.01, T.bel ? summe(T.bel.tore) : summe(zielBurg())); if (T.bel) return;
    T.cur = 0; const o = M.offen(ich); T.schau = o.trupps ? o.trupps.map(t => { const u = T.makeUnit(t.key, t.lvl); T.stelleHin(u, t.c, t.r); u.fremd = 1; u.owner = 1; return u; }) : null;
  }
  function zeige() { const T = F || S(); schmuecke(T); setzt = null; if (X.S() !== T || !X.an()) X.enter(T); else X.render(); document.body.classList.add('duell'); document.body.classList.toggle('greiftan', rolle() === 'a'); }
  function kampf(auf) { F = G.PARTIE_KAMPF(auf); acc = 0; rest = 0; tote = F.bel.tore.map(t => t <= 0); zeige(); X.starte(); }
  // Hauptknopf und Leertaste
  function bereit() {
    if (!M || F || on && !G.NETZ.up) return; const T = S(); if (!T.units.length && T.bench.some(Boolean)) return say('Stellt zuerst mindestens einen Trupp aufs Feld.', 'bad'); if (!T.units.length && T.shop.some(w => w && T.offer(w).cost <= T.gold)) return say('Heuert zuerst mindestens einen Trupp an.', 'bad');
    X.endDrag(); if (on) { if (!M.darf(ich) || rolle() === 'a' && M.phase === 'aufbau') return; on.bereit = !on.bereit; G.NETZ.send({ t: 'dbereit', v: on.bereit }); return X.render(); }
    if (M.phase === 'aufbau') { M.sperren(); ki.aufbruch(); } sichern(); kampf(M.los());
  }
  const knopf = () => { const warte = on && (on.bereit || rolle() === 'a' && M.phase === 'aufbau' || !M.darf(ich)); return btn(h('span', {}, warte ? rolle() === 'a' && M.phase === 'aufbau' ? `${name(er())} stellt auf` : `Warten auf ${name(er())}` : rolle() === 'v' ? 'Verteidigung steht' : 'Zum Sturm'), bereit, 'main go horn' + (warte ? ' ready' : ''), { disabled: !!(on && rolle() === 'a' && M.phase === 'aufbau') }); };
  // Aktion in der Vorbereitung. Online gilt sie sofort, der Server prüft nach und schickt bei Abweichung den ganzen Stand
  function tat(n, args, then) { const r = M.tat(ich, n, args); if (!r.err && on) G.NETZ.send({ t: 'dtat', n, a: args, h: G.PARTIE_HASH(S()) }); then(r); }
  function befehl(b, then = () => {}) {
    if (!F || F.phase !== 'fight') return; if (on) { const err = F.prueft(ich, b); if (err) return then({ err }); if (!G.NETZ.up) return then({ err: 'Keine Verbindung. Einen Moment …' }); on.wartet = then; return G.NETZ.send({ t: 'dbefehl', b }); }
    then(F.befehl(ich, b, F.schritt + 1));
  }

  // ---------- Kampf im Takt ----------
  function schritt(dt) {
    if (!M) return; if (F && F.phase === 'fight') {
      if (on) { if (G.NETZ.up) on.ziel += dt * 30; let n = 0; const t0 = performance.now(); acc = Math.min(acc + dt * 30, 3); while (F.phase === 'fight' && F.schritt < on.ziel - LAG && (acc >= 1 || on.ziel - LAG - F.schritt > 12) && performance.now() - t0 < 14) { F.step(DT); acc = Math.max(0, acc - 1); if (++n > 4) F.fx.length = 0; } }
      else if (!X.paused() && !X.modal()) { acc += dt * X.speed(); while (acc >= DT && F.phase === 'fight') { const b = ki && ki.kampf(F, DT); if (b) F.befehl(er(), b, F.schritt + 6); F.step(DT); acc -= DT; } }
      F.castle = Math.max(.01, summe(F.bel.tore)); if (F.phase !== 'fight') { rest = F.bel.fertig.wie === 'burg' ? 3.4 : 1.8; if (F.bel.fertig.wie === 'burg') { F.castle = 0; F.phase = 'lost'; } ab(); X.render(); }
    } else if (F && (rest -= dt) <= 0) { if (on) { if (on.spaeter) { const m = on.spaeter; on.spaeter = null; stand(m); } else if (rest < -3) { rest = 1e9; G.NETZ.send({ t: 'dstand' }); } } else { rest = 1e9; M.werten(F.bel.fertig); sichern(); bilanz(); } }
  }

  // ---------- Kopfzeile, Runde, Tore ----------
  let tafel = null, tore = [], wege = [], lenk = null, halt = null, kopf = {};
  const stat = (wort, k) => { kopf[k] = h('b'); return h('span', { class: 'stat ' + k }, h('small', { class: 'word' }, wort), kopf[k]); };
  function bau(hud) {
    for (const e of [ui.castleBox, ui.restBox, ui.bless]) e.remove(); ui.goldBox.removeAttribute('data-tip'); kopf = {}; uhr = 0;
    ui.top.querySelector('.wave').after(stat('Eure Burg', 'burgE'), stat(on ? name(er()) : 'Gegner', 'burgG')); ui.menBox.after(stat('Zeit', 'zeit')); if (on) ui.top.querySelector('.seg').remove();
    tafel = h('div', { id: 'marken', 'aria-hidden': 'true' }); tore = G.GATES.map((g, k) => { const b = h('i'), z = h('small'), el = h('div', { class: 'tor' }, h('b', {}, B.TORNAMEN[k]), h('span', { class: 'kraft' }, b), z); tafel.append(el); return { el, b, z, g, was: null }; });
    wege = B.WEGE.map((n, k) => { const L = G.weglinie(k), p = [.36, .46, .56, .66, .28].map(f => L.at(L.len * f)), el = h('div', { class: 'weg' }, n); tafel.append(el); return { el, p, k }; });
    lenk = h('div', { id: 'lenkung', role: 'group', 'aria-label': 'Umlenken', hidden: true }); halt = h('div', { id: 'rueckhalt', role: 'group', 'aria-label': 'Verdeckte Reserve', hidden: true }); hud.prepend(tafel); hud.append(lenk, halt); lenkWas = haltWas = '';
  }
  const put = (k, v) => { if (kopf[k] && kopf['_' + k] !== v) { kopf['_' + k] = v; kopf[k].textContent = v; } };
  const T_ = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  function hud() { // jeden Frame
    if (!M || !tafel) return; const T = X.S(), kampft = !!F, jetzt = p => summe(F && p === M.verteidiger() ? F.bel.tore : M.spieler[p].tore);
    X.put(ui.wave, 'w', `Runde ${M.runde}/${P.RUNDEN}`); X.put(ui.gold, 'g', String(S().gold)); X.put(ui.men, 'm', kampft ? String(F.units.filter(u => u.owner === ich && u.alive).length) : `${T.fielded()}/${T.cap()}`);
    put('burgE', String(jetzt(ich))); put('burgG', String(jetzt(er()))); const s = kampft ? Math.max(0, Math.ceil(B.ZEIT - F.time)) : on && on.bis ? Math.max(0, Math.ceil((on.bis - performance.now()) / 1000)) : -1; put('zeit', s < 0 ? '' : T_(s)); if (kopf.zeit) { kopf.zeit.parentNode.hidden = s < 0; kopf.zeit.parentNode.classList.toggle('low', s >= 0 && s < 11); }
    const stand = F ? F.bel.tore : zielBurg();
    for (const [k, t] of tore.entries()) { const n = Math.ceil(stand[k] - 1e-6), p = V().ort(t.g.x, t.g.z, 4.1); t.el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-100%)`; t.el.style.visibility = p.visible && p.y > 104 ? '' : 'hidden'; if (n !== t.was) { t.was = n; t.b.style.transform = `scaleX(${stand[k] / B.TORE[k]})`; t.z.textContent = n > 0 ? String(n) : 'gefallen'; t.el.classList.toggle('zu', n <= 0); if (F && n <= 0 && !tote[k]) { tote[k] = true; say(`Das ${B.TORNAMEN[k]} ist gefallen! ${(rolle() === 'a' ? ['Der Gegner hat keinen Pfeilhagel mehr.', 'Die übrigen Tore nehmen mehr Schaden.', `Ab jetzt ${B.LOHN.GOLD} Gold mehr je Runde.`] : ['Ihr habt keinen Pfeilhagel mehr.', 'Eure übrigen Tore nehmen mehr Schaden.', `Der Gegner bekommt ab jetzt ${B.LOHN.GOLD} Gold mehr je Runde.`])[k]}`, rolle() === 'a' ? 'boo' : 'bad'); } } }
    for (const w of wege) { const breit = innerWidth, frei = p => p.visible && p.x > 60 && p.x < breit - 60 && p.y > 60 && !(p.x < 440 && p.y < (ui.omen.hidden ? 60 : ui.omen.getBoundingClientRect().bottom + 20)); let p = null; if (!kampft) for (const q of w.p) { const o = V().ort(q.x, q.z, .5); if (!p || frei(o)) { p = { x: o.x, y: o.y, da: frei(o) }; if (p.da) break; } } if (!p) { w.el.style.visibility = 'hidden'; continue; } w.el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-50%)`; w.el.style.visibility = p.da ? '' : 'hidden'; }
    if ((takt5 += 1) % 8 === 0) { lenkZeigen(); haltZeigen(); }
    if (X.S() === F) X.kb();
  }
  function omen() {
    const T = X.S(); ui.omen.hidden = !!F; if (F) return; const o = M.offen(ich), an = rolle() === 'a', hat = T.units.filter(u => u.res).length;
    const satz = an ? o.trupps ? `Die Verteidigung steht. Verteilt eure Trupps am Waldrand auf die drei Wege.` : `${name(er())} stellt gerade auf. Kauft schon ein, danach seht ihr die Verteidigung.` : M.phase === 'aufbruch' ? `Eure Verteidigung steht. ${name(er())} verteilt jetzt die Trupps auf die drei Wege.` : 'Stellt eure Trupps vor die Tore. Der Gegner sieht sie, bevor er angreift.';
    const zusatz = an ? o.reserve ? `${o.reserve === 1 ? 'Ein Trupp ist' : 'Zwei Trupps sind'} verdeckt, der Gegner schickt sie erst im Kampf.` : '' : M.phase === 'aufbruch' ? (hat ? 'Eure verdeckte Reserve sieht der Gegner nicht.' : '') : `Bis zu zwei Trupps könnt ihr verdeckt zurückhalten: Trupp antippen. ${hat ? `Jetzt: ${hat}.` : ''}`;
    const burg = an ? zielBurg() : M.spieler[ich].tore, lohn = an ? ['kein Pfeilhagel mehr', `andere Tore +${Math.round(B.LOHN.BRUCH * 100 - 100)} % Schaden`, `+${B.LOHN.GOLD} Gold je Runde`] : ['ihr verliert den Pfeilhagel', `eure Tore +${Math.round(B.LOHN.BRUCH * 100 - 100)} % Schaden`, `Gegner +${B.LOHN.GOLD} Gold je Runde`];
    ui.omen.replaceChildren(h('h2', {}, an ? 'Ihr greift an' : 'Ihr verteidigt'), h('p', { class: 'erklaert' }, satz), zusatz && h('p', { class: 'erklaert leise' }, zusatz), M.spieler[ich].bonus ? h('p', { class: 'erklaert leise' }, M.runde === 1 ? `+${M.spieler[ich].bonus} Gold, weil der Gegner den letzten Angriff hat.` : `+${M.spieler[ich].bonus} Gold als Aufholhilfe.`) : '', M.beute(ich) ? h('p', { class: 'erklaert leise' }, `+${M.beute(ich)} Gold aus dem Wassertor des Gegners.`) : '',
      h('ul', { class: 'wege' }, B.WEGE.map((n, k) => h('li', { class: burg[k] <= 0 ? 'zu' : '' }, h('b', {}, n), h('span', {}, B.VORTEIL[k]), h('span', {}, h('i', {}, `${B.TORNAMEN[k]}${burg[k] <= 0 ? ' gefallen' : ''}: `), lohn[k])))));
  }

  // ---------- Angreifer: umlenken ----------
  let lenkWas = '', haltWas = '';
  function lenkZeigen() {
    const an = !!F && F.phase === 'fight' && rolle() === 'a', u = an && X.sel(), meiner = u && u.owner === ich && u.alive ? u : null, D = F && F.bel; let k = '';
    if (an) k = meiner ? [F.nummer(meiner), meiner.linie, meiner.um, D.lenk, ...[-1, 1].map(d => F.darfLenken(meiner, meiner.linie + d))].join('|') : 'leer' + D.lenk; if (k === lenkWas) return; lenkWas = k; lenk.hidden = !an; if (!an) return;
    const noch = D.lenk ? h('small', {}, `noch ${D.lenk}×`) : ''; if (!meiner) return lenk.replaceChildren(h('p', {}, D.lenk ? `Trupp antippen und auf den Nachbarweg lenken: Dort trifft er ab dem ersten Schlag ${B.FLANKENZEIT} Sekunden lang doppelt.` : 'Alle Umlenkungen sind verbraucht.', ' ', noch));
    if (meiner.um >= 0) return lenk.replaceChildren(h('p', {}, `${X.nameOf(meiner.key)} wechselt auf: ${B.WEGE[meiner.um]}.`, ' ', noch));
    const l = [meiner.linie - 1, meiner.linie + 1].filter(n => n >= 0 && n <= 2), grund = l.map(n => F.darfLenken(meiner, n));
    lenk.replaceChildren(h('p', {}, h('b', {}, X.nameOf(meiner.key)), `, ${B.WEGE[meiner.linie]}. `, grund.every(Boolean) ? grund[0] : 'Umlenken auf:', ' ', noch), ...l.map((n, i) => !grund[i] && btn(B.WEGE[n], () => befehl({ n: 'lenken', i: F.nummer(meiner), nach: n }, r => { if (r.err) return say(r.err, 'bad'); lenkWas = ''; lenkZeigen(); }))).filter(Boolean));
  }

  // ---------- Verteidiger: verdeckte Reserve ----------
  function haltZeigen() {
    const an = !!F && F.phase === 'fight' && rolle() === 'v', l = an ? F.bel.reserve : [], k = an ? l.map(u => u ? u.key + u.lvl : '-').join() + '|' + (setzt ? setzt.i : '') : ''; if (k === haltWas) return; haltWas = k; halt.hidden = !an || !l.some(Boolean); if (halt.hidden) return;
    halt.replaceChildren(h('p', {}, setzt ? 'Wohin? Klickt aufs Feld.' : 'Verdeckte Reserve'), h('div', {}, l.map((u, i) => u && h('button', { type: 'button', class: 'trupp', title: `${X.nameOf(u.key)}, Stufe ${u.lvl}: einsetzen (Taste ${i + 3})`, 'aria-label': `${X.nameOf(u.key)}, Stufe ${u.lvl}, einsetzen`, 'aria-pressed': String(!!setzt && setzt.i === i), onpointerdown: e => { if (!e.button) { nimm(i, e.pointerId); e.currentTarget.releasePointerCapture && e.currentTarget.releasePointerCapture(e.pointerId); } }, onclick: e => { if (!e.detail) nimm(i); } }, face(u.key, 128)))));
  }
  function nimm(i, pid) { if (!F || F.phase !== 'fight' || rolle() !== 'v' || !F.bel.reserve[i]) return false; if (setzt && setzt.i === i) return ab(), true; X.kbAb(); X.waehle(null); const u = F.bel.reserve[i]; setzt = { i, u, pid, cell: null, ok: false }; V().showGrid(true); haltZeigen(); return true; }
  function ab() { if (!setzt) return false; setzt = null; V().setDrag(null); V().showGrid(false); haltZeigen(); return true; }
  function ziele(x, y) { if (!setzt) return; const p = V().pickCell(x, y), c = p && Math.round((p.x === undefined ? p.c + .5 : p.x) - 1), r = p && Math.round((p.z === undefined ? p.r + .5 : p.z) - 1); setzt.cell = p ? { c, r } : null; setzt.ok = !!p && !F.prueft(ich, { n: 'reserve', i: setzt.i, c, r }); V().setDrag({ key: setzt.u.key, lvl: setzt.u.lvl, cell: setzt.cell, valid: setzt.ok, combine: null }); }
  function setze() { const { i, cell, ok } = setzt; if (!cell || !ok) return say('Dort ist kein Platz für einen Trupp.', 'bad'); ab(); befehl({ n: 'reserve', i, c: cell.c, r: cell.r }, r => r.err && say(r.err, 'bad')); }
  const maus = {
    down(e) { if (!setzt) return false; ziele(e.clientX, e.clientY); setze(); return true; },
    move(e) { if (setzt) { if (F.phase !== 'fight' || !F.bel.reserve[setzt.i]) return void ab(); if (e.target === V().canvasEl || document.elementFromPoint(e.clientX, e.clientY) === V().canvasEl) { setzt.raus = true; ziele(e.clientX, e.clientY); } else { setzt.cell = null; V().setDrag(null); } } },
    up(e) { if (setzt && setzt.pid === e.pointerId) { setzt.pid = null; if (setzt.raus && setzt.cell) setze(); } }, // aus der Leiste aufs Feld gezogen
  };
  // Antippen: ein Trupp des Gegners, den man vor dem Angriff sieht
  function tippe(cell) { const l = !F && S().schau; if (!l || !cell) return false; const x = cell.x === undefined ? cell.c + .5 : cell.x, z = cell.z === undefined ? cell.r + .5 : cell.z, u = l.find(u => Math.abs(u.x - x) < 1 && Math.abs(u.z - z) < 1); if (!u) return false; X.fremd(u); return true; }
  const reserveKnopf = u => !F && rolle() === 'v' && u.c >= 0 && M.darf(ich) && btn(u.res ? 'Offen aufstellen' : 'Verdeckt halten', () => X.act('reserve', [G.refOf(S(), u), !u.res], r => { if (r.err) return say(r.err, 'bad'); X.render(); sichern(); }), 'still', { title: 'Der Gegner sieht diesen Trupp nicht. Ihr setzt ihn im Kampf dort ein, wo er gebraucht wird' });

  // ---------- Bilanz und Ende ----------
  const leute = v => { const l = v.bericht.filter(r => r.owner === ich), an = v.a === ich, w = r => an && v.schaden > 0 ? r.tor : r.done; return l.sort((a, b) => w(b) - w(a)).slice(0, 5).map(r => h('li', { class: r.fell ? 'tot' : '' }, face(r.key, 96), h('span', {}, X.soft(r.key), h('small', {}, `Stufe ${r.lvl}`)), h('b', {}, num(w(r)), h('small', {}, an && v.schaden > 0 ? 'am Tor' : 'Schaden')))); };
  const was = v => v.a === ich && v.schaden > 0 ? 'Was eure Trupps den Toren zugefügt haben:' : 'Schaden eurer Trupps in diesem Kampf:';
  const je = v => { const l = v.je.map((n, k) => n >= .5 && `${B.TORNAMEN[k]} −${Math.round(n)}`).filter(Boolean); return l.length ? l.join(', ') + '.' : 'Kein Tor wurde beschädigt.'; };
  const zahlen = () => h('div', { class: 'zahlen' }, h('span', {}, h('b', {}, String(summe(M.spieler[ich].tore))), h('small', {}, 'Eure Burg')), h('span', {}, h('b', {}, String(summe(M.spieler[er()].tore))), h('small', {}, on ? `Burg von ${name(er())}` : 'Burg des Gegners')));
  function bilanz() {
    if (M.phase === 'ende') return ende(); const v = M.verlauf[M.verlauf.length - 1], an = v.a === ich, auf = v.wie === 'abgewehrt', titel = an ? auf ? 'Euer Angriff ist gebrochen' : 'Die Zeit ist um' : auf ? 'Angriff abgewehrt' : 'Ihr habt standgehalten'; let gesagt = false;
    const w = btn(`Runde ${M.runde + 1}: ${an ? 'Ihr verteidigt' : 'Ihr greift an'}`, () => { if (on) { if (gesagt) return; gesagt = true; w.textContent = `Warten auf ${name(er())}`; w.disabled = true; return G.NETZ.send({ t: 'dweiter' }); } shut(); F = null; runde(); }, 'main');
    X.dialog('dEnd', [h('h2', {}, titel), h('p', {}, je(v)), zahlen(), h('p', { class: 'dim was' }, was(v)), h('ul', { class: 'bars' }, leute(v)), h('div', { class: 'stack' }, w)], { lock: true, label: 'Runde' });
  }
  function ende() {
    const sieg = M.sieger === ich, gleich = M.sieger < 0, v = M.verlauf[M.verlauf.length - 1], weg = () => { shut(); aus(); X.showTitle(); };
    X.dialog('dEnd', [h('h2', {}, gleich ? 'Unentschieden' : sieg ? 'Ihr habt gewonnen' : on ? `${name(er())} hat gewonnen` : 'Der Gegner hat gewonnen'), h('p', {}, M.grund === 'burg' ? sieg ? 'Alle drei Tore des Gegners sind gefallen.' : 'Alle drei eurer Tore sind gefallen.' : M.grund === 'aufgabe' ? sieg ? `${name(er())} hat aufgegeben.` : 'Ihr habt aufgegeben.' : `Schaden an den Toren: ihr ${Math.round(M.schaden(ich))}, ${on ? name(er()) : 'der Gegner'} ${Math.round(M.schaden(er()))}.`), zahlen(), v && h('p', { class: 'dim was' }, was(v)), v && h('ul', { class: 'bars' }, leute(v)),
      h('div', { class: 'stack' }, on ? btn('Zurück in den Raum', () => G.NETZ.send({ t: 'lobby' }), 'main') : btn('Noch eine Belagerung', () => { shut(); los(G.neueKarte(), stufe); }, 'main'), btn(on ? 'Raum verlassen' : 'Zur Startansicht', () => on ? X.verlasse() : weg()))].filter(Boolean), { lock: true, label: gleich ? 'Runde' : sieg ? 'Sieg' : 'Niederlage' });
  }
  function pause() {
    X.dialog('dMenu', [dhead('Menü', 'dMenu'), on && h('p', {}, 'Raumcode ', h('b', { class: 'code' }, G.NETZ.code)), h('div', { class: 'stack' }, btn('Weiterspielen', shut, 'main'), !on && btn('Zur Startansicht', () => { shut(); sichern(); aus(); X.showTitle(); }), !on && F && h('p', { class: 'dim' }, 'Gespeichert ist der Stand vor diesem Kampf.'),
      sureBtn('Aufgeben', 'Wirklich aufgeben?', () => { shut(); if (on) return G.NETZ.send({ t: 'dauf' }); M.aufgeben(ich); schreib(null); F = null; ende(); }), on && h('p', { class: 'dim' }, 'Das Spiel läuft im Hintergrund weiter.')), h('p', { class: 'dim' }, G.kartenName(G.MAPSEED)), ...X.regler()]);
  }
  function aus() { M = F = ki = null; on = null; setzt = null; document.body.classList.remove('duell', 'greiftan'); }

  // ---------- Online: der Server schickt nach jedem Wechsel den ganzen Stand, wie dieser Spieler ihn sehen darf ----------
  const leer = (r, w) => ({ gold: 0, shop: [], eis: false, frei: 0, wave: w, rolle: r, w: 0, units: [], bench: [] });
  function stand(m) {
    if (F && F.phase === 'fight' && m.m.phase !== 'kampf' && m.m.phase !== 'ende') { on.spaeter = m; return; } if (F && F.phase !== 'fight' && rest > 0 && m.m.phase !== 'kampf') { on.spaeter = m; return; }
    const erst = !on, spieler = []; ich = m.ich; spieler[ich] = { tore: m.tore[ich], bonus: m.bonus, S: m.S }; spieler[1 - ich] = { tore: m.tore[1 - ich], bonus: 0, S: leer(m.S.rolle === 'v' ? 'a' : 'v', m.S.wave) };
    M = G.PARTIE_AUF({ v: 1, ...m.m, spieler }); ki = null; if (!M) return say('Der Spielstand ließ sich nicht laden. Ladet die Seite neu.', 'bad'); M.offen = () => m.offen; on = { bereit: m.bereit, bis: m.frist ? performance.now() + m.frist : 0, ziel: 0, spaeter: null, wartet: null }; shut(); X.endDrag(); if (erst) uhr = 0;
    if (m.m.phase === 'kampf') { const k = m.kampf; kampf(k.auf); on.ziel = k.schritt; for (const b of k.befehle) roh(b); while (F.phase === 'fight' && F.schritt < k.schritt - LAG) { F.step(DT); F.fx.length = 0; } return; }
    F = null; zeige(); if (M.phase === 'bilanz' || M.phase === 'ende') bilanz();
  }
  const roh = b => { if (b.n === 'reserve') F.reserveIst(b.i, b.key, b.lvl); if (b.n === 'pfeile' || b.n === 'schild') F.wirken(b.p, b.n, b.x, b.z, b.at); else F.befehle.push(b); };
  const post = {
    duell: stand,
    dbefehl(m) { if (!on || !F || F.phase !== 'fight') return; if (m.b.at < F.schritt) return G.NETZ.send({ t: 'dstand' }); roh(m.b); if (m.b.p === ich && on.wartet) { on.wartet({ ok: 1 }); on.wartet = null; } else if (m.b.p !== ich && (m.b.n === 'pfeile' || m.b.n === 'schild')) say(`${name(er())}: ${G.BEFEHLE[m.b.n].name}!`); },
    dnein(m) { if (on && on.wartet) { on.wartet({ err: m.err }); on.wartet = null; } else say(m.err, 'bad'); },
    dtakt(m) { if (on) on.ziel = Math.abs(on.ziel - m.schritt) > 8 ? m.schritt : on.ziel + (m.schritt - on.ziel) * .2; },
  };
  return {
    menue, neu, weiter, bereit, knopf, tat, befehl, schritt, bau, hud, omen, tippe, reserveKnopf, pause, sichern, maus, post, aus, ab,
    get an() { return !!M; }, get ich() { return ich; }, get kampf() { return !!F; }, get greiftAn() { return !!M && rolle() === 'a'; }, get gespeichert() { return !!lies(); }, get setzt() { return !!setzt; }, get M() { return M; }, get F() { return F; },
    taste(k) { return !!F && rolle() === 'v' && (k === '3' || k === '4') && nimm(+k - 3); },
    gib(k, x, z, then) { befehl({ n: k, x, z }, then); },
  };
};
}
