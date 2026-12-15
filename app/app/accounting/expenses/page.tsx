'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { getSessionContext } from '@/lib/company-context'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Plus, Search, Receipt, Banknote, Send, Pencil, XCircle, Trash2, ExternalLink } from 'lucide-react'
import { formatMoney } from '@/lib/finance/money'
import { sendDocument } from '@/lib/finance/actions'
import DocumentForm from '@/components/finance/document-form'
import { StatusPill } from '@/components/finance/primitives'
import { useFinanceSetup } from '@/components/finance/use-setup'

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

      const { data } = await supabase
        .from('expenses')
        .select('*')
        .eq('company_id', ctx.companyId)
        .order('expense_date', { ascending: false })

      setExpenses(data || [])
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
      expenses.filter((expense) => {
        const q = search.toLowerCase()
        const matchSearch =
          !search ||
          String(expense.expense_number || '').toLowerCase().includes(q) ||
          String(expense.payee_name || expense.description || '').toLowerCase().includes(q)
        const matchStatus = !statusFilter || expense.status === statusFilter
        return matchSearch && matchStatus
      }),
    [expenses, search, statusFilter]
  )

  const active = expenses.filter((expense) => expense.status !== 'cancelled')
  const totals = {
    spent: active.reduce((sum, expense) => sum + Number(expense.amount || 0), 0),
    paid: expenses.reduce((sum, expense) => sum + Number(expense.paid_amount || 0), 0),
    outstanding: active
      .filter((expense) => ['approved', 'partially_paid'].includes(String(expense.status)))
      .reduce((sum, expense) => sum + Number(expense.outstanding_amount || 0), 0),
    drafts: expenses.filter((expense) => expense.status === 'draft').length,
  }

  const openNew = () => {
    setEditing(null)
    setDialogOpen(true)
  }

  const openEdit = (row: any) => {
    setEditing({ row, items: Array.isArray(row.items) ? row.items : [] })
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
    const result = await sendDocument(companyId, 'expense', row.id, action, reason)
    if (result.ok) flash('ok', action === 'cancel' ? 'Cancelled' : action === 'resend' ? 'Sent again' : 'Sent')
    else flash('error', result.error || 'Could not send')
    await load()
    setBusyId(null)
  }

  const remove = async (row: any) => {
    if (row.status !== 'draft') return
    if (!window.confirm('Delete this draft?')) return
    setBusyId(row.id)
    await supabase.from('expenses').delete().eq('id', row.id)
    await load()
    setBusyId(null)
  }

  return (
    <div className="p-6 lg:p-8 max-w-[1400px] mx-auto animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold text-foreground tracking-tight">Expenses</h1>
        <Button size="sm" onClick={openNew}>
          <Plus className="w-4 h-4 mr-1.5" />
          New expense
        </Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6 stagger-children">
        {[
          { label: 'Spent', value: formatMoney(totals.spent, currency), icon: Receipt, gradient: 'from-slate-500 to-slate-600' },
          { label: 'Paid', value: formatMoney(totals.paid, currency), icon: Banknote, gradient: 'from-emerald-500 to-green-600' },
          { label: 'Outstanding', value: formatMoney(totals.outstanding, currency), icon: Send, gradient: 'from-blue-500 to-blue-600' },
          { label: 'Drafts', value: String(totals.drafts), icon: Pencil, gradient: 'from-amber-500 to-orange-600' },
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
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="premium-table">
            <thead>
              <tr>
                <th>Expense</th>
                <th>Payee</th>
                <th>Date</th>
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
                    No expenses
                  </td>
                </tr>
              ) : (
                filtered.map((expense) => {
                  const busy = busyId === expense.id
                  const balance = Number(
                    expense.outstanding_amount ?? Number(expense.amount || 0) - Number(expense.paid_amount || 0)
                  )
                  return (
                    <tr key={expense.id} className="group">
                      <td>
                        <p className="font-semibold text-foreground tabular-nums">{expense.expense_number || '-'}</p>
                        <p className="text-[11px] text-muted-foreground capitalize">{expense.category}</p>
                      </td>
                      <td className="text-muted-foreground">{expense.payee_name || expense.description}</td>
                      <td className="text-xs text-muted-foreground">{expense.expense_date}</td>
                      <td className="text-right">
                        <p className="font-mono font-bold tabular-nums">{formatMoney(expense.amount, currency)}</p>
                        <p className="text-[11px] text-muted-foreground">Paid {formatMoney(expense.paid_amount, currency)}</p>
                        <p className="text-[11px] text-muted-foreground/70">Balance {formatMoney(balance, currency)}</p>
                      </td>
                      <td>
                        <StatusPill status={expense.status} />
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-1">
                          {expense.document_url ? (
                            <a
                              href={expense.document_url}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 rounded-lg text-muted-foreground/50 hover:text-foreground hover:bg-muted transition-colors"
                              title="PDF"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </a>
                          ) : null}
                          {expense.status === 'draft' ? (
                            <>
                              <button
                                onClick={() => openEdit(expense)}
                                className="p-1.5 rounded-lg text-muted-foreground/50 hover:text-foreground hover:bg-muted transition-colors"
                                title="Edit"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => act(expense, 'issue')}
                                disabled={busy}
                                className="p-1.5 rounded-lg text-primary/70 hover:text-primary hover:bg-primary/10 transition-colors"
                                title="Approve and send"
                              >
                                <Send className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => remove(expense)}
                                disabled={busy}
                                className="p-1.5 rounded-lg text-muted-foreground/40 hover:text-red-500 hover:bg-red-50 transition-colors"
                                title="Delete"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          ) : (
                            <>
                              {['approved', 'partially_paid'].includes(String(expense.status)) ? (
                                <Link
                                  href={`/app/accounting/debit-notes?expense=${expense.id}`}
                                  className="p-1.5 rounded-lg text-emerald-600/70 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
                                  title="Record payment"
                                >
                                  <Banknote className="w-4 h-4" />
                                </Link>
                              ) : null}
                              <button
                                onClick={() => act(expense, 'resend')}
                                disabled={busy}
                                className="p-1.5 rounded-lg text-muted-foreground/50 hover:text-foreground hover:bg-muted transition-colors"
                                title="Send again"
                              >
                                <Send className="w-4 h-4" />
                              </button>
                              {expense.status !== 'cancelled' && Number(expense.paid_amount || 0) === 0 ? (
                                <button
                                  onClick={() => act(expense, 'cancel')}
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
          mode="expense"
          companyId={companyId}
          userId={userId}
          company={setup.company}
          contacts={setup.contacts.filter((contact) => contact.role !== 'customer')}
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
