// Aufruf: node prototyp/test/sim.test.js [-v]
// Startet alle Logiktests parallel. Einzeln geht auch: node prototyp/test/segen.test.js -v
const { spawn } = require('child_process'), path = require('path'), t0 = Date.now();
const flag = process.argv.includes('-v') ? ['-v'] : [], PARTS = 4;
const jobs = [['klassen'], ['segen', 0, 2], ['segen', 1, 2], ['regeln'], ['belohnungen'], ['endlos'], ['laden'], ['neu'], ...Array.from({ length: PARTS }, (_, i) => ['bot', i, PARTS])];
const start = ([name, ...args]) => new Promise(res => { let out = ''; const p = spawn(process.execPath, [path.join(__dirname, name + '.test.js'), ...args, ...flag]); p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d); p.on('exit', code => res({ code, out })); });
Promise.all(jobs.map(start)).then(all => {
  const runs = []; let bad = 0;
  for (const { code, out } of all) { if (code) bad++; for (const l of out.trimEnd().split('\n')) l.startsWith('ERGEBNIS ') ? runs.push(...JSON.parse(l.slice(9))) : console.log(l); }
  const wins = runs.filter(r => r.phase === 'won').length, hist = {}, times = runs.flatMap(r => r.times);
  for (const r of runs) { const k = r.phase === 'won' ? 'Sieg' : 'Welle ' + r.wave; hist[k] = (hist[k] || 0) + 1; }
  const ok = (c, m) => { if (!c) { bad++; console.log('FEHLER', m); } };
  ok(runs.length === 80 && runs.every(r => r.phase === 'won' || r.phase === 'lost'), 'Run hängt');
  ok(wins >= 16 && wins <= 44, 'Siegquote außerhalb von 20-55 %');
  ok(!runs.some(r => r.phase === 'lost' && r.wave < 3), 'Niederlage in Welle 1 oder 2');
  console.log(`Bot: ${wins}/${runs.length} Siege`, JSON.stringify(hist));
  console.log(`Wellen: im Mittel ${Math.round(times.reduce((a, b) => a + b, 0) / times.length)} s, längste ${Math.round(Math.max(...times))} s, unter 60 s: ${Math.round(100 * times.filter(t => t < 60).length / times.length)} %`);
  console.log(bad ? bad + ' Fehler' : 'Alle Tests bestanden', `(${Math.round((Date.now() - t0) / 1000)} s)`); process.exitCode = bad ? 1 : 0;
});
