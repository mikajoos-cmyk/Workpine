#!/usr/bin/env node
// Projekt 3: alle Hilfevideos aus einer Datei erzeugen (Lektion 7.1)
// und nach einem App-Update nur die betroffenen neu (Lektion 7.2).
//
// Aufruf:
//   node serie.mjs                 alle Videos, Deutsch und Englisch, nur Geändertes
//   node serie.mjs --lang en       nur Englisch
//   node serie.mjs --nur 3         nur Video 3
//   node serie.mjs --trocken       nur anzeigen, was neu erzeugt würde
//   node serie.mjs --alles         alles neu, egal ob geändert
//
// Die fertigen Videos landen direkt im Hilfe-Center der App: videos/<sprache>/hilfe-N.mp4
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { baueVideo } from "./video.mjs";

const HIER = path.dirname(fileURLToPath(import.meta.url));
const LISTE = path.resolve(HIER, "../projekte/hilfe-serie/hilfevideos.json");
const STAND = path.resolve(HIER, "../projekte/hilfe-serie/stand.json");
const APP_VIDEOS = path.resolve(HIER, "../../videos");

const args = process.argv.slice(2);
const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const sprachen = opt("--lang") ? [opt("--lang")] : ["de", "en"];
const nur = opt("--nur") ? Number(opt("--nur")) : null;

const liste = JSON.parse(fs.readFileSync(LISTE, "utf8"));
const stand = fs.existsSync(STAND) ? JSON.parse(fs.readFileSync(STAND, "utf8")) : {};

// Fingerabdruck: Sprechtext + Drehbuch + Stand der App-Bereiche, die das Video zeigt
const fingerabdruck = (video, lang) =>
  crypto
    .createHash("sha1")
    .update(
      JSON.stringify({
        text: video.sprechtext[lang],
        drehbuch: video.drehbuch,
        titel: video.titel[lang],
        abspann: video.abspann[lang],
        app: video.bereiche.map((b) => [b, liste.appStand[b]]),
      }),
    )
    .digest("hex")
    .slice(0, 12);

const plan = [];
for (const video of liste.videos) {
  if (nur && video.nr !== nur) continue;
  for (const lang of sprachen) {
    const ziel = path.join(APP_VIDEOS, lang, `${video.id}.mp4`);
    const fp = fingerabdruck(video, lang);
    const aktuell = stand[`${video.id}-${lang}`] === fp && fs.existsSync(ziel);
    plan.push({ video, lang, ziel, fp, neu: args.includes("--alles") || !aktuell });
  }
}

console.log("Plan:");
for (const p of plan) console.log(`  ${p.neu ? "NEU  " : "ok   "} ${p.video.id} ${p.lang}  ${p.video.titel[p.lang]}`);
if (args.includes("--trocken")) process.exit(0);

for (const p of plan.filter((x) => x.neu)) {
  console.log(`\n=== ${p.video.id} (${p.lang}) ===`);
  baueVideo({ ...liste.gemeinsam, ...p.video }, p.lang, { ausgabe: p.ziel });
  stand[`${p.video.id}-${p.lang}`] = p.fp;
  fs.writeFileSync(STAND, JSON.stringify(stand, null, 2) + "\n");
}
console.log(`\n${plan.filter((x) => x.neu).length} Video(s) erzeugt, ${plan.filter((x) => !x.neu).length} unverändert übersprungen.`);
