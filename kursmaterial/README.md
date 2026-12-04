# Kursmaterial: KI-Videoproduktion mit Claude Code und Remotion

Alles, was du für den Kurs brauchst, an einem Ort. Die Demo-App Workpine liegt eine Ebene höher (`../index.html`).

```
kursmaterial/
├── remotion-starter/   Remotion-Projekt: Design-System, Szenen-Vorlagen, die drei Projekte
├── pipeline/           Skripte: Vertonung, Wortzeiten, Stichwort-Prüfung, Aufnahme, Render-Stapel
├── projekte/           Daten der Projekte: team-einladen.json, hilfe-serie/hilfevideos.json
└── vorlagen/           Sprechtext-Vorlage, Storyboard-Vorlage, CLAUDE.md, Prompt-Sammlung
```

## Einrichten

Am einfachsten sagst du Claude Code: *Richte das Kursmaterial im Ordner kursmaterial ein.* Von Hand:

```bash
cd kursmaterial/remotion-starter && npm install
npm run skills                      # offizielle Remotion Agent Skills für Claude Code
cd ../pipeline && npm install && npx playwright install chromium
pip install -r requirements.txt     # requests, faster-whisper, numpy
```

Außerdem brauchst du **ffmpeg** (`winget install ffmpeg` unter Windows, `brew install ffmpeg` auf dem Mac).

Schlüssel für die Stimme kommen in `pipeline/.env` (Vorlage: `.env.beispiel`). Deine Fish-Stimmen-IDs trägst du in `pipeline/stimme.json` ein. Ohne Fish geht es kostenlos mit Google: `--anbieter google`.

## Die drei Projekte

| Projekt | Befehl | Ergebnis |
|---|---|---|
| 1 Produkt-Promo | `cd remotion-starter && npm run promo` | `out/promo-quer.mp4`, `out/promo-hoch.mp4` |
| 2 Hilfevideo „Team einladen“ | `cd pipeline && node video.mjs ../projekte/team-einladen.json --lang de` | `remotion-starter/out/team-einladen-de.mp4` + `.srt` |
| 3 Hilfevideo-Serie | `cd pipeline && node serie.mjs` | `../videos/de/hilfe-1.mp4` … `hilfe-6.mp4`, ebenso `en` |

Die fertigen Videos aus Projekt 3 erscheinen sofort im Hilfe-Center der App.

## Die Pipeline in einem Satz

Erst die Stimme, dann die Bilder: `vertonen.py` erzeugt den Ton Absatz für Absatz, `wortzeiten.py` misst mit Whisper die Zeit jedes Worts, `anker_pruefen.mjs` prüft die Stichwörter im Drehbuch, `aufnehmen.mjs` klickt die App im Takt dieser Wörter durch, und Remotion setzt Titel, Aufnahme mit Zooms, Untertitel und Abspann zusammen.

## Kosten

- Remotion: kostenlos für Einzelpersonen und Firmen bis 3 Personen, darüber Lizenz nötig (remotion.dev/license).
- Fish Audio: nutzungsbasiert; `pipeline/kostenbremse.json` bricht ab, bevor dein Budget überschritten wird.
- Google Cloud Text-to-Speech: Chirp-3-HD-Stimmen mit 1 Million Zeichen pro Monat frei.

Die Musik der Promo erzeugt `pipeline/musik_erzeugen.py` selbst – keine Lizenzfragen. Die Schrift Plus Jakarta Sans steht unter der SIL Open Font License (`remotion-starter/public/fonts/OFL.txt`).
