export function formatMoney(value: number | string | null | undefined, currency = 'UGX', compact = false): string {
  const n = typeof value === 'number' ? value : Number(String(value ?? '').replace(/[^\d.-]/g, ''))
  const safe = Number.isFinite(n) ? n : 0
  if (compact && Math.abs(safe) >= 1_000_000) {
    return `${currency} ${(safe / 1_000_000).toLocaleString('en-US', { maximumFractionDigits: 1 })}M`
  }
  if (compact && Math.abs(safe) >= 1_000) {
    return `${currency} ${(safe / 1_000).toLocaleString('en-US', { maximumFractionDigits: 1 })}K`
  }
  return `${currency} ${safe.toLocaleString('en-US', { maximumFractionDigits: 0 })}`
}

export function formatNumber(value: number | string | null | undefined, compact = false): string {
  const n = typeof value === 'number' ? value : Number(value ?? 0)
  const safe = Number.isFinite(n) ? n : 0
  if (compact && Math.abs(safe) >= 1_000_000) {
    return `${(safe / 1_000_000).toLocaleString('en-US', { maximumFractionDigits: 1 })}M`
  }
  if (compact && Math.abs(safe) >= 1_000) {
    return `${(safe / 1_000).toLocaleString('en-US', { maximumFractionDigits: 1 })}K`
  }
  return safe.toLocaleString('en-US')
}

export function formatDate(value: string | Date | null | undefined, style: 'short' | 'long' | 'month' = 'short'): string {
  if (!value) return '—'
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  if (style === 'long') {
    return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })
  }
  if (style === 'month') {
    return date.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
  }
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function formatRelativeTime(value: string | Date | null | undefined): string {
  if (!value) return '—'
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  const diff = Date.now() - date.getTime()
  const mins = Math.floor(diff / 60_000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return formatDate(date)
}

export function formatPercent(value: number | null | undefined, digits = 1): string {
  const n = Number(value ?? 0)
  return `${(Number.isFinite(n) ? n : 0).toFixed(digits)}%`
}

export function initials(name?: string | null): string {
  return (
    String(name || '')
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'U'
  )
}
