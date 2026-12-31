// Belagerung: der Computergegner. Er handelt nur über M.tat und S.befehl, wie ein Mensch, und kennt vom Gegner nur M.offen. Verdeckte Reserve und Wege im Nebel sieht er nicht.
// Stärke 0 leicht, 1 normal, 2 schwer: zulage = mehr oder weniger Gold je Runde (steht im Menü), probe = so viele Angriffspläne rechnet er vorher durch.
// Dazu: Wie gut er einkauft, wie genau er die Verteidigung liest und wie schnell er im Kampf reagiert
{
const Math = G.MATH, C = G.CFG;
G.PARTIE_KI = (M, p, staerke = 1, seed = 1, test = {}) => { // test: einzelne Werte zum Messen überschreiben
  const q = G.mulberry(seed * 31 + 7), B = G.BELAG, K = [{ wuerfe: 0, fehl: .45, takt: 3.2, plan: 0, lenk: 0, halt: 0, flach: 1, zulage: -.2 }, { wuerfe: 2, fehl: .12, takt: 1.6, plan: .6, lenk: 1, flanke: 1, halt: 2, flach: .6 }, { wuerfe: 5, fehl: 0, takt: .8, plan: 1, lenk: 1, flanke: 1, halt: 2, flach: 0, probe: 7, zulage: .1 }][staerke]; Object.assign(K, test);
  const S = () => M.spieler[p].S, tat = (n, ...a) => M.tat(p, n, a), alle = () => [...S().units, ...S().bench].filter(Boolean), nah = k => ['melee', 'leap'].includes(G.def(k).kind);
  const wert = k => ({ wache: 1.25, speer: 1.15, toten: 1.1, glocke: 1.05, bogen: 1.05, alch: 1.1, imker: 1, licht: .75, falle: .85, floete: .9, assa: 1 })[k] || 1;
  function verbinde() { for (let n = 0; n < 20; n++) { let tat1 = null; const l = alle(); for (const a of l) for (const b of l) { const r = !tat1 && S().canCombine(a, b); if (r && !(r.type === 'fuse' && l.length < 5)) tat1 = [a, b]; } if (!tat1) return; const [a, b] = tat1[0].c >= 0 ? [tat1[1], tat1[0]] : tat1; if (!tat('combine', G.refOf(S(), a), G.refOf(S(), b)).ok) return; } }
  // Einkauf: erst was sofort aufsteigt, dann was die Mischung braucht (gut die Hälfte vorn)
  function kaufe() {
    let w = K.wuerfe; for (let n = 0; n < 40; n++) {
      verbinde(); const T = S(), l = alle(), vorn = l.filter(u => nah(u.key)).length, voll = T.units.length >= T.cap(); let b = -1, bw = 0;
      T.shop.forEach((x, i) => { if (!x) return; const o = T.offer(x); if (o.cost > T.gold) return; const paar = l.filter(u => u.key === o.key && u.lvl === o.lvl).length, art = l.filter(u => u.key === o.key).length, will = nah(o.key) ? vorn / Math.max(1, l.length) < .55 : vorn / Math.max(1, l.length) >= .4; let v = G.parts(o.key).reduce((s, k) => s + wert(k), 0) / G.parts(o.key).length + paar * 1.6 + art * .25 + (will ? .5 : 0) + (o.lvl - 1) * .5 - (voll && !paar ? 1.5 : 0); if (q() < K.fehl) v = q() * 2; if (v > bw) { bw = v; b = i; } });
      if (b >= 0 && bw > .6 && (T.bench.includes(null) || l.some(u => u.key === T.offer(T.shop[b]).key && u.lvl === T.offer(T.shop[b]).lvl))) { if (tat('buy', b).ok) continue; }
      if (w > 0 && T.gold >= C.REROLL + C.UNIT_COST && tat('reroll').ok) { w--; continue; } break;
    } verbinde();
  }
  // Die wertvollsten Trupps aufs Feld, schwächere zurück oder verkauft
  function fuelle() {
    for (let n = 0; n < 20; n++) { const T = S(), bank = T.bench.filter(Boolean).sort((a, b) => T.value(b) - T.value(a)); if (!bank.length) break; const u = bank[0];
      if (T.units.length < T.cap()) { const f = platz(u, ziel(u)); if (!f || !tat('move', G.refOf(T, u), { c: f.c, r: f.r }).ok) break; continue; }
      const s = [...T.units].sort((a, b) => T.value(a) - T.value(b))[0]; if (T.value(s) >= T.value(u)) break; const i = T.bench.indexOf(null); if (i >= 0) tat('move', G.refOf(T, s), { bench: i }); else tat('sell', G.refOf(T, s));
    }
    const T = S(); for (const u of T.bench.filter(Boolean)) if (T.bench.filter(x => !x).length < 3) tat('sell', G.refOf(T, u));
  }
  const platz = (u, weg) => { for (const k of [weg, 1, 0, 2]) { const f = G.PARTIE_PLATZ(S(), u, S().rolle, k, x => (q() - .5) * (1 - K.plan) * 5); if (f) return f; } return null; };
  let anteil = [1, 1, 1]; // wie viel Truppwert auf welchen Weg soll
  const ist = () => { const n = [0, 0, 0]; for (const u of S().units) { if (u.res) continue; const x = u.c + 1, z = u.r + 1; n[S().rolle === 'a' ? Math.max(0, G.sammel(u.c, u.r)) : [0, 1, 2].reduce((b, i) => G.weglinie(i).naechste(x, z).d < G.weglinie(b).naechste(x, z).d ? i : b, 0)] += S().value(u); } return n; };
  const ziel = () => { const n = ist(); return [0, 1, 2].reduce((b, i) => anteil[i] > 0 && (anteil[b] <= 0 || n[i] / anteil[i] < n[b] / anteil[b]) ? i : b, 1); };
  function ordne() { // alles neu verteilen: Trupps nach Wert, erst Nahkämpfer
    const T = S(), l = [...T.units].filter(u => !u.res).sort((a, b) => nah(b.key) - nah(a.key) || T.value(b) - T.value(a) || a.id - b.id), n = [0, 0, 0];
    for (const u of l) { const k = [0, 1, 2].reduce((b, i) => anteil[i] > 0 && (anteil[b] <= 0 || n[i] / anteil[i] < n[b] / anteil[b]) ? i : b, 1), f = platz(u, k); n[k] += T.value(u); if (f && (f.c !== u.c || f.r !== u.r)) tat('move', ['f', u.c, u.r], { c: f.c, r: f.r }); }
  }
  const probe = () => { const F = G.PARTIE_KAMPF(JSON.parse(JSON.stringify(M.aufstellung(p)))); while (F.phase === 'fight') { F.step(1 / 30); F.fx.length = 0; } return F.bel.fertig.schaden + F.bel.fertig.tore.filter((t, i) => t <= 0 && F.bel.vorher[i] > 0).length * (G.PARTIE.RUNDEN - M.runde) * 1.5; }; // ein gefallenes Tor zahlt sich bis zum Ende aus
  const KI = {
    aufbau() {
      const T = S(), t = M.spieler[p].tore; if (K.zulage) T.gold = Math.max(0, T.gold + Math.round(G.PARTIE.GOLD[M.runde - 1] * K.zulage)); if (T.rolle === 'v') { const lebt = t.map(x => x > 0 ? 1 : 0); anteil = [.8, 1.35, .8].map((x, i) => (x + (q() - .5) * .4) * (lebt[i] || .35)); }
      else anteil = [1, 1, 1]; kaufe(); fuelle(); verbinde(); fuelle(); if (T.rolle !== 'v') return; ordne();
      { const l = T.units.filter(u => !u.res), hat = T.units.filter(u => u.res).length; if (K.halt && l.length >= 6) l.sort((a, b) => nah(b.key) - nah(a.key) || T.value(a) - T.value(b)).slice(0, Math.max(0, Math.min(K.halt, l.length >= 8 ? 2 : 1) - hat)).forEach(u => tat('reserve', ['f', u.c, u.r], true)); else T.units.filter(u => u.res).forEach(u => tat('reserve', ['f', u.c, u.r], false)); }
    },
    // Angriffsplan: Wo steht wenig vor einem Tor, das noch hält?
    aufbruch() {
      const o = M.offen(p), t = M.spieler[1 - p].tore; if (!o.trupps) return; const T = S(), macht = [0, 0, 0];
      for (const u of o.trupps) { const x = u.c + 1, z = u.r + 1, w = T.value(u), r = G.def(u.key).kind === 'ranged' ? 7 : 3.4; [0, 1, 2].forEach(i => { const d = G.weglinie(i).naechste(x, z).d; if (d < r) macht[i] += w * (1 - d / r * .5) * (i === 0 && r > 5 ? .65 : 1); }); }
      const reiz = [0, 1, 2].map(i => (t[i] > 0 ? 12 + Math.min(t[i], 45) * .5 : 4) / (3 + macht[i])), rang = [0, 1, 2].sort((a, b) => reiz[b] - reiz[a]); anteil = [1, 1, 1];
      if (K.plan) { anteil = [.12, .12, .12]; anteil[rang[0]] = 1; anteil[rang[1]] = reiz[rang[1]] > reiz[rang[0]] * .75 ? .8 : .35; anteil = anteil.map(x => x * (1 - K.flach) + .35 * K.flach * 1.6); }
      else anteil = anteil.map(() => .4 + q());
      kaufe(); fuelle(); ordne();
      if (K.probe) { // schwer: rechnet jeden Plan mit dem durch, was er sehen darf, und nimmt den besten
        let best = anteil, bw = probe(); for (const a of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0], [0, 1, 1], [1, 0, 1], [1, 1, 1]].slice(0, K.probe)) { anteil = a; ordne(); const w = probe(); if (w > bw) { bw = w; best = a; } } anteil = best; ordne();
      }
    },
    // Im Kampf: gibt Befehle, die der Aufrufer über S.befehl ausführt
    kampf(F, dt) {
      KI.uhr = (KI.uhr || 0) - dt; if (KI.uhr > 0 || F.phase !== 'fight') return null; KI.uhr = K.takt * (.8 + q() * .4); const D = F.bel;
      if (p === D.v) {
        const l = F.units.filter(u => u.alive && u.owner === D.a && !u.nebel), mein = F.units.filter(u => u.alive && u.owner === p); if (!l.length) return null;
        const dicht = l.map(u => ({ u, n: l.filter(w => Math.hypot(w.x - u.x, w.z - u.z) < G.BEFEHLE.pfeile.r).length })).sort((a, b) => b.n - a.n)[0];
        if (!F.gesperrt('pfeile') && F.abkling(p, 'pfeile') <= 0 && (dicht.n >= (staerke > 1 ? 3 : 2) || F.time > 30)) return { n: 'pfeile', x: dicht.u.x + (q() - .5) * K.fehl * 5, z: dicht.u.z + (q() - .5) * K.fehl * 5 };
        const not = mein.filter(u => u.kampf > 0 && u.hp < u.maxHp * .7).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]; if (F.abkling(p, 'schild') <= 0 && not && staerke) return { n: 'schild', x: not.x, z: not.z };
        const i = D.reserve.findIndex(Boolean); if (i >= 0) { // dorthin, wo der Vorsprung des Angreifers am größten ist
          const druck = [0, 1, 2].map(k => { const g = G.GATES[k]; if (D.tore[k] <= 0) return -9; const an = l.filter(u => (u.um >= 0 ? u.um : u.linie) === k && G.prog(u.x, u.z) > 9).length, da = mein.filter(u => Math.hypot(u.x - g.x, u.z - g.z) < 9).length; return an - da * .8 + (l.some(u => Math.hypot(u.x - g.x, u.z - g.z) < 3) ? 2 : 0); }), k = [0, 1, 2].reduce((b, x) => druck[x] > druck[b] ? x : b, 0);
          if (druck[k] > .4 || F.time > 38) { let best = null, bw = -1e9; for (let c = 0; c < C.W; c++) for (let r = 0; r < C.H; r++) if (!F.prueft(p, { n: 'reserve', i, c, r })) { const w = -G.weglinie(k).naechste(c + 1, r + 1).d - Math.abs(G.prog(c + 1, r + 1) - (nah(D.reserve[i].key) ? 19.5 : 21)); if (w > bw) { bw = w; best = { n: 'reserve', i, c, r }; } } return best; }
        }
        return null;
      }
      if (!K.lenk || D.lenk < 1) return null; // Angreifer: weg von dem Weg, auf dem es nicht vorangeht
      const v = F.units.filter(u => u.alive && u.owner === D.v), druck = [0, 1, 2].map(k => v.filter(u => G.weglinie(k).naechste(u.x, u.z).d < 3.5).reduce((s, u) => s + F.value(u), 0) + (D.tore[k] > 0 ? 0 : 8));
      // Zwei Gründe: Auf dem eigenen Weg geht es nicht voran, oder auf dem Nachbarweg wird schon gekämpft und der doppelte erste Schlag fällt dort ins Gewicht
      const l = F.units.filter(u => u.owner === p && u.alive), front = [0, 1, 2].map(k => l.filter(u => u.kampf > 0 && u.linie === k && v.some(w => Math.hypot(w.x - u.x, w.z - u.z) < 4)).length); let best = null, bw = 0;
      for (const u of l) for (const nach of [u.linie - 1, u.linie + 1]) {
        if (F.darfLenken(u, nach) || G.prog(u.x, u.z) < 5) continue; const weg = druck[nach] + 5 < druck[u.linie] * (staerke > 1 ? .8 : .6) ? 2 : 0, voraus = l.some(w => w !== u && w.linie === u.linie && w.kampf > 0) ? 1 : 0; // der eigene Weg ist schon besetzt, dieser Trupp stünde nur an
        const flanke = K.flanke && front[nach] && D.tore[nach] > 0 && nah(u.key) ? K.flanke + voraus * .5 : 0, w = weg + flanke; if (w > bw && w >= 1) { bw = w; best = { n: 'lenken', i: F.nummer(u), nach }; }
      }
      if (best) return best;
      return null;
    },
  };
  return KI;
};
}
