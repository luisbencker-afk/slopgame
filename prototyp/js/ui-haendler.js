// Der Händler auf der Wegekarte: ein eigener Laden über dem ganzen Bild, das Schlachtfeld bleibt verdeckt. Regeln: js/reise.js (angebote, handeln). Aussehen: style-k-wahl.css. Aufgerufen aus ui.js
// G.UI_HAENDLER({ ..., S, waren, tafel, los }) → { zeige(), weg() }   zeige() öffnet den Laden oder zeichnet ihn neu, solange S.reise.markt gilt
//  - waren(): Trupps im Angebot als Karten. tafel(u): Karte eines eigenen Trupps. geht(d): Zeile, wer Stück d bekäme. kurz(d): sein Satz. halten(el): langes Drücken zeigt mehr. los(): Knopf zum Weiterziehen. seiten(): Seitenwahl im Koop an einem Rechner oder nichts
G.UI_HAENDLER = U => {
  const { h, btn, face, dialog, nameOf } = U, Z = G.REISE;
  const GRUSS = ['Seht euch ruhig um. Was hier liegt, hat noch keiner zurückgebracht.', 'Für euch nur das Beste. Der Rest ist auf dem Rückweg verloren gegangen.', 'Fragt nicht, woher ich es habe. Fragt, was es kostet.'];
  const offen = () => document.getElementById('dMarkt'), ROLLT = '.truppen, .theke, .laden, .mkarte';
  // Eine Zeile: Bild, Name, ein Satz, Preis. Ein Druck kauft. voll: ganzer Text beim Zeigen oder langen Drücken
  const zeile = (a, bild, name, text, { fluch, voll, art, extra } = {}) => { const arm = U.S().gold < a.preis; return U.halten(h('button', { type: 'button', class: 'gut ' + a.art + (a.art === 'ding' ? ' r' + G.DING.rang(a.id) : ''), 'data-k': a.k, 'aria-disabled': arm ? 'true' : null, title: voll, onclick: () => U.kauf(a, name) },
    h('img', { class: 'gb', src: bild.startsWith('a_') ? `assets/dinge/${G.DING.bild(bild)}.webp` : `assets/karten/${bild}.jpg`, alt: '' }),
    h('span', { class: 'gt' }, h('b', {}, name), h('span', { class: 'satz' }, art && h('span', { class: 'art' }, art + '. '), text.replace(/ %/g, '\u00a0%')), voll && h('span', { class: 'voll' }, voll), extra, fluch && h('span', { class: 'curse' }, 'Fluch: ' + fluch)),
    h('span', { class: 'preis' + (arm ? ' arm' : '') }, a.preis ? [String(a.preis), h('span', { class: 'nurton' }, ' Gold' + (arm ? ', zu teuer' : ''))] : 'Umsonst'))); };
  function gut(a) {
    const S = U.S(); if (a.art === 'stein') return zeile(a, 's_burg', 'Mauer flicken', `Die Burg bekommt ${Z.MARKT.STEIN} Leben zurück.`);
    if (a.art === 'boten') return zeile(a, 'w_nebel', 'Den Boss in die Irre führen', `Er bringt ${Z.NACHSCHUB} Haufen weniger mit.`);
    const b = S.blessing(a.id), [gutes, fluch] = b.desc.split(/\s*Fluch:\s*/); if (a.art === 'bann') return zeile(a, a.id, `${b.name} bannen`, `Der Fluch verschwindet: ${fluch}`);
    if (a.art === 'ding') { const e = G.DING.element(a.id); return zeile(a, a.id, b.name, U.kurz(a.id), { voll: gutes, art: G.DING.selten(a.id) + (e ? ', ' + G.ELEMENTE[e].name : ''), extra: U.geht(a.id) }); }
    return zeile(a, [b.bild, a.id.split(':')[0], b.g].find(k => U.malt(k)) || 'b_gold', b.name, gutes, { fluch });
  }
  function inhalt() {
    const S = U.S(), l = S.regeln.angebote(), wert = (t, v) => h('span', {}, t + ' ', h('b', {}, String(v)));
    const eigene = [...S.bench.filter(Boolean), ...S.units.filter(u => u.owner === S.cur)], sel = U.gewaehlt();
    return [h('header', { class: 'hkopf' }, h('b', { class: 'etappe', title: `Ruhm in diesem Run: ${S.reise.ruhm}` }, `Etappe ${S.regeln.knoten().z + 1}/${Z.ZEILEN}`), wert('Burg', Math.ceil(S.castle)), wert('Gold', S.gold), wert('Trupps', `${S.fielded()}/${S.cap()}`), btn('Menü', U.menue, 'hmenue')),
      h('div', { class: 'laden' },
        h('section', { class: 'truppen' }, h('h2', {}, 'Beim Händler'), h('p', { class: 'gruss' }, `„${GRUSS[(S.trail + S.reise.weg.length) % GRUSS.length]}“`), U.seiten() || null, h('div', { class: 'stand' }, U.waren()),
          h('h3', {}, 'Eure Trupps', h('small', {}, `Reserve ${S.bench.filter(Boolean).length} von ${S.bench.length}`)), eigene.length ? h('div', { class: 'eigene' }, eigene.map(u => h('button', { type: 'button', class: 'eigen' + (u === sel ? ' sel' : ''), 'data-tip': u.key + ':' + u.lvl, 'aria-label': `${nameOf(u.key)}, Stufe ${u.lvl}${u.c >= 0 ? ', auf dem Feld' : ', in der Reserve'}`, 'aria-pressed': String(u === sel), onclick: () => U.waehle(u === sel ? null : u) }, face(u.key, 256), h('span', { class: 'pips' }, Array.from({ length: u.lvl }, () => h('i')))))) : h('p', { class: 'dim' }, 'Noch steht niemand in eurem Sold.')),
        h('section', { class: 'theke', 'aria-label': 'Ware und Dienste' }, l.length ? l.map(gut) : h('p', { class: 'dim' }, 'Alles verkauft.'))),
      sel && eigene.includes(sel) && h('aside', { class: 'mkarte' }, U.tafel(sel)),
      h('div', { class: 'mfuss' }, U.los())].filter(Boolean);
  }
  function weg() { const d = offen(); if (d) d.close(); }
  function zeige() {
    if (!U.da()) return weg(); let d = offen(); if (!d) { d = dialog('dMarkt', inhalt(), { lock: true, label: 'Beim Händler', onclose: () => U.da() && zeige() }); return; } // andere Fenster schließen alles; solange ihr hier seid, kommt der Laden wieder
    const alt = [d, ...d.querySelectorAll(ROLLT)].map(e => [e.className, e.scrollTop]), f = document.activeElement, fk = f && d.contains(f) && (f.dataset.k ? `[data-k="${f.dataset.k}"]` : f.getAttribute('aria-label') && `[aria-label="${CSS.escape(f.getAttribute('aria-label'))}"]`);
    d.replaceChildren(...inhalt().flat()); for (const e of [d, ...d.querySelectorAll(ROLLT)]) { const s = alt.find(x => x[0] === e.className); e.scrollTop = s ? s[1] : 0; } const n = fk && d.querySelector(fk); if (n) n.focus({ preventScroll: true }); else if (f && !f.isConnected) d.focus({ preventScroll: true });
  }
  return { zeige, weg };
};
