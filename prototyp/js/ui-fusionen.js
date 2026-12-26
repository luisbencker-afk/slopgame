// Fusionsübersicht im Run: Was geht sofort, was fehlt noch, was sperrt der Ahnenbaum (Lehrbriefe, js/reise.js).
// G.UI_FUSIONEN({ h, btn, icon, face, wappen, grund, dialog, dhead, nameOf, S: () => Spiel, eigene: () => Trupps, fort: () => Klassen, die im Run fehlen, waehle(trupp), buch(fusion) }) → { offen(), marke(klasse), frei(fusion) }
G.UI_FUSIONEN = U => {
  const { h, btn, face, wappen, grund, dialog, dhead, nameOf } = U, L = () => G.CFG.FUSION_LVL, und = l => l.map(nameOf).join(' und ');
  const lehr = () => { const S = U.S(), p = S && S.players && S.players[S.cur]; return p && p.lehr; }, fehlt = f => { const l = lehr(); return l ? G.parts(f).filter(k => !l.includes(k)) : []; }, frei = f => !fehlt(f).length;
  const bester = k => U.eigene().filter(u => u.key === k).sort((a, b) => b.lvl - a.lvl)[0];
  // Laden: Mit welchen eurer Trupps ergibt diese Klasse eine freie Fusion? Gold, wenn der Partner schon Stufe 2 hat
  function marke(k) {
    if (!G.CLASSES[k]) return ''; const l = [...new Set(U.eigene().map(u => u.key))].filter(p => G.CLASSES[p] && p !== k && frei(G.fuseKey(k, p))); if (!l.length) return '';
    l.sort((a, b) => bester(b).lvl - bester(a).lvl); const t = 'Freie Fusion mit euren Trupps: ' + l.map(p => `${nameOf(G.fuseKey(k, p))} (mit ${nameOf(p)})`).join(', ');
    return h('span', { class: 'paar' + (bester(l[0]).lvl >= L() ? ' reif' : ''), title: t, role: 'img', 'aria-label': t }, h('b', {}, '+'), l.slice(0, 2).map(p => wappen(p)), l.length > 2 && h('small', {}, `+${l.length - 2}`));
  }
  function offen() {
    const da = new Map(G.CLASS_KEYS.map(k => [k, bester(k)])), fort = U.fort(), alle = Object.keys(G.FUSIONS).map(f => { const p = G.parts(f), hab = p.map(k => da.get(k)); return { f, p, hab, n: hab.filter(Boolean).length, zu: fehlt(f), reif: hab.every(u => u && u.lvl >= L()), weg: p.some(k => fort.includes(k) && !da.get(k)) }; });
    const teil = (x, i) => { const u = x.hab[i], gut = u && u.lvl >= L(); return h('li', { class: gut ? 'gut' : u ? 'halb' : '' }, wappen(x.p[i]), h('span', {}, nameOf(x.p[i]), h('small', { class: x.zu.includes(x.p[i]) ? 'fehlt' : null }, x.zu.includes(x.p[i]) ? 'Lehrbrief fehlt' : gut ? `Stufe ${u.lvl}, bereit` : u ? `Stufe ${u.lvl}, braucht Stufe ${L()}` : 'habt ihr nicht'))); };
    const karte = x => h('button', { type: 'button', class: 'fkarte' + (x.zu.length ? ' zu' : x.reif ? ' reif' : ''), 'data-tip': x.f, onclick: () => x.reif ? U.waehle(x.hab[1]) : U.buch(x.f) }, h('span', { class: 'fbild', style: grund(x.f) }, face(x.f, 128)), h('span', { class: 'ftext' }, h('b', {}, nameOf(x.f)), h('ul', {}, teil(x, 0), teil(x, 1)), x.reif && h('em', {}, x.zu.length ? 'Lehrbrief lernen und verschmelzen' : 'Jetzt verschmelzen')));
    const gruppe = (t, s, l) => l.length > 0 && h('section', {}, h('h3', {}, t, h('small', {}, `${l.length}`)), s && h('p', { class: 'dim' }, s), h('div', { class: 'fgitter' }, l.map(karte)));
    const auf = alle.filter(x => !x.zu.length), nah = x => -x.n * 10 - x.hab.reduce((s, u) => s + (u ? u.lvl : 0), 0), sort = l => l.sort((a, b) => nah(a) - nah(b)), zu = alle.filter(x => x.zu.length), l = lehr();
    dialog('dFusion', [dhead('Eure Fusionen', 'dFusion'), h('p', { class: 'fstand' }, h('b', {}, `${auf.length} von ${alle.length}`), l && zu.length ? ' Fusionen sind frei. Zwei gelernte Klassen dürfen verschmelzen, weitere Lehrbriefe gibt es am Ahnenbaum.' : ' Fusionen sind frei.'),
      l && h('ul', { class: 'gelernt', 'aria-label': 'Lehrbriefe' }, G.CLASS_KEYS.map(k => h('li', { class: l.includes(k) ? '' : 'zu', title: `${nameOf(k)}: ${l.includes(k) ? 'gelernt' : 'Lehrbrief fehlt'}` }, wappen(k), h('span', {}, nameOf(k))))),
      gruppe('Sofort möglich', '', auf.filter(x => x.reif)), gruppe('Bereit, nur der Lehrbrief fehlt', '', zu.filter(x => x.reif)), gruppe('Beide Trupps vorhanden', `Bringt beide auf Stufe ${L()}.`, sort(auf.filter(x => !x.reif && x.n === 2))), gruppe('Ein Trupp fehlt noch', '', sort(auf.filter(x => x.n === 1 && !x.weg))), gruppe('Weitere freie Fusionen', '', auf.filter(x => !x.n && !x.weg)), gruppe('Gesperrt', '', sort(zu.filter(x => !x.reif && !x.weg))),
      h('div', { class: 'stack' }, btn('Fusionsbuch öffnen', () => U.buch()))].filter(Boolean));
  }
  return { offen, marke, frei };
};
