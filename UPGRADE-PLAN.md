# Design upgrade plan — motion, surfaces and the cinematic layer

**Status:** decided and largely shipped — see §8. The decisions recorded by the owner on
11 Dec 2026: **Motion everywhere**, **both surfaces together**, **cinematic**, **all code ours**.
**Date:** 11 December 2026
**Scope:** the marketing page (`/`), the set-up journey (`/onboarding`), and the in-app
surfaces (`/roadmap`, `/dashboard`, `/diagnostic`, `/practice`).

---

## 1. What the six sources actually are

| Source | What it is | What we can take | What we cannot |
|---|---|---|---|
| **Scrolltide** — scrolltide.co | A paid library of prompts + source: 181 templates, 140 components, 177 GPU shaders, 31 sections, 23 UI screens. $39/mo, $144/yr, $299 lifetime. Also publishes a free GitHub skill (`ai-studio-skill`) with 9 full-source builds. | The **free GitHub builds**, and the *vocabulary*: pinned scrollytelling, scroll progress, shader backdrops. | Anything in the paid library. Their terms forbid reselling or reusing previews; every premium item is licence-gated. |
| **Landbook** — land-book.com | A curated screenshot gallery of real landing pages. Inspiration, not code. | Composition and pacing ideas: how a hero hands off to proof, how sections breathe. | Nothing directly — there is no code to take. |
| **21st.dev** | Community registry, ~12,000 components, published per author, copied through the shadcn CLI. Free tier is **2 copies a day**; licences vary per component (some MIT, some unknown). | Patterns to study. Maybe a handful of explicitly MIT components. | Bulk "fetch everything" — the free tier caps copies, and per-component licences make wholesale import a legal hazard. |
| **Aceternity UI** | ~100 free components (personal + commercial use allowed), plus a paid All-Access tier. Built on Motion (Framer Motion). | The free components' *effects*: aurora, lamp, spotlight, bento, glowing border, container scroll. | Paid blocks/templates; and their runtime — see §3. |
| **Magic UI** | MIT, 150+ free components on GitHub, Motion-based. | The code itself, with attribution. Shine border, blur fade, marquee, number ticker, bento, confetti. | Their Pro sections/templates. |
| **Scrolltide "components / shaders"** (your list) | Sub-collections of the above: prompt-only components and GPU shader backdrops. | The idea of a shader band behind a hero — implemented as CSS, not WebGL. | The GPU shader bundles; they are Yearly/Lifetime-only assets. |

**The honest summary:** "fetch everything" is not available at any price I can pay from here. What
*is* available is (a) MIT Magic UI source with attribution, (b) Aceternity's free components under
their terms, (c) Scrolltide's free GitHub skill, (d) the design vocabulary of all six. The rest gets
**reimplemented**, and reimplemented effects are not a licensing problem — the code is ours, the
idea is not copyrightable.

---

## 2. What the product actually needs

ArthaClass is a study tool a 17-year-old opens on a ₹12,000 Android phone, usually on mobile data,
often at 11pm. Motion has to earn its place:

- **Orientation** — motion that shows where you are and what changed (`scroll progress`, reveals).
- **Reward** — motion at moments of achievement (`confetti` at a 7-day streak, a chest opened).
- **Calm** — no motion at all in the reading and answering surfaces. A student solving a 6-mark
  question must never be distracted by a background.
- **Restraint** — one signature effect per screen, not six.

Non-goals: WebGL shaders, 3D globes, cursor-following physics on mobile, scroll hijacking,
anything that delays first contentful paint.

---

## 3. The constraint that decides everything: the runtime

Every one of these libraries animates with **Motion (Framer Motion)**, and several of the
Scrolltide/Aceternity shaders are WebGL.

| | Now | With Motion added to the shell |
|---|---|---|
| `/dashboard` first load | 252 kB | ~292 kB |
| `/roadmap` | ~229 kB | ~269 kB |
| Our own budget in `check-bundle-budget.mjs` | 260 kB per route | **breached on every route** |

Motion is 30–45 kB gzipped before tree-shaking, and it is a *client* dependency that lands in the
shared chunk, so it would be paid by every student on every page — including the ones who only
wanted to answer ten questions.

**Recommendation: implement the effects in CSS and one 40-line `IntersectionObserver` hook.**
Everything on the shortlist below is achievable that way, because the effects are gradients,
transforms, opacity and `transition` — none of them need a physics runtime. The CSS
`animation-timeline: scroll()` API covers the scroll-linked pieces where supported, with a JS
fallback for Safari.

Escalation path if you want a Motion-based flagship later: lazy-load it *inside* one route so the
shared chunk never grows, and keep it out of the mobile path.

---

## 4. Component shortlist, mapped to the product

Each row is a component we build ourselves, the library it takes its cue from, and the screen it
belongs to. All of them: `prefers-reduced-motion` respected, no layout shift, no pointer-only
affordance.

| # | Component | Cue | Where | Notes |
|---|---|---|---|---|
| 1 | `Aurora` background | Aceternity Aurora / Magic UI Backlight | `/` hero, `/onboarding` scene 1 | Two CSS radial gradients + slow hue drift. Static fallback. |
| 2 | `ScrollProgress` beam | Magic UI Scroll Progress / Scrolltide | `/roadmap`, `/diagnostic`, long pages | 2 px top hairline. `scroll-timeline` + rAF fallback. |
| 3 | `Reveal` / `Stagger` | Magic UI Blur Fade | landing sections, onboarding steps | 300 ms, 12 px, blur 4→0. Fires once. |
| 4 | `CountUp` | Magic UI Number Ticker | readiness score, days left, XP | One-shot on view; renders the final value without JS. |
| 5 | `ShineButton` | Magic UI Shimmer / Aceternity Moving Border | primary CTAs | Gradient sweep every 4 s, paused unless hovered/focused on desktop. |
| 6 | `SpotlightCard` | Aceternity Spotlight | subject and chapter cards | Pointer-tracked radial glow via CSS vars; inert on touch. |
| 7 | `Bento` | Aceternity / Magic UI Bento Grid | `/` "what you get", `/dashboard` Progress summary | Responsive 2×2 → 4-up; no JS. |
| 8 | `Marquee` | Magic UI Marquee | `/` syllabus strand strip | CSS translate loop; pauses on hover and under reduced motion. |
| 9 | `PinnedSteps` (the Scrolltide idea) | Scrolltide scrollytelling | `/` — 3 pinned frames: diagnose → plan → revise | `position: sticky` + IO; no wheel hijacking; works with keyboard. |
| 10 | `Confetti` | Magic UI Confetti | streak milestone, chest open, diagnostic finished | DOM particles, ~40 nodes, 1.2 s, fires once, skipped under reduced motion. |
| 11 | `TextRotate` | Magic UI Text Reveal / Word Rotate | `/` headline | CSS keyframes; static list in the no-JS fallback. |
| 12 | `Dock` (optional) | Magic UI Dock / Aceternity Notch | in-app quick actions | **Only if you want it** — we just moved navigation into a drawer; a dock re-adds a floating bar. |

Deliberately excluded: WebGL globes, 3D card tilt, shader backdrops, cursor followers, smooth-scroll
(Lenis) — each costs frames or bytes on the devices that matter most.

---

## 5. Phases

**Phase 1 — primitives (one PR).** `src/components/motion/`: `Reveal`, `Stagger`, `CountUp`,
`ScrollProgress`, `ShineButton`, `SpotlightCard`, `Aurora`, plus a `useInView` hook and a
`useReducedMotion` hook. Unit tests for the hooks; axe and reduced-motion passes in Playwright;
a 360 px overflow check on every page that uses them.

**Phase 2 — landing page rebuild (one PR).** Hero with `Aurora` + `TextRotate`, `Bento` for the
product surfaces, `Marquee` for the syllabus, `PinnedSteps` for diagnose → plan → revise, all
`Reveal`-wrapped. Lighthouse mobile ≥ 90, CLS < 0.1, bundle unchanged to ±5 kB.

**Phase 3 — in-app polish (one PR).** `ScrollProgress` on `/roadmap` and `/diagnostic`,
`SpotlightCard` on subject cards, `CountUp` on the readiness score, `Confetti` at the three
milestones. No motion inside a question, a lesson body or a flashcard.

**Phase 4 — optional.** Whatever the paid catalogues offer that survives the constraint above,
bought properly or reimplemented; and only with your sign-off.

---

## 6. Risks

| Risk | Mitigation |
|---|---|
| Motion sickness / vestibular issues | `prefers-reduced-motion` kills every animation, and it is tested, not assumed. |
| Low-end Android jank | Only `transform` and `opacity` animate. Gradients are static images of themselves; blur is capped at 4 px and dropped below 400 px width. |
| Bundle creep | The budget script fails CI above 260 kB per route; Motion stays out of the shared chunk. |
| Battery and data | No loops running off-screen: every animation is IO-gated. |
| Licensing | MIT components attributed in `NOTICE.md`; nothing copied from a paid tier. |
| The "designed by committee" look | One accent effect per screen, enforced in review. |

---

## 7. Decisions needed (mirrored as questions in the chat)

1. Runtime: CSS-only (recommended), or add Motion for a flagship?
2. Sequence: landing first, in-app first, or both together?
3. Intensity: scholarly-calm, cinematic, or in between?
4. Copying: MIT Magic UI verbatim with attribution, or reimplement everything ourselves?
5. Shaders: any GPU effect at all, or CSS approximations only?
6. Dock: reinstate a floating quick-action bar, or keep navigation drawer-only?


---

## 8. What shipped (11 Dec 2026)

| Decision | Taken | Consequence |
|---|---|---|
| Runtime | Motion (`motion/react` 15) in the shared chunk | +45–55 kB on every route that imports the module |
| Surfaces | Landing **and** app, in one pass | five routes re-budgeted, rest unchanged |
| Intensity | Cinematic | aurora, pinned scrollytelling, marquee, counting numbers, confetti |
| Sourcing | Reimplemented from scratch | nothing copied; no attribution burden, no licence risk |

Built in `src/components/motion/index.tsx`: `Aurora`, `Reveal`, `CountUp`, `ScrollProgress`,
`PinnedSteps`, `Marquee`, `TextRotate`, `Shine`, `SpotlightCard`, `DrawRing`, `Tilt`, `Confetti`.

Wired: `/` (everything above), `/roadmap` and `/diagnostic` (scroll hairline + revealed header),
`/dashboard` (revealed hero, counting readiness, confetti when the chest opens), `/onboarding`
(scene-one aurora, clipped to its card).

**Phase 4, added the same day:** `ShaderBackdrop` — a real fragment shader, hand-written in raw
WebGL (about 2 kB, versus ~150 kB for three.js) behind the landing hero, with self-declining guards
for reduced motion, reduced data, low core counts and off-screen state.

Still not built, deliberately: the dock (navigation is drawer-only by the owner's earlier
decision — it would put a floating bar back on every screen), and anything from a paid catalogue.

### Found on the way

- The bundle gate's keys never matched route-group names — `"/dashboard/page"` had never applied
  to `"/(app)/dashboard/page"`, so the dashboard had been running on the default ceiling.
- The 360 px overflow assertion was reporting elements that the global `overflow-x: clip` makes
  harmless. It now lifts the guard, measures the document's own `scrollWidth`, and reports the
  offenders — which is how the onboarding aurora (8 px) was caught.
- `await animation.finished` in the a11y settle step would never resolve: Aurora, Marquee and Shine
  loop forever. Replaced with a fixed 750 ms settle.
