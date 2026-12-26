// Läuft als Worker: rechnet das Gelände einer Karte aus denselben Dateien wie die Seite und schickt Entwurf und Höhenraster zurück (js/vorbau.js, terrain-koop.js)
onmessage = e => {
  try {
    globalThis.G = { KOOP: e.data.koop, MAPSEED: e.data.karte, VORBAU: true };
    importScripts('math.js', 'data.js', 'terrain.js', 'orte.js', 'berge.js', 'wegsuche.js', 'terrain-koop.js');
    G.land(30, 30); G.land(-20, -20); G.waterDist(30, 30); const t = G.TAFELN;
    postMessage({ samen: G.MAPSAMEN, versuche: G.MAPTRIES, wasser: t.wasser, nah: t.nah, fern: t.fern }, [t.wasser.buffer, t.nah.buffer, t.fern.buffer]);
  } catch (x) { postMessage({ fehler: String(x && x.message || x) }); }
};
