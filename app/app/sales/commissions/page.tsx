'use client'

import { useEffect, useState } from 'react'
import { getSessionContext } from '@/lib/company-context'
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
import { MoneyCell, UserCell } from '@/components/product/cells'
import { logEcosystemEvent, allocateToFund } from '@/lib/ecosystem'
import PaymentModal from '@/components/payment-modal'
import { FormDialog, FormGrid, FormSection } from '@/components/product/form-dialog'
import { Field } from '@/components/finance/primitives'

export default function CommissionsPage() {
  const [companyId, setCompanyId] = useState<string | null>(null)
  const [employees, setEmployees] = useState<any[]>([])
  const [orders, setOrders] = useState<any[]>([])
  const [commissions, setCommissions] = useState<any[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [form, setForm] = useState({ employee_id: '', sales_order_id: '', commission_rate: '' })
  const [dialogOpen, setDialogOpen] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const [ecosystemMsg, setEcosystemMsg] = useState<string | null>(null)
  const [payCommission, setPayCommission] = useState<any | null>(null)

  const loadData = async () => {
    const ctx = await getSessionContext(); if (!ctx?.companyId) return
    setCompanyId(ctx.companyId); setUserId(ctx.userId)
    const [eRes, oRes, cRes] = await Promise.all([
      supabase.from('company_employees').select('id, users(full_name)').eq('company_id', ctx.companyId).eq('status', 'active'),
      supabase.from('sales_orders').select('id, order_number, total_amount').eq('company_id', ctx.companyId).order('created_at', { ascending: false }),
      supabase.from('sales_commissions').select('*, company_employees(users(full_name)), sales_orders(order_number,total_amount)').eq('company_id', ctx.companyId).order('created_at', { ascending: false }),
    ])
    setEmployees(eRes.data||[]); setOrders(oRes.data||[]); setCommissions(cRes.data||[])
  }
  useEffect(()=>{loadData()},[])

  const filtered = commissions.filter((c)=>{const s=!searchQuery||c.company_employees?.users?.full_name?.toLowerCase().includes(searchQuery.toLowerCase())||c.sales_orders?.order_number?.toLowerCase().includes(searchQuery.toLowerCase()); const st=!statusFilter||c.status===statusFilter; return s&&st})

  const addCommission = async () => {
    if (!companyId || !form.employee_id || !form.sales_order_id || !form.commission_rate) return
    const order = orders.find((o:any)=>o.id===form.sales_order_id); if (!order) return
    const rate = Number(form.commission_rate)
    await supabase.from('sales_commissions').insert({
      company_id: companyId,
      employee_id: form.employee_id,
      sales_order_id: form.sales_order_id,
      commission_rate: rate,
      commission_amount: Number(order.total_amount || 0) * (rate / 100),
      status: 'pending',
    })
    setForm({ employee_id: '', sales_order_id: '', commission_rate: '' })
    setDialogOpen(false)
    await loadData()
  }

  const updateCommissionStatus = async (id: string, newStatus: string, amount: number) => {
    if (!companyId) return
    await supabase.from('sales_commissions').update({ status: newStatus }).eq('id', id)

    if (newStatus === 'paid' && amount > 0) {
      await logEcosystemEvent({ companyId, eventType: 'commission_paid', sourceTable: 'sales_commissions', sourceId: id, payload: { amount } })
      const alloc = await allocateToFund({ companyId, grossAmount: amount, profitEstimatePct: 0.15, sourceDescription: 'Commission payout', sourceTable: 'sales_commissions', sourceId: id })
      if (alloc) {
        setEcosystemMsg(`Commission paid. ${alloc.currency} ${alloc.netToFund.toLocaleString()} allocated to fund.`)
        setTimeout(() => setEcosystemMsg(null), 5000)
      }
    }
    await loadData()
  }

  const actions = (c: any) => {
    if (c.status === 'paid') return null
    return (
      <div className="flex items-center justify-end gap-1">
        {c.status === 'approved' ? (
          <Button variant="ghost" size="sm" className="h-7 text-[11px] text-success" onClick={() => setPayCommission(c)}>
            <Banknote className="h-3.5 w-3.5" /> Pay
          </Button>
        ) : null}
        <select className="form-select w-auto py-1 text-xs" defaultValue="" onChange={(e) => { if (e.target.value) updateCommissionStatus(c.id, e.target.value, Number(c.commission_amount || 0)); e.target.value = '' }}>
          <option value="" disabled>More...</option>
          {c.status === 'pending' && <option value="approved">→ Approve</option>}
          <option value="paid">→ Mark Paid (manual)</option>
        </select>
      </div>
    )
  }

  const columns: DataTableColumn<any>[] = [
    { key: 'employee', header: 'Employee', cell: (c) => <UserCell name={c.company_employees?.users?.full_name || '-'} /> },
    { key: 'order', header: 'Order', cell: (c) => <span className="font-mono text-[12px] text-muted-foreground">{c.sales_orders?.order_number || '-'}</span> },
    { key: 'rate', header: 'Rate', align: 'right', cell: (c) => <span className="font-mono text-[12px]">{Number(c.commission_rate || 0).toFixed(2)}%</span> },
    { key: 'amount', header: 'Amount', align: 'right', cell: (c) => <MoneyCell value={c.commission_amount} /> },
    {
      key: 'status',
      header: 'Status',
      cell: (c) => (
        <span className="inline-flex items-center gap-1.5">
          <StatusBadge status={c.status} />
          {c.status === 'paid' ? <span className="inline-flex items-center gap-0.5 text-[9px] text-success"><Landmark className="h-2.5 w-2.5" />Fund</span> : null}
        </span>
      ),
    },
    { key: 'actions', header: '', align: 'right', width: '160px', cell: (c) => <div className="flex justify-end">{actions(c)}</div> },
  ]

  return (
    <div className="p-6 lg:p-8 max-w-[1200px] mx-auto animate-fade-in space-y-6">
      <PageHeader
        eyebrow="Sales"
        title="Sales Commissions"
        meta={<><span>{commissions.length} commissions</span><span className="h-1 w-1 rounded-full bg-faint" /><span>{filtered.length} shown</span></>}
        actions={<Button size="sm" className="h-9" onClick={() => setDialogOpen(true)}>New commission</Button>}
      />

      {ecosystemMsg && (
        <Card className="p-3 border-emerald-200 bg-emerald-50/80">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-emerald-100"><Landmark className="w-3.5 h-3.5 text-emerald-600" /></div>
            <p className="text-xs font-medium text-emerald-700">{ecosystemMsg}</p>
          </div>
        </Card>
      )}

      <DataTable
        data={filtered}
        columns={columns}
        getRowId={(c: any) => c.id}
        density="compact"
        empty={{ title: 'No commissions found', description: 'Record a commission to start tracking payouts.', icon: <Search className="h-5 w-5 text-muted-foreground" />, action: <Button size="sm" onClick={() => setDialogOpen(true)}>New commission</Button> }}
        toolbar={
          <FilterBar actions={<span className="text-[11px] text-muted-foreground">{filtered.length} of {commissions.length}</span>}>
            <SearchInput value={searchQuery} onChange={setSearchQuery} placeholder="Search employee or order" className="w-full sm:w-64" />
            <select className="form-select w-auto" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} aria-label="Filter by status">
              <option value="">All Status</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="paid">Paid</option>
            </select>
          </FilterBar>
        }
        mobileCard={(c: any) => (
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-[12px] font-medium">{c.company_employees?.users?.full_name || '-'}</p>
              <p className="font-mono text-[11px] text-muted-foreground">{c.sales_orders?.order_number || '-'}</p>
              <div className="mt-1.5"><StatusBadge status={c.status} /></div>
            </div>
            <div className="flex flex-col items-end gap-1">
              <MoneyCell value={c.commission_amount} />
              <div className="flex gap-0.5">{actions(c)}</div>
            </div>
          </div>
        )}
      />
      {payCommission && companyId && (
        <PaymentModal
          open={!!payCommission}
          onClose={() => setPayCommission(null)}
          onSuccess={async () => {
            await updateCommissionStatus(payCommission.id, 'paid', Number(payCommission.commission_amount || 0))
            setPayCommission(null)
          }}
          companyId={companyId}
          userId={userId || undefined}
          direction="disbursement"
          module="commissions"
          moduleReferenceId={payCommission.id}
          moduleReferenceType="sales_commissions"
          amount={Number(payCommission.commission_amount || 0)}
          title={`Pay Commission, ${payCommission.company_employees?.users?.full_name || 'Employee'}`}
          description={`Commission on order ${payCommission.sales_orders?.order_number || ''}`}
          metadata={{ employee: payCommission.company_employees?.users?.full_name, order: payCommission.sales_orders?.order_number }}
        />
      )}

      <FormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="Record commission"
        description="Commission is calculated from the selected order total and starts as pending."
        footer={
          <>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={addCommission} disabled={!form.employee_id || !form.sales_order_id || !form.commission_rate}>Record commission</Button>
          </>
        }
      >
        <FormSection title="Commission">
          <FormGrid columns={2}>
            <Field label="Employee">
              <select className="form-select" value={form.employee_id} onChange={e => setForm({ ...form, employee_id: e.target.value })}>
                <option value="">Select employee</option>
                {employees.map((e: any) => <option key={e.id} value={e.id}>{e.users?.full_name}</option>)}
              </select>
            </Field>
            <Field label="Sales order">
              <select className="form-select" value={form.sales_order_id} onChange={e => setForm({ ...form, sales_order_id: e.target.value })}>
                <option value="">Select order</option>
                {orders.map((o: any) => <option key={o.id} value={o.id}>{o.order_number} ({Number(o.total_amount).toLocaleString()})</option>)}
              </select>
            </Field>
            <Field label="Rate %">
              <Input type="number" min={0} max={100} step={0.01} placeholder="0" value={form.commission_rate} onChange={e => setForm({ ...form, commission_rate: e.target.value })} />
            </Field>
          </FormGrid>
        </FormSection>
      </FormDialog>
    </div>
  )
}
