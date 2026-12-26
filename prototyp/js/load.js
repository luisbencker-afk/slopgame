// Ladebild: bei jedem Start eines von vier gemalten Motiven (assets/ui/lade-*.jpg, Skript: werkzeug/ladebild) mit einer kurzen Sage, Titel und schmalem Balken.
// Läuft vor allen anderen Skripten und braucht keins davon. LOADVIEW.set(0..1), LOADVIEW.done()
(() => {
  const el = document.getElementById('load'); if (!el) return;
  const img = el.querySelector('img'), bar = el.querySelector('.load-bar i'), text = el.querySelector('p'); let top = 0, got = 0;
  const SAGEN = [
    ['burg', 'Die Nacht der Feuer', 'Dreimal brannte die Burg, und dreimal stand am Morgen noch einer auf der Mauer.'],
    ['hirsch', 'Der Hirschkönig', 'Als der letzte Baum des alten Waldes fiel, stand er auf. Seither zählt er die Schläge der Äxte.'],
    ['ahne', 'Die Ahnen', 'Wer die Burg im Leben hielt, hält sie auch im Tod. Nachts hört man ihre Schwerter auf dem Stein.'],
    ['wolf', 'Die Graue Mutter', 'Man nahm ihr sieben Junge. Sie kam mit siebenhundert zurück.'],
  ];
  const [bild, name, sage] = SAGEN[Math.floor(Math.random() * SAGEN.length)]; el.querySelector('h2').textContent = name; el.querySelector('q').textContent = sage; img.src = `assets/ui/lade-${bild}.jpg`;
  const titel = document.getElementById('titelbild'); if (titel) { titel.className = bild; titel.querySelector('img').src = img.src; const f = titel.querySelector('.funken'); for (let i = 0; i < 26; i++) { const e = document.createElement('i'), z = Math.random; e.style.cssText = `left:${(z() * 100).toFixed(1)}%;--w:${(1.5 + z() * 3).toFixed(1)}px;--d:${(9 + z() * 13).toFixed(1)}s;--s:${(-z() * 22).toFixed(1)}s;--x:${(z() * 160 - 60).toFixed(0)}px`; f.append(e); } } // dasselbe Gemälde trägt danach die Startansicht
  const show = () => img.classList.add('da'); if (img.complete) show(); else img.addEventListener('load', show);
  const set = p => {
    if (p < top) return; top = Math.min(1, p); el.setAttribute('aria-valuenow', Math.round(top * 100)); bar.style.transform = `scaleX(${top})`;
    const t = top < .35 ? 'Die Burg wird errichtet' : top < .7 ? 'Der Wald wächst' : 'Die Krieger sammeln sich'; if (text.textContent !== t) text.textContent = t;
  };
  const onScript = e => { if (e.target.tagName === 'SCRIPT') set(.2 * Math.min(1, ++got / 27)); }; // die Skripte sind die ersten 20 %
  document.addEventListener('load', onScript, true);
  window.LOADVIEW = { SCRIPTS: .2, set, done() { document.removeEventListener('load', onScript, true); set(1); setTimeout(() => el.classList.add('done'), 250); setTimeout(() => el.remove(), 1500); } };
  set(.02);
})();
