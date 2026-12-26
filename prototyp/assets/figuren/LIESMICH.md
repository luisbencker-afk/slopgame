# Fertige Modelle einsetzen (Unreal, Blender …)

1. Modell als `.glb` in diesen Ordner legen.
2. In `liste.json` eintragen, welche Figur es darstellt. Jede Klasse, Fusion und jeder Gegner braucht einen Eintrag, gebaute Ersatzfiguren gibt es nicht mehr.
3. Spiel über einen Webserver öffnen und neu laden. Per Doppelklick (`file://`) darf der Browser keine Modelle nachladen, das Spiel zeigt dann einen Hinweis.

```json
{ "figuren": {
  "unit:wache": "ritter.glb",
  "man:wache": "soldat.glb",
  "foe:wolf": { "datei": "wolf.glb", "tier": true, "hoehe": 0.8 },
  "unit:bogen": {
    "datei": "schuetzin.glb", "drehen": 180,
    "clips": { "stehen": "Idle_A", "laufen": "schuetzin_run.glb", "angriff": "schuetzin_shoot.glb" },
    "teile": [{ "datei": "bogen.glb", "knochen": "hand_l", "drehen": [0, 90, 0] }]
  }
} }
```

## Namen
- `unit:<klasse>` Hauptmann und Porträt, `unit:<klasse>:2` nur Stufe 2, `unit:<a>+<b>` Fusion (Schlüssel wie in `js/data.js`)
- `man:<klasse>` Mannschaft; fehlt sie, gilt `unit:<klasse>`. `man:<a>+<b>` Mannschaft einer Fusion; fehlt sie, mischen sich die Männer beider Klassen
- `foe:<gegner>` Gegner, `ally:<art>` Helfer (`skel`, `shadow`, `patch`); Knochenwall und Setzschild baut `js/geraet.js`

## Felder
| Feld | Bedeutung |
|---|---|
| `hoehe` | Größe im Spiel, Mensch = 1.1 (Vorgabe). Das Modell wird darauf skaliert und auf den Boden gestellt |
| `drehen` | Grad um die Hochachse, falls die Figur nicht nach vorn schaut |
| `clips` | `stehen`, `laufen`, `angriff`: Clipname im Modell oder eigene `.glb` mit demselben Skelett. Ohne Angabe wird nach Namen gesucht (Idle, Walk, Run, Attack …) |
| `teile` | Waffen und Schilde an einen Knochen hängen: `knochen`, `ort`, `drehen`, `mass` |
| `tier` | `true` bei Vierbeinern, sie fallen zur Seite |
| `luft` | Abstand vom Boden für alles, was fliegt, zum Beispiel `0.75` bei den Krähen (Vorgabe 0) |
| `ton`, `licht` | Farbstich `[r, g, b]` und Farbe von Augen und Glut. So werden aus vorhandenen Modellen eigene Helfer (`ally:…`), ohne neue Datei |
| `mittig` | `false`, wenn die Figur nicht über ihre Mitte ausgerichtet werden soll |

## Export aus Unreal
- Plugin „glTF Exporter“ einschalten, dann Rechtsklick auf das Skeletal Mesh → Asset-Aktionen → Exportieren → `.glb`.
- Im Exportfenster das Backen der Materialien in Texturen einschalten, höchstens 1024 Pixel. Draco- oder Meshopt-Komprimierung kann das Spiel nicht lesen.
- Animationen (`AnimSequence`) einzeln exportieren und unter `clips` eintragen.
- Eine kleinere LOD-Stufe wählen, 5.000 bis 15.000 Dreiecke sind reichlich. Je Figur mit allen Fassungen möglichst unter 1,5 MB.
- Das Repo ist öffentlich: nur Modelle hochladen, deren Lizenz Weitergabe und Nutzung außerhalb von Unreal erlaubt.

## Was das Spiel daraus macht
Porträts und einzelne Figuren zeigen das Modell in voller Güte. In den Trupps stehen Hunderte Männer: Dort wird es auf höchstens etwa 3.000 Dreiecke je Mann verkleinert (Hauptmann 6.000), die Texturfarbe wandert in die Ecken, und jede Ecke folgt ihrem stärksten Knochen. Code: `js/figures-glb.js`.

## Eigene Fassungen fürs Schlachtfeld
Bei detailreichen Modellen zerreißt das automatische Verkleinern dünne Platten. Dafür gibt es zwei Angaben: `"feld"` (Hauptmann, bis rund 6000 Dreiecke) und `"fern"` (Schatten, Gefallene, schwache Rechner, rund 1300). Die Mannschaft bekommt einen eigenen Eintrag `man:…` mit höchstens 3000 Dreiecken. Diese Dateien nimmt das Spiel unverändert. Teilen sich alle Werkstoffe eines Modells dasselbe Bild, bleiben Textur und Normalen auch im Trupp erhalten.
`"blick"`: Drehung der Figur auf der Karte in Grad (üblich 14). Vorbild: `unit:wache` und `man:wache` in `liste.json`, gebaut mit `werkzeug/figuren/`.

## Fusionen
Der Schlüssel ist `a+b` in der Reihenfolge von `G.CLASS_KEYS` (`js/data.js`), Dateinamen haben statt des Pluszeichens einen Unterstrich. Eine eigene Hauptmann-Fassung gibt es nicht, `feld` ist die Fassung der Mannschaft:

```json
"unit:wache+bogen": { "datei": "wache_bogen.glb", "feld": "wache_bogen-trupp.glb", "fern": "wache_bogen-fern.glb", "hoehe": 1.3 },
"man:wache+bogen": { "datei": "wache_bogen-trupp.glb", "fern": "wache_bogen-fern.glb", "hoehe": 1.3 }
```

`python3 werkzeug/figuren/einbau.py <Quelle> prototyp wache+bogen` kopiert die Dateien und trägt beides ein.

## Wann wird was geladen
- **Vor dem Start:** Feldfassungen der Startansicht, des Aufgebots im gespeicherten Run und der Gegner der nächsten zwei Wellen.
- **Danach im Hintergrund, eine Figur nach der anderen:** erst was auf dem Feld oder in der Reserve steht, dann Aufgebot und nächste Gegner, mögliche Fusionen, große Kartenfassungen des Aufgebots, zuletzt die übrigen Klassen und Gegner.
- **Fusionen:** sobald ein Spieler Trupps beider Klassen besitzt oder die Fusion schon da ist. Das Fusionsbuch lädt die Figur, die es gerade groß zeigt.
- Während einer Schlacht wird nur ausgepackt und getauscht, was gerade auf dem Feld steht (Rang 0). Alles andere wartet bis danach. Fehlt eine Datei, bleibt es dabei, und in der Konsole steht eine Warnung.

Die Reihenfolge steht in `bedarf()` in `js/view.js`.
