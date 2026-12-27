'use client'

import { useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { getSessionContext } from '@/lib/company-context'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Search } from 'lucide-react'
import { FormDialog, FormGrid, FormSection } from '@/components/product/form-dialog'
import { Field } from '@/components/finance/primitives'
import { DataTable, type DataTableColumn } from '@/components/product/data-table'
import { SearchInput } from '@/components/product/search-input'
import { FilterBar } from '@/components/product/filter-bar'
import { DateCell } from '@/components/product/cells'

export default function BookkeepingPage() {
  const [companyId, setCompanyId] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [entries, setEntries] = useState<any[]>([])
  const [accounts, setAccounts] = useState<any[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [form, setForm] = useState({ entry_date: new Date().toISOString().split('T')[0], description: '', reference_number: '', account_id: '', debit: '', credit: '' })
  const [dialogOpen, setDialogOpen] = useState(false)

  const loadData = async () => {
    const ctx = await getSessionContext()
    if (!ctx?.companyId) return
    setCompanyId(ctx.companyId)
    setUserId(ctx.userId)

    const [entryRes, accountRes] = await Promise.all([
      supabase
        .from('bookkeeping_entries')
        .select('*, journal_entries(*, accounting_accounts(account_code, account_name))')
        .eq('company_id', ctx.companyId)
        .order('entry_date', { ascending: false })
        .limit(100),
      supabase
        .from('accounting_accounts')
        .select('id, account_code, account_name')
        .eq('company_id', ctx.companyId)
        .order('account_code', { ascending: true }),
    ])

    setEntries(entryRes.data || [])
    setAccounts(accountRes.data || [])
  }

  useEffect(() => {
    loadData()
  }, [])

  const createEntry = async () => {
    if (!companyId || !userId || !form.description || !form.account_id) return
    const debit = Number(form.debit || 0)
    const credit = Number(form.credit || 0)
    if (debit <= 0 && credit <= 0) return

    const { data: created } = await supabase
      .from('bookkeeping_entries')
      .insert({
        company_id: companyId,
        entry_date: form.entry_date,
        description: form.description,
        reference_number: form.reference_number || null,
        created_by: userId,
      })
      .select('id')
      .single()

    if (created?.id) {
      await supabase.from('journal_entries').insert({
        bookkeeping_entry_id: created.id,
        accounting_account_id: form.account_id,
        debit,
        credit,
      })
    }

    setForm({ entry_date: new Date().toISOString().split('T')[0], description: '', reference_number: '', account_id: '', debit: '', credit: '' })
    setDialogOpen(false)
    await loadData()
  }

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase()
    return entries.filter(e => {
      if (!q) return true
      return (e.description || '').toLowerCase().includes(q) || (e.reference_number || '').toLowerCase().includes(q)
    })
  }, [entries, searchQuery])

  const totals = useMemo(() => {
    let debit = 0
    let credit = 0
    entries.forEach((entry) => {
      ;(entry.journal_entries || []).forEach((journal: any) => {
        debit += Number(journal.debit || 0)
        credit += Number(journal.credit || 0)
      })
    })
    return { debit, credit }
  }, [entries])

  const columns: DataTableColumn<any>[] = [
    { key: 'date', header: 'Date', cell: (entry) => <DateCell value={entry.entry_date} /> },
    { key: 'description', header: 'Description', cell: (entry) => <span className="text-[12px] font-medium text-foreground">{entry.description}</span> },
    { key: 'reference', header: 'Reference', cell: (entry) => <span className="text-[12px] text-muted-foreground">{entry.reference_number || '—'}</span> },
    {
      key: 'journal',
      header: 'Journal lines',
      cell: (entry) =>
        (entry.journal_entries || []).length === 0 ? (
          <span className="text-[12px] text-muted-foreground">—</span>
        ) : (
          <div className="space-y-1.5">
            {(entry.journal_entries || []).map((journal: any) => (
              <div key={journal.id} className="flex flex-wrap items-center gap-2 rounded-lg bg-muted/30 px-2.5 py-1.5 text-[11px] text-muted-foreground">
                <span className="font-medium text-foreground">{journal.accounting_accounts?.account_code}</span>
                <span>{journal.accounting_accounts?.account_name}</span>
                <span className="text-faint">|</span>
                <span className="font-mono tabular-nums text-success">Dr {Number(journal.debit || 0).toLocaleString()}</span>
                <span className="text-faint">|</span>
                <span className="font-mono tabular-nums text-info">Cr {Number(journal.credit || 0).toLocaleString()}</span>
              </div>
            ))}
          </div>
        ),
    },
  ]

  return (
    <div className="p-6 lg:p-8 max-w-[1300px] mx-auto animate-fade-in space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Bookkeeping</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Record journal entries and track bookkeeping totals.</p>
        </div>
        <Button onClick={() => setDialogOpen(true)}>New entry</Button>
      </div>

      <div className="grid md:grid-cols-3 gap-4 stagger-children">
        {[
          { label: 'Total Entries', value: entries.length, gradient: 'from-blue-500 to-blue-600' },
          { label: 'Total Debits', value: totals.debit.toLocaleString(), gradient: 'from-emerald-500 to-green-600' },
          { label: 'Total Credits', value: totals.credit.toLocaleString(), gradient: 'from-violet-500 to-purple-600' },
        ].map(stat => (
          <Card key={stat.label} className="stat-card p-4">
            <p className="text-[11px] text-muted-foreground font-medium mb-1">{stat.label}</p>
            <p className="text-2xl font-bold text-foreground tracking-tight">{stat.value}</p>
          </Card>
        ))}
      </div>

      <FormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="Record journal entry"
        description="Post a single debit or credit line. Use one entry per journal line."
        wide
        footer={
          <>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={createEntry} disabled={!form.description || !form.account_id || (Number(form.debit || 0) <= 0 && Number(form.credit || 0) <= 0)}>Save entry</Button>
          </>
        }
      >
        <FormSection title="Entry">
          <FormGrid columns={3}>
            <Field label="Date">
              <Input type="date" value={form.entry_date} onChange={(e) => setForm({ ...form, entry_date: e.target.value })} />
            </Field>
            <Field label="Description" className="sm:col-span-2">
              <Input placeholder="What is this entry for?" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </Field>
            <Field label="Reference">
              <Input placeholder="Optional reference" value={form.reference_number} onChange={(e) => setForm({ ...form, reference_number: e.target.value })} />
            </Field>
            <Field label="Account" className="sm:col-span-2">
              <select className="form-select" value={form.account_id} onChange={(e) => setForm({ ...form, account_id: e.target.value })}>
                <option value="">Select account</option>
                {accounts.map((account) => <option key={account.id} value={account.id}>{account.account_code} - {account.account_name}</option>)}
              </select>
            </Field>
          </FormGrid>
        </FormSection>
        <FormSection title="Amount" description="Enter a debit or a credit. Leave the other field empty.">
          <FormGrid columns={2}>
            <Field label="Debit">
              <Input type="number" min={0} placeholder="0" value={form.debit} onChange={(e) => setForm({ ...form, debit: e.target.value })} />
            </Field>
            <Field label="Credit">
              <Input type="number" min={0} placeholder="0" value={form.credit} onChange={(e) => setForm({ ...form, credit: e.target.value })} />
            </Field>
          </FormGrid>
        </FormSection>
      </FormDialog>

      <DataTable
        data={filtered}
        columns={columns}
        getRowId={(entry: any) => entry.id}
        density="compact"
        empty={{ title: 'No entries recorded', description: 'Create your first journal entry', icon: <Search className="h-5 w-5 text-muted-foreground" /> }}
        toolbar={
          <FilterBar actions={<span className="text-[11px] text-muted-foreground">{filtered.length} of {entries.length}</span>}>
            <SearchInput value={searchQuery} onChange={setSearchQuery} placeholder="Search description or reference" className="w-full sm:w-64" />
          </FilterBar>
        }
        mobileCard={(entry: any) => (
          <div className="space-y-1">
            <div className="flex items-start justify-between gap-3">
              <p className="text-[12px] font-medium">{entry.description}</p>
              <DateCell value={entry.entry_date} />
            </div>
            <p className="text-[11px] text-muted-foreground">{entry.reference_number || '—'}</p>
            <div className="space-y-1 pt-1">
              {(entry.journal_entries || []).map((journal: any) => (
                <div key={journal.id} className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                  <span className="font-medium text-foreground">{journal.accounting_accounts?.account_code}</span>
                  <span className="font-mono tabular-nums text-success">Dr {Number(journal.debit || 0).toLocaleString()}</span>
                  <span className="font-mono tabular-nums text-info">Cr {Number(journal.credit || 0).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      />
    </div>
  )
}
