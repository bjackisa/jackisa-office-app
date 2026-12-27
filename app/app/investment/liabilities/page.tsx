'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { getSessionContext } from '@/lib/company-context'
import { Card } from '@/components/ui/card'
import { FormDialog, FormGrid, FormSection } from '@/components/product/form-dialog'
import { Field } from '@/components/finance/primitives'
import { DataTable, type DataTableColumn } from '@/components/product/data-table'
import { StatusBadge } from '@/components/product/status-badge'
import { MoneyCell, DateCell } from '@/components/product/cells'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  AlertTriangle,
  Plus,
  RefreshCw,
  DollarSign,
  TrendingDown,
  Calendar,
  Percent,
  CheckCircle,
} from 'lucide-react'


export default function LiabilitiesPage() {
  const [fund, setFund] = useState<any>(null)
  const [liabilities, setLiabilities] = useState<any[]>([])
  const [repayments, setRepayments] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [showRepayForm, setShowRepayForm] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [form, setForm] = useState({ liability_name: '', lender: '', principal: '', annual_interest_rate: '', start_date: new Date().toISOString().split('T')[0], maturity_date: '' })
  const [repayForm, setRepayForm] = useState({ total_amount: '' })

  useEffect(() => { loadData() }, [])

  const loadData = async () => {
    const ctx = await getSessionContext()
    if (!ctx?.companyId) { setLoading(false); return }
    setUserId(ctx.userId)

    const { data: fundData } = await supabase
      .from('workspace_funds').select('*').eq('company_id', ctx.companyId).maybeSingle()
    if (!fundData) { setLoading(false); return }
    setFund(fundData)

    const [liabRes, repRes] = await Promise.all([
      supabase.from('fund_liabilities').select('*').eq('fund_id', fundData.id).order('created_at', { ascending: false }),
      supabase.from('liability_repayments').select('*, fund_liabilities(liability_name)').order('repayment_date', { ascending: false }).limit(30),
    ])

    setLiabilities(liabRes.data || [])
    setRepayments(repRes.data?.filter((r: any) => liabRes.data?.some((l: any) => l.id === r.liability_id)) || [])
    setLoading(false)
  }

  const createLiability = async () => {
    if (!fund || !form.liability_name || !form.principal || !form.annual_interest_rate) return
    const rate = Number(form.annual_interest_rate) / 100
    const dailyRate = Math.pow(1 + rate, 1 / 365) - 1

    await supabase.from('fund_liabilities').insert({
      fund_id: fund.id,
      liability_name: form.liability_name,
      lender: form.lender || null,
      principal: Number(form.principal),
      outstanding_balance: Number(form.principal),
      annual_interest_rate: rate,
      daily_rate: dailyRate,
      start_date: form.start_date,
      maturity_date: form.maturity_date || null,
    })

    setForm({ liability_name: '', lender: '', principal: '', annual_interest_rate: '', start_date: new Date().toISOString().split('T')[0], maturity_date: '' })
    setShowForm(false)
    await loadData()
  }

  const recordRepayment = async (liabilityId: string) => {
    const amount = Number(repayForm.total_amount)
    if (!amount || amount <= 0) return

    const liability = liabilities.find(l => l.id === liabilityId)
    if (!liability) return

    const interestPortion = Math.min(amount, Number(liability.accrued_interest || 0))
    const principalPortion = amount - interestPortion
    const balanceAfter = Math.max(0, Number(liability.outstanding_balance) - principalPortion)

    await supabase.from('liability_repayments').insert({
      liability_id: liabilityId,
      total_amount: amount,
      interest_portion: interestPortion,
      principal_portion: principalPortion,
      balance_after: balanceAfter,
      recorded_by: userId,
    })

    const updates: any = {
      outstanding_balance: balanceAfter,
      accrued_interest: Math.max(0, Number(liability.accrued_interest || 0) - interestPortion),
      updated_at: new Date().toISOString(),
    }
    if (balanceAfter <= 0) updates.status = 'repaid'

    await supabase.from('fund_liabilities').update(updates).eq('id', liabilityId)
    setRepayForm({ total_amount: '' })
    setShowRepayForm(null)
    await loadData()
  }

  const totalOutstanding = liabilities.filter(l => l.status === 'active').reduce((s, l) => s + Number(l.outstanding_balance || 0), 0)
  const totalAccrued = liabilities.filter(l => l.status === 'active').reduce((s, l) => s + Number(l.accrued_interest || 0), 0)
  const totalLiability = totalOutstanding + totalAccrued
  const leverageRatio = fund?.total_assets && fund.total_assets > 0 ? totalLiability / fund.total_assets : 0

  const columns: DataTableColumn<any>[] = [
    { key: 'loan', header: 'Loan', cell: (l) => <span className="text-[12px] font-medium text-foreground">{l.liability_name}</span> },
    { key: 'lender', header: 'Lender', cell: (l) => <span className="text-[12px] text-muted-foreground">{l.lender || '—'}</span> },
    { key: 'principal', header: 'Principal', align: 'right', cell: (l) => <MoneyCell value={l.principal || 0} currency={fund?.currency || 'UGX'} /> },
    { key: 'outstanding', header: 'Outstanding', align: 'right', cell: (l) => <MoneyCell value={l.outstanding_balance || 0} currency={fund?.currency || 'UGX'} tone="negative" /> },
    { key: 'accrued', header: 'Accrued int.', align: 'right', cell: (l) => <MoneyCell value={l.accrued_interest || 0} currency={fund?.currency || 'UGX'} /> },
    { key: 'rate', header: 'Rate', cell: (l) => <span className="font-mono text-[11px] text-muted-foreground">{((l.annual_interest_rate || 0) * 100).toFixed(1)}%</span> },
    { key: 'status', header: 'Status', cell: (l) => <StatusBadge status={l.status} /> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      cell: (l) =>
        l.status === 'active' ? (
          showRepayForm === l.id ? (
            <div className="flex items-center justify-end gap-1">
              <Input type="number" placeholder="Amount" className="h-8 w-24 text-xs" value={repayForm.total_amount} onChange={(e) => setRepayForm({ total_amount: e.target.value })} />
              <Button size="sm" onClick={() => recordRepayment(l.id)}>Pay</Button>
              <Button size="sm" variant="outline" onClick={() => setShowRepayForm(null)}>×</Button>
            </div>
          ) : (
            <Button size="sm" variant="outline" onClick={() => setShowRepayForm(l.id)}>Repay</Button>
          )
        ) : null,
    },
  ]

  const repaymentColumns: DataTableColumn<any>[] = [
    { key: 'loan', header: 'Loan', cell: (r) => <span className="text-[12px] font-medium text-foreground">{r.fund_liabilities?.liability_name || '—'}</span> },
    { key: 'date', header: 'Date', cell: (r) => <DateCell value={r.repayment_date} /> },
    { key: 'total', header: 'Total', align: 'right', cell: (r) => <MoneyCell value={r.total_amount || 0} currency={fund?.currency || 'UGX'} /> },
    { key: 'interest', header: 'Interest', align: 'right', cell: (r) => <MoneyCell value={r.interest_portion || 0} currency={fund?.currency || 'UGX'} /> },
    { key: 'principal', header: 'Principal', align: 'right', cell: (r) => <MoneyCell value={r.principal_portion || 0} currency={fund?.currency || 'UGX'} /> },
    { key: 'balance', header: 'Balance after', align: 'right', cell: (r) => <MoneyCell value={r.balance_after || 0} currency={fund?.currency || 'UGX'} /> },
  ]

  if (loading) {
    return (
      <div className="p-6 lg:p-8 max-w-[1400px] mx-auto animate-fade-in">
        <div className="flex items-center justify-center py-20"><RefreshCw className="w-5 h-5 animate-spin text-muted-foreground/40" /></div>
      </div>
    )
  }

  return (
    <div className="p-6 lg:p-8 max-w-[1400px] mx-auto animate-fade-in space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Fund Liabilities</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Loans, daily interest accrual, and repayment tracking</p>
        </div>
        <Button size="sm" onClick={() => setShowForm(!showForm)}><Plus className="w-4 h-4 mr-1.5" />Add Loan</Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 stagger-children">
        {[
          { label: 'Outstanding Principal', value: `${fund?.currency || 'UGX'} ${totalOutstanding.toLocaleString()}`, icon: DollarSign, color: 'text-red-600', bg: 'bg-red-50' },
          { label: 'Accrued Interest', value: `${fund?.currency || 'UGX'} ${totalAccrued.toLocaleString()}`, icon: Percent, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'Total Liability', value: `${fund?.currency || 'UGX'} ${totalLiability.toLocaleString()}`, icon: TrendingDown, color: 'text-rose-600', bg: 'bg-rose-50' },
          { label: 'Leverage Ratio', value: `${(leverageRatio * 100).toFixed(1)}%`, icon: AlertTriangle, color: leverageRatio > 0.6 ? 'text-red-600' : 'text-blue-600', bg: leverageRatio > 0.6 ? 'bg-red-50' : 'bg-blue-50' },
        ].map(s => (
          <Card key={s.label} className="stat-card p-4">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-xl ${s.bg}`}><s.icon className={`w-4 h-4 ${s.color}`} /></div>
              <div>
                <p className="text-lg font-bold text-foreground tracking-tight">{s.value}</p>
                <p className="text-[10px] text-muted-foreground/60 uppercase tracking-wider">{s.label}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <FormDialog
        open={showForm}
        onOpenChange={setShowForm}
        title="Add loan or liability"
        description="Interest accrues daily using the compound formula."
        footer={
          <>
            <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button onClick={createLiability} disabled={!form.liability_name || !form.principal || !form.annual_interest_rate}>Create loan</Button>
          </>
        }
      >
        <FormSection title="Loan">
          <FormGrid columns={2}>
            <Field label="Loan name">
              <Input placeholder="e.g. Working capital loan" value={form.liability_name} onChange={(e) => setForm({ ...form, liability_name: e.target.value })} />
            </Field>
            <Field label="Lender">
              <Input placeholder="Bank or person" value={form.lender} onChange={(e) => setForm({ ...form, lender: e.target.value })} />
            </Field>
            <Field label="Principal amount">
              <Input type="number" min={0} placeholder="0" value={form.principal} onChange={(e) => setForm({ ...form, principal: e.target.value })} />
            </Field>
            <Field label="Annual rate %">
              <Input type="number" min={0} step={0.01} placeholder="0" value={form.annual_interest_rate} onChange={(e) => setForm({ ...form, annual_interest_rate: e.target.value })} />
            </Field>
          </FormGrid>
        </FormSection>
        <FormSection title="Schedule">
          <FormGrid columns={2}>
            <Field label="Start date">
              <Input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
            </Field>
            <Field label="Maturity date">
              <Input type="date" value={form.maturity_date} onChange={(e) => setForm({ ...form, maturity_date: e.target.value })} />
            </Field>
          </FormGrid>
        </FormSection>
      </FormDialog>

      {/* Liabilities Table */}
      <DataTable
        data={liabilities}
        columns={columns}
        getRowId={(l: any) => l.id}
        density="compact"
        empty={{ title: 'No liabilities recorded', description: 'Add a loan to start tracking repayments.', icon: <DollarSign className="h-5 w-5 text-muted-foreground" /> }}
        mobileCard={(l: any) => (
          <div className="space-y-1.5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[12px] font-medium">{l.liability_name}</p>
                <p className="text-[11px] text-muted-foreground">{l.lender || '—'}</p>
              </div>
              <StatusBadge status={l.status} />
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[10px] uppercase text-muted-foreground">Outstanding</span>
              <MoneyCell value={l.outstanding_balance || 0} currency={fund?.currency || 'UGX'} tone="negative" />
            </div>
            {l.status === 'active' ? (
              showRepayForm === l.id ? (
                <div className="flex items-center gap-1">
                  <Input type="number" placeholder="Amount" className="h-8 w-24 text-xs" value={repayForm.total_amount} onChange={(e) => setRepayForm({ total_amount: e.target.value })} />
                  <Button size="sm" onClick={() => recordRepayment(l.id)}>Pay</Button>
                  <Button size="sm" variant="outline" onClick={() => setShowRepayForm(null)}>×</Button>
                </div>
              ) : (
                <Button size="sm" variant="outline" onClick={() => setShowRepayForm(l.id)}>Repay</Button>
              )
            ) : null}
          </div>
        )}
      />

      {/* Recent Repayments */}
      {repayments.length > 0 && (
        <div className="space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground"><CheckCircle className="h-4 w-4 text-success" />Recent Repayments</h3>
          <DataTable
            data={repayments}
            columns={repaymentColumns}
            getRowId={(r: any) => r.id}
            density="compact"
            empty={{ title: 'No repayments yet', icon: <CheckCircle className="h-5 w-5 text-muted-foreground" /> }}
            mobileCard={(r: any) => (
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[12px] font-medium">{r.fund_liabilities?.liability_name || '—'}</p>
                  <DateCell value={r.repayment_date} />
                </div>
                <MoneyCell value={r.total_amount || 0} currency={fund?.currency || 'UGX'} />
              </div>
            )}
          />
        </div>
      )}
    </div>
  )
}
