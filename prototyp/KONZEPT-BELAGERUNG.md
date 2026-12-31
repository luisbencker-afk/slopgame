# Belagerung (gebaut, Technik: SCHNITTSTELLE.md)

Zwei Burgen, dieselben Trupps verteidigen und greifen an. Gegen den Computer oder online zu zweit.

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
   - **Gefallene Tore wirken bis zum Ende der Partie.** Nordtor: Der Verteidiger hat keinen Pfeilhagel mehr. Haupttor: Die übrigen Tore nehmen 25 % mehr Schaden. Wassertor: Der Angreifer bekommt jede Runde 2 Gold mehr.
   - **Flanke:** Wer über einen Querweg auf den Nachbarweg kommt, trifft ab dem ersten Schlag 7 Sekunden lang doppelt, Trupps wie Tore. Gemessen über gleiche Angriffe: Ohne Bonus kostet Umlenken 2 bis 3 Schaden, bei 5 s gleicht es sich aus, bei 7 s lohnt es sich leicht.
3. **Im Kampf setzt der Verteidiger seine Reserve einmal ein**, wo es brennt. Der Angreifer lenkt an den Querwegen Trupps auf den Nachbarweg um, dreimal je Angriff. Wer schon kämpft, kann nicht mehr weg.

Jeder Weg hat ein eigenes Tor. Endeten alle vor einem Tor, stellte sich der Verteidiger einfach dorthin. Skizze: werkzeug/ui/hand/vorbild/belagerung.jpg

Verteidigen läuft sonst wie im Hauptspiel, mit Pfeilhagel und Schildwall.

## Gemessen (Computer gegen Computer)
- Ein Angriff macht im Mittel (Median) etwa 25 von 120 Schaden. Eine Burg fällt selten vor der letzten Runde.
- Gold wirkt sehr stark: 20 % mehr je Runde gewinnen 86 % der Partien. Darum steuert vor allem Gold die Stärke des Gegners: leicht 20 % weniger, schwer 10 % mehr.
- Planen lohnt sich: Wer die Verteilung auf die Wege vorher durchrechnet (schwer), macht je Partie etwa 15 bis 20 Schaden mehr. „Normal" schlägt „Leicht" in gut 80 %, „Schwer" schlägt „Normal" in knapp 70 %.

## Später möglich
- Burgen von Freunden per Code angreifen, auch wenn sie offline sind.
- Eigener Stil je Gegner, Rangliste.
