#!/usr/bin/env node
// Bildschirmfotos der Demo-App für die Promo (Lektion 4.2): Board, neue Aufgabe, Team, dunkles Design.
// Aufruf: node screenshots.mjs [--url http://localhost:3000]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const HIER = path.dirname(fileURLToPath(import.meta.url));
const ZIEL = path.resolve(HIER, "../remotion-starter/public/promo");
const args = process.argv.slice(2);
const url = args.includes("--url") ? args[args.indexOf("--url") + 1] : pathToFileURL(path.resolve(HIER, "../../index.html")).href;
fs.mkdirSync(ZIEL, { recursive: true });

const browser = await chromium.launch();
for (const lang of ["de", "en"]) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const t = (id) => `[data-testid="${id}"]`;
  await page.goto(`${url}${url.includes("?") ? "&" : "?"}lang=${lang}`);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.click(t("onb-skip"));
  await page.waitForTimeout(2800); // Hinweis ausblenden lassen
  await page.screenshot({ path: `${ZIEL}/board-${lang}.png` });

  await page.click(t("new-task"));
  await page.fill(t("task-title"), lang === "de" ? "Newsletter schreiben" : "Write newsletter");
  await page.click(t("task-owner"));
  await page.click(t("task-owner-opt-1"));
  await page.click(t("task-prio-hoch"));
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${ZIEL}/aufgabe-${lang}.png` });
  await page.click(t("task-cancel"));

  await page.click(t("nav-team"));
  await page.fill(t("invite-email"), lang === "de" ? "lena@beispiel.de" : "lena@example.com");
  await page.click(t("send-invite"));
  await page.waitForTimeout(2800);
  await page.screenshot({ path: `${ZIEL}/team-${lang}.png` });

  await page.click(t("nav-settings"));
  await page.click(t("dark-switch"));
  await page.click(t("nav-board"));
  await page.waitForTimeout(2800);
  await page.screenshot({ path: `${ZIEL}/dunkel-${lang}.png` });
  await page.close();
}
await browser.close();
console.log(`Bildschirmfotos in ${ZIEL}`);
