// Ein Bot spielt ganze Runs. Aufruf mit Teil: bot.test.js 0 4 = erstes Viertel der Seeds
const { bot, verbose, C } = require('./common.js');
const [part, parts] = [+process.argv[2] || 0, +process.argv[3] || 1], out = [];
for (let s = 1 + part; s <= 80; s += parts) { const S = bot(s, verbose && s === 1); out.push({ phase: S.phase, wave: S.wave, times: S.times }); }
console.log('ERGEBNIS ' + JSON.stringify(out));
