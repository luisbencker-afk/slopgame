// Spielt mit echten Verbindungen ein paar Wellen: Zwei Mitspieler rechnen mit, einer fällt mitten im Kampf aus und steigt wieder ein.
// Danach müssen alle denselben Fingerabdruck haben wie der Server. Aufruf: npm test
process.env.PORT = '0'; const { server, rooms } = require('./index'), { rules } = require('./raum'), WebSocket = require('ws'), assert = require('assert');
const wait = ms => new Promise(r => setTimeout(r, ms)), until = async (f, what, ms = 90000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw Error('Zeit abgelaufen: ' + what); await wait(10); } };
class Client {
  constructor(url, name) { Object.assign(this, { url, name, bad: 0, checks: 0, errs: [] }); }
  open(hello) { return new Promise(res => { const ws = this.ws = new WebSocket(this.url); ws.on('open', () => { this.send(hello); res(); }); ws.on('message', d => this.got(JSON.parse(d))); }); }
  finish() { while (this.S.phase === 'fight') { this.S.step(1 / 60); this.S.fx.length = 0; this.tick++; } }
  report() { const wave = this.S.wave; this.finish(); this.send(this.S.phase === 'lost' ? { t: 'fertig', wave, tick: this.tick, lost: true } : { t: 'fertig', wave, tick: this.tick, save: this.S.save() }); }
  send(m) { this.ws.send(JSON.stringify(m)); }
  got(m) {
    if (m.t === 'platz') { this.code = m.code; this.token = m.token; } else if (m.t === 'fehler' || m.t === 'nein') this.errs.push(m);
    else if (m.t === 'raum') { this.raum = m; if (m.phase === 'spiel' && this.map !== m.karte) { this.map = m.karte; this.G = rules(m.koop, m.karte); } if (m.phase === 'spiel' && !m.players[m.you].da && this.asked !== this.ws) { this.asked = this.ws; this.send({ t: 'da' }); } }
    else if (m.t === 'stand') { this.S = this.G.createGame({ seed: m.seed }); assert(this.S.load(m.save), 'Laden'); this.tick = 0; if (m.fight) this.S.startWave(); }
    else if (m.t === 'tat') { const r = this.G.TAT(this.S, m.p, m.n, m.a); if (r.err) this.bad++; } else if (m.t === 'welle') { assert(this.G.fingerprint(this.S) === m.fp, 'gleicher Stand vor der Welle'); this.S.startWave(); this.tick = 0; }
    else if (m.t === 'segen') this.S.chooseBlessing(m.id);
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
  a.send({ t: 'tat', n: 'buy', a: ['x'] }); a.send({ t: 'tat', n: '__proto__', a: [] }); a.send({ t: 'tat', n: 'move', a: [['f', 1, 1], { c: 1e9, r: 0 }] }); await until(() => a.errs.length >= 3, 'Unsinn abgelehnt');
  while (r.S && r.S.phase !== 'lost' && r.S.phase !== 'won' && waves < 4) {
    await shop(a, 0); await shop(b, 1); const own = r.S.units.find(u => u.owner === 0); a.errs = b.errs = []; b.errs = []; b.send({ t: 'tat', n: 'sell', a: [['f', own.c, own.r]] }); await until(() => b.errs.length, 'fremder Verkauf');
    a.send({ t: 'bereit', v: true }); await wait(30); assert(r.S.phase === 'prep', 'wartet auf Bert'); b.send({ t: 'bereit', v: true }); await until(() => r.S.phase === 'fight' && a.S.phase === 'fight', 'Welle'); a.send({ t: 'fertig', wave: r.S.wave, tick: 99999, save: r.S.save() }); await wait(40); assert(r.S.phase === 'fight', 'Vorspulen abgewiesen'); r.tick = 1e5; waves++;
    if (waves === 2) { await wait(120); b.ws.close(); await until(() => !r.seats[1].ws, 'Bert weg'); await wait(80); b.S = null; await b.open({ t: 'rein', code: a.code, name: 'Bert', token: b.token }); }
    const n = a.checks; await until(() => b.S, 'Wiedereinstieg'); (waves % 2 ? a : b).report(); await until(() => a.checks > n, 'Wellenende'); await wait(50); if (r.S.phase !== 'bless') break;
    a.send({ t: 'wahl', id: r.S.offers[0] }); b.send({ t: 'wahl', id: r.S.offers[1] }); await until(() => r.S.phase === 'prep', 'Segen'); await wait(20); assert(a.G.fingerprint(a.S) === G.fingerprint(r.S) && b.G.fingerprint(b.S) === G.fingerprint(r.S), 'Stände nach Segen ' + waves);
  }
  assert(waves >= 2, 'zu früh verloren'); assert.equal(a.bad + b.bad, 0, 'Abweichungen'); assert.equal(r.seats.length, 2);
  a.send({ t: 'lobby' }); await until(() => a.raum.phase === 'lobby', 'Lobby'); console.log(`Online: bestanden (${waves} Wellen, ${a.checks + b.checks} Vergleiche)`); process.exit(0);
})().catch(e => { console.error('FEHLER', e); process.exit(1); });
