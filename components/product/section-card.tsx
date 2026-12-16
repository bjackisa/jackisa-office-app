import { cn } from '@/lib/utils'

export function SectionCard({
  title,
  description,
  action,
  children,
  className,
  bodyClassName,
  noPadding = false,
}: {
  title?: React.ReactNode
  description?: React.ReactNode
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
  bodyClassName?: string
  noPadding?: boolean
}) {
  return (
    <section className={cn('overflow-hidden rounded-2xl border border-line/60 bg-surface shadow-soft', className)}>
      {title || action ? (
        <div className="flex items-start justify-between gap-3 border-b border-line/60 px-5 py-4">
          <div className="min-w-0">
            {title ? <h2 className="text-[13px] font-semibold tracking-tight text-foreground">{title}</h2> : null}
            {description ? <p className="mt-0.5 text-[11px] text-muted-foreground">{description}</p> : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      ) : null}
      <div className={cn(noPadding ? '' : 'p-5', bodyClassName)}>{children}</div>
    </section>
  )
}
