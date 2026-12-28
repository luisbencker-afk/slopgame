// Chronik und Freischaltungen. Liest den Spielstand nur, ändert ihn nie; gespeichert wird im Browser des Spielers, für Solo, Koop und Online gemeinsam.
// Freigeschaltetes wirkt nur über Spieleraktionen ('schwur', 'erbe'), deshalb braucht der Server davon nichts zu wissen.
{
const KEY = 'ahnenwacht.chronik', leer = () => ({ taten: {}, runs: [], lauf: null, siege: [], name: {} }); // name: gefundene Buchstaben, siehe G.NAME in namenlos.js
let m = leer(); try { m = Object.assign(m, JSON.parse(localStorage.getItem(KEY))); } catch { /* kein Speicher */ }
// Fortschritt der Reise (js/reise.js): ruhm = Guthaben, baum = gelernte Fähigkeiten, lehr = gelernte Klassen, finster = höchste freie Stufe, stufe = zuletzt gewählte, gezahlt = Runs, deren Ruhm schon gutgeschrieben ist, tage = Karten des Tages
const Z = G.REISE, anfang = () => ({ ruhm: 0, baum: [], lehr: [...Z.START], finster: 0, stufe: 0, gezahlt: [], tage: {}, preis: {} });
if (Z && !m.reise) { m.reise = anfang(); const n = Object.keys(m.taten).length; m.reise.ruhm = n * Z.RUHM.tat; if (n || m.runs.length) m.reise.lehr = [...G.CLASS_KEYS]; } // wer schon gespielt hat, behält seine Fusionen und bekommt Ruhm für alte Taten
const ALT = [0, 3, 4, 5, 6, 8]; // Preise des ersten, kleinen Baums: Was damals gelernt wurde, bleibt und bringt beim Zurückgeben nur das zurück
if (Z && !m.reise.preis) m.reise.preis = Object.fromEntries(m.reise.baum.map(k => [k, ALT[+k[1]] || 0]));
const sichern = () => { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { /* gesperrt */ } };
const schwur = id => ({ art: 'schwur', id }), erbe = id => ({ art: 'erbe', id });
// e: { won, wave, g: Spielstand, lauf }
G.TATEN = {
  welle5: { name: 'Standgehalten', desc: 'Erreicht Welle 5.', lohn: schwur('zwilling'), ok: e => e.wave >= 5 },
  fusion3: { name: 'Meister der Fusionen', desc: 'Habt drei verschiedene Fusionen zugleich auf dem Feld.', lohn: schwur('balduin'), ok: e => new Set(e.g.units.map(u => u.key).filter(k => k.includes('+'))).size >= 3 },
  sieg: { name: 'Der Wald schweigt', desc: 'Besteht alle zehn Wellen.', lohn: schwur('namenlos'), ok: e => e.won },
  wolf: { name: 'Wolfstöter', desc: 'Besiegt das Wolfsrudel.', lohn: erbe('beutel'), ok: e => e.won && e.g.heer === 'wolf' },
  toten: { name: 'Totenruhe', desc: 'Besiegt das Totenheer.', lohn: erbe('knappe'), ok: e => e.won && e.g.heer === 'toten' },
  legion: { name: 'Eisenbrecher', desc: 'Besiegt die Eiserne Legion.', lohn: erbe('becher'), ok: e => e.won && e.g.heer === 'legion' },
  winter: { name: 'Tauwetter', desc: 'Besiegt die Weiße Schar im Winter.', ok: e => e.won && e.g.heer === 'winter' },
  sumpf: { name: 'Trockengelegt', desc: 'Besiegt die Moorbrut im Sumpf.', ok: e => e.won && e.g.heer === 'sumpf' },
  ruinen: { name: 'Kein Stein auf dem anderen', desc: 'Besiegt die Steinerne Garde in den Ruinen.', ok: e => e.won && e.g.heer === 'ruinen' },
  heere: { name: 'Herr aller Lande', desc: 'Besiegt jedes der sechs Heere.', ok: () => Object.keys(G.HEERE).every(k => m.taten[k]) },
  mauer: { name: 'Unversehrte Mauern', desc: 'Siegt mit mindestens 90 % der Burgleben.', ok: e => e.won && e.g.castle >= e.g.castleMax * .9 },
  eide: { name: 'Drei Eide', desc: 'Siegt mit drei verschiedenen Schwüren.', ok: () => m.siege.length >= 3 },
  name: { name: 'Beim Namen gerufen', desc: 'Ruft in der elften Nacht den ersten Burgherrn.', geheim: 1, ok: e => e.won && e.g.nacht === 2 },
  endlos: { name: 'Kein Ende in Sicht', desc: 'Erreicht Welle 15.', ok: e => e.wave >= 15 },
};
const offen = (art, id) => Object.entries(G.TATEN).every(([t, d]) => !d.lohn || d.lohn.art !== art || d.lohn.id !== id || m.taten[t]);
const id = g => g.trail + ':' + g.players.length, lauf = g => { if (!m.lauf || (m.lauf.basis || m.lauf.id) !== id(g)) m.lauf = { id: id(g), wellen: [], seen: [] }; return m.lauf; };
const pruefen = e => { const neu = []; for (const [t, d] of Object.entries(G.TATEN)) if (!m.taten[t] && d.ok(e)) { m.taten[t] = 1; neu.push(t); if (Z) m.reise.ruhm += Z.RUHM.tat; } return neu; };
const gutschrift = (rid, r, won) => { const q = m.reise; if (!Z || !r || q.gezahlt.includes(rid)) return null; const n = Math.round(r.ruhm * (1 + Z.FINSTER_RUHM * r.finster)); q.gezahlt = [rid, ...q.gezahlt].slice(0, 30); q.ruhm += n; const frei = won && r.finster >= q.finster && q.finster < G.FINSTER.length ? ++q.finster : 0; return { ruhm: n, frei }; };
const name = k => G.def(k).name, num = n => Math.round(n).toLocaleString('de-DE');
// Eine kurze Sage aus dem, was im Run wirklich passiert ist
function sage(g, l, won) {
  if (g.nacht) return won ? 'In der elften Nacht kam der, den keine Chronik nennt. Ihr rieft Eberhart, den ersten Burgherrn, und er ließ die Axt sinken. Einmal hatte ihn jemand gerufen. Mehr hatte er nie gewollt.' : 'Zehn Wellen hieltet ihr stand. In der elften Nacht kam der Schatten selbst, und der Name blieb euch im Hals stecken. Er wartet. Er hat immer gewartet.';
  const r = G.mulberry(g.trail + 17), eins = a => a[(r() * a.length) | 0], s = [], H = G.HEERE[g.heer], eide = [...new Set(g.players.map(p => p.schwur).filter(x => G.SCHWUERE[x]))];
  s.push(`${H ? H.name : 'Der Wald'} ${eins(H && H.kam || ['zog gegen eure Mauern', 'kam mit dem ersten Nebel', 'brach aus den Bäumen'])}${eide.length ? `, und ihr standet unter dem ${eide.map(x => G.SCHWUERE[x].name).join(' und dem ')}` : ', und ihr standet ohne Schwur'}.`);
  const f = l.wellen.find(w => w.neu); if (f) s.push(`${eins(['In', 'Vor'])} Welle ${f.w} trat zum ersten Mal ${eins(['eine Fusion', 'etwas Neues'])} an: ${name(f.neu)}.`);
  const b = [...g.units].sort((a, c) => c.total - a.total)[0]; if (b && b.total) s.push(`Keiner stritt härter als euer Trupp ${name(b.key)}: ${num(b.total)} Schaden.`);
  const x = [...l.wellen].sort((a, c) => c.burg - a.burg)[0]; if (x && x.burg >= 1 && (won || x.w !== g.wave)) s.push(`Am schwersten wog Welle ${x.w}. Sie kostete die Burg ${num(x.burg)} Leben${x.tot > 1 ? ` und warf ${x.tot} Trupps nieder` : ''}.`);
  s.push(won ? eins(['Dann schwieg der Wald.', 'Am Morgen stand die Burg noch.', 'Die Ahnen löschten ihre Lichter und schliefen.']) : `In Welle ${g.wave} ${eins(['brach das Tor', 'fielen die Mauern', 'erlosch das Feuer auf dem Bergfried'])}.`); return s.join(' ');
}
// ---------- Der Name ----------
const NA = G.NAME, fehlt = k => !!NA[k] && !m.name[k], dran = k => fehlt(k) && (k !== 'namenlos' || NA.AHNEN.every(x => x === k || m.name[x])); // seinen eigenen gibt er zuletzt
// Wer mit einem Schwur Welle NA.AB übersteht, hört von diesem Ahnen einen Buchstaben, höchstens einen je Run. eigen: Platz des Spielers im Online-Spiel
const lausche = (g, l, w, eigen) => { if (l.wort || w < NA.AB || g.phase === 'lost') return; const p = (eigen === undefined ? g.players : [g.players[eigen]]).find(p => dran(p.schwur)); if (p) { l.wort = p.schwur; m.name[p.schwur] = 1; } };
G.CHRONIK = {
  // Ahnenbaum und Lehrbriefe. lerne/lehre kaufen mit Ruhm und liefern true, wenn es geklappt hat
  baum: Z && {
    get stand() { return m.reise; }, hat: k => m.reise.baum.includes(k), offen: k => !G.BAUM[k].ab || G.BAUM[k].ab.some(a => m.reise.baum.includes(a)),
    lerne(k) { const q = m.reise, b = G.BAUM[k]; if (!b || q.baum.includes(k) || !this.offen(k) || q.ruhm < b.kost) return false; q.ruhm -= b.kost; q.baum.push(k); q.preis[k] = b.kost; sichern(); return true; },
    lehre(k) { const q = m.reise; if (!G.CLASSES[k] || q.lehr.includes(k) || q.ruhm < Z.LEHR) return false; q.ruhm -= Z.LEHR; q.lehr.push(k); sichern(); return true; },
    // Lehrbriefe im laufenden Run: Der dort schon verdiente Ruhm zählt mit. Das Guthaben darf bis zum Ende des Runs ins Minus, dann wird er gutgeschrieben
    reicht: (ks, verdient = 0) => m.reise.ruhm + verdient - Z.LEHR * ks.filter(k => !m.reise.lehr.includes(k)).length,
    lehreJetzt(ks) { const q = m.reise; for (const k of ks) if (G.CLASSES[k] && !q.lehr.includes(k)) { q.ruhm -= Z.LEHR; q.lehr.push(k); } sichern(); },
    verteile() { const q = m.reise; q.ruhm += q.baum.reduce((s, k) => s + (q.preis[k] || 0), 0); q.baum = []; q.preis = {}; sichern(); },
    vonVorn() { const q = m.reise; m.reise = { ...anfang(), gezahlt: q.gezahlt, tage: q.tage }; sichern(); },
    set stufe(n) { m.reise.stufe = Math.max(0, Math.min(m.reise.finster, n)); sichern(); }, get stufe() { return Math.min(m.reise.stufe, m.reise.finster); },
    // Ein aufgegebener Run (Spielstand als Text) bringt seinen Ruhm trotzdem
    aufgegeben(save) { try { const d = JSON.parse(save), g = d.reise && gutschrift(d.trail + ':' + (d.koop || 1), d.reise, false); if (g) sichern(); return g; } catch { return null; } },
  },
  // Der Name, soweit er bekannt ist: reihe = acht Plätze { ahne, wort, da }, voll = man kann ihn rufen, gerufen = er ist begraben
  name: { get reihe() { const g = !!m.taten.name; return NA.AHNEN.map(k => ({ ahne: k, wort: NA.WORT[NA[k].platz], da: g || !fehlt(k), satz: fehlt(k) ? '' : NA[k].satz })); }, get voll() { return !!m.taten.name || !NA.AHNEN.some(fehlt); }, get gerufen() { return !!m.taten.name; } },
  // Drei Schwüre zur Wahl. Ahnen, die noch schweigen, stehen vorn: zwei von drei Plätzen, solange es sie gibt. Bleibt beim Neuladen gleich
  angebot(g) { const frei = this.schwuere(), o = g.schwuere(frei), l = frei.filter(dran), r = G.mulberry(g.trail * 29 + g.cur * 977 + 11), neu = []; while (neu.length < 2 && l.length) neu.push(l.splice((r() * l.length) | 0, 1)[0]); for (const k of o) if (neu.length < 3 && !neu.includes(k)) neu.push(k); return neu; },
  get taten() { return m.taten; }, get runs() { return m.runs; },
  // Rekorde von vor der Chronik zählen mit
  alt(best) { if (best >= 5 && !m.taten.welle5) m.taten.welle5 = 1; if (best > 10 && !m.taten.sieg) m.taten.sieg = 1; if (best >= 15) m.taten.endlos = 1; sichern(); },
  schwuere: () => Object.keys(G.SCHWUERE).filter(k => offen('schwur', k)), erbe: () => Object.keys(G.ERBE).filter(k => offen('erbe', k)), get wahl() { return m.erbe || null; }, set wahl(v) { m.erbe = v; sichern(); },
  // Wellenspiel neu begonnen: Die Karte des Tages hat jedes Mal denselben Würfel, trotzdem zählt jeder Versuch für sich
  neu(g) { if (g.wellen) { m.lauf = { id: id(g) + ':' + Date.now(), basis: id(g), wellen: [], seen: [] }; sichern(); } },
  vor(g) { const l = lauf(g); l.burg = g.castle; const neu = g.units.map(u => u.key).find(k => k.includes('+')); l.fusion = !l.seen.length && neu ? neu : null; if (neu) l.seen = [1]; },
  nach(g, eigen) { // nach jeder Welle, auch nach der letzten: liefert neue Taten
    const l = lauf(g), w = g.phase === 'bless' ? g.wave - 1 : g.wave; if (!l.wellen.some(x => x.w === w)) l.wellen.push({ w, burg: Math.max(0, (l.burg === undefined ? g.castle : l.burg) - g.castle), tot: g.lastReport.filter(x => x.fell).length, neu: l.fusion || undefined }); l.fusion = null; if (g.wellen) { sichern(); return []; } lausche(g, l, w, eigen); // Wellenspiel: kein Ruhm, keine Taten, keine Buchstaben
    const won = g.phase === 'won', e = { won, wave: g.wave, g }; if (won) { const s = g.schwur; if (G.SCHWUERE[s] && !m.siege.includes(s)) m.siege.push(s); }
    const neu = pruefen(e); (l.taten || (l.taten = [])).push(...neu); sichern(); return neu;
  },
  ende(g, won) { // Sage und Taten dieses Runs; derselbe Run steht nur einmal im Buch
    const l = lauf(g), text = sage(g, l, won), top = [...g.units].sort((a, b) => b.total - a.total)[0], e = { id: l.id, won: won || m.runs.some(x => x.id === l.id && x.won), wave: g.nacht ? G.CFG.WAVES : g.wave, ...(g.nacht ? { nacht: g.nacht } : {}), ...(g.wellen ? { wellen: 1 } : {}), heer: g.heer, schwur: g.schwur, top: top ? top.key : null, text, n: g.players.length };
    m.runs = [e, ...m.runs.filter(x => x.id !== l.id)].slice(0, 20); const taten = l.taten || []; l.taten = []; const lohn = g.reise ? gutschrift(l.id, g.reise, won) : null; if (g.tag) { const t = m.reise.tage; t[g.tag] = Math.max(t[g.tag] || 0, g.wave); } sichern(); return { text, taten, lohn, wort: l.wort && !g.endless && !g.nacht ? l.wort : null };
  },
};
}
