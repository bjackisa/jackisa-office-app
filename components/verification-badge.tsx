'use client'

import { useId } from 'react'
import { cn } from '@/lib/utils'

type VerificationKind = 'individual' | 'company' | 'super_admin'

// The familiar social-media verified rosette, drawn once and tinted per kind.
const SEAL_PATH =
  'M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.2-2.9-.81-3.91s-2.52-1.27-3.91-.81C14.67 2.63 13.43 1.75 12 1.75s-2.67.88-3.34 2.19c-1.39-.46-2.9-.2-3.91.81s-1.27 2.52-.81 3.91C2.63 9.33 1.75 10.57 1.75 12s.88 2.67 2.19 3.34c-.46 1.39-.2 2.9.81 3.91s2.52 1.27 3.91.81c.67 1.31 1.91 2.19 3.34 2.19s2.67-.88 3.34-2.19c1.39.46 2.9.2 3.91-.81s1.27-2.52.81-3.91c1.31-.67 2.19-1.91 2.19-3.34z'
const CHECK_PATH = 'M7.8 12.4 10.4 15 16.2 8.9'

const BADGE: Record<
  VerificationKind,
  {
    label: string
    title: string
    from: string
    via: string
    to: string
    check: string
    pill: string
    glow: string
  }
> = {
  individual: {
    label: 'Verified',
    title: 'Verified person',
    from: '#7dd3fc',
    via: '#3b82f6',
    to: '#1d4ed8',
    check: '#ffffff',
    pill: 'border-blue-500/20 bg-blue-500/[0.08] text-blue-700 dark:text-blue-300',
    glow: 'drop-shadow-[0_1px_2px_rgba(37,99,235,0.4)]',
  },
  company: {
    label: 'Verified company',
    title: 'Verified company',
    from: '#ffeaa0',
    via: '#f7c948',
    to: '#b8860b',
    check: '#fffdf5',
    pill: 'border-amber-500/25 bg-amber-400/10 text-amber-700 dark:text-amber-300',
    glow: 'drop-shadow-[0_1px_2px_rgba(180,83,9,0.45)]',
  },
  super_admin: {
    label: 'Super admin',
    title: 'Verified super admin',
    from: '#fef3c7',
    via: '#fbbf24',
    to: '#92400e',
    check: '#ffffff',
    pill: 'border-amber-400/30 bg-[linear-gradient(135deg,rgba(254,243,199,.9),rgba(251,191,36,.18))] text-amber-800 dark:text-amber-200',
    glow: 'drop-shadow-[0_1px_2px_rgba(146,64,14,0.45)]',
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
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  if (!verified) return null

  const badge = BADGE[kind]
  const gradientId = `verified-seal-${uid}-${kind}`

  return (
    <span
      className={cn('inline-flex items-center gap-1.5 align-middle', className)}
      title={badge.title}
      aria-label={badge.title}
    >
      <svg
        viewBox="0 0 24 24"
        className={cn('h-[15px] w-[15px] shrink-0', badge.glow)}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradientId} x1="4" y1="2" x2="20" y2="22" gradientUnits="userSpaceOnUse">
            <stop stopColor={badge.from} />
            <stop offset=".55" stopColor={badge.via} />
            <stop offset="1" stopColor={badge.to} />
          </linearGradient>
        </defs>
        <path d={SEAL_PATH} fill={`url(#${gradientId})`} />
        <path d={SEAL_PATH} fill="none" stroke="rgba(255,255,255,.38)" strokeWidth=".6" />
        <path
          d={CHECK_PATH}
          fill="none"
          stroke={badge.check}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showLabel ? (
        <span className={cn('inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold leading-none', badge.pill)}>
          {badge.label}
        </span>
      ) : null}
    </span>
  )
}
