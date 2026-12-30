// Blitz: Einschlag vom Himmel (donner), Sprung von Gegner zu Gegner (kette) und Strom, der durchs Wasser läuft (schock). Bausteine: elemente-bild.js
G.FX_EL.push(A => {
  let stand = null; const spuren = []; const nassAn = (x, z) => { const d = G.waterDist ? G.waterDist(x, z) : 9; let m = A.clamp((.95 - d) / .5, 0, 1); for (const b of stand && stand.boden || []) if (b.k === 'pfuetze' || b.k === 'welle') m = Math.max(m, A.clamp((b.r - Math.hypot(b.x - x, b.z - z)) / .4, 0, 1)); return m; };
  // Strom auf dem Wasser: verästelte Adern in zwei Größen, die ruckweise umspringen; eine helle Front läuft nach außen. P = Alter 0..1, Saat, Radius
  const netz = A.boden(`float r = length(q), front = 1. - pow(1. - min(P.x * 2.6, 1.), 2.); vec2 p = q * P.z; float takt = floor(uT * 13.) * 3.7 + P.y; vec2 v = vec2(fbm(p * 1.1 + takt), fbm(p * 1.1 - takt + 9.)) - .47;
      vec2 a = p * .75 + v * 1.5 + P.y; float g1 = ader(a), g2 = ader(a * 2.1 + 11.) / 2.1, g3 = ader(a * 4.3 - 5.) / 4.3;
      float d1 = .00042 / (g1 * g1 + .00016), d2 = .00016 / (g2 * g2 + .00012) * (1. - smoothstep(.05, .5, g1)), d3 = .00006 / (g3 * g3 + .00008) * (1. - smoothstep(.03, .22, g2)), hof = exp(-g1 * 9.) + .5 * exp(-g2 * 14.);
      float rand = 1. - smoothstep(front - .22, front + .02, r + (rau(p * 2.4 + P.y) - .5) * .3), fr = exp(-pow((r - front * .93) * 6., 2.)) * (1. - smoothstep(.25, .6, P.x));
      float nass = smoothstep(.12, .7, M), ab = pow(max(0., 1. - P.x), 1.4), zuck = .55 + .45 * step(.35, h1(vec2(takt, 2.))), tief = fbm(p * 1.7 + uT * .8);
      vec3 c = vec3(.55, .95, 2.6) * d1 * 1.5 + vec3(.35, .6, 2.2) * d2 * 1.1 + vec3(.3, .5, 1.9) * d3 * .9 + vec3(.03, .10, .42) * hof; c += vec3(.0, .035, .12) * tief * M + fr * vec3(.06, .16, .5) * (.4 + tief);
      c *= rand * nass * ab * zuck; gl_FragColor = fertig(c, .25 * rand * M * ab);`, { max: 6, lift: .1, order: 4, ringe: 14, ecken: 44, maske: nassAn, kopf: 'float ader(vec2 p) { const float e = .06; float n = rau(p); vec2 g = vec2(rau(p + vec2(e, 0.)) - n, rau(p + vec2(0., e)) - n) / e; return abs(n - .5) / (length(g) + .22); }' });
  // Brandspur: vom Einschlag nach außen gezweigte Risse, die nachglühen
  const spur = A.boden(`float r = length(q), w = atan(q.y, q.x); vec2 p = q * 2.6 + P.y; vec2 v = vec2(fbm(p * 1.6), fbm(p * 1.6 + 5.)) - .47; float s = abs(rau(vec2(cos(w), sin(w)) * 3.4 + v * 1.1 + P.y) - .5), t = abs(rau(p * 2.2 + v * 2.) - .5);
      float ad = (.0016 / (s * s + .0009) + .0012 / (t * t + .0018) * smoothstep(.2, .0, s)) * (1. - smoothstep(.2, 1., r)), glut = pow(max(0., 1. - P.x), 2.5), russ = (1. - smoothstep(.1, .85, r + v.x * .7)) * .75 * (1. - smoothstep(.6, 1., P.x));
      vec3 c = mix(vec3(2.2, .5, .06), vec3(1.2, 1.7, 4.5), smoothstep(.75, 1., 1. - P.x)) * ad * glut + vec3(2., 2.6, 5.) * exp(-r * r * 9.) * pow(max(0., 1. - P.x * 5.), 2.); gl_FragColor = fertig(c, clamp(russ + ad * .3 * (1. - P.x), 0., .85));`, { max: 6, lift: .08, order: 3 });
  const schein = A.tafeln('float d = max(0., 1. - length(q)); gl_FragColor = fertig(F * d * d * d * P.x, 0.);', { max: 420, order: 5 });
  const kern = A.baender('float d = abs(q.x); gl_FragColor = fertig(mix(F * .6, vec3(.62, .8, 1.5), smoothstep(.75, .15, d)) * exp(-d * d * 5.) * P.x * (1. - smoothstep(.8, 1., d)), 0.);', { max: 1100, order: 6 });
  // Zackenlinie durch Halbieren: jede Stufe versetzt die Mitte um einen Teil der Strecke. zufall(i) macht die Form wiederholbar
  const zacken = (a, b, stufen, wild, saat) => { let l = [a, b], n = saat; for (let s = 0; s < stufen; s++) { const o = [l[0]]; for (let i = 1; i < l.length; i++) { const p = l[i - 1], q = l[i], w = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) * wild; n += 1; o.push([(p[0] + q[0]) / 2 + (A.h1(n) - .5) * w, (p[1] + q[1]) / 2 + (A.h1(n + .3) - .5) * w * .5, (p[2] + q[2]) / 2 + (A.h1(n + .6) - .5) * w], q); } l = o; } return l; };
  const HELL = new THREE.Color(.34, .5, 1.6), VIOL = new THREE.Color(.5, .36, 1.7);
  // ein Zweig: gleißender Faden, nach vorn dünner, darum weicher Schein
  const faden = (l, b0, b1, hell, glanz, c = HELL, schritt = 2) => { const n = l.length - 1; for (let i = 0; i <= n; i++) l[i][3] = b0 + (b1 - b0) * i / n; kern.zug(l, [hell], c); if (glanz) for (let i = 0; i <= n; i += schritt) { const k = l[i], g = glanz * (.5 + .5 * k[3] / b0); schein.put(k[0], k[1], k[2], g, g, [hell * .035], c); } };
  const einschlag = (o, k) => {
    const y = A.gy(o.x, o.z), t = k * .62, nr = t < .07 ? 0 : t < .13 ? 1 : t < .24 ? 2 : 3, h = A.calm ? (1 - k) * 6 : [7, 2, 6, 3.5][nr] * Math.pow(1 - k, 1.1) * (nr === 3 && (t * 30 | 0) % 2 ? .35 : 1), sa = o.saat + (A.calm ? 0 : nr * 31), oben = [o.x + (A.h1(sa) - .5) * 3.4, y + 12.5, o.z - 1.5 + (A.h1(sa + 2) - .5) * 2];
    const st = zacken(oben, [o.x, y + .05, o.z], 6, .34, sa + 5); faden(st, .045, .085, h, .5);
    for (let i = 0; i < 7; i++) { const a = st[8 + Math.floor(A.h1(sa + i * 3.1) * 46)], w = A.h1(sa + i) * 6.28, m = 1 + A.h1(sa + i * 7) * 2.1; const ast = zacken([...a], [a[0] + Math.cos(w) * m, a[1] - m * 1.1, a[2] + Math.sin(w) * m * .7], 4, .42, sa + i * 40); faden(ast, .04, .008, h * .55, .4, VIOL, 3); const e = ast[9]; faden(zacken([...e], [e[0] + Math.sin(w) * m * .45, e[1] - m * .5, e[2] + Math.cos(w) * m * .4], 3, .45, sa + i * 60), .02, .004, h * .4, 0, VIOL); }
    for (let i = 0; i < 6; i++) { const w = i * 1.05 + A.h1(sa + i), m = .7 + A.h1(sa + i * 5) * .9, x = o.x + Math.cos(w) * m, z = o.z + Math.sin(w) * m; faden(zacken([o.x, y + .12, o.z], [x, A.gy(x, z) + .1, z], 4, .5, sa + i * 90), .035, .006, h * .6, .28, HELL, 3); }
    schein.put(o.x, y + .5, o.z, 2.2, 1.6, [h * .07], HELL); schein.put(o.x, y + .25, o.z, .5, .5, [h * .28], new THREE.Color(1, 1.15, 1.6));
  };
  // kleiner Bogen von A nach B, der sich aus der Fläche wölbt
  const bogen = (x, z, x2, z2, hoch, hell, sa, b = .03, g = .3) => { const y = A.gy(x, z) + .08, y2 = A.gy(x2, z2) + .08, m = [(x + x2) / 2, Math.max(y, y2) + hoch, (z + z2) / 2], l = zacken([x, y, z], m, 3, .34, sa), r = zacken(m, [x2, y2, z2], 3, .34, sa + 20); faden(l.concat(r.slice(1)), b, b * .6, hell, g, HELL, 3); };
  return {
    stoss: {
      donner: { dauer: .62, start(f) { if (nassAn(f.x, f.z) < .5) spuren.push({ x: f.x, z: f.z, t: 0, s: Math.random() * 40 }); if (spuren.length > 6) spuren.shift(); const y = A.gy(f.x, f.z); A.burst(A.FUNKE, 26, f.x, y + .2, f.z, 5.5, 5, .55, .03, 12, A.C(0xdfeaff)); A.burst(A.CHIP, 9, f.x, y + .1, f.z, 3.2, 4, .8, .07, 12, A.C(0x3a3230)); A.kick && A.kick(.28); }, draw: einschlag },
      kette: { dauer: .3, start() {}, draw(o, k) { const f = A.calm ? 0 : Math.floor(k * 5), h = 7 * (1 - k * .8), y = A.gy(o.x, o.z) + .6, y2 = A.gy(o.x2, o.z2) + .6, sa = o.saat + f * 17, l = zacken([o.x, y, o.z], [o.x2, y2, o.z2], 4, .38, sa); faden(l, .055, .045, h, .5); const a = l[5], b = l[11]; for (const [i, p] of [a, b].entries()) faden(zacken([...p], [p[0] + A.h1(sa + i) - .5, p[1] + A.h1(sa + i + 3) - .3, p[2] + A.h1(sa + i + 6) - .5], 3, .5, sa + i * 9), .025, .005, h * .5, 0, VIOL); for (const [x, yy, z] of [[o.x, y, o.z], [o.x2, y2, o.z2]]) schein.put(x, yy, z, .7, .7, [h * .16], HELL); } },
      schock: { dauer: 1.05, start(f) { const y = A.gy(f.x, f.z); A.burst(A.FUNKE, 22, f.x, y + .15, f.z, f.r * 1.6, 3.4, .5, .028, 9, A.C(0xcfe4ff)); A.kick && A.kick(.16); }, draw(o, k) {
        netz.put(o, o.x, o.z, o.r, [k, o.saat, o.r, 0]); const f = A.calm ? 0 : Math.floor(k * 13), h = 6.5 * Math.pow(1 - k, .8), vor = Math.min(1, k * 2.8);
        for (let i = 0; i < 11; i++) { const sa = o.saat + i * 13 + Math.floor((f + i) / 2) * 71; if (A.h1(sa + 1) < .25) continue; const w = A.h1(sa) * 6.28, d = Math.sqrt(A.h1(sa + 2)) * o.r * .85 * vor, x = o.x + Math.cos(w) * d, z = o.z + Math.sin(w) * d, v = w + (A.h1(sa + 3) - .5) * 3, m = .55 + A.h1(sa + 4) * 1.1, x2 = x + Math.cos(v) * m, z2 = z + Math.sin(v) * m; if (nassAn(x, z) < .4 || nassAn(x2, z2) < .4) continue; bogen(x, z, x2, z2, .25 + A.h1(sa + 5) * .75, h * .8, sa); schein.put(x, A.gy(x, z) + .1, z, .35, .35, [h * .2], HELL); }
        schein.put(o.x, A.gy(o.x, o.z) + .3, o.z, o.r * .9, o.r * .55, [.12 * Math.pow(1 - k, 2)], HELL); } },
    },
    clear() { spuren.length = 0; },
    // Unter Strom: kleine Bögen zucken über die Leiber
    draw(S, dt) { stand = S; for (const s of spuren) { s.t += dt / 2.6; if (s.t < 1) spur.put(s, s.x, s.z, 1.7, [s.t, s.s, 0, 0]); } while (spuren.length && spuren[0].t >= 1) spuren.shift();
      let n = 0; if (!A.calm) for (const e of S.enemies) if (e.alive && e.stun > 0 && e.nass > 0 && n++ < 16) for (let i = 0; i < 3; i++) { const sa = e.id * 7 + i * 31 + Math.floor(A.T * 14 + i * .4) * 5.3, w = A.h1(sa) * 6.28, x = e.x + Math.cos(w) * .6, z = e.z + Math.sin(w) * .45, y = A.gy(e.x, e.z); if (A.h1(sa + 9) > .3) faden(zacken([x, y + .15, z], [e.x + (A.h1(sa + 1) - .5) * .9, y + .55 + A.h1(sa + 2) * .5, e.z + (A.h1(sa + 3) - .5) * .7], 3, .5, sa), .022, .012, 4, .22, HELL, 4); } },
  };
});
