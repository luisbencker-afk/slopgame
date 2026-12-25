// Ruhige Tavernenmusik in Schleife. G.MUSIK: an (bool), laut (0..1), stelle({ an, laut }), pegel(f) senkt vorübergehend ab.
// Zwei Spieler lösen sich ab: Der nächste blendet ein, während der alte ausklingt. Geladen wird erst nach dem ersten Klick, vorher dürfen Browser nichts abspielen.
(() => {
  const DATEI = 'assets/musik/taverne.mp3', BLENDE = 5, STILLE = 1.5, KEY = 'ahnenwacht-musik'; // STILLE: Pause am Ende der Aufnahme
  let w = { an: true, laut: .35 }; try { w = Object.assign(w, JSON.parse(localStorage.getItem(KEY))); } catch { /* gesperrt */ }
  let spieler = null, vorn = 0, frei = false, senke = 1, ist = 0, uhr = 0;
  const neu = () => { const a = new Audio(); a.preload = 'auto'; a.src = DATEI; a.volume = 0; a.anteil = 0; a.onerror = () => { frei = false; clearInterval(uhr); uhr = 0; console.warn('Musik fehlt:', DATEI); }; return a; };
  const start = a => { const p = a.play(); if (p) p.catch(() => {}); };
  function takt() {
    const soll = w.an && !document.hidden ? w.laut * w.laut * 1.6 * senke : 0; ist += Math.max(-.02, Math.min(.02, soll - ist));
    if (soll === 0 && ist < .002) { ist = 0; spieler.forEach(a => a.pause()); clearInterval(uhr); uhr = 0; return; }
    const a = spieler[vorn], b = spieler[1 - vorn];
    if (a.duration && a.currentTime > a.duration - STILLE - BLENDE && b.paused) { b.currentTime = 0; start(b); vorn = 1 - vorn; }
    spieler.forEach((x, i) => { x.anteil = Math.max(0, Math.min(1, x.anteil + (i === vorn ? 1 : -1) * .05 / BLENDE)); x.volume = Math.min(1, ist * Math.sin(x.anteil * Math.PI / 2)); if (i !== vorn && !x.anteil && !x.paused) x.pause(); });
  }
  function weiter() { if (!frei || !w.an || document.hidden || uhr) return; if (!spieler) spieler = [neu(), neu()]; start(spieler[vorn]); uhr = setInterval(takt, 50); }
  const los = () => { frei = true; removeEventListener('pointerup', los, true); removeEventListener('keydown', los, true); weiter(); };
  addEventListener('pointerup', los, true); addEventListener('keydown', los, true); document.addEventListener('visibilitychange', weiter);
  window.G = window.G || {};
  G.MUSIK = { get an() { return w.an; }, get laut() { return w.laut; }, pegel(f) { senke = f; if (f) weiter(); }, stelle(x) { Object.assign(w, x); try { localStorage.setItem(KEY, JSON.stringify(w)); } catch { /* gesperrt */ } weiter(); } };
})();
