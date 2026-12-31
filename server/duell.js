// Belagerung online: Der Server führt die Partie (prototyp/js/belagerung.js) und rechnet auch den Kampf selbst mit, etwa 30 ms Rechenzeit je Kampf.
// Jeder Spieler bekommt nur, was er sehen darf: eigene Trupps und Gold, vom Gegner M.offen. Verdeckte Reserve verrät erst der Einsatz.
// Nach jedem Wechsel (Phase, Wiedereinstieg, Abweichung) geht der ganze Stand hinaus ('duell'), dazwischen nur Befehle und die Uhr.
const VORLAUF = 8, TAKT = 100, BILANZ = 45, WEG = 120; // Schritte Vorlauf der Befehle (30 je Sekunde), ms, Sekunden bis zur nächsten Runde, Sekunden bis ein Abwesender verliert
class Duell {
  constructor(raum, G, seed) {
    this.raum = raum; this.G = G; this.F = null; this.frist = 0; this.bereit = [false, false]; this.weg = [0, 0];
    this.M = G.PARTIE_NEU({ seed, erster: seed % 2, namen: raum.seats.map(s => s.name) }); this.runde(); this.timer = setInterval(() => { try { this.takt(); } catch (e) { console.error('Belagerung', e); this.F = null; this.stop(); raum.toLobby(); } }, TAKT); /* ein Fehler beendet nur diese Partie, nicht den Server */ this.timer.unref();
  }
  stop() { clearInterval(this.timer); this.timer = null; }
  get da() { return this.raum.seats.some(s => s.ws && s.loaded); }
  fristIn(s) { this.frist = Date.now() + s * 1000; this.bereit = [false, false]; }
  send(p, m) { const s = this.raum.seats[p]; if (s && s.loaded) this.raum.send(s.ws, m); }
  alle(m) { this.send(0, m); this.send(1, m); }
  stand(p) {
    const { M, F, G } = this, S = M.spieler[p].S, kampf = F && { auf: (() => { const a = JSON.parse(JSON.stringify(p === M.verteidiger() ? this.auf : this.aufA)); return a; })(), schritt: F.schritt, befehle: this.befehle };
    this.send(p, { t: 'duell', ich: p, m: { seed: M.seed, erster: M.erster, runde: M.runde, phase: M.phase, namen: M.namen, verlauf: M.verlauf, sieger: M.sieger, grund: M.grund }, tore: M.spieler.map(w => w.tore), bonus: M.spieler[p].bonus, S: G.PARTIE_PACK(S), offen: M.offen(p), bereit: this.bereit[p], frist: F || M.phase === 'ende' ? 0 : Math.max(1, this.frist - Date.now()), kampf });
  }
  staende() { this.stand(0); this.stand(1); }
  runde() { const P = this.G.PARTIE; this.M.weiter(); this.F = null; this.fristIn(P.AUFBAU[this.M.runde > 1 ? 1 : 0]); this.staende(); }
  aufbruch() { this.M.sperren(); this.fristIn(this.G.PARTIE.AUFBRUCH); this.staende(); }
  los() {
    const M = this.M; this.aufA = M.aufstellung(M.angreifer()); this.auf = M.los(); this.F = this.G.PARTIE_KAMPF(this.auf); this.befehle = []; this.zeit = Date.now(); this.rest = 0; this.funk = 0; this.bereit = [false, false]; this.staende();
  }
  // ---------- Nachrichten ----------
  got(p, m) {
    const { M, F, G } = this, S = M.spieler[p].S;
    switch (m.t) {
      case 'dstand': return this.stand(p);
      case 'dtat': { const r = M.tat(p, m.n, m.a); S.fx.length = 0; if (r.err || m.h !== G.PARTIE_HASH(S)) this.stand(p); return; }
      case 'dbereit': if (!M.darf(p) || M.phase === 'aufbau' && p !== M.verteidiger() || !S.units.length && (S.bench.some(Boolean) || S.shop.some(w => w && S.offer(w).cost <= S.gold))) return this.stand(p); this.bereit[p] = !!m.v; if (m.v) M.phase === 'aufbau' ? this.aufbruch() : this.los(); return;
      case 'dweiter': if (M.phase !== 'bilanz') return; this.bereit[p] = true; if (this.raum.seats.every((s, i) => this.bereit[i] || !s.ws)) this.runde(); return;
      case 'dauf': if (M.phase === 'ende') return; M.aufgeben(p); this.F = null; return this.staende();
      case 'dbefehl': {
        const nein = err => this.send(p, { t: 'dnein', err }); if (!F || F.phase !== 'fight' || !m.b || typeof m.b !== 'object') return nein('Der Kampf läuft nicht.');
        const b = {}; for (const k of ['n', 'i', 'nach', 'c', 'r', 'x', 'z']) if (m.b[k] !== undefined) b[k] = m.b[k]; const at = F.schritt + VORLAUF;
        if (b.n === 'reserve' && this.befehle.some(q => q.n === 'reserve' && q.i === b.i && q.at >= F.schritt)) return nein('Dieser Trupp ist schon unterwegs.');
        const r = F.befehl(p, b, at); if (r.err) return nein(r.err); b.p = p; b.at = at; if (b.n === 'reserve') { const u = F.bel.reserve[b.i]; b.key = u.key; b.lvl = u.lvl; } this.befehle.push(b); return this.alle({ t: 'dbefehl', b });
      }
    }
  }
  // ---------- Uhr ----------
  takt() {
    const { M, F } = this, t = Date.now(); if (M.phase === 'ende') return; if (!this.da) { this.frist += TAKT; this.zeit = t; return; } // niemand da: alles steht
    for (const p of [0, 1]) { this.weg[p] = this.raum.seats[p].ws ? 0 : this.weg[p] + TAKT / 1000; if (this.weg[p] > WEG) { M.aufgeben(p); this.F = null; return this.staende(); } }
    if (!F) { if (t < this.frist) return; return M.phase === 'aufbau' ? this.aufbruch() : M.phase === 'aufbruch' ? this.los() : this.runde(); }
    if (F.phase === 'fight') { this.rest = Math.min(this.rest + (t - this.zeit) * .03, 60); this.zeit = t; while (this.rest >= 1 && F.phase === 'fight') { F.step(1 / 30); F.fx.length = 0; this.rest--; } if (F.phase === 'fight' && ++this.funk % 15 === 0) this.alle({ t: 'dtakt', schritt: F.schritt }); }
    if (F.phase !== 'fight') { M.werten(F.bel.fertig); this.F = null; this.fristIn(BILANZ); this.staende(); }
  }
}
module.exports = { Duell };
