// Oberfläche der Reise (js/reise.js): Wegekarte, Ahnenbaum mit Lehrbriefen und Finsternis. Aufgerufen aus ui.js
// G.UI_REISE({ h, btn, icon, face, dialog, dhead, shut, say, sureBtn, nameOf, foe, S: () => Spiel }) → { karte(waehlen), baum(danach), art(knoten), orte }
G.UI_REISE = U => {
  const { h, btn, icon, face, dialog, dhead, shut, say, sureBtn, nameOf } = U, NS = 'http://www.w3.org/2000/svg', Z = G.REISE;
  const svg = (t, p, ...k) => { const e = document.createElementNS(NS, t); for (const n in p) e.setAttribute(n, p[n]); e.append(...k); return e; };
  const FARBE = { w_blut: '#c4311f', w_nebel: '#aebcc0', w_flut: '#3f7fae' };
  const nacht = k => G.isNight(k.std + 1), kampf = k => k.art === 'kampf' || k.art === 'elite' || k.art === 'boss', akt = k => U.S().reise.akte[G.aktVon(k.z)], boss = () => G.HEERE[U.S().reise.akte[2].heer].boss;
  const satz = k => ({ markt: 'Ausgebildete Trupps und Fusionen, die der Laden vor dem Kampf kaum hat, dazu Segen und Fundstücke. Er nimmt euch gegen Gold auch einen Fluch ab. Ihr zieht ohne Kampf weiter.', schrein: 'Die Ahnen sprechen. Wählt einen Segen, der den ganzen Run gilt.', lager: 'Heilt die Burg oder drillt einen Trupp. Wer rastet, gibt dem Boss Zeit: Er bringt zwei Haufen mehr mit.', truhe: 'Ein Fundstück, das den ganzen Run wirkt, und mit Glück eine Waffe der Elemente.', frage: U.S().regeln.hat('i1') ? `Hier wartet: ${G.EREIGNISSE[U.S().regeln.ereignis(k)].name}.` : 'Niemand weiß, was hier wartet.' })[k.art];
  const lohn = k => { const r = Z.RUHM; return k.art === 'boss' ? r.boss : k.art === 'elite' ? r.elite : k.w === 'w_blut' ? r.blut : r.kampf; };
  const name = k => k.art === 'boss' ? `Boss: ${G.ENEMIES[boss()].name}` : G.ARTEN[k.art].name;
  const kopf = k => G.KOPFGELD[k.kg].replace('ANZAHL', U.S().regeln.grenze(k.z)); // im Koop gilt die Zahl je Seite

  function zeichne(feld, W, blick, frei, waehle) {
    const S = U.S(), K = G.reiseKarte(S.trail, S.reise.alt), R = S.reise, SZ = 92, OBEN = 150, n = Z.ZEILEN - 1, H = OBEN + n * SZ + 64; feld.style.height = H + 'px';
    const X = k => k.art === 'boss' ? W / 2 : W * (.13 + k.s * .185 + k.dx), Y = k => k.art === 'boss' ? 86 : OBEN + (n - 1 - k.z) * SZ + 46 + k.dy * SZ, l = Object.values(K.liste), pts = l.map(k => [X(k), Y(k)]);
    const grenze = z => OBEN + (n - z) * SZ;
    const platz = y => { const o = [.1, .27, .46, .64, .8].map(f => W * f).map(x => [Math.max(86, Math.min(W - 86, x)), Math.min(...pts.map(p => Math.max(Math.abs(p[0] - x) / 100, Math.abs(p[1] - y) / 45)))]); return (o.find(q => q[1] > 1) || o.sort((a, b) => b[1] - a[1])[0])[0]; }; // freie Stelle für den Namen eines Akts
    // Gemälde (js/karte-bild.js); bis es fertig ist, bleibt das alte Bild oder der schlichte Grund stehen
    const land = feld.land || (feld.land = h('img', { class: 'land', alt: '' })), id = [S.trail, W, H].join(); if (land.dataset.id !== id) { land.dataset.id = id; clearTimeout(feld.uhr); feld.uhr = setTimeout(() => G.KARTENBILD({ W, H, samen: S.trail, orte: R.akte.map(a => a.ort), grenzen: [grenze(Z.AKTE[1]), grenze(Z.AKTE[2])] }).then(u => { if (u && land.dataset.id === id) land.src = u; }), land.src ? 300 : 30); }
    const war = new Set(R.weg.map((w, i) => R.weg[i - 1] + '>' + w)), wege = K.kant.flatMap(([a, b]) => { const p = K.liste[a], q = K.liste[b], w = war.has(a + '>' + b), g = a === R.pos && frei.includes(b), d = `M${X(p)} ${Y(p)}C${X(p)} ${Y(p) - 36} ${X(q)} ${Y(q) + 36} ${X(q)} ${Y(q)}`; return [svg('path', { d, class: 'saum' + (w ? ' w' : g ? ' g' : '') }), svg('path', { d, class: 'spur' + (w ? ' w' : g ? ' g' : '') })]; });
    feld.replaceChildren(land, svg('svg', { 'aria-hidden': 'true' }, ...wege),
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
      k.art === 'elite' && h('p', {}, h('b', {}, S.regeln.anfuehrer(k) + ' '), `führt sie an. Dafür ${Z.ELITE.GOLD} Gold extra, ein Fundstück oder Gefangene${S.reise.element ? ' und mit Glück eine Waffe der Elemente' : ' und eine von drei Waffen der Elemente nach eurer Wahl'}.`), k.art === 'elite' && h('ul', { class: 'zeichen' }, S.regeln.zeichen(k).map(z => h('li', {}, h('b', {}, G.ZEICHEN[z].name), h('span', {}, G.ZEICHEN[z].desc)))), k.art === 'boss' && h('p', {}, G.HEERE[R.akte[2].heer].desc, R.rast > 0 && ` Ihr habt ${R.rast}-mal gerastet, er bringt ${R.rast * Z.NACHSCHUB} Haufen mehr mit.`),
      k.w && h('p', {}, h('b', {}, G.WEGE[k.w].name + ': '), G.WEGE[k.w].kurz), nacht(k) && kampf(k) && h('p', {}, h('b', {}, 'Nacht: '), `Licht wirkt doppelt, Gegner sind etwas schneller, ${Z.NACHT.GOLD} Gold extra.`), k.kg && h('p', {}, h('b', {}, `Kopfgeld, ${Z.RUHM.kopf} Ruhm: `), kopf(k)),
      kampf(k) && h('p', { class: 'ruhm' }, `Sieg: ${lohn(k)} Ruhm`), G.KOOP && kampf(k) && a.karte !== G.MAPSEED && frei.includes(k.id) && h('p', { class: 'hinweis' }, `Ein neuer Akt beginnt: ${G.ORTE[a.ort].name}. Eure Trupps kommen mit.`),
      frei.includes(k.id) ? btn('Dorthin ziehen', () => ziehe(k.id), 'main') : h('p', { class: 'dim' }, k.id === R.pos ? 'Hier seid ihr.' : war ? 'Hier wart ihr schon.' : frei.length ? 'Von hier aus nicht erreichbar.' : '')].filter(Boolean);
  }
  // waehle(id): die Gruppe steht vor der Wahl; ohne sie ist die Karte nur zum Nachsehen
  function karte(waehle) {
    const S = U.S(), K = G.reiseKarte(S.trail, S.reise.alt), frei = waehle ? [...S.offers] : [], feld = h('div', { class: 'feld' }), rolle = h('div', { class: 'rolle', tabindex: 0, 'aria-label': 'Wegekarte' }, feld), seite = h('div', { class: 'ktafel', 'aria-live': 'polite' }); let blick = frei.length === 1 ? frei[0] : null;
    // Die Tafel hängt an der gewählten Station, auf dem Handy liegt sie unter der Karte
    const haenge = () => {
      const e = blick && feld.querySelector(`[data-k="${blick}"]`), schmal = innerWidth <= 860; seite.hidden = !e; if (schmal) { seite.style.cssText = ''; brett.append(seite); return; } feld.append(seite); if (!e) return;
      const w = seite.offsetWidth, hh = seite.offsetHeight, x = e.offsetLeft, y = e.offsetTop, ab = e.offsetWidth / 2 + 16, rechts = x + ab + w + 8 <= feld.clientWidth, o = rolle.scrollTop; seite.classList.toggle('links', !rechts);
      const top = Math.max(o + 10, Math.min(o + rolle.clientHeight - hh - 10, y - 64)); seite.style.cssText = `left:${rechts ? x + ab : Math.max(8, x - ab - w)}px;top:${top}px;--zeig:${Math.max(14, Math.min(hh - 30, y - top - 10))}px`;
    };
    const zeige = () => { const y = zeichne(feld, feld.clientWidth || 600, blick, frei, id => { blick = id; zeige(); const e = feld.querySelector(`[data-k="${id}"]`); if (e) e.focus({ preventScroll: true }); }); seite.replaceChildren(...(blick ? [btn(icon('close'), () => { blick = null; zeige(); }, 'x', { 'aria-label': 'Tafel schließen' }), ...tafel(K.liste[blick], frei, waehle)] : [])); haenge(); if (d.stimmen) d.stimmen(); return y; };
    const wert = (i, v, t) => h('span', { title: t, 'aria-label': `${t}: ${v}` }, icon(i), h('b', { 'aria-hidden': 'true' }, String(v)));
    const brett = h('div', { class: 'brett' }, rolle), d = dialog(waehle ? 'dBless' : 'dKarte', [waehle ? h('div', { class: 'kkopf' }, h('h2', {}, 'Wohin zieht ihr?'), h('p', { class: 'werte' }, wert('castle', `${Math.ceil(S.castle)}/${S.castleMax}`, 'Burgleben'), wert('coin', S.players[S.cur].gold, 'Gold'), wert('medal', S.reise.ruhm, 'Ruhm in diesem Run'))) : dhead('Wegekarte', 'dKarte'), brett], { lock: !!waehle, label: 'Wegekarte', onclose: () => removeEventListener('resize', zeige) });
    feld.addEventListener('click', e => { if (blick && !e.target.closest('button, .ktafel')) { blick = null; zeige(); } });
    d.classList.add('reise'); addEventListener('resize', zeige); const y = zeige(); rolle.scrollTop = y - rolle.clientHeight * .72; haenge(); return d;
  }

  // Die Gruppe wandert auf der offenen Karte zur gewählten Station, danach geht es weiter
  function zieh(id, fertig) {
    const S = U.S(), feld = document.querySelector('#dBless .feld'), a = feld && feld.querySelector(`[data-k="${S.reise.pos}"]`), b = feld && feld.querySelector(`[data-k="${id}"]`); if (!a || !b) return fertig();
    feld.closest('dialog').classList.add('zieht'); document.body.style.setProperty('--karte', feld.land && feld.land.src ? `url(${feld.land.src})` : 'none'); if (matchMedia('(prefers-reduced-motion: reduce)').matches) return fertig();
    const f = h('span', { class: 'zug' }, icon('men')); feld.append(f); const p = svg('path', { d: `M${a.offsetLeft} ${a.offsetTop}C${a.offsetLeft} ${a.offsetTop - 36} ${b.offsetLeft} ${b.offsetTop + 36} ${b.offsetLeft} ${b.offsetTop}` }), l = p.getTotalLength(), t0 = performance.now(), D = 750;
    const schritt = () => { const t = Math.min(1, (performance.now() - t0) / D), e = t * t * (3 - 2 * t), q = p.getPointAtLength(l * e); f.style.left = q.x + 'px'; f.style.top = q.y - Math.abs(Math.sin(t * Math.PI * 5)) * 5 + 'px'; if (t < 1 && f.isConnected) setTimeout(schritt, 16); else fertig(); }; schritt();
  }

  // ---------- Ahnenbaum ----------
  const AST = [['balduin', 'b', 'Hält die Burg am Leben.'], ['knut', 'k', 'Weiß, wo das Gold liegt.'], ['isolde', 'i', 'Sieht den Weg voraus.'], ['kunibert', 'h', 'Macht eure Nahkämpfer hart.'], ['mechthild', 'm', 'Führt Schützen und Befehle.'], ['walburga', 'w', 'Holt zurück, was fällt.']];
  function baum(danach) {
    const B = G.CHRONIK.baum, box = h('div', { class: 'ahnenbaum' }), alle = Object.keys(G.BAUM);
    // Ein Platz am Ast zeigt immer den nächsten Rang, der noch zu lernen ist
    const knopf = (k, wo) => {
      const l = alle.filter(x => G.BAUM[x].stamm === k), n = l.filter(B.hat).length, voll = n === l.length, id = voll ? l[n - 1] : l[n], f = G.BAUM[id], o = voll || B.offen(id), reicht = o && B.stand.ruhm >= f.kost;
      return h('button', { type: 'button', class: `frucht ${wo}${voll ? ' da' : reicht ? ' kaufbar' : ''}${o ? '' : ' zu'}`, 'data-f': k, 'aria-pressed': String(voll), 'aria-disabled': !voll && !reicht ? 'true' : null, onclick: () => { if (voll) return; if (!o) return say('Erst eine Fähigkeit darunter lernen.', 'bad'); if (!B.lerne(id)) return say(`Dafür braucht ihr ${f.kost} Ruhm.`, 'bad'); male(`[data-f="${k}"]`); } },
        h('b', {}, f.name), l.length > 1 && h('span', { class: 'raenge', role: 'img', 'aria-label': `${n} von ${l.length} Rängen` }, l.map((_, r) => h('i', { class: r < n ? 'an' : '' }))), h('small', {}, f.desc), h('em', {}, voll ? 'Gelernt' : `${n ? `Rang ${n + 1}: ` : ''}${f.kost} Ruhm${o ? '' : ', noch gesperrt'}`));
    };
    const male = fokus => {
      const q = B.stand, offen = Object.keys(G.FUSIONS).filter(f => G.parts(f).every(k => q.lehr.includes(k))), frei = new Set(G.CHRONIK.schwuere()), n = q.finster;
      box.replaceChildren(...[h('p', { class: 'ruhmstand' }, h('b', {}, `${Math.max(0, q.ruhm)} Ruhm`), h('span', { class: 'reif' }, `${q.baum.length} von ${alle.length} Rängen gelernt`), 'Ruhm bringt jeder Kampf auf der Wegekarte, auch wenn die Burg fällt. Fähigkeiten gelten ab dem nächsten Run. Lehrbriefe könnt ihr auch mitten im Run lernen, auf der Karte eines Trupps der Stufe 2.'),
        h('div', { class: 'aeste' }, AST.map(([a, k, t]) => { const l = alle.filter(x => G.BAUM[x].ast === a); return h('div', { class: 'ast' }, knopf(k + 8, 'w krone'), knopf(k + 7, 'w'), knopf(k + 5, ''), knopf(k + 6, ''), knopf(k + 4, 'w'), knopf(k + 2, ''), knopf(k + 3, ''), knopf(k + 1, 'w'), h('div', { class: 'ahn w' }, h('img', { src: `assets/karten/${a}.jpg`, alt: '' }), h('div', {}, h('h3', {}, G.GHOSTS[a].name), h('p', {}, t), h('p', { class: 'zahl' }, `${l.filter(B.hat).length} von ${l.length} gelernt`)))); })),
        h('h3', {}, 'Schwüre am Baum'), h('p', { class: 'dim' }, 'Sie reifen durch Taten in der Chronik. Vor jedem Run wählt ihr einen davon.'), h('ul', { class: 'schwuere' }, Object.keys(G.SCHWUERE).map(k => h('li', { class: frei.has(k) ? 'da' : '' }, h('img', { src: `assets/karten/${k}.jpg`, alt: '' }), h('span', {}, frei.has(k) ? G.SCHWUERE[k].name : 'Noch unreif')))),
        h('h3', {}, 'Lehrbriefe'), h('p', {}, `Zwei gelernte Klassen dürfen verschmelzen. ${offen.length} von ${Object.keys(G.FUSIONS).length} Fusionen sind frei${q.lehr.length < G.CLASS_KEYS.length ? `, der nächste Lehrbrief bringt ${q.lehr.length} dazu` : ''}.`),
        h('div', { class: 'briefe' }, G.CLASS_KEYS.map(k => { const da = q.lehr.includes(k); return h('button', { type: 'button', class: 'brief' + (da ? ' da' : ''), 'data-l': k, 'aria-pressed': String(da), 'aria-disabled': !da && q.ruhm < Z.LEHR ? 'true' : null, onclick: () => { if (da) return; if (!B.lehre(k)) return say(`Dafür braucht ihr ${Z.LEHR} Ruhm.`, 'bad'); male(`[data-l="${k}"]`); } }, face(k, 128), h('b', {}, nameOf(k)), h('small', {}, da ? 'Gelernt' : `${Z.LEHR} Ruhm`)); })),
        h('h3', {}, 'Finsternis'), n ? h('div', { class: 'finster' }, h('div', { class: 'pick', role: 'group', 'aria-label': 'Stufe der Finsternis' }, Array.from({ length: n + 1 }, (_, i) => btn(i ? 'Stufe ' + i : 'Keine', () => { B.stufe = i; male(`[data-n="${i}"]`); }, '', { 'data-n': i, 'aria-pressed': String(B.stufe === i) }))), B.stufe ? h('ul', {}, G.FINSTER.slice(0, B.stufe).map(t => h('li', {}, t)), h('li', { class: 'ruhm' }, `Dafür ${Math.round(B.stufe * Z.FINSTER_RUHM * 100)} % mehr Ruhm.`)) : h('p', { class: 'dim' }, 'Jede Stufe macht den Run schwerer und bringt mehr Ruhm.')) : h('p', { class: 'dim' }, 'Gewinnt einen Run, dann öffnet sich die erste Stufe: schwerere Gegner, mehr Ruhm.'),
        h('div', { class: 'stack' }, btn('Fertig', () => shut(), 'main'), q.baum.length > 0 && sureBtn('Fähigkeiten zurückgeben', 'Alle zurückgeben? Ihr bekommt den Ruhm wieder.', () => { B.verteile(); male(); }), sureBtn('Neu anfangen', 'Wirklich? Ruhm, Fähigkeiten und Lehrbriefe sind dann weg.', () => { B.vonVorn(); male(); }))]);
      if (fokus) { const e = box.querySelector(fokus); if (e) e.focus({ preventScroll: true }); }
    };
    male(); const d = dialog('dBaum', [dhead('Ahnenbaum', 'dBaum'), box], { label: 'Ahnenbaum', onclose: danach }); d.scrollTop = 0; return d;
  }
  return { karte, zieh, baum, kopf, nacht, name };
};
