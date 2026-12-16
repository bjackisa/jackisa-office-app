import Link from 'next/link'
import { cn } from '@/lib/utils'
import { StatusBadge } from '@/components/product/status-badge'

export type HealthItem = {
  id: string
  label: string
  value?: React.ReactNode
  status?: string
  statusLabel?: string
  progress?: number
  href?: string
}

export function HealthList({ items }: { items: HealthItem[] }) {
  return (
    <ul className="divide-y divide-line/70">
      {items.map((item) => {
        const content = (
          <div className="flex items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-medium text-foreground">{item.label}</p>
              {typeof item.progress === 'number' ? (
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn('h-full rounded-full transition-all', item.progress >= 90 ? 'bg-danger' : item.progress >= 70 ? 'bg-warning' : 'bg-primary')}
                    style={{ width: `${Math.min(Math.max(item.progress, 0), 100)}%` }}
                  />
                </div>
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {item.value ? <span className="text-[11px] font-medium tabular-nums text-muted-foreground">{item.value}</span> : null}
              {item.status ? <StatusBadge status={item.status} label={item.statusLabel} dot={false} /> : null}
            </div>
          </div>
        )
        return <li key={item.id}>{item.href ? <Link href={item.href} className="block transition-colors hover:bg-surface-2">{content}</Link> : content}</li>
      })}
    </ul>
  )
}
