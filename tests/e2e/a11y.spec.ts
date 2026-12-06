import { test, expect } from "@playwright/test";

test("keyboard: skip link and region list work without a mouse", async ({ page }) => {
  await page.goto("/explore");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  // the accessible non-3D alternative: regions as a list of buttons
  const list = page.getByText("Browse body regions as a list").first();
  await list.focus();
  await page.keyboard.press("Enter");
  const underarm = page.getByRole("button", { name: /^Underarm/ }).first();
  await underarm.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("notice-here")).toBeVisible();
});

test("text size and reduced motion preferences persist", async ({ page }) => {
  await page.goto("/profile");
  await page.getByTestId("text-xl").click();
  await page.getByTestId("motion-reduce").click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-text", "xl");
  await expect(page.locator("html")).toHaveAttribute("data-motion", "reduce");
  const fs = await page.evaluate(() => getComputedStyle(document.documentElement).fontSize);
  expect(parseFloat(fs)).toBeGreaterThan(18);
});

test("expired or unknown share links never show content", async ({ page }) => {
  await page.goto("/s/notarealtoken_notarealtoken");
  await expect(page.getByTestId("share-missing")).toBeVisible();
});
