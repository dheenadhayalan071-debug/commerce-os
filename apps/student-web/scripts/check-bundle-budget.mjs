#!/usr/bin/env node
/**
 * Bundle budget gate for CI.
 *
 * Next prints "First Load JS" during `next build`, but nothing fails when a route
 * quietly grows. This script reads the build manifest, gzips every chunk the way a
 * browser would receive it, and fails when a route exceeds its budget — or when the
 * Markdown pipeline creeps back into the landing page's initial payload.
 */
import { readFileSync, existsSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join } from "node:path";

const ROOT = process.cwd();
const MANIFEST = join(ROOT, ".next", "app-build-manifest.json");

// kB, gzipped, all chunks needed for a cold first load of the route.
//
// Raised on 11 Dec 2026 by an explicit product decision (cinematic motion on both the
// marketing page and the app surfaces). Motion costs 45–55 kB on every route that imports
// `@/components/motion`; the numbers below carry roughly 6 % headroom on top of the build
// that introduced it. Routes that do not import motion keep the old ceiling, which is the
// point of a budget: it should be tight where nothing changed.
const DEFAULT_BUDGET = 275;
const BUDGETS = {
  // The keys are the manifest's own route names — route groups included. Getting this
  // wrong is silent: an unmatched key falls back to the default, which is how the old
  // "/dashboard/page" entry never applied to "/(app)/dashboard/page".
  "/page": 310,
  "/(app)/dashboard/page": 320,
  "/(app)/diagnostic/page": 295,
  "/(app)/roadmap/page": 290,
  "/(app)/onboarding/page": 285,
  "/(app)/learn/[subject]/[chapter]/page": 275,
  "/(app)/tutor/page": 260,
};

if (!existsSync(MANIFEST)) {
  console.error("No build manifest — run `npm run build` first.");
  process.exit(1);
}

const manifest = JSON.parse(readFileSync(MANIFEST, "utf8"));
const sizeCache = new Map();

function gzipKb(chunk) {
  if (sizeCache.has(chunk)) return sizeCache.get(chunk);
  const file = join(ROOT, ".next", chunk);
  let kb = 0;
  try {
    kb = gzipSync(readFileSync(file)).length / 1024;
  } catch {
    kb = 0;
  }
  sizeCache.set(chunk, kb);
  return kb;
}

const pages = Object.entries(manifest.pages).filter(([key]) => key.endsWith("/page") || key === "/page" || key.endsWith("/layout"));

const rows = pages
  .map(([key, chunks]) => {
    const unique = [...new Set(chunks)];
    const total = unique.reduce((sum, chunk) => sum + gzipKb(chunk), 0);
    const route = key.replace(/\/page$/, "").replace(/^\(app\)\//, "/").replace(/^\(app\)$/, "/") || "/";
    const budget = BUDGETS[key] ?? BUDGETS[route] ?? DEFAULT_BUDGET;
    return { key, route, kb: Math.round(total), budget };
  })
  .sort((a, b) => b.kb - a.kb);

console.log("\nRoute bundle budget (gzip, kB)");
for (const row of rows) {
  const pct = Math.round((row.kb / row.budget) * 100);
  const flag = row.kb > row.budget ? "OVER" : "ok";
  console.log(`  ${String(row.kb).padStart(4)} / ${row.budget}  ${String(pct).padStart(3)}%  ${flag.padEnd(4)}  ${row.key}`);
}

const over = rows.filter((r) => r.kb > r.budget);
if (over.length) {
  console.error(`\n${over.length} route(s) over budget: ${over.map((r) => r.key).join(", ")}`);
  process.exit(1);
}

// Regression guard: the Markdown pipeline must stay out of the landing page bundle.
const markdownChunks = new Set(
  [...sizeCache.keys()].filter((chunk) => {
    try {
      return readFileSync(join(ROOT, ".next", chunk), "utf8").includes("remark");
    } catch {
      return false;
    }
  })
);
const landing = manifest.pages["/page"] ?? [];
const leaked = landing.filter((chunk) => markdownChunks.has(chunk));
if (leaked.length) {
  console.error(`\nMarkdown pipeline leaked into the landing bundle: ${leaked.join(", ")}`);
  process.exit(1);
}

console.log("\nBudget OK — Markdown pipeline stays lazy.\n");
