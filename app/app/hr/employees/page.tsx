'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { getSessionContext } from '@/lib/company-context'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PageHeader } from '@/components/product/page-header'
import { MetricCard } from '@/components/product/metric-card'
import { DataTable, type DataTableColumn } from '@/components/product/data-table'
import { SearchInput } from '@/components/product/search-input'
import { FilterBar } from '@/components/product/filter-bar'
import {
  Plus, Search, Mail, Phone, User,
  Users, UserCheck, UserX, Building2, Download, UserPlus, Pencil,
} from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { FormDialog, FormGrid, FormSection } from '@/components/product/form-dialog'
import { Field } from '@/components/finance/primitives'
import type { EmployeeStatus } from '@/types'
import { buildTerminationReferenceNumber, openTerminationLetterWindow } from '@/lib/hr-termination-letter'

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<any[]>([])
  const [roles, setRoles] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [deptFilter, setDeptFilter] = useState('')
  const [companyId, setCompanyId] = useState<string | null>(null)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [loadingEmployeeId, setLoadingEmployeeId] = useState<string | null>(null)
  const [employeeForm, setEmployeeForm] = useState({
    email: '',
    roleId: '',
    department: '',
    position: '',
    salary: '',
    phoneNumber: '',
    employeeIdNumber: '',
    nssfExempt: false,
    payeExempt: false,
  })
  const [editing, setEditing] = useState<any | null>(null)
  const [editForm, setEditForm] = useState({ full_name: '', email: '', phone_number: '', employee_id_number: '', department: '', position: '', roleId: '', salary: '', nssfExempt: false, payeExempt: false })
  const [saving, setSaving] = useState(false)
  const [editError, setEditError] = useState<string | null>(null)

  const loadEmployees = async () => {
    try {
      const context = await getSessionContext()
      if (!context?.companyId) return
      setCompanyId(context.companyId)

      // Load employees with their current salary structure (source of truth for pay)
      const [{ data: emps }, { data: structs }, { data: roleData }] = await Promise.all([
        supabase
          .from('company_employees')
          .select('*, users(full_name, email, phone, avatar_url), company_roles(name)')
          .eq('company_id', context.companyId)
          .order('created_at', { ascending: false }),
        supabase
          .from('salary_structures')
          .select('employee_id, basic_salary, housing_allowance, transport_allowance, medical_allowance')
          .eq('company_id', context.companyId)
          .eq('is_current', true),
        supabase
          .from('company_roles')
          .select('id, name')
          .eq('company_id', context.companyId)
          .order('name', { ascending: true }),
      ])

      // Build a map of current salary structure per employee
      const salaryMap: Record<string, number> = {}
      for (const s of structs || []) {
        salaryMap[s.employee_id] = Number(s.basic_salary || 0) + Number(s.housing_allowance || 0) +
          Number(s.transport_allowance || 0) + Number(s.medical_allowance || 0)
      }

      // Attach salary from structure (or fallback to legacy salary column)
      const enriched = (emps || []).map((emp: any) => ({
        ...emp,
        salary: salaryMap[emp.id] ?? Number(emp.salary || 0),
      }))

      setEmployees(enriched)
      setRoles(roleData || [])
    } catch (error) {
      console.error('Failed to load employees:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadEmployees()
  }, [])

  const filtered = employees.filter(emp => {
    const name = emp.users?.full_name || ''
    const email = emp.users?.email || ''
    const matchSearch = !searchQuery || name.toLowerCase().includes(searchQuery.toLowerCase()) || email.toLowerCase().includes(searchQuery.toLowerCase())
    const matchStatus = !statusFilter || emp.status === statusFilter
    const matchDept = !deptFilter || emp.department === deptFilter
    return matchSearch && matchStatus && matchDept
  })

  const departments = [...new Set(employees.map(e => e.department).filter(Boolean))]
  const activeCount = employees.filter(e => e.status === 'active').length
  const pendingCount = employees.filter(e => e.status === 'pending_invitation').length
  const terminatedCount = employees.filter(e => e.status === 'terminated').length

  const getStatusLabel = (status: string) => {
    const map: Record<string, string> = {
      active: 'Active',
      pending_invitation: 'Pending',
      suspended: 'Suspended',
      terminated: 'Terminated',
    }
    return map[status] || status
  }

  const getInitials = (name: string) =>
    name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '??'

  const exportEmployees = () => {
    const headers = ['name', 'email', 'employee_id_number', 'department', 'position', 'phone_number', 'status']
    const rows = filtered.map((emp) => [
      emp.users?.full_name || '',
      emp.users?.email || '',
      emp.employee_id_number || '',
      emp.department || '',
      emp.position || emp.company_roles?.name || '',
      emp.phone_number || '',
      emp.status || '',
    ].map((value) => JSON.stringify(value)).join(','))

    const csv = [headers.join(','), ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `employees-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleStatusChange = async (employeeId: string, nextStatus: EmployeeStatus) => {
    if (!companyId) return

    try {
      setLoadingEmployeeId(employeeId)
      const nowIso = new Date().toISOString()
      const terminationDate = nextStatus === 'terminated' ? nowIso.slice(0, 10) : null

      const { error } = await supabase
        .from('company_employees')
        .update({
          status: nextStatus,
          termination_date: terminationDate,
          updated_at: nowIso,
        })
        .eq('id', employeeId)
        .eq('company_id', companyId)

      if (error) throw error

      setEmployees((prev) => prev.map((emp) => (emp.id === employeeId ? { ...emp, status: nextStatus, termination_date: terminationDate } : emp)))
      setMessage({ type: 'success', text: `Employee status updated to ${getStatusLabel(nextStatus)}. HR points page reflects this automatically.` })
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'Failed to update employee status.' })
    } finally {
      setLoadingEmployeeId(null)
    }
  }

  const handleViewTerminationLetter = async (employee: any) => {
    if (!companyId) return

    const previewWindow = window.open('', '_blank')
    if (!previewWindow) {
      setMessage({ type: 'error', text: 'Please allow pop-ups to view and print the termination letter.' })
      return
    }

    previewWindow.document.write('<p style="font-family:sans-serif;padding:16px;">Preparing termination letter…</p>')

    try {
      setLoadingEmployeeId(employee.id)

      const [{ data: companyData }, { data: txData }, { data: savedLetter }] = await Promise.all([
        supabase.from('companies').select('name, email, phone, address, city, country').eq('id', companyId).single(),
        supabase
          .from('point_transactions')
          .select('recorded_date, points, reason, point_rules(indicator, category)')
          .eq('company_id', companyId)
          .eq('employee_id', employee.id)
          .eq('action_type', 'loss')
          .order('recorded_date', { ascending: false })
          .limit(8),
        supabase
          .from('hr_termination_letters')
          .select('reason, generated_at')
          .eq('company_id', companyId)
          .eq('employee_id', employee.id)
          .order('generated_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
      ])

      const reasons = (txData || []).map((tx: any) => ({
        date: tx.recorded_date,
        title: tx.point_rules?.indicator || tx.reason || 'Point deduction',
        detail: tx.reason || tx.point_rules?.category || null,
        points: tx.points,
      }))

      if (reasons.length === 0 && savedLetter?.reason) {
        reasons.push({
          date: savedLetter.generated_at,
          title: 'Recorded termination reason',
          detail: savedLetter.reason,
          points: null,
        })
      }

      const today = new Date().toISOString().slice(0, 10)
      openTerminationLetterWindow({
        companyName: companyData?.name || 'Company',
        companyEmail: companyData?.email || null,
        companyPhone: companyData?.phone || null,
        companyAddress: companyData?.address || null,
        companyCityCountry: [companyData?.city, companyData?.country].filter(Boolean).join(', ') || null,
        employeeName: employee.users?.full_name || 'Employee',
        employeeId: employee.employee_id_number,
        employeePosition: employee.position || employee.company_roles?.name,
        employeeDepartment: employee.department,
        dateIssued: today,
        dateOfTermination: employee.termination_date || today,
        referenceNumber: buildTerminationReferenceNumber({ companyName: companyData?.name || 'Company', joinedAt: employee.joined_at, uniqueSeed: employee.id }),
        finalPayDate: today,
        hrContactName: 'HR Department',
        hrContactEmail: companyData?.email || null,
        signatoryName: 'HR Manager',
        signatoryTitle: 'Human Resources',
        reasons,
      }, previewWindow)
    } catch (error: any) {
      previewWindow.close()
      setMessage({ type: 'error', text: error.message || 'Failed to prepare termination letter.' })
    } finally {
      setLoadingEmployeeId(null)
    }
  }

  const handleAddEmployee = async () => {
    if (!companyId || !employeeForm.email || !employeeForm.roleId) {
      setMessage({ type: 'error', text: 'Email and role are required to add an employee.' })
      return
    }

    try {
      const { data: user, error: userError } = await supabase
        .from('users')
        .select('id')
        .eq('email', employeeForm.email.trim().toLowerCase())
        .single()

      if (userError || !user) {
        throw new Error('No existing user found with that email. Ask the employee to sign up first.')
      }

      const baseInsert = {
        company_id: companyId,
        user_id: user.id,
        company_role_id: employeeForm.roleId,
        department: employeeForm.department || null,
        position: employeeForm.position || null,
        employee_id_number: employeeForm.employeeIdNumber || null,
        salary: employeeForm.salary ? Number(employeeForm.salary) : null,
        phone_number: employeeForm.phoneNumber || null,
        status: 'active',
        joined_at: new Date().toISOString(),
      } as Record<string, any>

      // Exemption columns may not exist until the migration is run.
      if (employeeForm.nssfExempt) baseInsert.nssf_exempt = true
      if (employeeForm.payeExempt) baseInsert.paye_exempt = true

      const { error } = await supabase.from('company_employees').insert(baseInsert)

      if (error) throw error

      setMessage({ type: 'success', text: 'Employee added successfully.' })
      setEmployeeForm({ email: '', roleId: '', department: '', position: '', salary: '', phoneNumber: '', employeeIdNumber: '', nssfExempt: false, payeExempt: false })
      setShowAddForm(false)
      setLoading(true)
      await loadEmployees()
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'Failed to add employee.' })
    }
  }

  const openEdit = (emp: any) => {
    setEditError(null)
    setEditing(emp)
    setEditForm({
      full_name: emp.users?.full_name || '',
      email: emp.users?.email || '',
      phone_number: emp.phone_number || '',
      employee_id_number: emp.employee_id_number || '',
      department: emp.department || '',
      position: emp.position || '',
      roleId: emp.company_role_id || '',
      salary: emp.salary != null ? String(emp.salary) : '',
      nssfExempt: emp.nssf_exempt || false,
      payeExempt: emp.paye_exempt || false,
    })
  }

  /**
   * Save edits to an employee record, including the fields a legacy member is
   * missing (name, phone). The name/email live on `users`; the rest on
   * `company_employees`. Filling in a phone is what lets the app WhatsApp them.
   */
  const saveEdit = async () => {
    if (!editing || !companyId) return
    if (!editForm.full_name.trim()) {
      setEditError('Employee name is required.')
      return
    }
    setSaving(true)
    setEditError(null)
    try {
      const email = editForm.email.trim().toLowerCase()
      const userId = editing.user_id

      if (userId) {
        const userPatch: Record<string, any> = { full_name: editForm.full_name.trim() }
        if (email) userPatch.email = email
        if (editForm.phone_number.trim()) userPatch.phone = editForm.phone_number.trim()
        const { error: userErr } = await supabase.from('users').update(userPatch).eq('id', userId)
        if (userErr) throw userErr
      }

      const baseUpdate: Record<string, any> = {
        company_role_id: editForm.roleId || null,
        department: editForm.department.trim() || null,
        position: editForm.position.trim() || null,
        employee_id_number: editForm.employee_id_number.trim() || null,
        salary: editForm.salary ? Number(editForm.salary) : null,
        phone_number: editForm.phone_number.trim() || null,
        updated_at: new Date().toISOString(),
      }
      // Exemption columns may not exist until the migration is run.
      if (editForm.nssfExempt) baseUpdate.nssf_exempt = true
      if (editForm.payeExempt) baseUpdate.paye_exempt = true

      const { error: empErr } = await supabase
        .from('company_employees')
        .update(baseUpdate)
        .eq('id', editing.id)
        .eq('company_id', companyId)
      if (empErr) throw empErr

      setEditing(null)
      setLoading(true)
      await loadEmployees()
      setMessage({ type: 'success', text: 'Employee record updated.' })
    } catch (error: any) {
      setEditError(error?.message || 'Could not save the employee record.')
    } finally {
      setSaving(false)
    }
  }


  const columns: DataTableColumn<any>[] = [
    {
      key: 'employee',
      header: 'Employee',
      cell: (emp) => (
        <div className="flex min-w-0 items-center gap-2.5">
          {emp.users?.avatar_url ? (
            <img src={emp.users.avatar_url} alt="" className="h-8 w-8 rounded-lg object-cover ring-1 ring-line" />
          ) : (
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted text-[10px] font-semibold text-muted-foreground">
              {getInitials(emp.users?.full_name || '')}
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate text-[12px] font-medium text-foreground">{emp.users?.full_name || 'Unnamed'}</p>
            <p className="truncate text-[10px] text-muted-foreground">{emp.employee_id_number || 'No ID assigned'}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      cell: (emp) => (
        <div>
          <p className="truncate text-[12px] text-foreground">{emp.position || emp.company_roles?.name || '—'}</p>
          <p className="truncate text-[10px] text-muted-foreground">{emp.department || 'No department'}</p>
        </div>
      ),
    },
    {
      key: 'contact',
      header: 'Contact',
      cell: (emp) => (
        <div>
          <p className="flex items-center gap-1.5 truncate text-[11px] text-muted-foreground"><Mail className="h-3 w-3 shrink-0 text-faint" />{emp.users?.email || '—'}</p>
          {emp.phone_number ? <p className="flex items-center gap-1.5 text-[10px] text-faint"><Phone className="h-3 w-3" />{emp.phone_number}</p> : null}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      cell: (emp) => (
        <div className="space-y-1">
          <select
            className="form-select h-8 w-32 text-[11px]"
            value={emp.status}
            disabled={loadingEmployeeId === emp.id}
            onChange={(e) => handleStatusChange(emp.id, e.target.value as EmployeeStatus)}
            aria-label="Change employee status"
          >
            <option value="pending_invitation">Pending</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="terminated">Terminated</option>
          </select>
          {emp.status === 'terminated' ? (
            <button type="button" className="block text-[10px] font-medium text-danger underline underline-offset-2" onClick={() => handleViewTerminationLetter(emp)} disabled={loadingEmployeeId === emp.id}>
              {loadingEmployeeId === emp.id ? 'Preparing…' : 'Termination letter'}
            </button>
          ) : null}
        </div>
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      width: '70px',
      cell: (emp) => <Button size="sm" variant="outline" className="h-7 text-[11px]" onClick={() => openEdit(emp)}><Pencil className="mr-1 h-3 w-3" />Edit</Button>,
    },
  ]

  return (
    <div className="mx-auto max-w-[1440px] p-5 sm:p-6 lg:p-8">
      <PageHeader
        eyebrow="People"
        title="Employees"
        meta={<><span>{employees.length} team members</span><span className="h-1 w-1 rounded-full bg-faint" /><span>{departments.length} departments</span></>}
        actions={
          <>
            <Button variant="outline" size="sm" className="h-9" onClick={exportEmployees}><Download className="mr-1.5 h-3.5 w-3.5" /> Export</Button>
            <Button size="sm" className="h-9" onClick={() => setShowAddForm(true)}><Plus className="mr-1.5 h-3.5 w-3.5" /> Add employee</Button>
          </>
        }
      />

      {message ? (
        <div className={`mt-4 rounded-lg border p-3 text-[12px] ${message.type === 'success' ? 'border-success/15 bg-success-soft text-success' : 'border-danger/15 bg-danger-soft text-danger'}`}>
          {message.text}
        </div>
      ) : null}

      <FormDialog
        open={showAddForm}
        onOpenChange={setShowAddForm}
        title="Add employee"
        description="The person must already have a Jackisa account. Their email links the account to this workspace."
        wide
        footer={
          <>
            <Button variant="outline" onClick={() => setShowAddForm(false)}>Cancel</Button>
            <Button onClick={handleAddEmployee}>Save employee</Button>
          </>
        }
      >
        <FormSection title="Person">
          <FormGrid columns={2}>
            <Field label="Employee email">
              <Input type="email" placeholder="colleague@company.com" value={employeeForm.email} onChange={(e) => setEmployeeForm({ ...employeeForm, email: e.target.value })} />
            </Field>
            <Field label="Phone number">
              <Input placeholder="+256 ..." value={employeeForm.phoneNumber} onChange={(e) => setEmployeeForm({ ...employeeForm, phoneNumber: e.target.value })} />
            </Field>
            <Field label="Employee ID">
              <Input placeholder="Optional staff number" value={employeeForm.employeeIdNumber} onChange={(e) => setEmployeeForm({ ...employeeForm, employeeIdNumber: e.target.value })} />
            </Field>
          </FormGrid>
        </FormSection>
        <FormSection title="Role and pay">
          <FormGrid columns={2}>
            <Field label="Role">
              <select className="form-select" value={employeeForm.roleId} onChange={(e) => setEmployeeForm({ ...employeeForm, roleId: e.target.value })}>
                <option value="">Select role</option>
                {roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
              </select>
            </Field>
            <Field label="Department">
              <Input placeholder="e.g. Finance" value={employeeForm.department} onChange={(e) => setEmployeeForm({ ...employeeForm, department: e.target.value })} />
            </Field>
            <Field label="Position">
              <Input placeholder="e.g. Accountant" value={employeeForm.position} onChange={(e) => setEmployeeForm({ ...employeeForm, position: e.target.value })} />
            </Field>
            <Field label="Salary (UGX)">
              <Input type="number" min={0} placeholder="0" value={employeeForm.salary} onChange={(e) => setEmployeeForm({ ...employeeForm, salary: e.target.value })} />
            </Field>
            <Field label="Exempt from NSSF" className="sm:col-span-2">
              <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer select-none">
                <input type="checkbox" className="h-4 w-4 rounded border-line" checked={employeeForm.nssfExempt} onChange={(e) => setEmployeeForm({ ...employeeForm, nssfExempt: e.target.checked })} />
                NSSF exempt
              </label>
            </Field>
            <Field label="Exempt from PAYE" className="sm:col-span-2">
              <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer select-none">
                <input type="checkbox" className="h-4 w-4 rounded border-line" checked={employeeForm.payeExempt} onChange={(e) => setEmployeeForm({ ...employeeForm, payeExempt: e.target.checked })} />
                PAYE exempt
              </label>
            </Field>
          </FormGrid>
        </FormSection>
      </FormDialog>

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-5 lg:gap-4">
        <MetricCard label="Team" value={employees.length} icon={Users} />
        <MetricCard label="Active" value={activeCount} icon={UserCheck} tone="success" />
        <MetricCard label="Pending" value={pendingCount} icon={Mail} tone={pendingCount ? 'warning' : 'default'} />
        <MetricCard label="Departments" value={departments.length} icon={Building2} />
        <MetricCard label="Terminated" value={terminatedCount} icon={UserX} tone={terminatedCount ? 'danger' : 'default'} />
      </div>

      <div className="mt-4">
        <DataTable
          data={filtered}
          columns={columns}
          getRowId={(emp) => emp.id}
          loading={loading}
          density="compact"
          empty={{ title: 'No employees found', description: 'Add team members to get started.', icon: <Users className="h-5 w-5 text-muted-foreground" />, action: <Button size="sm" onClick={() => setShowAddForm(true)}>Add employee</Button> }}
          toolbar={
            <FilterBar actions={<span className="text-[11px] text-muted-foreground">{filtered.length} of {employees.length}</span>}>
              <SearchInput value={searchQuery} onChange={setSearchQuery} placeholder="Search name or email" className="w-full sm:w-60" />
              <select className="form-select w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by status">
                <option value="">All statuses</option>
                <option value="active">Active</option>
                <option value="pending_invitation">Pending</option>
                <option value="suspended">Suspended</option>
                <option value="terminated">Terminated</option>
              </select>
              <select className="form-select w-auto" value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} aria-label="Filter by department">
                <option value="">All departments</option>
                {departments.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </FilterBar>
          }
          mobileCard={(emp) => (
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium">{emp.users?.full_name || 'Unnamed'}</p>
                <p className="truncate text-[11px] text-muted-foreground">{emp.position || emp.company_roles?.name || emp.department || 'No role'}</p>
                <p className="mt-1 truncate text-[10px] text-faint">{emp.users?.email}</p>
              </div>
              <select className="form-select h-8 w-28 text-[11px]" value={emp.status} disabled={loadingEmployeeId === emp.id} onChange={(e) => handleStatusChange(emp.id, e.target.value as EmployeeStatus)} aria-label="Change employee status">
                <option value="pending_invitation">Pending</option>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
                <option value="terminated">Terminated</option>
              </select>
            </div>
          )}
        />
      </div>

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit employee</DialogTitle>
            <DialogDescription>
              Fill in missing details for a legacy member, a phone number is what lets the app reach them on WhatsApp.
            </DialogDescription>
          </DialogHeader>
          {editError && (
            <div className="rounded-xl border border-red-500/20 bg-red-500/5 px-3 py-2 text-sm text-red-600">{editError}</div>
          )}
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Full name *</label>
              <Input value={editForm.full_name} onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Email</label>
              <Input type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">WhatsApp / phone</label>
              <Input value={editForm.phone_number} onChange={(e) => setEditForm({ ...editForm, phone_number: e.target.value })} placeholder="+256 ..." />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Employee ID number</label>
              <Input value={editForm.employee_id_number} onChange={(e) => setEditForm({ ...editForm, employee_id_number: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Department</label>
              <Input value={editForm.department} onChange={(e) => setEditForm({ ...editForm, department: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Position</label>
              <Input value={editForm.position} onChange={(e) => setEditForm({ ...editForm, position: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Role</label>
              <select className="form-select w-full" value={editForm.roleId} onChange={(e) => setEditForm({ ...editForm, roleId: e.target.value })}>
                <option value="">No role</option>
                {roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Salary</label>
              <Input type="number" value={editForm.salary} onChange={(e) => setEditForm({ ...editForm, salary: e.target.value })} placeholder="0" />
            </div>
            <div className="md:col-span-2">
              <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer select-none">
                <input type="checkbox" className="h-4 w-4 rounded border-line" checked={editForm.nssfExempt} onChange={(e) => setEditForm({ ...editForm, nssfExempt: e.target.checked })} />
                NSSF exempt
              </label>
            </div>
            <div className="md:col-span-2">
              <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer select-none">
                <input type="checkbox" className="h-4 w-4 rounded border-line" checked={editForm.payeExempt} onChange={(e) => setEditForm({ ...editForm, payeExempt: e.target.checked })} />
                PAYE exempt
              </label>
            </div>
          </div>
          <DialogFooter className="mt-2">
            <Button variant="outline" onClick={() => setEditing(null)} disabled={saving}>Cancel</Button>
            <Button onClick={saveEdit} disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  )
}
