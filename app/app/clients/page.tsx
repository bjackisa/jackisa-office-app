'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { getSessionContext } from '@/lib/company-context'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { Users, UserPlus, Search, Pencil, Trash2, FileText, Wallet } from 'lucide-react'
import { formatMoney } from '@/lib/finance/money'
import PartyDialog from '@/components/finance/party-dialog'
import { BlurDialog } from '@/components/finance/primitives'
import type { Customer } from '@/lib/finance/types'

interface ClientRow extends Customer {
  invoiced: number
  outstanding: number
  invoice_count: number
}

const STATUS_CLASS: Record<string, string> = {
  active: 'badge-success',
  inactive: 'badge-neutral',
  blocked: 'badge-danger',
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
    if (!ctx?.companyId) {
      setLoading(false)
      return
    }
    setCompanyId(ctx.companyId)
    setUserId(ctx.userId)

    const [companyRes, customersRes, invoicesRes] = await Promise.all([
      supabase.from('companies').select('currency').eq('id', ctx.companyId).maybeSingle(),
      supabase
        .from('customers')
        .select('*')
        .eq('company_id', ctx.companyId)
        .in('role', ['customer', 'both'])
        .order('name'),
      supabase
        .from('invoices')
        .select('customer_id, total_amount, outstanding_amount, status')
        .eq('company_id', ctx.companyId),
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
      if (['approved', 'partially_paid', 'overdue'].includes(String(invoice.status))) {
        current.outstanding += Number(invoice.outstanding_amount || 0)
      }
      totals.set(invoice.customer_id, current)
    }

    setClients(
      ((customersRes.data || []) as Customer[]).map((client) => {
        const total = totals.get(client.id) || { invoiced: 0, outstanding: 0, count: 0 }
        return { ...client, invoiced: total.invoiced, outstanding: total.outstanding, invoice_count: total.count }
      })
    )
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return clients.filter((client) => {
      const matchQuery =
        !query ||
        [client.name, client.company_name, client.email, client.phone, client.code, client.city]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query))
      const matchStatus = !statusFilter || client.status === statusFilter
      return matchQuery && matchStatus
    })
  }, [clients, search, statusFilter])

  const totals = useMemo(
    () => ({
      clients: clients.length,
      active: clients.filter((client) => client.status === 'active').length,
      invoiced: clients.reduce((sum, client) => sum + client.invoiced, 0),
      outstanding: clients.reduce((sum, client) => sum + client.outstanding, 0),
    }),
    [clients]
  )

  const openNew = () => {
    setEditing(null)
    setDialogOpen(true)
  }

  const openEdit = (client: Customer) => {
    setEditing(client)
    setDialogOpen(true)
  }

  const remove = async (client: ClientRow) => {
    if (!window.confirm(`Delete ${client.name}?`)) return
    await supabase.from('customers').delete().eq('id', client.id)
    await load()
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-start justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Users className="w-6 h-6 text-primary" /> Clients
        </h1>
        <Button size="sm" onClick={openNew}>
          <UserPlus className="w-4 h-4 mr-2" /> Client
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <Card className="p-4">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Clients</p>
          <p className="text-lg font-semibold mt-1">{totals.clients}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Active</p>
          <p className="text-lg font-semibold mt-1">{totals.active}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground flex items-center gap-1">
            <FileText className="w-3.5 h-3.5" /> Invoiced
          </p>
          <p className="text-lg font-semibold mt-1">{formatMoney(totals.invoiced, currency)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground flex items-center gap-1">
            <Wallet className="w-3.5 h-3.5" /> Outstanding
          </p>
          <p className="text-lg font-semibold mt-1">{formatMoney(totals.outstanding, currency)}</p>
        </Card>
      </div>

      <Card className="p-4 mb-4 grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="md:col-span-2 relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/40" />
          <Input
            className="pl-10"
            placeholder="Search clients"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <select className="form-select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
          <option value="">All status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="blocked">Blocked</option>
        </select>
      </Card>

      <Card className="overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Spinner />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center">
            <div className="w-14 h-14 rounded-2xl bg-muted/40 flex items-center justify-center mx-auto mb-4">
              <Users className="w-6 h-6 text-muted-foreground/25" />
            </div>
            <p className="text-sm text-muted-foreground font-medium">No clients</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="premium-table">
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Contact</th>
                  <th className="text-right">Terms</th>
                  <th className="text-right">Invoiced</th>
                  <th className="text-right">Outstanding</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filtered.map((client) => (
                  <tr key={client.id} className="group">
                    <td>
                      <button className="text-left" onClick={() => setStatement(client)}>
                        <span className="font-medium text-foreground">{client.name}</span>
                        {client.company_name ? (
                          <span className="block text-[11px] text-muted-foreground">{client.company_name}</span>
                        ) : null}
                      </button>
                    </td>
                    <td>
                      <span className="block text-xs text-muted-foreground">{client.email || '—'}</span>
                      <span className="block text-[11px] text-muted-foreground/60">{client.phone || ''}</span>
                    </td>
                    <td className="text-right font-mono text-xs">
                      {client.payment_terms_days ? `${client.payment_terms_days}d` : '—'}
                    </td>
                    <td className="text-right font-mono text-sm tabular-nums">
                      {formatMoney(client.invoiced, currency)}
                    </td>
                    <td className="text-right font-mono text-sm font-bold tabular-nums text-foreground">
                      {formatMoney(client.outstanding, currency)}
                    </td>
                    <td>
                      <span className={`badge ${STATUS_CLASS[client.status] || 'badge-neutral'}`}>{client.status}</span>
                    </td>
                    <td>
                      <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60"
                          onClick={() => openEdit(client)}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          onClick={() => remove(client)}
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
          kind="client"
          companyId={companyId}
          userId={userId}
          party={editing}
          onSaved={load}
        />
      ) : null}

      <BlurDialog
        open={Boolean(statement)}
        onOpenChange={(open) => !open && setStatement(null)}
        title={statement?.name || 'Client'}
      >
        {statement ? (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-border/50 bg-muted/20 px-4 py-3">
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Invoices</p>
                <p className="text-lg font-semibold">{statement.invoice_count}</p>
              </div>
              <div className="rounded-xl border border-border/50 bg-muted/20 px-4 py-3">
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Invoiced</p>
                <p className="text-lg font-semibold">{formatMoney(statement.invoiced, currency)}</p>
              </div>
              <div className="rounded-xl border border-border/50 bg-muted/20 px-4 py-3">
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Outstanding</p>
                <p className="text-lg font-semibold">{formatMoney(statement.outstanding, currency)}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Email</p>
                <p>{statement.email || '—'}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Phone</p>
                <p>{statement.phone || '—'}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Code</p>
                <p className="font-mono text-xs">{statement.code || '—'}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Credit limit</p>
                <p>{formatMoney(statement.credit_limit, currency)}</p>
              </div>
            </div>
          </div>
        ) : null}
      </BlurDialog>
    </div>
  )
}
