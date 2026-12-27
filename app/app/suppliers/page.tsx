'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { getSessionContext } from '@/lib/company-context'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { Truck, Plus, Pencil, Trash2, Receipt, Wallet, ArrowUpRight, FileText, Banknote } from 'lucide-react'
import { formatMoney } from '@/lib/finance/money'
import { PageHeader } from '@/components/product/page-header'
import { MetricCard } from '@/components/product/metric-card'
import { DataTable, type DataTableColumn } from '@/components/product/data-table'
import { SearchInput } from '@/components/product/search-input'
import { FilterBar } from '@/components/product/filter-bar'
import { StatusBadge } from '@/components/product/status-badge'
import { MoneyCell, DateCell } from '@/components/product/cells'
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

  const actions = (supplier: SupplierRow) => (
    <div className="flex items-center justify-end gap-0.5">
      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(supplier)} title="Edit"><Pencil className="h-3.5 w-3.5" /></Button>
      <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-danger" onClick={() => remove(supplier)} title="Delete"><Trash2 className="h-3.5 w-3.5" /></Button>
    </div>
  )

  const columns: DataTableColumn<SupplierRow>[] = [
    {
      key: 'supplier',
      header: 'Supplier',
      cell: (supplier) => (
        <button className="text-left" onClick={() => openAccount(supplier)}>
          <span className="text-[12px] font-medium text-foreground">{supplier.supplier_name}</span>
          <span className="block text-[11px] text-muted-foreground">{supplier.email || supplier.phone || ''}</span>
        </button>
      ),
    },
    { key: 'category', header: 'Category', cell: (supplier) => <span className="text-[12px] text-muted-foreground">{supplier.supplier_category || '-'}</span> },
    { key: 'bills', header: 'Bills', align: 'right', cell: (supplier) => <span className="font-mono text-[12px]">{supplier.bill_count}</span> },
    { key: 'billed', header: 'Billed', align: 'right', cell: (supplier) => <MoneyCell value={supplier.total_billed} currency={currency} /> },
    { key: 'paid', header: 'Paid', align: 'right', cell: (supplier) => <MoneyCell value={supplier.total_paid} currency={currency} /> },
    { key: 'balance', header: 'Balance', align: 'right', cell: (supplier) => <MoneyCell value={supplier.balance} currency={currency} /> },
    { key: 'status', header: 'Status', cell: (supplier) => <StatusBadge status={supplier.status} /> },
    { key: 'actions', header: '', align: 'right', width: '80px', cell: (supplier) => actions(supplier) },
  ]

  const statementColumns: DataTableColumn<StatementLine>[] = [
    { key: 'date', header: 'Date', cell: (line) => <DateCell value={line.date} className="font-mono text-[11px]" /> },
    { key: 'label', header: 'Entry', cell: (line) => <span className="text-[12px]">{line.label}</span> },
    { key: 'ref', header: 'Ref', cell: (line) => <span className="font-mono text-[11px] text-muted-foreground">{line.reference}</span> },
    { key: 'debit', header: 'Debit', align: 'right', cell: (line) => line.debit ? <MoneyCell value={line.debit} currency={currency} /> : <span className="text-muted-foreground">-</span> },
    { key: 'credit', header: 'Credit', align: 'right', cell: (line) => line.credit ? <MoneyCell value={line.credit} currency={currency} /> : <span className="text-muted-foreground">-</span> },
    { key: 'balance', header: 'Balance', align: 'right', cell: (line) => <MoneyCell value={line.balance} currency={currency} /> },
  ]

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <PageHeader
        eyebrow="Procurement"
        title="Suppliers"
        meta={<><span>{totals.suppliers} suppliers</span><span className="h-1 w-1 rounded-full bg-faint" /><span>{formatMoney(totals.balance, currency)} balance</span></>}
        actions={
          <>
            <Button variant="outline" size="sm" className="h-9" asChild>
              <Link href="/app/accounting/expenses"><Receipt className="mr-1.5 h-3.5 w-3.5" /> Bill</Link>
            </Button>
            <Button size="sm" className="h-9" onClick={openNew}><Plus className="mr-1.5 h-3.5 w-3.5" /> Supplier</Button>
          </>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <MetricCard label="Suppliers" value={totals.suppliers} icon={Truck} />
        <MetricCard label="Billed" amount={totals.billed} currency={currency} icon={FileText} />
        <MetricCard label="Paid" amount={totals.paid} currency={currency} icon={Banknote} tone="success" />
        <MetricCard label="Balance" amount={totals.balance} currency={currency} icon={Wallet} tone={totals.balance ? 'warning' : 'default'} />
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        getRowId={(supplier: SupplierRow) => supplier.supplier_id}
        loading={loading}
        density="compact"
        empty={{ title: 'No suppliers', description: 'Add your first supplier to start tracking bills.', icon: <Truck className="h-5 w-5 text-muted-foreground" />, action: <Button size="sm" onClick={openNew}>Supplier</Button> }}
        toolbar={
          <FilterBar actions={<span className="text-[11px] text-muted-foreground">{filtered.length} of {suppliers.length}</span>}>
            <SearchInput value={search} onChange={setSearch} placeholder="Search suppliers" className="w-full sm:w-64" />
          </FilterBar>
        }
        mobileCard={(supplier: SupplierRow) => (
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-[12px] font-medium">{supplier.supplier_name}</p>
              <p className="truncate text-[11px] text-muted-foreground">{supplier.email || supplier.phone || '-'}</p>
              <div className="mt-1.5"><StatusBadge status={supplier.status} /></div>
            </div>
            <div className="flex flex-col items-end gap-1">
              <MoneyCell value={supplier.balance} currency={currency} />
              <div className="flex gap-0.5">{actions(supplier)}</div>
            </div>
          </div>
        )}
      />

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
                <DataTable
                  data={statement}
                  columns={statementColumns}
                  getRowId={(line: StatementLine) => line.key}
                  density="compact"
                  variant="flush"
                  className="rounded-xl border border-line/60"
                  empty={{ title: 'No activity' }}
                  mobileCard={(line: StatementLine) => (
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-[12px] font-medium">{line.label}</p>
                        <p className="font-mono text-[11px] text-muted-foreground">{line.date}</p>
                      </div>
                      <MoneyCell value={line.balance} currency={currency} />
                    </div>
                  )}
                />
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
