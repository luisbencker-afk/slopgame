// Oberfläche ohne 3D fotografieren: node werkzeug/ui/schau.js <zielordner> <szene,szene…|alle> [breite x höhe,…] [css-Auswahl zum Schweben]
// Statt der 3D-Ansicht liegt ein Standbild (feld.jpg) hinter der Oberfläche; ein Lauf dauert Sekunden. Meldet Fehler der Seite, seitliches Überlaufen und Knöpfe außerhalb des Bilds.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../../prototyp/'), [ziel, was, groessen = '1366x768,390x844', schweb] = process.argv.slice(2), T = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2' };
const DREID = /js\/(kit|surfaces|orte-bild|figures[a-z-]*|geraet|world-[a-z]+|wegrand|models-world|life|life-koop|magic|effects[a-z-]*|heere-bild|namenlos-bild|elemente-bild|el-[a-z]+|aura|crowd|wege|view|musik|klang)\.js/;
const VIEW = `window.LOADVIEW=null;G.SURF={ready:Promise.resolve(),progress:1};G.createView=()=>{const o={side:0,ready:true,progress:1,density:'voll',stats:{px:[1,1]},pickCell:()=>null,ort:(x,z)=>({x:260+x*20,y:120+z*13,visible:true}),pickUnit:()=>null,portraitLater:(k,p,f)=>f(''),setSide(i){o.side=i},frame(){const S=G.ui&&G.ui.S;if(S&&S.fx)S.fx.length=0}};return new Proxy(o,{get:(t,k)=>k in t?t[k]:k==='then'?undefined:()=>undefined,set:(t,k,v)=>(t[k]=v,true)})};document.querySelector('#load')?.remove();document.querySelector('#field').style.cssText='background:url(/__feld) 78% 0/auto 112% #0a0706';`;
// Szenen: [Suchteil der Adresse, Vorbereitung im Spiel (g = Spielstand, G), danach in der Oberfläche]
const reise = `const g=G.createGame({seed:SEED,heer:'wolf',reise:true});g.baum([],G.CLASS_KEYS,2);g.swear('ohne');g.gold=57;`;
const heer = `const fr=[];for(let c=G.CFG.BUILD_MIN;c<=G.CFG.BUILD_MAX;c++)for(let r=0;r<G.CFG.H;r++)if(G.canPlace(c,r)&&!fr.some(q=>Math.abs(q[0]-c)<2&&Math.abs(q[1]-r)<2))fr.push([c,r]);['wache','speer','wache','bogen','alch'].forEach((t,i)=>g.place(t,i?2:3,...fr[i*3+2]));g.reise.akte.forEach(a=>{a.karte=0});`;
const zu = art => `const {liste,kant}=G.reiseKarte(g.trail),k=Object.values(liste).find(k=>k.art==='${art}'&&k.z>2)||Object.values(liste).find(k=>k.art==='${art}'&&k.z>0),v=kant.find(e=>e[1]===k.id)[0];g.reise.pos=v;g.reise.weg=[v];g.wave=k.z+1;g.phase='bless';g.offerKind='karte';g.offers=[k.id];`;
const hin = `g.chooseBlessing(k.id);`, wahl = art => `g.phase='bless';g.offerKind='${art}';`;
const klick = (sel, re = '.') => p => p.evaluate(([sel, re]) => { const b = [...document.querySelectorAll(sel)].find(b => new RegExp(re).test(b.getAttribute('aria-label') + ' ' + b.textContent)); if (!b) throw Error('fehlt: ' + sel + ' ' + re); b.click(); }, [sel, re]);
const truppauf = p => p.evaluate(() => { const S = G.ui.S; S.units[1].ding = 'a_speer~2'; });
const ende = phase => async p => { await klick('.btn.go')(p); await p.evaluate(ph => { const S = G.ui.S; for (let i = 0; i < 700 && S.phase === 'fight'; i++) S.step(1 / 60); S.units.forEach((u, i) => { u.total = 5200 / (i + 1); }); S.kills = 318; S.castle = ph === 'won' ? 64 : 0; S.phase = ph; }, phase); await p.waitForTimeout(phase === 'lost' ? 4200 : 2200); };
// Belagerung: n Runden vorspielen lassen, dann steht die Vorbereitung der nächsten Runde oder (los) ihr Kampf nach 8 Sekunden
const duell = (n, los) => p => p.evaluate(async ([n, los]) => { const D = G.ui.DU, ruh = ms => new Promise(r => setTimeout(r, ms)), klick = re => { const b = [...document.querySelectorAll('button')].find(b => new RegExp(re).test(b.textContent)); if (!b) throw Error('fehlt: ' + re); b.click(); };
  for (let i = 0; i <= n; i++) { const k = G.PARTIE_KI(D.M, 0, 1, 5 + i); k.aufbau(); if (D.greiftAn) k.aufbruch(); G.ui.render(); if (i === n && !los) return; D.bereit(); if (i === n) { for (let j = 0; j < 240 && D.F.phase === 'fight'; j++) D.F.step(1 / 30); return ruh(400); } while (D.F.phase === 'fight') D.F.step(1 / 30); D.F.bel.fertig.tore = D.F.bel.fertig.tore.map(t => Math.max(4, t)); D.F.bel.fertig.wie = 'zeit'; for (let j = 0; j < 80 && !document.querySelector('#dEnd'); j++) await ruh(100); klick('^Runde ' + (i + 2)); await ruh(200); } }, [n, los]);
const SZ = {
  titel: ['?karte=alt', null, null],
  vor: ['?karte=alt', reise + heer + zu('kampf') + hin + `g.bench[0]=null;['assa','speer'].forEach((k,i)=>{g.shop[i]=k});for(const i of [0,1])g.buy(i);g.gold=57;`, null],
  trupp: ['?karte=alt', reise + heer + zu('kampf') + hin + `['speer','toten'].forEach((k,i)=>{g.shop[i]=k});g.buy(0);g.buy(1);g.bench.filter(Boolean)[0].ding='a_speer~2';g.dinge.gib(0,'a_zahn~2');`, klick('.slot.full')],
  elite: ['?karte=alt', reise + heer + zu('elite') + hin, null],
  kampf: ['?karte=alt', reise + heer + zu('kampf') + hin, async p => { await klick('.btn.go')(p); await p.waitForTimeout(6000); }],
  boss: ['?karte=alt', reise + heer + zu('elite') + hin, async p => { await klick('.btn.go')(p); await p.evaluate(() => { const S = G.ui.S; for (let i = 0; i < 900 && !S.enemies.some(e => e.boss || e.chef); i++) S.step(1 / 60); for (let i = 0; i < 60; i++) S.step(1 / 60); }); await p.waitForTimeout(1500); }],
  bericht: ['?karte=alt', reise + heer + zu('kampf') + hin, async p => { await klick('.btn.go')(p); await p.evaluate(() => { const S = G.ui.S; S.units.forEach(u => { u.dmg *= 40; }); for (let i = 0; i < 12000 && S.phase === 'fight'; i++) S.step(1 / 60); }); await p.waitForTimeout(2500); }],
  viele: ['?karte=alt', reise + heer.replace("'alch']", "'alch','toten','wache','speer','bogen','alch']").replace('i*3+2', 'i*2+2') + zu('kampf') + hin, async p => { await klick('.btn.go')(p); await p.evaluate(() => { const S = G.ui.S; for (let i = 0; i < 300; i++) S.step(1 / 60); S.units.forEach((u, i) => { u.hp = u.maxHp * (1 - i * .09); }); const q = S.units[4]; q.hp = 0; q.alive = false; S.wirken(0, 'schild', q.x, q.z); }); await p.waitForTimeout(1200); await p.evaluate(() => document.querySelector('.befehl').click()); }],
  waehlt: ['?karte=alt', reise + heer + zu('kampf') + hin, async p => { await klick('.btn.go')(p); await p.waitForTimeout(1500); await klick('.trupp')(p); }],
  bosse: ['?karte=alt', reise + heer + zu('elite') + hin, async p => { await klick('.btn.go')(p); await p.evaluate(() => { const S = G.ui.S; for (let i = 0; i < 900 && !S.enemies.some(e => e.boss || e.anf); i++) S.step(1 / 60); const e = S.enemies.find(e => e.boss || e.anf); for (const k of ['hauptmann', 'leitwolf']) { const n = S.spawn(k, e.x, e.z, e.side, e); n.hp *= .6; } S.enemies.find(e => e.key === 'hauptmann').spruch = 'Schilde hoch!'; }); await p.waitForTimeout(1200); }],
  auswertung: ['?karte=alt', reise + heer + zu('kampf') + hin, async p => { await klick('.btn.go')(p); await p.evaluate(() => { const S = G.ui.S; for (let i = 0; i < 400; i++) S.step(1 / 60); S.units.forEach(u => { u.dmg *= 40; }); for (let i = 0; i < 12000 && S.phase === 'fight'; i++) S.step(1 / 60); S.lastReport[1].fell = true; S.leaked = 6; S.umzug = () => 0; }); await p.waitForTimeout(2200); await klick('#dBless button', 'Nichts')(p); await p.waitForTimeout(1500); await p.evaluate(() => { const S = G.ui.S; document.querySelectorAll('dialog').forEach(d => d.close()); S.phase = 'prep'; G.ui.render(); }); }],
  meldung: ['?karte=alt', reise + heer + zu('elite') + hin, async p => { await klick('.btn.go')(p); await p.evaluate(() => { const S = G.ui.S; for (let i = 0; i < 900 && !S.enemies.some(e => e.boss || e.anf); i++) S.step(1 / 60); }); await p.waitForTimeout(300); await p.evaluate(() => { G.ui.S.fx.push({ t: 'castle', n: 12, side: 0, key: 'steinw' }); document.querySelectorAll('.befehl')[1].click(); }); await p.waitForTimeout(100); await p.evaluate(() => { const S = G.ui.S, u = S.units[1]; S.fx.length = 0; S.wirken(0, 'schild', u.x, u.z); const b = document.querySelectorAll('.befehl')[1]; b.click(); b.click(); G.UI.toast('Von Ahn Mechthild gesegnet.', 'boo', document.querySelector('#toasts').style.top); G.UI.toast('Zwei Trupps verschmolzen.', '', document.querySelector('#toasts').style.top); }); }],
  sieg: ['?karte=alt', reise + heer + zu('kampf') + hin, ende('won')],
  niederlage: ['?karte=alt', reise + heer + zu('kampf') + hin, ende('lost')],
  ahne: ['?karte=alt', reise + heer + zu('kampf') + hin, async p => { await ende('lost')(p); await klick('#dEnd .main')(p); await p.waitForTimeout(2400); }],
  beute: ['?karte=alt', reise + heer + zu('elite') + hin + wahl('element') + `g.offers=g.dinge.elemente();`, null],
  beutepaar: ['?karte=alt', reise + heer + zu('elite') + hin + `g.dinge.gib(0,'a_speer~2');` + wahl('element') + `g.offers=g.dinge.elemente();`, null],
  anfuehrer: ['?karte=alt', reise + heer + zu('elite') + hin + wahl('anfuehrer') + `g.offers=['u_helm','u_trommel','g_koloss'];g.dinge.gib(0,'a_speer~2');g.dinge.gib(0,'a_glut~2');`, null],
  geister: ['?karte=alt', reise + heer + zu('schrein') + hin, null],
  segen: ['?karte=alt', reise + heer + zu('kampf') + hin + wahl('beute') + `g.offers=['b_ruestung','s_drill','s_schaden:wache'];`, null],
  handel: ['?karte=alt', reise + heer + zu('kampf') + hin + wahl('fluch') + `g.offers=['f_eile','f_klauen','f_schar'];`, null],
  wege: ['?karte=alt', reise + heer + zu('kampf') + hin + wahl('weg') + `g.offers=['w_ruhe','w_blut','w_nebel'];`, null],
  ereignis: ['?karte=alt', reise + heer + zu('frage') + hin, null],
  lager: ['?karte=alt', reise + heer + zu('lager') + hin, null],
  zugeteilt: ['?karte=alt', reise + heer + zu('kampf') + hin + `g.dinge.gib(0,'a_speer~2');`, async p => { await p.evaluate(() => G.ui.S.zuteilung.push({ p: 0, d: 'a_speer~2' })); await klick('.btn', 'Neu würfeln')(p); }],
  bonusliste: ['?karte=alt', reise + heer + zu('kampf') + hin + `for(const b of ['s_gold','b_ruestung','b_ruestung','f_blut','u_helm'])g.blessings.push(b);`, klick('.btn', 'Aktive Boni')],
  markttrupp: ['?karte=alt', reise + heer + `g.dinge.gib(0,'a_glut~2');g.dinge.gib(0,'a_speer~2');` + zu('markt') + hin, klick('.eigen')],
  markt: ['?karte=alt', reise + heer + zu('markt') + `g.dinge.gib(0,'a_glut~2');` + hin, null],
  weg: ['?karte=alt', reise + heer + zu('elite'), null],
  heer: ['?karte=alt', `const g=G.createGame({seed:SEED,heer:'wolf',reise:true});g.baum([],G.CLASS_KEYS,2);`, null],
  menue: ['?karte=alt', reise + heer + zu('kampf') + hin, async p => { await p.evaluate(() => { for (const k of ['MUSIK', 'KLANG']) G[k] = { laut: .5, an: true, stelle(o) { Object.assign(this, o); } }; }); await klick('.btn', 'Menü')(p); }],
  buch: ['?karte=alt', reise + heer + zu('kampf') + hin, async p => { await klick('.btn', 'Eure Fusionen')(p); await klick('.btn', 'Fusionsbuch öffnen')(p); }],
  fusionen: ['?karte=alt', reise + heer + zu('kampf') + hin, klick('.btn', 'Eure Fusionen')],
  baum: ['?karte=alt', null, klick('button', 'Ahnenbaum')],
  chronik: ['?karte=alt', null, klick('button', 'Chronik')],
  briefe: ['?karte=alt', null, async p => { await klick('button', 'Ahnenbaum')(p); await klick('#dBaum button', 'Lehrbriefe')(p); }],
  schwuere: ['?karte=alt', null, async p => { await klick('button', 'Ahnenbaum')(p); await klick('#dBaum button', 'Schwüre')(p); }],
  finster: ['?karte=alt', null, async p => { await klick('button', 'Ahnenbaum')(p); await klick('#dBaum button', 'Finsternis')(p); }],
  astwahl: ['?karte=alt', null, async p => { await klick('button', 'Ahnenbaum')(p); await klick('.frucht2', 'Langes Feuer')(p); }],
  karten: ['?karte=alt', null, klick('.btn', 'Karte wählen')],
  koopwahl: ['?karte=alt', null, klick('.btn', 'Koop')],
  online: ['?karte=alt', null, async p => { await p.evaluate(() => { G.NETZ.can = true; }); await klick('.btn', 'Online')(p); }],
  lobby: ['?karte=alt', null, async p => { await p.evaluate(() => { const N = G.NETZ; N.can = true; N.name = 'Adelheid'; N.link = c => c; N.stop = N.send = () => {}; let H; N.start = q => { H = q; }; window.__raum = () => H.raum({ phase: 'lobby', code: 'KRONE', host: 0, you: 0, players: ['Adelheid', 'Konrad', 'Irmgard'].map(name => ({ name, on: true })) }); }); await klick('.btn', 'Online')(p); await klick('#dOnline .btn', 'Raum eröffnen')(p); await p.evaluate(() => window.__raum()); }],
  boni: ['?karte=alt', null, async p => { await klick('button', 'Übungsplatz')(p); await klick('#top .btn', 'Boni|Segen')(p); }],
  wegfrei: ['?karte=alt', reise + heer + `g.wave=2;g.phase='bless';g.offerKind='karte';const {kant}=G.reiseKarte(g.trail);g.offers=kant.filter(e=>e[0]===g.reise.pos).map(e=>e[1]);if(g.offers.length<3)throw Error('zu wenig Wege');`, null],
  wegmehr: ['?karte=alt', reise + heer + zu('elite'), klick('.wtafel .btn', 'Einzelheiten')],
  wegboss: ['?karte=alt', reise + heer + zu('elite'), klick('.st.boss')],
  wegschau: ['?karte=alt', reise + heer + zu('kampf') + hin, klick('.btn', 'Wegekarte')],
  laden: ['?karte=alt', null, p => p.evaluate(() => { const l = document.createElement('div'); l.id = 'load'; l.innerHTML = '<img class="da" src="assets/ui/lade-burg.jpg" alt=""><strong>Ahnenwacht</strong><article><h2>Die Nacht der Feuer</h2><q>Dreimal brannte die Burg, und dreimal stand am Morgen noch einer auf der Mauer.</q><p>Der Wald wächst</p></article><div class="load-bar"><i style="transform:scaleX(.6)"></i></div>'; document.body.append(l); })],
  spielen: ['?karte=alt', null, klick('.btn', 'Spielen')],
  duellwahl: ['?karte=alt', null, async p => { await klick('.btn', 'Spielen')(p); await p.waitForTimeout(200); await klick('.btn', 'Gegen den Computer')(p); }],
  duellv: ['?koop=1&duell=1&karte=7&los=1&staerke=1', null, async p => { await p.evaluate(() => { const D = G.ui.DU, M = D.M, k = G.PARTIE_KI(M, 0, 1, 5); k.aufbau(); G.ui.render(); }); await klick('.slot')(p); }],
  duella: ['?koop=1&duell=1&karte=7&los=1&staerke=1', null, duell(1, false)],
  duellkampfv: ['?koop=1&duell=1&karte=7&los=1&staerke=1', null, duell(4, true)],
  duellkampfa: ['?koop=1&duell=1&karte=7&los=1&staerke=1', null, async p => { await duell(3, true)(p); await klick('.trupp')(p); await p.waitForTimeout(400); }],
  duellbilanz: ['?koop=1&duell=1&karte=7&los=1&staerke=1', null, async p => { await duell(1, true)(p); await p.evaluate(() => { const F = G.ui.DU.F; while (F.phase === 'fight') F.step(1 / 30); }); await p.waitForTimeout(4500); }],
  duellende: ['?koop=1&duell=1&karte=7&los=1&staerke=1', null, async p => { await duell(5, true)(p); await p.evaluate(() => { const F = G.ui.DU.F; while (F.phase === 'fight') F.step(1 / 30); }); await p.waitForTimeout(4500); }],
  sand: ['?karte=alt', null, klick('button', 'Übungsplatz')],
  koop: ['?koop=4&karte=7&los=1', null, async p => { for (let i = 0; i < 4; i++) { await klick('#dBless .skip')(p); await p.waitForTimeout(250); } for (const i of [1, 1]) await klick('.hand button.offer')(p); await klick('.slot.full')(p); }],
  fusiontat: ['?karte=alt', reise + heer + zu('kampf') + hin + `['wache','bogen','speer','speer'].forEach((k,i)=>{g.shop[i]=k});for(const i of [0,1,2])g.buy(i);g.bench[0].lvl=2;g.bench[1].lvl=2;g.gold=57;`, async p => { await p.waitForTimeout(300); await p.evaluate(() => { const b = document.querySelector('.slot.full'), r = b.getBoundingClientRect(), o = { bubbles: true, button: 0, pointerId: 1, clientX: r.x + 9, clientY: r.y + 9 }; b.dispatchEvent(new PointerEvent('pointerdown', o)); window.dispatchEvent(new PointerEvent('pointerup', o)); }); await p.waitForTimeout(400); const zahl = () => p.evaluate(() => document.querySelectorAll('.slot.full').length), vor = await zahl(); await p.click('#card .fus:has(.tun) >> text=Fusionieren'); await p.waitForTimeout(900); console.log('Fusion über die Truppkarte: Reserve vorher', vor, 'nachher', await zahl()); }],
  slotwahl: ['?karte=alt', reise + heer + zu('kampf') + hin + `['wache','bogen','speer','alch'].forEach((k,i)=>{g.shop[i]=k});for(const i of [0,1,2])g.buy(i);g.bench[0].lvl=2;g.bench[1].lvl=2;g.gold=57;`, async p => { await p.waitForTimeout(300); await p.evaluate(() => { const b = document.querySelector('.slot.full'), r = b.getBoundingClientRect(), o = { bubbles: true, button: 0, pointerId: 1, clientX: r.x + 9, clientY: r.y + 9 }; b.dispatchEvent(new PointerEvent('pointerdown', o)); window.dispatchEvent(new PointerEvent('pointerup', o)); }); await p.waitForTimeout(500); }],
  handres: ['?karte=alt', reise + heer + zu('kampf') + hin + `['wache','bogen','speer','alch'].forEach((k,i)=>{g.shop[i]=k});for(const i of [0,1,2,3])g.buy(i);g.bench[1].lvl=2;g.gold=57;`, async p => { await p.waitForTimeout(300); await klick('.tausch')(p); await p.waitForTimeout(700); }],
  hand: ['?karte=alt', reise + heer + zu('kampf') + hin + `['wache','bogen','speer'].forEach((k,i)=>{g.shop[i]=k});g.buy(0);g.gold=6;g.shop=['speer','alch+imker:1','wache:2','assa+floete:1','glocke','wache'];`, null],
};
(async () => {
  const srv = http.createServer((q, s) => { const u = decodeURIComponent(q.url.split('?')[0]), f = u === '/__feld' ? path.join(__dirname, 'feld.jpg') : path.join(ROOT, u === '/' ? 'index.html' : u); fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
  const url = 'http://localhost:' + srv.address().port + '/', b = await chromium.launch(); fs.mkdirSync(ziel, { recursive: true });
  const namen = was === 'alle' ? Object.keys(SZ) : was.split(',');
  for (const n of namen) for (const gr of groessen.split(',')) {
    const fehlt = new Set(), [w, h] = gr.split('x').map(Number), c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w < 800 ? 2 : 1, hasTouch: w < 800, isMobile: w < 800 }), p = await c.newPage(), [q, vor, nach] = SZ[n]; p.setDefaultTimeout(15000);
    p.on('pageerror', e => console.log(n, gr, 'FEHLER', e.message.slice(0, 300))); p.on('console', m => m.type() === 'error' && !/404|Failed to load/.test(m.text()) && console.log(n, gr, 'Konsole:', m.text().slice(0, 300))); p.on('response', r => r.status() === 404 && fehlt.add(r.url().replace(url, '')));
    await p.route(/three\.min\.js/, r => r.fulfill({ contentType: T.js, body: 'window.THREE={}' })); await p.route(/googleapis|gstatic/, r => r.abort());
    await p.route(DREID, r => r.fulfill({ contentType: T.js, body: /view\.js/.test(r.request().url()) ? VIEW : '' })); await p.route(/figures-glb/, r => r.fulfill({ contentType: T.js, body: '' }));
    try {
      await p.addInitScript(() => { if (!localStorage.getItem('ahnenwacht.chronik')) localStorage.setItem('ahnenwacht.chronik', JSON.stringify({ taten: { welle5: 1 }, runs: [], siege: [], name: {}, reise: { ruhm: 23, baum: ['b1', 'b1_2', 'b2', 'b3', 'k1', 'k2', 'i1', 'i2', 'h1', 'h1_2', 'h2', 'h3', 'm1'], lehr: ['wache', 'bogen'], finster: 3, stufe: 2, gezahlt: [], tage: {} } })); });
      await p.goto(url + q); await p.waitForFunction(() => !!(window.G && G.ui && G.ui.V));
      if (vor) { await p.evaluate(code => { const run = new Function('SEED', code + ';return g.save()'); let s, e0; for (let sd = 3; sd < 60 && !s; sd++) try { s = run(sd); } catch (e) { e0 = e; } if (!s) throw e0; localStorage.setItem('ahnenwacht.v1', JSON.stringify({ run: s, best: 3, hints: 1 })); Storage.prototype.setItem = () => {}; }, vor); await p.reload(); await p.waitForFunction(() => !!(window.G && G.ui && G.ui.V)); await klick('button', 'Weiterspielen')(p); }
      await p.waitForTimeout(vor ? 1600 : 700); if (nach) { await nach(p); await p.waitForTimeout(900); }
      if (schweb) { await p.hover(schweb); await p.waitForTimeout(700); }
      await p.evaluate(() => document.fonts.ready); await p.waitForLoadState('networkidle').catch(() => {});
      const m = await p.evaluate(() => { const l = []; if (document.documentElement.scrollWidth > innerWidth) l.push('Seite zu breit'); const d = [...document.querySelectorAll('dialog[open]')].pop(), wo = d || document; for (const e of wo.querySelectorAll('button, h2, h3')) { const r = e.getBoundingClientRect(), s = getComputedStyle(e); if (!r.width || s.visibility === 'hidden') continue; if ((r.left < -2 || r.right > innerWidth + 2) && !e.closest('.scroll, .kfeld, .feld, .wfeld, .klasse, .lage')) l.push('seitlich draußen: ' + (e.getAttribute('aria-label') || e.textContent).slice(0, 30)); if (e.scrollWidth > e.clientWidth + 3 && s.overflow !== 'visible') l.push('Text abgeschnitten: ' + e.textContent.slice(0, 30)); } return [...new Set(l)].slice(0, 8); });
      const f = path.join(ziel, `${n}-${w}.png`); await p.screenshot({ path: f }); console.log(f, m.length ? m.join(' | ') : 'ok', fehlt.size ? 'fehlende Dateien: ' + [...fehlt].slice(0, 6).join(', ') : '');
    } catch (e) { console.log(n, gr, 'FAIL', e.message.slice(0, 300), await p.evaluate(() => (document.querySelector('.fail') || {}).textContent)); await p.screenshot({ path: path.join(ziel, `${n}-${w}.png`) }).catch(() => {}); }
    await c.close();
  }
  await b.close(); process.exit(0);
})();
