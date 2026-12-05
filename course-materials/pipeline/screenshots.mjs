#!/usr/bin/env node
// Screenshots of the demo app for the promo (lesson 4.2): board, new task, team, dark theme.
// Usage: node screenshots.mjs [--url http://localhost:3000]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TARGET = path.resolve(HERE, "../remotion-starter/public/promo");
const args = process.argv.slice(2);
const url = args.includes("--url") ? args[args.indexOf("--url") + 1] : pathToFileURL(path.resolve(HERE, "../../index.html")).href;
fs.mkdirSync(TARGET, { recursive: true });

const browser = await chromium.launch();
for (const lang of ["de", "en"]) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const t = (id) => `[data-testid="${id}"]`;
  await page.goto(`${url}${url.includes("?") ? "&" : "?"}lang=${lang}`);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.click(t("onb-skip"));
  await page.waitForTimeout(2800); // let the hint fade out
  await page.screenshot({ path: `${TARGET}/board-${lang}.png` });

  await page.click(t("new-task"));
  await page.fill(t("task-title"), lang === "de" ? "Newsletter schreiben" : "Write newsletter");
  await page.click(t("task-owner"));
  await page.click(t("task-owner-opt-1"));
  await page.click(t("task-prio-hoch"));
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${TARGET}/task-${lang}.png` });
  await page.click(t("task-cancel"));

  await page.click(t("nav-team"));
  await page.fill(t("invite-email"), lang === "de" ? "lena@beispiel.de" : "lena@example.com");
  await page.click(t("send-invite"));
  await page.waitForTimeout(2800);
  await page.screenshot({ path: `${TARGET}/team-${lang}.png` });

  await page.click(t("nav-settings"));
  await page.click(t("dark-switch"));
  await page.click(t("nav-board"));
  await page.waitForTimeout(2800);
  await page.screenshot({ path: `${TARGET}/dark-${lang}.png` });
  await page.close();
}
await browser.close();
console.log(`Screenshots in ${TARGET}`);
