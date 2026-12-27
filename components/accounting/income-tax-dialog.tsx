'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { FormDialog } from '@/components/product/form-dialog'
import { Field } from '@/components/finance/primitives'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

type TaxResult = {
  gross_income: number
  allowable_expenses: number
  chargeable_income: number
  tax_payable: number
  vat_input: number
  vat_output: number
  net_vat_payable: number
}

const fmt = (n: number | undefined) => `UGX ${new Intl.NumberFormat('en-UG', { maximumFractionDigits: 0 }).format(Number(n || 0))}`

export function IncomeTaxDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [companyId, setCompanyId] = useState<string | null>(null)
  const [periodStart, setPeriodStart] = useState(`${new Date().getFullYear()}-01-01`)
  const [periodEnd, setPeriodEnd] = useState(new Date().toISOString().slice(0, 10))
  const [result, setResult] = useState<TaxResult | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    const load = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) return
      const { data } = await supabase
        .from('company_employees')
        .select('company_id')
        .eq('user_id', session.user.id)
        .eq('status', 'active')
        .limit(1)
        .maybeSingle()
      if (data?.company_id) setCompanyId(data.company_id)
    }
    load()
  }, [open])

  const compute = async () => {
    if (!companyId) return
    setBusy(true)
    setError(null)
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const res = await fetch('/api/reports/income-tax', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}) },
        body: JSON.stringify({ companyId, periodStart, periodEnd }),
      })
      const json = await res.json()
      if (json.ok) setResult(json.data)
      else setError(json.error || 'Could not compute income tax')
    } catch (e: any) {
      setError(e?.message || 'Could not compute income tax')
    } finally {
      setBusy(false)
    }
  }

  const downloadCsv = async () => {
    if (!companyId) return
    const { data: { session } } = await supabase.auth.getSession()
    const res = await fetch('/api/reports/income-tax/csv', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}) },
      body: JSON.stringify({ companyId, periodStart, periodEnd }),
    })
    if (!res.ok) return
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `income-tax-${periodStart}-to-${periodEnd}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Income tax"
      wide
      footer={
        <>
          <Button variant="outline" onClick={downloadCsv} disabled={!companyId}>URA CSV</Button>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-end">
        <Field label="Period start"><Input type="date" value={periodStart} onChange={(e) => setPeriodStart(e.target.value)} /></Field>
        <Field label="Period end"><Input type="date" value={periodEnd} onChange={(e) => setPeriodEnd(e.target.value)} /></Field>
        <Button onClick={compute} disabled={busy || !companyId}>{busy ? 'Computing…' : 'Compute'}</Button>
      </div>
      {error ? <p className="text-xs text-danger">{error}</p> : null}
      {result ? (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Gross income" value={fmt(result.gross_income)} />
            <Stat label="Allowable expenses" value={fmt(result.allowable_expenses)} />
            <Stat label="Chargeable income" value={fmt(result.chargeable_income)} />
            <Stat label="Tax payable" value={fmt(result.tax_payable)} />
            <Stat label="Output VAT" value={fmt(result.vat_output)} />
            <Stat label="Input VAT" value={fmt(result.vat_input)} />
            <Stat label="Net VAT" value={fmt(result.net_vat_payable)} />
          </div>
        </div>
      ) : null}
    </FormDialog>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-line/70 bg-surface-2/60 p-3">
      <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{label}</p>
      <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-foreground">{value}</p>
    </div>
  )
}
