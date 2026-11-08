# Freistoss-Profi
Fussball-Physikspiel fürs iPad. Matteo (11) ist Game Designer und Chef-Tester, Lukas ist Producer.

## Technik
- Phaser mit Matter-Physik, JavaScript, Vite
- Safari auf iPad und iPhone, Querformat, Steuerung per Wischen
- Installierbar als Web-App (Manifest, Icon, Vollbild)
- Keine Werbung, kein Tracking, keine persönlichen Daten

## Ordner
- module/ – ein Steckbrief pro Modul (01-ball.md …), Vorlage _vorlage.md
- feedback.md – Matteos Notizen nach jedem Test
- src/config/werkstatt.json – alle einstellbaren Spielwerte
- src/ – Spielcode, eine Datei pro Spielelement

## Arbeitsweise
1. Immer nur ein Modul aufs Mal.
2. Zuerst den Plan in 3–5 einfachen Sätzen zeigen, die Matteo versteht. Erst nach OK bauen.
3. Spielwerte nie im Code verstecken: Alles Einstellbare kommt in werkstatt.json und bekommt einen Regler in der Werkstatt.
4. Nach jedem Modul «Fertig, wenn …» aus dem Steckbrief prüfen, dann committen (deutsche Commit-Nachricht).
5. Zum Schluss kurz sagen, was neu ist und wie man es auf dem iPad testet.
6. Matteos Design-Entscheidungen gelten. Bei Unklarheit fragen, nicht raten.
7. Deutsch, Schweizer Schreibweise (ss statt ß), einfache Code-Kommentare.

## Werkstatt
Geheimes Menü im Spiel: 3 Sekunden aufs Logo drücken.
- Regler für alle Werte aus werkstatt.json
- Am Dev-Server: «Speichern» schreibt direkt in werkstatt.json
- Online-Version: «Kopieren» legt die Werte in die Zwischenablage

## Testen
- Dev-Server im WLAN: Das iPad öffnet die Adresse des Mac, jede Änderung lädt neu
- Stabile Version: /release veröffentlicht auf GitHub Pages
