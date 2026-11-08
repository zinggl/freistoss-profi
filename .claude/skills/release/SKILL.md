---
name: release
description: Neue stabile Version von Freistoss-Profi bauen, auf GitHub pushen (GitHub Pages) und für Matteo zusammenfassen, was neu ist.
---

# /release – neue Version online stellen

Node und gh liegen im Benutzerordner. Falls `npm` oder `gh` nicht gefunden wird:
`export PATH="$HOME/.local/opt/node/bin:$HOME/.local/bin:$PATH"`

## Ablauf
1. `git status` prüfen. Nicht committete Änderungen? Fragen, ob sie mit in den Release sollen.
2. `npm run build` – bei Fehlern abbrechen und erklären.
3. Was ist neu? Commits seit dem letzten Tag `release-*` lesen (`git log <letzter-tag>..HEAD --oneline`; ohne Tag: alle).
4. Nächste Nummer bestimmen (`release-1`, `release-2`, …), Tag setzen, `git push` und `git push --tags`.
5. Mit `gh run watch` warten, bis die Action «GitHub Pages» fertig ist (im Hintergrund laufen lassen).
6. Link zeigen: `https://<github-benutzer>.github.io/freistoss-profi/` (Benutzer via `gh api user -q .login`).
7. «Was ist neu» für Matteo in 2–4 kurzen, fröhlichen Sätzen. Hinweis: Auf dem iPad die App vom Home-Bildschirm einmal schliessen und neu öffnen, damit die neue Version lädt.
