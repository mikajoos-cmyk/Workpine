#!/usr/bin/env node
// Project 3: create all help videos from one file (lesson 7.1)
// and, after an app update, only the affected ones again (lesson 7.2).
//
// Usage:
//   node series.mjs                 all videos, German and English, only what changed
//   node series.mjs --lang en       English only
//   node series.mjs --only 3        only video 3
//   node series.mjs --dry-run       only show what would be created again
//   node series.mjs --all           everything again, changed or not
//
// The finished videos land directly in the app's help center: videos/<language>/hilfe-N.mp4
// (the file names and ids hilfe-1 … hilfe-6 stay German on purpose: the Workpine app loads exactly these files)
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildVideo } from "./video.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const LIST = path.resolve(HERE, "../projects/help-series/help-videos.json");
const STATE = path.resolve(HERE, "../projects/help-series/state.json");
const APP_VIDEOS = path.resolve(HERE, "../../videos");

const args = process.argv.slice(2);
const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const languages = opt("--lang") ? [opt("--lang")] : ["de", "en"];
const only = opt("--only") ? Number(opt("--only")) : null;

const list = JSON.parse(fs.readFileSync(LIST, "utf8"));
const state = fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, "utf8")) : {};

// Fingerprint: script + shot list + state of the app areas the video shows
const fingerprint = (video, lang) =>
  crypto
    .createHash("sha1")
    .update(
      JSON.stringify({
        text: video.script[lang],
        shotList: video.shotList,
        title: video.title[lang],
        endCard: video.endCard[lang],
        app: video.areas.map((a) => [a, list.appState[a]]),
      }),
    )
    .digest("hex")
    .slice(0, 12);

const plan = [];
for (const video of list.videos) {
  if (only && video.nr !== only) continue;
  for (const lang of languages) {
    const target = path.join(APP_VIDEOS, lang, `${video.id}.mp4`);
    const fp = fingerprint(video, lang);
    const upToDate = state[`${video.id}-${lang}`] === fp && fs.existsSync(target);
    plan.push({ video, lang, target, fp, stale: args.includes("--all") || !upToDate });
  }
}

console.log("Plan:");
for (const p of plan) console.log(`  ${p.stale ? "NEW  " : "ok   "} ${p.video.id} ${p.lang}  ${p.video.title[p.lang]}`);
if (args.includes("--dry-run")) process.exit(0);

for (const p of plan.filter((x) => x.stale)) {
  console.log(`\n=== ${p.video.id} (${p.lang}) ===`);
  buildVideo({ ...list.shared, ...p.video }, p.lang, { output: p.target });
  state[`${p.video.id}-${p.lang}`] = p.fp;
  fs.writeFileSync(STATE, JSON.stringify(state, null, 2) + "\n");
}
console.log(`\n${plan.filter((x) => x.stale).length} video(s) created, ${plan.filter((x) => !x.stale).length} unchanged and skipped.`);
