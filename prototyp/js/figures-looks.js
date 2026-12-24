// Wer sieht wie aus: F.LOOK = Vorgaben, F.looks[Schlüssel] = Eigenheiten je Klasse, Fusion und Ahne ('ahne:isolde')
// Reine Daten. Felder siehe SCHNITTSTELLE.md „Köpfe und Hände“. Jede Zeile der Tabelle ist ein Mensch:
//   Schlüssel: [alter, Haut, FORM, NASE, AUGEN, MUND, BRAUEN, HAAR, BART, weiteres]
//   FORM [breite, lang, kiefer, kinn, wangen, jochbein, stirn, ohren] · NASE [lang, breit, hoecker, spitz, krumm]
//   AUGEN [farbe, gross, abstand, schraeg, offen, blick] · MUND [breit, voll, winkel, offen] · BRAUEN [dick, hoehe, zorn] · HAAR und BART [form, farbe]
{
const F = G.F;
F.LOOK = {
  frau: 0, alter: .35, haut: null, breite: 0, lang: 0, kiefer: 0, kinn: 0, wangen: 0, jochbein: 0, stirn: 0, ohren: 0,
  nase: { lang: 0, breit: 0, hoecker: 0, spitz: 0, krumm: 0 }, augen: { farbe: 0x4a3524, gross: 0, abstand: 0, schraeg: 0, offen: .7, blick: [0, 0] },
  mund: { breit: 0, voll: 0, winkel: 0, offen: 0 }, brauen: { dick: 0, hoehe: 0, zorn: 0 }, narben: [], schmutz: .1, roete: .15, sommersprossen: 0, schminke: null, asym: .25,
};
// Hauttöne von blass bis dunkel, Haarfarben, Augenfarben
const BLEICH = 0xbb9781, HELL = 0xb68b70, ROSIG = 0xbd8b72, WETTER = 0xa47f67, OLIV = 0xa87c60, BRAUN = 0x87664f, TIEF = 0x684530, DUNKEL = 0x4d3324, FAHL = 0xad9381;
const SCHWARZ = 0x1d1815, ESPE = 0x33251c, NUSS = 0x4b3423, KASTANIE = 0x5e3823, ROT = 0x8a4322, ROTBLOND = 0x9c6538, BLOND = 0xa58857, STROH = 0xb9a171, GRAU = 0x7b766d, SILBER = 0xa19c92, WEISS = 0xc4beb0;
const BLAU = 0x6487a3, EIS = 0x93adb8, STAHL = 0x74808a, GRUEN = 0x657a4e, HASEL = 0x7a5d32, BERNSTEIN = 0x9a6a26, REH = 0x4a2f1e, KOHLE = 0x271a13;
const narbe = (x, y, X, Y, tief = .7) => ({ von: [x, y], nach: [X, Y], tief });

const L = {
  // ---------- Klassen ----------
  // Alter Wächter: gebrochene Nase, Hieb quer über Braue und Wange
  wache: [.78, WETTER, [.45, .1, .8, .45, -.15, .35, .7, .35], [.2, .55, .7, -.3, .5], [STAHL, -.2, .1, -.25, .55], [.25, -.55, -.35, 0], [.6, -.35, .5], ['kurz', GRAU], ['voll', GRAU], { narben: [narbe(-.034, .118, -.021, .05, .9), narbe(.012, .036, .02, .018, .6)], roete: .35, asym: .6 }],
  // Junge Schützin aus dem Wald
  bogen: [.05, HELL, [-.25, -.15, -.25, -.1, 0, .45, -.4, .15], [-.35, -.35, -.35, .4, 0], [GRUEN, -.05, .1, .3, .5], [-.1, .35, .15, 0], [-.15, 0, .35], ['geflochten', ROT], ['keiner', ROT], { frau: 1, sommersprossen: .9, roete: .3, schmutz: .12, asym: .15 }],
  // Hagerer Assassine, schläft selten
  assa: [.42, FAHL, [-.6, .55, -.2, .2, -.9, .8, .15, -.2], [.45, -.5, .45, .7, -.15], [EIS, -.05, -.25, .25, .55], [-.1, -.7, -.2, 0], [-.15, -.2, .55], ['lang', SCHWARZ], ['stoppel', SCHWARZ], { narben: [narbe(.045, .062, .02, .024, .6)], roete: 0, asym: .35 }],
  // Speerträger aus dem Süden, breites offenes Gesicht
  speer: [.3, BRAUN, [.35, .05, .65, .5, .1, .5, .35, 0], [0, .5, .1, -.2, 0], [REH, .1, .2, 0, .75], [.35, .4, .1, 0], [.45, 0, .2], ['kurz', SCHWARZ], ['geflochten', ESPE], { narben: [narbe(.05, .09, .038, .05, .5)], roete: .05, asym: .2 }],
  // Alchemist: rußige Haut, gelehrter Spitzbart
  alch: [.55, OLIV, [-.3, .35, -.35, .3, -.35, .3, -.1, .4], [.55, -.15, .75, .2, .15], [BERNSTEIN, .35, -.1, .1, .8], [-.2, -.1, .25, .1], [.3, .5, -.2], ['zottel', ESPE], ['ziegen', GRAU], { schmutz: .65, roete: .1, asym: .4 }],
  // Rundlicher Bruder Glöckner
  glocke: [.5, ROSIG, [.7, -.35, .1, -.35, .9, -.1, -.3, .65], [-.1, .65, -.2, -.6, 0], [HASEL, -.15, .1, -.35, .6], [.2, .3, .45, 0], [.2, .15, -.4], ['kranz', NUSS], ['keiner', NUSS], { roete: .85, schmutz: .05, asym: .2 }],
  // Alte Imkerin, von der Sonne gegerbt
  imker: [.85, WETTER, [.2, -.2, .1, .3, .2, .55, -.15, .45], [.1, .15, .1, -.1, 0], [BLAU, -.45, .1, -.3, .58], [.1, -.35, .5, 0], [0, .1, -.15], ['dutt', SILBER], ['keiner', SILBER], { frau: 1, roete: .5, sommersprossen: .35, asym: .3 }],
  // Totengräber, wettergegerbt und hohlwangig
  toten: [.92, FAHL, [-.2, .7, .2, .55, -.8, .7, .55, .6], [.75, .1, .35, -.1, -.25], [STAHL, -.25, -.1, -.45, .45], [.1, -.75, -.5, 0], [.55, -.1, -.1], ['lang', SILBER], ['backen', SILBER], { schmutz: .6, roete: .25, asym: .5 }],
  // Fallensteller: lebt draußen, Bärenbiss am Kinn
  falle: [.45, WETTER, [.55, -.05, .45, .1, .2, .1, .5, .2], [-.1, .8, .3, -.5, -.6], [HASEL, -.1, .25, -.1, .6], [.4, .1, .05, 0], [.8, -.1, .15], ['zottel', KASTANIE], ['gabel', KASTANIE], { narben: [narbe(-.05, .06, -.022, .022, .8), narbe(-.056, .048, -.03, .012, .7)], schmutz: .5, roete: .45, asym: .55 }],
  // Rattenfänger: jung, spitz, verschlagen
  floete: [.12, HELL, [-.5, .3, -.65, .4, -.3, .65, -.4, .1], [.35, -.55, -.25, .9, .2], [GRUEN, .3, -.15, .65, .75], [.35, -.2, .75, 0], [-.4, .55, .15], ['strubbel', ROTBLOND], ['schnauz', ROTBLOND], { roete: .4, asym: .35 }],
  // Laternenträgerin, ruhig und aufmerksam
  licht: [.2, TIEF, [-.05, .05, -.15, .05, .1, .4, -.3, -.3], [-.25, .55, -.3, -.2, 0], [KOHLE, .1, .15, .15, .5], [.1, .85, .1, 0], [.15, 0, .35], ['geflochten', SCHWARZ], ['keiner', SCHWARZ], { frau: 1, roete: .05, schmutz: .05, asym: .1 }],

  // ---------- Schildwache mit ... ----------
  'wache+bogen': [.5, HELL, [.3, .3, .55, .1, -.2, .2, .4, .1], [.35, 0, -.1, .1, 0], [BLAU, .05, 0, -.1, .55], [0, -.3, 0, 0], [.2, -.2, .3], ['kurz', BLOND], ['schnauz', BLOND], { roete: .4, asym: .2 }],
  'wache+assa': [.33, BLEICH, [-.1, .4, .4, .35, -.45, .7, .1, -.2], [.3, -.4, .15, .5, 0], [EIS, .1, -.1, .35, .7], [-.15, -.1, -.1, 0], [-.1, .15, .35], ['lang', SILBER], ['keiner', SILBER], { narben: [narbe(.024, .115, .03, .042, .85)], roete: 0, asym: .1 }],
  'wache+speer': [.6, TIEF, [.8, -.2, .9, .3, .15, .3, .85, .3], [-.1, .85, .25, -.6, .2], [KOHLE, -.25, .3, -.1, .55], [.5, .35, -.3, 0], [.7, -.45, .7], ['glatze', SCHWARZ], ['voll', GRAU], { narben: [narbe(-.012, .135, .012, .122, .7)], roete: 0, asym: .35 }],
  'wache+alch': [.4, WETTER, [.6, .1, .35, -.2, .45, -.2, .6, .5], [-.3, .6, 0, -.4, -.3], [HASEL, 0, .2, -.3, .65], [.3, .2, -.2, .15], [.5, .2, .1], ['kranz', ESPE], ['stoppel', ESPE], { narben: [narbe(.05, .07, .044, .03, 1), narbe(.056, .058, .036, .036, .8)], schmutz: .95, roete: .55, asym: .5 }],
  'wache+glocke': [.7, ROSIG, [.9, -.45, .5, .2, .8, -.3, .2, .8], [0, .9, -.1, -.8, .1], [STAHL, -.35, .15, -.5, .4], [.15, -.2, .1, 0], [.65, -.15, .1], ['glatze', WEISS], ['schnauz', WEISS], { roete: .9, asym: .25 }],
  'wache+imker': [.48, OLIV, [.25, .2, .7, .6, -.3, .1, .3, .2], [.15, .3, .9, 0, -.4], [BERNSTEIN, -.1, 0, .2, .6], [.1, -.4, -.45, 0], [.35, -.3, .6], ['zottel', SCHWARZ], ['gabel', SCHWARZ], { roete: .6, sommersprossen: .2, asym: .65 }],
  'wache+toten': [.95, FAHL, [.35, .5, .75, .7, -.65, .5, .9, .5], [.5, .4, .2, -.4, .15], [EIS, -.3, .05, -.35, .4], [.2, -.8, -.6, 0], [.75, -.25, .2], ['kranz', WEISS], ['lang', WEISS], { schmutz: .55, roete: .1, asym: .4 }],
  'wache+falle': [.38, BRAUN, [.3, -.25, .25, -.1, .15, .6, .1, -.1], [-.4, .55, -.15, -.2, 0], [REH, -.25, .15, .2, .58], [.35, .5, .2, 0], [.45, -.05, .5], ['dutt', ESPE], ['keiner', ESPE], { frau: 1, schmutz: .85, roete: .1, asym: .3 }],
  // Hofnarr: geschminkt, das Grinsen sitzt schief
  'wache+floete': [.52, BLEICH, [.1, -.1, -.2, .8, .3, .55, -.2, .9], [.6, .2, .3, .3, .3], [GRUEN, .35, .2, .1, .8], [.8, .1, 1, .3], [-.1, .8, -.6], ['strubbel', ROT], ['keiner', ROT], { schminke: { farbe: 0x8e2a2c, art: 'streifen' }, roete: .5, asym: .6 }],
  'wache+licht': [.66, HELL, [.05, .25, .15, .1, -.1, .15, .2, .4], [.25, .25, .4, -.1, 0], [BLAU, .15, .1, -.55, .5], [.05, -.25, .2, 0], [.4, .1, -.45], ['kurz', WEISS], ['backen', GRAU], { roete: .65, asym: .2 }],

  // ---------- Bogenschütze mit ... ----------
  'bogen+assa': [.22, OLIV, [-.45, .2, -.2, .15, -.65, .75, -.1, -.3], [.1, -.3, .2, .35, 0], [HASEL, -.25, -.05, .6, .58], [-.2, .2, -.25, 0], [.25, -.1, .65], ['zopf', SCHWARZ], ['keiner', SCHWARZ], { frau: 1, narben: [narbe(-.05, .055, -.026, .048, .5)], roete: .05, asym: .2 }],
  'bogen+speer': [.46, ROSIG, [.5, .05, .5, .25, .35, 0, .15, .3], [.05, .4, .15, -.2, .35], [STAHL, -.05, .25, 0, .45], [.25, -.15, .1, 0], [.3, 0, .05], ['kranz', ROTBLOND], ['voll', ROTBLOND], { roete: .7, sommersprossen: .3, asym: .3 }],
  // Brandschütze: angesengt, kaum Brauen
  'bogen+alch': [.18, HELL, [-.15, -.2, -.1, -.3, .1, .2, -.2, .7], [-.2, .1, -.4, .1, 0], [BERNSTEIN, .35, .2, -.05, .8], [.3, .05, .6, .2], [-.8, .45, -.1], ['strubbel', KASTANIE], ['keiner', KASTANIE], { narben: [narbe(.048, .1, .054, .06, .9)], schmutz: .9, roete: .6, asym: .4 }],
  'bogen+glocke': [.28, BRAUN, [-.2, .35, -.5, -.1, -.1, .5, -.45, .2], [.2, -.1, .1, .1, 0], [REH, .35, .05, .2, .6], [-.05, .6, .3, 0], [-.1, .35, -.25], ['knoten', SCHWARZ], ['ziegen', SCHWARZ], { roete: .05, asym: .1 }],
  // Königinnenschützin
  'bogen+imker': [.35, ROSIG, [.05, .15, -.05, .35, .05, .6, -.35, -.4], [.15, -.2, .3, .15, 0], [BERNSTEIN, -.2, 0, .25, .58], [-.05, .5, -.15, 0], [0, .4, .4], ['dutt', BLOND], ['keiner', BLOND], { frau: 1, schminke: { farbe: 0xa8772c, art: 'lider' }, roete: .25, asym: .05 }],
  'bogen+toten': [.57, BLEICH, [-.55, .8, -.15, .45, -1, .85, .3, .1], [.6, -.35, .15, .4, .2], [EIS, .3, -.2, -.2, .8], [-.3, -.5, -.35, 0], [.1, -.15, -.15], ['lang', GRAU], ['stoppel', GRAU], { schmutz: .3, roete: 0, asym: .45 }],
  'bogen+falle': [.62, WETTER, [-.1, -.1, .3, .5, -.25, .35, .4, .55], [.3, .35, .55, .2, -.45], [HASEL, -.3, -.15, -.15, .4], [.15, -.45, .25, 0], [.6, .1, .25], ['zottel', GRAU], ['ziegen', SILBER], { schmutz: .45, roete: .5, asym: .6 }],
  'bogen+floete': [.08, HELL, [-.35, -.3, -.7, -.25, .4, .25, -.7, .5], [-.5, -.1, -.6, .2, 0], [BLAU, .35, .2, .1, .8], [-.25, .55, .55, .15], [-.3, .5, -.35], ['strubbel', STROH], ['keiner', STROH], { sommersprossen: .7, roete: .45, asym: .15 }],
  // Sternenschützin
  'bogen+licht': [.25, TIEF, [-.3, .3, -.35, .2, -.2, .8, -.4, -.2], [.05, .2, .05, .25, 0], [STAHL, .05, .1, .45, .58], [.05, .7, .05, 0], [.05, .35, .3], ['knoten', SCHWARZ], ['keiner', SCHWARZ], { frau: 1, schminke: { farbe: 0xb9c4d8, art: 'kinn' }, roete: 0, asym: .08 }],

  // ---------- Assassine mit ... ----------
  'assa+speer': [.36, WETTER, [.15, .15, .6, .7, -.4, .6, .65, 0], [.2, .1, .8, .3, .25], [BERNSTEIN, .05, 0, .5, .75], [.2, -.3, -.4, 0], [.4, -.3, .9], ['zopf', ROT], ['gabel', ROT], { narben: [narbe(.03, .125, .046, .07, .8), narbe(.04, .125, .054, .076, .6)], roete: .2, asym: .3 }],
  'assa+alch': [.68, FAHL, [-.45, .6, -.3, -.15, -.7, .45, .1, .35], [.9, -.2, .5, .5, -.2], [GRUEN, -.15, -.2, -.1, .5], [-.35, -.65, -.15, 0], [-.3, .05, .1], ['kranz', GRAU], ['schnauz', GRAU], { schmutz: .35, roete: .1, asym: .5 }],
  // Mitternacht: totenbleich, unbewegt
  'assa+glocke': [.4, BLEICH, [-.35, .45, .35, .1, -.7, .55, .2, -.5], [.25, -.6, 0, .3, 0], [KOHLE, -.05, 0, 0, .58], [-.45, -.4, 0, 0], [-.3, .1, .2], ['lang', WEISS], ['keiner', WEISS], { frau: .7, roete: 0, schmutz: 0, schminke: { farbe: 0x26232b, art: 'lider' }, asym: 0 }],
  'assa+imker': [.24, OLIV, [-.55, -.1, -.4, .55, -.5, 1, .05, -.35], [-.05, -.45, .1, .8, .1], [BERNSTEIN, .1, .3, .8, .58], [-.3, .05, -.3, 0], [.3, .05, 1], ['zopf', NUSS], ['keiner', NUSS], { frau: 1, narben: [narbe(.012, .048, .03, .03, .5)], roete: .3, asym: .2 }],
  'assa+toten': [.3, DUNKEL, [-.5, .4, -.1, .3, -.6, .9, .05, .1], [.05, .3, .1, 0, -.1], [EIS, .25, -.1, .3, .75], [.1, .3, .4, 0], [.15, -.05, .4], ['geflochten', SCHWARZ], ['ziegen', SCHWARZ], { roete: 0, asym: .3 }],
  'assa+falle': [.5, BRAUN, [-.25, -.25, .35, -.4, -.15, .2, .3, .7], [-.15, .45, .6, -.1, .7], [REH, -.2, -.3, .15, .5], [.05, -.55, .35, 0], [.35, -.35, .35], ['kurz', ESPE], ['schnauz', ESPE], { narben: [narbe(-.02, -.002, .02, .002, .7)], schmutz: .5, asym: .7 }],
  // Schlangenbeschwörerin
  'assa+floete': [.34, BRAUN, [-.4, .1, -.25, .25, -.35, .7, -.15, -.1], [.4, -.05, .5, .3, 0], [GRUEN, 0, .05, .7, .58], [.1, .75, .2, 0], [.45, .3, .5], ['zopf', SCHWARZ], ['keiner', SCHWARZ], { frau: 1, schminke: { farbe: 0x1c1a1a, art: 'lider' }, roete: 0, asym: .1 }],
  'assa+licht': [.1, BLEICH, [-.7, 0, -.8, -.2, -.25, .35, -.8, .3], [-.45, -.7, -.5, .6, 0], [EIS, .35, .25, .35, .8], [-.4, 0, .45, 0], [-.6, .6, -.2], ['strubbel', WEISS], ['keiner', WEISS], { roete: .1, schmutz: 0, asym: .1 }],

  // ---------- Speerträger mit ... ----------
  'speer+alch': [.44, ROSIG, [.1, .5, .3, .15, -.3, .25, .25, .6], [.5, .15, -.2, 0, -.15], [BLAU, .35, .1, 0, .8], [.2, -.05, .1, .25], [.5, .75, -.1], ['strubbel', GRAU], ['backen', GRAU], { narben: [narbe(-.05, .11, -.04, .085, .9), narbe(-.04, .085, -.052, .055, .8)], schmutz: .4, roete: .55, asym: .45 }],
  'speer+glocke': [.55, BLEICH, [.2, .2, .7, .8, 0, .4, .5, -.1], [.45, .05, .6, 0, 0], [STAHL, 0, .05, .05, .65], [.15, -.1, -.2, 0], [.3, .2, .25], ['lang', BLOND], ['voll', BLOND], { narben: [narbe(.052, .08, .03, .066, .5)], roete: .3, asym: .1 }],
  'speer+imker': [.27, HELL, [.65, -.3, .4, .05, .7, .1, 0, .4], [-.25, .5, -.4, -.4, 0], [HASEL, .15, .3, -.2, .7], [.5, .45, .55, 0], [.4, .15, -.2], ['kurz', KASTANIE], ['voll', KASTANIE], { sommersprossen: .5, roete: .75, asym: .2 }],
  'speer+toten': [.65, DUNKEL, [.25, .45, .85, .6, -.75, .75, .75, .2], [.1, .6, .35, -.3, -.3], [KOHLE, -.1, .1, -.05, .5], [.3, .15, -.55, 0], [.6, -.4, .75], ['kranz', GRAU], ['gabel', SILBER], { schminke: { farbe: 0xb8b09a, art: 'streifen' }, roete: 0, asym: .3 }],
  'speer+falle': [.32, TIEF, [.45, 0, .55, .2, .25, .3, .55, .15], [-.05, .65, 0, -.5, .1], [REH, 0, .25, -.15, .6], [.4, .65, 0, 0], [.5, -.2, .15], ['knoten', SCHWARZ], ['stoppel', SCHWARZ], { schmutz: .75, roete: 0, narben: [narbe(.02, .02, .036, .036, .6)], asym: .25 }],
  // Reigenführerin
  'speer+floete': [.23, HELL, [.05, .05, -.1, .3, .15, .55, -.25, 0], [-.1, .05, -.1, .3, .05], [BLAU, -.1, .15, .2, .58], [.45, .4, .85, .2], [.3, .45, -.1], ['geflochten', STROH], ['keiner', STROH], { frau: 1, roete: .65, sommersprossen: .25, asym: .12 }],
  'speer+licht': [.41, OLIV, [.1, .35, .45, .4, -.35, .35, .3, -.25], [.35, .1, .3, .1, 0], [BERNSTEIN, .05, -.05, -.1, .5], [0, .05, -.1, 0], [.4, .1, .1], ['kurz', GRAU], ['ziegen', ESPE], { roete: .15, asym: .15 }],

  // ---------- Alchemist mit ... ----------
  'alch+glocke': [1, BLEICH, [-.25, .65, -.4, .25, -.6, .2, .1, 1], [.7, .25, .45, 0, .1], [EIS, .1, -.05, -.6, .55], [-.1, -.6, .3, 0], [.7, .4, -.5], ['kranz', WEISS], ['lang', WEISS], { roete: .35, asym: .35 }],
  'alch+imker': [.72, FAHL, [-.35, .2, -.3, .65, -.6, .4, .15, .8], [.4, 0, .2, .6, .5], [GRUEN, .1, -.2, .05, .58], [.35, -.35, .6, .2], [.15, .6, -.05], ['zottel', SILBER], ['keiner', SILBER], { frau: 1, schmutz: .55, roete: .4, asym: .8 }],
  // Flickenmeister: selbst schon genäht
  'alch+toten': [.6, FAHL, [.6, .3, .6, -.3, -.2, -.1, .8, .45], [.1, .35, .15, -.3, -.5], [KOHLE, -.05, .15, -.4, .6], [.25, -.25, -.4, 0], [.2, .1, .3], ['glatze', GRAU], ['keiner', GRAU], { narben: [narbe(-.05, .1, -.008, .13, 1), narbe(.05, .066, .014, .024, 1), narbe(-.046, .03, -.02, .014, .8)], schmutz: .45, roete: .05, asym: 1 }],
  'alch+falle': [.47, WETTER, [.3, -.4, .1, .4, .55, -.05, .1, .95], [-.2, .75, -.15, -.7, .15], [BLAU, .3, .2, .05, .8], [.55, .15, .8, .15], [.6, .55, 0], ['strubbel', ROT], ['backen', ROT], { narben: [narbe(.03, .13, .05, .112, .7)], schmutz: 1, roete: .7, asym: .5 }],
  // Mohnbrauerin, selbst halb im Schlaf
  'alch+floete': [.45, BLEICH, [0, .1, -.2, -.05, -.05, .25, -.2, .05], [.05, 0, .05, .1, 0], [HASEL, -.25, .1, -.4, .3], [0, .65, .2, 0], [.25, .4, -.55], ['zottel', KASTANIE], ['keiner', KASTANIE], { frau: 1, schminke: { farbe: 0x8a2f33, art: 'lippen' }, roete: .35, asym: .2 }],
  'alch+licht': [.15, BRAUN, [-.2, -.25, -.35, .1, .45, .2, -.35, .75], [-.3, .4, -.2, -.1, 0], [KOHLE, .35, .1, -.1, .8], [.4, .3, .9, .3], [.35, .6, -.4], ['zottel', SCHWARZ], ['stoppel', SCHWARZ], { schmutz: .8, roete: .1, asym: .25 }],

  // ---------- Glöckner mit ... ----------
  'glocke+imker': [.63, HELL, [-.05, .4, -.15, .5, -.1, .3, -.05, .35], [.65, -.25, .55, .35, 0], [STAHL, .2, -.15, .1, .75], [-.15, -.2, .15, .1], [.45, .65, .1], ['lang', SILBER], ['ziegen', WEISS], { roete: .3, asym: .15 }],
  'glocke+toten': [.8, FAHL, [.1, .55, -.05, -.25, -.5, .6, .4, .75], [.45, .45, .05, -.35, -.1], [EIS, .05, .1, -.5, .45], [.05, -.3, -.45, .1], [.15, .2, -.6], ['tonsur', SILBER], ['stoppel', SILBER], { roete: .2, schmutz: .4, asym: .4 }],
  'glocke+falle': [.17, BRAUN, [.35, -.45, -.25, -.05, .75, .15, -.25, .55], [-.45, .55, -.45, -.3, 0], [REH, .35, .25, .05, .8], [.2, .5, .7, .1], [.2, .3, -.3], ['tonsur', SCHWARZ], ['keiner', SCHWARZ], { roete: .2, schmutz: .3, asym: .2 }],
  'glocke+floete': [.58, ROSIG, [.4, 0, 0, .6, .5, .05, .05, .25], [.3, .3, .25, -.2, 0], [BLAU, .1, .05, .1, .7], [.1, .1, -.05, .1], [.65, .5, .35], ['zottel', WEISS], ['schnauz', SILBER], { roete: .6, asym: .1 }],
  'glocke+licht': [.74, WETTER, [.5, .15, .25, 0, .1, .15, .35, .5], [.15, .5, .35, -.45, .3], [HASEL, -.2, .05, -.65, .35], [.1, -.15, -.25, .15], [.7, .05, -.2], ['kurz', SILBER], ['lang', GRAU], { roete: .75, asym: .3 }],

  // ---------- Imker mit ... ----------
  // Mottenkönigin
  'imker+toten': [.55, FAHL, [-.5, .5, -.35, .2, -.95, .9, -.1, -.4], [.35, -.5, .15, .5, 0], [EIS, .1, .1, .4, .58], [-.2, .1, -.35, 0], [-.35, .35, .25], ['lang', WEISS], ['keiner', WEISS], { frau: 1, schminke: { farbe: 0x5b5148, art: 'lider' }, roete: 0, asym: .05 }],
  'imker+falle': [.42, ROSIG, [.35, -.1, .2, -.3, .55, -.15, .25, .4], [-.05, .7, .1, -.55, -.2], [GRUEN, -.15, .15, -.2, .5], [.3, .2, .1, 0], [.45, .05, .1], ['kranz', KASTANIE], ['lang', KASTANIE], { narben: [narbe(.03, .055, .034, .052, .6), narbe(-.04, .045, -.036, .041, .6)], roete: 1, schmutz: .5, asym: .45 }],
  // Rattenkönig
  'imker+floete': [.64, OLIV, [-.15, .05, -.75, -.6, -.4, .1, .2, .85], [.85, -.1, .1, 1, 0], [KOHLE, -.35, -.35, .4, .7], [.05, -.45, .5, .1], [.3, -.15, .4], ['lang', GRAU], ['schnauz', ESPE], { roete: .55, schmutz: .7, asym: .4 }],
  // Hüterin der Glühwürmchen
  'imker+licht': [.03, OLIV, [.1, -.4, -.4, -.15, .45, .3, -.55, .2], [-.6, .2, -.55, -.1, 0], [HASEL, .1, .2, .15, .58], [0, .45, .65, .1], [.1, .55, -.2], ['zopf', NUSS], ['keiner', NUSS], { frau: 1, sommersprossen: .4, roete: .4, asym: .1 }],

  // ---------- Totengräber mit ... ----------
  'toten+falle': [.53, WETTER, [-.05, -.35, .15, -.45, -.3, .4, .5, .65], [.2, .55, -.05, .1, .55], [REH, -.4, -.25, .05, .45], [.3, -.6, .4, .1], [.65, -.3, .45], ['strubbel', ESPE], ['stoppel', GRAU], { narben: [narbe(.05, .05, .056, .03, .6)], schmutz: .95, roete: .4, asym: .75 }],
  'toten+floete': [.7, FAHL, [-.65, .35, -.35, .35, -.95, 1, .3, 0], [.3, -.3, -.05, .2, 0], [KOHLE, .35, 0, .1, .8], [.7, -.5, .9, .2], [-.4, .3, .2], ['kranz', WEISS], ['keiner', WEISS], { schminke: { farbe: 0x1f1b18, art: 'kohle' }, roete: 0, asym: .2 }],
  // Seelenlotsin
  'toten+licht': [.88, BLEICH, [.15, .25, 0, .15, -.55, .35, -.05, .3], [.2, .1, .25, 0, .05], [BLAU, -.35, .05, -.5, .58], [-.05, -.5, .15, 0], [-.05, .25, -.3], ['zopf', WEISS], ['keiner', WEISS], { frau: 1, roete: .2, asym: .25 }],

  // ---------- Falle, Flöte, Licht untereinander ----------
  'falle+floete': [.56, BLEICH, [-.3, .75, -.05, .75, -.5, .5, -.1, .15], [.8, -.4, .65, .45, 0], [BLAU, -.05, -.3, .3, .65], [.25, -.7, .55, 0], [.2, .7, .5], ['kurz', SCHWARZ], ['schnauz', SCHWARZ], { roete: .1, asym: .3 }],
  'falle+licht': [.37, DUNKEL, [.2, .1, .3, .35, -.2, .65, .35, -.15], [.15, .4, .2, .05, 0], [BERNSTEIN, -.3, .05, .2, .58], [.15, .55, -.3, 0], [.3, 0, .55], ['kurz', SCHWARZ], ['keiner', SCHWARZ], { frau: 1, narben: [narbe(-.03, .12, -.036, .06, .6)], roete: 0, asym: .18 }],
  // Traumwandlerin
  'floete+licht': [.14, ROSIG, [-.1, 0, -.3, -.35, .35, 0, -.7, .1], [-.55, 0, -.3, 0, 0], [EIS, -.15, .2, -.3, .15], [-.15, .8, .1, .1], [-.25, .5, -.6], ['lang', BLOND], ['keiner', BLOND], { frau: 1, roete: .5, schmutz: 0, asym: .05 }],

  // ---------- Ahnen: Körper dazu in models-units.js (AH) ----------
  // Balduin: ein Gesicht wie das Tor, in dem er steht
  'ahne:balduin': [.82, FAHL, [.75, .15, 1, .85, -.35, .2, 1, .2], [.1, .75, .05, -.5, .35], [STAHL, -.35, .2, -.1, .55], [.35, -.65, -.65, 0], [1, -.5, .55], ['kurz', SILBER], ['voll', SILBER], { narben: [narbe(-.02, .135, -.045, .1, .7)], schmutz: .4, roete: 0, asym: .35 }],
  // Isolde Falkenaug: scharfer Blick, Adlernase, Reif im Haar
  'ahne:isolde': [.22, BLEICH, [-.45, .2, -.4, .15, -.45, .9, -.3, -.2], [.4, -.5, .55, .5, 0], [EIS, -.35, 0, .7, .55, [-.15, 0]], [-.15, .35, -.15, 0], [.05, -.1, .75], ['geflochten', STROH], ['keiner', STROH], { frau: 1, roete: 0, schmutz: 0, asym: .1 }],
  // Knut der Geizige: verkniffen, ein Auge kleiner als das andere
  'ahne:knut': [.9, FAHL, [-.55, -.1, -.55, .9, -.95, .45, .35, .9], [.95, -.3, .8, .7, -.35], [HASEL, -.45, -.35, .1, .35, [.4, -.1]], [-.55, -.95, -.8, 0], [.6, -.45, .6], ['kranz', GRAU], ['ziegen', GRAU], { schmutz: .3, roete: .3, asym: 1 }],
  // Mechthild die Feurige: Lachen im Feuer
  'ahne:mechthild': [.32, ROSIG, [.1, 0, .25, .4, -.1, .65, .1, 0], [-.05, 0, .1, .35, 0], [BERNSTEIN, .05, .1, .4, .58], [.35, .55, .5, .35], [.45, .15, .95], ['lang', ROT], ['keiner', ROT], { frau: 1, narben: [narbe(.05, .07, .042, .02, .9), narbe(.055, .052, .034, .036, .6)], schmutz: .5, roete: .6, sommersprossen: .4, asym: .3 }],
  'ahne:kunibert': [.4, HELL, [.3, .2, .6, .5, 0, .3, .3, 0], [.2, .2, .2, 0, 0], [BLAU, 0, .1, 0, .7], [.1, 0, 0, 0], [.3, 0, .2], ['kurz', NUSS], ['schnauz', NUSS], {}],
  // Till und Tilda: dasselbe Gesicht, zweimal gegossen
  'ahne:till': [.18, BLEICH, [-.35, .1, -.15, .2, -.4, .7, -.2, .1], [.15, -.25, .1, .45, .15], [GRUEN, .3, 0, .4, .75, [.25, 0]], [.05, .15, -.35, 0], [.1, 0, .45], ['lang', ESPE], ['stoppel', ESPE], { narben: [narbe(.03, .048, .044, .028, .7)], roete: 0, schmutz: .05, asym: .2 }],
  'ahne:tilda': [.12, BLEICH, [-.45, .1, -.45, .05, -.4, .7, -.4, 0], [.05, -.35, .1, .45, .15], [GRUEN, -.05, 0, .45, .58, [.25, 0]], [-.05, .45, -.35, 0], [.1, .1, .65], ['zopf', ESPE], ['keiner', ESPE], { frau: 1, narben: [narbe(.03, .048, .044, .028, .7)], roete: 0, schmutz: .05, asym: .2 }],
  // Walburga die Wache: vierzig Jahre wach, Augenringe bis zu den Wangen
  'ahne:walburga': [.75, FAHL, [.25, .35, .3, .1, -.85, .4, .1, .35], [.25, .3, .15, -.2, .1], [BLAU, .55, .05, -.7, .8], [-.05, -.35, -.55, .1], [.35, .3, -.55], ['zopf', SILBER], ['keiner', SILBER], { frau: 1, schminke: { farbe: 0x57475a, art: 'kohle' }, roete: .1, asym: .25 }],
  'ahne:namenlos': [1, FAHL, [-.7, .6, -.3, .3, -1, 1, .5, 0], [-.2, -.5, 0, 0, 0], [KOHLE, .35, 0, 0, .8], [.2, -.8, -.3, .2], [-.8, 0, 0], ['glatze', SCHWARZ], ['keiner', SCHWARZ], { roete: 0, asym: .3 }],
};

const FORM = ['breite', 'lang', 'kiefer', 'kinn', 'wangen', 'jochbein', 'stirn', 'ohren'], name = (l, w) => Object.fromEntries(l.map((k, i) => [k, w[i]]));
F.looks = {};
for (const k in L) {
  const [alter, haut, form, nase, augen, mund, brauen, haar, bart, mehr] = L[k];
  F.looks[k] = { ...F.LOOK, alter, haut, ...name(FORM, form), nase: name(['lang', 'breit', 'hoecker', 'spitz', 'krumm'], nase), augen: name(['farbe', 'gross', 'abstand', 'schraeg', 'offen', 'blick'], [...augen, [0, 0]].slice(0, 6)),
    mund: name(['breit', 'voll', 'winkel', 'offen'], mund), brauen: name(['dick', 'hoehe', 'zorn'], brauen), haar: name(['form', 'farbe'], haar), bart: name(['form', 'farbe'], bart), ...mehr };
}
F.lookOf = key => F.looks[key] || null;
}
