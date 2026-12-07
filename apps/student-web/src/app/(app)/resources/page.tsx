"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, BookMarked, CheckCircle2, ExternalLink, FileText, FolderOpen, GraduationCap, LibraryBig, PlayCircle, Search, ShieldCheck } from "lucide-react";
import { useStudent } from "@/lib/store";
import { RESOURCES, RESOURCES_FOR_SUBJECT } from "@/content/resources";
import { SUBJECTS, SUBJECT_BY_CODE } from "@/content/subjects";
import { Badge, Card, SectionHeader, Segmented } from "@/components/ui";
import { cn } from "@/lib/utils";

const DRIVE_URL = "https://drive.google.com/drive/folders/1q55RGuou4DdEDBJh6ZE4yyYTdL_DN3nA";

const DRIVE_DOCS = [
  { title: "Master index", note: "How to use the library", url: "https://docs.google.com/document/d/1_ipA2huww7t57f53zo4XnJ7rnXP9fP0YQnkN5ongQXA/edit", kind: "Doc" },
  { title: "Syllabus map (90 chapters)", note: "Marks · minutes · parts", url: "https://docs.google.com/spreadsheets/d/1KLk4KcWtdRp5Bkel3ydYeYlZbCf7AKKZyid6u-LWdv4/edit", kind: "Sheet" },
  { title: "All formula sheets", note: "Every rule, chapter-wise", url: "https://docs.google.com/document/d/1-w6TTgxMImgJGHvoA9NS1tCnL4jI-QsnDKOcga-jJeg/edit", kind: "Doc" },
  { title: "Revision pack", note: "Value points + traps", url: "https://docs.google.com/document/d/12hTp7AZlXr2xp0Jkqt8C7fQLkkYPURUxZV7JFVYkhao/edit", kind: "Doc" },
  { title: "Mock tracker", note: "Log scores, find leaks", url: "https://docs.google.com/spreadsheets/d/1XUSN5c6xn1voGrJwfymSbD2z6ymfwL2lTILRBggbTfo/edit", kind: "Sheet" },
  { title: "Daily study log", note: "Focus minutes + accuracy", url: "https://docs.google.com/spreadsheets/d/1JSgYtCJo7h7cmIOczArm9D8w7YRduZdPgo0V5qWvQl8/edit", kind: "Sheet" },
];

const TYPE_ICON: Record<string, React.ReactNode> = {
  Syllabus: <FileText className="h-3.5 w-3.5" />,
  Textbook: <BookMarked className="h-3.5 w-3.5" />,
  "Sample Paper": <FileText className="h-3.5 w-3.5" />,
  "Marking Scheme": <ShieldCheck className="h-3.5 w-3.5" />,
  "Question Bank": <GraduationCap className="h-3.5 w-3.5" />,
  Video: <PlayCircle className="h-3.5 w-3.5" />,
  Practice: <LibraryBig className="h-3.5 w-3.5" />,
};

export default function ResourcesPage() {
  const { subjects } = useStudent();
  const [scope, setScope] = useState<string>("all");
  const [q, setQ] = useState("");
  const [type, setType] = useState<string>("all");

  const types = useMemo(() => Array.from(new Set(RESOURCES.map((r) => r.type))), []);

  const list = useMemo(() => {
    let rows = scope === "all" ? RESOURCES.filter((r) => r.subject === "GEN" || subjects.includes(r.subject)) : RESOURCES_FOR_SUBJECT(scope);
    if (type !== "all") rows = rows.filter((r) => r.type === type);
    if (q.trim()) {
      const term = q.toLowerCase();
      rows = rows.filter((r) => `${r.title} ${r.org} ${r.note ?? ""}`.toLowerCase().includes(term));
    }
    return rows;
  }, [scope, type, q, subjects]);

  const grouped = list.reduce<Record<string, typeof list>>((acc, r) => {
    const key = r.subject === "GEN" ? "Official portals" : SUBJECT_BY_CODE[r.subject]?.name ?? r.subject;
    acc[key] = [...(acc[key] ?? []), r];
    return acc;
  }, {});

  return (
    <div className="space-y-5">
      <Card className="relative overflow-hidden border-brand/15 bg-gradient-to-br from-brand-soft/60 via-paper to-ochre-soft/30 p-5 sm:p-6">
        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="eyebrow">Verified library</p>
            <h1 className="mt-1.5 font-display text-[28px] font-semibold leading-tight tracking-tight text-ink">Every official source, one click away.</h1>
            <p className="mt-1.5 max-w-xl text-[13px] leading-relaxed text-ink-soft">
              CBSE syllabus PDFs, sample papers with marking schemes, NCERT textbooks and free national learning platforms — no paywalls, no aggregator spam.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <a href="https://cbseacademic.nic.in/SQP_CLASSXII_2026-27.html" target="_blank" rel="noreferrer" className="btn-primary !py-2 text-xs">
                <FileText className="h-3.5 w-3.5" /> CBSE SQP 2026–27
              </a>
              <a href="https://ncert.nic.in/textbook.php" target="_blank" rel="noreferrer" className="btn-secondary !py-2 text-xs">
                <BookMarked className="h-3.5 w-3.5" /> NCERT textbooks
              </a>
              <a href={DRIVE_URL} target="_blank" rel="noreferrer" className="btn-secondary !py-2 text-xs">
                <FolderOpen className="h-3.5 w-3.5" /> Drive study library
              </a>
            </div>
          </div>
          <div className="rounded-2xl border border-line bg-surface/80 px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">In this library</p>
            <p className="mt-1 font-display text-2xl font-semibold text-ink">{RESOURCES.length} sources</p>
            <p className="text-[10.5px] text-muted">9 subjects · 8 portals · 2026–27 aligned</p>
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <SectionHeader
          eyebrow="Your library"
          title="ArthaClass Drive workspace"
          subtitle="Generated from this curriculum and kept in sync by the export script — formulas, revision points, trackers and the full 90-chapter map."
          action={
            <a href={DRIVE_URL} target="_blank" rel="noreferrer" className="btn-secondary !py-1.5 text-[11px]">
              <FolderOpen className="h-3.5 w-3.5" /> Open folder
            </a>
          }
        />
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {DRIVE_DOCS.map((d) => (
            <a
              key={d.title}
              href={d.url}
              target="_blank"
              rel="noreferrer"
              className="group flex items-start justify-between gap-2 rounded-xl border border-line bg-surface px-3 py-2.5 transition hover:border-brand/40 hover:bg-brand-soft/30"
            >
              <span>
                <span className="flex items-center gap-1.5 text-[12px] font-semibold text-ink group-hover:text-brand">
                  {d.title}
                  <ArrowUpRight className="h-3 w-3 opacity-0 transition group-hover:opacity-100" />
                </span>
                <span className="mt-0.5 block text-[10px] text-muted">{d.note}</span>
              </span>
              <Badge tone="muted">{d.kind}</Badge>
            </a>
          ))}
        </div>
      </Card>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input type="search" aria-label="Search the library" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the library…" className="input !py-2.5 pl-9 text-[12.5px]" />
        </div>
        <Segmented
          value={scope}
          onChange={setScope}
          items={[{ id: "all", label: "My subjects" }, ...SUBJECTS.filter((s) => subjects.includes(s.code)).map((s) => ({ id: s.code, label: s.short }))]}
        />
      </div>

      <div className="flex flex-wrap gap-1.5">
        <button onClick={() => setType("all")} className={cn("chip", type === "all" && "border-brand bg-brand-soft text-brand")}>All types</button>
        {types.map((t) => (
          <button key={t} onClick={() => setType(t)} className={cn("chip", type === t && "border-brand bg-brand-soft text-brand")}>
            {TYPE_ICON[t]} {t}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <div className="space-y-5">
          {Object.entries(grouped).map(([group, rows]) => (
            <div key={group}>
              <SectionHeader title={group} eyebrow={`${rows.length} resources`} />
              <div className="mt-2.5 space-y-2">
                {rows.map((r) => (
                  <a
                    key={r.id}
                    href={r.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex items-start gap-3 rounded-xl border border-line bg-surface px-3.5 py-3 transition hover:border-brand/30 hover:shadow-sm"
                  >
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">{TYPE_ICON[r.type] ?? <FileText className="h-3.5 w-3.5" />}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-[12.5px] font-semibold text-ink">{r.title}</p>
                        <Badge tone="muted">{r.type}</Badge>
                        {r.subject === "GEN" && <Badge tone="brand" dot>official</Badge>}
                      </div>
                      <p className="mt-0.5 text-[10.5px] text-muted">{r.org} · {r.session}</p>
                      {r.note && <p className="mt-1 text-[11px] leading-relaxed text-ink-soft">{r.note}</p>}
                    </div>
                    <ArrowUpRight className="mt-1 h-3.5 w-3.5 shrink-0 text-muted transition group-hover:text-brand" />
                  </a>
                ))}
              </div>
            </div>
          ))}
          {list.length === 0 && <p className="rounded-xl border border-dashed border-line px-4 py-10 text-center text-[12px] text-muted">Nothing matches that filter.</p>}
        </div>

        <aside className="space-y-3">
          <Card className="p-4">
            <p className="flex items-center gap-1.5 eyebrow text-brand"><CheckCircle2 className="h-3.5 w-3.5" /> Sourcing standard</p>
            <ul className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-ink-soft">
              <li>• CBSE Academic (official syllabus, SQP, marking schemes)</li>
              <li>• NCERT (textbooks, exemplars, ePathshala)</li>
              <li>• Ministry of Education (DIKSHA, SWAYAM)</li>
              <li>• No third-party PDFs or paywalled dumps</li>
            </ul>
          </Card>
          <Card className="p-4">
            <p className="eyebrow">How to use this</p>
            <ol className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-ink-soft">
              <li><strong>1.</strong> Read the lesson here first — it is already distilled.</li>
              <li><strong>2.</strong> Open the NCERT chapter only for the original language and diagrams.</li>
              <li><strong>3.</strong> Solve the official SQP under time, then mark it with the scheme.</li>
              <li><strong>4.</strong> Log weak chapters in Practice so they resurface.</li>
            </ol>
          </Card>
          <Card className="border-ochre/20 bg-ochre-soft/40 p-4">
            <p className="eyebrow text-ochre">Verify before you trust</p>
            <p className="mt-1 text-[11px] leading-relaxed text-ink-soft">
              CBSE occasionally issues corrigenda. Cross-check the practice questions against the current syllabus PDF linked on each subject page.
            </p>
          </Card>
          <Card className="p-4">
            <p className="eyebrow">Need something else?</p>
            <p className="mt-1 text-[11px] leading-relaxed text-ink-soft">Ask the AI tutor to summarise any source into exam-ready notes.</p>
            <Link href="/tutor" className="btn-dark mt-2 w-full !py-2 text-[11px]">Open tutor <ExternalLink className="h-3 w-3" /></Link>
          </Card>
        </aside>
      </div>
    </div>
  );
}
