'use client'

import { useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { getSessionContext } from '@/lib/company-context'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Plus, Check, Zap } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { logEcosystemEvent, awardAttendancePoints } from '@/lib/ecosystem'
import { PageHeader } from '@/components/product/page-header'
import { DataTable, type DataTableColumn } from '@/components/product/data-table'
import { SearchInput } from '@/components/product/search-input'
import { FilterBar } from '@/components/product/filter-bar'
import { StatusBadge } from '@/components/product/status-badge'
import { DateCell, UserCell } from '@/components/product/cells'
import { FormDialog, FormGrid, FormSection } from '@/components/product/form-dialog'
import { Field } from '@/components/finance/primitives'

type AttendanceRow = any

export default function AttendancePage() {
  const [records, setRecords] = useState<AttendanceRow[]>([])
  const [employees, setEmployees] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [companyId, setCompanyId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [dateFilter, setDateFilter] = useState(new Date().toISOString().split('T')[0])
  const [statusFilter, setStatusFilter] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ employee_id: '', status: 'present', clock_in: '09:00', clock_out: '17:00', notes: '' })
  const [userId, setUserId] = useState<string | null>(null)
  const [ecosystemMsg, setEcosystemMsg] = useState<string | null>(null)

  const loadData = async () => {
    try {
      const context = await getSessionContext()
      if (!context?.companyId) return
      setCompanyId(context.companyId)
      setUserId(context.userId)

      const [recordsRes, employeesRes] = await Promise.all([
        supabase
          .from('attendance_records')
          .select('id, attendance_date, clock_in, clock_out, status, company_employees(users(full_name))')
          .eq('company_id', context.companyId)
          .order('attendance_date', { ascending: false })
          .limit(200),
        supabase
          .from('company_employees')
          .select('id, users(full_name)')
          .eq('company_id', context.companyId)
          .eq('status', 'active')
          .order('created_at', { ascending: false }),
      ])

      setRecords((recordsRes.data as AttendanceRow[]) || [])
      setEmployees(employeesRes.data || [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const getEmployeeName = (row: any) => row.company_employees?.users?.full_name || row.company_employees?.[0]?.users?.[0]?.full_name || row.company_employees?.[0]?.users?.[0]?.full_name || ''

  const filtered = useMemo(() => records.filter((r) => {
    const employee = getEmployeeName(r) || ''
    const searchMatch = !search || employee.toLowerCase().includes(search.toLowerCase())
    const dateMatch = !dateFilter || r.attendance_date === dateFilter
    const statusMatch = !statusFilter || r.status === statusFilter
    return searchMatch && dateMatch && statusMatch
  }), [records, search, dateFilter, statusFilter])

  const attendanceSummary = {
    total: employees.length,
    present: filtered.filter(r => r.status === 'present').length,
    absent: filtered.filter(r => r.status === 'absent').length,
    late: filtered.filter(r => r.status === 'late').length,
    leave: filtered.filter(r => r.status === 'leave').length,
  }

  const handleRecordAttendance = async () => {
    if (!companyId || !form.employee_id) return
    await supabase
      .from('attendance_records')
      .upsert({
        company_id: companyId,
        employee_id: form.employee_id,
        attendance_date: dateFilter,
        status: form.status,
        clock_in: form.clock_in || null,
        clock_out: form.clock_out || null,
        notes: form.notes || null,
      }, { onConflict: 'employee_id,attendance_date' })

    // Ecosystem: award/deduct HR points based on attendance
    if (userId) {
      await logEcosystemEvent({ companyId, eventType: 'attendance_recorded', sourceTable: 'attendance_records', sourceId: form.employee_id, payload: { status: form.status, date: dateFilter } })
      const pts = await awardAttendancePoints({ companyId, employeeId: form.employee_id, status: form.status, userId })
      if (pts) {
        const empName = employees.find(e => e.id === form.employee_id)?.users?.full_name || 'Employee'
        setEcosystemMsg(`${empName}: ${pts.points > 0 ? '+' : ''}${pts.points} HR points (${pts.status})`)
        setTimeout(() => setEcosystemMsg(null), 4000)
      }
    }

    setShowForm(false)
    setForm({ employee_id: '', status: 'present', clock_in: '09:00', clock_out: '17:00', notes: '' })
    await loadData()
  }

  const columns: DataTableColumn<AttendanceRow>[] = [
    { key: 'date', header: 'Date', cell: (record) => <DateCell value={record.attendance_date} /> },
    { key: 'employee', header: 'Employee', cell: (record) => <UserCell name={getEmployeeName(record) || 'Unknown'} /> },
    { key: 'clock_in', header: 'Check In', cell: (record) => <span className="font-mono text-[12px] text-muted-foreground">{record.clock_in || '-'}</span> },
    { key: 'clock_out', header: 'Check Out', cell: (record) => <span className="font-mono text-[12px] text-muted-foreground">{record.clock_out || '-'}</span> },
    { key: 'status', header: 'Status', cell: (record) => <StatusBadge status={record.status} /> },
  ]

  return (
    <div className="mx-auto max-w-[1400px] p-5 sm:p-6 lg:p-8">
      <PageHeader
        eyebrow="HR"
        title="Attendance"
        meta={<><span>{filtered.length} records</span><span className="h-1 w-1 rounded-full bg-faint" /><span>{employees.length} employees</span></>}
        actions={<Button size="sm" className="h-9" onClick={() => setShowForm(true)}><Plus className="mr-1.5 h-3.5 w-3.5" /> Record attendance</Button>}
      />

      {ecosystemMsg && (
        <Card className="mb-6 p-3 border-blue-200 bg-blue-50/80">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-blue-100"><Zap className="w-3.5 h-3.5 text-blue-600" /></div>
            <p className="text-xs font-medium text-blue-700">{ecosystemMsg}</p>
          </div>
        </Card>
      )}

      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-5">
        {[
          { label: 'Total', value: attendanceSummary.total },
          { label: 'Present', value: attendanceSummary.present },
          { label: 'Absent', value: attendanceSummary.absent },
          { label: 'Late', value: attendanceSummary.late },
          { label: 'On Leave', value: attendanceSummary.leave },
        ].map(stat => (
          <Card key={stat.label} className="p-4">
            <p className="mb-1 text-[11px] font-medium text-muted-foreground">{stat.label}</p>
            <p className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">{stat.value}</p>
          </Card>
        ))}
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        getRowId={(record: AttendanceRow) => record.id}
        loading={loading}
        density="compact"
        empty={{ title: 'No attendance records', description: 'Record attendance to get started.', icon: <Check className="h-5 w-5 text-muted-foreground" />, action: <Button size="sm" onClick={() => setShowForm(true)}>Record attendance</Button> }}
        toolbar={
          <FilterBar actions={<span className="text-[11px] text-muted-foreground">{filtered.length} of {records.length}</span>}>
            <SearchInput value={search} onChange={setSearch} placeholder="Search employee" className="w-full sm:w-64" />
            <Input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} className="w-auto" />
            <select className="form-select w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by status">
              <option value="">All statuses</option>
              <option value="present">Present</option>
              <option value="absent">Absent</option>
              <option value="late">Late</option>
              <option value="leave">On leave</option>
            </select>
          </FilterBar>
        }
        mobileCard={(record: AttendanceRow) => (
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <UserCell name={getEmployeeName(record) || 'Unknown'} />
              <p className="mt-1 text-[11px] text-muted-foreground"><DateCell value={record.attendance_date} /></p>
            </div>
            <StatusBadge status={record.status} />
          </div>
        )}
      />

      <FormDialog
        open={showForm}
        onOpenChange={setShowForm}
        title="Record attendance"
        footer={
          <>
            <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button onClick={handleRecordAttendance} disabled={!form.employee_id}>Save attendance</Button>
          </>
        }
      >
        <FormSection title="Attendance">
          <FormGrid columns={2}>
            <Field label="Employee">
              <select className="form-select" value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })}>
                <option value="">Select employee</option>
                {employees.map((e: any) => <option key={e.id} value={e.id}>{e.users?.full_name || 'Unnamed'}</option>)}
              </select>
            </Field>
            <Field label="Status">
              <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="present">Present</option><option value="absent">Absent</option><option value="late">Late</option><option value="leave">Leave</option>
              </select>
            </Field>
            <Field label="Clock in">
              <Input type="time" value={form.clock_in} onChange={(e) => setForm({ ...form, clock_in: e.target.value })} />
            </Field>
            <Field label="Clock out">
              <Input type="time" value={form.clock_out} onChange={(e) => setForm({ ...form, clock_out: e.target.value })} />
            </Field>
            <Field label="Notes" className="sm:col-span-2">
              <Input placeholder="Optional note" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </Field>
          </FormGrid>
        </FormSection>
      </FormDialog>
    </div>
  )
}
