'use client'

import type { ReactNode } from 'react'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import type { DocumentStatus } from '@/lib/finance/types'

const STATUS: Record<string, { label: string; cls: string }> = {
  draft: { label: 'Draft', cls: 'badge-neutral' },
  approved: { label: 'Approved', cls: 'badge-info' },
  partially_paid: { label: 'Part paid', cls: 'badge-info' },
  paid: { label: 'Paid', cls: 'badge-success' },
  overdue: { label: 'Overdue', cls: 'badge-danger' },
  cancelled: { label: 'Cancelled', cls: 'badge-warning' },
}

export function StatusPill({ status }: { status?: DocumentStatus | string | null }) {
  const meta = STATUS[String(status || 'draft')] || STATUS.draft
  return <span className={`badge ${meta.cls}`}>{meta.label}</span>
}

export function Field({
  label,
  children,
  className,
}: {
  label: string
  children: ReactNode
  className?: string
}) {
  return (
    <label className={cn('block', className)}>
      <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</span>
      {children}
    </label>
  )
}

export function BlurDialog({
  open,
  onOpenChange,
  title,
  children,
  footer,
  wide,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        overlayClassName="bg-background/40 backdrop-blur-md"
        className={cn(
          'gap-0 overflow-y-auto border-border/40 bg-background/95 p-0 backdrop-blur-xl max-h-[92vh]',
          wide ? 'max-w-5xl' : 'max-w-3xl'
        )}
      >
        <div className="sticky top-0 z-10 border-b border-border/40 bg-background/85 px-6 py-4 pr-14 backdrop-blur-xl">
          <DialogTitle className="text-base font-semibold tracking-tight">{title}</DialogTitle>
        </div>
        <div className="px-6 py-5">{children}</div>
        {footer ? (
          <div className="sticky bottom-0 border-t border-border/40 bg-background/85 px-6 py-4 backdrop-blur-xl">{footer}</div>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-2 flex items-center justify-between">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{children}</h3>
      {action}
    </div>
  )
}
