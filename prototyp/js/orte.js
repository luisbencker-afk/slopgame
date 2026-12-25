// Schauplätze der Zufallskarten: was ein Ort ist, steht nur hier. Ohne Grafik, läuft auch in Node und auf dem Server. Geladen vor terrain-koop.js
// G.ORT = 'wald' | 'winter' | 'sumpf' | 'ruinen', gesetzt in terrain-koop.js, folgt allein aus der Kartennummer G.MAPSEED:
//   1 bis 999999 = Waldland (wie immer) · 1000001 bis 1999999 = Winter · 2000001 bis 2999999 = Sumpf · 3000001 bis 3999999 = Ruinen
// Je Ort: nr (Nummernbereich), name, desc (ein Satz), regel (die Besonderheit in einem Satz), dazu die Werte der Regel:
//   eis: Gegner laufen auf dem Wasserspiegel · worte: Namen am Wasser
//   wasser: Tempo der Gegner im Wasser (Wald .55) · nass: Faktor auf Breite von Bach, Armen und Teichen, teiche: zusätzliche Tümpel je Seite · mauern: Mauerreste je Seite
// Wie ein Ort aussieht, steht in js/orte-bild.js
{
G.ORTE = {
  wald:   { nr: 0, name: 'Waldland', desc: 'Grüne Hügel zwischen Burg und altem Wald.', regel: 'Bäche bremsen eure Gegner.', wasser: .55 },
  winter: { nr: 1, name: 'Winter', desc: 'Schnee liegt auf den Dächern, die Bäche sind zugefroren.', regel: 'Eis bremst niemanden: Auf zugefrorenen Bächen sind Gegner schneller.', wasser: 1.2, eis: 1, worte: { Bach: 'Zugefrorener Bach', Teich: 'Zugefrorener Teich', Furt: 'Eisfläche', ufer: 'Am Eis', note: 'Auf dem Eis sind Gegner schneller' } },
  sumpf:  { nr: 2, name: 'Sumpf', desc: 'Schwarzes Wasser, tote Bäume und Lichter, die niemand trägt.', regel: 'Viel mehr Wasser, und es hält Gegner stärker fest als jeder Bach.', wasser: .42, nass: 1.35, teiche: 3, worte: { Bach: 'Moorwasser', Teich: 'Moorloch', Furt: 'Schlammfurt', ufer: 'Am Moor', note: 'Im Moor kommen Gegner kaum voran' } },
  ruinen: { nr: 3, name: 'Ruinen', desc: 'Asche fällt auf die Reste einer Stadt, die älter ist als eure Burg.', regel: 'Alte Mauern versperren Gegnern den Weg und decken Trupps, die daneben stehen.', wasser: .55, mauern: 4 },
};
const KEYS = Object.keys(G.ORTE), M = 1e6;
G.ortVon = karte => KEYS[Math.floor((karte || 0) / M)] || 'wald';
// Kartennummer aus Ort und Zahl. ort leer: zufälliger Ort; nr leer: zufällige Landschaft. Eine volle Nummer über einer Million bringt ihren Ort schon mit, eine kurze ohne Ort liegt im Waldland.
// zufall() liefert 0..1 und ist nur beim Auslosen einer neuen Karte im Spiel, nie in den Regeln
G.neueKarte = (ort, nr = 0, zufall = Math.random) => {
  nr = Number.isInteger(nr) && nr > 0 && nr < KEYS.length * M && nr % M ? nr : 0; const da = Object.hasOwn(G.ORTE, ort); if (nr >= M || nr && !da) return nr;
  return G.ORTE[da ? ort : KEYS[Math.floor(zufall() * KEYS.length)]].nr * M + (nr || 1 + Math.floor(zufall() * (M - 1)));
};
G.kartenName = karte => `${G.ORTE[G.ortVon(karte)].name}, Karte ${karte}`;
}
