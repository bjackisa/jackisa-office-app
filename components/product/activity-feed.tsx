import Link from 'next/link'
import { cn } from '@/lib/utils'
import { EmptyState } from '@/components/product/empty-state'
import { Activity } from 'lucide-react'

export type ActivityItem = {
  id: string
  title: React.ReactNode
  meta?: React.ReactNode
  time: string
  icon?: React.ReactNode
  href?: string
  tone?: 'default' | 'success' | 'warning' | 'danger' | 'info'
}

const TONE = {
  default: 'bg-muted text-muted-foreground',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  info: 'bg-info-soft text-info',
}

export function ActivityFeed({ items, emptyTitle = 'No activity yet.', compact = false }: { items: ActivityItem[]; emptyTitle?: string; compact?: boolean }) {
  if (!items.length) return <EmptyState compact title={emptyTitle} icon={<Activity className="h-4 w-4" />} />
  return (
    <ol className={cn('relative', compact ? 'space-y-3' : 'space-y-4')}>
      {items.map((item, index) => {
        const content = (
          <div className="flex gap-3">
            <div className="relative flex flex-col items-center">
              <div className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', TONE[item.tone || 'default'])}>
                {item.icon || <Activity className="h-3.5 w-3.5" />}
              </div>
              {index < items.length - 1 ? <span className="mt-1 w-px flex-1 bg-line" /> : null}
            </div>
            <div className="min-w-0 flex-1 pb-1">
              <p className="text-[13px] leading-snug text-foreground">{item.title}</p>
              {item.meta ? <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{item.meta}</p> : null}
              <p className="mt-0.5 text-[10px] text-faint">{item.time}</p>
            </div>
          </div>
        )
        return <li key={item.id}>{item.href ? <Link href={item.href} className="block rounded-lg transition-colors hover:bg-surface-2">{content}</Link> : content}</li>
      })}
    </ol>
  )
}
