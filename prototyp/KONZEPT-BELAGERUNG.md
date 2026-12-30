# Konzept „Belagerung" (Entwurf, nichts davon ist gebaut)

Zwei Burgen, dieselben Trupps verteidigen und greifen an. Später online als Duell.

## Ablauf
- 6 Runden im Wechsel, jeder greift dreimal an. Wer der anderen Burg mehr Schaden macht, gewinnt; fällt eine Burg, ist sofort Schluss.
- Vorbereiten: beide kaufen gleichzeitig. Dann stellt der Verteidiger auf, danach plant der Angreifer. Danach etwa 75 Sekunden Kampf.
- Gold je Runde (Startwerte): 14, 10, 13, 16, 20, 25. Wer hinten liegt, bekommt etwas mehr. Beide sehen denselben Laden. Ahnenbaum und Erbstücke zählen nicht.

## Angreifen: Erst sehen, dann entscheiden
Die Trupps laufen und kämpfen selbst. Blind einen Weg zu wählen wäre Raten, und ein längerer Weg wäre nur ein Nachteil (mehr Zeit unter Beschuss). Darum:
1. **Der Verteidiger stellt zuerst auf, und der Angreifer sieht es.** Zwei Trupps darf der Verteidiger als verdeckte Reserve zurückhalten. Man sieht, dass es sie gibt, aber nicht, wer es ist.
2. **Der Angreifer verteilt seine Trupps auf drei gleich lange Wege** und legt die Reihenfolge fest (30 Sekunden).
   - Bergpfad: Felsen schützen vor Pfeilen. Nordtor, 30 Leben.
   - Straße: offen, dafür das wichtigste Tor. Haupttor, 60 Leben.
   - Moor: Nebel, der Verteidiger sieht erst spät, wer kommt. Wassertor, 30 Leben.
3. **Im Kampf setzt der Verteidiger seine Reserve einmal ein**, wo es brennt. Der Angreifer lenkt an den Querwegen Trupps auf den Nachbarweg um, dreimal je Angriff. Wer schon kämpft, kann nicht mehr weg.

Jeder Weg hat ein eigenes Tor. Endeten alle vor einem Tor, stellte sich der Verteidiger einfach dorthin. Skizze: werkzeug/ui/hand/vorbild/belagerung.jpg

Verteidigen läuft sonst wie im Hauptspiel, mit Pfeilhagel und Schildwall.

## Was es dafür braucht
- **Karten:** Solo-Karten haben heute zwei Wege, die erst kurz vor der Burg zusammenlaufen (geprüft an 12 Karten). Nötig sind drei gleich lange Wege zu drei Toren, verbunden durch zwei Querwege.
- **Trupps müssen laufen:** Heute stehen sie fest. Jede Klasse braucht ein Verhalten im Angriff, etwa: Schildwache geht voran und zieht Angriffe auf sich, Glöckner heilt den Zug, Fallensteller entschärft Fallen, Assassine springt hinter die Linie.
- **Online:** Der Server muss die Wege bis zum Kampfbeginn und die Reserve bis zum Einsatz geheim halten. Bisher sieht jeder alles.
- **Balance:** Angriff und Verteidigung mit Bots messen, bevor Menschen gegeneinander spielen.

## Reihenfolge
1. Prototyp solo: eine Karte mit drei Wegen, zwei Querwegen und drei Toren, sechs Klassen, keine Fusionen, eine Computer-Burg. Frage: Macht die Wegwahl Spaß?
2. Voller Solo-Modus: alle Klassen, Fusionen, Gold, Gegner mit eigenem Stil.
3. Online-Duell über den Raumcode.
4. Später: Burgen von Freunden per Code angreifen, auch wenn sie offline sind.
