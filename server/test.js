// Spielt mit echten Verbindungen ein paar Wellen: Zwei Mitspieler rechnen mit, einer fällt mitten im Kampf aus und steigt wieder ein.
// Dazwischen geben beide Befehle: Jeder rechnet mit eigenem Rückstand hinter der Uhr des Servers, bei Tempo 4 und mit Pause.
// Danach müssen alle denselben Fingerabdruck haben wie der Server. Aufruf: npm test
process.env.PORT = '0'; const { server, rooms } = require('./index'), { rules } = require('./raum'), WebSocket = require('ws'), assert = require('assert');
const wait = ms => new Promise(r => setTimeout(r, ms)), until = async (f, what, ms = 20000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw Error('Zeit abgelaufen: ' + what + ' ' + [...rooms.values()].map(r => r.S && [r.S.phase, r.S.wave, r.S.units.length, JSON.stringify(r.S.reise).slice(0, 200)])); await wait(10); } };
class Client {
  constructor(url, name) { Object.assign(this, { url, name, bad: 0, checks: 0, spaet: 0, rufe: 0, segen: 0, errs: [] }); }
  open(hello) { return new Promise(res => { const ws = this.ws = new WebSocket(this.url); ws.on('open', () => { this.send(hello); res(); }); ws.on('message', d => this.got(JSON.parse(d))); }); }
  bis(tick) { while (this.S && this.S.phase === 'fight' && this.tick < tick) { this.S.step(1 / 60); this.S.fx.length = 0; this.tick++; } } // so weit rechnet dieser Spieler gerade
  finish() { while (this.S.phase === 'fight') { this.S.step(1 / 60); this.S.fx.length = 0; this.tick++; } }
  report() { const wave = this.S.wave; this.finish(); this.send(this.S.phase === 'lost' ? { t: 'fertig', wave, tick: this.tick, lost: true, rufe: this.zahl() } : { t: 'fertig', wave, tick: this.tick, save: this.S.save(), rufe: this.zahl() }); }
  zahl() { return this.S.auftraege.filter(a => a.at < this.tick).length; }
  send(m) { this.ws.send(JSON.stringify(m)); }
  got(m) {
    if (m.t === 'platz') { this.code = m.code; this.token = m.token; } else if (m.t === 'fehler' || m.t === 'nein') this.errs.push(m);
    else if (m.t === 'raum') { this.raum = m; if (m.phase === 'spiel' && this.map !== m.karte) { this.map = m.karte; this.G = rules(m.koop, m.karte); this.S = this.asked = null; } /* neue Karte: laden und wieder melden */ if (m.phase === 'spiel' && !m.players[m.you].da && this.asked !== this.ws) { this.asked = this.ws; this.send({ t: 'da' }); } }
    else if (m.t === 'stand') { this.S = this.G.createGame({ seed: m.seed }); assert(this.S.load(m.save), 'Laden'); this.tick = 0; if (m.fight) { this.S.startWave(); for (const a of m.rufe) assert(this.S.wirken(a.p, a.k, a.x, a.z, a.at).ok, 'Befehl nachgereicht'); } }
    else if (m.t === 'ruf') { this.rufe++; if (this.S && this.S.phase === 'fight' && this.S.wirken(m.p, m.n, m.x, m.z, m.at).err) this.spaet++; }
    else if (m.t === 'tat') { const r = this.G.TAT(this.S, m.p, m.n, m.a); if (r.err) this.bad++; } else if (m.t === 'welle') { assert(this.G.fingerprint(this.S) === m.fp, 'gleicher Stand vor der Welle'); this.S.startWave(); this.tick = 0; }
    else if (m.t === 'segen') { this.S.chooseBlessing(m.id); this.segen++; } else if (m.t === 'nacht') { this.S.elfte(); this.nacht = m.p; } else if (m.t === 'weiter') this.S.goOn();
    else if (m.t === 'ende') { this.finish(); this.checks++; if (this.tick !== m.tick || m.fp && this.G.fingerprint(this.S) !== m.fp) this.bad++; }
  }
}
(async () => {
  await new Promise(r => server.listening ? r() : server.on('listening', r)); const url = `ws://localhost:${server.address().port}/ws`, a = new Client(url, 'Anna'), b = new Client(url, 'Bert'), late = new Client(url, 'Cem');
  await a.open({ t: 'neu', name: 'Anna' }); await until(() => a.raum, 'Raum'); a.send({ t: 'los' }); await until(() => a.errs.length, 'allein starten'); a.errs = [];
  await late.open({ t: 'rein', code: 'ZZZZZ', name: 'Cem' }); await until(() => late.errs.length, 'falscher Code');
  await b.open({ t: 'rein', code: a.code.toLowerCase(), name: 'Bert' }); await until(() => a.raum.players.length === 2, 'zwei Spieler'); b.send({ t: 'los' }); await wait(50); assert(a.raum.phase === 'lobby', 'Gast darf nicht starten');
  a.send({ t: 'los', karte: 7 }); await until(() => a.S && b.S, 'Spielstand'); late.send({ t: 'rein', code: a.code, name: 'Cem' }); await until(() => late.errs.length > 1, 'volles Spiel');
  const r = rooms.get(a.code), G = r.G, R = G.mulberry(5); let waves = 0;
  const shop = async (c, i) => { // kauft und stellt vor das eigene Tor, wie ein Mensch über Nachrichten
    for (let k = 0; k < 6; k++) { const S = r.S, p = S.players[i], w = p.shop.findIndex(x => x && S.offer(x).cost <= p.gold); if (w < 0 || !p.bench.includes(null)) break; c.send({ t: 'tat', n: 'buy', a: [w], k }); const g = p.gold; await until(() => p.gold !== g, 'Kauf'); }
    for (let k = 0; k < 7; k++) { const S = r.S; if (!S.players[i].bench[k]) continue; for (let v = 0; v < 12; v++) { const [x, z] = G.toWorld(i, 14 + R() * 7, 3 + R() * 8), s = S.snap({ id: -1 }, Math.round(x - 1), Math.round(z - 1)); if (!s) continue; c.send({ t: 'tat', n: 'move', a: [['b', k], s] }); await wait(8); if (!S.players[i].bench[k]) break; } }
  };
  const waehlen = async () => { // Segen, dann auf der Wegekarte weiter (js/reise.js), bis wieder gebaut wird; beide stimmen verschieden
    for (let n = 0; r.S.phase === 'bless'; n++) {
      assert(n < 30, 'Abstimmungen nehmen kein Ende: ' + r.S.offers); const l = a.segen, o = r.S.offers; a.send({ t: 'wahl', id: o[0] }); b.send({ t: 'wahl', id: o[1 % o.length] });
      await until(() => a.segen > l && b.segen === a.segen, 'Abstimmung ' + o, 15000); await until(() => a.S && b.S && r.seats.every(s => s.loaded), 'geladen', 15000);
    }
  };
  const befehle = async () => { // a hängt 7 Schritte hinterher, b mal mehr, mal weniger; Tempo 1, 4 und Pause
    const folge = async (ms, lag) => { const t = Date.now(); while (Date.now() - t < ms) { const now = r.now(); a.bis(now - 7 * r.speed); b.bis(now - lag * r.speed); await wait(5); } };
    const gib = async (c, k, x) => { const n = a.rufe; c.send({ t: 'ruf', n: k, x, z: 9.5, k: 99 }); await until(() => a.rufe > n || c.errs.length, 'Befehl'); };
    await folge(250, 20); await gib(a, 'pfeile', 8.25); assert.equal(a.errs.length, 0); await gib(a, 'pfeile', 8.25); assert(a.errs.length, 'Abklingzeit prüft der Server'); a.send({ t: 'tempo', v: 4 }); await folge(300, 9); await gib(b, 'schild', 12); await gib(b, 'pfeile', 1e9); assert(b.errs.length, 'Ort prüft der Server');
    a.send({ t: 'tempo', v: 0 }); await folge(60, 7); await gib(a, 'schild', 14.5); const steht = r.now(); await folge(60, 7); assert.equal(r.now(), steht, 'Pause'); a.send({ t: 'tempo', v: 1 }); await folge(250, 40); a.errs = []; b.errs = [];
    assert.equal(r.S.auftraege.length, 3); assert.equal(a.spaet + b.spaet, 0, 'kein Befehl kam zu spät');
  };
  a.send({ t: 'tat', n: 'buy', a: ['x'] }); a.send({ t: 'tat', n: '__proto__', a: [] }); a.send({ t: 'tat', n: 'move', a: [['f', 1, 1], { c: 1e9, r: 0 }] }); await until(() => a.errs.length >= 3, 'Unsinn abgelehnt');
  while (r.S && r.S.phase !== 'lost' && r.S.phase !== 'won' && waves < 4) {
    if (r.S.reise && r.S.reise.markt) { // Händler: kein Kampf, "bereit" führt zurück auf die Wegekarte
      a.send({ t: 'bereit', v: true }); b.send({ t: 'bereit', v: true }); await until(() => r.S.phase === 'bless' && a.S.phase === 'bless' && b.S.phase === 'bless', 'weiter vom Händler'); await waehlen(); await wait(20); assert(a.G.fingerprint(a.S) === r.G.fingerprint(r.S), 'Stand nach dem Händler'); continue;
    }
    await shop(a, 0); await shop(b, 1); const own = r.S.units.find(u => u.owner === 0); a.errs = b.errs = []; b.errs = []; b.send({ t: 'tat', n: 'sell', a: [['f', own.c, own.r]] }); await until(() => b.errs.length, 'fremder Verkauf');
    a.send({ t: 'bereit', v: true }); await wait(30); assert(r.S.phase === 'prep', 'wartet auf Bert'); b.send({ t: 'bereit', v: true }); await until(() => r.S.phase === 'fight' && a.S.phase === 'fight', 'Welle'); a.send({ t: 'fertig', wave: r.S.wave, tick: 99999, save: r.S.save() }); await wait(40); assert(r.S.phase === 'fight', 'Vorspulen abgewiesen'); waves++; a.errs = []; b.errs = [];
    await befehle();
    if (waves === 2) { await wait(120); b.ws.close(); await until(() => !r.seats[1].ws, 'Bert weg'); await wait(80); b.S = null; await b.open({ t: 'rein', code: a.code, name: 'Bert', token: b.token }); }
    const n = a.checks; await until(() => b.S, 'Wiedereinstieg');
    if (waves === 2) { assert.equal(b.S.auftraege.length, r.S.auftraege.length, 'Befehle beim Wiedereinstieg'); assert(b.S.auftraege.length >= 3); }
    if (waves === 1) { // Einer rechnet voraus und meldet das Ende, ohne einen Befehl zu kennen: Der Server nimmt es nicht an und schickt den Stand
      r.tick = 1e5; const l = b.S.auftraege.splice(1), alt = b.S; b.report(); await until(() => b.S !== alt, 'neuer Stand statt falschem Ende'); assert(l.length && r.S.phase === 'fight', 'Ende ohne Befehl abgewiesen'); assert.equal(b.S.auftraege.length, r.S.auftraege.length);
    } r.tick = 1e5; (waves % 2 ? a : b).report(); await until(() => a.checks > n, 'Wellenende'); await wait(50); if (r.S.phase !== 'bless') break;
    await waehlen(); await wait(20); assert(a.G.fingerprint(a.S) === G.fingerprint(r.S) && b.G.fingerprint(b.S) === G.fingerprint(r.S), 'Stände nach Segen ' + waves);
  }
  assert(waves >= 2, 'zu früh verloren'); assert.equal(a.bad + b.bad, 0, 'Abweichungen'); assert.equal(r.seats.length, 2);
  a.send({ t: 'lobby' }); await until(() => a.raum.phase === 'lobby', 'Lobby');
  a.S = b.S = a.asked = b.asked = null; a.send({ t: 'los', ort: 'winter' }); await until(() => a.S && b.S, 'neuer Run am gewählten Ort'); assert.equal(a.G.ORT, 'winter'); assert.equal(rooms.get(a.code).G.ORT, 'winter'); assert.equal(a.G.fingerprint(a.S), a.G.fingerprint(b.S)); // Schauplatz
  assert.equal(rooms.get(a.code).S.heer, 'winter'); assert.equal(a.S.heer, 'winter');
  { // Elfte Nacht: Einer ruft, alle gehen mit; danach geht es wie gewohnt in den Endlos-Modus
    const q = rooms.get(a.code), G = q.G, gleich = t => assert(G.fingerprint(q.S) === a.G.fingerprint(a.S) && G.fingerprint(q.S) === b.G.fingerprint(b.S), t); b.send({ t: 'nacht' }); await wait(60); assert.equal(q.S.nacht, 0, 'nicht vor dem Sieg');
    for (const S of [q.S, a.S, b.S]) { S.wave = 10; S.phase = 'won'; } b.send({ t: 'nacht' }); a.send({ t: 'nacht' }); await until(() => a.nacht === 1 && b.nacht === 1, 'elfte Nacht'); await wait(60); assert.equal(q.S.nacht, 1); assert.equal(q.S.wave, 11); assert.equal(q.S.phase, 'bless'); gleich('Nacht beginnt');
    a.send({ t: 'wahl', id: q.S.offers[0] }); b.send({ t: 'wahl', id: q.S.offers[0] }); await until(() => q.S.phase === 'prep', 'Segen der Nacht'); await wait(60); gleich('nach dem Segen');
    b.ws.close(); await until(() => !q.seats[1].ws, 'Bert weg'); await wait(60); b.S = null; await b.open({ t: 'rein', code: a.code, name: 'Bert', token: b.token }); await until(() => b.S, 'Wiedereinstieg in der Nacht'); assert.equal(b.S.nacht, 1); gleich('Wiedereinstieg');
    for (const S of [q.S, a.S, b.S]) { S.nacht = 2; S.phase = 'won'; } a.send({ t: 'nacht' }); a.send({ t: 'weiter' }); await until(() => a.S.endless && b.S.endless, 'Endlos'); await wait(60); assert.equal(q.S.wave, 11); gleich('Endlos nach der Nacht');
  }
  const nur = {}; for (let i = 0; i < 24; i++) { const ort = ['wald', 'winter', 'sumpf', 'ruinen'][i % 4], g = rules(1, ['wald', 'winter', 'sumpf', 'ruinen'].indexOf(ort) * 1e6 + i + 1); (nur[ort] = nur[ort] || new Set()).add(g.createGame({ seed: i * 7 + 1, heer: true }).heer); assert.equal(g.ORT, ort); }
  for (const o of ['winter', 'sumpf', 'ruinen']) assert.deepEqual([...nur[o]], [o]); assert([...nur.wald].length > 1 && [...nur.wald].every(h => ['wolf', 'toten', 'legion'].includes(h)), 'Heere je Ort');
  console.log(`Online: bestanden (${waves} Wellen, ${a.checks + b.checks} Vergleiche, ${a.rufe} Befehle)`); process.exit(0);
})().catch(e => { console.error('FEHLER', e); process.exit(1); });
