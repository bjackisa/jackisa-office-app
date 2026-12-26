'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { getSessionContext } from '@/lib/company-context'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Plus, Search, Send, XCircle, Trash2, ExternalLink } from 'lucide-react'
import { formatMoney } from '@/lib/finance/money'
import { formatMoney as formatMoneyCompact } from '@/lib/format'
import { sendDocument } from '@/lib/finance/actions'
import { MetricCard } from '@/components/product/metric-card'
import { FileText, Banknote, AlertCircle, Pencil } from 'lucide-react'
import PaymentForm, { type OpenDocument } from '@/components/finance/payment-form'
import { StatusPill } from '@/components/finance/primitives'
import { useFinanceSetup } from '@/components/finance/use-setup'

export default function DebitNotesPage() {
  const [companyId, setCompanyId] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [expenses, setExpenses] = useState<any[]>([])
  const [notes, setNotes] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [preselected, setPreselected] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [notice, setNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)

  const setup = useFinanceSetup(companyId)

  const load = useCallback(async () => {
    try {
      const ctx = await getSessionContext()
      if (!ctx?.companyId) return
      setCompanyId(ctx.companyId)
      setUserId(ctx.userId)

      const [expenseRes, noteRes] = await Promise.all([
        supabase
          .from('expenses')
          .select('id, expense_number, vendor_id, payee_name, payee_email, payee_phone, description, amount, paid_amount, outstanding_amount, status, currency')
          .eq('company_id', ctx.companyId)
          .in('status', ['approved', 'partially_paid'])
          .order('expense_date', { ascending: false }),
        supabase
          .from('debit_notes')
          .select('*')
          .eq('company_id', ctx.companyId)
          .order('created_at', { ascending: false }),
      ])

      setExpenses(expenseRes.data || [])
      setNotes(noteRes.data || [])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const expense = params.get('expense')
    if (expense) {
      setPreselected(expense)
      setDialogOpen(true)
    }
  }, [])

  const flash = (tone: 'ok' | 'error', text: string) => {
    setNotice({ tone, text })
    setTimeout(() => setNotice(null), 6000)
  }

  const currency = setup.company.currency
  const openDocuments: OpenDocument[] = useMemo(
    () =>
      expenses
        .map((expense) => ({
          id: expense.id,
          number: expense.expense_number || expense.description,
          party: expense.payee_name || expense.description,
          partyId: expense.vendor_id,
          partyEmail: expense.payee_email,
          partyPhone: expense.payee_phone,
          total: Number(expense.amount || 0),
          paid: Number(expense.paid_amount || 0),
          balance: Math.max(Number(expense.amount || 0) - Number(expense.paid_amount || 0), 0),
        }))
        .filter((expense) => expense.balance > 0),
    [expenses]
  )

  const debitStats = {
    issued: notes.reduce((sum, note) => sum + Number(note.amount || 0), 0),
    settled: notes.filter((n) => n.status === 'approved').reduce((sum, note) => sum + Number(note.amount || 0), 0),
    pending: notes.filter((n) => n.status === 'draft').reduce((sum, note) => sum + Number(note.amount || 0), 0),
    count: notes.length,
  }

  const filtered = useMemo(
    () =>
      notes.filter((note) => {
        const q = search.toLowerCase()
        const matchSearch =
          !search ||
          String(note.receipt_number || note.debit_note_number || '').toLowerCase().includes(q) ||
          String(note.payee_name || '').toLowerCase().includes(q) ||
          String(note.expense_number || '').toLowerCase().includes(q)
        const matchStatus = !statusFilter || note.status === statusFilter
        return matchSearch && matchStatus
      }),
    [notes, search, statusFilter]
  )

  const act = async (note: any, action: 'issue' | 'resend' | 'cancel') => {
    if (!companyId) return
    let reason: string | undefined
    if (action === 'cancel') {
      const answer = window.prompt('Cancellation reason')
      if (answer === null) return
      reason = answer
    }
    setBusyId(note.id)
    const result = await sendDocument(companyId, 'debit_note', note.id, action, reason)
    if (result.ok) flash('ok', action === 'cancel' ? 'Cancelled' : action === 'resend' ? 'Sent again' : 'Sent')
    else flash('error', result.error || 'Could not send')
    await load()
    setBusyId(null)
  }

  const remove = async (note: any) => {
    if (note.status !== 'draft') return
    if (!window.confirm('Delete this draft?')) return
    setBusyId(note.id)
    await supabase.from('debit_notes').delete().eq('id', note.id)
    await load()
    setBusyId(null)
  }

  return (
    <div className="p-6 lg:p-8 max-w-[1200px] mx-auto animate-fade-in">
      <div className="flex items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold text-foreground tracking-tight">Debit notes</h1>
        <Button
          size="sm"
          onClick={() => {
            setPreselected(null)
            setDialogOpen(true)
          }}
        >
          <Plus className="w-4 h-4 mr-1.5" />
          New voucher
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4 mb-6">
        <MetricCard label="Issued" value={formatMoneyCompact(debitStats.issued, currency, true)} icon={FileText} hint={`${debitStats.count} vouchers`} />
        <MetricCard label="Settled" value={formatMoneyCompact(debitStats.settled, currency, true)} icon={Banknote} tone="success" />
        <MetricCard label="Pending" value={formatMoneyCompact(debitStats.pending, currency, true)} icon={Pencil} tone={debitStats.pending ? 'warning' : 'default'} />
        <MetricCard label="Count" value={debitStats.count} icon={AlertCircle} tone="default" hint="Total vouchers" />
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
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="premium-table">
            <thead>
              <tr>
                <th>Voucher</th>
                <th>Expense</th>
                <th>Payee</th>
                <th>Date</th>
                <th className="text-right">Amount</th>
                <th className="text-right">Balance</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="!py-16 text-center text-sm text-muted-foreground">
                    Loading
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="!py-16 text-center text-sm text-muted-foreground">
                    No vouchers
                  </td>
                </tr>
              ) : (
                filtered.map((note) => {
                  const busy = busyId === note.id
                  return (
                    <tr key={note.id} className="group">
                      <td className="font-semibold tabular-nums">{note.receipt_number || note.debit_note_number}</td>
                      <td className="text-muted-foreground tabular-nums">{note.expense_number || '-'}</td>
                      <td className="text-muted-foreground">{note.payee_name || '-'}</td>
                      <td className="text-xs text-muted-foreground">{note.debit_date}</td>
                      <td className="text-right font-mono font-bold tabular-nums">{formatMoney(note.amount, currency)}</td>
                      <td className="text-right text-sm tabular-nums text-muted-foreground">
                        {note.balance_after === null || note.balance_after === undefined ? '-' : formatMoney(note.balance_after, currency)}
                      </td>
                      <td>
                        <StatusPill status={note.status} />
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-1">
                          {note.document_url ? (
                            <a
                              href={note.document_url}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 rounded-lg text-muted-foreground/50 hover:text-foreground hover:bg-muted transition-colors"
                              title="PDF"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </a>
                          ) : null}
                          {note.status === 'draft' ? (
                            <>
                              <button
                                onClick={() => act(note, 'issue')}
                                disabled={busy}
                                className="p-1.5 rounded-lg text-primary/70 hover:text-primary hover:bg-primary/10 transition-colors"
                                title="Approve and send"
                              >
                                <Send className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => remove(note)}
                                disabled={busy}
                                className="p-1.5 rounded-lg text-muted-foreground/40 hover:text-red-500 hover:bg-red-50 transition-colors"
                                title="Delete"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          ) : note.status === 'approved' ? (
                            <>
                              <button
                                onClick={() => act(note, 'resend')}
                                disabled={busy}
                                className="p-1.5 rounded-lg text-muted-foreground/50 hover:text-foreground hover:bg-muted transition-colors"
                                title="Send again"
                              >
                                <Send className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => act(note, 'cancel')}
                                disabled={busy}
                                className="p-1.5 rounded-lg text-muted-foreground/40 hover:text-amber-600 hover:bg-amber-50 transition-colors"
                                title="Cancel"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            </>
                          ) : null}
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
        <PaymentForm
          open={dialogOpen}
          onOpenChange={(open) => {
            setDialogOpen(open)
            if (!open) setPreselected(null)
          }}
          mode="debit_note"
          companyId={companyId}
          userId={userId}
          currency={currency}
          documents={openDocuments}
          preselectedId={preselected}
          onSaved={() => {
            load()
            setup.reload()
          }}
        />
      ) : null}
    </div>
  )
}
