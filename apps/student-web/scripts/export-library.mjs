/**
 * Generates the ArthaClass Google Drive library artefacts from the curriculum source.
 * Usage: node scripts/export-library.mjs
 * Output: library/ directory (safe to regenerate, do not edit by hand).
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "library");
mkdirSync(join(out, "03-formula-sheets"), { recursive: true });
mkdirSync(join(out, "04-revision-notes"), { recursive: true });
mkdirSync(join(out, "01-syllabi"), { recursive: true });
mkdirSync(join(out, "06-study-logs"), { recursive: true });
mkdirSync(join(out, "05-mock-tests"), { recursive: true });

const src = readFileSync(join(root, "src/content/chapters.ts"), "utf8");
const subjectsSrc = readFileSync(join(root, "src/content/subjects.ts"), "utf8");

const blocks = src.split(/\n  \{\n/).slice(1);
const chapters = blocks.map((block) => {
  const grab = (re) => block.match(re)?.[1] ?? "";
  const id = grab(/id: "([^"]+)"/);
  const subject = grab(/subject: "([^"]+)"/);
  const no = Number(grab(/no: (\d+)/));
  const title = grab(/title: "([^"]+)"/);
  const marks = Number(grab(/marks: (\d+)/));
  const minutes = Number(grab(/minutes: (\d+)/));
  const part = grab(/part: "([^"]+)"/);
  const summary = grab(/summary: "([^"]+)"/);
  const kpBlock = block.split("keyPoints: [")[1]?.split("]")[0] ?? "";
  const keyPoints = [...kpBlock.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  const trapBlock = block.split("traps: [")[1]?.split("]")[0] ?? "";
  const traps = [...trapBlock.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  const formulaSection = block.split("formulas:")[1] ?? "";
  const formulas = [...formulaSection.matchAll(/\{ label: "([^"]+)", expr: "([^"]+)" \}/g)].map((m) => ({ label: m[1], expr: m[2] }));
  return { id, subject, no, title, marks, minutes, part, summary, keyPoints, traps, formulas };
});

const lessonSrc = ["accountancy", "business", "general"]
  .map((f) => readFileSync(join(root, `src/content/lessons/${f}.ts`), "utf8"))
  .join("\n");
const withLesson = new Set([...lessonSrc.matchAll(/chapterId: "([^"]+)"/g)].map((m) => m[1]));
chapters.forEach((c) => (c.lesson = withLesson.has(c.id)));

const subjects = [...subjectsSrc.matchAll(/code: "([A-Z]+)",\s*cbseCode: "(\d+)",\s*name: "([^"]+)"/g)].map((m) => ({
  code: m[1],
  cbseCode: m[2],
  name: m[3],
}));

const bySubject = subjects.map((s) => ({ ...s, chapters: chapters.filter((c) => c.subject === s.code) }));

/* ------------------------------ master index ------------------------------ */
const index = `# ArthaClass — CBSE Class XII Commerce Library (2026–27)

_Generated ${new Date().toISOString().slice(0, 10)} · aligns to official CBSE curriculum documents._

## What is in this library

| Folder | Use it for |
| --- | --- |
| 01 · Official Syllabi | Unit-wise marks, internal assessment and the latest published PDF per subject |
| 02 · Sample Papers & Marking Schemes | Official CBSE SQPs — practise under time, then mark with the scheme |
| 03 · Formula Sheets | Printable, chapter-wise formulas pulled from the ArthaClass curriculum |
| 04 · Revision Notes | Value points and examiner traps per chapter |
| 05 · Mock Tests & Analytics | Score tracker and readiness math |
| 06 · Study Logs | Daily focus log and weekly review template |

## Subjects mapped

| Subject | Code | Theory | Practical / Internal | Chapters |
| --- | --- | --- | --- | --- |
${bySubject.map((s) => `| ${s.name} | ${s.cbseCode} | ${s.chapters.reduce((t, c) => t + c.marks, 0)} est. | — | ${s.chapters.length} |`).join("\n")}

## Official portals

- CBSE Academic: https://cbseacademic.nic.in
- CBSE Class XII SQP 2026–27: https://cbseacademic.nic.in/SQP_CLASSXII_2026-27.html
- NCERT textbooks: https://ncert.nic.in/textbook.php
- DIKSHA: https://diksha.gov.in · SWAYAM: https://swayam.gov.in

## How to use it with the app

1. Study the chapter in ArthaClass (lesson → key points → formulas).
2. Download the matching official PDF from this library for the original wording and diagrams.
3. Attempt the SQP in one sitting and mark it against the scheme.
4. Log the score in \`05 · Mock Tests & Analytics\` and enter mistakes in the app's Practice → Mistakes drill.

> ArthaClass is independent. Always confirm weightages against the linked official syllabus; CBSE corrigenda override any summary.
`;

writeFileSync(join(out, "ArthaClass-Master-Index.md"), index);

/* ------------------------------ syllabus map ------------------------------ */
const csvEscape = (v) => `"${String(v).replace(/"/g, '""')}"`;
const syllabusRows = [["subject_code", "cbse_code", "subject", "chapter_no", "chapter", "est_marks", "minutes", "part", "deep_dive_lesson", "summary"]];
for (const s of bySubject) {
  for (const c of s.chapters) {
    syllabusRows.push([s.code, s.cbseCode, s.name, c.no, c.title, c.marks, c.minutes, c.part, c.lesson ? "yes" : "no", c.summary]);
  }
}
writeFileSync(join(out, "01-syllabi/cbse-2026-27-syllabus-map.csv"), syllabusRows.map((r) => r.map(csvEscape).join(",")).join("\n"));

/* ------------------------------ formula sheets ------------------------------ */
for (const s of bySubject) {
  const rows = s.chapters.filter((c) => c.formulas.length);
  if (!rows.length) continue;
  const md = `# ${s.name} (${s.cbseCode}) — Formula & Rule Sheet\n\n_Board weightage and formulas from the ArthaClass curriculum. Verify against the official CBSE syllabus._\n\n${rows
    .map(
      (c) =>
        `## Ch ${c.no}. ${c.title}\n\n| Concept | Formula / rule |\n| --- | --- |\n${c.formulas
          .map((f) => `| ${f.label} | ${f.expr.replace(/\|/g, "\\|")} |`)
          .join("\n")}\n`
    )
    .join("\n")}`;
  writeFileSync(join(out, `03-formula-sheets/${s.code.toLowerCase()}-formula-sheet.md`), md);
}

const allFormulas = bySubject
  .map((s) => {
    const rows = s.chapters.filter((c) => c.formulas.length);
    if (!rows.length) return "";
    return `\n# ${s.name} (${s.cbseCode})\n\n${rows
      .map(
        (c) =>
          `## Ch ${c.no}. ${c.title}\n\n${c.formulas.map((f) => `- **${f.label}:** ${f.expr}`).join("\n")}`
      )
      .join("\n\n")}`;
  })
  .join("\n");
writeFileSync(join(out, "03-formula-sheets/ALL-subjects-formula-sheet.md"), `# ArthaClass — All Formula Sheets\n${allFormulas}\n`);

/* ------------------------------ revision notes ------------------------------ */
const notes = `# ArthaClass — Revision Value Points (All Subjects)\n\n_${chapters.length} chapters. Use these for the final 14 days; each point is written the way examiners reward it._\n\n${bySubject
  .map(
    (s) =>
      `\n## ${s.name} (${s.cbseCode})\n\n${s.chapters
        .map(
          (c) =>
            `### Ch ${c.no}. ${c.title} · ~${c.marks} marks\n${c.summary}\n\n${c.keyPoints.map((p) => `- ${p}`).join("\n")}${c.traps.length ? `\n\n_Traps:_ ${c.traps.map((t) => `✗ ${t}`).join(" · ")}` : ""}`
        )
        .join("\n\n")}`
  )
  .join("\n")}`;
writeFileSync(join(out, "04-revision-notes/all-subjects-revision-pack.md"), notes);

/* ------------------------------ study log ------------------------------ */
const logHeader = "date,subject_code,chapter,focus_minutes,questions_attempted,correct,mock_score,energy_1_5,notes";
const logSample = [
  "2026-12-03,ACC,Partnership Fundamentals,45,10,8,,4,Redid the interest-on-drawings working note",
  "2026-12-03,ECO,National Income,30,6,4,,3,Confused GNP vs NNP — revisit tomorrow",
].join("\n");
writeFileSync(join(out, "06-study-logs/daily-study-log.csv"), `${logHeader}\n${logSample}\n`);

const weekHeader = "week_start,hours_logged,target_hours,chapters_completed,mocks_taken,weakest_subject,next_week_priority";
writeFileSync(
  join(out, "06-study-logs/weekly-review-template.csv"),
  `${weekHeader}\n2026-12-01,12.5,18,4,1,Economics,Partnership reconstitution + 2 mocks\n`
);

/* ------------------------------ mock tracker ------------------------------ */
writeFileSync(
  join(out, "05-mock-tests/mock-test-tracker.csv"),
  [
    "date,paper,subject,marks_scored,max_marks,percentage,time_taken_min,top_3_mistakes,next_action",
    "2026-12-06,Diagnostic sprint,Mixed,7,10,70,14,Share capital forfeiture; NPO subscription; multiplier,Drik 2 chapters + clear due cards",
  ].join("\n")
);

console.log(`Generated library with ${chapters.length} chapters across ${bySubject.length} subjects.`);
