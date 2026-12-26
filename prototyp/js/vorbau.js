// Die nächste Landschaft im Hintergrund: Ein Run wechselt zu jedem neuen Akt die Karte (S.reise.akte). Statt die Seite neu zu laden, entsteht die neue Karte
// schon während des laufenden Akts in kleinen Schritten, mit einem eigenen G, das vom gemeinsamen erbt (G.jeKarte in js/math.js). Figuren, Fotos und Shader bleiben.
// G.VORBAU_AUF({ karte, V, frei }) → { fertig, fehler, stand, wechsel() }   frei() = Millisekunden, die dieses Bild noch übrig hat
//  - karte: Kartennummer. V: Ansicht (js/view.js), sie baut die Welt und wärmt sie vor (V.vorbereiten)
//  - wechsel(): übernimmt die neue Karte in das gemeinsame G und in die Ansicht. Danach gilt sie überall, ein neues Spiel muss mit G.createGame entstehen
{
// Gelände rechnet ein eigener Faden aus denselben Regeldateien. Geht das nicht, rechnet diese Seite selbst, dann stockt sie einmal kurz
const rechne = (karte, koop) => new Promise((ok, nein) => {
  if (typeof Worker === 'undefined') return nein(Error('kein Worker')); const js = new URL((G.WURZEL || '') + 'js/', document.baseURI).href;
  const w = new Worker(js + 'vorbau-rechner.js'), uhr = setTimeout(() => { w.terminate(); nein(Error('Gelände braucht zu lange')); }, 60000);
  w.onmessage = e => { clearTimeout(uhr); w.terminate(); e.data.fehler ? nein(Error(e.data.fehler)) : ok(e.data); }; w.onerror = e => { clearTimeout(uhr); w.terminate(); nein(Error(e.message || 'Worker startet nicht')); };
  w.postMessage({ karte, koop });
});
// Eigenes G für eine Karte: erbt alles, überschreibt nur, was von der Karte abhängt. Je Datei ein Schritt
G.neueWelt = function* (karte, fertig) {
  const N = Object.create(G); N.VORBAU = true; N.MAPSEED = karte; N.FERTIG = fertig || null; N.M = Object.create(G.M); for (const f of G.KARTENTEILE) { f(N); yield; } return N;
};
const nimm = N => { for (const k of Object.keys(N)) if (k === 'M') Object.assign(G.M, N.M); else if (k !== 'VORBAU' && k !== 'FERTIG') G[k] = N[k]; };
G.VORBAU_AUF = ({ karte, V }) => {
  const o = { karte, fertig: false, fehler: null, stand: 0, wechsel, schritt }; let lauf = null, N = null, neu = null, aus = false;
  function* bau(raster) { N = yield* G.neueWelt(karte, raster); neu = yield* V.vorbereiten(N); }
  const los = r => { if (!aus) lauf = bau(r); };
  rechne(karte, G.KOOP).then(los, e => { console.info('Gelände entsteht auf der Seite selbst:', e.message); los(null); });
  // arbeitet höchstens ms Millisekunden; gibt true zurück, solange noch etwas zu tun ist
  function schritt(ms) {
    if (!lauf || o.fertig || o.fehler) return !o.fertig && !o.fehler; const t = performance.now();
    try { do { const r = lauf.next(); if (r.done) { o.fertig = true; lauf = null; return false; } o.stand++; if (r.value === 'pause') break; } while (performance.now() - t < ms); } catch (e) { console.warn('Vorbau der nächsten Landschaft:', e); o.fehler = e; lauf = null; }
    return !o.fehler;
  }
  function wechsel() { if (!o.fertig) return false; nimm(N); V.wechseln(neu); return true; }
  o.weg = () => { aus = true; lauf = null; if (neu) V.verwerfen(neu); };
  return o;
};
}
