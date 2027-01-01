[← Zimtzauber](../README.md)

# Veröffentlichung auf GitHub Pages

Entpacke das ZIP und übernimm den Inhalt mit allen Unterordnern in dein Repository. Lege `index.html` direkt im gewählten Veröffentlichungsordner ab. Die Seite arbeitet mit relativen Pfaden und kann auch unter einem Projektnamen laufen. Ein Build ist für die Veröffentlichung nicht erforderlich.

## Entwicklung

Der spielbare Stand liegt in `index.html`, `app.css` und `bundle.js`. Die Backstube kombiniert im Browser erzeugte Geometrie mit eingebetteten 3D-Modellen. Die Grundtexturen für Lebkuchen und Holz haben 2048 × 2048 Pixel und eigene Normalenkarten. Zwei weitere Oberflächen liefern die feine Kruste der Platten. Die Materialdaten im Bundle ermöglichen den lokalen Start.

Die bearbeitbaren Module liegen in `src/`. Zum erneuten Bündeln installierst du dort die in `package.json` angegebenen Entwicklungswerkzeuge mit `npm ci` und führst anschließend `npm run build` aus. Die Gestaltung der Oberfläche kannst du direkt in `app.css` und `index.html` bearbeiten.

- `src/game.js` verwaltet Bedienung, Aufbau, Bearbeitung und Dateien.
- `src/builder.js`, `src/freestyle.js` und `src/example.js` enthalten die Bauwerkzeuge, die Geometrie des freien Hauses und das bearbeitbare Honighäuschen.
- `src/roofs.js` erkennt Wandzüge und berechnet die Dachplatten. Die Tests für Geometrie, Spielstände und Klang laufen im Ordner `src/` mit `node --test *.test.js`.
- `src/roofTool.js`, `src/partsList.js` und `src/photo.js` steuern Dachvorschau, Bauteilliste und Fotoexport.
- `src/bench.js`, `src/cuts.js` und `src/knife.js` berechnen und zeigen Zuschnitte mit dem 3D-Messer.
- `src/contacts.js` und `src/glueTool.js` erkennen Kontaktflächen und steuern den Spritzbeutel.
- `src/pattern.js` führt durch die Verzierungen der vier Vorlagen.
- `src/piping.js` erkennt gehaltene Formen. `src/ridge.js` berechnet die Auflage am Dachfirst und auf Glasurstrichen.
- `src/treats.js` mischt die Platziergeräusche aus den Stereoaufnahmen in `src/media/audio/deko.wav` (PCM16, 24 kHz). Die Grenzen der einzelnen Aufnahmen stehen in `src/contactOffsets.json` in Stereo-Frames. `src/sound.js` variiert den Klang und dämpft schnelle Folgen.
- `src/zimtwerk.js` lädt die 24 eingebetteten 3D-Modelle aus `src/media/zimtwerk/`.
- `src/dough.js`, `src/royal.js` und `src/platter.js` erzeugen die Teigplatten, den Zuckerguss und das Brett.
- `src/bakery.js` enthält Bausätze, Konstruktion, Materialien und Glasur.
- `src/studio.js` steuert Kamera, Licht, Schatten, Kontaktverschattung und Flächenauswahl.
- `src/sweets.js` und `src/pines.js` enthalten die Zuckerfiguren und Bäume.
- `src/lights.js` passt die Position der Lichterkette an den sichtbaren Bildausschnitt an.
- `src/icons.js` enthält die Symbole der Oberfläche.

Die Lizenztexte von Three.js, Fraunces und Nunito Sans stehen in [LIZENZEN.txt](../LIZENZEN.txt). Angaben zur Herkunft der Gestaltung enthält [src/GESTALTUNG.md](../src/GESTALTUNG.md).
