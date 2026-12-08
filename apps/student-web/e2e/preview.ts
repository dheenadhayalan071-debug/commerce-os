import type { Page } from "@playwright/test";

/**
 * A preview workspace, seeded the way a returning student's browser would look.
 *
 * Two things matter: the preview cookie (so the client gate lets the shell render) and a
 * profile in localStorage. A profile is what marks the student as already set up — without it
 * the app correctly walks them through the set-up journey first, which most specs do not want.
 */

const PREVIEW_PROFILE = {
  id: "preview",
  full_name: "Preview Student",
  ui_language: "en",
  target_score: 95,
  exam_date: "2027-02-16",
  daily_study_minutes: 180,
  selected_subject_codes: ["ACC", "BST", "ECO", "ENG", "APMAT", "PED"],
  onboarding_completed: true,
};

export async function seedPreview(page: Page, opts: { onboarded?: boolean } = {}) {
  const onboarded = opts.onboarded ?? true;
  await page.context().addCookies([{ name: "artha_preview", value: "1", url: "http://127.0.0.1:3100" }]);
  const profile = { ...PREVIEW_PROFILE, onboarding_completed: onboarded };
  await page.addInitScript((p) => {
    window.localStorage.setItem("artha.preview", "1");
    window.localStorage.setItem("artha.local.preview.profile", JSON.stringify(p));
  }, profile);
}
