// Ein Raum: bis zu sechs Plätze, dazu das Spiel. Der Server prüft alle Aktionen mit den Regeln aus prototyp/js und ordnet sie.
// Kämpfe rechnet er nicht mit, dafür sind kleine Server zu schwach: Das tun die Rechner der Mitspieler, bis aufs letzte Bit gleich (js/math.js).
// Er gibt nur die Uhr vor. Wer zuerst fertig ist, meldet das Ergebnis, alle anderen vergleichen ihres damit.
const vm = require('vm'), fs = require('fs'), path = require('path'), crypto = require('crypto'), { Duell } = require('./duell');
const JS = path.join(__dirname, '../prototyp/js'), FILES = ['math', 'data', 'terrain', 'orte', 'berge', 'wegsuche', 'terrain-koop', 'acts-neu', 'heere-neu', 'namenlos', 'kampf-neu', 'reise', 'funde', 'elemente', 'ausruestung', 'belagerung-kampf', 'sim', 'netz-regeln', 'belagerung'];
const scripts = FILES.map(f => new vm.Script(fs.readFileSync(path.join(JS, f + '.js'), 'utf8'), { filename: f + '.js' }));
const rules = (koop, karte, duell = 0) => { const ctx = vm.createContext({ console }); vm.runInContext(`globalThis.G = { KOOP: ${koop | 0}, MAPSEED: ${karte | 0}, DUELL: ${duell | 0} }`, ctx); for (const s of scripts) s.runInContext(ctx); return ctx.G; };
const ORTE = (() => { const ctx = vm.createContext({}); vm.runInContext('globalThis.G = {}', ctx); scripts[FILES.indexOf('orte')].runInContext(ctx); return ctx.G; })(); // Schauplätze und ihre Kartennummern
const MAX = 6, SPEEDS = [1, 2, 4], VORLAUF = 12; // Vorlauf der Befehle: Schritte je Tempo, etwa 0,2 s, dazu kommen die LAG Schritte der Spieler (js/ui.js)

class Raum {
  constructor(code) { this.code = code; this.seats = []; this.phase = 'lobby'; this.koop = 0; this.karte = 0; this.used = Date.now(); this.S = null; this.duell = null; }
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
    const s = ws.seat; if (!s || s.ws !== ws) return; if (this.S && this.S.phase === 'fight') this.mark(); s.ws = null; s.ready = s.loaded = false; s.vote = undefined; ws.raum = ws.seat = null; this.used = Date.now();
    const drop = () => { if (!s.ws && this.phase === 'lobby') { this.seats = this.seats.filter(q => q !== s); this.tell(); } };
    if (this.phase === 'lobby') { if (forGood) drop(); else s.gone = setTimeout(drop, 15000).unref(); }
    this.tell(); this.check();
  }
  send(ws, m) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); }
  all(m) { const t = JSON.stringify(m); for (const s of this.seats) if (s.ws && s.ws.readyState === 1 && (s.loaded || m.t === 'raum')) s.ws.send(t); }
  tell() { const host = this.host, players = this.seats.map(s => ({ name: s.name, on: !!s.ws, da: !!s.loaded, ready: !!s.ready, vote: s.vote })); this.seats.forEach((s, you) => this.send(s.ws, { t: 'raum', code: this.code, phase: this.phase, art: this.art || '', koop: this.koop, karte: this.karte, host, you, players })); }

  // ---------- Nachrichten ----------
  got(ws, m) {
    const s = ws.seat, i = this.seats.indexOf(s), S = this.S; if (i < 0) return; this.used = Date.now();
    switch (m.t) {
      case 'los': if (this.phase === 'lobby' && i === this.host) this.begin(m.karte, ws, m.ort, m.art === 'duell'); return;
      case 'lobby': if (this.duell) { if (i === this.host || this.duell.M.phase === 'ende') this.toLobby(); return; } if (this.phase === 'spiel' && (i === this.host || S.phase === 'lost' || S.phase === 'won')) this.toLobby(); return;
      case 'da': if (this.phase !== 'spiel') return; if (this.duell) { s.loaded = true; this.duell.stand(i); return this.tell(); } if (S.phase === 'lost') return this.toLobby(); if (S.phase === 'fight') this.mark(); s.loaded = true; this.stand(ws); return this.tell();
      case 'stand': if (S && s.loaded) this.stand(ws); return;
    }
    if (this.phase !== 'spiel' || !s.loaded) return; if (this.duell) return this.duell.got(i, m);
    switch (m.t) {
      case 'tat': { // Für einen Platz, der gerade leer ist, dürfen die anderen handeln
        const p = m.p === undefined ? i : m.p; if (p !== i && !(Number.isInteger(p) && this.seats[p] && !this.seats[p].ws)) return this.send(ws, { t: 'nein', k: m.k, err: 'Diese Seite steuert gerade ein Mitspieler.' });
        const r = this.G.TAT(S, p, m.n, m.a); S.fx.length = 0;
        if (r.err) return this.send(ws, { t: 'nein', k: m.k, err: r.err }); this.all({ t: 'tat', p, by: i, k: m.k, n: m.n, a: m.a }); return;
      }
      case 'ruf': { // Befehl eines Kommandanten: Der Server legt den Schritt fest, in dem er bei allen wirkt. S rechnet hier nicht mit, prüft aber Abklingzeit und Ort und führt die Liste für Wiedereinsteiger (js/kampf-neu.js)
        const at = this.now() + VORLAUF * this.speed, r = S.wirken(i, m.n, m.x, m.z, at); if (r.err) return this.send(ws, { t: 'nein', k: m.k, err: r.err });
        this.all({ t: 'ruf', p: i, k: m.k, n: m.n, x: m.x, z: m.z, at }); return;
      }
      case 'bereit': if (S.phase !== 'prep') return; s.ready = !!m.v; this.tell(); return this.check();
      case 'wahl': if (S.phase !== 'bless' || !(m.id === null || S.offers.includes(m.id))) return; s.vote = m.id; s.at = this.count = (this.count || 0) + 1; this.tell(); return this.check();
      case 'fertig': { // Ende der Welle; die Uhr verhindert, dass jemand vorspult
        if (S.phase !== 'fight' || m.wave !== S.wave || !Number.isInteger(m.tick) || m.tick < 1 || m.tick > this.now() + 240 * this.speed) return; let g = null;
        if (m.rufe !== S.auftraege.filter(a => a.at < m.tick).length) return this.stand(ws); // ihm fehlte ein Befehl, der noch unterwegs war: neu rechnen lassen
        if (m.lost) { S.phase = 'lost'; } else { g = this.G.createGame({ seed: this.seed }); if (typeof m.save !== 'string' || !g.load(m.save) || g.verlegt || !(g.phase === 'won' ? g.wave === S.wave : g.phase === 'bless' && g.wave === S.wave + 1)) return this.stand(ws); this.S = g; }
        this.stop(); this.all({ t: 'ende', tick: m.tick, fp: g ? this.G.fingerprint(g) : 0 }); return this.fresh();
      }
      case 'weiter': if (S.phase === 'won') { S.goOn(); this.all({ t: 'weiter' }); this.fresh(); } return;
      case 'nacht': if (S.phase === 'won' && S.elfte()) { S.fx.length = 0; this.all({ t: 'nacht', p: i }); this.fresh(); } return; // elfte Nacht: Es genügt, wenn einer sie ruft (js/namenlos.js)
      case 'tempo': this.mark(); if (m.v === 0) this.paused = !this.paused; else if (SPEEDS.includes(m.v)) { this.speed = m.v; this.paused = false; } else return; this.beat(i); return;
    }
  }
  // Sind sich alle Anwesenden einig, geht es weiter
  check() {
    if (this.duell) return; const S = this.S, l = this.online; if (this.phase !== 'spiel' || !l.length) return;
    if (S.phase === 'prep' && (S.units.length || S.reise && S.reise.markt) && l.every(s => s.ready)) {
      const fp = this.G.fingerprint(S); S.startWave(); S.fx.length = 0; this.tick = 0; this.paused = false; this.last = Date.now(); this.fresh(); this.all({ t: 'welle', fp }); if (S.phase !== 'fight') return; clearInterval(this.timer); this.timer = setInterval(() => { this.mark(); this.beat(); }, 2000);
    } else if (S.phase === 'bless' && l.every(s => s.vote !== undefined)) { // Mehrheit; bei Gleichstand zählt die früheste Stimme
      const n = new Map(); for (const s of [...l].sort((a, b) => a.at - b.at)) n.set(s.vote, (n.get(s.vote) || 0) + 1);
      const id = [...n].reduce((a, b) => b[1] > a[1] ? b : a)[0]; S.chooseBlessing(id); S.fx.length = 0; this.all({ t: 'segen', id }); if (S.umzug()) this.umzug(); this.fresh();
    }
  }
  // Neuer Akt der Reise (js/reise.js): Der Stand zieht auf die nächste Karte um, die Mitspieler laden sie und melden sich mit 'da' zurück
  umzug() { const alt = this.S.save(); this.karte = JSON.parse(alt).karte; this.G = rules(this.koop, this.karte); this.S = this.G.createGame({ seed: this.seed }); if (!this.S.load(alt)) throw Error('Umzug fehlgeschlagen'); for (const s of this.seats) s.loaded = false; }
  fresh() { for (const s of this.seats) { s.ready = false; s.vote = undefined; } this.tell(); }

  // ---------- Spiel ----------
  begin(karte, ws, ort, duell) { // karte: Nummer oder 0 für eine zufällige; ort: Schlüssel aus G.ORTE (js/orte.js) oder leer für einen zufälligen
    const seats = this.online; if (seats.length < 2) return this.send(ws, { t: 'fehler', text: 'Zum Beginnen braucht es mindestens zwei Spieler.' });
    if (duell && seats.length !== 2) return this.send(ws, { t: 'fehler', text: 'Eine Belagerung spielt man genau zu zweit.' });
    this.seats = seats; this.koop = duell ? 1 : seats.length; this.art = duell ? 'duell' : ''; this.karte = ORTE.neueKarte(String(ort), karte, () => crypto.randomInt(0, 2 ** 40) / 2 ** 40); this.seed = crypto.randomInt(1, 1e9);
    if (duell) { this.G = rules(1, this.karte, 1); this.phase = 'spiel'; for (const s of seats) s.loaded = false; this.duell = new Duell(this, this.G, this.seed); return this.fresh(); }
    this.G = rules(this.koop, this.karte); this.S = this.G.createGame({ seed: this.seed, heer: true, reise: true }); this.phase = 'spiel'; this.speed = 1; this.paused = false; this.tick = 0; for (const s of seats) s.loaded = false; this.fresh();
  }
  toLobby() { this.stop(); this.duell = null; this.art = ''; this.phase = 'lobby'; this.S = this.G = null; this.seats = this.online; this.fresh(); }
  stand(ws) { const S = this.S; this.send(ws, { t: 'stand', seed: this.seed, save: S.save(), fight: S.phase === 'fight', rufe: S.phase === 'fight' ? S.auftraege : [], tick: this.now(), speed: this.speed, paused: this.paused }); }
  // Uhr des Kampfes in Schritten; steht, solange niemand da ist
  mark() { const t = Date.now(); if (!this.paused && this.seats.some(s => s.ws && s.loaded)) this.tick += (t - this.last) * .06 * this.speed; this.last = t; }
  now() { if (this.S && this.S.phase === 'fight') this.mark(); return Math.floor(this.tick); }
  beat(by) { this.all({ t: 'takt', tick: Math.floor(this.tick), speed: this.speed, paused: this.paused, by }); }
  stop() { if (this.duell) this.duell.stop(); clearInterval(this.timer); this.timer = null; }
}
module.exports = { Raum, rules };
