import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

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
  { path: "/tutor", name: "Tutor" },
];

async function settle(page: Page) {
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(400);
}

test.describe("accessibility", () => {
  test.beforeEach(async ({ page }) => {
    await page.context().addCookies([{ name: "artha_preview", value: "1", url: "http://127.0.0.1:3100" }]);
    await page.addInitScript(() => window.localStorage.setItem("artha.preview", "1"));
  });

  test("landing page has no critical or serious violations", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await settle(page);

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    const blocking = results.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
    const summary = blocking.map((v) => `[${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} node(s))`);
    expect(summary, summary.join("\n")).toEqual([]);
  });

  for (const route of ROUTES) {
    test(`${route.name} has no critical or serious violations`, async ({ page }) => {
      const response = await page.goto(route.path);
      expect(response?.status(), `${route.path} should render`).toBeLessThan(400);
      await settle(page);

      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();

      const blocking = results.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
      const summary = blocking.map((v) => `[${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} node(s))`);
      expect(summary, summary.join("\n")).toEqual([]);

      const moderate = results.violations.filter((v) => v.impact === "moderate" || v.impact === "minor");
      if (moderate.length) {
        console.log(`${route.path}: ${moderate.map((v) => v.id).join(", ")}`);
      }
    });
  }
});
