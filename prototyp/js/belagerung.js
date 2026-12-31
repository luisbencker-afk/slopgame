// Belagerung: die Partie. Zwei Spieler mit gleicher Karte und gleichem Aufgebot, sechs Runden, abwechselnd Verteidiger und Angreifer.
// Jeder Spieler hat ein eigenes Vorbereitungsspiel (createGame({ belag: 'vor' })): Laden, Reserve, Trupps. Ein Trupp hat je Rolle einen eigenen Platz, u.ort = { v, a }.
// Den Kampf rechnet js/belagerung-kampf.js in einem eigenen Spielstand. Hier wird nichts gezeichnet; Server und Oberfläche benutzen dieselben Regeln.
// Phasen: 'aufbau' (beide kaufen, der Verteidiger stellt auf) → 'aufbruch' (Verteidigung steht fest und ist sichtbar, der Angreifer verteilt seine Trupps) → 'kampf' → 'bilanz' → nächste Runde oder 'ende'
{
const Math = G.MATH, C = G.CFG;
G.PARTIE = {
  RUNDEN: 6, GOLD: [14, 10, 13, 16, 20, 25], WELLE: [1, 3, 5, 7, 9, 10], // WELLE: Diesem Stand im Hauptspiel entsprechen Truppgrenze, Laden und Tageszeit
  AUSGLEICH: [2, 0, 0, 0, 0, 0], // Gold für den, der zuerst angreift: Der andere hat dafür den letzten und stärksten Angriff
  AUFBAU: [90, 75], AUFBRUCH: 40, // Sekunden online: erste Runde und danach, Zeit des Angreifers
  HILFE: { JE: 15, MAX: 4 }, // Gold für den, der hinten liegt: 1 je so viel Schaden Rückstand
  TIEFE: 7, // so weit vor dem Waldrand beginnt das Feld des Verteidigers
};
const P = G.PARTIE, B = G.BELAG;
const HALF = C.FOOT / 2, nah = u => ['melee', 'leap'].includes(G.def(u.key).kind);
const darfV = (c, r) => G.canPlace(c, r) && G.prog(c + HALF, r + HALF) >= P.TIEFE, darfA = (c, r) => G.sammel(c, r) >= 0;
const felder = {}; // alle Plätze je Rolle, einmal je Karte
const plaetze = rolle => { const k = G.MAPSEED + rolle; if (felder.k !== G.MAPSEED) { for (const n in felder) delete felder[n]; felder.k = G.MAPSEED; } return felder[k] || (felder[k] = (() => { const l = [], d = rolle === 'v' ? darfV : darfA; for (let c = 0; c < C.W; c++) for (let r = 0; r < C.H; r++) if (d(c, r)) { const x = c + HALF, z = r + HALF; l.push({ c, r, p: G.prog(x, z), w: [0, 1, 2].map(i => G.weglinie(i).naechste(x, z).d), sicht: G.terrainAt(c, r).range }); } return l; })()); };
// Guter freier Platz für u: tor = Weg, der verteidigt oder gegangen werden soll. Nahkämpfer auf den Weg, Schützen dahinter und gern erhöht
G.PARTIE_PLATZ = (S, u, rolle, weg, extra) => {
  const vorn = nah(u), hilf = G.def(u.key).kind === 'support'; let best = null, bw = -1e9;
  for (const f of plaetze(rolle)) {
    if (!S.frei(u, f.c, f.r)) continue; let w;
    if (rolle === 'v') { const soll = vorn ? 16.5 : hilf ? 17.8 : 19; w = -Math.abs(f.p - soll) * .8 - (vorn ? f.w[weg] * 1.5 : Math.abs(f.w[weg] - 1.8) * .5) + (vorn ? 0 : (f.sicht - 1) * 14); }
    else { if (G.sammel(f.c, f.r) !== weg) continue; w = -Math.abs(f.p - (vorn ? 4.6 : hilf ? 2.6 : 1.2)) - f.w[weg] * .3; }
    if (extra) w += extra(f); if (w > bw) { bw = w; best = f; }
  }
  return best;
};
// Weg, der einem Trupp ohne festen Platz am meisten nützt: der mit dem kleinsten Anteil
const wenigster = (S, rolle, tore) => { const n = [0, 0, 0]; for (const u of S.units) if (u.c >= 0) { const x = u.c + HALF, z = u.r + HALF, k = rolle === 'a' ? G.sammel(u.c, u.r) : [0, 1, 2].reduce((b, i) => G.weglinie(i).naechste(x, z).d < G.weglinie(b).naechste(x, z).d ? i : b, 0); if (k >= 0) n[k] += S.value(u); } return [1, 0, 2].reduce((b, i) => tore[i] <= 0 && rolle === 'v' ? b : tore[b] <= 0 && rolle === 'v' || n[i] < n[b] ? i : b); };

const frisch = (seed, runde) => Math.floor(G.mulberry(seed + runde * 104729 + 31)() * 1e9); // Würfel des Ladens: für beide Spieler jede Runde gleich
G.PARTIE_NEU = ({ seed, erster = 0, namen = ['Spieler 1', 'Spieler 2'] }) => {
  const M = { v: 1, seed, erster, runde: 0, phase: 'bilanz', namen, verlauf: [], sieger: null, grund: '', spieler: [0, 1].map(() => ({ tore: [...B.TORE], bonus: 0, S: spiel(seed) })) };
  return art(M);
};
const spiel = seed => { const S = G.createGame({ belag: 'vor', seed }); S.gold = 0; S.shop = []; S.players[0].hand = []; return S; };
function art(M) {
  M.verteidiger = () => (M.runde + M.erster + 1) % 2; M.angreifer = () => 1 - M.verteidiger(); // Spieler ‚erster' verteidigt in Runde 1
  M.rolle = p => p === M.verteidiger() ? 'v' : 'a';
  M.beute = p => M.spieler[1 - p].tore[2] <= 0 ? B.LOHN.GOLD : 0; // Gold je Runde aus dem gefallenen Wassertor des Gegners
  M.schaden = p => { const t = M.spieler[1 - p].tore; return Math.round((B.TORE.reduce((a, n) => a + n, 0) - t.reduce((a, n) => a + n, 0)) * 10) / 10; }; // was p der anderen Burg angetan hat
  // Rolle eines Vorbereitungsspiels wechseln: Plätze der alten merken, die der neuen herstellen, wer keinen hat, bekommt einen
  M.stelleUm = p => {
    const S = M.spieler[p].S, r = M.rolle(p), alt = S.rolle; if (alt === r) return;
    for (const u of S.units) { u.ort = u.ort || {}; if (alt) u.ort[alt] = [u.c, u.r]; u.c = u.r = -9; }
    S.rolle = r; S.darf = r === 'v' ? darfV : darfA; const offen = [];
    for (const u of S.units) { const o = u.ort[r]; if (o && S.frei(u, o[0], o[1])) S.stelleHin(u, o[0], o[1]); else offen.push(u); }
    for (const u of offen.sort((a, b) => S.value(b) - S.value(a) || a.id - b.id)) { let f = G.PARTIE_PLATZ(S, u, r, wenigster(S, r, M.spieler[r === 'v' ? p : 1 - p].tore)); for (let k = 0; k < 3 && !f; k++) f = G.PARTIE_PLATZ(S, u, r, k); if (f) S.stelleHin(u, f.c, f.r); else { const i = S.bench.indexOf(null); S.units = S.units.filter(w => w !== u); if (i >= 0) { S.bench[i] = u; S.stelleHin(u, -1, -1); } else S.gold += S.value(u); } }
  };
  M.weiter = () => { // nächste Runde
    if (M.phase !== 'bilanz') return false; M.runde++; const w = P.WELLE[M.runde - 1];
    for (const p of [0, 1]) { const S = M.spieler[p].S, zurueck = M.schaden(1 - p) - M.schaden(p); S.wave = w; M.spieler[p].bonus = zurueck > 0 ? Math.min(P.HILFE.MAX, Math.floor(zurueck / P.HILFE.JE)) : 0; if (p !== M.erster && P.AUSGLEICH[M.runde - 1]) M.spieler[p].bonus += P.AUSGLEICH[M.runde - 1]; S.gold += P.GOLD[M.runde - 1] + M.spieler[p].bonus + M.beute(p); M.stelleUm(p); S.wuerfel(frisch(M.seed, M.runde)); S.rollShop(true); S.eis = false; }
    M.phase = 'aufbau'; return true;
  };
  // Handeln in der Vorbereitung. Nach dem Aufbruch steht die Verteidigung fest, der Verteidiger darf dann nur noch zusehen
  M.darf = p => M.phase === 'aufbau' || M.phase === 'aufbruch' && p === M.angreifer();
  M.tat = (p, name, args) => {
    if (!M.darf(p)) return { err: M.phase === 'aufbruch' ? 'Eure Verteidigung steht fest.' : 'Das geht gerade nicht.' };
    if (!TATEN.includes(name)) return { err: 'Das gibt es bei der Belagerung nicht.' };
    const S = M.spieler[p].S; if (name === 'reserve') return S.as(0, () => reserve(S, args)); return G.TAT(S, 0, name, args);
  };
  M.sperren = () => { if (M.phase !== 'aufbau') return false; M.phase = 'aufbruch'; return true; };
  // Aufstellung für den Kampf. fuer: Sicht eines Spielers, dann fehlt bei der fremden Reserve, wer es ist
  M.aufstellung = fuer => {
    const v = M.verteidiger(), a = 1 - v, l = []; for (const u of M.spieler[v].S.units) l.push(u.res ? fuer === a ? { owner: v, key: 'wache', lvl: 1, c: -1, r: -1, res: 1, zu: 1 } : { owner: v, key: u.key, lvl: u.lvl, c: -1, r: -1, res: 1 } : { owner: v, key: u.key, lvl: u.lvl, c: u.c, r: u.r });
    for (const u of M.spieler[a].S.units) l.push({ owner: a, key: u.key, lvl: u.lvl, c: u.c, r: u.r, weg: Math.max(0, G.sammel(u.c, u.r)) });
    return { v, trupps: l, tore: [...M.spieler[v].tore], seed: M.seed + M.runde * 7919, wave: P.WELLE[M.runde - 1] };
  };
  M.los = () => { if (M.phase !== 'aufbruch') return null; M.phase = 'kampf'; return M.aufstellung(); };
  // Ergebnis des Kampfs (S.bel.fertig) eintragen
  M.werten = f => {
    if (M.phase !== 'kampf') return false; const v = M.verteidiger(), a = 1 - v; M.spieler[v].tore = [...f.tore]; M.verlauf.push({ runde: M.runde, a, wie: f.wie, schaden: f.schaden, je: f.je, zeit: f.zeit, bericht: f.bericht });
    M.phase = 'bilanz'; const [x, y] = [M.schaden(0), M.schaden(1)];
    if (f.wie === 'burg') { M.sieger = a; M.grund = 'burg'; M.phase = 'ende'; } else if (M.runde >= P.RUNDEN) { M.phase = 'ende'; M.sieger = x === y ? -1 : x > y ? 0 : 1; M.grund = x === y ? 'gleich' : 'schaden'; } return true;
  };
  M.aufgeben = p => { if (M.phase === 'ende') return; M.phase = 'ende'; M.sieger = 1 - p; M.grund = 'aufgabe'; };
  // Was Spieler p vom Gegner wissen darf
  M.offen = p => {
    const g = 1 - p, S = M.spieler[g].S, sieht = M.phase === 'aufbruch' && p === M.angreifer();
    return { trupps: sieht ? S.units.filter(u => !u.res).map(u => ({ key: u.key, lvl: u.lvl, c: u.c, r: u.r })) : null, reserve: sieht ? S.units.filter(u => u.res).length : null };
  };
  M.packe = () => JSON.stringify({ v: M.v, seed: M.seed, erster: M.erster, runde: M.runde, phase: M.phase === 'kampf' ? 'aufbruch' : M.phase, namen: M.namen, verlauf: M.verlauf, sieger: M.sieger, grund: M.grund, spieler: M.spieler.map(w => ({ tore: w.tore, bonus: w.bonus, S: G.PARTIE_PACK(w.S) })) });
  return M;
}
const TATEN = ['buy', 'reroll', 'eis', 'sell', 'combine', 'move', 'reserve'];
// Einen Trupp der Verteidigung verdeckt zurückhalten oder wieder aufs Feld lassen
const reserve = (S, args) => { const [q, an] = Array.isArray(args) ? args : [], u = Array.isArray(q) && q[0] === 'f' ? S.units.find(w => w.c === q[1] && w.r === q[2]) : null; if (!u || typeof an !== 'boolean') return { err: 'Diesen Trupp gibt es nicht mehr.' }; if (S.rolle !== 'v') return { err: 'Nur der Verteidiger hat eine Reserve.' }; if (an && !u.res && S.units.filter(w => w.res).length >= B.RESERVE) return { err: `Höchstens ${B.RESERVE} Trupps in der verdeckten Reserve.` }; u.res = an; return { ok: true }; };
const packe = u => u && [u.key, u.lvl, u.c, u.r, Math.round(u.total), u.ort || null, u.res ? 1 : 0];
G.PARTIE_PACK = S => ({ gold: S.gold, shop: S.shop, eis: S.eis, frei: S.freeRolls, wave: S.wave, rolle: S.rolle, w: S.wuerfel(), units: S.units.map(packe), bench: S.bench.map(packe) });
G.PARTIE_LIES = (S, d) => {
  const auf = b => { if (!b) return null; const u = S.makeUnit(b[0], b[1]); u.total = b[4]; if (b[5]) u.ort = b[5]; if (b[6]) u.res = true; S.stelleHin(u, b[2], b[3]); return u; };
  S.gold = d.gold; S.shop = [...d.shop]; S.eis = d.eis; S.freeRolls = d.frei; S.wave = d.wave; S.rolle = d.rolle; S.darf = d.rolle === 'v' ? darfV : darfA; S.units = d.units.map(auf); S.bench = d.bench.map(auf); S.wuerfel(d.w); return S;
};
G.PARTIE_AUF = str => { // gespeicherte Partie; null, wenn sie nicht mehr passt
  try { const d = typeof str === 'string' ? JSON.parse(str) : str; if (!d || d.v !== 1 || !Array.isArray(d.spieler)) return null; return art({ v: 1, seed: d.seed, erster: d.erster, runde: d.runde, phase: d.phase, namen: d.namen, verlauf: d.verlauf, sieger: d.sieger, grund: d.grund, spieler: d.spieler.map(w => ({ tore: w.tore, bonus: w.bonus, S: G.PARTIE_LIES(spiel(d.seed), w.S) })) }); } catch { return null; }
};
G.PARTIE_HASH = S => { const t = JSON.stringify(G.PARTIE_PACK(S)); let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };
// Kampf aus einer Aufstellung (M.los) beginnen
G.PARTIE_KAMPF = auf => { const S = G.createGame({ belag: 'kampf', seed: auf.seed }); S.wave = auf.wave; S.kampfAuf(auf); return S; };
}
