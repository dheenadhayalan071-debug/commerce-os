import { expect, test } from "@playwright/test";
import { seedPreview } from "./preview";

/**
 * The explainer and the simulators are the first parts of the product that can be
 * *wrong* in a way a test can see: a fill at the wrong price, a video that never
 * advances, a tab offered on a chapter that has no simulator.
 */

test.describe("studio", () => {
  test.beforeEach(async ({ page }) => {
    await seedPreview(page);
  });

  test("lists every chapter and filters by search", async ({ page }) => {
    await page.goto("/studio");
    await expect(page.getByRole("heading", { name: /every chapter, as a film/i })).toBeVisible();
    const cards = page.getByRole("link", { name: /watch/i });
    await expect(cards.first()).toBeVisible();
    expect(await cards.count()).toBeGreaterThan(60);

    await page.getByLabel("Search chapters").fill("cash flow statement");
    await expect(page.getByText(/Cash Flow Statement/i).first()).toBeVisible();
    expect(await page.getByRole("link", { name: /watch/i }).count()).toBeLessThan(5);
  });
});

test.describe("explainer", () => {
  test.beforeEach(async ({ page }) => {
    await seedPreview(page);
  });

  test("the video tab renders a canvas, a transcript and a working clock", async ({ page }) => {
    await page.goto("/learn/bst/bst-financial-markets?tab=video");
    const canvas = page.locator("canvas[role=img]");
    await expect(canvas).toBeVisible();

    const clock = page.getByText(/\d:\d{2} \/ \d:\d{2}/).first();
    await expect(clock).toHaveText(/^0:00 \/ /);

    await page.getByRole("button", { name: /^play$/i }).click();
    await expect(clock).not.toHaveText(/^0:00 \/ /, { timeout: 10_000 });
    await page.getByRole("button", { name: /^pause$/i }).click();

    await page.getByText(/transcript/i).click();
    // Scene timestamps become seek buttons once the transcript opens.
    await expect(page.getByRole("button", { name: /^\d:\d{2}$/ }).first()).toBeVisible();
  });

  test("reduced motion still produces a video, just a still one", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/learn/bst/bst-financial-markets?tab=video");
    await expect(page.locator("canvas[role=img]")).toBeVisible();
    await expect(page.getByText(/reduced motion is on/i)).toBeVisible();
  });
});

test.describe("simulators", () => {
  test.beforeEach(async ({ page }) => {
    await seedPreview(page);
  });

  test("the exchange tab is offered where a sim exists, and not where it does not", async ({ page }) => {
    await page.goto("/learn/bst/bst-financial-markets");
    await expect(page.getByRole("button", { name: "Simulate" })).toBeVisible();

    await page.goto("/learn/pol/pol-globalisation");
    await expect(page.getByRole("button", { name: "Simulate" })).toHaveCount(0);
  });

  test("an order fills against the book and the portfolio moves", async ({ page }) => {
    await page.goto("/learn/bst/bst-financial-markets?tab=simulate");
    await expect(page.getByText(/order book/i).first()).toBeVisible();

    await page.getByRole("button", { name: /^market$/i }).click();
    await page.getByLabel("Quantity").fill("10");
    await page.getByRole("button", { name: /buy at market/i }).click();

    // A fill must report a price…
    await expect(page.getByText(/share\(s\) at an average of/i)).toBeVisible();
    // …and nothing settles until the next session. That is the whole lesson.
    await expect(page.getByText(/none yet/).first()).toBeVisible();
    await page.getByRole("button", { name: /next session/i }).click();
    await expect(page.getByText(/credited/i).first()).toBeVisible();
    await expect(page.getByText(/avg ₹/)).toBeVisible();
  });

  test("a circuit breach is refused, with the band quoted", async ({ page }) => {
    await page.goto("/learn/bst/bst-financial-markets?tab=simulate");
    await page.getByLabel("Price").fill("150");
    await page.getByLabel("Quantity").fill("10");
    await page.getByRole("button", { name: /place buy order/i }).click();
    await expect(page.getByText(/outside today's band/i)).toBeVisible();
  });

  test("the posting drill marks a wrong entry wrong", async ({ page }) => {
    await page.goto("/learn/acc/acc-partnership-basics?tab=simulate");
    await page.getByLabel("Debit").selectOption("pl-app");
    await page.getByLabel("Credit").selectOption("bank");
    await page.getByRole("button", { name: /check entry/i }).click();
    await expect(page.getByText(/not quite/i)).toBeVisible();
  });
});
