// Fortschritt über viele Runs: Der Bot beginnt ohne Ahnenbaum, kauft nach jedem Run das Günstigste und erhöht nach jedem Sieg die Finsternis
// Aufruf: node werkzeug/balance-baum.cjs [Karriere 1, 2, …] [höchstens so viele Runs, sonst 70]. Taten zählen grob: je eine für jeden der ersten sieben Runs
const { bot } = require('../prototyp/test/common.js'), B = G.BAUM, alle = Object.keys(B), Z = G.REISE, nr = +process.argv[2] || 1, max = +process.argv[3] || 70;
let ruhm = 0, da = [], f = 0, siege = 0, ast = 0; const log = [];
for (let i = 1; i <= max && da.length < alle.length; i++) {
  const S = bot(nr * 1000 + i, 0, 0, { heer: true, schwur: 'ohne', reise: true, baum: da, finster: f }), won = S.phase === 'won'; ruhm += Math.round(S.reise.ruhm * (1 + Z.FINSTER_RUHM * f)) + (i < 8 ? Z.RUHM.tat : 0); siege += won; if (won && f < G.FINSTER.length) f++;
  for (;;) { const k = alle.filter(k => !da.includes(k) && (!B[k].ab || B[k].ab.some(a => da.includes(a)))).sort((a, b) => B[a].kost - B[b].kost)[0]; if (!k || B[k].kost > ruhm) break; ruhm -= B[k].kost; da.push(k); }
  if (!ast && 'bkihmw'.split('').some(x => alle.filter(k => k[0] === x).every(k => da.includes(k)))) ast = i;
  if (i % 5 === 0 || da.length === alle.length) log.push(`${i}: ${da.length}/${alle.length} F${f} ${siege} Siege`);
}
console.log(`Karriere ${nr}, erster voller Ast nach ${ast || '-'} Runs\n  ` + log.join('\n  '));
