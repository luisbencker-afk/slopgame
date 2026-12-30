// Gemälde hinter der Wegekarte: je Schauplatz ein altes Ölbild aus assets/karten, abgedunkelt und auf das Bildschirmmaß gebracht. js/ui-reise.js legt Wege und Stationen darüber.
// G.KARTENBILD({ W, H, samen, ort }) → Promise mit einer Bildadresse, null ohne Zeichenfläche. Das letzte Bild wird gemerkt.
{
// Bild, Farbe (Filter), Höhe des Blickpunkts im Bild 0..1. Nur die oberen zwei Drittel der Vorlagen sind gemalt, darunter sind sie schwarz
const BILD = {
  wald:   [['x_bach', 'none', .5], ['x_schloss', 'saturate(.8)', .5]],
  winter: [['w_ruhe', 'none', .45], ['w_nebel', 'brightness(.8)', .55]],
  sumpf:  [['x_bach', 'sepia(.5) hue-rotate(28deg) saturate(.8)', .5], ['w_ruhe', 'sepia(.5) hue-rotate(40deg) saturate(.8)', .5]],
  ruinen: [['b_burg', 'saturate(.7) brightness(.8)', .42], ['x_schloss', 'sepia(.3) saturate(.8)', .5]],
};
let letzt = null;
const lade = n => new Promise((ok, nein) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => nein(new Error('Gemälde fehlt: ' + n)); i.src = `${G.WURZEL || ''}assets/karten/${n}.jpg`; });
async function male({ W, H, samen, ort }) {
  const l = BILD[ort] || BILD.wald, [name, farbe, blick] = l[(samen >>> 0) % l.length], bild = await lade(name), k = document.createElement('canvas'); k.width = Math.ceil(W); k.height = Math.ceil(H); const c = k.getContext('2d'); if (!c) return null;
  const b = Math.max(W, H * 1.02), top = Math.min(0, Math.max(H - b * .98, H / 2 - b * blick)); c.imageSmoothingQuality = 'high'; c.fillStyle = '#0a0706'; c.fillRect(0, 0, W, H); c.filter = farbe; c.drawImage(bild, 0, 0, 800, 800, (W - b) / 2, top, b, b); c.filter = 'none';
  // Firnis: überall dunkel, damit Stationen und Schrift vorn stehen, am Rand fast schwarz
  c.fillStyle = '#0a07067d'; c.fillRect(0, 0, W, H); const r = c.createRadialGradient(W * .55, H * .5, 0, W * .55, H * .5, Math.max(W, H) * .62); r.addColorStop(0, '#0a070620'); r.addColorStop(1, '#0a0706e6'); c.fillStyle = r; c.fillRect(0, 0, W, H);
  const o = await new Promise(ok => { k.toBlob(ok, 'image/jpeg', .9); }); return o && URL.createObjectURL(o);
}
G.KARTENBILD = o => { const id = [o.samen, o.W, o.H, o.ort].join(); if (letzt && letzt.id === id) return letzt.p; if (letzt) letzt.p.then(u => u && URL.revokeObjectURL(u)); const p = male(o).catch(e => { console.warn('Kartenbild', e); return null; }); letzt = { id, p }; return p; };
}
