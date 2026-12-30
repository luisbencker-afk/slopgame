// Oberfläche der Reise (js/reise.js): Wegekarte, Ahnenbaum mit Lehrbriefen und Finsternis. Aufgerufen aus ui.js, Aussehen in style-k-fenster.css
// G.UI_REISE({ h, btn, icon, face, dialog, dhead, shut, say, sureBtn, nameOf, foe, S: () => Spiel }) → { karte(waehlen), baum(danach), art(knoten), orte }
G.UI_REISE = U => {
  const { h, btn, icon, face, dialog, dhead, shut, say, sureBtn, nameOf } = U, NS = 'http://www.w3.org/2000/svg', Z = G.REISE;
  const svg = (t, p, ...k) => { const e = document.createElementNS(NS, t); for (const n in p) e.setAttribute(n, p[n]); e.append(...k); return e; };
  const nacht = k => G.isNight(k.std + 1), kampf = k => k.art === 'kampf' || k.art === 'elite' || k.art === 'boss', akt = k => U.S().reise.akte[G.aktVon(k.z)], boss = () => G.HEERE[U.S().reise.akte[2].heer].boss;
  const lohn = k => { const r = Z.RUHM; return k.art === 'boss' ? r.boss : k.art === 'elite' ? r.elite : k.w === 'w_blut' ? r.blut : r.kampf; };
  const name = k => k.art === 'boss' ? G.ENEMIES[boss()].name : G.ARTEN[k.art].name, titel = k => (k.art === 'boss' ? 'Boss: ' : '') + name(k);
  const kopf = k => G.KOPFGELD[k.kg].replace('ANZAHL', U.S().regeln.grenze(k.z)); // im Koop gilt die Zahl je Seite
  const und = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' und ' + l[l.length - 1];
  // Bild einer Station: Anführer und Boss zeigen ihren Krieger, alles andere ein Gemälde. Dritter Wert: Ausschnitt
  const BILD = { kampf: ['w_ruhe', '50% 22%'], markt: ['s_sold', '50% 2%'], schrein: ['isolde', '50% 8%'], lager: ['r_rast', '50% 62%'], truhe: ['x_tisch', '50% 20%'], frage: ['namenlos', '50% 4%'], w_blut: ['w_blut', '40% 6%'], w_nebel: ['w_nebel', '50% 30%'], w_flut: ['w_flut', '40% 10%'], w_ruhe: ['w_ruhe', '50% 22%'] };
  const bild = k => { if (k.art === 'boss' || k.art === 'elite') return `background-image:url(assets/krieger/${k.art === 'boss' ? boss() : 'koloss'}.webp);background-position:50% 12%`; const [b, o] = BILD[k.w] || BILD[k.art]; return `background-image:url(assets/karten/${b}.jpg);background-position:${o}`; };

  // Quer läuft der Weg von links nach rechts, hochkant von unten nach oben
  function zeichne(feld, W, HF, blick, frei, waehle) {
    const S = U.S(), K = G.reiseKarte(S.trail, S.reise.alt), R = S.reise, n = Z.ZEILEN - 1, quer = innerWidth > innerHeight, flach = quer && HF < 560, l = Object.values(K.liste);
    const SX = quer ? Math.max(flach ? 118 : 152, (W - 300) / n) : 0, OBEN = quer ? (flach ? 92 : 204) : 104, SY = quer ? (HF - OBEN - (flach ? 62 : 106)) / 4 : 98, BW = quer ? 300 + n * SX : W, BH = quer ? HF : OBEN + n * SY + 96;
    const X = k => quer ? 120 + (k.z + k.dy * .6) * SX : k.art === 'boss' ? W / 2 : W * (.13 + k.s * .185 + k.dx * .5), Y = k => quer ? OBEN + (k.s + k.dx * 1.5) * SY : k.art === 'boss' ? OBEN : OBEN + (n - k.z) * SY + k.dy * SY * .8;
    feld.style.width = BW + 'px'; feld.style.height = BH + 'px'; feld.classList.toggle('eng', !quer || flach); feld.classList.toggle('quer', quer);
    const pfad = (p, q) => { const a = [X(p), Y(p)], b = [X(q), Y(q)]; return quer ? `M${a}C${a[0] + SX * .4} ${a[1]} ${b[0] - SX * .4} ${b[1]} ${b}` : `M${a}C${a[0]} ${a[1] - 38} ${b[0]} ${b[1] + 38} ${b}`; }; feld.pfad = (a, b) => pfad(K.liste[a], K.liste[b]);
    const gang = new Set(R.weg.map((w, i) => R.weg[i - 1] + '>' + w)), art = ([a, b]) => gang.has(a + '>' + b) ? 'gang' : a === R.pos && frei.includes(b) ? 'nah' : '';
    const wege = K.kant.map(e => [art(e), svg('path', { d: pfad(K.liste[e[0]], K.liste[e[1]]), class: 'pfad ' + art(e) })]).sort((a, b) => a[0].length - b[0].length).map(e => e[1]);
    feld.replaceChildren(svg('svg', { 'aria-hidden': 'true' }, ...wege),
      ...R.akte.slice(1).map((a, i) => { const z = Z.AKTE[i + 1], o = quer ? `left:${120 + (z - .5) * SX}px` : `top:${OBEN + (n - z + .5) * SY}px`; return h('span', { class: 'aktgrenze' + (X(K.liste[R.pos]) > BW / 2 ? ' links' : ''), style: o }, h('b', {}, `Akt ${i + 2}`), ` ${G.ORTE[a.ort].name}`); }),
      ...l.map(k => {
        const besucht = R.weg.includes(k.id), hier = k.id === R.pos, f = frei.includes(k.id), dunkel = nacht(k) && kampf(k) && k.art !== 'boss', zusatz = [k.w && G.WEGE[k.w].name, nacht(k) && kampf(k) && 'Nacht', k.kg && 'Kopfgeld'].filter(Boolean);
        const wort = hier ? 'Ihr seid hier' : besucht ? '' : k.art === 'boss' ? name(k) : k.w ? G.WEGE[k.w].name : name(k), immer = hier || f || k.art === 'boss';
        return h('button', { type: 'button', class: `st ${k.art} ${hier ? 'hier' : besucht ? 'war' : f ? 'frei' : 'zu'}${blick === k.id ? ' blick' : ''}${immer ? '' : ' still'}`, 'data-k': k.id, style: `left:${X(k)}px;top:${Y(k)}px`, title: immer ? zusatz.join(', ') || null : [titel(k), ...zusatz].join(', '), 'aria-label': `Etappe ${k.z + 1}: ${[titel(k), ...zusatz].join(', ')}${hier ? ', hier seid ihr' : besucht ? ', besucht' : f ? ', erreichbar' : ''}`, onclick: () => waehle(k.id) },
          h('span', { class: 'scheibe', style: bild(k) }), !immer && !besucht && k.art !== 'elite' && icon(k.w || 'k_' + k.art), dunkel && !besucht && h('i', { class: 'mond' }, icon('w_ruhe')), k.kg && !besucht && h('i', { class: 'kopfgeld' }, icon('coin')), wort && h('span', { class: 'wort' }, wort));
      }));
    return { x: X(K.liste[R.pos]), y: Y(K.liste[R.pos]) };
  }

  // Was an einer Station wartet: ein bis zwei Sätze und der Lohn, alles Weitere hinter „Einzelheiten“
  const SATZ = { markt: 'Verkauft Trupps, Fusionen, Segen und Fundstücke. Kein Kampf.', schrein: 'Wählt einen Segen, der den ganzen Run gilt.', lager: 'Heilt die Burg oder drillt einen Trupp. Wer rastet, trifft auf einen stärkeren Boss.', truhe: 'Ein Fundstück für den ganzen Run, selten auch eine Waffe.' };
  const gegner = k => kampf(k) ? Object.keys(G.HEERE[akt(k).heer].waves[Math.min(G.CFG.WAVES, k.z + 1) - 1] || {}).filter(e => G.ENEMIES[e]).slice(0, 5) : [];
  function tafel(k, frei, mehr, umschalten, ziehe) {
    const S = U.S(), R = S.reise, a = akt(k), war = R.weg.includes(k.id), f = frei.includes(k.id), dunkel = nacht(k) && kampf(k), wer = gegner(k), zeichen = k.art === 'elite' ? S.regeln.zeichen(k) : [];
    const satz = k.art === 'frage' ? (S.regeln.hat('i1') ? `Hier wartet: ${G.EREIGNISSE[S.regeln.ereignis(k)].name}.` : 'Niemand weiß, was hier wartet.') : k.art === 'boss' ? G.HEERE[a.heer].desc : SATZ[k.art];
    const gold = (k.art === 'elite' ? Z.ELITE.GOLD : 0) + (dunkel ? Z.NACHT.GOLD : 0), l = kampf(k) ? [gold && `${gold} Gold extra`, `${lohn(k)} Ruhm`].filter(Boolean).join(', ') : '';
    const teile = [wer.length > 0 && h('ul', { class: 'gegner', 'aria-label': 'Gegner' }, wer.map(e => h('li', {}, face(e, 128), h('span', {}, G.ENEMIES[e].name)))),
      k.art === 'elite' && h('p', {}, h('b', {}, S.regeln.anfuehrer(k)), ` führt sie an. Fällt er, bekommt ihr ein Fundstück oder Gefangene, in jedem zweiten Fall auch eine Waffe.`),
      dunkel && h('p', {}, h('b', {}, 'Nacht. '), 'Licht wirkt doppelt, Gegner sind etwas schneller.'),
      k.art === 'lager' && h('p', {}, `Jede Rast bringt dem Boss ${Z.NACHSCHUB} Haufen mehr.`), k.art === 'markt' && h('p', {}, 'Er nimmt euch gegen Gold auch einen Fluch ab.'),
      G.KOOP && kampf(k) && a.karte !== G.MAPSEED && f && h('p', {}, `Ein neuer Akt beginnt: ${G.ORTE[a.ort].name}. Eure Trupps kommen mit.`)].filter(Boolean);
    return [h('h3', {}, name(k)), h('p', { class: 'leise' }, `Etappe ${k.z + 1} von ${Z.ZEILEN}${kampf(k) ? ', ' + G.DAYTIME[k.std] : ''}`), satz && h('p', {}, satz),
      ...zeichen.map(z => h('p', {}, h('b', {}, G.ZEICHEN[z].name + '. '), G.ZEICHEN[z].desc)),
      k.w ? h('p', {}, h('b', {}, G.WEGE[k.w].name + '. '), G.WEGE[k.w].kurz) : k.art === 'kampf' && wer.length > 0 && h('p', {}, und(wer.map(e => G.ENEMIES[e].name)) + '.'),
      k.art === 'boss' && R.rast > 0 && h('p', {}, `Ihr habt ${R.rast}-mal gerastet, er bringt ${R.rast * Z.NACHSCHUB} Haufen mehr mit.`),
      k.kg && h('p', {}, h('b', {}, `Kopfgeld, ${Z.RUHM.kopf} Ruhm. `), kopf(k)), l && h('p', { class: 'lohn' }, l),
      mehr && h('div', { class: 'einzeln' }, teile),
      f ? btn('Dorthin ziehen', () => ziehe(k.id), 'main') : h('p', { class: 'leise' }, k.id === R.pos ? 'Hier seid ihr.' : war ? 'Hier wart ihr schon.' : frei.length ? 'Von hier aus nicht erreichbar.' : ''),
      teile.length > 0 && btn(mehr ? 'Weniger' : 'Einzelheiten', umschalten, 'mehr', { 'aria-expanded': String(mehr) })].filter(Boolean);
  }

  // waehle(id): die Gruppe steht vor der Wahl; ohne sie ist die Karte nur zum Nachsehen
  function karte(waehle) {
    const S = U.S(), R = S.reise, K = G.reiseKarte(S.trail, R.alt), frei = waehle ? [...S.offers] : [], feld = h('div', { class: 'wfeld' }), rolle = h('div', { class: 'wrolle', tabindex: 0, 'aria-label': 'Wegekarte' }, feld), seite = h('div', { class: 'wtafel', 'aria-live': 'polite', hidden: true }), land = h('img', { class: 'wland', alt: '' });
    let blick = frei.length === 1 ? frei[0] : null, mehr = false, ort = null; feld.land = land; const quer = () => feld.classList.contains('quer');
    // Quer: der freie Platz, der der Station am nächsten ist und weder sie noch den eigenen Standort noch andere erreichbare Stationen verdeckt. Hochkant liegt die Tafel unter der Karte
    const haenge = () => {
      const e = blick && feld.querySelector(`[data-k="${blick}"]`); seite.hidden = !e; if (!quer()) { brett.append(seite); seite.style.cssText = ''; return; } feld.append(seite); if (!e) return; seite.style.cssText = 'left:0;top:0';
      const w = seite.offsetWidth, hh = Math.min(seite.offsetHeight, rolle.clientHeight - 24), von = rolle.scrollLeft + 12, bis = rolle.scrollLeft + rolle.clientWidth - w - 12, rf = feld.getBoundingClientRect(), ex = e.offsetLeft, ey = e.offsetTop, oben = kasten.offsetTop + kasten.offsetHeight, kante = rolle.scrollLeft + kasten.offsetLeft + kasten.offsetWidth;
      const hart = [...feld.querySelectorAll('.st')].map(s => { const l = [s, ...s.querySelectorAll('.wort')].filter(x => x.offsetWidth).map(x => x.getBoundingClientRect()), wert = s === e || s.classList.contains('hier') ? 1e6 : s.classList.contains('frei') ? 3e4 : s.classList.contains('war') ? 20 : 60; return [Math.min(...l.map(r => r.left)) - rf.left - 12, Math.min(...l.map(r => r.top)) - rf.top - 12, Math.max(...l.map(r => r.right)) - rf.left + 12, Math.max(...l.map(r => r.bottom)) - rf.top + 10, wert]; });
      let best = null; for (let x = von; x <= Math.max(von, bis); x += 14) for (let y = 12; y <= Math.max(12, rolle.clientHeight - hh - 12); y += 14) {
        let p = Math.hypot(Math.max(x - ex, 0, ex - x - w), Math.max(y - ey, 0, ey - y - hh)) + Math.abs(y + hh / 2 - ey) * .12; if (x < kante && y < oben) p += 4000; for (const [l, t, r, b, wert] of hart) if (x < r && x + w > l && y < b && y + hh > t) p += wert; if (!best || p < best[0]) best = [p, x, y]; }
      seite.style.cssText = `left:${best[1]}px;top:${best[2]}px`;
    };
    // Die Station und der eigene Standort sollen beide im Bild sein
    const rolleHin = erst => { const e = blick && feld.querySelector(`[data-k="${blick}"]`); if (quer()) { const w = rolle.clientWidth, x0 = ort.x; if (erst) rolle.scrollLeft = x0 - w * .3; if (e && (e.offsetLeft < rolle.scrollLeft + 90 || e.offsetLeft > rolle.scrollLeft + w - 90)) rolle.scrollLeft = e.offsetLeft - w / 2; } else { const hh = rolle.clientHeight; if (erst || e && frei.includes(blick)) rolle.scrollTop = ort.y - hh + (e ? 104 : hh * .34); else if (e) rolle.scrollTop = e.offsetTop - hh / 2; } };
    const zeige = erst => {
      const W = brett.clientWidth, H = brett.clientHeight, id = [S.trail, R.pos, W, H].join(); if (land.dataset.id !== id) { land.dataset.id = id; clearTimeout(feld.uhr); feld.uhr = setTimeout(() => G.KARTENBILD({ W: innerWidth, H: innerHeight, samen: S.trail, ort: akt(K.liste[R.pos]).ort }).then(u => { if (u && land.dataset.id === id) land.src = u; }), land.src ? 300 : 30); }
      seite.remove(); ort = zeichne(feld, W, H, blick, frei, id => { mehr = false; blick = id; zeige(); const e = feld.querySelector(`[data-k="${id}"]`); if (e) e.focus({ preventScroll: true }); });
      seite.replaceChildren(...(blick ? [btn(icon('close'), () => { blick = null; zeige(); }, 'x', { 'aria-label': 'Tafel schließen' }), ...tafel(K.liste[blick], frei, mehr, () => { mehr = !mehr; zeige(); const b = seite.querySelector('.mehr'); if (b) b.focus({ preventScroll: true }); }, waehle)] : [])); seite.hidden = !blick; if (!quer()) brett.append(seite); rolleHin(erst === true); haenge(); if (d && d.stimmen) d.stimmen();
    };
    const wert = (t, v) => h('span', {}, t + ' ', h('b', {}, String(v))), jetzt = K.liste[R.pos], a = G.aktVon(jetzt.z), brett = h('div', { class: 'wbrett' }, rolle); let d = null;
    const kasten = h('div', { class: 'wkopf' }, h('h2', {}, waehle ? 'Wohin zieht ihr?' : 'Wegekarte'), h('p', { class: 'sub' }, `Akt ${a + 1}, ${G.ORTE[R.akte[a].ort].name}`));
    d = dialog(waehle ? 'dBless' : 'dKarte', [land, brett, h('p', { class: 'wwerte' }, h('b', { class: 'etappe' }, `Etappe ${jetzt.z + 1}/${Z.ZEILEN}`), wert('Burg', Math.ceil(S.castle)), wert('Gold', S.players[S.cur].gold), wert('Trupps', `${S.fielded()}/${S.cap()}`), wert('Ruhm', R.ruhm)), kasten, !waehle && btn(icon('close'), () => d.close(), 'x wzu', { 'aria-label': 'Schließen' })], { lock: !!waehle, label: 'Wegekarte', onclose: () => removeEventListener('resize', zeige) });
    d.classList.add('reise'); addEventListener('resize', zeige); zeige(true);
    // Freie Fläche antippen schließt die Tafel. Mausrad und Ziehen mit der Maus bewegen die Karte
    let zug = null, gezogen = false;
    feld.addEventListener('click', e => { if (gezogen) { e.stopPropagation(); e.preventDefault(); return; } if (blick && !e.target.closest('button, .wtafel')) { blick = null; zeige(); } }, true);
    rolle.addEventListener('wheel', e => { if (!quer() || e.ctrlKey || seite.contains(e.target) && seite.scrollHeight > seite.clientHeight) return; rolle.scrollLeft += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; e.preventDefault(); }, { passive: false });
    rolle.addEventListener('pointerdown', e => { gezogen = false; if (e.pointerType === 'mouse' && e.button === 0 && !e.target.closest('.wtafel')) zug = [e.clientX, e.clientY, rolle.scrollLeft, rolle.scrollTop]; });
    d.addEventListener('pointermove', e => { if (!zug) return; if (!e.buttons) { zug = null; return; } const x = e.clientX - zug[0], y = e.clientY - zug[1]; if (!gezogen && Math.hypot(x, y) < 6) return; gezogen = true; rolle.scrollLeft = zug[2] - x; rolle.scrollTop = zug[3] - y; }); d.addEventListener('pointerup', () => { zug = null; });
    d.addEventListener('keydown', e => { const w = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!w || seite.contains(e.target)) return; const q = quer(); rolle.scrollBy({ left: q ? (w[0] || w[1]) * 120 : 0, top: q ? 0 : (w[1] || w[0]) * 90 }); e.preventDefault(); });
    return d;
  }

  // Die Gruppe wandert auf der offenen Karte zur gewählten Station, danach geht es weiter
  function zieh(id, fertig) {
    const S = U.S(), feld = document.querySelector('#dBless .wfeld'), a = feld && feld.querySelector(`[data-k="${S.reise.pos}"]`), b = feld && feld.querySelector(`[data-k="${id}"]`); if (!a || !b) return fertig();
    feld.closest('dialog').classList.add('zieht'); document.body.style.setProperty('--karte', feld.land && feld.land.src ? `url(${feld.land.src})` : 'none'); if (matchMedia('(prefers-reduced-motion: reduce)').matches) return fertig();
    const f = h('span', { class: 'wzug' }, icon('men')); feld.append(f); const p = svg('path', { d: feld.pfad(S.reise.pos, id) }), l = p.getTotalLength(), t0 = performance.now(), D = 750;
    const schritt = () => { const t = Math.min(1, (performance.now() - t0) / D), e = t * t * (3 - 2 * t), q = p.getPointAtLength(l * e); f.style.left = q.x + 'px'; f.style.top = q.y + 'px'; if (t < 1 && f.isConnected) setTimeout(schritt, 16); else fertig(); }; schritt();
  }

  // ---------- Ahnenbaum ----------
  const AST = [['balduin', 'b', 'Hält die Burg am Leben.'], ['knut', 'k', 'Weiß, wo das Gold liegt.'], ['isolde', 'i', 'Sieht den Weg voraus.'], ['kunibert', 'h', 'Macht eure Nahkämpfer hart.'], ['mechthild', 'm', 'Führt Schützen und Befehle.'], ['walburga', 'w', 'Holt zurück, was fällt.']];
  const PLATZ = { 8: [50, 0], 7: [50, 1], 5: [24, 2], 6: [76, 2], 4: [50, 3], 2: [24, 4], 3: [76, 4], 1: [50, 5] }, ZWEIG = [[1, 2], [1, 3], [2, 4], [3, 4], [4, 5], [4, 6], [5, 7], [6, 7], [7, 8]];
  function baum(danach) {
    const B = G.CHRONIK.baum, box = h('div', { class: 'ahnenbaum' }), alle = Object.keys(G.BAUM); let blatt = 'f', ast = 'b', wahl = '';
    // Ein Platz am Ast zeigt immer den nächsten Rang, der noch zu lernen ist
    const platz = k => { const l = alle.filter(x => G.BAUM[x].stamm === k), n = l.filter(B.hat).length, voll = n === l.length, id = voll ? l[n - 1] : l[n], o = voll || B.offen(id); return { k, l, n, voll, id, f: G.BAUM[id], o, reicht: !voll && o && B.stand.ruhm >= G.BAUM[id].kost }; };
    const lerne = p => { if (p.voll) return; if (!p.o) return say('Erst eine Fähigkeit darunter lernen.', 'bad'); if (!B.lerne(p.id)) return say(`Dafür braucht ihr ${p.f.kost} Ruhm.`, 'bad'); wahl = p.k; male(`[data-f="${p.k}"]`); };
    const lage = p => p.voll ? 'Gelernt' : !p.o ? `${p.f.kost} Ruhm, noch gesperrt` : `${p.n ? `Rang ${p.n + 1}, ` : ''}${p.f.kost} Ruhm`;
    const leiste = h('div', { class: 'aleiste', 'aria-live': 'polite' }), erklaere = k => { const p = k && platz(k); leiste.replaceChildren(...(p ? [h('div', {}, h('h3', {}, p.f.name), h('p', {}, p.f.desc), h('p', { class: p.reicht ? 'gold' : 'leise' }, lage(p))), !p.voll && btn('Lernen', () => lerne(p), 'main', { disabled: !p.reicht })] : [h('p', { class: 'leise' }, 'Wählt eine Fähigkeit. Sie gilt ab dem nächsten Run.')]).filter(Boolean)); };
    // Erster Tipp zeigt, was sie tut; ein zweiter auf dieselbe lernt sie
    const knopf = k => { const p = platz(k), [x, y] = PLATZ[k[1]]; return h('button', { type: 'button', class: `frucht2 ${p.voll ? 'da' : p.o ? p.reicht ? 'kaufbar' : 'offen' : 'zu'}${p.n && !p.voll ? ' teil' : ''}`, style: `left:${x}%;top:calc((100% - 62px) * ${y / 5})`, 'data-f': k, 'aria-pressed': String(wahl === k), 'aria-label': `${p.f.name}, ${p.l.length > 1 ? `${p.n} von ${p.l.length} Rängen, ` : ''}${lage(p)}. ${p.f.desc}`, onpointerenter: e => { if (e.pointerType !== 'touch') erklaere(k); }, onpointerleave: () => erklaere(wahl), onfocus: () => erklaere(k), onclick: () => { if (wahl === k && !p.voll) return lerne(p); wahl = k; for (const e of box.querySelectorAll('.frucht2')) e.setAttribute('aria-pressed', String(e.dataset.f === k)); erklaere(k); } }, h('i', {}, p.l.length > 1 && !p.voll ? `${p.n}/${p.l.length}` : ''), h('span', {}, p.f.name)); };
    const zweige = a => { const p = {}; for (let i = 1; i <= 8; i++) p[i] = platz(a + i); return svg('svg', { 'aria-hidden': 'true' }, ...ZWEIG.map(([u, o]) => svg('line', { x1: PLATZ[u][0] + '%', y1: PLATZ[u][1] * 20 + '%', x2: PLATZ[o][0] + '%', y2: PLATZ[o][1] * 20 + '%', class: p[u].n && p[o].n ? 'da' : p[u].n ? 'offen' : '' }))); };
    const zahl = a => { const l = alle.filter(x => G.BAUM[x].ast === a); return `${l.filter(B.hat).length} von ${l.length}`; };
    const BLATT = {
      f: () => [h('div', { class: 'astwahl', role: 'group', 'aria-label': 'Ast wählen' }, AST.map(([a, k]) => h('button', { type: 'button', 'data-a': k, 'aria-pressed': String(k === ast), 'aria-label': G.GHOSTS[a].name, onclick: () => { ast = k; wahl = ''; male(`[data-a="${k}"]`); } }, h('img', { src: `assets/karten/${a}.jpg`, alt: '' })))),
        h('div', { class: 'aeste2' }, AST.map(([a, k, t]) => h('section', { class: 'ast2' + (k === ast ? ' an' : ''), 'aria-label': G.GHOSTS[a].name }, h('div', { class: 'krone2' }, zweige(k), [1, 2, 3, 4, 5, 6, 7, 8].map(i => knopf(k + i))), h('div', { class: 'ahn2' }, h('img', { src: `assets/karten/${a}.jpg`, alt: '' }), h('h3', {}, G.GHOSTS[a].name.split(' ')[0]), h('p', { class: 'leise' }, t), h('p', { class: 'leise' }, zahl(a)))))), leiste],
      l: () => { const q = B.stand, offen = Object.keys(G.FUSIONS).filter(f => G.parts(f).every(k => q.lehr.includes(k))); return [h('p', {}, `Zwei gelernte Klassen dürfen verschmelzen. ${offen.length} von ${Object.keys(G.FUSIONS).length} Fusionen sind frei.`),
        h('div', { class: 'briefe2' }, G.CLASS_KEYS.map(k => { const da = q.lehr.includes(k); return h('button', { type: 'button', class: 'brief2' + (da ? ' da' : ''), 'data-l': k, 'aria-pressed': String(da), 'aria-disabled': !da && q.ruhm < Z.LEHR ? 'true' : null, onclick: () => { if (da) return; if (!B.lehre(k)) return say(`Dafür braucht ihr ${Z.LEHR} Ruhm.`, 'bad'); male(`[data-l="${k}"]`); } }, face(k, 256), h('b', {}, nameOf(k)), h('small', {}, da ? 'Gelernt' : `${Z.LEHR} Ruhm`)); })), h('p', { class: 'leise' }, 'Mitten im Run geht es auch, auf der Karte eines Trupps der Stufe 2.')]; },
      s: () => { const reif = new Set(G.CHRONIK.schwuere()); return [h('p', {}, 'Vor jedem Run wählt ihr einen Schwur. Weitere reifen durch Taten in der Chronik.'), h('ul', { class: 'schwuere2' }, Object.keys(G.SCHWUERE).map(k => h('li', { class: reif.has(k) ? 'da' : '' }, h('img', { src: `assets/karten/${k}.jpg`, alt: '' }), h('div', {}, h('b', {}, reif.has(k) ? G.SCHWUERE[k].name : 'Noch unreif'), reif.has(k) && h('p', {}, G.SCHWUERE[k].desc)))))]; },
      n: () => { const n = B.stand.finster; return n ? [h('p', {}, 'Jede Stufe macht den Run schwerer und bringt mehr Ruhm.'), h('div', { class: 'stufen', role: 'group', 'aria-label': 'Stufe der Finsternis' }, Array.from({ length: n + 1 }, (_, i) => btn(i ? 'Stufe ' + i : 'Keine', () => { B.stufe = i; male(`[data-n="${i}"]`); }, '', { 'data-n': i, 'aria-pressed': String(B.stufe === i) }))), B.stufe > 0 && h('ul', { class: 'finster2' }, G.FINSTER.slice(0, B.stufe).map(t => h('li', {}, t)), h('li', { class: 'gold' }, `Dafür ${Math.round(B.stufe * Z.FINSTER_RUHM * 100)} % mehr Ruhm.`))] : [h('p', {}, 'Gewinnt einen Run, dann öffnet sich die erste Stufe: schwerere Gegner, mehr Ruhm.')]; },
    };
    const male = fokus => {
      const q = B.stand, alt = box.querySelector('.bblatt'), rollte = alt ? alt.scrollTop : 0, seite = h('div', { class: 'bblatt ' + blatt }, BLATT[blatt]());
      box.replaceChildren(h('div', { class: 'bkopf' }, h('div', { class: 'seg', role: 'group', 'aria-label': 'Bereich' }, [['f', 'Fähigkeiten'], ['l', 'Lehrbriefe'], ['s', 'Schwüre'], ['n', 'Finsternis']].map(([k, t]) => btn(t, () => { blatt = k; male(`[data-b="${k}"]`); }, '', { 'data-b': k, 'aria-pressed': String(k === blatt) }))), h('p', { class: 'ruhm2', title: `${q.baum.length} von ${alle.length} Rängen gelernt. Ruhm bringt jeder Kampf auf der Wegekarte, auch wenn die Burg fällt.` }, h('b', {}, String(Math.max(0, q.ruhm))), ' Ruhm'), h('div', { class: 'bfuss' }, q.baum.length > 0 && sureBtn('Fähigkeiten zurückgeben', 'Alle zurückgeben? Ihr bekommt den Ruhm wieder.', () => { B.verteile(); wahl = ''; male(); }), sureBtn('Neu anfangen', 'Wirklich? Ruhm, Fähigkeiten und Lehrbriefe sind dann weg.', () => { B.vonVorn(); wahl = ''; male(); }))), seite);
      erklaere(wahl); seite.scrollTop = rollte; if (fokus) { const e = box.querySelector(fokus); if (e) e.focus({ preventScroll: true }); }
    };
    male(); const d = dialog('dBaum', [dhead('Ahnenbaum', 'dBaum'), box], { label: 'Ahnenbaum', onclose: danach }); d.scrollTop = 0; return d;
  }
  return { karte, zieh, baum, kopf, nacht, name: titel };
};
