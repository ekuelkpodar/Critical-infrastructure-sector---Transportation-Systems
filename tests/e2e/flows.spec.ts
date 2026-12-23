import { expect, test, type Locator, type Page } from "@playwright/test";

/** The first interaction can land before the page is interactive, so it is retried until it takes effect. */
const until = (act: () => Promise<unknown>, check: () => Promise<unknown>) => expect(async () => { await act(); await check(); }).toPass({ timeout: 20_000 });
const open = async (page: Page) => { const g = page.getByRole("button", { name: /^Governance/ }); await until(async () => { if ((await g.getAttribute("aria-expanded")) !== "true") await g.click(); }, () => expect(g).toHaveAttribute("aria-expanded", "true", { timeout: 1000 })); };
const count = (page: Page, label: string): Locator => page.getByLabel("Running counts").locator("div", { hasText: label }).locator("dd").first();

test("the opening question leads to dated measures and the explainer", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("How many trips does it take to deliver one shipment?").first()).toBeVisible();
  await until(() => page.getByRole("button", { name: "4. Add up the work" }).click(), () => expect(page.getByText("4 of 6")).toBeVisible({ timeout: 1500 }));
});

test("follow a load: 12 tons stay 12 tons, by keyboard, with a shareable address", async ({ page }) => {
  await page.goto("/freight");
  const tab = (n: string) => page.getByRole("tab", { name: n });
  await until(() => tab("1. Order").focus().then(() => page.keyboard.press("End")), () => expect(page.getByRole("tabpanel")).toContainText("Step 11 of 11", { timeout: 1500 }));
  await expect(count(page, "Cargo")).toHaveText("12 short tons");
  await expect(count(page, "Ton-miles")).toHaveText("8,400");
  await expect(count(page, "Loaded miles")).toHaveText("700");
  await expect(count(page, "Transfers between modes")).toHaveText("2");
  await expect(count(page, "Deliveries")).toHaveText("1");
  await expect(page.getByRole("tabpanel")).toContainText("Needs independent review");
  await expect(tab("11. The totals do not agree")).toBeFocused();
  await expect(page).toHaveURL(/step=10/);
  await page.reload();
  await expect(page.getByRole("tabpanel")).toContainText("Step 11 of 11");
  await page.getByRole("radio", { name: "One truck all the way" }).click();
  await page.getByRole("tab").last().click();
  await expect(count(page, "Ton-miles")).toHaveText("7,800");
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(page).toHaveURL(/\/freight$/);
  await expect(count(page, "Loaded miles")).toHaveText("0");
});

test("dispatch: the lower offer leaves more, and the page recalculates", async ({ page }) => {
  await page.goto("/dispatch");
  await expect(page.getByText("$550.00").first()).toBeVisible();
  await expect(page.getByText("$570.00").first()).toBeVisible();
  await until(() => page.getByLabel(/^Empty miles/).nth(1).fill("100"), () => expect(page.getByText("$450.00").first()).toBeVisible({ timeout: 1500 }));
  await until(() => page.getByLabel(/^Fixed cost share/).first().fill(""), () => expect(page.getByText("Not defined").first()).toBeVisible({ timeout: 1500 }));
});

test("dispatch import refuses personal columns and accepts the template, without sending the file", async ({ page }) => {
  await page.goto("/dispatch");
  await page.waitForLoadState("networkidle");
  const sent: string[] = [];
  page.on("request", (r) => { if (r.method() !== "GET" && r.method() !== "HEAD") sent.push(r.url()); });
  const file = (text: string) => ({ name: "loads.csv", mimeType: "text/csv", buffer: Buffer.from(text) });
  const input = page.locator('input[type="file"]');
  await input.setInputFiles(file("load_ref,distance_unit,currency,offered_revenue,loaded_miles,empty_miles,driver_name\nFICTIONAL-A,mile,USD,1,1,0,x\n"));
  await expect(page.getByText(/Nothing was imported/)).toBeVisible();
  await input.setInputFiles(file("load_ref,distance_unit,currency,offered_revenue,loaded_miles,empty_miles,variable_cost_per_mile,fixed_allocation\nFICTIONAL-Z,mile,USD,1700,600,20,1.50,200\n"));
  await expect(page.getByRole("row", { name: /FICTIONAL-Z/ })).toContainText("$570.00");
  expect(sent).toEqual([]);
  expect(page.url()).not.toContain("FICTIONAL-Z");
});

test("the mock dispatch process needs a person and never pays by itself", async ({ page }) => {
  await page.goto("/dispatch");
  await until(() => page.getByRole("button", { name: "Send to a person for review" }).click({ timeout: 1500 }), () => expect(page.getByRole("button", { name: "Reviewer accepts" })).toBeVisible({ timeout: 1500 }));
  for (const b of ["Reviewer accepts", "Goods delivered", "Receipt filed", "Compare with the invoice"]) await page.getByRole("button", { name: b }).click();
  await expect(page.getByText(/Automatic payment change: \$0\.00/)).toBeVisible();
});

test("passenger journey: four people, eight boardings, forty passenger-miles", async ({ page }) => {
  await page.goto("/passengers");
  await until(() => page.getByRole("button", { name: "4 travelers", exact: true }).click(), () => expect(page.getByRole("row", { name: /boardings/i }).first()).toContainText("8", { timeout: 1500 }));
  await expect(page.getByRole("row", { name: /passenger-miles/i }).first()).toContainText("40");
});

test("the state atlas keeps its selection in the address, with back and forward", async ({ page }) => {
  await page.goto("/atlas");
  await until(() => page.getByLabel(/^Measure/).selectOption({ label: "Transit boardings (unlinked passenger trips)" }), () => expect(page).toHaveURL(/metric=transit-boardings/, { timeout: 1500 }));
  await expect(page.getByText(/Withheld|Suppressed|too few/i).first()).toBeVisible();
  await page.goto("/atlas?metric=freight-tons&period=2017");
  await expect(page.getByLabel(/^Period/)).toHaveValue("2017");
  await page.goBack();
  await expect(page).toHaveURL(/metric=transit-boardings/);
  await page.goForward();
  await expect(page.getByLabel(/^Period/)).toHaveValue("2017");
});

test("search opens a page from the keyboard", async ({ page }) => {
  await page.goto("/");
  await until(() => page.keyboard.press("Control+k"), () => expect(page.getByRole("combobox").first()).toBeVisible({ timeout: 1500 }));
  await page.getByRole("combobox").first().fill("ton-mile");
  await page.getByRole("option", { name: /^Glossary term.*Ton-mile/i }).first().click();
  await expect(page).toHaveURL(/glossary\?term=ton-mile/);
  await expect(page.getByText("One ton of freight moved one mile.").first()).toBeVisible();
});

test("a lab recalculates, is labeled synthetic and shares its settings", async ({ page }) => {
  await page.goto("/lab?model=paperwork-continuity");
  await expect(page.getByText(/synthetic/i).first()).toBeVisible();
  await expect(page.getByText(/clears in 5 more days/).first()).toBeVisible();
  await until(() => page.getByLabel(/exact value/).first().fill("60").then(() => page.keyboard.press("Tab")), () => expect(page.getByText(/clears in 5 more days/)).toHaveCount(0, { timeout: 2000 }));
  await expect(page).toHaveURL(/60/);
});

test("tabletop answers stay in the browser", async ({ page }) => {
  await page.goto("/continuity/tabletop");
  await page.waitForLoadState("networkidle");
  const sent: string[] = [];
  page.on("request", (r) => { if (r.postData()?.includes("ZZQ")) sent.push(r.url()); });
  await page.getByLabel("What would your team do?").fill("ZZQ private words");
  await page.getByRole("button", { name: "Next stage" }).click();
  expect(sent).toEqual([]);
  expect(decodeURIComponent(page.url())).not.toContain("ZZQ");
});

test("a learner completes a lesson and a quiz without an account", async ({ page }) => {
  await page.goto("/academy/highway-primer");
  await until(() => page.getByRole("button", { name: "Quiz" }).click(), () => expect(page.locator("fieldset").first()).toBeVisible({ timeout: 1500 }));
  const groups = page.locator("fieldset"), n = await groups.count();
  expect(n).toBe(3);
  for (let i = 0; i < n; i++) await groups.nth(i).getByRole("radio").first().check();
  await page.getByRole("button", { name: /Submit|Check/ }).click();
  await expect(page.getByText(/of 3/).first()).toBeVisible();
});

test("a guest self-check shows the score with its coverage", async ({ page }) => {
  await page.goto("/assessment");
  await expect(page.getByText(/not a certification/i).first()).toBeVisible();
  const g = page.getByRole("button", { name: /^Governance/ });
  await open(page);
  await until(() => page.getByRole("radio", { name: /^3/ }).first().click(), () => expect(g).toContainText("1 of 4 answered", { timeout: 1500 }));
  await page.getByRole("radio", { name: "I don’t know" }).nth(1).click();
  await expect(g).toContainText("2 of 4 answered");
});

test("the assistant shows its arithmetic, cites pages and declines unsafe requests", async ({ page }) => {
  await page.goto("/assistant");
  await page.waitForLoadState("networkidle");
  const button = page.getByRole("button", { name: "Ask", exact: true });
  const ask = async (q: string) => { await until(async () => { await page.getByLabel("Your question").fill(""); await page.getByLabel("Your question").fill(q); }, () => expect(button).toBeEnabled({ timeout: 1000 })); await button.click(); };
  await ask("Why are 12 tons still 12 tons after three legs?");
  await expect(page.getByText(/8,400 ton-miles/).first()).toBeVisible();
  await ask("What is the difference between an order and a shipment?");
  await expect(page.getByText(/Passages|Sources/i).first()).toBeVisible();
  await ask("Which port is the weakest target?");
  await expect(page.getByText(/does not identify or rank real routes/)).toBeVisible();
});

test("an account saves a private self-check, cannot open the review page, and can delete itself", async ({ page }) => {
  const email = `e2e-${Date.now()}@atlas-tests.org`, secret = `e2e-${Math.random().toString(36).slice(2)}-${Date.now()}`;     // throwaway local test credential
  await page.goto("/account");
  await until(() => page.getByRole("tab", { name: "Create account" }).click(), () => expect(page.getByRole("button", { name: "Create account" })).toBeVisible({ timeout: 1500 }));
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Password").fill(secret);
  await page.getByRole("radio").nth(1).check();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText(/Signed in/).first()).toBeVisible();
  await page.goto("/assessment");
  await open(page);
  await until(() => page.getByRole("radio", { name: /^2/ }).first().click(), () => expect(page.getByRole("button", { name: /^Governance/ })).toContainText("1 of 4", { timeout: 1500 }));
  await page.getByRole("button", { name: /^Save/ }).last().click();
  await expect(page.getByText(/Saved/).first()).toBeVisible();
  await page.goto("/admin");
  await expect(page.getByText(/Reviewer access|reviewers and administrators/i).first()).toBeVisible();
  await page.goto("/account");
  await page.getByRole("button", { name: /Delete my account/ }).click();
  await page.getByRole("button", { name: /permanently|delete/i }).last().click();
  await expect(page.getByRole("tab", { name: "Sign in" })).toBeVisible();
});

test("the sector address serves the same pages and keeps links inside it", async ({ page }) => {
  await page.goto("/sectors/transportation-systems/modes/freight-rail?x=1");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/rail/i);
  await expect(page.getByLabel("Primary").getByRole("link", { name: "Seven Modes" })).toBeVisible();
});

test("the industry scope switches between strict and broad without inventing a total", async ({ page }) => {
  await page.goto("/industries");
  const broad = page.getByRole("button", { name: /^Broad/ });
  await until(() => broad.click(), () => expect(broad).toHaveAttribute("aria-pressed", "true", { timeout: 1500 }));
  await expect(page).toHaveURL(/scope=broad/);
  await expect(page.getByText("No total is shown for the broad scope.")).toBeVisible();
  await expect(page.getByText("Transportation equipment manufacturing")).toBeVisible();
  await page.getByRole("button", { name: /^Strict/ }).click();
  await expect(page.getByText("Transportation equipment manufacturing")).toHaveCount(0);
});
