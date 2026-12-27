'use client'

import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { DataTable, type DataTableColumn } from '@/components/product/data-table'
import { StatusBadge } from '@/components/product/status-badge'
import { MoneyCell, DateCell } from '@/components/product/cells'
import { Banknote, FileText, RefreshCw, TrendingUp, Wallet } from 'lucide-react'

type Settlement = {
  id: string
  settlement_ref: string
  order_ref: string
  peer: string
  display_name?: string
  settlement_code?: string
  gross_amount: number
  collected_amount: number
  commission_net?: number
  commission_vat?: number
  commission_amount: number
  payout_amount: number
  status: string
  payout_status: string
  error_text?: string | null
  created_at: string
}

type Totals = { gross: number; collected: number; commission: number; vat: number; payout: number }

async function authedFetch(body: any) {
  const { data: { session } } = await supabase.auth.getSession()
  const res = await fetch('/api/admin/settlements', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session?.access_token || ''}`,
    },
    body: JSON.stringify(body),
  })
  return res.json()
}

function money(value: number) {
  return `UGX ${Math.round(Number(value || 0)).toLocaleString()}`
}


export default function SettlementsPage() {
  const [rows, setRows] = useState<Settlement[]>([])
  const [totals, setTotals] = useState<Totals>({ gross: 0, collected: 0, commission: 0, vat: 0, payout: 0 })
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    const res = await authedFetch({ action: 'summary', from, to })
    if (!res.ok) {
      setError(res.error || 'Could not load settlements')
    } else {
      setRows(res.settlements || [])
      setTotals(res.totals || { gross: 0, collected: 0, commission: 0, vat: 0, payout: 0 })
    }
    setLoading(false)
  }, [from, to])

  useEffect(() => { load() }, [load])

  const generateDocuments = async () => {
    setBusy('docs')
    setError(null)
    setNotice(null)
    const { data: { session } } = await supabase.auth.getSession()
    const res = await fetch('/api/accounting/commission-documents', {
      method: 'POST',
      headers: { Authorization: `Bearer ${session?.access_token || ''}` },
    })
    const json = await res.json().catch(() => ({}))
    if (!json.ok) setError(json.error || 'Could not generate documents')
    else setNotice(`${json.created ?? 0} document${json.created === 1 ? '' : 's'} created, ${json.skipped ?? 0} already on file.`)
    setBusy(null)
  }

  const release = async (row: Settlement) => {
    setBusy(row.id)
    setError(null)
    const res = await authedFetch({ action: 'release', settlement_id: row.id })
    if (!res.ok) setError(res.error || 'Could not release the payout')
    setBusy(null)
    await load()
  }

  const columns: DataTableColumn<Settlement>[] = [
    { key: 'date', header: 'Date', cell: (row) => <DateCell value={row.created_at} /> },
    {
      key: 'website',
      header: 'Website',
      cell: (row) => (
        <div>
          <p className="text-[12px] font-medium text-foreground">{row.display_name || row.peer}</p>
          <p className="font-mono text-[11px] text-muted-foreground">{row.settlement_ref}</p>
        </div>
      ),
    },
    { key: 'order', header: 'Order', cell: (row) => <span className="font-mono text-[11px] text-muted-foreground">{row.order_ref}</span> },
    { key: 'gross', header: 'Gross', align: 'right', cell: (row) => <MoneyCell value={row.gross_amount} currency="UGX" /> },
    { key: 'commission', header: 'Commission', align: 'right', cell: (row) => <MoneyCell value={row.commission_net ?? row.commission_amount} currency="UGX" /> },
    { key: 'vat', header: 'VAT', align: 'right', cell: (row) => <MoneyCell value={row.commission_vat ?? 0} currency="UGX" /> },
    { key: 'payout', header: 'Client payout', align: 'right', cell: (row) => <MoneyCell value={Math.max(0, row.payout_amount)} currency="UGX" /> },
    {
      key: 'status',
      header: 'Status',
      cell: (row) => (
        <div className="space-y-1.5">
          <StatusBadge status={row.status} />
          {row.error_text ? <p className="text-[11px] text-warning">{row.error_text}</p> : null}
          {(row.status === 'held' || row.status === 'failed') && row.payout_amount > 0 ? (
            <Button variant="outline" size="sm" className="h-7" onClick={() => release(row)} disabled={busy !== null}>
              {busy === row.id ? <Spinner className="h-3.5 w-3.5" /> : 'Release payout'}
            </Button>
          ) : null}
        </div>
      ),
    },
  ]

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Banknote className="w-6 h-6 text-primary" /> Commission Settlements
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={generateDocuments} disabled={busy !== null}>
            <FileText className="w-4 h-4 mr-2" /> Generate documents
          </Button>
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className="w-4 h-4 mr-2" /> Refresh
          </Button>
        </div>
      </div>

      {notice ? (
        <div className="mb-4 rounded-lg border border-success/20 bg-success-soft px-3 py-2 text-[12px] text-success">{notice}</div>
      ) : null}

      <div className="grid grid-cols-1 md:grid-cols-5 gap-3 mb-5">
        <Card className="p-4">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Gross collected</p>
          <p className="text-lg font-semibold mt-1">{money(totals.gross)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Net after costs</p>
          <p className="text-lg font-semibold mt-1">{money(totals.collected)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> Commission
          </p>
          <p className="text-lg font-semibold mt-1">{money(totals.commission)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">VAT</p>
          <p className="text-lg font-semibold mt-1">{money(totals.vat)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground flex items-center gap-1">
            <Wallet className="w-3.5 h-3.5" /> Client payouts
          </p>
          <p className="text-lg font-semibold mt-1">{money(totals.payout)}</p>
        </Card>
      </div>

      <Card className="p-4 mb-4 grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
        <div>
          <label className="text-[11px] text-muted-foreground">From</label>
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div>
          <label className="text-[11px] text-muted-foreground">To</label>
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <Button onClick={load} disabled={loading}>
          {loading ? <Spinner className="w-4 h-4" /> : 'Apply'}
        </Button>
      </Card>

      {error && (
        <div className="mb-5 rounded-xl border border-destructive/20 bg-destructive/[0.06] p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      <DataTable
        data={rows}
        columns={columns}
        getRowId={(row: Settlement) => row.id}
        loading={loading}
        density="compact"
        empty={{ title: 'No settlements in this period', description: 'Adjust the date range to see settlements.', icon: <Banknote className="h-5 w-5 text-muted-foreground" /> }}
        mobileCard={(row: Settlement) => (
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[12px] font-medium">{row.display_name || row.peer}</p>
                <p className="font-mono text-[11px] text-muted-foreground">{row.settlement_ref}</p>
              </div>
              <DateCell value={row.created_at} />
            </div>
            <div className="flex items-center justify-between gap-3">
              <StatusBadge status={row.status} />
              <MoneyCell value={Math.max(0, row.payout_amount)} currency="UGX" />
            </div>
            {(row.status === 'held' || row.status === 'failed') && row.payout_amount > 0 ? (
              <Button variant="outline" size="sm" className="h-7" onClick={() => release(row)} disabled={busy !== null}>
                {busy === row.id ? <Spinner className="h-3.5 w-3.5" /> : 'Release payout'}
              </Button>
            ) : null}
          </div>
        )}
      />
    </div>
  )
}
