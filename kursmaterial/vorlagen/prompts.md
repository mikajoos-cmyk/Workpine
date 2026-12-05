# Prompt-Sammlung für Claude Code

Die Prompts aus dem Kurs zum Kopieren, genau so, wie sie in den Lektionen verwendet werden. Starte Claude Code immer im Ordner `remotion-starter`, damit es die `CLAUDE.md` liest. Ausnahme: Lektion 2.2, dort startest du im Home-Ordner.

## Abschnitt 2: Einrichtung

### Kursmaterial holen (Lektion 2.2)
> Hol mir das Kursmaterial von github.com/mikajoos-cmyk/Workpine in meinen Ordner Kurs und starte die Demo-App. Wenn etwas fehlt, zum Beispiel Git oder Node.js, hilf mir, es zu installieren.

### Skills nachinstallieren (Lektion 2.3)
Kein Prompt, sondern ein Befehl im Ordner `remotion-starter`:
```
npm run skills
```

## Abschnitt 3: Remotion-Grundlagen

### Erste Komposition (Lektion 3.1)
> Erstelle eine neue Komposition Willkommen, 1920 mal 1080, 5 Sekunden. Der Text Willkommen bei Workpine soll von unten einblenden. Nutze das Design-System aus src/design/theme.ts.

### Bewegung mit spring (Lektion 3.2)
> Erstelle im Ordner Grundlagen eine Komposition Karten, 1920 mal 1080, 4 Sekunden. Lass drei Karten mit den Titeln Planen, Zuweisen und Erledigen nacheinander von unten hereinfedern, jeweils 6 Frames versetzt. Nutze spring mit bewegung.feder, keine CSS-Animationen.

### Szenen verbinden (Lektion 3.3)
> Baue im Ordner Grundlagen eine Komposition Ablauf aus der Titel-Szene, den Karten und dem Abspann. Verbinde die drei mit TransitionSeries und weichen Überblendungen von 15 Frames. Die Gesamtlänge soll sich aus den Szenen ergeben.

### Design-System durchsetzen (Lektion 3.4)
> Suche in src/grundlagen nach fest eingetragenen Farben, Schriftgrößen und Abständen und ersetze sie durch Werte aus src/design/theme.ts. Stell danach testweise farben.marke auf #2563eb, render von Ablauf ein Standbild bei Frame 150 nach out/blau.png und stell die Farbe anschließend wieder zurück.

### Bilder, Videos und Musik (Lektion 3.5)
> Baue im Ordner Grundlagen eine Komposition Medien, 1920 mal 1080, 8 Sekunden. Links das Bild public/promo/board-de.png, rechts die Bildschirmaufnahme public/hilfe/team-einladen/de/aufnahme.mp4 ohne Ton. Dazu die Musik public/promo/musik.wav, die in der ersten Sekunde ein- und in der letzten ausblendet. Nutze staticFile.

Danach:
> In der Komposition Medien: Nimm links das Bild public/promo/team-de.png und lass die Aufnahme rechts erst bei Sekunde 38 starten.

### Regie statt „mach ein Video“ (Lektion 3.6)
Zu ungenau:
> Mach ein cooles Video über Workpine.

Mit Regie:
> Erstelle im Ordner Grundlagen eine Komposition Regie mit zwei Szenen. Szene 1, 2 Sekunden: dunkler Hintergrund, nur der Satz Zu viele Aufgaben?, groß und mittig, kurzer Federeffekt. Szene 2, 4 Sekunden: Logo und Unterzeile Workpine bringt Ordnung ins Team. Das Logo pulsiert leicht im Takt von 120 BPM. Halte dich an CLAUDE.md und theme.ts. Kein Farbverlauf, keine Emojis. Zeig mir danach einen Frame aus jeder Szene.

## Abschnitt 4: Die Promo

### Storyboard schreiben (Lektion 4.1)
> Schreib für eine zweite, kürzere Promo ein Storyboard als JSON im selben Format wie src/projekte/promo/storyboard.json. 16 Sekunden, Thema Team einladen, nur Bildschirmfotos aus public/promo. Speichere es als src/projekte/promo/storyboard-team.json und prüf, dass die Takte zusammen genau 16 Sekunden ergeben.

### Neuer Szenentyp (Lektion 4.2)
> Bau in src/projekte/promo/Promo.tsx einen neuen Szenentyp zahl: eine große Zahl, die von 0 hochzählt, darunter eine kurze Zeile. Füge im Storyboard storyboard.json vor dem Aufruf eine Szene ein: Zahl 3, Text Ansichten: Board, Team, Einstellungen, 2 Takte, auf Deutsch und Englisch. Zeig mir danach ein Standbild der neuen Szene im Querformat.

### Schnitt und Musik im Takt (Lektion 4.3)
> Prüf, ob jeder Szenenwechsel der Promo genau auf einem Takt liegt. Rechne die Startframes aller Szenen aus dem Storyboard aus und vergleiche sie mit den Taktgrenzen bei 120 BPM. Sag mir außerdem, ob die Musik in public/promo lang genug für das ganze Video ist.

Wenn die Musik zu kurz ist:
> Weder kürzen noch fremde Musik: Erzeuge die Musik mit ../pipeline/musik_erzeugen.py neu, passend für 17 Takte, und prüf danach noch einmal, ob sie bis zum Ende reicht.

### Rendern und Hochformat prüfen (Lektion 4.4)
> Render die Promo in beiden Formaten mit npm run promo und sag mir, wie lange das gedauert hat. Render danach vom Hochformat aus jeder Bildschirm-Szene ein Standbild und prüf, ob etwas Wichtiges abgeschnitten ist.

Wenn ein Ausschnitt nicht passt:
> Ja, pass die fokusHoch-Werte an und render die Standbilder neu, damit wir vergleichen können.

> Ja, richte den Rahmen im Hochformat nach dem Ausschnitt aus und render die Standbilder noch einmal.

## Abschnitte 6 und 7: Hilfevideos

### Neues Hilfevideo (Abschnitt 6)
> Schreib ein Drehbuch für ein Hilfevideo Projekt anlegen: Sprechtext auf Deutsch und Englisch im Stil der Vorlage, Schritte mit Stichwörtern und den data-testid-Werten aus index.html. Prüfe danach die Stichwörter mit anker_pruefen.mjs.

### Nach einem App-Update (Lektion 7.2)
> Im Team-Bereich hat sich die Oberfläche geändert. Erhöhe appStand.team in hilfevideos.json und erzeuge mit serie.mjs nur die betroffenen Videos neu. Zeig mir vorher mit --trocken, welche das sind.
