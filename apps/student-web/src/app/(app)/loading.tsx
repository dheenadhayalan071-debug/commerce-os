import { Skeleton } from "@/components/ui";

export default function AppLoading() {
  return (
    <div className="mx-auto max-w-5xl animate-pulse" aria-busy="true" aria-live="polite">
      <div className="space-y-2">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-3 w-80" />
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-line bg-surface p-4">
            <Skeleton className="h-2.5 w-16" />
            <Skeleton className="mt-2 h-6 w-24" />
            <Skeleton className="mt-2 h-2.5 w-20" />
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-line bg-surface p-5 lg:col-span-2">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="mt-3 h-4 w-3/4" />
          <Skeleton className="mt-2 h-4 w-2/3" />
          <div className="mt-5 space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-5">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="mt-4 h-32 w-full" />
          <Skeleton className="mt-4 h-3 w-2/3" />
        </div>
      </div>
      <span className="sr-only">Loading your workspace</span>
    </div>
  );
}
