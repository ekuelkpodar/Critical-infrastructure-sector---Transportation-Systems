import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { EXTRA_LINKS, NAV } from "../../apps/web/src/lib/nav";

const MODULES = [...NAV.flatMap((g) => g.modules), ...EXTRA_LINKS].map((m) => m.href);
const SECTOR = "/sectors/transportation-systems";
const REQUIRED = ["", "/overview", "/modes/freight-rail", "/freight", "/passengers", "/dispatch", "/atlas", "/economy", "/workforce", "/technology", "/dependencies", "/defense", "/continuity", "/regulations", "/cases", "/lab", "/academy", "/sources"].map((p) => SECTOR + p);
const DETAILS = ["/", "/account", "/admin", "/search?q=container", "/continuity/tabletop", "/encyclopedia/container", "/industries/484", "/cases/east-palestine-2023", "/regulations/circia-proposal", "/academy/highway-primer", "/threats/freight-identity-fraud", "/ecosystem/carriers", "/sectors/chemical"];

for (const route of [...new Set([...DETAILS, ...MODULES, ...REQUIRED])]) {
  test(`renders ${route}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => { if (m.type() === "error") errors.push(`${m.text()} ${m.location().url}`); });
    const res = await page.goto(route);
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1").first()).toBeVisible();
    await expect(page.getByText("Something went wrong")).toHaveCount(0);
    await expect(page.getByText("data service is not reachable")).toHaveCount(0);
    expect(errors, errors.join("\n")).toEqual([]);
  });
}

for (const bad of ["/modes/teleportation", `${SECTOR}/modes/teleportation`, "/sectors/not-a-sector", "/glossary/none", "/cases/none", "/academy/none", "/collections/none"]) {
  test(`an unknown address says so: ${bad}`, async ({ page }) => {
    const res = await page.goto(bad);
    expect(res?.status()).toBe(404);
    await expect(page.getByText(/not found|can’t find|could not be found|doesn’t exist|does not exist|no page/i).first()).toBeVisible();
  });
}

const AXE = ["/", "/overview", "/modes/freight-rail", "/freight", "/passengers", "/dispatch", "/atlas", "/lab", "/continuity/tabletop", "/dependencies", "/defense", "/regulations", "/assessment", "/academy/highway-primer", "/sources", "/assistant", "/account", "/statistics", "/graph", "/encyclopedia/container"];
for (const route of AXE) for (const theme of ["light", "dark"] as const) {
  test(`no serious accessibility problems on ${route} (${theme})`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("transport-atlas.theme", t), theme);
    await page.goto(route);
    await expect(page.locator("h1").first()).toBeVisible();
    await page.waitForTimeout(1200);                       // let charts and the map finish their first paint
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).exclude(".maplibregl-map").analyze();
    const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(serious.map((v) => `${v.id}: ${v.nodes.length} × ${v.nodes[0]?.html.slice(0, 200)}`)).toEqual([]);
  });
}
