// Bausteine für automatische Bildschirmaufnahmen mit Playwright (Lektionen 6.1–6.4)
// - Stichwörter: Aktionen hängen an Wörtern aus wortzeiten.json
// - Mauszeiger: sichtbarer Zeiger, der sich weich bewegt (headless Chrome zeigt keinen)
// - Aufnahme: Bildschirmübertragung per Chrome DevTools Protocol, scharfe 1080p-Frames
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

// ---------- Stichwörter ----------
export const normal = (s) =>
  String(s)
    .toLowerCase()
    .normalize("NFC")
    .replace(/[^\p{L}\p{N}]+/gu, "");

// Wörter mit Zeiten laden: bevorzugt untertitel.json (Originaltext + Whisper-Zeiten), sonst wortzeiten.json
export function ladeWoerter(ordner) {
  const ut = path.join(ordner, "untertitel.json");
  const datei = fs.existsSync(ut) ? ut : path.join(ordner, "wortzeiten.json");
  return JSON.parse(fs.readFileSync(datei, "utf8"));
}

// "@Rolle", "@Rolle#2" (zweites Vorkommen), "@Rolle-0.5" / "@Rolle+1" (Versatz in Sekunden),
// "@Team einladen" (mehrere Wörter hintereinander), oder eine Zahl (Sekunden)
export function ankerZeit(woerter, spec, abSekunde = 0) {
  if (typeof spec === "number") return spec;
  const m = String(spec).match(/^@(.+?)(?:#(\d+))?([+-]\d+(?:\.\d+)?)?$/);
  if (!m) throw new Error(`Unbekanntes Stichwort: ${spec}`);
  // Alles zu einer Zeichenkette ohne Leer- und Satzzeichen: "E-Mail-Adresse" → "emailadresse".
  // Whisper zerlegt solche Wörter manchmal in mehrere Teile ("E", "-Mail", "-Adresse") – wir setzen sie wieder zusammen.
  const ziel = normal(m[1]);
  const vorkommen = Number(m[2] || 1);
  const versatz = Number(m[3] || 0);
  let gefunden = 0;
  for (let i = 0; i < woerter.length; i++) {
    if (woerter[i].start < abSekunde) continue;
    let acc = "";
    for (let j = i; j < woerter.length && j < i + 8; j++) {
      acc += normal(woerter[j].wort);
      if (acc.startsWith(ziel)) {
        if (++gefunden === vorkommen) return woerter[i].start + versatz;
        break;
      }
      if (!ziel.startsWith(acc)) break;
    }
  }
  return null;
}

// ---------- Mauszeiger ----------
const ZEIGER_SKRIPT = `
(() => {
  if (window.__zeiger) return;
  const bau = () => {
    if (document.getElementById('__zeiger')) return;
    const z = document.createElement('div');
    z.id = '__zeiger';
    z.innerHTML = '<svg width="30" height="34" viewBox="0 0 30 34"><path d="M3 2 L3 26 L9.5 20 L14 31 L18.5 29 L14 18.5 L23 18.5 Z" fill="#1c1b18" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>';
    Object.assign(z.style, {position:'fixed',left:'0',top:'0',zIndex:2147483647,pointerEvents:'none',transform:'translate(960px,600px)',filter:'drop-shadow(0 2px 3px rgba(0,0,0,.3))'});
    const ring = document.createElement('div');
    ring.id = '__zeigerRing';
    Object.assign(ring.style, {position:'fixed',left:'0',top:'0',width:'44px',height:'44px',marginLeft:'-22px',marginTop:'-22px',borderRadius:'50%',border:'3px solid #0f766e',background:'rgba(15,118,110,.18)',zIndex:2147483646,pointerEvents:'none',opacity:'0'});
    document.documentElement.appendChild(ring);
    document.documentElement.appendChild(z);
  };
  window.__zeiger = { x: 960, y: 600 };
  window.__zeigerZu = (x, y, ms) => new Promise((fertig) => {
    bau();
    const z = document.getElementById('__zeiger');
    const sx = window.__zeiger.x, sy = window.__zeiger.y, t0 = performance.now();
    const e = (t) => t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3) / 2;
    const schritt = (now) => {
      const p = Math.min(1, (now - t0) / ms), k = e(p);
      window.__zeiger.x = sx + (x - sx) * k; window.__zeiger.y = sy + (y - sy) * k;
      z.style.transform = 'translate(' + (window.__zeiger.x - 3) + 'px,' + (window.__zeiger.y - 2) + 'px)';
      p < 1 ? requestAnimationFrame(schritt) : fertig();
    };
    requestAnimationFrame(schritt);
  });
  window.__zeigerKlick = () => {
    bau();
    const r = document.getElementById('__zeigerRing');
    r.style.left = window.__zeiger.x + 'px'; r.style.top = window.__zeiger.y + 'px';
    r.animate([{opacity:1, transform:'scale(.4)'},{opacity:0, transform:'scale(1.3)'}], {duration: 450, easing:'ease-out'});
  };
  window.__zeigerSetzen = (x, y) => { bau(); window.__zeiger.x = x; window.__zeiger.y = y; document.getElementById('__zeiger').style.transform = 'translate(' + (x-3) + 'px,' + (y-2) + 'px)'; };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', bau) : bau();
})();`;

export async function zeigerEinbauen(page) {
  await page.addInitScript(ZEIGER_SKRIPT);
  await page.evaluate(ZEIGER_SKRIPT).catch(() => {});
}

export async function zeigerZu(page, x, y, ms = 550) {
  await page.evaluate(([x, y, ms]) => window.__zeigerZu(x, y, ms), [x, y, ms]);
}

// Bewegt den Zeiger zum Element und klickt echt hinein
export async function klicke(page, locator, { bewegung = 550 } = {}) {
  await locator.scrollIntoViewIfNeeded();
  const b = await locator.boundingBox();
  if (!b) throw new Error("Element nicht sichtbar");
  const x = b.x + b.width / 2, y = b.y + b.height / 2;
  await zeigerZu(page, x, y, bewegung);
  await page.evaluate(() => window.__zeigerKlick());
  await page.mouse.click(x, y);
  return b;
}

// ---------- Zeitsteuerung ----------
export const schlafe = (ms) => new Promise((r) => setTimeout(r, Math.max(0, ms)));

export class Uhr {
  start() { this.t0 = Date.now(); this.spaet = []; }
  jetzt() { return (Date.now() - this.t0) / 1000; }
  async bis(sekunde, name = "") {
    const warte = sekunde - this.jetzt();
    if (warte < -0.15) this.spaet.push(`${name}: ${(-warte).toFixed(2)} s zu spät`);
    await schlafe(warte * 1000);
  }
}

// ---------- Aufnahme ----------
export class Aufnahme {
  constructor(page, ordner) {
    this.page = page;
    this.ordner = ordner;
    this.frames = [];
    this.offen = 0;
  }
  async start() {
    fs.rmSync(this.ordner, { recursive: true, force: true });
    fs.mkdirSync(this.ordner, { recursive: true });
    this.cdp = await this.page.context().newCDPSession(this.page);
    this.cdp.on("Page.screencastFrame", async (f) => {
      const nr = this.frames.length;
      const datei = path.join(this.ordner, `f${String(nr).padStart(6, "0")}.jpg`);
      this.frames.push({ datei, zeit: f.metadata.timestamp });
      this.offen++;
      fs.writeFile(datei, Buffer.from(f.data, "base64"), () => this.offen--);
      this.cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
    });
    await this.cdp.send("Page.startScreencast", { format: "jpeg", quality: 90, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
    // auf das erste Bild warten, dann zählt die Zeit
    while (!this.frames.length) await schlafe(20);
    this.t0 = Date.now() / 1000;
    return this.t0;
  }
  async stop() {
    await this.cdp.send("Page.stopScreencast");
    this.ende = Date.now() / 1000;
    while (this.offen > 0) await schlafe(20);
  }
  // Baut aus den Einzelbildern ein Video mit konstanten 30 fps, Zeit 0 = start()
  speichern(mp4, { dauer } = {}) {
    const ende = dauer != null ? this.t0 + dauer : this.ende;
    const zeilen = [];
    let letzte = null;
    for (let i = 0; i < this.frames.length; i++) {
      const f = this.frames[i];
      const von = Math.max(f.zeit, this.t0);
      const bis = Math.min(i + 1 < this.frames.length ? this.frames[i + 1].zeit : ende, ende);
      if (bis <= this.t0 || von >= ende) continue;
      zeilen.push(`file '${path.resolve(f.datei)}'\nduration ${(bis - von).toFixed(4)}`);
      letzte = f;
    }
    zeilen.push(`file '${path.resolve(letzte.datei)}'`);
    const liste = path.join(this.ordner, "liste.txt");
    fs.writeFileSync(liste, zeilen.join("\n") + "\n");
    const r = spawnSync(
      "ffmpeg",
      ["-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", liste, "-vf", "fps=30,format=yuv420p",
       "-c:v", "libx264", "-preset", "veryfast", "-crf", "17", "-t", String(ende - this.t0), mp4],
      { stdio: "inherit" },
    );
    if (r.status !== 0) throw new Error("ffmpeg fehlgeschlagen");
    fs.rmSync(this.ordner, { recursive: true, force: true });
  }
}
