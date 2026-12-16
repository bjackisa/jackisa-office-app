'use client'

import { useEffect, useMemo, useState } from 'react'
import { getSessionContext } from '@/lib/company-context'
import { supabase } from '@/lib/supabase'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Search, Landmark, Zap } from 'lucide-react'
import { logEcosystemEvent } from '@/lib/ecosystem'
import { apiJson } from '@/lib/api'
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

  return (
    <div className="p-6 lg:p-8 max-w-[1300px] mx-auto animate-fade-in space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Leave Management</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Track and manage employee time-off requests</p>
        </div>
        <Button onClick={() => setDialogOpen(true)}>New request</Button>
      </div>

      {ecosystemMsg && (
        <Card className="p-3 border-blue-200 bg-blue-50/80">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-blue-100"><Zap className="w-3.5 h-3.5 text-blue-600" /></div>
            <p className="text-xs font-medium text-blue-700">{ecosystemMsg}</p>
          </div>
        </Card>
      )}

      <Card className="p-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/40"/>
            <Input className="pl-10" placeholder="Search by employee, type or reason..." value={searchQuery} onChange={e=>setSearchQuery(e.target.value)}/>
          </div>
          <select className="form-select" value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}>
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="premium-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Leave Type</th>
                <th>Period</th>
                <th className="text-right">Days</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="!py-16 text-center">
                    <div className="w-14 h-14 rounded-2xl bg-muted/40 flex items-center justify-center mx-auto mb-4">
                      <Search className="w-6 h-6 text-muted-foreground/25" />
                    </div>
                    <p className="text-sm text-muted-foreground font-medium">No leave requests</p>
                    <p className="text-xs text-muted-foreground/40 mt-1">Submit a request above to get started</p>
                  </td>
                </tr>
              ) : filtered.map((r:any) => (
                <tr key={r.id}>
                  <td className="font-medium text-foreground">{r.company_employees?.users?.full_name || 'Unknown'}</td>
                  <td className="text-muted-foreground">{r.leave_types?.name || '-'}</td>
                  <td>
                    <span className="text-xs text-muted-foreground">{r.start_date}</span>
                    <span className="text-xs text-muted-foreground/30 mx-1">→</span>
                    <span className="text-xs text-muted-foreground">{r.end_date}</span>
                  </td>
                  <td className="text-right font-semibold tabular-nums">{r.days_count}</td>
                  <td>
                    <span className={`badge ${
                      r.status === 'approved' ? 'badge-success' :
                      r.status === 'rejected' ? 'badge-danger' :
                      r.status === 'pending' ? 'badge-warning' : 'badge-neutral'
                    }`}>
                      {r.status}
                    </span>
                    {r.status === 'approved' && <span className="ml-1 inline-flex items-center gap-0.5 text-[9px] text-blue-600"><Zap className="w-2.5 h-2.5" />Eco</span>}
                  </td>
                  <td>
                    {r.status === 'pending' && (
                      <div className="flex gap-1">
                        <button onClick={() => updateLeaveStatus(r.id, 'approved', r.employee_id, r.days_count)} className="text-[10px] font-medium px-2 py-1 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors">Approve</button>
                        <button onClick={() => updateLeaveStatus(r.id, 'rejected', r.employee_id, r.days_count)} className="text-[10px] font-medium px-2 py-1 rounded bg-red-50 text-red-600 hover:bg-red-100 transition-colors">Reject</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length > 0 && (
          <div className="px-5 py-3 border-t border-border/20 bg-muted/10">
            <p className="text-xs text-muted-foreground/50">Showing <span className="font-semibold text-foreground">{filtered.length}</span> requests</p>
          </div>
        )}
      </Card>

      <FormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="New leave request"
        description="Requests start as pending and notify the company admins."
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
