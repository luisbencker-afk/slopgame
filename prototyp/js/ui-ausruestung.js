// Oberfläche der Ausrüstung: Abschnitt auf der Truppkarte, Meldung über der Beute. Regeln: js/ausruestung.js, Aktion 'ruesten' in netz-regeln.js
// G.UI_AUSRUESTUNG({ h, btn, S, act, changed, say, nameOf, refOf, eigene, name }) → { karte(u), beute(), marke(u), bild(id) }
G.UI_AUSRUESTUNG = U => {
  const { h, btn } = U, D = d => G.DINGE[G.DING.id(d)], bild = (d, cls) => h('img', { class: cls || '', src: `assets/dinge/${G.DING.bild(d)}.webp`, alt: '' });
  const FUER = { nah: 'Nur Nahkämpfer können', fern: 'Nur Schützen können', alle: 'Jeder Trupp kann' }; const R = d => 'r' + G.DING.rang(d), N = G.DING.name, nachRang = (a, b) => G.DING.rang(b) - G.DING.rang(a); let gehoert = ''; let offen = null; // Nummer des Trupps, dessen Kammer aufgeklappt ist
  const text = d => (G.DING.desc(d) + (G.DING.zahl(d) ? ` Bisher ${G.DING.zahl(d) * G.DING.wert(d)} %.` : '')).replace(/ %/g, '\u00a0%');
  function karte(u) {
    const S = U.S(), prep = S.phase === 'prep' && u.owner === S.cur, alle = S.dinge.alle(u.owner); if (!u.ding && (!prep || !alle.length)) return null;
    const auf = prep && offen === u.id, rest = alle.filter(d => d !== u.ding), geht = rest.filter(d => G.DING.passt(d, u.key)).sort(nachRang), nicht = rest.length - geht.length, traeger = d => U.eigene().find(w => w.ding === d);
    const wechsle = d => U.act('ruesten', [G.refOf(S, u), d], r => { if (r.err) return U.say(r.err, 'bad'); offen = null; U.changed(); });
    return h('div', { class: 'ruest' }, h('div', { class: 'traegt' + (u.ding ? ' ' + R(u.ding) : ' leer') }, u.ding ? bild(u.ding) : h('span', { class: 'platz', 'aria-hidden': 'true' }, '+'),
      h('div', {}, h('small', {}, u.ding ? G.DING.selten(u.ding) : 'Ausrüstung'), h('b', {}, u.ding ? N(u.ding) : 'Trägt noch nichts'), h('p', {}, u.ding ? text(u.ding) : geht.length ? `${geht.length} ${geht.length > 1 ? 'Stücke passen' : 'Stück passt'} zu diesem Trupp.` : 'Nichts aus eurer Kammer passt zu diesem Trupp.'))),
      prep && (geht.length > 0 || u.ding) && h('div', { class: 'rwahl' }, geht.length > 0 && btn(auf ? 'Schließen' : u.ding ? 'Tauschen' : 'Ausrüsten', () => { offen = auf ? null : u.id; U.zeichne(); const k = document.querySelector('.rwahl'); if (k && !auf) k.scrollIntoView({ block: 'start' }); }, u.ding || auf ? '' : 'main', { 'aria-expanded': String(auf) }), u.ding && btn('Ablegen', () => wechsle(null))),
      auf && h('div', { class: 'kammer' }, geht.map(d => { const w = traeger(d); return h('button', { type: 'button', class: 'stueck ' + R(d), onclick: () => wechsle(d) }, bild(d), h('span', {}, h('small', { class: 'art' }, G.DING.selten(d)), h('b', {}, N(d)), h('span', {}, text(d)), w && h('small', {}, `Trägt gerade: ${U.nameOf(w.key)}`))); }), nicht > 0 && h('p', { class: 'dim' }, `${nicht} ${nicht > 1 ? 'weitere Stücke passen' : 'weiteres Stück passt'} nicht zu diesem Trupp.`)));
  }
  // Was gerade gefallen ist, steht groß über der Beute. An einem Rechner zu mehreren für jede Seite
  function beute() {
    const S = U.S(), traegt = (d, i) => [...S.units.filter(u => u.owner === i), ...S.players[i].bench].find(u => u && u.ding === d), l = S.players.flatMap((p, i) => (U.nur() < 0 || U.nur() === i ? p.neuDing : []).map(d => [d, i])); if (!l.length) return null;
    const hoch = Math.max(...l.map(([d]) => G.DING.rang(d))), was = S.wave + '|' + l.join(); if (was !== gehoert) { gehoert = was; if (hoch > 1 && G.KLANG) G.KLANG.signal(hoch > 2 ? 'sieg' : 'schwur'); }
    return h('div', { class: 'erbeutet' + (l.length > 1 ? ' viele' : '') }, l.map(([d, i]) => h('div', { class: 'fall ' + R(d) }, h('span', { class: 'schein' }, bild(d)), h('div', {}, h('small', {}, S.players.length > 1 && U.nur() < 0 ? `Für Seite ${U.name(i)}` : 'Erbeutet', ', ', h('span', { class: 'art' }, G.DING.selten(d))), h('b', {}, N(d)), h('p', {}, text(d)), h('small', { class: 'fuer' }, traegt(d, i) ? `Ersetzt das alte Stück. ${U.nameOf(traegt(d, i).key)} trägt es schon.` : FUER[D(d).fuer] + ' es tragen. Tippt den Trupp vor dem nächsten Kampf an.')))));
  }
  return { karte, beute, bild, marke: u => u.ding ? h('span', { class: 'dmarke ' + R(u.ding), title: N(u.ding) }, bild(u.ding)) : null };
};
