# Ladebilder

Stand jetzt: `titelbild.html` setzt alle vier Bilder (`burg`, `hirsch`, `ahne`, `wolf`) aus den Gemälden in `prototyp/assets/karten` zusammen. Die Schritte unten beschreiben die früheren, selbst gemalten Motive.

1. Figur im Gegenlicht: `NPZ=<Ordner der Figur>/teile.npz RUECK=155 python3 gegenlicht.py wache 700 820 20 155,4,9.6,1.6` ergibt `wache0.png` (durchsichtiger Grund). `teile.npz` kommt aus `../figuren/form.py`.
2. Gemälde: `MOTIV=hirsch python3 malen.py bild.png wache0.png`. Motive: `hirsch` (Gold), `ahne` (Blaugrün), `wolf` (Rot).
3. Als `prototyp/assets/ui/lade-<motiv>.jpg` speichern, Text dazu in `prototyp/js/load.js` (`SAGEN`).

## Kartenbilder
`python3 gemaelde.py <Ordner für Vorlagen> ../../prototyp/assets/karten` schneidet die Bilder der Beute-, Handels- und Segenskarten aus gemeinfreien Gemälden zu. Welche Karte welches Gemälde zeigt, steht oben im Skript; Maler und Titel in `assets/karten/QUELLEN.md`.

## Lagerfeuer
`rasten.html` malt `prototyp/assets/karten/r_rast.jpg` (Rasten). Über einen Webserver öffnen, der `prototyp` als Wurzel ausliefert, und das Bild speichern.
