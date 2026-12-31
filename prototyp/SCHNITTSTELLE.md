# Ahnenwacht (Arbeitstitel): Schnittstelle zwischen den Teilen

Mechanik-Prototyp eines Roguelike-Tower-Defense. Gegner kommen links aus dem Wald, rechts steht die Burg auf einem Hügel.
Stimmung: düsteres, glaubwürdiges Mittelalter mit Folklore-Horror. NICHT niedlich. Grafik ist Platzhalter, die Mechaniken müssen lesbar sein.
Alle sichtbaren Texte auf Deutsch.

## Technik
- Reine klassische Skripte (kein Build, keine ES-Module), müssen auch per Doppelklick über file:// laufen.
- Globaler Namespace `G`. Jede Datei kapselt sich in `{ ... }`.
- Reihenfolge in index.html: three.js r128 (`https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js`), js/data.js, js/sim.js, js/view.js, js/ui.js.
- Sandbox-tauglich: kein alert/confirm/prompt, keine externen Bilder/Fetches, localStorage nur in try/catch.

## Zuständigkeit (jeder ändert NUR seine Dateien)
| Teil | Dateien |
|---|---|
| Balancing/Logik | js/data.js, js/sim.js, test/sim.test.js |
| 3D-Darstellung | js/view.js |
| Bedienung | index.html, style.css, js/ui.js |

## Logik (vorhanden, js/sim.js) – Namen und Signaturen bleiben stabil
`S = G.createGame({seed, sandbox, ancestor})`, `S.step(dt)` mit festem dt = 1/60.
Zustand: `phase` ('prep'|'fight'|'bless'|'won'|'lost'), wave, gold, castle, castleMax, units, bench[], shop[], blessings[], offers[], enemies, allies, fx, earned, lastReport, chosen, banned, sandbox.
Auswertung: Zeilen in `lastReport` tragen neben `done` auch `fing` (abgefangen) und `half` (Heilung und Mehrschaden anderer), reine Zähler ohne Einfluss auf den Kampf. `S.einkommen(weg)` liefert den sicheren Sold als [Name, Gold], Anzeige und Auszahlung nutzen dieselbe Liste; `S.zahltag()` sagt, ob nach dieser Welle gezahlt wird. `S.wirkung(id)` rechnet aus, was eine Beute ändern würde, ohne etwas zu ändern. `fx` vom Typ `castle` nennt mit `key` die Gegnerart. `V.zumTor(i)` schwenkt zum Tor.
Funktionen: `cap() buy(i, ziel?) reroll() move(u,{c,r}|{bench:i}) canCombine(a,b) combine(a,b) sell(u) value(u) stats(u) place(key,lvl,c,r) unitAt(c,r) startWave(comp?) abort() remaining() preview() signs() blessing(id) addBlessing(id) dropBlessing(id) chooseBlessing(id|null) topClass() save() load(str)`.
Aktionen liefern `{ok}` oder `{err:'deutscher Text'}`; move liefert bei Kombination zusätzlich `{res:{type:'level'|'fuse',key,lvl}, unit}`.
`ancestor = {name, cls, wave}` ist der zuletzt gefallene Burgherr der Spieler.
Weltkoordinaten: x 0..22 (links Wald, rechts Burg), z 0..9, Höhe `G.height(x,z)` (für beliebige x,z definiert). Feldmitte = c+.5, r+.5. `G.canBuild(c,r)`, `G.isRock`, `G.ROCKS`, `G.streamX(z)`.
Einheit: id,key('bogen' oder 'bogen+assa'),lvl,c,r,x,z,hp,maxHp,alive,face,anim(0.3→0 beim Angriff),haste,inv,dying,grave,temp,flash.
Gegner: id,key,x,z,hp,maxHp,alive,down(liegt am Boden, steht wieder auf),fly,big,boss,scale,color,face,anim,flash,burn,poison,bees[],stun,slow,mark,conf,honey.
Verbündete: id,kind('skel'|'shadow'|'patch'|'wall'|'pavese'),x,z,hp,maxHp,scale,face,anim.
`S.fx` ist eine Ereignisliste, die die Darstellung jeden Frame abarbeitet und leert. Typen (Feld t):
shot(x,z,tgt,x2,z2,dur,color,arc) · bolt(x,z,x2,z2) · slash(x,z,x2,z2) · thrust(x,z,x2,z2,len) · dash(x,z,x2,z2) · zap(x,z,x2,z2) · swarm(x,z,x2,z2,moth) · ring(x,z,r,color) · puff(x,z,color) · death(x,z,scale) · heal(x,z) · miss(x,z) · row(x,z) · midnight() · castle(z,n) · proc(x,z,text).

## Darstellung (js/view.js) – muss exakt das liefern
`V = G.createView(canvas, floatLayer)`; floatLayer ist ein absolut liegendes div über dem Canvas für schwebende Texte (proc).
- `V.setGame(S)`: neues Spiel anzeigen (alles Alte wegräumen)
- `V.frame(dt)`: einen Frame zeichnen, dt = vergangene Sekunden; liest S, arbeitet S.fx ab
- `V.resize()`
- `V.pickCell(clientX, clientY)` → {c,r} | null (nur Felder im Raster)
- `V.pickUnit(clientX, clientY)` → Einheit | null
- `V.setSelected(unit|null)`: Auswahlring und Reichweite
- `V.setDrag(null | {key,lvl,cell:{c,r}|null,valid,combine})`: Geisterfigur und Feldmarkierung
- `V.showGrid(bool)`
- `V.portrait(key, px)` → dataURL der Figur (gecacht), für Karten in der Bedienung
- `V.schwenk(dx,dy)` (Mausrad gedrückt) dreht und kippt bei festem Abstand, `V.schieb(dx,dy)` (rechte Maustaste) verschiebt nur, `V.orbit(dx,dy)` (zwei Finger) wählt nah dran und auf schmalen Bildschirmen das Verschieben, sonst das Drehen; `V.zoom(factor)`. Alles begrenzt, im Solo und im Koop gleich; `V.setInsets({top,right,bottom,left})`: Pixel, die die Bedienung verdeckt, damit das Feld im freien Bereich liegt

## UI-Baukasten (js/ui-baukasten.js: `G.UI`, style-baukasten.css)
Alle Fenster und Leisten bestehen aus denselben Bausteinen. Neue Fenster holen sie mit `const { h, btn, dialog } = G.UI` und bringen nur Anordnung und Inhalt mit, keine eigenen Knöpfe, Rahmen oder Regler. Der Baukasten kennt weder Spielstand noch Ablauf.
- Elemente: `h(tag, props, ...kinder)`, `icon(name)` (Pfade in `ICONS`), `face(schlüssel, px)` (Porträt, Quelle setzt ui.js in `G.UI.bild`), `wappen(schlüssel)`, `grund(schlüssel)` (Bildgrund in Fahnenfarben), `num`, `dec`.
- Bedienen: `btn(text, fn, klasse)` mit `main`, `warn`, `x`; `sureBtn` (zweimal tippen); `segment(name, [[wert, text]], jetzt, fn)` für die Auswahl aus wenigen; `regler(name, start, fn, { min, max, step })` und `schalter(name, an, fn)`, beide mit `.stelle(wert)` von außen. Eingabefelder sind gewöhnliche `h('input')` in `.field`.
- Anzeigen: `wert(symbol, klasse, props, ...kinder)` (Schild der Kopfzeile, mit `onclick` ein Knopf), `toast(text, 'bad' | 'boo', oben)`; im Spiel `say` aus ui.js nehmen, das kennt die richtige Höhe.
- Fenster: `dialog(id, inhalt, { lock, onclose, label })`, `dhead(titel, id)`, `shut()`, `modal()`. In ui.js bricht das dortige `dialog` zusätzlich ein laufendes Ziehen ab.
- Nur Klassen: `.toggle` (Schaltkarte), `.stackable` und `.mix` (Zählkarten), `.offer` und `.slot` (Karten), `.fus` (Zeile), `.bar`, `.stack`, `.opt` (Einstellungszeile), `#tip` und `#info` (Tooltips).
- Farben, Rahmen und Flächen stehen als Variablen in `:root` von style-baukasten.css. Die Datei lädt vor style.css; dort steht nur, was eine einzelne Ansicht betrifft.
- Scrollbars sind überall gleich. `scrollbar-width` und `scrollbar-color` nirgends setzen, sonst zeigt Chrome wieder die graue Leiste.

## Bedienung (js/ui.js)
Startet alles, besitzt die Schleife (requestAnimationFrame, fester Sim-Schritt, Tempo Pause/1×/2×/4×) und alle Eingaben.

Gestaltung (Bausteine und Variablen in `style-baukasten.css`, Ansichten in `style.css`):
- Fantasy wie in großen Rollenspielen: geschmiedete Rahmen, Eichenbohlen, Pergament, roter Lack. Kein flacher Look, keine Leuchtränder. `style-baukasten.css` bestimmt das Material, `style.css` die Anordnung.
- Rahmen, Münzen, Holz und Lack in `assets/ui/*.webp` sind gerendertes Relief aus `werkzeug/schmiede.py` (Python mit numpy, scipy, pillow; Holz und Putz aus den Poly-Haven-Texturen). Würfel, Horn und die Gegenstände der Werte (`w-*.webp`) sind eigene 3D-Bilder aus `werkzeug/werte.html`.
- Gold = Auswahl, Fusion. Roter Lack = Hauptknopf. Grüne Edelsteine = passt zusammen. Eisen = leer oder zu teuer. Rot = Gefahr oder zu teuer. Weißer Ring = Tastaturfokus.
- Kleinste Schrift 14px, Kontrast mindestens 4,5:1.
- Bilder für Metall (`--t-iron`, `--t-bronze`, `--t-silver`, `--t-altgold`) und die Runen der Geisterauswahl (`--t-runes-lit`) erzeugt `js/ui-art.js`.
- `soft(schlüssel)` liefert den Namen mit Trennstellen für schmale Karten; neue Fusionen mit langem Namen in `CUT` ergänzen.
- `#toasts` ist ein Popover, damit Meldungen auch über offenen Dialogen zu sehen sind.

## 3D-Modelle (aufgeteilt, gemeinsamer Stil)
Alle Modelle benutzen ausschließlich js/kit.js (`G.K`): Palette, Materialien, Grundformen, Körperbau, Haltung. Stilregeln stehen oben in kit.js.
Ladereihenfolge: three.js, data.js, sim.js, kit.js, figures.js, geraet.js, models-world.js, figures-glb.js, crowd.js, view.js, ui.js.

| Datei | liefert |
|---|---|
| js/figures-glb.js | `G.M.unit(key, lvl)`, `G.M.mann(key)`, `G.M.enemy(key)`, `G.M.ally(kind)`: alle Figuren aus `assets/figuren` |
| js/geraet.js | `G.M.ding(art)`: Knochenwall (`wall`) und Setzschild (`pavese`), dazu die Teile der Fallen in `G.F.gear` |
| js/models-world.js | `G.M.world()` → `{group, sun, update(t, {crows, sway}), setGrid(bool)}`: Gelände, Wald, Bach, Felsen, Burg, Dorf, Licht, Nebelwerte in `fog`, Raster |
| js/view.js | Kamera, Figuren verwalten, Balken, Zustände, Effekte, Auswahl, Porträts. Baut selbst KEINE Modelle |

Jede Datei beginnt mit `G.M = G.M || {};`. Figuren entstehen über `K.make(id, build)`, haben `userData.rig`, optional `userData.rest`, dazu `userData.style` (swing|thrust|shoot|throw|ring) und `userData.height` (Oberkante für Balken). Modelle ohne Menschenskelett liefern `userData.animate(o, {walk,t,attack})`; view ruft diese Funktion auf, wenn vorhanden, sonst `K.pose`. Da K.make userData beim Klonen setzt, ergänzt die jeweilige Funktion diese Felder nach dem Aufruf.

## Effekte (js/effects.js, geladen nach models-world.js und vor view.js)
`FX = G.createEffects({scene, floatLayer, project})`, project(x,y,z) → {x,y,visible} in CSS-Pixeln (liefert view.js).
`FX.play(S.fx)` startet und leert die Liste · `FX.update(dt)` · `FX.clear()` · `FX.status(entity,x,y,z,dt,h)` je Figur und Frame · `FX.links(enemies)` Honigfäden.
view.js baut also weder Modelle noch Effekte, sondern verbindet beides mit dem Spielzustand.

## Farbausgabe (js/view.js, Klasse Post; js/kit.js) - gilt, ersetzt die alte lineare Ausgabe
- Die Szene wird linear mit hohem Umfang in ein Zwischenbild gerechnet. Belichtung (`G.LOOK3D.exposure`, Standard 1), ACES (wie three), Farbstimmung und sRGB kommen erst im letzten Durchgang. Der Renderer selbst steht deshalb auf `LinearEncoding`/`NoToneMapping`: bitte NICHT umstellen, sonst wird doppelt entwickelt.
- Alle Farben, die in Material, Ecken, Instanzen oder Shader gehen, sind linear: `K.lin(hex)`. Texturen `map` mit `encoding = sRGBEncoding`. `K.tint` und Mischungen auf Hexwerten bleiben sRGB.
- Unbeleuchtetes (MeshBasic, eigene Shader), das genau im notierten Ton erscheinen soll: `K.show(hex)`. Leuchtendes über 1 (`K.glow` = 2,2-fach) strahlt aus.
- `K.GEO` ist jetzt rund und weich, `K.bake` behält Normalen (kein computeVertexNormals mehr) und schreibt `aMetal`. `K.mat`/`K.bodyMat` sind MeshStandardMaterial.
- Ebenen (layers): 0 Welt und Figuren (bekommt Umgebungsverdeckung) · 1 Effekte, Bodenmarken, Männerschatten (danach gezeichnet, mit Tiefenprüfung) · 2 Balken (zuletzt, feste Farben). Durchsichtiges der Welt bleibt auf 0.
- Umgebungslicht: `world.env` → `scene.environment`. `world.setQuality(k)` und `life.setQuality(k)` werden, falls vorhanden, bei `V.setQuality('hoch'|'mittel'|'niedrig')` aufgerufen; jede andere Angabe bedeutet automatisch.

## Gelände beeinflusst Werte (Wunsch der Nutzer)
`G.terrain(c, r)` → `{ key, name, lines: ['+25 % Reichweite', ...], range, dmg, armor, heal }` (Faktoren bzw. Zuschläge, neutral = 1/1/0/0). Einzige Quelle für Geländeboni, sim.js rechnet damit, Oberfläche und Darstellung zeigen sie nur an.
Arten: `hoehe` (Anhöhe, stufenlos nach G.height), `deckung` (neben einem Felsen), `burg` (nahe der Burg), `weg` (Hohlweg), `wiese` (neutral). Boni sind klein, nur die Reichweite auf Anhöhen ist deutlich.
`S.rangeAt(key, lvl, c, r)` → tatsächliche Reichweite in Feldern an diesem Platz (inklusive Gelände und Segen), 0 für Einheiten ohne Reichweitenanzeige. Für Reichweitenkreis und Ziehvorschau.

## Trupps statt Einzelfiguren (Wunsch der Nutzer: es soll nach Schlachtfeld und Krieg aussehen)
Reine Darstellung: Eine Einheit bzw. ein Gegner in der Logik bleibt EIN Objekt mit einem Lebenswert, wird aber als Trupp gezeichnet. Balancing und sim.js ändern sich dadurch nicht.
- Truppstärke `G.squadSize(entity)`: eigene Trupps Stufe 1/2/3 = 5/7/9, Plünderer 6, Söldner 5, Wiedergänger 6, Wegelagerer 4, Wölfe 4, Krähen wie bisher ein Schwarm, beschworene Tote und Schatten 2-3. Einzeln bleiben: Wurzelkoloss, Hirschkönig, Flickenkoloss, Knochenwall, Setzschild.
- Stehende Männer = aufgerundet(hp / maxHp * Stärke). Bei Verlust fällt ein Mann sichtbar, Heilung lässt Männer nachrücken. Gefallene bleiben bis zum Ende der Welle liegen (Obergrenze etwa 200, älteste zuerst weg).
- Fusionen: ein Hauptmann im Fusionsmodell vorn, dahinter gemischt Männer BEIDER Ausgangsklassen. Einfache Trupps: ein Hauptmann in voller Stufe, die übrigen schlichter; ein Mann trägt ein kleines Feldzeichen in Klassenfarbe.
- Formation je Rolle: Schildwachen und Speerträger dichte Reihe zum Feind (−x), Schützen zwei lockere Reihen, Assassinen verstreut, Unterstützer im Halbkreis um den Hauptmann. Gegner als loser Haufen, Söldner geordneter.
- Ein Trupp steht erkennbar auf seinem Feld (Durchmesser etwa 1.1), die Männer sind dafür kleiner (etwa 0.55-0.62 der bisherigen Größe).

js/crowd.js (geladen nach effects.js, vor view.js) liefert:
`CR = G.createCrowd({scene})`
`CR.begin(dt)` · `CR.squad(entity, {x, y, z, face, walk, t, attack, lvl, ghost, dead, tint})` je Trupp und Frame · `CR.end()` · `CR.clear()` · `CR.isSquad(entity)` (false → view zeichnet wie bisher ein Einzelmodell) · `CR.height(entity)` Höhe für Balken.
Zeichnet mit InstancedMesh je Modellteil, nicht mit einzelnen Meshes. Ziel: 60 Trupps mit zusammen etwa 350 Männern flüssig.

### Was js/view.js an CR.squad übergibt
`tint` = `THREE.Color` (Aufhellung und Freund/Feind-Färbung schon eingerechnet) mit Zusatzfeldern `{ mul:[r,g,b], add:[r,g,b], opacity, state }`: Grundfarbe mal `mul` (enthält schon die Aufhellung der Figuren), `add` als Eigenleuchten (Fülllicht Freund kühl, Gegner warm). `state`: base|flash|dead|shade|temp|dying|ok|bad|fuse. Das Objekt ist je Zustand immer dasselbe.
`dead` = ganzer Trupp gefallen (Einheit tot, Grabstein, Wiedergänger am Boden). Für gerade verschwundene, gefallene Gegner kommt genau ein letzter Aufruf mit `dead: true`. `ghost` = false oder 'ok'|'bad'|'fuse' (Ziehvorschau, entity.id = 'geist'). `CR.begin(dt)` bekommt Spielzeit. Das opts-Objekt wird wiederverwendet, also nicht aufbewahren. `CR.clear()` bei neuem Spiel und nach jeder Welle.

## Belohnungen in drei Rängen (Wunsch der Nutzer: Segen waren zu stark und kamen zu oft)
Nur Gold kommt von den Geistern der Burgherren. Bronze und Silber sind weltliche Belohnungen mit kleiner Wirkung.
- **Bronze** (Quelle "Beute"): z. B. +4 Gold; alle Trupps +3 % Leben oder +3 % Schaden; Burg +8 Leben; 2-mal gratis neu würfeln; ein einfacher Trupp geschenkt.
- **Silber** (Quelle "Gefolge"): z. B. +8 Gold; eine Klassenlinie +8 % Schaden oder +10 % Leben; Fernkämpfer +0,5 Reichweite; Burg +18 Leben; ein zufälliger Trupp der Stufe 1 steigt auf Stufe 2; +1 Gold nach jeder Welle.
- **Gold** (Quelle: Geist): alle bisherigen Geistersegen, Duo-Segen und der eigene Ahn.
Ablauf: Nach Welle 3, 5 (Boss) und 8 erscheinen die Geister, dann sind alle drei Angebote Gold. Sonst Bronze/Silber gemischt, Silber mit dem Verlauf häufiger; mit etwa 10 % Chance ist EINE der drei Karten Gold. Ultimative Segen brauchen nur noch EINEN früheren Segen desselben Geists, Duo-Segen je einen der beiden.
Schnittstelle: weiterhin `S.offers` (ids), `S.chooseBlessing(id)`, `S.blessings` (ids, Bronze/Silber dürfen mehrfach vorkommen). `S.blessing(id)` liefert zusätzlich `rank: 'bronze'|'silber'|'gold'` und `source` (Text); `ghost` nur bei Gold. Neu: `S.offerKind` = 'geister' | 'beute', `S.nextGhost()` = Wellen bis zum nächsten sicheren Geisterbesuch, `S.freeRolls` = verbleibende Gratiswürfe. Definitionen in data.js unter `G.BOONS` (Bronze/Silber) neben `G.BLESSINGS` (Gold).

## Großes Schlachtfeld und neues Gelände (Wunsch der Nutzer; ersetzt ältere Maße in diesem Dokument)
- Feld jetzt 24 Spalten × 13 Zeilen: `G.CFG.W = 24, H = 13, BUILD_MIN = 3, BUILD_MAX = 21, CASTLE_X = 23.2`. x 0..24, z 0..13. Spalten 0-2 sind Waldrand (Aufmarsch der Gegner), danach ist die ganze Breite und Tiefe bebaubar, außer Bachbett, Felsen und Steilhang. Alle Dateien lesen die Maße aus G.CFG, keine festen Zahlen.
- Neue Datei **js/terrain.js** (geladen nach data.js, vor sim.js; gehört dem Welt-Agenten) ist einzige Quelle für: `G.height, G.streamX, G.inWater, G.ROCKS, G.isRock, G.isSteep(c,r), G.canBuild, G.terrain`. sim.js und data.js definieren davon nichts mehr. `G.blocked(c,r)` = für Gegner unpassierbar (Fels oder Steilwand), für Wegsuche und Bewegung. `G.GATE = {x, z}` = Burgtor, dorthin laufen die Gegner.
- Gelände natürlich statt Kuppeln: zusammenhängender, unregelmäßiger Höhenzug mit Sattel, sanften Auf- und steilen Abhängen, eine Terrasse, ein Hohlweg, eine flache Aue am Bach mit Furt und Holzbrücke, langer Anstieg zur Burg. Höhen etwa −0.5 bis 2.6.
- Neue Geländeart `furt`/`ufer` am Bach (Gegner im Wasser langsamer), sonst wie bisher.
- Raster: nur im Umkreis des Zeigers (beim Ziehen um das Zielfeld), sonst unsichtbar; am Rand weich ausgeblendet (`world.gridAt([x,z,stärke])`, Werte `grid`, `gridStrong`, `gridNear`, `gridFar` in `LOOK`). Auf Schnee bei Tag dunkle Linien.
- **Weglinie, eine Mitte für alles:** `G.weglinie(k)` (`js/wegsuche.js`) → `{ k, side, p, len, at(s), naechste(x, z, von, bis) }`. Der gemalte Weg, die Pfeile und die Gegner benutzen alle diese Linie, niemand rechnet eine eigene. Sie geht um Felsen und Mauern herum und mittig über Brücken. Prüfung: `test/weglinie.test.js`.
- **Gegner auf der Linie:** `e.linie` = Nummer der Weglinie (−1 = keine, etwa Flieger), `e.s` = Weglänge auf ihr, stetig auch neben dem Weg (nur ein Satz über die Front oder der Wurf vom Tor lässt sie springen), `e.face` in Laufrichtung. Alle drei stehen schon beim Auftreten. crowd.js stellt damit die Marschkolonne auf: Der Mann in Reihe n steht bei `at(e.s − n · Abstand)`.
- **Marsch** (sim.js, `marschiere` und `folge`): Ziel ist ein Punkt voraus auf der Linie, dazu ein kleiner fester Versatz (`e.quer`, höchstens `C.STROM.VERSATZ`; Große gehen in der Mitte). Wer abgedrängt wurde, kehrt schräg zurück; ist die Linie weit weg oder etwas dazwischen, führt ein Rückwegfeld ohne Zufall um die Hindernisse. Marschierende halten Abstand nach vorn statt zur Seite, deutlich Schnellere ziehen vorbei.
- **Auftreten:** `marschordnung` macht aus jeder Welle einen Strom: Blöcke gleicher Art, alle auf einer Linie beim selben Startwert am Waldrand, Abstände nach Tempo, nur so viele Wege zugleich, dass die Kolonnen fast aneinander anschließen. Werte in `C.STROM` (data.js); `MARSCH` ist der Regler für das Tempo auf dem Weg. Gerufene: `S.spawn(key, x, z, seite, rufer)` übernimmt die Linie des Rufers, `S.ruf(key, n, rufer)` lässt ein Rudel vom Waldrand nachrücken.
- Wege der Gegner: Ist ein Trupp auf dem Feld gewählt, laufen Pfeile auf den Wegen seiner Seite zum Tor (`js/wegpfeile.js`), genau auf `G.weglinie`. `S.pfade(seite)` liefert dafür die Linien vom Waldrand bis zum Tor als Punkte im Abstand .2 (nur lesen; `S.wege` ist etwas anderes: die Wegwahl nach einer Welle). Prüfung: `test/wegpfeile.test.js`.

## Leben auf der Karte (js/life.js, geladen nach models-world.js)
`G.M.life()` → `{group, update(t, {phase, threat}), clear()}`; view.js hängt group in die Szene. Reine Stimmung ohne Einfluss auf Regeln.

## Große Trupps: 20-25 Mann (Wunsch der Nutzer, ersetzt die Truppstärken weiter oben)
- `G.squadSize(e)`: eigene Trupps Stufe 1/2/3 = 20/22/25, Schildwachen und Speerträger je +0, Unterstützer und Assassinen 20-22; Plünderer 24, Söldner 22, Wiedergänger 23, Wegelagerer 20, Wölfe 20. Beschworene bleiben kleinere Gruppen (Tote und Schatten je 6-8). Riesen, Knochenwall und Setzschild bleiben einzeln, der Setzschild wird eine Reihe von Schilden in Truppbreite.
- **Stellfläche 2×2 Felder** (`G.CFG.FOOT = 2`): `u.c, u.r` ist das obere linke Feld (kleinstes c und r), Mitte `u.x = c + 1, u.z = r + 1`. Gesetzt wird weiter in Schritten von einem Feld, Trupps dürfen sich nicht überlappen. `G.canPlace(c, r)` = alle vier Felder bebaubar. `S.unitAt(c, r)` findet den Trupp, der dieses Feld bedeckt. Geländebonus und Höhe gelten am Mittelpunkt bzw. gemittelt über die vier Felder (`G.terrainAt(c, r)` für die Stellfläche; `S.rangeAt` rechnet damit).
- Ablegen auf einem anderen Trupp = tauschen/aufwerten/verschmelzen. Bei freiem Feld mit Überlappung rastet die Vorschau auf den nächsten gültigen Platz in höchstens einem Feld Abstand ein: `S.snap(unit, c, r)` → {c, r} | null.
- `V.pickCell` liefert weiter das Feld unter dem Zeiger; ui.js rechnet daraus den Ankerpunkt (Zeiger = Mitte des Trupps) und nutzt S.snap.
- Gegner kommen in weniger, dafür größeren Haufen: grob halb so viele Gruppen je Welle mit doppelter Kraft, höchstens etwa 16 Gruppen gleichzeitig. Block-, Reichweiten- und Abstandsradien passen zur Truppgröße (etwa 1.9 Durchmesser), Gegnergruppen überlappen sich nicht.
- Leistungsziel: 700 Mann flüssig auf normalem Laptop, 1000 ohne Einbruch auf starkem Rechner, mit vereinfachten Modellen in der Menge und einstellbarer Dichte.
- **Männer kleiner** (Wunsch der Nutzer): einfache Männer etwa 25 % kleiner als bisher in crowd.js, Hauptmann und Fahnenträger etwa 15 % kleiner und damit weiter erkennbar. Riesen behalten ihre Größe. Feldzeichen bleiben groß, sie tragen die Lesbarkeit. Alles über EINEN Wert `G.CFG_VIEW.man` (Standard 0.75) in crowd.js einstellbar.
- **Truppbild, verbindlich** (Nutzer: bisher "komplett cramped", soll nach echten Truppen aussehen; ersetzt die Größenangaben darüber): `G.CFG_VIEW.man` Standard **0.55** der bisherigen Männergröße, Hauptmann und Fahnenträger 0.68. Abstand von Mann zu Mann mindestens das 2-fache der Schulterbreite, zwischen den Männern muss Boden sichtbar sein. Beispiel Block: 6 breit × 4 tief auf 1.7 × 1.7 Feldern, zum Nachbartrupp mindestens 0.3 Felder frei. Klare Umrisse: Rechteck (Schildwachen, Speerträger), zwei bis drei lange dünne Reihen (Schützen), Keil (Assassinen), loser Haufen (Plünderer).

### Heerzug: Gegner marschieren als Kolonne (js/crowd.js: `MARSCH`)
Wunsch der Nutzer: ein durchgehender Strom statt einzelner Haufen. In den Regeln bleibt ein Haufen EIN Gegner, nur das Bild verteilt seine Männer auf der Weglinie (`e.linie`, `e.s`). Fehlen die Felder oder ist `e.linie` −1, gilt die alte Kampfform.
- Die Kolonne reicht von `VOR` = .6 Feldern vor `e.s` bis `lang − VOR` dahinter. **`G.MARSCH[key].lang` ist zugleich der Abstand, bei dem zwei Haufen nahtlos anschließen** (2.5 bis 3 Felder; bei zwei Arten hintereinander `VOR` des hinteren plus `lang − VOR` des vorderen = `lang` des vorderen). Dort stehen auch Reihen, Breite, Streuung, Gleichschritt und Nachzügler je Art. Ohne Eintrag marschiert eine Art wie Plünderer.
- Mit `e.tgt`, bei `conf`, `lure`, mehr als einem Feld neben der Linie oder nach .7 s Stillstand rücken die Hinteren auf dem Weg auf und fächern in die Kampfform. `stun`, `sleep`, `frost`, `root`, `down` halten jeden, wo er ist.
- Am Waldrand hängt das Bild hinter `e.s` zurück (`sicht`, höchstens 4 Felder, aufgeholt nach 8), damit niemand am Kartenrand aufploppt. Ist ein Haufen im Tor (`e.gone`), läuft der Rest seiner Kolonne noch hinein.
- `engeOf` staucht die Breite an Felsen, Mauern und Brücken. Riesen, Anführer, Flieger und eigene Trupps sind nicht betroffen.

### Lage im Gelände (js/terrain.js), Angaben als Felder c,r (Ecke oben links der 2×2-Stellfläche)
- **Kuppe**: c 9-15, r 0-2, Höhe bis 2.4, etwa +29 bis +31 % Reichweite, Steilwand nach vorn (r 3-4, c 9-12, unpassierbar). Gute Plätze: 9,1 · 11,1 · 13,1. **Sattel** c 14-16, r 2-3, zweiter Rücken c 15-19, r 0-1.
- **Terrasse** (Südrücken): c 10-13, r 7-9, Höhe 1.1-1.5, flacher Absatz bis c 18 (etwa 1.0). Gute Plätze: 10,8 · 12,8 · 15,8.
- **Hohlweg**: zwischen beiden, c 8-17, r 4-6, Engstelle c 10-13. Riegel: 10,5 · 12,5.
- **Furt**: `G.FORD` (etwa x 4.7, z 5.6) · **Holzbrücke**: `G.BRIDGE` (z 10.5) in der **Aue**, c 6-18, r 10-12.
- **Tor**: `G.GATE` = x CASTLE_X, z 6.5; Anstieg ab c 17. Wege der Gegner als Punktlisten: `G.ROUTES` (0 = Hohlweg, 1 = Aue). Ein dritter, steiler Weg führt hinten über die Kuppe.
- `G.height` ist die Standhöhe (auf der Brücke die Bohlen), `G.land` der nackte Boden, `G.waterY(z)` der Wasserspiegel, `G.noise(x,z)` 0..1.
- **Truppstärke nach Rolle** (Wunsch der Nutzer, ersetzt die Zahlen für eigene Trupps darüber), Stufe 1/2/3: Schildwache 20/22/25, Speerträger 20/22/25, Bogenschütze 18/20/22, Assassine 10/12/14, Totengräber 10/12/14, Alchemist 8/10/12, Imker 8/10/12, Glöckner 5/6/7. Fusionen: Mittelwert beider Klassen auf der jeweiligen Stufe, mindestens 6. Gegner und Beschworene unverändert. Kleine Gruppen füllen die Stellfläche nicht künstlich: Sie stehen locker um den Hauptmann, der etwas größer und auffälliger ist (Glöckner: ein Karren oder Tragegestell mit großer Glocke, dazu Träger). Reine Darstellung, Regeln unverändert.

## Realistische Karte (Wunsch der Nutzer, Vorrang; ersetzt frühere Low-Poly- und Farbausgabe-Vorgaben)
Ziel: Manor-Lords-Stimmung, spätes Herbstlicht. Nichts darf mehr nach harten Dreiecken aussehen. Die Karte ist am wichtigsten, Trupps danach.

**Farb- und Lichtweg (view.js, kit.js: Darstellungs-Agent)**
- `outputEncoding = sRGBEncoding`, `toneMapping = ACESFilmicToneMapping`, `physicallyCorrectLights` bleibt aus. Farbwerte in PAL bleiben sRGB-Hexwerte; `K.mat/K.tint/K.make` rechnen selbst nach linear um. Für eigene Eckenfarben: `K.lin(hex)` liefert eine lineare THREE.Color. Eigene ShaderMaterials (Effekte, Leben, Balken) müssen danach gleich aussehen wie vorher.
- `G.LOOK3D = { exposure, ... }` in models-world.js; view.js liest `exposure`.
- Umgebungslicht: models-world.js liefert `world.env` (Textur aus PMREM eines gemalten Himmels), view.js setzt `scene.environment`. Weltbauer bekommt dafür den Renderer: `G.createWorld(scene-Argumente wie bisher, plus renderer)`; genaue Signatur legt der Welt-Agent fest und trägt sie hier ein.
- Nachbearbeitung selbst geschrieben (r128-Kern, keine Zusatzdateien aus dem Netz): Umgebungsverdeckung (SSAO) in halber Auflösung, zurückhaltendes Leuchten, leichte Farbstimmung und Randabdunklung, Kantenglättung. Abschaltbar.
- Qualitätsstufen `V.setQuality('hoch'|'mittel'|'niedrig')`, automatische Rückstufung bleibt.

**Oberflächen `js/surfaces.js` = `G.SURF` (Welt-Agent, ZUERST liefern)**, lädt nach kit.js, alles beim Start prozedural erzeugt, kachelbar, läuft über file://
- `G.SURF.tex(name)` -> `{ map, normalMap, roughnessMap }`, Namen: `grass, dirt, mud, rock, stonewall, plaster, wood, planks, thatch, shingles, bark, leaves, needles, cloth`. `map` in sRGB, mittlere Helligkeit nahe neutral, damit Eckenfarben tönen können.
- `G.SURF.mat(name, { color, scale, vertexColors, side, alphaTest })` -> MeshStandardMaterial; Projektion über Weltkoordinaten (triplanar), damit Bauteile keine UVs brauchen. Bei InstancedMesh über Instanzkoordinaten.

**Dateien und Zuständigkeit**
- `models-world.js` (Welt-Agent): Boden, Bach, Felsen, Licht, Himmel, Nebel, Zusammenbau. Ruft die beiden folgenden auf und entfernt seinen alten Code dafür erst, wenn sie da sind.
- `js/world-nature.js` = `G.buildNature(ctx)` (Natur-Agent): Bäume, Büsche, Gras, Laub, Totholz, Schilf, Blumen.
- `js/world-buildings.js` = `G.buildBuildings(ctx)` (Bauten-Agent): Burg, Mauern, Tor, Palas, Kapelle, Dorf, Brücke, Zäune, Karren, Bildstock, Fackelhalter.
- `ctx = { K, SURF, P, OX, OZ, rng, ground(x,z), pathDist(x,z), laneDist(x,z), slope(x,z), group, TIME, sun }`, Koordinaten wie im heutigen models-world.js. Rückgabe `{ group, update(time, dt, o), ...Lagepunkte }`; Bauten liefern die Werte für `G.WORLD_SPOTS` und die Fackel- und Fensterlichter, Lage und Maße von Tor, Wehrgang und Häusern bleiben gleich.
- Ladereihenfolge: ..., kit, surfaces, figures, geraet, world-nature, world-buildings, models-world, life, ...

**Rahmen**
- Spielbarkeit zuerst: Trupps und Balken heben sich klar vom Boden ab, Boden im Spielfeld ruhiger als am Rand. Bebaubarkeit und Höhen aus terrain.js bleiben unverändert, sichtbarer Boden höchstens 0.08 daneben.
- Welt höchstens 1,5 Mio. Dreiecke in Stufe „hoch", 120 Zeichenaufrufe, Aufbau unter 2,5 s. „mittel" etwa die Hälfte. Schattenwurf kleiner Dinge weglassen.

### Stand Welt-Agent
- `js/surfaces.js` ist da und überall eingebunden, Musterseite `test/surfaces.html`. Alle Optionen stehen im Kopf der Datei; wichtig: `proj: 'wall'` für ebene gedrehte Mauern und Dächer, `proj: 'uv'` (UVs in Weltmaßen) für Türme, Balken und Blattkarten, `turn` dreht die Maserung, `vertex`/`fragment`/`uniforms` für Wind und eigene Farben (`uT` = Zeit). Zusammengefasste Netze brauchen glatte bzw. eigene Normalen, Farben in Ecken linear (`K.lin`).
- `leaves` und `needles` haben Alpha als Umriss, sind aber Streuflächen. Für einzelne Zweigkarten eigene Textur über `G.SURF.make(name, größe, pixel, s => …)` malen, danach `G.SURF.mat(name, { proj: 'uv', alphaTest: .5, side: THREE.DoubleSide })`.
- Dunst, warme Aufhellung zur Sonne und Bodennebel stecken künftig im allgemeinen Nebel (ShaderChunk, von models-world.js gesetzt) und gelten für jedes Material mit `fog: true`. Bitte keinen eigenen Dunst einbauen.
- Aufruf der Welt: `G.M.world({ renderer })`; Rückgabe zusätzlich `env` für `scene.environment` und `setQuality(stufe)`. Ohne Renderer läuft alles, nur ohne Umgebungslicht. Aufbauzeiten je Abschnitt in `G.LOOK3D.times`. `ctx` enthält zusätzlich `quality, shade, noise, LOOK, HOUSES, CHURCH, FIELDS, WALL, LANES, built, fieldAt, nearCastle, inYard`.
- Vorsicht in eigenem GLSL: three r128 belegt `r0 r1 r4 r5 r6 v0 v1 v4 v5 v6 m0 m1 m4 m5 m6` als Makros, solche Variablennamen führen zu nicht übersetzten Shadern (Teile verschwinden).

## Stufe „ultra" (Wunsch der Nutzer: im Web alles herausholen, so realistisch wie möglich)
Geht den Grenzen im Abschnitt „Realistische Karte" vor. Zielrechner RTX 3080, 1920x1080, 60 Bilder/s: GPU-Bildzeit höchstens 12 ms in einer großen Welle.
- Stufen `ultra|hoch|mittel|niedrig`. `ultra` ist Start auf starken Rechnern, automatische Rückstufung bleibt. Der bisherige Rahmen (1,5 Mio. Dreiecke) gilt für `hoch`.
- `ultra`: bis 5 Mio. Dreiecke im Bild insgesamt (Boden/Fels 1,2, Natur 2,4, Bauten 0,8, Trupps und Leben 0,6), 250 Zeichenaufrufe, Texturen 2048 (Boden, Fels, Mauer) bzw. 1024, Anisotropie 16, Aufbau bis 6 s mit Ladebild.
- Darstellung: Schattenkaskaden oder eng geführte 4096er Karte mit weichem, nach Abstand breiterem Halbschatten; SSAO voll aufgelöst; Lichtbahnen und Höhennebel; Durchscheinen bei Laub, Gras, Stoff; Spiegelung im Bach; leichte Tiefenunschärfe nur am Bildrand/fern, nie im Spielfeld; zeitliche oder mehrfache Kantenglättung ohne Schlieren.
- WebGLRenderer mit `powerPreference: 'high-performance'`. Der Rechner hat auch eine Intel-Grafik: Bei jeder Messung den Namen aus WEBGL_debug_renderer_info mit angeben, sonst zählt sie nicht.
- Farbweg: Abschnitt „Farbausgabe" gilt. Renderer bleibt linear ohne Tonwertkurve, ACES und sRGB im letzten Durchgang. K.lin(hex) für Ecken-, Instanz- und Shaderfarben, K.show(hex) für Unbeleuchtetes.
- Lesbarkeit der Trupps bleibt Pflicht. Maßstab ist das Bild aus der Spielkamera: erst Licht, Umrisse und Oberflächen, dann Dreieckszahlen.

### Was js/view.js für „ultra" bereitstellt
- `V.setQuality('ultra'|'hoch'|'mittel'|'niedrig')`, jede andere Angabe = automatisch. Startstufe nach Grafikkarte (RTX, RX 6000/7000, Arc, Apple M → ultra; Intel → mittel). Zurückgestuft wird nach GPU- und CPU-Zeit über 15,5 ms in zwei Messfenstern hintereinander.
- Die Welt bekommt die Startstufe mit: `G.M.world({ renderer, quality })`; spätere Wechsel über `world.setQuality(k)`.
- Ladebild: `V.progress` (0..1) und `V.ready`. `G.createView` selbst rechnet am Stück, das Ladebild muss also vorher schon auf dem Schirm sein (zwei requestAnimationFrame warten). Danach `V.frame(dt)` laufen lassen, bis `V.ready` wahr ist.
- Sonnenschatten: Der PCFSoft-Zweig von three ist ersetzt, Halbschatten wächst mit dem Abstand. view.js setzt `sun.shadow.radius` und in ultra 4096 Kartengröße; Ausschnitt und Bias der Sonnenkamera gehören der Welt.
- Lichtbahnen und Höhennebel aus der Schattenkarte: `G.LOOK3D.shafts = { color, strength (Standard 0.5), height (Standard 2.2) }`. strength 0 schaltet ab.
- `V.stats`: calls, tris, trupps, gpu (Name), gpuMs (echte Zeit der Karte), cpuMs, stufe, px.

## Echte Texturen und Scans (`assets/`, CC0 von Poly Haven, von den Nutzern freigegeben)
- Je Oberfläche `assets/<name>/diff.jpg` (sRGB), `nor.jpg` (OpenGL-Normalen), `arm.jpg` (R = Verdeckung, G = Rauheit, B = Metall), `disp.jpg` (Höhe, für Höhenmischung). Zuordnung: `grass`=leafy_grass, `leaves`-Boden=leaves_forest_ground, `dirt`=forest_ground_04, `mud`=brown_mud_03, `rock`=mossy_rock, `pebbles`=river_small_rocks, `stonewall`=medieval_blocks_03, `rubble`=rustic_stone_wall_02, `plaster`=clay_plaster, `planks`/`wood`=old_planks_02, `thatch`=reed_roof_04, `bark`=pine_bark. Nadeln, Blätter, Schindeln, Stoff bleiben prozedural.
- `assets/rock_face_01|02/*.gltf` + `.bin` + `textures/`: gescannte Felsen (20.000 und 30.000 Dreiecke) für Felswand und große Brocken. GLTFLoader ist nicht im r128-Kern: kleinen eigenen Leser für genau diese Dateien schreiben, ferne Kopien vereinfachen.
- `assets/sky/sky_1k.hdr`: Abendhimmel (RGBE) für das Umgebungslicht über PMREM; Leser ebenfalls selbst schreiben. Sonnenrichtung der Szene bleibt maßgeblich.
- `G.SURF` lädt die Bilder asynchron: `G.SURF.ready` (Promise) und `G.SURF.progress` für das Ladebild. Über file:// verbietet der Browser Bilder in WebGL: dann und bei Ladefehlern still die prozeduralen Texturen behalten. Spielstart wartet höchstens 15 s.
- Stufe mittel/niedrig: Bilder auf 1024/512 verkleinern. Speicher auf der Grafikkarte in ultra unter 1,5 GB.
- Die Fotos in Farbe und Helligkeit an PAL angleichen, damit alles aus einem Guss wirkt; Lesbarkeit der Trupps geht vor.

### Stand Welt-Agent: Fotos sind drin
- `js/surfaces.js` lädt sie selbst beim Start, `tex` und `mat` bleiben unverändert, fertige Materialien ziehen von allein nach. Neue Namen: `rubble`, `pebbles`, `litter` (Laubboden; `leaves` bleibt die gemalte Blatttextur). `wood` bleibt gemalt, weil das Bretterfoto Fugen hat und an einzelnen Balken falsch wirkt; für Bretterflächen `planks` nehmen.
- Fotos behalten ihre eigene Farbe nur als Abweichung vom Mittel: Der Ton kommt weiter von `color` bzw. Eckenfarben. Ohne `color` gilt der Fototon.
- Wer eigene Shader baut: `tex(name).uMap, uPack, uMean, uInv` sind gemeinsame Uniforms, die beim Austausch mitwandern (`uPack`: rg Normale, b Rauheit, a Höhe).
- Ladebild: `G.SURF.progress` und `G.SURF.ready`; vollständig samt Felsscans und Himmelsfoto ist `world.ready`. Beide werden auch bei Fehlern erfüllt. Die Obergrenze von 15 s setzt die Startseite.
- `G.SURF.load(px)` stellt die Bildgröße um; `world.setQuality` ruft es auf (2048, mittel 1024, niedrig 512).

### Lesbarkeit der Trupps (js/view.js, js/crowd.js)
- Gegner bekommen rötlich-dunkle Kleidung und eine rote Randkante, eigene Leute hellere, sattere Kleidung und eine cremefarbene. Dunst wirkt auf Männer nur zu 40 %.
- Niedergetretenes Gras: view.js führt eine kleine Karte des Feldes und hängt sich nach dem Aufbau über `duck()` an die Materialien der Netze `natur-gras`, `-segge`, `-stroh`, `-hochgras`, `-kraut`, `-farn`, `-blumen`. Diese Namen und `#include <project_vertex>` im Shader bitte beibehalten.
- `G.CFG_VIEW.scene` und `G.CFG_VIEW.levels` sind zum Messen offen; `dauer(bilder)` in test/messung.js misst ohne Bildtakt.
- `G.SURF.lightShadow(fragmentShader, sucher, weich)` (in `onBeforeCompile`) liest den Sonnenschatten mit weniger Proben; Boden 6/12, Pflanzen 4/6, Standard aus view.js 8/20. Der Boden wird nach allem anderen gezeichnet (`renderOrder` 5), damit Verdecktes nicht gerechnet wird.
- Die Netznamen `natur-gras`, `natur-segge` usw. nicht ändern: view.js duckt diese Pflanzen unter Trupps.

## Figuren (`js/figures.js`, `G.F`)
- `G.F` erbt von `G.K` und baut alle Figuren (Klassen, Fusionen, Gegner, Mannschaft). `kit.js` bleibt für Welt, Dorf und Ersatzfiguren.
- `aSurf` (vec3): Art (0 Stoff, 1 Metall, 2 Kette, 3 Haut/Knochen, −1 Leder, −2 Fell, −3 Holz), Verdeckung, Kante. Nach `clone()` eines Materials `F.shine(mat)` erneut aufrufen.
- Auflösung: voll, `F.mid(build, q)` für Trupps, `F.low(build)` für Schatten, Gefallene und schwache Rechner.
- Gelenke: `foreL/R`, `shinL/R`, `footL/R`. `F.pose` bewegt, `F.limp` legt hin, Angriffsstile: swing, thrust, shoot, bolt, throw, ring.

## Wellenspiel (gewählte Karte, Karte des Tages)
- `createGame({ heer: true, wellen: true, tag })`: `S.ziel` (sonst 10) = 15 Wellen auf einer Karte, der Anführer kommt zuletzt, danach der Endlos-Modus. Werte in `CFG.WELLEN`. Keine Reise, kein Ahnenbaum, alle Fusionen frei.
- **Wo die letzte Welle zählt, immer `S.ziel` nehmen, nicht `CFG.WAVES`.** `G.waveScale(w, ziel)` und `G.waveDmg(w, ziel)` ebenso.
- Ruhm, Taten und Buchstaben gibt es nur im Run (`js/chronik.js`, `g.wellen`). Rekord getrennt: `mem.bestWellen`.
- **Start im Menü:** `goto({ koop, karte, los: 1, art: 'wellen' })`. Ohne `los` landet man in der Startansicht, ohne `art` beginnt ein Run. Online gibt es nur den Run. Test: `test/wellen.test.js`.

## Endlos-Modus
- `S.goOn()` geht nur aus Phase `won` und setzt `S.endless`. Werte in `CFG.ENDLESS`: alle `BOSS` Wellen ein Anführer, `HP`/`DMG` je Welle, `MAX` Trupps.
- `S.composition(w)` würfelt aus `S.trail` und der Welle, bleibt also nach dem Laden gleich.
- Nach Anführern `offerKind 'fluch'` mit drei Einträgen aus `G.CURSES` (Gabe und Nachteil, beides bis zum Ende). Rekord: `mem.best`.

## Laden
- `S.shop[i]` ist `null`, `'klasse'` (Stufe 1) oder `'schlüssel:stufe'`. `S.offer(ware)` liefert `{ key, lvl, cost }`.
- `CFG.MARKET` steuert, ab welcher Welle Stufe 2, Fusionen und Fusionen auf Stufe 2 ausliegen und wie oft. In der ersten Welle liegt die neue Ware sicher einmal aus, außer der Laden war eingefroren.
- `S.frieren(an)` (Aktion `eis`, je Spieler `S.eis`): kostenlos. Beim nächsten Wellenwechsel bleiben die Angebote liegen, leere Plätze und verbannte Klassen werden nachgefüllt; danach taut der Laden von selbst auf. `reroll()` taut sofort auf.
- Preise in `CFG.CLASS_COST` und `CFG.FUSION_COST`, nie unter dem Verkaufswert (`S.value`) und nie billiger als selbst kombiniert (Wunsch der Nutzer: Kaufen soll nicht zu schnell stark machen). Beim Nachstellen prüfen, dass ein Bot, der starke Ware bevorzugt, nicht öfter gewinnt als einer ohne sie.

## Tag und Nacht, Zauber (Wunsch der Nutzer)
- `js/view.js`, `DAY`/`daylight`: sechs Wellen sind ein Tag (heller Tag, goldener Abend, blaue Stunde, tiefe Nacht, Morgengrauen, Vormittag; Namen in `G.DAYTIME`, data.js). In der Schlacht rückt die Zeit sichtbar vor. Nur Stimmung, keine Werte. Zum Testen: `G.CFG_VIEW.hour = 0..5`, mit `delete` wieder frei.
- Laternen stehen am Wegrand (Wunsch der Nutzer, nicht an den Trupps): gebaut in `js/world-buildings.js` (`lantern`), Plätze in `G.WORLD_SPOTS.lamps`, höchstens 32 Lichter samt Lagerfeuer und Tor. Die Nachbearbeitung (`end`) hellt damit nachts den Boden auf. `G.LOOK3D.exposure` bleibt fest.
- Fundstücke (Karren, Räder, Kisten, Vogelscheuche) stehen ebenfalls in `js/world-buildings.js`, reine Zierde ohne Einfluss auf Wege und Stellflächen.
- `js/magic.js` (`G.M.magic()`): Glühwürmchen, Blütenstaub, leuchtende Pilze, Laternenschein. Glühwürmchen **dezent** halten (Wunsch der Nutzer), im Kampf keine über dem Feld.

## Koop-Karte (js/terrain-koop.js)

Aktiv nur mit `G.KOOP` (2 bis 6 Seiten, 1 = Zufallskarte im Solo, siehe unten), im Browser `index.html?koop=3&karte=123`. Auf claude.ai kommen Adressparameter nicht an, dort liegt die Wahl in `sessionStorage` (`goto` in `js/ui.js`). Ohne `G.KOOP` bleibt alles bei der Solo-Karte, Solo rechnet Zahl für Zahl wie vorher.

- **Karte:** 76 × 76 Felder, sechseckige Burg in der Mitte, ringsum eine durchgehende Landschaft. Jede Seite hat ein Sechstel. Unbenutzte Seiten sind Wald. Keine toten Flächen zwischen den Seiten einbauen.
- **Kartensamen `G.MAPSEED`:** erzeugt Hügel, Wege, Bachring, Nebenarme, Teiche, Zuläufe und Felsen. Gleicher Samen und gleiche Seitenzahl ergeben dieselbe Karte. `G.mapCheck()` verwirft Entwürfe mit ungleichem Platz, zu wenig Anhöhen oder versperrten Wegen.
- **Richtung nie über x rechnen:** `G.prog(x,z)` ist die Tiefe (0 Waldrand, 23,2 Tor, solo = x), `G.outward(x,z)` zeigt zum Wald (solo −1, 0), `G.faceOut` die Blickrichtung dorthin, `G.sideOf` die Seite, `G.toWorld(i, x, z)` rechnet Solo-Koordinaten auf Seite i um.
- **Wasser:** `G.waterDist(x,z)` < 0,72 ist nass. Gegner waten langsamer, bauen geht dort nicht.
- **Kommandant:** `G.command(spieler, x, z)` 0..1, Werte in `G.CFG.COMMAND`. Er steht auf dem Torhaus (Modell `unit:kommandant`, Umhang in Spielerfarbe) und stärkt nur eigene Trupps, auch auf fremden Seiten.
- **Spieler:** `S.players[i]` = Gold, Reserve, Laden, Gratiswürfe. `S.gold`, `S.bench` usw. meinen immer den Spieler `S.cur`. Trupps tragen `owner`, bewegen und verkaufen darf nur der Besitzer. Die Obergrenze gilt je Spieler (`S.fielded()`). Burg und Boni sind gemeinsam.
- **Wellen:** `S.sideComp(w)` gibt die Schar je Seite, `S.pressed(w)` die Seite, die es am härtesten trifft.
- **Darstellung:** `V.setSide(i)` dreht die Kamera zur Seite. Mauerstück, Tor und Eckturm werden einmal gebaut und sechsmal aufgestellt (`bau-ring-*`), Pflanzen liegen in Kacheln, damit nur der sichtbare Teil gezeichnet wird. `js/life.js` läuft nur im Solo, im Koop übernimmt `js/life-koop.js`.
- **Burghof:** `js/world-yard.js` baut Platz, Straßen und sechs Viertel (`G.YARD`, `G.quarterAt(k,x,z)`): Schmiede, Kapelle, Markt, Stall, Lager, Brunnen. `G.WORLD_SPOTS.yard` nennt Höhe und Maße, `G.WORLD_SPOTS.flames` alle Feuerstellen `{x,y,z,s}`. `js/life-koop.js` zeichnet Bewohner, Wachen, Tiere, Flammen und Funken.
- **Tests:** `node test/koop.test.js` (2, 3, 4 und 6 Spieler), einzelne Karte mit `KARTE=42 node test/koop.test.js 3 5`.

## Neue Klassen, Fallen und Effekte

Fallensteller (`falle`), Rattenfänger (`floete`) und Laternenträger (`licht`) mit ihren 27 Fusionen liegen in eigenen Dateien, damit zwei Leute gleichzeitig arbeiten können, ohne sich in die Quere zu kommen:

| Datei | Inhalt | geladen |
|---|---|---|
| `js/acts-neu.js` | Verhalten, Fallen, Zustände: `G.ACTS_NEU(X)` → `{ acts, step, die }` | vor `sim.js` |
| `js/effects-neu.js` | Effekte: `G.FX_NEU(X)`, Fallen auf dem Feld: `G.createTraps({ scene })` → `{ group, update(liste, dt, T), warm(), clear() }` | vor `effects.js` |
| `js/tips-neu.js` | Texte für die Tooltips, ergänzt `G.TIPS` | nach `tips.js` |

- **Aufgebot:** `S.pool` nennt die 8 von 11 Klassen, die ein Run anbietet (`G.ROSTER`). Es wird mitgespeichert; ältere Stände bekommen die ersten acht. Der Übungsplatz hat alle.
- **Fallen:** `S.traps`, je `{ id, kind, x, z, r, owner, uses, wait, sprung, click, ttl, alive }`, `kind` ist `eisen`, `draht`, `pfahl`, `fass`, `nest`, `grab` oder `grube`. `sprung` läuft nach dem Auslösen hoch.
- **Zustände am Gegner:** `root` (festgehalten), `sleep`, `lure` mit `lureTo`, `lit` mit `litF` (nimmt mehr Schaden), `taunt` mit `tauntT`, `hoist`, `motes`, `jig`. Am Trupp: `guard` (halber Schaden), `beam` (Winkel des Leuchtturms).
- **Nacht:** `G.isNight(welle)` gilt für Regeln und Bild.
- **Neue Effekte in `S.fx`:** `dig snap blast smoke firework crit spike hands notes rats shine snare bite dance flash star beam ward soul strings cage`. `blast` kennt `r`, `color`, `big` und `dirt`.
- **Effekte und Kamera:** `FX.kick` ist die Stärke des Wackelns für dieses Bild, `FX.fight` sagt, ob gerade gekämpft wird. Beides setzt und liest `view.js`.
- **Test:** `test/view.html?s=neu&k=alch+falle,licht` zeigt bestimmte Trupps im Kampf, `await fang('blast', 9)` in der Konsole hält den Moment eines Effekts fest.

## Ladebild und Auswahl
- `js/load.js` läuft vor allen anderen Skripten: `LOADVIEW.set(0..1)`, `LOADVIEW.done()`. Das Bild ist eine Aufnahme aus dem Spiel (`assets/ui/burg-nacht.jpg`), bewegt wird nur `transform` und `opacity`.
- Solange die Ahnen da sind, trägt `body` die Klasse `haunted`. Segen, Beute und Handel nutzen die Karte `boonCard` mit einer Figur aus `V.portrait`. Welche Figur zu welcher Beute gehört, steht in `BRINGS`. Neue Einträge dort ergänzen, sonst erscheint nur ein Symbol.

## Online-Koop (server/, js/netz.js, js/netz-regeln.js, js/math.js)
Der Server rechnet dieselben Regeln mit (`sim.js` in einem eigenen `vm`-Kontext je Raum) und ordnet alle Aktionen. Übertragen werden nur Aktionen, jeder Rechner simuliert die Kämpfe selbst. Das klappt nur, wenn die Logik überall bis aufs letzte Bit gleich rechnet. **Regeln für alle, die `sim.js`, `acts-neu.js`, `terrain*.js` oder `data.js` ändern:**
- **Rechnen:** nur `G.MATH` (in den Dateien als `Math` eingebunden), kein `**` (stattdessen `Math.pow`), kein `Math.random`, keine Uhrzeit. Zufall nur über `rng`. Browser runden `Math.sin` und Co. verschieden.
- **Zustand:** Neue Felder an Trupps, die im Kampf wirken, in `reset(u)` zurücksetzen oder in `S.save()`/`S.load()` aufnehmen. Kennnummern (`u.id`, `e.id`) dürfen das Ergebnis nicht beeinflussen, dafür gibt es `e.sway`.
- **Darstellung** darf den Spielstand nur lesen.
- **Prüfen:** `node test/netz.test.js` nach jeder Änderung an den Regeln. Der Test lädt vor jeder Welle eine Kopie neu und vergleicht jede Sekunde.

**Aktionen:** `G.TAT(S, spieler, name, argumente)` für `buy`, `reroll`, `eis`, `sell`, `combine`, `move`; Trupps heißen `['b', platz]` oder `['f', c, r]` (`G.refOf`). `ui.js` ruft nur `act(name, argumente, danach)`, das offline sofort und online nach Bestätigung wirkt.

**Nachrichten zum Server:** `neu`, `rein` (Code, Name, Token), `raus`, `los`, `lobby`, `da` (Karte geladen), `stand`, `tat`, `bereit`, `wahl`, `weiter`, `tempo`. **Vom Server:** `platz`, `raum`, `stand` (Samen, Spielstand, Schritt), `tat`, `nein`, `welle`, `takt`, `ende` (Schrittzahl und Fingerabdruck), `segen`, `weiter`, `fehler`, `ersetzt`. Weicht der Fingerabdruck ab, holt sich der Mitspieler den ganzen Stand neu.

**Ablauf:** Welle startet, wenn alle Anwesenden bereit sind. Über Boni entscheidet die Mehrheit, bei Gleichstand die frühere Stimme. Tempo und Pause gelten für alle. Fällt jemand aus, dürfen die anderen dessen Seite steuern, bis der Platz wieder besetzt ist. Ahnen gibt es online noch nicht.

## Belagerung (js/belagerung*.js, js/ui-duell.js, js/wegsuche.js, server/duell.js)
Idee und Messwerte: `KONZEPT-BELAGERUNG.md`. Adresse `?koop=1&duell=1&karte=N`, in Node `global.G = { KOOP: 1, MAPSEED: N, DUELL: 1 }`.
- **Karte:** `G.DUELL` schaltet in `terrain-koop.js` drei gleich lange Wege, zwei Querwege und drei Tore (`G.GATES`) ein. `G.sammel(c, r)` nennt den Weg eines Sammelplatzes am Waldrand oder -1.
- **Partie** (`belagerung.js`): `G.PARTIE_NEU` mit Phasen `aufbau` → `aufbruch` → `kampf` → `bilanz` → … → `ende`. Alles über `M.tat(p, name, args)`. `M.offen(p)` ist alles, was Spieler p vom Gegner wissen darf, `M.aufstellung(p)` der Kampf aus seiner Sicht. Verdeckte Reserve ist darin eine Schildwache mit `zu: 1`.
- **Kampf** (`belagerung-kampf.js`): `G.PARTIE_KAMPF(auf)` liefert ein `S` mit `S.bel`. Beide Seiten nutzen dieselben Trupps aus `sim.js`; `als(p, fn)` stellt `S.units`, `S.enemies` … auf die Sicht von p um. Fester Schritt 1/30 s. Befehle nur über `S.befehl(p, b, schritt)`, vorher fragen mit `S.prueft(p, b)`.
- **Lohn der Tore und Flanke:** Werte in `G.BELAG.LOHN` und `G.BELAG.FLANKE`. Alles wird aus dem Zustand der Tore abgeleitet, nichts davon steht extra im Spielstand: `S.gesperrt('pfeile')` nach dem Nordtor, `M.beute(p)` Gold je Runde nach dem Wassertor.
- **Gegenwehr** (`parry`, `hurt`) löst beim anderen keine weitere Gegenwehr aus, sonst entsteht eine endlose Kette.
- **Computergegner** (`belagerung-ki.js`): `G.PARTIE_KI(M, p, stärke, samen)` mit `aufbau`, `aufbruch`, `kampf(F, dt)`. Kennt nur `M.offen`.
- **Online:** Der Server führt die Partie und rechnet den Kampf in Echtzeit mit. Er ist maßgeblich. Vom Spieler: `los` mit `art: 'duell'`, dann `dtat` (mit `G.PARTIE_HASH`), `dbereit`, `dbefehl`, `dweiter`, `dauf`, `dstand`. Vom Server: `duell` (ganzer Stand nach jedem Wechsel), `dbefehl`, `dnein`, `dtakt`. Nach zwei Minuten Abwesenheit gilt eine Partie als aufgegeben.
- **Prüfen:** `node test/belagerung.test.js [karte]` und `node server/test-duell.js` nach jeder Änderung an den Regeln.

## Fertige Modelle (GLB aus Unreal, Blender …)
- `js/figures-glb.js` liefert alle Klassen, Fusionen, Gegner und Helfer aus `assets/figuren/liste.json`. Namen, Felder und Export: `assets/figuren/LIESMICH.md`. Gebaute Figuren gibt es nicht mehr. Solange ein Modell lädt, steht ein schon geladenes für es ein (Klasse der Fusion, sonst Wache oder Plünderer); scheitert ein Modell, folgt nach 10 Sekunden der nächste Versuch. Über `file://` gibt es keine Figuren, das Spiel sagt es (`G.GLB.fehler`).
- Wer eine Klasse, Fusion oder einen Gegner ergänzt, liefert das Modell gleich mit. `test/figuren.html` lädt alle und meldet Fehlendes.
- Trupps bekommen eine verkleinerte Fassung (`G.K.simplify` in `kit.js`, Haken `userData.glb` in `template()` von `crowd.js`).

## Online: Rechnung und Tempo (gilt vor älteren Angaben oben)
- Der Server rechnet keine Kämpfe mehr. Er ordnet Aktionen, gibt die Uhr vor und vergleicht Prüfsummen. Nach dem Kampf melden die Spieler `fertig` mit Welle, Schritt und Spielstand.
- Jeder Spieler hat eigene Würfel (`S.as(spieler, fn)`), deshalb wirken eigene Käufe und Züge sofort, ohne auf den Server zu warten. Alles Zufällige in Aktionen muss über `rng()` in `sim.js` laufen.

## Grafikstufen
- Außer in `ultra` wird die Schattenkarte nur bei Änderungen neu gerechnet; bewegte Figuren werfen dort keinen Kartenschatten. Die gefundene Stufe merkt sich der Browser (`ahnenwacht.stufe`), die Auflösung passt sich laufend an.

## Köpfe und Hände
Nur noch für die Burgleute im Hof (`js/life.js`).

`F.human(o)` ruft für jeden Menschen `F.gesicht(head, c)`, `F.haar(head, c)` und `F.hand(hand, side, c)` auf. `c.look` = `F.LOOK` (Vorgaben) + `o.look`; `head.userData.look` ist dasselbe Objekt, damit auch Kopfbedeckungen es lesen können.

| Datei | Inhalt |
|---|---|
| `js/figures-gesicht.js` | Schädel, Hals, Ohren, Augen, Lider, Nase, Mund, Falten, Narben. `F.punkt(look, x, y)` → `[x, y, z, nx, ny, nz]` auf der Haut vorn (z > 0), für alles, was auf dem Gesicht liegt |
| `js/figures-haar.js` | Haupthaar, Brauen, Bärte |
| `js/figures-hand.js` | Hände und Griffe |
| `js/figures-looks.js` | `F.LOOK` (Vorgaben) |

- Kopf örtlich: Blick +z, x nach links der Figur. Schädelmitte `[0, .08, .005]`, halbe Maße `.0625 × .085 × .0725`. Marken beim Standardkopf: Augen `±.024, .083`, Brauen `y .101`, Nasenspitze `0, .058, .088`, Mund `y .03`, Kinn `y -.004`, Ohren `±.063, .075, -.002`. Formwerte verschieben Marken höchstens um .008, sonst passen Helme nicht.
- Hand örtlich: Gelenk in der Faustmitte, Unterarm kommt von +y, Griffachse der Waffe legt `hold` fest.
- `look`-Felder, alle freiwillig. Zahlen −1..1, 0 = Durchschnitt, wenn nicht anders genannt:
  `frau` 0..1 · `alter` 0..1 (Falten, eingefallene Wangen, Tränensäcke) · `haut` Farbe · `breite` Schädelbreite · `lang` Gesichtslänge · `kiefer` schmal/kantig · `kinn` fliehend/vorspringend · `wangen` hohl/rund · `jochbein` · `stirn` Brauenwulst
  `nase: { lang, breit, hoecker, spitz, krumm }` (krumm seitlich) · `ohren` Größe
  `augen: { farbe, gross, abstand, schraeg, offen 0..1, blick:[x,y] }` · `mund: { breit, voll, winkel, offen 0..1 }` · `brauen: { dick, hoehe, zorn }`
  `narben: [{ von:[x,y], nach:[x,y], tief 0..1 }]` · `schmutz` 0..1 · `roete` 0..1 (Nase, Wangen) · `sommersprossen` 0..1 · `schminke: { farbe, art }`
  `haar: { form, farbe }` form: `glatze kranz kurz zottel lang zopf geflochten strubbel tonsur dutt knoten` · `bart: { form, farbe }` form: `keiner stoppel schnauz voll lang geflochten gabel ziegen backen` · `asym` 0..1
  `griff` wird von `js/figures-hand.js` gelesen: `{ R, L }` je `faust stab dolch zeige offen flach floete spann`
- Stufen: `F.fine` false = Schatten und schwache Rechner; `F.mq < 1` = Mannschaft; `F.rich()` = Hauptleute, Porträts, Ahnen. Rahmen je Figur in voller Güte: Kopf samt Haar 15.000 Dreiecke, Hand 2.500. Mannschaft: Kopf samt Haar 820, Hand 120. Darunter: Kopf 160, Hand 24.
- Geometrien aus `F.GEO` nie direkt ändern, immer klonen.
- Bilder: `test/koepfe.html` (Nahaufnahmen, Schalter stehen in der Datei).

## Schadensstufen der Burg (js/world-schaden.js)
- `G.buildSchaden(T)` wird am Ende von `js/world-buildings.js` gerufen und liefert `schaden` = { schnitt, stoff, material, fertig, folge(S), update(t), setQuality(k), stufe }. `js/models-world.js` reicht es als `world.schaden` weiter.
- `js/view.js` ruft je Bild `world.schaden.folge(S)`; bei `true` (Stufe hat gewechselt) wird `post.stale` gesetzt. Weder Regeln noch Spielstand kennen die Stufe, sie folgt immer aus `S.castle / S.castleMax`.
- Schwellen und Namen in `G.SCHADEN`: 0 heil ab 90 %, 1 angeschlagen ab 70 %, 2 beschädigt ab 45 %, 3 schwer beschädigt ab 20 %, 4 fast zerstört darunter, 5 gefallen bei 0 oder `S.phase === 'lost'`. `G.SCHADEN.fest = 0..5` hält eine Stufe zum Prüfen fest, `null` gibt sie frei.
- Alle Teile entstehen beim Aufbau, ein Wechsel ändert nur Zeichenbereiche (`setDrawRange`), Sichtbarkeit und Uniforms. `feld(k, x, y, z)` sagt in Metern, wie tief ein Punkt ab Stufe k im Ausbruch liegt; angebrochene Steine schneidet der Baustoff daran mit rauer Kante ab. Wer Turm 0, die Mauer daneben oder das Torhaus umbaut, prüft die Orte in `KERBEN`, `KRATER`, `ZINNEN`, `ECKE`, `LOCH` und `MF` (Rußfahnen).
- `js/life.js` und `js/life-koop.js` fragen `G.SCHADEN.posten(z)`, wo Wachen auf der Mauer stehen dürfen (`null` = Abschnitt geräumt), und `G.SCHADEN.uTuch`, wie weit die Fahnen auf den Masten abgerissen sind.
- Stufe 5: Mauer und Torhaus brechen von z 2,3 bis 6,6 bis zum Boden weg, auf allen Seiten der Burg. Die Uhr des Einsturzes ist `world.schaden.zeit` (-99 steht, -.35 bis 3 Einsturz in Sekunden, 99 liegt schon, etwa nach dem Laden oder bei reduzierter Bewegung); solange er läuft, liefert `folge(S)` 2, dann braucht jedes Bild eine neue Landschaft. `warte(s)` verzögert ihn, bis die Kamera da ist, `grund(x, z, seite)` ist der Boden samt Schutt, `liege(seite)` der Platz des Hauptmanns. `G.SCHADEN.offen` = das Tor ist weg, `G.SCHADEN.halt = .5` hält den Einsturz bei dieser Sekunde an.
- Den Sturz der Hauptleute, Kamera und Beben macht `js/view.js` (Block „Niederlage“). Das Ganze dauert höchstens 3 s ab `'lost'`, das Fenster in `js/ui.js` wartet 3,2 s. Steigt das Burgleben wieder, stellt `aufstehen()` Figuren und Blick zurück. Effekt `{ t: 'truemmer', x, y, z, n }`: Staub und Splitter in Welthöhe y.
- Testseite `test/burgturm.html`: `?leben=30`, `&nah=1`, `&q=mittel`, `&stunde=3`, `&koop=3&karte=123`; in der Konsole `leben(30)`, `nah()`, `mauer()`, `weit()`, `dauer()`.

## Gespeicherte Landschaft (js/view.js, Klasse Post)
- Ebene 3 = Stehendes (Gelände, Bäume, Bauten), Ebene 0 = Bewegtes. `post.land()` zeichnet Ebene 3 in ein Bild mit Tiefe, mittelt mehrere Durchgänge (Stufenwert `still`) und verwendet es, bis Kamera, Licht oder Aufstellung sich ändern (`post.stale = true` verlangt ein neues). Neue bewegte Teile der Welt brauchen den Namen `regung…`, sonst frieren sie ein.
- Truppenschatten: `CW.cast()` zeichnet die sparsamen Fassungen in eine eigene Schattenkarte (Stufenwert `cast`), `post.shadows()` legt sie auf das Bild.
- Tasten: F Bildrate, V alter und neuer Weg im Vergleich.

## Schwüre und Heere (js/data.js: `G.SCHWUERE`, `G.SCHWUR`, `G.HEERE`)

- **Heer:** `createGame({ heer: true })` zieht je Run eines aus dem Seed (eigener Würfel), `heer: 'wolf'|'toten'|'legion'` legt es fest. `S.heer` bestimmt die Wellen 1–10 und den Anführer in Welle 10. Ohne `heer` gelten weiter `G.WAVES`. Der Endlos-Modus ist für alle gleich.
- **Schwur:** je Spieler (`S.schwur`, meint wie `S.gold` den Spieler `S.cur`): `null` = noch offen, `'ohne'`, `'walburga'`, `'knut'`, `'kunibert'`. Nur vor der ersten Welle und nur einmal: `S.swear(id)`, online als Aktion `schwur`. Segen des gewählten Ahnen kommen öfter (`LOCK`).
- **Walburga:** Gefallene haben `u.alive = false` und `u.geist = true`. Sie greifen weiter an, werden aber weder angegriffen noch blockieren sie. Neue Regeln, die nur `u.alive` prüfen, schließen Geister also aus.
- **Knut:** Nur Gegner aus der Welle (`e.sold`) bringen Gold, von Anführern Gerufene nicht.
- **Kunibert:** `u.riese` ist nur für die Darstellung; Leben und Schaden stecken in `S.stats`.
- **Elemente:** Mechthild (Feuer), Isolde (Frost), Till und Tilda (Blitz) wirken in `element()` bei jedem direkten Treffer, Balduin (Stein) in `hurt()`, der Namenlose (Schatten) in `die()`. Zahlen in `G.SCHWUR`. Für die Darstellung: `e.kalt`, `e.frost` (Sekunden), `a.schwur` an Schatten.
- **Angebot:** `S.schwuere()` liefert drei der acht, je Spieler andere, stabil nach dem Laden.
- Runs ohne Schwur und Heer sind bis aufs Bit wie vorher. Tests: `test/schwur.test.js`, Gleichlauf in `test/netz.test.js`.

## Kampf: zweite Phase der Anführer und Befehle (js/kampf-neu.js, js/effects-kampf.js, js/ui-kampf.js, style-kampf.css)
- Werte: `G.BOSS` und `G.BEFEHLE` in js/data.js. Die Phasen gibt es nur bei `S.bosse` (neue Runs mit Heer, nicht im Endlos-Modus); alte Stände haben 0 und laufen wie bisher.
- `S.wirken(p, k, x, z, at = S.schritt)` nimmt einen Befehl an (`{ok}` oder `{err, spaet?}`), er wirkt genau am Beginn von Schritt `at`. `S.abkling(p, k)` = Sekunden bis bereit, `S.auftraege` = alle Befehle der Welle, `S.zonen` = was gerade wirkt.
- Online: Spieler schickt `{t:'ruf', n, x, z, k}`, der Server prüft, legt `at` fest (`VORLAUF` × Tempo voraus) und schickt es allen. Kommt ein Befehl zu spät, holt sich dieser Spieler den Stand neu. `stand` enthält im Kampf `rufe`, `fertig` die Zahl der gewirkten Befehle; stimmt sie nicht, gilt das Ende nicht.
- Ereignisse in `S.fx`: `bossRuf{key,x,z,dur,side,text}`, `bossRudel{x,z,n}`, `bossErweckt{x,z}`, `bossWall{x,z,r,dur}`, `bossWallEnde{x,z}`, `befehl{p,k,x,z}`, `pfeilhagel{x,z,r,dur}`, `pfeilsalve{x,z,r}`, `schildwall{x,z,r,dur}`, `schildwallEnde{x,z,r}`.

## Der Namenlose und die elfte Nacht (js/namenlos.js, js/namenlos-bild.js, js/namenlos-ui.js, style-namenlos.css)
- **Rätsel:** `G.NAME[ahne] = { platz, satz }` verteilt die acht Buchstaben von `G.NAME.WORT`. Wer mit dem Schwur eines Ahnen Welle `G.NAME.AB` übersteht, bekommt dessen Buchstaben, höchstens einen je Run, den des Namenlosen zuletzt. Gespeichert in `chronik.js` (`name`), die Regeln wissen davon nichts. `G.CHRONIK.name` → `{ reihe, voll, gerufen }`, `G.CHRONIK.angebot(S)` ersetzt in der Schwurwahl `S.schwuere(…)` und stellt schweigende Ahnen nach vorn, `nach(S, eigen)` bekommt online den eigenen Platz. Kein Text im Spiel erklärt das Rätsel, und das soll so bleiben.
- **Elfte Nacht:** `S.elfte()` nach dem Sieg in Welle 10 (nur mit Heer, nicht im Endlos-Modus): `S.nacht` 0 → 1, Segen der Ahnen, Welle 11 aus `G.NACHT.WELLE`; nach dem Sieg `S.nacht` 2, dann geht `goOn()` wie sonst bei Welle 11 weiter. Steht im Spielstand nur, wenn gesetzt, und im Fingerabdruck. Online: Nachricht `nacht` (einer genügt), wird wie `weiter` verteilt.
- **Gegner** mit `ort: 'nacht'` kommen nirgends sonst vor. `nacht: 1` = Anführer dieser Nacht (`siege` 999), `folgt` = Figur, die vorab geladen wird. Angriffe stehen in `EID`: `ruf(e)` liefert die Zeichen am Boden (`e.marken`), `tu(e)` führt sie nach `RUF` Sekunden aus; `e.spruch` steht im Lebensbalken. `e.entsteht` > 0: unverwundbar (Verwandlung, Ende). `S.brand`: brennender Boden.
- **Ereignisse:** `eidRuf`, `nachhall`, `nachwache`, `schneise`, `kahlschlag`, `wurzeln`, `schattenFlieht`, `einswerden`, `name` (ruft `G.NAMENSRUF()`), `nameStill`.

## Heere der Schauplätze (js/heere-neu.js, js/heere-bild.js)
- **Ort:** `G.HEERE[k].ort` (`winter`, `sumpf`, `ruinen`; fehlt = Wald). `heer: true` zieht aus `G.HEERE_HIER()`, also nach `G.ORT`. Im Wald ist die Auslosung bis aufs Bit wie vorher. `heer: 'winter'` legt es fest, egal wo.
- **Gegner** tragen ihre Eigenart als Feld: `kaelte` (Sekunden klamm), `sprung`, `gift`, `sog`, `zerfall`, `segen`; `eigen: 1` heißt, dass `KAMPF.eigen(e, dt)` in `stepEnemy` gefragt wird. `trupp` ist die Kopfzahl im Bild, `zeichen` das Vorzeichen, `selbst` steht bei Anführerinnen für „er selbst“. Zahlen in `G.SONDER`, zweite Phasen in `G.BOSS`.
- **Haken** in kampf-neu.js: `traf(u, schaden, e)` nach jedem Treffer eines Gegners, `eigen(e, dt)`, dazu `fiel(e)` wie bisher. `G.HEERE_NEU(X)` liefert sie und die `PHASE` der drei Anführer.
- **Zustände, nur während der Welle:** `u.kalt` (greift langsamer an), `u.frost` (eingefroren), `S.lachen`, `S.brocken`, `e.ziele`, `e.graeber`, `e.wurf`, `e.eifer`. Nichts davon steht im Spielstand, jede Welle beginnt ohne.
- **Endlos:** Heere mit Ort mischen ihre eigenen Gegner und ihren Anführer unter die alten.
- **Ereignisse:** `sog`, `lache`, `zerfall`, `segnen`, `satz`, `eisbann`, `eisbruch`, `brut`, `mauerwurf`, `mauertreffer`. Bilder in heere-bild.js, Klänge in `G.KLANG.TABELLE`.
- Test: `test/heere.test.js`, Gleichlauf aller Orte in `test/netz.test.js`.

## Chronik, Taten und Erbstücke
- `js/chronik.js` liest den Spielstand nur und speichert unter `ahnenwacht.chronik` im Browser (Solo, Koop und Online gemeinsam). `vor(S)` vor jeder Welle, `nach(S)` danach (liefert neue Taten), `ende(S, won)` liefert Sage und Taten des Runs.
- `G.TATEN`: Bedingung und Lohn. Ein Schwur oder Erbstück ist gesperrt, solange eine Tat ihn als Lohn nennt und nicht erfüllt ist. Gesperrtes fehlt nur in der Auswahl des Spielers (`S.schwuere(liste)`); die Regeln und der Server nehmen jeden Schwur an.
- `G.ERBE`: Aktion `erbe` mit einer Kennung, einmal je Spieler, nur vor Welle 1 und nur in Runs mit Heer. Wirkt sofort, danach nie wieder. Gespeichert als `players[i].erbe`, Teil des Fingerabdrucks.

## Klänge (js/klang.js: `G.KLANG`)

Alles wird nach der ersten Eingabe im Browser berechnet (Web Audio), es gibt keine Klangdateien. Ton darf nie auf die Regeln wirken: `klang.js` liest nur `S`.

- **Neues Ereignis vertonen:** eine Zeile in `TABELLE` in `js/klang.js`, oder aus der eigenen Datei nach dem Laden `G.KLANG.TABELLE.meinEreignis = 'beben'`. Der Schlüssel ist das Feld `t` in `S.fx`, der Wert ein Klangname oder eine Funktion `f => Name`. Unbekannte Ereignisse und Namen bleiben still; `heal` und `miss` sind absichtlich still. `f.x, f.z` bestimmen die Seite im Stereobild, `f.r` macht große Wirkungen etwas lauter.
- **Klangnamen:** `hieb feindhieb stoss pfeil bolzen wurf einschlag wucht huschen` (Waffen) · `tod todgross burg falle graben beben explosion` · `feuer frost blitz schatten licht` · `schwarm getrippel lockruf dong` · `gold wuerfel setzen aufstieg verschmelzen segen schwur horn abzug boss sieg niederlage` (Signale).
- **Signal ohne Ort** (Oberfläche, neue Bildschirme): `G.KLANG && G.KLANG.signal('schwur')`. Horn, Boss, Wellenende, Segen, Sieg und Niederlage erkennt `bild()` selbst an `S.phase` und `S.enemies`. Käufe, Würfeln, Umstellen und Verschmelzen meldet `act()` in `ui.js` über `G.KLANG.tat`; neue Aktionen kommen in `TATEN`.
- **Neuer Klang:** ein Eintrag in `KLAENGE`. `n` Fassungen, `s` Länge, `laut` Zielpegel, `abstand` kürzeste Pause bis zum nächsten gleichen, `max` gleichzeitig, `rang` 0 klein bis 3 Signal, `bau(W)` baut ihn aus den Bausteinen der Werkbank.
- **Große Schlachten:** 16 Stimmen im Kampf, 5 für Signale. Gleiche Klänge eines Bildes werden zu einem, bei 2x und 4x sind Klänge kürzer und seltener. Am Ausgang sitzen Kompressor und weiche Grenze.
- **Musik:** Die Taverne (`js/musik.js`) läuft auch im Kampf durch, `klang.js` senkt sie nur kurz bei Sieg und Niederlage.
- **Prüfen:** `test/klang.html` rechnet und misst alle Klänge, ein Klick auf den Namen spielt ihn vor. `G.KLANG.pruefe.messung` zählt im Spiel mit.

## Wege zwischen den Wellen (js/data.js: `G.WEGE`, `G.WEG`; Bild in js/wege.js)

- **Gabelung:** nach Welle 2, 4 und 7 (`G.WEG.NACH`) steht statt der Beute die Wahl zwischen zwei Wegen an: `S.offerKind === 'weg'`, `S.offers = ['w_…', 'w_…']`. Danach kommen erst wieder die Geister, nie zwei Dialoge hintereinander. `S.gabelung(w)` rechnet das Angebot aus `S.trail`, in jedem Run kommt jeder Weg vor.
- **Wahl:** wie jeder Segen über `S.chooseBlessing(id)`, online also über die Abstimmung (`wahl`, `segen`). `S.weg` gilt für genau eine Welle, `S.fund` nennt danach die Beute des Blutmonds.
- **Nur neue Runs mit Heer** (`S.wege`), nicht auf dem Übungsplatz. `wege`, `weg` und `fund` stehen im Spielstand, `weg` und `fund` auch im Fingerabdruck.
- **Bild:** `G.createWegBild` mischt Licht und Dunst, zeichnet Schwaden und den Mond (eine Kugel mit festem Platz hinter dem Waldrand, je Seite einer) und stellt über `world.flut(0..1)` das Wasser höher. Erst wenn der Übergang steht, setzt es einmal `post.stale`, damit die feste Landschaft neu entsteht. Zum Ansehen: `G.CFG_VIEW.weg = 'w_blut'` in der Konsole.
- **Test:** `test/wege.test.js`, Gleichlauf in `test/netz.test.js`.

## Zufallskarten im Solo

- `G.KOOP = 1` ist die Koop-Karte mit einer einzigen Seite, samt Kommandant und Burghof. `G.KOOP > 1` heißt mehrere Spieler, `G.KOOP` allein nur „gewürfelte Karte“. Die feste Karte aus `js/terrain.js` gilt ohne `G.KOOP`.
- **Welche Karte:** ohne Angabe die des gespeicherten Runs, sonst eine neue. `?koop=1&karte=123` wählt eine Nummer, `?karte=alt` die feste Karte. Spielstände tragen `karte`; Stände ohne diese Zahl laufen auf der festen Karte weiter.
- **Berge und Wege:** `js/berge.js` (`G.BERGE`) legt zuerst die Berge an (`G.FORM`: berg, zug, zwei, kuppen, ebene), danach sucht `js/wegsuche.js` (`G.WEGSUCHE`) die Gegnerwege durch flaches Gelände darum herum. Beide vor `terrain-koop` laden. `G.wegKosten` hält die Gegner nah am Weg und auf Brücke oder Furt; Brücken haben je eine eigene `len`.
- **Alte Spielstände:** Passt ein Trupp nicht mehr auf seine Karte, setzt `S.load` ihn auf einen freien Platz, sonst in die Reserve, sonst gibt es Gold (`S.verlegt`). Test: `test/alterstand.test.js`.
- **Werkzeuge:** `werkzeug/karten-uebersicht.cjs` (Karten von oben als Bild), `werkzeug/balance-karten.cjs` (Bot), `test/gelaendewege.test.js` (Wege gegen das Gelände).
- **Gerechtigkeit:** `G.mapCheck()` vergleicht mit festen Zielen (`SOLO` in `js/terrain-koop.js`): Stellplätze und Weglänge je höchstens 4 % daneben. Wer am Kartenbau etwas ändert, ändert alle Kartennummern.
- **Test:** `test/solokarte.test.js [Anzahl]`.

## Aura der Stufen (js/aura.js)
- Trupps ab Stufe 2 stehen auf einem Runenkreis: 2 silbern, 3 golden mit Heiligenschein und Funken. Alle Auren sind ein einziger Zeichenaufruf, `crowd.js` meldet jeden Trupp über `aura.trupp`. Die Lichtkante der Männer ist `art` 5 und 6 im Truppen-Shader. Nur Bild, keine Regeln.

## Schauplätze (js/orte.js: `G.ORTE`; Bild in js/orte-bild.js)

- **Ort `G.ORT`:** 'wald', 'winter', 'sumpf' oder 'ruinen', folgt allein aus der Kartennummer: 1 bis 999999 Waldland (unverändert), ab 1000001 Winter, ab 2000001 Sumpf, ab 3000001 Ruinen. Die feste Karte ist immer Waldland. Spielstände brauchen deshalb kein neues Feld.
- **Neue Nummern** nur über `G.neueKarte(ort, nr, zufall)`; ohne Angaben zufälliger Ort und zufällige Landschaft. Der Server nimmt `{ t: 'los', karte, ort }`.
- **Regel je Ort** (nur aus `G.ORTE`, wirkt in `js/terrain-koop.js` und über `G.WASSER` im Lauftempo): Eis macht Gegner schneller, Moor ist breiter und bremst stärker, Ruinen haben gesperrte Mauerreste (`G.MAUERN`) mit Deckung daneben. Der Weg „Hochwasser“ gilt überall gleich.
- **Bild:** `G.BILD` (im Waldland `null`) beschreibt Licht, Boden, Wasser, Überzug aller Welt-Materialien, Bäume, Pflanzenmengen, Zusatzbauten und Teilchen; Felder stehen im Kopf der Datei. Es gibt keine zusätzlichen Bilddateien, alles ist selbst gerechnet.
- **Skripte in Node:** `orte` vor `terrain-koop` laden. **Test:** `test/orte.test.js`.

## Reise: Wegekarte, Ahnenbaum, Lehrbriefe (js/reise.js, js/ui-reise.js, style-reise.css)
- **Ein:** nur mit `createGame({ heer, reise: true })` auf Zufallskarten und im Koop. Alte Stände ohne Reise und der Übungsplatz laufen wie bisher mit zehn Wellen, gewählte Karten und die alte Karte als Wellenspiel.
- **Karte:** `G.reiseKarte(S.trail)` liefert Knoten und Kanten für elf Etappen, immer gleich für denselben Samen. Der Knoten bestimmt Wetter (`w`), Tageszeit (`std`, abfragen über `S.stunde()`, nicht über `S.wave`) und Kopfgeld (`kg`).
- **Ablauf:** Alles läuft über Phase `bless` und `S.chooseBlessing`, online also über die Abstimmung. `S.offerKind`: `beute`, `anfuehrer`, `karte`, `geister`, `truhe`, `lager`, `ereignis`. Der Händler ist Phase `prep` mit `S.reise.markt`; dort rückt `S.startWave` ohne Kampf weiter.
- **Akte:** Etappe 1–3, 4–7, 8–11 mit eigenem Ort und Heer. Ist `S.umzug()` wahr, muss die neue Landschaft geladen werden: im Hintergrund vorgebaut und getauscht (siehe „Kartenwechsel ohne Laden“), `goto` ist nur noch der Rückfall, online meldet es `Raum.umzug`. `S.load` sucht jedem Trupp dann den nächsten freien Platz auf seiner Seite.
- **Ahnenbaum:** `G.BAUM`, sechs Äste mit je acht Plätzen (Wurzel 1 bis Krone 8). Weitere Ränge sind eigene Einträge (`b1_2`). `S.regeln.rang(spieler, id)` liefert den Rang, `hat(id)` gilt für die Gruppe, `selbst(id)` für den Spieler am Zug. Gezahlte Preise stehen in `stand.preis`, beim Zurückgeben gibt es genau das zurück. Balance: `node werkzeug/balance-baum.cjs`, jede Fähigkeit: `test/baum.test.js`.
- **Karte:** `G.reiseKarte(S.trail, S.reise.alt)`. Jeder Weg hat sieben bis neun Kämpfe auf elf Etappen, nie zwei Stationen ohne Kampf nacheinander: Etappe 1 bis 3 höchstens eine Station, 4, 6 und 8 immer Kampf, 5 Truhe, 7 noch eine Station. `alt` steht in Runs, die vor dieser Regel begonnen haben. Prüfen: `test/reise.test.js`.
- **Tempo:** Ruhm in `G.REISE.RUHM`, Kosten in `KOST` (ganzer Baum 1809). Gemessen mit `werkzeug/balance-baum.cjs`: nach 60 Runs gut die Hälfte der Ränge.
- **Fortschritt:** `G.CHRONIK.baum` (Ruhm, Fähigkeiten, Lehrbriefe, Finsternis). In den Run kommt er nur über die Aktion `baum` vor dem ersten Kampf, je Spieler. `S.kennt(fusion, spieler)` sagt, ob eine Fusion erlaubt ist, `S.fehlt(a, b)` nennt die fehlenden Klassen zweier fertiger Trupps. Die Aktion `brief` lernt sie mitten im Run; bezahlt wird in der Oberfläche über `G.CHRONIK.baum.lehreJetzt`.
- **Zahlen:** `G.REISE`, `G.BAUM`, `G.FUNDE`, `G.EREIGNISSE`, `G.FINSTER`. **Test:** `test/reise.test.js`, mit `-v` auch Siegquoten.

### Abwechslung: Fundstücke, Ereignisse, Anführer (js/funde.js, Bilder `assets/karten/x_*`)

- **Laden:** nach `reise.js`, vor `sim.js`; jede Liste mit Regeldateien (Server, Tests) braucht `funde`.
- **Fundstücke:** `G.FUNDE[u_…]`, liegen in `S.blessings`. Wirkungen stehen in `G.FUNDE_NEU(X)`, `sim.js` ruft sie bei Schaden, Treffer, Tod, Start und jedem Schritt auf.
- **Ereignisse:** `G.EREIGNISSE`, neue **nur hinten anhängen** (gespeicherte Angebote heißen `e_<nr>_<wahl>`). `ort` und `schwur` schränken ein. `S.regeln.ereignis(k)` bestimmt das Ereignis eines Knotens aus dem Würfel des Runs, ohne Wiederholung. `glueck: [Chance, gut, schlecht]` würfelt mit `rng`, der Ausgang steht in `S.folge`. Wahlen, die sich jemand nicht leisten kann, fehlen in `S.offers`.
- **Anführer:** `G.ZEICHEN`; `S.regeln.zeichen(k)` und `S.regeln.anfuehrer(k)` liefern Eigenschaften und Namen, ab Akt 3 oder Finsternis 6 zwei. Im Kampf ist es der erste Koloss je Seite: `e.anf`, `e.zeichen`, `e.name`.
- **Test:** `test/funde.test.js`.

## Händler auf der Wegekarte (js/reise.js, js/ui-haendler.js, style-haendler.css)
- **Regeln:** `S.regeln.angebote()` nennt die Dienste und Waren mit Preis, `S.regeln.handeln(k)` kauft. Preise in `G.REISE.MARKT` (`MIT` = Aufschlag je weiterem Spieler). Trupps kommen wie sonst über `S.shop`, aber mit eigener, besserer Ware. Der normale Laden vor den Kämpfen ist davon getrennt (`G.MARKET`).
- **Zustand** in `S.reise`: `stand` (Auslage), `stein` (Steinmetz benutzt), `bann` (gebannte Flüche je Kennung), `frisch` (Flüche dieses Besuchs, erst beim nächsten Händler bannbar). Fluchwirkungen immer über `fluch(id)` in `js/sim.js` abfragen, nie über `count`, sonst wirkt der Bann nicht. Der Gewinn eines gebannten Handels bleibt.
- **Bild:** `G.UI_HAENDLER` legt `#dMarkt` über das ganze Bild, solange `S.reise.markt` gilt. Online ist `handeln` eine Aktion in `js/netz-regeln.js`.
- **Kartenbilder:** Trägt ein Angebot `bild`, muss `assets/karten/<bild>.jpg` vorhanden sein.

## Kartenwechsel ohne Laden (js/vorbau.js, js/vorbau-rechner.js)
- Die Landschaft des nächsten Akts entsteht während des laufenden in kleinen Schritten: `vorbauen(t)` in `js/ui.js` treibt `G.VORBAU_AUF({ karte, V, frei })`, das Gelände rechnet ein eigener Faden, `tausche` übernimmt das Ergebnis. Ist es noch nicht fertig, wird es hinter dem Ortsnamen (`#umzug`) zu Ende gebaut.
- **Jede Datei, die beim Laden etwas aus der Karte ableitet,** gehört in `G.jeKarte` (js/math.js) und in `G.KARTENTEILE`, sonst zeigt sie nach dem Wechsel die alte Karte. Lange Schleifen darin als Generator mit `yield`, damit kein Bild stockt.
- Das gewählte Tempo steht in `mem.tempo` und gilt über Karten und Runs hinweg. **Test:** `test/vorbau.test.js` (gleiches Gelände und gleicher Kampf wie nach normalem Laden).

## Aufstellung je Klasse (js/crowd.js: `PLATZ`)
Jede Klasse hat ihre eigene Aufstellung und nutzt die 2 × 2 Felder bis `RAND` aus. Fusionen stehen wie der Elternteil mit derselben Kampfweise. Reine Darstellung, die Regeln kennen nur die Mitte des Trupps.

## Wegekarte, Fusionsübersicht und Wappen

- `js/karte-bild.js`: `G.KARTENBILD({ W, H, samen, orte, grenzen })` setzt je Akt ein Gemälde aus `assets/karten` untereinander, mit dunklen Übergängen, und liefert eine Bildadresse. `js/ui-reise.js` legt Wege, Stationen und die Tafel darüber.
- Weiterziehen: `REISE.zieh` lässt die Gruppe auf der Karte wandern, danach folgt sofort das nächste Fenster. `S.umzug()` ist erst wahr, wenn im neuen Akt ein Kampf ansteht. Schrein, Lager, Truhe, Ereignis und Händler laden keine Landschaft.
- `js/ui-fusionen.js`: `offen()` zeigt alle Fusionen nach Lehrbriefen und vorhandenen Trupps, `marke(klasse)` zeigt im Laden freie Partner.
- `js/wappen.js`: `G.WAPPEN[klasse]` mit Farben und Sinnbild, genutzt von Fahnen (`crowd.js`) und Oberfläche.

## Wege im Bild (js/wegrand.js, js/models-world.js, js/orte-bild.js)
- **Grundlage ist nur `G.weglinie(k)`.** `TRACKS`/`pathDist` (models-world.js), `wegAb` (orte-bild.js) und die Laternen (world-buildings.js) nehmen sie statt `G.ROUTES`. Rauschen franst nur den Rand aus, die Mitte bleibt. Halbe Fahrbahnbreite `G.WEGBREITE` (.84), Bewuchs und Laternen halten Abstand.
- **Weg-Koordinaten im Boden-Shader:** `G.wegfeld(xs, zs)` liefert je Netzpunkt `aS`/`vS` = Weglänge s (je Weg versetzt), Versatz q mit Vorzeichen, Abstand d, `naht` (0 genau zwischen zwei Wegen: dort springen s und q, also damit ausblenden). Läuft ein Weg auf einem früheren mit, gehört die Stelle dem früheren.
- **Fahrbahn je Ort:** `weg` in `ORTE` (GLSL nach `boden`), dafür stehen `wF` Fahrbahn, `wS` Karrenspur, `wR` Saum, `wL` Struktur, `wegX`/`wegQ` Richtung längs und quer bereit. Ohne `weg` gilt der Feldweg des Waldlands. Das Pflaster der Ruinen besteht aus unregelmäßigen Zellen in (s, q), nichts wiederholt sich.
- **Wegrand:** `G.wegrandSchritte(ctx)` setzt Feldsteine (Wald, Winter, Sumpf), Bordsteinquader und lose Platten (Ruinen), Knüppeldamm (Sumpf), Wegstangen (Winter). Reine Optik, Steine höchstens etwa .15 hoch, je Seite höchstens drei Netze. `material.userData.ohneMantel` nimmt ein Material vom Mantel des Orts aus.
- Prüfung im Browser: `test/wegrand.html` (Ergebnis auf der Seite und in `window.ERGEBNIS`).

## Ausrüstung (`js/ausruestung.js`)
- 18 Stücke in `G.DINGE`: zehn Waffen, acht Banner, jedes in vier Seltenheiten (`G.SELTEN`): gewöhnlich, selten, episch, legendär. Legendäre tragen einen eigenen Namen (`held`) und haben meist eine Sonderwirkung. Ein Trupp trägt höchstens eines (`u.ding`), der Rest liegt in der Kammer des Spielers (`S.players[i].ruest`). Jeder Spieler hat jedes Stück höchstens einmal. `fuer`: `nah`, `fern` oder `alle`.
- Ein Stück ist eine Zeichenkette: `a_beil` gewöhnlich, `a_beil~1` selten, `~2` episch, `~3` legendär, das Veteranenbanner mit Zähler dahinter: `a_veteran~2:3`. `G.DING.id`, `.rang`, `.zahl`, `.wert`, `.name`, `.desc`, `.passt(stück, klasse)` lesen sie aus.
- **Beute:** Es fallen nur die sechs Waffen mit Element (`el`), nur episch und legendär. Die anderen zwölf Stücke und die unteren Seltenheiten pausieren: Sie laden und wirken weiter, kommen aber nicht mehr vor. Zurückholen über `G.FALL.IM_TOPF` und die Anteile in `G.FALL.WURF`. Chancen und Preise stehen ebenfalls in `G.FALL`; Bosse lassen immer etwas fallen, Kämpfe, Truhen, Anführer und der Händler nur manchmal. Lässt ein Anführer etwas fallen (50 %), setzt `sieg()` `S.reise.element = 1`, und die Gruppe wählt eine von drei Waffen (`offerKind 'element'`, danach die übliche Beute). `kurz` ist der eine Satz auf Karten und Beutetafel, `desc` mit allen Zahlen steht auf der Truppkarte. Ein besseres Stück ersetzt das alte an Ort und Stelle.
- **Verteilen:** `dinge.gib` legt neue Stücke sofort an: erst Feld, dann Reserve, erst freie Trupps, dann ersetzt es das Schwächste. Innerhalb davon geht es nach Verkaufswert, Stufe, Platz (nie nach Reihenfolge in `S.units`, die ist online verschieden). `players[i].hand` merkt sich, was der Spieler selbst angelegt oder abgelegt hat; das bleibt so, wird gespeichert und zählt im Fingerabdruck. In alten Ständen gilt Getragenes als von Hand gegeben. `dinge.ziel(i, d)` ist die Vorschau (`{ u, alt }` oder `{ hat }`), `dinge.verteile(i)` verteilt Wartendes. `S.zuteilung` speist nur den Hinweis mit „Ändern“ und wird nicht gespeichert.
- Kombinieren: Das Stück am Zielort bleibt, das andere rückt nach oder geht in die Kammer. Verkaufte und geopferte Trupps geben ihres zurück.
- Aktion `['ruesten', [trupp, stück oder null]]`. Gespeichert wird das Stück als letzter Eintrag eines Trupps, alte Stände laden weiter.
- Oberfläche: `js/ui-ausruestung.js` (Truppkarte, Reserve, Beute). Auf dem Feld steht bewusst kein Zeichen, das Bild wäre sonst überladen. Bilder: `assets/dinge/<id>.webp`, geformt mit `werkzeug/figuren/klassen/ding.py`, dann `dinge.py`. Episch und Legendär haben eigene Bilder `<id>-2.webp` und `<id>-3.webp` (`G.DING.bild(d)`), geformt mit `klassen/prunk.py`, gerendert mit `prunk-bild.py`, als gerahmte Tafel mit eigenem Hintergrund und `dinge-fertig.py`.

## Elemente (`js/elemente.js`, Bilder `js/elemente-bild.js` und `js/el-*.js`)
- Regeln: `ELEM.trifft(element, gegner, schaden, trupp)`, Flächen in `S.boden` (`k`: feuer, lava, stein, pfuetze, eis, dampf, welle). Umwelt: Blitz im Wasser schockt alle darin, Lava im Wasser erstarrt zu Fels, Frost friert Wasser zu, Wind facht Feuer an, Feuer entzündet Moorgas. Alles gilt nur in der laufenden Welle und ist überall gleich, online also auch.
- Bilder: Jede Datei meldet sich mit `G.FX_EL.push(A => ({ flaeche, stoss, draw, clear }))` an. `flaeche` zeichnet Einträge aus `S.boden`, `stoss` kurze Ereignisse aus `S.fx`, `clear` räumt beim Neustart auf. Shader enden mit `fertig(rgb, a)`. Der Rahmen zeichnet jeden Shader in der Vorbereitung einmal leer, damit der erste Einsatz nicht stockt.
- Testbühne ohne Spiel: `node werkzeug/buehne/buehne.js szene.json bild.png`, Bilder in Sekunden.
- **Kombos** (`G.KOMBOS`, `G.kombo(a, b)`): Trifft die Elementwaffe eines Trupps einen Gegner, den höchstens 4 Sekunden zuvor die Waffe eines anderen Trupps mit einem anderen Element getroffen hat (`e.spur`), brechen beide zusammen los. Für jedes der 15 Paare gibt es Namen, Umkreis, Schaden und Nachwirkung in der Tabelle, jede hat 5 Sekunden Pause. Gilt solo wie im Koop, Schwüre lösen keine aus. Bild: vorhandene Stöße plus Ereignis `kombo` (`x, z, name, a, b`), das in effects.js den Schriftzug zeigt. Waffenkarten und Truppkarte nennen die Kombos, die mit den schon getragenen Waffen möglich sind.

## Infotafel zur nächsten Welle (`renderOmen` in ui.js)
- Oben Gegner und Menge, darunter Schilder mit einem Wort (`was(kennung, wort, icon, farbe, text)`): rot = Gefahr, grün = Weg oder Nacht, gold = Lohn. Antippen klappt genau eine Erklärung auf (`omenAuf`). Neues gehört als Schild dorthin, nicht als eigene Textzeile.
