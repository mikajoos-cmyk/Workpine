# Workpine-Videos – Regeln für Claude Code

Dieses Projekt erzeugt Videos mit Remotion 4.0.548 (React). Lies vor jeder Änderung diese Datei und `src/design/theme.ts`.

## Design-System (verbindlich)
- Schrift: nur `schrift.familie` (Plus Jakarta Sans, liegt in `public/fonts`). Keine anderen Schriften laden.
- Farben: nur aus `farben`. Teal (`farben.marke`) ist der einzige Akzent, Orange (`farben.dringend`) nur für Dringliches.
- Keine Farbverläufe, kein Lila, keine Glow-Effekte, keine Emojis im Bild.
- Abstände aus `abstand`, Ecken aus `radius`. Großzügig Weißraum lassen.
- Bewegung: `bewegung.rein` bzw. `spring` mit `bewegung.feder`. Ruhig, kein Wackeln, nichts springt über.

## Technik
- Animationen nur über `useCurrentFrame()`, `interpolate` und `spring`. Keine CSS-Animationen, kein `setTimeout`.
- Bilder mit `<Img>`, Videos mit `<OffthreadVideo>`, Ton mit `<Audio>`, Dateien immer über `staticFile()`.
- Länge aus Daten berechnen (`calculateMetadata`), nicht von Hand schätzen.
- Vorlagen wiederverwenden: `src/szenen/` (Titel, Bildschirmaufnahme mit Zoom, Untertitel, Abspann).
- Nach jeder Änderung: `npx tsc` muss fehlerfrei sein.

## Projekte
- `src/projekte/promo/` – 30-Sekunden-Promo, Storyboard in `storyboard.json` (Szenen in Takten, 120 BPM).
- `src/projekte/hilfevideo/` – ein Hilfevideo aus `public/hilfe/<id>/<sprache>/daten.json`, erzeugt von `../pipeline/video.mjs`.

## Rendern
- Vorschau: `npm run dev` (Remotion Studio)
- Promo: `npm run promo`
- Hilfevideo: `node ../pipeline/video.mjs ../projekte/team-einladen.json --lang de`
- Serie: `node ../pipeline/serie.mjs`
