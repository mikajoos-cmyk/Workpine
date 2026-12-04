# Workpine – Demo-App

Workpine ist eine kleine, erfundene Web-App: ein Aufgaben-Board für Teams. Sie gehört zum Udemy-Kurs **KI-Videoproduktion mit Claude Code und Remotion** und dient als Übungsobjekt für Produkt- und Hilfevideos. Alles läuft im Browser, ohne Server und ohne Konto; deine Eingaben bleiben nur in deinem Browser (localStorage).

**Live ausprobieren:** https://workpine.joos-soft-solutions.de

## Starten

Variante 1, am einfachsten: Sag Claude Code im Terminal

> Hol mir das Repo github.com/mikajoos-cmyk/Workpine in meinen Ordner Kurs und starte die Demo-App.

Variante 2, von Hand:

```bash
git clone https://github.com/mikajoos-cmyk/Workpine.git
cd workpine
npx serve .
```

Dann im Browser `http://localhost:3000` öffnen. Ein Doppelklick auf `index.html` funktioniert auch.

## Was die App kann

- Onboarding in drei Schritten (Name, Team, erstes Projekt)
- Board mit den Spalten Offen, In Arbeit, Erledigt; Aufgaben anlegen, verschieben, löschen
- Projekte anlegen und wechseln
- Team: Mitglieder einladen, Einladungslink kopieren
- Einstellungen: Deutsch oder Englisch, dunkles Design, CSV-Export, Demo zurücksetzen
- Hilfe-Center: zeigt Videos aus `videos/de/hilfe-1.mp4` bis `hilfe-6.mp4` (bzw. `videos/en/…`), sobald du sie im Kurs erzeugt hast

## Für Aufnahmen und Automatisierung

- Englische Oberfläche mit englischen Beispieldaten: `index.html?lang=en`, dann **Einstellungen → Demo zurücksetzen**
- Alle wichtigen Elemente haben feste `data-testid`-Attribute (zum Beispiel `new-task`, `task-title`, `task-save`, `nav-team`, `invite-email`, `send-invite`), damit Playwright-Drehbücher stabil bleiben.
- Gespeichert wird unter dem localStorage-Schlüssel `workpine-demo-v1`.

## Lizenz

Code: MIT, siehe `LICENSE`. Icons: [Lucide](https://lucide.dev) (ISC-Lizenz). Schrift: Plus Jakarta Sans über Google Fonts (SIL Open Font License).

Workpine ist ein fiktives Produkt nur für Lernzwecke.
