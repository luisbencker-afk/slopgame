// Oberfläche ohne 3D fotografieren: node werkzeug/ui/schau.js <zielordner> <szene,szene…|alle> [breite x höhe,…] [css-Auswahl zum Schweben]
// Statt der 3D-Ansicht liegt ein Standbild (feld.jpg) hinter der Oberfläche; ein Lauf dauert Sekunden. Meldet Fehler der Seite, seitliches Überlaufen und Knöpfe außerhalb des Bilds.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../../prototyp/'), [ziel, was, groessen = '1366x768,390x844', schweb] = process.argv.slice(2), T = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2' };
const DREID = /js\/(kit|surfaces|orte-bild|figures[a-z-]*|geraet|world-[a-z]+|wegrand|models-world|life|life-koop|magic|effects[a-z-]*|heere-bild|namenlos-bild|elemente-bild|el-[a-z]+|aura|crowd|wege|view|musik|klang|load)\.js/;
const VIEW = `window.LOADVIEW=null;G.SURF={ready:Promise.resolve(),progress:1};G.createView=()=>{const o={side:0,ready:true,progress:1,density:'voll',stats:{px:[1,1]},pickCell:()=>null,pickUnit:()=>null,portraitLater:(k,p,f)=>f(''),setSide(i){o.side=i}};return new Proxy(o,{get:(t,k)=>k in t?t[k]:k==='then'?undefined:()=>undefined,set:(t,k,v)=>(t[k]=v,true)})};document.querySelector('#load')?.remove();document.querySelector('#field').style.cssText='background:url(/__feld) 78% 0/auto 112% #0a0706';`;
// Szenen: [Suchteil der Adresse, Vorbereitung im Spiel (g = Spielstand, G), danach in der Oberfläche]
const reise = `const g=G.createGame({seed:SEED,heer:'wolf',reise:true});g.baum([],G.CLASS_KEYS,2);g.swear('ohne');g.gold=57;`;
const heer = `const fr=[];for(let c=G.CFG.BUILD_MIN;c<=G.CFG.BUILD_MAX;c++)for(let r=0;r<G.CFG.H;r++)if(G.canPlace(c,r)&&!fr.some(q=>Math.abs(q[0]-c)<2&&Math.abs(q[1]-r)<2))fr.push([c,r]);['wache','speer','wache','bogen','alch'].forEach((t,i)=>g.place(t,i?2:3,...fr[i*3+2]));g.reise.akte.forEach(a=>{a.karte=0});`;
const zu = art => `const {liste,kant}=G.reiseKarte(g.trail),k=Object.values(liste).find(k=>k.art==='${art}'&&k.z>2)||Object.values(liste).find(k=>k.art==='${art}'&&k.z>0),v=kant.find(e=>e[1]===k.id)[0];g.reise.pos=v;g.reise.weg=[v];g.wave=k.z+1;g.phase='bless';g.offerKind='karte';g.offers=[k.id];`;
const hin = `g.chooseBlessing(k.id);`, wahl = art => `g.phase='bless';g.offerKind='${art}';`;
const klick = (sel, re = '.') => p => p.evaluate(([sel, re]) => { const b = [...document.querySelectorAll(sel)].find(b => new RegExp(re).test(b.getAttribute('aria-label') + ' ' + b.textContent)); if (!b) throw Error('fehlt: ' + sel + ' ' + re); b.click(); }, [sel, re]);
const truppauf = p => p.evaluate(() => { const S = G.ui.S; S.units[1].ding = 'a_speer~2'; });
const SZ = {
  titel: ['?karte=alt', null, null],
  vor: ['?karte=alt', reise + heer + zu('kampf') + hin + `g.bench[0]=null;['assa','speer'].forEach((k,i)=>{g.shop[i]=k});for(const i of [0,1])g.buy(i);g.gold=57;`, null],
  trupp: ['?karte=alt', reise + heer + zu('kampf') + hin + `['speer','toten'].forEach((k,i)=>{g.shop[i]=k});g.buy(0);g.buy(1);g.bench.filter(Boolean)[0].ding='a_speer~2';g.dinge.gib(0,'a_zahn~2');`, klick('.slot.full')],
  elite: ['?karte=alt', reise + heer + zu('elite') + hin, null],
  kampf: ['?karte=alt', reise + heer + zu('kampf') + hin, async p => { await klick('.btn.go')(p); await p.waitForTimeout(6000); }],
  boss: ['?karte=alt', reise + heer + zu('elite') + hin, async p => { await klick('.btn.go')(p); await p.evaluate(() => { const S = G.ui.S; for (let i = 0; i < 900 && !S.enemies.some(e => e.boss || e.chef); i++) S.step(1 / 60); for (let i = 0; i < 60; i++) S.step(1 / 60); }); await p.waitForTimeout(1500); }],
  bericht: ['?karte=alt', reise + heer + zu('kampf') + hin, async p => { await klick('.btn.go')(p); await p.evaluate(() => { const S = G.ui.S; S.units.forEach(u => { u.dmg *= 40; }); for (let i = 0; i < 12000 && S.phase === 'fight'; i++) S.step(1 / 60); }); await p.waitForTimeout(2500); }],
  beute: ['?karte=alt', reise + heer + zu('elite') + hin + wahl('element') + `g.offers=g.dinge.elemente();`, null],
  markt: ['?karte=alt', reise + heer + zu('markt') + `g.dinge.gib(0,'a_glut~2');` + hin, null],
  weg: ['?karte=alt', reise + heer + zu('elite'), null],
  heer: ['?karte=alt', `const g=G.createGame({seed:SEED,heer:'wolf',reise:true});g.baum([],G.CLASS_KEYS,2);`, null],
  menue: ['?karte=alt', reise + heer + zu('kampf') + hin, klick('.btn', 'Menü')],
  buch: ['?karte=alt', reise + heer + zu('kampf') + hin, klick('.btn', 'Fusionsbuch')],
  fusionen: ['?karte=alt', reise + heer + zu('kampf') + hin, klick('.btn', 'Eure Fusionen')],
  baum: ['?karte=alt', null, klick('button', 'Ahnenbaum')],
  chronik: ['?karte=alt', null, klick('button', 'Chronik')],
  sand: ['?karte=alt', null, klick('button', 'Übungsplatz')],
  koop: ['?koop=4&karte=7&los=1', null, null],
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
      const m = await p.evaluate(() => { const l = []; if (document.documentElement.scrollWidth > innerWidth) l.push('Seite zu breit'); const d = [...document.querySelectorAll('dialog[open]')].pop(), wo = d || document; for (const e of wo.querySelectorAll('button, h2, h3')) { const r = e.getBoundingClientRect(), s = getComputedStyle(e); if (!r.width || s.visibility === 'hidden') continue; if ((r.left < -2 || r.right > innerWidth + 2) && !e.closest('.scroll, .kfeld, .feld, .lage')) l.push('seitlich draußen: ' + (e.getAttribute('aria-label') || e.textContent).slice(0, 30)); if (e.scrollWidth > e.clientWidth + 3 && s.overflow !== 'visible') l.push('Text abgeschnitten: ' + e.textContent.slice(0, 30)); } return [...new Set(l)].slice(0, 8); });
      const f = path.join(ziel, `${n}-${w}.png`); await p.screenshot({ path: f }); console.log(f, m.length ? m.join(' | ') : 'ok', fehlt.size ? 'fehlende Dateien: ' + [...fehlt].slice(0, 6).join(', ') : '');
    } catch (e) { console.log(n, gr, 'FAIL', e.message.slice(0, 300), await p.evaluate(() => (document.querySelector('.fail') || {}).textContent)); await p.screenshot({ path: path.join(ziel, `${n}-${w}.png`) }).catch(() => {}); }
    await c.close();
  }
  await b.close(); process.exit(0);
})();
