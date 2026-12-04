#!/usr/bin/env node
// Kontaktbogen: ein Bild pro Drehbuch-Schritt, alle auf einer Seite (Lektion 6.6).
// So siehst du in fünf Sekunden, ob jede Aktion zur richtigen Zeit im Bild ist – ohne das ganze Video anzuschauen.
//
// Aufruf: node kontaktbogen.mjs <video.mp4> <ordner> --lang de [--versatz 2.5] [--nach 1.0]
//   <ordner>   enthält drehbuch.json und untertitel.json (bzw. wortzeiten.json)
//   --versatz  Sekunden vor dem Ton im Video (Titel des Hilfevideos: 2.5)
//   --nach     so viele Sekunden nach dem Stichwort wird das Bild genommen
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { ankerZeit, ladeWoerter } from "./lib/aufnahme.mjs";

const args = process.argv.slice(2);
const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const [video, ordner] = args;
const lang = opt("--lang", "de");
const versatz = Number(opt("--versatz", "2.5"));
const nach = Number(opt("--nach", "1.0"));

const drehbuch = JSON.parse(fs.readFileSync(path.join(ordner, "drehbuch.json"), "utf8"));
const woerter = ladeWoerter(ordner);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "kb-"));
const zeiten = [];
drehbuch.schritte.forEach((s, i) => {
  const spec = typeof s.bei === "object" ? s.bei[lang] : s.bei;
  const t = ankerZeit(woerter, spec);
  if (t == null) return;
  const sek = t + versatz + nach;
  zeiten.push(`${i + 1}: ${spec} → ${sek.toFixed(1)} s`);
  execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", String(sek), "-i", video, "-frames:v", "1", "-vf", "scale=480:-1", path.join(tmp, `k${String(i).padStart(3, "0")}.png`)]);
});
const n = fs.readdirSync(tmp).length;
const ziel = video.replace(/\.mp4$/, "-kontaktbogen.png");
execFileSync("ffmpeg", ["-v", "error", "-y", "-pattern_type", "glob", "-i", path.join(tmp, "k*.png"), "-vf", `tile=4x${Math.ceil(n / 4)}:padding=6:color=white`, "-frames:v", "1", ziel]);
fs.rmSync(tmp, { recursive: true, force: true });
console.log(zeiten.join("\n"));
console.log(`\nKontaktbogen: ${ziel}`);
