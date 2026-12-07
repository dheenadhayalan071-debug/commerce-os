"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import AppShell from "@/components/shell/AppShell";
import { useStudent } from "@/lib/store";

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
