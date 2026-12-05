#!/usr/bin/env node
// The complete pipeline for one help video in a single command (lesson 8.1):
// script → voice → word timings → keyword check → recording → Remotion render → MP4 + SRT
//
// Usage:
//   node video.mjs <video.json> --lang en [--from record] [--url http://localhost:3000]
//
// <video.json> describes one video (see projects/invite-team.json).
// With --from you skip steps that are already done: voice | words | record | render
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const STARTER = path.resolve(HERE, "../remotion-starter");
const PY = process.env.PYTHON || (process.platform === "win32" ? "python" : "python3");
const STEPS = ["voice", "words", "record", "render"];

export function buildVideo(video, lang, { from = "voice", url, output } = {}) {
  const folder = path.join(STARTER, "public", "help", video.id, lang);
  fs.mkdirSync(folder, { recursive: true });
  const run = (cmd, a) => execFileSync(cmd, a, { stdio: "inherit", cwd: HERE });
  const start = STEPS.indexOf(from);
  const t0 = Date.now();
  let tStep = Date.now();
  const lap = (name) => { console.log(`\n⏱ ${name}: ${Math.round((Date.now() - tStep) / 1000)} s`); tStep = Date.now(); };

  // 1. Voice: paragraph by paragraph, only changed paragraphs cost money
  if (start <= 0) {
    const md = path.join(folder, "script.md");
    fs.writeFileSync(md, video.script[lang].join("\n\n") + "\n");
    run(PY, ["voiceover.py", md, folder, "--lang", lang]);
  }
  if (tStep) lap("Voice");
  // 2. Word timings with Whisper
  if (start <= 1) run(PY, ["word_timings.py", folder, "--lang", lang]);

  if (tStep) lap("Word timings");
  // 3. Check keywords and record
  const shotList = path.join(folder, "shotlist.json");
  fs.writeFileSync(shotList, JSON.stringify(video.shotList, null, 1));
  if (start <= 2) {
    run("node", ["check_keywords.mjs", shotList, folder, "--lang", lang]);
    run("node", ["record.mjs", shotList, folder, "--lang", lang, ...(url ? ["--url", url] : [])]);
  }

  if (tStep) lap("Recording");
  // 4. Assemble the data for Remotion
  // Captions: original text with Whisper timings (transcript.json), otherwise what was heard
  const transcriptFile = fs.existsSync(path.join(folder, "transcript.json")) ? "transcript.json" : "words.json";
  const words = JSON.parse(fs.readFileSync(path.join(folder, transcriptFile), "utf8"));
  const tracks = JSON.parse(fs.readFileSync(path.join(folder, "tracks.json"), "utf8"));
  const audioDuration = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path.join(folder, "voice.wav")]).toString());
  const data = {
    title: video.title[lang],
    subtitle: video.subtitle?.[lang],
    chapter: video.chapter?.[lang],
    endCard: video.endCard[lang],
    link: video.link,
    audioDuration,
    words,
    zooms: tracks.zooms,
    highlights: tracks.highlights,
  };
  fs.writeFileSync(path.join(folder, "data.json"), JSON.stringify(data));

  // 5. Render
  const target = output || path.join(STARTER, "out", `${video.id}-${lang}.mp4`);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const props = JSON.stringify({ id: video.id, lang, burnInCaptions: video.burnInCaptions ?? false });
  const browser = process.env.REMOTION_BROWSER ? [`--browser-executable=${process.env.REMOTION_BROWSER}`] : [];
  execFileSync("npx", ["remotion", "render", "src/index.ts", "HelpVideo", target, `--props=${props}`, "--log=error", "--concurrency=2", ...browser], {
    stdio: "inherit",
    cwd: STARTER,
    shell: process.platform === "win32",
  });

  if (tStep) lap("Rendering");
  // 6. Captions: SRT for YouTube, VTT for Udemy (Udemy only accepts .vtt) – lesson 6.5
  fs.writeFileSync(target.replace(/\.mp4$/, ".srt"), srt(words, 2.5));
  fs.writeFileSync(target.replace(/\.mp4$/, ".vtt"), vtt(words, 2.5));
  console.log(`\nDone: ${target} in ${Math.round((Date.now() - t0) / 1000)} s`);
  return target;
}

// Words to caption lines: at most ~42 characters, new line after a sentence end or a pause
export function srt(words, offset = 0) {
  const lines = [];
  let cur = [];
  const flush = () => {
    if (cur.length) lines.push({ from: cur[0].start, to: cur.at(-1).end, text: cur.map((w) => w.word).join(" ") });
    cur = [];
  };
  for (const w of words) {
    const length = cur.map((x) => x.word).join(" ").length + w.word.length + 1;
    if (cur.length && (length > 42 || w.start - cur.at(-1).end > 0.6)) flush();
    cur.push(w);
    if (/[.!?]$/.test(w.word)) flush();
  }
  flush();
  const ts = (s) => {
    const ms = Math.round((s + offset) * 1000);
    const p = (n, l = 2) => String(n).padStart(l, "0");
    return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
  };
  return lines.map((z, i) => `${i + 1}\n${ts(z.from)} --> ${ts(z.to)}\n${z.text}\n`).join("\n");
}

// WebVTT: like SRT, but with a WEBVTT header line and a dot instead of a comma before the milliseconds
export function vtt(words, offset = 0) {
  const blocks = srt(words, offset).split("\n\n").filter(Boolean);
  return "WEBVTT\n\n" + blocks.map((b) => b.split("\n").slice(1).join("\n").replace(/(\d\d:\d\d:\d\d),(\d\d\d)/g, "$1.$2")).join("\n\n") + "\n";
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const args = process.argv.slice(2);
  const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
  const video = JSON.parse(fs.readFileSync(args[0], "utf8"));
  buildVideo(video, opt("--lang", "de"), { from: opt("--from", "voice"), url: opt("--url") });
}
