'use client'

import { useEffect, useState } from 'react'
import { getSessionContext } from '@/lib/company-context'
import { apiJson } from '@/lib/api'
import { supabase } from '@/lib/supabase'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Search, Landmark, TrendingUp, Banknote } from 'lucide-react'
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

  return (
    <div className="p-6 lg:p-8 max-w-[1300px] mx-auto animate-fade-in space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Sales Orders</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Create and manage sales orders</p>
        </div>
        <Button onClick={() => setDialogOpen(true)}>New order</Button>
      </div>

      {fundAllocMsg && (
        <Card className="p-3 border-emerald-200 bg-emerald-50/80">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-emerald-100"><Landmark className="w-3.5 h-3.5 text-emerald-600" /></div>
            <p className="text-xs font-medium text-emerald-700">{fundAllocMsg}</p>
          </div>
        </Card>
      )}

      <Card className="p-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/40" />
            <Input className="pl-10" placeholder="Search order or customer..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
          </div>
          <select className="form-select w-auto" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="">All Status</option><option value="draft">Draft</option><option value="pending">Pending</option><option value="paid">Paid</option><option value="cancelled">Cancelled</option>
          </select>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="premium-table">
            <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th className="text-right">Total</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={5} className="!py-16 text-center">
                  <div className="w-14 h-14 rounded-2xl bg-muted/40 flex items-center justify-center mx-auto mb-4"><Search className="w-6 h-6 text-muted-foreground/25" /></div>
                  <p className="text-sm text-muted-foreground font-medium">No sales orders found</p>
                </td></tr>
              ) : filtered.map((o: any) => (
                <tr key={o.id} className="group">
                  <td className="font-mono text-xs text-muted-foreground">{o.order_number}</td>
                  <td className="font-medium text-foreground">{o.customer_name}</td>
                  <td className="text-xs text-muted-foreground whitespace-nowrap">{o.order_date}</td>
                  <td className="text-right font-mono font-bold tabular-nums text-foreground">{Number(o.total_amount || 0).toLocaleString()}</td>
                  <td>
                    <span className={`badge ${o.status === 'paid' ? 'badge-success' : o.status === 'cancelled' ? 'badge-danger' : o.status === 'pending' ? 'badge-warning' : 'badge-neutral'}`}>{o.status}</span>
                    {o.status === 'paid' && <span className="ml-1.5 inline-flex items-center gap-0.5 text-[9px] text-emerald-600"><Landmark className="w-2.5 h-2.5" />Fund</span>}
                  </td>
                  <td>
                    {o.status !== 'paid' && o.status !== 'cancelled' && (
                      <div className="flex gap-1">
                        <button onClick={() => setPayOrder(o)} className="text-[10px] font-medium px-2 py-1 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors flex items-center gap-1"><Banknote className="w-3 h-3" />Collect</button>
                        <select className="form-select text-xs py-1 w-auto" defaultValue="" onChange={(e) => { if (e.target.value) updateStatus(o.id, e.target.value, Number(o.total_amount || 0)); e.target.value = '' }}>
                          <option value="" disabled>More...</option>
                          {o.status === 'draft' && <option value="pending">→ Pending</option>}
                          <option value="paid">→ Mark Paid (manual)</option>
                          <option value="cancelled">→ Cancel</option>
                        </select>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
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
