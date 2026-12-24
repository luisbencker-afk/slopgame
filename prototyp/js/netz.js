// Verbindung zum Spielserver (server/index.js). Hält sie offen und verbindet nach einem Abbruch selbst neu. Was die Nachrichten bedeuten, steht in js/ui.js.
// G.NETZ.can: Diese Seite kommt von einem Server, der Mitspieler verbinden kann (nicht aus einer Datei, nicht eingebettet auf claude.ai).
{
const web = typeof location !== 'undefined' && /^http/.test(location.protocol), KEY = 'ahnenwacht.raum.', box = k => { try { return window[k]; } catch { return null; } };
const get = (st, k) => { try { return box(st).getItem(k); } catch { return null; } }, set = (st, k, v) => { try { box(st).setItem(k, v); } catch { /* kein Speicher: geht auch so */ } };
let ws = null, want = null, tries = 0, timer = 0, on = {};
const N = G.NETZ = {
  can: web && !G.FRAMED, code: null, up: false,
  get name() { return get('localStorage', 'ahnenwacht.name') || ''; }, set name(v) { set('localStorage', 'ahnenwacht.name', v); },
  knows: code => !!get('sessionStorage', KEY + code), // Dieser Tab hat in dem Raum schon einen Platz
  link: code => `${location.origin}${location.pathname}?raum=${code}`,
  start(handlers, code) { on = handlers; want = code ? { code } : {}; tries = 0; open(); },
  send(m) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); },
  stop(tell) { if (tell) N.send({ t: 'raus' }); want = null; N.code = null; N.up = false; clearTimeout(timer); const w = ws; ws = null; if (w) w.close(); },
};
function open() {
  clearTimeout(timer); const w = ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}${location.pathname.replace(/[^/]*$/, '')}ws`);
  w.onopen = () => { if (w !== ws) return; const name = N.name; N.send(want.code ? { t: 'rein', code: want.code, name, token: get('sessionStorage', KEY + want.code) || undefined } : { t: 'neu', name }); };
  w.onmessage = e => {
    if (w !== ws) return; const m = JSON.parse(e.data);
    if (m.t === 'platz') { want.code = N.code = m.code; set('sessionStorage', KEY + m.code, m.token); N.up = true; tries = 0; on.up && on.up(); return; }
    if (m.t === 'ersetzt') { N.stop(); return on.gone && on.gone('Ihr spielt in einem anderen Fenster weiter.'); }
    if (m.t === 'fehler' && !N.up) { N.stop(); return on.gone && on.gone(m.text); }
    on[m.t] && on[m.t](m);
  };
  w.onclose = () => {
    if (w !== ws || !want) return; const was = N.up; N.up = false; if (was) on.down && on.down();
    if (!want.code || !N.code && ++tries > 2) { N.stop(); return on.gone && on.gone('Der Spielserver ist nicht erreichbar.'); } // nie drin gewesen
    timer = setTimeout(open, Math.min(8000, 700 * 1.6 ** tries++));
  };
}
}
