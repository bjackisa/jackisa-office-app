'use client'

import type { ReactNode } from 'react'
import { BlurDialog } from '@/components/finance/primitives'
import { cn } from '@/lib/utils'

export function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  wide,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
}) {
  return (
    <BlurDialog open={open} onOpenChange={onOpenChange} title={title} footer={footer} wide={wide}>
      <div className="space-y-6">
        {description ? <p className="-mt-1 text-xs leading-relaxed text-muted-foreground">{description}</p> : null}
        {children}
      </div>
    </BlurDialog>
  )
}

export function FormSection({
  title,
  description,
  children,
  className,
}: {
  title?: string
  description?: string
  children: ReactNode
  className?: string
}) {
  return (
    <section className={cn('space-y-3', className)}>
      {title || description ? (
        <div>
          {title ? <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{title}</h3> : null}
          {description ? <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground/70">{description}</p> : null}
        </div>
      ) : null}
      {children}
    </section>
  )
}

export function FormGrid({
  children,
  columns = 2,
  className,
}: {
  children: ReactNode
  columns?: 1 | 2 | 3 | 4
  className?: string
}) {
  return (
    <div
      className={cn(
        'grid gap-4 [&_.form-select]:w-full',
        columns === 1 && 'grid-cols-1',
        columns === 2 && 'grid-cols-1 sm:grid-cols-2',
        columns === 3 && 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
        columns === 4 && 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
        className
      )}
    >
      {children}
    </div>
  )
}
