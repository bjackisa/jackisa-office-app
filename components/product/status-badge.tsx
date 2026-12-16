import { cn } from '@/lib/utils'

type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger'

const STATUS: Record<string, { label: string; tone: Tone }> = {
  draft: { label: 'Draft', tone: 'neutral' },
  approved: { label: 'Approved', tone: 'info' },
  partially_paid: { label: 'Part paid', tone: 'info' },
  paid: { label: 'Paid', tone: 'success' },
  overdue: { label: 'Overdue', tone: 'danger' },
  cancelled: { label: 'Cancelled', tone: 'warning' },
  active: { label: 'Active', tone: 'success' },
  inactive: { label: 'Inactive', tone: 'neutral' },
  pending: { label: 'Pending', tone: 'warning' },
  pending_invitation: { label: 'Invited', tone: 'warning' },
  processing: { label: 'Processing', tone: 'info' },
  success: { label: 'Success', tone: 'success' },
  failed: { label: 'Failed', tone: 'danger' },
  timed_out: { label: 'Timed out', tone: 'danger' },
  refunded: { label: 'Refunded', tone: 'warning' },
  suspended: { label: 'Suspended', tone: 'warning' },
  terminated: { label: 'Terminated', tone: 'danger' },
  blocked: { label: 'Blocked', tone: 'danger' },
  open: { label: 'Open', tone: 'info' },
  closed: { label: 'Closed', tone: 'neutral' },
  resolved: { label: 'Resolved', tone: 'success' },
  verified: { label: 'Verified', tone: 'success' },
  unverified: { label: 'Unverified', tone: 'neutral' },
  trial: { label: 'Trial', tone: 'info' },
  expired: { label: 'Expired', tone: 'danger' },
  low: { label: 'Low', tone: 'warning' },
  medium: { label: 'Medium', tone: 'warning' },
  high: { label: 'High', tone: 'danger' },
}

const TONE_CLASS: Record<Tone, string> = {
  neutral: 'border-line bg-muted text-muted-foreground',
  info: 'border-info/15 bg-info-soft text-info',
  success: 'border-success/15 bg-success-soft text-success',
  warning: 'border-warning/15 bg-warning-soft text-warning',
  danger: 'border-danger/15 bg-danger-soft text-danger',
}

const DOT_CLASS: Record<Tone, string> = {
  neutral: 'bg-faint',
  info: 'bg-info',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
}

export function StatusBadge({ status, label, dot = true, className }: { status?: string | null; label?: string; dot?: boolean; className?: string }) {
  const key = String(status || 'draft').toLowerCase()
  const meta = STATUS[key] || { label: label || key.replace(/_/g, ' '), tone: 'neutral' as Tone }
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize', TONE_CLASS[meta.tone], className)}>
      {dot ? <span className={cn('h-1.5 w-1.5 rounded-full', DOT_CLASS[meta.tone])} /> : null}
      {label || meta.label}
    </span>
  )
}
