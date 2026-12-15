'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { getSessionContext } from '@/lib/company-context'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Plus, Search, FileText, Banknote, Send, Pencil, XCircle, Trash2, ExternalLink } from 'lucide-react'
import { formatMoney } from '@/lib/finance/money'
import { sendDocument } from '@/lib/finance/actions'
import DocumentForm from '@/components/finance/document-form'
import { StatusPill } from '@/components/finance/primitives'
import { useFinanceSetup } from '@/components/finance/use-setup'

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

      const { data } = await supabase
        .from('invoices')
        .select('*')
        .eq('company_id', ctx.companyId)
        .order('created_at', { ascending: false })

      setInvoices(data || [])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const flash = (tone: 'ok' | 'error', text: string) => {
    setNotice({ tone, text })
    setTimeout(() => setNotice(null), 6000)
  }

  const currency = setup.company.currency
  const filtered = useMemo(
    () =>
      invoices.filter((invoice) => {
        const q = search.toLowerCase()
        const matchSearch =
          !search ||
          String(invoice.invoice_number || '').toLowerCase().includes(q) ||
          String(invoice.customer_name || '').toLowerCase().includes(q)
        const matchStatus = !statusFilter || invoice.status === statusFilter
        return matchSearch && matchStatus
      }),
    [invoices, search, statusFilter]
  )

  const active = invoices.filter((invoice) => invoice.status !== 'cancelled')
  const totals = {
    invoiced: active.reduce((sum, invoice) => sum + Number(invoice.total_amount || 0), 0),
    collected: invoices.reduce((sum, invoice) => sum + Number(invoice.paid_amount || 0), 0),
    outstanding: active
      .filter((invoice) => ['approved', 'partially_paid', 'overdue'].includes(String(invoice.status)))
      .reduce((sum, invoice) => sum + Number(invoice.outstanding_amount || 0), 0),
    overdue: invoices
      .filter((invoice) => invoice.status === 'overdue')
      .reduce((sum, invoice) => sum + Number(invoice.outstanding_amount || 0), 0),
  }

  const openNew = () => {
    setEditing(null)
    setDialogOpen(true)
  }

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
    if (result.ok) {
      flash('ok', action === 'cancel' ? 'Cancelled' : action === 'resend' ? 'Sent again' : 'Sent')
    } else {
      flash('error', result.error || 'Could not send')
    }
    await load()
    setBusyId(null)
  }

  const remove = async (row: any) => {
    if (row.status !== 'draft') return
    if (!window.confirm('Delete this draft?')) return
    setBusyId(row.id)
    await supabase.from('invoice_items').delete().eq('invoice_id', row.id)
    await supabase.from('invoices').delete().eq('id', row.id)
    await load()
    setBusyId(null)
  }

  return (
    <div className="p-6 lg:p-8 max-w-[1400px] mx-auto animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold text-foreground tracking-tight">Invoices</h1>
        <Button size="sm" onClick={openNew}>
          <Plus className="w-4 h-4 mr-1.5" />
          New invoice
        </Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6 stagger-children">
        {[
          { label: 'Invoiced', value: formatMoney(totals.invoiced, currency), icon: FileText, gradient: 'from-slate-500 to-slate-600' },
          { label: 'Collected', value: formatMoney(totals.collected, currency), icon: Banknote, gradient: 'from-emerald-500 to-green-600' },
          { label: 'Outstanding', value: formatMoney(totals.outstanding, currency), icon: Send, gradient: 'from-blue-500 to-blue-600' },
          { label: 'Overdue', value: formatMoney(totals.overdue, currency), icon: XCircle, gradient: 'from-red-500 to-rose-600' },
        ].map((stat) => (
          <Card key={stat.label} className="stat-card p-4">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${stat.gradient} flex items-center justify-center shadow-sm flex-shrink-0`}>
                <stat.icon className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0">
                <p className="text-lg font-bold text-foreground truncate tracking-tight">{stat.value}</p>
                <p className="text-[11px] text-muted-foreground font-medium">{stat.label}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {notice && (
        <Card className={`mb-4 p-3 ${notice.tone === 'ok' ? 'border-emerald-200 bg-emerald-50/80' : 'border-red-200 bg-red-50/80'}`}>
          <p className={`text-xs font-medium ${notice.tone === 'ok' ? 'text-emerald-700' : 'text-red-700'}`}>{notice.text}</p>
        </Card>
      )}

      <Card className="overflow-hidden">
        <div className="p-4 border-b border-border/30 flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/40" />
            <Input className="pl-10" value={search} onChange={(event) => setSearch(event.target.value)} />
          </div>
          <select className="form-select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="">All statuses</option>
            <option value="draft">Draft</option>
            <option value="approved">Approved</option>
            <option value="partially_paid">Part paid</option>
            <option value="paid">Paid</option>
            <option value="overdue">Overdue</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="premium-table">
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Client</th>
                <th>Dates</th>
                <th className="text-right">Amounts</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="!py-16 text-center text-sm text-muted-foreground">
                    Loading
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="!py-16 text-center text-sm text-muted-foreground">
                    No invoices
                  </td>
                </tr>
              ) : (
                filtered.map((invoice) => {
                  const busy = busyId === invoice.id
                  const balance = Number(
                    invoice.outstanding_amount ?? Number(invoice.total_amount || 0) - Number(invoice.paid_amount || 0)
                  )
                  return (
                    <tr key={invoice.id} className="group">
                      <td>
                        <p className="font-semibold text-foreground tabular-nums">{invoice.invoice_number}</p>
                        {invoice.attention ? <p className="text-[11px] text-muted-foreground">{invoice.attention}</p> : null}
                      </td>
                      <td className="text-muted-foreground">{invoice.customer_name}</td>
                      <td>
                        <p className="text-xs text-muted-foreground">Issued {invoice.invoice_date}</p>
                        <p className="text-xs text-muted-foreground/60">Valid till {invoice.due_date}</p>
                      </td>
                      <td className="text-right">
                        <p className="font-mono font-bold tabular-nums">{formatMoney(invoice.total_amount, currency)}</p>
                        <p className="text-[11px] text-muted-foreground">Paid {formatMoney(invoice.paid_amount, currency)}</p>
                        <p className="text-[11px] text-muted-foreground/70">Balance {formatMoney(balance, currency)}</p>
                      </td>
                      <td>
                        <StatusPill status={invoice.status} />
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-1">
                          {invoice.document_url ? (
                            <a
                              href={invoice.document_url}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 rounded-lg text-muted-foreground/50 hover:text-foreground hover:bg-muted transition-colors"
                              title="PDF"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </a>
                          ) : null}
                          {invoice.status === 'draft' ? (
                            <>
                              <button
                                onClick={() => openEdit(invoice)}
                                className="p-1.5 rounded-lg text-muted-foreground/50 hover:text-foreground hover:bg-muted transition-colors"
                                title="Edit"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => act(invoice, 'issue')}
                                disabled={busy}
                                className="p-1.5 rounded-lg text-primary/70 hover:text-primary hover:bg-primary/10 transition-colors"
                                title="Approve and send"
                              >
                                <Send className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => remove(invoice)}
                                disabled={busy}
                                className="p-1.5 rounded-lg text-muted-foreground/40 hover:text-red-500 hover:bg-red-50 transition-colors"
                                title="Delete"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          ) : (
                            <>
                              {['approved', 'partially_paid', 'overdue'].includes(String(invoice.status)) ? (
                                <Link
                                  href={`/app/accounting/credit-notes?invoice=${invoice.id}`}
                                  className="p-1.5 rounded-lg text-emerald-600/70 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
                                  title="Record payment"
                                >
                                  <Banknote className="w-4 h-4" />
                                </Link>
                              ) : null}
                              <button
                                onClick={() => act(invoice, 'resend')}
                                disabled={busy}
                                className="p-1.5 rounded-lg text-muted-foreground/50 hover:text-foreground hover:bg-muted transition-colors"
                                title="Send again"
                              >
                                <Send className="w-4 h-4" />
                              </button>
                              {invoice.status !== 'cancelled' && Number(invoice.paid_amount || 0) === 0 ? (
                                <button
                                  onClick={() => act(invoice, 'cancel')}
                                  disabled={busy}
                                  className="p-1.5 rounded-lg text-muted-foreground/40 hover:text-amber-600 hover:bg-amber-50 transition-colors"
                                  title="Cancel"
                                >
                                  <XCircle className="w-4 h-4" />
                                </button>
                              ) : null}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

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
          onSaved={() => {
            load()
            setup.reload()
          }}
        />
      ) : null}
    </div>
  )
}
