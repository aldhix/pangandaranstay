export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-md bg-surface-2 ${className}`} />
}

export function SkeletonKartu() {
  return (
    <div data-testid="skeleton-kartu">
      <Skeleton className="aspect-[4/3] rounded-xl" />
      <div className="mt-3 space-y-2 px-0.5">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-4 w-2/5" />
      </div>
    </div>
  )
}
