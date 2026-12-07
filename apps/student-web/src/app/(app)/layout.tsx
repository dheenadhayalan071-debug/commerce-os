"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import AppShell from "@/components/shell/AppShell";
import { useStudent } from "@/lib/store";

/**
 * The auth gate runs here, in the client, on purpose.
 *
 * `next/middleware` compiles to an Edge Function, and this repo deploys through Vercel
 * *services* (`vercel.json`), which rejects Edge output: "EDGE_RUNTIME_UNSUPPORTED_IN_SERVICES".
 * Shipping the middleware turned every preview and production build red, so the gate lives
 * where it already worked — a redirect from the shell once the store resolves `anon`.
 *
 * Trade-off: an unauthenticated visitor sees the splash for one tick instead of a 307.
 * Data stays safe either way: every row is fetched from Supabase under RLS, and the
 * session cookie is never trusted for authorization by the client.
 *
 * Revisit when `apps/student-web` becomes a standalone Next.js project (P2): that restores
 * middleware support and lets the shell be server-gated.
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { status } = useStudent();
  const router = useRouter();

  useEffect(() => {
    if (status === "anon") router.replace("/");
  }, [status, router]);

  if (status !== "ready") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper">
        <div className="flex flex-col items-center gap-3">
          <span className="relative flex h-11 w-11 animate-pulse items-center justify-center rounded-xl bg-brand text-paper">
            <span className="font-display text-xl font-semibold leading-none">A</span>
          </span>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">Opening your workspace</p>
        </div>
      </div>
    );
  }

  return <AppShell>{children}</AppShell>;
}
