// Oberfläche zum Rätsel um den Namenlosen (Regeln: namenlos.js, Speicher: chronik.js): der Satz eines Ahnen unter der Sage, die Namenszeile in der Chronik,
// die Frage nach der elften Nacht im Siegesdialog und der Ruf am Ende. Nirgends steht, wie man an die Buchstaben kommt.
{
G.UI_NAME = () => {
  const { h, btn, num } = G.UI, N = () => G.CHRONIK.name, steine = l => h('div', { class: 'namensstein', role: 'img', 'aria-label': 'Ein Name, eingeritzt: ' + l.map(x => x.da ? x.wort : 'unlesbar').join(', ') }, l.map(x => h('span', { class: x.da ? 'da' : 'weg', 'aria-hidden': 'true' }, x.da ? x.wort : '')));
  return {
    satz: k => h('p', { class: 'ahnenwort' }, h('span', { class: 'initial', 'aria-hidden': 'true' }, G.NAME.WORT[G.NAME[k].platz]), h('span', {}, `„${G.NAME[k].satz}“`, h('small', {}, G.GHOSTS[k].name))),
    tafel() {
      const l = N().reihe, worte = l.filter(x => x.satz); return h('section', { class: 'nametafel' + (N().gerufen ? ' ruht' : ''), 'aria-label': 'Der Name' }, steine(l),
        h('p', {}, N().gerufen ? 'Eberhart, der erste Burgherr. Er hat jetzt ein Grab.' : N().voll ? 'Wer einen Namen hat, kann begraben werden.' : 'Hier stand ein Name. Jemand hat ihn ausgekratzt.'),
        worte.length > 0 && h('ul', {}, worte.map(x => h('li', {}, h('img', { src: `assets/karten/${x.ahne}.jpg`, alt: '' }), h('span', {}, `„${x.satz}“`, h('small', {}, G.GHOSTS[x.ahne].name))))));
    },
    tat: () => h('li', { class: 'gekratzt' }, h('span', { class: 'sym', 'aria-hidden': 'true' }), h('span', {}, h('b', {}, 'Ausgekratzt'), h('span', {}, 'Diese Zeile kann niemand mehr lesen.'))),
    sieg: g => g.nacht && !g.endless ? 'Der Name ist gerufen' : '',
    text: (g, won) => !g.nacht || g.endless ? '' : won ? `Eberhart hat die Axt niedergelegt. Elf Nächte, ${num(g.kills)} Gegner, ${Math.ceil(g.castle)} Burgleben übrig.` : 'Der Schatten steht im Burghof, und niemand ruft ihn mehr. Euer Sieg über zehn Wellen bleibt bestehen.',
    // Siegesdialog: Wer den ganzen Namen kennt, wird gefragt. Danach steht dort das Übliche
    frage(g, d, los, stapel) {
      if (stapel) d.append(stapel); if (!los || g.phase !== 'won' || g.nacht || g.endless || !g.heer || !g.bosse || !N().voll) return d;
      const rest = [...d.querySelectorAll(':scope > .will, :scope > .stack')]; for (const r of rest) r.hidden = true;
      const f = h('section', { class: 'elfte' }, h('h3', {}, 'Einer steht noch vor dem Tor'), h('p', {}, N().gerufen ? 'Er hört noch immer auf seinen Namen. Euer Sieg steht fest, wie ihr auch wählt.' : 'Er war die ganze Zeit da. Ihr kennt jetzt seinen Namen. Euer Sieg steht fest, wie ihr auch wählt.'),
        h('div', { class: 'wahl' }, btn('Die elfte Nacht beginnen', los), btn('Ihn stehen lassen', () => { f.remove(); for (const r of rest) r.hidden = false; const b = d.querySelector('.stack .btn'); if (b) b.focus(); }))); rest[0].before(f); return d;
    },
    benenne() { if (!N().gerufen) return; G.GHOSTS.namenlos.name = 'Eberhart'; G.GHOSTS.namenlos.death = 'Schlug den letzten Baum und wurde vergessen.'; G.ENEMIES.schemen.name = 'Eberharts Schatten'; G.ENEMIES.eberhart.name = 'Eberhart'; },
  };
};
// Der letzte Schlag: alle rufen ihn. Liegt über dem Bild, nimmt keine Eingaben an und geht von allein
G.NAMENSRUF = () => {
  const alt = document.getElementById('namensruf'); if (alt) alt.remove(); const d = document.createElement('div'); d.id = 'namensruf'; d.setAttribute('role', 'status'); d.setAttribute('aria-label', 'Eberhart!');
  const w = document.createElement('div'); w.setAttribute('aria-hidden', 'true'); [...G.NAME.WORT].forEach((b, i) => { const s = document.createElement('span'); s.textContent = b; s.style.setProperty('--i', i); w.append(s); }); d.append(w); document.body.append(d); setTimeout(() => d.remove(), 6400);
};
}
