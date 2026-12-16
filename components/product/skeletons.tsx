import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

export function MetricSkeleton({ count = 4, className }: { count?: number; className?: string }) {
  return (
    <div className={cn('grid grid-cols-2 gap-4 lg:grid-cols-4', className)}>
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="rounded-xl border border-line bg-surface p-4">
          <Skeleton className="h-2.5 w-20" />
          <Skeleton className="mt-3 h-7 w-28" />
          <Skeleton className="mt-4 h-3 w-16" />
        </div>
      ))}
    </div>
  )
}

export function TableSkeleton({ rows = 6, columns = 5, className }: { rows?: number; columns?: number; className?: string }) {
  return (
    <div className={cn('overflow-hidden rounded-xl border border-line bg-surface', className)}>
      <div className="flex gap-4 border-b border-line bg-surface-2 px-4 py-3">
        {Array.from({ length: columns }).map((_, index) => <Skeleton key={index} className="h-2.5 flex-1" />)}
      </div>
      {Array.from({ length: rows }).map((_, row) => (
        <div key={row} className="flex gap-4 border-b border-line/70 px-4 py-4 last:border-0">
          {Array.from({ length: columns }).map((_, column) => <Skeleton key={column} className={cn('h-3.5 flex-1', (row + column) % 3 === 0 && 'w-2/3')} />)}
        </div>
      ))}
    </div>
  )
}

export function ChartSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('rounded-xl border border-line bg-surface p-4', className)}>
      <Skeleton className="h-3 w-32" />
      <Skeleton className="mt-2 h-2.5 w-20" />
      <div className="mt-6 flex h-48 items-end gap-2">
        {[35, 55, 42, 70, 58, 82, 64, 90, 72, 84, 68, 78].map((height, index) => (
          <Skeleton key={index} className="flex-1 rounded-t" style={{ height: `${height}%` }} />
        ))}
      </div>
    </div>
  )
}

export function PageSkeleton() {
  return (
    <div className="mx-auto max-w-[1440px] space-y-6 p-6 lg:p-8">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-3 w-32" />
        </div>
        <Skeleton className="h-9 w-28 rounded-lg" />
      </div>
      <MetricSkeleton />
      <ChartSkeleton />
    </div>
  )
}
