'use client'

import { BadgeCheck, ShieldCheck } from 'lucide-react'
import { cn } from '@/lib/utils'

type VerificationKind = 'individual' | 'company' | 'super_admin'

const BADGE: Record<
  VerificationKind,
  {
    label: string
    title: string
    icon: typeof BadgeCheck
    seal: string
    pill: string
  }
> = {
  individual: {
    label: 'Verified',
    title: 'Verified person',
    icon: BadgeCheck,
    seal: 'bg-[linear-gradient(135deg,#7dd3fc_0%,#3b82f6_55%,#1d4ed8_100%)] text-white shadow-[0_0_0_2px_rgba(59,130,246,.16)]',
    pill: 'border-blue-500/15 bg-blue-500/[0.08] text-blue-700 dark:text-blue-300',
  },
  company: {
    label: 'Verified company',
    title: 'Verified company',
    icon: ShieldCheck,
    seal: 'bg-[linear-gradient(135deg,#fde68a_0%,#f59e0b_55%,#b45309_100%)] text-[#3b2500] shadow-[0_0_0_2px_rgba(245,158,11,.18)]',
    pill: 'border-amber-500/20 bg-amber-400/10 text-amber-700 dark:text-amber-300',
  },
  super_admin: {
    label: 'Super admin',
    title: 'Verified super admin',
    icon: BadgeCheck,
    seal: 'bg-[linear-gradient(135deg,#fef3c7_0%,#fbbf24_45%,#b45309_100%)] text-[#3b2500] shadow-[0_0_0_2px_rgba(251,191,36,.24),0_4px_12px_rgba(180,83,9,.24)]',
    pill: 'border-amber-400/30 bg-[linear-gradient(135deg,rgba(254,243,199,.9),rgba(251,191,36,.18))] text-amber-800 dark:text-amber-200',
  },
}

export function VerificationBadge({
  kind,
  verified,
  showLabel = false,
  className = '',
}: {
  kind: VerificationKind
  verified?: boolean | null
  showLabel?: boolean
  className?: string
}) {
  if (!verified) return null

  const badge = BADGE[kind]
  const Icon = badge.icon

  return (
    <span
      className={cn('inline-flex items-center gap-1.5 align-middle', className)}
      title={badge.title}
      aria-label={badge.title}
    >
      <span className={cn('inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full', badge.seal)}>
        <Icon className="h-2.5 w-2.5" strokeWidth={2.6} />
      </span>
      {showLabel ? (
        <span className={cn('inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold leading-none', badge.pill)}>
          {badge.label}
        </span>
      ) : null}
    </span>
  )
}
