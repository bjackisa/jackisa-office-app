'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { getSessionContext } from '@/lib/company-context'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/product/page-header'
import { MetricCard } from '@/components/product/metric-card'
import { DataTable, type DataTableColumn } from '@/components/product/data-table'
import { SearchInput } from '@/components/product/search-input'
import { FilterBar } from '@/components/product/filter-bar'
import { StatusBadge } from '@/components/product/status-badge'
import { MoneyCell } from '@/components/product/cells'
import { formatMoney } from '@/lib/finance/money'
import { formatMoney as formatMoneyCompact } from '@/lib/format'
import PartyDialog from '@/components/finance/party-dialog'
import { BlurDialog } from '@/components/finance/primitives'
import type { Customer } from '@/lib/finance/types'
import { FileText, Pencil, Trash2, UserPlus, Users, Wallet } from 'lucide-react'

interface ClientRow extends Customer {
  invoiced: number
  outstanding: number
  invoice_count: number
}

export default function ClientsPage() {
  const [companyId, setCompanyId] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [currency, setCurrency] = useState('UGX')
  const [clients, setClients] = useState<ClientRow[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Customer | null>(null)
  const [statement, setStatement] = useState<ClientRow | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    const ctx = await getSessionContext()
    if (!ctx?.companyId) { setLoading(false); return }
    setCompanyId(ctx.companyId)
    setUserId(ctx.userId)

    const [companyRes, customersRes, invoicesRes] = await Promise.all([
      supabase.from('companies').select('currency').eq('id', ctx.companyId).maybeSingle(),
      supabase.from('customers').select('*').eq('company_id', ctx.companyId).in('role', ['customer', 'both']).order('name'),
      supabase.from('invoices').select('customer_id, total_amount, outstanding_amount, status').eq('company_id', ctx.companyId),
    ])

    setCurrency(String(companyRes.data?.currency || 'UGX'))
    const totals = new Map<string, { invoiced: number; outstanding: number; count: number }>()
    for (const invoice of invoicesRes.data || []) {
      if (!invoice.customer_id) continue
      const current = totals.get(invoice.customer_id) || { invoiced: 0, outstanding: 0, count: 0 }
      if (invoice.status !== 'cancelled') {
        current.invoiced += Number(invoice.total_amount || 0)
        current.count += 1
      }
      if (['approved', 'partially_paid', 'overdue'].includes(String(invoice.status))) current.outstanding += Number(invoice.outstanding_amount || 0)
      totals.set(invoice.customer_id, current)
    }

    setClients(((customersRes.data || []) as Customer[]).map((client) => {
      const total = totals.get(client.id) || { invoiced: 0, outstanding: 0, count: 0 }
      return { ...client, invoiced: total.invoiced, outstanding: total.outstanding, invoice_count: total.count }
    }))
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return clients.filter((client) => {
      const matchQuery = !query || [client.name, client.company_name, client.email, client.phone, client.code, client.city].filter(Boolean).some((value) => String(value).toLowerCase().includes(query))
      return matchQuery && (!statusFilter || client.status === statusFilter)
    })
  }, [clients, search, statusFilter])

  const totals = useMemo(() => ({
    clients: clients.length,
    active: clients.filter((client) => client.status === 'active').length,
    invoiced: clients.reduce((sum, client) => sum + client.invoiced, 0),
    outstanding: clients.reduce((sum, client) => sum + client.outstanding, 0),
  }), [clients])

  const openNew = () => { setEditing(null); setDialogOpen(true) }
  const openEdit = (client: Customer) => { setEditing(client); setDialogOpen(true) }
  const remove = async (client: ClientRow) => {
    if (!window.confirm(`Delete ${client.name}?`)) return
    await supabase.from('customers').delete().eq('id', client.id)
    toast.success('Client deleted')
    await load()
  }

  const columns: DataTableColumn<ClientRow>[] = [
    {
      key: 'client',
      header: 'Client',
      cell: (client) => (
        <button type="button" className="text-left" onClick={() => setStatement(client)}>
          <p className="text-[12px] font-medium text-foreground hover:underline">{client.name}</p>
          {client.company_name ? <p className="text-[10px] text-muted-foreground">{client.company_name}</p> : null}
        </button>
      ),
    },
    {
      key: 'contact',
      header: 'Contact',
      cell: (client) => (
        <div>
          <p className="text-[11px] text-muted-foreground">{client.email || '—'}</p>
          <p className="text-[10px] text-faint">{client.phone || ''}</p>
        </div>
      ),
    },
    { key: 'terms', header: 'Terms', align: 'right', width: '80px', cell: (client) => <span className="font-mono text-[11px] text-muted-foreground">{client.payment_terms_days ? `${client.payment_terms_days}d` : '—'}</span> },
    { key: 'invoiced', header: 'Invoiced', align: 'right', cell: (client) => <MoneyCell value={client.invoiced} currency={currency} /> },
    { key: 'outstanding', header: 'Outstanding', align: 'right', cell: (client) => <MoneyCell value={client.outstanding} currency={currency} tone={client.outstanding > 0 ? 'negative' : undefined} /> },
    { key: 'status', header: 'Status', align: 'right', cell: (client) => <StatusBadge status={client.status} /> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      width: '70px',
      cell: (client) => (
        <div className="flex items-center justify-end gap-0.5">
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(client)} title="Edit"><Pencil className="h-3.5 w-3.5" /></Button>
          <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-danger" onClick={() => remove(client)} title="Delete"><Trash2 className="h-3.5 w-3.5" /></Button>
        </div>
      ),
    },
  ]

  return (
    <div className="mx-auto max-w-[1440px] p-5 sm:p-6 lg:p-8">
      <PageHeader
        eyebrow="Relationships"
        title="Clients"
        meta={<><span>{totals.clients} clients</span><span className="h-1 w-1 rounded-full bg-faint" /><span>{formatMoney(totals.outstanding, currency)} outstanding</span></>}
        actions={<Button size="sm" className="h-9" onClick={openNew}><UserPlus className="mr-1.5 h-3.5 w-3.5" /> New client</Button>}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <MetricCard label="Clients" value={totals.clients} icon={Users} hint={`${totals.active} active`} />
        <MetricCard label="Active" value={totals.active} icon={Users} tone="success" />
        <MetricCard label="Invoiced" value={formatMoneyCompact(totals.invoiced, currency, true)} icon={FileText} />
        <MetricCard label="Outstanding" value={formatMoneyCompact(totals.outstanding, currency, true)} icon={Wallet} tone={totals.outstanding ? 'warning' : 'default'} />
      </div>

      <div className="mt-4">
        <DataTable
          data={filtered}
          columns={columns}
          getRowId={(client) => client.id}
          loading={loading}
          density="compact"
          empty={{ title: 'No clients yet', description: 'Add a client to start invoicing and tracking balances.', icon: <Users className="h-5 w-5 text-muted-foreground" />, action: <Button size="sm" onClick={openNew}>New client</Button> }}
          toolbar={
            <FilterBar actions={<span className="text-[11px] text-muted-foreground">{filtered.length} of {clients.length}</span>}>
              <SearchInput value={search} onChange={setSearch} placeholder="Search name, email or phone" className="w-full sm:w-64" />
              <select className="form-select w-auto" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter by status">
                <option value="">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="blocked">Blocked</option>
              </select>
            </FilterBar>
          }
          mobileCard={(client) => (
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium">{client.name}</p>
                <p className="truncate text-[11px] text-muted-foreground">{client.email || client.phone || 'No contact'}</p>
                <div className="mt-1.5"><StatusBadge status={client.status} /></div>
              </div>
              <div className="flex flex-col items-end gap-1">
                <MoneyCell value={client.outstanding} currency={currency} tone={client.outstanding > 0 ? 'negative' : undefined} />
                <div className="flex gap-0.5">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(client)} title="Edit"><Pencil className="h-3.5 w-3.5" /></Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-danger" onClick={() => remove(client)} title="Delete"><Trash2 className="h-3.5 w-3.5" /></Button>
                </div>
              </div>
            </div>
          )}
        />
      </div>

      {companyId && userId ? (
        <PartyDialog open={dialogOpen} onOpenChange={setDialogOpen} kind="client" companyId={companyId} userId={userId} party={editing} onSaved={load} />
      ) : null}

      <BlurDialog open={Boolean(statement)} onOpenChange={(open) => !open && setStatement(null)} title={statement?.name || 'Client'}>
        {statement ? (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Invoices', value: statement.invoice_count },
                { label: 'Invoiced', value: formatMoney(statement.invoiced, currency) },
                { label: 'Outstanding', value: formatMoney(statement.outstanding, currency) },
              ].map((item) => (
                <div key={item.label} className="rounded-lg border border-line bg-surface-2 px-3 py-2.5">
                  <p className="text-[10px] uppercase tracking-[0.08em] text-muted-foreground">{item.label}</p>
                  <p className="mt-1 text-[14px] font-semibold tabular-nums">{item.value}</p>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3 text-[12px]">
              {[
                ['Email', statement.email || '—'],
                ['Phone', statement.phone || '—'],
                ['Code', statement.code || '—'],
                ['Credit limit', formatMoney(statement.credit_limit, currency)],
              ].map(([label, value]) => (
                <div key={label}>
                  <p className="text-[10px] uppercase tracking-[0.08em] text-muted-foreground">{label}</p>
                  <p className="mt-0.5">{value}</p>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </BlurDialog>
    </div>
  )
}
