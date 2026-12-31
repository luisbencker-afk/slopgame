// Bedienung im Kampf: zwei Befehle des Kommandanten (Knöpfe, Tasten 1 und 2, Zielkreis), der Lebensbalken der Anführer und unten links eure Trupps auf dem Feld.
// G.UI_KAMPF(X) wird in ui.js eingehängt. X.gewaehlt nennt den gewählten Trupp, X.waehle öffnet seine Karte. Der Befehl selbst läuft über X.gib: offline sofort, online über den Server.
{
const BILD = { pfeile: 's_reichweite', schild: 's_burg' }; // Gemälde aus assets/karten
G.UI_KAMPF = X => {
  const { h, face } = G.UI, { say } = X, KEYS = Object.keys(G.BEFEHLE); let box = null, boss = null, knopf = {}, ziel = null, zeiger = null, finger = null, balken = new Map(), hoch = 0, wartet = {}, trupps = null, reihe = [], masse = null;
  const S = () => X.S(), V = () => X.V(), kann = () => X.aktiv() && S().phase === 'fight';
  const rest = k => Math.min(G.BEFEHLE[k].CD, S().abkling(X.wer(), k));
  const zeige = () => V().setZiel(ziel && zeiger ? { k: ziel, r: G.BEFEHLE[ziel].R, ...V().pickCell(zeiger.x, zeiger.y) } : null);
  function ab() { if (!ziel) return; ziel = zeiger = finger = null; V().setZiel(null); document.body.classList.remove('zielt'); male(); }
  function waehle(k) {
    if (!kann()) return; if (ziel === k) return ab(); if (wartet[k] > performance.now()) return; if (S().gesperrt && S().gesperrt(k)) return say('Euer Nordtor ist gefallen, es gibt keinen Pfeilhagel mehr.', 'bad'); const s = Math.ceil(rest(k)); if (s > 0) return say(`${G.BEFEHLE[k].name}: noch ${s} s.`, 'bad');
    ziel = k; finger = null; document.body.classList.add('zielt'); V().setSelected(null); male(); zeige();
  }
  function gib(x, y) {
    const p = V().pickCell(x, y), k = ziel; if (!p) return say('Dort reicht der Befehl nicht hin.', 'bad'); const rund = v => Math.round(v * 100) / 100;
    if (S().phase !== 'fight') return ab(); wartet[k] = performance.now() + 2000; ab(); X.gib(k, rund(p.x), rund(p.z), r => { wartet[k] = 0; if (r.err) say(r.err, 'bad'); });
  }
  const male = () => { for (const k of KEYS) knopf[k] && knopf[k].el.setAttribute('aria-pressed', String(ziel === k)); };
  function bau(hud) {
    ziel = zeiger = finger = null; balken = new Map(); hoch = 0; wartet = {}; document.body.classList.remove('zielt');
    box = h('div', { id: 'befehle', role: 'group', 'aria-label': 'Befehle', hidden: true }, KEYS.map((k, i) => {
      const B = G.BEFEHLE[k], zahl = h('b', { class: 'zahl' }), el = h('button', { type: 'button', class: 'befehl', title: `${B.name} (Taste ${i + 1}): ${B.desc}`, 'aria-pressed': 'false', onclick: () => waehle(k) }, h('img', { class: 'rund', src: `assets/karten/${BILD[k]}.jpg`, alt: '', draggable: 'false' }), h('i', { class: 'schatten', 'aria-hidden': 'true' }), zahl, h('span', { class: 'name' }, B.name, h('small', { class: 'taste', 'aria-hidden': 'true' }, String(i + 1))));
      knopf[k] = { el, zahl, was: -1 }; return el;
    }));
    boss = h('div', { id: 'boss', hidden: true }); trupps = h('div', { id: 'trupps', role: 'group', 'aria-label': 'Eure Trupps auf dem Feld', hidden: true }); reihe = []; hud.append(boss, trupps, box);
    if (masse) masse.disconnect(); masse = new ResizeObserver(() => { const o = [trupps, box].filter(e => e.offsetHeight).map(e => e.getBoundingClientRect().top); hud.style.setProperty('--fuss', (o.length ? Math.ceil(innerHeight - Math.min(...o)) : 0) + 'px'); }); masse.observe(trupps); masse.observe(box); // so hoch reicht die Bedienung von unten, darüber endet die Truppkarte
  }
  // Eure Trupps: aufgebaut wird nur, wenn sich die Aufstellung ändert; danach bewegen sich allein die Balken
  const eigen = u => u.owner === X.wer(), steht = () => { let n = 0; for (const u of S().units) if (eigen(u)) { if (!reihe[n] || reihe[n].u !== u) return false; n++; } return n === reihe.length; };
  function stelleAuf() {
    reihe = S().units.filter(eigen).map(u => { const balken = h('i'), name = `${G.def(u.key).name}, Stufe ${u.lvl}`; return { u, balken, name, f: -1, tot: null, da: null, el: h('button', { type: 'button', class: 'trupp', title: name, 'aria-pressed': 'false', onclick: () => { ab(); X.waehle(u); } }, face(u.key, 128), h('span', { class: 'kraft' }, balken)) }; });
    trupps.replaceChildren(...reihe.map(r => r.el));
  }
  function trupptakt() {
    if (!steht()) stelleAuf(); const da = X.gewaehlt();
    for (const r of reihe) {
      const { u } = r, tot = !u.alive, f = tot ? 0 : Math.ceil(Math.max(0, Math.min(1, u.hp / u.maxHp)) * 50) / 50;
      if (f !== r.f || tot !== r.tot) { r.f = f; r.tot = tot; r.balken.style.transform = `scaleX(${f})`; r.el.classList.toggle('knapp', f < .3); r.el.classList.toggle('tot', tot); r.el.setAttribute('aria-label', `${r.name}, ${tot ? 'gefallen' : Math.round(f * 100) + ' % Leben'}`); }
      if ((da === u) !== r.da) { r.da = da === u; r.el.setAttribute('aria-pressed', String(r.da)); }
    }
  }
  // jeden Frame
  function takt() {
    if (!box) return; const an = kann(); if (box.hidden === an) { box.hidden = trupps.hidden = !an; if (an) stelleAuf(); else ab(); } if (an) trupptakt();
    if (an) for (const k of KEYS) { const n = knopf[k], zu = !!S().gesperrt && S().gesperrt(k), r = zu ? 0 : rest(k), q = zu ? -2 : Math.ceil(r * 5) / 5; if (zu && ziel === k) ab(); if (q === n.was) continue; n.was = q; n.zahl.textContent = r > 0 ? String(Math.ceil(r)) : ''; n.el.style.setProperty('--k', (r / G.BEFEHLE[k].CD).toFixed(3)); n.el.classList.toggle('kalt', r > 0); n.el.classList.toggle('weg', zu); n.el.setAttribute('aria-label', `${G.BEFEHLE[k].name}${zu ? ', verloren mit dem Nordtor' : r > 0 ? `, bereit in ${Math.ceil(r)} Sekunden` : ', bereit'}`); }
    if (ziel && zeiger) zeige(); // die Kamera kann sich unter dem Zeiger bewegen
    const l = S().phase === 'fight' ? S().enemies.filter(e => (e.boss || e.anf) && e.alive).slice(0, 3) : [];
    let neu = false; for (const [e, b] of balken) if (!l.includes(e)) { b.el.remove(); balken.delete(e); }
    for (const e of l) {
      let b = balken.get(e); if (!b) { const leben = h('i', { class: 'leben' }), spur = h('i', { class: 'spur' }), text = h('p', { role: 'status' }), marke = S().bosse && !S().endless && G.BOSS[e.key] && !G.BOSS[e.key].ohne; b = { leben, spur, text, f: -1, ruf: null, el: h('div', { class: 'anfuehrer' }, h('h2', {}, e.anf ? e.name : G.ENEMIES[e.key].name), h('div', { class: 'rahmen', role: 'img', 'aria-label': 'Leben von ' + G.ENEMIES[e.key].name }, h('div', { class: 'glas' }, spur, leben, marke && h('u', { style: `left:${G.BOSS.AT * 100}%` }))), e.zeichen && h('span', { class: 'marken' }, e.zeichen.map(z => h('i', { title: G.ZEICHEN[z].desc }, G.ZEICHEN[z].name))), text) }; balken.set(e, b); boss.append(b.el); }
      const f = Math.max(0, e.hp / e.maxHp); if (f !== b.f) { b.f = f; b.leben.style.transform = b.spur.style.transform = `scaleX(${f.toFixed(4)})`; }
      const ruf = e.spruch || (e.ruf > 0 ? G.BOSS[e.key].text : ''); if (ruf !== b.ruf) { b.ruf = ruf; b.text.textContent = ruf; b.el.classList.toggle('ruft', !!ruf); neu = true; } b.el.classList.toggle('imwall', e.wall > 0);
    }
    if (l.length !== hoch) { hoch = l.length; boss.hidden = !hoch; boss.dataset.n = hoch; neu = true; } if (neu) X.layout(); // Meldungen rücken unter Balken und Ruf
  }
  return {
    bau, takt, ab, waehle, get an() { return !!ziel; }, set oben(y) { if (boss) { boss.style.top = y + 'px'; boss.parentNode && boss.parentNode.style.setProperty('--oben', y + 'px'); } }, get hoehe() { return boss && !boss.hidden ? boss.offsetHeight : 0; },
    taste(k) { if (!kann()) return false; const b = KEYS[+k - 1]; if (b) waehle(b); return true; },
    // Finger: aufsetzen, zurechtschieben, loslassen. Ein zweiter Finger gehört der Kamera und bricht nur diesen Versuch ab
    down(e) { finger = e.pointerId; zeiger = { x: e.clientX, y: e.clientY }; zeige(); }, halt() { finger = null; if (ziel) { zeiger = null; V().setZiel(null); } },
    move(e) { if (!ziel || e.pointerType === 'touch' && finger !== e.pointerId) return; zeiger = e.target === V().canvasEl || finger !== null ? { x: e.clientX, y: e.clientY } : null; zeige(); },
    up(e) { if (ziel && finger === e.pointerId) { finger = null; gib(e.clientX, e.clientY); } },
  };
};
}
