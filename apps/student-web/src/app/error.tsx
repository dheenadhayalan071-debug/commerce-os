"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Report to the console only; no user data is included.
    console.error("[artha] route error", error.digest ?? "", error.message);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-5">
      <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-7 text-center shadow-card">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-soft text-rose">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M12 8v5" strokeLinecap="round" />
            <circle cx="12" cy="16.5" r="0.9" fill="currentColor" stroke="none" />
            <path d="M10.3 3.6 2.9 17a2 2 0 0 0 1.7 3h14.8a2 2 0 0 0 1.7-3L13.7 3.6a2 2 0 0 0-3.4 0Z" strokeLinejoin="round" />
          </svg>
        </span>
        <h1 className="mt-4 font-display text-xl font-semibold text-ink">This screen hit a snag</h1>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">
          Your saved progress is safe. Reload this section — if it keeps failing, the rest of the workspace still works.
        </p>
        {error.digest && <p className="mt-2 font-mono text-[10px] text-muted">ref: {error.digest}</p>}
        <div className="mt-5 flex justify-center gap-2">
          <button onClick={reset} className="btn-primary !py-2 text-xs">
            Try again
          </button>
          <Link href="/dashboard" className="btn-secondary !py-2 text-xs">
            Back to dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
