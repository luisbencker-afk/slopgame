# Eine Figur im Stil der Schildwache bauen

**Stil:** gedrungene Tabletop-Miniatur, düstere Fantasy im Geist von Diablo/WoW. Großer Kopf, breite Schultern, übergroße Hände und Waffe, kurze Beine. Geschwärztes Metall mit blanken Kanten, Bronze, etwas Kupferrot, dunkler Stoff. Tiefe Rillen, Nieten, Falten, Kerben. Keine glatten Kugeln und Röhren, kein Comic, keine Kopie bekannter Figuren oder Marken.
**Wichtigstes Maß:** Die Klasse muss am Schattenriss erkennbar sein, auch wenn der Mann im Spiel nur 25 Pixel hoch ist. Also eine große, eindeutige Waffe oder ein Gerät und eine eigene Kopfform. Nicht die Schildwache mit anderem Hut: Höchstens ein Drittel der Teile wird unverändert übernommen.
**Idee der Figur** (Rolle, Gerät, Farben) aus `prototyp/js/data.js` und Luis' Modell in `prototyp/js/models-units.js` / `models-foes.js`. Diese Dateien nicht ändern.

## Aufbau
Nur `werkzeug/figuren/klassen/<name>.py` schreiben (Name = Schlüssel in data.js, Fusionen `a+b`). Die Datei läuft im Namensraum von `form.py`: alle Helfer (`cap`, `box`, `ell`, `tube`, `bez`, `su`, `ss`, `rot`, `noise`, `narben`, `hammer`, `schaedel` …) und Teile stehen bereit. z oben, Blick nach -y, Höhe etwa 2,7, rechte Hand x<0 bei `HR`, linke x>0 bei `HL`.
Sie definiert Feldfunktionen und `T={teil:(funktion, grenzen, schrittweite, werkstoff)}`. Werkstoffe: silber bronze kupfer stoff holz dunkel (fels nur für `sockel`). Vorbild für Dichte und Tricks: `form.py`.
Nach der Zeile `# --- BLENDER ---` stehen nur Angaben für Blender; dort sind keine Helfer aus form.py da, in Funktionen aber `e(a,b,t)`, `S`=sin, `tau`, `math`, `o3`:
- `AN` Teil → Knochen (huefte rumpf kopf armR handR armL beinR beinL mantel; `arm`/`hand`/`bein` teilen links/rechts selbst). Jedes neue Teil braucht einen Eintrag.
- `GEW` Anteil an den Dreiecken, `KLEIN` Teile, die in der groben Fassung fehlen
- `KNOCHEN` zusätzliche Knochen `name=((x,y,z),'eltern')`, `HIEB(t)` Angriff (t 0..1, Knochen → ((Drehung x,y,z in Grad),(Versatz))), `CLIPS` `Name=(Bilder,f)` ersetzt Stehen/Laufen/Angriff
- Vierbeiner: je Bein ein Teil und ein Knochen, eigene `CLIPS`. Der Angriff muss zur Waffe passen (Bogen spannen, Flasche werfen, Glocke schlagen).

## Rechnen
Jede Figur in einem eigenen Ordner außerhalb des Repos. `W` = dieser Ordner, `F` = /home/user/slopgame/werkzeug/figuren, `export FIGUR=<name>`. Der Rechner hat vier Kerne für alle: **jeden** Python-Aufruf mit `$F/platz.sh` starten, im Hintergrund, mit Ausgabe in eine Datei. Keine fremden Prozesse beenden.
1. `cd $W; $F/platz.sh python3 $F/form.py 1.6` (grob beim Entwerfen, am Ende `1`; einzelne Teile: `form.py 1.6 kopf,bogen`). `LEER` heißt: Teil liegt außerhalb der Grenzen. Stößt ein Teil an seine Grenzen, ist es abgeschnitten.
2. `$F/platz.sh python3 $F/bild.py $W/bild 640 760 12 -14,9,7.9,1.33 40,12,7.9,1.33` und die Bilder **ansehen**. Mindestens drei Runden verbessern: Schattenriss, dann Formen, dann Details.
3. Erst nach Freigabe: `spiel.py $W/<name> 26000 2048`, `schluss.py $W/<name> 1024 1024`, dann `feld.py $W/<name>-hauptmann 5900 .017 <verdeckte Teile> 1024`, `feld.py $W/<name>-trupp 2900 .024 <verdeckte Teile> 512`, `feld.py $W/<name>-fern 1300 .03 <verdeckte und winzige Teile> 256`.

Grenzen: fein höchstens 26.000 Dreiecke, Hauptmann 6.000, Trupp 3.000, Ferne 1.300.
Nicht anfassen: `form.py`, `spiel.py`, `feld.py`, `bild.py`, alles unter `prototyp/`. Fehlt im Baukasten etwas, melden. Nicht committen, nicht pushen.
