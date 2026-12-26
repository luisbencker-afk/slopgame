// Erzeugte Oberflächen: Holz, Eisen, Pergament, Leder, Stein, Rahmen und Runen. Alles wird einmal beim Laden
// auf Canvas gerechnet und als CSS-Variable abgelegt. Fehlt diese Datei, greifen die Farben in style-baukasten.css.
globalThis.G = globalThis.G || {};
try {
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, step = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const rnd = (x, y, s) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); n = Math.imul(n ^ n >>> 13, 1103515245); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
// Rauschen, das nach px und py Zellen nahtlos wiederkehrt
const noise = (x, y, px, py, s) => {
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = ((x0 % px) + px) % px, b = (a + 1) % px, c = ((y0 % py) + py) % py, d = (c + 1) % py;
  return mix(mix(rnd(a, c, s), rnd(b, c, s), u), mix(rnd(a, d, s), rnd(b, d, s), u), v);
};
const cv = (w, h, px) => { // px(x, y) liefert [r, g, b, a]
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h), D = im.data;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const p = px(x, y); D[i] = p[0]; D[i + 1] = p[1]; D[i + 2] = p[2]; D[i + 3] = p[3] === undefined ? 255 : p[3]; }
  g.putImageData(im, 0, 0); return c;
};
const jpg = c => `url(${c.toDataURL('image/jpeg', .86)})`, png = c => `url(${c.toDataURL()})`;
const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

// ---------- Flächen ----------
const wood = (w, h, planks, tone, s, depth = 1) => { const ph = h / planks; return cv(w, h, (x, y) => {
  const p = Math.floor(y / ph), v = y - p * ph, X = x / w, Y = y / h, k = s + p * 17;
  const warp = noise(X * 3, Y * planks * 2, 3, planks * 2, k), ring = Math.sin(6.283 * (Y * planks * 3.2 + warp * 2.6)) * .5 + .5;
  const fib = noise(X * 6, Y * h / 3, 6, Math.round(h / 3), k + 3), fine = noise(X * 26, Y * h / 1.5, 26, Math.round(h / 1.5), k + 5), blot = noise(X * 4, Y * 5, 4, 5, s + 9);
  let l = .74 + depth * (.17 * (ring - .5) + .3 * (fib - .5) + .16 * (fine - .5)) + .26 * (blot - .5) + .2 * (rnd(p, 3, s) - .5) + .24;
  if (fine > .8 && fib < .5) l *= .78;                                   // offene Poren
  if (v < 2) l *= .28; else if (v < 3.5) l *= 1.3; else if (v > ph - 2.5) l *= .62; // Fuge und Kante
  return shade(tone, l);
}); };
const grain = (n, tone, s, amp, cells) => cv(n, n, (x, y) => {
  let v = 0, a = .5; for (let f = cells, i = 0; i < 4; i++, f *= 2, a *= .55) v += a * (noise(x / n * f, y / n * f, f, f, s + i) - .5);
  return shade(tone, 1 + amp * v * 2 + .05 * (rnd(x, y, s) - .5));
});
const stone = (n, tone, s) => cv(n, n, (x, y) => {
  const X = x / n, Y = y / n, a = noise(X * 5, Y * 5, 5, 5, s), b = noise(X * 14, Y * 14, 14, 14, s + 1), c = noise(X * 60, Y * 60, 60, 60, s + 2);
  const pit = c > .86 ? .8 : 1, moss = step(.62, .85, a) * .22, l = (.84 + .3 * a + .22 * (b - .5) + .2 * (c - .5)) * pit;
  return [tone[0] * l * (1 - moss * .22), tone[1] * l * (1 + moss * .06), tone[2] * l * (1 - moss * .3)];
});
// Mauerwerk der Gruft: versetzte Quader mit tiefen Fugen
const wall = (w, h, s) => { const rows = 4, cols = 4, bh = h / rows, bw = w / cols; return cv(w, h, (x, y) => {
  const wob = (noise(x / w * 16, y / h * 16, 16, 16, s) - .5) * 9, yy = (y + wob + h) % h, r = Math.floor(yy / bh), vy = yy - r * bh, xx = (x + wob + (r % 2) * bw / 2 + w) % w, q = Math.floor(xx / bw), vx = xx - q * bw;
  const e = Math.min(vx, bw - vx, vy, bh - vy), n1 = noise(x / w * 10, y / h * 10, 10, 10, s + 1), n2 = noise(x / w * 70, y / h * 70, 70, 70, s + 2);
  let l = .62 + .3 * rnd(q, r, s) + .4 * (n1 - .5) + .25 * (n2 - .5); l *= e < 3 ? .3 : e < 9 ? mix(.55, 1, (e - 3) / 6) : 1; if (e >= 5 && e < 9 && Math.min(vx, vy) === e) l *= 1.35;
  return shade([50, 57, 53], l);
}); };

// ---------- Rahmen (border-image, doppelte Auflösung) ----------
// prof(d) = Kantenprofil: positiv fängt das Licht von oben links, negativ liegt im Schatten
const frame = (N, B, tone, prof, { rag = 0, s = 1, amp = 1, along = true } = {}) => cv(N, N, (x, y) => {
  const l = x, t = y, r = N - 1 - x, b = N - 1 - y, d = Math.min(l, t, r, b), horiz = d === t || d === b, a = horiz ? x : y, side = d === t ? 0 : d === l ? 1 : d === b ? 2 : 3;
  if (d >= B) return [0, 0, 0, 0];
  const u = (a - B) / (N - 2 * B), edge = rag * (.55 * noise(u * 6, 0, 6, 1, s + side) + .45 * noise(u * 17, 0, 17, 1, s + side + 7));
  const f = along ? noise(u * 3, d * .55, 3, 999, s + side * 9) * .6 + noise(u * 9, d * 1.1, 9, 999, s + side * 9 + 1) * .4 : noise(x / 9, y / 9, 999, 999, s) * .5 + noise(x / 3, y / 3, 999, 999, s + 1) * .5;
  const p = prof((d - edge) / B), lit = p * (side < 2 ? 1 : -1), k = (1 + amp * .55 * (f - .5)) * (1 + (lit > 0 ? lit * .75 : lit * .55));
  return [...shade(tone, k), 255 * clamp(d - edge + .5)];
});
const bevel = p => p < .16 ? 1 - p * 2 : p > .84 ? -.9 : p > .56 && p < .64 ? -.8 : p >= .64 && p < .7 ? .6 : 0;
const thin = p => p < .3 ? 1 - p : p > .78 ? -1 : 0;
const rivet = (g, x, y, r) => { g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.arc(x + 1, y + 2, r + 1, 0, 7); g.fill(); const q = g.createRadialGradient(x - r * .4, y - r * .5, 0, x, y, r); q.addColorStop(0, '#b9bcb4'); q.addColorStop(.45, '#666b67'); q.addColorStop(1, '#25292a'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const corners = (c, L, T) => { // geschmiedete Eckbeschläge
  const g = c.getContext('2d'), N = c.width; for (let i = 0; i < 4; i++) {
    g.save(); g.translate(N / 2, N / 2); g.rotate(i * Math.PI / 2); g.translate(-N / 2, -N / 2);
    g.beginPath(); g.moveTo(1, 1); g.lineTo(L - 6, 1); g.lineTo(L, T / 2); g.lineTo(L - 6, T); g.lineTo(T, T); g.lineTo(T, L - 6); g.lineTo(T / 2, L); g.lineTo(1, L - 6); g.closePath();
    g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 5; g.fillStyle = '#3c4142'; g.fill(); g.shadowBlur = 0; g.save(); g.clip();
    for (let k = 0; k < 130; k++) { g.fillStyle = rnd(k, i, 5) > .5 ? 'rgba(150,158,152,.11)' : 'rgba(0,0,0,.16)'; g.beginPath(); g.arc(rnd(k, 1, i) * L, rnd(k, 2, i) * L, 2 + rnd(k, 3, i) * 4, 0, 7); g.fill(); }
    g.restore(); g.lineWidth = 2; g.strokeStyle = i === 0 ? 'rgba(190,198,190,.5)' : 'rgba(12,14,14,.75)'; g.stroke(); g.restore();
  }
  for (const [x, y] of [[T / 2, T / 2], [L - 14, T / 2], [T / 2, L - 14]]) for (const a of [x, N - x]) for (const b of [y, N - y]) rivet(g, a, b, T * .15);
  g.clearRect(38, 38, N - 76, N - 76); return c;
};

// ---------- Runen: eigene Striche, keine Schriftart ----------
const RUNES = ['M5 2v16M5 4l6 4-6 4', 'M4 18V2l8 16V2', 'M8 2v16M3 6l10 7', 'M4 2v16M4 3l8 5M4 9l8 5', 'M8 2v16M3 7l5-5 5 5', 'M4 2l8 16M12 2L4 18', 'M5 18V2l7 6-7 5 7 5', 'M8 2L3 9l5 6 5-6zM3 18l5-3 5 3', 'M4 2v16M12 2v16M4 7l8 5', 'M10 2L5 9l5 3-5 6', 'M8 2v16M3 13l5 5 5-5M3 5h10', 'M4 18V5l4-3 4 3v13'];
const svg = (w, h, body) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${body}</svg>`).replace(/'/g, '%27')}")`;
const runes = (col, extra, w = 1.7) => svg(RUNES.length * 22, 20, RUNES.map((d, i) => `<g transform='translate(${i * 22 + 3} 0)' fill='none' stroke-linecap='round' stroke-linejoin='round'>${extra(d)}<path d='${d}' stroke='${col}' stroke-width='${w}'/></g>`).join(''));
const V = {
  wood: jpg(wood(512, 384, 5, [70, 49, 32], 11)), oak: jpg(wood(384, 192, 2, [104, 73, 44], 29, .8)), beam: jpg(wood(512, 40, 1, [82, 57, 36], 41)), board: jpg(wood(384, 256, 2, [86, 60, 38], 53, .9)),
  parch: jpg(cv(384, 384, (x, y) => { const X = x / 384, Y = y / 384, a = noise(X * 4, Y * 4, 4, 4, 61), b = noise(X * 13, Y * 13, 13, 13, 62), c = noise(X * 90, Y * 46, 90, 46, 63), l = .97 + .13 * (a - .5) + .09 * (b - .5) + .07 * (c - .5); return [184 * l, (164 - 5 * a) * l, (126 - 12 * a) * l]; })),
  leather: jpg(grain(256, [62, 40, 29], 71, .75, 24)), iron: jpg(grain(192, [62, 67, 68], 81, .5, 10)), stone: jpg(stone(384, [74, 81, 76], 91)), wall: jpg(wall(768, 512, 97)),
  bronze: jpg(grain(192, [190, 143, 103], 101, .26, 26)), silver: jpg(grain(192, [160, 170, 175], 103, .24, 26)), altgold: jpg(grain(192, [184, 156, 98], 105, .22, 9)),
  'f-beam': png(corners(frame(176, 36, [92, 64, 40], bevel, { rag: 3, s: 5 }), 60, 33)), 'f-plank': png(frame(96, 16, [112, 79, 49], thin, { rag: 4, s: 15 })), 'f-dark': png(frame(96, 16, [72, 51, 34], thin, { rag: 4, s: 25 })),
  'f-iron': png(frame(96, 14, [74, 80, 80], thin, { rag: 1.5, s: 35, along: false, amp: .5 })), 'f-stone': png(frame(192, 28, [84, 92, 86], p => p < .4 ? 1 - p * 1.6 : 0, { rag: 13, s: 45, along: false, amp: .6 })),
  'f-parch': png(frame(192, 24, [178, 157, 119], () => 0, { rag: 13, s: 55, along: false, amp: .22 })),
  'runes-cut': runes('#160d06', d => `<path d='${d}' stroke='#a37b50' stroke-opacity='.55' stroke-width='1.7' transform='translate(.9 1)'/>`), 'runes-lit': runes('#c9f5e9', d => `<path d='${d}' stroke='#9fe0cf' stroke-opacity='.18' stroke-width='6'/><path d='${d}' stroke='#9fe0cf' stroke-opacity='.4' stroke-width='3.4'/>`, 1.5),
  chain: svg(8, 14, `<g fill='none' stroke='#0d0f0f' stroke-width='3.4'><ellipse cx='4' cy='4.500' rx='2.200' ry='3.600'/><path d='M4 8v6'/></g><g fill='none' stroke='#7f8784' stroke-width='1.600'><ellipse cx='4' cy='4.500' rx='2.200' ry='3.600'/><path d='M4 8v6'/></g>`),
  seal: svg(48, 48, `<defs><radialGradient id='a' cx='.36' cy='.3' r='.8'><stop offset='0' stop-color='#9a3a2c'/><stop offset='.5' stop-color='#6b1f17'/><stop offset='1' stop-color='#360d0a'/></radialGradient></defs><path d='M25 3c6-1 9 3 13 5s6 7 6 12 2 8-1 13-6 6-10 9-9 3-14 2-8-3-11-6-5-7-4-13-1-9 3-13 8-8 18-9z' fill='url(#a)'/><circle cx='24' cy='24' r='14' fill='#5a1912' stroke='#2c0a07' stroke-width='1.500'/><path d='M10.500 27a14 14 0 0027 0' fill='none' stroke='#b0523f' stroke-opacity='.7' stroke-width='1.300'/><g fill='none' stroke-linecap='round' stroke-width='2.400'><path d='M24 15v18M18 20l6-5 6 5M18.500 29h11' stroke='#2c0a07'/><path d='M25 16v18' stroke='#a8493a' stroke-width='1'/></g>`),
};
const st = document.createElement('style'); st.textContent = `:root{${Object.entries(V).map(([k, v]) => `--t-${k}:${v};`).join('')}}`; document.head.append(st);
} catch (e) { console.warn('Oberflächen', e); }
