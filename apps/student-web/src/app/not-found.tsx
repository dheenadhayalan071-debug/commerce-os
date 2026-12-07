import Link from "next/link";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-paper px-5">
      <div className="w-full max-w-md text-center">
        <p className="eyebrow">404</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink">This page isn&apos;t on the syllabus</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">
          The link may be stale, or the chapter moved. Everything you need is one click away.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link href="/dashboard" className="btn-primary !py-2.5 text-xs">
            Go to dashboard
          </Link>
          <Link href="/learn" className="btn-secondary !py-2.5 text-xs">
            Browse chapters
          </Link>
          <Link href="/roadmap" className="btn-ghost !py-2.5 text-xs">
            Open roadmap
          </Link>
        </div>
      </div>
    </div>
  );
}
