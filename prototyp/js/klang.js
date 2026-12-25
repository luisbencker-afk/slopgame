// Klänge und Kampfmusik, alles selbst berechnet (Web Audio), keine Aufnahmen. Ton hat keinen Einfluss auf die Regeln.
// view.js ruft je Bild G.KLANG.bild(S, project, breite), bevor S.fx geleert wird; ui.js meldet eigene Aktionen über G.KLANG.tat(name, args, r).
// Neue Ereignisse: eine Zeile in TABELLE (Ereignisname -> Klang). Neue Klänge: ein Eintrag in KLAENGE. Unbekanntes bleibt still.
(() => {
  window.G = window.G || {};
  const KEY = 'ahnenwacht-klang', RATE = 32000, KRIEG_RATE = 22050;
  const STIMMEN = 16, EIGENE = 5, PRO_SEKUNDE = 20; // Stimmen im Kampf, Stimmen für Oberfläche und Signale, höchstens so viele kleine Klänge je Sekunde
  let w = { an: true, laut: .6 }; try { w = Object.assign(w, JSON.parse(localStorage.getItem(KEY))); } catch { /* gesperrt */ }

  // ---------- Werkbank: Bausteine, aus denen jeder Klang besteht ----------
  const vorrat = {}; // Rauschen und Hall je Abtastrate
  const wuerfel = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  function stoff(ac) {
    const sr = ac.sampleRate; if (vorrat[sr]) return vorrat[sr]; const z = wuerfel(99);
    const rausch = ac.createBuffer(1, sr * 2, sr), d = rausch.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = z() * 2 - 1;
    const hall = ac.createBuffer(2, Math.round(sr * 1.9), sr); // dunkler Steinhall: Höhen verklingen zuerst
    for (let c = 0; c < 2; c++) { const h = hall.getChannelData(c); let tief = 0; for (let i = 0; i < h.length; i++) { const q = i / h.length, a = .55 * Math.exp(-q * 5) + .04; tief += ((z() * 2 - 1) - tief) * a; h[i] = tief * Math.exp(-q * 6.5) * Math.min(1, i / (sr * .012)); } }
    return vorrat[sr] = { rausch, hall };
  }
  function werkbank(ac, zufall, hall = .2, druck = 2) {
    const st = stoff(ac), ein = ac.createGain(), form = ac.createWaveShaper(), k = new Float32Array(1025); for (let i = 0; i < 1025; i++) k[i] = Math.tanh((i / 512 - 1) * 3); form.curve = k;
    ein.gain.value = druck / 3; ein.connect(form); // sättigt weich, macht Schläge dichter
    const tief = ac.createBiquadFilter(), aus = ac.createBiquadFilter(); tief.type = 'highpass'; tief.frequency.value = 38; aus.type = 'lowshelf'; aus.frequency.value = 140; aus.gain.value = -8; form.connect(tief); tief.connect(aus); aus.connect(ac.destination); // die Tiefe darf auf kleinen Lautsprechern nicht allein tragen
    if (hall) { const g = ac.createGain(), c = ac.createConvolver(); g.gain.value = hall; c.buffer = st.hall; aus.connect(g); g.connect(c); c.connect(ac.destination); }
    const huelle = (t, d, p, an, halt = 0) => { const g = ac.createGain(), a = g.gain; a.setValueAtTime(0, 0); a.setValueAtTime(0, t); a.linearRampToValueAtTime(p, t + an); if (halt) a.setValueAtTime(p, t + an + halt); a.exponentialRampToValueAtTime(p * .0008, t + Math.max(d, an + halt + .01)); a.linearRampToValueAtTime(0, t + Math.max(d, an + halt + .01) + .005); return g; };
    const filter = (art, f, q) => { const b = ac.createBiquadFilter(); b.type = art; b.frequency.value = f; b.Q.value = q; return b; };
    const W = {
      z: zufall, um: (a, b) => a + (b - a) * zufall(),
      rausch(t, d, { art = 'bandpass', f = 1000, f2 = f, fm, q = .8, p = 1, an = .002, halt = 0, ziel = ein } = {}) {
        const s = ac.createBufferSource(), b = filter(art, f, q), g = huelle(t, d, art === 'bandpass' ? p * 1.8 : p, an, halt); s.buffer = st.rausch; s.loop = true;
        if (fm || f2 !== f) { b.frequency.setValueAtTime(f, t); if (fm) b.frequency.exponentialRampToValueAtTime(fm, t + d * .4); b.frequency.exponentialRampToValueAtTime(f2, t + d); }
        s.connect(b); b.connect(g); g.connect(ziel); s.start(t, zufall() * 1.8); s.stop(t + d + .02);
      },
      ton(t, d, { f = 100, f2 = f, in: gleit = d * .5, art = 'sine', p = 1, an = .002, halt = 0, tief = 0, stimm = 0, ziel = ein } = {}) {
        const o = ac.createOscillator(), g = huelle(t, d, p, an, halt); o.type = art; o.detune.value = stimm; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + gleit);
        if (tief) { const b = filter('lowpass', tief, .7); o.connect(b); b.connect(g); } else o.connect(g); g.connect(ziel); o.start(t); o.stop(t + d + .02);
      },
      schlag(t, f, f2, d, p = 1) { W.ton(t, d, { f, f2, in: d * .45, p }); W.rausch(t, Math.min(.05, d * .3), { art: 'lowpass', f: f * 9, p: p * .5, q: .5 }); }, // tiefer Körper mit Anschlag
      // Metall: krumme Obertöne mit eigenem Abklingen und ein kratziger Anschlag, damit nichts piept
      metall(t, d, f, p = 1, teile = 8) {
        const V = [1, 1.47, 2.09, 2.56, 3.14, 3.87, 4.72, 5.61, 6.93, 8.1];
        for (let i = 0; i < teile; i++) { const q = f * V[i] * W.um(.975, 1.025); if (q < 11000) W.ton(t, d * W.um(.55, 1) / (1 + i * .16), { f: q, p: p * W.um(.12, .3) / (1 + i * .12), an: .0008 }); }
        W.rausch(t, .03, { art: 'highpass', f: 2600, p: p * .55, an: .0006 }); W.rausch(t, d * .4, { f: f * 3.1, q: 3, p: p * .35 });
      },
      koerner(t, d, n, { f = 800, f2 = 3000, q = 2, p = .4, lang = .03, art = 'bandpass' } = {}) { for (let i = 0; i < n; i++) { const a = zufall(); W.rausch(t + a * a * d, lang * W.um(.5, 1.6), { art, f: W.um(f, f2), q, p: p * W.um(.35, 1) * (1 - a * .6), an: .001 }); } }, // Splitter, Knistern, Geröll
      blech(t, d, f, p = .4, { von = f, hell = 6, an = .12 } = {}) { // Hörner: verstimmte Sägezähne hinter einem Filter, der sich mit dem Atem öffnet
        const b = filter('lowpass', f * 1.4, 1.1), g = huelle(t, d, p, an, d * .5); b.frequency.setValueAtTime(f * 1.4, t); b.frequency.linearRampToValueAtTime(f * hell, t + an * 1.6); b.frequency.linearRampToValueAtTime(f * hell * .6, t + d * .6); b.frequency.linearRampToValueAtTime(f * 1.3, t + d); b.connect(g); g.connect(ein);
        for (const s of [-9, 0, 8]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.detune.value = s; o.frequency.setValueAtTime(von * .97, t); o.frequency.exponentialRampToValueAtTime(f, t + an * 1.3); o.connect(b); o.start(t); o.stop(t + d + .02); }
        W.rausch(t, d * .8, { f: f * 5, q: 1.2, p: p * .12, an });
      },
      chor(t, d, toene, p = .3, an = d * .35) { // Geisterchor: Sägezähne durch Vokalfilter, dazu Hauch
        const g = huelle(t, d, p, an, d * .2); g.connect(ein); for (const [f, q, l] of [[430, 4, 1], [820, 6, .6], [2400, 8, .12]]) { const b = filter('bandpass', f, q), v = ac.createGain(); v.gain.value = l * 2; b.connect(v); v.connect(g); for (const n of toene) for (const s of [-13, 11]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = n; o.detune.value = s + W.um(-4, 4); o.connect(b); o.start(t); o.stop(t + d + .02); } }
        W.rausch(t, d, { f: 900, q: 1.5, p: p * .25, an });
      },
      glocke(t, d, f, p = .5) { for (const [v, l, k] of [[.5, .5, 1], [1, .6, .8], [1.19, .5, .6], [1.5, .3, .5], [2, .45, .45], [2.74, .25, .3], [3.76, .18, .2], [5.2, .12, .12]]) W.ton(t, d * k, { f: f * v * W.um(.997, 1.003), p: p * l, an: .002 }); W.rausch(t, .06, { f: f * 6, q: 1, p: p * .7 }); W.schlag(t, f * .6, f * .3, .12, p * .5); },
    };
    return W;
  }

  // ---------- Klänge ----------
  // n Fassungen · s Länge ohne Nachhall · laut Zielpegel · abstand Sekunden bis zum nächsten gleichen · max gleichzeitig · rang 0 klein, 1 deutlich, 2 wichtig, 3 Signal · weit = Stereo
  const KLAENGE = {
    hieb: { n: 5, s: .4, laut: .2, abstand: .06, max: 4, rang: 0, hall: .1, bau(W) { const t = W.um(.035, .055), f = W.um(620, 1150); W.rausch(0, t + .05, { f: 700, fm: 2600, f2: 900, q: 1.3, p: .35, an: t * .8 }); W.metall(t, W.um(.22, .34), f, .62); W.schlag(t, 150, 62, .12, .8); W.rausch(t, .05, { art: 'lowpass', f: 1900, p: .5 }); } },
    feindhieb: { n: 4, s: .34, laut: .19, abstand: .07, max: 3, rang: 0, hall: .1, bau(W) { W.rausch(0, .1, { f: 420, f2: 1100, q: 1.1, p: .35, an: .04 }); W.schlag(.05, W.um(105, 130), 48, .17, 1); W.rausch(.05, .09, { art: 'lowpass', f: 900, p: .8 }); W.metall(.05, .16, W.um(330, 520), .3, 5); W.koerner(.05, .08, 4, { f: 500, f2: 1600, p: .4 }); } },
    stoss: { n: 3, s: .32, laut: .19, abstand: .07, max: 3, rang: 0, hall: .1, bau(W) { W.rausch(0, .1, { f: 500, f2: 2100, q: 1.4, p: .5, an: .05 }); W.schlag(.06, 170, 70, .11, .9); W.metall(.06, .15, W.um(900, 1300), .3, 6); W.rausch(.065, .06, { f: 650, q: 2, p: .7 }); } },
    pfeil: { n: 4, s: .3, laut: .13, abstand: .06, max: 3, rang: 0, hall: .08, bau(W) { const f = W.um(125, 165); W.ton(0, .09, { f, f2: f * .6, art: 'triangle', tief: 700, p: .8 }); W.rausch(0, .025, { f: 1300, q: 1.2, p: .8 }); W.rausch(.012, .22, { f: 2700, f2: 1100, q: 1.6, p: .35, an: .03 }); } },
    bolzen: { n: 2, s: .5, laut: .22, abstand: .1, max: 2, rang: 1, hall: .15, bau(W) { W.schlag(0, 130, 48, .2, 1); W.rausch(0, .04, { f: 900, q: 1.5, p: 1 }); W.metall(.004, .12, 520, .3, 5); W.rausch(.01, .4, { f: 3200, f2: 500, q: 1.1, p: .5, an: .02 }); } },
    wurf: { n: 3, s: .36, laut: .12, abstand: .09, max: 2, rang: 0, hall: .08, bau(W) { W.rausch(0, .34, { f: 260, fm: 900, f2: 340, q: 1.4, p: .8, an: .12 }); W.rausch(0, .05, { art: 'lowpass', f: 500, p: .5 }); } },
    einschlag: { n: 4, s: .2, laut: .14, abstand: .06, max: 3, rang: 0, hall: .08, bau(W) { W.schlag(0, W.um(200, 240), 105, .07, .7); W.rausch(0, .045, { f: W.um(700, 1300), q: 1.3, p: 1.5 }); W.koerner(.01, .06, 3, { f: 1200, f2: 2600, p: .3, lang: .012 }); } },
    wucht: { n: 3, s: .5, laut: .27, abstand: .12, max: 2, rang: 1, hall: .18, bau(W) { W.schlag(0, 112, 44, .26, 1.1); W.rausch(0, .14, { art: 'lowpass', f: 2200, f2: 500, p: 1.5 }); W.rausch(0, .16, { f: 620, f2: 330, q: 1.2, p: .9 }); W.metall(.004, .34, W.um(280, 390), .5); W.koerner(.01, .16, 8, { f: 400, f2: 1800, p: .5 }); } },
    tod: { n: 5, s: .75, laut: .17, abstand: .1, max: 3, rang: 1, hall: .14, bau(W) { const b = W.um(.1, .2); W.rausch(0, .36, { f: W.um(520, 700), f2: 280, q: 3.5, p: .75, an: .03 }); W.ton(0, .3, { f: W.um(105, 135), f2: 62, art: 'sawtooth', tief: 420, p: .32, an: .03 }); W.schlag(b, 120, 50, .18, .8); W.schlag(b + W.um(.1, .16), 95, 45, .14, .45); W.rausch(b, .15, { art: 'lowpass', f: 1500, p: 1.3 }); for (let i = 0; i < 3; i++) W.metall(b + W.um(0, .22), .1, W.um(700, 1500), .16, 5); } },
    todgross: { n: 2, s: 1.9, laut: .33, abstand: .5, max: 1, rang: 2, hall: .35, weit: 1, bau(W) { W.ton(0, 1.1, { f: 72, f2: 31, art: 'sawtooth', tief: 700, p: 1.2, an: .06 }); W.rausch(0, 1.1, { f: 620, f2: 240, q: 2.2, p: 1.5, an: .08 }); W.schlag(.62, 74, 28, .8, 1.2); W.rausch(.62, .7, { art: 'lowpass', f: 1800, f2: 260, p: 1.6 }); W.koerner(.65, .9, 22, { f: 200, f2: 1300, p: .6, lang: .05 }); } },
    explosion: { n: 3, s: 1.3, laut: .32, abstand: .14, max: 2, rang: 1, hall: .25, weit: 1, bau(W) { W.schlag(0, 92, 27, .75, 1.5); W.rausch(0, .05, { art: 'highpass', f: 1200, p: .9 }); W.rausch(0, .95, { art: 'lowpass', f: 3600, f2: 110, p: 1.3, an: .004 }); W.koerner(.08, .9, 20, { f: 500, f2: 3200, p: .4, lang: .03 }); } },
    feuer: { n: 3, s: .85, laut: .19, abstand: .16, max: 2, rang: 0, hall: .12, bau(W) { W.rausch(0, .75, { f: 260, fm: 850, f2: 220, q: .9, p: 1, an: .07 }); W.rausch(0, .4, { art: 'lowpass', f: 210, p: .9, an: .04 }); W.koerner(.05, .7, 20, { f: 1300, f2: 4600, p: .5, lang: .011 }); } },
    frost: { n: 4, s: .7, laut: .18, abstand: .12, max: 2, rang: 1, hall: .22, bau(W) { W.koerner(0, .2, 14, { art: 'highpass', f: 1800, f2: 4200, p: .9, lang: .014 }); W.schlag(0, 180, 75, .1, .7); W.rausch(0, .6, { f: 2100, f2: 650, q: 1.6, p: .35, an: .04 }); for (let i = 0; i < 7; i++) W.ton(W.um(0, .14), W.um(.08, .26), { f: W.um(1900, 6200), p: .07, an: .001 }); } },
    blitz: { n: 4, s: .8, laut: .23, abstand: .1, max: 2, rang: 1, hall: .22, bau(W) { W.rausch(0, .03, { art: 'highpass', f: 900, p: 1.5, an: .0005 }); W.koerner(0, .2, 24, { art: 'highpass', f: 1000, f2: 3800, p: 1, lang: .009 }); W.rausch(.01, .2, { f: 2600, f2: 500, q: .7, p: .7 }); W.schlag(.005, 110, 36, .4, .9); W.rausch(.05, .7, { art: 'lowpass', f: 420, f2: 80, p: .9, an: .03 }); } },
    beben: { n: 2, s: 1.5, laut: .3, abstand: .25, max: 2, rang: 1, hall: .2, weit: 1, bau(W) { W.schlag(0, 74, 26, .8, 1.5); for (let i = 1; i < 6; i++) W.schlag(i * W.um(.09, .14), W.um(50, 70), 28, .3, .8 / i + .2); W.rausch(0, 1.3, { art: 'lowpass', f: 900, f2: 150, p: 1.7, an: .01 }); W.koerner(0, 1.1, 24, { f: 220, f2: 1500, p: .7, lang: .04 }); } },
    schatten: { n: 3, s: 1, laut: .17, abstand: .2, max: 2, rang: 1, hall: .5, weit: 1, bau(W) { for (const [f, q, p] of [[480, 4, 1.8], [1150, 6, 1.3], [2500, 6, .45]]) W.rausch(0, .85, { f: f * W.um(.85, 1.1), f2: f * .55, q, p, an: .3 }); W.ton(0, .9, { f: 61, f2: 49, p: .4, an: .25 }); W.ton(0, .9, { f: 65.4, f2: 51, p: .3, an: .25 }); } },
    huschen: { n: 3, s: .24, laut: .13, abstand: .1, max: 2, rang: 0, hall: .15, bau(W) { W.rausch(0, .22, { f: 480, fm: W.um(1900, 2600), f2: 600, q: 1.2, p: .9, an: .07 }); W.rausch(.02, .12, { art: 'lowpass', f: 320, p: .5, an: .03 }); } },
    schwarm: { n: 3, s: .7, laut: .1, abstand: .25, max: 2, rang: 0, hall: .06, bau(W) { for (let i = 0; i < 6; i++) { const f = W.um(165, 245); W.ton(W.um(0, .1), W.um(.4, .6), { f, f2: f * W.um(.82, 1.2), art: 'sawtooth', tief: 1500, p: .2, an: .12 }); } W.koerner(0, .6, 26, { f: 1500, f2: 3200, p: .22, lang: .02 }); } },
    getrippel: { n: 2, s: .6, laut: .09, abstand: .25, max: 1, rang: 0, hall: .08, bau(W) { W.koerner(0, .55, 24, { f: 700, f2: 2600, q: 3, p: .7, lang: .012 }); W.rausch(0, .5, { f: 1700, q: 2, p: .12, an: .1 }); } },
    lockruf: { n: 3, s: 1, laut: .1, abstand: .5, max: 1, rang: 0, hall: .5, bau(W, v) { const f = [294, 262, 349][v]; for (const [k, p] of [[1, 1.4], [2, .5], [3, .18]]) W.rausch(0, .9, { f: f * k, f2: f * k * .94, q: 26, p: p * 3, an: .12, halt: .2 }); W.ton(0, .9, { f, f2: f * .94, art: 'triangle', p: .16, an: .14, halt: .2 }); W.rausch(0, .5, { f: 2100, q: 1, p: .1, an: .1 }); } },
    licht: { n: 3, s: 1, laut: .1, abstand: .35, max: 1, rang: 0, hall: .5, bau(W) { W.chor(0, .95, [146.8, 220], .3, .22); W.rausch(0, .8, { f: 1900, fm: 4200, f2: 2300, q: 1.4, p: .3, an: .25 }); W.schlag(0, 120, 60, .12, .3); } },
    falle: { n: 3, s: .5, laut: .24, abstand: .12, max: 2, rang: 1, hall: .15, bau(W) { W.metall(0, .3, W.um(420, 560), .9); W.metall(.028, .2, W.um(700, 900), .6); W.schlag(0, 160, 58, .13, 1); W.koerner(.05, .3, 9, { f: 2200, f2: 4800, q: 7, p: .35, lang: .025 }); } },
    graben: { n: 3, s: .4, laut: .12, abstand: .15, max: 2, rang: 0, hall: .06, bau(W) { W.rausch(0, .16, { f: 1100, f2: 420, q: .9, p: .9, an: .02 }); W.schlag(.02, 120, 60, .1, .6); W.koerner(.1, .25, 14, { f: 400, f2: 1500, p: .5, lang: .02 }); } },
    dong: { n: 2, s: 2.2, laut: .17, abstand: .5, max: 1, rang: 1, hall: .3, bau(W, v) { W.glocke(0, 2.1, v ? 174 : 185, .8); } },
    burg: { n: 3, s: 1.5, laut: .36, abstand: .18, max: 2, rang: 2, hall: .3, weit: 1, bau(W) { W.schlag(0, 88, 28, .75, 1.4); W.rausch(0, .35, { art: 'lowpass', f: 2200, f2: 380, p: 1.8 }); W.koerner(.01, .1, 7, { f: 500, f2: 1300, q: 3, p: 1.1, lang: .05 }); W.koerner(.12, 1.2, 26, { f: 230, f2: 1900, p: .65, lang: .045 }); W.metall(.01, .5, 170, .35, 6); } },
    // Oberfläche und Signale
    gold: { n: 4, s: .45, laut: .13, abstand: .09, max: 2, rang: 2, hall: .06, bau(W) { let t = 0; W.rausch(0, .06, { art: 'lowpass', f: 600, p: .7 }); for (let i = 0; i < 6; i++) { W.metall(t, W.um(.05, .13), W.um(1500, 2500), .38 / (1 + i * .15), 6); t += W.um(.022, .062); } } },
    wuerfel: { n: 3, s: .5, laut: .15, abstand: .1, max: 1, rang: 2, hall: .06, bau(W) { let t = 0; for (let i = 0; i < 7; i++) { const p = 1 - i * .11; W.rausch(t, .03, { f: W.um(650, 1300), q: 3.5, p: p * 1.4 }); W.ton(t, .035, { f: W.um(190, 260), f2: 130, p: p * .5 }); t += W.um(.03, .07) * (1 + i * .12); } } },
    setzen: { n: 3, s: .4, laut: .14, abstand: .08, max: 2, rang: 2, hall: .08, bau(W) { W.schlag(0, 130, 60, .12, .8); W.rausch(0, .09, { art: 'lowpass', f: 1500, p: 1.1 }); for (let i = 0; i < 4; i++) W.metall(W.um(.01, .16), .07, W.um(800, 1700), .16, 5); } },
    aufstieg: { n: 1, s: 1.5, laut: .24, abstand: .2, max: 1, rang: 3, hall: .35, weit: 1, bau(W) { W.schlag(0, 98, 38, .5, 1.2); W.schlag(.17, 110, 42, .5, 1.2); W.metall(.17, .8, 390, .5); W.blech(.17, 1.2, 146.8, .3, { von: 110 }); W.blech(.17, 1.2, 220, .22, { von: 165 }); } },
    verschmelzen: { n: 1, s: 2.4, laut: .29, abstand: .3, max: 1, rang: 3, hall: .4, weit: 1, bau(W) { W.rausch(0, .6, { f: 200, f2: 1700, q: .9, p: .9, an: .5 }); for (const [t, f] of [[.5, 330], [.78, 345]]) { W.metall(t, .9, f, .85, 10); W.schlag(t, 98, 34, .5, 1.4); W.koerner(t, .4, 14, { f: 2200, f2: 5200, p: .35, lang: .012 }); } W.rausch(.5, 1.5, { f: 420, f2: 170, q: .8, p: .6 }); W.chor(.5, 1.9, [73.4, 110, 146.8, 174.6], .34, .35); } },
    segen: { n: 1, s: 2.6, laut: .17, abstand: .5, max: 1, rang: 3, hall: .6, weit: 1, bau(W) { W.chor(0, 2.5, [110, 146.8, 220, 261.6], .5, .9); W.rausch(0, 2.2, { f: 700, fm: 2400, f2: 600, q: 1.5, p: .3, an: .9 }); W.glocke(.05, 2.2, 147, .3); W.ton(0, 2.3, { f: 73.4, p: .35, an: .6 }); } },
    schwur: { n: 1, s: 3, laut: .26, abstand: .5, max: 1, rang: 3, hall: .5, weit: 1, bau(W) { W.schlag(0, 80, 30, .9, 1.5); W.schlag(.55, 80, 30, .9, 1.5); W.glocke(.55, 2.4, 110, .6); W.chor(.4, 2.5, [73.4, 87.3, 110], .55, .6); } },
    horn: { n: 1, s: 3.1, laut: .27, abstand: 1, max: 1, rang: 3, hall: .5, weit: 1, bau(W) { W.blech(0, 1.1, 110, .5, { von: 98, hell: 7 }); W.blech(0, 1.1, 73.4, .35, { von: 65, hell: 7 }); W.blech(.95, 2.1, 146.8, .55, { von: 110, hell: 7, an: .16 }); W.blech(.95, 2.1, 73.4, .4, { hell: 8 }); for (const t of [0, .95, 1.5, 1.78]) W.schlag(t, 85, 34, .6, 1.1); } },
    abzug: { n: 1, s: 2, laut: .2, abstand: 1, max: 1, rang: 3, hall: .5, weit: 1, bau(W) { W.schlag(0, 82, 32, .8, 1.2); W.blech(.05, 1.8, 146.8, .35, { von: 130, hell: 4.5, an: .2 }); W.blech(.05, 1.8, 110, .3, { hell: 4.5, an: .2 }); } },
    boss: { n: 1, s: 4, laut: .38, abstand: 2, max: 1, rang: 3, hall: .5, weit: 1, bau(W) { W.schlag(0, 70, 22, 1.6, 1.8); W.rausch(0, 1.2, { art: 'lowpass', f: 1400, f2: 70, p: 1.1 }); for (const [f, q, p] of [[330, 3, 1.4], [760, 4, .9], [1500, 4, .4]]) W.rausch(.5, 2.2, { f: f * .7, fm: f * 1.25, f2: f * .45, q, p, an: .3, halt: .4 }); W.ton(.5, 2.3, { f: 58, f2: 34, in: 2, art: 'sawtooth', tief: 520, p: 1, an: .25, halt: .5 }); W.ton(.5, 2.3, { f: 61.5, f2: 35, in: 2, art: 'sawtooth', tief: 420, p: .8, an: .25, halt: .5 }); for (const f of [55, 77.8, 82.4]) W.blech(.4, 3.3, f, .28, { hell: 6, an: .5 }); W.schlag(1.9, 66, 22, 1.7, 1.6); } },
    sieg: { n: 1, s: 5, laut: .28, abstand: 2, max: 1, rang: 3, hall: .5, weit: 1, bau(W) { for (const [t, d, l] of [[0, 1.2, [73.4, 146.8, 174.6]], [1, 1.2, [58.3, 116.5, 233.1]], [2, 2.9, [73.4, 146.8, 185, 220]]]) { for (const f of l) W.blech(t, d, f, .27, { hell: 6.5, an: .07 }); W.schlag(t, 90, 34, .8, 1.3); } for (const t of [1.5, 1.67, 1.83]) W.schlag(t, 100, 42, .3, .8); W.glocke(2, 2.8, 146.8, .5); W.chor(2, 2.9, [146.8, 220, 293.7], .4, .5); } },
    niederlage: { n: 1, s: 5.4, laut: .28, abstand: 2, max: 1, rang: 3, hall: .6, weit: 1, bau(W) { W.schlag(0, 70, 22, 1.6, 1.7); W.koerner(0, 1.6, 34, { f: 200, f2: 1500, p: .6, lang: .05 }); for (const [t, d, l] of [[.2, 1.6, [73.4, 110, 174.6]], [1.6, 1.6, [69.3, 103.8, 164.8]], [3, 2.3, [58.3, 87.3, 138.6]]]) for (const f of l) W.blech(t, d, f, .22, { hell: 3.6, an: .3 }); for (const t of [1.6, 3]) W.glocke(t, 2.3, 98, .6); W.chor(2.6, 2.7, [58.3, 87.3, 92.5], .5, .9); W.rausch(.5, 4.6, { f: 380, fm: 700, f2: 240, q: 1.6, p: .35, an: 1.4 }); } },
  };
  const NAMEN = Object.keys(KLAENGE), NR = Object.create(null); NAMEN.forEach((k, i) => { NR[k] = i; });

  // ---------- Ereignis in S.fx -> Klang (Name, oder Funktion, die einen Namen oder nichts liefert) ----------
  const RING = { [0xe2642a]: 'feuer', [0x9fd8ff]: 'frost', [0x9fc4e0]: 'frost', [0x8a7a5a]: 'beben', [0xc9b48a]: 'beben', [0xd9c98a]: 'dong', [0x7f9a5a]: 'todgross', [0x7f9a3a]: 'schwarm', [0x9fe0cf]: 'schatten', [0xc9d6e8]: 'schatten', [0xa07ac0]: 'wurf' };
  const PFEILE = new Set([0xd9cfae, 0x8a5a4a, 0xd9c98a, 0xe0b040]);
  const RUFE = { 'Pariert': 'wucht', 'Letztes Gefecht': 'wucht', 'Noch nicht!': 'segen', 'Das Tor hält!': 'burg', 'Wacht weiter': 'schatten', '+1 Gold': 'gold' };
  const TABELLE = Object.assign(Object.create(null), {
    slash: f => f.foe ? 'feindhieb' : 'hieb', thrust: 'stoss', dash: 'huschen', bite: 'feindhieb', crit: 'wucht',
    shot: f => PFEILE.has(f.color) ? 'pfeil' : 'wurf', bolt: 'bolzen', row: 'bolzen',
    death: f => f.scale > 1.8 ? 'todgross' : 'tod', puff: f => f.color === 0x2a2433 ? 'schatten' : 'graben',
    blast: f => f.dirt ? 'beben' : 'explosion', firework: 'explosion', star: 'huschen', smoke: 'feuer',
    ring: f => (f.color === 0x9fe0cf && f.r === 1.4) || f.r === .9 ? undefined : RING[f.color], // Verschmelzen meldet ui.js selbst, .9 sind die Ringe beim Ziehen
    zap: 'blitz', spike: f => f.glow ? undefined : 'beben', castle: 'burg', midnight: 'dong', soul: 'schatten', hands: 'schatten', strings: 'schatten', dance: 'schatten',
    swarm: 'schwarm', rats: 'getrippel', notes: 'lockruf', shine: 'licht', beam: 'licht', flash: 'licht', ward: 'licht', cage: 'falle', snap: 'falle', snare: 'falle', dig: 'graben',
    proc: f => f.text && f.text.charCodeAt(0) === 43 ? 'gold' : RUFE[f.text],
  });
  const DANACH = { pfeil: 'einschlag' }; // Schüsse mit Flugzeit (f.dur) klingen am Ziel noch einmal

  // ---------- Vorab rechnen und auspegeln ----------
  async function rechne(kanaele, sek, rate, seed, hall, druck, bau) { const oc = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(kanaele, Math.ceil(sek * rate), rate); bau(werkbank(oc, wuerfel(seed), hall, druck)); return oc.startRendering(); }
  function miss(b) { // Spitze, lautestes 50-ms-Fenster, Ende des Hörbaren
    let spitze = 0, rms = 0, ende = 0, krank = 0; const n = Math.round(b.sampleRate * .05);
    for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); let e = 0; for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (!(a < 1e6)) { krank++; continue; } if (a > spitze) spitze = a; e += a * a; if (i % n === n - 1) { if (e > rms) rms = e; e = 0; } } }
    for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); let i = d.length - 1; while (i > ende && !(Math.abs(d[i]) > spitze * .002)) i--; ende = Math.max(ende, i); }
    return { spitze, rms: Math.sqrt(rms / n), ende, krank };
  }
  const puffer = (k, n, r) => new AudioBuffer({ numberOfChannels: k, length: n, sampleRate: r });
  function richte(b, laut) { // auf Zielpegel bringen, Stille abschneiden, Ende glätten
    const m = miss(b); if (m.krank || m.spitze < 1e-4) return null; const g = Math.min(laut / m.rms, .92 / m.spitze), n = Math.min(b.length, m.ende + 1), aus = Math.min(n, Math.round(b.sampleRate * .02)), r = puffer(b.numberOfChannels, n, b.sampleRate);
    for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c), z = r.getChannelData(c); for (let i = 0; i < n; i++) z[i] = d[i] * g * Math.min(1, (n - 1 - i) / aus); } return r;
  }
  const klang = async (name, v) => { const k = KLAENGE[name]; return richte(await rechne(k.weit ? 2 : 1, k.s + (k.hall > .15 ? 1.5 * Math.min(1, k.hall * 2.2) : .3), RATE, NR[name] * 97 + v * 13 + 5, k.hall, k.druck, W => k.bau(W, v)), k.laut); };

  // Kampfmusik: acht Takte in d-phrygisch, zwei Schichten, die genau übereinander laufen. Der Ausklang wird auf den Anfang gelegt, damit die Schleife nahtlos ist
  const TAKT = 60 / 74 * 4, LANG = TAKT * 8, REST = 3;
  const pauke = (W, t, p) => { W.ton(t, .75, { f: 98, f2: 41, in: .16, p: p * 1.1 }); W.rausch(t, .1, { art: 'lowpass', f: 700, p: p * .55 }); W.rausch(t, .3, { f: 190, q: 1.5, p: p * .4 }); };
  const fell = (W, t, p) => { W.ton(t, .24, { f: W.um(165, 180), f2: 92, in: .07, p: p * .7 }); W.rausch(t, .07, { f: 1100, q: .8, p: p * .4 }); };
  const SCHICHTEN = {
    grund(W) {
      const liege = (t, d, f, p, tief) => { for (const s of [-7, 6]) W.ton(t, d, { f, art: 'sawtooth', stimm: s, tief, p, an: REST, halt: Math.max(0, d - REST * 2) }); };
      liege(0, LANG + REST, 73.4, .2, 260); liege(0, LANG + REST, 110, .11, 320); W.ton(0, LANG + REST, { f: 36.7, p: .22, an: REST, halt: LANG - REST });
      liege(TAKT * 3.6, TAKT * 2.8, 77.8, .13, 300); W.chor(TAKT * 3.7, TAKT * 2.6, [155.6, 233.1], .13); W.chor(TAKT * 6, TAKT * 2.2, [146.8, 220], .12);
      W.rausch(0, LANG + REST, { f: 300, fm: 520, f2: 300, q: 1.4, p: .12, an: REST, halt: LANG - REST });
      for (let b = 0; b < 8; b++) { for (const [a, p] of [[0, 1], [3, .5], [4, .8], [b % 2 ? 6 : 7, .45]]) pauke(W, b * TAKT + a * TAKT / 8 + W.um(0, .008), p); if (b % 4 === 3) for (let i = 0; i < 6; i++) fell(W, b * TAKT + (10 + i) * TAKT / 16, .3 + i * .1); }
    },
    dicht(W) {
      for (let b = 0; b < 8; b++) {
        for (let i = 0; i < 16; i++) { const p = [.9, .2, .35, .6, .2, .35, .75, .2, .8, .2, .55, .25, .7, .3, .5, .45][i]; if (p > .25 || b % 2) fell(W, b * TAKT + i * TAKT / 16 + W.um(0, .009), p * W.um(.8, 1)); }
        pauke(W, b * TAKT, .9); pauke(W, b * TAKT + TAKT * .375, .7); W.metall(b * TAKT + TAKT * .5, .7, 240, .38, 9);
        const f = [73.4, 73.4, 77.8, 73.4, 87.3, 77.8, 69.3, 73.4][b]; W.blech(b * TAKT, TAKT * .5, f, .3, { hell: 6, an: .05 }); W.blech(b * TAKT, TAKT * .5, f * 1.5, .16, { hell: 5, an: .05 }); W.blech(b * TAKT + TAKT * .625, TAKT * .3, f, .24, { hell: 6, an: .04 });
      }
      W.chor(TAKT * 3.8, TAKT * 3.8, [110, 116.5, 155.6], .16);
    },
  };
  async function schicht(name) {
    const b = await rechne(2, LANG + REST, KRIEG_RATE, 4711, .22, 1, SCHICHTEN[name]), n = Math.round(LANG * KRIEG_RATE), r = puffer(2, n, KRIEG_RATE);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c), z = r.getChannelData(c); for (let i = 0; i < n; i++) z[i] = d[i] + (i + n < d.length ? d[i + n] : 0); }
    const m = miss(r); if (m.krank || m.spitze < 1e-4) return null; const g = Math.min(.26 / m.rms, .8 / m.spitze); for (let c = 0; c < 2; c++) { const z = r.getChannelData(c); for (let i = 0; i < n; i++) z[i] *= g; } return r;
  }

  // ---------- Ausgang: Kompressor, danach eine weiche Grenze, die nie über 1 geht ----------
  function ausgang(ac) {
    const an = f => { const g = ac.createGain(); g.gain.value = f; return g; }, a = { kampf: an(1), eigen: an(1), laut: an(0), krieg: an(0), dicht: an(0), kriegLaut: an(0) };
    const k = ac.createDynamicsCompressor(); k.threshold.value = -20; k.ratio.value = 6; k.knee.value = 10; k.attack.value = .003; k.release.value = .16;
    const nach = an(.62), halb = an(.5), grenze = ac.createWaveShaper(), c = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 2, b = Math.abs(x); c[i] = Math.sign(x) * (b < .7 ? b : .7 + .27 * Math.tanh((b - .7) / .27)); } grenze.curve = c;
    a.kampf.connect(k); a.eigen.connect(k); k.connect(nach); nach.connect(a.laut); a.laut.connect(halb); a.dicht.connect(a.krieg); a.krieg.connect(a.kriegLaut); a.kriegLaut.connect(halb); halb.connect(grenze); grenze.connect(ac.destination); return a;
  }
  // Feste Zahl von Stimmen; ist keine frei, weicht die unwichtigste oder der neue Klang entfällt
  function stimmen(ac, n, ziel) { return Array.from({ length: n }, () => { const g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : null; g.gain.value = 0; if (p) { g.connect(p); p.connect(ziel); } else g.connect(ziel); return { g: g.gain, ein: g, p: p && p.pan, q: null, nr: -1, rang: 0, ende: 0 }; }); }
  function spiele(ac, chor, nr, b, laut, seite, wann, kurz) {
    const k = KLAENGE[NAMEN[nr]], t = ac.currentTime; let frei = null, gleich = 0, schwach = null;
    for (let i = 0; i < chor.length; i++) { const s = chor[i]; if (s.ende <= t) { if (!frei) frei = s; continue; } if (s.nr === nr) gleich++; if (!schwach || s.rang < schwach.rang || (s.rang === schwach.rang && s.ende < schwach.ende)) schwach = s; }
    if (gleich >= k.max) return false; let ab = Math.max(t, wann);
    if (!frei) { if (!schwach || schwach.rang >= k.rang) return false; frei = schwach; frei.g.cancelScheduledValues(t); frei.g.setTargetAtTime(0, t, .004); try { frei.q.stop(t + .02); } catch { /* schon zu Ende */ } ab = Math.max(ab, t + .022); }
    const q = ac.createBufferSource(), rate = k.rang > 2 ? 1 : .93 + Math.random() * .14, d = b.duration / rate, ende = kurz && k.rang < 2 ? Math.min(d, .12 + d * .5) : d; q.buffer = b; q.playbackRate.value = rate; q.connect(frei.ein);
    if (ab <= t) frei.g.cancelScheduledValues(t); frei.g.setValueAtTime(laut, ab); if (ende < d) { frei.g.setTargetAtTime(0, ab + ende * .55, ende * .12); } if (frei.p) frei.p.setValueAtTime(seite, ab);
    q.start(ab); q.stop(ab + ende + .01); frei.q = q; frei.nr = nr; frei.rang = k.rang; frei.ende = ab + ende + .012; return true;
  }

  // ---------- Betrieb ----------
  const fertig = NAMEN.map(() => []), schichten = {}; // gerechnete Puffer
  let ac = null, aus = null, chorK = null, chorE = null, gerechnet = false, laeuft = false;
  const messung = { gespielt: 0, verworfen: 0, meiste: 0, je: Object.create(null) };
  async function rechneAlles() {
    if (gerechnet) return; gerechnet = true; const reihe = [...NAMEN].sort((a, b) => (KLAENGE[b].rang === 2) - (KLAENGE[a].rang === 2));
    try {
      const plan = []; for (let v = 0; v < 5; v++) for (const k of reihe) if (v < KLAENGE[k].n) plan.push([k, v]);
      for (let i = 0; i < plan.length; i += 8) await Promise.all(plan.slice(i, i + 8).map(async ([k, v]) => { const b = await klang(k, v); if (b) fertig[NR[k]].push(b); else console.warn('Klang misslungen:', k); })); // in Bündeln: Auf langsamen Rechnern kostet jede Rückkehr ein ganzes Bild
      await Promise.all(Object.keys(SCHICHTEN).map(async k => { schichten[k] = await schicht(k); }));
    } catch (e) { console.warn('Klänge fehlen', e); }
  }
  function wecke() {
    if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A || !window.OfflineAudioContext) return; try { ac = new A({ latencyHint: 'interactive' }); } catch { return; } aus = ausgang(ac); chorK = stimmen(ac, STIMMEN, aus.kampf); chorE = stimmen(ac, EIGENE, aus.eigen); laeuft = true; rechneAlles(); }
    lauf(true);
  }
  function lauf(neu) { // verdeckter Tab oder alles ausgeschaltet: der ganze Ton steht
    if (!ac) return; const soll = !document.hidden && (w.an || !!(G.MUSIK && G.MUSIK.an)); if (soll === laeuft && !(neu && soll && ac.state !== 'running')) return; laeuft = soll; const p = soll ? ac.resume() : ac.suspend(); if (p) p.catch(() => {});
  }
  addEventListener('pointerup', wecke, true); addEventListener('keydown', wecke, true); document.addEventListener('visibilitychange', () => lauf());

  const nieder = new Float64Array(NAMEN.length), zahl = new Int32Array(NAMEN.length), sx = new Float64Array(NAMEN.length), sz = new Float64Array(NAMEN.length), staerke = new Float32Array(NAMEN.length), spaeter = new Float32Array(NAMEN.length);
  let guthaben = PRO_SEKUNDE / 3, zuletzt = 0;
  function melde(name, f, x, z, dann) { const i = NR[name]; if (i === undefined) return; zahl[i]++; sx[i] += x; sz[i] += z; const l = f.r ? Math.min(1.15, .7 + f.r * .14) : 1; if (l > staerke[i]) staerke[i] = l; spaeter[i] = dann; }
  function sammle(liste, tempo) {
    for (let i = 0; i < liste.length; i++) {
      const f = liste[i], e = TABELLE[f.t]; if (!e) continue; const name = typeof e === 'function' ? e(f) : e; if (!name) continue;
      const x = f.x === undefined ? (G.GATE ? G.GATE.x : 12) : f.x, z = f.z === undefined ? 6 : f.z; melde(name, f, x, z, 0);
      if (f.dur && DANACH[name]) melde(DANACH[name], f, f.x2, f.z2, f.dur / tempo);
    }
  }
  function lasse(project, breite, tempo) { // gleiche Klänge eines Bildes werden einer: etwas lauter, in der Mitte ihrer Orte
    const t = ac.currentTime; guthaben = Math.min(PRO_SEKUNDE / 3, guthaben + (t - zuletzt) * PRO_SEKUNDE * (tempo > 1.5 ? .7 : 1)); zuletzt = t;
    for (let i = 0; i < zahl.length; i++) {
      const n = zahl[i]; if (!n) continue; const x = sx[i] / n, z = sz[i] / n, l = staerke[i], b = fertig[i], k = KLAENGE[NAMEN[i]]; zahl[i] = 0; sx[i] = sz[i] = staerke[i] = 0;
      if (!b.length || t < nieder[i] || (k.rang === 0 && guthaben < 1)) { messung.verworfen++; continue; }
      const p = project(x, G.height ? G.height(x, z) : 0, z), seite = Math.max(-.8, Math.min(.8, (p.x / breite * 2 - 1) * .8)) || 0, fern = p.visible ? 1 : .55;
      if (spiele(ac, chorK, i, b[Math.random() * b.length | 0], l * fern * (.85 + Math.random() * .2) * Math.min(1.5, 1 + Math.log2(n) * .14), seite, spaeter[i] ? t + spaeter[i] : 0, tempo > 1.5)) { nieder[i] = t + k.abstand * (.85 + Math.random() * .3) * (tempo > 1.5 ? 1.6 : 1); if (k.rang === 0) guthaben--; messung.gespielt++; messung.je[NAMEN[i]] = (messung.je[NAMEN[i]] || 0) + 1; } else messung.verworfen++;
    }
    let a = 0; for (const s of chorK) if (s.ende > t) a++; if (a > messung.meiste) messung.meiste = a;
  }
  function signal(name) { // Oberfläche und große Momente, mittig, eigene Stimmen
    const i = NR[name]; if (i === undefined || !ac || !w.an || ac.state !== 'running' || !fertig[i].length || ac.currentTime < nieder[i]) return; const b = fertig[i];
    if (spiele(ac, chorE, i, b[Math.random() * b.length | 0], .95, 0, 0, false)) { nieder[i] = ac.currentTime + KLAENGE[name].abstand; messung.je[name] = (messung.je[name] || 0) + 1; }
  }

  let spiel = null, phase = '', zeit = 0, stand = 0, bild0 = 0, tempo = 1, bilder = 0, boss = false, feinde = 0, pegel = 1, stille = 0;
  const ist = { kampf: 1, laut: -1, krieg: 0, dicht: 0, kriegLaut: -1 }; let quellen = null, schluss = 0;
  const regle = (k, v, dauer) => { if (Math.abs(ist[k] - v) < .004) return; ist[k] = v; aus[k].gain.cancelScheduledValues(ac.currentTime); aus[k].gain.setTargetAtTime(v, ac.currentTime, dauer); };
  function bild(S, project, breite) {
    const jetzt = performance.now(), dt = Math.min(.25, (jetzt - bild0) / 1000); bild0 = jetzt;
    const neu = S !== spiel; if (neu) { spiel = S; phase = S.phase; boss = false; feinde = 0; bilder = 0; zeit = S.time; stand = jetzt; }
    else if (S.phase !== phase) { const alt = phase; phase = S.phase; stand = jetzt; boss = false;
      if (phase === 'fight') signal('horn'); else if (phase === 'won') { signal('sieg'); stille = jetzt + 5000; } else if (phase === 'lost') { signal('niederlage'); stille = jetzt + 6000; } else if (alt === 'fight') signal('abzug'); else if (alt === 'bless') signal('segen'); }
    const kampf = phase === 'fight'; if (S.time !== zeit) { const d = S.time - zeit; if (dt > 0 && d > 0) tempo += (Math.min(5, d / dt) - tempo) * .1; zeit = S.time; stand = jetzt; } const steht = kampf && jetzt - stand > 300; // Pause, Menü oder Verbindung weg
    if (kampf && bilder++ % 8 === 0) { let da = false, n = 0; for (const e of S.enemies) if (e.alive) { n++; if (e.boss) da = true; } feinde = n; if (da && !boss) signal('boss'); boss = da; }
    if (!ac) return; lauf(); const hoerbar = ac.state === 'running', M = G.MUSIK, t = ac.currentTime;
    // Kampfmusik und Tavernenmusik lösen sich ab
    const kriegDa = hoerbar && M && M.an && schichten.grund, soll = kampf && kriegDa ? 1 : 0;
    if (soll && !steht && !quellen) { quellen = [['grund', aus.krieg], ['dicht', aus.dicht]].filter(([k]) => schichten[k]).map(([k, z]) => { const q = ac.createBufferSource(); q.buffer = schichten[k]; q.loop = true; q.connect(z); q.start(t + .05); return q; }); }
    regle('krieg', soll && !steht ? 1 : 0, steht ? .12 : soll ? .9 : .7); regle('dicht', boss ? 1 : Math.min(.5, Math.round(feinde / 8) * .08), 1.2);
    if (soll) schluss = t + 5; else if (quellen && t > schluss) { quellen.forEach(q => { q.stop(); q.disconnect(); }); quellen = null; }
    if (M) { const ziel = steht || soll || jetzt < stille ? 0 : 1; if (pegel !== ziel) { pegel += Math.max(-dt / 1.5, Math.min(dt / 2.5, ziel - pegel)); M.pegel(pegel); } regle('kriegLaut', M.an ? M.laut * M.laut * 2.2 : 0, .05); }
    regle('laut', w.an ? w.laut * w.laut * 1.7 : 0, .03); regle('kampf', steht ? 0 : 1, steht ? .05 : .02);
    if (!hoerbar || !w.an || steht || !S.fx.length) return;
    sammle(S.fx, Math.max(.5, tempo)); lasse(project, breite, tempo);
  }
  const TATEN = { buy: 'gold', sell: 'gold', reroll: 'wuerfel', move: 'setzen', combine: 'verschmelzen', schwur: 'schwur' };
  function tat(name, args, r) { if (!r || r.err) return; const q = r.res; signal(q ? q.type === 'fuse' ? 'verschmelzen' : 'aufstieg' : TATEN[name]); }

  let probe = 0;
  G.KLANG = {
    get an() { return w.an; }, get laut() { return w.laut; },
    stelle(x) { Object.assign(w, x); try { localStorage.setItem(KEY, JSON.stringify(w)); } catch { /* gesperrt */ } if (!ac) return; lauf(); regle('laut', w.an ? w.laut * w.laut * 1.7 : 0, .03); if (w.an) { clearTimeout(probe); probe = setTimeout(signal, 160, 'wucht'); } }, // Hörprobe
    bild, tat, signal, TABELLE, KLAENGE,
    pruefe: { klang, schicht, miss, ausgang, stimmen, spiele, NR, NAMEN, SCHICHTEN, messung, ist, get ac() { return ac; }, get fertig() { return fertig; }, get schichten() { return schichten; }, get quellen() { return quellen; }, get pegel() { return pegel; }, aktiv: () => ac ? chorK.concat(chorE).filter(s => s.ende > ac.currentTime).length : 0 }, // nur zum Prüfen
  };
})();
