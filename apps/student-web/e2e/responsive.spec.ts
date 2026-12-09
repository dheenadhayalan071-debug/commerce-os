import { expect, test } from "@playwright/test";
import { seedPreview } from "./preview";

/**
 * Mobile-first checks. Runs under the `mobile-chromium` project (Pixel 7, 412×915)
 * and the desktop project; the assertions are viewport-agnostic.
 */

const ROUTES = ["/", "/dashboard", "/learn", "/practice", "/tests", "/planner", "/roadmap", "/analytics", "/resources", "/settings", "/tutor", "/diagnostic", "/onboarding"];

test.describe("layout", () => {
  test.beforeEach(async ({ page }) => {
    await seedPreview(page);
  });

  /**
   * `overflow-x: clip` on html/body keeps the page from panning, which also hides the
   * document-level overflow this spec used to catch. So measure the elements themselves:
   * anything whose right edge sits past the viewport (and is not inside a deliberate
   * horizontal scroller) is a real overflow, clipped or not.
   */
  const overflowing = (page: import("@playwright/test").Page) =>
    page.evaluate(() => {
      const width = window.innerWidth;
      const offenders: string[] = [];
      document.querySelectorAll<HTMLElement>("main *").forEach((el) => {
        const style = getComputedStyle(el);
        if (style.display === "none" || style.visibility === "hidden") return;
        if (el.closest("[aria-hidden=true]")) return;
        let parent: HTMLElement | null = el.parentElement;
        while (parent) {
          const ps = getComputedStyle(parent);
          if (ps.overflowX === "auto" || ps.overflowX === "scroll") return;
          parent = parent.parentElement;
        }
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) return;
        if (rect.right > width + 1) {
          offenders.push(`${el.tagName.toLowerCase()}.${(el.className || "").toString().split(" ").slice(0, 3).join(".")} → ${Math.round(rect.right)}px`);
        }
      });
      return offenders.slice(0, 5);
    });

  for (const route of ROUTES) {
    test(`${route} has no horizontal overflow`, async ({ page }) => {
      await page.goto(route);
      await page.waitForLoadState("networkidle").catch(() => {});
      const doc = await page.evaluate(() => {
        const root = document.documentElement;
        // 1px tolerance for sub-pixel rounding on high-DPI screens.
        return root.scrollWidth - root.clientWidth;
      });
      expect(doc, `${route} pans horizontally by ${doc}px`).toBeLessThanOrEqual(1);
      expect(await overflowing(page), `${route} content past the right edge`).toEqual([]);
    });
  }

  test("a 360 px phone still gets no sideways content", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    for (const route of ["/", "/dashboard", "/onboarding", "/roadmap", "/diagnostic"]) {
      await page.goto(route);
      await page.waitForLoadState("networkidle").catch(() => {});
      expect(await overflowing(page), `${route} at 360 px`).toEqual([]);
    }
  });

  test("interactive targets meet the size floor for this viewport", async ({ page }, testInfo) => {
    // WCAG 2.5.8 (AA) requires 24×24; the primary navigation on touch gets 44×44.
    const touch = testInfo.project.name.includes("mobile");
    const floor = 24;

    await page.goto("/dashboard");
    if (touch) {
      await page.getByRole("button", { name: /open menu/i }).click();
      await expect(page.getByRole("dialog", { name: "Menu" })).toBeVisible();
    }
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
      expect(nav.length, "the drawer should expose the primary navigation").toBeGreaterThan(5);
      expect(nav.filter((item) => item.h < 44 || item.w < 44), `drawer nav: ${JSON.stringify(nav)}`).toEqual([]);
    }
  });
});
