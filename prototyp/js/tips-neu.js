// Angriffstexte für Fallensteller, Rattenfänger, Laternenträger und ihre Fusionen. Aufbau wie in js/tips.js, Zahlen aus den aktuellen Werten (s = S.stats)
{
const n = x => Math.round(x).toLocaleString('de-DE'), one = s => `${n(s.dmg)} Schaden`, fly = 'Fliegende';
const A = (art, how, good, bad) => ({ art, how, good, bad });
Object.assign(G.TIPS, {
  falle: A('Fallen', s => `Fangeisen: ${n(s.dmg * 2.6)} Schaden und kurz festgehalten, Umstehende ${n(s.dmg * 1.1)}.`, 'Wege, viele Gegner zu Fuß', fly + ', Angriffe auf ihn selbst'),
  floete: A('Unterstützung, Locken', s => `Lockt bis zu 3 Gegner, je Stufe einen mehr. Seine Ratten beißen sie für ${n(s.dmg * 1.6)}.`, 'Einzelne vom Weg holen, Zeit gewinnen', 'Große'),
  licht: A('Unterstützung, Licht', s => `Beleuchtet alle in Reichweite: ${one(s)} je Aufleuchten, nachts doppelt.`, 'Neben starken Schützen, nachts', 'Allein gestellt'),

  'wache+falle': A('Nahkampf, Grube', s => `Hiebe gegen einen Haufen: ${one(s)}. Der Sturz in die Grube kostet ${n(s.dmg * 1.6)}.`, 'Gegner aufhalten', fly),
  'bogen+falle': A('Fernkampf, Fallen', s => `Bolzen: ${one(s)}. Jeder Stolperdraht löst drei Schüsse mit je ${n(s.dmg * 1.15)} aus.`, 'Lange Wellen auf einem Weg', 'Gegner im Nahkampf'),
  'assa+falle': A('Sprungangriff', s => `Dolchhiebe: ${one(s)}, auf Hängende ${n(s.dmg * 3)}.`, 'Schützen in der Hinterreihe', fly + ', lange Kämpfe'),
  'speer+falle': A('Nahkampf, Fallen', s => `Stiche durch eine Linie: je ${one(s)}. Pfähle: ${n(s.dmg * .9)}, gegen Große ${n(s.dmg * 2.6)}.`, 'Große, enge Wege', fly),
  'alch+falle': A('Fallen, Fläche', s => `Pulverfass: ${n(s.dmg * 2.3)} Schaden im Umkreis, dazu 2 Sekunden Feuer.`, 'Dichte Gruppen auf dem Weg', fly),
  'glocke+falle': A('Unterstützung, Fallen', s => `Fangeisen: ${n(s.dmg * 2.6)} Schaden. Jede ausgelöste Falle heilt alle Trupps um ${n(s.dmg * .55)}.`, 'Mit anderen Fallenlegern', 'Wellen aus Fliegenden'),
  'imker+falle': A('Fallen, Dauerschaden', s => `Jedes Nest hält drei Ausbrüche. Wespen: ${n(s.dmg)} Schaden je Sekunde auf bis zu 6 Gegner.`, 'Gruppen auf dem Weg', 'Wellen aus Fliegenden'),
  'toten+falle': A('Nahkampf, Fallen', s => `Hiebe gegen einen Haufen: ${one(s)}. Hände aus dem Grab: ${n(s.dmg * .55)} und kurz festgehalten.`, 'Lange Kämpfe mit vielen Toten', fly),

  'wache+floete': A('Nahkampf, Spott', s => `Hiebe gegen einen Haufen: ${one(s)}. Spottet etwa alle 5 Sekunden.`, 'Schützen und Schwache decken', fly),
  'bogen+floete': A('Fernkampf, Locken', s => `Pfeil: ${one(s)}, die Herbeigelockten ${n(s.dmg * .5)}.`, 'Vorbereitung für Flächenschaden', 'Einzelne Große'),
  'assa+floete': A('Sprungangriff, Gift', s => `Hiebe: ${one(s)}, dazu Gift mit bis zu ${n(s.dmg * .8)} je Sekunde.`, 'Zähe Einzelgegner', 'Große Gruppen'),
  'speer+floete': A('Nahkampf, Linie', s => `Stiche durch eine Linie: je ${one(s)}, gegen Tanzende ${n(s.dmg * 1.6)}, gegen Große ${n(s.dmg * 1.8)}.`, 'Verstreute Gegner', fly),
  'alch+floete': A('Fernkampf, Schlaf', s => `Mohnrauch: ${n(s.dmg * .8)} Schaden im Umkreis, danach schlafen die Getroffenen.`, 'Mit harten Einzelschlägen', 'Große'),
  'glocke+floete': A('Unterstützung', s => `Greift nicht an. Jeder Takt heilt Trupps ringsum um ${n(s.dmg * .5)} und treibt sie immer schneller an.`, 'Geschützt hinter der Front', 'In der vordersten Reihe'),
  'imker+floete': A('Fernkampf, Fläche', s => `Rattenflut: ${one(s)} im Umkreis, dazu Bisse mit ${n(s.dmg * .6)} je Sekunde.`, 'Gepanzerte', fly),
  'toten+floete': A('Nahkampf, Beschwörer', s => `Hiebe gegen einen Haufen: ${one(s)}. Der Totentanz trifft viermal mit ${n(s.dmg * .5)}.`, 'Dichte Gruppen, viele Tote', 'Einzelne Große, ' + fly),

  'wache+licht': A('Nahkampf, Lichtstrahl', s => `Hiebe gegen einen Haufen: ${one(s)}. Der kreisende Strahl trifft mit ${n(s.dmg * .8)}.`, 'Umzingelt sein, nachts', 'Weit entfernte Gegner'),
  'bogen+licht': A('Fernkampf', s => `Pfeil: ${one(s)}. Sternschnuppe: ${n(s.dmg * 2.4)} im Umkreis.`, fly + ', nachts', 'Gegner im Nahkampf'),
  'assa+licht': A('Sprungangriff', s => `Hiebe: ${one(s)}, gegen Beleuchtete ${n(s.dmg * 2)}.`, 'Neben anderen Lichtträgern', 'Zähe Einzelgegner'),
  'speer+licht': A('Fernkampf, Linie', s => `Strahl durch eine ganze Reihe: je ${one(s)}, dazu Feuer mit ${n(s.dmg * .3)} je Sekunde.`, 'Lange Reihen, nachts', 'Verstreute Gegner'),
  'alch+licht': A('Fernkampf, Fläche', s => `Rakete: ${one(s)} im Umkreis, danach vier Ladungen mit je ${n(s.dmg * .5)}.`, 'Dichte Gruppen', 'Einzelne Gegner'),
  'glocke+licht': A('Unterstützung', s => `Greift nicht an. Jeder Ruf heilt alle Trupps um ${n(s.dmg)} und schützt sie.`, 'Große Heere, nachts', 'Allein gestellt'),
  'imker+licht': A('Fernkampf, Ladung', s => `Schwarm: ${n(s.dmg * .5)} Schaden. Fünf Glühwürmchen platzen zusammen für ${n(s.dmg * 3.1)} im Umkreis.`, 'Zähe Gegner in einer Gruppe', 'Schwache einzelne Gegner'),
  'toten+licht': A('Unterstützung, Licht', s => `Jeder Tod in seiner Nähe heilt drei Trupps um ${n(s.dmg * 1.7)}. Sein Licht trifft mit ${n(s.dmg * .8)}.`, 'Kämpfe mit vielen Toten', 'Einzelne Große'),

  'falle+floete': A('Fernkampf, Fäden', s => `Übernimmt Gegner und trifft sie mit ${n(s.dmg * .6)}. Große trifft er mit ${n(s.dmg * 1.8)}.`, 'Starke einzelne Gegner', 'Viele schwache Gegner'),
  'falle+licht': A('Fernkampf, Fläche', s => `Käfig: ${one(s)} an allen darin.`, 'Mit starken Schützen', 'Verstreute Gegner'),
  'floete+licht': A('Unterstützung, Schlafwandel', s => `Schickt mehrere Gegner zurück und trifft sie mit ${n(s.dmg * .6)}. Große trifft er mit ${n(s.dmg * 1.5)}.`, 'Durchgebrochene Gegner', 'Große'),
});
}
