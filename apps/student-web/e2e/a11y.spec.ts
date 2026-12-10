import AxeBuilder from "@axe-core/playwright";
import type { AxeResults } from "axe-core";
import { expect, test, type Page } from "@playwright/test";
import { seedPreview } from "./preview";

/**
 * Real-browser accessibility sweep. Every authenticated screen is exercised in
 * preview mode (localStorage `artha.preview = 1`), which is what a student without
 * an account sees — including all layout, colour and focus behaviour.
 *
 * Fails on `critical` / `serious` findings only; `moderate` issues are reported in
 * the test output so they stay visible without blocking a deploy.
 */

const ROUTES = [
  { path: "/dashboard", name: "Dashboard" },
  { path: "/learn", name: "Learn" },
  { path: "/practice", name: "Practice" },
  { path: "/tests", name: "Mock tests" },
  { path: "/planner", name: "Planner" },
  { path: "/roadmap", name: "Roadmap" },
  { path: "/analytics", name: "Analytics" },
  { path: "/resources", name: "Resources" },
  { path: "/settings", name: "Settings" },
  { path: "/diagnostic", name: "Readiness check" },
  { path: "/onboarding", name: "Set-up journey" },
  { path: "/tutor", name: "Tutor" },
  { path: "/studio", name: "Explainer studio" },
  { path: "/learn/bst/bst-financial-markets?tab=simulate", name: "Exchange simulator" },
  { path: "/learn/acc/acc-partnership-basics?tab=simulate", name: "Posting drill" },
];

/** Human-readable list of failing rule + the exact DOM nodes, so CI tells us what to fix. */
function blocking(results: AxeResults) {
  return results.violations
    .filter((v) => v.impact === "critical" || v.impact === "serious")
    .map(
      (v) =>
        `[${v.impact}] ${v.id}: ${v.help}\n    ` +
        v.nodes
          .slice(0, 6)
          .map(
            (n) =>
              `${n.target.join(" ")} — ${(n.failureSummary ?? "").replace(/\n/g, " ").slice(0, 120)}\n      html: ${(n.html ?? "").slice(0, 220)}`
          )
          .join("\n    ")
    );
}

async function settle(page: Page) {
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(400);
}

test.describe("accessibility", () => {
  test.beforeEach(async ({ page }) => {
    await seedPreview(page);
  });

  test("landing page has no critical or serious violations", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await settle(page);

    // Reveal animates opacity for at most 600 ms on entry; scanning mid-animation would
    // measure a blended colour that does not exist a moment later. Settle first — and do
    // not await animation.finished, because Aurora and Marquee loop forever.
    await page.waitForTimeout(750);

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    expect(blocking(results)).toEqual([]);
  });

  for (const route of ROUTES) {
    test(`${route.name} has no critical or serious violations`, async ({ page }) => {
      const response = await page.goto(route.path);
      expect(response?.status(), `${route.path} should render`).toBeLessThan(400);
      await settle(page);

      // Reveal animates opacity for at most 600 ms on entry; scanning mid-animation would
    // measure a blended colour that does not exist a moment later. Settle first — and do
    // not await animation.finished, because Aurora and Marquee loop forever.
    await page.waitForTimeout(750);

    const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();

      expect(blocking(results), `${route.path}\n${blocking(results).join("\n")}`).toEqual([]);

      const moderate = results.violations.filter((v) => v.impact === "moderate" || v.impact === "minor");
      if (moderate.length) {
        console.log(`${route.path}: ${moderate.map((v) => v.id).join(", ")}`);
      }
    });
  }
});
