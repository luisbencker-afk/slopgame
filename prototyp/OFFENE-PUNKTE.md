# Offene Punkte: neue Gesichter, Hände und Figuren

Stand 24.12.2026, Branch `figuren-gesichter-haende`. Abgezweigt von `main` bei `5308489`, also **ohne** den Online-Koop (`aeac88f`).
Der Branch ist ein Zwischenstand: Die Arbeit wurde vor der Endprüfung angehalten. Erst nach Abschnitt 1 in `main` übernehmen.

## Was neu ist
- Eigenes Gesicht je Klasse, Fusion, Ahne und menschlichem Gegner: `js/figures-gesicht.js`, Merkmale in `js/figures-looks.js`.
- Neue Hände mit acht Griffen (`js/figures-hand.js`), Haare, Bärte, Brauen (`js/figures-haar.js`).
- Alle 55 Fusionen durchgesehen und gerichtet (`js/models-units.js`, `js/models-neu.js`), Gegner überarbeitet (`js/models-foes.js`).
- Krieger im Trupp unterscheiden sich in Kopfform, Haut, Haar und Bart (`js/crowd.js`), Dorfbewohner haben Gesichter (`js/life.js`).
- Porträts bis 1024 Pixel, werden nach und nach im Hintergrund gemalt (`V.portraitLater` in `js/view.js`).
- Bauweise und Felder: `SCHNITTSTELLE.md`, Abschnitt „Köpfe und Hände“.

## 1. Vor der Übernahme in `main`
1. **`origin/main` in diesen Branch holen.** Im Probelauf mit `aeac88f` gab es Konflikte nur in `SCHNITTSTELLE.md` und `test/{crowd,foes,units,view}.html`. Danach wurde weitergearbeitet, also neu prüfen. In den Testseiten beides behalten: `../js/math.js` vor `data.js` und die vier `figures-*.js` nach `figures.js`.
2. **`../js/math.js` vor `data.js` ergänzen** in `test/koepfe.html` und `test/figuren.html`. Sie kennen die Datei noch nicht.
3. **Alle Tests laufen lassen**, auf dem Endstand ist das nicht geschehen:
   - in `prototyp/`: `node test/<name>.test.js` für `belohnungen endlos klassen koop laden neu regeln segen sim`, nach dem Zusammenführen auch `netz`; den Bot in vier Teilen: `node test/bot.test.js 0 4` bis `3 4`
   - Servertest des Online-Koops: `test.js` im Ordner `server`
   - im Browser: `test/figuren.html`, Titel muss „bestanden“ sein
4. **Im Spiel ansehen:** Laden, Shop, Kampf, Segen, Beute, Handel, Fusionsbuch, Koop, Handy hoch und quer. Der Endstand wurde im Spiel noch nicht komplett durchgespielt.
5. **Danach** in `main` übernehmen und das Spiel-Artefakt aktualisieren. Es zeigt noch den Stand vor den neuen Figuren. Der Online-Koop braucht einen Server und läuft im Artefakt vermutlich nicht, bitte prüfen.

## 2. Leistung
Messungen auf Luis' Rechner, „alt“ ist der Stand vor den neuen Figuren. Es sind Zwischenstände, nicht der Endstand.

| | alt | neu |
|---|---|---|
| Spiel bereit nach (Median) | 8,1 s | 5,6 s |
| längstes Bild beim Start eines Runs | etwa 590 ms | meist etwa 40 ms, im ersten Lauf 190–280 ms |
| längstes Bild beim Öffnen des Segens | etwa 130 ms | 33–175 ms |

- [ ] Ruckler beim ersten Start eines Runs untersuchen.
- [ ] Bildzeit im Kampf alt gegen neu messen, das stand als Nächstes an. Mit 700 Mann lag sie bei einer früheren Messung gleichauf (rund 17 ms).
- [ ] Ladezeit auf dem Endstand und auf einem schwächeren Rechner messen. Das Ladebild gibt nach 15 s auf.
- [ ] Vorlagen der Mannschaft bauen länger als früher (4,7 s statt 2,8 s, vor der Beschleunigung gemessen). Falls nötig: Güte .64 statt .7/.8 für Hauptleute in `js/crowd.js`, macht deren Gesichter gröber.

## 3. Schon behoben, bitte gegenprüfen
- Der Haarknoten veränderte die gemeinsame Kugelform, danach schrumpften Bienen, Laternenlicht und Glut zu Punkten. `F.stutz` klont jetzt.
- Ungültige Zahlen (NaN) in der rechten Hand des Plünderers in mittlerer Güte.
- `test/figuren.html` lief zuletzt ohne Befund (600 Figuren, 10.328 Netze). Vorher waren einzelne Köpfe über dem Rahmen; die Rahmen wurden dafür angehoben: Kopf samt Haar von 14.000 auf 15.000 Dreiecke, in der Mannschaft von 700 auf 820.

## 4. Aussehen
- [ ] Gesichter: kleine Zacken an der Falte neben der Nase, unruhige Streifen in der Haut. Isolde und Mechthild sehen sich noch ähnlich.
- [ ] Haare: Stufen im Nackenhaar bei `glocke` und `imker`; `glocke` wirkt fast kahl.
- [ ] Langbogen verdeckt bei −30° das Gesicht. Porträts drehen deshalb andersherum.
- [ ] Schlinge (`assa+falle`) und Rauch (`imker`) kreuzen bei 20° den Gesichtsrand.
- [ ] Beim Angriff drückt das Knie durch Robe oder Glocke (`glocke`, `imker+licht`, `wache+glocke`), war schon vorher so.
- [ ] `Z.mantle` und der Schal der Brillenkappe in `js/figures.js` stechen im Original durch.
- [ ] Segensschirm: benachbarte Geister überlappen leicht.
- [ ] Sparsame Stufe: Gesichter glatt und ohne Züge. Die niedrigen Stufen der Fusionen wurden nicht eigens angesehen.
- [ ] Hände der Mannschaft nur in Truppbildern geprüft, nicht je Klasse.
- [ ] `js/life-koop.js` zeigt nur Männerköpfe.

## 5. Dokumentation
- [ ] In `SCHNITTSTELLE.md` fehlen: `F.marken`, `c.griff`, `c.handschuh`, `c.platten`, `F.griff`, `F.griffZiel`, `F.handOrt`, `V.portraitLater`, Schlüssel `ahne:<geist>` (auch `ahne:till`, `ahne:tilda`).

## Werkzeuge
- Nahaufnahmen: `test/koepfe.html?k=wache,bogen&teil=kopf&yaw=-30,20`. `teil`: `kopf handR handL figur`, `foe=1` für Gegner, `nackt=1` ohne Hut.
- Alle Figuren prüfen: `test/figuren.html`.
