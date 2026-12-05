// Building blocks for automatic screen recordings with Playwright (lessons 6.1–6.4)
// - Keywords: actions are tied to words from words.json
// - Mouse pointer: a visible pointer that moves smoothly (headless Chrome shows none)
// - Recorder: screencast via the Chrome DevTools Protocol, sharp 1080p frames
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

// ---------- Keywords ----------
export const normalize = (s) =>
  String(s)
    .toLowerCase()
    .normalize("NFC")
    .replace(/[^\p{L}\p{N}]+/gu, "");

// Load words with timings: prefers transcript.json (original text + Whisper timings), otherwise words.json
export function loadWords(folder) {
  const transcript = path.join(folder, "transcript.json");
  const file = fs.existsSync(transcript) ? transcript : path.join(folder, "words.json");
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

// "@role", "@role#2" (second occurrence), "@role-0.5" / "@role+1" (offset in seconds),
// "@invite team" (several words in a row), or a number (seconds)
export function keywordTime(words, spec, fromSecond = 0) {
  if (typeof spec === "number") return spec;
  const m = String(spec).match(/^@(.+?)(?:#(\d+))?([+-]\d+(?:\.\d+)?)?$/);
  if (!m) throw new Error(`Unknown keyword: ${spec}`);
  // Reduce everything to one string without spaces or punctuation: "e-mail-address" → "emailaddress".
  // Whisper sometimes splits such words into several parts ("e", "-mail", "-address") – we put them back together.
  const target = normalize(m[1]);
  const occurrence = Number(m[2] || 1);
  const offset = Number(m[3] || 0);
  let found = 0;
  for (let i = 0; i < words.length; i++) {
    if (words[i].start < fromSecond) continue;
    let acc = "";
    for (let j = i; j < words.length && j < i + 8; j++) {
      acc += normalize(words[j].word);
      if (acc.startsWith(target)) {
        if (++found === occurrence) return words[i].start + offset;
        break;
      }
      if (!target.startsWith(acc)) break;
    }
  }
  return null;
}

// ---------- Mouse pointer ----------
const POINTER_SCRIPT = `
(() => {
  if (window.__pointer) return;
  const build = () => {
    if (document.getElementById('__pointer')) return;
    const p = document.createElement('div');
    p.id = '__pointer';
    p.innerHTML = '<svg width="30" height="34" viewBox="0 0 30 34"><path d="M3 2 L3 26 L9.5 20 L14 31 L18.5 29 L14 18.5 L23 18.5 Z" fill="#1c1b18" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>';
    Object.assign(p.style, {position:'fixed',left:'0',top:'0',zIndex:2147483647,pointerEvents:'none',transform:'translate(960px,600px)',filter:'drop-shadow(0 2px 3px rgba(0,0,0,.3))'});
    const ring = document.createElement('div');
    ring.id = '__pointerRing';
    Object.assign(ring.style, {position:'fixed',left:'0',top:'0',width:'44px',height:'44px',marginLeft:'-22px',marginTop:'-22px',borderRadius:'50%',border:'3px solid #0f766e',background:'rgba(15,118,110,.18)',zIndex:2147483646,pointerEvents:'none',opacity:'0'});
    document.documentElement.appendChild(ring);
    document.documentElement.appendChild(p);
  };
  window.__pointer = { x: 960, y: 600 };
  window.__movePointer = (x, y, ms) => new Promise((done) => {
    build();
    const p = document.getElementById('__pointer');
    const sx = window.__pointer.x, sy = window.__pointer.y, t0 = performance.now();
    const e = (t) => t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3) / 2;
    const step = (now) => {
      const progress = Math.min(1, (now - t0) / ms), k = e(progress);
      window.__pointer.x = sx + (x - sx) * k; window.__pointer.y = sy + (y - sy) * k;
      p.style.transform = 'translate(' + (window.__pointer.x - 3) + 'px,' + (window.__pointer.y - 2) + 'px)';
      progress < 1 ? requestAnimationFrame(step) : done();
    };
    requestAnimationFrame(step);
  });
  window.__pointerClick = () => {
    build();
    const r = document.getElementById('__pointerRing');
    r.style.left = window.__pointer.x + 'px'; r.style.top = window.__pointer.y + 'px';
    r.animate([{opacity:1, transform:'scale(.4)'},{opacity:0, transform:'scale(1.3)'}], {duration: 450, easing:'ease-out'});
  };
  window.__setPointer = (x, y) => { build(); window.__pointer.x = x; window.__pointer.y = y; document.getElementById('__pointer').style.transform = 'translate(' + (x-3) + 'px,' + (y-2) + 'px)'; };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', build) : build();
})();`;

export async function installPointer(page) {
  await page.addInitScript(POINTER_SCRIPT);
  await page.evaluate(POINTER_SCRIPT).catch(() => {});
}

export async function movePointer(page, x, y, ms = 550) {
  await page.evaluate(([x, y, ms]) => window.__movePointer(x, y, ms), [x, y, ms]);
}

// Moves the pointer to the element and really clicks it
export async function clickElement(page, locator, { movement = 550 } = {}) {
  await locator.scrollIntoViewIfNeeded();
  const b = await locator.boundingBox();
  if (!b) throw new Error("Element not visible");
  const x = b.x + b.width / 2, y = b.y + b.height / 2;
  await movePointer(page, x, y, movement);
  await page.evaluate(() => window.__pointerClick());
  await page.mouse.click(x, y);
  return b;
}

// ---------- Timing ----------
export const sleep = (ms) => new Promise((r) => setTimeout(r, Math.max(0, ms)));

export class Clock {
  start() { this.t0 = Date.now(); this.late = []; }
  now() { return (Date.now() - this.t0) / 1000; }
  async until(second, name = "") {
    const wait = second - this.now();
    if (wait < -0.15) this.late.push(`${name}: ${(-wait).toFixed(2)} s late`);
    await sleep(wait * 1000);
  }
}

// ---------- Recorder ----------
export class Recorder {
  constructor(page, folder) {
    this.page = page;
    this.folder = folder;
    this.frames = [];
    this.pending = 0;
  }
  async start() {
    fs.rmSync(this.folder, { recursive: true, force: true });
    fs.mkdirSync(this.folder, { recursive: true });
    this.cdp = await this.page.context().newCDPSession(this.page);
    this.cdp.on("Page.screencastFrame", async (f) => {
      const index = this.frames.length;
      const file = path.join(this.folder, `f${String(index).padStart(6, "0")}.jpg`);
      this.frames.push({ file, time: f.metadata.timestamp });
      this.pending++;
      fs.writeFile(file, Buffer.from(f.data, "base64"), () => this.pending--);
      this.cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
    });
    await this.cdp.send("Page.startScreencast", { format: "jpeg", quality: 90, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
    // wait for the first frame, then the clock starts
    while (!this.frames.length) await sleep(20);
    this.t0 = Date.now() / 1000;
    return this.t0;
  }
  async stop() {
    await this.cdp.send("Page.stopScreencast");
    this.end = Date.now() / 1000;
    while (this.pending > 0) await sleep(20);
  }
  // Builds a video with a constant 30 fps from the single frames, time 0 = start()
  save(mp4, { duration } = {}) {
    const end = duration != null ? this.t0 + duration : this.end;
    const lines = [];
    let last = null;
    for (let i = 0; i < this.frames.length; i++) {
      const f = this.frames[i];
      const from = Math.max(f.time, this.t0);
      const to = Math.min(i + 1 < this.frames.length ? this.frames[i + 1].time : end, end);
      if (to <= this.t0 || from >= end) continue;
      lines.push(`file '${path.resolve(f.file)}'\nduration ${(to - from).toFixed(4)}`);
      last = f;
    }
    lines.push(`file '${path.resolve(last.file)}'`);
    const list = path.join(this.folder, "list.txt");
    fs.writeFileSync(list, lines.join("\n") + "\n");
    const r = spawnSync(
      "ffmpeg",
      ["-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", list, "-vf", "fps=30,format=yuv420p",
       "-c:v", "libx264", "-preset", "veryfast", "-crf", "17", "-t", String(end - this.t0), mp4],
      { stdio: "inherit" },
    );
    if (r.status !== 0) throw new Error("ffmpeg failed");
    fs.rmSync(this.folder, { recursive: true, force: true });
  }
}
