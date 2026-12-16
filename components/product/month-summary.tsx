import { cn } from '@/lib/utils'
import { formatMoney, formatNumber } from '@/lib/format'
import { ArrowDownRight, ArrowUpRight } from 'lucide-react'

type Point = { label: string; collected: number; spent: number }

function MiniStat({ label, value, hint, tone = 'default' }: { label: string; value: string; hint: string; tone?: 'default' | 'amber' | 'rose' }) {
  return (
    <div className="rounded-2xl border border-line/70 bg-surface-2/60 p-3.5">
      <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{label}</p>
      <p className={cn('mt-2 truncate text-lg font-semibold tracking-tight tabular-nums', tone === 'amber' ? 'text-warning' : tone === 'rose' ? 'text-danger' : 'text-foreground')}>{value}</p>
      <p className="mt-1 truncate text-[10px] text-muted-foreground">{hint}</p>
    </div>
  )
}

export function MonthSummary({
  period,
  net,
  collected,
  spent,
  outstanding,
  overdue,
  openInvoices,
  clients,
  employees,
  delta,
  cashFlow,
  currency = 'UGX',
}: {
  period: string
  net: number
  collected: number
  spent: number
  outstanding: number
  overdue: number
  openInvoices: number
  clients: number
  employees: number
  delta: number | null
  cashFlow: Point[]
  currency?: string
}) {
  const max = Math.max(...cashFlow.flatMap((point) => [point.collected, point.spent]), 1)
  const DeltaIcon = delta !== null && delta < 0 ? ArrowDownRight : ArrowUpRight

  return (
    <section className="relative overflow-hidden rounded-[1.75rem] border border-line/70 bg-surface text-foreground shadow-soft">
      <div className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-primary/10 blur-3xl dark:bg-primary/20" />
      <div className="pointer-events-none absolute -bottom-44 left-1/3 h-80 w-80 rounded-full bg-success/5 blur-3xl dark:bg-emerald-400/10" />

      <div className="relative grid gap-8 p-6 lg:grid-cols-[1.05fr_0.95fr] lg:p-8">
        <div className="flex flex-col justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">Operating position · {period}</p>
            <div className="mt-4 flex flex-wrap items-end gap-3">
              <p className={cn('text-[clamp(2.5rem,5vw,4.25rem)] font-semibold leading-[0.95] tracking-[-0.055em] tabular-nums', net < 0 ? 'text-danger' : 'text-foreground')}>
                {formatMoney(net, currency, true)}
              </p>
              <span className="mb-1 rounded-full border border-line/70 bg-surface-2 px-2.5 py-1 text-[10px] font-medium text-muted-foreground">Net position</span>
            </div>
            <p className="mt-3 max-w-md text-[13px] leading-6 text-muted-foreground">
              All-time totals, reconciled to Invoices and Expenses.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-line/70 bg-surface-2/60 p-4">
              <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Collected</p>
              <p className="mt-2 text-xl font-semibold tracking-tight tabular-nums text-success">{formatMoney(collected, currency, true)}</p>
              {delta === null ? (
                <p className="mt-1 text-[10px] text-muted-foreground">To date</p>
              ) : (
                <p className={cn('mt-1 flex items-center gap-1 text-[10px]', delta >= 0 ? 'text-success' : 'text-danger')}>
                  <DeltaIcon className="h-3 w-3" />
                  {Math.abs(delta).toLocaleString('en-US', { maximumFractionDigits: 1 })}% vs last month
                </p>
              )}
            </div>
            <div className="rounded-2xl border border-line/70 bg-surface-2/60 p-4">
              <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Spent</p>
              <p className="mt-2 text-xl font-semibold tracking-tight tabular-nums text-foreground">{formatMoney(spent, currency, true)}</p>
              <p className="mt-1 text-[10px] text-muted-foreground">Recorded expenses</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-6">
          <div className="grid grid-cols-2 gap-3">
            <MiniStat label="Outstanding" value={formatMoney(outstanding, currency, true)} hint={`${openInvoices} open invoices`} tone="amber" />
            <MiniStat label="Overdue" value={formatMoney(overdue, currency, true)} hint={overdue ? 'Needs follow-up' : 'Nothing past due'} tone="rose" />
            <MiniStat label="Clients" value={formatNumber(clients)} hint="Customer records" />
            <MiniStat label="Team" value={formatNumber(employees)} hint="Team members" />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Cash flow</p>
              <p className="text-[10px] text-faint">Last 6 months</p>
            </div>
            <div className="mt-3 flex h-24 items-end gap-2">
              {cashFlow.map((point) => (
                <div key={point.label} className="flex flex-1 flex-col items-center gap-1.5">
                  <div className="flex h-20 w-full items-end justify-center gap-0.5">
                    <div
                      className="w-1/2 rounded-t-sm bg-success/85"
                      style={{ height: `${Math.max((point.collected / max) * 100, point.collected ? 4 : 0)}%` }}
                      title={`${point.label} collected ${formatMoney(point.collected, currency, true)}`}
                    />
                    <div
                      className="w-1/2 rounded-t-sm bg-foreground/15"
                      style={{ height: `${Math.max((point.spent / max) * 100, point.spent ? 4 : 0)}%` }}
                      title={`${point.label} spent ${formatMoney(point.spent, currency, true)}`}
                    />
                  </div>
                  <span className="text-[9px] text-muted-foreground">{point.label}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 flex gap-4 text-[10px] text-muted-foreground">
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-success" /> Collected</span>
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-foreground/15" /> Spent</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
