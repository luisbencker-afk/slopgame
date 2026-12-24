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
