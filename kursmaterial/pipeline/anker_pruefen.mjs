#!/usr/bin/env node
// Prüft vor der Aufnahme, ob jedes Stichwort im Drehbuch auch wirklich im Ton vorkommt (Lektion 6.6).
// Whisper schreibt Zahlen oft als Ziffern und verhört Fachwörter. Besser jetzt merken als nach dem Rendern.
//
// Aufruf: node anker_pruefen.mjs <drehbuch.json> <ordner> --lang de
import fs from "node:fs";
import path from "node:path";
import { ankerZeit, ladeWoerter, normal } from "./lib/aufnahme.mjs";

const args = process.argv.slice(2);
const [drehbuchDatei, ordner] = args;
const lang = args.includes("--lang") ? args[args.indexOf("--lang") + 1] : "de";
const drehbuch = JSON.parse(fs.readFileSync(drehbuchDatei, "utf8"));
const woerter = ladeWoerter(ordner);

let fehler = 0;
let vorher = -1;
for (const [i, s] of drehbuch.schritte.entries()) {
  const spec = typeof s.bei === "object" ? s.bei[lang] : s.bei;
  const t = ankerZeit(woerter, spec);
  if (t == null) {
    fehler++;
    const stamm = normal(spec.replace(/^@/, "").split(/#|[+-]\d/)[0]).slice(0, 4);
    const aehnlich = woerter.filter((w) => normal(w.wort).includes(stamm)).slice(0, 5).map((w) => `${w.wort}@${w.start}`);
    console.log(`✗ Schritt ${i + 1}: ${spec} fehlt. Ähnlich: ${aehnlich.join(", ") || "–"}`);
  } else {
    const warn = t < vorher ? "  ⚠ liegt vor dem vorigen Schritt" : t - vorher < 0.9 && vorher >= 0 ? "  ⚠ sehr knapp nach dem vorigen Schritt" : "";
    console.log(`✓ Schritt ${i + 1}: ${spec} bei ${t.toFixed(2)} s${warn}`);
    vorher = t;
  }
}
console.log(fehler ? `\n${fehler} Stichwort(e) fehlen – Sprechtext oder Drehbuch anpassen.` : "\nAlle Stichwörter gefunden.");
process.exit(fehler ? 1 : 0);
