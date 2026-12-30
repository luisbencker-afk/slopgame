# Konzept „Belagerung" (Entwurf, nichts davon ist gebaut)

Zwei Burgen, dieselben Trupps verteidigen und greifen an. Später online als Duell.

## Ablauf
- 6 Runden im Wechsel, jeder greift dreimal an. Wer der anderen Burg mehr Schaden macht, gewinnt; fällt eine Burg, ist sofort Schluss.
- Vorbereiten: beide gleichzeitig und verdeckt. Danach etwa 75 Sekunden Kampf.
- Gold je Runde (Startwerte): 14, 10, 13, 16, 20, 25. Wer hinten liegt, bekommt etwas mehr. Beide sehen denselben Laden. Ahnenbaum und Erbstücke zählen nicht.

## Angreifen: Es geht um die Wege
Die Trupps laufen und kämpfen selbst. Knöpfe wie „Sturm" oder „Sammeln" gibt es nicht, sie wären keine echte Entscheidung.
1. **Vor dem Angriff:** Jeden Trupp auf einen von drei Wegen ziehen und die Reihenfolge festlegen (wer vorn läuft, wer später kommt).
   - Kurzer Weg: schnell am Tor, liegt offen im Schussfeld.
   - Langer Weg: dauert, umgeht aber meist die Verteidigung.
   - Schwieriger Weg (Furt, Moor, Eis): bremst, wird selten bewacht.
2. **Späher:** Vor dem Angriff sieht man die Verteidigung der letzten Runde, nicht die neue. Umbauen lohnt sich also, und Täuschen geht.
3. **Im Kampf:** An Gabelungen lässt sich ein Trupp auf den Nachbarweg umlenken, dreimal je Angriff. Wer schon kämpft, kann nicht mehr umlenken.

**Jeder Weg führt zu einem eigenen Tor** (Nordtor 30, Haupttor 60, Wassertor 30 Leben). Enden alle Wege vor einem Tor, stellt sich der Verteidiger einfach dorthin, und die Wegwahl ist egal. Die Tore liegen so weit auseinander, dass kein Schütze zwei zugleich deckt. Skizze: werkzeug/ui/hand/vorbild/belagerung.jpg

Verteidigen läuft wie im Hauptspiel, mit Pfeilhagel und Schildwall. Der Verteidiger muss drei Wege abdecken und weiß nicht, wo der Schwerpunkt kommt.

## Was es dafür braucht
- **Karten:** Solo-Karten haben heute zwei Wege, die erst kurz vor der Burg zusammenlaufen (geprüft an 12 Karten). Nötig sind drei Wege mit zwei Querverbindungen und drei Toren.
- **Trupps müssen laufen:** Heute stehen sie fest. Jede Klasse braucht ein Verhalten im Angriff, etwa: Schildwache geht voran und zieht Angriffe auf sich, Glöckner heilt den Zug, Fallensteller entschärft Fallen, Assassine springt hinter die Linie.
- **Online:** Der Server muss Aufstellung und Wege bis zum Kampfbeginn geheim halten. Bisher sieht jeder alles.
- **Balance:** Angriff und Verteidigung mit Bots messen, bevor Menschen gegeneinander spielen.

## Reihenfolge
1. Prototyp solo: eine Karte mit drei Wegen und zwei Querverbindungen, sechs Klassen, keine Fusionen, eine Computer-Burg. Frage: Macht die Wegwahl Spaß?
2. Voller Solo-Modus: alle Klassen, Fusionen, Gold, Gegner mit eigenem Stil.
3. Online-Duell über den Raumcode.
4. Später: Burgen von Freunden per Code angreifen, auch wenn sie offline sind.
