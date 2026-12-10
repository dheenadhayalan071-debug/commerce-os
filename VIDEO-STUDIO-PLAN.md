# Explainer Studio & Simulators — plan

Written 3 Dec 2026, against the repo as it stands: 90 chapters, 24 written lessons, chapter pages already
tabbed (lesson · points · formulas · notes · practice), no i18n layer, CSP forbids CDN scripts,
bundle budget gate at 275 kB per route.

---

## 1. The request, in plain terms

> "Students can generate a video on the chapter they want, an animated explainer in Tamil and
> English. And for some topics, a simulator — for the stock market lesson, a stock exchange
> simulator."

Two products:

- **A video generator** — pick a chapter, get an animated explainer you can watch (and download).
- **Simulators** — a hands-on sandbox for chapters where doing beats reading. Stock exchange first.

---

## 2. The honest limit, stated before anything else

There is no text-to-video model I can call from this app. Not "it's hard" — it's not connected:

| Route | What it needs | Status |
| --- | --- | --- |
| Veo / Sora / Runway / Pika API | a paid key, ₹ per second of video, and an account you own | not available to me; I can build the adapter, you supply the key and budget |
| Open-source video model (Wan, LTX, Hunyuan) | a GPU box, minutes per clip, GBs of weights | cannot run on Vercel functions; would need a rented GPU |
| **Our own renderer** | nothing but the browser | **works today, per-chapter, free, offline** |

So a *real* "AI video generator" is a hardware+API purchase, not a programming task. What I can
build — and what I recommend — is the third row: a genuine **explainer engine** that composes
each chapter into animated scenes, narrates them, and records them to a downloadable video file.

That is not a consolation prize. It is, for exam content, the better product:

- **It cannot hallucinate.** Every sentence comes from your curriculum data, not a model's memory.
- **It's free per video.** An AI clip costs ₹30–₹300 per minute; this costs zero, forever.
- **It's instant.** No queue, works on a 3G phone.
- **It's fixable.** Wrong fact → edit one line of chapter data, the video is correct everywhere.

When the footage itself must be *real* (a factory, a stock exchange floor), that is stock/AI
b-roll, and it's a separate purchase. I'll flag exactly where it would help and leave a hook.

---

## 3. The engine

```
chapter data  →  scene graph  →  renderer  →  screen  (and .webm file)
(summary,         (typed,        (canvas +
 keyPoints,       ~8 scenes      DOM overlays)
 formulas,        per chapter)
 traps)
```

### 3.1 Scene graph

Each chapter compiles to 6–10 scenes, ~75 minutes → 6–8 minutes of video. Scene types:

| Scene | Content source | Visual |
| --- | --- | --- |
| **Cold open** | chapter title + `summary` | title card, aurora, chapter number |
| **Why it matters** | `marks`, exam weightage | big number counter, one line |
| **Core idea** | first `keyPoint` | one sentence, huge, spotlight |
| **Mechanism** | 2–3 `keyPoints` | stepped diagram: boxes drawing in, arrows travelling |
| **Formula** | `formulas[]` | formula assembles term by term, each term named |
| **Worked example** | first question + `answer` | numbers filling a table row by row |
| **Trap** | `traps[]` | red-accent card, "examiners mark this wrong" |
| **Recap** | `keyPoints` condensed | checklist ticking itself |

The scene graph is a **pure function of chapter data** — deterministic, testable, no network. A
mix of hand-authored scenes (for the 24 chapters that have real lessons) and auto-composed ones
(for the other 66, which only have summary/keyPoints/formulas).

### 3.2 Renderer

Canvas 2D for the motion (it's what records cleanly), DOM for anything that needs real text
layout — captions and the transcript panel render in HTML, exactly like a subtitle track.

- 16:9 and 9:16 variants, chosen by device (a phone in portrait gets 9:16; nobody watches
  16:9 letterboxed on a phone).
- **Reduced motion** → the video still exports, but as a slideshow with timed captions, no
  movement. Same information, no animation.
- Playback controls: play/pause, scrub, speed (0.75/1/1.25), captions on/off, **transcript** with
  timestamps (this is the revision artefact — a student re-reads the transcript, not the video).

### 3.3 Narration

`speechSynthesis` with the chapter's language. Real caveats I won't paper over:

- Voice availability is **per device**. Android Chrome usually has `ta-IN`; many iPhones do not.
- Quality is robotic-to-decent, not human.
- iOS blocks speech until a user gesture — handled by a "tap to start" gate, which also stops
  autoplay from eating data.

Fallback chain: device Tamil → device English → silent with captions. The video works regardless.

### 3.4 Export

`canvas.captureStream()` + `MediaRecorder` → `.webm`, downloaded locally. **Zero server cost, no
storage bill.** Caveat: iOS Safari's `MediaRecorder` support is partial — I'll detect and, when
unsupported, offer "watch + transcript PDF" instead of a broken button. Not a fake download.

If you later want a hosted `.mp4` per chapter, that's a server-side renderer (Remotion + a worker)
— a real infrastructure decision, not part of this pass.

---

## 4. Tamil

The blocker isn't rendering, it's **text**. There are 24 lessons and ~90 chapter summaries, all
English. Tamil exam content must be *accurate*, and commerce terminology in Tamil is contested
(`depreciation` = தேய்மானம், but students say "depreciation" too).

Three tiers, priced honestly:

| Tier | What it means | Effort |
| --- | --- | --- |
| **A. Flagship Tamil** | I hand-write full Tamil scripts for ~6 chapters (Accountancy NPO, Partnership; Business Management, Financial Markets; Eco Money & Banking, National Income) | accurate, exam-safe, ~1 pass |
| **B. Machine Tamil** | Translate all chapters at build time | I can't verify commerce terms; silently wrong Tamil in a board-exam product is worse than English |
| **C. Bilingual UI** | Interface labels + scene headings in Tamil, body in English, glossary of key terms in both | safe, cheap, helps comprehension without claiming to be a Tamil edition |

**Recommendation: A + C.** Tamil narration where I can stand behind it, bilingual scaffolding
everywhere, and a visible "Tamil (draft)" badge the moment we add machine translation later —
never silently.

---

## 5. Simulators

Same rule as the videos: real systems, not animations of systems. Each simulator is a small,
deterministic engine with a visible model, plus guided missions that map to the chapter's marks.

### 5.1 Stock Exchange — `bst-financial-markets` (the flagship)

Not a price chart that wiggles. A working exchange floor:

- **Order book** with bid/ask ladders, depth, and a real **price-time priority matching engine** —
  a limit buy at ₹102 fills against the cheapest resting sell ≤ ₹102, partial fills allowed.
- **Market vs limit** orders, and what happens to each when the book is thin.
- **Circuit limits** (±10%) so a student feels a price freeze and has to explain it.
- **Settlement T+1** — bought today, shares land tomorrow. This is the concept students lose marks on.
- **Portfolio & P&L** — cash, holdings, average cost, unrealised vs realised, and the market value
  line moving as the book moves.
- **Corporate action** — one bonus issue and one dividend so the balance sheet stays honest.
- **Guided missions**: "Place a limit order and get filled" → "Buy at market into a thin book and
  measure the slippage" → "Freeze the price with the circuit and explain why SEBI does this" →
  "Hold to T+1, then sell, and reconcile your P&L". Each mission scores against the chapter's
  key points, and feeds the existing gamification loop (real work only).
- **Ticker tape + market depth** visual, which is the one place a genuine "cinematic" moment earns
  its keep — and it's data, not decoration.

Files: `src/lib/sim/exchange.ts` (pure matching engine, unit-tested to the paisa),
`src/components/sim/ExchangeSim.tsx` (UI), missions in `src/content/sims.ts`.

### 5.2 The rest of the catalogue

| Simulator | Chapter | What the student actually does |
| --- | --- | --- |
| **GST invoice builder** | `bst-finance`? no → taxation is outside CBSE 12 BST; still useful for IP/Accountancy GST | builds an invoice, splits CGST/SGST/IGST by state, sees input credit net off |
| **EMI & loan amortiser** | `bst-finance`, `eco-money-banking` | pulls a slider, watches interest vs principal swap over 20 years |
| **Supply & demand pit** | `eco-*` price mechanism | sets a price, sees shortage/surplus, watches the market clear |
| **T-account drill** | `acc-*` | posts 12 transactions to the right side, engine balances and tells you which entry is wrong |
| **Budget allocator** | `eco-budget` | allocates ₹100 of fiscal spend across heads, sees deficit and multiplier effect |

Recommendation: build **Exchange + Supply & Demand** now (the two that teach a mechanism), and the
rest as the third pass. Each is a self-contained engine, so they can ship one at a time.

---

## 6. Where it lives

Inside the existing chapter page tabs — no new page to find, no new navigation to learn:

```
[ Lesson ] [ Video ] [ Simulate* ] [ Points ] [ Formulas ] [ Notes ] [ Practice ]
             new        only on chapters with a sim
```

`*` appears only when the chapter has a simulator mapped, which is honest: 6 chapters have one,
not 90 that pretend to.

Also a `/studio` route (behind the drawer) listing every generated video with duration and
language, so a student can browse instead of hunting chapter by chapter.

---

## 7. Non-negotiables (inherited from the rest of the app)

- **Mobile-first.** 9:16 by default on phones; sims usable one-handed; no 360 px overflow.
- **No network dependency.** Renderer and sims are pure client-side. Works in a metro.
- **Reduced motion = no motion.** Not shorter motion. Video degrades to slideshow + captions.
- **CSP.** No CDN, no external font, no remote script. Everything bundled.
- **Budget gate.** Canvas + sim engine should add ~15–25 kB to the chapter route. If
  `check-bundle-budget.mjs` fails, I'll report the number and propose a fix (dynamic import of the
  renderer behind the tab click) rather than raise the ceiling silently.
- **Nothing fabricated.** No fake "AI generated" badge, no invented b-roll, no simulated loading
  spinner pretending a server is working.

---

## 8. Effort, measured in this repo's currency

| Piece | Rough effort | Risk |
| --- | --- | --- |
| Scene compiler + types | 1 · low | content gaps in the 66 chapters without lessons |
| Canvas renderer + 8 scene types | 3 · medium | animation timing per scene typology |
| TTS + captions + transcript | 1 · low | device voice gaps (handled by fallback) |
| WebM export | 1 · medium | iOS Safari partial support |
| Tamil scripts (6 chapters) | 2 · medium | terminology accuracy — I'll keep a glossary |
| Exchange engine + tests | 3 · medium | matching edge cases (partial fills, circuits) |
| Exchange UI + missions | 3 · medium | mobile density; it's a dense screen |
| Supply & demand pit | 1 · low | — |
| `/studio` index | 1 · low | — |

---

## 9. Questions before I start

1. Which video engine — ours, ours + AI-written script, or a hosted video API?
2. Tamil: flagship chapters, machine-translated everywhere, or bilingual scaffolding?
3. Narration: device TTS, paid TTS, or captions only?
4. Simulators: exchange only, exchange + market pit, or the full five?
5. Placement: chapter tabs + `/studio`, or a standalone studio page?
6. Export: a downloadable `.webm`, or watch-in-app only?


---

## 10. What shipped (3 Dec 2026)

Decisions taken by the owner: **our renderer · English only this pass · device voice ·
all five simulators · chapter tabs + `/studio` · downloadable WebM.**

**Built**

| File | What it is |
| --- | --- |
| `src/lib/video/scenes.ts` | the compiler: chapter → 6–9 timed scenes, deterministic, 8 scene types |
| `src/components/video/Explainer.tsx` | canvas renderer, transport, captions, transcript with seek, WebM recorder |
| `src/lib/sim/exchange.ts` | matching engine, circuits, T+1, portfolio |
| `src/lib/sim/market.ts` | Qd/Qs, equilibrium, tax incidence |
| `src/lib/sim/loan.ts` | EMI + amortisation + crossover |
| `src/lib/sim/budget.ts` | multipliers, deficit, crowding out |
| `src/content/sims.ts` | five sim definitions with missions, plus the seven ledger entries |
| `src/components/sim/*` | five UIs behind one dynamically-imported host |
| `src/app/(app)/studio/page.tsx` | the shelf: every chapter, duration, search, subject filter |

**Verified:** 136 unit tests (35 new: 13 exchange, 5 market, 6 loan, 4 budget, 7 compiler),
`tsc` clean, eslint 0 errors, `next build` green, bundle budget **OK** (`/studio` 152 kB,
chapter route 227 kB), Playwright **83** specs including overflow at 412 px and 360 px for
`/studio` and both new chapter tabs.

**Two bugs the new tests found, both real**

1. The chapter page already panned sideways on a 412 px phone — a `1fr 320px` grid whose
   automatic minimum sizes let one item's min-content set the page's width. It was never
   caught because chapter routes were not in the overflow spec. Fixed with
   `minmax(0,1fr)` + `min-w-0`; chapter routes are now measured, on every tab.
2. White on `emerald-600` is 3.65:1 — below WCAG AA for text at that size. It only surfaced
   once a simulator page went through axe.

**Not built, and why**

- **Tamil** — deferred by the owner's own choice this pass. The engine is language-neutral: a
  Tamil script is a translated scene array, not new code.
- **AI-written narration** — needs an API key and a budget; the renderer does not depend on it.
- **Hosted `.mp4`** — a server-side renderer (Remotion + a worker) is infrastructure, not a UI task.
- **Autoplay** — deliberately refused. Speech on load burns a student's data and startles a quiet
  classroom.
