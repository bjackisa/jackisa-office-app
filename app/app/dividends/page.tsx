'use client'
import { useEffect, useState } from 'react'
import { getSessionContext } from '@/lib/company-context'
import { apiJson } from '@/lib/api'
import { supabase } from '@/lib/supabase'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Search, Users2 } from 'lucide-react'
import { FormDialog, FormGrid, FormSection } from '@/components/product/form-dialog'
import { Field } from '@/components/finance/primitives'
import { PageHeader } from '@/components/product/page-header'
import { DataTable, type DataTableColumn } from '@/components/product/data-table'
import { SearchInput } from '@/components/product/search-input'
import { FilterBar } from '@/components/product/filter-bar'
import { StatusBadge } from '@/components/product/status-badge'
import { MoneyCell, DateCell } from '@/components/product/cells'

export default function DividendsPage() {
  const [companyId, setCompanyId] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [dividends, setDividends] = useState<any[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [allocations, setAllocations] = useState<Record<string, any[]>>({})
  const [distributing, setDistributing] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [form, setForm] = useState({ dividend_date: new Date().toISOString().split('T')[0], total_amount: '', status: 'pending' })
  const [dialogOpen, setDialogOpen] = useState(false)
  const loadData = async () => { const ctx = await getSessionContext(); if (!ctx?.companyId) return; setCompanyId(ctx.companyId); setUserId(ctx.userId || null); const { data } = await supabase.from('dividends').select('*').eq('company_id', ctx.companyId).order('created_at', { ascending: false }); setDividends(data || []); const { data: allocs } = await supabase.from('dividend_allocations').select('dividend_id, employee_id, allocated_amount').in('dividend_id', (data || []).map((d: any) => d.id)); const grouped: Record<string, any[]> = {}; for (const a of allocs || []) { (grouped[a.dividend_id] ||= []).push(a) }; setAllocations(grouped) }
  useEffect(()=>{loadData()},[])
  const filtered = dividends.filter((d)=>{const s=!searchQuery||d.dividend_date?.includes(searchQuery); const st=!statusFilter||d.status===statusFilter; return s&&st})
  const addDividend = async () => { if (!companyId || !form.total_amount) return; await supabase.from('dividends').insert({ company_id: companyId, dividend_date: form.dividend_date, total_amount: Number(form.total_amount), status: form.status }); setForm({ dividend_date: new Date().toISOString().split('T')[0], total_amount: '', status: 'pending' }); await loadData(); setDialogOpen(false) }

  const distribute = async (dividendId: string) => {
    setDistributing(dividendId)
    setMessage(null)
    const { data, error } = await supabase.rpc('jo_distribute_dividend', {
      p_dividend_id: dividendId,
      p_recorded_by: userId,
    })
    if (error) {
      setMessage(error.message)
    } else {
      setMessage(`Dividend distributed: ${Number(data || 0).toLocaleString()} allocated to unit holders pro-rata.`)
      void notifyDividendHolders(dividendId)
      await loadData()
    }
    setDistributing(null)
    setTimeout(() => setMessage(null), 8000)
  }

  /** Tell each unit holder their dividend automatically, with an advice PDF. */
  const notifyDividendHolders = async (dividendId: string) => {
    try {
      if (!companyId) return
      const dividend = dividends.find((d) => d.id === dividendId)
      const { data: allocs } = await supabase
        .from('dividend_allocations')
        .select('employee_id, allocated_amount, company_employees(user_id, users(full_name))')
        .eq('dividend_id', dividendId)
      for (const a of allocs || []) {
        const userId = (a as any).company_employees?.user_id
        const name = (a as any).company_employees?.users?.full_name || 'Member'
        if (!userId) continue
        await apiJson('/api/notify/event', {
          method: 'POST',
          body: JSON.stringify({
            companyId,
            event: 'dividend.declared',
            dedupeKey: `dividend.declared:${dividendId}:${a.employee_id}`,
            userIds: [userId],
            subjectType: 'dividend',
            subjectId: dividendId,
            data: {
              memberName: name,
              amount: Number(a.allocated_amount || 0),
              currency: 'UGX',
              payoutDate: dividend?.dividend_date,
            },
          }),
        })
      }
    } catch (err) {
      console.error('[dividend.declared] notify failed', err)
    }
  }
  const columns: DataTableColumn<any>[] = [
    { key: 'date', header: 'Date', cell: (d) => <DateCell value={d.dividend_date} /> },
    { key: 'amount', header: 'Amount', align: 'right', cell: (d) => <MoneyCell value={d.total_amount} /> },
    { key: 'status', header: 'Status', cell: (d) => <StatusBadge status={d.status} /> },
    {
      key: 'holders',
      header: 'Holders',
      align: 'right',
      cell: (d) => allocations[d.id]?.length ? (
        <span className="inline-flex items-center gap-1 text-[12px] text-muted-foreground"><Users2 className="h-3 w-3" />{allocations[d.id].length}</span>
      ) : <span className="text-[12px] text-muted-foreground">-</span>,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      width: '130px',
      cell: (d) => d.status !== 'paid' ? (
        <Button size="sm" variant="outline" className="h-7" disabled={distributing === d.id} onClick={() => distribute(d.id)}>
          {distributing === d.id ? 'Distributing…' : 'Distribute'}
        </Button>
      ) : null,
    },
  ]

  return (
    <div className="p-6 lg:p-8 max-w-[1100px] mx-auto animate-fade-in space-y-6">
      <PageHeader
        eyebrow="Finance"
        title="Dividends"
        meta={<><span>{dividends.length} dividends</span><span className="h-1 w-1 rounded-full bg-faint" /><span>{filtered.length} shown</span></>}
        actions={<Button size="sm" className="h-9" onClick={() => setDialogOpen(true)}>New dividend</Button>}
      />

      {message && (
        <Card className="p-3 border-primary/20 bg-primary/[0.04]">
          <p className="text-xs font-medium text-primary">{message}</p>
        </Card>
      )}

      <DataTable
        data={filtered}
        columns={columns}
        getRowId={(d: any) => d.id}
        density="compact"
        empty={{ title: 'No dividends found', description: 'Record a dividend to start distributions.', icon: <Search className="h-5 w-5 text-muted-foreground" />, action: <Button size="sm" onClick={() => setDialogOpen(true)}>New dividend</Button> }}
        toolbar={
          <FilterBar actions={<span className="text-[11px] text-muted-foreground">{filtered.length} of {dividends.length}</span>}>
            <SearchInput value={searchQuery} onChange={setSearchQuery} placeholder="Search by date" className="w-full sm:w-64" />
            <select className="form-select w-auto" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} aria-label="Filter by status">
              <option value="">All Status</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="paid">Paid</option>
            </select>
          </FilterBar>
        }
        mobileCard={(d: any) => (
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <DateCell value={d.dividend_date} />
              <div className="mt-1.5"><StatusBadge status={d.status} /></div>
            </div>
            <div className="flex flex-col items-end gap-1">
              <MoneyCell value={d.total_amount} />
              {d.status !== 'paid' ? (
                <Button size="sm" variant="outline" className="h-7" disabled={distributing === d.id} onClick={() => distribute(d.id)}>
                  {distributing === d.id ? 'Distributing…' : 'Distribute'}
                </Button>
              ) : null}
            </div>
          </div>
        )}
      />

      <FormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="New dividend"
        description="Record the dividend pool now. Distribution to unit holders is a separate, deliberate action."
        footer={
          <>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={addDividend} disabled={!form.total_amount}>Create dividend</Button>
          </>
        }
      >
        <FormSection title="Dividend">
          <FormGrid columns={2}>
            <Field label="Dividend date">
              <Input type="date" value={form.dividend_date} onChange={e => setForm({ ...form, dividend_date: e.target.value })} />
            </Field>
            <Field label="Total amount">
              <Input type="number" min={0} placeholder="0" value={form.total_amount} onChange={e => setForm({ ...form, total_amount: e.target.value })} />
            </Field>
            <Field label="Status">
              <select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                <option value="pending">Pending</option><option value="approved">Approved</option><option value="paid">Paid</option>
              </select>
            </Field>
          </FormGrid>
        </FormSection>
      </FormDialog>
    </div>
  )
}
