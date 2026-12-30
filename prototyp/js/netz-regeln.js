// Spieleraktionen als Daten: [Name, Argumente]. Oberfläche und Server (server/raum.js) wenden sie über G.TAT an, damit alle Beteiligten dasselbe tun.
// Trupps werden über ihren Platz benannt: ['b', i] Reserve des Spielers, ['f', c, r] Feld. Kennnummern (u.id) sind auf jedem Rechner anders.
{
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
G.refOf = (S, u) => { const i = S.bench.indexOf(u); return i >= 0 ? ['b', i] : ['f', u.c, u.r]; };
const find = (S, q) => !Array.isArray(q) ? null : q[0] === 'b' && int(q[1], 0, S.bench.length - 1) ? S.bench[q[1]] : q[0] === 'f' && int(q[1], 0, 999) && int(q[2], 0, 999) ? S.units.find(u => u.c === q[1] && u.r === q[2]) || null : null;
const WEG = { err: 'Das hat sich gerade geändert. Versucht es noch einmal.' };
const DO = {
  buy: (S, [i, to]) => { // to wahlweise: {c, r} oder {bench}
    if (!int(i, 0, S.shop.length - 1) || !S.shop[i]) return WEG; if (to === undefined || to === null) return S.buy(i); if (typeof to !== 'object') return WEG;
    if (to.bench !== undefined) return int(to.bench, 0, S.bench.length - 1) ? S.buy(i, { bench: to.bench }) : WEG; return int(to.c, 0, G.CFG.W - 1) && int(to.r, 0, G.CFG.H - 1) ? S.buy(i, { c: to.c, r: to.r }) : WEG;
  },
  schwur: (S, [id]) => S.swear(id),
  erbe: (S, [id]) => S.erben(id),
  baum: (S, [ids, lehr, finster]) => S.baum(ids, lehr, finster),
  brief: (S, [ks]) => S.brief(ks),
  reroll: S => S.reroll() ? { ok: true } : { err: 'Nicht genug Gold.' },
  handeln: (S, [k]) => typeof k === 'string' ? S.regeln.handeln(k) : WEG,
  eis: (S, [an]) => typeof an === 'boolean' ? S.frieren(an) : WEG,
  sell: (S, [q]) => { const u = find(S, q); if (!u || u.owner !== S.cur) return WEG; const gold = S.value(u); S.sell(u); return { ok: true, gold }; },
  ruesten: (S, [q, d]) => { const u = find(S, q); return u && (d === null || typeof d === 'string') ? S.ruesten(u, d) : WEG; },
  combine: (S, [p, q]) => { const res = S.combine(find(S, p), find(S, q)); return res ? { ok: true, res } : WEG; },
  move: (S, [q, to]) => { const u = find(S, q); if (!u || !to) return WEG; if (to.bench !== undefined) return int(to.bench, 0, S.bench.length - 1) ? S.move(u, { bench: to.bench }) : WEG; return int(to.c, 0, G.CFG.W - 1) && int(to.r, 0, G.CFG.H - 1) ? S.move(u, { c: to.c, r: to.r }) : WEG; },
};
// Liefert immer ein Objekt, bei Ablehnung mit err. Der Spielstand bleibt dann unverändert
G.TAT = (S, p, name, args) => {
  if (S.phase !== 'prep') return { err: 'Das geht nur vor der Welle.' }; if (!Object.hasOwn(DO, name) || !Array.isArray(args) || !S.players[p]) return WEG;
  return S.as(p, () => DO[name](S, args) || WEG);
};
// Fingerabdruck des Spielstands: Stimmt er nicht mit dem des Servers überein, holt sich der Mitspieler den ganzen Stand neu
G.fingerprint = S => {
  const d = JSON.parse(S.save()), t = JSON.stringify([d.phase, d.wave, d.heer, d.bosse, d.weg || 0, d.fund || 0, d.castle, d.wuerfel, d.kills, d.blessings, d.offers, d.chosen, d.banned, d.endless, d.nacht || 0, d.reise || 0, d.players.map(p => [p.gold, p.schwur, p.erbe, p.baum || 0, p.lehr || 0, p.shop, !!p.eis, p.freeRolls, p.dice, p.ruest || [], p.hand || [], p.bench.map(u => u && [u[0], u[1], u[3] || 0])]), d.units.map(u => [u[0], u[1], u[2], u[3], u[5], u[6] || 0]).sort((a, b) => a[2] - b[2] || a[3] - b[3])]);
  let h = 2166136261; for (let i = 0; i < t.length; i++) h = G.MATH.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0;
};
}
