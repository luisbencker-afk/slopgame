# Herkunft der Kartenbilder

Alle Vorlagen sind gemeinfreie Gemälde, entnommen den Titelbildern von [Standard Ebooks](https://standardebooks.org). Zuschnitt und Farbe: `werkzeug/ladebild/gemaelde.py`.

| Karte | Gemälde | Band |
|---|---|---|
| b_gold | Vanitas Still Life, in 1670 by Pieter van der Willigen | thomas-love-peacock_nightmare-abbey |
| b_leben | The Wealth of Autumn, in 1869 by Andrew John Henry Way | hope-mirrlees_lud-in-the-mist |
| b_schaden | The Murder of Rutland by Lord Clifford, in 1815 by Charles Robert Leslie | william-shakespeare_henry-vi-part-iii |
| b_ruestung | Gattamelata, in 1502 by Giorgione | james-branch-cabell_figures-of-earth |
| b_trupp | Sir John Falstaff Reviewing His Ragged Regiment, in 1858 by John Gilbert | william-shakespeare_henry-iv-part-ii |
| b_burg | Italian Coast Scene with Ruined Tower, in 1838 by Thomas Cole | mary-shelley_the-last-man |
| b_wurf | Merrymakers at Shrovetide, between 1616 and 1617 by Frans Hals | ben-jonson_the-alchemist |
| s_gold | The Triumph of Marius, in 1729 by Giovanni Battista Tiepolo | edward-gibbon_the-history-of-the-decline-and-fall-of-the-roman-empire |
| s_schaden | Oath of the Horatii, in 1786 by Anne-Louis Girodet Roussy-Trioson and Jacques-Louis David | homer_the-iliad_william-cullen-bryant |
| s_leben | Achilles Lamenting the Death of Patroclus, in 1800 by An Unknown Artist | william-shakespeare_troilus-and-cressida |
| s_reichweite | Scene from the Era of Norwegian Sagas, in 1850 by Knud Baade | anonymous_beowulf_john-lesslie-hall |
| s_burg | The Fountain of Vaucluse, in 1841 by Thomas Cole | george-macdonald_the-princess-and-the-goblin |
| s_drill | Chevalier conduisant son armée, in the 19th century by Édouard Odier | william-shakespeare_henry-vi-part-ii |
| s_sold | Niccolò Machiavelli, circa 1550 by Santi di Tito | niccolo-machiavelli_the-prince_w-k-marriott |
| s_tempo | The Night Watch, in 1642 by Rembrandt Harmenszoon van Rijn | alexandre-dumas_the-three-musketeers_william-robson |
| f_eile | The Lone Wolf (A Winternight in Lithuania), between 1849 and 1915 by Alfred Kowalski | jack-london_white-fang |
| f_blut | Clytemnestra, in 1882 by John Collier | aeschylus_agamemnon_gilbert-murray |
| f_klauen | Allegory of Satan (Lord of the World), in 1900 by Ludwik Stasiak | j-k-huysmans_la-bas_keene-wallace |
| f_schar | Morning of the Battle of Agincourt, in 1884 by John Gilbert | william-shakespeare_henry-v |
| f_rinde | Two Men Contemplating the Moon, between 1825 and 1830 by Caspar David Friedrich | alexander-pushkin_eugene-onegin_henry-spalding |
| f_tor | Gothic Windows in the Ruins of the Monastery at Oybin, circa 1828 by Carl Gustav Carus | horace-walpole_the-castle-of-otranto |
| f_ahnen | Aeneas and the Sibyl, in 1800 by An Unknown Artist | virgil_the-aeneid_john-dryden |
| balduin | Ira Aldridge in the Role of Shakespeare’s Othello, in 1826 by William Mulready | william-shakespeare_othello |
| isolde | The Spirit of the Summit, in 1894 by Frederic Leighton | sophocles_antigone_francis-storr |
| knut | Study of an Old Man with a Gold Chain, in 1632 by Rembrandt Harmenszoon van Rijn | j-sheridan-le-fanu_uncle-silas |
| mechthild | The Great Fire of London, in the 17th century by An Unknown Artist | h-g-wells_the-war-of-the-worlds |
| kunibert | Lonely Ride, in 1889 by Hans Thoma | geoffrey-chaucer_the-canterbury-tales |
| zwilling | “I Am Sir Launcelot du Lake, King Ban’s Son of Benwick, and Knight of the Round Table”, in 1917 by N. C. Wyeth | arthur-conan-doyle_sir-nigel |
| walburga | The Penitent Magdalen, ca. 1640 by Georges de La Tour | m-r-james_short-fiction |
| namenlos | Saint Francis in Meditation, between 1635 and 1639 by Francisco de Zurbarán | fyodor-dostoevsky_the-brothers-karamazov_constance-garnett |
| ahne | Herbert Beerbohm Tree as King John, in 1900 by Charles August Buchel | william-shakespeare_king-john |
| w_ruhe | A Wintry Moon, in 1886 by John Atkinson Grimshaw | henry-james_the-turn-of-the-screw |
| w_blut | Italian Landscape of Ruins in the Moonlight, in 1850 by Joseph Magnus Stäck | bram-stoker_dracula |
| w_nebel | Riesengebirgslandschaft mit aufsteigendem Nebel, in 1820 by Caspar David Friedrich | arthur-conan-doyle_the-hound-of-the-baskervilles |
| w_flut | At Sea, in 1870 by Jules Dupré | jack-london_the-sea-wolf |

`r_rast` (Rasten am Lagerfeuer) ist selbst gemalt, mit `w_ruhe` als Himmel und Waldrand: `werkzeug/ladebild/rasten.html`.

Die Anführer `witwe`, `hydra` und `mauerlos` sind eigene Bilder der selbst gebauten Figuren (`werkzeug/figuren/klassen`, gerendert mit `bild.py`).

Aus denselben Gemälden sind die Menü- und Ladebilder zusammengesetzt (`assets/ui/lade-*.jpg`, Skript `werkzeug/ladebild/titelbild.html`): `burg` aus `mechthild`, `hirsch` aus `f_rinde`, `ahne` aus `ahne`, `wolf` aus `f_eile`. Die Wegekarte (`js/karte-bild.js`) nutzt sie direkt.
