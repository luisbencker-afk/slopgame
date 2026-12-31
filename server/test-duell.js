// Belagerung über echte Verbindungen: Zwei Computergegner spielen als Anna und Bert. Beide rechnen den Kampf mit Rückstand nach und müssen auf den Stand des Servers kommen.
// Geprüft wird auch, dass niemand mehr erfährt, als er darf. Aufruf: node test-duell.js
process.env.PORT = '0'; const { server, rooms } = require('./index'), { rules } = require('./raum'), WebSocket = require('ws'), assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const wait = ms => new Promise(r => setTimeout(r, ms)), until = async (f, was, ms = 15000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw Error('Zeit abgelaufen: ' + was); await wait(5); } };
const KI = fs.readFileSync(path.join(__dirname, '../prototyp/js/belagerung-ki.js'), 'utf8'), LEER = r => ({ gold: 0, shop: [], eis: false, frei: 0, wave: 1, rolle: r, w: 0, units: [], bench: [] });
class Client {
  constructor(url, name) { Object.assign(this, { url, name, errs: [], staende: 0, enden: 0, abw: 0, spaet: 0 }); }
  open(m) { return new Promise(r => { const ws = this.ws = new WebSocket(this.url); ws.on('open', () => { this.send(m); r(); }); ws.on('message', d => this.got(JSON.parse(d))); }); }
  send(m) { this.ws.send(JSON.stringify(m)); }
  got(m) {
    if (m.t === 'platz') { this.code = m.code; this.token = m.token; } else if (m.t === 'fehler' || m.t === 'dnein') this.errs.push(m.err || m.text);
    else if (m.t === 'raum') { this.raum = m; if (m.phase === 'spiel' && !m.players[m.you].da && this.da !== this.ws) { this.da = this.ws; if (!this.G) { this.G = rules(1, m.karte, 1); vm.runInNewContext(KI, { G: this.G }); } this.send({ t: 'da' }); } }
    else if (m.t === 'duell') this.stand(m); else if (m.t === 'dbefehl' && this.F && this.F.phase === 'fight') { if (m.b.at < this.F.schritt) this.spaet++; else this.roh(m.b); } else if (m.t === 'dtakt') this.uhr = m.schritt;
  }
  roh(b) { const F = this.F; if (b.n === 'reserve') F.reserveIst(b.i, b.key, b.lvl); if (b.n === 'pfeile' || b.n === 'schild') F.wirken(b.p, b.n, b.x, b.z, b.at); else F.befehle.push(b); }
  bis(n) { const F = this.F; while (F && F.phase === 'fight' && F.schritt < n) { const b = this.ki.kampf(F, 1 / 30); if (b && F.schritt > n - 3) this.send({ t: 'dbefehl', b }); F.step(1 / 30); F.fx.length = 0; } }
  stand(m) {
    this.staende++; this.roher = m; const G = this.G, ich = this.ich = m.ich, spieler = []; spieler[ich] = { tore: m.tore[ich], bonus: m.bonus, S: m.S }; spieler[1 - ich] = { tore: m.tore[1 - ich], bonus: 0, S: LEER(m.S.rolle === 'v' ? 'a' : 'v') };
    if (this.F && (m.m.phase === 'bilanz' || m.m.phase === 'ende') && m.m.grund !== 'aufgabe') { this.bis(1e9); const f = this.F.bel.fertig, v = m.m.verlauf[m.m.verlauf.length - 1]; this.enden++; if (JSON.stringify([f.wie, f.tore, f.bericht]) !== JSON.stringify([v.wie, m.tore[this.M.verteidiger()], v.bericht])) this.abw++; this.F = null; }
    this.M = G.PARTIE_AUF({ v: 1, ...m.m, spieler }); assert(this.M, 'Stand laden'); this.M.offen = () => m.offen; this.ki = G.PARTIE_KI(this.M, ich, 1, 7 + ich + m.m.runde); if (m.kampf) { this.F = G.PARTIE_KAMPF(m.kampf.auf); m.kampf.befehle.forEach(b => this.roh(b)); this.uhr = m.kampf.schritt; }
    const tat = this.M.tat; this.M.tat = (p, n, a) => { const r = tat(p, n, a); if (!r.err) this.send({ t: 'dtat', n, a, h: G.PARTIE_HASH(this.M.spieler[ich].S) }); return r; };
  }
}
(async () => {
  await new Promise(r => server.listening ? r() : server.on('listening', r)); const url = `ws://localhost:${server.address().port}/ws`, a = new Client(url, 'Anna'), b = new Client(url, 'Bert');
  await a.open({ t: 'neu', name: 'Anna' }); await until(() => a.raum, 'Raum'); a.send({ t: 'los', art: 'duell', karte: 7 }); await until(() => a.errs.length, 'allein starten'); a.errs = []; await b.open({ t: 'rein', code: a.code, name: 'Bert' }); await until(() => a.raum.players.length === 2, 'zwei'); a.send({ t: 'los', art: 'duell', karte: 7 }); await until(() => a.M && b.M, 'Spielstand', 40000);
  const r = rooms.get(a.code), D = r.duell; assert.equal(r.art, 'duell'); a.send({ t: 'dtat', n: '__proto__', a: [] }); a.send({ t: 'dtat' }); a.send({ t: 'dbefehl', b: null }); a.send({ t: 'dtat', n: 'buy', a: [{}] }); await wait(80);
  let geheim = 0;
  for (let n = 1; n <= 3; n++) {
    const v = D.M.verteidiger() === a.ich ? a : b, w = v === a ? b : a; assert.equal(D.M.phase, 'aufbau'); for (const c of [a, b]) c.ki.aufbau(); const u = v.M.spieler[v.ich].S.units[0]; if (u && !u.res) v.M.tat(v.ich, 'reserve', [['f', u.c, u.r], true]);
    await wait(80); for (const c of [a, b]) assert.equal(D.G.PARTIE_HASH(D.M.spieler[c.ich].S), c.G.PARTIE_HASH(c.M.spieler[c.ich].S), 'gleicher Stand beim Einkauf'); assert.equal(w.roher.offen.trupps, null); w.send({ t: 'dbereit', v: true }); await wait(40); assert.equal(D.M.phase, 'aufbau', 'nur der Verteidiger beendet den Aufbau');
    v.send({ t: 'dbereit', v: true }); await until(() => w.M.phase === 'aufbruch', 'Aufbruch'); assert(w.roher.offen.trupps && w.roher.offen.reserve >= 1); assert.equal(v.roher.offen.trupps, null); assert(!JSON.stringify(w.roher).includes('"res"'), 'Reserve bleibt ungenannt'); w.ki.aufbruch(); await wait(80);
    w.send({ t: 'dbereit', v: true }); await until(() => a.F && b.F, 'Kampf'); const zu = w.roher.kampf.auf.trupps.filter(t => t.res); assert(zu.length && zu.every(t => t.zu && t.key === 'wache' && t.lvl === 1)); geheim += zu.length;
    const ends = a.enden, t0 = Date.now(); let weg = n !== 2; while (D.F) { D.zeit -= 60; for (const c of [a, b]) if (c.F) { c.uhr = Math.max(c.uhr, D.F.schritt); c.bis(c.uhr - (c === a ? 4 : 7)); } if (!weg && D.F.schritt > 200) { weg = true; b.ws.close(); await until(() => !r.seats[1].ws, 'Bert weg'); await b.open({ t: 'rein', code: a.code, name: 'Bert', token: b.token }); const k = b.staende; await until(() => b.staende > k, 'Wiedereinstieg'); } await wait(10); if (Date.now() - t0 > 40000) throw Error('Kampf endet nicht'); }
    await until(() => a.enden > ends && b.enden > ends, 'Ergebnis'); if (D.M.phase === 'ende') break; a.send({ t: 'dweiter' }); await wait(40); assert.equal(D.M.phase, 'bilanz', 'wartet auf Bert'); b.send({ t: 'dweiter' }); await until(() => a.M.phase === 'aufbau' && b.M.phase === 'aufbau', 'nächste Runde');
  }
  assert.equal(a.abw + b.abw, 0, `Ergebnis weicht ab: ${a.abw}/${b.abw}, zu spät ${a.spaet}/${b.spaet}`); assert(geheim, 'Reserve kam vor');
  if (D.M.phase !== 'ende') { D.frist = 0; await until(() => a.M.phase === 'aufbruch', 'Zeit läuft ab'); b.send({ t: 'dauf' }); await until(() => a.M.phase === 'ende', 'Aufgabe'); assert.equal(a.M.sieger, a.ich); } a.send({ t: 'lobby' }); await until(() => a.raum.phase === 'lobby' && !r.duell, 'zurück in den Raum');
  console.log('duell: alles in Ordnung,', a.enden + b.enden, 'Ergebnisse verglichen, zu spät:', a.spaet + b.spaet); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
