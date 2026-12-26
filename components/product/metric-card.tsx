import Link from 'next/link'
import { cn } from '@/lib/utils'
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { formatMoney } from '@/lib/format'

export type MetricCardProps = {
  label: string
  /** Fallback display value (used when amount/currency not provided) */
  value?: React.ReactNode
  /** Raw numeric amount for mobile-optimized currency display */
  amount?: number
  /** Currency code shown as tiny label on mobile (e.g. 'UGX') */
  currency?: string
  delta?: { value: number; direction?: 'up' | 'down' | 'flat'; label?: string }
  trend?: number[]
  icon?: LucideIcon
  href?: string
  hint?: React.ReactNode
  tone?: 'default' | 'success' | 'warning' | 'danger'
  className?: string
}

const TONE = {
  default: 'text-foreground',
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
}

function Sparkline({ values, tone = 'default' }: { values: number[]; tone?: MetricCardProps['tone'] }) {
  if (!values.length) return null
  const width = 88
  const height = 28
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const points = values
    .map((value, index) => {
      const x = (index / Math.max(values.length - 1, 1)) * width
      const y = height - ((value - min) / span) * (height - 4) - 2
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
  const stroke = tone === 'danger' ? 'hsl(var(--danger))' : tone === 'warning' ? 'hsl(var(--warning))' : tone === 'success' ? 'hsl(var(--success))' : 'hsl(var(--primary))'
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden className="overflow-visible">
      <polyline points={points} fill="none" stroke={stroke} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function MetricCard({ label, value, amount, currency, delta, trend, icon: Icon, href, hint, tone = 'default', className }: MetricCardProps) {
  const DeltaIcon = delta?.direction === 'down' ? ArrowDownRight : delta?.direction === 'flat' ? Minus : ArrowUpRight
  const isMoney = Boolean(currency) && typeof amount === 'number'
  // Desktop: full formatted value with currency symbol (unchanged look)
  const desktopValue = isMoney ? formatMoney(amount, currency, true) : value
  // Mobile: amount only without symbol, currency shown as tiny label above
  const mobileAmount = isMoney ? formatMoney(amount, currency, true).replace(/^[A-Z]{3}\s*/, '') : value
  const body = (
    <div className={cn('group relative flex h-full flex-col justify-between rounded-2xl border border-line/60 bg-surface p-5 shadow-soft transition-all hover:-translate-y-0.5 hover:border-line-strong hover:shadow-elevated', href && 'cursor-pointer', className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{label}</p>
          {isMoney ? (
            <>
              {/* Desktop: full value with currency symbol (hidden on mobile) */}
              <p className={cn('mt-2 truncate hidden sm:block text-[26px] font-semibold leading-none tracking-[-0.035em] tabular-nums', TONE[tone])}>{desktopValue}</p>
              {/* Mobile: tiny currency label above amount without symbol */}
              <p className="mt-2 truncate text-[8px] sm:hidden uppercase tracking-wider text-muted-foreground/70">{currency}</p>
              <p className="mt-0.5 truncate text-[20px] sm:hidden font-semibold leading-none tracking-[-0.035em] tabular-nums">{mobileAmount}</p>
            </>
          ) : (
            <p className={cn('mt-2 truncate text-[26px] font-semibold leading-none tracking-[-0.035em] tabular-nums', TONE[tone])}>{desktopValue}</p>
          )}
        </div>
        {Icon ? (
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-2 text-muted-foreground ring-1 ring-line/60">
            <Icon className="h-4 w-4" />
          </div>
        ) : null}
      </div>
      <div className="mt-3 flex items-end justify-between gap-3">
        <div className="min-w-0">
          {delta ? (
            <p className={cn('flex items-center gap-1 text-[11px] font-medium', delta.direction === 'down' ? 'text-danger' : delta.direction === 'flat' ? 'text-muted-foreground' : 'text-success')}>
              <DeltaIcon className="h-3 w-3" />
              {Math.abs(delta.value).toLocaleString('en-US', { maximumFractionDigits: 1 })}%
              {delta.label ? <span className="font-normal text-muted-foreground">{delta.label}</span> : null}
            </p>
          ) : hint ? <div className="text-[11px] text-muted-foreground">{hint}</div> : null}
        </div>
        {trend?.length ? <Sparkline values={trend} tone={tone} /> : null}
      </div>
    </div>
  )

  return href ? <Link href={href} className="block h-full">{body}</Link> : body
}
