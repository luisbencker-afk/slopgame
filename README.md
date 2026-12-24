# Ahnenwacht (Arbeitstitel)

Mechanik-Prototyp eines Roguelike-Tower-Defense im düsteren Mittelalter: Trupps aufstellen, aufwerten, verschmelzen und die Burg zehn Wellen lang gegen den Wald halten.

- **Spielen:** im Ordner `prototyp` einen lokalen Webserver starten (zum Beispiel `npx serve prototyp`) und die angezeigte Adresse öffnen. Per Doppelklick auf `index.html` läuft das Spiel mit einfacheren, berechneten Oberflächen.
- **Koop:** auf der Startansicht „Koop“ wählen, 2 bis 6 Seiten, vorerst an einem Rechner. Jede Karte wird neu ausgewürfelt, dieselbe Kartennummer ergibt bei gleicher Seitenzahl dieselbe Landschaft.
- **Logik testen:** `node prototyp/test/sim.test.js`, Koop mit `node prototyp/test/koop.test.js`
- **Werte und Inhalte:** `prototyp/js/data.js`
- **Aufbau und Zuständigkeiten der Dateien:** `prototyp/SCHNITTSTELLE.md`

- **Texturen und Scans:** Poly Haven, CC0, siehe `prototyp/assets/HERKUNFT.md`

Stand: spielbarer Prototyp mit zehn Wellen, 11 Klassen und 55 Verschmelzungen.
