'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { getSessionContext } from '@/lib/company-context'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { Truck, Plus, Search, Pencil, Trash2, Receipt, Wallet, ArrowUpRight } from 'lucide-react'
import { formatMoney } from '@/lib/finance/money'
import PartyDialog from '@/components/finance/party-dialog'
import { BlurDialog, Field, SectionTitle } from '@/components/finance/primitives'
import type { Customer, SupplierAccountSummary } from '@/lib/finance/types'

interface SupplierRow extends SupplierAccountSummary {
  customer: Customer
}

interface StatementLine {
  key: string
  date: string
  label: string
  reference: string
  debit: number
  credit: number
  balance: number
}

const STATUS_CLASS: Record<string, string> = {
  active: 'badge-success',
  inactive: 'badge-neutral',
  blocked: 'badge-danger',
  on_hold: 'badge-warning',
  closed: 'badge-neutral',
}

const today = () => new Date().toISOString().slice(0, 10)

export default function SuppliersPage() {
  const [companyId, setCompanyId] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [currency, setCurrency] = useState('UGX')
  const [suppliers, setSuppliers] = useState<SupplierRow[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Customer | null>(null)
  const [account, setAccount] = useState<SupplierRow | null>(null)
  const [statement, setStatement] = useState<StatementLine[]>([])
  const [statementLoading, setStatementLoading] = useState(false)
  const [adjustment, setAdjustment] = useState({ date: today(), type: 'adjustment', amount: '', description: '' })
  const [savingAdjustment, setSavingAdjustment] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const ctx = await getSessionContext()
    if (!ctx?.companyId) {
      setLoading(false)
      return
    }
    setCompanyId(ctx.companyId)
    setUserId(ctx.userId)

    const [companyRes, summaryRes, customersRes] = await Promise.all([
      supabase.from('companies').select('currency').eq('id', ctx.companyId).maybeSingle(),
      supabase.from('supplier_account_summary').select('*').eq('company_id', ctx.companyId),
      supabase.from('customers').select('*').eq('company_id', ctx.companyId).in('role', ['vendor', 'both']),
    ])

    setCurrency(String(companyRes.data?.currency || 'UGX'))
    const byId = new Map((customersRes.data || []).map((row: Customer) => [row.id, row]))
    setSuppliers(
      (summaryRes.data || [])
        .map((row: SupplierAccountSummary) => {
          const customer = byId.get(row.supplier_id)
          return customer ? { ...row, customer } : null
        })
        .filter((row): row is SupplierRow => Boolean(row))
        .sort((a, b) => a.supplier_name.localeCompare(b.supplier_name))
    )
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const loadStatement = useCallback(async (supplier: SupplierRow) => {
    setStatementLoading(true)
    const [expensesRes, notesRes, entriesRes] = await Promise.all([
      supabase
        .from('expenses')
        .select('expense_number, expense_date, description, amount, status')
        .eq('company_id', supplier.company_id)
        .eq('vendor_id', supplier.supplier_id)
        .neq('status', 'cancelled')
        .order('expense_date'),
      supabase
        .from('debit_notes')
        .select('receipt_number, debit_date, reason, amount, status')
        .eq('company_id', supplier.company_id)
        .eq('vendor_id', supplier.supplier_id)
        .eq('status', 'approved')
        .order('debit_date'),
      supabase
        .from('supplier_account_entries')
        .select('id, entry_date, entry_type, amount, description')
        .eq('company_id', supplier.company_id)
        .eq('supplier_id', supplier.supplier_id)
        .order('entry_date'),
    ])

    const raw: Omit<StatementLine, 'balance'>[] = [
      ...(expensesRes.data || []).map((row: any) => ({
        key: `bill-${row.expense_number}`,
        date: row.expense_date,
        label: row.description || 'Bill',
        reference: row.expense_number || '',
        debit: Number(row.amount || 0),
        credit: 0,
      })),
      ...(notesRes.data || []).map((row: any) => ({
        key: `pay-${row.receipt_number}`,
        date: row.debit_date,
        label: row.reason || 'Payment',
        reference: row.receipt_number || '',
        debit: 0,
        credit: Number(row.amount || 0),
      })),
      ...(entriesRes.data || []).map((row: any) => ({
        key: `adj-${row.id}`,
        date: row.entry_date,
        label: row.description || row.entry_type,
        reference: row.entry_type,
        debit: Number(row.amount || 0) > 0 ? Number(row.amount || 0) : 0,
        credit: Number(row.amount || 0) < 0 ? Math.abs(Number(row.amount || 0)) : 0,
      })),
    ].sort((a, b) => String(a.date).localeCompare(String(b.date)))

    let running = Number(supplier.opening_balance || 0)
    setStatement(
      raw.map((line) => {
        running += line.debit - line.credit
        return { ...line, balance: running }
      })
    )
    setStatementLoading(false)
  }, [])

  const openAccount = async (supplier: SupplierRow) => {
    setAccount(supplier)
    setAdjustment({ date: today(), type: 'adjustment', amount: '', description: '' })
    await loadStatement(supplier)
  }

  const addAdjustment = async () => {
    if (!account || !adjustment.amount) return
    setSavingAdjustment(true)
    const amount = Number(adjustment.amount || 0)
    await supabase.from('supplier_account_entries').insert({
      company_id: account.company_id,
      supplier_id: account.supplier_id,
      entry_date: adjustment.date,
      entry_type: adjustment.type,
      amount: adjustment.type === 'credit' ? -Math.abs(amount) : Math.abs(amount),
      description: adjustment.description.trim() || (adjustment.type === 'credit' ? 'Credit' : 'Adjustment'),
      created_by: userId,
    })
    setAdjustment({ date: today(), type: 'adjustment', amount: '', description: '' })
    setSavingAdjustment(false)
    await loadStatement(account)
    await load()
  }

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return suppliers.filter(
      (supplier) =>
        !query ||
        [supplier.supplier_name, supplier.supplier_category, supplier.email, supplier.phone, supplier.city]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query))
    )
  }, [suppliers, search])

  const totals = useMemo(
    () => ({
      suppliers: suppliers.length,
      billed: suppliers.reduce((sum, supplier) => sum + Number(supplier.total_billed || 0), 0),
      paid: suppliers.reduce((sum, supplier) => sum + Number(supplier.total_paid || 0), 0),
      balance: suppliers.reduce((sum, supplier) => sum + Number(supplier.balance || 0), 0),
    }),
    [suppliers]
  )

  const openNew = () => {
    setEditing(null)
    setDialogOpen(true)
  }

  const openEdit = (supplier: SupplierRow) => {
    setEditing(supplier.customer)
    setDialogOpen(true)
  }

  const remove = async (supplier: SupplierRow) => {
    if (!window.confirm(`Delete ${supplier.supplier_name}?`)) return
    await supabase.from('customers').delete().eq('id', supplier.supplier_id)
    await load()
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-start justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Truck className="w-6 h-6 text-primary" /> Suppliers
        </h1>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href="/app/accounting/expenses">
              <Receipt className="w-4 h-4 mr-2" /> Bill
            </Link>
          </Button>
          <Button size="sm" onClick={openNew}>
            <Plus className="w-4 h-4 mr-2" /> Supplier
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <Card className="p-4">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Suppliers</p>
          <p className="text-lg font-semibold mt-1">{totals.suppliers}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Billed</p>
          <p className="text-lg font-semibold mt-1">{formatMoney(totals.billed, currency)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Paid</p>
          <p className="text-lg font-semibold mt-1">{formatMoney(totals.paid, currency)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground flex items-center gap-1">
            <Wallet className="w-3.5 h-3.5" /> Balance
          </p>
          <p className="text-lg font-semibold mt-1">{formatMoney(totals.balance, currency)}</p>
        </Card>
      </div>

      <Card className="p-4 mb-4">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/40" />
          <Input
            className="pl-10"
            placeholder="Search suppliers"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      </Card>

      <Card className="overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Spinner />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center">
            <div className="w-14 h-14 rounded-2xl bg-muted/40 flex items-center justify-center mx-auto mb-4">
              <Truck className="w-6 h-6 text-muted-foreground/25" />
            </div>
            <p className="text-sm text-muted-foreground font-medium">No suppliers</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="premium-table">
              <thead>
                <tr>
                  <th>Supplier</th>
                  <th>Category</th>
                  <th className="text-right">Bills</th>
                  <th className="text-right">Billed</th>
                  <th className="text-right">Paid</th>
                  <th className="text-right">Balance</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filtered.map((supplier) => (
                  <tr key={supplier.supplier_id} className="group">
                    <td>
                      <button className="text-left" onClick={() => openAccount(supplier)}>
                        <span className="font-medium text-foreground">{supplier.supplier_name}</span>
                        <span className="block text-[11px] text-muted-foreground">{supplier.email || supplier.phone || ''}</span>
                      </button>
                    </td>
                    <td className="text-xs text-muted-foreground">{supplier.supplier_category || '—'}</td>
                    <td className="text-right font-mono text-xs">{supplier.bill_count}</td>
                    <td className="text-right font-mono text-sm tabular-nums">
                      {formatMoney(supplier.total_billed, currency)}
                    </td>
                    <td className="text-right font-mono text-sm tabular-nums">
                      {formatMoney(supplier.total_paid, currency)}
                    </td>
                    <td className="text-right font-mono text-sm font-bold tabular-nums text-foreground">
                      {formatMoney(supplier.balance, currency)}
                    </td>
                    <td>
                      <span className={`badge ${STATUS_CLASS[supplier.status] || 'badge-neutral'}`}>
                        {supplier.status}
                      </span>
                    </td>
                    <td>
                      <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60"
                          onClick={() => openEdit(supplier)}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          onClick={() => remove(supplier)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {companyId && userId ? (
        <PartyDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          kind="supplier"
          companyId={companyId}
          userId={userId}
          party={editing}
          onSaved={load}
        />
      ) : null}

      <BlurDialog
        open={Boolean(account)}
        onOpenChange={(open) => !open && setAccount(null)}
        title={account?.supplier_name || 'Supplier'}
        wide
      >
        {account ? (
          <div className="space-y-5">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="rounded-xl border border-border/50 bg-muted/20 px-4 py-3">
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Opening</p>
                <p className="text-base font-semibold">{formatMoney(account.opening_balance, currency)}</p>
              </div>
              <div className="rounded-xl border border-border/50 bg-muted/20 px-4 py-3">
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Billed</p>
                <p className="text-base font-semibold">{formatMoney(account.total_billed, currency)}</p>
              </div>
              <div className="rounded-xl border border-border/50 bg-muted/20 px-4 py-3">
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Paid</p>
                <p className="text-base font-semibold">{formatMoney(account.total_paid, currency)}</p>
              </div>
              <div className="rounded-xl border border-border/50 bg-muted/20 px-4 py-3">
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Balance</p>
                <p className="text-base font-semibold">{formatMoney(account.balance, currency)}</p>
              </div>
            </div>

            <div>
              <SectionTitle
                action={
                  <Link href="/app/accounting/expenses" className="text-[11px] font-medium text-primary flex items-center gap-1">
                    <ArrowUpRight className="w-3 h-3" /> Bill
                  </Link>
                }
              >
                Account
              </SectionTitle>
              {statementLoading ? (
                <div className="flex items-center justify-center py-10">
                  <Spinner />
                </div>
              ) : statement.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">No activity</p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-border/50">
                  <table className="premium-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Entry</th>
                        <th>Ref</th>
                        <th className="text-right">Debit</th>
                        <th className="text-right">Credit</th>
                        <th className="text-right">Balance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {statement.map((line) => (
                        <tr key={line.key}>
                          <td className="font-mono text-xs text-muted-foreground">{line.date}</td>
                          <td className="text-sm">{line.label}</td>
                          <td className="font-mono text-[11px] text-muted-foreground">{line.reference}</td>
                          <td className="text-right font-mono text-sm tabular-nums">
                            {line.debit ? formatMoney(line.debit, currency) : '—'}
                          </td>
                          <td className="text-right font-mono text-sm tabular-nums">
                            {line.credit ? formatMoney(line.credit, currency) : '—'}
                          </td>
                          <td className="text-right font-mono text-sm font-semibold tabular-nums">
                            {formatMoney(line.balance, currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div>
              <SectionTitle>Adjustment</SectionTitle>
              <div className="grid gap-2 sm:grid-cols-4">
                <Field label="Date">
                  <Input
                    type="date"
                    value={adjustment.date}
                    onChange={(event) => setAdjustment({ ...adjustment, date: event.target.value })}
                  />
                </Field>
                <Field label="Type">
                  <select
                    className="form-select"
                    value={adjustment.type}
                    onChange={(event) => setAdjustment({ ...adjustment, type: event.target.value })}
                  >
                    <option value="adjustment">Debit</option>
                    <option value="credit">Credit</option>
                  </select>
                </Field>
                <Field label="Amount">
                  <Input
                    inputMode="decimal"
                    value={adjustment.amount}
                    onChange={(event) => setAdjustment({ ...adjustment, amount: event.target.value })}
                  />
                </Field>
                <Field label="Note">
                  <Input
                    value={adjustment.description}
                    onChange={(event) => setAdjustment({ ...adjustment, description: event.target.value })}
                  />
                </Field>
              </div>
              <div className="mt-3 flex justify-end">
                <Button size="sm" onClick={addAdjustment} disabled={savingAdjustment || !adjustment.amount}>
                  <Plus className="w-4 h-4 mr-2" /> Post
                </Button>
              </div>
            </div>
          </div>
        ) : null}
      </BlurDialog>
    </div>
  )
}
