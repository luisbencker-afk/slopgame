# Ladebilder

1. Figur im Gegenlicht: `NPZ=<Ordner der Figur>/teile.npz RUECK=155 python3 gegenlicht.py wache 700 820 20 155,4,9.6,1.6` ergibt `wache0.png` (durchsichtiger Grund). `teile.npz` kommt aus `../figuren/form.py`.
2. Gemälde: `MOTIV=hirsch python3 malen.py bild.png wache0.png`. Motive: `hirsch` (Gold), `ahne` (Blaugrün), `wolf` (Rot).
3. Als `prototyp/assets/ui/lade-<motiv>.jpg` speichern, Text dazu in `prototyp/js/load.js` (`SAGEN`).
