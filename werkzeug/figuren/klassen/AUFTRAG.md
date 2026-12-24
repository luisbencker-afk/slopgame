# Eine Figur im Stil der Schildwache bauen

**Stil:** gedrungene Tabletop-Miniatur, düstere Fantasy im Geist von Diablo/WoW. Großer Kopf, breite Schultern, übergroße Hände und Waffe, kurze Beine. Geschwärztes Metall mit blanken Kanten, Bronze, etwas Kupferrot, dunkler Stoff. Tiefe Rillen, Nieten, Falten, Kerben. Keine glatten Kugeln und Röhren, kein Comic, keine Kopie bekannter Figuren oder Marken.
**Wichtigstes Maß:** Die Klasse muss am Schattenriss erkennbar sein, auch wenn der Mann im Spiel nur 25 Pixel hoch ist. Also eine große, eindeutige Waffe oder ein Gerät und eine eigene Kopfform. Nicht die Schildwache mit anderem Hut: Höchstens ein Drittel der Teile wird unverändert übernommen.
**Idee der Figur** (Rolle, Gerät, Farben) aus `prototyp/js/data.js` und Luis' Modell in `prototyp/js/models-units.js` / `models-foes.js`. Diese Dateien nicht ändern.

**Düster bleiben:** Jede Figur, auch Mönch oder Imker, trägt geschwärztes, zerbeultes Metall an mindestens einem Drittel der Fläche, dazu Dornen, Schädel oder Ketten als Zeichen des Kriegs. Große matte Flächen brauchen Risse, Nähte, Brandlöcher, ausgefranste Kanten. Kein freundliches Gesicht, keine sauberen Kleider, nichts, was nach Märchenbuch oder Spielzeug aussieht. Helle Flächen nur klein als Blickpunkt.

## So fein wie nötig, nicht feiner
Im Spiel ist die Figur auf Karten wenige hundert Bildpunkte hoch, im Feld rund 25. Jedes Detail muss bei 300 Bildpunkten Höhe noch lesbar sein, sonst weglassen. Lieber wenige große, kräftige Formen als viel Kleinkram:
- keine Ketten, Zotteln, Nieten oder Riemen dünner als 0,03 (Figur ist 2,7 hoch); Fell als wenige breite, spitze Büschel
- höchstens 20 Teile, Schrittweiten nicht unter .008, Endfassung mit `form.py 1.3`
- zwei Überarbeitungsrunden reichen; Schlussbild 800x960, Güte 16
- Prüfbild: das Schlussbild auf 300 und auf 40 Bildpunkte Höhe verkleinert ansehen
Grenzen fürs Spiel: Kartenfassung 14.000 Dreiecke statt 26.000, die übrigen wie unten.

## Aufbau
Nur `werkzeug/figuren/klassen/<name>.py` schreiben (Name = Schlüssel in data.js, Fusionen `a+b`). Die Datei läuft im Namensraum von `form.py`: alle Helfer (`cap`, `box`, `ell`, `tube`, `bez`, `su`, `ss`, `rot`, `noise`, `narben`, `hammer`, `schaedel` …) und Teile stehen bereit. z oben, Blick nach -y, Höhe etwa 2,7, rechte Hand x<0 bei `HR`, linke x>0 bei `HL`.
Sie definiert Feldfunktionen und `T={teil:(funktion, grenzen, schrittweite, werkstoff)}`. Werkstoffe: Metall silber bronze kupfer dunkel; matt stoff (dunkelgrau) rot (roter Stoff) leder fell knochen haut holz; glut (leuchtendes Glas, Flamme), stroh (Geflecht, Seil), eiche (braunes Holz), glas (dunkelgrün), Stoff in Klassenfarbe: gruen, violett, blau (Rot vor allem für Gegner); fels nur für `sockel`. Knochen, Fell, Leder und Stoff nie als Metall ausgeben. Große Flächen sollen sich im Grauwert klar unterscheiden. Vorbild für Dichte und Tricks: `form.py`.
Nach der Zeile `# --- BLENDER ---` stehen nur Angaben für Blender; dort sind keine Helfer aus form.py da, in Funktionen aber `e(a,b,t)`, `S`=sin, `tau`, `math`, `o3`:
- `AN` Teil → Knochen (huefte rumpf kopf armR handR armL beinR beinL mantel; `arm`/`hand`/`bein` teilen links/rechts selbst). Jedes neue Teil braucht einen Eintrag.
- `GEW` Anteil an den Dreiecken, `KLEIN` Teile, die in der groben Fassung fehlen
- `KNOCHEN` zusätzliche Knochen `name=((x,y,z),'eltern')`, `HIEB(t)` Angriff (t 0..1, Knochen → ((Drehung x,y,z in Grad),(Versatz))), `CLIPS` `Name=(Bilder,f)` ersetzt Stehen/Laufen/Angriff
- Vierbeiner: je Bein ein Teil und ein Knochen, eigene `CLIPS`. Der Angriff muss zur Waffe passen (Bogen spannen, Flasche werfen, Glocke schlagen).

Helfer aus `_helfer.py` stehen auch bereit (zotten, straehne, griffhand, achse, eint …).
**Damit es das Verkleinern übersteht** (Erfahrung vom Plünderer): Augen und Gesicht übergroß und tief schneiden, Augen als eigene Fläche in glut oder als tiefe schwarze Höhle; sonst wird das Gesicht zu Matsch. Große ruhige Metallflächen mit klaren Kanten statt Hammerschlag. Platten und Tücher mindestens 0,04 dick. Kein Feld darf großflächig genau 0 sein. In der Ausgabe von `spiel.py` und `feld.py` die Zeile „Dreiecke“ prüfen. `python3 $F/klassen/pruef.py` meldet abgeschnittene Teile.

## Rechnen
Jede Figur in einem eigenen Ordner außerhalb des Repos. `W` = dieser Ordner, `F` = /home/user/slopgame/werkzeug/figuren, `export FIGUR=<name>`. Der Rechner hat vier Kerne für alle: **jeden** Python-Aufruf mit `$F/platz.sh` starten, im Hintergrund, mit Ausgabe in eine Datei. Keine fremden Prozesse beenden.
1. `cd $W; $F/platz.sh python3 $F/form.py 1.6` (grob beim Entwerfen, am Ende `1.3`; einzelne Teile: `form.py 1.6 kopf,bogen`). `LEER` heißt: Teil liegt außerhalb der Grenzen. Stößt ein Teil an seine Grenzen, ist es abgeschnitten.
2. `$F/platz.sh python3 $F/bild.py $W/bild 640 760 12 -14,9,7.9,1.33 40,12,7.9,1.33` und die Bilder **ansehen**. Erst Schattenriss, dann Formen, dann Details.
3. Erst nach Freigabe: `spiel.py $W/<name> 14000 1024`, `schluss.py $W/<name> 1024 1024`, dann `feld.py $W/<name>-hauptmann 5900 .017 <verdeckte Teile> 1024`, `feld.py $W/<name>-trupp 2900 .024 <verdeckte Teile> 512`, `feld.py $W/<name>-fern 1300 .03 <verdeckte und winzige Teile> 256`.

Grenzen: Karte höchstens 14.000 Dreiecke, Hauptmann 6.000, Trupp 3.000, Ferne 1.300.
5. `klein.py` verkleinert die fertigen `.glb` (Aufruf steht oben in der Datei). Gegner brauchen keine Hauptmann-Fassung, außer den Großen (`koloss koenig leitwolf hauptmann`), die sind einzeln und dürfen im Feld 6.000 haben. Ziel: höchstens 1,5 MB je Figur.

Nicht anfassen: `form.py`, `spiel.py`, `feld.py`, `bild.py`, alles unter `prototyp/`. Fehlt im Baukasten etwas, melden. Nicht committen, nicht pushen.
