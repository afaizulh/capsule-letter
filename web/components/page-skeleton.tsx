export function PageSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-live="polite">
      <div className="space-y-3">
        <div className="h-3 w-24 animate-pulse rounded-full bg-neutral-200" />
        <div className="h-8 w-64 max-w-full animate-pulse rounded-xl bg-neutral-200" />
        <div className="h-3 w-80 max-w-full animate-pulse rounded-full bg-neutral-200" />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div key={item} className="card flex items-center gap-4 p-5">
            <div className="h-11 w-11 animate-pulse rounded-xl bg-neutral-200" />
            <div className="flex-1 space-y-2">
              <div className="h-5 w-12 animate-pulse rounded bg-neutral-200" />
              <div className="h-3 w-20 animate-pulse rounded-full bg-neutral-200" />
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((item) => (
          <div key={item} className="card space-y-4 p-5">
            <div className="h-4 w-20 animate-pulse rounded-full bg-neutral-200" />
            <div className="space-y-2">
              <div className="h-5 w-3/4 animate-pulse rounded bg-neutral-200" />
              <div className="h-4 w-full animate-pulse rounded bg-neutral-200" />
              <div className="h-4 w-5/6 animate-pulse rounded bg-neutral-200" />
            </div>
            <div className="h-3 w-24 animate-pulse rounded-full bg-neutral-200" />
          </div>
        ))}
      </div>
    </div>
  );
}
