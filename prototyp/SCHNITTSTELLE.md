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
Funktionen: `cap() buy(i) reroll() move(u,{c,r}|{bench:i}) canCombine(a,b) combine(a,b) sell(u) value(u) stats(u) place(key,lvl,c,r) unitAt(c,r) startWave(comp?) abort() remaining() preview() signs() blessing(id) addBlessing(id) dropBlessing(id) chooseBlessing(id|null) topClass() save() load(str)`.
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
- `V.orbit(dx,dy)`, `V.zoom(factor)`: leichte, begrenzte Kamerabewegung; `V.setInsets({top,right,bottom,left})`: Pixel, die die Bedienung verdeckt, damit das Feld im freien Bereich liegt

## Bedienung (js/ui.js)
Startet alles, besitzt die Schleife (requestAnimationFrame, fester Sim-Schritt, Tempo Pause/1×/2×/4×) und alle Eingaben.

## 3D-Modelle (aufgeteilt, gemeinsamer Stil)
Alle Modelle benutzen ausschließlich js/kit.js (`G.K`): Palette, Materialien, Grundformen, Körperbau, Haltung. Stilregeln stehen oben in kit.js.
Ladereihenfolge: three.js, data.js, sim.js, kit.js, models-units.js, models-foes.js, models-world.js, view.js, ui.js.

| Datei | liefert |
|---|---|
| js/models-units.js | `G.M.unit(key, lvl)` für alle 8 Klassen und 28 Fusionen |
| js/models-foes.js | `G.M.enemy(key)` und `G.M.ally(kind)` |
| js/models-world.js | `G.M.world()` → `{group, sun, update(t, {crows, sway}), setGrid(bool)}`: Gelände, Wald, Bach, Felsen, Burg, Dorf, Licht, Nebelwerte in `fog`, Raster |
| js/view.js | Kamera, Figuren verwalten, Balken, Zustände, Effekte, Auswahl, Porträts. Baut selbst KEINE Modelle |

Jede Datei beginnt mit `G.M = G.M || {};`. Figuren entstehen über `K.make(id, build)`, haben `userData.rig`, optional `userData.rest`, dazu `userData.style` (swing|thrust|shoot|throw|ring) und `userData.height` (Oberkante für Balken). Modelle ohne Menschenskelett liefern `userData.animate(o, {walk,t,attack})`; view ruft diese Funktion auf, wenn vorhanden, sonst `K.pose`. Da K.make userData beim Klonen setzt, ergänzt die jeweilige Funktion diese Felder nach dem Aufruf.

## Effekte (js/effects.js, geladen nach models-world.js und vor view.js)
`FX = G.createEffects({scene, floatLayer, project})`, project(x,y,z) → {x,y,visible} in CSS-Pixeln (liefert view.js).
`FX.play(S.fx)` startet und leert die Liste · `FX.update(dt)` · `FX.clear()` · `FX.status(entity,x,y,z,dt,h)` je Figur und Frame · `FX.links(enemies)` Honigfäden.
view.js baut also weder Modelle noch Effekte, sondern verbindet beides mit dem Spielzustand.

## Farbausgabe (festgelegt in js/view.js)
Der Renderer gibt linear aus (`LinearEncoding`, `NoToneMapping`). Farben aus `K.PAL` werden NICHT umgerechnet (kein `convertSRGBToLinear`): bei Lichtsumme 1 erscheint genau der notierte Farbton. Die Summe aus Sonne und Himmelslicht sollte auf voll beschienenen Flächen etwa 1 bis 1,25 betragen und im Schatten etwa 0,4 bis 0,55, sonst brennt es aus oder säuft ab.
`MeshLambertMaterial` kennt in r128 kein `flatShading`; harte Kanten entstehen durch Flächennormalen, die `K.GEO` und `K.bake` schon setzen.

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
