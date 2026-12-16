'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { getSessionContext } from '@/lib/company-context'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/product/page-header'
import { MetricCard } from '@/components/product/metric-card'
import { DataTable, type DataTableColumn } from '@/components/product/data-table'
import { SearchInput } from '@/components/product/search-input'
import { FilterBar } from '@/components/product/filter-bar'
import { StatusBadge } from '@/components/product/status-badge'
import { MoneyCell, DateCell } from '@/components/product/cells'
import { formatMoney } from '@/lib/finance/money'
import { formatMoney as formatMoneyCompact } from '@/lib/format'
import { sendDocument } from '@/lib/finance/actions'
import DocumentForm from '@/components/finance/document-form'
import { useFinanceSetup } from '@/components/finance/use-setup'
import { AlertCircle, Banknote, CheckCircle2, ExternalLink, Pencil, Plus, Receipt, Send, Trash2, XCircle } from 'lucide-react'

export default function ExpensesPage() {
  const [companyId, setCompanyId] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [expenses, setExpenses] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<{ row: any; items: any[] } | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [notice, setNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)

  const setup = useFinanceSetup(companyId)

  const load = useCallback(async () => {
    try {
      const ctx = await getSessionContext()
      if (!ctx?.companyId) return
      setCompanyId(ctx.companyId)
      setUserId(ctx.userId)
      const { data } = await supabase.from('expenses').select('*').eq('company_id', ctx.companyId).order('expense_date', { ascending: false })
      setExpenses(data || [])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const flash = (tone: 'ok' | 'error', text: string) => {
    setNotice({ tone, text })
    toast[tone === 'ok' ? 'success' : 'error'](text)
    setTimeout(() => setNotice(null), 6000)
  }

  const currency = setup.company.currency
  const filtered = useMemo(() => expenses.filter((expense) => {
    const q = search.toLowerCase()
    const matchSearch = !search || String(expense.expense_number || '').toLowerCase().includes(q) || String(expense.payee_name || expense.description || '').toLowerCase().includes(q)
    return matchSearch && (!statusFilter || expense.status === statusFilter)
  }), [expenses, search, statusFilter])

  const active = expenses.filter((expense) => expense.status !== 'cancelled')
  const totals = {
    spent: active.reduce((sum, expense) => sum + Number(expense.amount || 0), 0),
    paid: expenses.reduce((sum, expense) => sum + Number(expense.paid_amount || 0), 0),
    outstanding: active.filter((expense) => ['approved', 'partially_paid'].includes(String(expense.status))).reduce((sum, expense) => sum + Number(expense.outstanding_amount || 0), 0),
    drafts: expenses.filter((expense) => expense.status === 'draft').length,
  }

  const openNew = () => { setEditing(null); setDialogOpen(true) }
  const openEdit = (row: any) => { setEditing({ row, items: Array.isArray(row.items) ? row.items : [] }); setDialogOpen(true) }

  const act = async (row: any, action: 'issue' | 'resend' | 'cancel') => {
    if (!companyId) return
    let reason: string | undefined
    if (action === 'cancel') {
      const answer = window.prompt('Cancellation reason')
      if (answer === null) return
      reason = answer
    }
    setBusyId(row.id)
    const result = await sendDocument(companyId, 'expense', row.id, action, reason)
    flash(result.ok ? 'ok' : 'error', result.ok ? (action === 'cancel' ? 'Cancelled' : action === 'resend' ? 'Sent again' : 'Sent') : result.error || 'Could not send')
    await load()
    setBusyId(null)
  }

  const remove = async (row: any) => {
    if (row.status !== 'draft' || !window.confirm('Delete this draft?')) return
    setBusyId(row.id)
    await supabase.from('expenses').delete().eq('id', row.id)
    await load()
    setBusyId(null)
  }

  const actions = (expense: any) => {
    const busy = busyId === expense.id
    if (expense.status === 'draft') {
      return (
        <>
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(expense)} title="Edit"><Pencil className="h-3.5 w-3.5" /></Button>
          <Button variant="ghost" size="icon" className="h-7 w-7 text-primary" onClick={() => act(expense, 'issue')} disabled={busy} title="Approve and send"><Send className="h-3.5 w-3.5" /></Button>
          <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-danger" onClick={() => remove(expense)} disabled={busy} title="Delete"><Trash2 className="h-3.5 w-3.5" /></Button>
        </>
      )
    }
    return (
      <>
        {expense.document_url ? <a href={expense.document_url} target="_blank" rel="noreferrer" className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground" title="PDF"><ExternalLink className="h-3.5 w-3.5" /></a> : null}
        {['approved', 'partially_paid'].includes(String(expense.status)) ? <Button asChild variant="ghost" size="icon" className="h-7 w-7 text-success" title="Record payment"><Link href={`/app/accounting/debit-notes?expense=${expense.id}`}><Banknote className="h-3.5 w-3.5" /></Link></Button> : null}
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => act(expense, 'resend')} disabled={busy} title="Send again"><Send className="h-3.5 w-3.5" /></Button>
        {expense.status !== 'cancelled' && Number(expense.paid_amount || 0) === 0 ? <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-warning" onClick={() => act(expense, 'cancel')} disabled={busy} title="Cancel"><XCircle className="h-3.5 w-3.5" /></Button> : null}
      </>
    )
  }

  const columns: DataTableColumn<any>[] = [
    {
      key: 'expense',
      header: 'Expense',
      cell: (expense) => (
        <div>
          <p className="font-mono text-[12px] font-medium tabular-nums text-foreground">{expense.expense_number || '—'}</p>
          <p className="text-[10px] capitalize text-muted-foreground">{expense.category}</p>
        </div>
      ),
    },
    { key: 'payee', header: 'Payee', cell: (expense) => <span className="text-[12px] text-muted-foreground">{expense.payee_name || expense.description}</span> },
    { key: 'date', header: 'Date', cell: (expense) => <DateCell value={expense.expense_date} /> },
    {
      key: 'amount',
      header: 'Amount',
      align: 'right',
      cell: (expense) => {
        const balance = Number(expense.outstanding_amount ?? Number(expense.amount || 0) - Number(expense.paid_amount || 0))
        return (
          <div>
            <MoneyCell value={expense.amount} currency={currency} />
            <p className="text-[10px] text-muted-foreground">Paid {formatMoney(Number(expense.paid_amount || 0), currency)}</p>
            <p className="text-[10px] text-faint">Balance {formatMoney(balance, currency)}</p>
          </div>
        )
      },
    },
    { key: 'status', header: 'Status', align: 'right', cell: (expense) => <StatusBadge status={expense.status} /> },
    { key: 'actions', header: '', align: 'right', width: '110px', cell: (expense) => <div className="flex items-center justify-end gap-0.5">{actions(expense)}</div> },
  ]

  return (
    <div className="mx-auto max-w-[1440px] p-5 sm:p-6 lg:p-8">
      <PageHeader
        eyebrow="Spending"
        title="Expenses"
        meta={<><span>{expenses.length} expenses</span><span className="h-1 w-1 rounded-full bg-faint" /><span>{formatMoney(totals.outstanding, currency)} outstanding</span></>}
        actions={<Button size="sm" className="h-9" onClick={openNew}><Plus className="mr-1.5 h-3.5 w-3.5" /> New expense</Button>}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <MetricCard label="Spent" value={formatMoneyCompact(totals.spent, currency, true)} icon={Receipt} hint={`${active.length} active`} />
        <MetricCard label="Paid" value={formatMoneyCompact(totals.paid, currency, true)} icon={Banknote} tone="success" />
        <MetricCard label="Outstanding" value={formatMoneyCompact(totals.outstanding, currency, true)} icon={Send} tone={totals.outstanding ? 'warning' : 'default'} />
        <MetricCard label="Drafts" value={totals.drafts} icon={Pencil} tone={totals.drafts ? 'warning' : 'default'} hint="Awaiting approval" />
      </div>

      {notice ? (
        <div className={`mt-4 flex items-center gap-2 rounded-lg border p-3 text-[12px] ${notice.tone === 'ok' ? 'border-success/15 bg-success-soft text-success' : 'border-danger/15 bg-danger-soft text-danger'}`}>
          {notice.tone === 'ok' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          {notice.text}
        </div>
      ) : null}

      <div className="mt-4">
        <DataTable
          data={filtered}
          columns={columns}
          getRowId={(expense) => expense.id}
          loading={loading}
          density="compact"
          empty={{ title: 'No expenses yet', description: 'Record your first expense to keep the books current.', icon: <Receipt className="h-5 w-5 text-muted-foreground" />, action: <Button size="sm" onClick={openNew}>New expense</Button> }}
          toolbar={
            <FilterBar actions={<span className="text-[11px] text-muted-foreground">{filtered.length} of {expenses.length}</span>}>
              <SearchInput value={search} onChange={setSearch} placeholder="Search expense or payee" className="w-full sm:w-64" />
              <select className="form-select w-auto" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter by status">
                <option value="">All statuses</option>
                <option value="draft">Draft</option>
                <option value="approved">Approved</option>
                <option value="partially_paid">Part paid</option>
                <option value="paid">Paid</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </FilterBar>
          }
          mobileCard={(expense) => (
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono text-[12px] font-medium">{expense.expense_number || '—'}</p>
                <p className="truncate text-[11px] text-muted-foreground">{expense.payee_name || expense.description}</p>
                <div className="mt-1.5"><StatusBadge status={expense.status} /></div>
              </div>
              <div className="flex flex-col items-end gap-1">
                <MoneyCell value={expense.amount} currency={currency} />
                <div className="flex gap-0.5">{actions(expense)}</div>
              </div>
            </div>
          )}
        />
      </div>

      {companyId && userId ? (
        <DocumentForm
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          mode="expense"
          companyId={companyId}
          userId={userId}
          company={setup.company}
          contacts={setup.contacts.filter((contact) => contact.role !== 'customer')}
          catalog={setup.catalog}
          variants={setup.variants}
          discounts={setup.discounts}
          editing={editing}
          onSaved={() => { load(); setup.reload() }}
        />
      ) : null}
    </div>
  )
}
