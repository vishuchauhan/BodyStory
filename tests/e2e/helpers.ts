import { expect, type Page } from "@playwright/test";

export async function createSpace(page: Page, name = "Sam") {
  await expect(page.getByTestId("consent-panel")).toBeVisible();
  await page.getByTestId("space-name").fill(name);
  await page.getByTestId("consent-store").check();
  await page.getByTestId("consent-understand").check();
  await page.getByTestId("space-create").click();
}

/** Calls the dev-only API from inside the page so the session cookie and Origin header are sent. */
export async function dev(page: Page, json: unknown) {
  const r = await page.evaluate(async (body) => {
    const res = await fetch("/api/dev", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    return { status: res.status, json: await res.json() };
  }, json);
  expect(r.status).toBe(200);
  return r.json;
}
