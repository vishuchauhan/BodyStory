import { test, expect } from "@playwright/test";
import { createSpace, dev } from "./helpers";

// The required live demo: a Mark-like (fully synthetic) journey from the underarm to a shared PDF.
test("underarm journey: notice → story → visit → check-in → gaps → summary → share", async ({ page, browser, request }) => {
  // 1–2. Landing → explore the body
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Every change");
  await page.getByTestId("cta-explore").click();
  await expect(page).toHaveURL(/\/explore/);

  // 3–4. Underarm region with layered education and the hero CTA
  await page.goto("/explore?region=underarm");
  await expect(page.getByText("Underarm (axilla)").first()).toBeVisible();
  await page.getByTestId("notice-here").click();
  await expect(page).toHaveURL(/\/notice\?region=underarm/);
  // The Companion is now the default; this journey exercises the step-by-step form, which is kept.
  await expect(page.getByTestId("companion")).toBeVisible();
  await page.goto("/notice?mode=manual&region=underarm");

  // 5–7. Conversational capture from the person's own words
  await page.getByTestId("notice-freetext").fill("Two weeks ago I noticed a painless lump under my left arm after doing push-ups. I think it's probably a pulled muscle.");
  await page.getByTestId("notice-understand").click();
  await expect(page.getByTestId("parse-result")).toContainText("pulled muscle");
  for (let i = 0; i < 14; i++) {
    if (await page.getByTestId("reveal").isVisible()) break;
    await page.getByTestId("notice-next").click({ timeout: 4000 }).catch(() => {});
    await page.waitForTimeout(450); // let the step transition finish
  }

  // 8. Observation vs assumption, kept apart, with contextual education
  await expect(page.getByTestId("observed-col")).toContainText(/lump/i);
  await expect(page.getByTestId("assumption-col")).toContainText(/pulled muscle/i);
  await expect(page.getByTestId("edu-timing-not-cause")).toBeVisible();

  // 9–10. Save with explicit consent
  await page.getByTestId("reveal-continue").click();
  await expect(page.getByText("Would you like to remember this change and see how it develops?")).toBeVisible();
  await createSpace(page, "Sam");
  await page.getByTestId("notice-save").click();
  await expect(page).toHaveURL(/\/story\/[^/?]+\?new=1/);
  await expect(page.getByTestId("story-created")).toBeVisible();
  const storyUrl = new URL(page.url());
  const storyId = storyUrl.pathname.split("/")[2];

  // 11–14. Capture My Visit from a text recollection; missing items stay "Not available"
  await page.getByTestId("capture-visit").click();
  await page.getByTestId("method-text").click();
  await page.getByTestId("visit-text").fill("Today I saw a physical therapist at the sports clinic. She said it was probably a pulled muscle and told me to ice it and do gentle stretches. I don't remember if she said when to come back.");
  await page.getByTestId("visit-extract").click();
  await expect(page.getByTestId("visit-review")).toBeVisible();
  await expect(page.getByTestId("field-management").first()).toHaveValue(/ice/i);
  await expect(page.getByTestId("visit-missing")).toBeVisible();
  await page.getByTestId("visit-save").click();
  await expect(page).toHaveURL(new RegExp(`/story/${storyId}\\?highlight=`));
  await expect(page.getByTestId("event-encounter")).toBeVisible();
  await expect(page.getByTestId("not-available").first()).toBeVisible();

  // 15–16. Simulated time passes; a reminder becomes due (development-only time travel)
  await dev(page, { action: "advance", days: 8 });
  await page.goto("/checkins");
  await expect(page.getByTestId("due-checkin").first()).toBeVisible();
  await page.getByTestId("start-checkin").first().click();

  // 17–18. A 30-second check-in that reports growth → calm, specific guidance
  await page.getByTestId("status-worsening").click();
  await page.getByTestId("checkin-note").fill("It seems bigger than before and still doesn't hurt.");
  await page.getByLabel("Size").fill("4");
  await page.getByTestId("checkin-submit").click();
  await expect(page.getByTestId("checkin-result")).toBeVisible();
  await expect(page.getByTestId("checkin-result")).toContainText("Please arrange prompt medical evaluation");
  await expect(page.getByTestId("checkin-result")).toContainText("increasing in size");
  await expect(page.getByTestId("checkin-result")).toContainText(/does not share your updates with any doctor/);

  // 19–21. Three-Gap view and Evidence map
  await page.goto(`/story/${storyId}?tab=gaps`);
  await expect(page.getByTestId("gap-explorer")).toBeVisible();
  await expect(page.getByTestId("safety-banner")).toBeVisible();
  await expect(page.getByTestId("info-gap").first()).toBeVisible();
  await page.getByTestId("tab-map").click();
  await expect(page.getByTestId("evidence-map")).toBeVisible();

  // 22. My 60-Second Health Story
  await page.goto(`/story/${storyId}/summary`);
  const story = page.getByTestId("health-story");
  await expect(story).toContainText("What I originally noticed");
  await expect(story).toContainText("Not available");
  await expect(story).toContainText("Patient recollection");

  // 23. PDF export
  const pdf = await page.evaluate(async (id) => { const r = await fetch(`/api/concerns/${id}/pdf`); return { status: r.status, type: r.headers.get("content-type"), size: (await r.arrayBuffer()).byteLength }; }, storyId);
  expect(pdf).toMatchObject({ status: 200, type: "application/pdf" });
  expect(pdf.size).toBeGreaterThan(1500);

  // 24. Physician reading mode
  await page.getByTestId("reader-link").click();
  await expect(page.getByTestId("reader-mode")).toBeVisible();
  await page.goBack();

  // 25. Expiring, revocable share link — viewed by someone with no account
  await page.getByTestId("share-consent").check();
  await page.getByTestId("share-create").click();
  const url = await page.getByTestId("share-url").inputValue();
  expect(url).toMatch(/\/s\/[A-Za-z0-9_-]{20,}$/);
  const outsider = await browser.newContext();
  const op = await outsider.newPage();
  await op.goto(url);
  await expect(op.getByTestId("shared-view")).toContainText("What I originally noticed");
  await page.reload();
  await page.getByTestId("share-revoke").first().click();
  await expect(page.getByTestId("share-list")).toContainText("Turned off");
  await op.reload();
  await expect(op.getByTestId("share-revoked")).toBeVisible();

  // Isolation: the outsider cannot open the private story or its API.
  const res = await op.goto(`/story/${storyId}`);
  await expect(op).not.toHaveURL(new RegExp(`/story/${storyId}$`));
  expect(res?.status()).not.toBe(500);
  const api = await outsider.request.get(`/api/concerns/${storyId}`);
  expect(api.status()).toBe(401);
  await outsider.close();
  void request;
});

test("ordinary recovery scenario: improving check-in brings no alarms", async ({ page }) => {
  await page.goto("/today");
  await page.getByTestId("seed-B").click();
  await createSpace(page, "Riley");
  await expect(page).toHaveURL(/\/story\//);
  await expect(page.getByText("Synthetic demo data").first()).toBeVisible();
  const id = new URL(page.url()).pathname.split("/")[2];
  await page.goto(`/story/${id}/checkin`);
  await page.getByTestId("status-improving").click();
  await page.getByTestId("checkin-note").fill("Walking is easier and the soreness is fading.");
  await page.getByTestId("checkin-submit").click();
  await expect(page.getByTestId("checkin-result")).toBeVisible();
  await expect(page.getByTestId("checkin-result").getByRole("alert")).toHaveCount(0);
  await expect(page.getByTestId("checkin-result")).toContainText(/improve with time/i);
});

test("scenario F: contradictory check-in is flagged, not resolved silently", async ({ page }) => {
  await page.goto("/today");
  await page.getByTestId("seed-F").click();
  await createSpace(page, "Jo");
  await expect(page).toHaveURL(/\/story\//);
  const id = new URL(page.url()).pathname.split("/")[2];
  await page.goto(`/story/${id}/checkin`);
  await page.getByTestId("status-improving").click();
  await page.getByTestId("checkin-note").fill("The pain is better but there is new swelling around the ankle.");
  await page.getByTestId("checkin-submit").click();
  await expect(page.getByTestId("checkin-result")).toContainText("Your answers point in different directions");
});
