// Baut die Fassung für eine private Artefakt-Seite mit höchstens 512 Dateien: node werkzeug/vorschau.cjs <zielordner>
// Skripte und Stile werden zusammengefasst. Weggelassen: Bilder pausierter Waffen und von Fusionen alles außer der Feldfassung. Online-Spiel geht dort nicht.
const fs = require('fs'), path = require('path'), P = path.join(__dirname, '../prototyp'), Z = path.resolve(process.argv[2]), lies = f => fs.readFileSync(path.join(P, f), 'utf8');
fs.mkdirSync(path.join(Z, 'js'), { recursive: true }); fs.mkdirSync(path.join(Z, 'assets/figuren'), { recursive: true });
let html = lies('index.html'); const css = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map(m => m[1]), reihe = [...html.matchAll(/<script src="(js\/[^"]+)"><\/script>/g)].map(m => m[1]), vorn = ['js/load.js'], drin = reihe.filter(f => !vorn.includes(f));
fs.writeFileSync(path.join(Z, 'stil.css'), css.map(f => `/* ${f} */\n` + lies(f)).join('\n'));
fs.writeFileSync(path.join(Z, 'js/spiel.js'), drin.map(f => `// ===== ${f}\n${lies(f)}\n;\n`).join(''));
let n = 0; html = html.replace(/<link rel="stylesheet" href="[^"]+">/g, () => n++ ? '' : '<link rel="stylesheet" href="stil.css">'); let k = 0; html = html.replace(/<script src="(js\/[^"]+)"><\/script>/g, (a, f) => vorn.includes(f) ? a : k++ ? '' : '<script src="js/spiel.js"></script>');
fs.writeFileSync(path.join(Z, 'index.html'), html);
const L = JSON.parse(lies('assets/figuren/liste.json')), glb = new Set(); for (const [id, e] of Object.entries(L.figuren)) { if (id.includes('+') && e.feld) { e.datei = e.feld; delete e.feld; } if (id.includes('+')) delete e.fern; for (const v of Object.values(typeof e === 'string' ? { e } : e)) if (/\.glb$/.test(v)) glb.add(v); }
fs.writeFileSync(path.join(Z, 'assets/figuren/liste.json'), JSON.stringify(L));
const topf = /^a_(hammer|speer|bogen|glut|sichel|zahn)-[23]\./; // nur diese Waffen fallen (G.FALL.IM_TOPF)
const alle = ['index.html', 'stil.css', 'js/spiel.js', 'assets/figuren/liste.json'].map(f => ({ as: f, path: path.join(Z, f) })), rechner = [...lies('js/vorbau-rechner.js').matchAll(/'([\w-]+\.js)'/g)].map(m => 'js/' + m[1]);
for (const f of [...new Set(['js/load.js', 'js/vorbau-rechner.js', 'js/lib/GLTFLoader.js', ...(html.match(/js\/(musik|klang)\.js/g) || []), ...rechner])]) alle.push({ as: f, path: path.join(P, f) });
(function lauf(d) { for (const f of fs.readdirSync(path.join(P, d), { withFileTypes: true })) { const p = d + f.name; if (f.isDirectory()) { lauf(p + '/'); continue; } if (/\.md$|liste\.json$/.test(p) || /\.glb$/.test(p) && !glb.has(f.name) || /^assets\/dinge\//.test(p) && !topf.test(f.name)) continue; alle.push({ as: p, path: path.join(P, p) }); } })('assets/');
if (alle.some(f => f.as.includes('~'))) throw Error('Dateiname mit ~'); fs.writeFileSync(path.join(Z, 'dateien.json'), JSON.stringify(alle)); console.log(alle.length, 'Dateien,', (alle.reduce((s, f) => s + fs.statSync(f.path).size, 0) / 1e6).toFixed(0), 'MB'); if (alle.length > 512) process.exitCode = 1;
