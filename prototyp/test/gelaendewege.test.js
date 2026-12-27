// Wege der Gegner und Gelände: Wege sind von Karte zu Karte verschieden, meiden Höhen, sehen glatt aus und bleiben fair. Kennzahlen aus wegmass.js
// Aufruf: node gelaendewege.test.js [Solokarten, sonst 32] [Nummer der ersten, sonst 1] · -v zeigt jede Karte. Ansehen: werkzeug/karten-uebersicht.cjs
const { spawn } = require('child_process'), { welt, miss, verschieden, mittel } = require('./wegmass.js');

// ---------- Schwellen ----------
// Dahinter: alter Stand (95a4e7c) auf drei Sätzen zu 32 Solokarten | grober Probeentwurf mit Wegsuche um die alten Hügel herum
// Verschiedenheit, seitliche Lage in Feldern bei den Tiefen 3 bis 15
const PAAR_MIN = 2.2;       // mittlerer Abstand der Wege zweier Karten: 1.5 bis 1.7 | 2.9 bis 3.2
const AEHNLICH_MIN = 1.05;  // Abstand, den neun von zehn Kartenpaaren übertreffen: .85 bis .98 | 1.18 bis 1.25
const RAND_MIN = 1.8;       // Streuung des linken und des rechten Wegs: 1.25 bis 1.56 | 2.1 bis 3.0
const MITTE_MIN = 1.6;      // Streuung der Mitte zwischen beiden, alte Wege lagen immer spiegelbildlich: .95 bis 1.06 | 2.2 bis 2.3
// Höhe, Tiefe 3 bis 16, immer gegen das Feld gleicher Tiefe
const UEBER_MAX = -.06;     // mittlere Höhe über dem Feld in Metern: .00 bis .06 | −.10 bis −.14
const RANG_MAX = .48;       // Anteil des Feldes, der tiefer liegt als der Weg: .51 bis .52 | .42 bis .46
const GERADE_MAX = -.05;    // mittlere Höhe gegenüber der Geraden vom Waldrand zum Tor: −.02 bis .01 | −.11 bis −.18
const HANG_MAX = .87;       // Steigung am Weg geteilt durch die des Feldes: .91 bis .95 | .79 bis .83
const HOCH = .9, HOCH_MAX = .22;     // Anteil der Wege, die mehr als .9 m über das Feld klettern: .33 bis .48 | .08 bis .16
const GIPFEL = .8, GIPFEL_MAX = .15; // Anteil der Wege, die über 80 % der höchsten Erhebung ihrer Seite laufen (nur wenn sie über 1 m hoch ist): .22 bis .30 | .03 bis .11
// Form der gezeichneten Wege, jeder einzelne
const KNICK_MAX = 80, ZACKEN_MAX = 1.05, ZURUECK_MAX = 1.5, UMWEG_MAX = 1.4; // Grad auf 3 Feldern, Zittern, Felder zurück zum Wald, Länge gegen Luftlinie: 65, 1.02, 0, 1.11
const START = -12, START_ABW = 1.5, ZIEL_ABW = .3;
// Zwei eigene Wege: Anteil der Strecke mit mindestens 4 Feldern Abstand
const GETRENNT_MIN = .2, GETRENNT_MITTEL = .5; // .36 und .78
// Gleich weit: Laufzeit samt Wasser und Anstieg, längste gegen kürzeste
const SOLO_SPANNE = 1.2, KOOP_SPANNE = 1.15;   // 1.11 und 1.09
const KOOP = [[2, 22], [2, 3000006], [3, 7], [3, 1000012], [6, 5]], TEILE = 4;
// ---------- Ende der Schwellen ----------

if (process.argv[2] === 'teil') { for (const a of process.argv.slice(3)) { const [k, n] = a.split(':').map(Number); console.log(JSON.stringify(miss(welt(k, n)))); } return; }
const zahl = process.argv.slice(2).filter(a => /^\d+$/.test(a)).map(Number), viel = process.argv.includes('-v'), n = zahl[0] || 32, ab = zahl[1] || 1, t0 = Date.now(), f = v => +v.toFixed(2);
const solo = Array.from({ length: n }, (_, i) => [1, ((ab + i) % 4) * 1e6 + (ab + i) * 137]), doppelt = [solo[0], KOOP[0]], liste = [...[...KOOP].reverse(), ...solo, ...doppelt]; // die großen Karten zuerst, die Wiederholungen in einem anderen Prozess
const teil = l => new Promise(gut => { let out = '', err = ''; const p = spawn(process.execPath, [__filename, 'teil', ...l.map(a => a.join(':'))]); p.stdout.on('data', d => out += d); p.stderr.on('data', d => err += d); p.on('exit', code => gut({ code, err, l: out.trim() ? out.trim().split('\n').map(z => JSON.parse(z)) : [] })); });
Promise.all(Array.from({ length: TEILE }, (_, t) => teil(liste.filter((_, i) => i % TEILE === t)))).then(teile => {
  let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FEHLER', m); } }, alle = [];
  teile.forEach((t, k) => { ok(!t.code, 'Absturz: ' + t.err.trim().split('\n').slice(0, 6).join('\n')); t.l.forEach((m, i) => { alle[k + i * TEILE] = m; }); }); if (bad) { process.exitCode = 1; return; }
  const koop = alle.slice(0, KOOP.length).reverse(), eins = alle.slice(KOOP.length, KOOP.length + n), nochmal = alle.slice(KOOP.length + n), S = eins.map(m => m.seiten[0]), W = S.flatMap(s => s.wege.map(w => ({ ...w, berg: s.feldhoch })));
  if (viel) for (const m of [...eins, ...koop]) m.seiten.forEach((s, i) => console.log(`${m.koop}:${m.karte} Seite ${i}, ${m.versuche} verworfen, Berg ${f(s.feldhoch)}, getrennt ${f(s.trennung)}` + s.wege.map(w => `\n    quer ${w.quer.map(q => q === null ? '-' : q.toFixed(1)).join(' ')} | über Feld ${f(w.ueber)}, höchstens ${f(w.hoechst)}, Gerade ${f(w.gerade.ueber)} | Zeit ${f(w.zeit)} | Knick ${f(w.form.knick)}, Umweg ${f(w.form.umweg)}`).join('')));
  const kleiner = (v, max, m) => ok(v <= max, `${m}: ${v.toFixed(3)}, höchstens ${max}`), groesser = (v, min, m) => ok(v >= min, `${m}: ${v.toFixed(3)}, mindestens ${min}`);
  // (a) Verschiedenheit
  const v = verschieden(S); groesser(v.paar, PAAR_MIN, 'Wege zweier Karten zu ähnlich'); groesser(v.aehnlich, AEHNLICH_MIN, 'zu viele fast gleiche Kartenpaare'); groesser(Math.min(v.links, v.rechts), RAND_MIN, 'Wege streuen zu wenig'); groesser(v.mitte, MITTE_MIN, 'Wege liegen immer spiegelbildlich um die Mitte');
  // (b) Höhe
  const h = { ueber: mittel(W.map(w => w.ueber)), rang: mittel(W.map(w => w.rang)), gerade: mittel(W.map(w => w.ueber - w.gerade.ueber)), hang: mittel(W.map(w => w.hang)) / mittel(S.map(s => s.feldhang)), hoch: mittel(W.map(w => +(w.hoechst > HOCH))), gipfel: mittel(W.map(w => +(w.berg > 1 && w.hoechst > GIPFEL * w.berg))) };
  kleiner(h.ueber, UEBER_MAX, 'Wege liegen nicht tiefer als das Feld'); kleiner(h.rang, RANG_MAX, 'Wege suchen nicht das flachere Gebiet'); kleiner(h.gerade, GERADE_MAX, 'Wege liegen nicht tiefer als die Gerade zum Tor'); kleiner(h.hang, HANG_MAX, 'Wege sind zu steil'); kleiner(h.hoch, HOCH_MAX, 'zu viele Wege klettern'); kleiner(h.gipfel, GIPFEL_MAX, 'zu viele Wege führen über einen Gipfel');
  // (c) bis (e) jeder Weg für sich
  const form = { knick: 0, zacken: 0, zurueck: 0, umweg: 0 };
  for (const m of [...eins, ...koop]) m.seiten.forEach((s, i) => { const wo = `Karte ${m.karte} mit ${m.koop}, Seite ${i}`; ok(s.wege.length >= 2, wo + ': zu wenige Wege'); ok(s.angekommen === 1, `${wo}: nur ${f(s.angekommen * 100)} % erreichen das Tor`); groesser(s.trennung, GETRENNT_MIN, wo + ': beide Wege sind fast derselbe');
    s.wege.forEach((w, k) => { const F = w.form, d = `${wo}, Weg ${k}`; for (const e in form) form[e] = Math.max(form[e], F[e]); kleiner(F.knick, KNICK_MAX, d + ': scharfer Knick'); kleiner(F.zacken, ZACKEN_MAX, d + ': Zacken'); kleiner(F.zurueck, ZURUECK_MAX, d + ': läuft zurück'); kleiner(F.umweg, UMWEG_MAX, d + ': großer Umweg'); ok(!F.kreuz, d + ': Schleife'); ok(Math.abs(F.start - START) <= START_ABW, `${d}: beginnt bei Tiefe ${f(F.start)}`); kleiner(F.ziel, ZIEL_ABW, d + ': endet nicht im Tor'); ok(F.offen, d + ': kommt im Fels aus dem Wald'); kleiner(w.ziel, 1.5, d + ': gelaufener Weg endet nicht am Tor'); ok(w.frei, d + ': läuft durch Fels'); }); });
  const getrennt = mittel(S.map(s => s.trennung)); groesser(getrennt, GETRENNT_MITTEL, 'Wege einer Seite liegen zu nah beieinander');
  const zeit = s => mittel(s.wege.map(w => w.zeit)), weit = l => Math.max(...l) / Math.min(...l), sp = weit(S.map(zeit)); kleiner(sp, SOLO_SPANNE, 'Weglänge schwankt zwischen Solokarten'); const ks = koop.map(m => weit(m.seiten.map(zeit))); koop.forEach((m, i) => kleiner(ks[i], KOOP_SPANNE, `Karte ${m.karte} mit ${m.koop}: Seiten ungleich weit`));
  // (f) gleicher Samen, gleiche Wege
  ok(JSON.stringify(nochmal[0]) === JSON.stringify(eins[0]) && JSON.stringify(nochmal[1]) === JSON.stringify(koop[0]), 'gleiche Kartennummer, andere Wege');
  console.log(`gelaendewege: ${bad ? bad + ' Fehler' : 'bestanden'} (${n} Solokarten ab ${ab}, ${KOOP.length} Koopkarten, ${Math.round((Date.now() - t0) / 1000)} s)
  Verschieden: Paar ${f(v.paar)}, ähnlichstes Zehntel ${f(v.aehnlich)}, links ${f(v.links)}, rechts ${f(v.rechts)}, Mitte ${f(v.mitte)}
  Höhe am Weg: über Feld ${f(h.ueber)}, Rang ${f(h.rang)}, gegen Gerade ${f(h.gerade)}, Hang ${f(h.hang)}, klettert ${f(h.hoch)}, Gipfel ${f(h.gipfel)}, Berge im Mittel ${f(mittel(S.map(s => s.feldhoch)))}
  Form: ${Object.entries(form).map(([k, x]) => k + ' ' + f(x)).join(', ')} · getrennt ${f(getrennt)} · Zeit ${f(mittel(S.map(zeit)))}, Spanne ${f(sp)}, Koop ${ks.map(f).join(' ')} · Entwürfe verworfen ${f(mittel(eins.map(m => m.versuche)))}`); process.exitCode = bad ? 1 : 0;
});
