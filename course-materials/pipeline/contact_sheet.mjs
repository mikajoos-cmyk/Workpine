#!/usr/bin/env node
// Contact sheet: one image per shot list step, all on one page (lesson 6.6).
// In five seconds you see whether every action is on screen at the right time – without watching the whole video.
//
// Usage: node contact_sheet.mjs <video.mp4> <folder> --lang en [--offset 2.5] [--after 1.0]
//   <folder>   contains shotlist.json and transcript.json (or words.json)
//   --offset   seconds before the audio in the video (title of the help video: 2.5)
//   --after    the image is taken this many seconds after the keyword
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { keywordTime, loadWords } from "./lib/recording.mjs";

const args = process.argv.slice(2);
const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const [video, folder] = args;
const lang = opt("--lang", "de");
const offset = Number(opt("--offset", "2.5"));
const after = Number(opt("--after", "1.0"));

const shotList = JSON.parse(fs.readFileSync(path.join(folder, "shotlist.json"), "utf8"));
const words = loadWords(folder);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "cs-"));
const times = [];
shotList.steps.forEach((s, i) => {
  const spec = typeof s.at === "object" ? s.at[lang] : s.at;
  const t = keywordTime(words, spec);
  if (t == null) return;
  const sec = t + offset + after;
  times.push(`${i + 1}: ${spec} → ${sec.toFixed(1)} s`);
  execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", String(sec), "-i", video, "-frames:v", "1", "-vf", "scale=480:-1", path.join(tmp, `k${String(i).padStart(3, "0")}.png`)]);
});
const n = fs.readdirSync(tmp).length;
const target = video.replace(/\.mp4$/, "-contact-sheet.png");
execFileSync("ffmpeg", ["-v", "error", "-y", "-pattern_type", "glob", "-i", path.join(tmp, "k*.png"), "-vf", `tile=4x${Math.ceil(n / 4)}:padding=6:color=white`, "-frames:v", "1", target]);
fs.rmSync(tmp, { recursive: true, force: true });
console.log(times.join("\n"));
console.log(`\nContact sheet: ${target}`);
