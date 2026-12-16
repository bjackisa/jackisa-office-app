import Link from 'next/link'
import { cn } from '@/lib/utils'
import { ChevronRight } from 'lucide-react'

export type PageHeaderProps = {
  title: string
  eyebrow?: React.ReactNode
  meta?: React.ReactNode
  breadcrumb?: { label: string; href?: string }[]
  actions?: React.ReactNode
  tabs?: { label: string; href?: string; active?: boolean; count?: number }[]
  className?: string
}

export function PageHeader({ title, eyebrow, meta, breadcrumb, actions, tabs, className }: PageHeaderProps) {
  return (
    <div className={cn('mb-7 border-b border-line/70 pb-5', className)}>
      {breadcrumb?.length ? (
        <nav aria-label="Breadcrumb" className="mb-2 flex items-center gap-1 text-[11px] text-muted-foreground">
          {breadcrumb.map((item, index) => (
            <span key={`${item.label}-${index}`} className="flex items-center gap-1">
              {index > 0 ? <ChevronRight className="h-3 w-3 text-faint" /> : null}
              {item.href ? <Link href={item.href} className="transition-colors hover:text-foreground">{item.label}</Link> : <span>{item.label}</span>}
            </span>
          ))}
        </nav>
      ) : null}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          {eyebrow ? <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">{eyebrow}</p> : null}
          <h1 className="text-[1.75rem] font-semibold leading-[1.1] tracking-[-0.045em] text-foreground sm:text-[2rem]">{title}</h1>
          {meta ? <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">{meta}</div> : null}
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      {tabs?.length ? (
        <div className="mt-5 flex items-center gap-1 overflow-x-auto border-b border-line scrollbar-none">
          {tabs.map((tab) => {
            const className = cn(
              'relative whitespace-nowrap px-3 pb-2.5 pt-1 text-[13px] transition-colors',
              tab.active ? 'font-medium text-foreground' : 'text-muted-foreground hover:text-foreground'
            )
            const content = (
              <>
                {tab.label}
                {typeof tab.count === 'number' ? <span className="ml-1.5 rounded-full bg-muted px-1.5 py-0.5 text-[10px] tabular-nums text-muted-foreground">{tab.count}</span> : null}
                {tab.active ? <span className="absolute inset-x-2 -bottom-px h-[2px] rounded-full bg-primary" /> : null}
              </>
            )
            return tab.href ? <Link key={tab.label} href={tab.href} className={className}>{content}</Link> : <button key={tab.label} type="button" className={className}>{content}</button>
          })}
        </div>
      ) : null}
    </div>
  )
}
