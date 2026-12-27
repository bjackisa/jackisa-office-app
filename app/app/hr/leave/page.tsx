'use client'

import { useEffect, useMemo, useState } from 'react'
import { getSessionContext } from '@/lib/company-context'
import { supabase } from '@/lib/supabase'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Zap } from 'lucide-react'
import { logEcosystemEvent } from '@/lib/ecosystem'
import { apiJson } from '@/lib/api'
import { PageHeader } from '@/components/product/page-header'
import { DataTable, type DataTableColumn } from '@/components/product/data-table'
import { SearchInput } from '@/components/product/search-input'
import { FilterBar } from '@/components/product/filter-bar'
import { StatusBadge } from '@/components/product/status-badge'
import { DateCell, UserCell } from '@/components/product/cells'
import { FormDialog, FormGrid, FormSection } from '@/components/product/form-dialog'
import { Field } from '@/components/finance/primitives'

export default function LeavePage() {
  const [companyId, setCompanyId] = useState<string | null>(null)
  const [requests, setRequests] = useState<any[]>([])
  const [types, setTypes] = useState<any[]>([])
  const [employees, setEmployees] = useState<any[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [form, setForm] = useState({ employee_id: '', leave_type_id: '', start_date: '', end_date: '', reason: '' })
  const [dialogOpen, setDialogOpen] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const [ecosystemMsg, setEcosystemMsg] = useState<string | null>(null)

  const loadData = async () => {
    const ctx = await getSessionContext()
    if (!ctx?.companyId) return
    setCompanyId(ctx.companyId)
    setUserId(ctx.userId)

    const [reqRes, typeRes, empRes] = await Promise.all([
      supabase.from('leave_requests').select('*, leave_types(name), company_employees(users(full_name))').eq('company_id', ctx.companyId).order('created_at', { ascending: false }),
      supabase.from('leave_types').select('*').eq('company_id', ctx.companyId).order('name'),
      supabase.from('company_employees').select('id, user_id, users(full_name)').eq('company_id', ctx.companyId).eq('status', 'active'),
    ])

    setRequests(reqRes.data || [])
    setTypes(typeRes.data || [])
    setEmployees(empRes.data || [])
  }

  useEffect(() => { loadData() }, [])

  const submitRequest = async () => {
    if (!companyId || !form.employee_id || !form.leave_type_id || !form.start_date || !form.end_date) return
    const start = new Date(form.start_date)
    const end = new Date(form.end_date)
    const days = Math.max(1, Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1)

    await supabase.from('leave_requests').insert({
      company_id: companyId,
      employee_id: form.employee_id,
      leave_type_id: form.leave_type_id,
      start_date: form.start_date,
      end_date: form.end_date,
      days_count: days,
      reason: form.reason || null,
      status: 'pending',
    })

    // Tell the company admins a request is waiting for them.
    const employee = employees.find((e) => e.id === form.employee_id)
    const leaveType = types.find((t) => t.id === form.leave_type_id)
    void apiJson('/api/notify/event', {
      method: 'POST',
      body: JSON.stringify({
        companyId,
        event: 'leave.requested',
        dedupeKey: `leave.requested:${companyId}:${form.employee_id}:${form.start_date}:${form.end_date}`,
        notifyCompanyAdmins: true,
        subjectType: 'leave',
        data: {
          employeeName: employee?.users?.full_name || 'Employee',
          leaveType: leaveType?.name || 'Leave',
          startDate: form.start_date,
          endDate: form.end_date,
          days,
        },
      }),
    }).catch((e) => console.error('[leave.requested] notify failed', e))

    setForm({ employee_id: '', leave_type_id: '', start_date: '', end_date: '', reason: '' })
    setDialogOpen(false)
    await loadData()
  }

  const updateLeaveStatus = async (id: string, newStatus: string, employeeId: string, days: number) => {
    if (!companyId) return
    await supabase.from('leave_requests').update({ status: newStatus }).eq('id', id)

    // Tell the employee the outcome automatically.
    const employee = employees.find((e) => e.id === employeeId)
    if (employee?.user_id) {
      void apiJson('/api/notify/event', {
        method: 'POST',
        body: JSON.stringify({
          companyId,
          event: 'leave.decided',
          dedupeKey: `leave.decided:${id}:${newStatus}`,
          userIds: [employee.user_id],
          subjectType: 'leave',
          subjectId: id,
          data: {
            employeeName: employee?.users?.full_name || 'Employee',
            status: newStatus,
            startDate: requests.find((r) => r.id === id)?.start_date,
            endDate: requests.find((r) => r.id === id)?.end_date,
          },
        }),
      }).catch((e) => console.error('[leave.decided] notify failed', e))
    }

    if (newStatus === 'approved') {
      await logEcosystemEvent({ companyId, eventType: 'leave_approved', sourceTable: 'leave_requests', sourceId: id, payload: { employee_id: employeeId, days, status: newStatus } })
      setEcosystemMsg(`Leave approved (${days} days). Ecosystem event logged for fund signal calculation.`)
      setTimeout(() => setEcosystemMsg(null), 4000)
    }
    await loadData()
  }

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase()
    const sf = statusFilter.toLowerCase()
    return requests.filter(r => {
      const name = (r.company_employees?.users?.full_name || '').toLowerCase()
      const type = (r.leave_types?.name || '').toLowerCase()
      const reason = (r.reason || '').toLowerCase()
      const status = (r.status || '').toLowerCase()
      const matchSearch = !q || name.includes(q) || type.includes(q) || reason.includes(q)
      const matchStatus = !sf || status.includes(sf) || String(r.days_count || '').includes(sf)
      return matchSearch && matchStatus
    })
  }, [requests, searchQuery, statusFilter])

  const columns: DataTableColumn<any>[] = [
    { key: 'employee', header: 'Employee', cell: (r) => <UserCell name={r.company_employees?.users?.full_name || 'Unknown'} /> },
    { key: 'type', header: 'Leave type', cell: (r) => <span className="text-[12px] text-muted-foreground">{r.leave_types?.name || '-'}</span> },
    {
      key: 'period',
      header: 'Period',
      cell: (r) => (
        <span className="inline-flex items-center gap-1 text-[12px] text-muted-foreground">
          <DateCell value={r.start_date} />
          <span className="text-faint">→</span>
          <DateCell value={r.end_date} />
        </span>
      ),
    },
    { key: 'days', header: 'Days', align: 'right', cell: (r) => <span className="font-mono text-[12px] font-medium tabular-nums">{r.days_count}</span> },
    {
      key: 'status',
      header: 'Status',
      cell: (r) => (
        <div className="flex items-center gap-1">
          <StatusBadge status={r.status} />
          {r.status === 'approved' && <span className="inline-flex items-center gap-0.5 text-[9px] text-info"><Zap className="h-2.5 w-2.5" />Eco</span>}
        </div>
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      width: '120px',
      cell: (r) => r.status === 'pending' ? (
        <div className="flex items-center justify-end gap-1">
          <Button size="sm" variant="ghost" className="h-7 px-2 text-[11px] text-success hover:bg-success-soft" onClick={() => updateLeaveStatus(r.id, 'approved', r.employee_id, r.days_count)}>Approve</Button>
          <Button size="sm" variant="ghost" className="h-7 px-2 text-[11px] text-danger hover:bg-danger-soft" onClick={() => updateLeaveStatus(r.id, 'rejected', r.employee_id, r.days_count)}>Reject</Button>
        </div>
      ) : null,
    },
  ]

  return (
    <div className="mx-auto max-w-[1300px] p-5 sm:p-6 lg:p-8">
      <PageHeader
        eyebrow="HR"
        title="Leave"
        meta={<><span>{requests.length} requests</span><span className="h-1 w-1 rounded-full bg-faint" /><span>{requests.filter((r) => r.status === 'pending').length} pending</span></>}
        actions={<Button size="sm" className="h-9" onClick={() => setDialogOpen(true)}>New request</Button>}
      />

      {ecosystemMsg && (
        <Card className="mb-6 p-3 border-blue-200 bg-blue-50/80">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-blue-100"><Zap className="w-3.5 h-3.5 text-blue-600" /></div>
            <p className="text-xs font-medium text-blue-700">{ecosystemMsg}</p>
          </div>
        </Card>
      )}

      <DataTable
        data={filtered}
        columns={columns}
        getRowId={(r: any) => r.id}
        density="compact"
        empty={{ title: 'No leave requests', description: 'Submit a request to get started.', icon: <Zap className="h-5 w-5 text-muted-foreground" />, action: <Button size="sm" onClick={() => setDialogOpen(true)}>New request</Button> }}
        toolbar={
          <FilterBar actions={<span className="text-[11px] text-muted-foreground">{filtered.length} of {requests.length}</span>}>
            <SearchInput value={searchQuery} onChange={setSearchQuery} placeholder="Search employee, type or reason" className="w-full sm:w-64" />
            <select className="form-select w-auto" value={statusFilter} onChange={e=>setStatusFilter(e.target.value)} aria-label="Filter by status">
              <option value="">All statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </FilterBar>
        }
        mobileCard={(r: any) => (
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <UserCell name={r.company_employees?.users?.full_name || 'Unknown'} secondary={r.leave_types?.name || '-'} />
              <p className="mt-1 text-[11px] text-muted-foreground">{r.start_date} → {r.end_date} · {r.days_count}d</p>
            </div>
            <StatusBadge status={r.status} />
          </div>
        )}
      />

      <FormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="New leave request"
        footer={
          <>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={submitRequest} disabled={!form.employee_id || !form.leave_type_id || !form.start_date || !form.end_date}>Submit request</Button>
          </>
        }
      >
        <FormSection title="Request">
          <FormGrid columns={2}>
            <Field label="Employee">
              <select className="form-select" value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })}>
                <option value="">Select employee</option>
                {employees.map((e:any)=><option key={e.id} value={e.id}>{e.users?.full_name || 'Unnamed'}</option>)}
              </select>
            </Field>
            <Field label="Leave type">
              <select className="form-select" value={form.leave_type_id} onChange={(e) => setForm({ ...form, leave_type_id: e.target.value })}>
                <option value="">Select leave type</option>
                {types.map((t:any)=><option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </Field>
            <Field label="Start date">
              <Input type="date" value={form.start_date} onChange={(e)=>setForm({ ...form, start_date: e.target.value })} />
            </Field>
            <Field label="End date">
              <Input type="date" value={form.end_date} onChange={(e)=>setForm({ ...form, end_date: e.target.value })} />
            </Field>
            <Field label="Reason" className="sm:col-span-2">
              <Input placeholder="Optional reason" value={form.reason} onChange={(e)=>setForm({ ...form, reason: e.target.value })} />
            </Field>
          </FormGrid>
        </FormSection>
      </FormDialog>
    </div>
  )
}
