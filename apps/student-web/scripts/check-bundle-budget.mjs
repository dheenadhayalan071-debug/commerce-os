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
const DEFAULT_BUDGET = 260;
const BUDGETS = {
  "/": 260,
  "/dashboard/page": 260,
  "/(app)/learn/[subject]/[chapter]/page": 265,
  "/tutor/page": 255,
  "/roadmap/page": 240,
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
