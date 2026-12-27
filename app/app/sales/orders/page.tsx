'use client'

import { useEffect, useState } from 'react'
import { getSessionContext } from '@/lib/company-context'
import { apiJson } from '@/lib/api'
import { supabase } from '@/lib/supabase'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Search, Landmark, Banknote } from 'lucide-react'
import { PageHeader } from '@/components/product/page-header'
import { DataTable, type DataTableColumn } from '@/components/product/data-table'
import { SearchInput } from '@/components/product/search-input'
import { FilterBar } from '@/components/product/filter-bar'
import { StatusBadge } from '@/components/product/status-badge'
import { MoneyCell, DateCell } from '@/components/product/cells'
import { logEcosystemEvent, allocateToFund } from '@/lib/ecosystem'
import PaymentModal from '@/components/payment-modal'
import { FormDialog, FormGrid, FormSection } from '@/components/product/form-dialog'
import { Field } from '@/components/finance/primitives'

export default function SalesOrdersPage() {
  const [companyId, setCompanyId] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [orders, setOrders] = useState<any[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [form, setForm] = useState({ customer_name: '', customer_email: '', customer_phone: '', order_date: new Date().toISOString().split('T')[0], subtotal: '', tax_amount: '', notes: '' })
  const [dialogOpen, setDialogOpen] = useState(false)
  const [fundAllocMsg, setFundAllocMsg] = useState<string | null>(null)
  const [payOrder, setPayOrder] = useState<any | null>(null)

  const loadData = async () => {
    const ctx = await getSessionContext()
    if (!ctx?.companyId) return
    setCompanyId(ctx.companyId); setUserId(ctx.userId)
    const { data } = await supabase.from('sales_orders').select('*').eq('company_id', ctx.companyId).order('created_at', { ascending: false })
    setOrders(data || [])
  }
  useEffect(() => { loadData() }, [])

  const filtered = orders.filter((o)=>{const s=!searchQuery||o.order_number?.toLowerCase().includes(searchQuery.toLowerCase())||o.customer_name?.toLowerCase().includes(searchQuery.toLowerCase()); const st=!statusFilter||o.status===statusFilter; return s&&st})

  const updateStatus = async (orderId: string, newStatus: string, totalAmount: number) => {
    if (!companyId) return
    await supabase.from('sales_orders').update({ status: newStatus }).eq('id', orderId)

    if (newStatus === 'paid' && totalAmount > 0) {
      await logEcosystemEvent({ companyId, eventType: 'sale_confirmed', sourceTable: 'sales_orders', sourceId: orderId, payload: { total_amount: totalAmount } })
      const alloc = await allocateToFund({ companyId, grossAmount: totalAmount, profitEstimatePct: 0.25, sourceDescription: `Sale order paid`, sourceTable: 'sales_orders', sourceId: orderId })
      if (alloc) {
        setFundAllocMsg(`${alloc.currency} ${alloc.netToFund.toLocaleString()} allocated to fund from this sale`)
        setTimeout(() => setFundAllocMsg(null), 5000)
      }

      // Thank the customer automatically (WhatsApp + email, receipt attached).
      const order = orders.find((o) => o.id === orderId)
      if (order?.customer_email || order?.customer_phone) {
        void apiJson('/api/notify/event', {
          method: 'POST',
          body: JSON.stringify({
            companyId,
            event: 'sales.order',
            dedupeKey: `sales.order:${companyId}:${orderId}:paid`,
            emails: order?.customer_email ? [order.customer_email] : [],
            whatsapp: order?.customer_phone ? [order.customer_phone] : [],
            subjectType: 'sales_order',
            subjectId: orderId,
            data: {
              orderNumber: order?.order_number,
              customerName: order?.customer_name,
              currency: 'UGX',
              total: totalAmount,
            },
          }),
        }).catch((e) => console.error('[sales.order] notify failed', e))
      }
    }
    await loadData()
  }

  const createOrder = async () => {
    if (!companyId || !userId || !form.customer_name || !form.subtotal) return
    const subtotal = Number(form.subtotal), tax = Number(form.tax_amount || 0)
    await supabase.from('sales_orders').insert({
      company_id: companyId,
      order_number: `SO-${Date.now()}`,
      customer_name: form.customer_name,
      customer_email: form.customer_email || null,
      customer_phone: form.customer_phone || null,
      order_date: form.order_date,
      subtotal,
      tax_amount: tax,
      total_amount: subtotal + tax,
      status: 'draft',
      notes: form.notes || null,
      created_by: userId,
    })
    setForm({ customer_name: '', customer_email: '', customer_phone: '', order_date: new Date().toISOString().split('T')[0], subtotal: '', tax_amount: '', notes: '' })
    setDialogOpen(false)
    await loadData()
  }

  const actions = (o: any) => {
    if (o.status === 'paid' || o.status === 'cancelled') return null
    return (
      <div className="flex items-center justify-end gap-1">
        <Button variant="ghost" size="sm" className="h-7 text-[11px] text-success" onClick={() => setPayOrder(o)}>
          <Banknote className="h-3.5 w-3.5" /> Collect
        </Button>
        <select className="form-select w-auto py-1 text-xs" defaultValue="" onChange={(e) => { if (e.target.value) updateStatus(o.id, e.target.value, Number(o.total_amount || 0)); e.target.value = '' }}>
          <option value="" disabled>More...</option>
          {o.status === 'draft' && <option value="pending">→ Pending</option>}
          <option value="paid">→ Mark Paid (manual)</option>
          <option value="cancelled">→ Cancel</option>
        </select>
      </div>
    )
  }

  const columns: DataTableColumn<any>[] = [
    { key: 'order', header: 'Order', cell: (o) => <span className="font-mono text-[12px] text-muted-foreground">{o.order_number}</span> },
    { key: 'customer', header: 'Customer', cell: (o) => <span className="font-medium text-foreground">{o.customer_name}</span> },
    { key: 'date', header: 'Date', cell: (o) => <DateCell value={o.order_date} /> },
    { key: 'total', header: 'Total', align: 'right', cell: (o) => <MoneyCell value={o.total_amount} /> },
    {
      key: 'status',
      header: 'Status',
      cell: (o) => (
        <span className="inline-flex items-center gap-1.5">
          <StatusBadge status={o.status} />
          {o.status === 'paid' ? <span className="inline-flex items-center gap-0.5 text-[9px] text-success"><Landmark className="h-2.5 w-2.5" />Fund</span> : null}
        </span>
      ),
    },
    { key: 'actions', header: '', align: 'right', width: '170px', cell: (o) => <div className="flex justify-end">{actions(o)}</div> },
  ]

  return (
    <div className="p-6 lg:p-8 max-w-[1300px] mx-auto animate-fade-in space-y-6">
      <PageHeader
        eyebrow="Sales"
        title="Sales Orders"
        meta={<><span>{orders.length} orders</span><span className="h-1 w-1 rounded-full bg-faint" /><span>{filtered.length} shown</span></>}
        actions={<Button size="sm" className="h-9" onClick={() => setDialogOpen(true)}>New order</Button>}
      />

      {fundAllocMsg && (
        <Card className="p-3 border-emerald-200 bg-emerald-50/80">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-emerald-100"><Landmark className="w-3.5 h-3.5 text-emerald-600" /></div>
            <p className="text-xs font-medium text-emerald-700">{fundAllocMsg}</p>
          </div>
        </Card>
      )}

      <DataTable
        data={filtered}
        columns={columns}
        getRowId={(order: any) => order.id}
        density="compact"
        empty={{ title: 'No sales orders found', description: 'Create your first sales order to get started.', icon: <Search className="h-5 w-5 text-muted-foreground" />, action: <Button size="sm" onClick={() => setDialogOpen(true)}>New order</Button> }}
        toolbar={
          <FilterBar actions={<span className="text-[11px] text-muted-foreground">{filtered.length} of {orders.length}</span>}>
            <SearchInput value={searchQuery} onChange={setSearchQuery} placeholder="Search order or customer" className="w-full sm:w-64" />
            <select className="form-select w-auto" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} aria-label="Filter by status">
              <option value="">All Status</option><option value="draft">Draft</option><option value="pending">Pending</option><option value="paid">Paid</option><option value="cancelled">Cancelled</option>
            </select>
          </FilterBar>
        }
        mobileCard={(order: any) => (
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-[12px] font-medium">{order.order_number}</p>
              <p className="truncate text-[11px] text-muted-foreground">{order.customer_name}</p>
              <div className="mt-1.5"><StatusBadge status={order.status} /></div>
            </div>
            <div className="flex flex-col items-end gap-1">
              <MoneyCell value={order.total_amount} />
              <div className="flex gap-0.5">{actions(order)}</div>
            </div>
          </div>
        )}
      />
      {payOrder && companyId && (
        <PaymentModal
          open={!!payOrder}
          onClose={() => setPayOrder(null)}
          onSuccess={async () => {
            await updateStatus(payOrder.id, 'paid', Number(payOrder.total_amount || 0))
            setPayOrder(null)
          }}
          companyId={companyId}
          userId={userId || undefined}
          direction="collection"
          module="sales"
          moduleReferenceId={payOrder.id}
          moduleReferenceType="sales_orders"
          amount={Number(payOrder.total_amount || 0)}
          title={`Collect Payment, ${payOrder.order_number}`}
          description={`From ${payOrder.customer_name}`}
          recipientPhone={payOrder.customer_phone || undefined}
          metadata={{ order_number: payOrder.order_number, customer: payOrder.customer_name }}
        />
      )}

      <FormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="New sales order"
        description="Orders start as drafts. Marking one paid triggers the customer receipt and fund allocation."
        wide
        footer={
          <>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={createOrder} disabled={!form.customer_name || !form.subtotal}>Create order</Button>
          </>
        }
      >
        <FormSection title="Customer">
          <FormGrid columns={2}>
            <Field label="Customer name" className="sm:col-span-2">
              <Input placeholder="Customer or company" value={form.customer_name} onChange={e => setForm({ ...form, customer_name: e.target.value })} />
            </Field>
            <Field label="Email">
              <Input type="email" placeholder="customer@example.com" value={form.customer_email} onChange={e => setForm({ ...form, customer_email: e.target.value })} />
            </Field>
            <Field label="Phone / WhatsApp">
              <Input placeholder="2567..." value={form.customer_phone} onChange={e => setForm({ ...form, customer_phone: e.target.value })} />
            </Field>
          </FormGrid>
        </FormSection>
        <FormSection title="Order">
          <FormGrid columns={2}>
            <Field label="Order date">
              <Input type="date" value={form.order_date} onChange={e => setForm({ ...form, order_date: e.target.value })} />
            </Field>
            <Field label="Subtotal">
              <Input type="number" min={0} placeholder="0" value={form.subtotal} onChange={e => setForm({ ...form, subtotal: e.target.value })} />
            </Field>
            <Field label="Tax">
              <Input type="number" min={0} placeholder="0" value={form.tax_amount} onChange={e => setForm({ ...form, tax_amount: e.target.value })} />
            </Field>
            <Field label="Notes" className="sm:col-span-2">
              <Input placeholder="Optional notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
            </Field>
          </FormGrid>
        </FormSection>
      </FormDialog>
    </div>
  )
}
