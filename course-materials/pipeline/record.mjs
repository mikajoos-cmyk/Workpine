#!/usr/bin/env node
// Records the Workpine demo app according to a shot list (lessons 6.1 and 6.3).
//
// Usage:
//   node record.mjs <shotlist.json> <folder> --lang en [--url http://localhost:3000]
//
// <folder> must contain voice.wav and words.json (voiceover.py, word_timings.py).
// Result: <folder>/recording.mp4 (exactly as long as the audio) and <folder>/tracks.json
// with the zoom and highlight regions for Remotion.
//
// Shot list steps (each one hangs on a keyword, see lib/recording.mjs):
//   { "at": "@team", "click": "nav-team" }
//   { "at": "@address", "type": "lena@example.com", "into": "invite-email" }
//   { "at": "@role", "click": "invite-role", "zoom": "invite-role", "zoomDuration": 3 }
//   { "at": "@link", "highlight": "copy-link", "duration": 2 }
//   "at" may also be { "de": "@Team", "en": "@team" }.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { Recorder, keywordTime, loadWords, clickElement, sleep, Clock, installPointer, movePointer } from "./lib/recording.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const LEAD_IN = 0.3; // the visible change comes shortly before the keyword
const MOVE = 0.55; // seconds for the pointer movement

const args = process.argv.slice(2);
const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const [shotListFile, folder] = args;
const lang = opt("--lang", "de");
const defaultUrl = pathToFileURL(path.resolve(HERE, "../../index.html")).href;
const url = opt("--url", defaultUrl);
if (!shotListFile || !folder) {
  console.error("Usage: node record.mjs <shotlist.json> <folder> --lang en [--url …]");
  process.exit(1);
}

const shotList = JSON.parse(fs.readFileSync(shotListFile, "utf8"));
// Look up keywords in the original text with Whisper timings (transcript.json) – robust against mishearings like "Bord" instead of "Board"
const words = loadWords(folder);
const audioDuration = Number(
  (await import("node:child_process")).execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path.join(folder, "voice.wav")]).toString().trim(),
);

// Work out the times of all steps up front – if a keyword is missing, don't even start recording
// Values may differ per language: { "de": …, "en": … }
const perLang = (v) => (v && typeof v === "object" && ("de" in v || "en" in v) ? v[lang] : v);
const steps = shotList.steps.map((raw, i) => {
  const s = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, perLang(v)]));
  const spec = s.at;
  const t = keywordTime(words, spec);
  if (t == null) throw new Error(`Step ${i + 1}: keyword ${spec} not found in the audio (check_keywords.mjs helps)`);
  return { ...s, t, spec };
});

const sel = (id) => (id.startsWith("[") || id.startsWith(".") || id.startsWith("#") ? id : `[data-testid="${id}"]`);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
await installPointer(page);
const separator = url.includes("?") ? "&" : "?";
await page.goto(`${url}${separator}lang=${lang}`);
await page.evaluate(() => localStorage.clear());
await page.reload();
if ((shotList.start || "demo") === "demo") {
  await page.click(sel("onb-skip"));
}
await page.evaluate(() => window.__setPointer(1100, 620));
await sleep(2800); // let the app's welcome hint fade out

const tracks = { zooms: [], highlights: [], late: [] };
const region = async (id, pad = 24) => {
  if (typeof id === "object") return id; // fixed region { x, y, w, h }
  const b = await page.locator(sel(id)).first().boundingBox();
  if (!b) {
    tracks.late.push(`${id}: not visible, region skipped`);
    return null;
  }
  return { x: Math.max(0, b.x - pad), y: Math.max(0, b.y - pad), w: b.width + pad * 2, h: b.height + pad * 2 };
};

const recorder = new Recorder(page, path.join(folder, ".frames"));
console.log(`Recording (${(audioDuration + 0.6).toFixed(1)} s, as long as the audio) …`);
await recorder.start();
const clock = new Clock();
clock.start();

for (const [nr, s] of steps.entries()) {
  const target = s.t - LEAD_IN;
  console.log(`  Step ${nr + 1}/${steps.length}  ${s.spec.padEnd(22)} at ${s.t.toFixed(1)} s`);
  if (s.click || s.into) {
    await clock.until(target - MOVE, s.spec);
    const loc = page.locator(sel(s.click || s.into)).first();
    const b = await clickElement(page, loc, { movement: MOVE * 1000 });
    if (s.zoom) {
      const z = s.zoom === true ? { x: b.x - 160, y: b.y - 120, w: b.width + 320, h: b.height + 240 } : await region(s.zoom, 40);
      if (z) tracks.zooms.push({ from: target, to: target + (s.zoomDuration || 2.5), ...z });
    }
    if (s.type) {
      await page.keyboard.type(s.type, { delay: 55 });
    }
  } else if (s.point) {
    // only move the pointer there, no click (for pointing)
    await clock.until(target - MOVE, s.spec);
    const b = await page.locator(sel(s.point)).first().boundingBox();
    await movePointer(page, b.x + b.width / 2, b.y + b.height / 2, MOVE * 1000);
  } else if (s.key) {
    await clock.until(target, s.spec);
    await page.keyboard.press(s.key);
  } else {
    await clock.until(target, s.spec);
  }
  if (s.highlight) {
    const r = await region(s.highlight, 0);
    if (r) tracks.highlights.push({ from: target + 0.2, to: target + (s.duration || 2), ...r });
  }
  if (s.zoom && !s.click && !s.into) {
    const r = await region(s.zoom, 40);
    if (r) tracks.zooms.push({ from: target, to: target + (s.zoomDuration || 2.5), ...r });
  }
}

await clock.until(audioDuration + 0.6, "end");
await recorder.stop();
recorder.save(path.join(folder, "recording.mp4"), { duration: audioDuration + 0.6 });
tracks.late = [...tracks.late, ...clock.late];
fs.writeFileSync(path.join(folder, "tracks.json"), JSON.stringify(tracks, null, 1));
await browser.close();
console.log(`Recording done: ${path.join(folder, "recording.mp4")} (${(audioDuration + 0.6).toFixed(1)} s)`);
if (tracks.late.length) console.log("Warning:\n  " + tracks.late.join("\n  "));
