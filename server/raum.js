// Ein Raum: bis zu sechs Plätze, dazu das Spiel. Der Server rechnet die Regeln aus prototyp/js selbst mit und hat immer recht.
// Übertragen werden nur Aktionen. Die Kämpfe rechnet jeder Rechner selbst, bis aufs letzte Bit gleich (js/math.js).
const vm = require('vm'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const JS = path.join(__dirname, '../prototyp/js'), FILES = ['math', 'data', 'terrain', 'terrain-koop', 'acts-neu', 'sim', 'netz-regeln'];
const scripts = FILES.map(f => new vm.Script(fs.readFileSync(path.join(JS, f + '.js'), 'utf8'), { filename: f + '.js' }));
const rules = (koop, karte) => { const ctx = vm.createContext({ console }); vm.runInContext(`globalThis.G = { KOOP: ${koop | 0}, MAPSEED: ${karte | 0} }`, ctx); for (const s of scripts) s.runInContext(ctx); return ctx.G; };
const MAX = 6, STEP = 1 / 60, SPEEDS = [1, 2, 4];

class Raum {
  constructor(code) { this.code = code; this.seats = []; this.phase = 'lobby'; this.koop = 0; this.karte = 0; this.used = Date.now(); this.S = null; }
  // ---------- Plätze ----------
  get online() { return this.seats.filter(s => s.ws); }
  get host() { return this.seats.findIndex(s => s.ws); } // wer am längsten da ist
  join(ws, name, token) {
    let s = token && this.seats.find(q => q.token === token);
    if (!s && this.phase === 'lobby') { if (this.seats.length >= MAX) return 'Der Raum ist voll.'; s = { token: crypto.randomUUID(), name, ws: null }; this.seats.push(s); }
    if (!s) { const free = this.seats.filter(q => !q.ws); s = free.find(q => q.name === name) || free[0]; if (!s) return 'Das Spiel läuft schon, und alle Plätze sind besetzt.'; s.token = crypto.randomUUID(); s.name = name; }
    if (s.ws && s.ws !== ws) { const old = s.ws; s.ws = null; old.seat = old.raum = null; this.send(old, { t: 'ersetzt' }); old.close(); }
    clearTimeout(s.gone); s.ws = ws; s.loaded = s.ready = false; s.vote = undefined; ws.raum = this; ws.seat = s; this.send(ws, { t: 'platz', code: this.code, token: s.token }); this.tell(); return null;
  }
  leave(ws, forGood) {
    const s = ws.seat; if (!s || s.ws !== ws) return; s.ws = null; s.ready = s.loaded = false; s.vote = undefined; ws.raum = ws.seat = null; this.used = Date.now();
    const drop = () => { if (!s.ws && this.phase === 'lobby') { this.seats = this.seats.filter(q => q !== s); this.tell(); } };
    if (this.phase === 'lobby') { if (forGood) drop(); else s.gone = setTimeout(drop, 15000).unref(); }
    this.tell(); this.check();
  }
  send(ws, m) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); }
  all(m) { const t = JSON.stringify(m); for (const s of this.seats) if (s.ws && s.ws.readyState === 1 && (s.loaded || m.t === 'raum')) s.ws.send(t); }
  tell() { const host = this.host, players = this.seats.map(s => ({ name: s.name, on: !!s.ws, da: !!s.loaded, ready: !!s.ready, vote: s.vote })); this.seats.forEach((s, you) => this.send(s.ws, { t: 'raum', code: this.code, phase: this.phase, koop: this.koop, karte: this.karte, host, you, players })); }

  // ---------- Nachrichten ----------
  got(ws, m) {
    const s = ws.seat, i = this.seats.indexOf(s), S = this.S; if (i < 0) return; this.used = Date.now();
    switch (m.t) {
      case 'los': if (this.phase === 'lobby' && i === this.host) this.begin(m.karte, ws); return;
      case 'lobby': if (this.phase === 'spiel' && (i === this.host || S.phase === 'lost' || S.phase === 'won')) this.toLobby(); return;
      case 'da': if (this.phase !== 'spiel') return; if (S.phase === 'lost') return this.toLobby(); s.loaded = true; this.stand(ws); return this.tell();
      case 'stand': if (S && s.loaded) this.stand(ws); return;
    }
    if (this.phase !== 'spiel' || !s.loaded) return;
    switch (m.t) {
      case 'tat': { // Für einen Platz, der gerade leer ist, dürfen die anderen handeln
        const p = m.p === undefined ? i : m.p; if (p !== i && !(Number.isInteger(p) && this.seats[p] && !this.seats[p].ws)) return this.send(ws, { t: 'nein', k: m.k, err: 'Diese Seite steuert gerade ein Mitspieler.' });
        const r = this.G.TAT(S, p, m.n, m.a); S.fx.length = 0;
        if (r.err) return this.send(ws, { t: 'nein', k: m.k, err: r.err }); this.all({ t: 'tat', p, by: i, k: m.k, n: m.n, a: m.a }); return;
      }
      case 'bereit': if (S.phase !== 'prep') return; s.ready = !!m.v; this.tell(); return this.check();
      case 'wahl': if (S.phase !== 'bless' || !(m.id === null || S.offers.includes(m.id))) return; s.vote = m.id; s.at = this.count = (this.count || 0) + 1; this.tell(); return this.check();
      case 'weiter': if (S.phase === 'won') { S.goOn(); this.all({ t: 'weiter' }); this.fresh(); } return;
      case 'tempo': if (m.v === 0) this.paused = !this.paused; else if (SPEEDS.includes(m.v)) { this.speed = m.v; this.paused = false; } else return; this.all({ t: 'takt', tick: this.tick, speed: this.speed, paused: this.paused, by: i }); return;
    }
  }
  // Sind sich alle Anwesenden einig, geht es weiter
  check() {
    const S = this.S, l = this.online; if (this.phase !== 'spiel' || !l.length) return;
    if (S.phase === 'prep' && S.units.length && l.every(s => s.ready)) {
      S.startWave(); S.fx.length = 0; this.tick = 0; this.acc = 0; this.paused = false; this.fresh(); this.all({ t: 'welle' }); this.last = Date.now(); this.beat = 0; clearInterval(this.timer); this.timer = setInterval(() => this.run(), 50);
    } else if (S.phase === 'bless' && l.every(s => s.vote !== undefined)) { // Mehrheit; bei Gleichstand zählt die früheste Stimme
      const n = new Map(); for (const s of [...l].sort((a, b) => a.at - b.at)) n.set(s.vote, (n.get(s.vote) || 0) + 1);
      const id = [...n].reduce((a, b) => b[1] > a[1] ? b : a)[0]; S.chooseBlessing(id); S.fx.length = 0; this.all({ t: 'segen', id }); this.fresh();
    }
  }
  fresh() { for (const s of this.seats) { s.ready = false; s.vote = undefined; } this.tell(); }

  // ---------- Spiel ----------
  begin(karte, ws) {
    const seats = this.online; if (seats.length < 2) return this.send(ws, { t: 'fehler', text: 'Zum Beginnen braucht es mindestens zwei Spieler.' });
    this.seats = seats; this.koop = seats.length; this.karte = Number.isInteger(karte) && karte > 0 && karte < 1e6 ? karte : crypto.randomInt(1, 1e6); this.seed = crypto.randomInt(1, 1e9);
    this.G = rules(this.koop, this.karte); this.S = this.G.createGame({ seed: this.seed }); this.phase = 'spiel'; this.speed = 1; this.paused = false; this.tick = 0; for (const s of seats) s.loaded = false; this.fresh();
  }
  toLobby() { this.stop(); this.phase = 'lobby'; this.S = this.G = null; this.seats = this.online; this.fresh(); }
  stand(ws) { const S = this.S; this.send(ws, { t: 'stand', seed: this.seed, save: S.save(), fight: S.phase === 'fight', tick: this.tick, speed: this.speed, paused: this.paused }); }
  run() {
    const now = Date.now(), dt = Math.min(1, (now - this.last) / 1000), S = this.S; this.last = now; if (!this.online.length) { if (now - this.used > 5000) return; } // niemand da: warten
    if (!this.paused) this.acc += dt * this.speed; const end = now + 40; // auf schwachen Servern wird die Welle langsamer statt den Rest zu blockieren
    while (this.acc >= STEP && S.phase === 'fight' && Date.now() < end) { S.step(STEP); S.fx.length = 0; this.acc -= STEP; this.tick++; }
    if (this.acc > 1) this.acc = 1;
    if (S.phase !== 'fight') { this.stop(); this.all({ t: 'ende', tick: this.tick, fp: S.phase === 'lost' ? 0 : this.G.fingerprint(S) }); this.fresh(); }
    else if (now - this.beat > 400) { this.beat = now; this.all({ t: 'takt', tick: this.tick, speed: this.speed, paused: this.paused }); }
  }
  stop() { clearInterval(this.timer); this.timer = null; }
}
module.exports = { Raum, rules };
