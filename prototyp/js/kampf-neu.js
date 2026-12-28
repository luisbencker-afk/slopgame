// Regeln für Bosskämpfe (G.BOSS) und Befehle der Kommandanten (G.BEFEHLE). Wird von sim.js eingemischt, zeichnet nichts.
// Alles hier gilt nur innerhalb einer Welle und beginnt mit jeder Welle neu, darum steht außer S.bosse nichts davon im Spielstand.
// Befehle wirken in einem festen Schritt: S.wirken(spieler, name, x, z, schritt). Online vergibt der Server den Schritt (server/raum.js),
// S.auftraege ist die vollständige Liste der Welle. Wer sie nach einem Wiedereinstieg erneut einreicht, bekommt denselben Kampf.
{
const Math = G.MATH, SEK = 60; // Schritte je Sekunde
G.KAMPF_NEU = X => {
  const { S, C, fx, hit, dist, clamp, P, out, rng } = X; let tote = [], letzte = {}, doppelt = {}; // doppelt: Zweites Horn, je Spieler und Befehl einmal
  const rang = (p, k) => S.regeln ? S.regeln.rang(p, k) : 0, frist = (p, k) => G.BEFEHLE[k].CD * (1 - .1 * rang(p, 'm3')) * (S.blessings.includes('u_uhr') ? .75 : 1), horn = (p, k) => rang(p, 'm8') && !doppelt[p + k];
  S.auftraege = []; S.zonen = []; S.schritt = 0; let N = null, M = null; // N: Regeln der neuen Heere (heere-neu.js), M: elfte Nacht (namenlos.js)
  const leeren = () => { S.zonen = []; tote = []; if (N) N.leeren(); if (M) M.leeren(); };
  const start = () => { leeren(); S.auftraege = []; S.schritt = 0; letzte = {}; doppelt = {}; };

  // ---------- Befehle ----------
  // Sekunden, bis Spieler p den Befehl wieder geben kann
  S.abkling = (p, k) => { const t = letzte[p + k]; return t === undefined || horn(p, k) ? 0 : Math.max(0, frist(p, k) - (S.schritt - t) / SEK); };
  S.wirken = (p, k, x, z, at = S.schritt) => {
    if (S.phase !== 'fight') return { err: 'Das geht nur während der Welle.' };
    if (!Object.hasOwn(G.BEFEHLE, k) || !S.players[p] || !Number.isFinite(x) || !Number.isFinite(z) || x < 0 || z < 0 || x > C.W || z > C.H) return { err: 'Dort reicht der Befehl nicht hin.' };
    if (!Number.isInteger(at) || at < S.schritt) return { err: 'Der Befehl kam zu spät.', spaet: 1 };
    const t = letzte[p + k]; if (t !== undefined && at - t < frist(p, k) * SEK) { if (!horn(p, k)) return { err: `${G.BEFEHLE[k].name} ist noch nicht wieder bereit.` }; doppelt[p + k] = 1; }
    letzte[p + k] = at; S.auftraege.push({ p, k, x, z, at }); return { ok: 1 };
  };
  const beginnen = ({ p, k, x, z }) => { if (S.fundBefehl) S.fundBefehl(p);
    const B = G.BEFEHLE[k], dauer = B.DAUER + (k === 'schild' && rang(p, 'm5') ? 3 : 0); S.zonen.push({ k, p, x, z, r: B.R, t: 0, n: 0, ende: B.VOR + dauer });
    fx('befehl', { p, k, x, z }); fx(k === 'pfeile' ? 'pfeilhagel' : 'schildwall', { x, z, r: B.R, dur: B.VOR + dauer });
  };
  const zone = (q, dt) => {
    const B = G.BEFEHLE[q.k]; q.t += dt;
    if (q.k === 'pfeile') while (q.n < B.SALVEN && q.t >= B.VOR + q.n * B.DAUER / B.SALVEN) {
      q.n++; fx('pfeilsalve', { x: q.x, z: q.z, r: q.r }); const d = B.DMG * G.waveScale(S.wave, S.ziel) * (rang(q.p, 'm4') ? 1.4 : 1); for (const e of S.enemies) if (e.alive && dist(e, q) <= q.r) hit(e, d, null, { shot: 1 });
    }
    if (q.t < q.ende) return true; if (q.k === 'schild') fx('schildwallEnde', { x: q.x, z: q.z, r: q.r }); return false;
  };
  // Faktor auf erlittenen Schaden für eigene Trupps und Verbündete
  const schutz = u => S.zonen.some(q => q.k === 'schild' && dist(q, u) <= q.r) ? 1 - G.BEFEHLE.schild.SCHUTZ : 1;

  // ---------- Anführer ----------
  const frei = p => p.x > .3 && p.z > .3 && p.x < C.W - .3 && p.z < C.H - .3 && !G.blocked(p.x | 0, p.z | 0);
  const beim = (e, i, n) => { const a = i / n * 2 * Math.PI, o = out(e, 1); for (const r of [2, 1.2]) { const p = { x: o.x + Math.cos(a) * r, z: o.z + Math.sin(a) * r }; if (frei(p)) return p; } return { x: e.x, z: e.z }; };
  const fiel = e => { if (N) N.fiel(e); if (M) M.fiel(e); if (S.bosse && !e.fly && !e.big && !e.boss) { tote.push({ key: e.key, x: e.x, z: e.z }); if (tote.length > 40) tote.shift(); } };
  const PHASE = {
    leitwolf: { tu: (e, B) => { for (let i = 0; i < B.ZAHL; i++) S.spawn('wolf', undefined, undefined, e.side); fx('bossRudel', { x: e.x, z: e.z, n: B.ZAHL }); } },
    // Gräber stehen schon mit dem Ruf fest, damit man sieht, wo sie aufstehen: die nächsten Gefallenen beim König, fehlen welche, neben ihm
    koenig: {
      ruf: (e, B) => { const l = [...tote].map(t => ({ ...t, d: dist(t, e) })).sort((a, b) => a.d - b.d), g = []; for (const t of l) if (g.length < B.ZAHL && !g.some(o => dist(o, t) < 1.5)) g.push({ key: t.key, x: t.x, z: t.z }); while (g.length < B.ZAHL) g.push({ key: 'wieder', ...beim(e, g.length, B.ZAHL) }); e.graeber = g; },
      tu: (e, B) => { for (const g of e.graeber) { const n = S.spawn(g.key, g.x, g.z, e.side); n.revive = 0; n.hp *= B.LEBEN; n.erweckt = 1; fx('bossErweckt', { x: g.x, z: g.z }); } e.graeber = null; },
    },
    hauptmann: { tu: (e, B) => {
      const nah = () => S.enemies.filter(o => o.alive && o !== e && !o.fly && dist(o, e) <= B.R); for (let i = nah().length; i < B.ZAHL; i++) { const p = beim(e, i, B.ZAHL); S.spawn('schild', p.x, p.z, e.side); }
      for (const o of [e, ...nah()]) o.wall = B.DAUER; fx('bossWall', { x: e.x, z: e.z, r: B.R, dur: B.DAUER });
    } },
  };
  if (G.HEERE_NEU) { N = G.HEERE_NEU({ ...X, frei, beim, schutz }); Object.assign(PHASE, N.PHASE); }
  if (G.NAMENLOS_NEU) M = G.NAMENLOS_NEU({ ...X, frei, beim, schutz });
  // Aus stepEnemy: true, solange der Anführer nur ruft und sonst nichts tut
  const boss = (e, dt) => {
    if (M) { const r = M.boss(e, dt); if (r !== null) return r; }
    const B = G.BOSS[e.key], F = PHASE[e.key]; if (!S.bosse || S.endless || !B || !F || e.phase === 2) return false;
    if (!e.phase) { if (e.hp > e.maxHp * G.BOSS.AT) return false; e.phase = 1; e.ruf = B.RUF; e.tgt = null; if (F.ruf) F.ruf(e, B); fx('bossRuf', { key: e.key, x: e.x, z: e.z, dur: B.RUF, side: e.side, text: B.text }); return true; }
    if ((e.ruf -= dt) > 0) return true; e.ruf = 0; e.phase = 2; F.tu(e, B); return false;
  };

  const step = dt => {
    const jetzt = S.auftraege.filter(a => a.at === S.schritt); if (jetzt.length > 1) jetzt.sort((a, b) => a.p - b.p || (a.k < b.k ? -1 : 1)); jetzt.forEach(beginnen); S.schritt++; // gleichzeitige Befehle in fester Reihenfolge, egal wie sie eintrafen
    if (S.zonen.length) S.zonen = S.zonen.filter(q => zone(q, dt)); if (N) N.step(dt); if (M) M.step(dt);
    if (S.bosse) for (const e of S.enemies) if (e.wall > 0 && (e.wall -= dt) <= 0) { e.wall = 0; if (e.boss) fx('bossWallEnde', { x: e.x, z: e.z }); }
  };
  return { start, leeren, step, schutz, boss, fiel, traf: N ? N.traf : () => {}, eigen: N ? N.eigen : () => false, letzter: M ? M.letzter : () => {} };
};
}
