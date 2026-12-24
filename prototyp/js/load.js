// Ladebild: Foto der Burg bei Nacht (assets/ui/burg-nacht.jpg, im Spiel aufgenommen), Titel und schmaler Balken.
// Läuft vor allen anderen Skripten und braucht keins davon. LOADVIEW.set(0..1), LOADVIEW.done()
(() => {
  const el = document.getElementById('load'); if (!el) return;
  const img = el.querySelector('img'), bar = el.querySelector('.load-bar i'), text = el.querySelector('p'); let top = 0, got = 0;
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
