import { cn } from '@/lib/utils'
import { formatMoney, formatNumber } from '@/lib/format'
import { ArrowDownRight, ArrowUpRight } from 'lucide-react'

type Point = { label: string; collected: number; spent: number }

function MiniStat({ label, value, hint, tone = 'default' }: { label: string; value: string; hint: string; tone?: 'default' | 'amber' | 'rose' }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.055] p-3.5">
      <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/40">{label}</p>
      <p className={cn('mt-2 truncate text-lg font-semibold tracking-tight tabular-nums', tone === 'amber' ? 'text-amber-300' : tone === 'rose' ? 'text-rose-300' : 'text-white')}>{value}</p>
      <p className="mt-1 truncate text-[10px] text-white/40">{hint}</p>
    </div>
  )
}

export function MonthSummary({
  month,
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
  month: string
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
    <section className="relative overflow-hidden rounded-[1.75rem] bg-[hsl(222_38%_9%)] text-white shadow-float">
      <div className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-primary/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-44 left-1/3 h-80 w-80 rounded-full bg-emerald-400/10 blur-3xl" />

      <div className="relative grid gap-8 p-6 lg:grid-cols-[1.05fr_0.95fr] lg:p-8">
        <div className="flex flex-col justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white/45">This month · {month}</p>
            <div className="mt-4 flex flex-wrap items-end gap-3">
              <p className={cn('text-[clamp(2.5rem,5vw,4.25rem)] font-semibold leading-[0.95] tracking-[-0.055em] tabular-nums', net < 0 ? 'text-rose-300' : 'text-white')}>
                {formatMoney(net, currency, true)}
              </p>
              <span className="mb-1 rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[10px] font-medium text-white/70">Net cash</span>
            </div>
            <p className="mt-3 max-w-md text-[13px] leading-6 text-white/55">
              Collected minus expenses for the current month, reconciled to invoice receipts and approved credit notes.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.055] p-4">
              <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/40">Collected</p>
              <p className="mt-2 text-xl font-semibold tracking-tight tabular-nums text-emerald-300">{formatMoney(collected, currency, true)}</p>
              {delta === null ? (
                <p className="mt-1 text-[10px] text-white/40">No prior month</p>
              ) : (
                <p className={cn('mt-1 flex items-center gap-1 text-[10px]', delta >= 0 ? 'text-emerald-300/80' : 'text-rose-300/80')}>
                  <DeltaIcon className="h-3 w-3" />
                  {Math.abs(delta).toLocaleString('en-US', { maximumFractionDigits: 1 })}% vs last month
                </p>
              )}
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.055] p-4">
              <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/40">Spent</p>
              <p className="mt-2 text-xl font-semibold tracking-tight tabular-nums text-white">{formatMoney(spent, currency, true)}</p>
              <p className="mt-1 text-[10px] text-white/40">Expenses this month</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-6">
          <div className="grid grid-cols-2 gap-3">
            <MiniStat label="Outstanding" value={formatMoney(outstanding, currency, true)} hint={`${openInvoices} open invoices`} tone="amber" />
            <MiniStat label="Overdue" value={formatMoney(overdue, currency, true)} hint={overdue ? 'Needs follow-up' : 'Nothing past due'} tone="rose" />
            <MiniStat label="Clients" value={formatNumber(clients)} hint="Active customers" />
            <MiniStat label="Team" value={formatNumber(employees)} hint="Active members" />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/40">Cash flow</p>
              <p className="text-[10px] text-white/35">Last 6 months</p>
            </div>
            <div className="mt-3 flex h-24 items-end gap-2">
              {cashFlow.map((point) => (
                <div key={point.label} className="flex flex-1 flex-col items-center gap-1.5">
                  <div className="flex h-20 w-full items-end justify-center gap-0.5">
                    <div
                      className="w-1/2 rounded-t-sm bg-emerald-400/85"
                      style={{ height: `${Math.max((point.collected / max) * 100, point.collected ? 4 : 0)}%` }}
                      title={`${point.label} collected ${formatMoney(point.collected, currency, true)}`}
                    />
                    <div
                      className="w-1/2 rounded-t-sm bg-white/20"
                      style={{ height: `${Math.max((point.spent / max) * 100, point.spent ? 4 : 0)}%` }}
                      title={`${point.label} spent ${formatMoney(point.spent, currency, true)}`}
                    />
                  </div>
                  <span className="text-[9px] text-white/40">{point.label}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 flex gap-4 text-[10px] text-white/45">
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Collected</span>
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-white/20" /> Spent</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
