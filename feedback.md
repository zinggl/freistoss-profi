# Feedback von Matteo

Nach jedem Test hier aufschreiben (oder diktieren): Was ist gut? Was nervt? Was fehlt?
`/feedback` macht daraus Aufgaben und hakt Erledigtes ab.

## Offen



## Erledigt
- 2026-11-08 · Ball fliegt etwas langsamer → Schusskraft 15 (Matteos Werkstatt-Wert), Regler geht jetzt bis 8 hinunter
- 2026-11-08 · Man konnte kaum ins Tor schiessen → Strich bis zum Tor trifft jetzt die Tormitte (vorher ging's übers Tor)
- 2026-11-08 · Kurven ein bisschen weniger → Kurve halb so stark, fast gerade Striche geben gar keine Kurve
- 2026-11-08 · Steuerung feinfühliger → neuer Regler «Ziel-Empfindlichkeit» (0.8), Tempo hängt weniger vom Wischen ab
- 2026-11-08 · Ball bleibt im Tor → Netz hält den Ball fest, er bleibt nach einem Tor länger liegen
- 2026-11-08 · Mehr verschiedene Schusspositionen → 17–38 m, fast von der Seitenlinie bis zur anderen, nie zweimal fast gleich
- 2026-11-08 · Realistischer → zwei Ränge mit Zuschauern und Fan-Block, Dach, Logen, Mähmuster, Grasstruktur, Eckfahnen, Ball mit Licht und Schatten
- 2026-11-08 · Punkte: 10 / 5 / 1 → siehe module/02-tor-punkte.md, Anzeige oben links
- 2026-11-08 · Mauer im Spiel → Modul 3 (2–5 Spieler je nach Stufe, springen beim Schuss)
- 2026-11-08 · Torwart in schwereren Stufen → Modul 4 (ab «schwer», hechtet, Parade = 0 Punkte)
- 2026-11-08 · Stufe sprang zwischen leicht und schwer → jedes Gerät merkt sich seine Werkstatt-Werte jetzt auch ohne Speichern (vorher hat jedes Neuladen sie zurückgesetzt)
- 2026-11-08 · Spieler wählen → Modul 5, 8 Spieler mit eigener Kraft, Kurve, Genauigkeit
- 2026-11-08 · Perspektive hinter dem Spieler, realistisch im Ländertrikot → Modul 6 (Name + Nummer auf dem Rücken, Anlauf und Schuss)
- 2026-11-08 · Ball soll wirklich dem blauen Strich folgen → Ball fliegt genau auf dem Strich (seitlich und in der Höhe), landet dort, wo der Strich endet; Kurve vom Strich auf 1 gestellt
- 2026-11-08 · Steuerung doch nicht so feinfühlig, soll eher ins Tor fliegen → neuer Regler «Zielhilfe» (0.6): knapp daneben/drüber wird ein Tor, Ecken bleiben Ecken; Kurve 0.7
- 2026-11-08 · Flugbahn soll genauer dem Strich folgen → Ball folgt dem Strich 1:1 (0–5 px), Zielhilfe wirkt nur noch ganz am Ende
- 2026-11-08 · Realistisch wie auf einem echten Fussballplatz → Modul 7: echtes 3D (Three.js)
- 2026-11-08 · Ball soll genau dorthin, wo der Strich endet (auch in die Mauer) → Ziel = Strich-Ende in der 3D-Welt: Mauer, Rasen oder Tor; Zielhilfe nur noch knapp neben dem Tor
- 2026-11-08 · Ball soll wirklich genau zum Punkt am Strich-Ende → Zielhilfe verschiebt nichts mehr im Tor, keine Zufalls-Ungenauigkeit, Wind erst ab «schwer» und nur noch leicht (0.3). Gemessen: 0–14 cm genau
- 2026-11-27 · Mehr Schwierigkeitsstufen → 7 Stufen: Anfänger, Leicht, Mittel, Schwer, Profi, Weltklasse, Legende
- 2026-11-27 · Ball soll 1–2 mm neben dem Strich-Ende landen → neuer Regler «abweichungMm» (1.5 mm, zufällige Richtung, genaue Spieler weniger)
- 2026-11-27 · Ball fliegt zu schnell → Schusskraft 10 (statt 15), +5 % pro Stufe
- 2026-11-27 · Echt aussehen mit echten Menschen → Modul 8: 3D-Menschen von Quaternius (CC0) mit Skelett und aufgemaltem Trikot
- 2026-11-27 · Online auch 3D → /release
- 2026-11-27 · Stadion mit Menschen → Zuschauer als kleine Menschen, springen bei Toren
- 2026-11-27 · Trikot über die Schulter → erledigt
- 2026-11-27 · Noch mehr Stufen → 10 Stufen bis «Unmöglich»
- 2026-11-27 · Weltpokal nach 100 Punkten mit Siegesfeier → Modul 9
- 2026-11-27 · Punkte gingen wieder weg → Punkte und Pokale werden im Gerät gespeichert (bleiben nach Neuladen, Startbildschirm, App schliessen)
- 2026-11-27 · Torwart soll realistischer springen, wieder runterfallen und aufstehen → Hechten, Fallen, Liegen, Aufstehen, zurück zur Mitte
- 2026-11-27 · Nach meinem Schuss schiesst der Computer, ich bin Torwart mit Schieber + SPRINGEN → Modul 10
- 2026-11-27 · Torwart: durch die Augen sehen, Blick immer zum Schützen, Gegner je nach Stufe, Spielmodus in der Werkstatt → erledigt
- 2026-11-27 · Computer schiesst zu oft in die Mauer → Probeflug vor dem Schuss, Bogen über die Mauer (Wurfparabel), Wind eingerechnet; nur noch selten Mauer
- 2026-11-27 · Auswahl nur Schiessen / nur Torwart / beides → drei Knöpfe direkt auf dem Startbildschirm
- 2026-11-27 · Bei Unmöglich soll Messi schiessen, leichte Stufen = einfachere Computer-Schüsse → Unmöglich = immer Messi; Tempo, Ecken und Kurve steigen mit der Stufe
- 2026-11-27 · Kamera hinter dem Torwart, Netz nur in dieser Sicht ausgeblendet (Ball bleibt trotzdem im Netz) → erledigt
- 2026-11-27 · Schwierigkeit schnell ändern → Stufen-Auswahl ◀ ▶ auf dem Startbildschirm
- 2026-11-27 · Statt SPRINGEN: HOCHSPRINGEN (fliegende Parade) und HECHTEN (flach) → erledigt
- 2026-11-27 · Torgestell verdeckt den Schützen → in der Torwart-Sicht ausgeblendet (Physik bleibt)
- 2026-11-27 · Tor + Netz in der Torwart-Sicht doch wieder zeigen; gegenüber auch ein Tor und eine Tribüne → ganzes Spielfeld (105 m) mit Linien, zweites Tor, vierte Tribüne, Banden rundum
