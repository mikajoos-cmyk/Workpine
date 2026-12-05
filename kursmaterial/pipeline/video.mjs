#!/usr/bin/env node
// Die komplette Pipeline für ein Hilfevideo in einem Befehl (Lektion 8.1):
// Sprechtext → Stimme → Wortzeiten → Stichwort-Prüfung → Aufnahme → Remotion-Render → MP4 + SRT
//
// Aufruf:
//   node video.mjs <video.json> --lang de [--ab aufnahme] [--url http://localhost:3000]
//
// <video.json> beschreibt ein Video (siehe projekte/team-einladen.json).
// Mit --ab überspringst du fertige Schritte: stimme | wortzeiten | aufnahme | render
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const HIER = path.dirname(fileURLToPath(import.meta.url));
const STARTER = path.resolve(HIER, "../remotion-starter");
const PY = process.env.PYTHON || (process.platform === "win32" ? "python" : "python3");
const SCHRITTE = ["stimme", "wortzeiten", "aufnahme", "render"];

export function baueVideo(video, lang, { ab = "stimme", url, ausgabe } = {}) {
  const ordner = path.join(STARTER, "public", "hilfe", video.id, lang);
  fs.mkdirSync(ordner, { recursive: true });
  const lauf = (cmd, a) => execFileSync(cmd, a, { stdio: "inherit", cwd: HIER });
  const start = SCHRITTE.indexOf(ab);
  const t0 = Date.now();
  let tSchritt = Date.now();
  const zeit = (name) => { console.log(`\n⏱ ${name}: ${Math.round((Date.now() - tSchritt) / 1000)} s`); tSchritt = Date.now(); };

  // 1. Stimme: Absatz für Absatz, nur Geändertes kostet
  if (start <= 0) {
    const md = path.join(ordner, "sprechtext.md");
    fs.writeFileSync(md, video.sprechtext[lang].join("\n\n") + "\n");
    lauf(PY, ["vertonen.py", md, ordner, "--lang", lang]);
  }
  if (tSchritt) zeit("Stimme");
  // 2. Wortzeiten mit Whisper
  if (start <= 1) lauf(PY, ["wortzeiten.py", ordner, "--lang", lang]);

  if (tSchritt) zeit("Wortzeiten");
  // 3. Stichwörter prüfen und aufnehmen
  const drehbuch = path.join(ordner, "drehbuch.json");
  fs.writeFileSync(drehbuch, JSON.stringify(video.drehbuch, null, 1));
  if (start <= 2) {
    lauf("node", ["anker_pruefen.mjs", drehbuch, ordner, "--lang", lang]);
    lauf("node", ["aufnehmen.mjs", drehbuch, ordner, "--lang", lang, ...(url ? ["--url", url] : [])]);
  }

  if (tSchritt) zeit("Aufnahme");
  // 4. Daten für Remotion zusammenstellen
  // Untertitel: Originaltext mit Whisper-Zeiten (untertitel.json), sonst das Gehörte
  const utDatei = fs.existsSync(path.join(ordner, "untertitel.json")) ? "untertitel.json" : "wortzeiten.json";
  const woerter = JSON.parse(fs.readFileSync(path.join(ordner, utDatei), "utf8"));
  const spuren = JSON.parse(fs.readFileSync(path.join(ordner, "spuren.json"), "utf8"));
  const dauerTon = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path.join(ordner, "ton.wav")]).toString());
  const daten = {
    titel: video.titel[lang],
    untertitel: video.untertitel?.[lang],
    kapitel: video.kapitel?.[lang],
    abspann: video.abspann[lang],
    link: video.link,
    dauerTon,
    woerter,
    zooms: spuren.zooms,
    hervorhebungen: spuren.hervorhebungen,
  };
  fs.writeFileSync(path.join(ordner, "daten.json"), JSON.stringify(daten));

  // 5. Rendern
  const ziel = ausgabe || path.join(STARTER, "out", `${video.id}-${lang}.mp4`);
  fs.mkdirSync(path.dirname(ziel), { recursive: true });
  const props = JSON.stringify({ id: video.id, lang, untertitelAn: video.untertitelImBild ?? false });
  const browser = process.env.REMOTION_BROWSER ? [`--browser-executable=${process.env.REMOTION_BROWSER}`] : [];
  execFileSync("npx", ["remotion", "render", "src/index.ts", "Hilfevideo", ziel, `--props=${props}`, "--log=error", "--concurrency=2", ...browser], {
    stdio: "inherit",
    cwd: STARTER,
    shell: process.platform === "win32",
  });

  if (tSchritt) zeit("Rendern");
  // 6. Untertitel: SRT für YouTube, VTT für Udemy (Udemy nimmt nur .vtt) – Lektion 6.5
  fs.writeFileSync(ziel.replace(/\.mp4$/, ".srt"), srt(woerter, 2.5));
  fs.writeFileSync(ziel.replace(/\.mp4$/, ".vtt"), vtt(woerter, 2.5));
  console.log(`\nFertig: ${ziel} in ${Math.round((Date.now() - t0) / 1000)} s`);
  return ziel;
}

// Wörter zu Untertitelzeilen: höchstens ~42 Zeichen, neue Zeile nach Satzende oder Pause
export function srt(woerter, versatz = 0) {
  const zeilen = [];
  let akt = [];
  const flush = () => {
    if (akt.length) zeilen.push({ von: akt[0].start, bis: akt.at(-1).ende, text: akt.map((w) => w.wort).join(" ") });
    akt = [];
  };
  for (const w of woerter) {
    const laenge = akt.map((x) => x.wort).join(" ").length + w.wort.length + 1;
    if (akt.length && (laenge > 42 || w.start - akt.at(-1).ende > 0.6)) flush();
    akt.push(w);
    if (/[.!?]$/.test(w.wort)) flush();
  }
  flush();
  const ts = (s) => {
    const ms = Math.round((s + versatz) * 1000);
    const p = (n, l = 2) => String(n).padStart(l, "0");
    return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
  };
  return zeilen.map((z, i) => `${i + 1}\n${ts(z.von)} --> ${ts(z.bis)}\n${z.text}\n`).join("\n");
}

// WebVTT: wie SRT, aber mit Kopfzeile WEBVTT und Punkt statt Komma vor den Millisekunden
export function vtt(woerter, versatz = 0) {
  const bloecke = srt(woerter, versatz).split("\n\n").filter(Boolean);
  return "WEBVTT\n\n" + bloecke.map((b) => b.split("\n").slice(1).join("\n").replace(/(\d\d:\d\d:\d\d),(\d\d\d)/g, "$1.$2")).join("\n\n") + "\n";
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const args = process.argv.slice(2);
  const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
  const video = JSON.parse(fs.readFileSync(args[0], "utf8"));
  baueVideo(video, opt("--lang", "de"), { ab: opt("--ab", "stimme"), url: opt("--url") });
}
