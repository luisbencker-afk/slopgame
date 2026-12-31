// Ein Prozess für alles: liefert prototyp/ aus und nimmt unter /ws die Verbindungen der Mitspieler an.
// Start: npm install && npm start, dann http://localhost:8080. PORT setzt den Anschluss, ORIGINS erlaubt weitere Herkunftsadressen (durch Komma getrennt), MAX_ROOMS begrenzt die Räume (je etwa 8 MB).
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto'), { WebSocketServer } = require('ws'), { Raum } = require('./raum');
const ROOT = path.join(__dirname, '../prototyp'), PORT = +(process.env.PORT ?? 8080), ORIGINS = (process.env.ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean), MAXROOMS = +(process.env.MAX_ROOMS ?? 30), IDLE = 60 * 60e3;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.gltf': 'model/gltf+json', '.glb': 'model/gltf-binary', '.json': 'application/json', '.mp3': 'audio/mpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };

// ---------- Dateien ----------
const packed = new Map(), ENG = 100e6; let voll = 0; // Modelle und Himmel gepackt im Speicher (alle zusammen etwa 80 MB), darüber gehen sie ungepackt hinaus
const packe = (file, tag) => { const da = packed.get(file); if (da && da.tag === tag) return da.body; const body = fs.promises.readFile(file).then(d => new Promise((ok, no) => zlib.gzip(d, (e, b) => e ? no(e) : ok(b)))).then(b => { voll += b.length; return b; }); if (da) da.body.then(b => { voll -= b.length; }, () => {}); packed.set(file, { tag, body }); body.catch(() => packed.delete(file)); return body; };
const server = http.createServer((req, res) => {
  const end = (code, head = {}, body) => { res.writeHead(code, { 'X-Content-Type-Options': 'nosniff', ...head }); res.end(req.method === 'HEAD' ? undefined : body); };
  if (req.method !== 'GET' && req.method !== 'HEAD') return end(405);
  let p; try { p = decodeURIComponent(req.url.split('?')[0]); } catch { return end(400); }
  if (p === '/health') return end(200, { 'Content-Type': 'text/plain' }, 'ok');
  if (p.endsWith('/')) p += 'index.html'; const file = path.normalize(path.join(ROOT, p)); if (!file.startsWith(ROOT + path.sep) || p.includes('\0')) return end(404);
  fs.stat(file, (e, st) => {
    if (e || !st.isFile()) return end(404, { 'Content-Type': 'text/plain' }, 'Nicht gefunden');
    const ext = path.extname(file), text = /\.(html|js|css|gltf|json)$/.test(ext), dicht = /\.(glb|hdr|bin)$/.test(ext), tag = `"${st.size.toString(36)}-${Math.round(st.mtimeMs).toString(36)}"`, head = { 'Content-Type': TYPES[ext] || 'application/octet-stream', ETag: tag, 'Cache-Control': text ? 'no-cache' : 'public, max-age=3600, stale-while-revalidate=2592000', 'Accept-Ranges': 'bytes' };
    if (req.headers['if-none-match'] === tag) return end(304, head);
    if ((text || dicht && !req.headers.range && (packed.has(file) || voll < ENG)) && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) return void packe(file, tag).then(b => end(200, { ...head, 'Content-Encoding': 'gzip', 'Content-Length': b.length, Vary: 'Accept-Encoding' }, b), () => end(500));
    const m = !text && /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || ''); // Safari spielt Musik nur mit Teilabrufen
    if (m) {
      const a = +m[1], b = Math.min(m[2] ? +m[2] : st.size - 1, st.size - 1); if (a > b) return end(416, { 'Content-Range': `bytes */${st.size}` });
      res.writeHead(206, { ...head, 'Content-Length': b - a + 1, 'Content-Range': `bytes ${a}-${b}/${st.size}`, 'X-Content-Type-Options': 'nosniff' }); if (req.method === 'HEAD') return res.end(); return void fs.createReadStream(file, { start: a, end: b }).on('error', () => res.destroy()).pipe(res);
    }
    res.writeHead(200, { ...head, 'Content-Length': st.size, 'X-Content-Type-Options': 'nosniff' }); if (req.method === 'HEAD') return res.end(); fs.createReadStream(file).on('error', () => res.destroy()).pipe(res);
  });
});

// ---------- Räume ----------
const rooms = new Map(), ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // ohne I und O
const newCode = () => { for (;;) { const c = Array.from({ length: 5 }, () => ABC[crypto.randomInt(ABC.length)]).join(''); if (!rooms.has(c)) return c; } };
const cleanName = v => String(v ?? '').replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, 16) || 'Namenlos';
const sameHost = req => { const o = req.headers.origin; if (!o || ORIGINS.includes(o)) return true; try { return new URL(o).host === req.headers.host; } catch { return false; } };
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 65536, verifyClient: ({ req }) => sameHost(req) });
wss.on('connection', ws => {
  ws.alive = true; ws.bucket = 60; ws.at = Date.now(); ws.wrong = 0; const no = text => ws.send(JSON.stringify({ t: 'fehler', text }));
  ws.on('pong', () => { ws.alive = true; }); ws.on('error', () => {}); ws.on('close', () => ws.raum && ws.raum.leave(ws));
  ws.on('message', (data, binary) => {
    const now = Date.now(); ws.bucket = Math.min(60, ws.bucket + (now - ws.at) * .03); ws.at = now; if (binary || (ws.bucket -= 1) < 0) return ws.close(1008); // höchstens 30 Nachrichten je Sekunde
    let m; try { m = JSON.parse(data); } catch { return ws.close(1008); } if (!m || typeof m !== 'object') return;
    try {
      if (m.t === 'neu') { if (ws.raum) return; if (rooms.size >= MAXROOMS) return no('Gerade sind alle Räume belegt. Versucht es später noch einmal.'); const r = new Raum(newCode()); rooms.set(r.code, r); r.join(ws, cleanName(m.name)); }
      else if (m.t === 'rein') { if (ws.raum) return; const r = rooms.get(String(m.code ?? '').toUpperCase()); if (!r) { if (++ws.wrong > 10) return ws.close(1008); return ws.send(JSON.stringify({ t: 'fehler', weg: 1, text: 'Diesen Raum gibt es nicht (mehr).' })); } const err = r.join(ws, cleanName(m.name), typeof m.token === 'string' ? m.token : null); if (err) no(err); }
      else if (m.t === 'raus') { if (ws.raum) ws.raum.leave(ws, true); }
      else if (ws.raum) ws.raum.got(ws, m);
    } catch (e) { console.error('Fehler bei', m.t, e); no('Auf dem Server ging etwas schief.'); }
  });
});
setInterval(() => {
  for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); }
  for (const [c, r] of rooms) if (!r.online.length && Date.now() - r.used > (r.phase === 'lobby' ? 60e3 : IDLE)) { r.stop(); rooms.delete(c); }
}, 25000).unref();
server.listen(PORT, () => console.log(`Ahnenwacht läuft auf http://localhost:${server.address().port}`));
module.exports = { server, rooms };
