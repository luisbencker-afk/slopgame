# Miniaturen bauen
Gedrungene Metallfiguren im Skript geformt (Python, `pip install bpy scikit-image scipy`). Alle Befehle in diesem Ordner ausführen.

1. `python3 form.py 1` rechnet die Formen (`teile.npz`). Erste Zahl: gröber (1.5) oder feiner (.85). Zweite Angabe: nur einzelne Teile, z. B. `python3 form.py 1 helm,horn`.
2. `python3 bild.py probe 640 760 12 -14,9,7.9,1.33` rendert ein Bild: Name, Größe, Güte, dann je Kamera Drehung, Höhe, Abstand, Blickhöhe.
3. `python3 spiel.py $PWD/schildwache 26000 2048`, danach `python3 schluss.py $PWD/schildwache 1024 1024`: feine Fassung für Karten, mit gebackenen Farben, Normalen, Knochen und Bewegungen.
4. Fassungen fürs Schlachtfeld (Platten verschmolzen, Verdecktes entfernt, eigenes kleines Bild). Ohne sie verkleinert das Spiel selbst, und dünne Platten zerreißen:
   - Hauptmann: `python3 feld.py $PWD/schildwache-hauptmann 5900 .017 kette,bein 1024`
   - Mannschaft: `python3 feld.py $PWD/schildwache-trupp 2900 .024 kette,bein 512`
   - Ferne: `python3 feld.py $PWD/schildwache-fern 1300 .03 kette,bein,zier,tuch,beschlag 256`
5. Die `.glb` nach `prototyp/assets/figuren/` kopieren und in `liste.json` eintragen.

Eine neue Figur entsteht durch andere Teilfunktionen in `form.py`; jedes Teil steht mit Grenzen, Schrittweite und Werkstoff in der Tabelle `T`, sein Knochen in `spiel.py` (`an`).

## Fusionen
Fusionen werden nicht neu geformt, sondern aus den Teilen der fertigen Klassen zusammengesetzt. `fusionen.py` ist der Bauplan (Körper, Kopf, Waffe, Rücken, Farbtausch), `kombi.py <Ordner der Klassen> <Zielordner> <a+b>` setzt die Teile zusammen und erzeugt die Angaben für Knochen und Bewegungen. Danach laufen dieselben Schritte wie bei jeder Figur mit `FIGUR=fus_<a>_<b>`.

## Heere der Schauplätze
Winter `witwe frostg luchs`, Sumpf `hydra leiche unke`, Ruinen `mauerlos steinw priester brocken`. Ihre gemeinsamen Formen (Eiszapfen, Quader, Krallenhand, Ketten, Schulterplatten …) stehen in `klassen/_gestalt.py`. Eigene Werkstoffe in `bild.py`: `eis`, `licht` (kaltes Augenlicht), `pelz` (helles Fell), `stein`, `moor` (nasse Haut).
Anführer mit `spiel.py … 11500 1024` und Hauptmann-Fassung, die übrigen mit Mannschaft; dann `klein.py` mit `896 384` (Karte), `512 256` (Feld), `256 128` (Ferne), damit jede Figur unter 1,5 MB bleibt.

## Der letzte Gegner
`klassen/eberhart.py` ist Eberhart mit Geweih (zweite Gestalt), `klassen/schemen.py` dieselbe Figur ohne Geweih (erste Gestalt). Gebaut wie die Anführer oben; verdeckt sind `armr,futter`, in der Ferne dazu `schluessel,ketten,bahn`. Nach `einbau.py` in `liste.json` bei beiden wieder `"hell": 0.6` eintragen, sonst sind sie nachts nur ein schwarzer Fleck.

## Der Kommandant auf dem Torhaus
`klassen/kommandant.py`, eigene Figur nur für die Koop-Karte (`unit:kommandant` in `liste.json`, eine einzige Fassung, höchstens sechs stehen im Bild). Etwa siebeneinhalb Köpfe hoch, Maße in der Datei bei `BR`, `TI` (Rumpf) und `BEINE`. Bauen: `FIGUR=kommandant python3 form.py 1`, `spiel.py <Ordner>/kommandant 22000 2048`, `schluss.py <Ordner>/kommandant 2048 1024`, `klein.py kommandant.glb <Ziel> 2048 1024`.
Mantel, Helmbusch und Bahn haben den hellen Werkstoff `wappen`; `view.js` (`faerben`) tönt ihn in der Farbe des Spielers. Clips: `Stehen` (ruhig, das Schwert bleibt auf dem Stein), `Angriff` (hebt das Schwert beim Befehl). Der Sturz mit der Mauer kommt aus `view.js` (`GLIEDER`), er braucht die Knochen `kopf`, `armL/R`, `beinL/R`.

## Ausrüstung (Waffen und Banner)
`klassen/ding.py` formt die 18 Stücke, `dinge.py` rendert sie, `dinge-fertig.py` schneidet sie zu und legt sie als `prototyp/assets/dinge/<id>.webp` ab. Es sind reine Bilder für die Oberfläche, keine Modelle im Spiel.

Episch und Legendär (`<id>~2`, `<id>~3`) sind eigene Entwürfe in `klassen/prunk.py`: `FIGUR=prunk DING=a_beil~3 python3 form.py 1`, danach im selben Ordner `DING=a_beil~3 python3 prunk-bild.py bild.png 768 56`. Zum Entwerfen reichen `form.py 1.9` und `360 14`. Das fertige Bild verkleinert auf 320 Pixel als `prototyp/assets/dinge/a_beil~3.webp` ablegen.
