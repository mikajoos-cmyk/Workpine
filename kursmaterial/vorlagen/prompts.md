# Prompt-Sammlung für Claude Code

Die Prompts aus dem Kurs zum Kopieren. Immer im Ordner `remotion-starter` starten, damit Claude die `CLAUDE.md` liest.

## Einrichtung (Lektion 2.2)
> Hol mir das Kursmaterial von github.com/mikajoos-cmyk/Workpine in meinen Ordner Kurs und starte die Demo-App. Wenn etwas fehlt, zum Beispiel Git oder Node.js, hilf mir, es zu installieren.

## Erste Komposition (Lektion 3.1)
> Erstelle eine neue Komposition Willkommen, 1920 mal 1080, 5 Sekunden. Der Text Willkommen bei Workpine soll von unten einblenden. Nutze das Design-System aus src/design/theme.ts.

## Bewegung (Lektion 3.2)
> Lass drei Karten nacheinander von unten hereinfedern, jeweils 6 Frames versetzt. Nutze spring mit bewegung.feder, keine CSS-Animationen.

## Szenen (Lektion 3.3)
> Baue aus Titel, einer Szene mit drei Karten und dem Abspann eine Abfolge mit TransitionSeries und weichen Überblendungen von 15 Frames.

## Regie statt „mach ein Video“ (Lektion 3.6)
Schlecht:
> Mach ein cooles Video über Workpine.

Besser:
> Szene 1, 2 Sekunden: dunkler Hintergrund, nur der Satz Zu viele Aufgaben?, groß und mittig, kurzer Federeffekt.
> Szene 2, 4 Sekunden: Logo und Unterzeile Workpine bringt Ordnung ins Team. Logo pulsiert leicht im Takt.
> Halte dich an CLAUDE.md und theme.ts. Kein Farbverlauf, keine Emojis. Zeig mir danach einen Frame aus jeder Szene.

## Storyboard (Lektion 4.1)
> Lies src/projekte/promo/storyboard.json und baue daraus die Szenen. Jede Szene dauert so viele Takte, wie im Storyboard steht.

## Hilfevideo (Lektion 6.x)
> Schreib ein Drehbuch für ein Hilfevideo Projekt anlegen: Sprechtext auf Deutsch und Englisch im Stil der Vorlage, Schritte mit Stichwörtern und den data-testid-Werten aus index.html. Prüfe danach die Stichwörter mit anker_pruefen.mjs.

## Nach einem App-Update (Lektion 7.2)
> Im Team-Bereich hat sich die Oberfläche geändert. Erhöhe appStand.team in hilfevideos.json und erzeuge mit serie.mjs nur die betroffenen Videos neu. Zeig mir vorher mit --trocken, welche das sind.
