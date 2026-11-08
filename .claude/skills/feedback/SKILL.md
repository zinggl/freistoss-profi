---
name: feedback
description: Matteos Notizen aus feedback.md in Aufgaben übersetzen, nach OK umsetzen und Erledigtes abhaken.
---

# /feedback – Matteos Feedback umsetzen

## Ablauf
1. Lies `CLAUDE.md` und `feedback.md` (Abschnitt «Offen»).
2. Übersetze jede Notiz in eine konkrete, kleine Aufgabe. Zeig die Liste in einfachen Sätzen, nummeriert, mit Einschätzung klein/mittel/gross.
   - Ist eine Notiz unklar («fühlt sich komisch an»), frag Matteo gezielt nach, was er meint.
   - Ist etwas eigentlich ein neues Modul, schlag einen Steckbrief in `module/` vor statt es hier zu bauen.
   - Kann Matteo etwas selbst mit einem Werkstatt-Regler lösen, sag ihm welcher.
3. **Warten auf OK** (Matteo darf Aufgaben streichen oder die Reihenfolge ändern).
4. Umsetzen. Neue einstellbare Werte kommen in `src/config/werkstatt.json`.
5. `npm run build` muss durchlaufen; im Browser-Pane kurz testen.
6. In `feedback.md` erledigte Punkte von «Offen» nach «Erledigt» verschieben, mit Datum (YYYY-MM-DD) und einem Halbsatz, was gemacht wurde.
7. Committen mit deutscher Nachricht, z. B. «Feedback: Ball fliegt weniger weit». Nicht pushen.
8. Kurz sagen, was Matteo jetzt auf dem iPad ausprobieren soll.
