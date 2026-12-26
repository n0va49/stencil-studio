# Stencil Studio

Tattoo-Stencils aus Vorlagen erstellen (Windows-Programm, Electron). Alle Bilder werden lokal verarbeitet.

## Installieren
Unter **Releases** die Datei `Stencil-Studio-Setup.exe` herunterladen und ausführen.
Windows zeigt eventuell „Der Computer wurde durch Windows geschützt“, weil die Datei nicht signiert ist:
**Weitere Informationen → Trotzdem ausführen**.

## Updates
Das Programm sucht beim Start (höchstens alle ~20 Stunden) nach einer neueren Version und fragt dann nach.
Manuell: Menü (Alt-Taste) **Hilfe → Nach Updates suchen …**. Der Download wird auf Größe und SHA-256 geprüft.

## Neue Version veröffentlichen
1. `version` in `package.json` erhöhen (z. B. `1.0.1`).
2. Optional lokal prüfen: `./build.sh` (erzeugt `dist/Stencil-Studio-Setup.exe`).
3. Auf GitHub unter **Releases → Draft a new release** einen neuen Tag `v1.0.1` anlegen und **Publish release** klicken. GitHub baut dann automatisch (Actions, ca. 5 Min.) den Installer und hängt `Stencil-Studio-Setup.exe` an.

Das Repo muss öffentlich sein, sonst kann der Updater das Release nicht lesen.

## Entwicklung
`npm install`, dann `npx electron .` (Windows/Linux/macOS). `node test-updater.js` testet die Update-Logik.
