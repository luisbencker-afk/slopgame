// Karten von oben: Höhe, Wasser, Fels und Steilhang, Tor, gezeichnete Wege (G.ROUTES, dünn) und wirklich gelaufene (S.pfade, kräftig), dazu Kennzahlen aus prototyp/test/wegmass.js
// Aufruf: node werkzeug/karten-uebersicht.cjs [Seiten, sonst 1] [Karte Karte …] > datei.html
//         node werkzeug/karten-uebersicht.cjs 1 101 202 303 datei.png     (Endung .png oder .html, auch beide; PNG hat die Kennzahlen klein im Bild)
// Zusätze: --px=12 (Bildpunkte je Feld), --spalten=4. WEG_DAZU=entwurf.js lädt einen Entwurf für G.WEGSUCHE oder G.BERGE dazu, siehe wegmass.js
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { welt, miss, verschieden, mittel, teile } = require(path.join(__dirname, '../prototyp/test/wegmass.js'));
const args = process.argv.slice(2), wahl = (n, d) => { const a = args.find(a => a.startsWith(`--${n}=`)); return a ? +a.split('=')[1] : d; }, dateien = args.filter(a => /\.(png|html)$/i.test(a)), zahlen = args.filter(a => /^\d+$/.test(a)).map(Number);
const koop = Math.max(1, Math.min(6, zahlen[0] || 1)), karten = zahlen.length > 1 ? zahlen.slice(1) : [101, 202, 303, 404, 505, 606, 707, 808], PX = wahl('px', koop === 1 ? 10 : 8), SPALTEN = wahl('spalten', koop === 1 ? 4 : 3);
const FARBEN = [[214, 40, 40], [28, 86, 200], [150, 30, 170], [215, 110, 0]]; // eigene zwei Wege, dann die an den Grenzen

// ---------- kleines Bild samt PNG ----------
const bild = (w, h, f = [255, 255, 255]) => { const d = Buffer.alloc(w * h * 3); for (let i = 0; i < w * h; i++) { d[i * 3] = f[0]; d[i * 3 + 1] = f[1]; d[i * 3 + 2] = f[2]; } return { w, h, d }; };
const punkt = (b, x, y, f, a = 1) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= b.w || y >= b.h) return; const i = (y * b.w + x) * 3; for (let k = 0; k < 3; k++) b.d[i + k] = b.d[i + k] * (1 - a) + f[k] * a; };
const kreis = (b, x, y, r, f) => { for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) if ((i + .5 - x) ** 2 + (j + .5 - y) ** 2 <= r * r) punkt(b, i, j, f); };
const linie = (b, P, r, f) => { for (const [x, y] of teile(P, .7)) kreis(b, x, y, r, f); };
const TAB = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }), crc = b => { let c = 0xffffffff; for (const v of b) c = TAB[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const stueck = (art, d) => { const k = Buffer.concat([Buffer.from(art, 'latin1'), d]), o = Buffer.alloc(k.length + 8); o.writeUInt32BE(d.length, 0); k.copy(o, 4); o.writeUInt32BE(crc(k), k.length + 4); return o; };
const png = b => { const kopf = Buffer.alloc(13); kopf.writeUInt32BE(b.w, 0); kopf.writeUInt32BE(b.h, 4); kopf[8] = 8; kopf[9] = 2; const roh = Buffer.alloc((b.w * 3 + 1) * b.h); for (let y = 0; y < b.h; y++) b.d.copy(roh, y * (b.w * 3 + 1) + 1, y * b.w * 3, (y + 1) * b.w * 3); return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), stueck('IHDR', kopf), stueck('IDAT', zlib.deflateSync(roh)), stueck('IEND', Buffer.alloc(0))]); };
// Schrift 3 × 5, je Zeichen fünf Zeilen als Ziffer 0 bis 7
const SCHRIFT = { 0: '75557', 1: '26227', 2: '71747', 3: '71717', 4: '55711', 5: '74717', 6: '74757', 7: '71222', 8: '75757', 9: '75717', A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227', J: '11152', K: '55655', L: '44447', M: '57755', N: '65555', O: '25552', P: '65644', Q: '25563', R: '65655', S: '34216', T: '72222', U: '55557', V: '55552', W: '55775', X: '55255', Y: '55222', Z: '71247', '.': '00002', ',': '00024', '-': '00700', '+': '02720', ':': '02020', '/': '11244', '%': '51245' };
const text = (b, x, y, s, g = 2, f = [30, 30, 30]) => { for (const z of s.toUpperCase().replace(/Ä/g, 'AE').replace(/Ö/g, 'OE').replace(/Ü/g, 'UE')) { const m = SCHRIFT[z]; if (m) for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (m[j] >> (2 - i) & 1) for (let a = 0; a < g; a++) for (let c = 0; c < g; c++) punkt(b, x + i * g + a, y + j * g + c, f); x += 4 * g; } };

// ---------- eine Karte ----------
const mische = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t), STUFEN = [[-.5, [120, 150, 92]], [0, [158, 184, 116]], [.6, [214, 208, 144]], [1.3, [196, 158, 104]], [2.2, [150, 108, 78]], [3.5, [236, 232, 226]]];
const ton = h => { for (let i = 1; i < STUFEN.length; i++) if (h < STUFEN[i][0]) return mische(STUFEN[i - 1][1], STUFEN[i][1], Math.max(0, (h - STUFEN[i - 1][0]) / (STUFEN[i][0] - STUFEN[i - 1][0]))); return STUFEN[STUFEN.length - 1][1]; };
function male(G) {
  const C = G.CFG, drin = (x, z) => G.reach(x, z) > 0 && G.prog(x, z) > -4; let x0 = C.W, x1 = 0, z0 = C.H, z1 = 0;
  for (let c = 0; c < C.W; c++) for (let r = 0; r < C.H; r++) if (koop > 2 || drin(c + .5, r + .5) && G.prog(c + .5, r + .5) < 26) { x0 = Math.min(x0, c); x1 = Math.max(x1, c + 1); z0 = Math.min(z0, r); z1 = Math.max(z1, r + 1); }
  const b = bild((x1 - x0) * PX, (z1 - z0) * PX), H = (x, z) => G.land(x, z), an = ([x, z]) => [(x - x0) * PX, (z - z0) * PX];
  for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) {
    const x = x0 + (i + .5) / PX, z = z0 + (j + .5) / PX, c = x | 0, r = z | 0, p = G.prog(x, z), h = H(x, z); let f = ton(h);
    const licht = Math.max(.55, Math.min(1.35, 1 + (H(x + .2, z + .2) - H(x - .2, z - .2)) * .9)); f = f.map(v => Math.min(255, v * licht)); // Licht von oben links
    if (Math.floor(h / .5) !== Math.floor(H(x + 1 / PX, z) / .5) || Math.floor(h / .5) !== Math.floor(H(x, z + 1 / PX) / .5)) f = mische(f, [70, 50, 30], .3); // Höhenlinie je halber Meter
    if (G.waterDist(x, z) < .72) f = mische(f, [64, 128, 190], .75);
    if (p > 24.2) f = [110, 106, 104]; else if (!drin(x, z) || p < 0) f = mische(f, [52, 66, 50], .6);
    else if (G.isRock(c, r)) f = [70, 70, 78]; else if (G.isSteep(c, r)) f = (i + j) % 6 < 2 ? [60, 40, 34] : mische(f, [90, 60, 50], .35);
    punkt(b, i, j, f);
  }
  for (const q of G.BRIDGES) kreis(b, ...an([q.x, q.z]), PX * .45, [120, 74, 36]);
  const S = G.createGame({ seed: 7 });
  for (let s = 0; s < G.SIDES; s++) { const wege = S.pfade(s); wege.forEach((w, k) => linie(b, w.map(an), PX * .3, [255, 255, 255])); wege.forEach((w, k) => linie(b, w.map(an), PX * .18, FARBEN[k % 4])); }
  G.ROUTES.forEach(L => linie(b, L.map(an), Math.max(.8, PX * .07), [15, 15, 15]));
  for (const g of G.GATES) { kreis(b, ...an([g.x, g.z]), PX * .75, [20, 20, 20]); kreis(b, ...an([g.x, g.z]), PX * .5, [255, 214, 70]); }
  return b;
}
const f1 = v => v.toFixed(1), f2 = v => v.toFixed(2), alle = karten.map(k => { const G = welt(koop, k), m = miss(G, { lauf: false }), wege = m.seiten.flatMap(s => s.wege), zeit = m.seiten.map(s => mittel(s.wege.map(w => w.zeit)));
  return { k, m, b: male(G), zeilen: [`Karte ${k}, ${G.ORT}`, `Hoehe am Weg ${f2(mittel(wege.map(w => w.ueber)))}, hoechstens ${f2(Math.max(...wege.map(w => w.hoechst)))}`, `Berg ${f2(Math.max(...m.seiten.map(s => s.feldhoch)))}, getrennt ${f2(mittel(m.seiten.map(s => s.trennung)))}`, `Laufzeit ${zeit.map(f1).join(' / ')}`, `verworfen ${m.versuche}, Knick ${Math.round(Math.max(...wege.map(w => w.form.knick)))}`] }; });
const v = alle.length > 1 && verschieden(alle.map(a => a.m.seiten[0])), summe = v ? `Abstand je Kartenpaar ${f2(v.paar)}, Streuung links ${f2(v.links)}, rechts ${f2(v.rechts)}, Mitte ${f2(v.mitte)}` : '';

const html = () => `<!doctype html><html lang="de"><meta charset="utf-8"><title>Kartenübersicht</title><style>body{font:14px system-ui;margin:20px;background:#f4f2ec;color:#222}main{display:flex;flex-wrap:wrap;gap:18px}figure{margin:0;max-width:${koop === 1 ? 340 : 620}px}img{width:100%;display:block}figcaption{margin-top:6px;line-height:1.45}</style><h1>Kartenübersicht, ${koop} ${koop === 1 ? 'Seite' : 'Seiten'}</h1><p>Farbig: gelaufene Wege. Schwarz und dünn: gezeichnete Wege. Schraffiert: Steilhang. Dunkelgrau: Fels. Gelb: Tor. Höhenlinien je halber Meter. „Höhe am Weg“ ist der Abstand zum Mittel des Feldes gleicher Tiefe in Metern.</p><p>${summe}</p><main>${alle.map(a => `<figure><img alt="Karte ${a.k} von oben" src="data:image/png;base64,${png(a.b).toString('base64')}"><figcaption><b>${a.zeilen[0]}</b><br>${a.zeilen.slice(1).join('<br>').replace(/Hoehe/g, 'Höhe').replace(/hoechstens/g, 'höchstens')}</figcaption></figure>`).join('')}</main></html>`;
const blatt = () => { const w = Math.max(320, ...alle.map(a => a.b.w)) + 16, h = Math.max(...alle.map(a => a.b.h)) + 84, sp = Math.min(SPALTEN, alle.length), B = bild(sp * w + 16, Math.ceil(alle.length / sp) * h + 40, [244, 242, 236]); alle.forEach((a, n) => { const x = 16 + n % sp * w, y = 10 + ((n / sp) | 0) * h; for (let j = 0; j < a.b.h; j++) a.b.d.copy(B.d, ((y + j) * B.w + x) * 3, j * a.b.w * 3, (j + 1) * a.b.w * 3); a.zeilen.forEach((z, i) => text(B, x, y + a.b.h + 6 + i * 14, z, z.length * 8 < w ? 2 : 1)); }); text(B, 16, B.h - 20, summe); return png(B); };
if (!dateien.length) process.stdout.write(html()); for (const d of dateien) { fs.writeFileSync(d, /png$/i.test(d) ? blatt() : html()); console.log(`${d}: ${alle.length} Karten. ${summe}`); }
