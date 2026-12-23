import { expect, test } from "@playwright/test";

for (const route of ["/", "/overview", "/modes/freight-rail", "/freight", "/passengers", "/dispatch", "/atlas", "/economy", "/dependencies", "/defense", "/lab", "/continuity/tabletop", "/assessment", "/sources", "/regulations", "/graph", "/assistant", "/encyclopedia/container", "/academy/highway-primer", "/statistics"]) {
  test(`mobile layout has no sideways scrolling on ${route}`, async ({ page }) => {
    await page.goto(route);
    await expect(page.locator("h1").first()).toBeVisible();
    await page.waitForTimeout(800);
    const wide = await page.evaluate(() => {
      const w = document.documentElement.clientWidth;
      return document.documentElement.scrollWidth <= w + 1 ? [] : [...document.querySelectorAll("main *")].filter((e) => e.getBoundingClientRect().right > w + 1).slice(0, 4).map((e) => e.outerHTML.slice(0, 140));
    });
    expect(wide).toEqual([]);
  });
}

test("the mobile menu opens, navigates and closes", async ({ page }) => {
  await page.goto("/overview");
  await page.getByRole("button", { name: "Open navigation" }).click();
  const drawer = page.getByRole("dialog", { name: "Navigation" });
  await expect(drawer).toBeVisible();
  const link = drawer.getByRole("link", { name: "Follow a Load" });
  if (!(await link.isVisible())) await drawer.getByRole("button", { name: "Goods and People", exact: true }).click();     // other groups start collapsed
  await link.click();
  await expect(page).toHaveURL(/\/freight$/);
  await expect(drawer).toHaveCount(0);
});

test("the load can be followed by touch", async ({ page }) => {
  await page.goto("/freight");
  await expect(async () => { await page.getByRole("tab", { name: "5. Leg 2: rail, 600 miles" }).tap(); await expect(page.getByRole("tabpanel")).toContainText("Step 5 of 11", { timeout: 1500 }); }).toPass();
});
