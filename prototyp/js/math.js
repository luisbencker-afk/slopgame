// Rechenfunktionen, die auf jedem Rechner bis aufs letzte Bit dasselbe liefern. Nötig für den Online-Koop: Alle rechnen denselben Kampf.
// Math.sin, cos, exp, pow, atan2 und hypot dürfen je nach Browser anders runden; + − * / und sqrt nicht. Deshalb nur diese hier.
// Regeln und Gelände (sim, acts-neu, terrain, terrain-koop, data) nutzen G.MATH, darin auch pow statt **. Die Darstellung darf das normale Math nehmen.
globalThis.G = globalThis.G || {};
// Alles, was von der Karte abhängt, steht in G.jeKarte(G => { … }): Es läuft beim Start einmal und für jede weitere Karte des Runs noch einmal, dann mit einem
// eigenen G, das vom gemeinsamen erbt (js/vorbau.js). In diesen Dateien also nie auf die Karte außerhalb des übergebenen G zugreifen.
// Schwere Bauschritte sind Generatoren: Jedes yield ist eine Stelle, an der der Vorbau eine Pause machen darf. G.amStueck(g) läuft ohne Pausen durch.
G.KARTENTEILE = []; G.jeKarte = f => { G.KARTENTEILE.push(f); f(G); }; G.amStueck = g => { let r; do r = g.next(); while (!r.done); return r.value; };
{
const M = Math, abs = M.abs, floor = M.floor, PI = M.PI, H1 = 1.57079632673412561417, H2 = 6.07710050650619224932e-11, L1 = 6.93147180369123816490e-01, L2 = 1.90821492927058770002e-10;
const ks = x => { const z = x * x; return x + x * z * (-1.66666666666666324348e-01 + z * (8.33333333332248946124e-03 + z * (-1.98412698298579493134e-04 + z * (2.75573137070700676789e-06 + z * (-2.50507602534068634195e-08 + z * 1.58969099521155010221e-10))))); };
const kc = x => { const z = x * x; return 1 - .5 * z + z * z * (4.16666666666666019037e-02 + z * (-1.38888888888741095749e-03 + z * (2.48015872894767294178e-05 + z * (-2.75573143513906633035e-07 + z * (2.08757232129817482790e-09 - z * 1.13596475577881948265e-11))))); };
const turn = (x, add) => { const k = floor(x * .6366197723675814 + .5), r = x - k * H1 - k * H2; switch (((k + add) % 4 + 4) % 4) { case 0: return ks(r); case 1: return kc(r); case 2: return -ks(r); default: return -kc(r); } };
const two = k => { let r = 1; if (k >= 0) for (; k > 0; k--) r *= 2; else for (; k < 0; k++) r *= .5; return r; };
const exp = x => { if (x < -745) return 0; if (x > 709) return Infinity; const k = floor(x / .6931471805599453 + .5), r = x - k * L1 - k * L2; let s = 1; for (let i = 14; i > 0; i--) s = 1 + s * r / i; return s * two(k); };
const log = x => { if (!(x > 0)) return x === 0 ? -Infinity : NaN; if (x === Infinity) return x; let k = 0; while (x > 1.4142135623730951) { x *= .5; k++; } while (x < .7071067811865476) { x *= 2; k--; } const f = (x - 1) / (x + 1), z = f * f; let s = 0; for (let i = 23; i > 0; i -= 2) s = 1 / i + z * s; return k * L1 + (2 * f * s + k * L2); };
const pow = (a, b) => { if (b === floor(b) && abs(b) < 1024) { let r = 1, q = a, n = abs(b); while (n) { if (n & 1) r *= q; q *= q; n >>= 1; } return b < 0 ? 1 / r : r; } return a === 0 ? b > 0 ? 0 : Infinity : exp(b * log(a)); };
const at = t => { // 0 <= t <= 1
  let o = 0; if (t > .41421356237309503) { t = (t - 1) / (t + 1); o = .7853981633974483; } const z = t * t; let s = 0; for (let i = 41; i > 0; i -= 2) s = 1 / i - z * s; return o + t * s; };
const atan2 = (y, x) => { const a = abs(x), b = abs(y); if (a !== a || b !== b) return NaN; let r = a === 0 && b === 0 ? 0 : a >= b ? at(b / a) : PI / 2 - at(a / b); if (x < 0) r = PI - r; return y < 0 ? -r : r; };
G.MATH = { PI, abs, floor, ceil: M.ceil, round: M.round, sign: M.sign, min: M.min, max: M.max, imul: M.imul, sqrt: M.sqrt, random: M.random, sin: x => turn(x, 0), cos: x => turn(x, 1), exp, log, pow, atan2, hypot: (a, b, c = 0) => M.sqrt(a * a + b * b + c * c) };
}
