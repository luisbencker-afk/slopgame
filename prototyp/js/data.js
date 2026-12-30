// Alle Inhalte und Balancing-Werte. Hier drehen, wenn sich etwas zu stark oder zu schwach anfühlt.
globalThis.G = globalThis.G || {};

G.CFG = {
  W: 24, H: 13,              // Spielfeld in Feldern
  BUILD_MIN: 3, BUILD_MAX: 21, // bebaubare Spalten
  CASTLE_X: 23.2,
  CASTLE_HP: 100,
  START_GOLD: 14, UNIT_COST: 3, REROLL: 1, CLASS_COST: [3, 6, 12], FUSION_COST: [13, 26], // Preis je Stufe; selbst kombiniert kostet 6, 12 und 24, Kaufen spart nur Zeit
  BENCH: 7, SHOP: 5,
  MAX_LVL: 3,
  FUSION_LVL: 2,             // ab diesem Level lassen sich zwei Klassen verschmelzen
  LVL_MULT: 1.8,
  // Laden wächst mit: ab Welle FROM liegt die Ware aus, Anteil je Karte START und STEP mehr je Welle bis MAX
  MARKET: { lvl2: { FROM: 5, START: .08, STEP: .03, MAX: .2 }, fuse: { FROM: 9, START: .06, STEP: .02, MAX: .15 }, fuse2: { FROM: 16, START: .03, STEP: .015, MAX: .1 } },
  FOOT: 2,                   // ein Trupp steht auf 2×2 Feldern
  TOUCH: 1.7,                // Abstand der Mittelpunkte, wenn zwei Trupps aneinanderstoßen
  AGGRO: 2.6,                // so nah zieht ein Trupp vorbeilaufende Gegner auf sich
  PRESSED: 0.4,              // Schützen im Nahkampf greifen langsamer an, darum lohnt eine Frontlinie
  TERRAIN: {                 // Geländeboni, ausgewertet in terrain.js
    FLAT: 0.3, RANGE_PER_M: 0.15, // +15 % Reichweite je Meter über der Wiese
    HILL: 0.7, HILL_ARMOR: 1,
    COVER_ARMOR: 3,
    CASTLE_COL: 19, CASTLE_HEAL: 0.015,
    WALL: 0.7, PASS_ARMOR: 2, PASS_DMG: 1.1,
  },
  WAVES: 10,
  // Wellenspiel (createGame({ wellen: true }), js/ui.js: gewählte Karte und Karte des Tages): ZIEL Wellen auf einer Karte, dann endlos. Ruhm und Taten gibt es nur im Run
  WELLEN: { ZIEL: 15, GEISTER: [11, 14], WEGE: [10, 12], VORLAGE: [7, 8, 6, 7, 9], MEHR: [1.1, 1.1, 1.25, 1.25, 1.25], BOSS: 1.3 }, // zu den üblichen dazu; Wellen 10 bis 14 nach VORLAGE mit MEHR Haufen, zuletzt der Anführer mit größerem Gefolge
  GHOST_WAVES: [3, 5, 8],    // danach kommen sicher die Geister
  STRAY_GHOST: 0.1,          // Chance, dass sonst eine der drei Karten von einem Geist stammt
  SILVER: w => 0.2 + 0.07 * w, // Anteil Silber nach Welle w
  // Endlos nach dem Sieg: alle BOSS Wellen ein Anführer, danach ein Handel mit Fluch; HP und DMG sind der Zuwachs je Welle
  ENDLESS: { BOSS: 3, HP: 1.13, DMG: 1.08, MAX: 18 },
  PLAYERS: [['Bernstein', 0xffc53d], ['Blau', 0x5cc8ff], ['Rosa', 0xff8fc7], ['Grün', 0x8fe06a], ['Violett', 0xc9a2ff], ['Orange', 0xff9a52]], // Name und Farbe der Seiten im Koop
  // Koop: Kommandant auf der Mauer stärkt die Trupps seines Spielers. Voll bis FULL Felder Abstand, bei REACH ist Schluss
  COMMAND: { DMG: .25, HP: .15, FULL: 3, REACH: 16, SOLO: .2 },
  KOOP: { CASTLE: 50, PRESS: 1.35, CALM: .8, FROM: 3 }, // Burgleben je weiterem Spieler; ab Welle FROM trifft es eine Seite härter (PRESS), die übrigen leichter (CALM)
  RAGE_AT: 36,               // Sekunden, danach drehen Gegner durch (verhindert Patt)
  // Aufmarsch der Gegner (sim.js): LAENGE = Platz einer Marschkolonne auf dem Weg, ABSTAND = so nah rückt sie der vorderen auf, BLOCK = so viele gleicher Art gehen höchstens hintereinander, VERSATZ = höchster fester Abstand zur Wegmitte
  // MARSCH = Tempo auf der Weglinie gegenüber spd. Früher liefen sie Feld für Feld im Zickzack, die Linie ist kürzer; der Wert gleicht das aus. KRAFT = Leben der Gegner: Im geschlossenen Zug halten sie mehr aus als in Schüben, das hebt der Wert wieder auf. Er ist der Regler für die Schwierigkeit
  STROM: { LAENGE: 2.8, ABSTAND: 2.1, BLOCK: 4, VERSATZ: .25, MARSCH: .95, KRAFT: .95 },
  cap: w => w > 10 ? Math.min(16, 11 + Math.floor((w - 8) / 3)) : Math.min(12, 5 + Math.floor(w / 2) + 1),
  income: w => 7 + Math.floor(w / 2),
};

// Tageszeit je Welle (Licht dazu in view.js: DAY)
G.DAYTIME = ['Heller Tag', 'Goldener Abend', 'Blaue Stunde', 'Tiefe Nacht', 'Morgengrauen', 'Vormittag'];
G.isNight = w => { const i = (w - 1) % 6; return i === 2 || i === 3; }; // Wellen 3, 4, 9, 10 …: dann wirkt alles Licht doppelt (acts-neu.js)

// kind: melee | ranged | leap | support
G.CLASSES = {
  wache:   { name: 'Schildwache',  color: 0x5b6f86, kind: 'melee',   hp: 390, dmg: 18, int: 1.2, range: 2.1, armor: 4, block: 2, desc: 'Dichter Schildwall: zieht bis zu 2 Haufen auf sich und lässt niemanden durch.' },
  bogen:   { name: 'Bogenschütze', color: 0x5f7a45, kind: 'ranged',  hp: 80,  dmg: 16, int: 1.1, range: 9, armor: 0, block: 1, desc: 'Schießt sehr weit, von Anhöhen bis zu 30 % weiter. Trifft auch Fliegendes.' },
  assa:    { name: 'Assassine',    color: 0x4a4352, kind: 'leap',    hp: 110, dmg: 22, int: 0.75, range: 8.5,  armor: 0, block: 1, desc: 'Springt in die Hinterreihe, zuerst auf Schützen. Der erste Hieb nach dem Sprung trifft doppelt. Weicht der Hälfte der Angriffe aus.' },
  speer:   { name: 'Speerträger',  color: 0x8c5a3a, kind: 'melee',   hp: 175, dmg: 26, int: 1.3, range: 3.1, armor: 1, block: 1, desc: 'Trifft alle Haufen in einer Linie vor sich. Fast doppelter Schaden gegen Große.' },
  alch:    { name: 'Alchemist',    color: 0x9a7b2f, kind: 'ranged',  hp: 75,  dmg: 15, int: 2.2, range: 7, armor: 0, block: 1, desc: 'Wirft Brandflaschen: Flächenschaden, der nachbrennt.' },
  glocke:  { name: 'Glöckner',     color: 0xa08a5c, kind: 'support', hp: 100, dmg: 10, int: 3.0, range: 3.6, armor: 1, block: 1, desc: 'Jeder Glockenschlag heilt die Trupps ringsum und lässt sie schneller angreifen.' },
  imker:   { name: 'Imker',        color: 0xb8923a, kind: 'ranged',  hp: 80,  dmg: 9,  int: 2.4, range: 7.5,   armor: 0, block: 1, desc: 'Hetzt Bienen auf Gegner. Stirbt das Opfer, sucht sich der Schwarm ein neues.' },
  toten:   { name: 'Totengräber',  color: 0x59625a, kind: 'melee',   hp: 150, dmg: 17, int: 1.3, range: 2.3, armor: 1, block: 1, desc: 'Erweckt Gegner, die in seiner Nähe fallen, als Wiedergänger. Bis zu 3 zugleich.' },
  // Neue immer hinten anhängen: fuseKey richtet sich nach der Reihenfolge. Verhalten in acts-neu.js
  falle:   { name: 'Fallensteller',  color: 0x3f7a72, kind: 'support', hp: 110, dmg: 25, int: 2.8, range: 6.5, armor: 0, block: 1, desc: 'Legt Fangeisen auf den Weg. Wer hineintritt, sitzt kurz fest und nimmt Schaden.' },
  floete:  { name: 'Rattenfänger',   color: 0x9a3348, kind: 'support', hp: 105, dmg: 13, int: 3.9, range: 6.5, armor: 0, block: 1, desc: 'Sein Flötenspiel lässt Gegner umkehren und ihm wehrlos nachlaufen, während seine Ratten sie beißen. Große beeindruckt das nicht.' },
  licht:   { name: 'Laternenträger', color: 0x40609c, kind: 'support', hp: 115, dmg: 5, int: 1.5, range: 5, armor: 1, block: 1, desc: 'Gegner in seinem Licht nehmen 14 % mehr Schaden, je Stufe 4 % mehr. Nachts wirkt es doppelt.' },
};
G.ROSTER = 8; // so viele Klassen zieht jeder Run als Aufgebot
G.CLASS_KEYS = Object.keys(G.CLASSES);
G.fuseKey = (a, b) => G.CLASS_KEYS.indexOf(a) < G.CLASS_KEYS.indexOf(b) ? a + '+' + b : b + '+' + a;

const F = (name, kind, hp, dmg, int, range, armor, block, desc) => ({ name, kind, hp, dmg, int, range, armor, block, desc });
G.FUSIONS = {
  'wache+bogen':   F('Pavesenmeister', 'ranged', 540, 50, 0.95, 9, 4, 1, 'Stellt vor sich einen Setzschild auf. Wer dahinter steht, erleidet nur halben Schaden.'),
  'wache+assa':    F('Spiegelritter', 'melee', 790, 53, 1.0, 2.2, 5, 2, 'Pariert jeden dritten Treffer, steht plötzlich hinter dem Angreifer und schlägt zu.'),
  'wache+speer':   F('Igelphalanx', 'melee', 1040, 65, 1.3, 3.1, 6, 2, 'Wer in die Phalanx läuft, spießt sich selbst auf. Je schneller, desto schlimmer.'),
  'wache+alch':    F('Pechträger', 'melee', 1010, 37, 1.3, 2.2, 4, 2, 'Sammelt erlittenen Schaden und verschüttet ihn als brennendes Pech.'),
  'wache+glocke':  F('Glockenpanzer', 'melee', 1330, 53, 1.2, 2.1, 6, 2, 'Trägt eine Glocke als Rüstung. Treffer lassen sie dröhnen und betäuben alle ringsum.'),
  'wache+imker':   F('Schwarmträger', 'melee', 1110, 42, 1.2, 2.1, 4, 2, 'Unter der Rüstung nisten Hornissen. Jeder Treffer lässt sie frei.'),
  'wache+toten':   F('Grabsteinwächter', 'melee', 1150, 67, 1.2, 2.2, 5, 2, 'Fällt er, bleibt ein Grabstein. Nach 3 Sekunden steigt er wieder heraus, einmal pro Welle.'),
  'bogen+assa':    F('Schattenjäger', 'ranged', 250, 62, 1.0, 10, 0, 1, 'Tötet sein Pfeil, erscheint er beim Opfer, schlägt um sich und kehrt zurück.'),
  'bogen+speer':   F('Ballistenmeister', 'ranged', 260, 88, 2.4, 12, 0, 1, 'Sein Bolzen durchbohrt alles, was in einer Linie steht.'),
  'bogen+alch':    F('Brandschütze', 'ranged', 250, 43, 1.6, 9.5, 0, 1, 'Pfeile mit Pulverladung: Explosion und Feuer am Einschlag.'),
  'bogen+glocke':  F('Klangschütze', 'ranged', 210, 29, 1.2, 9.5, 0, 1, 'Pfeile springen auf bis zu 4 weitere Gegner und werden mit jedem Sprung stärker.'),
  'bogen+imker':   F('Königinnenschütze', 'ranged', 170, 22, 1.3, 10, 0, 1, 'Markiert Ziele mit Königinnenduft. Markierte erleiden 35 % mehr Schaden und ziehen Bienen an.'),
  'bogen+toten':   F('Seelenjäger', 'ranged', 350, 53, 1.1, 9.5, 0, 1, 'Fängt die Seelen Gefallener ein und verschießt sie als Geisterpfeile.'),
  'assa+speer':    F('Drachenspringer', 'leap', 280, 51, 1.3, 8.5, 2, 1, 'Schlägt mit Wucht ein. Je tiefer er vom Hügel springt, desto mehr Schaden.'),
  'assa+alch':     F('Pestdoktor', 'leap', 310, 33, 0.7, 8.5, 0, 1, 'Vergiftet. Stirbt ein Vergifteter, springt die Pest auf alle Nachbarn über.'),
  'assa+glocke':   F('Mitternacht', 'leap', 360, 39, 0.55, 8.5, 0, 1, 'Jeder 12. Schlag ist Mitternacht: Gegner unter 35 % Leben sterben, außer Große. Die übrigen erstarren kurz.'),
  'assa+imker':    F('Hornisse', 'leap', 320, 18, 0.28, 8.5, 0, 1, 'Sucht zähe Beute und sticht rasend schnell. Der zehnte Stich in dasselbe Opfer ist verheerend.'),
  'assa+toten':    F('Schattendieb', 'leap', 380, 60, 0.75, 8.5, 0, 1, 'Stiehlt den Schatten seiner Opfer. Die Schatten kämpfen für euch.'),
  'speer+alch':    F('Blitzfänger', 'ranged', 410, 52, 1.7, 6.5, 1, 1, 'Reckt die Lanze in den Himmel: Kettenblitze durch bis zu 6 Gegner.'),
  'speer+glocke':  F('Bannerherr', 'support', 740, 61, 1.8, 3.1, 3, 1, 'Auf sein Zeichen greifen alle Kämpfer seiner Reihe gleichzeitig zusätzlich an.'),
  'speer+imker':   F('Honigpikenier', 'melee', 640, 64, 1.5, 3.4, 2, 2, 'Verklebt Gegner miteinander. Verklebte sind langsam, und jeder Treffer schmerzt die anderen zur Hälfte mit.'),
  'speer+toten':   F('Knochenpfähler', 'melee', 760, 83, 1.3, 3.2, 2, 1, 'Wer in seiner Nähe fällt, wird zu einem Knochenwall, der den Weg versperrt.'),
  'alch+glocke':   F('Zeitbrauer', 'support', 220, 19, 2.0, 4.7, 0, 1, 'Verlangsamt Gegner ringsum. Fällt ein Verbündeter in der Nähe, spult er dessen Tod zurück, je Stufe einmal pro Welle.'),
  'alch+imker':    F('Mutterkornbrauer', 'ranged', 370, 39, 2.6, 7, 0, 1, 'Seine Dämpfe lassen Gegner halluzinieren. Sie fallen übereinander her, nur Große bleiben klar.'),
  'alch+toten':    F('Flickenmeister', 'melee', 1030, 80, 1.4, 2.4, 1, 1, 'Näht Gefallene zu einem Koloss zusammen, der mit jeder Leiche wächst.'),
  'glocke+imker':  F('Schwarmdirigent', 'support', 270, 13, 2.2, 8.5, 0, 1, 'Schickt drei Schwärme zugleich. Alle Bienen und Beschworenen kämpfen stärker.'),
  'glocke+toten':  F('Totengeläut', 'support', 450, 28, 2.6, 4.2, 1, 1, 'Heilt im Takt. Alle 12 Sekunden ruft das Geläut die Gefallenen für 8 Sekunden zurück.'),
  'imker+toten':   F('Mottenkönigin', 'ranged', 320, 15, 1.7, 8, 0, 1, 'Ihre Motten fressen Seelen. Jeder Tod in der Nähe vergrößert den Schwarm.'),

  'wache+falle':   F('Grubenwächter', 'melee', 1080, 56, 1.25, 2.2, 5, 2, 'Bei jedem vierten Hieb bricht der Boden vor ihm ein. Wer in der Grube steckt, kommt kurz nicht heraus.'),
  'bogen+falle':   F('Selbstschussbauer', 'ranged', 240, 34, 1.1, 9.5, 0, 1, 'Spannt Stolperdrähte mit Armbrüsten. Wer hineinläuft, löst eine Salve aus, und die Armbrust spannt sich neu.'),
  'assa+falle':    F('Schlingenleger', 'leap', 310, 42, 0.8, 8.5, 0, 1, 'Zieht sein Opfer in einer Schlinge hoch. Der erste Hieb auf Hängende trifft dreifach.'),
  'speer+falle':   F('Pfahlgräber', 'melee', 720, 58, 1.35, 3.2, 2, 1, 'Rammt Spitzpfähle in den Weg. Sie verletzen und bremsen alle, die hindurchlaufen, und sind verheerend gegen Große.'),
  'alch+falle':    F('Minenleger', 'support', 300, 74, 2.4, 7, 0, 1, 'Vergräbt Pulverfässer. Explodiert eines, zündet es alle Fässer in der Nähe.'),
  'glocke+falle':  F('Schellenleger', 'support', 360, 52, 2.4, 7, 0, 1, 'Hängt Schellen an alle Fallen. Jede ausgelöste Falle treibt eure Trupps an und heilt sie etwas.'),
  'imker+falle':   F('Erdwespenhüter', 'support', 300, 21, 3.0, 7, 0, 1, 'Vergräbt Wespennester. Wer drauftritt, weckt den Schwarm, der über alle ringsum herfällt.'),
  'toten+falle':   F('Grabräuber', 'melee', 820, 62, 1.3, 2.4, 1, 1, 'Wer in seiner Nähe fällt, hinterlässt ein offenes Grab. Hände greifen heraus und halten Gegner fest.'),
  'wache+floete':  F('Hofnarr', 'melee', 1120, 46, 1.1, 2.2, 4, 3, 'Verspottet alle Gegner ringsum, bis sie nur noch ihn angreifen. Dabei steckt er die Hälfte des Schadens weg.'),
  'bogen+floete':  F('Pfeifschütze', 'ranged', 220, 47, 1.35, 9.5, 0, 1, 'Seine Pfeile pfeifen und locken Gegner am Einschlag auf einen Haufen.'),
  'assa+floete':   F('Schlangenbeschwörer', 'leap', 310, 31, 0.7, 8.5, 0, 1, 'Seine Schlangen beißen mit. Ihr Gift staut sich, jeder dritte Biss lähmt das Opfer.'),
  'speer+floete':  F('Reigenführer', 'melee', 780, 62, 1.3, 3.4, 2, 1, 'Spielt zum Tanz auf: Gegner tanzen hintereinander in seine Speere und nehmen dabei 60 % mehr Schaden.'),
  'alch+floete':   F('Mohnbrauer', 'ranged', 320, 54, 2.3, 8, 0, 1, 'Sein Mohnrauch schläfert ein. Der erste Treffer auf Schlafende zählt doppelt. Große bleiben wach.'),
  'glocke+floete': F('Kapellmeister', 'support', 360, 24, 1.8, 5.5, 0, 1, 'Je länger er ungestört spielt, desto schneller kämpfen eure Trupps ringsum. Ein Treffer bringt ihn aus dem Takt.'),
  'imker+floete':  F('Rattenkönig', 'ranged', 300, 18, 1.65, 8.5, 0, 1, 'Schickt eine Rattenflut. Sie nagt Rüstungen weg, bis nichts mehr schützt.'),
  'toten+floete':  F('Totentänzer', 'melee', 840, 60, 1.25, 2.4, 1, 1, 'Wer in seiner Nähe fällt, tanzt weiter und reißt die Lebenden in den Reigen.'),
  'wache+licht':   F('Leuchtturmwärter', 'melee', 1010, 45, 1.2, 2.2, 5, 2, 'Sein Lichtstrahl kreist über das Feld. Wen er streift, den blendet er. Nachts blendet er doppelt so lange.'),
  'bogen+licht':   F('Sternenschütze', 'ranged', 220, 40, 1.15, 10, 0, 1, 'Jeder sechste Schuss holt eine Sternschnuppe vom Himmel, nachts jeder dritte.'),
  'assa+licht':    F('Irrlicht', 'leap', 300, 38, 0.8, 9, 0, 1, 'Springt nach jedem Hieb zum nächsten Gegner und lässt ein Licht zurück. Beleuchtete trifft es doppelt.'),
  'speer+licht':   F('Lichtlanzer', 'ranged', 420, 44, 1.6, 8.5, 1, 1, 'Sein gebündelter Strahl brennt durch eine ganze Reihe. Nachts brennt er doppelt so heiß.'),
  'alch+licht':    F('Feuerwerker', 'ranged', 270, 44, 2.1, 9.5, 0, 1, 'Raketen, die über den Gegnern in vier weitere Ladungen zerplatzen.'),
  'glocke+licht':  F('Nachtwächter', 'support', 400, 28, 6.2, 6, 1, 1, 'Ruft die Stunde aus: Alle Trupps auf dem Feld nehmen 3 Sekunden nur halben Schaden, nachts gar keinen.'),
  'imker+licht':   F('Glühwürmchenhüter', 'ranged', 260, 31, 0.9, 8.5, 0, 1, 'Glühwürmchen setzen sich auf Gegner. Beim fünften, oder wenn das Opfer fällt, platzen alle.'),
  'toten+licht':   F('Seelenlotse', 'support', 430, 26, 2.0, 7, 1, 1, 'Führt die Lichter der Gefallenen: Jeder Tod in seiner Nähe heilt eure drei schwächsten Trupps.'),
  'falle+floete':  F('Puppenspieler', 'ranged', 360, 50, 2.5, 8, 0, 1, 'Nimmt Gegner an die Fäden. Sie kämpfen kurz für euch. Große reißen sich los.'),
  'falle+licht':   F('Lichtkäfig', 'ranged', 320, 64, 2.5, 8, 0, 1, 'Sperrt Gegner in einen Käfig aus Licht. Gefangene sind wehrlos und nehmen mehr Schaden.'),
  'floete+licht':  F('Traumwandler', 'support', 380, 52, 3.0, 8, 0, 1, 'Lässt Gegner schlafwandeln: Sie laufen zurück in den Wald. Wer dabei getroffen wird, leidet doppelt.'),
};
G.def = key => G.CLASSES[key] || G.FUSIONS[key];
G.parts = key => key.split('+');

G.ENEMIES = {
  pluen:  { name: 'Plünderer',      hp: 124,   dmg: 18,  int: 1.1, spd: 1.38, siege: 11,  color: 0x6b4a3a, scale: 1 },
  wolf:   { name: 'Wolf',           hp: 84,   dmg: 16,  int: 0.7, spd: 2.76,  siege: 9,  color: 0x56524e, scale: 1, beast: 1 },
  schuetz:{ name: 'Wegelagerer',    hp: 96,   dmg: 20, int: 1.6, spd: 1.23, siege: 12,  color: 0x6f6442, scale: 1, range: 4.5 },
  schild: { name: 'Söldner',        hp: 220,  dmg: 24, int: 1.3, spd: 1.01,  siege: 20,  color: 0x4c4f58, scale: 1.1, armor: 6 },
  wieder: { name: 'Wiedergänger',   hp: 150,   dmg: 22, int: 1.2, spd: 1.09, siege: 16,  color: 0x6d7a68, scale: 1, revive: 1 },
  kraehe: { name: 'Aaskrähen',      hp: 60,   dmg: 0,  int: 1,   spd: 1.81, siege: 8,  color: 0x1f1f24, scale: 0.8, fly: 1 },
  koloss: { name: 'Wurzelkoloss',   hp: 620,  dmg: 34, int: 2.0, spd: 0.8, siege: 35, color: 0x4d4030, scale: 2, big: 1, armor: 2 },
  koenig: { name: 'Der Hirschkönig',hp: 1200, dmg: 40, int: 1.9, spd: 0.87, siege: 100, color: 0x3a3b33, scale: 2.7, big: 1, boss: 1, armor: 3 },
  leitwolf:{ name: 'Die Graue Mutter', selbst: 'sie selbst', hp: 900, dmg: 38, int: 1.0, spd: 1.35, siege: 100, color: 0x4a4644, scale: 2.5, big: 1, boss: 1, beast: 1, calls: 'wolf' },
  hauptmann:{ name: 'Der Eiserne Hauptmann',hp: 1150, dmg: 46, int: 1.6, spd: 0.92, siege: 100, color: 0x54433c, scale: 1.9, big: 1, boss: 1, armor: 8, calls: 'schild' },
};
G.WAVES = [ // Zahl der Haufen, jeder etwa 20 Mann stark
  { pluen: 3 },
  { pluen: 3, wolf: 2 },
  { pluen: 4, schuetz: 2 },
  { wolf: 4, pluen: 3, kraehe: 2 },
  { koloss: 1, pluen: 5, schuetz: 2 },
  { schild: 4, pluen: 4, schuetz: 3 },
  { wieder: 7, wolf: 5 },
  { kraehe: 5, schild: 4, wieder: 5 },
  { koloss: 2, pluen: 5, schuetz: 3, wieder: 3 },
  { koenig: 1, wolf: 3, wieder: 4, schuetz: 2 },
];
// Heere: Jeder Run zieht eines (createGame({ heer: true })), es bringt eigene Wellen und einen eigenen Anführer. Ohne Heer gelten G.WAVES
// Erbstücke: dauerhaft freigeschaltet (chronik.js), eines je Run und Spieler, wirken nur einmal zum Start
G.ERBE = {
  beutel: { name: 'Alter Beutel', desc: '4 Gold mehr zum Start.', gold: 4 },
  becher: { name: 'Würfelbecher', desc: 'Der Laden lässt sich viermal kostenlos neu auslegen.', wuerfe: 4 },
  knappe: { name: 'Treuer Knappe', desc: 'Ein zufälliger Trupp wartet schon in der Reserve.', trupp: 1 },
};
G.HEERE = {
  wolf: { name: 'Das Wolfsrudel', boss: 'leitwolf', desc: 'Schnell und zahlreich, aber leicht verwundet. Haltet die Wege dicht.', fall: 'Die Graue Mutter liegt vor euren Mauern.', waves: [
    { wolf: 3, pluen: 1 }, { wolf: 4, pluen: 2 }, { wolf: 5, schuetz: 2 }, { wolf: 5, kraehe: 4, pluen: 1 }, { koloss: 1, wolf: 7, pluen: 1 },
    { wolf: 9, schuetz: 4, pluen: 3 }, { wolf: 12, kraehe: 6 }, { koloss: 1, wolf: 9, kraehe: 6 }, { koloss: 2, wolf: 10, schuetz: 4 }, { leitwolf: 1, wolf: 8, kraehe: 4, schuetz: 2 }] },
  toten: { name: 'Das Totenheer', boss: 'koenig', calls: 'wieder', desc: 'Wiedergänger stehen noch einmal auf, darüber kreisen Krähen. Ihr braucht Ausdauer und Schützen.', fall: 'Der Hirschkönig liegt vor euren Mauern.', waves: [
    { wieder: 2, pluen: 1 }, { wieder: 3, kraehe: 1 }, { wieder: 3, kraehe: 3 }, { wieder: 4, kraehe: 3 }, { koloss: 1, wieder: 4 },
    { wieder: 5, kraehe: 4 }, { wieder: 6, schuetz: 2 }, { koloss: 1, wieder: 5, kraehe: 5 }, { koloss: 2, wieder: 5, kraehe: 3 }, { koenig: 1, wieder: 5, kraehe: 3 }] },
  legion: { name: 'Die Eiserne Legion', boss: 'hauptmann', desc: 'Wenige, aber schwer gerüstet, dahinter Armbrüste. Viele kleine Treffer prallen ab.', fall: 'Der Eiserne Hauptmann liegt vor euren Mauern.', waves: [
    { schild: 1, pluen: 1 }, { schild: 1, schuetz: 2, pluen: 1 }, { schild: 2, schuetz: 2 }, { schild: 3, schuetz: 3 }, { koloss: 1, schild: 2, schuetz: 3 },
    { schild: 5, schuetz: 5 }, { schild: 6, schuetz: 4, pluen: 1 }, { schild: 7, schuetz: 5 }, { koloss: 2, schild: 5, schuetz: 4 }, { hauptmann: 1, schild: 5, schuetz: 5 }] },
};
// Schwüre: Jeder Spieler wählt vor der ersten Welle einen Ahnen, dessen Regel für den ganzen Run gilt; dessen Segen kommen öfter (LOCK). Wirkung in sim.js
G.SCHWUR = { LOCK: 2.5, GEIST: .5, SOLD: { big: 4, boss: 10, schild: 2, wieder: 2, schuetz: 2 }, RIESE: 4, HP: 2, DMG: 2,
  FEUER: { DPS: .32, HP: .8 }, FROST: { SLOW: .7, EVERY: 5, TIME: 1.3, DMG: .85 }, STEIN: { BACK: .3, AT: .25, DMG: 1.2, STUN: .9, INT: 1.15 }, STURM: { EVERY: 4, JUMPS: 3, DMG: .6, HP: .85 }, SCHATTEN: { HP: .3, DMG: .5, TTL: 9, MAX: 5, BURG: 25 } };
G.SCHWUERE = {
  walburga: { name: 'Schwur der Wache', desc: 'Gefallene Trupps kämpfen bis zum Ende der Welle als Geister weiter.', price: 'Geister halten niemanden auf und richten nur halben Schaden an.' },
  knut: { name: 'Schwur des Geizes', desc: 'Jeder getötete Haufen bringt Gold, starke Gegner bringen mehr.', price: 'Nach den Wellen gibt es keinen Sold mehr.' },
  kunibert: { name: 'Schwur der Riesen', desc: 'Eure Trupps sind riesig: doppeltes Leben, doppelter Schaden.', price: 'Ihr dürft nur vier Trupps aufstellen.' },
  mechthild: { name: 'Schwur der Flammen', desc: 'Jeder Treffer setzt Gegner in Brand. Stirbt ein Brennender, springt das Feuer auf alle ringsum über.', price: 'Eure Trupps haben 20 % weniger Leben.' },
  isolde: { name: 'Schwur des Frostes', desc: 'Treffer verlangsamen. Jeder fünfte Treffer eines Trupps friert den Gegner ein.', price: 'Eure Trupps richten 15 % weniger Schaden an.' },
  balduin: { name: 'Schwur des Steins', desc: 'Wer eure Trupps im Nahkampf trifft, wird selbst verletzt. Hart bedrängte Trupps lassen die Erde beben und betäuben alle ringsum.', price: 'Eure Trupps greifen 15 % langsamer an.' },
  zwilling: { name: 'Schwur des Sturms', desc: 'Jeder vierte Treffer eines Trupps entlädt einen Blitz, der auf drei weitere Gegner überspringt.', price: 'Eure Trupps haben 15 % weniger Leben.' },
  namenlos: { name: 'Schwur der Schatten', desc: 'Von euch getötete Gegner stehen als Schatten auf und kämpfen kurz für euch, höchstens fünf zugleich.', price: 'Die Burg verliert sofort 25 Leben.' },
};
// Wege: Nach den Wellen NACH steht statt der Beute eine Gabelung, der gewählte Weg gilt für die nächste Welle. Wirkung in sim.js (S.weg), Bild in js/wege.js
G.WEG = { NACH: [2, 4, 7], BURG: 18, BLUT: { HP: 1.35, DMG: 1.25, GOLD: 5 }, NEBEL: { SICHT: .8, SPD: .8 }, FLUT: { MEHR: 1.2, WASSER: .35, TAL: .75 } };
G.WEGE = {
  w_ruhe:  { name: 'Ruhige Nacht', desc: 'Die Burg erhält sofort 18 Leben zurück.', price: 'Sonst geschieht nichts. Keine Beute.', kurz: 'Alles ist still.' },
  w_blut:  { name: 'Blutmond', desc: 'Nach dem Sieg: 5 Gold extra und ein Geschenk aus dem Gefolge.', price: 'Gegner haben 35 % mehr Leben und richten 25 % mehr Schaden an.', kurz: 'Gegner sind stärker, dafür winkt reiche Beute.' },
  w_nebel: { name: 'Nebel', desc: 'Gegner tasten sich voran: Sie kommen 20 % langsamer.', price: 'Alle Fernkämpfer sehen 20 % weniger weit, eure und die der Gegner.', kurz: 'Gegner kommen langsamer, Fernkämpfer sehen weniger weit.' },
  w_flut:  { name: 'Hochwasser', desc: 'Schlamm und Wasser bremsen Gegner im Tal, in Bächen am stärksten.', price: 'Es kommt ein Fünftel mehr Haufen.', kurz: 'Das Tal bremst Gegner, dafür kommen mehr.' },
};
// ziel = letzte Welle vor dem Endlos-Modus (S.ziel)
G.waveScale = (w, ziel = G.CFG.WAVES) => (1 + 0.76 * (Math.min(w, ziel) - 1)) * G.MATH.pow(G.CFG.ENDLESS.HP, Math.max(0, w - ziel));  // Leben der Gegner
G.waveDmg = (w, ziel = G.CFG.WAVES) => (1 + 0.32 * (Math.min(w, ziel) - 1)) * G.MATH.pow(G.CFG.ENDLESS.DMG, Math.max(0, w - ziel));   // Schaden der Gegner

// tier: a = alle Trupps, k = eine Klassenlinie, u = ultimativ (braucht 1 früheren Segen desselben Geists), d = Duo
G.GHOSTS = {
  balduin:  { name: 'Balduin der Unverrückbare', death: 'Ließ sich lebend ins Burgtor einmauern.' },
  isolde:   { name: 'Isolde Falkenaug', death: 'Wachte auf dem Turm, bis der Frost sie holte.' },
  knut:     { name: 'Knut der Geizige', death: 'Ließ sein Dorf verhungern und hütet noch immer die Kornkammer.' },
  mechthild:{ name: 'Mechthild die Feurige', death: 'Verbrannte ihre Burg samt Belagerern und sich selbst.' },
  kunibert: { name: 'Kunibert der Kopflose', death: 'Ritt allein hinaus. Sein Pferd kam zurück.' },
  zwilling: { name: 'Till und Tilda', death: 'Erstachen einander. Keiner weiß, wer zuerst zustach.' },
  walburga: { name: 'Walburga die Wache', death: 'Schlief vierzig Jahre nicht. Dann für immer.' },
  namenlos: { name: 'Der Namenlose', death: 'Aus allen Chroniken gekratzt.' },
};
// Weltliche Belohnungen, stapelbar. Wirkung in sim.js (count, ONCE); line = gilt für eine Klassenlinie
G.BOONS = {
  b_gold:      { rank: 'bronze', name: 'Beutel der Toten', desc: '+4 Gold.' },
  b_leben:     { rank: 'bronze', name: 'Dörrfleisch', desc: 'Alle Trupps: +3 % Leben.' },
  b_schaden:   { rank: 'bronze', name: 'Wetzsteine', desc: 'Alle Trupps: +3 % Schaden.' },
  b_ruestung:  { rank: 'bronze', name: 'Genietetes Leder', desc: 'Nahkämpfer: +1 Rüstung.' },
  b_burg:      { rank: 'bronze', name: 'Bruchsteine', desc: 'Die Burg erhält 8 Leben zurück.' },
  b_wurf:      { rank: 'bronze', name: 'Gerüchte am Feuer', desc: 'Zweimal kostenlos neu würfeln.' },
  b_trupp:     { rank: 'bronze', name: 'Versprengte', desc: 'Ein einfacher Trupp schließt sich an. Ist die Reserve voll, bleiben 3 Gold.' },
  s_gold:      { rank: 'silber', name: 'Kriegskasse', desc: '+8 Gold.' },
  s_schaden:   { rank: 'silber', line: 1, name: 'Waffenmeister', desc: 'LINIE: +8 % Schaden.' },
  s_leben:     { rank: 'silber', line: 1, name: 'Feldscher', desc: 'LINIE: +10 % Leben.' },
  s_reichweite:{ rank: 'silber', name: 'Späher', desc: 'Fernkämpfer: +0,5 Reichweite.' },
  s_burg:      { rank: 'silber', name: 'Steinmetze', desc: 'Die Burg erhält 18 Leben zurück.' },
  s_drill:     { rank: 'silber', name: 'Alter Haudegen', desc: 'Ein zufälliger Trupp der Stufe 1 steigt auf Stufe 2.' },
  s_sold:      { rank: 'silber', name: 'Zehnteintreiber', desc: '+1 Gold nach jeder Welle.' },
  s_tempo:     { rank: 'silber', name: 'Trommler', desc: 'Alle Trupps greifen 4 % schneller an.' },
};
// Händel im Endlos-Modus, stapelbar: Gewinn für euch, Fluch zugunsten der Gegner. Wirkung in sim.js
G.CURSES = {
  f_eile:   { rank: 'fluch', name: 'Gehetzte Beute', desc: '+4 Gold nach jeder Welle. Fluch: Gegner laufen 12 % schneller.' },
  f_blut:   { rank: 'fluch', name: 'Dickes Blut', desc: 'Alle Trupps: +16 % Schaden. Fluch: Gegner haben 15 % mehr Leben.' },
  f_klauen: { rank: 'fluch', name: 'Rote Klauen', desc: 'Alle Trupps: +18 % Leben. Fluch: Gegner richten 15 % mehr Schaden an.' },
  f_schar:  { rank: 'fluch', name: 'Ruf der Horde', desc: 'Ein Trupp mehr darf aufs Feld. Fluch: Jede Welle bringt 2 Haufen mehr.' },
  f_rinde:  { rank: 'fluch', name: 'Rindenhaut', desc: 'Alle Trupps greifen 12 % schneller an. Fluch: Gegner haben 3 Rüstung mehr.' },
  f_tor:    { rank: 'fluch', name: 'Morsches Tor', desc: 'Sofort 18 Gold. Fluch: Die Burg hat dauerhaft 15 Leben weniger.' },
  f_ahnen:  { rank: 'fluch', name: 'Offenes Grab', desc: 'Sofort ein zufälliger Segen der Geister. Fluch: Jeder Anführer hat 25 % mehr Leben.' },
};
G.BLESSINGS = {
  balduin_a:  { g: 'balduin', tier: 'a', name: 'Wurzeln im Stein', desc: 'Trupps, die ihren Platz halten, gewinnen alle 4 s +1 Rüstung (bis +5).' },
  balduin_k:  { g: 'balduin', tier: 'k', cls: 'wache', name: 'Kein Schritt zurück', desc: 'Schildwachen und ihre Fusionen halten 1 Haufen mehr auf und haben 40 % mehr Leben.' },
  balduin_u:  { g: 'balduin', tier: 'u', name: 'Das Tor hält', desc: 'Der erste Durchbruch jeder Welle macht die Burg 2 s unverwundbar.' },
  isolde_a:   { g: 'isolde', tier: 'a', name: 'Falkenblick', desc: 'Zusätzlich +25 % Schaden je Höhenmeter über dem Ziel.' },
  isolde_k:   { g: 'isolde', tier: 'k', cls: 'bogen', name: 'Durchschuss', desc: 'Bogenschützen und ihre Fusionen treffen ein zweites Ziel mit 45 % Schaden.' },
  isolde_u:   { g: 'isolde', tier: 'u', name: 'Überall Turm', desc: 'Alle Trupps kämpfen, als stünden sie einen Meter höher: +15 % Reichweite und mehr Schaden.' },
  knut_a:     { g: 'knut', tier: 'a', name: 'Zins und Zinseszins', desc: 'Nach jeder Welle +1 Gold je 3 gespartes Gold (bis +6).' },
  knut_k:     { g: 'knut', tier: 'k', cls: 'assa', name: 'Leichenfledderei', desc: 'Tötungen durch Assassinen und ihre Fusionen bringen zu 60 % Gold.' },
  knut_u:     { g: 'knut', tier: 'u', name: 'Gold ist Macht', desc: '+2 % Schaden je Gold im Beutel (bis +40 %).' },
  mechthild_a:{ g: 'mechthild', tier: 'a', name: 'Funkenflug', desc: 'Treffer entzünden zu 30 %.' },
  mechthild_k:{ g: 'mechthild', tier: 'k', cls: 'alch', name: 'Beide Hände voll', desc: 'Alchemisten und ihre Fusionen handeln doppelt.' },
  mechthild_u:{ g: 'mechthild', tier: 'u', name: 'Scheiterhaufen', desc: 'Brennende Gegner explodieren beim Tod.' },
  kunibert_a: { g: 'kunibert', tier: 'a', name: 'Allein schaff ich das', desc: '−20 % Leben, +30 % Schaden.' },
  kunibert_k: { g: 'kunibert', tier: 'k', cls: 'speer', name: 'Sturmangriff', desc: 'Jeder 3. Angriff von Speerträgern und ihren Fusionen stößt 5 Felder weit und wirft zurück.' },
  kunibert_u: { g: 'kunibert', tier: 'u', name: 'Kopflos weiter', desc: 'Gefallene Trupps kämpfen noch 4 s unverwundbar weiter.' },
  zwilling_a: { g: 'zwilling', tier: 'a', name: 'Doppeltes Erbe', desc: '20 % Chance, beim Anheuern eines Trupps auf Stufe 1 eine Kopie geschenkt zu bekommen.' },
  zwilling_k: { g: 'zwilling', tier: 'k', cls: 'glocke', name: 'Zwillingsglocken', desc: 'Glöckner und ihre Fusionen handeln doppelt.' },
  zwilling_u: { g: 'zwilling', tier: 'u', name: 'Geteiltes Blut', desc: 'Beim Verschmelzen kehrt einer der beiden Trupps auf Stufe 1 in die Reserve zurück.' },
  walburga_a: { g: 'walburga', tier: 'a', name: 'Letzter Atem', desc: 'Fällt ein Trupp, heilt er alle Trupps ringsum um 50 %.' },
  walburga_k: { g: 'walburga', tier: 'k', cls: 'toten', name: 'Unruhige Erde', desc: 'Beschworene haben 80 % mehr Leben und Schaden.' },
  walburga_u: { g: 'walburga', tier: 'u', name: 'Noch nicht', desc: 'Der erste gefallene Trupp jeder Welle steht mit vollem Leben wieder auf.' },
  namenlos_a: { g: 'namenlos', tier: 'a', name: 'Blutpakt', curse: 1, desc: '+30 % Schaden. Fluch: Die Burg verliert 20 Leben.' },
  namenlos_k: { g: 'namenlos', tier: 'k', name: 'Der Auserwählte', curse: 1, desc: 'Eure häufigste Klasse wird riesig: +50 % Leben, +25 % Schaden. Fluch: Eine andere Klasse ist nicht mehr anzuheuern.' },
  namenlos_u: { g: 'namenlos', tier: 'u', name: 'Geteilter Fluch', desc: 'Gegner haben 12 % weniger Leben und Schaden.' },
  duo_gold:   { g: 'mechthild', duo: ['mechthild', 'knut'], tier: 'd', name: 'Geschmolzenes Gold', desc: 'Brennende Gegner hinterlassen beim Tod zu 50 % Gold.' },
  duo_gefecht:{ g: 'balduin', duo: ['balduin', 'kunibert'], tier: 'd', name: 'Letztes Gefecht', desc: 'Fällt ein Trupp unter 30 % Leben, ist er einmal pro Welle 2 s unverwundbar.' },
  duo_grab:   { g: 'walburga', duo: ['walburga', 'zwilling'], tier: 'd', name: 'Doppeltes Begräbnis', desc: 'Jeder gefallene Trupp lässt zwei Wiedergänger zurück.' },
};

// Bosskämpfe am Ende der drei Heere (Regeln in kampf-neu.js). AT: ab diesem Anteil Leben beginnt die zweite Phase.
// RUF: Sekunden Ankündigung, solange steht der Anführer still. ZAHL: Gerufene oder Erweckte
G.BOSS = {
  AT: .5,
  leitwolf: { RUF: 2.6, ZAHL: 4, text: 'Die Graue Mutter ruft ihr Rudel!' },
  koenig: { RUF: 3, ZAHL: 4, LEBEN: .5, text: 'Der Hirschkönig weckt die Gefallenen!' },
  hauptmann: { RUF: 2.4, ZAHL: 2, R: 6, DAUER: 5, SCHUTZ: .55, text: 'Schilde hoch! Der Hauptmann befiehlt den Wall!' }, // ZAHL: so viele Söldner stehen mindestens bei ihm
};
// Befehle der Kommandanten während der Welle. CD: Abklingzeit in Sekunden, R: Radius
// Pfeilhagel: nach VOR Sekunden SALVEN über DAUER Sekunden, je Salve DMG (wächst mit dem Leben der Gegner). Schildwall: Trupps darin nehmen SCHUTZ weniger Schaden
G.BEFEHLE = {
  pfeile: { name: 'Pfeilhagel', bild: 'w-reichweite', desc: 'Pfeile gehen auf die gewählte Stelle nieder.', CD: 25, R: 2.6, VOR: .9, DAUER: 2.4, SALVEN: 6, DMG: 11 },
  schild: { name: 'Schildwall', bild: 'w-haelt', desc: 'Trupps an der gewählten Stelle nehmen kurz viel weniger Schaden.', CD: 30, R: 3, VOR: 0, DAUER: 6, SCHUTZ: .4 },
};
