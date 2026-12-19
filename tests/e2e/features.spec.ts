import { expect, test } from "@playwright/test";
import { compressToEncodedURIComponent } from "lz-string";
test("untrusted link waits, repair and What If replay", async ({ page }) => {
  const p = {
    title: "Shared",
    input: "",
    code: "int main(){\nint x=7\ncout<<x;\n}",
  };
  await page.goto(
    "/#share=" + compressToEncodedURIComponent(JSON.stringify(p)),
  );
  await expect(
    page.getByText("Shared", { exact: false }).first(),
  ).toBeVisible();
  await expect(page.locator(".note")).toHaveCount(0);
  await page.getByTitle("Next step").click();
  await page.getByText("Apply semicolon").click();
  await page.getByTitle("Next step").click();
  await expect(page.locator(".note")).toBeVisible();
  await page.getByTitle("Next step").click();
  await page.locator("summary").first().click();
  page.once("dialog", (d) => d.accept("42"));
  await page.getByText("What if…").click();
  await expect(page.getByText(/Modified ·/)).toBeVisible();
  await page.getByTitle("Next step").click();
  await expect(page.locator(".bottom pre").first()).toHaveText("42");
});
test("comparison and student exercise", async ({ page }) => {
  await page.goto("/#playground");
  await page.getByText("Compare", { exact: true }).click();
  await page.getByText("Value vs reference").click();
  await page.getByText("Run both").click();
  await expect(page.locator(".pair pre")).toHaveText(["4", "5"]);
  await page.locator(".bottom .tabs").getByText("Practice").click();
  await page.getByText("Generate table").click();
  await page.locator("td input").first().fill("4");
  await page.getByText("Submit & reveal").click();
  await expect(page.locator("td input").first()).toBeDisabled();
  await page.getByText("Retry").click();
  await expect(page.locator("td input").first()).toHaveValue("");
});
test("recursion and configurable arrays", async ({ page }) => {
  await page.goto("/#examples");
  await page.getByText("Recursive factorial", { exact: true }).click();
  await page.getByLabel("Speed", { exact: true }).selectOption("0");
  await page.getByTitle("Run or pause (F5)").click();
  await page.getByText("Tree", { exact: true }).click();
  await expect(page.locator(".inspector summary")).toHaveCount(6);
  await page.locator(".logo").click();
  await page.getByText("Explore Examples").click();
  await page.getByLabel("Array", { exact: true }).fill("6, 2, 3");
  await page.getByText("Open algorithm").click();
  await page.getByTitle("Run or pause (F5)").click();
  await expect(page.locator(".bottom pre").first()).toHaveText("2 3 6");
});
