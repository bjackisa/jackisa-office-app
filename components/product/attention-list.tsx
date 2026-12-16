import Link from 'next/link'
import { cn } from '@/lib/utils'
import { CheckCircle2, ChevronRight, CircleAlert } from 'lucide-react'

export type AttentionItem = {
  id: string
  label: string
  description?: string
  count?: number | string
  href: string
  tone?: 'warning' | 'danger' | 'info' | 'neutral'
}

const DOT = {
  warning: 'bg-warning',
  danger: 'bg-danger',
  info: 'bg-info',
  neutral: 'bg-faint',
}

export function AttentionList({ items, emptyLabel = 'All clear.' }: { items: AttentionItem[]; emptyLabel?: string }) {
  if (!items.length) {
    return (
      <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
        <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-success-soft text-success">
          <CheckCircle2 className="h-5 w-5" />
        </div>
        <p className="text-sm font-medium">{emptyLabel}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">Nothing needs your attention.</p>
      </div>
    )
  }

  return (
    <ul className="divide-y divide-line/70">
      {items.map((item) => (
        <li key={item.id}>
          <Link href={item.href} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-2">
            <span className={cn('h-2 w-2 shrink-0 rounded-full', DOT[item.tone || 'warning'])} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium text-foreground">{item.label}</p>
              {item.description ? <p className="truncate text-[11px] text-muted-foreground">{item.description}</p> : null}
            </div>
            {typeof item.count !== 'undefined' ? (
              <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold tabular-nums text-muted-foreground">{item.count}</span>
            ) : null}
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-faint" />
          </Link>
        </li>
      ))}
    </ul>
  )
}
