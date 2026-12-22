#!/usr/bin/env node
/**
 * Playwright 4-view capture & console-error soak template for Three.js / HTML5 games.
 * Requires Playwright installed in the target project (`npm i -D playwright`).
 *
 * Usage:
 *   node three_capture_template.mjs --url http://127.0.0.1:4173 --out captures/
 */
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
let url = "http://127.0.0.1:4173";
let outDir = "captures";
let soakMs = 2500;

for (let i = 0; i < args.length; i++) {
  if (args[i] === "--url" && args[i + 1]) url = args[++i];
  else if (args[i] === "--out" && args[i + 1]) outDir = args[++i];
  else if (args[i] === "--soak-ms" && args[i + 1]) soakMs = Number(args[++i]);
}

async function main() {
  let playwright;
  try {
    playwright = await import("playwright");
  } catch {
    console.log("FAIL three_capture_template: playwright not installed in this project.");
    console.log("Action: run `npm i -D playwright` and `npx playwright install chromium`.");
    process.exit(1);
  }

  fs.mkdirSync(path.resolve(outDir), { recursive: true });
  const browser = await playwright.chromium.launch({ headless: true });
  const errors = [];

  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await context.newPage();

    page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(`console.error: ${msg.text()}`);
    });
    page.on("response", (res) => {
      if (res.status() >= 400) errors.push(`http ${res.status()}: ${res.url()}`);
    });

    await page.goto(`${url}?capture=1`, { waitUntil: "networkidle" });
    await page.waitForTimeout(soakMs);
    await page.screenshot({ path: path.join(outDir, "gameplay.png") });

    // Optional camera hook exposed only under ?capture=1
    const hasHook = await page.evaluate(() => typeof window.__ASTRA_CAPTURE_VIEW === "function");
    if (hasHook) {
      await page.evaluate(() => window.__ASTRA_CAPTURE_VIEW("overview"));
      await page.waitForTimeout(250);
      await page.screenshot({ path: path.join(outDir, "overview.png") });

      await page.evaluate(() => window.__ASTRA_CAPTURE_VIEW("action"));
      await page.waitForTimeout(250);
      await page.screenshot({ path: path.join(outDir, "action.png") });
    }

    // Narrow mobile HUD viewport check (390x844)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(outDir, "hud-narrow.png") });
  } finally {
    await browser.close();
  }

  if (errors.length > 0) {
    console.log(`FAIL three_capture_template: ${errors.length} runtime/network error(s)`);
    console.log(errors.slice(0, 8).join("\n"));
    process.exit(1);
  }

  console.log(`PASS three_capture_template: 0 errors, captures saved to ${outDir}`);
  console.log("Views: gameplay.png, hud-narrow.png (+ overview.png, action.png if __ASTRA_CAPTURE_VIEW exposed).");
  console.log("Next: inspect captures with astra-multimodal-qa and ui-craft-inspector.");
}

main().catch((err) => {
  console.log(`FAIL three_capture_template: ${err.message}`);
  process.exit(1);
});
