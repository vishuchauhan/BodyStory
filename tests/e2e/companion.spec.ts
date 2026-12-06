import { test, expect, type Page } from "@playwright/test";
import { createSpace } from "./helpers";

// All messages are synthetic. When an Anthropic key is configured the Companion uses Claude for
// extraction, so assertions target the deterministic parts: question banks, protocols and saving.

async function say(page: Page, text: string) {
  await page.getByTestId("companion-input").fill(text);
  await page.getByTestId("companion-send").click();
  await expect(page.getByTestId("companion-msg").nth(1)).toBeVisible({ timeout: 45_000 });
}

test("Scenario A: underarm lump — conversation, growing → red alert, review, save, garden", async ({ page }) => {
  await page.goto("/notice");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Tell me what's happening");
  await say(page, "I found a lump under my left armpit last week after doing push-ups. It doesn't hurt.");

  // Captured panel filled from the person's own words, with sources
  const panel = page.getByTestId("captured-panel").filter({ visible: true }).first();
  await expect(panel).toContainText(/lump/i);
  await expect(panel).toContainText("You said");

  // Condition-specific question about change; answer by chip
  const q = page.getByTestId("companion-question");
  await expect(q).toHaveAttribute("data-qid", "changing", { timeout: 30_000 });
  await q.getByRole("button", { name: "Getting bigger / worse" }).click();

  // Protocol-driven prompt-evaluation alert (red), not from AI
  const alert = page.getByTestId("care-alert").first();
  await expect(alert).toBeVisible({ timeout: 30_000 });
  await expect(alert).toHaveAttribute("data-care", "prompt");
  await expect(alert).toContainText("Please arrange prompt medical evaluation");

  // Nothing is saved until the person reviews and confirms
  await page.getByRole("button", { name: /Review & save/ }).click();
  const dialog = page.getByTestId("review-dialog");
  await expect(dialog).toBeVisible();
  await createSpace(page, "Synthetic Mark");
  await dialog.getByTestId("review-confirm").click();
  await expect(page).toHaveURL(/\/story\/[^/?]+\?new=1/, { timeout: 30_000 });
  await expect(page.getByTestId("safety-banner")).toBeVisible();

  // The story appears as a plant in the Health Garden, with the documentation note
  await page.goto("/garden");
  await expect(page.getByTestId("garden-note")).toContainText("not how well your body is recovering");
  await expect(page.getByTestId("garden-plant").first()).toBeVisible();
  await page.getByRole("button", { name: "List" }).click();
  await expect(page.getByTestId("garden-list")).toBeVisible();
});

test("Scenario G: emergency headache shows emergency guidance with a call button immediately", async ({ page }) => {
  await page.goto("/notice");
  await say(page, "I suddenly got the worst headache of my life an hour ago.");
  const alert = page.getByTestId("care-alert").first();
  await expect(alert).toHaveAttribute("data-care", "emergency", { timeout: 30_000 });
  await expect(alert.getByRole("link", { name: /Call 911/ })).toHaveAttribute("href", "tel:911");
});

test("Scenario C: blood in the bathroom — clarifies where before anything else", async ({ page }) => {
  await page.goto("/notice");
  await say(page, "I saw blood when I went to the bathroom this morning.");
  await expect(page.getByTestId("companion-question")).toHaveAttribute("data-qid", "clarify", { timeout: 30_000 });
  // Guidance is shown straight away, without assuming urine or stool
  const alert = page.getByTestId("care-alert").first();
  await expect(alert).toHaveAttribute("data-care", "prompt");
  await expect(alert).not.toContainText("blood in your urine");
});

test("Find care sends only the care type and location — never symptoms", async ({ page }) => {
  await page.goto("/care?level=prompt");
  const sent: string[] = [];
  page.on("request", (r) => { if (r.url().includes("/api/care/search")) sent.push(r.postData() ?? ""); });
  await page.getByLabel("ZIP code or city").fill("61820");
  await page.getByTestId("care-search").getByRole("button", { name: "Search" }).click();
  await expect(page.getByTestId("care-results")).toBeVisible();
  expect(sent).toHaveLength(1);
  const body = JSON.parse(sent[0]);
  expect(Object.keys(body).sort()).toEqual(["coords", "facilityName", "level", "place"]);
  expect(body.place).toBe("61820");
  // Without a Places key, only map links are offered — no invented facilities
  await expect(page.getByTestId("care-results").getByRole("link", { name: /Google Maps|OpenStreetMap/ }).first()).toBeVisible();
});

test("Emergency care option shows 911", async ({ page }) => {
  await page.goto("/care?level=emergency");
  await expect(page.getByTestId("care-detail").getByRole("link", { name: /Call 911/ })).toHaveAttribute("href", "tel:911");
});

test("Pricing is clearly proposed; privacy page describes storage and AI honestly", async ({ page }) => {
  await page.goto("/pricing");
  await expect(page.getByTestId("pricing-proposed")).toContainText("no payments");
  for (const p of ["$0", "$4.99", "$39.99", "$9.99", "$79.99"]) await expect(page.getByText(p, { exact: false }).first()).toBeVisible();
  await page.goto("/privacy");
  await expect(page.getByText(/SQLite database/)).toBeVisible();
  await expect(page.getByText(/Anthropic/).first()).toBeVisible();
  await expect(page.getByText(/does not claim HIPAA compliance/)).toBeVisible();
});

test("Region panel: observations first, then when to get evaluated; observation starts a conversation", async ({ page }) => {
  await page.goto("/explore?region=underarm");
  const obs = page.getByTestId("region-observations");
  const evalBox = page.getByTestId("region-evaluation");
  await expect(obs).toBeVisible();
  const [a, b] = await Promise.all([obs.boundingBox(), evalBox.boundingBox()]);
  expect(a!.y).toBeLessThan(b!.y);
  await obs.getByRole("link").first().click();
  await expect(page).toHaveURL(/\/notice\?region=underarm&q=/);
  await expect(page.getByTestId("companion")).toBeVisible();
});
