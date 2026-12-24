# Fertige Modelle einsetzen (Unreal, Blender …)

1. Modell als `.glb` in diesen Ordner legen.
2. In `liste.json` eintragen, welche Figur es ersetzt. Alles, was nicht in der Liste steht, bleibt wie bisher.
3. Spiel über einen Webserver öffnen und neu laden. Per Doppelklick (`file://`) darf der Browser keine Modelle nachladen, dann erscheinen die alten Figuren.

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
- `man:<klasse>` Mannschaft; fehlt sie, gilt `unit:<klasse>`
- `foe:<gegner>` Gegner, `ally:<art>` Verbündete (`skel`, `shadow`, `patch`, `wall`, `pavese`)

## Felder
| Feld | Bedeutung |
|---|---|
| `hoehe` | Größe im Spiel, Mensch = 1.1 (Vorgabe). Das Modell wird darauf skaliert und auf den Boden gestellt |
| `drehen` | Grad um die Hochachse, falls die Figur nicht nach vorn schaut |
| `clips` | `stehen`, `laufen`, `angriff`: Clipname im Modell oder eigene `.glb` mit demselben Skelett. Ohne Angabe wird nach Namen gesucht (Idle, Walk, Run, Attack …) |
| `teile` | Waffen und Schilde an einen Knochen hängen: `knochen`, `ort`, `drehen`, `mass` |
| `tier` | `true` bei Vierbeinern, sie fallen zur Seite |
| `mittig` | `false`, wenn die Figur nicht über ihre Mitte ausgerichtet werden soll |

## Export aus Unreal
- Plugin „glTF Exporter“ einschalten, dann Rechtsklick auf das Skeletal Mesh → Asset-Aktionen → Exportieren → `.glb`.
- Im Exportfenster das Backen der Materialien in Texturen einschalten, höchstens 1024 Pixel. Draco- oder Meshopt-Komprimierung kann das Spiel nicht lesen.
- Animationen (`AnimSequence`) einzeln exportieren und unter `clips` eintragen.
- Eine kleinere LOD-Stufe wählen, 5.000 bis 15.000 Dreiecke sind reichlich. Jeder Spieler lädt alle Modelle herunter, je Figur also möglichst unter 2 MB.
- Das Repo ist öffentlich: nur Modelle hochladen, deren Lizenz Weitergabe und Nutzung außerhalb von Unreal erlaubt.

## Was das Spiel daraus macht
Porträts und einzelne Figuren zeigen das Modell in voller Güte. In den Trupps stehen Hunderte Männer: Dort wird es auf höchstens etwa 3.000 Dreiecke je Mann verkleinert (Hauptmann 6.000), die Texturfarbe wandert in die Ecken, und jede Ecke folgt ihrem stärksten Knochen. Code: `js/figures-glb.js`.

## Eigene Fassungen fürs Schlachtfeld
Bei detailreichen Modellen zerreißt das automatische Verkleinern dünne Platten. Dafür gibt es zwei Angaben: `"feld"` (Hauptmann, bis rund 6000 Dreiecke) und `"fern"` (Schatten, Gefallene, schwache Rechner, rund 1300). Die Mannschaft bekommt einen eigenen Eintrag `man:…` mit höchstens 3000 Dreiecken. Diese Dateien nimmt das Spiel unverändert. Teilen sich alle Werkstoffe eines Modells dasselbe Bild, bleiben Textur und Normalen auch im Trupp erhalten.
`"blick"`: Drehung der Figur auf der Karte in Grad (üblich 14). Vorbild: `unit:wache` und `man:wache` in `liste.json`, gebaut mit `werkzeug/figuren/`.
