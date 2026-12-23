// Angriffstexte für die Tooltips. Zahlen kommen aus den aktuellen Werten (s = S.stats), nicht aus festen Texten.
// art: Angriffsart, how: was bei einem Angriff passiert, good/bad: wofür der Trupp taugt und wofür nicht
{
const n = x => Math.round(x).toLocaleString('de-DE'), one = s => `${n(s.dmg)} Schaden`;
const HIEB = s => `Hiebe gegen einen Haufen: ${one(s)}.`, PFEIL = s => `Pfeile auf einen Haufen: ${one(s)}.`;
const STICH = s => `Stiche durch eine ganze Linie: je ${one(s)}, gegen Große ${n(s.dmg * 1.8)}.`;
const A = (art, how, good, bad) => ({ art, how, good, bad });
const fly = 'Fliegende';
G.TIPS = {
  wache: A('Nahkampf', HIEB, 'Gegner aufhalten', 'Schaden, ' + fly),
  bogen: A('Fernkampf', PFEIL, fly + ', Anhöhen', 'Gegner im Nahkampf'),
  assa: A('Sprungangriff', s => `Dolchhiebe: ${one(s)}, der erste nach dem Sprung ${n(s.dmg * 2)}.`, 'Schützen in der Hinterreihe', fly + ', lange Kämpfe'),
  speer: A('Nahkampf, Linie', STICH, 'Große, dichte Reihen', fly),
  alch: A('Fernkampf, Fläche', s => `Brandflasche: ${one(s)} im Umkreis, dazu 3 Sekunden Feuer mit ${n(s.dmg * .35)} je Sekunde.`, 'Dichte Gruppen', 'Gegner im Nahkampf'),
  glocke: A('Unterstützung', s => `Greift nicht an. Jeder Schlag heilt alle Trupps ringsum um ${n(s.dmg * 1.2)} und beschleunigt sie.`, 'Mitten in euren Trupps', 'Allein gestellt'),
  imker: A('Fernkampf, Dauerschaden', s => `Bienenschwarm: ${n(s.dmg)} Schaden je Sekunde, mehrere Schwärme wirken zugleich.`, 'Viele Gegner nacheinander', 'Gegner im Nahkampf'),
  toten: A('Nahkampf, Beschwörer', s => `Schaufelhiebe: ${one(s)}. Wiedergänger kämpfen mit.`, 'Lange Kämpfe mit vielen Toten', 'Einzelne Große, ' + fly),

  'wache+bogen': A('Fernkampf mit Deckung', PFEIL, 'Schützen schützen, ' + fly, 'Gruppenschaden'),
  'wache+assa': A('Nahkampf, Konter', s => `Hiebe: ${one(s)}. Jeder dritte Treffer gegen ihn wird pariert und kostet den Angreifer ${n(s.dmg * 3)}.`, 'Viele schnelle Angreifer', fly),
  'wache+speer': A('Nahkampf, Linie', s => STICH(s) + ' Wer hineinläuft, spießt sich zusätzlich auf.', 'Schnelle und große Gegner', fly),
  'wache+alch': A('Nahkampf, Feuer', s => `Hiebe: ${one(s)}, dazu 2 Sekunden Feuer mit ${n(s.dmg * .3)} je Sekunde. Pech brennt im Umkreis.`, 'Umzingelt sein', fly),
  'wache+glocke': A('Nahkampf, Betäubung', s => `Hiebe: ${one(s)}. Wird er getroffen, betäubt der Klang alle ringsum und macht ${n(s.dmg * .9)} Schaden.`, 'Umzingelt sein', fly),
  'wache+imker': A('Nahkampf, Konter', s => `Hiebe: ${one(s)}. Treffer lassen Hornissen frei: ${n(s.dmg * .55)} Schaden je Sekunde.`, 'Viele Angreifer', fly),
  'wache+toten': A('Nahkampf', s => `${HIEB(s)} Bei der Rückkehr aus dem Grab ${n(s.dmg * 2)} im Umkreis.`, 'Aussichtslose Stellungen', fly),
  'bogen+assa': A('Fernkampf mit Sprung', s => `${PFEIL(s)} Nach einem Todesschuss springt er hin: ${n(s.dmg * .8)} im Umkreis.`, 'Geschwächte Gegner', 'Zähe Einzelgegner'),
  'bogen+speer': A('Fernkampf, Linie', s => `Bolzen durch eine ganze Linie: je ${one(s)}, gegen Große ${n(s.dmg * 1.5)}.`, 'Große, lange Reihen', 'Schnelle einzelne Gegner'),
  'bogen+alch': A('Fernkampf, Fläche', s => `Explosion: ${one(s)} im Umkreis, dazu 3 Sekunden Feuer mit ${n(s.dmg * .3)} je Sekunde.`, 'Dichte Gruppen', 'Gegner im Nahkampf'),
  'bogen+glocke': A('Fernkampf, Kette', s => `Pfeil: ${one(s)}, springt bis zu 4-mal weiter, zuletzt mit ${n(s.dmg * 2.6)}.`, 'Gruppen', 'Einzelne Gegner'),
  'bogen+imker': A('Fernkampf, Verstärker', s => `${PFEIL(s)} Das Ziel ist 5 Sekunden markiert.`, 'Große, zusammen mit starken Trupps', 'Allein gestellt'),
  'bogen+toten': A('Fernkampf, Seelen', s => `${PFEIL(s)} Jede gefangene Seele wird ein Geisterpfeil mit ${n(s.dmg * .7)}.`, 'Viele schwache Gegner', 'Einzelne Große'),
  'assa+speer': A('Sprungangriff, Fläche', s => `Einschlag: mindestens ${n(s.dmg * 1.2)} im Umkreis und kurze Betäubung, danach Stiche mit ${n(s.dmg)}.`, 'Von Anhöhen, gegen Gruppen', fly),
  'assa+alch': A('Sprungangriff, Gift', s => `Hiebe: ${one(s)}, dazu 5 Sekunden Gift mit ${n(s.dmg * .6)} je Sekunde.`, 'Dichte Gruppen', fly),
  'assa+glocke': A('Sprungangriff', s => `Sehr schnelle Hiebe: ${one(s)}. Mitternacht wirkt auf dem ganzen Feld.`, 'Geschwächte Gegner', 'Große, ' + fly),
  'assa+imker': A('Sprungangriff', s => `Rasend schnelle Stiche: ${one(s)}, der zehnte ${n(s.dmg * 14)}.`, 'Zähe Einzelgegner', 'Viele schwache Gegner, ' + fly),
  'assa+toten': A('Sprungangriff, Beschwörer', s => `Dolchhiebe: ${one(s)}. Tötet er, kämpft der Schatten des Opfers für euch.`, 'Lange Kämpfe', fly),
  'speer+alch': A('Fernkampf, Kette', s => `Kettenblitz: ${one(s)}, trifft bis zu 6 Gegner und lähmt sie kurz.`, 'Gruppen, ' + fly, 'Weit entfernte Gegner'),
  'speer+glocke': A('Unterstützung mit Angriff', s => `Lässt seine Reihe zusätzlich angreifen und heilt sie um ${n(s.dmg * .6)}. Eigener Stich: ${n(s.dmg * 1.4)}.`, 'Starke Trupps in derselben Reihe', 'Allein gestellt'),
  'speer+imker': A('Nahkampf, Linie', STICH, 'Gruppen festhalten', fly),
  'speer+toten': A('Nahkampf, Linie', s => STICH(s) + ' Tote werden zu Knochenwällen.', 'Wege versperren, Große', fly),
  'alch+glocke': A('Unterstützung, Fläche', s => `Zeitwelle ringsum: ${one(s)} an allen Gegnern, die danach viel langsamer laufen.`, 'Mitten in der Frontlinie', 'Weit hinten'),
  'alch+imker': A('Fernkampf, Fläche', s => `Dampfwolke: ${one(s)} im Umkreis und 2 Sekunden Wahn.`, 'Dichte Gruppen', 'Einzelne Große'),
  'alch+toten': A('Nahkampf, Beschwörer', s => `${HIEB(s)} Der Koloss schlägt im Umkreis zu.`, 'Lange Kämpfe mit vielen Toten', fly),
  'glocke+imker': A('Unterstützung, Dauerschaden', s => `Drei Schwärme auf drei Ziele: je ${n(s.dmg)} Schaden je Sekunde.`, 'Mit Imkern und Beschwörern', 'Allein gestellt'),
  'glocke+toten': A('Unterstützung, Fläche', s => `Jeder Schlag heilt Trupps ringsum um ${n(s.dmg * 1.6)} und trifft Gegner mit ${n(s.dmg)}.`, 'Verlustreiche Kämpfe', 'Allein gestellt'),
  'imker+toten': A('Fernkampf, Dauerschaden', s => `Mottenschwärme: je ${n(s.dmg)} Schaden je Sekunde auf mehrere Ziele.`, 'Viele schwache Gegner', 'Einzelne Große'),
};
}
