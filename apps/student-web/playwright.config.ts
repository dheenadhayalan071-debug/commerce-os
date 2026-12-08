import { defineConfig, devices } from "@playwright/test";

/**
 * Browser checks run against a production build (`next build` first) on port 3100,
 * so what we assert on is the artefact we deploy, not the dev server.
 * CI installs Chromium with `npx playwright install --with-deps chromium`.
 */
const PORT = 3100;
const baseURL = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [["list"], ["github"]] : [["list"]],
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL,
    trace: process.env.CI ? "on-first-retry" : "off",
    screenshot: "only-on-failure",
    viewport: { width: 1280, height: 900 },
  },
  projects: [
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    // The mobile project owns layout, overflow and touch-target checks; full user flows
    // run once on desktop (a real device matrix is a P2 item, not a CI gate).
    { name: "mobile-chromium", testMatch: /responsive/, use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `npx next start -H 127.0.0.1 -p ${PORT}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    stdout: "pipe",
    stderr: "pipe",
  },
});
