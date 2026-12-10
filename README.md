# ArthaClass — CBSE Class XII Commerce OS (2026–27)

A production-grade exam-preparation workspace for **CBSE Class XII Commerce** students.
Nine subjects, 90 mapped chapters, AI examiner, mock papers with real timers, spaced-repetition
flashcards, a planner that adapts to your day, and analytics that answer one question:
*what should I do next to raise my board score?*

- **Live app:** https://commerce-os-2027.vercel.app
- **Content library (Google Drive):** https://drive.google.com/drive/folders/1q55RGuou4DdEDBJh6ZE4yyYTdL_DN3nA
- **Design language:** Ivory + Emerald "academic luxury" — warm paper, serif display type, emerald accents.

---

## 1. Product surface

| Route | What it does |
| --- | --- |
| `/` | Landing: email/password, Google OAuth, and a full preview mode with no signup |
| `/dashboard` | Next-best-action hero, readiness ring, today's plan, AI daily briefing, revision queue, mastery grid, 14-day trend, weak chapters |
| `/roadmap` | Duolingo-style path to the board exam: one checkpoint per day, day checklists, streaks/XP, and a plan that repairs itself when days are missed |
| `/learn` | Subject grid with coverage rings, search across 90 chapters |
| `/learn/[subject]` | Official syllabus/NCERT/SQP links, chapter list with mastery + marks |
| `/learn/[subject]/[chapter]` | Five-tab reader (Lesson · Key points · Formulas · Questions · Notes), autosaving notes, one-click tutor hand-off |
| `/practice` | Smart queue builder, instant MCQ marking, AI examiner for written answers, SM-2 flashcards (Again/Hard/Good/Easy) |
| `/tests` | Four paper templates incl. a 45-minute board paper; timer, question palette, flag-for-review, auto-submit, result + review |
| `/planner` | 7-day strip, task board, add-task modal, 6-week heatmap, time-by-subject donut |
| `/tutor` | Streaming AI tutor, five modes, subject/chapter grounding, save answer to notes |
| `/analytics` | Readiness, projected board bands, accuracy trend, strengths/leaks, chapter map, mock history |
| `/resources` | Official CBSE/NCERT/DIKSHA/SWAYAM sources + the generated Drive library |
| `/settings` | Profile, exam date, target score, daily minutes, subject selection, export, sign out |
| `/auth/callback` | OAuth landing → session polling → dashboard |

Every route is a client component backed by one store (`src/lib/store.tsx`) that transparently
switches between **Supabase** (signed in) and **localStorage** (preview mode).

## 2. Architecture

```
apps/student-web/          Next.js 15 · React 19 · TypeScript · Tailwind v4
  src/app/(app)/           authenticated shell + 10 product routes
  src/app/api/             tutor (SSE streaming) · evaluate · briefing · health
  src/content/             9 subjects · 90 chapters · 23 deep lessons · 104 questions · 26 card sets · 40 resources
  src/middleware.ts        session refresh + server-side gate on the authenticated shell
  src/lib/                 store · analytics · srs · plan · llm · http · supabase · utils
  src/components/          ui primitives · charts · markdown · AppShell
  scripts/export-library.mjs  generates the Drive artefacts from curriculum source
backend/                   FastAPI modular monolith (legacy scoring service, kept for the mastery engine + tests)
library/                   generated: syllabus map, formula sheets, revision pack, trackers
```

### AI layer — `src/lib/llm.ts`

Provider-agnostic gateway with ordered fallbacks:

1. **Groq** — Llama 3.3 70B (`GROQ_API_KEY`, optional `GROQ_MODEL`)
2. **Google Gemini 2.5 Flash** (`GEMINI_API_KEY`, optional `GEMINI_MODEL`)
3. **OpenRouter free tier** (`OPENROUTER_API_KEY`, optional `OPENROUTER_MODEL`)
4. **Deterministic scaffold** — the app never shows an error; it returns an exam-structured answer and tells you which key to add.

`/api/tutor` streams tokens over SSE; `/api/evaluate` returns JSON marks, band and missing value points;
`/api/briefing` returns three bullets for the day, cached per readiness state in `sessionStorage`.

Every AI route shares the guards in `src/lib/http.ts`: per-client rate limiting (429 + `Retry-After`),
a body-byte ceiling enforced against both `content-length` and the actual payload, string/array
truncation, chat history restricted to real user/assistant turns, and 405/400 responses for the
wrong verb or shape. Provider calls are time-boxed (`LLM_TIMEOUT_MS`, default 20 s) so a hung
upstream can never pin a serverless invocation. `/api/health` reports booleans only — never keys.

### Auth — cookies, not localStorage

The browser client is `createBrowserClient` from `@supabase/ssr`, so the session lives in cookies.
`src/middleware.ts` refreshes it on every request and redirects unauthenticated visitors away from the
10 authenticated routes **before** React renders — no flash of an empty shell, and one less client-side
effect. Preview mode passes the gate through an explicit `artha_preview` cookie that grants the shell
only; all rows still come from Supabase under RLS, so a forged cookie exposes nothing.

### Data — Supabase (`hzyotjmjgnwvtkkzhycq`, `ap-south-1`)

16 tables, row-level security on every student table (`auth.uid() = user_id`), public read on
curriculum content. Policies are scoped to the `authenticated` role and the curriculum tables are
read-only for browsers — the service role is the only writer. Schema changes live in
`supabase/migrations/*.sql`; each file ends with a ROLLBACK block. Student tables: `student_profiles`, `lesson_state`, `notes`, `flashcards`,
`question_attempts`, `study_sessions`, `study_tasks`, `exam_attempts`. Content tables:
`subjects`, `chapters`, `lessons`, `questions`, `official_resources`, `academic_sessions`,
`lesson_progress`, `topic_mastery`.

## 3. Adaptive roadmap (`/roadmap`)

`src/lib/roadmap.ts` turns "days left" into a deterministic day-by-day checklist, then keeps repairing it.

- **Scheduling** — chapters are ranked by `marks × (1 − mastery)`; every learn block is followed by practice and a recall pass; subjects never repeat back to back in one day. Learn blocks are capped at 75 minutes so a day has variety.
- **Phases** — Foundation (learn high-weightage chapters) → Consolidation (convert to marks) → Peak (last 21 days: no new chapters, papers and revision) → Final week (last 7: PYQ, formula sheets, sleep). The last two days are deliberately light.
- **Checkpoints** — every seventh day ends with a 45-minute mixed paper; peak phase sits a sectional mock every third day.
- **Missed-day repair** — unfinished minutes from past days become `debt`, redistributed across the next three days at up to +35% of the daily budget. If the backlog still exceeds capacity, the plan drops practice before it drops learning. Nothing carries indefinitely.
- **Auto-run** — the page rebuilds when fewer than 8 days are planned, and rebalances once per day when it detects missed work (`artha.roadmap.built.<date>` / `.adapted.<date>` guards). Manual "Rebalance" and "Rebuild" live at the bottom.
- **Duolingo grammar** — zig-zag path with done/today/missed/upcoming nodes, weekly quests, streak and XP (XP = planned minutes ÷ 2), day checklists with one-tap completion that logs a study session and feeds mastery.
- **Depth per task** — learn tasks expose the chapter lesson plus a "Teach me this chapter" action that seeds the AI tutor with a Byju's-style structure: real-life example → board definition → three value points → solved example → two common mistakes → self-check.

## 3a. Set-up journey (`/onboarding`) — before the check

A new account does not land on a dashboard; it lands on a scroll.

- **Five scenes, one idea each** — the promise, subjects, the runway (date + daily minutes), the
  name, the launch. Each scene is a card in perspective that swings flat as it reaches the middle
  of the viewport (`rotateX/rotateY/translateZ` driven by a rAF loop over scroll position).
- **No 3D library** — CSS transforms and opacity only, so it costs nothing on a mid-range Android.
  `prefers-reduced-motion` disables the whole effect and leaves a normal, readable page.
- **Three real inputs** — subjects (core pre-selected, five optional), exam date, daily minutes,
  target score. Everything else on screen is a consequence: `src/lib/onboarding.ts` computes the
  question count, the chapter count for the selection, hours left and how many honest passes over
  the syllabus those hours buy. It will tell a student their plan cannot fit rather than pretend.
- **Then the check** — saving marks the profile `onboarding_completed` and pushes to `/diagnostic`,
  which builds its paper from exactly those subjects. Until it is done, `/diagnostic` redirects here
  instead of guessing.
- **Reachable later** — Settings → "Set-up journey", or "Change subjects" on the check's intro.

## 3b. Motivation (`/dashboard`, Today tab)

Everything is derived from work actually done — no timers, no rewards for opening the app.

- **Three daily quests** — one about time, one about volume, one about quality (accuracy or a
  timed paper). They are seeded from the date, so they are stable all day and change tomorrow,
  and the mix rotates so a student cannot farm the same easy quest for a week. Clearing all
  three opens a chest worth 50 XP.
- **Streak strip** — the last seven days as real active days, plus the distance to the next
  milestone (3, 7, 14, 30, 60, 100).
- **Level ladder** — all six rungs with the XP floor of each, so the next step is visible rather
  than implied. Crossing a level raises one toast, once.
- **Personal bests** — best day, longest correct run, best paper, questions answered.
- **This week vs last week** — minutes against your own previous week, with a verdict that
  refuses to flatter a flat week.

`src/lib/progress.ts` holds all of it and is unit-tested (14 tests) without a browser.

## 3c. Home is the path (`/roadmap`)

A student who has finished set-up lands on the day-by-day path, not a dashboard. It opens with
how many days are left, today's checkpoint and the streak; every later day is a stop on one
vertical line. If the readiness check has not been taken, a single banner says what the plan is
built from — the syllabus, not the student's gaps — with one tap to fix that.

`/dashboard` still exists as **Overview** (Today / Path / Progress / Subjects) and is reachable
from the drawer, the path's links and the brand menu. The rule is simple: the app opens on the
next thing to do, and everything that is merely informative sits one tap deeper.

## 3d. Motion (`src/components/motion`)

Our own primitives on top of **Motion** (`motion/react`) — no code copied from Aceternity, Magic
UI, 21st or Scrolltide; the effects they popularised are gradients, transforms and opacity, and
those are ours to write.

| Component | Effect | Where |
|---|---|---|
| `Aurora` | three drifting gradient fields | `/` hero, onboarding scene 1 |
| `Reveal` | fade + rise + blur, once, on entry | landing, roadmap, dashboard |
| `CountUp` | numbers count once when they enter view | headline, stat strip, readiness |
| `ScrollProgress` | 2.5 px spring-driven hairline | `/roadmap`, `/diagnostic` |
| `PinnedSteps` | sticky panel, three frames, page-driven | `/` how-it-works |
| `Marquee` | pausable strand strip | `/` syllabus |
| `TextRotate` | one word swaps at a time | `/` hero sub-line |
| `Shine` | single gradient sweep on the primary CTA | sign-up button |
| `SpotlightCard` | pointer-tracked radial glow | feature cards |
| `DrawRing` | self-drawing progress ring | available |
| `Tilt` | pointer tilt, mouse only | available |
| `Confetti` | 26 particles, once per token | chest opened |
| `ShaderBackdrop` | real WebGL fragment shader, 2 kB, raw | `/` hero |

Rules enforced in code, not by convention: `prefers-reduced-motion` removes the animation entirely
(and a Playwright test asserts nothing is left at zero opacity); only `transform`, `opacity` and
`filter` animate; loops stop off-screen; nothing delays first paint.

`ShaderBackdrop` is the one genuinely expensive effect, so it is fenced: it declines itself under
`prefers-reduced-motion`, `prefers-reduced-data`, or fewer than four cores; draws at 0.65×
resolution capped at 1.5 DPR; stops while off-screen or when the tab is hidden; and releases its
context on unmount. If WebGL is missing it renders nothing and the CSS aurora behind it is the
background.

### 3e. Explainer studio and simulators

**The explainer is a compiler, not a model.** `src/lib/video/scenes.ts` turns a chapter's own
`summary`, `keyPoints`, `formulas`, `traps` and one worked question into 6–9 timed scenes. A
renderer paints them to a canvas; `speechSynthesis` narrates; `MediaRecorder` records the canvas to
a downloadable `.webm`. Nothing leaves the browser, nothing costs money per video, and every
sentence on screen is a sentence the chapter already contains — which is why a wrong fact is fixed
by editing the chapter, not by regenerating a clip.

Limits, stated plainly: there is no text-to-video model connected, so this is motion graphics
rather than generated footage; device voices vary (some iPhones lack an English-India voice, and
the player falls back to captions); iOS Safari records WebM only partially, so the download button
disables itself rather than failing silently.

**The simulators are engines, not animations of engines.** Each lives in `src/lib/sim/` as pure,
deterministic, unit-tested TypeScript, and is dynamically imported so no other route pays for it:

| Engine | Chapter | What it actually computes |
| --- | --- | --- |
| `exchange.ts` | BST · Financial Markets | limit order book, price-time priority, partial fills, price improvement, ±10% circuits, T+1 settlement, avg cost and realised P&L |
| `market.ts` | ECO · Rural Development | Qd/Qs, equilibrium, surplus vs shortage, tax incidence (the price-floor case behind MSP) |
| `loan.ts` | BST · Financial Management | EMI, full amortisation schedule, cumulative crossover |
| `budget.ts` | ECO · Government Budget | head-wise multipliers, deficit, crowding out |
| ledger drill | ACC · Partnership | debit/credit posting against the P&L Appropriation Account |

They appear as a `Simulate` tab **only** on the five chapters that have one, and every engine is
covered by tests to the paisa (`src/lib/sim/*.test.ts`).

**Cost, measured:** +45–55 kB gzipped on each route that imports the module. The budget gate was
raised deliberately to match (`scripts/check-bundle-budget.mjs`), route by route, and routes that
do not import motion keep the old ceiling.

## 4. Readiness diagnostic (`/diagnostic`) — the entry point

Everything else in the app is only as good as the student's answer to "where am I right now?".
The diagnostic is that answer, and it is the first thing a new student is pointed at.

- **Bank** — `src/content/diagnostic.ts`: 54 items, six per subject across all nine subjects. Every
  subject contributes recall, understanding, two application and two analysis items, so a high score
  cannot come from definitions alone. Each item is a single-answer MCQ with a written explanation.
- **Blueprint** — `src/lib/diagnostic-bank.ts` takes one item of each skill per selected subject:
  30 questions for the default six subjects, 36 if all nine are selected, 18 in Quick mode. Selection
  is seeded, so the same seed rebuilds the same paper and a retake varies.
- **Scoring** — `src/lib/diagnostic.ts` weights by difficulty and counts blank answers as wrong, exactly
  as the board does. It returns a 0–100 readiness score, a five-band level, per-subject projections
  (theory marks, deliberately conservative because MCQ accuracy overstates long answers), per-skill
  accuracy, pace against an expected seconds-per-item, a confidence flag and the specific chapters
  that cost marks.
- **The plan** — `buildDiagnosticPlan()` writes 14 days: the missed chapters are repaired first,
  the strongest subject is kept warm, a timed section lands on day 7 and day 14, flashcards close
  every day, all inside the student's daily minute budget. One tap writes it to `study_tasks`.
- **Persistence** — the result is saved as a submitted `exam_attempts` row with a `kind: "diagnostic"`
  payload, so there is no schema change and no migration. `mocksOnly()` keeps diagnostics out of
  mock statistics.

## 4a. The home screen is a path

`/dashboard` is built for a 390 px phone first:

- **Journey rail** (`src/lib/journey.ts`, `src/components/journey.tsx`) — one unit per subject, weakest
  subject first, highest-mark chapters first, three states: done, current (pulsing, 56 px) and next.
  Nothing is hidden behind a lock; "next" is muted, not forbidden.
- **Gamification** (`src/lib/gamification.ts`) — XP for answers, minutes, lessons, cards and mocks;
  six levels; twelve badges, each locked badge showing the distance left; daily goal; streak; an
  hour-aware coaching line. All of it is derived from real work, never from time in the app.
- **Diagnostic hook** — with no diagnostic on file, the hero leads with "First move: find your level".

## 4b. Learning model

- **Mastery** per chapter = `0.5 × accuracy + 0.3 × completion + 0.2 × card retention`
- **Readiness** = weighted mastery across the selected subjects, scaled to a board band
- **Projected band** maps readiness to a realistic score range per subject (not marketing optimism)
- **Next best chapter** = highest `marks × (1 − mastery)` among chapters with prerequisite completion
- **Planner** distributes the daily minute budget across weak chapters, revision and flashcards
- **Flashcards** use SM-2 (`Rating 0–3`) with ease, interval and lapse tracking in `localStorage` or Supabase
- **Diagnostic readiness** is a separate, exam-like measure (weighted MCQ accuracy) and never silently
  overwrites the mastery-based readiness; the dashboard shows both

## 5. Running locally

```bash
# web app
cd apps/student-web
npm install
cp .env.example .env.local        # if present, otherwise create it (see §5)
npm run dev                       # http://localhost:3000

# backend (optional, for the module test suite / mastery API)
python3 -m venv .venv
.venv/bin/pip install -r backend/requirements.txt
PYTHONPATH=. .venv/bin/uvicorn backend.main:app --host 0.0.0.0 --port 8000
PYTHONPATH=. .venv/bin/pytest -q backend/tests     # run from the repo root
```

Browser suite (real Chromium, production build): `npm run e2e` — starts `next start` on :3100, runs
axe-core over all 10 authenticated screens plus the landing page, checks horizontal overflow at
412×915, touch-target sizes, the skip link, the 404 page and the flashcard reveal → rate loop.

Tests: `npm test` (Vitest — roadmap engine, SM-2 scheduler, analytics, request guards) and
`pytest backend/tests` (mastery formula, numerical evaluator, API flow, CORS allow-list,
password policy, login rate limit). Both suites must be green before a deploy.

Production build: `npm run build` (all routes must prerender or stay dynamic — do not add
server-only secrets to client components).

## 6. Environment variables

| Key | Where | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Vercel + `.env.local` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Vercel + `.env.local` | Public anon key (RLS protects data) |
| `GROQ_API_KEY` | Vercel (server) | Primary tutor model |
| `GEMINI_API_KEY` | Vercel (optional) | First fallback |
| `OPENROUTER_API_KEY` | Vercel (optional) | Second fallback |
| `BACKEND_URL` | Vercel (optional) | FastAPI service proxy for the legacy endpoints |
| `NEXT_PUBLIC_SITE_URL` | Vercel (optional) | Canonical origin for metadata, robots and sitemap |
| `CORS_ORIGINS` | backend (optional) | Comma-separated browser origins allowed by FastAPI |
| `SECRET_KEY` | backend (required in prod) | JWT signing key — startup warns while the default is in use |
| `LLM_TIMEOUT_MS` | Vercel (optional) | Per-provider timeout, default `20000` |
| `UPSTASH_REDIS_REST_URL` | Vercel (optional) | Shared rate-limit store; falls back to per-instance memory |
| `UPSTASH_REDIS_REST_TOKEN` | Vercel (optional) | Token for the same Upstash database |


## 7. Google sign-in setup (one-time, ~10 minutes)

The database and app are already configured for Google — only the OAuth client is missing.
Steps 1–4 create the credentials, steps 5–6 wire them in, step 7 verifies.

1. **Google Cloud Console** → create (or pick) a project → **APIs & Services → OAuth consent screen**.
   Choose *External*, fill app name `ArthaClass`, support email, developer email. Add scopes
   `userinfo.email`, `userinfo.profile`, `openid`. While the app is in *Testing*, add your own
   Google account under **Test users** (otherwise you get `access_denied`).
2. **APIs & Services → Credentials → Create credentials → OAuth client ID → Web application**.
3. **Authorised JavaScript origins:** `https://commerce-os-2027.vercel.app` and `http://localhost:3000`.
4. **Authorised redirect URIs:** exactly
   `https://hzyotjmjgnwvtkkzhycq.supabase.co/auth/v1/callback`
   (this is Supabase's callback, **not** the app's `/auth/callback` — Supabase relays to the app).
5. Copy the **Client ID** and **Client secret**.
6. **Supabase Dashboard → Authentication → Providers → Google** → enable, paste both values, **Save**.
   The URL configuration is already correct (`Site URL` = production domain, redirect allow-list
   includes `/auth/callback` for prod and localhost).
7. **Verify:** open `https://commerce-os-2027.vercel.app` → *Continue with Google* → you should land on
   `/dashboard`. If you see `redirect_uri_mismatch`, step 4 is wrong. If you see `access_denied`,
   your account is not in Test users (step 1) or the consent screen is unpublished.

Nothing needs to change in code or in Vercel env vars. Google sign-in fails today because Supabase has
no client ID/secret for that provider — the app already surfaces that as a toast instead of a crash.

### Still open (needs credentials, not code)

- **Signup CAPTCHA** — hCaptcha/Turnstile needs a site key; the form does not render the widget yet.
- **Email confirmation** — keep `mailer_autoconfirm` off in production only after SMTP is configured,
  otherwise students cannot complete signup.

## 8. Google Drive content library

`apps/student-web/scripts/export-library.mjs` reads the curriculum and writes `library/`:

```
ArthaClass-Master-Index.md
01-syllabi/cbse-2026-27-syllabus-map.csv         (90 chapters · marks · minutes · part)
03-formula-sheets/ALL-subjects-formula-sheet.md  (+ per-subject sheets)
04-revision-notes/all-subjects-revision-pack.md  (value points + examiner traps)
05-mock-tests/mock-test-tracker.csv
06-study-logs/{daily-study-log,weekly-review-template}.csv
```

Regenerate with `node scripts/export-library.mjs`, then upload to the Drive folder linked at the top.
The uploaded copies are linked from `/resources` → *ArthaClass Drive workspace*.
Official CBSE/NCERT PDFs live in `01 · Official Syllabi` and `02 · Sample Papers & Marking Schemes`
(both linked to cbseacademic.nic.in and ncert.nic.in, which is the authoritative source).

## 9. Deployment

`vercel.json` defines two services (`student-web`, `backend`) plus rewrites. The web app is built
from `apps/student-web`; env vars live in Vercel → Project → Settings → Environment Variables.
Push to `main` → Vercel production build → verify `https://commerce-os-2027.vercel.app` and
`/api/tutor` (a streaming response means Groq is wired).

## 10. Notes for contributors

- Never add a student-facing feature that requires reading another student's row — RLS will block it.
- All AI calls go through `src/lib/llm.ts`; add providers there, not inside routes.
- Content lives in `src/content/*`; keep `chapter.id` slugs stable once referenced by a student row.
- Preview mode must always work with zero configuration — it is the product demo.
- A change is not done until `npm test` + `pytest backend/tests` + `npm run build` are all green.
- Supabase auth `Site URL` must stay on the production domain; `localhost` there breaks every
  confirmation and recovery email. Allowed redirects: `<site>/auth/callback`.
- Authenticated routes are gated in `src/middleware.ts`. A new route under `(app)/` must be added to
  its `PROTECTED` list, or it ships without a server-side gate.
- Bundle budget is enforced in CI (`scripts/check-bundle-budget.mjs`). If a route grows past its
  budget, split the code — do not raise the number without a measured reason.
- CI (`.github/workflows/ci.yml`) runs lint, unit tests, build, bundle budget, pytest and the
  Playwright + axe suite. A red run is a blocked deploy.
