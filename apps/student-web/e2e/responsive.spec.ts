import { expect, test } from "@playwright/test";
import { seedPreview } from "./preview";

/**
 * Mobile-first checks. Runs under the `mobile-chromium` project (Pixel 7, 412×915)
 * and the desktop project; the assertions are viewport-agnostic.
 */

const ROUTES = [
  "/",
  "/dashboard",
  "/learn",
  "/practice",
  "/tests",
  "/planner",
  "/roadmap",
  "/analytics",
  "/resources",
  "/settings",
  "/tutor",
  "/diagnostic",
  "/onboarding",
  "/studio",
  "/learn/bst/bst-financial-markets?tab=video",
  "/learn/bst/bst-financial-markets?tab=simulate",
  "/learn/acc/acc-partnership-basics?tab=simulate",
  "/learn/eco/eco-budget?tab=simulate",
];

test.describe("layout", () => {
  test.beforeEach(async ({ page }) => {
    await seedPreview(page);
  });

  /**
   * `overflow-x: clip` on html/body stops a phone panning sideways, which also hides the
   * document overflow this spec is supposed to catch. So the guard is lifted for the
   * duration of the measurement: if the page would pan without it, that is the bug.
   */
  const overflowOf = (page: import("@playwright/test").Page) =>
    page.evaluate(() => {
      const html = document.documentElement;
      const body = document.body;
      const prevHtml = html.style.overflowX;
      const prevBody = body.style.overflowX;
      html.style.overflowX = "visible";
      body.style.overflowX = "visible";

      const width = window.innerWidth;
      const describe = (el: Element) => {
        const tag = el.tagName.toLowerCase();
        const cls = String((el as HTMLElement).className || "")
          .split(" ")
          .filter(Boolean)
          .slice(0, 4)
          .join(".");
        return `${tag}${cls ? `.${cls}` : ""}`;
      };

      // Anything whose own content is wider than its box. A scroll container is
      // allowed to do this; a card is not.
      const selfWide: string[] = [];
      const pastTheEdge: string[] = [];
      document.querySelectorAll<HTMLElement>("body *").forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (!rect.width && !rect.height) return;
        const style = getComputedStyle(el);
        if (style.position === "fixed") return; // overlays do not pan a page
        if (el.scrollWidth > el.clientWidth + 2 && style.overflowX !== "auto" && style.overflowX !== "scroll") {
          selfWide.push(`${describe(el)} ${el.scrollWidth}px in ${el.clientWidth}px`);
        }
        if (rect.right > width + 1 && style.overflowX !== "auto" && style.overflowX !== "scroll") {
          pastTheEdge.push(`${describe(el)} right ${Math.round(rect.right)}`);
        }
      });

      const overflow = html.scrollWidth - html.clientWidth;
      html.style.overflowX = prevHtml;
      body.style.overflowX = prevBody;
      return {
        overflow,
        offenders: [...pastTheEdge.slice(0, 5), ...selfWide.slice(0, 5)],
      };
    });

  for (const route of ROUTES) {
    test(`${route} has no horizontal overflow`, async ({ page }) => {
      await page.goto(route);
      await page.waitForLoadState("networkidle").catch(() => {});
      const { overflow, offenders } = await overflowOf(page);
      // 1px tolerance for sub-pixel rounding on high-DPI screens.
      expect(overflow, `${route} pans horizontally by ${overflow}px · ${offenders.join(" | ")}`).toBeLessThanOrEqual(1);
    });
  }

  test("a 360 px phone still gets no sideways content", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    for (const route of [
      "/",
      "/dashboard",
      "/onboarding",
      "/roadmap",
      "/diagnostic",
      "/studio",
      "/learn/bst/bst-financial-markets?tab=video",
      "/learn/bst/bst-financial-markets?tab=simulate",
    ]) {
      await page.goto(route);
      await page.waitForLoadState("networkidle").catch(() => {});
      const { overflow, offenders } = await overflowOf(page);
      expect(overflow, `${route} at 360 px pans by ${overflow}px · ${offenders.join(" | ")}`).toBeLessThanOrEqual(1);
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
