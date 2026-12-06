import { test, expect } from "@playwright/test";

test("landing, explore and today render without horizontal overflow", async ({ page }) => {
  for (const path of ["/", "/explore", "/today", "/explore/learn", "/notice", "/garden", "/care", "/privacy", "/pricing"]) {
    await page.goto(path);
    await page.waitForTimeout(800); // let entrance animations settle
    await expect(page.locator("#main")).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `horizontal overflow on ${path}`).toBeLessThanOrEqual(1);
  }
});

test("primary navigation is reachable", async ({ page }) => {
  await page.goto("/today");
  // Desktop shows "Health Garden"; the mobile tab bar shortens it to "Garden".
  for (const label of [/^Today$/, /^Explore$/, /Garden$/, /^Check-ins/, /^Profile$/]) {
    await expect(page.getByRole("link", { name: label }).filter({ visible: true }).first()).toBeVisible();
  }
  await expect(page.getByRole("link", { name: /Notice something/ }).first()).toBeVisible();
});
