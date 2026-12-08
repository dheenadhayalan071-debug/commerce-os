import { expect, test } from "@playwright/test";

/**
 * Mobile-first checks. Runs under the `mobile-chromium` project (Pixel 7, 412×915)
 * and the desktop project; the assertions are viewport-agnostic.
 */

const ROUTES = ["/dashboard", "/learn", "/practice", "/tests", "/planner", "/roadmap", "/analytics", "/resources", "/settings", "/tutor", "/diagnostic"];

test.describe("layout", () => {
  test.beforeEach(async ({ page }) => {
    await page.context().addCookies([{ name: "artha_preview", value: "1", url: "http://127.0.0.1:3100" }]);
    await page.addInitScript(() => window.localStorage.setItem("artha.preview", "1"));
  });

  for (const route of ROUTES) {
    test(`${route} has no horizontal overflow`, async ({ page }) => {
      await page.goto(route);
      await page.waitForLoadState("networkidle").catch(() => {});
      const overflow = await page.evaluate(() => {
        const doc = document.documentElement;
        // 1px tolerance for sub-pixel rounding on high-DPI screens.
        return doc.scrollWidth - doc.clientWidth;
      });
      expect(overflow, `${route} overflows horizontally by ${overflow}px`).toBeLessThanOrEqual(1);
    });
  }

  test("interactive targets meet the size floor for this viewport", async ({ page }, testInfo) => {
    // WCAG 2.5.8 (AA) requires 24×24; the primary navigation on touch gets 44×44.
    const touch = testInfo.project.name.includes("mobile");
    const floor = 24;

    await page.goto("/dashboard");
    const small = await page.evaluate((min) => {
      const offenders: string[] = [];
      document.querySelectorAll("button, a[href], [role=button], select, input").forEach((el) => {
        const r = el.getBoundingClientRect();
        const style = window.getComputedStyle(el);
        if (style.visibility === "hidden" || style.display === "none" || r.width === 0 || r.height === 0) return;
        // Visually-hidden helpers (skip link before focus) are 1×1 until focused.
        if (r.width <= 2 && r.height <= 2) return;
        // WCAG 2.5.8 exempts links that sit inline in a sentence.
        if (el.matches("a") && el.closest("p, li, span")) return;
        // Form fields are sized by their text metrics, not by a touch rule.
        if (el.matches("select, input")) return;
        if (r.height < min || (el.matches("button") && r.width < min)) {
          offenders.push(`${el.tagName.toLowerCase()}"${(el.textContent ?? "").trim().slice(0, 24)}" ${Math.round(r.width)}×${Math.round(r.height)}`);
        }
      });
      return offenders;
    }, floor);

    expect(small.slice(0, 8), `undersized targets (floor ${floor}px): ${small.join(" | ")}`).toEqual([]);

    if (touch) {
      const nav = await page.evaluate(() =>
        [...document.querySelectorAll('nav[aria-label="Primary"] a, nav[aria-label="Primary"] button')].map((el) => {
          const r = el.getBoundingClientRect();
          return { text: (el.textContent ?? "").trim(), h: Math.round(r.height), w: Math.round(r.width) };
        })
      );
      expect(nav.filter((item) => item.h < 44 || item.w < 44), `bottom nav: ${JSON.stringify(nav)}`).toEqual([]);
    }
  });
});
