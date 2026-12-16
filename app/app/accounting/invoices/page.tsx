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
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  ExternalLink,
  FileText,
  Pencil,
  Plus,
  Send,
  Trash2,
  XCircle,
} from 'lucide-react'

export default function InvoicesPage() {
  const [companyId, setCompanyId] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [invoices, setInvoices] = useState<any[]>([])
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
      const { data } = await supabase.from('invoices').select('*').eq('company_id', ctx.companyId).order('created_at', { ascending: false })
      setInvoices(data || [])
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
  const filtered = useMemo(() => invoices.filter((invoice) => {
    const q = search.toLowerCase()
    const matchSearch = !search || String(invoice.invoice_number || '').toLowerCase().includes(q) || String(invoice.customer_name || '').toLowerCase().includes(q)
    return matchSearch && (!statusFilter || invoice.status === statusFilter)
  }), [invoices, search, statusFilter])

  const active = invoices.filter((invoice) => invoice.status !== 'cancelled')
  const open = active.filter((invoice) => ['approved', 'partially_paid', 'overdue'].includes(String(invoice.status)))
  const balance = (invoice: any) => Number(invoice.outstanding_amount ?? Number(invoice.total_amount || 0) - Number(invoice.paid_amount || 0))
  const today = new Date()
  const totals = {
    invoiced: active.reduce((sum, invoice) => sum + Number(invoice.total_amount || 0), 0),
    collected: invoices.reduce((sum, invoice) => sum + Number(invoice.paid_amount || 0), 0),
    outstanding: open.reduce((sum, invoice) => sum + balance(invoice), 0),
    overdue: open.filter((invoice) => invoice.due_date && new Date(invoice.due_date) < today).reduce((sum, invoice) => sum + balance(invoice), 0),
  }

  const openNew = () => { setEditing(null); setDialogOpen(true) }
  const openEdit = async (row: any) => {
    const { data } = await supabase.from('invoice_items').select('*').eq('invoice_id', row.id).order('position')
    setEditing({ row, items: data || [] })
    setDialogOpen(true)
  }

  const act = async (row: any, action: 'issue' | 'resend' | 'cancel') => {
    if (!companyId) return
    let reason: string | undefined
    if (action === 'cancel') {
      const answer = window.prompt('Cancellation reason')
      if (answer === null) return
      reason = answer
    }
    setBusyId(row.id)
    const result = await sendDocument(companyId, 'invoice', row.id, action, reason)
    flash(result.ok ? 'ok' : 'error', result.ok ? (action === 'cancel' ? 'Cancelled' : action === 'resend' ? 'Sent again' : 'Sent') : result.error || 'Could not send')
    await load()
    setBusyId(null)
  }

  const remove = async (row: any) => {
    if (row.status !== 'draft' || !window.confirm('Delete this draft?')) return
    setBusyId(row.id)
    await supabase.from('invoice_items').delete().eq('invoice_id', row.id)
    await supabase.from('invoices').delete().eq('id', row.id)
    await load()
    setBusyId(null)
  }

  const actions = (invoice: any) => {
    const busy = busyId === invoice.id
    if (invoice.status === 'draft') {
      return (
        <>
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(invoice)} title="Edit"><Pencil className="h-3.5 w-3.5" /></Button>
          <Button variant="ghost" size="icon" className="h-7 w-7 text-primary" onClick={() => act(invoice, 'issue')} disabled={busy} title="Approve and send"><Send className="h-3.5 w-3.5" /></Button>
          <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-danger" onClick={() => remove(invoice)} disabled={busy} title="Delete"><Trash2 className="h-3.5 w-3.5" /></Button>
        </>
      )
    }
    return (
      <>
        {invoice.document_url ? <a href={invoice.document_url} target="_blank" rel="noreferrer" className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground" title="PDF"><ExternalLink className="h-3.5 w-3.5" /></a> : null}
        {['approved', 'partially_paid', 'overdue'].includes(String(invoice.status)) ? <Button asChild variant="ghost" size="icon" className="h-7 w-7 text-success" title="Record payment"><Link href={`/app/accounting/credit-notes?invoice=${invoice.id}`}><Banknote className="h-3.5 w-3.5" /></Link></Button> : null}
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => act(invoice, 'resend')} disabled={busy} title="Send again"><Send className="h-3.5 w-3.5" /></Button>
        {invoice.status !== 'cancelled' && Number(invoice.paid_amount || 0) === 0 ? <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-warning" onClick={() => act(invoice, 'cancel')} disabled={busy} title="Cancel"><XCircle className="h-3.5 w-3.5" /></Button> : null}
      </>
    )
  }

  const columns: DataTableColumn<any>[] = [
    {
      key: 'invoice',
      header: 'Invoice',
      cell: (invoice) => (
        <div>
          <p className="font-mono text-[12px] font-medium tabular-nums text-foreground">{invoice.invoice_number}</p>
          {invoice.attention ? <p className="text-[10px] text-muted-foreground">{invoice.attention}</p> : null}
        </div>
      ),
    },
    { key: 'client', header: 'Client', cell: (invoice) => <span className="text-[12px] text-muted-foreground">{invoice.customer_name}</span> },
    {
      key: 'dates',
      header: 'Dates',
      cell: (invoice) => (
        <div className="space-y-0.5">
          <p className="text-[11px] text-muted-foreground">Issued <DateCell value={invoice.invoice_date} className="text-[11px]" /></p>
          <p className="text-[10px] text-faint">Due <DateCell value={invoice.due_date} className="text-[10px]" /></p>
        </div>
      ),
    },
    {
      key: 'amounts',
      header: 'Amount',
      align: 'right',
      cell: (invoice) => {
        const balance = Number(invoice.outstanding_amount ?? Number(invoice.total_amount || 0) - Number(invoice.paid_amount || 0))
        return (
          <div>
            <MoneyCell value={invoice.total_amount} currency={currency} />
            <p className="text-[10px] text-muted-foreground">Paid {formatMoney(Number(invoice.paid_amount || 0), currency)}</p>
            <p className="text-[10px] text-faint">Balance {formatMoney(balance, currency)}</p>
          </div>
        )
      },
    },
    { key: 'status', header: 'Status', align: 'right', cell: (invoice) => <StatusBadge status={invoice.status} /> },
    { key: 'actions', header: '', align: 'right', width: '110px', cell: (invoice) => <div className="flex items-center justify-end gap-0.5">{actions(invoice)}</div> },
  ]

  return (
    <div className="mx-auto max-w-[1440px] p-5 sm:p-6 lg:p-8">
      <PageHeader
        eyebrow="Billing"
        title="Invoices"
        meta={<><span>{invoices.length} invoices</span><span className="h-1 w-1 rounded-full bg-faint" /><span>{formatMoney(totals.outstanding, currency)} outstanding</span></>}
        actions={<Button size="sm" className="h-9" onClick={openNew}><Plus className="mr-1.5 h-3.5 w-3.5" /> New invoice</Button>}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <MetricCard label="Invoiced" value={formatMoneyCompact(totals.invoiced, currency, true)} icon={FileText} hint={`${active.length} active`} />
        <MetricCard label="Collected" value={formatMoneyCompact(totals.collected, currency, true)} icon={Banknote} tone="success" />
        <MetricCard label="Outstanding" value={formatMoneyCompact(totals.outstanding, currency, true)} icon={Send} tone={totals.outstanding ? 'warning' : 'default'} />
        <MetricCard label="Overdue" value={formatMoneyCompact(totals.overdue, currency, true)} icon={AlertCircle} tone={totals.overdue ? 'danger' : 'default'} />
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
          getRowId={(invoice) => invoice.id}
          loading={loading}
          density="compact"
          empty={{ title: 'No invoices yet', description: 'Create your first invoice to start billing clients.', icon: <FileText className="h-5 w-5 text-muted-foreground" />, action: <Button size="sm" onClick={openNew}>New invoice</Button> }}
          toolbar={
            <FilterBar actions={<span className="text-[11px] text-muted-foreground">{filtered.length} of {invoices.length}</span>}>
              <SearchInput value={search} onChange={setSearch} placeholder="Search invoice or client" className="w-full sm:w-64" />
              <select className="form-select w-auto" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter by status">
                <option value="">All statuses</option>
                <option value="draft">Draft</option>
                <option value="approved">Approved</option>
                <option value="partially_paid">Part paid</option>
                <option value="paid">Paid</option>
                <option value="overdue">Overdue</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </FilterBar>
          }
          mobileCard={(invoice) => (
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono text-[12px] font-medium">{invoice.invoice_number}</p>
                <p className="truncate text-[11px] text-muted-foreground">{invoice.customer_name}</p>
                <div className="mt-1.5"><StatusBadge status={invoice.status} /></div>
              </div>
              <div className="flex flex-col items-end gap-1">
                <MoneyCell value={invoice.total_amount} currency={currency} />
                <div className="flex gap-0.5">{actions(invoice)}</div>
              </div>
            </div>
          )}
        />
      </div>

      {companyId && userId ? (
        <DocumentForm
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          mode="invoice"
          companyId={companyId}
          userId={userId}
          company={setup.company}
          contacts={setup.contacts.filter((contact) => contact.role !== 'vendor')}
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
