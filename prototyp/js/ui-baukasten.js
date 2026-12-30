// UI-Baukasten: Bausteine, aus denen jedes Fenster und jede Leiste besteht. Aussehen dazu in style-baukasten.css.
// Kennt weder Spielstand noch Ablauf. Neue Fenster holen sich alles von hier: const { h, btn, dialog } = G.UI
globalThis.G = globalThis.G || {};
{
// ---------- Elemente und Symbole ----------
// Texte laufen immer über textContent, nie über innerHTML
const h = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k === 'style') e.style.cssText = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(9).filter(x => x !== null && x !== undefined && x !== false));
  return e;
};
const ICONS = {
  eis: 'M12 2.500v19M3.800 7.250l16.400 9.500M20.200 7.250l-16.400 9.500M9.500 4l2.500 2.500L14.500 4M9.500 20l2.500-2.500 2.500 2.500M3.500 10.500l3.400-.9-.9-3.400M20.500 13.500l-3.400.9.9 3.400M20.500 10.500l-3.400-.9.9-3.400M3.500 13.500l3.400.9-.9 3.400',
  pause: 'M8 5v14M16 5v14', play: 'M7 4l13 8-13 8z', close: 'M6 6l12 12M18 6L6 18', menu: 'M4 7h16M4 12h16M4 17h16',
  castle: 'M4 21V7h3v3h3V7h4v3h3V7h3v14zM10 21v-5h4v5', coin: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v10M9 9.5h4.5a2 2 0 010 5H9',
  men: 'M8 11a3 3 0 100-6 3 3 0 000 6zM2.500 20c0-4 2.500-6 5.500-6s5.500 2 5.500 6M16 5.500a3 3 0 010 5.500M17 14c2.700.5 4.500 2.500 4.500 6',
  horn: 'M2.500 13.500v7M3 14c7 1.500 12-2.500 13.500-11l4.500 1.500C20 14 12 21.500 3 20zM8 14.200l1.500 6M13 10.500l4 4M16.500 3c1-1 4 0 4.500 1.500',
  book: 'M12 6c-2-2-5-2-9-2v14c4 0 7 0 9 2 2-2 5-2 9-2V4c-4 0-7 0-9 2zM12 6v14', dice: 'M4 4h16v16H4zM8.500 8.500h.01M15.500 8.500h.01M12 12h.01M8.500 15.500h.01M15.500 15.500h.01',
  spirit: 'M5 21V10a7 7 0 0114 0v11l-3-2-2 2-2-2-2 2-2-2zM9.500 10.500h.01M14.500 10.500h.01', skull: 'M7 17a8 8 0 1110 0v3H7zM9 12h.01M15 12h.01M11 20v-2M14 20v-2',
  balduin: 'M4 21V9a8 8 0 0116 0v12zM4 13h16M4 17h16M9 9v4M15 9v4M12 13v4M8 17v4M16 17v4',
  isolde: 'M2 12c3-5 6.500-7 10-7s7 2 10 7c-3 5-6.500 7-10 7s-7-2-10-7zM12 9a3 3 0 100 6 3 3 0 000-6z',
  knut: 'M9 4h6l-2 4h-2zM11 8c-5 2-7 5-7 9 0 3 2 4 8 4s8-1 8-4c0-4-2-7-7-9M9 15h6',
  mechthild: 'M12 2c1 4 6 6 6 12a6 6 0 01-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9z',
  kunibert: 'M6 20v-9a6 6 0 0112 0v9l-6 1.500zM6 12h12M12 12v9M8.500 15.500h.01M15.500 15.500h.01', zwilling: 'M4 3l13 14M20 3L7 17M14 18l4-4M10 18l-4-4M17 17l3 4M7 17l-3 4',
  walburga: 'M9 21V11h6v10zM12 11V9M12 2c2 3 2 5 0 6-2-1-2-3 0-6zM6 21h12', namenlos: 'M12 3a9 9 0 100 18 9 9 0 000-18zM5 5l14 14M8 12h2M14 12h2',
  join: 'M5 4c0 6 7 5 7 11M19 4c0 6-7 5-7 11M12 21v-6M9 18l3 3 3-3',
  medal: 'M8 3l4 7 4-7M12 10a5.500 5.500 0 100 11 5.500 5.500 0 000-11zM12 13.500v4',
  w_ruhe: 'M19 14.500A8 8 0 119.500 5a6.500 6.500 0 009.500 9.500z', w_blut: 'M12 3a9 9 0 100 18 9 9 0 000-18zM9 8.500h.01M14.500 11h.01M10 15h.01', w_nebel: 'M3 8c3-2 5 2 9 0s6-2 9 0M3 13c3-2 5 2 9 0s6-2 9 0M6 18c2-1.500 4 1 6 0s4-1 6 0', w_flut: 'M12 3c3 4 5 6 5 9a5 5 0 01-10 0c0-3 2-5 5-9zM3 20c3-2 5 2 9 0s6-2 9 0',
  ahne: 'M4 18L3 7l5 4 4-7 4 7 5-4-1 11zM4 21h16',
  karte: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14',
  k_kampf: 'M4 3l11 12M20 3L9 15M5.500 12.500l6 6M18.500 12.500l-6 6M7.500 16.500L4 20M16.500 16.500L20 20', k_elite: 'M5 10C3 6 3 4 4 2c1 3 3 4 5 4h6c2 0 4-1 5-4 1 2 1 4-1 8M6 9c-1 7 3 12 6 13 3-1 7-6 6-13M9 12.500l2 1M15 12.500l-2 1M10 18h4',
  k_markt: 'M9 7C5 10 3 14 4 18c1 3 15 3 16 0 1-4-1-8-5-11zM8.500 3h7L14 7h-4zM12 11v7M14.500 12.500c-3-1.500-5 .8-2.500 2s2.500 3-2.500 2', k_schrein: 'M5 21V11a7 7 0 0114 0v10l-2.500-2-2.200 2L12 19l-2.300 2-2.200-2zM9.500 11v1.500M14.500 11v1.500',
  k_lager: 'M12 3c1 4 5 5 5 10a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3-1-5 1-9zM4 21l16-3M4 18l16 3', k_frage: 'M8 8.500C8 3 16.500 3 16.500 8c0 3.500-4.500 3.500-4.500 7.500M12 20v.200', k_truhe: 'M3 11h18v9H3zM3 11c0-4 2-6 5-6h8c3 0 5 2 5 6M10.500 10h3v4.500h-3z',
};
const icon = n => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'i'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICONS[n] || ICONS.spirit); s.append(p); return s;
};

// ---------- Knöpfe, Auswahl, Regler, Schalter ----------
const btn = (label, fn, cls = '', extra = {}) => h('button', { type: 'button', class: 'btn ' + cls, onclick: fn, ...extra }, label);
// Zweimal tippen statt confirm()
const sureBtn = (label, ask, fn, cls = '') => {
  let armed = false;
  const b = btn(label, () => { if (armed) return fn(); armed = true; b.textContent = ask; b.classList.add('warn'); setTimeout(() => { armed = false; b.textContent = label; b.classList.remove('warn'); }, 3500); }, cls);
  return b;
};
// Auswahl: Knöpfe nebeneinander, genau einer gedrückt. opts: [[wert, text], …]
const segment = (label, opts, cur, fn) => h('div', { class: 'seg', role: 'group', 'aria-label': label }, opts.map(([v, t]) => btn(t, () => fn(v), '', { 'aria-pressed': String(v === cur) })));
// Schieberegler. fn(zahl) beim Ziehen, stelle(zahl) setzt ihn von außen. --f ist der gefüllte Anteil der Schiene
const regler = (name, start, fn, { min = 0, max = 100, step = 5 } = {}) => {
  const r = h('input', { type: 'range', class: 'regler', min, max, step, 'aria-label': name, oninput: () => { fuell(); fn(+r.value); } }), fuell = () => r.style.setProperty('--f', (r.value - min) / (max - min));
  r.stelle = v => { r.value = v; fuell(); }; r.stelle(start); return r;
};
// Schalter an/aus. fn() beim Umlegen, stelle(an) setzt ihn von außen
const schalter = (name, an, fn) => { const s = h('button', { type: 'button', class: 'schalter', role: 'switch', 'aria-label': name, onclick: fn }); s.stelle = v => s.setAttribute('aria-checked', String(!!v)); s.stelle(an); return s; };

// ---------- Zahlen und Wertanzeige ----------
const num = n => Math.round(n).toLocaleString('de-DE');
const dec = n => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });
// Schild mit Symbol und Wert (Kopfzeile). Mit onclick wird ein Knopf daraus
const wert = (symbol, cls, props, ...kids) => h(props.onclick ? 'button' : 'span', { type: props.onclick ? 'button' : null, class: 'stat ' + cls, ...props }, symbol && icon(symbol), kids);

// ---------- Bilder und Wappen ----------
const UI = G.UI = { bild: null }; // bild(schlüssel, px, dann): Quelle der Porträts, setzt ui.js
const EMPTY = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
// Bild eines Trupps oder Gegners: gemalte Tafel aus assets/krieger (werkzeug/ui/hand/kunst.py), 480 × 560. Fehlt sie, zeichnet die 3D-Ansicht ein Porträt
const face = (key, px, cls) => h('img', { src: `assets/krieger/${key.replace('+', '_')}.webp`, alt: '', class: ['krieger', cls].filter(Boolean).join(' '), draggable: 'false', decoding: 'async', onerror: e => { const i = e.currentTarget; i.onerror = null; i.classList.remove('krieger'); i.src = EMPTY; i.dataset.bild = key + ' ' + px; UI.bild(key, px, src => i.src = src || EMPTY); } });
// Wappen des Trupptyps (js/wappen.js), dieselben Farben wie die Fahne auf dem Feld. Fusionen zeigen beide, Gegner und Helfer keines
const wappen = key => !G.CLASSES[key] && !G.FUSIONS[key] ? '' : h('span', { class: 'wappen', 'aria-hidden': 'true' }, G.parts(key).map(k => {
  const w = G.WAPPEN[k], N = 'http://www.w3.org/2000/svg', s = document.createElementNS(N, 'svg'), p = (d, art) => { const e = document.createElementNS(N, 'path'); e.setAttribute('d', d); e.setAttribute('class', art); s.append(e); };
  s.setAttribute('viewBox', '0 0 24 24'); s.style.color = w.zeichen; if (w.linie) p(w.linie, 'linie'); p(w.pfad, 'voll'); return h('i', { style: `--w1:${w.farbe};--w2:${w.zweit}` }, s);
}));
// Wahlkarte (Aussehen in style-k-wahl.css): Bild im Fenster, darunter Name, eine Zeile in Farbe, ein Satz. mehr: Einzelheiten beim Zeigen oder langen Drücken
const wahlkarte = ({ cls = '', bild, name, unter, mehr = [], i = 0, pick }, ...text) => { mehr = mehr.filter(Boolean); const fest = e => { for (const k of e.childNodes) if (k.nodeType === 3) k.data = k.data.replace(/ %/g, '\u00a0%'); else fest(k); return e; }; return fest(h('button', { type: 'button', class: 'wk ' + cls, style: `--i:${i}`, onclick: pick }, h('span', { class: 'wbild' }, h('img', { src: bild, alt: '', draggable: 'false' }), mehr.length > 0 && h('span', { class: 'wirkt' }, mehr)), h('span', { class: 'wtext' }, h('h3', {}, name), unter && h('span', { class: 'who' }, unter), text))); };
const grund = key => { const p = G.CLASSES[key] || G.FUSIONS[key] ? G.parts(key).map(k => G.WAPPEN[k]) : []; const matt = c => `color-mix(in oklab, ${c} 28%, #33281f)`; return p.length ? `--w1:${matt(p[0].farbe)};--w2:${matt(p[1] ? p[1].farbe : p[0].zweit)}` : null; }; // Bildgrund: Farben der Fahne, mit dunklem Holz gedämpft

// ---------- Fenster und Meldungen ----------
const modal = () => !!document.querySelector('dialog[open]'), shut = () => document.querySelectorAll('dialog[open]').forEach(d => d.close());
const inBox = (el, x, y) => { const r = el.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; };
function dialog(id, content, { lock, onclose, label } = {}) {
  const old = document.getElementById(id); if (old) old.remove();
  const d = h('dialog', { id, tabindex: -1, autofocus: true, 'aria-label': label }, content);
  d.addEventListener('cancel', e => { if (lock) e.preventDefault(); });
  if (lock) d.addEventListener('keydown', e => { if (e.key === 'Escape') e.preventDefault(); });
  else d.addEventListener('pointerdown', e => { if (e.target === d && !inBox(d, e.clientX, e.clientY)) d.close(); });
  d.addEventListener('close', () => { d.remove(); onclose && onclose(); });
  document.body.append(d); d.showModal(); d.focus(); d.scrollTop = 0; return d;
}
// Fensterkopf: Titel und Schließen. id: das Fenster, das der Knopf schließt
const dhead = (titel, id) => h('div', { class: 'dhead' }, h('h2', {}, titel), btn(icon('close'), () => document.getElementById(id).close(), 'x', { 'aria-label': 'Schließen' }));
// Kurze Meldung oben. cls: bad (Fehler), boo (Geister)
function toast(text, cls = '', oben = '14px') {
  const box = document.getElementById('toasts'), t = h('div', { class: 'toast ' + cls }, text); box.append(t); while (box.children.length > 3) box.firstChild.remove(); setTimeout(() => t.remove(), 2800 + Math.max(0, text.length - 40) * 40);
  box.style.top = oben; if (box.showPopover) { if (box.matches(':popover-open')) box.hidePopover(); box.showPopover(); } // liegt so auch über offenen Dialogen
}
Object.assign(UI, { h, icon, btn, sureBtn, segment, regler, schalter, num, dec, wert, face, wappen, wahlkarte, grund, modal, shut, inBox, dialog, dhead, toast });
}
