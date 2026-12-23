import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.ATLAS_E2E_URL ?? "http://localhost:3000";
// Some machines ship a ready browser here. Everywhere else, use the one from `pnpm exec playwright install chromium`.
const local = process.env.ATLAS_CHROMIUM ?? "/opt/pw-browsers/chromium";
const launchOptions = existsSync(local) ? { executablePath: local } : {};

// Runs against the local stack. If nothing is listening, Playwright starts the API and the built web app itself (run `pnpm build` first).
export default defineConfig({
  testDir: ".",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  workers: Number(process.env.ATLAS_E2E_WORKERS ?? 3),
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  outputDir: "../../test-results",
  use: { baseURL, trace: "retain-on-failure", launchOptions },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] }, testIgnore: /mobile\.spec\.ts/ },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /mobile\.spec\.ts/ },
  ],
  webServer: [
    { command: "uv run atlas serve", url: "http://127.0.0.1:8000/api/health", reuseExistingServer: true, cwd: "../..", timeout: 120_000 },
    { command: "pnpm start:web", url: baseURL, reuseExistingServer: true, cwd: "../..", timeout: 180_000 },
  ],
});
