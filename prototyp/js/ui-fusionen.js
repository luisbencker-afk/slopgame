// Fusionsübersicht im Run: Was geht sofort, was fehlt noch.
// G.UI_FUSIONEN({ h, btn, icon, face, wappen, grund, dialog, dhead, nameOf, S: () => Spiel, eigene: () => Trupps, fort: () => Klassen, die im Run fehlen, waehle(trupp), buch(fusion) }) → { offen(), marke(klasse) }
G.UI_FUSIONEN = U => {
  const { h, btn, icon, face, wappen, grund, dialog, dhead, nameOf } = U, L = () => G.CFG.FUSION_LVL, und = l => l.map(nameOf).join(' und ');
  const bester = k => U.eigene().filter(u => u.key === k).sort((a, b) => b.lvl - a.lvl)[0];
  // Laden: Mit welchen eurer Trupps ergibt diese Klasse eine Fusion? Gold, wenn der Partner schon Stufe 2 hat
  function marke(k) {
    if (!G.CLASSES[k]) return ''; const l = [...new Set(U.eigene().map(u => u.key))].filter(p => G.CLASSES[p] && p !== k); if (!l.length) return '';
    l.sort((a, b) => bester(b).lvl - bester(a).lvl); const t = 'Fusion mit euren Trupps: ' + l.map(p => `${nameOf(G.fuseKey(k, p))} (mit ${nameOf(p)})`).join(', ');
    return h('span', { class: 'paar' + (bester(l[0]).lvl >= L() ? ' reif' : ''), title: t, role: 'img', 'aria-label': t }, icon('join'));
  }
  function offen() {
    const da = new Map(G.CLASS_KEYS.map(k => [k, bester(k)])), fort = U.fort(), alle = Object.keys(G.FUSIONS).map(f => { const p = G.parts(f), hab = p.map(k => da.get(k)); return { f, p, hab, n: hab.filter(Boolean).length, reif: hab.every(u => u && u.lvl >= L()), weg: p.some(k => fort.includes(k) && !da.get(k)) }; });
    const teil = (x, i) => { const u = x.hab[i], gut = u && u.lvl >= L(); return h('li', { class: gut ? 'gut' : u ? 'halb' : '' }, wappen(x.p[i]), h('span', {}, nameOf(x.p[i]), h('small', {}, gut ? `Stufe ${u.lvl}, bereit` : u ? `Stufe ${u.lvl}, braucht Stufe ${L()}` : 'habt ihr nicht'))); };
    const karte = x => h('button', { type: 'button', class: 'fkarte' + (x.reif ? ' reif' : ''), 'data-tip': x.f, onclick: () => x.reif ? U.waehle(x.hab[1]) : U.buch(x.f) }, h('span', { class: 'fbild', style: grund(x.f) }, face(x.f, 128)), h('span', { class: 'ftext' }, h('b', {}, nameOf(x.f)), h('ul', {}, teil(x, 0), teil(x, 1)), x.reif && h('em', {}, 'Jetzt verschmelzen')));
    const gruppe = (t, s, l) => l.length > 0 && h('section', {}, h('h3', {}, t, h('small', {}, `${l.length}`)), s && h('p', { class: 'dim' }, s), h('div', { class: 'fgitter' }, l.map(karte)));
    const nah = x => -x.n * 10 - x.hab.reduce((s, u) => s + (u ? u.lvl : 0), 0), sort = l => l.sort((a, b) => nah(a) - nah(b));
    dialog('dFusion', [dhead('Eure Fusionen', 'dFusion'), h('p', { class: 'fstand' }, `Zwei verschiedene Trupps ab Stufe ${L()} verschmelzen.`),
      gruppe('Sofort möglich', '', alle.filter(x => x.reif)), gruppe('Beide Trupps vorhanden', `Bringt beide auf Stufe ${L()}.`, sort(alle.filter(x => !x.reif && x.n === 2))), gruppe('Ein Trupp fehlt noch', '', sort(alle.filter(x => x.n === 1 && !x.weg))), gruppe('Weitere Fusionen', '', alle.filter(x => !x.n && !x.weg)),
      h('div', { class: 'stack' }, btn('Fusionsbuch öffnen', () => U.buch()))].filter(Boolean));
  }
  return { offen, marke };
};
