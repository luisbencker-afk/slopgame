// Gemälde hinter der Wegekarte: je Akt ein altes Ölbild aus assets/karten, das im Dunkel in das nächste übergeht. js/ui-reise.js legt Wege und Stationen darüber.
// G.KARTENBILD({ W, H, samen, orte: [ort je Akt], grenzen: [y Akt 1/2, y Akt 2/3] }) → Promise mit einer Bildadresse, null ohne Zeichenfläche. Das letzte Bild wird gemerkt.
{
// Bild, Farbe (Filter), Höhe des Blickpunkts im Bild 0..1. Nur die oberen zwei Drittel der Vorlagen sind gemalt, darunter sind sie schwarz
const BILD = {
  wald:   [['s_burg', 'brightness(.84) contrast(1.1) saturate(1.05)', .5], ['f_rinde', 'hue-rotate(38deg) saturate(.8) brightness(1.05)', .42]],
  winter: [['f_eile', 'hue-rotate(205deg) saturate(.5) brightness(1.05)', .62], ['w_ruhe', 'grayscale(1) sepia(.45) hue-rotate(172deg) brightness(.85) contrast(1.15)', .48]],
  sumpf:  [['w_ruhe', 'sepia(.55) hue-rotate(48deg) saturate(1.1) brightness(.72) contrast(1.15)', .55], ['w_nebel', 'sepia(.6) hue-rotate(58deg) saturate(.95) brightness(.72) contrast(1.2)', .6]],
  ruinen: [['mechthild', 'brightness(.82)', .5], ['w_blut', 'hue-rotate(22deg) saturate(.75) brightness(1.05)', .42], ['b_burg', 'sepia(.25) brightness(.9) contrast(1.12)', .45]],
};
let letzt = null;
const lade = n => new Promise((ok, nein) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => nein(new Error('Gemälde fehlt: ' + n)); i.src = `${G.WURZEL || ''}assets/karten/${n}.jpg`; });
const flaeche = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return [c, c.getContext('2d')]; };
async function male({ W, H, samen, orte, grenzen }) {
  const f = Math.min(1.5, Math.max(1, window.devicePixelRatio || 1)), [k, c] = flaeche(W * f, H * f); if (!c) return null; c.scale(f, f); c.fillStyle = '#070504'; c.fillRect(0, 0, W, H);
  const y = [H, ...grenzen, 0], war = [], wahl = orte.map((o, i) => { const l = BILD[o] || BILD.wald, frei = l.filter(b => !war.includes(b[0])), b = (frei.length ? frei : l)[((samen >>> 0) + i) % (frei.length || l.length)]; war.push(b[0]); return b; }), bilder = await Promise.all(wahl.map(b => lade(b[0])));
  wahl.forEach(([, farbe, blick], i) => {
    const weich = i ? 80 : 0, oben = Math.max(0, y[i + 1] - 80), unten = Math.min(H, y[i] + weich), h = unten - oben, b = Math.max(W, h * 1.02), top = Math.min(0, Math.max(h - b * .98, h / 2 - b * blick)), [m, g] = flaeche(W * f, h * f); g.scale(f, f);
    g.imageSmoothingQuality = 'high'; g.filter = farbe; g.drawImage(bilder[i], 0, 0, 800, 800, (W - b) / 2, top, b, b); g.filter = 'none'; g.globalCompositeOperation = 'destination-in';
    const v = g.createLinearGradient(0, 0, 0, h), r = 160 / h; if (y[i + 1] > 0) { v.addColorStop(0, '#0000'); v.addColorStop(r * .5, '#0008'); v.addColorStop(r, '#000'); } else v.addColorStop(0, '#000'); if (i) { v.addColorStop(1 - r, '#000'); v.addColorStop(1 - r * .5, '#0008'); v.addColorStop(1, '#0000'); } else v.addColorStop(1, '#000'); g.fillStyle = v; g.fillRect(0, 0, W, h);
    c.drawImage(m, 0, oben, W, h);
  });
  // Firnis: dunkle Ränder, in der Mitte bleibt das Licht
  const s = c.createLinearGradient(0, 0, W, 0); s.addColorStop(0, '#070504b3'); s.addColorStop(.2, '#07050426'); s.addColorStop(.8, '#07050426'); s.addColorStop(1, '#070504b3'); c.fillStyle = s; c.fillRect(0, 0, W, H);
  const b = await new Promise(ok => { k.toBlob(ok, 'image/jpeg', .9); }); return b && URL.createObjectURL(b);
}
G.KARTENBILD = o => { const id = [o.samen, o.W, o.H, o.orte].join(); if (letzt && letzt.id === id) return letzt.p; if (letzt) letzt.p.then(u => u && URL.revokeObjectURL(u)); const p = male(o).catch(e => { console.warn('Kartenbild', e); return null; }); letzt = { id, p }; return p; };
}
