#!/usr/bin/env node
// Checks before recording that every keyword in the shot list really occurs in the audio (lesson 6.6).
// Whisper often writes numbers as digits and mishears technical terms. Better to notice now than after rendering.
//
// Usage: node check_keywords.mjs <shotlist.json> <folder> --lang en
import fs from "node:fs";
import { keywordTime, loadWords, normalize } from "./lib/recording.mjs";

const args = process.argv.slice(2);
const [shotListFile, folder] = args;
const lang = args.includes("--lang") ? args[args.indexOf("--lang") + 1] : "de";
const shotList = JSON.parse(fs.readFileSync(shotListFile, "utf8"));
const words = loadWords(folder);

let errors = 0;
let previous = -1;
for (const [i, s] of shotList.steps.entries()) {
  const spec = typeof s.at === "object" ? s.at[lang] : s.at;
  const t = keywordTime(words, spec);
  if (t == null) {
    errors++;
    const stem = normalize(spec.replace(/^@/, "").split(/#|[+-]\d/)[0]).slice(0, 4);
    const similar = words.filter((w) => normalize(w.word).includes(stem)).slice(0, 5).map((w) => `${w.word}@${w.start}`);
    console.log(`✗ Step ${i + 1}: ${spec} is missing. Similar: ${similar.join(", ") || "–"}`);
  } else {
    const warn = t < previous ? "  ⚠ comes before the previous step" : t - previous < 0.9 && previous >= 0 ? "  ⚠ very close after the previous step" : "";
    console.log(`✓ Step ${i + 1}: ${spec} at ${t.toFixed(2)} s${warn}`);
    previous = t;
  }
}
console.log(errors ? `\n${errors} keyword(s) missing – adjust the script or the shot list.` : "\nAll keywords found.");
process.exit(errors ? 1 : 0);
