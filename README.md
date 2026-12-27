# Ahnenwacht (Arbeitstitel)

Mechanik-Prototyp eines Roguelike-Tower-Defense im düsteren Mittelalter: Trupps aufstellen, aufwerten, verschmelzen und die Burg gegen den Wald halten.

- **Spielen:** im Ordner `prototyp` einen lokalen Webserver starten (zum Beispiel `npx serve prototyp`) und die angezeigte Adresse öffnen. Per Doppelklick auf `index.html` läuft das Spiel mit einfacheren, berechneten Oberflächen.
- **Karten:** Jeder Solo-Run beginnt auf einer neu gewürfelten Karte. „Karte wählen“ und „Karte des Tages“ starten ein Wellenspiel: 15 Wellen auf einer Karte, danach endlos, ohne Ruhm. Dieselbe Nummer ergibt dieselbe Karte. Der Schauplatz (Waldland, Winter, Sumpf oder Ruinen) ist zufällig oder frei wählbar, jeder hat eine eigene Regel.
- **Koop:** auf der Startansicht „Koop“ wählen, 2 bis 6 Seiten, vorerst an einem Rechner. Jede Karte wird neu ausgewürfelt, dieselbe Kartennummer ergibt bei gleicher Seitenzahl dieselbe Landschaft.
- **Online spielen:** `cd server && npm install && npm start`, dann `http://localhost:8080` öffnen und „Online spielen“ wählen. Einer eröffnet einen Raum, die anderen kommen mit Code oder Einladungslink dazu (2 bis 6 Spieler). Im selben WLAN geht das über die Adresse des Rechners. Über einen reinen Dateiserver wie `npx serve` gibt es nur Solo und Koop an einem Rechner.
- **Ins Internet stellen:** Der Server ist ein einzelner Node-Prozess. `render.yaml` richtet ihn bei Render ein, das `Dockerfile` läuft bei jedem Container-Anbieter. Immer nur eine Instanz starten, die Räume liegen im Speicher; ein Neustart beendet laufende Spiele.
- **Logik testen:** `node prototyp/test/sim.test.js`, Koop mit `node prototyp/test/koop.test.js`, Gleichlauf online mit `node prototyp/test/netz.test.js`, Server mit `npm test --prefix server`
- **Wege und Gelände prüfen:** `node prototyp/test/gelaendewege.test.js` misst, ob Gegnerwege verschieden sind und Höhen meiden, `node werkzeug/karten-uebersicht.cjs 1 101 202 karten.png` zeichnet Karten von oben, `node werkzeug/balance-karten.cjs` lässt den Bot auf Zufallskarten spielen
- **Werte und Inhalte:** `prototyp/js/data.js`
- **Aufbau und Zuständigkeiten der Dateien:** `prototyp/SCHNITTSTELLE.md`

- **Texturen und Scans:** Poly Haven, CC0, siehe `prototyp/assets/HERKUNFT.md`

Stand: spielbarer Prototyp mit Run über die Wegekarte und Wellenspiel, 11 Klassen und 55 Verschmelzungen.
