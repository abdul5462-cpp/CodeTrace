import { test, expect } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  page.on("pageerror", (e) => console.log("browser error", e.message));
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 180));
  });
});
test("hero and debugging", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".values b").last()).toHaveText("14");
  await page.screenshot({ path: "docs/home.png" });
  await page.getByTitle("Previous step").click();
  await page.getByTitle("Next step").click();
  await page.getByText("Start Visualizing").click();
  await expect(page.locator(".monaco-editor").first()).toBeVisible({
    timeout: 15000,
  });
  await page.getByTitle("Next step").click();
  await expect(page.locator(".note")).toBeVisible();
  await page.getByTitle("Next step").click();
  await page.getByTitle("Previous step (F9)").click();
  await page.getByLabel("Speed", { exact: true }).selectOption("0");
  await page.getByTitle("Run or pause (F5)").click();
  await expect(page.locator(".bottom pre").first()).toHaveText("23");
  await page.getByText("Dry run", { exact: true }).last().click();
  await expect(page.locator("tbody tr")).toHaveCount(22);
  await page.screenshot({ path: "docs/playground.png" });
  await page.getByTitle("Save file (Ctrl+S)").click({ timeout: 2000 });
});
test("mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator(".cells b")).toHaveCount(5);
  await page.screenshot({ path: "docs/mobile.png" });
  await page.getByText("Start Visualizing").click();
  await page.getByTitle("Next step").click();
  await page.getByText("Visualization", { exact: true }).click();
  await expect(page.locator(".note")).toBeVisible();
  await page.locator(".mobileTabs").getByText("Dry run").click();
  await expect(page.locator("table")).toBeVisible();
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(390);
});
test("practice, learning and projects", async ({ page }) => {
  await page.goto("/#practice");
  await page.getByLabel("Your prediction").fill("Hello World");
  await page.getByText("Submit answer").click();
  await expect(page.getByText("Correct!")).toBeVisible();
  await page.getByText("Visualize", { exact: true }).click();
  page.once("dialog", (d) => d.accept("Saved"));
  await page.getByTitle("Save file (Ctrl+S)").click();
  await page.waitForTimeout(500);
  await page.reload();
  await page.getByTitle("Open file", { exact: true }).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.getByText("Learning topics").click();
  await page.getByRole("button", { name: "main", exact: true }).click();
  await expect(page.getByText(/lesson completed/)).toBeVisible();
});
test("offline execution", async ({ page, context }) => {
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator(".cells b")).toHaveCount(5);
  await page.getByText("Start Visualizing").click();
  await expect(page.locator(".monaco-editor").first()).toBeVisible({
    timeout: 15000,
  });
  await page.getByTitle("Next step").click();
  await expect(page.locator(".note")).toBeVisible();
});
