// Oberfläche der Ausrüstung: Abschnitt auf der Truppkarte, Meldung über der Beute. Regeln: js/ausruestung.js, Aktion 'ruesten' in netz-regeln.js
// G.UI_AUSRUESTUNG({ h, btn, S, act, changed, say, nameOf, refOf, eigene, name }) → { karte(u), beute(), marke(u), bild(id) }
G.UI_AUSRUESTUNG = U => {
  const { h, btn } = U, D = d => G.DINGE[G.DING.id(d)], bild = (d, cls) => h('img', { class: cls || '', src: `assets/dinge/${G.DING.id(d)}.webp`, alt: '' });
  const FUER = { nah: 'Nur Nahkämpfer können', fern: 'Nur Schützen können', alle: 'Jeder Trupp kann' }; let offen = null; // Nummer des Trupps, dessen Kammer aufgeklappt ist
  const text = d => (D(d).desc + (G.DING.id(d) === 'a_veteran' && G.DING.zahl(d) ? ` Bisher ${G.DING.zahl(d) * 8} %.` : '')).replace(/ %/g, '\u00a0%');
  function karte(u) {
    const S = U.S(), prep = S.phase === 'prep' && u.owner === S.cur, alle = S.dinge.alle(u.owner); if (!u.ding && (!prep || !alle.length)) return null;
    const auf = prep && offen === u.id, rest = alle.filter(d => d !== u.ding), geht = rest.filter(d => G.DING.passt(d, u.key)), nicht = rest.length - geht.length, traeger = d => U.eigene().find(w => w.ding === d);
    const wechsle = d => U.act('ruesten', [G.refOf(S, u), d], r => { if (r.err) return U.say(r.err, 'bad'); offen = null; U.changed(); });
    return h('div', { class: 'ruest' }, h('div', { class: 'traegt' + (u.ding ? '' : ' leer') }, u.ding ? bild(u.ding) : h('span', { class: 'platz', 'aria-hidden': 'true' }, '+'),
      h('div', {}, h('small', {}, 'Ausrüstung'), h('b', {}, u.ding ? D(u.ding).name : 'Trägt noch nichts'), h('p', {}, u.ding ? text(u.ding) : geht.length ? `${geht.length} ${geht.length > 1 ? 'Stücke passen' : 'Stück passt'} zu diesem Trupp.` : 'Nichts aus eurer Kammer passt zu diesem Trupp.'))),
      prep && (geht.length > 0 || u.ding) && h('div', { class: 'rwahl' }, geht.length > 0 && btn(auf ? 'Schließen' : u.ding ? 'Tauschen' : 'Ausrüsten', () => { offen = auf ? null : u.id; U.zeichne(); const k = document.querySelector('.rwahl'); if (k && !auf) k.scrollIntoView({ block: 'start' }); }, u.ding || auf ? '' : 'main', { 'aria-expanded': String(auf) }), u.ding && btn('Ablegen', () => wechsle(null))),
      auf && h('div', { class: 'kammer' }, geht.map(d => { const w = traeger(d); return h('button', { type: 'button', class: 'stueck', onclick: () => wechsle(d) }, bild(d), h('span', {}, h('b', {}, D(d).name), h('span', {}, text(d)), w && h('small', {}, `Trägt gerade: ${U.nameOf(w.key)}`))); }), nicht > 0 && h('p', { class: 'dim' }, `${nicht} ${nicht > 1 ? 'weitere Stücke passen' : 'weiteres Stück passt'} nicht zu diesem Trupp.`)));
  }
  // Was gerade gefallen ist, steht groß über der Beute. An einem Rechner zu mehreren für jede Seite
  function beute() {
    const S = U.S(), l = S.players.flatMap((p, i) => (U.nur() < 0 || U.nur() === i ? p.neuDing : []).map(d => [d, i])); if (!l.length) return null;
    return h('div', { class: 'erbeutet' + (l.length > 1 ? ' viele' : '') }, l.map(([d, i]) => h('div', { class: 'fall' }, h('span', { class: 'schein' }, bild(d)), h('div', {}, h('small', {}, S.players.length > 1 && U.nur() < 0 ? `Für Seite ${U.name(i)}` : 'Erbeutet'), h('b', {}, D(d).name), h('p', {}, text(d)), h('small', { class: 'fuer' }, FUER[D(d).fuer] + ' es tragen. Tippt den Trupp vor dem nächsten Kampf an.')))));
  }
  return { karte, beute, bild, marke: u => u.ding ? h('span', { class: 'dmarke', title: D(u.ding).name }, bild(u.ding)) : null };
};
