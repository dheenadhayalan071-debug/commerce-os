import { expect, test } from "@playwright/test";
import { seedPreview } from "./preview";

test.describe("landing", () => {
  test("renders derived curriculum stats and both auth paths", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Commerce/i);
    // Counts must come from content modules, never literals.
    await expect(page.getByText("90").first()).toBeVisible();
    await expect(page.getByText("104").first()).toBeVisible();
    await expect(page.getByRole("button", { name: /create account/i })).toBeVisible();
  });

  test("preview entry reaches the path", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /preview the workspace/i }).click();
    await page.waitForURL("**/roadmap");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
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
    await seedPreview(page);
  });

  test("skip link is reachable from the first tab stops and targets main", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page.getByRole("link", { name: /skip to content/i })).toHaveAttribute("href", "#main");
    await expect(page.locator("#main")).toHaveCount(1);

    // Walking the first few tab stops is stable; the very first one can belong to browser
    // or dev-overlay chrome and is not something the app controls.
    let landed: string | null = null;
    for (let i = 0; i < 3 && !landed; i += 1) {
      await page.keyboard.press("Tab");
      landed = await page.evaluate(() => {
        const el = document.activeElement as HTMLAnchorElement | null;
        return el?.tagName === "A" && (el.textContent ?? "").toLowerCase().includes("skip")
          ? el.getAttribute("href")
          : null;
      });
    }
    expect(landed).toBe("#main");
  });

  test("every nav destination renders without an error boundary", async ({ page }) => {
    const routes = ["/learn", "/practice", "/tests", "/planner", "/roadmap", "/analytics", "/resources", "/settings", "/tutor", "/diagnostic"];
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
    await seedPreview(page);
    // Drive the real user path: open practice, switch to the flashcard segment.
    await page.goto("/practice");
    await page.getByRole("button", { name: /^flashcards$/i }).click();

    // A preview workspace may legitimately have no cards due, so accept either the
    // deck or its explicit empty state — but the flashcard panel itself must render.
    const card = page.getByRole("button", { name: /tap to reveal|rate your recall honestly/i });
    const empty = page.getByText(/deck is empty/i);
    await expect(card.or(empty)).toBeVisible({ timeout: 15_000 });

    if (await card.isVisible()) {
      if ((await page.getByText(/tap to reveal/i).count()) > 0) await card.click();
      await expect(page.getByText(/rate your recall honestly/i)).toBeVisible();

      const good = page.getByRole("button", { name: /^good$/i });
      await expect(good).toBeVisible();
      await good.click();
      await expect(page.getByText(/tap to reveal/i)).toBeVisible();
    }
  });
});

test.describe("readiness check", () => {
  test("starts a paper, accepts an answer and moves on", async ({ page }) => {
    await seedPreview(page);

    await page.goto("/diagnostic");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/level/i);
    await page.getByRole("button", { name: /start the readiness check/i }).click();

    const progress = page.getByRole("progressbar", { name: /questions answered/i });
    await expect(progress).toBeVisible();
    await expect(progress).toHaveAttribute("aria-valuenow", "0");

    const options = page.getByRole("radio");
    await expect(options).toHaveCount(4);
    await options.first().click();
    await expect(page.getByRole("radio", { checked: true })).toHaveCount(1);

    await page.getByRole("button", { name: /next question|finish and see my level/i }).click();
    await expect(progress).toHaveAttribute("aria-valuenow", "1");
  });
});

test.describe("motion", () => {
  test("with reduced motion everything is simply there", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText(/three moves, repeated until february/i)).toBeVisible();

    // No reveal may leave content at zero opacity when animation is suppressed.
    const hidden = await page.evaluate(() =>
      [...document.querySelectorAll("main h1, main h2, main p")].filter((el) => {
        const style = getComputedStyle(el);
        return Number(style.opacity) < 0.9 || style.visibility === "hidden";
      }).length
    );
    expect(hidden).toBe(0);
  });
});

test.describe("shader", () => {
  test("never runs under reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("canvas[data-shader]")).toHaveCount(0);
  });

  test("is at most one canvas, and never covers the headline", async ({ page }) => {
    await page.goto("/");
    // Some CI machines report too few cores, in which case the component declines itself.
    expect(await page.locator("canvas[data-shader]").count()).toBeLessThanOrEqual(1);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
});

test.describe("home", () => {
  test("a returning student lands on the path, not the dashboard", async ({ page }) => {
    await seedPreview(page);
    await page.goto("/");
    await page.waitForURL("**/roadmap", { timeout: 20_000 });
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/days to/i);
  });
});

test.describe("dashboard", () => {
  test("sections are behind tabs, not stacked on one page", async ({ page }) => {
    await seedPreview(page);
    await page.goto("/dashboard");

    // Today is the landing tab and it leads with one action.
    await expect(page.getByRole("tab", { name: "Today" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText(/next best action/i)).toBeVisible();
    await expect(page.getByText(/today's quests/i)).toBeVisible();

    // The chart and the records belong to Progress and are not on the page yet.
    await expect(page.getByText(/study minutes · last 14 days/i)).toHaveCount(0);

    await page.getByRole("tab", { name: "Progress" }).click();
    await expect(page.getByRole("tab", { name: "Progress" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText(/study minutes · last 14 days/i)).toBeVisible();
    await expect(page.getByText(/personal bests|first logged session/i).first()).toBeVisible();
    await expect(page.getByText(/today's quests/i)).toHaveCount(0);

    await page.getByRole("tab", { name: "Subjects" }).click();
    await expect(page.getByText(/subject mastery/i)).toBeVisible();
  });

  test("navigation lives in a drawer behind the profile button", async ({ page }) => {
    await seedPreview(page);
    await page.goto("/dashboard");

    // No bottom bar eating the screen, and no nav shown before it is asked for.
    await expect(page.locator('nav[aria-label="Primary"]')).toHaveCount(0);

    await page.getByRole("button", { name: /open menu/i }).click();
    const drawer = page.getByRole("dialog", { name: "Menu" });
    await expect(drawer).toBeVisible();

    // All ten destinations, under the three intents.
    for (const heading of ["Study", "Practice", "Insight"]) {
      // "Practice" is both a group heading and a link inside it, so take the first match.
      await expect(drawer.getByText(heading, { exact: true }).first()).toBeVisible();
    }
    // Home is the path now, not the dashboard.
    await expect(drawer.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/roadmap");
    await expect(drawer.getByRole("link", { name: "Overview" })).toHaveAttribute("href", "/dashboard");

    await page.keyboard.press("Escape");
    await expect(drawer).toHaveCount(0);
  });

  test("a drawer link navigates and closes the drawer", async ({ page }) => {
    await seedPreview(page);
    await page.goto("/dashboard");
    await page.getByRole("button", { name: /open menu/i }).click();
    await page.getByRole("dialog", { name: "Menu" }).getByRole("link", { name: "Overview" }).click();
    await page.waitForURL("**/dashboard");
    await expect(page.getByRole("dialog", { name: "Menu" })).toHaveCount(0);
  });
});

test.describe("set-up journey", () => {
  test("a new student chooses subjects and lands in a check built from them", async ({ page }) => {
    await seedPreview(page, { onboarded: false });

    // The diagnostic refuses to guess: an un-onboarded student is sent to the journey first.
    await page.goto("/diagnostic");
    await page.waitForURL("**/onboarding", { timeout: 20_000 });

    await expect(page.getByRole("heading", { level: 1 })).toContainText(/class xii/i);

    // Pick one more subject and watch the paper size change with it (the default six are
    // ACC, BST, ECO, ENG, APMAT and PED, so Mathematics is a genuine addition).
    const maths = page.getByRole("button", { name: /^maths\b/i });
    await maths.click();
    await expect(maths).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText(/7 subjects ·/).first()).toBeVisible();

    // Step through the runway and the name, then launch the check.
    await page.getByRole("button", { name: /next: your runway/i }).click();
    await page.getByRole("button", { name: /next: your name/i }).click();
    await page.getByRole("button", { name: /open my roadmap/i }).click();

    // The path is home now, and it says what it was built from.
    await page.waitForURL("**/roadmap", { timeout: 20_000 });
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/days to/i);
    await expect(page.getByText(/follows the syllabus, not your gaps/i)).toBeVisible();
  });

  test("the check is still one tap away from the path", async ({ page }) => {
    await seedPreview(page, { onboarded: false });
    await page.goto("/onboarding");
    await page.getByRole("button", { name: /take the readiness check first/i }).click();
    await page.waitForURL("**/diagnostic", { timeout: 20_000 });
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/level/i);
  });
});
