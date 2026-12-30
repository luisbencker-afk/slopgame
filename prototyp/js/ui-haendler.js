// Der Händler auf der Wegekarte: ein eigener Laden über dem ganzen Bild, das Schlachtfeld bleibt verdeckt. Regeln: js/reise.js (angebote, handeln). Aufgerufen aus ui.js
// G.UI_HAENDLER({ ..., S, waren, tafel, los }) → { zeige(), weg() }   zeige() öffnet den Laden oder zeichnet ihn neu, solange S.reise.markt gilt
//  - waren(): Trupps im Angebot als Karten. tafel(u): Karte eines eigenen Trupps. geht(d): Zeile, wer Stück d bekäme. los(): Knopf zum Weiterziehen. seiten(): Seitenwahl im Koop an einem Rechner oder nichts
G.UI_HAENDLER = U => {
  const { h, btn, icon, face, wappen, grund, dialog, nameOf } = U, Z = G.REISE, ART = { segen: 'Segen der Ahnen', fund: 'Fundstück', silber: 'Gefolge', ding: 'Ausrüstung', fluch: 'Geschenk mit Fluch' };
  const GRUSS = ['Seht euch ruhig um. Was hier liegt, hat noch keiner zurückgebracht.', 'Für euch nur das Beste. Der Rest ist auf dem Rückweg verloren gegangen.', 'Fragt nicht, woher ich es habe. Fragt, was es kostet.'];
  const offen = () => document.getElementById('dMarkt');
  const preis = (n, arm) => h('span', { class: 'preis' + (arm ? ' arm' : '') }, n ? [h('img', { src: 'assets/ui/muenze.webp', alt: '' }), String(n)] : 'Umsonst');
  // Eine Zeile: Bild, Name, was es bringt, Preis. Ein Druck kauft
  const zeile = (a, bild, wer, name, text, fluch) => { const arm = U.S().gold < a.preis; return h('button', { type: 'button', class: 'gut ' + a.art + (a.art === 'ding' ? ' r' + G.DING.rang(a.id) : ''), 'data-k': a.k, 'aria-disabled': arm ? 'true' : null, onclick: () => U.kauf(a, name) }, h('img', { class: 'gb', src: bild.startsWith('a_') ? `assets/dinge/${G.DING.bild(bild)}.webp` : `assets/karten/${bild}.jpg`, alt: '' }), h('span', { class: 'gt' }, h('small', {}, wer), h('b', {}, name), h('span', {}, text), a.art === 'ding' && U.geht(a.id), fluch && h('span', { class: 'curse' }, 'Fluch: ' + fluch)), preis(a.preis, arm)); };
  function gut(a) {
    const S = U.S(); if (a.art === 'stein') return zeile(a, 's_burg', 'Steinmetz', 'Mauer flicken', `Die Burg erhält ${Z.MARKT.STEIN} Leben zurück. Einmal je Besuch.`);
    if (a.art === 'boten') return zeile(a, 'w_nebel', 'Falscher Bote', 'Den Boss in die Irre führen', `Er bringt ${Z.NACHSCHUB} Haufen weniger mit. Tilgt eine Rast.`);
    const b = S.blessing(a.id), [gutes, fluch] = b.desc.split(/\s*Fluch:\s*/); if (a.art === 'bann') return zeile(a, a.id, 'Fluch bannen', b.name, `Weg ist: ${fluch} Was der Handel euch brachte, bleibt.`);
    return zeile(a, a.art === 'ding' ? a.id : [b.bild, a.id.split(':')[0], b.g].find(k => U.malt(k)) || 'b_gold', (a.art === 'ding' ? b.source : ART[a.art]) + (b.ghost ? `, ${b.ghost.name}` : ''), b.name, gutes, fluch);
  }
  function inhalt() {
    const S = U.S(), l = S.regeln.angebote(), ware = l.filter(a => ART[a.art]), dienst = l.filter(a => !ART[a.art]), wert = (i, v, t) => h('span', { title: t, 'aria-label': `${t}: ${v}` }, icon(i), h('b', { 'aria-hidden': 'true' }, String(v)));
    const eigene = [...S.bench.filter(Boolean), ...S.units.filter(u => u.owner === S.cur)], sel = U.gewaehlt();
    return [h('div', { class: 'kkopf' }, h('h2', {}, 'Beim Händler'), h('p', { class: 'werte' }, wert('castle', `${Math.ceil(S.castle)}/${S.castleMax}`, 'Burgleben'), wert('coin', S.gold, 'Gold'), wert('medal', S.reise.ruhm, 'Ruhm in diesem Run'))), U.seiten(),
      h('div', { class: 'laden' },
        h('aside', { class: 'wirt' }, h('img', { src: 'assets/karten/s_sold.jpg', alt: '' }), h('p', {}, `„${GRUSS[(S.trail + S.reise.weg.length) % GRUSS.length]}“`)),
        h('section', { class: 'krieger' }, h('h3', {}, 'Ausgebildete Trupps'), U.waren(),
          h('h3', {}, 'Eure Trupps', h('small', {}, `Reserve ${S.bench.filter(Boolean).length} von ${S.bench.length}`)), eigene.length ? h('div', { class: 'eigene' }, eigene.map(u => h('button', { type: 'button', class: 'slot full' + (u === sel ? ' sel' : ''), style: grund(u.key), 'data-tip': u.key + ':' + u.lvl, 'aria-label': `${nameOf(u.key)}, Stufe ${u.lvl}${u.c >= 0 ? ', auf dem Feld' : ', in der Reserve'}`, 'aria-pressed': String(u === sel), onclick: () => U.waehle(u === sel ? null : u) }, face(u.key, 256), wappen(u.key), h('span', { class: 'pips' }, Array.from({ length: u.lvl }, () => h('i')))))) : h('p', { class: 'dim' }, 'Noch steht niemand in eurem Sold.'),
          sel && eigene.includes(sel) && h('div', { class: 'mkarte' }, U.tafel(sel)), dienst.length > 0 && h('h3', {}, 'Dienste'), dienst.length > 0 && h('div', { class: 'dienste' }, dienst.map(gut))),
        h('section', { class: 'theke' }, h('h3', {}, 'Aus der Truhe'), ware.length ? ware.map(gut) : h('p', { class: 'dim' }, 'Alles verkauft.'))),
      h('div', { class: 'mfuss' }, U.los())].filter(Boolean);
  }
  function weg() { const d = offen(); if (d) d.close(); }
  function zeige() {
    if (!U.da()) return weg(); let d = offen(); if (!d) { d = dialog('dMarkt', inhalt(), { lock: true, label: 'Beim Händler', onclose: () => U.da() && zeige() }); return; } // andere Fenster schließen alles; solange ihr hier seid, kommt der Laden wieder
    const alt = [d, ...d.querySelectorAll('.krieger, .theke')].map(e => e.scrollTop), f = document.activeElement, fk = f && d.contains(f) && (f.dataset.k ? `[data-k="${f.dataset.k}"]` : f.getAttribute('aria-label') && `[aria-label="${CSS.escape(f.getAttribute('aria-label'))}"]`);
    d.replaceChildren(...inhalt().flat()); [d, ...d.querySelectorAll('.krieger, .theke')].forEach((e, i) => { e.scrollTop = alt[i] || 0; }); const n = fk && d.querySelector(fk); if (n) n.focus({ preventScroll: true }); else if (f && !f.isConnected) d.focus({ preventScroll: true });
  }
  return { zeige, weg };
};
