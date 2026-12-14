'use client'

import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { Banknote, RefreshCw, TrendingUp, Wallet } from 'lucide-react'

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

const STATUS_STYLE: Record<string, string> = {
  paid: 'text-emerald-600',
  payout_processing: 'text-blue-600',
  pending: 'text-amber-600',
  held: 'text-amber-600',
  receivable: 'text-slate-600',
  failed: 'text-destructive',
  cancelled: 'text-muted-foreground',
}

export default function SettlementsPage() {
  const [rows, setRows] = useState<Settlement[]>([])
  const [totals, setTotals] = useState<Totals>({ gross: 0, collected: 0, commission: 0, vat: 0, payout: 0 })
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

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

  const release = async (row: Settlement) => {
    setBusy(row.id)
    setError(null)
    const res = await authedFetch({ action: 'release', settlement_id: row.id })
    if (!res.ok) setError(res.error || 'Could not release the payout')
    setBusy(null)
    await load()
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Banknote className="w-6 h-6 text-primary" /> Commission Settlements
          </h1>
        </div>
        <Button variant="outline" size="sm" onClick={load} disabled={loading}>
          <RefreshCw className="w-4 h-4 mr-2" /> Refresh
        </Button>
      </div>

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

      <Card className="overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20"><Spinner /></div>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            No settlements in this period.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Website</th>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3 text-right">Gross</th>
                  <th className="px-4 py-3 text-right">Commission</th>
                  <th className="px-4 py-3 text-right">VAT</th>
                  <th className="px-4 py-3 text-right">Client payout</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                      {new Date(row.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-foreground">{row.display_name || row.peer}</p>
                      <p className="text-[11px] text-muted-foreground font-mono">{row.settlement_ref}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{row.order_ref}</td>
                    <td className="px-4 py-3 text-right">{money(row.gross_amount)}</td>
                    <td className="px-4 py-3 text-right">{money(row.commission_net ?? row.commission_amount)}</td>
                    <td className="px-4 py-3 text-right">{money(row.commission_vat ?? 0)}</td>
                    <td className="px-4 py-3 text-right">{money(Math.max(0, row.payout_amount))}</td>
                    <td className="px-4 py-3">
                      <span className={STATUS_STYLE[row.status] || 'text-muted-foreground'}>
                        {row.status.replaceAll('_', ' ')}
                      </span>
                      {row.error_text && <p className="text-[11px] text-amber-600 mt-1">{row.error_text}</p>}
                      {(row.status === 'held' || row.status === 'failed') && row.payout_amount > 0 && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="mt-2"
                          onClick={() => release(row)}
                          disabled={busy !== null}
                        >
                          {busy === row.id ? <Spinner className="w-3.5 h-3.5" /> : 'Release payout'}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
