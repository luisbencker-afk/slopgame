// Jede Klasse und Fusion löst ihre Besonderheit aus
const { ok, run, verbose, done, COMP, FRONT, BACK, put } = require('./common.js');
const rows = [];
for (const key of [...Object.keys(G.CLASSES), ...Object.keys(G.FUSIONS)]) {
  let done = 0, procs = 0, leak = 0, time = 0;
  for (let s = 0; s < 6; s++) {
    const S = G.createGame({ sandbox: true, seed: s + 1 }); S.wave = 3;
    put(S, key, 1, ...(['melee', 'leap'].includes(G.def(key).kind) ? [14, 8] : [16, 8])); put(S, 'wache', 2, ...FRONT[0]); put(S, 'bogen', 2, ...BACK[0]); put(S, 'speer', 1, ...FRONT[1]);
    const u = S.units[0]; S.startWave(COMP); time += run(S); procs += S.procs[key] || 0; leak += S.leaked; done += u.total;
    ok(S.phase === 'prep', key + ' Welle endet nicht');
  }
  rows.push({ key, name: G.def(key).name, dmg: Math.round(done / 6), procs: +(procs / 6).toFixed(1), leak: Math.round(leak / 6), sek: Math.round(time / 6) });
  if (G.FUSIONS[key]) ok(procs > 0, key + ' Mechanik nie ausgelöst');
}
if (verbose) console.table(rows);
ok(Object.keys(G.FUSIONS).length === 55, '55 Fusionen');
for (let i = 0; i < G.CLASS_KEYS.length; i++) for (let j = i + 1; j < G.CLASS_KEYS.length; j++) ok(G.FUSIONS[G.fuseKey(G.CLASS_KEYS[j], G.CLASS_KEYS[i])], 'Fusion fehlt');
done('Klassen und Fusionen');
