import Link from 'next/link'
import { cn } from '@/lib/utils'
import { formatMoney, formatDate, initials } from '@/lib/format'

export function MoneyCell({ value, currency = 'UGX', className, tone }: { value: number | string | null | undefined; currency?: string; className?: string; tone?: 'positive' | 'negative' }) {
  const n = Number(value ?? 0)
  return (
    <span className={cn('font-mono text-[12px] font-medium tabular-nums', tone === 'positive' ? 'text-success' : tone === 'negative' ? 'text-danger' : 'text-foreground', className)}>
      {formatMoney(n, currency)}
    </span>
  )
}

export function DateCell({ value, className }: { value: string | Date | null | undefined; className?: string }) {
  return <span className={cn('text-[12px] text-muted-foreground', className)}>{formatDate(value)}</span>
}

export function UserCell({ name, secondary, avatarUrl, href, className }: { name: string; secondary?: string; avatarUrl?: string | null; href?: string; className?: string }) {
  const body = (
    <div className={cn('flex min-w-0 items-center gap-2.5', className)}>
      {avatarUrl ? (
        <img src={avatarUrl} alt="" className="h-7 w-7 shrink-0 rounded-full object-cover" />
      ) : (
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-semibold text-muted-foreground">{initials(name)}</div>
      )}
      <div className="min-w-0">
        <p className="truncate text-[12px] font-medium text-foreground">{name}</p>
        {secondary ? <p className="truncate text-[10px] text-muted-foreground">{secondary}</p> : null}
      </div>
    </div>
  )
  return href ? <Link href={href} className="block hover:underline">{body}</Link> : body
}
