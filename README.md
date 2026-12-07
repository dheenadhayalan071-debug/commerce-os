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
  src/lib/                 store · analytics · srs · plan · llm · utils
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

## 4. Learning model

- **Mastery** per chapter = `0.5 × accuracy + 0.3 × completion + 0.2 × card retention`
- **Readiness** = weighted mastery across the selected subjects, scaled to a board band
- **Projected band** maps readiness to a realistic score range per subject (not marketing optimism)
- **Next best chapter** = highest `marks × (1 − mastery)` among chapters with prerequisite completion
- **Planner** distributes the daily minute budget across weak chapters, revision and flashcards
- **Flashcards** use SM-2 (`Rating 0–3`) with ease, interval and lapse tracking in `localStorage` or Supabase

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

## 7. Google sign-in setup (one-time)

1. Supabase Dashboard → **Authentication → Providers → Google** → enable.
2. Google Cloud Console → **APIs & Services → Credentials → Create OAuth client ID → Web application**.
3. Authorised redirect URI: `https://hzyotjmjgnwvtkkzhycq.supabase.co/auth/v1/callback`.
4. Authorised JavaScript origin: your app origin (`https://commerce-os-2027.vercel.app` and `http://localhost:3000`).
5. Paste the client ID/secret into Supabase → Save.
6. Supabase → **Authentication → URL Configuration** → Site URL `https://commerce-os-2027.vercel.app`,
   redirect URLs `https://commerce-os-2027.vercel.app/auth/callback` and `http://localhost:3000/auth/callback`.

Until step 5 is done the app shows a clear "enable Google in Supabase" message instead of failing silently.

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
