#!/usr/bin/env node
// Nimmt die Demo-App Workpine nach einem Drehbuch auf (Lektion 6.1 und 6.3).
//
// Aufruf:
//   node aufnehmen.mjs <drehbuch.json> <ordner> --lang de [--url http://localhost:3000]
//
// <ordner> muss ton.wav und wortzeiten.json enthalten (vertonen.py, wortzeiten.py).
// Ergebnis: <ordner>/aufnahme.mp4 (genau so lang wie der Ton) und <ordner>/spuren.json
// mit den Zoom- und Hervorhebungsbereichen für Remotion.
//
// Drehbuch-Schritte (jeder hängt an einem Stichwort, siehe lib/aufnahme.mjs):
//   { "bei": "@Team", "klick": "nav-team" }
//   { "bei": "@Adresse", "tippe": "lena@beispiel.de", "in": "invite-email" }
//   { "bei": "@Rolle", "klick": "invite-role", "zoom": "invite-role", "zoomDauer": 3 }
//   { "bei": "@Link", "hervorheben": "copy-link", "dauer": 2 }
//   "bei" darf auch { "de": "@Team", "en": "@team" } sein.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { Aufnahme, ankerZeit, ladeWoerter, klicke, schlafe, Uhr, zeigerEinbauen, zeigerZu } from "./lib/aufnahme.mjs";

const HIER = path.dirname(fileURLToPath(import.meta.url));
const VORLAUF = 0.3; // sichtbare Änderung kommt kurz vor dem Stichwort
const BEWEGUNG = 0.55; // Sekunden für die Zeigerbewegung

const args = process.argv.slice(2);
const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const [drehbuchDatei, ordner] = args;
const lang = opt("--lang", "de");
const standardUrl = pathToFileURL(path.resolve(HIER, "../../index.html")).href;
const url = opt("--url", standardUrl);
if (!drehbuchDatei || !ordner) {
  console.error("Aufruf: node aufnehmen.mjs <drehbuch.json> <ordner> --lang de [--url …]");
  process.exit(1);
}

const drehbuch = JSON.parse(fs.readFileSync(drehbuchDatei, "utf8"));
// Stichwörter gegen den Originaltext mit Whisper-Zeiten (untertitel.json) suchen – robust gegen Verhörer wie "Bord" statt "Board"
const woerter = ladeWoerter(ordner);
const dauerTon = Number(
  (await import("node:child_process")).execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path.join(ordner, "ton.wav")]).toString().trim(),
);

// Zeiten aller Schritte vorab bestimmen – fehlt ein Stichwort, gar nicht erst aufnehmen
// Werte dürfen je Sprache verschieden sein: { "de": …, "en": … }
const jeSprache = (v) => (v && typeof v === "object" && ("de" in v || "en" in v) ? v[lang] : v);
const schritte = drehbuch.schritte.map((roh, i) => {
  const s = Object.fromEntries(Object.entries(roh).map(([k, v]) => [k, jeSprache(v)]));
  const spec = s.bei;
  const t = ankerZeit(woerter, spec);
  if (t == null) throw new Error(`Schritt ${i + 1}: Stichwort ${spec} nicht im Ton gefunden (anker_pruefen.mjs hilft)`);
  return { ...s, t, spec };
});

const sel = (id) => (id.startsWith("[") || id.startsWith(".") || id.startsWith("#") ? id : `[data-testid="${id}"]`);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
await zeigerEinbauen(page);
const trenner = url.includes("?") ? "&" : "?";
await page.goto(`${url}${trenner}lang=${lang}`);
await page.evaluate(() => localStorage.clear());
await page.reload();
if ((drehbuch.start || "demo") === "demo") {
  await page.click(sel("onb-skip"));
}
await page.evaluate(() => window.__zeigerSetzen(1100, 620));
await schlafe(2800); // Begrüßungshinweis der App ausblenden lassen

const spuren = { zooms: [], hervorhebungen: [], spaet: [] };
const rahmen = async (id, pad = 24) => {
  if (typeof id === "object") return id; // fester Bereich { x, y, w, h }
  const b = await page.locator(sel(id)).first().boundingBox();
  if (!b) {
    spuren.spaet.push(`${id}: nicht sichtbar, Bereich übersprungen`);
    return null;
  }
  return { x: Math.max(0, b.x - pad), y: Math.max(0, b.y - pad), w: b.width + pad * 2, h: b.height + pad * 2 };
};

const aufnahme = new Aufnahme(page, path.join(ordner, ".frames"));
console.log(`Aufnahme läuft (${(dauerTon + 0.6).toFixed(1)} s, so lang wie der Ton) …`);
await aufnahme.start();
const uhr = new Uhr();
uhr.start();

for (const [nr, s] of schritte.entries()) {
  const ziel = s.t - VORLAUF;
  console.log(`  Schritt ${nr + 1}/${schritte.length}  ${s.spec.padEnd(22)} bei ${s.t.toFixed(1)} s`);
  if (s.klick || s.in) {
    await uhr.bis(ziel - BEWEGUNG, s.spec);
    const loc = page.locator(sel(s.klick || s.in)).first();
    const b = await klicke(page, loc, { bewegung: BEWEGUNG * 1000 });
    if (s.zoom) {
      const z = s.zoom === true ? { x: b.x - 160, y: b.y - 120, w: b.width + 320, h: b.height + 240 } : await rahmen(s.zoom, 40);
      if (z) spuren.zooms.push({ von: ziel, bis: ziel + (s.zoomDauer || 2.5), ...z });
    }
    if (s.tippe) {
      await page.keyboard.type(s.tippe, { delay: 55 });
    }
  } else if (s.zeige) {
    // Zeiger nur hinbewegen, ohne Klick (zum Zeigen)
    await uhr.bis(ziel - BEWEGUNG, s.spec);
    const b = await page.locator(sel(s.zeige)).first().boundingBox();
    await zeigerZu(page, b.x + b.width / 2, b.y + b.height / 2, BEWEGUNG * 1000);
  } else if (s.taste) {
    await uhr.bis(ziel, s.spec);
    await page.keyboard.press(s.taste);
  } else {
    await uhr.bis(ziel, s.spec);
  }
  if (s.hervorheben) {
    const r = await rahmen(s.hervorheben, 0);
    if (r) spuren.hervorhebungen.push({ von: ziel + 0.2, bis: ziel + (s.dauer || 2), ...r });
  }
  if (s.zoom && !s.klick && !s.in) {
    const r = await rahmen(s.zoom, 40);
    if (r) spuren.zooms.push({ von: ziel, bis: ziel + (s.zoomDauer || 2.5), ...r });
  }
}

await uhr.bis(dauerTon + 0.6, "Ende");
await aufnahme.stop();
aufnahme.speichern(path.join(ordner, "aufnahme.mp4"), { dauer: dauerTon + 0.6 });
spuren.spaet = [...spuren.spaet, ...uhr.spaet];
fs.writeFileSync(path.join(ordner, "spuren.json"), JSON.stringify(spuren, null, 1));
await browser.close();
console.log(`Aufnahme fertig: ${path.join(ordner, "aufnahme.mp4")} (${(dauerTon + 0.6).toFixed(1)} s)`);
if (spuren.spaet.length) console.log("Achtung:\n  " + spuren.spaet.join("\n  "));
