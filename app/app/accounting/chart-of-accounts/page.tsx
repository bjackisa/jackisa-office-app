'use client'

import { useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { getSessionContext } from '@/lib/company-context'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { FormDialog, FormGrid, FormSection } from '@/components/product/form-dialog'
import { Field } from '@/components/finance/primitives'
import { DataTable, type DataTableColumn } from '@/components/product/data-table'
import { StatusBadge } from '@/components/product/status-badge'
import { MoneyCell } from '@/components/product/cells'
import { Layers } from 'lucide-react'

const accountTypes = ['asset', 'liability', 'equity', 'revenue', 'expense']

export default function ChartOfAccountsPage() {
  const [companyId, setCompanyId] = useState<string | null>(null)
  const [accounts, setAccounts] = useState<any[]>([])
  const [form, setForm] = useState({ account_code: '', account_name: '', account_type: 'asset', currency: 'UGX' })
  const [dialogOpen, setDialogOpen] = useState(false)

  const loadData = async () => {
    const ctx = await getSessionContext()
    if (!ctx?.companyId) return
    setCompanyId(ctx.companyId)

    const { data } = await supabase
      .from('accounting_accounts')
      .select('*')
      .eq('company_id', ctx.companyId)
      .order('account_code', { ascending: true })

    setAccounts(data || [])
  }

  useEffect(() => {
    loadData()
  }, [])

  const createAccount = async () => {
    if (!companyId || !form.account_code || !form.account_name) return

    await supabase.from('accounting_accounts').insert({
      company_id: companyId,
      account_code: form.account_code,
      account_name: form.account_name,
      account_type: form.account_type,
      currency: form.currency || 'UGX',
      balance: 0,
    })

    setForm({ account_code: '', account_name: '', account_type: 'asset', currency: 'UGX' })
    setDialogOpen(false)
    await loadData()
  }

  const grouped = useMemo(() => accountTypes.map((t) => ({
    type: t,
    count: accounts.filter((a) => (a.account_type || '').toLowerCase() === t).length,
    balance: accounts.filter((a) => (a.account_type || '').toLowerCase() === t).reduce((s, a) => s + Number(a.balance || 0), 0),
  })), [accounts])

  const columns: DataTableColumn<any>[] = [
    { key: 'code', header: 'Code', cell: (account) => <span className="font-mono text-[12px] text-muted-foreground">{account.account_code}</span> },
    { key: 'name', header: 'Name', cell: (account) => <span className="text-[12px] font-medium text-foreground">{account.account_name}</span> },
    { key: 'type', header: 'Type', cell: (account) => <StatusBadge status={account.account_type} /> },
    { key: 'currency', header: 'Currency', cell: (account) => <span className="text-[12px] text-muted-foreground">{account.currency}</span> },
    { key: 'balance', header: 'Balance', align: 'right', cell: (account) => <MoneyCell value={account.balance || 0} currency={account.currency || 'UGX'} /> },
  ]

  return (
    <div className="p-6 lg:p-8 max-w-[1200px] mx-auto animate-fade-in space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Chart of Accounts</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Create and analyze your company ledger accounts</p>
        </div>
        <Button onClick={() => setDialogOpen(true)}>New account</Button>
      </div>

      <div className="grid md:grid-cols-5 gap-3">
        {grouped.map((group) => (
          <Card key={group.type} className="stat-card p-4">
            <p className="text-[11px] uppercase text-muted-foreground font-medium">{group.type}</p>
            <p className="text-xl font-bold text-foreground tracking-tight">{group.count}</p>
            <p className="text-[10px] text-muted-foreground/60 font-mono">Bal: {group.balance.toLocaleString()}</p>
          </Card>
        ))}
      </div>

      <FormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="New ledger account"
        description="Use a code that fits your chart structure, for example 1001 for cash."
        footer={
          <>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={createAccount} disabled={!form.account_code || !form.account_name}>Create account</Button>
          </>
        }
      >
        <FormSection title="Account">
          <FormGrid columns={2}>
            <Field label="Account code">
              <Input placeholder="e.g. 1001" value={form.account_code} onChange={(e) => setForm({ ...form, account_code: e.target.value })} />
            </Field>
            <Field label="Account name">
              <Input placeholder="e.g. Cash at bank" value={form.account_name} onChange={(e) => setForm({ ...form, account_name: e.target.value })} />
            </Field>
            <Field label="Type">
              <select className="form-select" value={form.account_type} onChange={(e) => setForm({ ...form, account_type: e.target.value })}>{accountTypes.map((type) => <option key={type} value={type}>{type}</option>)}</select>
            </Field>
            <Field label="Currency">
              <Input placeholder="UGX" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value.toUpperCase() })} />
            </Field>
          </FormGrid>
        </FormSection>
      </FormDialog>

      <DataTable
        data={accounts}
        columns={columns}
        getRowId={(account: any) => account.id}
        density="compact"
        empty={{ title: 'No accounts yet', description: 'Add a ledger account to build your chart.', icon: <Layers className="h-5 w-5 text-muted-foreground" /> }}
        mobileCard={(account: any) => (
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[12px] font-medium">{account.account_name}</p>
              <p className="font-mono text-[11px] text-muted-foreground">{account.account_code}</p>
              <div className="mt-1.5"><StatusBadge status={account.account_type} /></div>
            </div>
            <MoneyCell value={account.balance || 0} currency={account.currency || 'UGX'} />
          </div>
        )}
      />
    </div>
  )
}
