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

## Menüleiste & Einstellungen (ab 1.0.2)

- **Datei:** Bild öffnen (Strg+O), aus Zwischenablage einfügen, **Bild verwerfen** (Strg+W), als PNG/PDF speichern (Strg+S / Strg+Umschalt+S).
- **Bearbeiten / Ansicht:** Spiegeln, Drehen, Stil zurücksetzen, Stencil/Original/Überlagerung (Strg+1/2/3), Vorschau-Zoom, Design hell/dunkel/Windows, Vollbild.
- **Einstellungen:** Standard-Auflösung, -Papier, -Linienfarbe, -Breite, -Stil, Auto-Update, Hardware-Beschleunigung (Strg+,).
- **Hilfe:** Nach Updates suchen, Tastenkürzel (F1), Projektseite.
- Bilder lassen sich auch per Doppelklick-Argument öffnen (`Stencil Studio.exe bild.png`), Fenstergröße wird gemerkt.

## Zoom & Collage (ab 1.0.3)

- **Zoom:** Strg+Mausrad (zum Mauszeiger hin), +/−-Knöpfe, Klick auf die Prozentzahl oder Doppelklick = einpassen; Ziehen mit der Maus verschiebt den Ausschnitt.
- **Collage** (Reiter oben, F3): mehrere Motive auf A4/A3/A5/Letter anordnen – verschieben, skalieren, drehen, spiegeln, Ebenen, Auto-Anordnen, Schnittrahmen, 50-mm-Prüfbalken, Rückgängig/Wiederholen, PNG- und PDF-Export in Originalgröße.

## Korrekturwerkzeuge & Kontextmenü (ab 1.0.4)

- **Radierer (E), Stift (B), Gerade Linie (L), Hand (H):** Korrekturen direkt auf dem fertigen Stencil; Größe mit `[` / `]`; Strg+Z / Strg+Y. Die Korrekturen drehen/spiegeln mit und gelten auch in der Collage und beim Export.
- **Rechtsklick auf ein Motiv in der Collage:** im Editor bearbeiten, Stil (Presets), Größe, Drehung, Spiegeln, Ebene, Zentrieren, Duplizieren, Position sperren, Löschen.
- Die installierte Version steht neben dem Namen im Programmfenster und in der Titelleiste.

## Auto-Modus, Zuschneiden, Text, Projekte (ab 1.0.4)

- **✨ Auto:** analysiert das Bild und wählt Detail, Empfindlichkeit, Linienstärke und Aufräumen für ein sauberes Line-Art-Stencil (läuft lokal, ohne KI; abschaltbar unter Einstellungen). Strg+Umschalt+E.
- **Zuschneiden (C), Freistellen (W, Zauberstab oder automatisch), Text (T)** direkt im Editor, mit „↶ Bild“ rückgängig.
- **Druck kräftiger:** verstärkt Linien beim Export um bis zu 0,6 mm.
- **Auf Haut probieren (F4):** Stencil oder Collage auf ein Körperfoto legen und als PNG speichern.
- **Projekte:** Datei → Projekt speichern/öffnen (`.stencil`, Doppelklick öffnet), automatische Wiederherstellung nach einem Absturz.

## Schriftbibliothek (ab 1.0.4)

- **Menü Einstellungen → Schriftbibliothek** (Strg+Umschalt+F) oder im Text-Werkzeug auf die Schriftart klicken.
- **50 mitgelieferte Schriften** (Sans, Serif, Schreibschrift, Display, Gotisch, Mono), alle frei nutzbar (SIL OFL / Apache / UFL, Lizenztexte in `fonts/LICENSES.txt`), plus Windows-Systemschriften. Latin-Zeichensatz (inkl. ä ö ü ß €).
- **Online-Katalog:** durchsuchbare Liste freier Google-Fonts über die öffentliche Fontsource-Datenbank, mit Live-Vorschau; „Installieren“ lädt die Schrift dauerhaft in den Programmordner (nur api.fontsource.org / cdn.jsdelivr.net, nur bei Klick).
- **Eigene Schriften importieren:** TTF, OTF, WOFF, WOFF2 per Button oder Drag & Drop; sie bleiben gespeichert, Lizenz prüfst du selbst.
- Projekte (`.stencil`) speichern nur den Schriftnamen; fehlt die Schrift auf einem anderen Rechner, kommt ein Hinweis und eine Ersatzschrift.

## Neu in 1.0.5

- **Texte nachträglich bearbeiten:** Text anklicken (Hand- oder Text-Werkzeug) zum Auswählen, Ziehen zum Verschieben, Doppelklick/Enter zum Ändern von Text, Schrift, Größe und Drehung, Pfeiltasten zum Feinjustieren, `+`/`−` für die Größe, Entf zum Löschen, Rechtsklick für Duplizieren.
- **Auf Haut probieren mit Körperstellen:** 8 Vorlagen (Unterarm, Oberarm, Oberer Rücken, Brust, Rippen, Oberschenkel, Wade, Handrücken, Nacken) in 3 hellen bis mittleren Hauttönen. Es sind gezeichnete Vorlagen, keine Fotos.
- **Natürliche Rundung:** Das Motiv wird auf die Körperform „aufgerollt“; zum Rand hin wird es gestaucht, je nachdem, wohin man es schiebt. Regler „Körperkrümmung“; „Originalgröße“ setzt das Motiv auf seine echte Größe in cm.
- **Eigene Fotos:** gewölbte Anprobe über Radius und Achse einstellbar; „Foto merken“ speichert das Foto unter „Meine Fotos“.

## Neu in 1.0.6

- **Original beibehalten (Collage):** fertige Stencils können unverändert in die Collage übernommen werden: Rechtsklick auf ein Motiv → „Original beibehalten“, oder in der Seitenleiste; „Neue Bilder unverändert übernehmen“ gilt für alle neu hinzugefügten Bilder. Optional „Weißen Hintergrund ausblenden“. Drehen, Spiegeln, Größe, Position und Projekt-Speichern funktionieren weiter; „Druck kräftiger“ wirkt auf Originale nicht.

## Neu in 1.0.7

- **Regler:** Die rechenintensiven Regler im Stencil-Editor (Detailgrad, Linienstärke usw.) rechnen erst nach dem Loslassen; der Wert wird beim Ziehen live angezeigt.
- **Schrift:** Platzierte Texte lassen sich mit der Maus an den Eckgriffen proportional skalieren und am Punkt oben drehen (Shift oder nahe 15°-Schritte rasten ein). In der Collage ändern sich Breite und Drehung beim Ziehen der Regler sofort.
- **Werkzeuge:** Das „Hand“-Werkzeug entfällt. Ein aktives Werkzeug wird durch erneutes Anklicken oder Esc beendet. Die Leiste (Radierer, Stift, Linie, Text) gibt es jetzt auch in der Collage; sie wirkt auf das Motiv unter dem Zeiger.
- **Auto-Update:** läuft ohne Eingabeaufforderung, mit Hinweiskarte direkt im Programm (beim Start geprüft, mit Fortschrittsanzeige und „Was ist neu?“). Der Installer wartet selbst, bis das Programm beendet ist, und startet es danach neu. Die Umstellung greift ab dieser Version; das Update auf 1.0.7 selbst läuft noch über den alten Weg.

## Neu in 1.0.8

- **Text direkt setzen:** Mit dem Text-Werkzeug aufs Motiv klicken – der Text erscheint sofort und kann gleich getippt werden (kein Dialog mehr), im Stencil-Editor und in der Collage.
- **Optionsleiste für Text** (schwebend über der Arbeitsfläche): Text, Schriftart, Größe, Fett, Kursiv, Drehung, Löschen – alles wirkt live auf das gewählte Textobjekt. In der Collage lassen sich Texte per Klick wieder auswählen und verschieben.
- **Text als eigenes Motiv:** In der Collage „T Text-Motiv“ (oder Text-Werkzeug und auf freie Fläche klicken) legt Text als selbständiges Motiv an – frei verschiebbar, drehbar, skalierbar, zum Beispiel für ein Schrift-Tattoo.
- Fix: In der Collage wurden Texte und Linien auf Motiven im Original-Modus verschoben gezeichnet.

## Neu in 1.0.9

- Text-Werkzeug: Ein Klick auf einen vorhandenen Text wählt ihn aus und aktiviert sofort das Textfeld der Optionsleiste, sodass man direkt tippen und ändern kann (Editor, Collage und Text-Motive). Ziehen verschiebt, Doppelklick im Editor ebenfalls Bearbeiten.

## Neu in 1.0.10

- Collage: Text auf Motiven hat jetzt Eckgriffe (Größe, Proportionen bleiben) und Drehgriff, solange das Text-Werkzeug aktiv ist. Bei Text-Motiven funktionieren Eck-/Drehgriffe des Motivs auch mit aktivem Text-Werkzeug; Halten und Ziehen verschiebt das Motiv, ein einfacher Klick springt ins Textfeld.

## Neu in 1.0.11

- **Collage ohne Motiv:** Stift, Linie und Radierer funktionieren auch auf freier Fläche (eigene Ebene „Zeichnung“ unter den Motiven); Text auf freier Fläche wird ein eigenes Text-Motiv.
- **Leeres Blatt** im Stencil-Editor (Kopfleiste oder Startfläche): weiße Fläche in wählbarem Format, auf der man mit Text, Stift und Linien ein Motiv baut und es anschließend in die Collage übernimmt.
