// Oberfläche der Reise (js/reise.js): Wegekarte, Ahnenbaum mit Lehrbriefen und Finsternis. Aufgerufen aus ui.js
// G.UI_REISE({ h, btn, icon, face, dialog, dhead, shut, say, sureBtn, nameOf, foe, S: () => Spiel }) → { karte(waehlen), baum(danach), art(knoten), orte }
G.UI_REISE = U => {
  const { h, btn, icon, face, dialog, dhead, shut, say, sureBtn, nameOf } = U, NS = 'http://www.w3.org/2000/svg', Z = G.REISE, TAU = Math.PI * 2;
  const svg = (t, p, ...k) => { const e = document.createElementNS(NS, t); for (const n in p) e.setAttribute(n, p[n]); e.append(...k); return e; };
  const FARBE = { w_blut: '#c4311f', w_nebel: '#aebcc0', w_flut: '#3f7fae' }, LAND = { wald: '#55683d', winter: '#9fb4bd', sumpf: '#4c5a48', ruinen: '#8a7a64' };
  const nacht = k => G.isNight(k.std + 1), kampf = k => k.art === 'kampf' || k.art === 'elite' || k.art === 'boss', akt = k => U.S().reise.akte[G.aktVon(k.z)], boss = () => G.HEERE[U.S().reise.akte[2].heer].boss;
  const satz = k => ({ markt: 'Er verkauft Fusionen und Trupps auf Stufe 2. Ihr kauft ein und zieht ohne Kampf weiter.', schrein: 'Die Ahnen sprechen. Wählt einen Segen, der den ganzen Run gilt.', lager: 'Heilt die Burg oder drillt einen Trupp. Wer rastet, gibt dem Boss Zeit: Er bringt zwei Haufen mehr mit.', truhe: 'Wählt ein Fundstück, das den ganzen Run wirkt.', frage: U.S().regeln.hat('i1') ? `Hier wartet: ${G.EREIGNISSE[k.e].name}.` : 'Niemand weiß, was hier wartet.' })[k.art];
  const lohn = k => { const r = Z.RUHM; return k.art === 'boss' ? r.boss : k.art === 'elite' ? r.elite : k.w === 'w_blut' ? r.blut : r.kampf; };
  const name = k => k.art === 'boss' ? `Boss: ${G.ENEMIES[boss()].name}` : G.ARTEN[k.art].name;
  const kopf = k => G.KOPFGELD[k.kg].replace('ANZAHL', U.S().regeln.grenze(k.z)); // im Koop gilt die Zahl je Seite

  function zeichne(feld, W, blick, frei, waehle) {
    const S = U.S(), K = G.reiseKarte(S.trail), R = S.reise, SZ = 92, OBEN = 150, n = Z.ZEILEN - 1, H = OBEN + n * SZ + 64; feld.style.height = H + 'px';
    const X = k => k.art === 'boss' ? W / 2 : W * (.13 + k.s * .185 + k.dx), Y = k => k.art === 'boss' ? 82 : OBEN + (n - 1 - k.z) * SZ + 46 + k.dy * SZ, D = [], r = G.mulberry(S.trail + 99), l = Object.values(K.liste), pts = l.map(k => [X(k), Y(k)]);
    const grenze = z => OBEN + (n - z) * SZ, zone = R.akte.map((a, i) => { const y2 = i ? grenze(Z.AKTE[i]) : H, y1 = i < 2 ? grenze(Z.AKTE[i + 1]) : 0; return svg('rect', { x: 0, y: y1, width: W, height: y2 - y1, fill: LAND[a.ort], opacity: .34 }); });
    const platz = y => { const o = [.1, .27, .46, .64, .8].map(f => W * f).map(x => [x, Math.min(...pts.map(p => Math.max(Math.abs(p[0] - x) / 100, Math.abs(p[1] - y) / 45)))]); return (o.find(q => q[1] > 1) || o.sort((a, b) => b[1] - a[1])[0])[0]; }; // freie Stelle für den Namen eines Akts
    for (let i = 0; i < 150; i++) { // Bäume, am Boss dicht und dunkel
      const x = r() * W, y = r() * H, s = .8 + r() * .5, los = r(); if (pts.some(p => Math.hypot(p[0] - x, p[1] - y) < 46) || y < 175 && Math.abs(x - W / 2) < 110) continue; const t = 1 - y / H; if (los > .25 + t * .75) continue; const ort = R.akte[y > grenze(Z.AKTE[1]) ? 0 : y > grenze(Z.AKTE[2]) ? 1 : 2].ort;
      if (ort === 'ruinen' && i % 3) { D.push([y, svg('path', { transform: `translate(${x} ${y}) scale(${s})`, d: i % 2 ? 'M-14 6V-9l4-3v5h5v-8l5-4v9h6v-5l5 3V6zM-8 6V0h5v6zM5 6V0h4v6z' : 'M-6 6v-22l3-4 3 5 3-2v23zM8 6V-4l4 3v7z', fill: t > .75 ? '#2f2c26' : '#5f5646' })]); continue; }
      if (ort === 'sumpf' && i % 2) { D.push([y, svg('path', { transform: `translate(${x} ${y}) scale(${s})`, d: 'M0 6V-16M0-4l-8-9M0-8l7-9M-8-13l-5-1M7-17l1-6M-14 8q5-3 10 0t10 0t10 0', fill: 'none', stroke: t > .75 ? '#1d2620' : '#3b4334', 'stroke-width': 2.4, 'stroke-linecap': 'round' })]); continue; }
      D.push([y, svg('g', { transform: `translate(${x} ${y}) scale(${s})` }, svg('path', { d: 'M0-26C7-17 9-12 12-4H5l8 9h-10v7h-6v-7h-10l8-9h-7C-9-12-7-17 0-26z', fill: ort === 'winter' ? '#6f8a93' : t > .8 ? '#1b2a22' : t > .55 ? '#3f4f34' : '#5f6d3e' }), svg('path', { d: 'M0-26C7-17 9-12 12-4H5l8 9H0z', fill: ort === 'winter' ? '#f4fafc99' : '#0003' }))]);
    }
    const war = new Set(R.weg.map((w, i) => R.weg[i - 1] + '>' + w)), wege = K.kant.map(([a, b]) => { const p = K.liste[a], q = K.liste[b], w = war.has(a + '>' + b), g = a === R.pos && frei.includes(b); return svg('path', { d: `M${X(p)} ${Y(p)}C${X(p)} ${Y(p) - 36} ${X(q)} ${Y(q) + 36} ${X(q)} ${Y(q)}`, fill: 'none', stroke: w ? '#5d1206' : g ? '#a32a1c' : '#4a3318', 'stroke-width': w ? 6 : g ? 5 : 3, 'stroke-dasharray': w ? 'none' : '9 7', opacity: w || g ? 1 : .6 }); });
    feld.replaceChildren(svg('svg', { 'aria-hidden': 'true' }, ...zone, ...D.sort((a, b) => a[0] - b[0]).map(d => d[1]), ...wege),
      ...R.akte.map((a, i) => h('span', { class: 'akt', style: `left:${platz((i ? grenze(Z.AKTE[i]) : H) - 20)}px;top:${(i ? grenze(Z.AKTE[i]) : H) - 34}px` }, `Akt ${i + 1}: ${G.ORTE[a.ort].name}`)),
      ...l.map(k => { const besucht = R.weg.includes(k.id), f = frei.includes(k.id), zusatz = [k.w && G.WEGE[k.w].name, nacht(k) && kampf(k) && 'Nacht', k.kg && 'Kopfgeld'].filter(Boolean);
        return h('button', { type: 'button', class: `kn ${k.art} ${k.id === R.pos ? 'hier' : besucht ? 'war' : f ? 'frei' : 'zu'}${blick === k.id ? ' blick' : ''}`, 'data-k': k.id, style: `left:${X(k)}px;top:${Y(k)}px${k.art === 'boss' ? `;background-image:url(assets/karten/${boss()}.jpg)` : ''}`, title: [name(k), ...zusatz].join(', '), 'aria-label': `Etappe ${k.z + 1}: ${[name(k), ...zusatz].join(', ')}${k.id === R.pos ? ', hier seid ihr' : besucht ? ', besucht' : f ? ', erreichbar' : ''}`, onclick: () => waehle(k.id) },
          k.art !== 'boss' && icon('k_' + k.art), k.w && h('i', { style: `background:${FARBE[k.w]}` }), nacht(k) && kampf(k) && k.art !== 'boss' && h('i', { class: 'mond' }), k.kg && h('i', { class: 'kopf' }, '!')); }),
      ...l.filter(k => frei.includes(k.id) && k.art !== 'boss').map(k => h('span', { class: 'schild', style: `left:${X(k)}px;top:${Y(k) + 29}px` }, k.w ? G.WEGE[k.w].name : G.ARTEN[k.art].name)));
    return Y(K.liste[R.pos]);
  }
  // Was an einem Knoten wartet
  function tafel(k, frei, ziehe) {
    const S = U.S(), R = S.reise, a = akt(k), H = G.HEERE[a.heer], war = R.weg.includes(k.id), wellen = kampf(k) ? Object.keys(H.waves[Math.min(G.CFG.WAVES, k.z + 1) - 1] || {}).filter(e => G.ENEMIES[e]).slice(0, 5) : [];
    return [h('h3', {}, name(k)), h('p', { class: 'dim' }, `Etappe ${k.z + 1} von ${Z.ZEILEN}, ${G.ORTE[a.ort].name}${kampf(k) ? ', ' + G.DAYTIME[k.std] : ''}`), satz(k) && h('p', {}, satz(k)),
      wellen.length > 0 && h('ul', { class: 'gegner', 'aria-label': 'Gegner' }, wellen.map(e => h('li', {}, face(e, 128), h('span', {}, G.ENEMIES[e].name)))),
      k.art === 'elite' && h('p', {}, h('b', {}, 'Stärkerer Kampf. '), `Ein Wurzelkoloss mehr und zähere Gegner. Dafür ${Z.ELITE.GOLD} Gold extra und ein Fundstück oder Gefangene.`), k.art === 'boss' && h('p', {}, G.HEERE[R.akte[2].heer].desc, R.rast > 0 && ` Ihr habt ${R.rast}-mal gerastet, er bringt ${R.rast * Z.NACHSCHUB} Haufen mehr mit.`),
      k.w && h('p', {}, h('b', {}, G.WEGE[k.w].name + ': '), G.WEGE[k.w].kurz), nacht(k) && kampf(k) && h('p', {}, h('b', {}, 'Nacht: '), `Licht wirkt doppelt, Gegner sind etwas schneller, ${Z.NACHT.GOLD} Gold extra.`), k.kg && h('p', {}, h('b', {}, `Kopfgeld, ${Z.RUHM.kopf} Ruhm: `), kopf(k)),
      kampf(k) && h('p', { class: 'ruhm' }, `Sieg: ${lohn(k)} Ruhm`), G.KOOP && G.aktVon(k.z) !== G.aktVon(+R.pos.split('_')[1]) && frei.includes(k.id) && h('p', { class: 'hinweis' }, `Ein neuer Akt beginnt. Das Spiel lädt kurz ${G.ORTE[a.ort].name}, eure Trupps kommen mit.`),
      frei.includes(k.id) ? btn('Dorthin ziehen', () => ziehe(k.id), 'main') : h('p', { class: 'dim' }, k.id === R.pos ? 'Hier seid ihr.' : war ? 'Hier wart ihr schon.' : frei.length ? 'Von hier aus nicht erreichbar.' : '')].filter(Boolean);
  }
  // waehle(id): die Gruppe steht vor der Wahl; ohne sie ist die Karte nur zum Nachsehen
  function karte(waehle) {
    const S = U.S(), K = G.reiseKarte(S.trail), frei = waehle ? [...S.offers] : [], feld = h('div', { class: 'feld' }), rolle = h('div', { class: 'rolle', tabindex: 0, 'aria-label': 'Wegekarte' }, feld), seite = h('div', { class: 'ktafel', 'aria-live': 'polite' }); let blick = frei.length === 1 ? frei[0] : waehle ? null : S.reise.pos;
    const zeige = () => { const y = zeichne(feld, feld.clientWidth || 600, blick, frei, id => { blick = id; zeige(); const e = feld.querySelector(`[data-k="${id}"]`); if (e) e.focus({ preventScroll: true }); }); seite.replaceChildren(...(blick ? tafel(K.liste[blick], frei, waehle) : [h('h3', {}, 'Wohin zieht ihr?'), h('p', {}, 'Rot umrandete Orte könnt ihr als Nächstes erreichen. Tippt einen an, um zu sehen, was dort wartet.')])); if (d.stimmen) d.stimmen(); return y; };
    const d = dialog(waehle ? 'dBless' : 'dKarte', [waehle ? h('h2', {}, 'Welcher Weg führt weiter?') : dhead('Wegekarte', 'dKarte'), waehle && h('p', { class: 'sub' }, `Burg ${Math.ceil(S.castle)} von ${S.castleMax}, ${S.players[S.cur].gold} Gold, ${S.reise.ruhm} Ruhm in diesem Run`), h('div', { class: 'brett' }, rolle, seite)].filter(Boolean), { lock: !!waehle, label: 'Wegekarte', onclose: () => removeEventListener('resize', zeige) });
    d.classList.add('reise'); addEventListener('resize', zeige); const y = zeige(); rolle.scrollTop = y - rolle.clientHeight * .72; return d;
  }

  // ---------- Ahnenbaum ----------
  const AST = [['balduin', 'Hält die Burg am Leben.'], ['knut', 'Weiß, wo das Gold liegt.'], ['isolde', 'Sieht den Weg voraus.']];
  function baum(danach) {
    const B = G.CHRONIK.baum, box = h('div', { class: 'ahnenbaum' }), knopf = (k, wo) => { const f = G.BAUM[k], da = B.hat(k), o = B.offen(k); return h('button', { type: 'button', class: `frucht ${wo}${da ? ' da' : o && B.stand.ruhm >= f.kost ? ' gut' : ''}`, 'data-f': k, 'aria-pressed': String(da), 'aria-disabled': !da && !(o && B.stand.ruhm >= f.kost) ? 'true' : null, onclick: () => { if (da) return; if (!o) return say('Erst eine Fähigkeit darunter lernen.', 'bad'); if (!B.lerne(k)) return say(`Dafür braucht ihr ${f.kost} Ruhm.`, 'bad'); male(`[data-f="${k}"]`); } }, h('b', {}, f.name), h('small', {}, f.desc), h('em', {}, da ? 'Gelernt' : `${f.kost} Ruhm${o ? '' : ', noch gesperrt'}`)); };
    const male = fokus => {
      const q = B.stand, offen = Object.keys(G.FUSIONS).filter(f => G.parts(f).every(k => q.lehr.includes(k))), frei = new Set(G.CHRONIK.schwuere()), n = q.finster;
      box.replaceChildren(...[h('p', { class: 'ruhmstand' }, h('b', {}, `${q.ruhm} Ruhm`), 'Ruhm bringt jeder Kampf auf der Wegekarte, auch wenn die Burg fällt. Was ihr lernt, gilt ab dem nächsten Run.'),
        h('div', { class: 'aeste' }, AST.map(([a, t]) => { const k = a === 'balduin' ? 'b' : a === 'knut' ? 'k' : 'i'; return h('div', { class: 'ast' }, knopf(k + 5, 'w'), knopf(k + 4, 'w'), knopf(k + 2, ''), knopf(k + 3, ''), knopf(k + 1, 'w'), h('div', { class: 'ahn w' }, h('img', { src: `assets/karten/${a}.jpg`, alt: '' }), h('div', {}, h('h3', {}, G.GHOSTS[a].name), h('p', {}, t)))); })),
        h('h3', {}, 'Schwüre am Baum'), h('p', { class: 'dim' }, 'Sie reifen durch Taten in der Chronik. Vor jedem Run wählt ihr einen davon.'), h('ul', { class: 'schwuere' }, Object.keys(G.SCHWUERE).map(k => h('li', { class: frei.has(k) ? 'da' : '' }, h('img', { src: `assets/karten/${k}.jpg`, alt: '' }), h('span', {}, frei.has(k) ? G.SCHWUERE[k].name : 'Noch unreif')))),
        h('h3', {}, 'Lehrbriefe'), h('p', {}, `Zwei gelernte Klassen dürfen verschmelzen. ${offen.length} von ${Object.keys(G.FUSIONS).length} Fusionen sind frei${q.lehr.length < G.CLASS_KEYS.length ? `, der nächste Lehrbrief bringt ${q.lehr.length} dazu` : ''}.`),
        h('div', { class: 'briefe' }, G.CLASS_KEYS.map(k => { const da = q.lehr.includes(k); return h('button', { type: 'button', class: 'brief' + (da ? ' da' : ''), 'data-l': k, 'aria-pressed': String(da), 'aria-disabled': !da && q.ruhm < Z.LEHR ? 'true' : null, onclick: () => { if (da) return; if (!B.lehre(k)) return say(`Dafür braucht ihr ${Z.LEHR} Ruhm.`, 'bad'); male(`[data-l="${k}"]`); } }, face(k, 128), h('b', {}, nameOf(k)), h('small', {}, da ? 'Gelernt' : `${Z.LEHR} Ruhm`)); })),
        h('h3', {}, 'Finsternis'), n ? h('div', { class: 'finster' }, h('div', { class: 'pick', role: 'group', 'aria-label': 'Stufe der Finsternis' }, Array.from({ length: n + 1 }, (_, i) => btn(i ? 'Stufe ' + i : 'Keine', () => { B.stufe = i; male(`[data-n="${i}"]`); }, '', { 'data-n': i, 'aria-pressed': String(B.stufe === i) }))), B.stufe ? h('ul', {}, G.FINSTER.slice(0, B.stufe).map(t => h('li', {}, t)), h('li', { class: 'ruhm' }, `Dafür ${Math.round(B.stufe * Z.FINSTER_RUHM * 100)} % mehr Ruhm.`)) : h('p', { class: 'dim' }, 'Jede Stufe macht den Run schwerer und bringt mehr Ruhm.')) : h('p', { class: 'dim' }, 'Gewinnt einen Run, dann öffnet sich die erste Stufe: schwerere Gegner, mehr Ruhm.'),
        h('div', { class: 'stack' }, btn('Fertig', () => shut(), 'main'), q.baum.length > 0 && sureBtn('Fähigkeiten zurückgeben', 'Alle zurückgeben? Ihr bekommt den Ruhm wieder.', () => { B.verteile(); male(); }), sureBtn('Neu anfangen', 'Wirklich? Ruhm, Fähigkeiten und Lehrbriefe sind dann weg.', () => { B.vonVorn(); male(); }))]);
      if (fokus) { const e = box.querySelector(fokus); if (e) e.focus({ preventScroll: true }); }
    };
    male(); const d = dialog('dBaum', [dhead('Ahnenbaum', 'dBaum'), box], { label: 'Ahnenbaum', onclose: danach }); d.scrollTop = 0; return d;
  }
  return { karte, baum, kopf, nacht, name };
};
