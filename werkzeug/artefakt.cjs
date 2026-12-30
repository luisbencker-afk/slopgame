// Baut die Fassung fürs Artefakt: Dort sind höchstens 512 Dateien erlaubt, darum kommen alle Spielskripte ab acts-neu.js in eine Datei (js/spiel.js).
// Aufruf: node werkzeug/artefakt.cjs → artefakt/index.html, artefakt/js/spiel.js und artefakt/dateien.json. Alles andere kommt unverändert aus prototyp/.
// Einzeln bleiben, was der Worker (js/vorbau-rechner.js) selbst lädt, und die Skripte vor dem Ladebild. Dateinamen mit ~ nimmt das Artefakt nicht an.
const fs = require('fs'), path = require('path'), W = path.join(__dirname, '..'), P = path.join(W, 'prototyp'), Z = path.join(W, 'artefakt');
const html = fs.readFileSync(path.join(P, 'index.html'), 'utf8'), a = html.indexOf('<script src="js/acts-neu.js">'), ende = '<script src="js/ui.js"></script>', b = html.indexOf(ende) + ende.length;
if (a < 0 || b < a) throw Error('index.html: Anfang oder Ende der Spielskripte nicht gefunden');
const teil = html.slice(a, b), drin = [...teil.matchAll(/<script src="(js\/[\w-]+\.js)"><\/script>/g)].map(m => m[1]); if (teil.replace(/<script src="js\/[\w-]+\.js"><\/script>/g, '').trim()) throw Error('index.html: zwischen den Spielskripten steht noch etwas anderes');
fs.mkdirSync(path.join(Z, 'js'), { recursive: true });
fs.writeFileSync(path.join(Z, 'js/spiel.js'), drin.map(f => `// ===== ${f}\n${fs.readFileSync(path.join(P, f), 'utf8')}\n;\n`).join('')); fs.writeFileSync(path.join(Z, 'index.html'), html.slice(0, a) + '<script src="js/spiel.js"></script>' + html.slice(b));
const alle = []; (function lauf(d) { for (const f of fs.readdirSync(path.join(P, d), { withFileTypes: true })) { const p = d + f.name; if (f.isDirectory()) { if (p !== 'test') lauf(p + '/'); } else if (!p.endsWith('.md') && !drin.includes(p) && p !== 'index.html') alle.push({ as: p, path: path.join(P, p).replace(/\\/g, '/') }); } })('');
for (const p of ['index.html', 'js/spiel.js']) alle.push({ as: p, path: path.join(Z, p).replace(/\\/g, '/') });
if (alle.some(f => f.as.includes('~'))) throw Error('Dateiname mit ~'); fs.writeFileSync(path.join(Z, 'dateien.json'), JSON.stringify({ dateien: alle, zusammengefasst: drin }, null, 1));
console.log(`${alle.length} Dateien (höchstens 512), ${drin.length} Skripte in js/spiel.js`); if (alle.length > 512) process.exitCode = 1;
