// Oberfläche der Ausrüstung: Abschnitt auf der Truppkarte, Meldung über der Beute, Hinweis, wer ein Stück bekommen hat. Regeln: js/ausruestung.js, Aktion 'ruesten' in netz-regeln.js
// G.UI_AUSRUESTUNG({ h, btn, S, act, changed, say, nameOf, face, eigene, name, oeffne, darf }) → { karte(u), beute(), wahl(d, pick, i), fuer(ids), kurz(d), geht(d), hinweis(), hoehe(), marke(u), bild(id) }
G.UI_AUSRUESTUNG = U => {
  const { h, btn } = U, D = d => G.DINGE[G.DING.id(d)], bild = (d, cls) => h('img', { class: cls || '', src: `assets/dinge/${G.DING.bild(d)}.webp`, alt: '' });
  const R = d => 'r' + G.DING.rang(d), N = G.DING.name, nachRang = (a, b) => G.DING.rang(b) - G.DING.rang(a); let gehoert = ''; let offen = null, lang = false; // offen: Nummer des Trupps, dessen Kammer aufgeklappt ist. lang: Truppkarte zeigt alle Einzelheiten der Waffe
  const text = d => (G.DING.desc(d) + (G.DING.zahl(d) ? ` Bisher ${G.DING.zahl(d) * G.DING.wert(d)} %.` : '')).replace(/ %/g, '\u00a0%');
  const umwelt = d => { const k = G.DING.element(d), e = k && G.ELEMENTE[k]; return e ? h('p', { class: 'umwelt', style: `--el:#${e.farbe.toString(16).padStart(6, '0')}` }, h('b', {}, e.name + ': '), e.umwelt) : null; };
  const art = d => { const k = G.DING.element(d), e = k && G.ELEMENTE[k]; return G.DING.selten(d) + (e ? ', ' + e.name : ''); };
  // Welche Kombos d mit den Waffen der anderen Trupps ergibt, auch mit denen der Mitspieler
  const kombos = (d, ohne) => { const S = U.S(), a = G.DING.element(d), l = new Map(); if (!a) return []; for (const u of [...S.units, ...S.players.flatMap(p => p.bench)]) { if (!u || u === ohne || !u.ding || G.DING.id(u.ding) === G.DING.id(d)) continue; const K = G.kombo(a, G.DING.element(u.ding)); if (K && !l.has(K)) l.set(K, u); } return [...l]; };
  const wer = u => `${U.nameOf(u.key)}, Stufe ${u.lvl}`, traeger = (d, i) => [...U.S().units.filter(u => u.owner === i), ...U.S().players[i].bench].find(u => u && u.ding && G.DING.id(u.ding) === G.DING.id(d));
  // Auf Karten und Tafeln steht nur, was die Waffe besonders macht; alle Zahlen stehen auf der Truppkarte
  const kurz = d => { const k = D(d).kurz, r = G.DING.rang(d); return k && r > 1 ? k[r - 2] : text(d); };
  const seiten = () => U.nur() < 0 ? U.S().players.map((_, i) => i) : [U.nur()];
  // Zeile, wer ein Stück bekommt. u = null: niemand kann es gerade tragen
  const zeile = (u, i, rest) => h('span', { class: 'geht' + (u ? '' : ' wartet') }, u && U.face(u.key, 96), h('span', {}, U.nur() < 0 && `Seite ${U.name(i)}: `, u ? ['Geht an ', h('b', {}, wer(u)), u.c < 0 && ' in der Reserve', rest] : rest || 'Wartet, bis ein passender Trupp da ist'));
  // Vorschau für Stücke, die noch zur Wahl stehen oder beim Händler liegen; dort kauft immer nur einer
  const geht = (d, l = seiten()) => l.map(i => { const z = U.S().dinge.ziel(i, d); return zeile(z.u, i, z.hat ? 'Habt ihr schon, mindestens so gut' : z.alt && `. Legt dafür ab: ${N(z.alt)}, ${G.DING.selten(z.alt)}`); });
  // Waffenwahl nach dem ersten Anführer: die Karten und einmal darunter, wer die Waffe bekäme, auf die man gerade zeigt. Ohne Maus steht es auf jeder Karte, wenn es verschiedene Trupps wären
  const wahl = (d, pick, i) => { const e = G.ELEMENTE[G.DING.element(d)], K = kombos(d); return G.UI.wahlkarte({ cls: 'waffe ' + R(d), bild: `assets/dinge/${G.DING.bild(d)}.webp`, name: N(d), unter: art(d), i, pick, mehr: [h('span', {}, e.umwelt), ...K.map(([k, w]) => h('span', {}, `${k.name} mit ${N(w.ding)}: ${k.desc}`))] }, h('span', { class: 'what' }, kurz(d)), K.length > 0 && h('span', { class: 'kombi' }, `${K.length > 1 ? 'Kombos' : 'Kombo'}: ${K.map(([k]) => k.name).join(', ')}`), h('span', { class: 'fuer1' }, geht(d))); };
  function fuer(l) {
    const ziel = d => seiten().map(i => { const z = U.S().dinge.ziel(i, d); return z.u ? z.u.id : -1; }).join(), eins = l.every(d => ziel(d) === ziel(l[0])), leer = () => eins ? geht(l[0]) : h('span', { class: 'geht wartet' }, h('span', {}, 'Zeigt auf eine Waffe und seht, wer sie bekommt.')), z = h('div', { class: 'fuer' + (eins ? ' eins' : ''), role: 'status' }, leer());
    if (!eins) requestAnimationFrame(() => { const r = z.parentNode && z.parentNode.querySelector('.spirits'); if (!r) return; [...r.children].forEach((k, i) => { const an = () => z.replaceChildren(...geht(l[i])); k.addEventListener('pointerenter', an); k.addEventListener('focus', an); }); r.addEventListener('pointerleave', () => z.replaceChildren(leer())); });
    return z;
  }
  function karte(u) {
    const S = U.S(), prep = S.phase === 'prep' && u.owner === S.cur, alle = S.dinge.alle(u.owner); if (!u.ding && (!prep || !alle.length)) return null;
    const auf = prep && offen === u.id, rest = alle.filter(d => d !== u.ding), geht = rest.filter(d => G.DING.passt(d, u.key)).sort(nachRang), nicht = rest.length - geht.length, traegt = d => U.eigene().find(w => w.ding === d);
    const mehr = () => { lang = !lang; U.zeichne(); const k = document.querySelector('.traegt[role]'); if (k) k.focus({ preventScroll: true }); };
    const wechsle = d => U.act('ruesten', [G.refOf(S, u), d], r => { if (r.err) return U.say(r.err, 'bad'); offen = null; U.changed(); });
    return h('div', { class: 'ruest' }, h('div', { class: 'traegt' + (u.ding ? ' ' + R(u.ding) : ' leer'), ...(u.ding ? { role: 'button', tabindex: 0, 'aria-expanded': String(lang), title: text(u.ding), onclick: mehr, onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); mehr(); } } } : {}) }, u.ding ? bild(u.ding) : h('span', { class: 'platz', 'aria-hidden': 'true' }, '+'),
      h('div', {}, h('b', {}, u.ding ? N(u.ding) : 'Trägt noch nichts'), u.ding && h('small', {}, art(u.ding)), h('p', {}, u.ding ? lang ? text(u.ding) : kurz(u.ding) : geht.length ? `${geht.length} ${geht.length > 1 ? 'Stücke passen' : 'Stück passt'} zu diesem Trupp.` : 'Nichts aus eurer Kammer passt zu diesem Trupp.'), u.ding && lang && umwelt(u.ding), u.ding && kombos(u.ding, u).map(([K, w]) => h('p', { class: 'kombi' }, h('b', {}, `Kombo: ${K.name}`), lang && ` mit ${N(w.ding)}, ${U.nameOf(w.key)}. ${K.desc}`)))),
      prep && (geht.length > 0 || u.ding) && h('div', { class: 'rwahl' }, geht.length > 0 && btn(auf ? 'Schließen' : u.ding ? 'Tauschen' : 'Ausrüsten', () => { offen = auf ? null : u.id; U.zeichne(); const k = document.querySelector('.rwahl'); if (k && !auf) k.scrollIntoView({ block: 'start' }); }, u.ding || auf ? '' : 'main', { 'aria-expanded': String(auf) }), u.ding && btn('Ablegen', () => wechsle(null))),
      auf && h('div', { class: 'kammer' }, geht.map(d => { const w = traegt(d); return h('button', { type: 'button', class: 'stueck ' + R(d), onclick: () => wechsle(d) }, bild(d), h('span', {}, h('b', {}, N(d)), h('small', { class: 'art' }, art(d)), h('span', {}, text(d)), w && h('small', {}, `Trägt gerade: ${U.nameOf(w.key)}`))); }), nicht > 0 && h('p', { class: 'dim' }, `${nicht} ${nicht > 1 ? 'weitere Stücke passen' : 'weiteres Stück passt'} nicht zu diesem Trupp.`)));
  }
  // Was gerade gefallen ist, steht groß über der Beute. An einem Rechner zu mehreren für jede Seite
  function beute() {
    const S = U.S(), l = S.players.flatMap((p, i) => (U.nur() < 0 || U.nur() === i ? p.neuDing : []).map(d => [d, i])); if (!l.length) return null;
    const hoch = Math.max(...l.map(([d]) => G.DING.rang(d))), was = S.wave + '|' + l.join(); if (was !== gehoert) { gehoert = was; if (hoch > 1 && G.KLANG) G.KLANG.signal(hoch > 2 ? 'sieg' : 'schwur'); }
    return h('div', { class: 'erbeutet' + (l.length > 1 ? ' viele' : '') }, l.map(([d, i]) => h('div', { class: 'fall ' + R(d) }, h('span', { class: 'schein' }, bild(d)), h('div', {}, h('b', {}, `Erbeutet: ${N(d)}`), h('p', {}, h('span', { class: 'art' }, art(d) + '. '), kurz(d)), zeile(traeger(d, i), i)))));
  }
  // Hinweis nach dem Nehmen: wer trägt jetzt was. S.zuteilung wird hier geleert; gezeigt wird erst, wenn man auch etwas ändern kann, also nicht unter einem Fenster
  let warte = [], zeigt = [], tafel = null, uhr = 0; const weg = () => { clearTimeout(uhr); if (tafel) tafel.remove(); tafel = null; zeigt = []; };
  function hinweis() {
    const S = U.S(), markt = document.getElementById('dMarkt'), hof = markt || document.getElementById('hud');
    for (const m of S.zuteilung.splice(0)) if (U.nur() < 0 || m.p === U.nur()) warte = [...warte.filter(w => w.p !== m.p || G.DING.id(w.d) !== G.DING.id(m.d)), m];
    if (tafel && tafel.parentNode !== hof) hof.append(tafel); if (tafel && S.phase !== 'prep') for (const b of tafel.querySelectorAll('.btn:not(.x)')) b.remove();
    if (!warte.length || !U.darf() || [...document.querySelectorAll('dialog[open]')].some(d => d !== markt)) return;
    const l = warte.filter(m => S.players[m.p] && S.dinge.alle(m.p).some(d => G.DING.id(d) === G.DING.id(m.d))).slice(-3); warte = []; if (!l.length) return; weg(); // aus einem anderen Run: fällt weg
    tafel = h('div', { id: 'zugeteilt', role: 'status' }, l.map(m => { const u = traeger(m.d, m.p), was = art(m.d); return h('div', { class: 'zeile ' + R(m.d) }, bild(m.d), h('div', {}, h('b', {}, N(m.d)), h('small', {}, U.nur() < 0 && `Seite ${U.name(m.p)}: `, h('span', { class: 'art' }, was)), h('span', {}, u ? ['Trägt jetzt ', h('strong', {}, wer(u)), u.c < 0 && ' in der Reserve'] : 'Wartet, bis ein passender Trupp da ist')),
      u && S.phase === 'prep' && btn('Ändern', () => { weg(); const w = traeger(m.d, m.p) || u; offen = w.id; U.oeffne(w); const k = document.querySelector('.ruest'); if (k) k.scrollIntoView({ block: 'nearest' }); }, '', { 'aria-label': `${N(m.d)}: Trupp oder Stück ändern` })); }), btn(h('span', { 'aria-hidden': 'true' }, '×'), () => { weg(); U.neu(); }, 'x', { 'aria-label': 'Hinweis schließen' }));
    hof.append(tafel); zeigt = l; const aus = () => { if (tafel && tafel.matches(':hover, :focus-within')) uhr = setTimeout(aus, 2500); else { weg(); U.neu(); } }; uhr = setTimeout(aus, 9000);
  }
  return { karte, beute, bild, wahl, fuer, kurz, geht, hinweis, umbau: () => { warte = [...zeigt, ...warte]; weg(); }, hoehe: () => tafel ? tafel.offsetHeight + 8 : 0, marke: u => u.ding ? h('span', { class: 'dmarke ' + R(u.ding), title: N(u.ding) }, bild(u.ding)) : null };
};
