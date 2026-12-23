// Capture the documentation screenshots from the locally running app:  node scripts/capture-screenshots.mjs
// Needs the API and the web app running (`pnpm dev:api`, then `pnpm build && pnpm start:web`).
import { existsSync, mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";

const BASE = process.env.ATLAS_E2E_URL ?? "http://localhost:3000";
const OUT = new URL("../docs/screenshots/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const local = "/opt/pw-browsers/chromium";
const SHOTS = [
  ["home", "/", "light"],
  ["overview", "/overview", "light"],
  ["overview-dark", "/overview", "dark"],
  ["freight-journey", "/freight?step=4", "light"],
  ["passenger-journey", "/passengers?people=4", "light"],
  ["load-comparison", "/dispatch", "light"],
  ["state-atlas", "/atlas?state=13", "light"],
  ["tabletop", "/continuity/tabletop", "light"],
  ["encyclopedia", "/encyclopedia/container", "light"],
  ["graph", "/graph", "dark"],
  ["labs", "/lab", "light"],
  ["defense", "/defense", "dark"],
  ["academy", "/academy", "light"],
];

const only = process.argv.slice(2);                         // optional names, to retake a few
const wanted = only.length ? SHOTS.filter(([n]) => only.includes(n)) : SHOTS;
const browser = await chromium.launch(existsSync(local) ? { executablePath: local } : {});
await Promise.all([0, 1, 2].map(async (lane) => {
  for (const [name, path, theme] of wanted.filter((_, i) => i % 3 === lane)) {
    const ctx = await browser.newContext({ viewport: { width: 1360, height: 860 }, deviceScaleFactor: 2, colorScheme: theme });
    await ctx.addInitScript((t) => { localStorage.setItem("transport-atlas.theme", t); localStorage.setItem("transport-atlas.tour", "done"); }, theme);
    const page = await ctx.newPage();
    await page.goto(BASE + path, { waitUntil: "networkidle" });
    await page.locator("h1").first().waitFor();
    await page.waitForTimeout(2500);                      // charts, map and graph settle
    await page.evaluate(() => { window.scrollTo(0, 0); document.querySelector("main")?.scrollTo?.(0, 0); });
    await page.screenshot({ path: `${OUT}${name}.png` });
    console.log("saved", name);
    await ctx.close();
  }
}));
await browser.close();
