'use client'

import { useMemo, useState } from 'react'
import { useQueryState } from 'nuqs'
import { supabase } from '@/lib/supabase'
import { useCompanyQuery } from '@/lib/data/query'
import { useDebouncedValue } from '@/lib/hooks/use-debounced-value'
import { formatMoney, formatDate } from '@/lib/format'
import { PageHeader } from '@/components/product/page-header'
import { MetricCard } from '@/components/product/metric-card'
import { ChartCard } from '@/components/product/chart-card'
import { CashFlowChart } from '@/components/product/charts'
import { DataTable, type DataTableColumn } from '@/components/product/data-table'
import { SearchInput } from '@/components/product/search-input'
import { FilterBar } from '@/components/product/filter-bar'
import { StatusBadge } from '@/components/product/status-badge'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import {
  ArrowDownRight,
  ArrowUpRight,
  Banknote,
  CreditCard,
  Clock,
  Download,
  Landmark,
  RefreshCw,
  Smartphone,
  TriangleAlert,
} from 'lucide-react'

type Payment = {
  id: string
  initiated_at: string
  direction: string
  module: string | null
  payment_method: string | null
  gross_amount: number
  currency: string | null
  status: string
  msisdn: string | null
  description: string | null
  our_reference: string | null
}

const METHOD_ICON: Record<string, any> = {
  cash: Banknote,
  mtn_mobile_money: Smartphone,
  airtel_money: Smartphone,
  jackisa_pay: Landmark,
  visa_mastercard: CreditCard,
  bank_transfer: Landmark,
  internal_transfer: RefreshCw,
}

const METHOD_LABEL: Record<string, string> = {
  cash: 'Cash',
  mtn_mobile_money: 'MTN MoMo',
  airtel_money: 'Airtel Money',
  jackisa_pay: 'Jackisa Pay',
  visa_mastercard: 'Visa / Mastercard',
  bank_transfer: 'Bank transfer',
  internal_transfer: 'Internal',
}

function monthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

export default function PaymentsPage() {
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)
  const [direction, setDirection] = useQueryState('direction', { defaultValue: '' })
  const [status, setStatus] = useQueryState('status', { defaultValue: '' })

  const paymentsQuery = useCompanyQuery(
    ['payments'],
    async ({ companyId }) => {
      const { data, error } = await supabase
        .from('payments')
        .select('id, initiated_at, direction, module, payment_method, gross_amount, currency, status, msisdn, description, our_reference')
        .eq('company_id', companyId)
        .order('initiated_at', { ascending: false })
        .limit(500)
      if (error) throw error
      return (data || []) as Payment[]
    },
    { staleTime: 30_000 }
  )

  const payments = paymentsQuery.data || []

  const filtered = useMemo(() => {
    const query = debouncedSearch.toLowerCase()
    return payments.filter((payment) => {
      const matchesSearch = !query || [payment.description, payment.our_reference, payment.msisdn, payment.module, payment.payment_method]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query))
      const matchesDirection = !direction || payment.direction === direction
      const matchesStatus = !status || payment.status === status
      return matchesSearch && matchesDirection && matchesStatus
    })
  }, [payments, debouncedSearch, direction, status])

  const totals = useMemo(() => {
    const successful = payments.filter((payment) => payment.status === 'success')
    return {
      collected: successful.filter((payment) => payment.direction === 'collection').reduce((sum, payment) => sum + Number(payment.gross_amount || 0), 0),
      disbursed: successful.filter((payment) => payment.direction === 'disbursement').reduce((sum, payment) => sum + Number(payment.gross_amount || 0), 0),
      pending: payments.filter((payment) => ['pending', 'processing'].includes(payment.status)).length,
      failed: payments.filter((payment) => ['failed', 'timed_out'].includes(payment.status)).length,
    }
  }, [payments])

  const chart = useMemo(() => {
    const months = Array.from({ length: 6 }).map((_, index) => {
      const date = new Date()
      date.setDate(1)
      date.setMonth(date.getMonth() - (5 - index))
      return { date, key: monthKey(date), label: date.toLocaleDateString('en-GB', { month: 'short' }), collected: 0, spent: 0 }
    })
    for (const payment of payments) {
      if (payment.status !== 'success') continue
      const key = monthKey(new Date(payment.initiated_at))
      const month = months.find((item) => item.key === key)
      if (!month) continue
      if (payment.direction === 'collection') month.collected += Number(payment.gross_amount || 0)
      else month.spent += Number(payment.gross_amount || 0)
    }
    return months
  }, [payments])

  const exportCsv = () => {
    const headers = ['initiated_at', 'direction', 'module', 'payment_method', 'gross_amount', 'currency', 'status', 'msisdn', 'description', 'our_reference']
    const rows = filtered.map((payment) => headers.map((header) => JSON.stringify((payment as any)[header] ?? '')).join(','))
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `payments-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
    toast.success(`Exported ${filtered.length} payments`)
  }

  const columns: DataTableColumn<Payment>[] = [
    {
      key: 'date',
      header: 'Date',
      width: '140px',
      cell: (payment) => (
        <div>
          <p className="text-[12px] font-medium text-foreground">{formatDate(payment.initiated_at)}</p>
          <p className="text-[10px] text-muted-foreground">{new Date(payment.initiated_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</p>
        </div>
      ),
    },
    {
      key: 'description',
      header: 'Transaction',
      cell: (payment) => {
        const Icon = METHOD_ICON[payment.payment_method || ''] || CreditCard
        return (
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
              <Icon className="h-3.5 w-3.5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[12px] font-medium text-foreground">{payment.description || payment.module || 'Payment'}</p>
              <p className="truncate text-[10px] text-muted-foreground">{METHOD_LABEL[payment.payment_method || ''] || payment.payment_method || '—'} {payment.our_reference ? `· ${payment.our_reference}` : ''}</p>
            </div>
          </div>
        )
      },
    },
    {
      key: 'direction',
      header: 'Direction',
      width: '120px',
      cell: (payment) => (
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium capitalize text-muted-foreground">
          {payment.direction === 'collection' ? <ArrowDownRight className="h-3.5 w-3.5 text-success" /> : <ArrowUpRight className="h-3.5 w-3.5 text-info" />}
          {payment.direction}
        </span>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      width: '140px',
      cell: (payment) => (
        <span className={`font-mono text-[12px] font-medium tabular-nums ${payment.direction === 'collection' ? 'text-success' : 'text-foreground'}`}>
          {payment.direction === 'collection' ? '+' : '−'}{formatMoney(payment.gross_amount, payment.currency || 'UGX')}
        </span>
      ),
    },
    { key: 'status', header: 'Status', align: 'right', width: '110px', cell: (payment) => <StatusBadge status={payment.status} /> },
  ]

  return (
    <div className="mx-auto max-w-[1440px] p-5 sm:p-6 lg:p-8">
      <PageHeader
        eyebrow="Money movement"
        title="Payments"
        meta={
          <>
            <span>Collections and disbursements</span>
            <span className="h-1 w-1 rounded-full bg-faint" />
            <span>{payments.length} transactions</span>
          </>
        }
        actions={
          <>
            <Button variant="outline" size="sm" className="h-9" onClick={() => paymentsQuery.refetch()} disabled={paymentsQuery.isFetching}>
              <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${paymentsQuery.isFetching ? 'animate-spin' : ''}`} /> Refresh
            </Button>
            <Button variant="outline" size="sm" className="h-9" onClick={exportCsv} disabled={!filtered.length}>
              <Download className="mr-1.5 h-3.5 w-3.5" /> Export
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <MetricCard label="Collected" value={formatMoney(totals.collected, 'UGX', true)} icon={ArrowDownRight} tone="success" hint="Successful collections" />
        <MetricCard label="Disbursed" value={formatMoney(totals.disbursed, 'UGX', true)} icon={ArrowUpRight} tone="default" hint="Successful payouts" />
        <MetricCard label="Pending" value={totals.pending} icon={Clock} tone={totals.pending ? 'warning' : 'default'} hint="Awaiting confirmation" />
        <MetricCard label="Failed" value={totals.failed} icon={TriangleAlert} tone={totals.failed ? 'danger' : 'default'} hint="Needs review" />
      </div>

      <ChartCard
        className="mt-4"
        title="Cash movement"
        description="Successful collections and disbursements, last six months"
        empty={chart.every((month) => !month.collected && !month.spent)}
        action={<span className="text-[10px] text-muted-foreground">Live from payments</span>}
      >
        <CashFlowChart data={chart} height={220} />
        <div className="mt-3 flex items-center gap-4 border-t border-line pt-3">
          <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground"><span className="h-2 w-2 rounded-full bg-chart-1" /> Collected</span>
          <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground"><span className="h-2 w-2 rounded-full bg-chart-3" /> Disbursed</span>
        </div>
      </ChartCard>

      <div className="mt-4">
        <DataTable
          data={filtered}
          columns={columns}
          getRowId={(payment) => payment.id}
          loading={paymentsQuery.isLoading}
          error={paymentsQuery.error?.message || null}
          virtualized={filtered.length > 60}
          empty={{
            title: 'No payments found',
            description: payments.length ? 'Try a different search or clear the filters.' : 'Collections and payouts will appear here as they happen.',
            icon: <CreditCard className="h-5 w-5 text-muted-foreground" />,
            action: (direction || status || search) ? <Button variant="outline" size="sm" onClick={() => { setSearch(''); setDirection(null); setStatus(null) }}>Clear filters</Button> : undefined,
          }}
          toolbar={
            <FilterBar
              actions={<span className="text-[11px] text-muted-foreground">{filtered.length} of {payments.length}</span>}
            >
              <SearchInput value={search} onChange={setSearch} placeholder="Search payments" className="w-full sm:w-64" />
              <select className="form-select w-auto" value={direction || ''} onChange={(event) => setDirection(event.target.value || null)} aria-label="Filter by direction">
                <option value="">All directions</option>
                <option value="collection">Collections</option>
                <option value="disbursement">Disbursements</option>
              </select>
              <select className="form-select w-auto" value={status || ''} onChange={(event) => setStatus(event.target.value || null)} aria-label="Filter by status">
                <option value="">All statuses</option>
                <option value="pending">Pending</option>
                <option value="processing">Processing</option>
                <option value="success">Success</option>
                <option value="failed">Failed</option>
                <option value="timed_out">Timed out</option>
                <option value="cancelled">Cancelled</option>
                <option value="refunded">Refunded</option>
              </select>
            </FilterBar>
          }
          mobileCard={(payment) => (
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium">{payment.description || payment.module || 'Payment'}</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">{formatDate(payment.initiated_at)} · {METHOD_LABEL[payment.payment_method || ''] || 'Payment'}</p>
                <div className="mt-1.5"><StatusBadge status={payment.status} /></div>
              </div>
              <span className={`shrink-0 font-mono text-[12px] font-medium tabular-nums ${payment.direction === 'collection' ? 'text-success' : 'text-foreground'}`}>
                {payment.direction === 'collection' ? '+' : '−'}{formatMoney(payment.gross_amount, payment.currency || 'UGX')}
              </span>
            </div>
          )}
        />
      </div>
    </div>
  )
}
