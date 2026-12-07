import { expect, test } from "@playwright/test";

test.describe("landing", () => {
  test("renders derived curriculum stats and both auth paths", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Commerce/i);
    // Counts must come from content modules, never literals.
    await expect(page.getByText("90").first()).toBeVisible();
    await expect(page.getByText("104").first()).toBeVisible();
    await expect(page.getByRole("button", { name: /create account/i })).toBeVisible();
  });

  test("unknown routes render the branded 404", async ({ page }) => {
    const response = await page.goto("/this-page-does-not-exist");
    expect(response?.status()).toBe(404);
    await expect(page.getByText("404")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/syllabus/i);
    await expect(page.getByRole("link", { name: /go to dashboard/i })).toBeVisible();
  });
});

test.describe("preview workspace", () => {
  test.beforeEach(async ({ page }) => {
    await page.context().addCookies([{ name: "artha_preview", value: "1", url: "http://127.0.0.1:3100" }]);
    await page.addInitScript(() => window.localStorage.setItem("artha.preview", "1"));
  });

  test("preview entry reaches the dashboard", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /preview the workspace/i }).click();
    await page.waitForURL("**/dashboard");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("skip link is the first tab stop and targets main", async ({ page }) => {
    await page.goto("/dashboard");
    await page.keyboard.press("Tab");
    const focused = await page.evaluate(() => ({
      text: document.activeElement?.textContent?.trim() ?? "",
      href: (document.activeElement as HTMLAnchorElement | null)?.getAttribute("href") ?? "",
    }));
    expect(focused.text.toLowerCase()).toContain("skip");
    expect(focused.href).toBe("#main");
  });

  test("every nav destination renders without an error boundary", async ({ page }) => {
    const routes = ["/learn", "/practice", "/tests", "/planner", "/roadmap", "/analytics", "/resources", "/settings", "/tutor"];
    for (const route of routes) {
      const response = await page.goto(route);
      expect(response?.status(), route).toBeLessThan(400);
      await expect(page.locator("main#main"), `${route} should render the shell`).toBeVisible();
      expect(await page.getByText(/something broke on this screen/i).count(), `${route} error boundary`).toBe(0);
    }
  });
});

test.describe("flashcards", () => {
  test("a due card can be revealed and rated", async ({ page }) => {
    await page.context().addCookies([{ name: "artha_preview", value: "1", url: "http://127.0.0.1:3100" }]);
    await page.addInitScript(() => window.localStorage.setItem("artha.preview", "1"));
    await page.goto("/practice?mode=flashcards");

    // The deck renders after the preview profile boots; the same control is labelled
    // "Tap to reveal" (front) or "Rate your recall honestly" (already flipped).
    const card = page.getByRole("button", { name: /tap to reveal|rate your recall honestly/i });
    await expect(card).toBeVisible({ timeout: 15_000 });

    if ((await page.getByText(/tap to reveal/i).count()) > 0) await card.click();
    await expect(page.getByText(/rate your recall honestly/i)).toBeVisible();

    const good = page.getByRole("button", { name: /^good$/i });
    await expect(good).toBeVisible();
    await good.click();

    // Rating advances to a fresh, unflipped card.
    await expect(page.getByText(/tap to reveal/i)).toBeVisible();
    await expect(page.getByText(/deck is empty/i)).toHaveCount(0);
  });
});
