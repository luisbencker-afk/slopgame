// Bedienung: Schleife, Eingaben, alle Tafeln und Dialoge. Spielregeln stehen in sim.js.
{
const $ = s => document.querySelector(s);
const KO = G.KOOP > 1 ? G.KOOP : 0, SOLOKARTE = G.KOOP === 1 && !G.DUELL, STORE = 'ahnenwacht.v1' + (KO ? '.koop' : '');
const ACCENT = 0x9fe0cf;
const DEMO_MIX = { pluen: 5, wolf: 2, schuetz: 2, koloss: 1 };
const FUSION_KEYS = Object.keys(G.FUSIONS);

// ---------- Kleine Helfer ----------
// Bausteine für alle Fenster und Leisten: js/ui-baukasten.js
const { h, icon, btn, sureBtn, num, dec, segment, regler, schalter, wert, toast, inBox, modal, shut, dhead, face, wappen, grund } = G.UI;
const nameOf = k => G.def(k).name;
// Trennstellen für lange Fusionsnamen auf schmalen Karten
const CUT = 'Pavesen-meister Spiegel-ritter Igel-phalanx Pech-träger Glocken-panzer Schwarm-träger Grab-stein-wächter Schatten-jäger Ballisten-meister Brand-schütze Klang-schütze Köni-ginnen-schütze Seelen-jäger Drachen-springer Pest-doktor Mitter-nacht Hornisse Schatten-dieb Blitz-fänger Banner-herr Honig-pikenier Knochen-pfähler Zeit-brauer Mutter-korn-brauer Flicken-meister Schwarm-dirigent Toten-geläut Motten-königin Gruben-wächter Selbst-schuss-bauer Schlingen-leger Pfahl-gräber Minen-leger Schellen-leger Erd-wespen-hüter Grab-räuber Pfeif-schütze Schlangen-be-schwörer Reigen-führer Mohn-brauer Kapell-meister Ratten-könig Toten-tänzer Leucht-turm-wärter Sternen-schütze Licht-lanzer Feuer-werker Nacht-wächter Glüh-würmchen-hüter Seelen-lotse Puppen-spieler Licht-käfig Traum-wandler'.split(' ').reduce((o, w) => (o[w.replaceAll('-', '')] = w.replaceAll('-', '\u00ad'), o), {});
const SHY = { wache: 'Schild\u00adwache', bogen: 'Bogen\u00adschütze', assa: 'Assas\u00adsine', speer: 'Speer\u00adträger', alch: 'Alche\u00admist', glocke: 'Glöck\u00adner', imker: 'Imker', toten: 'Toten\u00adgräber', falle: 'Fallen\u00adsteller', floete: 'Ratten\u00adfänger', licht: 'Laternen\u00adträger' };
const soft = k => SHY[k] || CUT[nameOf(k)] || nameOf(k); // Name mit Trennstellen
// Klassen, die in diesem Run nicht angeworben werden können; außerhalb eines Runs keine
const absent = () => { const g = inRun() ? S : parked; return g && g.pool ? G.CLASS_KEYS.filter(k => !g.pool.includes(k)) : []; };
const listed = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' und ' + a[a.length - 1];
const partsText = key => G.parts(key).map(nameOf).join(' + ');
const store = { get() { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } }, set() { try { localStorage.setItem(STORE, JSON.stringify(mem)); } catch { /* gesperrt: Spiel läuft ohne Speichern weiter */ } } };

// ---------- Zustand ----------
G.UI.bild = (...a) => V.portraitLater(...a);
let V, S, mem = { run: null, ancestor: null, hints: 0, density: null, best: 0 };
let screen = 'title', speed = 1, paused = false, sel = null, drag = null, prevPhase = 'prep', prevCastle = 100;
let parked = null;            // laufender Run, solange der Übungsplatz offen ist
let demo = null, pal = null;  // Vorführung; gewählte Figur auf dem Übungsplatz
const sand = { tab: 'units', group: 'k', lvl: 1, wave: 5, own: false, mix: { ...DEMO_MIX } };
let titelZeit = 0, hintStep = -1, cardOpen = false, report = null, finishing = 0, wait = null;
const ui = {};
let net = null; // Online-Koop: { room, you, tick, aim, ... }, siehe unten bei „Online“
const KB = G.UI_KAMPF({ say: (...a) => say(...a), S: () => S, V: () => V, layout: () => layout(), aktiv: () => inRun() || inSand() && !demo, wer: () => DU.an ? DU.ich : net ? net.you : S.cur, gewaehlt: () => sel, waehle: u => select(sel === u ? null : u), // Befehle und Anführer, ui-kampf.js
  gib(k, x, z, then) { if (DU.an) return DU.gib(k, x, z, then); if (!net) return then(S.wirken(S.cur, k, x, z)); if (!G.NETZ.up || !net.live) return then({ err: 'Keine Verbindung. Einen Moment …' }); net.asked.set(++net.k, then); G.NETZ.send({ t: 'ruf', k: net.k, n: k, x, z }); } });

const inRun = () => screen === 'run', inSand = () => screen === 'sand';
// Belagerung (js/ui-duell.js) läuft in denselben Leisten wie der Run: Wo sie etwas anders macht, fragt der Code hier DU.an
const DU = G.UI_DUELL({ S: () => S, V: () => V, ui, say: (...a) => say(...a), an: () => inRun() && document.body.classList.contains('duell'), enter: g => enter('run', g), render: () => render(), starte() { report = null; sel = null; pal = null; cardOpen = false; paused = false; prevPhase = 'fight'; render(); }, endDrag: () => { if (drag) endDrag(); }, dialog: (...a) => dialog(...a), modal: () => modal(),
  goto: q => goto(q), showTitle: () => { S = null; showTitle(); }, online: () => openOnline(), verlasse: () => leaveNet(true), sel: () => sel, waehle: u => { sel = u; if (S) { V.setSelected(u); renderCard(); } }, speed: () => speed, paused: () => paused, put: (...a) => put(...a), nameOf: k => nameOf(k), soft: k => soft(k), act: (...a) => act(...a), kb: () => KB.takt(), kbAb: () => KB.ab(), regler: () => [musicRow(), soundRow(), densityRow(), keyList()],
  fremd(u) { sel = null; V.setSelected(null); ui.card.hidden = false; ui.card.className = ''; ui.card.replaceChildren(h('div', { class: 'dhead' }, h('h2', {}, 'Trupp des Gegners'), btn(icon('close'), () => { ui.card.hidden = true; }, 'x', { 'aria-label': 'Schließen' })), ...infoCard(u.key, u.lvl)); } });
const mine = u => u.owner === (DU.kampf ? DU.ich : S.cur), owned = () => [...S.units.filter(mine), ...S.bench].filter(Boolean);
const alive = u => u && (S.units.includes(u) || S.bench.includes(u));

function persist() {
  if (DU.an) { DU.sichern(); store.set(); return; }
  if (net) return; // der Spielstand liegt auf dem Server
  const r = inRun() ? S : parked;
  if (r && (r.phase === 'prep' || r.phase === 'bless' || r.phase === 'won')) mem.run = r.save();
  store.set();
}
const snapshot = () => ({ ...mem, screen, sand: inSand() && S ? { save: S.save(), wave: S.wave, demo: demo && demo.key } : null });

// ---------- Meldungen ----------
let toastTop = '14px';
function say(text, cls = '') {
  toast(text, cls, modal() || screen === 'title' ? '14px' : toastTop); // über Dialogen ganz oben, damit nichts Wichtiges verdeckt ist
}
let momentT;
function fusionMoment(a, b, key) {
  const m = $('#moment'); m.hidden = true; m.replaceChildren(
    h('div', { class: 'pair' }, h('div', {}, wrapImg(a, 'a'), wrapImg(b, 'b'), wrapImg(key, 'c'))),
    h('h2', {}, nameOf(key)), h('p', {}, G.def(key).desc));
  document.body.classList.remove('slam'); void m.offsetWidth; m.hidden = false; document.body.classList.add('slam');
  clearTimeout(momentT); momentT = setTimeout(() => { m.hidden = true; document.body.classList.remove('slam'); }, 2600);
}
const wrapImg = (k, c) => face(k, 160, c);
function joined(res, aKey, bKey) {
  if (res.type === 'fuse') fusionMoment(aKey, bKey, res.key); else say(`${nameOf(res.key)} ist jetzt Stufe ${res.lvl}.`);
}

// ---------- Koop: Seiten der Burg ----------
const pName = i => G.CFG.PLAYERS[i][0], pCol = i => '#' + G.CFG.PLAYERS[i][1].toString(16).padStart(6, '0');
const goto = q => { const s = String(new URLSearchParams(q)); persist(); if (!G.FRAMED) { location.search = '?' + s; return; } try { sessionStorage.setItem('ahnenwacht.wahl', s); location.reload(); } catch { say('Euer Browser lässt den Kartenwechsel hier nicht zu.', 'bad'); } }, newMap = () => G.neueKarte();
// Vorerst sitzen alle an einem Rechner: Seite wählen heißt, für diesen Spieler zu handeln
function play(i) { if (!KO || i === S.cur && V.side === i) return; if (net && i !== net.you && net.room.players[i].on) { V.setSide(i); renderSides(); return; } /* Mitspieler: nur hinschauen, solange jemand da ist */ endDrag(); S.cur = i; sel = null; cardOpen = false; V.setSide(i); render(); }
function look(d) { V.setSide((V.side + d + 6) % 6); renderSides(); }
function renderSides() {
  if (!ui.sides) return; ui.sides.hidden = !inRun(); const hard = S.phase === 'prep' || S.phase === 'fight' ? S.pressed(S.wave) : -1;
  ui.sides.replaceChildren(btn('‹', () => look(-1), 'dreh', { 'aria-label': 'Ansicht nach links drehen (Q)' }), ...S.players.map((p, i) => h('button', { type: 'button', class: 'btn side' + (V.side === i ? ' seen' : ''), style: `--own:${pCol(i)}`, 'aria-pressed': String(S.cur === i), 'aria-label': `Seite ${pName(i)}${hard === i ? ', wird am härtesten getroffen' : ''}`, onclick: () => play(i) }, h('i'), h('span', {}, net ? who(i) : pName(i)), h('small', {}, net && !net.room.players[i].on ? 'weg' : `${p.gold} Gold`), net && S.phase === 'prep' && net.room.players[i].ready && h('b', { class: 'ok', title: 'bereit' }, '✓'), hard === i && icon('skull'))), btn('›', () => look(1), 'dreh', { 'aria-label': 'Ansicht nach rechts drehen (E)' }));
}
const who = i => i === net.you ? 'Ihr' : net.room.players[i].name;
const commandText = v => v > .005 ? `Kommandant: +${Math.round(v * G.CFG.COMMAND.DMG * 100)} % Schaden, +${Math.round(v * G.CFG.COMMAND.HP * 100)} % Leben` : 'Zu weit weg vom Kommandanten: kein Bonus';
// Schauplatz und Kartennummer wählen (js/orte.js). Eine Nummer über einer Million bringt ihren Ort mit, dann zeigt die Auswahl ihn an
function ortWahl(id, ort = '', wert = '', merke = () => {}) {
  const nr = h('input', { id, inputmode: 'numeric', maxlength: 7, autocomplete: 'off', placeholder: 'zufällig', value: wert }), zahl = () => parseInt(nr.value, 10) || 0, satz = h('p', { class: 'dim', 'aria-live': 'polite' });
  const knopf = ['', ...Object.keys(G.ORTE)].map(k => { const b = btn(k ? G.ORTE[k].name : 'Zufällig', () => { if (!k || zahl() >= 1e6) nr.value = ''; wahl(k); }); b.dataset.k = k; return b; });
  const wahl = k => { merke(ort = k); for (const b of knopf) b.setAttribute('aria-pressed', String(b.dataset.k === k)); satz.textContent = k ? `${G.ORTE[k].desc} ${G.ORTE[k].regel}` : 'Das Los entscheidet, wo ihr kämpft.'; };
  nr.addEventListener('input', () => { const k = zahl(); if (k >= 1e6) wahl(G.ortVon(k)); else if (k && !ort) wahl('wald'); }); wahl(ort);
  return { nr, zahl, get ort() { return ort; }, karte: () => G.neueKarte(ort, zahl()), feld: h('div', { class: 'field' }, h('b', { id: id + 'Ort' }, 'Schauplatz'), h('div', { class: 'pick orte', role: 'group', 'aria-labelledby': id + 'Ort' }, knopf), satz) };
}
// Die zwei Spielarten: Namen und Bilder stehen nur hier. Karten in „Spielen“ und „Online spielen“
const MODI = G.MODI = { wacht: ['Burgwacht', 'x_schloss'], fehde: ['Burgfehde', 's_drill'] };
let lobbyArt = 'wacht';
const modusKarte = (k, text, ...knoepfe) => h('section', { class: 'modus', 'aria-label': MODI[k][0] }, h('img', { src: `assets/karten/${MODI[k][1]}.jpg`, alt: '', draggable: 'false' }), h('div', {}, h('h3', {}, MODI[k][0]), h('p', {}, text), knoepfe.filter(Boolean)));
function openSpielen(frisch) {
  dialog('dSpielen', [dhead('Spielen', 'dSpielen'), h('div', { class: 'modi' },
    modusKarte('wacht', 'Haltet eure Burg gegen den Wald und zieht über die Wegekarte bis zum letzten Boss.', ...(KO ? [btn('Allein spielen', () => goto({}), 'main')] : mem.run ? [btn('Weiterspielen', () => { shut(); resume(); }, 'main'), sureBtn('Neuer Run', 'Alten verwerfen?', () => { shut(); newRun(frisch); })] : [btn('Run beginnen', () => { shut(); newRun(frisch); }, 'main')])),
    modusKarte('fehde', 'Burg gegen Burg: Abwechselnd verteidigt ihr eure Tore und stürmt die des Gegners.', btn('Gegen den Computer', () => { shut(); DU.menue(); }, 'main'))),
    h('div', { class: 'mehr' }, btn(KO ? 'Karte oder Seitenzahl ändern' : 'Koop an einem Rechner', () => { shut(); coopMenu(); }), !KO && btn('Karte wählen', () => { shut(); mapMenu(); }), !KO && tagesKnopf())], { label: 'Spielen' });
}
function coopMenu() {
  const o = ortWahl('karte'), nr = o.nr, pick = o.karte, alt = gespeichert('.koop'); let art = '';
  const los = n => { const f = () => goto({ koop: n, karte: pick(), los: 1, ...(art ? { art } : {}) }), l = `${n} Seiten`; return alt ? sureBtn(l, 'Sicher?', f, n === (KO || 2) ? 'main' : '') : btn(l, f, n === (KO || 2) ? 'main' : ''); };
  const arten = h('div', {}), satz = h('p', { class: 'dim' }), zeig = () => { arten.replaceChildren(segment('Spielart', [['', 'Run'], ['wellen', 'Wellenspiel']], art, v => { art = v; zeig(); arten.querySelector('[aria-pressed=true]').focus(); })); satz.textContent = art ? WELLENTEXT : 'Über die Wegekarte durch drei Orte bis zum letzten Boss. Bringt Ruhm.'; }; zeig();
  dialog('dKoop', [dhead('Koop', 'dKoop'), h('p', {}, 'Eine sechseckige Burg, jeder hält eine Seite. Euer Kommandant steht auf dem Tor und stärkt eure Trupps, je näher sie stehen. Jede Karte wird neu ausgewürfelt.'), h('p', { class: 'note-line' }, 'Hier spielt ihr zusammen an einem Rechner. Für mehrere Rechner wählt „Online spielen“ auf der Startansicht.'),
    alt && h('div', { class: 'stack' }, btn(`Gespeicherten Koop weiterspielen (${alt.koop} Seiten)`, () => goto({ koop: alt.koop, karte: alt.karte, weiter: 1 }), 'main')), h('div', { class: 'field' }, h('b', {}, 'Was wollt ihr spielen?'), arten, satz), o.feld,
    h('div', { class: 'field' }, h('label', { for: 'karte' }, 'Kartennummer'), nr, h('p', { class: 'dim' }, 'Leer lassen für eine zufällige Karte.')),
    h('div', { class: 'field' }, h('b', { id: 'seiten' }, 'Wie viele Seiten? Damit geht es los.'), h('div', { class: 'pick', role: 'group', 'aria-labelledby': 'seiten' }, [2, 3, 4, 5, 6].map(los)), alt && h('p', { class: 'dim' }, 'Ein neues Spiel verwirft den gespeicherten Koop.'))], { label: 'Koop' });
}

// Gewählte Karten sind Wellenspiele (S.wellen), der Run zieht seine Karten selbst. Dieselbe Nummer ergibt immer dieselbe Landschaft
const WELLENTEXT = `${G.CFG.WELLEN.ZIEL} Wellen auf einer Karte, danach geht es endlos weiter. Alle Fusionen sind frei. Ruhm gibt es nur im Run.`;
const gespeichert = zusatz => { try { const d = JSON.parse(JSON.parse(localStorage.getItem('ahnenwacht.v1' + zusatz)).run); return d && d.v ? d : null; } catch { return null; } };
function mapMenu() {
  const o = ortWahl('karte'), nr = o.nr, da = !!mem.run, wahl = (l, q, cls) => { const f = () => goto({ ...q(), los: 1, art: 'wellen' }); return da ? sureBtn(l, 'Alten Run verwerfen?', f, cls) : btn(l, f, cls); }, start = wahl('Karte spielen', () => ({ koop: 1, karte: o.karte() }), 'main'), go = e => { e.preventDefault(); start.click(); };
  dialog('dKoop', [dhead('Karte wählen', 'dKoop'), h('p', {}, WELLENTEXT), SOLOKARTE && h('p', { class: 'note-line' }, 'Diese Karte: ', h('b', {}, G.kartenName(G.MAPSEED))), o.feld,
    h('form', { class: 'field', onsubmit: go }, h('label', { for: 'karte' }, 'Kartennummer'), h('div', { class: 'coderow' }, nr, start), h('p', { class: 'dim' }, 'Leer lassen für eine zufällige Karte. Dieselbe Nummer ergibt dieselbe Landschaft.')),
    h('div', { class: 'stack' }, SOLOKARTE && wahl('Diese Karte spielen', () => ({ koop: 1, karte: G.MAPSEED })), wahl('Die alte Karte spielen', () => ({ karte: 'alt' })))], { label: 'Karte wählen' });
}

// ---------- Kopfzeile ----------
function buildHud() {
  const hud = $('#hud'); hud.replaceChildren(); RUEST.umbau(); report = null; cardOpen = false;
  const speeds = [['pause', 0], ['1×', 1], ['2×', 2], ['4×', 4]];
  ui.speed = speeds.map(([l, v]) => btn(v ? l : [icon('pause'), h('span', { class: 'label' }, 'Pause')], () => setSpeed(v), v ? '' : 'halt', { 'aria-label': v ? `Tempo ${l}` : 'Pause' }));
  ui.wave = h('span'); ui.castle = h('b'); ui.life = h('i'); ui.gold = h('b'); ui.men = h('b'); ui.rest = h('b');
  ui.glut = h('i', { class: 'glut' }); ui.plus = h('small', { class: 'plus' }); ui.bresche = h('div', { id: 'bresche', role: 'status', hidden: true }); treff = null;
  ui.castleBox = wert('', 'burg', { title: 'Burgleben. Klick: zum Tor schwenken', onclick: () => { V.zumTor(treff && S.phase === 'fight' ? treff.side : KO ? V.side : undefined); renderSides(); } }, h('small', { class: 'word' }, 'Burg'), ui.castle, h('span', { class: 'life' }, ui.glut, ui.life));
  ui.goldBox = wert('', 'purse', { 'data-tip': 'lohn', 'aria-label': 'Gold und Einkommen', onclick: e => showInfo(e.currentTarget) }, h('small', { class: 'word' }, 'Gold'), ui.gold, ui.plus);
  ui.menBox = wert('', 'men', { title: 'Trupps auf dem Feld' }, h('small', { class: 'word' }, 'Trupps'), ui.men);
  ui.restBox = wert('', 'rest', { title: 'Verbleibende Gegner' }, h('small', { class: 'word' }, 'Noch'), ui.rest, h('small', { class: 'word' }, 'Haufen'));
  ui.bless = btn('', () => inSand() ? openToggles() : openBlessings());
  const back = inSand() && btn(parked ? h('span', {}, 'Zurück', h('span', { class: 'label' }, ' zum Run')) : 'Verlassen', leaveSand, 'back');
  ui.abort = inSand() && btn('Abbrechen', () => S.abort(), 'warn', { 'aria-label': 'Welle abbrechen' });
  ui.top = h('header', { id: 'top' }, wert('', 'wave', {}, ui.wave), inRun() && ui.castleBox, inRun() && ui.goldBox, ui.menBox, ui.restBox,
    h('div', { class: 'tools' }, inRun() && S.reise && btn('Karte', () => { if (S.reise && !S.endless && !S.nacht) REISE.karte(); }, '', { 'aria-label': 'Wegekarte ansehen' }), inRun() ? btn('Fusionen', () => FUSION.offen(), '', { 'aria-label': 'Eure Fusionen ansehen', title: 'Eure Fusionen und das Fusionsbuch' }) : btn('Fusionsbuch', () => openBook(), '', { 'aria-label': 'Fusionsbuch' }), ui.bless,
      h('div', { class: 'seg', role: 'group', 'aria-label': 'Tempo' }, ui.speed), ui.abort, !back && btn('Menü', openMenu, 'menue', { 'aria-label': 'Menü' })), back);
  ui.omen = h('section', { id: 'omen', 'aria-label': 'Nächste Welle' });
  ui.hint = h('div', { id: 'hint', role: 'status', hidden: true });
  ui.card = h('aside', { id: 'card', hidden: true });
  ui.dock = h('section', { id: 'dock', 'aria-label': inSand() ? 'Übungsplatz' : 'Laden und Reserve' });
  ui.demo = h('section', { id: 'demo', hidden: true });
  ui.sides = KO ? h('nav', { id: 'sides', 'aria-label': 'Seiten der Burg' }) : null;
  hud.append(...[ui.top, ui.sides].filter(Boolean), ui.omen, ui.card, ui.hint, ui.dock, ui.demo, ui.bresche); KB.bau(hud); if (DU.an) DU.bau(hud); hud.hidden = false;
  [ui.top, ui.dock, ui.demo].forEach(e => sizes.observe(e));
  ui.last = {};
}
const put = (el, key, val) => { if (ui.last[key] !== val) { ui.last[key] = val; el.textContent = val; } };
function tickHud() {
  if (screen === 'title') return; if (DU.an) return DU.hud();
  const fight = S.phase === 'fight';
  put(ui.wave, 'w', inSand() ? 'Übungsplatz' : S.nacht && !S.endless ? 'Elfte Nacht' : S.endless ? `Endlos · Welle ${S.wave}` : unterwegs() ? `Etappe ${S.regeln.knoten().z + 1}/${G.REISE.ZEILEN}` : `Welle ${S.wave}/${S.ziel}`);
  put(ui.castle, 'c', String(Math.ceil(S.castle))); put(ui.gold, 'g', String(S.gold)); put(ui.men, 'm', inSand() ? String(S.units.length) : `${S.fielded()}/${S.cap()}`);
  put(ui.rest, 'r', fight ? String(S.remaining()) : ''); ui.restBox.hidden = !fight;
  ui.life.style.transform = `scaleX(${S.castle / S.castleMax})`; ui.castleBox.classList.toggle('low', S.castle < S.castleMax * .25);
  { const l = inRun() && S.phase === 'prep' && S.zahltag() ? S.einkommen().reduce((a, x) => a + x[1], 0) : 0; put(ui.plus, 'p', l ? '+' + l : ''); }
  prevCastle = S.castle; KB.takt();
}
// ---------- Treffer an der Burg ----------
// Treffer mit weniger als einer Sekunde Abstand zählen zusammen. treff: { n, side, von (Leben davor), arten: Gegnerart -> Anzahl, t }
let treff = null, treffT = 0;
function burgTreffer() {
  if (!inRun() || DU.an) return; let neu = false; const t = performance.now();
  for (const f of S.fx) if (f.t === 'castle') { if (!treff || t - treff.t > 1000) { treff = { n: 0, von: prevCastle, arten: new Map() }; neu = true; ui.castleBox.classList.remove('hurt'); void ui.castleBox.offsetWidth; ui.castleBox.classList.add('hurt'); } treff.n += f.n; treff.side = f.side; treff.t = t; treff.arten.set(f.key, (treff.arten.get(f.key) || 0) + 1); neu = true; }
  if (!neu) return;
  ui.glut.style.transition = 'none'; ui.glut.style.transform = `scaleX(${treff.von / S.castleMax})`;
  const arten = [...treff.arten.keys()].filter(k => G.ENEMIES[k]), key = arten[arten.length - 1], wurf = key === 'mauerlos';
  ui.bresche.replaceChildren(...[key && face(key, 128), h('div', {}, h('b', {}, arten.map(k => G.ENEMIES[k].name).join(', ') || 'Die Burg'), h('span', {}, wurf ? 'trifft die Mauer' : KO ? `am Tor von Seite ${pName(treff.side)}` : 'am Tor durchgebrochen')), h('strong', {}, '−' + num(treff.n))].filter(Boolean));
  ui.bresche.hidden = false; const r = ui.castleBox.getBoundingClientRect(); ui.bresche.style.top = Math.max(r.bottom, innerWidth < 760 ? ui.top.offsetHeight : 0, KO ? ui.sides.getBoundingClientRect().bottom : 0) + 8 + KB.hoehe + 'px'; ui.bresche.style.left = Math.max(8, Math.min(r.left, innerWidth - ui.bresche.offsetWidth - 8)) + 'px';
  clearTimeout(treffT); treffT = setTimeout(() => { ui.glut.style.transition = ''; ui.glut.style.transform = `scaleX(${S.castle / S.castleMax})`; treffT = setTimeout(() => { ui.bresche.hidden = true; }, 2200); }, 1200);
}
// Das Tempo gilt für Solo und Koop gemeinsam, die Spielstände selbst sind getrennt
const merkTempo = alt => { let t = alt; try { t = +localStorage.getItem('ahnenwacht-tempo') || alt; } catch { /* gesperrt */ } return [2, 4].includes(t) ? t : 1; };
function setSpeed(v) { if (net) return G.NETZ.send({ t: 'tempo', v }); if (v) { speed = mem.tempo = v; paused = false; store.set(); try { localStorage.setItem('ahnenwacht-tempo', v); } catch { /* gesperrt */ } } else paused = !paused; showSpeed(); }
function showSpeed() { ui.speed && ui.speed.forEach((b, i) => b.setAttribute('aria-pressed', String(i === 0 ? paused : !paused && [0, 1, 2, 4][i] === speed))); }

// Meldet der Darstellung, was die Bedienung verdeckt
function layout() {
  if (!V) return;
  let top = 0, bottom = 0, frei = 0; // frei: was die Kamera unten aussparen soll. Die Kartenhand ragt ins Feld; beim Ziehen sinkt sie weg, darunter bleibt also jeder Platz erreichbar
  if (screen === 'title') bottom = 0;
  else {
    top = ui.top.offsetHeight; bottom = Math.max(ui.dock.offsetHeight, ui.demo.offsetHeight);
    if (ui.sides) { ui.sides.style.top = top + 6 + 'px'; top += ui.sides.offsetHeight + 6; } KB.oben = top + 6; ui.omen.style.top = top + 8 + 'px'; ui.hint.style.bottom = (S && S.phase === 'fight' ? Math.max(bottom, 122) : bottom) + 10 + 'px';
    const sign = ui.omen.offsetWidth > innerWidth / 2 - 300 && ui.omen.offsetHeight; toastTop = top + (sign ? sign + 18 : 14) + KB.hoehe + 'px'; { const z = $('#zugeteilt'); if (z) z.style.top = $('#dMarkt') ? '' : toastTop; toastTop = parseFloat(toastTop) + RUEST.hoehe() + 'px'; } if (!modal()) $('#toasts').style.top = toastTop; // kein Platz daneben: unter die Tafel statt darauf
    const narrow = innerWidth < 760, rechts = !narrow && innerHeight < 520 ? -4 : !narrow && ui.los && ui.los.isConnected ? Math.min(bottom, ui.los.offsetHeight + 24) : bottom; frei = Math.round(bottom * (inRun() && S.phase === 'prep' ? narrow ? .8 : .55 : 1));
    ui.card.style.top = narrow ? 'auto' : top + 8 + 'px'; ui.card.style.bottom = narrow ? bottom + 8 + 'px' : 'auto';
    ui.card.style.maxHeight = narrow ? '' : innerHeight - top - rechts - 16 + 'px';
    if (report) { const eng = innerHeight - top - bottom < 300; if (eng) { ui.card.style.top = 'auto'; ui.card.style.bottom = '8px'; } ui.card.style.maxHeight = innerHeight - top - (eng ? 0 : bottom) - 16 + 'px'; } // Auswertung: nie unter der Kopfleiste, bei wenig Höhe über dem Laden
  }
  V.setInsets({ top, right: 0, bottom: frei, left: 0 });
}
const sizes = new ResizeObserver(() => layout());

function render() {
  if (infoEl) hideInfo();
  if (screen === 'title') return;
  const fight = S.phase === 'fight';
  document.body.classList.toggle('fighting', fight);
  const n = S.blessings.length; ui.bless.replaceChildren('Boni ', h('b', {}, String(n))); ui.bless.setAttribute('aria-label', `Aktive Boni: ${n}`); ui.bless.hidden = inRun() ? DU.an || !n && !schwurOf() : fight;
  if (ui.abort) ui.abort.hidden = !fight;
  if (amMarkt() || $('#dMarkt')) HAENDLER.zeige(); renderSides(); renderOmen(); renderDock(); renderDemo(); renderCard(); showSpeed(); tickHud(); if (inRun()) RUEST.hinweis(); layout();
  V.setSelected(alive(sel) && S.units.includes(sel) ? sel : null);
  V.showGrid(!fight && S.phase === 'prep');
}
// Wann die Geister sicher wiederkommen; fehlt S.nextGhost, entfällt die Zeile
function ghostLine() {
  let n = NaN; try { n = S.nextGhost ? S.nextGhost() : NaN; } catch { /* noch nicht da */ }
  if (typeof n !== 'number' || !isFinite(n) || n < GHOST_NOW) return null;
  return n === GHOST_NOW ? 'Nach dieser Welle kommen die Geister.' : `Die Geister kommen nach Welle ${S.wave + n - GHOST_NOW}.`;
}
// Gegner mit Figur, Name und Menge
const foe = (key, name, much) => h('li', { class: 'foe', 'data-tip': `feind:${key}:${much}` }, face(key, 128), h('b', {}, name), h('span', {}, much));
const unterwegs = () => !!S.reise && S.regeln.an(), amMarkt = () => !!S.reise && !!S.reise.markt; // Reise über die Wegekarte, js/reise.js
let omenAuf = ''; // aufgeklappte Besonderheit der nächsten Welle
function renderOmen() {
  if (DU.an) return DU.omen();
  ui.omen.hidden = !(inRun() && S.phase === 'prep'); if (ui.omen.hidden) return; const kn = unterwegs() ? S.regeln.knoten() : null;
  if (amMarkt()) { ui.omen.hidden = true; return; } // eigener Laden, js/ui-haendler.js
  const E = G.ENEMIES, was = (k, wort, bild, farbe, text) => ({ k, wort, bild, farbe, text }), l = [];
  if (KO && S.pressed(S.wave) >= 0) l.push(was('seite', `Seite ${pName(S.pressed(S.wave))}`, 'skull', 'rot', `Am härtesten trifft es Seite ${pName(S.pressed(S.wave))}. Helft dort aus!`));
  if (kn && kn.art === 'elite') for (const z of S.regeln.zeichen(kn)) l.push(was('z' + z, G.ZEICHEN[z].name, 'skull', 'rot', `${S.regeln.anfuehrer(kn)}: ${G.ZEICHEN[z].desc}`));
  if (S.weg) l.push(was('weg', G.WEGE[S.weg].name, S.weg, S.weg === 'w_blut' ? 'rot' : 'gruen', G.WEGE[S.weg].kurz));
  if (kn && kn.kg) l.push(was('kopf', 'Kopfgeld', 'coin', 'gold', `${REISE.kopf(kn)} Bringt ${G.REISE.RUHM.kopf} Ruhm.`));
  { const n = kn && REISE.nacht(kn), z = S.signs(); l.push(was('zeit', n ? 'Nacht' : G.DAYTIME[S.stunde()], 'w_ruhe', n ? 'gruen' : '', [n ? `Gegner sind etwas schneller, dafür ${G.REISE.NACHT.GOLD} Gold extra.` : '', z.length ? z.join('. ') + '.' : ''].filter(Boolean).join(' ') || 'Der Wald ist still.')); }
  if (S.heer && !S.endless && !S.nacht && !(S.wellen && S.wave === S.ziel)) l.push(was('heer', G.HEERE[S.heer].name, 'skull', '', kn ? `Am Ende der Karte wartet: ${E[G.HEERE[S.reise.akte[2].heer].boss].name}.` : `In Welle ${S.ziel} kommt: ${E[G.HEERE[S.heer].boss].name}.`));
  if (schwurOf()) l.push(was('schwur', G.GHOSTS[S.schwur].name, 'spirit', '', schwurOf().name + '.'));
  const markt = marketLine(), geist = ghostLine(); if (markt) l.push(was('markt', 'Neue Ware', 'coin', 'gold', markt)); if (geist) l.push(was('geist', 'Geister', 'spirit', '', geist));
  const auf = l.find(x => x.k === omenAuf); // höchstens eine Erklärung ist offen
  ui.omen.replaceChildren(h('h2', {}, S.nacht === 1 ? 'Er kommt selbst' : S.bossWave && S.bossWave(S.wave) || S.wellen && S.wave === S.ziel || kn && kn.art === 'elite' ? 'Ein Anführer naht' : 'Nächste Welle'), h('ul', { class: 'foes' }, S.preview().map(p => h('li', {}, h('button', { type: 'button', class: 'gegner', 'data-tip': `feind:${p.key}:${p.much}`, 'aria-label': `${p.name}, ${p.much}. Mehr erfahren`, onclick: e => showInfo(e.currentTarget) }, p.name)))),
    h('div', { class: 'lage' }, l.map(x => h('button', { type: 'button', class: 'was ' + x.farbe, title: x.text, 'aria-expanded': String(x === auf), 'data-k': x.k, onclick: () => { omenAuf = x === auf ? '' : x.k; renderOmen(); layout(); const b = ui.omen.querySelector(`[data-k="${x.k}"]`); if (b) b.focus(); } }, x.wort))), auf ? h('p', { class: 'erklaert', role: 'status' }, auf.text) : '');
}

// In der Welle, in der es losgeht: neue Ware im Laden
function marketLine() {
  const M = G.CFG.MARKET, t = S.wave === M.lvl2.FROM ? 'Trupps auf Stufe 2' : S.wave === M.fuse.FROM ? 'fertige Fusionen' : S.wave === M.fuse2.FROM ? 'Fusionen auf Stufe 2' : '';
  return t && `Ab jetzt im Laden: ${t}.`;
}

// ---------- Fußleiste ----------
const pips = n => h('span', { class: 'pips', 'aria-hidden': 'true' }, Array.from({ length: n }, () => h('i')));
// Eine Zeile, die eine Trupp-Karte beim Anheben zeigt. Fusionen zeigen den ersten Satz ihrer Beschreibung
const KURZ = { wache: 'Zieht bis zu 2 Haufen auf sich und lässt niemanden durch.', bogen: 'Schießt sehr weit. Trifft auch Fliegendes.', assa: 'Springt in die Hinterreihe, zuerst auf Schützen.', speer: 'Trifft alle Haufen in einer Linie vor sich.', alch: 'Wirft Brandflaschen: Flächenschaden, der nachbrennt.', glocke: 'Heilt die Trupps ringsum und lässt sie schneller angreifen.', imker: 'Hetzt Bienen auf Gegner.', toten: 'Erweckt Gegner, die in seiner Nähe fallen.', falle: 'Legt Fangeisen auf den Weg.', floete: 'Lockt Gegner vom Weg weg.', licht: 'Gegner in seinem Licht nehmen mehr Schaden.',
  'speer+floete': 'Gegner tanzen hintereinander in seine Speere.', 'glocke+licht': 'Sein Ruf lässt alle Trupps nur halben Schaden nehmen.', 'toten+licht': 'Jeder Tod in seiner Nähe heilt eure drei schwächsten Trupps.', 'wache+assa': 'Pariert jeden dritten Treffer und schlägt von hinten zu.' };
const kurzSatz = k => KURZ[k] || G.def(k).desc.split(/(?<=[.!]) /)[0];
// Trupp als Karte im Bronzerahmen: Preis oben links, Schaden unten links, Leben unten rechts. Aussehen: style-k-vorbereitung.css
function truppKarte(k, lvl, cost, ...zeichen) {
  const s = statsAt(k, lvl), z = (n, cls, wort) => n !== null && h('span', { class: 'kz ' + cls + (n > 999 ? ' lang' : n > 99 ? ' drei' : ''), title: wort }, String(n)), name = soft(k), lang = name.split('\u00ad').join('').length;
  return h('span', { class: 'karte' }, h('span', { class: 'kbild' }, face(k, 256)), h('span', { class: 'krahmen' }), zeichen, h('span', { class: 'ktext' }, h('span', { class: 'kname' + (lang > 15 ? ' lang' : lang > 12 ? ' mittel' : '') }, name), h('span', { class: 'ksatz' }, kurzSatz(k))),
    z(cost, 'kpreis', 'Preis in Gold'), z(Math.round(s.dmg), 'kdmg', 'Schaden'), z(Math.round(s.hp), 'khp', 'Leben'));
}
// hand: Karten rücken zusammen, wo eine fehlt. Beim Händler bleibt der Platz leer
function warenKarten(hand) {
  const mine = owned(), n = hand ? S.shop.filter(Boolean).length : S.shop.length; let nr = 0; return h('div', { class: 'shop' + (S.eis ? ' eis' : '') + (S.shop.length > 5 ? ' viele' : ''), role: 'group', 'aria-label': S.eis ? 'Laden, eingefroren' : 'Laden' }, S.shop.map((ware, i) => {
    if (hand && !ware) return null; const platz = `--d:${(hand ? nr++ : i) - (n - 1) / 2}`; if (!ware) return h('div', { class: 'offer gone', style: platz, role: 'img', 'aria-label': 'Angeheuert' });
    const { key: k, lvl, cost } = S.offer(ware), f = !G.CLASSES[k], poor = S.gold < cost, fits = lvl < 3 && mine.some(u => u.key === k && u.lvl === lvl); // passt: ergibt mit einem eurer Trupps die nächste Stufe
    return h('button', { type: 'button', class: 'offer' + (f ? ' fusion' : lvl > 1 ? ' better' : '') + (fits ? ' fits' : ''), style: platz, 'data-hand': hand && 'l' + i + JSON.stringify(ware), 'data-tip': k + ':' + lvl, 'aria-disabled': poor ? 'true' : null, 'aria-label': `${nameOf(k)}, Stufe ${lvl}, anheuern, ${cost} Gold${poor ? ', zu teuer' : ''}${fits ? ', passt zu einem eurer Trupps' : ''}`, onpointerdown: e => { verzogen = false; const u = { key: k, lvl, owner: S.cur, c: -1, r: -1 }; grab(e, { ware: i, was: ware, cost, u, key: k, lvl }); }, onclick: e => { if (e.detail && verzogen) { verzogen = false; return; } buy(i); } },
      truppKarte(k, lvl, cost, FUSION.marke(k), (f || lvl > 1) && pips(lvl)));
  }));
}
const wurfKnopf = () => { const free = S.freeRolls || 0; return btn([h('span', { class: 'txt' }, 'Neu würfeln'), free ? h('span', { class: 'free' }, `${free}× gratis`) : h('span', { class: 'price' }, `${G.CFG.REROLL} Gold`)], reroll, 'roll', { disabled: !free && S.gold < G.CFG.REROLL }); };
const losKnopf = () => DU.an ? DU.knopf() : btn(h('span', {}, net ? me().ready ? waiting('ready') : 'Bereit' : amMarkt() ? 'Weiterziehen' : 'Welle beginnen'), startWave, 'main go horn' + (net && me().ready ? ' ready' : ''), net ? { 'aria-pressed': String(!!me().ready) } : {});
const zeichnung = d => () => { const e = h('span', { class: 'symbol', 'aria-hidden': 'true' }); e.innerHTML = `<svg viewBox="0 0 48 48">${d}</svg>`; return e; };
const FLOCKE = zeichnung([0, 60, 120, 180, 240, 300].map(w => `<path transform="rotate(${w} 24 24)" d="M24 24V4.5M24 16l-6-5.2M24 16l6-5.2M24 10l-3.6-3.4M24 10l3.6-3.4"/>`).join('') + '<path class="voll" d="M24 19.4l4 2.3v4.6l-4 2.3-4-2.3v-4.6z"/>');
const PFEILE = zeichnung('<path class="voll" d="M29 5.5 43 16 29 26.5V20H8.5q2.5-4 0-8H29zM19 21.5 5 32l14 10.5V36h20.5q-2.5-4 0-8H19z"/>');
// Die Reserve als Karten in der Hand, umschaltbar mit dem Knopf neben der Hand oder T
let handSicht = 'laden'; const zeigeHand = w => { if (!inRun()) return; handSicht = w; render(); };
function reserveKarten() {
  const l = S.bench.map((u, i) => u && [u, i]).filter(Boolean), mine = owned(), n = l.length;
  return h('div', { class: 'shop res' + (S.bench.length > 5 && n > 5 ? ' viele' : ''), role: 'group', 'aria-label': 'Reserve als Karten' }, n ? l.map(([u, i], k) => {
    const b = h('button', { type: 'button', class: 'offer' + (mine.some(o => S.canCombine(u, o)) ? ' fits' : '') + (u === sel ? ' gewaehlt' : ''), style: `--d:${k - (n - 1) / 2}`, 'data-hand': 'r' + u.id, 'data-platz': i, 'data-tip': u.key + ':' + u.lvl + (u.ding ? ':' + u.ding : ''), 'aria-label': `Reserve: ${nameOf(u.key)}, Stufe ${u.lvl}`, onclick: e => { if (!e.detail) tapSlot(i); } }, truppKarte(u.key, u.lvl, null, h('span', { class: 'kz kstufe', title: `Stufe ${u.lvl}` }, ['I', 'II', 'III'][u.lvl - 1]), RUEST.marke(u)));
    b.addEventListener('pointerdown', e => grab(e, { u, key: u.key, lvl: u.lvl }, () => tapSlot(i))); return b;
  }) : h('p', { class: 'leer' }, 'Eure Reserve ist leer.'));
}
// Karten gleiten von ihrem alten Platz auf den neuen, neue steigen von unten auf
function handGleiten(alt) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; let neu = 0;
  for (const b of ui.dock.querySelectorAll('.offer[data-hand]')) {
    const a = alt.get(b.dataset.hand), r = b.getBoundingClientRect(), dx = a && a.left - r.left, dy = a && a.top - r.top;
    if (!a) b.animate([{ transform: 'translateY(55%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240, delay: 45 * neu++, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' });
    else if (Math.abs(dx) + Math.abs(dy) > 1) b.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.8,.3,1)' });
  }
}
// Neu zeichnen, ohne zu zucken: Was gleich geblieben ist, bleibt als Element stehen. Sonst verliert die Karte unter der Maus bei jedem Klick ihre Größe und Bilder flackern.
// Gleich heißt: dieselbe Beschreibung beim Bauen (ohne Lage) im selben Spielstand; Behälter mit derselben Klasse werden innen verglichen
const bauplan = new WeakMap(), BEHAELTER = /^(run-dock|reserve|shop|los|runde)\b/;
function planen(e) { bauplan.set(e, [S, e.outerHTML.replace(/ style="[^"]*"/, '')]); for (const c of e.children) if (BEHAELTER.test(e.className)) planen(c); return e; }
function bleibt(eltern, ...neu) {
  neu.forEach(planen); const alt = [...eltern.children], da = new Set();
  const l = neu.map(n => {
    const [spiel, html] = bauplan.get(n), kasten = BEHAELTER.test(n.className), a = alt.find(x => { const p = !da.has(x) && bauplan.get(x); return p && p[0] === spiel && (kasten ? x.tagName === n.tagName && x.className.split(' ')[0] === n.className.split(' ')[0] : p[1] === html); });
    if (!a) return n; da.add(a); if (a.className !== n.className) a.className = n.className; if (a.style.cssText !== n.style.cssText) a.style.cssText = n.style.cssText;
    if (kasten) { for (const w of [...a.attributes]) if (!n.hasAttribute(w.name)) a.removeAttribute(w.name); for (const w of n.attributes) if (a.getAttribute(w.name) !== w.value) a.setAttribute(w.name, w.value); bleibt(a, ...n.children); } return a;
  });
  for (const x of alt) if (!l.includes(x)) x.remove(); l.forEach((x, k) => { if (eltern.children[k] !== x) eltern.insertBefore(x, eltern.children[k] || null); });
}
function renderDock() {
  if (demo) { ui.dock.hidden = true; return; } ui.dock.hidden = false;
  if (inSand()) return renderSandDock();
  const alt = new Map([...ui.dock.querySelectorAll('.offer[data-hand]')].map(b => [b.dataset.hand, b.getBoundingClientRect()])), res = handSicht === 'reserve', voll = S.bench.filter(Boolean).length, shop = res ? reserveKarten() : warenKarten(true);

  ui.slots = S.bench.map((u, i) => {
    const b = h('button', { type: 'button', class: 'slot' + (u ? ' full' : '') + (u && u === sel ? ' sel' : ''), 'data-tip': u && u.key + ':' + u.lvl + (u.ding ? ':' + u.ding : ''), 'data-i': i, 'aria-label': u ? `Reserve: ${nameOf(u.key)}, Stufe ${u.lvl}` : `Reserveplatz ${i + 1}, leer`, 'data-u': u && u.id, onclick: e => { if (!e.detail) tapSlot(i); } }, u && [face(u.key, 256), pips(u.lvl), RUEST.marke(u)]);
    b.addEventListener('pointerdown', e => grab(e, u ? { u, key: u.key, lvl: u.lvl } : { slot: i }, () => tapSlot(i)));
    return b;
  });
  // Runde Knöpfe: Bild im Bronzering, Preis oder Anzahl als Münze am Rand
  const gratis = S.freeRolls || 0, rund = (bild, name, marke, f, cls, p) => btn([h('span', { class: 'bild' }, typeof bild === 'string' ? h('img', { src: bild, alt: '', draggable: 'false' }) : bild(), marke !== '' && h('b', { class: 'marke' }, marke)), h('span', { class: 'wort' }, name)], f, 'rund ' + cls, p);
  ui.los = h('div', { class: 'los' }, losKnopf(), h('div', { class: 'runde' },
    rund('assets/ui/wuerfel.webp', 'Würfeln', gratis ? 'gratis' : String(G.CFG.REROLL), reroll, 'roll', { disabled: !gratis && S.gold < G.CFG.REROLL, title: 'Neue Angebote (R)', 'aria-label': gratis ? `Neu würfeln, ${gratis}× gratis` : `Neu würfeln, ${G.CFG.REROLL} Gold` }),
    rund(FLOCKE, S.eis ? 'Auftauen' : 'Einfrieren', '', frieren, 'eis', { 'aria-pressed': String(!!S.eis), 'aria-label': S.eis ? 'Laden auftauen' : 'Laden einfrieren', disabled: !S.shop.some(Boolean), title: S.eis ? 'Die Angebote bleiben bis zur nächsten Welle liegen. Klick: auftauen (G)' : 'Kostenlos: Die Angebote bleiben bis zur nächsten Welle liegen. Neu würfeln taut sie auf (G)' }),
    rund(PFEILE, res ? 'Laden' : 'Reserve', String(res ? S.shop.filter(Boolean).length : voll), () => zeigeHand(res ? 'laden' : 'reserve'), 'tausch', { disabled: !res && !voll, 'aria-label': res ? 'Laden in der Hand zeigen' : 'Reserve in der Hand zeigen', title: res ? 'Zurück zu den Angeboten (T)' : 'Eure Reserve als Karten in der Hand (T)' })));
  ui.dock.className = 'hand'; bleibt(ui.dock, h('div', { class: 'run-dock' },
    h('div', { class: 'reserve', role: 'group', 'aria-label': 'Reserve' }, h('p', { class: 'cap', title: 'Zieht Trupps von hier aufs Feld' }, `Reserve ${S.bench.filter(Boolean).length}/${S.bench.length}`), ui.slots), shop, ui.los)); ui.slots = [...ui.dock.querySelectorAll('.slot')]; ui.los = ui.dock.querySelector('.los'); handGleiten(alt);
}
function changed() { persist(); render(); }
// Jede Aktion läuft über G.TAT (netz-regeln.js). Online gilt sie für die eigene Seite sofort und der Server bestätigt; für fremde Seiten und während eines Abgleichs erst, wenn sie von dort zurückkommt
function act(name, args, then) {
  if (G.KLANG) { const danach = then; then = r => { G.KLANG.tat(name, args, r); danach(r); }; }
  if (DU.an) return DU.tat(name, args, then);
  if (!net) return then(G.TAT(S, S.cur, name, args));
  if (!G.NETZ.up) return say('Keine Verbindung. Einen Moment …', 'bad');
  const p = S.cur, now = net.live && !net.sync && p === net.you, r = now && G.TAT(S, p, name, args); if (now && r.err) return then(r);
  net.asked.set(++net.k, now || then); G.NETZ.send({ t: 'tat', k: net.k, p, n: name, a: args }); if (now) then(r);
}
// to: Ziel beim Ziehen aus der Hand, ohne to kommt der Trupp in die Reserve
function buy(i, to) {
  if (!inRun() || S.phase !== 'prep') return;
  if (!S.shop[i]) return; const k = S.offer(S.shop[i]).key, other = to && (to.bench !== undefined ? S.bench[to.bench] : S.unitAt(to.c, to.r)), b = other && other.key;
  act('buy', to ? [i, to] : [i], r => {
    if (r.err) { say(r.err, 'bad'); return to && render(); }
    if (r.res) joined(r.res, k, b);
    if (r.copy) say(`Till und Tilda schenken euch eine Kopie: ${nameOf(k)}.`, 'boo');
    hint(to && to.bench === undefined ? hintStep < 2 ? 2 : 3 : 1); changed();
  });
}
function frieren() { if (!inRun() || S.phase !== 'prep') return; act('eis', [!S.eis], r => r.err ? say(r.err, 'bad') : changed()); }
function reroll() { if (!inRun() || S.phase !== 'prep') return; handSicht = 'laden'; act('reroll', [], r => r.err ? say(r.err, 'bad') : changed()); }
function sell(u) { if (S.phase !== 'prep' || !alive(u)) return; if (!mine(u)) return say(`Dieser Trupp gehört Seite ${pName(u.owner)}.`, 'bad'); act('sell', [G.refOf(S, u)], r => { if (r.err) return say(r.err, 'bad'); sel = null; cardOpen = false; say(inSand() ? `${nameOf(u.key)} entfernt.` : `${nameOf(u.key)} verkauft: +${r.gold} Gold.`); changed(); }); }
// Koop: Seiten ganz ohne Trupp auf dem Feld, vor dem Beginn der Welle. Online zählt nur die eigene
const bare = () => !KO || inSand() ? [] : S.players.map((_, i) => i).filter(i => (!net || i === net.you) && !S.units.some(u => u.owner === i));
function warnBare(l) {
  const go = i => { shut(); play(i); }, state = i => { const p = S.players[i], n = p.bench.filter(Boolean).length; return n ? `${n} ${n === 1 ? 'Trupp wartet' : 'Trupps warten'} in der Reserve` : `${p.gold} Gold, kein Trupp angeheuert`; };
  dialog('dBare', [dhead(net ? 'Eure Seite steht leer' : l.length > 1 ? 'Diese Seiten stehen leer' : `Seite ${pName(l[0])} steht leer`, 'dBare'), h('p', {}, 'Dort steht noch kein Trupp auf dem Feld. Greift der Wald an dieser Stelle an, ist das Tor ungeschützt.'),
    h('div', { class: 'bare' }, l.map((i, n) => btn([h('i'), h('b', {}, net ? 'Aufstellen' : pName(i)), h('small', {}, state(i))], () => go(i), n ? '' : 'main', { style: `--own:${pCol(i)}` }))),
    h('div', { class: 'end' }, btn(net ? 'Trotzdem bereit' : 'Trotzdem beginnen', () => { shut(); startWave(true); }))]);
}
function startWave(sure) {
  if (DU.an) return DU.bereit();
  if (S.phase !== 'prep') return; if (amMarkt()) { if (net) { endDrag(); return G.NETZ.send({ t: 'bereit', v: !me().ready }); } return weiterziehen(); }
  if (!S.units.length && !net) return say('Stellt zuerst mindestens einen Trupp aufs Feld.', 'bad');
  const empty = sure === true || net && me().ready ? [] : bare(); if (empty.length) return warnBare(empty);
  if (!S.units.length) return say('Stellt zuerst mindestens einen Trupp aufs Feld.', 'bad');
  if (net) { const v = !me().ready; endDrag(); return G.NETZ.send({ t: 'bereit', v }); }
  persist(); report = null; pal = null; sel = null; cardOpen = false; endDrag();
  if (inSand()) { S.wave = sand.wave; if (sand.own && !Object.values(sand.mix).some(Boolean)) return say('Eure Mischung ist leer.', 'bad'); S.startWave(demo ? DEMO_MIX : sand.own ? Object.fromEntries(Object.entries(sand.mix).filter(e => e[1])) : undefined); }
  else S.startWave();
  marched();
}
function weiterziehen() { endDrag(); HAENDLER.weg(); report = null; sel = null; pal = null; cardOpen = false; S.startWave(); prevPhase = S.phase; changed(); openBless(); } // vom Händler geht es ohne Kampf auf die Karte
function marched() { treff = null; if (inRun()) G.CHRONIK.vor(S); paused = false; prevPhase = 'fight'; if (inRun()) hint(4); render(); }

// ---------- Kontexthinweise der ersten Welle ----------
const HINTS = ['Zieht unten eine Karte direkt aufs Feld. Ein Klick legt sie in die Reserve.', 'Zieht den Trupp aus der Reserve aufs Feld.', 'Das Gelände zählt: Schützen auf Anhöhen schießen weiter.', 'Zwei gleiche Trupps ergeben eine höhere Stufe. Zwei verschiedene auf Stufe 2 verschmelzen.', 'Wer rechts die Burg erreicht, kostet Burgleben. Die Leertaste hält die Zeit an.'];
function hint(step) {
  if (DU.an || mem.hints || !inRun() || step <= hintStep && step !== 0) return;
  hintStep = step; ui.hint.replaceChildren(h('span', {}, HINTS[step]), btn(icon('close'), hideHint, 'x', { 'aria-label': 'Hinweis schließen' })); ui.hint.hidden = false;
}
function hideHint() { ui.hint.hidden = true; }

// ---------- Karte rechts ----------
function select(u) { sel = u; report = null; cardOpen = false; pal = null; render(); }
let kartenbild = null; // Spielstand, Trupp und Inhalt der gezeigten Truppkarte
function renderCard() {
  if (sel && !alive(sel)) sel = null;
  if (amMarkt()) { ui.card.hidden = true; return; } ui.dmg = null; ui.card.hidden = !(sel || report); if (ui.card.hidden) return;
  ui.card.className = report ? 'report' : cardOpen ? '' : 'small';
  const keep = ui.card.scrollTop;
  if (report) { kartenbild = null; ui.card.replaceChildren(...reportCard()); ui.card.scrollTop = keep; return; }
  const war = [ui.dmg0, ui.squad0], neu = h('div', {}, unitCard(sel)), bild = neu.innerHTML + owned().map(o => o.id + ':' + o.lvl); if (kartenbild && kartenbild[0] === S && kartenbild[1] === sel && kartenbild[2] === bild && ui.card.firstChild) { [ui.dmg, ui.squad] = war; return; } // unverändert
  kartenbild = [S, sel, bild]; ui.dmg0 = ui.dmg; ui.squad0 = ui.squad; ui.card.replaceChildren(...neu.childNodes); ui.card.scrollTop = keep;
}
// Gelände: Werte kommen nur aus G.terrain und S.rangeAt. Fehlen sie, entfällt die Anzeige.
const ground = (c, r) => { try { return (c >= 0 && (G.terrainAt ? G.terrainAt(c, r) : G.terrain && G.terrain(c, r))) || null; } catch { return null; } };
const rangeAt = (key, lvl, c, r, u) => { try { return (c >= 0 && S.rangeAt && S.rangeAt(key, lvl, c, r, u)) || 0; } catch { return 0; } };
const boni = g => (g.lines && g.lines.length ? g.lines.join(', ') : 'kein Bonus');
// Truppstärke ist reine Darstellung und folgt dem Lebenswert
const men = u => {
  let n = 0; try { n = (G.squadSize && G.squadSize(u)) || 0; } catch { /* noch nicht da */ }
  if (n < 2) return '';
  return S.phase === 'fight' && u.c >= 0 ? `${u.alive ? Math.min(n, Math.ceil(u.hp / u.maxHp * n)) : 0} von ${n} stehen` : `${n} Mann`;
};
// Drei Hauptwerte groß, für Truppkarte und #info
const werte = (...l) => h('dl', { class: 'werte3' }, l.map(([n, wort]) => h('div', {}, h('dd', {}, n), h('dt', {}, wort))));
function unitCard(u) {
  const prep = S.phase === 'prep', fight = S.phase === 'fight', base = !!G.CLASSES[u.key], mates = owned();
  const join = (o, big, small, tun) => h('button', { type: 'button', class: 'fus ready', 'data-tip': S.canCombine(o, u).key + ':' + S.canCombine(o, u).lvl, onclick: () => { const r0 = S.canCombine(o, u); if (!r0 || !prep) return; /* Steht einer auf dem Feld, bleibt der neue Trupp dort und fällt nicht in die Reserve */ const [x, y] = u.c < 0 && o.c >= 0 ? [u, o] : [o, u], a = x.key, b = y.key; act('combine', [G.refOf(S, x), G.refOf(S, y)], r => { if (r.err) return say(r.err, 'bad'); joined(r.res, a, b); changed(); }); } }, face(S.canCombine(o, u).key, 96), h('span', {}, big, h('small', {}, small)), h('b', { class: 'tun' }, tun));
  // Beide Trupps sind so weit, nur der Lehrbrief fehlt: hier lernen und gleich verschmelzen
  const zu = (o, key) => {
    const ks = S.fehlt(o, u), B = G.CHRONIK.baum, neu = ks.filter(k => !B.stand.lehr.includes(k)).length, verdient = S.reise ? S.reise.ruhm : 0, rest = B.reicht(ks, verdient), wer = ks.map(nameOf).join(' und '), habt = Math.max(0, B.stand.ruhm + verdient);
    const text = !neu ? `Lehrbrief für ${wer} ist da: freischalten und verschmelzen` : rest >= 0 ? `Lehrbrief für ${wer} lernen und verschmelzen: ${neu * G.REISE.LEHR} von euren ${habt} Ruhm` : `Gesperrt. Lehrbrief für ${wer} kostet ${neu * G.REISE.LEHR} Ruhm, ihr habt ${habt}. Jeder Kampf bringt Ruhm.`;
    return h('button', { type: 'button', class: 'fus ready' + (rest < 0 ? ' zu' : ''), 'aria-disabled': rest < 0 ? 'true' : null, 'data-tip': key + ':1', onclick: () => {
      if (rest < 0) return say(`Euch fehlen noch ${-rest} Ruhm für den Lehrbrief.`, 'bad'); const a = o.key, b = u.key;
      act('brief', [ks], r => { if (r.err) return say(r.err, 'bad'); B.lehreJetzt(ks); act('combine', [G.refOf(S, o), G.refOf(S, u)], r2 => { if (r2.err) { changed(); return say(r2.err, 'bad'); } joined(r2.res, a, b); changed(); }); });
    } }, face(key, 96), h('span', {}, nameOf(key), h('small', {}, text)));
  };
  const same = prep && mates.find(o => (S.canCombine(o, u) || {}).type === 'level');
  const all = base ? G.CLASS_KEYS.filter(k => k !== u.key && (!absent().includes(k) || mates.some(m => m.key === k))).map(k => {
    const key = G.fuseKey(u.key, k), o = prep && mates.find(m => m.key === k && S.canCombine(m, u));
    if (o) return [0, join(o, nameOf(key), `mit ${nameOf(k)}`, 'Fusionieren')];
    const w = prep && mates.find(m => m.key === k && S.fehlt(m, u)); if (w) return [0, zu(w, key)];
    return [1, h('button', { type: 'button', class: 'fus', 'data-tip': key, onclick: () => openBook(key) }, face(key, 96), h('span', {}, nameOf(key), h('small', {}, `mit ${nameOf(k)}${S.kennt(key, u.owner) ? '' : ', noch gesperrt'}`)))];
  }) : [], now = all.filter(x => !x[0]).map(x => x[1]), list = all.filter(x => x[0]).map(x => x[1]);
  ui.dmg = h('b', {}, num(u.done || 0));
  ui.squad = h('p', { class: 'dim' }, men(u));
  const g = ground(u.c, u.r), st = { ...S.stats(u) }; st.range = rangeAt(u.key, u.lvl, u.c, u.r, u) || st.range;
  return [
    h('div', { class: 'head' }, face(u.key, 160), h('div', {}, h('h2', {}, soft(u.key)), h('p', { class: 'dim' }, `Stufe ${u.lvl}, ${u.c >= 0 ? 'auf dem Feld' : 'in der Reserve'}`)), btn(icon('close'), () => select(null), 'x', { 'aria-label': 'Karte schließen' })),
    werte([num(st.hp), 'Leben'], [num(st.dmg), 'Schaden'], [num(st.armor), 'Rüstung']),
    fight ? h('p', { class: 'imkampf' }, DU.an ? 'Schaden in diesem Kampf: ' : 'Schaden in dieser Welle: ', ui.dmg) : h('p', { class: 'satz' }, kurzSatz(u.key)), fight && ui.squad,
    !inSand() && RUEST.karte(u),
    (same || now.length > 0) && h('div', { class: 'ready-list' }, same && join(same, `Stufe ${u.lvl + 1}`, `mit ${nameOf(u.key)}`, 'Aufwerten'), now),
    h('div', { class: 'acts' }, prep && DU.an && mine(u) && DU.reserveKnopf(u), prep && inRun() && u.c >= 0 && mine(u) && S.bench.includes(null) && btn('In die Reserve', () => moveTo(u, { bench: S.bench.indexOf(null) }), 'still'), prep && mine(u) && btn(inSand() ? 'Entfernen' : ['Verkaufen', h('span', { class: 'price' }, `${S.value(u)} Gold`)], () => sell(u), 'still'),
      btn(cardOpen ? 'Weniger' : 'Mehr', () => { cardOpen = !cardOpen; render(); const k = document.querySelector('.acts .mehr'); if (k) k.focus({ preventScroll: true }); }, 'still mehr', { 'aria-expanded': String(cardOpen) })),
    cardOpen && h('div', { class: 'more' }, G.def(u.key).desc !== kurzSatz(u.key) && h('p', {}, G.def(u.key).desc), !base && h('p', { class: 'dim' }, 'Aus ' + G.parts(u.key).map(nameOf).join(' und ')), attackText(u.key, st),
      h('dl', { class: 'reihe' }, [['Angriff alle', dec(st.int) + ' s'], ['Reichweite', dec(st.range)], ['Hält auf', st.block === 1 ? '1 Haufen' : num(st.block) + ' Haufen'], !fight && men(u) && ['Stärke', men(u)], !fight && ['Schaden letzte Welle', num(u.done || 0)], g && [g.name, boni(g)]].filter(Boolean).map(([a, b]) => h('div', {}, h('dt', {}, a), h('dd', {}, b)))),
      G.KOOP && !DU.an && u.c >= 0 && h('p', { class: 'dim' }, KO && h('b', { style: `color:${pCol(u.owner)}` }, `Seite ${pName(u.owner)}. `), commandText(S.commandAt(u.owner, u.c, u.r))),
      list.length > 0 && h('div', { class: 'fliste' }, h('h3', {}, 'Fusionen'), u.lvl < G.CFG.FUSION_LVL && h('p', { class: 'dim' }, 'Beide Partner brauchen Stufe 2.'), list)),
  ].filter(Boolean);
}
// Leistungen in der Auswertung: Feld in S.lastReport und Wort dazu. Jeder Trupp zeigt seine stärkste
const ARTEN = [['done', 'Schaden'], ['fing', 'abgefangen'], ['half', 'geholfen']];
function reportCard() {
  const rows = report.rows.map(r => { const w = ARTEN.map(([k, wort]) => [r[k] || 0, wort, k]), top = w.reduce((a, b) => b[0] > a[0] ? b : a); return { r, w, top }; }).sort((a, b) => b.top[0] - a.top[0]), max = Math.max(1, ...rows.map(x => x.top[0]));
  const close = () => { report = null; render(); };
  return [h('div', { class: 'dhead' }, h('h2', {}, report.title), btn(icon('close'), close, 'x', { 'aria-label': 'Bericht schließen' })),
    report.gold > 0 && h('p', { class: 'earned' }, `Verdient: ${report.gold} Gold`), report.fund && h('p', { class: 'earned' }, `Beute des Blutmonds: ${report.fund.name}. ${report.fund.desc}`), report.leak > 0 && h('p', { class: 'fell' }, `Burg: −${report.leak} Leben`),
    h('ul', { class: 'bars' }, rows.map(({ r, w, top }) => { const alle = w.map(x => `${x[1]} ${num(x[0])}`).join(', '); return h('li', { class: 'l-' + top[2] + (r.fell ? ' tot' : ''), title: alle, onclick: e => e.currentTarget.classList.toggle('auf') }, face(r.key, 96), h('span', {}, nameOf(r.key), h('small', {}, `Stufe ${r.lvl}`, r.fell && [', ', h('span', { class: 'fell' }, 'gefallen')])), h('b', {}, num(top[0]), h('small', {}, top[1])), h('span', { class: 'bar' }, h('i', { style: `width:${top[0] / max * 100}%` })), h('small', { class: 'alle' }, alle)); })),
    btn('Weiter', close, 'weiter')].filter(Boolean);
}

// ---------- Tooltip: Angriff, Fähigkeit, Werte ----------
const attackText = (key, s) => { const t = G.TIPS && G.TIPS[key]; return t && h('p', { class: 'how' }, h('b', {}, t.art + ': '), t.how(s)); };
const statsAt = (key, lvl) => { try { return S.stats({ key, lvl }); } catch { return G.def(key); } };
function infoCard(key, lvl, ding) {
  const t = (G.TIPS || {})[key], s = ding ? S.stats({ key, lvl, ding, owner: S.cur, c: -1, r: -1 }) : statsAt(key, lvl), fus = !!G.FUSIONS[key];
  const have = !fus && inRun() ? [...new Set(owned().map(u => u.key))].filter(k => G.CLASSES[k] && k !== key && S.kennt(G.fuseKey(key, k))).map(k => `${nameOf(G.fuseKey(key, k))} (mit ${nameOf(k)})`) : [];
  return [h('div', { class: 'head' }, face(key, 128), h('div', {}, h('h3', {}, nameOf(key)), h('p', { class: 'dim' }, ['Stufe ' + lvl, t && t.art].filter(Boolean).join(', ')))),
    werte([num(s.hp), 'Leben'], [num(s.dmg), 'Schaden'], [num(s.armor), 'Rüstung'], [dec(s.range), 'Reichweite']),
    h('p', {}, G.def(key).desc), t && h('p', { class: 'good' }, 'Stark: ' + t.good), t && h('p', { class: 'bad' }, 'Schwach: ' + t.bad),
    have.length > 0 && h('p', { class: 'dim' }, 'Fusion: ' + have.slice(0, 2).join(', ') + (have.length > 2 ? ` und ${have.length - 2} weitere` : ''))].filter(Boolean);
}
// Was einen Gegner ausmacht und was gegen ihn hilft. Drittes Feld: Der Rat nennt diese Klasse und erscheint nur, wenn es sie in diesem Run gibt
const GROSS = ['Speerträger treffen Große fast doppelt.', 'speer'], HART = ['Wenige harte Schläge wirken besser als viele kleine.'];
const FEIND = {
  pluen: ['Zu Fuß und ohne Rüstung.'], wolf: ['Schnell und zahlreich, aber leicht verwundet.', 'Haltet die Wege dicht.'], schuetz: ['Schießt aus der Ferne.', 'Assassinen springen zuerst auf Schützen.', 'assa'], schild: ['Schwer gerüstet, viele kleine Treffer prallen ab.', ...HART], wieder: ['Steht nach dem Tod noch einmal auf.', 'Ihr braucht Ausdauer.'],
  kraehe: ['Fliegen über eure Trupps hinweg. Nahkämpfer erreichen sie nicht.', 'Bogenschützen treffen auch Fliegendes.', 'bogen'], koloss: ['Groß und langsam.', ...GROSS], koenig: ['Bei halbem Leben weckt er die Gefallenen.', ...GROSS], leitwolf: ['Bei halbem Leben ruft sie ihr Rudel.', ...GROSS], hauptmann: ['Schwer gerüstet. Bei halbem Leben befiehlt er den Schildwall.', ...HART],
  frostg: ['Von seinen Hieben greifen Trupps langsamer an.'], luchs: ['Setzt einmal über die Front hinweg.', 'Schützt eure Schützen.'], witwe: ['Bei halbem Leben friert sie nahe Trupps ein.', 'Der Schildwall bewahrt sie davor.'], leiche: ['Hinterlässt beim Tod eine giftige Lache.', 'Haltet Abstand.'], unke: ['Trinkt sich mit jedem Treffer gesund.', 'Tötet sie schnell.'], hydra: ['Bei halbem Leben weckt sie ihre Brut.', ...GROSS],
  steinw: ['Schwer gerüstet. Fällt er, bleiben zwei Brocken.', ...HART], brocken: ['Bruchstück eines Steinwächters.'], priester: ['Heilt Gegner in seiner Nähe und treibt sie an.', 'Die Priester müssen zuerst fallen.'], mauerlos: ['Bei halbem Leben beschießt er die Burg.', ...GROSS] };
// Werte eines Gegners, wie er in dieser Welle wirklich kommt, mit Flüchen, Weg und Finsternis: Eine Kopie des Spiels ruft ihn einmal. Geht das nicht, bleiben die Grundwerte
let probe = { von: '', g: null };
function feindWerte(key) {
  if (S.phase !== 'prep') return null; const von = S.save();
  try { if (probe.von !== von) { const g = G.createGame({ ancestor: mem.ancestor }); probe = { von, g: g.load(von) && g.startWave() ? g : null }; } if (!probe.g) return null; const e = probe.g.spawn(key); return e && e.maxHp > 0 ? e : null; } catch { return null; }
}
function feindCard(key, much) {
  const d = G.ENEMIES[key], e = feindWerte(key), [satz, hilfe, wer] = FEIND[key] || [d.zeichen ? d.zeichen + '.' : ''], anf = e && e.anf, siege = Math.max(1, d.siege - (inRun() && S.regeln && S.regeln.hat && S.regeln.hat('b7') ? 3 : 0)), viele = !d.big;
  const fern = d.boss && !(S.bosse && !S.endless) && /halbem Leben/.test(satz) ? 'Groß und schwer zu fällen.' : satz, rat = hilfe && (!wer || !absent().includes(wer) || owned().some(u => G.parts(u.key).includes(wer))) && hilfe;
  return [h('div', { class: 'head' }, face(key, 128), h('div', {}, h('h3', {}, anf ? e.name : d.name), h('p', { class: 'dim' }, anf ? 'Anführer, ' + d.name : much || ''))),
    werte([num(e ? e.maxHp : d.hp), 'Leben'], [num(e ? e.dmg : d.dmg), 'Schaden'], [num(e ? e.armor : d.armor || 0), 'Rüstung']),
    ...(anf ? e.zeichen.map(z => G.ZEICHEN[z].desc) : [fern]).map(t => t && h('p', {}, t)), siege >= 999 ? h('p', {}, 'Erreicht er das Tor, ', h('b', { class: 'rot' }, 'fällt die Burg'), '.') : h('p', {}, viele ? 'Jeder Haufen, der durchkommt, kostet die Burg ' : 'Am Tor kostet das die Burg ', h('b', { class: 'rot' }, `${siege} Leben`), '.'),
    rat && h('p', { class: 'good' }, rat), h('p', { class: 'fuss' }, e ? viele ? 'Werte je Haufen in dieser Welle' : 'Werte in dieser Welle' : 'Grundwerte, sie wachsen mit jeder Welle')].filter(Boolean);
}
function lohnKarte() {
  if (S.phase !== 'prep') return [h('h3', {}, 'Gold'), h('p', {}, 'Den Sold gibt es nach der Welle.')];
  if (!S.zahltag()) return [h('h3', {}, 'Gold'), h('p', {}, 'Das ist die letzte Welle. Danach gibt es keinen Sold mehr.')];
  const l = S.einkommen(), sum = l.reduce((a, x) => a + x[1], 0); return [h('h3', {}, 'Nach dieser Welle'), h('dl', { class: 'lohn' }, l.map(([a, n]) => h('div', {}, h('dt', {}, a), h('dd', {}, '+' + n))), h('div', { class: 'sum' }, h('dt', {}, 'Sicher'), h('dd', {}, '+' + sum))), S.schwur === 'knut' && h('p', { class: 'dim' }, 'Dazu kommt Gold für jeden erschlagenen Gegner.')].filter(Boolean);
}
let infoEl = null, infoT = 0, infoTouch = false;
function hideInfo() { clearTimeout(infoT); infoEl = null; const p = $('#info'); if (p.matches(':popover-open')) p.hidePopover(); }
function showInfo(el) {
  const [key, lvl, mehr] = el.dataset.tip.split(':'), feind = key === 'feind' && G.ENEMIES[lvl], p = $('#info'); if (!el.isConnected || !S || key !== 'lohn' && !feind && !G.def(key) || !p.showPopover || (drag && drag.on)) return;
  p.className = key === 'lohn' ? 'schmal' : ''; p.replaceChildren(...(key === 'lohn' ? lohnKarte() : feind ? feindCard(lvl, mehr) : infoCard(key, +lvl || 1, mehr))); if (p.matches(':popover-open')) p.hidePopover(); p.showPopover(); infoEl = el;
  const r = (el.querySelector('.karte') || el).getBoundingClientRect(), w = p.offsetWidth, hh = p.offsetHeight, gap = 10, M = 8, neben = feind && innerWidth > 759 && el.closest('#omen'); // Gegner: rechts neben die Liste, damit sie lesbar bleibt
  let x = r.left + r.width / 2 - w / 2, y = r.top - hh - gap;
  if (neben) { x = Math.max(...[...neben.querySelectorAll('.gegner, .was')].map(b => b.getBoundingClientRect().right)) + gap; y = Math.max(M, Math.min(r.top - 14, innerHeight - hh - M)); } else if (y < M) { y = Math.max(M, Math.min(r.top, innerHeight - hh - M)); x = r.right + gap + w <= innerWidth - M ? r.right + gap : r.left - gap - w; if (x < M) { x = r.left + r.width / 2 - w / 2; y = r.bottom + gap + hh <= innerHeight - M ? r.bottom + gap : M; } }
  p.style.left = Math.max(M, Math.min(x, innerWidth - w - M)) + 'px'; p.style.top = y + 'px';
}
function bindInfo() {
  if (!HTMLElement.prototype.showPopover) return;
  const at = e => e.target.closest && e.target.closest('[data-tip]');
  const plan = (el, ms) => { clearTimeout(infoT); infoT = setTimeout(() => showInfo(el), ms); };
  document.addEventListener('pointerover', e => { if (e.pointerType === 'touch') return; const el = at(e); if (el === infoEl && el) return; const open = !!infoEl; hideInfo(); if (el) plan(el, el.closest('.hand .shop') ? 1100 : open ? 60 : 280); }); // Karten der Hand heben sich schon beim Schweben an, die Tafel kommt erst, wer verweilt
  document.addEventListener('focusin', e => { const el = at(e); if (el && el.matches(':focus-visible')) plan(el, 200); });
  document.addEventListener('focusout', hideInfo);
  document.addEventListener('pointerdown', e => { hideInfo(); infoTouch = false; const el = at(e); if (el && e.pointerType === 'touch') { clearTimeout(infoT); infoT = setTimeout(() => { if (drag && drag.on) return; drag = null; showInfo(el); infoTouch = true; }, 450); } }, true);
  document.addEventListener('pointermove', e => { if (e.pointerType === 'touch' && !infoTouch && Math.hypot(e.movementX, e.movementY) > 4) clearTimeout(infoT); if (drag && drag.on) hideInfo(); });
  for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, e => { if (e.pointerType === 'touch') { clearTimeout(infoT); if (infoTouch) setTimeout(hideInfo, 2500); } }, true);
  document.addEventListener('click', e => { if (infoTouch) { infoTouch = false; e.preventDefault(); e.stopPropagation(); } }, true); // langes Drücken kauft nichts
  document.addEventListener('contextmenu', e => { if (at(e)) e.preventDefault(); });
  document.addEventListener('scroll', hideInfo, true); document.addEventListener('keydown', e => { if (e.key === 'Escape') hideInfo(); });
}

// ---------- Ziehen und Antippen ----------
let verzogen = false; // Karte wurde gezogen: Das Loslassen ist dann kein Klick zum Kaufen
const overField = (x, y) => document.elementFromPoint(x, y) === V.canvasEl;
function grab(e, item, tap) {
  if (e.button || drag || !S) return;
  drag = { ...item, tap, x0: e.clientX, y0: e.clientY, pid: e.pointerId, on: false, el: e.currentTarget, lift: e.pointerType === 'touch' ? 36 : 0 };
}
function dragMove(e) {
  if (!drag || e.pointerId !== drag.pid) return;
  const x = e.clientX, y = e.clientY;
  if (!drag.on) {
    if (Math.hypot(x - drag.x0, y - drag.y0) < 7) return;
    if (!drag.key) { drag = null; return; }
    if (S.phase !== 'prep') { drag = null; if (S.phase === 'fight') say('Während der Welle kann nicht umgestellt werden.', 'bad'); return; }
    if (drag.ware !== undefined) { verzogen = true; if (S.gold < drag.cost) { drag = null; return say('Nicht genug Gold.', 'bad'); } }
    drag.on = true; drag.pulse = 0; sel = null; report = null; pal = null; ui.card.hidden = true; V.setSelected(null); V.showGrid(true);
    $('#ghost').replaceChildren(face(drag.key, 128)); $('#ghost').hidden = false; if (drag.el && drag.el.classList) drag.el.classList.add('gezogen');
    for (const b of ui.dock.querySelectorAll('.shop.res .offer')) b.classList.toggle('fits', !!S.canCombine(drag.u, S.bench[+b.dataset.platz]));
    (ui.slots || []).forEach((s, i) => s.classList.toggle('partner', !!(drag.u && inRun() && S.canCombine(drag.u, S.bench[i]))));
  }
  drag.x = x; drag.y = y; aim();
}
// Stellfläche: Trupps decken FOOT × FOOT Felder, (c, r) ist deren linkes oberes Feld, der Zeiger zeigt auf die Mitte
const foot = () => G.CFG.FOOT || 1;
const canStand = (c, r) => S.darf && inRun() ? S.darf(c, r) : G.canPlace ? G.canPlace(c, r) : G.canBuild(c, r);
function anchor(cell, unit) { // → {c, r, ok}, bei Bedarf auf den nächsten gültigen Platz eingerastet
  const n = foot(), at = (v, i) => n < 2 ? i : Math.round((v === undefined ? i + .5 : v) - n / 2), c = at(cell.x, cell.c), r = at(cell.z, cell.r);
  let p = null; if (S.snap) { p = S.snap(unit, c, r); return p ? { c: p.c, r: p.r, ok: true } : { c, r, ok: false }; }
  return { c, r, ok: canStand(c, r) };
}
function aim() {
  const { x, y, u } = drag; let cell = null, slot = -1, other = null, valid = false, tip = null, cls = '';
  if (inRun()) { slot = ui.slots.findIndex(s => inBox(s, x, y)); if (slot < 0) { const b = [...ui.dock.querySelectorAll('.shop.res .offer')].find(b => b !== drag.el && inBox(b, x, y)); if (b) slot = +b.dataset.platz; } }
  if (slot < 0 && overField(x, y)) cell = V.pickCell(x, y - drag.lift); // bei Touch liegt das Ziel über dem Finger
  const ware = drag.ware !== undefined;
  if (slot >= 0) { other = S.bench[slot]; valid = true; if (ware && other && !S.canCombine(u, other)) { other = null; valid = S.bench.includes(null); tip = [valid ? 'Kommt in die Reserve.' : 'Die Reserve ist voll.']; cls = valid ? '' : 'no'; } }
  else if (cell) {
    other = S.unitAt(cell.c, cell.r); if (other === u) other = null;
    if (other) { cell = { c: other.c, r: other.r }; valid = true; } else { const a = anchor(cell, u || { key: drag.key, lvl: drag.lvl, c: -1, r: -1 }); cell = { c: a.c, r: a.r }; valid = a.ok; }
    if (!valid) { tip = [canStand(cell.c, cell.r) ? 'Hier ist kein Platz für einen ganzen Trupp.' : 'Hier kann niemand stehen.']; cls = 'no'; }
    else if (!other && !(u && u.c >= 0) && S.fielded() >= S.cap()) { valid = false; tip = [`Höchstens ${S.cap()} Trupps auf dem Feld.`]; cls = 'no'; }
    else if (other && (!u || ware && !S.canCombine(u, other))) { valid = false; tip = ['Dieses Feld ist besetzt.']; cls = 'no'; }
  }
  else if (ware) tip = ['Loslassen legt die Karte zurück.'];
  if (other === u) other = null;
  const res = u && other ? S.canCombine(u, other) : null;
  if (res && res.type === 'fuse') { tip = [`${nameOf(u.key)} + ${nameOf(other.key)} = ${nameOf(res.key)}`, G.def(res.key).desc]; cls = 'join'; }
  else if (res) { tip = [`${nameOf(res.key)} wird Stufe ${res.lvl}`, `Leben und Schaden × ${dec(G.CFG.LVL_MULT)}`]; cls = 'join'; }
  else if (u && other && !ware) {
    const both = G.CLASSES[u.key] && G.CLASSES[other.key], ks = S.fehlt(u, other);
    if (ks) tip = ['Plätze tauschen', `${nameOf(G.fuseKey(u.key, other.key))} ist noch gesperrt: Lehrbrief für ${ks.map(nameOf).join(' und ')} fehlt. Tippt einen der beiden Trupps an.`]; else
    tip = ['Plätze tauschen', both && u.key !== other.key ? `Auf Stufe 2 ergäben beide: ${nameOf(G.fuseKey(u.key, other.key))}` : ''];
  }
  const g = valid && cell && ground(cell.c, cell.r); let land = '';
  if (g) {
    const rg = rangeAt(res ? res.key : drag.key, res ? res.lvl : drag.lvl, cell.c, cell.r), info = boni(g) + (rg ? `. Reichweite ${dec(rg)}` : '');
    if (tip) land = `${g.name}: ${info}`; else tip = [g.name, info[0].toUpperCase() + info.slice(1)];
  }
  if (G.KOOP && !DU.an && valid && cell && inRun()) land = [land, commandText(S.commandAt(S.cur, cell.c, cell.r))].filter(Boolean).join('. ');
  Object.assign(drag, { cell, slot, valid });
  V.setDrag({ key: drag.key, lvl: drag.lvl, cell, valid, combine: res });
  (ui.slots || []).forEach((s, i) => s.classList.toggle('over', i === slot));
  const fig = $('#ghost'); fig.style.transform = `translate(${x}px,${y}px)`; fig.classList.toggle('infield', !!cell);
  const t = $('#tip'); t.hidden = !tip; t.className = cls;
  if (tip) { t.replaceChildren(...[h('b', {}, tip[0]), tip[1], land && h('span', { class: 'land' }, land)].filter(Boolean)); const w = t.offsetWidth, hh = t.offsetHeight; const up = y - hh - 76 >= 8, side = !up && innerWidth >= 760; // oben kein Platz: neben die Figur statt aufs Feld darunter
    const tx = side ? (x + w + 70 < innerWidth ? x + 62 : x - w - 62) : x - w / 2, ty = up ? y - hh - 76 : side ? y - hh / 2 - 20 : y + 40;
    t.style.transform = `translate(${Math.max(8, Math.min(innerWidth - w - 8, tx))}px,${Math.max(8, Math.min(innerHeight - hh - 8, ty))}px)`;
  }
}
function dragPulse(dt) { // Partner auf dem Feld: pulsierende Ringe über die Ereignisliste der Darstellung
  if (!drag || !drag.on || !drag.u || (drag.pulse -= dt) > 0) return; drag.pulse = .7;
  for (const o of S.units) if (S.canCombine(drag.u, o)) S.fx.push({ t: 'ring', x: o.x, z: o.z, r: .9, color: ACCENT });
}
function endDrag() {
  drag = null; $('#ghost').hidden = true; $('#tip').hidden = true; V.setDrag(null);
  (ui.slots || []).forEach(s => s.classList.remove('partner', 'over'));
}
function dragUp(e) {
  if (!drag || e.pointerId !== drag.pid) return;
  const d = drag; endDrag();
  if (!d.on) { d.tap && d.tap(e); return; }
  if (d.ware !== undefined) { // ohne gültiges Ziel geht die Karte zurück in die Hand und kostet nichts
    if (S.shop[d.ware] !== d.was) { say('Dieses Angebot ist nicht mehr da.', 'bad'); return render(); }
    if (d.valid && d.slot >= 0) return buy(d.ware, { bench: d.slot }); if (d.valid && d.cell) return buy(d.ware, { c: d.cell.c, r: d.cell.r }); return render();
  }
  if (!d.u) { if (d.cell && d.valid) placeNew(d.key, d.lvl, d.cell); render(); return; }
  if (d.slot >= 0) moveTo(d.u, { bench: d.slot });
  else if (d.cell) moveTo(d.u, d.cell);
  else if (d.u.c >= 0 && inBox(ui.dock, e.clientX, e.clientY)) {
    if (inSand()) return sell(d.u);
    const i = S.bench.indexOf(null); i < 0 ? (say('Die Reserve ist voll.', 'bad'), render()) : moveTo(d.u, { bench: i });
  } else render();
}
function moveTo(u, to) {
  const other = to.bench !== undefined ? S.bench[to.bench] : S.unitAt(to.c, to.r), a = u.key, b = other && other.key;
  act('move', [G.refOf(S, u), to.bench !== undefined ? { bench: to.bench } : { c: to.c, r: to.r }], r => {
    if (r.err) { say(r.err.replace('Einheiten', 'Trupps'), 'bad'); return render(); }
    sel = null; if (r.hinweis) say(r.hinweis, 'bad'); if (r.res) joined(r.res, a, b); else if (to.bench === undefined) hint(hintStep < 2 ? 2 : 3);
    changed();
  });
}
function placeNew(key, lvl, cell) { if (S.phase !== 'prep') return; if (!S.place(key, lvl, cell.c, cell.r)) say('Hier kann niemand stehen.', 'bad'); }
function tapSlot(i) {
  const u = S.bench[i];
  if (u) return select(sel === u ? null : u);
  if (sel && S.units.includes(sel) && S.phase === 'prep') moveTo(sel, { bench: i });
}
function tapField(e) {
  const u = V.pickUnit(e.clientX, e.clientY), cell = V.pickCell(e.clientX, e.clientY);
  if (pal && S.phase === 'prep') { if (cell && !S.unitAt(cell.c, cell.r)) { placeNew(pal, sand.lvl, anchor(cell, { key: pal, lvl: sand.lvl, c: -1, r: -1 })); return render(); } }
  const at = u || (cell && S.unitAt(cell.c, cell.r));
  if (at && S.units.includes(at)) return select(sel === at ? null : at);
  if (DU.an && DU.tippe(cell)) return;
  if (sel && cell && S.phase === 'prep') return moveTo(sel, anchor(cell, sel));
  if (sel) select(null);
}
const touches = new Map(); let orbit = null, pinch = 0;
function bindInput(canvas) {
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); }); // kein Rollmodus des Browsers
  canvas.addEventListener('pointerdown', e => {
    if (screen === 'title') return;
    if (e.pointerType === 'touch') { touches.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (touches.size === 2) { KB.halt(); if (drag) { endDrag(); render(); } pinch = 0; return; } }
    if (e.button === 2 || e.button === 1) { orbit = { x: e.clientX, y: e.clientY, id: e.pointerId, dreht: e.button === 1 }; try { canvas.setPointerCapture(e.pointerId); } catch { /* egal */ } return; }
    if (KB.an) return KB.down(e); if (DU.maus.down(e)) return;
    const cell = V.pickCell(e.clientX, e.clientY), hitU = V.pickUnit(e.clientX, e.clientY), u = (hitU && S.units.includes(hitU) && hitU) || (cell && S.unitAt(cell.c, cell.r));
    grab(e, u && mine(u) ? { u, key: u.key, lvl: u.lvl } : {}, tapField);
  });
  // Rechtsklick beim Ziehen bricht ab, wie Escape
  let brach = false; addEventListener('mousedown', e => { brach = false; if (e.button === 2 && drag && drag.on) { brach = true; e.preventDefault(); e.stopPropagation(); endDrag(); render(); } }, true); addEventListener('contextmenu', e => { if (brach) { brach = false; e.preventDefault(); } }, true);
  addEventListener('pointermove', e => {
    if (touches.has(e.pointerId)) {
      const p = touches.get(e.pointerId), dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (touches.size === 2) { V.orbit(dx / 2, dy / 2); const [a, b] = [...touches.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch && d) V.zoom(pinch / d); pinch = d; return; }
    }
    if (orbit && orbit.id === e.pointerId) { V[orbit.dreht ? 'schwenk' : 'schieb'](e.clientX - orbit.x, e.clientY - orbit.y); orbit.x = e.clientX; orbit.y = e.clientY; return; }
    KB.move(e); DU.maus.move(e); dragMove(e);
  });
  const up = e => { touches.delete(e.pointerId); if (orbit && orbit.id === e.pointerId) orbit = null; };
  addEventListener('pointerup', e => { up(e); KB.up(e); DU.maus.up(e); dragUp(e); if (!modal() && document.activeElement && document.activeElement.tagName === 'BUTTON') setTimeout(() => !modal() && document.activeElement.blur && document.activeElement.tagName === 'BUTTON' && document.activeElement.blur()); });
  addEventListener('pointercancel', e => { up(e); KB.halt(); if (drag && drag.pid === e.pointerId) { endDrag(); if (screen !== 'title') render(); } });
  canvas.addEventListener('wheel', e => { e.preventDefault(); V.zoom(Math.exp(e.deltaY * .001)); }, { passive: false });
  addEventListener('keydown', key);
}
// Bildrate: F blendet sie ein und aus, V schaltet zwischen gespeicherter Landschaft und altem Weg um
let meter = null;
function messung(an) {
  if (!an) { if (meter) { clearInterval(meter.t); meter.el.remove(); } meter = null; return; }
  if (meter) return; const el = h('div', { class: 'messung', 'aria-hidden': 'true' }); document.body.append(el); let n = 0, worst = 0, last = performance.now(), from = last; const m = meter = { el, t: 0 };
  const tick = t => { if (meter !== m) return; n++; worst = Math.max(worst, t - last); last = t; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  m.t = setInterval(() => { const t = performance.now(), s = V.stats, fps = n / (t - from) * 1000; el.textContent = `${Math.round(fps)} Bilder/s · langsamstes ${Math.round(worst)} ms\n${V.fest ? 'NEU' : 'ALT'} · Stufe ${s.stufe} · ${s.px.join('×')} · Karte ${s.gpuMs == null ? '?' : s.gpuMs + ' ms'} · Rechner ${s.cpuMs} ms\n${(s.tris / 1e6).toFixed(1)} Mio. Dreiecke · ${s.gpu.replace(/ANGLE \(|Direct3D.*|\)$/g, '').slice(0, 60)}\nF: Anzeige aus · V: alt/neu`; n = 0; worst = 0; from = t; }, 1000);
}
function key(e) {
  if (/^[fv]$/i.test(e.key) && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|TEXTAREA/.test(e.target.tagName)) { if (/f/i.test(e.key)) messung(!meter); else { V.fest = !V.fest; messung(true); } return; }
  if (screen === 'title' || modal() || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  const onBtn = e.target.tagName === 'BUTTON';
  if (e.code === 'Space') { if (onBtn) return; e.preventDefault(); if (e.repeat) return; S.phase === 'prep' ? (demo ? runDemo(demo.key) : startWave()) : S.phase === 'fight' && setSpeed(0); }
  else if (/^[1-5]$/.test(e.key)) DU.taste(e.key) || !DU.greiftAn && KB.taste(e.key) || buy(S.shop.map((w, i) => w ? i : -1).filter(i => i >= 0)[+e.key - 1]);
  else if (e.key.toLowerCase() === 'r' && !e.repeat) reroll();
  else if (e.key.toLowerCase() === 'g' && !e.repeat) frieren();
  else if (e.key.toLowerCase() === 't' && !e.repeat && S.phase === 'prep') zeigeHand(handSicht === 'reserve' ? 'laden' : 'reserve');
  else if (KO && /^[qe]$/i.test(e.key)) look(/q/i.test(e.key) ? -1 : 1);
  else if (KO && e.key === 'Tab' && inRun()) { e.preventDefault(); play((S.cur + (e.shiftKey ? KO - 1 : 1)) % KO); }
  else if (e.key === 'Delete' && sel) sell(sel);
  else if (e.key === 'Escape') { if (KB.an) KB.ab(); else if (DU.ab()); else if (drag) { endDrag(); render(); } else if (sel || report || pal) { report = null; pal = null; select(null); } else if (inRun()) openMenu(); }
}

// ---------- Dialoge ----------
const dialog = (id, inhalt, o) => { if (drag) endDrag(); return G.UI.dialog(id, inhalt, o); };

// Wie viele Männer je Trupp gezeichnet werden; reine Darstellung. Ohne eigene Wahl entscheidet view.js nach Bildrate.
const DENSITY = [['voll', 'Voll'], ['mittel', 'Mittel'], ['niedrig', 'Niedrig']];
const applyDensity = () => { try { mem.density && V.setDensity && V.setDensity(mem.density); } catch (e) { console.warn('Truppdichte', e); } };
function densityRow() {
  if (!V.setDensity) return null;
  const box = h('div', { class: 'opt' }), draw = () => box.replaceChildren(h('span', {}, 'Truppdichte'), segment('Truppdichte', DENSITY, mem.density || V.density || 'voll', v => { mem.density = v; applyDensity(); store.set(); draw(); const b = box.querySelector('[aria-pressed=true]'); b && b.focus(); }), h('p', { class: 'dim' }, 'Weniger Männer, wenn es ruckelt.'));
  draw(); return box;
}
function musicRow(M = G.MUSIK, name = 'Musik', grund = 35) {
  if (!M) return null;
  const zahl = h('output'), laut = regler('Lautstärke der ' + name, M.laut * 100, v => { M.stelle({ laut: v / 100, an: v > 0 }); zeig(); });
  const an = schalter(name, M.an, () => { M.stelle(!M.an && !M.laut ? { laut: grund / 100, an: true } : { an: !M.an }); zeig(); });
  const zeig = () => { const v = Math.round(M.laut * 100); zahl.textContent = v + ' %'; laut.stelle(v); laut.classList.toggle('stumm', !M.an); an.stelle(M.an); };
  zeig(); return h('div', { class: 'opt musik' }, h('span', {}, name), laut, zahl, an);
}
const soundRow = () => musicRow(G.KLANG, 'Effekte', 60);
function openMenu() {
  if (DU.an) return DU.pause();
  if (net) return netMenu();
  const canSave = S.phase !== 'fight';
  dialog('dMenu', [dhead('Menü', 'dMenu'), h('div', { class: 'stack' },
    btn('Weiterspielen', shut, 'main'), btn('Übungsplatz', () => { shut(); openSand(); }), btn('Zur Startansicht', () => { shut(); persist(); showTitle(); }),
    !canSave && h('p', { class: 'dim' }, 'Gespeichert ist der Stand vor dieser Welle.'),
    sureBtn('Run aufgeben', 'Wirklich aufgeben?', () => { shut(); if (canSave) persist(); aufgeben(); store.set(); S = null; showTitle(); })),
    SOLOKARTE && h('p', { class: 'dim' }, G.kartenName(G.MAPSEED)), musicRow(), soundRow(), densityRow(), keyList()]);
}
function keyList() {
  return h('dl', { class: 'keys' }, [['Leertaste', 'Welle beginnen, anhalten'], ['1 bis 5', 'Anheuern'], ['1 und 2', 'In der Welle: Pfeilhagel, Schildwall'], ['R', 'Neu würfeln'], ['G', 'Laden einfrieren, auftauen'], ['T', 'Hand: Laden oder Reserve zeigen'], ['Rechtsklick', 'Beim Ziehen: abbrechen'], ['Entf', 'Gewählten Trupp verkaufen'], ['Rechte Maustaste', 'Kamera verschieben'], ['Mausrad drücken', 'Kamera drehen und kippen'], ['Mausrad', 'Näher, weiter']].flatMap(([a, b]) => [h('dt', {}, a), h('dd', {}, b)]));
}
const GHOST_NOW = 1; // Wert von S.nextGhost(), wenn sie gleich nach der laufenden Welle kommen
const RANKS = [['fund', 'Fundstücke'], ['gold', 'Gold'], ['silber', 'Silber'], ['bronze', 'Bronze'], ['fluch', 'Fluch']];
const rankOf = b => RANKS.some(r => r[0] === b.rank) ? b.rank : 'gold';
const rankName = b => RANKS.find(r => r[0] === rankOf(b))[1];
const TIER = { a: 'Für alle Trupps', u: 'Ultimativer Segen' };
function tierText(b) {
  if (b.tier === 'd') return 'Duo-Segen: ' + b.duo.map(g => G.GHOSTS[g].name).join(' und ');
  if (b.tier !== 'k') return TIER[b.tier];
  const c = b.cls || (b.g === 'ahne' && S.ancestor && S.ancestor.cls); return c ? `Nur für: ${nameOf(c)} samt Fusionen` : 'Für eine Klasse';
}
const splitCurse = b => { const [a, c] = b.desc.split(/\s*Fluch:\s*/); return [a, c]; };
const curseEl = c => c && h('span', { class: 'curse' }, 'Fluch: ' + c);
const calmly = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// Alte Gemälde als Kartenbilder in assets/karten (werkzeug/ladebild/gemaelde.py), nach Beute oder Ahne benannt
const MALT = new Set([...Object.keys(G.BOONS), ...Object.keys(G.CURSES), ...Object.keys(G.GHOSTS), 'ahne']);
// Wirkung auf den eigenen Stand, erst beim Zeigen auf die Karte; am Handy bei langem Drücken, das dann nichts auswählt
function wirktText(id) {
  const w = !G.BLESSINGS[id] && S.blessing(id).rank !== 'fund' && S.wirkung(id); if (!w) return []; const z = n => n.toLocaleString('de-DE', { maximumFractionDigits: /Sekunden/.test(w.was) ? 2 : /Reichweite/.test(w.was) ? 1 : 0 });
  return [w.u && h('span', {}, w.los && w.mehr ? 'Einer von ' + (w.mehr + 1) + ' Trupps' : `${nameOf(w.u.key)} ${w.u.lvl}`), h('b', {}, `${w.was}: ${z(w.von)} → ${z(w.auf)}`), w.u && !w.los && w.mehr > 0 && h('span', {}, w.mehr === 1 ? 'und ein weiterer Trupp' : `und ${w.mehr} weitere Trupps`)];
}
function halten(el) {
  let t = 0, lang = false; const aus = () => { clearTimeout(t); el.classList.remove('zeigt'); };
  el.addEventListener('pointerdown', e => { lang = false; if (e.pointerType === 'touch') { clearTimeout(t); t = setTimeout(() => { lang = true; el.classList.add('zeigt'); }, 400); } });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(n, aus);
  el.addEventListener('click', e => { if (lang) { lang = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true); el.addEventListener('contextmenu', e => e.preventDefault()); return el;
}
const gemalt = id => `assets/karten/${id}.jpg`;
// Bei Ereignissen zeigt die erste Karte das Gemälde des Ereignisses, die anderen, was sie bringen
const folgeBild = o => { const l = [o.fluch, o.trupp && 'b_trupp', o.drill && 's_drill', o.silber && 's_gold', o.segen && 'ahne', o.wuerfe && 'b_wurf', o.fund && 'x_tisch', o.gold > 0 && 'b_gold', o.burg > 0 && 's_burg', o.ruhm && 'x_banner', o.gold < 0 && 's_sold', 'x_wald', 'x_alter']; return l.find(k => k && k !== o.bild); };
function boonCard(id, b, pick, i) {
  const [good, curse] = splitCurse(b), bild = i && S.offerKind === 'ereignis' ? folgeBild(b) : b.bild || [id.split(':')[0], b.g].find(k => MALT.has(k)) || 'b_gold', station = ['ereignis', 'lager', 'fluch'].includes(S.offerKind); // dort steht schon in der Überschrift, woher es kommt
  return halten(G.UI.wahlkarte({ cls: b.ghost ? 'geist' : rankOf(b), bild: gemalt(bild), name: b.name, i, pick, unter: b.ghost ? b.ghost.name : station ? '' : b.rank === 'fund' ? b.source : `${rankName(b)}, ${b.source}`, mehr: b.ghost ? [h('span', {}, b.ghost.death), h('span', {}, tierText(b))] : wirktText(id) },
    h('span', { class: 'what' }, good), curseEl(curse), b.price && h('span', { class: 'curse' }, b.price)));
}
// Gabelung: welcher Weg gilt für die nächste Welle (S.weg)? Vorteil oben, Preis darunter
const wegCard = (id, b, pick, i) => G.UI.wahlkarte({ cls: 'geist', bild: gemalt(id), name: b.name, i, pick }, h('span', { class: 'what' }, b.desc), h('span', { class: 'curse' }, b.price));
// ---------- Schwur ----------
// Vor der ersten Welle: Welches Heer kommt, und welchem Ahnen schwört ihr? Online schwört jeder für sich
function openSchwur() {
  if (!inRun() || !S.heer || !S.canSwear() || $('#dBless')) return false;
  if (S.reise && !S.reise.tag && !S.players[S.cur].baum) { const q = G.CHRONIK.baum; act('baum', [q.stand.baum, q.stand.lehr, q.stufe], r => { if (r.err) return say(r.err, 'bad'); changed(); openSchwur(); }); return true; } // erst wirkt der Ahnenbaum, dann folgt der Schwur
  const Z = S.reise, H = G.HEERE[S.heer];
  const erbe = G.CHRONIK.erbe(); let stueck = erbe.includes(G.CHRONIK.wahl) ? G.CHRONIK.wahl : null;
  const swear = id => stueck && !S.players[S.cur].erbe ? act('erbe', [stueck], () => eid(id)) : eid(id), eid = id => act('schwur', [id], r => {
    if (r.err) return say(r.err, 'bad'); const d = $('#dBless'); if (d) { d.close(); d.remove(); }
    if (id !== 'ohne') say(`${G.GHOSTS[id].name} hört euren Schwur.`, 'boo'); if (KO && !net) { if (schwoeren()) return persist(); play(0); } if (absent().length) say(`Diesmal nicht im Aufgebot: ${listed(absent().map(nameOf))}.`); changed(); hint(0);
  });
  const d = dialog('dBless', [h('h2', {}, KO && !net ? `Wem schwört Seite ${pName(S.cur)}?` : 'Wem schwört ihr?'), h('p', { class: 'sub' }, 'Der Schwur gilt den ganzen Run, und sein Ahne segnet euch öfter.'), h('div', { class: 'heer' }, face(Z ? G.HEERE[Z.akte[2].heer].boss : H.boss, 160), h('div', {}, h('b', {}, `Gegen euch zieht: ${H.name}`), h('span', {}, Z ? `${H.desc} Danach führt der Weg weiter: ${Z.akte.slice(1).map(a => G.ORTE[a.ort].name).join(', dann ')}. Am Ende wartet: ${G.ENEMIES[G.HEERE[Z.akte[2].heer].boss].name}.${Z.finster ? ` Finsternis Stufe ${Z.finster}.` : ''}${Z.tag ? ' Karte des Tages: Alle spielen dieselbe, ohne Ahnenbaum.' : ''}` : `${H.desc} Es führt: ${G.ENEMIES[H.boss].name}.${S.wellen ? ` Ihr haltet ${S.ziel} Wellen auf dieser Karte, danach geht es endlos weiter.` : ''}${S.tag ? ' Karte des Tages: Alle spielen dieselbe.' : ''}`))),
    !!G.KOOP && h('p', { class: 'ort' }, h('b', {}, `Schauplatz: ${G.ORTE[G.ORT].name}. `), G.ORTE[G.ORT].regel),
    h('div', { class: 'spirits' }, G.CHRONIK.angebot(S).map(id => [id, G.SCHWUERE[id]]).map(([id, o], i) => G.UI.wahlkarte({ cls: 'geist', bild: gemalt(id), name: o.name, unter: G.GHOSTS[id].name, i, pick: () => swear(id) }, h('span', { class: 'what' }, o.desc), h('span', { class: 'curse' }, o.price)))),
    erbe.length > 0 && h('div', { class: 'erbe', role: 'group', 'aria-label': 'Erbstück' }, h('b', {}, 'Euer Erbstück'), erbe.map(k => { const b = btn(G.ERBE[k].name, () => { stueck = stueck === k ? null : k; G.CHRONIK.wahl = stueck; zeig(); }); b.dataset.k = k; return b; }), h('span', {})),
    btn('Ohne Schwur kämpfen', () => swear('ohne'), 'skip')], { lock: true, label: 'Schwur wählen' }); d.classList.add('schwur'); zeig(); return true;
  function zeig() { const e = $('#dBless .erbe'); if (!e) return; for (const b of e.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.k === stueck)); e.lastChild.textContent = stueck ? G.ERBE[stueck].desc : 'Wählt eines, es wirkt nur zum Start.'; }
}
const schwurOf = () => G.SCHWUERE[S.schwur];
// ---------- Chronik ----------
const FUSION = G.UI_FUSIONEN({ h, btn, icon, face, wappen, grund, dialog: (...a) => dialog(...a), dhead: (...a) => dhead(...a), nameOf, S: () => S, eigene: () => owned(), fort: () => absent(), waehle: u => { shut(); select(u); }, buch: k => { shut(); openBook(k); } });
const REISE = G.UI_REISE({ h, btn, icon, face, dialog: (...a) => dialog(...a), dhead: (...a) => dhead(...a), shut: () => shut(), say, sureBtn, nameOf, S: () => S });
const HAENDLER = G.UI_HAENDLER({ h, btn, icon, face, wappen, grund, nameOf, dialog: (...a) => dialog(...a), S: () => S, da: () => inRun() && S.phase === 'prep' && amMarkt(), malt: k => MALT.has(k), gewaehlt: () => sel, waehle: u => { sel = u; cardOpen = true; render(); }, tafel: u => unitCard(u), geht: d => RUEST.geht(d, [S.cur]), kurz: d => RUEST.kurz(d), halten, menue: () => openMenu(),
  waren: () => [warenKarten(), h('div', { class: 'mwurf' }, wurfKnopf())], los: () => losKnopf(), seiten: () => KO && !net && h('div', { class: 'pick seiten', role: 'group', 'aria-label': 'Wer kauft?' }, S.players.map((p, i) => btn(`${pName(i)}, ${p.gold} Gold`, () => play(i), '', { style: `--own:${pCol(i)}`, 'aria-pressed': String(i === S.cur) }))),
  kauf: (a, name) => act('handeln', [a.k], r => { if (r.err) return say(r.err, 'bad'); if (a.art !== 'ding') say(a.art === 'bann' ? `Gebannt: ${name}.` : a.art === 'boten' ? 'Der Boss wartet auf Verstärkung, die nicht kommt.' : a.art === 'stein' ? 'Die Mauer steht wieder fester.' : `Erhalten: ${name}.`, a.art === 'segen' || a.art === 'bann' ? 'boo' : ''); changed(); }) });
const NAME = G.UI_NAME(); // Rätsel um den Namenlosen: js/namenlos-ui.js
const lohn = t => { const l = G.TATEN[t].lohn; return !l ? 'Nur der Ruhm zählt.' : l.art === 'schwur' ? `Neu: ${G.SCHWUERE[l.id].name}.` : `Neues Erbstück: ${G.ERBE[l.id].name}.`; };
const tat = t => { const d = G.TATEN[t], da = G.CHRONIK.taten[t], l = d.lohn; if (d.geheim && !da) return NAME.tat(); return h('li', { class: da ? 'da' : '' }, l && l.art === 'schwur' ? h('img', { src: `assets/karten/${l.id}.jpg`, alt: '' }) : h('span', { class: 'sym', 'aria-hidden': 'true' }, !l ? icon('medal') : h('img', { class: 'ding', src: `assets/ui/${{ beutel: 'muenze', becher: 'wuerfel', knappe: 'w-ruestung' }[l.id]}.webp`, alt: '' })), h('span', {}, h('b', {}, d.name), h('span', {}, d.desc), h('em', {}, l ? (l.art === 'schwur' ? G.SCHWUERE[l.id].name : `Erbstück: ${G.ERBE[l.id].name}`) : 'Ruhm'))); };
function sage(g, won) { const e = G.CHRONIK.ende(g, won); return h('div', { class: 'sage' }, h('p', {}, e.text), e.wort ? NAME.satz(e.wort) : '', e.lohn && (e.lohn.ruhm || e.lohn.frei) ? h('p', { class: 'record' }, `+${e.lohn.ruhm} Ruhm für euren Ahnenbaum.${e.lohn.frei ? ` Neu: Finsternis Stufe ${e.lohn.frei}.` : ''}`) : '', e.taten.length ? h('ul', { class: 'taten' }, e.taten.map(tat)) : ''); }
function openChronik() {
  const R = G.CHRONIK.runs, n = Object.keys(G.TATEN).filter(t => G.CHRONIK.taten[t]).length;
  dialog('dChronik', [dhead('Chronik', 'dChronik'), NAME.tafel(), h('h3', {}, `Taten, ${n} von ${Object.keys(G.TATEN).length}`), h('ul', { class: 'taten' }, Object.keys(G.TATEN).map(tat)), h('h3', {}, 'Eure letzten Runs'),
    R.length ? h('ul', { class: 'runs' }, R.map(r => h('li', { class: r.won ? 'won' : '' }, r.top && G.def(r.top) ? face(r.top, 96) : '', h('span', {}, h('b', {}, `${r.wellen ? 'Wellenspiel: ' : ''}${r.won ? 'Sieg' : 'Gefallen'}, ${r.nacht === 2 ? 'elfte Nacht' : 'Welle ' + r.wave}${r.n > 1 ? `, ${r.n} Spieler` : ''}`), h('span', {}, r.text))))) : h('p', {}, 'Noch steht hier nichts. Euer erster Run schreibt die erste Seite.'), h('div', { class: 'stack' }, btn('Schließen', shut, 'main'))], { label: 'Chronik' });
}
const RUEST = G.UI_AUSRUESTUNG({ h, btn, S: () => S, act: (...a) => act(...a), changed: () => changed(), zeichne: () => { cardOpen = true; render(); }, say: (...a) => say(...a), nameOf, face, eigene: () => owned(), darf: () => S.phase === 'prep' || S.phase === 'fight', neu: () => layout(), oeffne: u => { if (u.owner !== S.cur) play(u.owner); sel = u; report = null; pal = null; cardOpen = true; render(); }, nur: () => net ? net.you : S.players.length > 1 ? -1 : 0, name: i => pName(i) });
const FENSTER = { element: ['Wählt eine Waffe', 'Der Anführer ist gefallen.', 'Waffe'], lager: ['Am Lagerfeuer', 'Was tut ihr heute Nacht?', 'Lager'], truhe: ['Eine alte Truhe', 'Wählt ein Fundstück. Es wirkt den ganzen Run.', 'Fundstück'], anfuehrer: ['Der Anführer ist gefallen', 'Nehmt ein Fundstück oder führt einen seiner Haufen als Gefangene mit.', 'Beute'], ereignis: ['', 'Was tut ihr?', 'Ereignis'] };
function openBless() {
  if ($('#dBless')) return; const kn = unterwegs() && S.regeln.knoten(); document.body.classList.toggle('aufkarte', !!kn && !S.regeln.zumKampf()); // an einer Station ohne Kampf bleibt die Wegekarte der Hintergrund
  if (S.offerKind === 'karte') { let fest = false; const d = REISE.karte(id => { if (net) return G.NETZ.send({ t: 'wahl', id }); if (fest) return; fest = true; REISE.zieh(id, () => S === g0 && S.phase === 'bless' && blessed(id)); }), g0 = S; if (net) { d.stimmen = showVotes; showVotes(); } return; }
  const offers = S.offers.map(id => [id, S.blessing(id)]), ghosts = (S.offerKind || (offers.every(o => rankOf(o[1]) === 'gold') ? 'geister' : 'beute')) === 'geister', deal = S.offerKind === 'fluch', weg = S.offerKind === 'weg', F = FENSTER[S.offerKind], ereignis = S.offerKind === 'ereignis' && G.EREIGNISSE[S.offers[0].split('_')[1]], muss = ereignis || S.offerKind === 'lager';
  let fixed = false;
  const done = (id, el) => { // Der Gewählte flammt auf, die anderen verwehen, dann geht es weiter
    if (net) return G.NETZ.send({ t: 'wahl', id }); // online stimmen alle ab, siehe segen bei „Online“
    if (fixed) return; fixed = true; const d = $('#dBless'); if (!ghosts || calmly()) return blessed(id);
    d.classList.add('leaving'); if (el) el.classList.add('taken'); setTimeout(() => S === g && d.isConnected && blessed(id), id ? 900 : 450);
  };
  const g = S;
  const d = dialog('dBless', [h('h2', {}, ereignis ? ereignis.name : F ? F[0] : weg ? 'Welcher Weg führt weiter?' : ghosts ? 'Die Ahnen sprechen' : deal ? 'Der Wald bietet einen Handel' : 'Beute der Schlacht'), ereignis && h('p', { class: 'lagebericht' }, ereignis.text), h('p', { class: 'sub' }, F ? F[1] : weg ? 'Eure Wahl gilt für die nächste Welle.' : ghosts ? 'Wählt, wessen Segen ihr annehmt.' : deal ? 'Jede Gabe hat ihren Preis, und beides bleibt bis zum Ende.' : 'Nehmt eines davon mit.'), RUEST.beute(),
    h('div', { class: 'spirits' }, offers.map(([id, b], i) => weg ? wegCard(id, b, () => done(id), i) : S.offerKind === 'element' ? halten(RUEST.wahl(id, () => done(id), i)) : boonCard(id, b, e => done(id, e.currentTarget), i))), S.offerKind === 'element' && RUEST.fuer(S.offers),
    !weg && !muss && btn(ghosts ? 'Ohne Segen weiter' : deal ? 'Handel ablehnen' : S.offerKind === 'element' ? 'Ohne Waffe weiterziehen' : 'Nichts nehmen', () => done(null), 'skip')], { lock: true, onclose: () => document.body.classList.remove('haunted'), label: F ? F[2] + ' wählen' : weg ? 'Weg wählen' : ghosts ? 'Segen wählen' : deal ? 'Handel wählen' : 'Beute wählen' });
  if (ghosts) { d.classList.add('visit'); document.body.classList.add('haunted'); document.body.style.setProperty('--moon', G.isNight(S.stunde() + 1) ? 1.5 : 1); } if (net) showVotes();
}
// ---------- Neuer Akt: andere Landschaft ohne Ladebild ----------
// Die nächste Karte entsteht zwischen den Kämpfen nebenbei (js/vorbau.js). Klappt das nicht, lädt die Seite sie wie früher neu
let vorbau = null, vorbauAb = 0, zieht = false;
function naechsteKarte() { if (!inRun() || !G.KOOP || !G.VORBAU_AUF || !unterwegs()) return 0; const k = S.regeln.knoten(), a = G.aktVon(k.z), l = S.reise.akte; return l[a].karte !== G.MAPSEED ? l[a].karte : a < 2 ? l[a + 1].karte : 0; }
const vorbauWeg = () => { if (vorbau) vorbau.weg(); vorbau = null; };
function vorbauen(t) {
  if (zieht) return; const k = naechsteKarte(); if (vorbau && vorbau.karte !== k) vorbauWeg(); if (!k) { vorbauAb = 0; return; } if (!vorbauAb) vorbauAb = t + 6000; if (t < vorbauAb || S.phase === 'fight' || drag && drag.on) return;
  if (!vorbau) vorbau = G.VORBAU_AUF({ karte: k, V }); vorbau.schritt(modal() ? 14 : 6); // hinter einem Fenster fällt mehr Arbeit nicht auf
}
// Vorhang mit dem Namen des neuen Orts; dahinter wird getauscht
function vorhang(karte) { let e = $('#umzug'); if (!e) { const a = S.reise ? G.aktVon(S.regeln.knoten().z) : 0; e = h('div', { id: 'umzug', role: 'status' }, h('div', {}, h('small', {}, `Akt ${a + 1}`), h('b', {}, G.ORTE[G.ortVon(karte)].name))); document.body.append(e); } return e; }
const vorhangAuf = () => { const e = $('#umzug'); if (!e) return; let n = 0; const auf = () => { if (n++ < 4) return requestAnimationFrame(auf); e.classList.add('auf'); setTimeout(() => e.remove(), 900); }; auf(); };
function tausche(karte, dann, sonst) {
  if (!G.VORBAU_AUF) return sonst(); zieht = true; vorhang(karte); if (!vorbau || vorbau.karte !== karte) { vorbauWeg(); vorbau = G.VORBAU_AUF({ karte, V }); } const v = vorbau, ab = performance.now() + 700, ende = ab + 45000;
  const schau = () => {
    if (vorbau !== v) { zieht = false; vorhangAuf(); return; } if (v.fehler || performance.now() > ende) { vorbauWeg(); zieht = false; return sonst(); } if (!v.fertig) v.schritt(40); if (!v.fertig || performance.now() < ab) return setTimeout(schau, 8); // der Name steht kurz da, auch wenn alles bereit ist
    vorbau = null; vorbauAb = 0; try { v.wechsel(); dann(); } catch (e) { console.error('Kartenwechsel:', e); zieht = false; return sonst(); } zieht = false; vorhangAuf();
  }; setTimeout(schau, 30);
}
function umziehen() {
  const alt = S.save(), karte = JSON.parse(alt).karte, wer = S.cur, neuLaden = () => goto({ koop: KO || 1, karte, weiter: 1 }); mem.run = alt; store.set(); const bericht = report;
  tausche(karte, () => { const g = G.createGame({ ancestor: mem.ancestor }); if (!g.load(alt)) throw Error('Spielstand passt nicht'); g.cur = wer; if (KO) { merkeKarte(karte); V.setSide(wer, true); } enter('run', g); report = bericht; changed(); }, neuLaden);
}
// Im Koop steht die Karte in der Adresse, damit ein Neuladen wieder hier landet
function merkeKarte(karte) { try { const q = new URLSearchParams(G.FRAMED ? sessionStorage.getItem('ahnenwacht.wahl') || '' : location.search); q.set('koop', KO); q.set('karte', karte); if (G.WISH) { G.WISH.set('koop', KO); G.WISH.set('karte', karte); } keepWish(String(q)); } catch { /* nur Bequemlichkeit */ } }
function blessed(id, stay) {
  const b = id && S.blessing(id), was = S.wave - 1, art = S.offerKind, reist = unterwegs(); S.chooseBlessing(id); clearTimeout(wait); const alt = $('#dBless'), gleich = reist && S.phase === 'bless' && !stay; if (alt && !stay && !gleich) alt.close();
  if (id && art !== 'karte') say(art === 'ereignis' ? S.folge || `${b.name}: ${b.desc}` : art === 'lager' ? `${b.name}: ${b.desc}` : G.WEGE[id] ? `Euer Weg: ${b.name}.` : id === 'f_ahnen' && S.gift ? `Aus dem Grab erhebt sich: ${S.blessing(S.gift).name}.` : id === 'namenlos_k' && S.chosen ? `Auserwählt: ${nameOf(S.chosen)}. Verbannt: ${nameOf(S.banned)}.` : b.ghost ? `${b.ghost.name} wacht über euch.` : `Erhalten: ${b.name}.`, b.ghost || G.WEGE[id] ? 'boo' : '');
  if (S.lastReport.length) report = { title: reist ? 'Kampf überstanden' : `Welle ${was} überstanden`, rows: S.lastReport, gold: S.earned, leak: S.leaked, fund: S.fund && S.blessing(S.fund) };
  hideHint(); mem.hints = 1; changed(); if (!reist) return;
  if (gleich) { if (alt) alt.dispatchEvent(new Event('close')); /* sofort weg: close() meldet sich erst später und nähme das neue Fenster mit */ openBless(); const d = $('#dBless'); if (d) d.classList.add('gleich'); return; } // Fenster gehen ineinander über, das Schlachtfeld blitzt nicht dazwischen auf
  if (S.umzug()) { if (!net) umziehen(); return; } // neuer Akt: andere Landschaft. Online meldet der Server die neue Karte, siehe onRoom
  const g = S; if (S.phase === 'bless') wait = setTimeout(() => S === g && S.phase === 'bless' && openBless(), stay ? 950 : 200);
}
// Gleiche Boni zusammengefasst, nach Rang sortiert: [[Rangname, [[id, Bonus, Anzahl], ...]], ...]
function byRank(ids) {
  const n = new Map(); ids.forEach(id => n.set(id, (n.get(id) || 0) + 1));
  const all = [...n].map(([id, k]) => [id, S.blessing(id), k]);
  return RANKS.map(([key, name]) => [key, name, all.filter(x => rankOf(x[1]) === key)]).filter(g => g[2].length);
}
const rankHead = (key, name, note) => h('h3', { class: 'rhead ' + key }, name, h('small', {}, note));
const ORIGIN = { fund: 'von unterwegs', gold: 'Segen der Geister', silber: 'aus dem Gefolge', bronze: 'aus der Beute', fluch: 'Handel mit dem Wald' };
const bann = id => S.reise && S.reise.bann && S.reise.bann[id] || 0; // vom Händler gebannte Flüche
function openBlessings() {
  dialog('dList', [dhead('Eure Boni', 'dList'), schwurOf() && [rankHead('gold', 'Schwur', G.GHOSTS[S.schwur].name), h('ul', { class: 'blist' }, h('li', {}, h('img', { class: 'bi', src: gemalt(S.schwur), alt: '' }), h('div', {}, h('b', {}, schwurOf().name), h('p', {}, schwurOf().desc), h('span', { class: 'curse' }, schwurOf().price))))], byRank(S.blessings).map(([key, name, list]) => [rankHead(key, name, ORIGIN[key]), h('ul', { class: 'blist' }, list.map(([id, b, n]) => {
    const [good, curse] = splitCurse(b);
    return h('li', {}, h('img', { class: 'bi', src: gemalt(b.bild || [id.split(':')[0], b.g].find(k => MALT.has(k)) || 'b_gold'), alt: '' }), h('div', {}, h('b', {}, b.name, n > 1 && h('span', { class: 'times' }, ` ${n}×`)), h('p', {}, good), curse && bann(id) >= n ? h('p', { class: 'dim' }, 'Der Fluch ist gebannt.') : curseEl(curse), b.ghost && h('p', { class: 'dim' }, `${b.ghost.name}. ${tierText(b)}`)));
  }))]),
    S.chosen && h('p', {}, `Auserwählt: ${nameOf(S.chosen)}. Nicht mehr anzuheuern: ${nameOf(S.banned)}.`)]);
}
function openToggles() {
  if (S.phase !== 'prep') return say('Boni lassen sich nur zwischen den Wellen ändern.', 'bad');
  const count = id => S.blessings.filter(b => b === id).length;
  const gold = (id, b) => {
    const t = h('button', { type: 'button', class: 'toggle', 'aria-pressed': String(count(id) > 0), onclick: () => { count(id) ? S.dropBlessing(id) : S.addBlessing(id); t.setAttribute('aria-pressed', String(count(id) > 0)); } }, h('span', {}, h('b', {}, b.name), h('small', {}, b.desc), h('small', { class: 'from' }, b.ghost.name)));
    return t;
  };
  const stack = (id, b) => {
    const out = h('output', {}, String(count(id))), box = h('div', { class: 'stackable' }, h('span', {}, h('b', {}, b.name), h('small', {}, b.desc)), h('div', {},
      btn('−', () => { const n = count(id); if (!n) return; S.dropBlessing(id); while (count(id) < n - 1) { const was = count(id); S.addBlessing(id); if (count(id) === was) break; } show(); }, '', { 'aria-label': `${b.name} verringern` }), out,
      btn('+', () => { const n = count(id); S.addBlessing(id); if (count(id) === n) out.textContent = 'sofort'; else show(); }, '', { 'aria-label': `${b.name} erhöhen` })));
    const show = () => { out.textContent = String(count(id)); box.classList.toggle('on', count(id) > 0); }; show(); return box;
  };
  const ids = [...(S.ancestor ? ['ahne'] : []), ...Object.keys(G.BLESSINGS), ...Object.keys(G.BOONS || {}), ...Object.keys(G.CURSES || {})];
  dialog('dToggle', [dhead('Boni an und aus', 'dToggle'), byRank(ids).map(([key, name, list]) => [rankHead(key, name, ORIGIN[key]), h('div', { class: 'toggles' }, list.map(([id, b]) => b.ghost ? gold(id, b) : stack(id, b)))])], { onclose: render });
}

// ---------- Fusionsbuch ----------
let bookKey = 'bogen+assa', bookCls = null;
const gesperrt = k => { const l = inRun() ? S.players[S.cur].lehr : G.CHRONIK.baum.stand.lehr, fehlt = l ? G.parts(k).filter(c => !l.includes(c)) : []; return fehlt.length > 0 && h('p', { class: 'curse' }, `Noch gesperrt: Lehrbrief für ${fehlt.map(nameOf).join(' und ')} fehlt. Ihn gibt es am Ahnenbaum.`); };
function bookDetail(k) {
  const d = G.def(k), fus = !!G.FUSIONS[k]; if (V.zeigt) V.zeigt(k);
  return h('div', { class: 'detail' }, face(k, 512, 'big'), h('div', {}, h('h3', {}, d.name), h('p', { class: 'parts' }, fus ? G.parts(k).map(nameOf).join(' und ') : 'Grundklasse'), werte([num(d.hp), 'Leben'], [num(d.dmg), 'Schaden'], [dec(d.int) + ' s', 'je Angriff'], [dec(d.range), 'Reichweite'], [d.armor || 0, 'Rüstung'], [dec(d.block || 0), 'Hält auf']), attackText(k, d), h('p', {}, d.desc), fus && gesperrt(k), btn('Ausprobieren', () => { shut(); runDemo(k); }, 'main')));
}
// Oben die elf Klassen, darunter die zehn Fusionen der gewählten Klasse, daneben (schmal: darunter eingeschoben) die gewählte Figur
function openBook(k) {
  const K = G.CLASS_KEYS, away = absent(), body = h('div', { class: 'buch' });
  const passt = () => { if (!G.def(bookKey)) bookKey = 'bogen+assa'; if (!bookCls || !G.parts(bookKey).includes(bookCls)) bookCls = G.parts(bookKey)[0]; }; if (k) bookKey = k; passt();
  const pick = (key, art) => { bookKey = key; if (art === 'klasse') bookCls = key; passt(); draw(); const f = body.querySelector(`.${art} [aria-pressed=true]`); if (f) f.focus({ preventScroll: true }); };
  const kachel = (key, art) => h('button', { type: 'button', 'aria-label': nameOf(key), 'data-tip': innerWidth >= 1000 ? null : key, 'aria-pressed': String(art === 'klasse' ? key === bookCls : key === bookKey), class: G.parts(key).some(p => away.includes(p)) ? 'away' : G.FUSIONS[key] && gesperrt(key) ? 'zu' : null, onclick: () => pick(key, art) }, face(key, art === 'klasse' ? 128 : 256), h('span', {}, soft(key)));
  const draw = () => { const alt = body.querySelector('.klasse'), x = alt ? alt.scrollLeft : 0; body.replaceChildren(h('div', { class: 'klasse', role: 'group', 'aria-label': 'Klassen' }, K.map(c => kachel(c, 'klasse'))), h('div', { class: 'fusion', role: 'group', 'aria-label': `Fusionen mit ${nameOf(bookCls)}` }, K.filter(c => c !== bookCls).map(c => kachel(G.fuseKey(bookCls, c), 'fusion'))), bookDetail(bookKey)); body.querySelector('.klasse').scrollLeft = x; };
  draw(); dialog('dBook', [dhead('Fusionsbuch', 'dBook'), body, away.length > 0 && h('p', { class: 'roster' }, `In diesem Run nicht dabei: ${listed(away.map(nameOf))}.`)], { label: 'Fusionsbuch' });
  const z = body.querySelector('.klasse [aria-pressed=true]'); if (z) z.parentNode.scrollLeft = z.offsetLeft - z.parentNode.clientWidth / 2;
}

// ---------- Übungsplatz ----------
function openSand(save) {
  if (inRun()) { persist(); parked = S; }
  demo = null; pal = null; const g = G.createGame({ sandbox: true, ancestor: mem.ancestor });
  if (save) try { g.load(save.save); sand.wave = save.wave || 5; } catch { /* leerer Platz */ }
  g.wave = sand.wave; enter('sand', g);
  if (!g.units.length) say('Figur wählen, dann aufs Feld tippen oder ziehen.');
}
function leaveSand() { demo = null; pal = null; const p = parked; parked = null; if (p) { enter('run', p); if (p.phase === 'bless') openBless(); } else showTitle(); }
// Aufstellung ohne feste Feldmaße: Mitte des bebaubaren Bereichs, sonst der nächste freie Platz
const midfield = () => { const C = G.CFG; if (G.KOOP) return G.toWorld(0, 11, 6.5).map(v => Math.round(v - foot() / 2)); return [Math.round(C.BUILD_MIN + (C.BUILD_MAX - C.BUILD_MIN) * .45), Math.floor((C.H - foot()) / 2)]; };
function putNear(g, key, lvl, c, r) {
  const C = G.CFG, spots = [];
  for (let x = C.BUILD_MIN; x <= C.BUILD_MAX; x++) for (let y = 0; y < C.H; y++) if (canStand(x, y)) spots.push([Math.hypot(x - c, y - r), x, y]);
  for (const [, x, y] of spots.sort((a, b) => a[0] - b[0])) { const u = g.place(key, lvl, x, y); if (u) return u; }
  return null;
}
function runDemo(k) {
  if (inRun()) { persist(); parked = S; }
  const g = G.createGame({ sandbox: true, ancestor: mem.ancestor }); g.wave = sand.wave = 5; sand.mix = { ...DEMO_MIX };
  const [c, r] = midfield(), n = foot(); [[k, 1, 1, 0], ['wache', 2, -1, 0], ['bogen', 2, 2, -1], ['speer', 1, 0, 1]].forEach(([key, lvl, dc, dr]) => putNear(g, key, lvl, c + dc * n, r + dr * n));
  demo = { key: k, unit: g.units[0], done: false }; enter('sand', g); g.startWave(DEMO_MIX); prevPhase = 'fight'; paused = false; render();
}
const nextFusion = k => FUSION_KEYS[(FUSION_KEYS.indexOf(k) + 1) % FUSION_KEYS.length];
function renderDemo() {
  ui.demo.hidden = !demo; if (!demo) return;
  const k = demo.key; ui.nums = h('p', { class: 'nums' });
  ui.demo.replaceChildren(face(k, 192), h('div', { class: 'note' }, h('h2', {}, nameOf(k)), h('p', {}, G.def(k).desc), ui.nums),
    h('div', { class: 'btns' }, btn('Nochmal', () => runDemo(k)), btn('Nächste Fusion', () => runDemo(nextFusion(k)), 'main'), btn('Frei bauen', () => { if (S.phase === 'fight') S.abort(); demo = null; sand.own = true; prevPhase = S.phase; render(); })));
  demoNums();
}
function demoNums() {
  if (!demo || !ui.nums) return; const all = S.units.reduce((a, u) => a + (u.done || 0), 0), n = S.procs[demo.key] || 0;
  const t = `Schaden ${num(demo.unit.done || 0)} (${Math.round((demo.unit.done || 0) / Math.max(1, all) * 100)} %)${n ? `, Besonderheit ${n}× ausgelöst` : ''}${demo.done ? '. Welle vorbei.' : ''}`;
  if (ui.nums.textContent !== t) ui.nums.textContent = t;
}
function renderSandDock() {
  ui.slots = []; ui.los = null; ui.dock.className = 'sand';
  const old = ui.dock.querySelector('.scroll'), left = old && old.dataset.k === sand.tab + sand.group ? old.scrollLeft : 0; let content, tools;
  if (sand.tab === 'units') {
    tools = [segment('Art', [['k', 'Klassen'], ['f', 'Fusionen']], sand.group, v => { sand.group = v; pal = null; render(); }), segment('Stufe', [[1, 'Stufe 1'], [2, '2'], [3, '3']], sand.lvl, v => { sand.lvl = v; render(); })];
    content = (sand.group === 'k' ? G.CLASS_KEYS : FUSION_KEYS).map(k => {
      const pickPal = () => { pal = pal === k ? null : k; sel = null; report = null; render(); };
      const b = h('button', { type: 'button', class: 'kachel' + (pal === k ? ' sel' : ''), 'data-tip': k + ':' + sand.lvl, 'aria-pressed': String(pal === k), onclick: e => { if (!e.detail) pickPal(); } }, face(k, 256), h('span', {}, soft(k)));
      b.addEventListener('pointerdown', e => grab(e, { key: k, lvl: sand.lvl }, pickPal)); return b;
    });
  } else {
    tools = [segment('Gegner', [[false, 'Feste Welle'], [true, 'Eigene Mischung']], sand.own, v => { sand.own = v; render(); })];
    const waves = Array.from({ length: G.CFG.WAVES }, (_, i) => btn(String(i + 1), () => { sand.wave = S.wave = i + 1; render(); }, '', { 'aria-pressed': String(sand.wave === i + 1), 'aria-label': `Welle ${i + 1}` }));
    const step = (k, d) => () => { sand.mix[k] = Math.max(0, Math.min(40, (sand.mix[k] || 0) + d)); render(); };
    content = sand.own ? [h('div', { class: 'mix' }, h('span', {}, 'Stärke wie Welle'), h('div', {}, btn('−', () => { sand.wave = S.wave = Math.max(1, sand.wave - 1); render(); }, '', { 'aria-label': 'schwächer' }), h('output', {}, String(sand.wave)), btn('+', () => { sand.wave = S.wave = Math.min(10, sand.wave + 1); render(); }, '', { 'aria-label': 'stärker' }))),
      ...Object.keys(G.ENEMIES).filter(k => G.ENEMIES[k].ort !== 'nacht').map(k => h('div', { class: 'mix' + (sand.mix[k] ? ' on' : '') }, h('span', {}, face(k, 128), G.ENEMIES[k].name), h('div', {}, btn('−', step(k, -1), '', { 'aria-label': 'weniger ' + G.ENEMIES[k].name }), h('output', {}, String(sand.mix[k] || 0)), btn('+', step(k, 1), '', { 'aria-label': 'mehr ' + G.ENEMIES[k].name }))))]
      : [h('div', { class: 'waves', role: 'group', 'aria-label': 'Welle' }, waves), h('ul', { class: 'foes' }, Object.entries(S.composition ? S.composition(sand.wave) : G.WAVES[sand.wave - 1]).map(([k, n]) => foe(k, G.ENEMIES[k].name, `${n}×`)))];
  }
  const row = h('div', { class: 'scroll', 'data-k': sand.tab + sand.group, onwheel: e => { if (!e.deltaX) row.scrollLeft += e.deltaY; } }, content);
  ui.dock.replaceChildren(h('div', { class: 'sand-dock' }, h('div', { class: 'sand-bar' }, segment('Bereich', [['units', 'Trupps'], ['wave', 'Gegner']], sand.tab, v => { sand.tab = v; pal = null; render(); }), tools,
    h('div', { class: 'end' }, btn('Feld leeren', () => { S.units = []; sel = null; report = null; render(); }, '', { disabled: !S.units.length }), btn(sand.own ? 'Mischung starten' : `Welle ${sand.wave} starten`, startWave, 'main'))), row));
  row.scrollLeft = left;
}

// ---------- Ende ----------
const FIRST = ['Konrad', 'Adelheid', 'Wulfram', 'Irmgard', 'Ottokar', 'Hedwig', 'Gerold', 'Kunigunde', 'Ruprecht', 'Sieglinde'], LAST = ['von Moorfeld', 'aus dem Nebel', 'von Rabenstein', 'mit der Narbe', 'vom letzten Tor', 'ohne Erben', 'von der Aschenwacht', 'im Eisenhemd'];
const any = a => a[Math.random() * a.length | 0];
const record = g => { const k = g.wellen ? 'bestWellen' : 'best', neu = g.wave > (mem[k] || 0); if (neu) mem[k] = g.wave; return neu; }; // Run und Wellenspiel haben eigene Rekorde
// Wellenspiel: noch einmal dieselbe Karte, ohne neu zu laden
const nochmal = (g, cls = '') => { if (!g.wellen) return btn('Neuer Run', () => { shut(); newRun(); }, cls); return btn('Karte noch einmal spielen', () => { shut(); G.WISH.set('art', 'wellen'); if (g.tag) G.WISH.set('tag', g.tag); newRun(true); }, cls); };
function openEnd(won) {
  const g = S; if (net) return netEnd(won);
  if (won) {
    if (!g.nacht) record(g); persist(); // der Sieg bleibt gespeichert, damit man auch später weiterkämpfen kann
    return NAME.frage(g, dialog('dEnd', [h('h2', {}, NAME.sieg(g) || 'Der Wald schweigt'), h('p', {}, NAME.text(g, true) || fallOf(g)), zahlen(g), sage(g, true), h('ul', { class: 'bars' }, bestOf(g)),
      h('p', { class: 'will' }, 'Endlos behaltet ihr Trupps und Boni. Die Wellen werden härter, und alle drei Wellen kommt ein Anführer.'),
      h('div', { class: 'stack' }, btn('Weiterkämpfen: Endlos', () => { shut(); g.goOn(); prevPhase = 'won'; persist(); }, 'main'), nochmal(g), btn('Zur Startansicht', () => { shut(); showTitle(); }))], { lock: true, label: 'Sieg' }), !g.wellen && (() => { shut(); g.elfte(); prevPhase = 'won'; persist(); }));
  }
  mem.run = null; const neu = !g.nacht && record(g), old = g.wellen ? mem.bestWellen : mem.best;
  const fallen = { name: `${any(FIRST)} ${any(LAST)}`, cls: g.topClass(), wave: g.wave };
  mem.ancestor = fallen; store.set(); // sofort sichern, falls das Fenster zugeht
  const line = nameOf(fallen.cls), input = h('input', { id: 'lord', maxlength: 40, autocomplete: 'off', value: fallen.name });
  const form = h('form', { onsubmit: e => { e.preventDefault(); fallen.name = input.value.trim().slice(0, 40) || fallen.name; store.set(); risen(); } },
    h('label', { for: 'lord' }, 'Wer hat diese Burg gehalten?'), input,
    h('p', { class: 'will' }, `Der Geist stärkt in künftigen Runs eure meistgebaute Klasse: ${line}.`), h('button', { type: 'submit', class: 'btn main' }, 'Zu den Ahnen geleiten'));
  const d = dialog('dEnd', [h('h2', {}, 'Die Burg ist gefallen'), h('p', {}, NAME.text(g, false) || `Welle ${g.wave} hat das Tor durchbrochen. ${num(g.kills)} Gegner nahmt ihr mit.`), sage(g, false), !!(g.endless || g.wellen) && h('p', { class: 'record' }, neu ? `Neuer Rekord: Welle ${g.wave}!` : `Euer Rekord steht bei Welle ${old}.`), form], { lock: true, label: 'Niederlage' });
  input.focus(); input.select();
  const risen = () => { d.replaceChildren(h('div', { class: 'risen' }, face(fallen.cls, 256), h('h2', {}, fallen.name), h('p', {}, `spukt nun in diesen Mauern. Ab Welle 3 kann euch dieser Geist erscheinen: ${line} samt Fusionen, +40 % Schaden, +20 % Leben.`)),
    h('div', { class: 'stack' }, nochmal(g, 'main'), btn('Zur Startansicht', () => { shut(); showTitle(); }))); d.querySelector('button').focus(); };
}
const fallOf = g => g.heer ? G.HEERE[g.heer].fall : 'Der Hirschkönig liegt vor euren Mauern.';
const zahlen = g => NAME.text(g, true) ? '' : h('div', { class: 'zahlen' }, [[g.reise ? 11 : g.wellen ? 15 : 10, g.reise ? 'Etappen' : 'Wellen'], [num(g.kills), 'Gegner besiegt'], [Math.ceil(g.castle), 'Burgleben übrig']].map(([n, wort]) => h('span', {}, h('b', {}, String(n)), h('small', {}, wort)))); // die elfte Nacht nennt ihre Zahlen im Text
const bestOf = g => { const l = [...g.units].sort((a, b) => b.total - a.total).slice(0, 5), m = Math.max(1, ...l.map(u => u.total)); return l.map(u => h('li', {}, face(u.key, 96), h('span', {}, soft(u.key), h('small', {}, `Stufe ${u.lvl}`)), h('b', {}, num(u.total), h('small', {}, 'Schaden')), h('span', { class: 'bar' }, h('i', { style: `width:${u.total / m * 100}%` })))); };

// ---------- Ansichten ----------
let gespielt = false;
function enter(to, game) {
  if (to === 'run') gespielt = true;
  handSicht = 'laden'; screen = to; S = game; sel = null; report = null; drag = null; finishing = 0; clearTimeout(wait); S.fx.length = 0; prevPhase = S.phase; prevCastle = S.castle;
  document.body.classList.remove('on-title'); $('#title').hidden = true; V.setDrag(null); V.setGame(S); buildHud(); render();
  if (!kriegerDa) { kriegerDa = true; setTimeout(() => { for (const k of [...G.CLASS_KEYS, ...Object.keys(G.FUSIONS), ...Object.keys(G.ENEMIES)]) if (k !== 'nachhall') face(k); }, 1500); } // Bilder vorab holen, sonst sind Karten beim ersten Öffnen kurz leer
}
let kriegerDa = false;
// Solo merkt sich der Spielstand die Karte, in der Adresse stünde sie nur dem nächsten Run im Weg
const keepWish = q => { try { if (G.FRAMED) sessionStorage.setItem('ahnenwacht.wahl', q); else history.replaceState(null, '', q ? '?' + q : location.pathname); } catch { /* aus einer Datei geöffnet */ } };
const runMap = () => { try { return JSON.parse(mem.run).karte || 0; } catch { return -1; } }; // -1: kein Run
const heute = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
function aufgeben() { const g = mem.run && G.CHRONIK.baum.aufgegeben(mem.run); mem.run = null; if (g && g.ruhm) say(`Aufgegeben. Trotzdem ${g.ruhm} Ruhm für euren Ahnenbaum.`, 'boo'); } // auch ein abgebrochener Run bringt seinen Ruhm
function newRun(here) { aufgeben(); const W = G.WISH, nimm = k => { const v = W && W.get(k) || ''; if (W) W.delete(k); return v; }, wunsch = nimm('tag'), tag = !KO && /^\d{4}-\d\d-\d\d$/.test(wunsch) ? wunsch : 0, wellen = nimm('art') === 'wellen' || !!tag;
  if (!wellen && (G.DUELL || here !== true || !G.KOOP)) return goto({ koop: KO || 1, karte: newMap(), los: 1 }); // jeder Run bekommt eine neue Karte; auf der alten gibt es nur das Wellenspiel
  if (SOLOKARTE) keepWish(''); else if (W) keepWish(String(W));
  parked = null; demo = null; hintStep = -1; // Karte des Tages: überall gleich, darum ohne Ahnenbaum und Ahnen
  const g = G.createGame({ ancestor: tag ? null : mem.ancestor, heer: true, ...(wellen ? { wellen: true } : { reise: true }), ...(tag ? { tag, seed: +tag.replace(/-/g, '') } : {}) }); if (KO) V.setSide(0); G.CHRONIK.neu(g); enter('run', g); persist();
  if (mem.ancestor && !tag) say(`${mem.ancestor.name} wandelt durch die Burg.`, 'boo'); schwoeren();
}
// Im Koop an einem Rechner schwört jede Seite nacheinander
function schwoeren() { if (net || !KO) return openSchwur(); const i = S.players.findIndex(p => !p.schwur); if (i >= 0 && S.wave === 1 && S.phase === 'prep') { play(i); return openSchwur(); } return false; }
function resume() {
  if (KO) try { const d = JSON.parse(mem.run); if (d.karte !== G.MAPSEED || d.koop !== KO) return goto({ koop: d.koop, karte: d.karte, weiter: 1 }); } catch { /* unten gemeldet */ }
  else if (runMap() >= 0 && (G.DUELL || runMap() !== (SOLOKARTE ? G.MAPSEED : 0))) return goto(runMap() ? { koop: 1, karte: runMap(), weiter: 1 } : { karte: 'alt', weiter: 1 });
  if (SOLOKARTE) keepWish('');
  const g = G.createGame({ ancestor: mem.ancestor });
  try { if (!g.load(mem.run)) throw 0; } catch { mem.run = null; store.set(); showTitle(); return say('Der gespeicherte Stand ließ sich nicht laden.', 'bad'); }
  parked = null; demo = null; hintStep = -1; enter('run', g); if (g.phase === 'won') openEnd(true); else if (g.phase === 'bless') openBless(); else if (schwoeren()) return; else if (g.wave === 1 && !g.units.length) hint(g.bench.some(Boolean) ? 1 : 0);
  if (g.verlegt) say(g.verlegt === 1 ? 'Das Gelände hat sich verändert, ein Trupp hat den Platz gewechselt.' : `Das Gelände hat sich verändert, ${g.verlegt} Trupps haben den Platz gewechselt.`);
}
const tagesKnopf = () => { const t = heute(), w = G.CHRONIK.baum.stand.tage[t], f = () => goto({ koop: 1, karte: G.tagesKarte(t), los: 1, tag: t }), n = `Karte des Tages${w ? `, bisher Welle ${w}` : ''}`; return mem.run ? sureBtn(n, 'Alten Run verwerfen?', f) : btn(n, f); };
function showTitle() {
  vorbauWeg(); screen = 'title'; demo = null; pal = null; sel = null; drag = null; parked = null; finishing = 0; clearTimeout(wait);
  document.body.classList.remove('fighting'); document.body.classList.add('on-title'); $('#hud').hidden = true; $('#title').hidden = false; sizes.observe($('#title'));
  S = G.createGame({ sandbox: true, seed: 7 }); // Kulisse
  const [mc, mr] = midfield(), n = foot(); [['wache', -1, 0], ['speer', -1, 1], ['bogen', 0, -2], ['toten', 0, 2], ['glocke', 1, -1]].forEach(([k, dc, dr]) => putNear(S, k, 1, mc + dc * n, mr + dr * n));
  V.setGame(S); V.setSelected(null); V.setDrag(null); V.showGrid(false);
  const a = mem.ancestor; $('#spuk').hidden = !a; if (a) $('#spuk').textContent = `Hier spukt ${a.name}, gefallen in Welle ${a.wave}.${mem.best > G.CFG.WAVES ? ` Euer Rekord: Welle ${mem.best}.` : ''}`;
  if (KO) { $('#spuk').hidden = false; $('#spuk').textContent = `${G.kartenName(G.MAPSEED)}. Mit derselben Nummer und Seitenzahl entsteht dieselbe Landschaft.`; }
  else { const t = $('#spuk'); t.textContent = [t.hidden ? '' : t.textContent, SOLOKARTE ? `${G.kartenName(G.MAPSEED)}.` : G.DUELL ? '' : 'Alte Karte.'].filter(Boolean).join(' '); t.hidden = false; }
  const frisch = G.DUELL || !gespielt && (KO ? !mem.run : runMap() !== (SOLOKARTE ? G.MAPSEED : 0)); // auf dieser Karte lief noch kein Run
  const weiter = !!(mem.run || KO), spielen = [weiter && btn('Spielen', () => openSpielen(frisch)), btn('Online spielen', () => openOnline()), !KO && !G.DUELL && btn('Übungsplatz', () => openSand())], ton = [musicRow(), soundRow()].filter(Boolean);
  $('#titleBtns').replaceChildren(mem.run ? btn('Weiterspielen', resume, 'main') : KO ? btn(`Koop: ${KO} Seiten`, () => newRun(frisch), 'main') : btn('Spielen', () => openSpielen(frisch), 'main'), h('div', { class: 'tliste' }, spielen), h('div', { class: 'tliste' }, btn(['Ahnenbaum', h('small', {}, `${G.CHRONIK.baum.stand.ruhm} Ruhm`)], () => REISE.baum(showTitle)), btn('Chronik', openChronik)), ton.length ? h('div', { class: 'tton' }, ton) : '');
  layout();
}

// ---------- Online ----------
// Der Server (server/raum.js) ordnet alle Aktionen und gibt die Uhr vor. Hier läuft dasselbe Spiel: Eigene Aktionen gelten sofort, Kämpfe rechnet jeder Rechner selbst.
// Weicht etwas ab (Ablehnung, anderer Fingerabdruck), holt resync() den ganzen Stand vom Server.
const LAG = 7; // Schritte Abstand, damit der Kampf auch bei schwankender Leitung gleichmäßig läuft
const me = () => net.room.players[net.you];
const listNames = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' und ' + l[l.length - 1] : l[0] || '';
const waiting = k => { const l = net.room.players.filter((p, i) => i !== net.you && p.on && (k === 'ready' ? !p.ready : p.vote === undefined)).map(p => p.name); return l.length ? `Warten auf ${listNames(l)}` : 'Gleich geht es los'; };
const FIGS = ['wache', 'bogen', 'speer', 'alch', 'glocke', 'toten']; // wer auf welchem Platz steht
const wishRaum = code => { if (G.WISH) code ? G.WISH.set('raum', code) : G.WISH.delete('raum'); try { const q = new URLSearchParams(location.search); code ? q.set('raum', code) : q.delete('raum'); history.replaceState(null, '', location.pathname + (String(q) ? '?' + q : '')); } catch { /* nur Bequemlichkeit */ } };

function openOnline(code = '') {
  if (!G.NETZ.can) return dialog('dOnline', [dhead('Online spielen', 'dOnline'), h('p', {}, 'Hier geht das nicht: Online braucht unseren Spielserver, und diese Seite darf sich mit keinem Server verbinden.'), h('p', {}, 'Öffnet dafür das Spiel über die Adresse des Spielservers. Dort eröffnet einer einen Raum und schickt den anderen den Link.'), h('p', {}, 'An einem Rechner zusammen spielen geht auch hier.'), h('div', { class: 'stack' }, btn('Koop an einem Rechner', () => { shut(); coopMenu(); }, 'main'))], { label: 'Online spielen' });
  const name = h('input', { id: 'oName', maxlength: 16, autocomplete: 'nickname', value: G.NETZ.name, placeholder: 'So sehen euch die anderen' }), nr = h('input', { id: 'oCode', class: 'code', maxlength: 5, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', value: code, placeholder: 'ABCDE' });
  const go = c => { const n = name.value.trim(); if (!n) { say('Wie heißt ihr? Bitte einen Namen eintragen.', 'bad'); return name.focus(); } G.NETZ.name = n; $('#dOnline').close(); connect(c); };
  const join = () => { const c = nr.value.trim().toUpperCase(); if (c.length !== 5) { say('Der Raumcode hat fünf Buchstaben.', 'bad'); return nr.focus(); } go(c); };
  dialog('dOnline', [dhead('Online spielen', 'dOnline'),     h('div', { class: 'field' }, h('label', { for: 'oName' }, 'Euer Name'), name),
    h('form', { class: 'field', onsubmit: e => { e.preventDefault(); join(); } }, h('label', { for: 'oCode' }, 'Raumcode der anderen'), h('div', { class: 'coderow' }, nr, h('button', { type: 'submit', class: 'btn' + (code ? ' main' : '') }, 'Beitreten'))),
    !code && h('p', { class: 'or' }, 'oder'), !code && h('div', { class: 'modi' },
      modusKarte('wacht', 'Zusammen eine Burg halten, zwei bis sechs Spieler.', btn('Raum eröffnen', () => { lobbyArt = 'wacht'; go(null); }, 'main')),
      modusKarte('fehde', 'Gegeneinander, einer gegen einen.', btn('Raum eröffnen', () => { lobbyArt = 'fehde'; go(null); }, 'main')))], { label: 'Online spielen' });
  (G.NETZ.name && code ? nr : name).focus();
}
const resync = () => { if (net.sync) return; net.sync = true; G.NETZ.send({ t: 'stand' }); };
function connect(code) {
  net = { room: null, you: 0, k: 0, asked: new Map(), tick: 0, aim: 0, live: false };
  G.NETZ.start({
    up() { document.body.classList.remove('offline'); wishRaum(G.NETZ.code); },
    down() { document.body.classList.add('offline'); net.asked.clear(); net.live = net.sync = net.wait = false; if (drag) { endDrag(); if (screen !== 'title') render(); } say('Verbindung verloren. Wir verbinden neu …', 'bad'); },
    gone(text) { leaveNet(); say(text, 'bad'); },
    fehler: m => say(m.text, 'bad'), ...DU.post, raum: onRoom, stand: onState,
    nein(m) { const f = net.asked.get(m.k); net.asked.delete(m.k); if (f === true) { say(m.err, 'bad'); resync(); } else if (f) f({ err: m.err }); },
    tat(m) { if (!net.live) return; const f = m.by === net.you && net.asked.get(m.k); if (f === true) { net.asked.delete(m.k); return; } if (net.sync) return; const r = G.TAT(S, m.p, m.n, m.a); if (r.err) return resync(); if (f) { net.asked.delete(m.k); return f(r); } if (sel && !alive(sel)) sel = null; if (drag && drag.on) renderSides(); else render(); },
    welle(m) { if (!net.live || net.sync) return; if (m.fp !== G.fingerprint(S)) return resync(); shut(); endDrag(); report = null; sel = null; cardOpen = false; if (amMarkt()) return weiterziehen(); S.startWave(); net.tick = 0; net.aim = 0; marched(); },
    takt(m) { net.aim = m.tick; speed = m.speed; paused = m.paused; showSpeed(); if (m.by !== undefined && m.by !== net.you) say(paused ? `${net.room.players[m.by].name} hält die Zeit an.` : `${net.room.players[m.by].name}: Tempo ${speed}×.`); },
    ruf(m) { // gilt bei allen ab demselben Schritt; kommt er hier zu spät an, holt resync() den Kampf samt aller Befehle neu
      const f = m.p === net.you && net.asked.get(m.k); if (f) net.asked.delete(m.k); if (!net.live || net.sync || S.phase !== 'fight') return; const r = S.wirken(m.p, m.n, m.x, m.z, m.at); if (r.err) return resync(); if (f) f(r); else say(`${who(m.p)}: ${G.BEFEHLE[m.n].name}!`);
    },
    ende(m) { if (!net.live || net.sync) return; while (S.phase === 'fight') { S.step(1 / 60); net.tick++; } if (net.tick !== m.tick || m.fp && G.fingerprint(S) !== m.fp) { console.warn('Stand wich vom Server ab und wird neu geladen'); resync(); } },
    segen(m) { // Der Stand gilt sofort, das Bild darf noch ausklingen
      if (!net.live || S.phase !== 'bless') return; const d = $('#dBless'), el = d && d.querySelector('.spirits') && d.querySelector('.spirits').children[S.offers.indexOf(m.id)], slow = d && d.classList.contains('visit') && !calmly();
      if (slow) { d.classList.add('leaving'); if (el) el.classList.add('taken'); setTimeout(() => d.isConnected && d.close(), m.id ? 900 : 450); } blessed(m.id, slow);
    },
    weiter() { if (!net.live) return; shut(); clearTimeout(wait); S.goOn(); prevPhase = 'won'; },
    nacht(m) { if (!net.live) return; shut(); clearTimeout(wait); S.elfte(); prevPhase = 'won'; say(`${who(m.p)} kennt seinen Namen. Die elfte Nacht beginnt.`, 'boo'); },
  }, code);
}
function leaveNet(tell) { DU.aus(); G.NETZ.stop(tell); net = null; wishRaum(null); document.body.classList.remove('offline'); shut(); S = null; paused = false; speed = mem.tempo || 1; showTitle(); }
function onRoom(m) {
  const old = net.room; net.room = m; net.you = m.you;
  if (DU.an && !(m.phase === 'spiel' && m.art === 'duell')) { DU.aus(); net.live = false; screen = 'title'; showTitle(); }
  if (m.phase === 'spiel' && m.art === 'duell') {
    if (!G.DUELL || m.karte !== G.MAPSEED) return goto({ koop: 1, duell: 1, karte: m.karte, raum: m.code }); if (!me().da && !net.wait) { net.wait = true; G.NETZ.send({ t: 'da' }); }
    if (old && old.phase === 'spiel') m.players.forEach((p, i) => { const o = old.players[i]; if (i !== net.you && o && p.on !== o.on) say(p.on ? `${p.name} ist wieder da.` : `${o.name} ist weg. Nach zwei Minuten gilt das als Aufgabe.`, p.on ? 'boo' : 'bad'); }); return;
  }
  if (m.phase === 'lobby') { if (net.live || screen !== 'title') { net.live = false; clearTimeout(wait); shut(); showTitle(); } return openLobby(); }
  if (net.zieht) return; if (m.koop === KO && m.karte !== G.MAPSEED && net.live && S.reise) { net.live = false; net.wait = false; net.zieht = true; const n = net; return tausche(m.karte, () => { merkeKarte(m.karte); n.zieht = false; if (net === n) onRoom(n.room); }, () => goto({ koop: m.koop, karte: m.karte, raum: m.code })); }
  if (m.koop !== KO || m.karte !== G.MAPSEED) return goto({ koop: m.koop, karte: m.karte, raum: m.code }); // andere Karte: Seite baut sich neu auf und kommt über den Raumcode zurück
  if (!me().da && !net.live) { if (!net.wait) { net.wait = true; const d = $('#dLobby'); if (d) d.close(); G.NETZ.send({ t: 'da' }); } return; }
  if (!net.live) return;
  if (old && old.phase === 'spiel') m.players.forEach((p, i) => { const o = old.players[i]; if (i === net.you || !o || p.on === o.on) return; say(p.on ? `${p.name} ist wieder da.` : `${o.name} ist weg. Bis dahin könnt ihr diese Seite mit steuern.`, p.on ? 'boo' : 'bad'); });
  if (S.cur !== net.you && m.players[S.cur].on) { endDrag(); S.cur = net.you; sel = null; }
  if (drag && drag.on) renderSides(); else render(); showVotes();
}
// Ganzer Spielstand vom Server: beim Einstieg, nach einem Abbruch oder falls etwas auseinanderlief
function onState(m) {
  const first = !net.live, g = G.createGame({ seed: m.seed }); if (!g.load(m.save)) return say('Der Spielstand ließ sich nicht laden. Ladet die Seite neu.', 'bad');
  g.cur = net.you; if (m.fight) { g.startWave(); for (const a of m.rufe || []) g.wirken(a.p, a.k, a.x, a.z, a.at); } net.tick = 0; net.aim = m.fight ? m.tick : 0; net.live = true; net.wait = net.sync = false; speed = m.speed; paused = m.paused; parked = null; demo = null; hintStep = -1; shut(); if (drag) endDrag();
  if (first) V.setSide(net.you); enter('run', g); prevCastle = g.castle;
  if (g.phase === 'won') netEnd(true); else if (g.phase === 'bless') openBless(); else if (openSchwur()) return; else if (first && g.wave === 1 && !g.units.length) { if (absent().length) say(`Diesmal nicht im Aufgebot: ${listed(absent().map(nameOf))}.`); hint(0); }
}
// Kampf im Takt des Servers: eigene Uhr, sanft nachgeregelt; großer Rückstand (nach dem Wiedereinstieg) wird schnell aufgeholt
function netStep(dt) {
  if (!net.live || S.phase !== 'fight' || screen === 'title') { acc = 0; return; } if (!G.NETZ.up) return;
  if (!paused) net.aim += dt * 60 * speed; const gap = net.aim - LAG * speed - net.tick, t0 = performance.now();
  net.wave = S.wave; if (gap > 90 * speed) { while (net.tick < net.aim - LAG * speed && S.phase === 'fight' && performance.now() - t0 < 14) { S.step(1 / 60); net.tick++; S.fx.length = 0; } acc = 0; return finished(); }
  acc += (paused ? Math.max(0, Math.min(gap, 60 * dt * speed)) : dt * 60 * speed * (gap > 8 * speed ? 1.2 : gap < -4 * speed ? .5 : 1));
  while (acc >= 1 && S.phase === 'fight' && net.tick < net.aim) { S.step(1 / 60); net.tick++; acc--; } if (acc > 1) acc = 1; finished();
}
function finished() { if (S.phase !== 'fight' && !net.sync) G.NETZ.send(S.phase === 'lost' ? { t: 'fertig', wave: net.wave, tick: net.tick, lost: true, rufe: gerufen() } : { t: 'fertig', wave: net.wave, tick: net.tick, save: S.save(), rufe: gerufen() }); }
const gerufen = () => S.auftraege.filter(a => a.at < net.tick).length; // Befehle, die in dieser Welle bei uns gewirkt haben
let lobbyOrt = ''; // Wahl des Gastgebers, übersteht das Neuzeichnen der Lobby
function openLobby() {
  const m = net.room, boss = m.you === m.host, n = m.players.length; let d = $('#dLobby'); const nrOld = $('#oKarte'), keep = nrOld && nrOld.value, had = nrOld && document.activeElement === nrOld;
  const o = boss && ortWahl('oKarte', lobbyOrt, keep || '', k => { lobbyOrt = k; }), nr = o && o.nr, link = G.NETZ.link(m.code);
  const copy = btn('Einladung kopieren', async () => { try { await navigator.clipboard.writeText(link); copy.textContent = 'Kopiert'; setTimeout(() => { copy.textContent = 'Einladung kopieren'; }, 1800); } catch { say(`Schickt den anderen den Code ${m.code}.`); } });
  const fehde = lobbyArt === 'fehde', passt = fehde ? n === 2 : n > 1;
  const body = [h('h2', {}, !boss ? 'Wer ist dabei?' : fehde ? 'Wer tritt an?' : 'Wer hält die Burg?'), h('p', { class: 'sub' }, 'Raumcode ', h('b', { class: 'code' }, m.code), copy),
    h('div', { class: 'wall' }, Array.from({ length: 6 }, (_, i) => { const p = m.players[i]; return h('div', { class: 'seat' + (p ? p.on ? '' : ' off' : ' free'), style: `--own:${pCol(i)}` }, h('span', { class: 'fig', 'aria-hidden': 'true' }, face(FIGS[i], 512)), h('b', {}, p ? p.name : 'frei'), h('small', {}, !p ? '' : !p.on ? 'verbindet …' : [i === m.you && 'ihr', i === m.host && 'startet das Spiel'].filter(Boolean).join(', '))); })),
    h('div', { class: 'gate' }, boss ? [h('div', { class: 'art' }, segment('Spielart', Object.entries(MODI).map(([k, v]) => [k, v[0]]), lobbyArt, k => { lobbyArt = k; openLobby(); })), o.feld, h('label', { for: 'oKarte' }, 'Kartennummer'), nr, btn(n < 2 ? 'Wartet auf Mitspieler' : !passt ? 'Nur für zwei Spieler' : fehde ? 'Fehde beginnen' : `Zu ${['', '', 'zweit', 'dritt', 'viert', 'fünft', 'sechst'][n]} beginnen`, () => G.NETZ.send({ t: 'los', karte: o.zahl(), ort: o.ort, ...(fehde ? { art: 'duell' } : {}) }), 'main go', { disabled: !passt })] : h('p', {}, `${m.players[m.host] ? m.players[m.host].name : 'Der Erste im Raum'} wählt die Spielart und startet.`), btn('Raum verlassen', () => leaveNet(true), 'skip'))];
  if (d) d.replaceChildren(...body); else d = dialog('dLobby', body, { lock: true, label: 'Raum' }); if (had && nr) { nr.focus(); nr.setSelectionRange(9, 9); }
}
// Wer hat welchen Segen gewählt? Es gilt die Mehrheit, bei Gleichstand die frühere Stimme
function showVotes() {
  const d = $('#dBless'); if (!d || !net || S.phase !== 'bless') return; const ps = net.room.players, mark = id => ps.map((p, i) => p.on && p.vote === id ? h('span', { class: 'vote', style: `--own:${pCol(i)}` }, h('i'), who(i)) : null).filter(Boolean);
  (d.classList.contains('reise') ? S.offers.map(id => d.querySelector(`[data-k="${id}"]`)) : [...d.querySelector('.spirits').children]).forEach((c, i) => { c.querySelectorAll('.votes').forEach(x => x.remove()); c.setAttribute('aria-pressed', String(me().vote === S.offers[i])); const l = mark(S.offers[i]); if (l.length) c.append(h('span', { class: 'votes' }, l)); });
  const skip = d.querySelector('.skip'); if (skip) { skip.querySelectorAll('.votes').forEach(x => x.remove()); const l = mark(null); if (l.length) skip.append(h('span', { class: 'votes' }, l)); }
  d.querySelector('.sub').textContent = me().vote === undefined ? 'Stimmt ab: Die Mehrheit entscheidet, bei Gleichstand die frühere Stimme.' : waiting('vote') + '.';
}
function netMenu() {
  dialog('dMenu', [dhead('Menü', 'dMenu'), h('p', {}, 'Raumcode ', h('b', { class: 'code' }, net.room.code)), h('div', { class: 'stack' }, btn('Weiterspielen', shut, 'main'),
    net.you === net.room.host && sureBtn('Run für alle beenden', 'Wirklich für alle beenden?', () => G.NETZ.send({ t: 'lobby' })), sureBtn('Raum verlassen', 'Wirklich verlassen?', () => leaveNet(true)), h('p', { class: 'dim' }, 'Das Spiel läuft im Hintergrund weiter. Wer den Raum verlässt, kann mit dem Code zurückkommen.')), musicRow(), soundRow(), densityRow(), keyList()]);
}
function netEnd(won) {
  const g = S; NAME.frage(g, dialog('dEnd', won ? [h('h2', {}, NAME.sieg(g) || 'Der Wald schweigt'), h('p', {}, NAME.text(g, true) || fallOf(g)), zahlen(g), sage(g, true), h('ul', { class: 'bars' }, bestOf(g))]
    : [h('h2', {}, 'Die Burg ist gefallen'), h('p', {}, NAME.text(g, false) || `Welle ${g.wave} hat das Tor durchbrochen. ${num(g.kills)} Gegner nahmt ihr mit.`), sage(g, false), h('ul', { class: 'bars' }, bestOf(g))], { lock: true, label: won ? 'Sieg' : 'Niederlage' }), won && (() => G.NETZ.send({ t: 'nacht' })),
    h('div', { class: 'stack' }, won && btn('Weiterkämpfen: Endlos', () => G.NETZ.send({ t: 'weiter' }), 'main') || '', btn('Zurück in den Raum', () => G.NETZ.send({ t: 'lobby' }), won ? '' : 'main'), btn('Raum verlassen', () => leaveNet(true))));
}

// ---------- Schleife ----------
let last = 0, acc = 0, slowT = 0;
function phaseChange() {
  const p = S.phase; if (p === prevPhase) return; prevPhase = p; acc = 0;
  if (inSand()) {
    if (p === 'prep') { if (demo) demo.done = true; else if (S.result !== 'stopped') report = { title: 'Welle vorbei', rows: S.lastReport, leak: S.leaked }; }
    render(); return;
  }
  persist(); render(); const g = S; if (p === 'bless' && S.kopf != null && unterwegs()) say(S.kopf ? `Kopfgeld verdient: +${G.REISE.RUHM.kopf} Ruhm.` : 'Das Kopfgeld ist verfallen.', S.kopf ? 'boo' : '');
  if (p !== 'prep' && p !== 'fight') for (const t of G.CHRONIK.nach(g, net ? net.you : undefined)) say(`Neue Tat: ${G.TATEN[t].name}. ${lohn(t)}`, 'boo');
  if (p === 'bless') wait = setTimeout(() => S === g && g.phase === 'bless' && openBless(), 900);
  if (p === 'won' || p === 'lost') { if (p === 'lost' && !net) mem.run = null; store.set(); wait = setTimeout(() => S === g && openEnd(p === 'won'), p === 'lost' && !calmly() || g.nacht === 2 && !g.endless ? 3200 : 1400); if (g.nacht === 2) NAME.benenne(); }
}
function loop(t) {
  requestAnimationFrame(loop);
  const dt = Math.min(.1, (t - last) / 1000 || 0); last = t;
  if (DU.an && screen !== 'title') DU.schritt(dt);
  const run = !net && !DU.an && S.phase === 'fight' && !paused && !modal() && screen !== 'title';
  if (net && !DU.an) netStep(dt); else if (run) { acc += dt * speed; while (acc >= 1 / 60 && S.phase === 'fight') { S.step(1 / 60); acc -= 1 / 60; } }
  dragPulse(dt);
  if (screen !== 'title') titelZeit = 0; else if (V.ready !== false && ++titelZeit > 90 && titelZeit % 20) return; // hinter dem Gemälde der Startansicht: erst vorwärmen, dann fast nichts mehr zeichnen
  burgTreffer(); V.frame(dt); // Effekttempo leitet die Darstellung aus S.time ab
  if (screen === 'title') return;
  if (DU.an) return tickHud(); phaseChange(); tickHud(); vorbauen(t);
  if ((slowT += dt) > .2) { slowT = 0; if (S.phase === 'fight') { demoNums(); if (ui.dmg && sel) { ui.dmg.textContent = num(sel.done || 0); ui.squad.textContent = men(sel); } } }
}

// Ladebild: verschwindet, sobald Fotos und Vorlagen da sind, spätestens nach 15 Sekunden
function loading() {
  const el = $('#load'); if (!el) return;
  const L = window.LOADVIEW, t0 = performance.now(); let photos = !(G.SURF && G.SURF.ready); if (!L) return el.remove();
  if (!photos) Promise.resolve(G.SURF.ready).catch(() => {}).then(() => { photos = true; });
  const tick = () => {
    if (!el.isConnected) return;
    const drawn = V.ready !== false, over = performance.now() - t0 > 15000;
    L.set(L.SCRIPTS + (1 - L.SCRIPTS) * (.6 * (photos ? 1 : G.SURF.progress || 0) + .4 * (drawn ? 1 : V.progress || 0)));
    if ((photos && drawn) || over) L.done(); else setTimeout(tick, 80);
  };
  tick();
}
function fail(text) { const el = $('#load'); if (el) el.remove();  $('#titleBtns').replaceChildren(h('p', { class: 'fail', role: 'alert' }, text)); }
function start(data) {
  const saved = data && (data.run || data.ancestor || data.screen) ? data : store.get();
  mem = { run: typeof saved.run === 'string' ? saved.run : null, ancestor: saved.ancestor && G.CLASSES[saved.ancestor.cls] ? saved.ancestor : null, hints: saved.hints ? 1 : 0, best: +saved.best || 0, bestWellen: +saved.bestWellen || 0, density: DENSITY.some(d => d[0] === saved.density) ? saved.density : null, tempo: merkTempo(saved.tempo) }; speed = mem.tempo; // das gewählte Tempo gilt, bis ihr es ändert
  G.CHRONIK.alt(mem.best || 0); NAME.benenne();
  if (typeof THREE === 'undefined') return fail('Die 3D-Bibliothek three.js konnte nicht geladen werden. Prüft eure Internetverbindung und ladet die Seite neu.');
  if (!G.createView) return fail('Ein Teil der Darstellung (js/view.js) fehlt oder ist fehlerhaft. Bitte die Seite neu laden.');
  const canvas = $('#field');
  try { V = G.createView(canvas, $('#float')); } catch (e) { console.error(e); return fail('Die 3D-Darstellung startet nicht. Vermutlich ist WebGL im Browser ausgeschaltet oder wird nicht unterstützt.'); }
  V.canvasEl = canvas; bindInput(canvas); bindInfo(); applyDensity();
  addEventListener('resize', () => { V.resize(); if (screen !== 'title') render(); else layout(); });
  addEventListener('pagehide', () => { if (screen !== 'title') persist(); });
  V.resize(); showTitle();
  const q = G.WISH, auto = q && (q.has('los') ? 'los' : q.has('weiter') ? 'weiter' : ''); // nach dem Kartenwechsel gleich weiterspielen, beim Neuladen nicht noch einmal
  if (auto) { q.delete(auto); keepWish(String(q)); }
  if (G.DUELL && auto === 'los') { const st = q.get('staerke'); q.delete('staerke'); keepWish(String(q)); DU.neu(st); } else if (G.DUELL && auto === 'weiter') DU.weiter();
  else if (G.DUELL) { /* Karte einer Belagerung: Startansicht zeigen */ }
  else if (auto === 'los') newRun(true); else if (auto && mem.run) resume();
  else if (saved.screen === 'run' && mem.run) resume();
  else if (saved.screen === 'sand' && saved.sand) saved.sand.demo && G.def(saved.sand.demo) ? runDemo(saved.sand.demo) : openSand(saved.sand);
  const raum = (G.WISH && G.WISH.get('raum') || '').toUpperCase(); if (raum && G.NETZ.can) G.NETZ.knows(raum) ? connect(raum) : openOnline(raum);
  requestAnimationFrame(loop); loading();
  G.ui = { get S() { return S; }, get V() { return V; }, get mem() { return mem; }, get DU() { return DU; }, render }; // nur zum Prüfen in der Konsole
}
const hot = window.claude && window.claude.hot;
try { hot && hot.snapshot && hot.snapshot(snapshot); } catch (e) { console.warn(e); }
// erst das Ladebild zeichnen lassen, der Aufbau der Welt blockiert danach kurz
const go = d => {
  let on = false; const run = () => { if (on) return; on = true; Promise.race([G.GLB ? G.GLB.laden : 0, new Promise(r => setTimeout(r, 30000))]).then(() => start(d)); }, soon = () => { requestAnimationFrame(() => setTimeout(run, 30)); setTimeout(run, 400); }; // verdeckte Tabs zeichnen nicht
  if (document.readyState === 'complete') soon(); else { addEventListener('load', soon, { once: true }); setTimeout(soon, 1200); } // sonst fehlt das Bild, solange der Aufbau blockiert
};
if (hot && hot.ready) hot.ready(go); else go((hot && hot.data) || {});
}
