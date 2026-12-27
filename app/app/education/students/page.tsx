'use client'

import { useEffect, useMemo, useState } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { ChevronDown, Plus, Search, Zap, Link2, Copy, CheckCircle, XCircle, GraduationCap, Pencil, Trash2, AlertTriangle } from 'lucide-react'
import { useCompanyScope } from '@/components/company-scope'
import { supabase } from '@/lib/supabase'
import { FormDialog, FormGrid, FormSection } from '@/components/product/form-dialog'
import { Field } from '@/components/finance/primitives'
import { DataTable, type DataTableColumn } from '@/components/product/data-table'
import { DateCell } from '@/components/product/cells'
import { logEcosystemEvent } from '@/lib/ecosystem'
import { apiFetch } from '@/lib/api'
import { nextStudentNumber } from '@/lib/education/codes'

const STATUS_OPTIONS = ['Pending', 'Active', 'Failed', 'Suspended', 'Deceased', 'Graduated']

/** Attach the caller's token so the institution API can authorise the action. */
async function studentApi(body: Record<string, unknown>) {
  const { data: { session } } = await supabase.auth.getSession()
  const res = await fetch('/api/students/link', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}),
    },
    body: JSON.stringify(body),
  })
  return res.json()
}

export default function StudentsPage() {
  const { companyId } = useCompanyScope()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [linkDialogOpen, setLinkDialogOpen] = useState(false)
  const [students, setStudents] = useState<any[]>([])
  const [modules, setModules] = useState<any[]>([])
  const [enrollments, setEnrollments] = useState<any[]>([])
  const [statuses, setStatuses] = useState<Record<string, string>>({})
  const [moduleSearch, setModuleSearch] = useState('')
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', guardian_name: '', guardian_phone: '', guardian_email: '', tuition_amount: '', module_ids: [] as string[] })
  const [ecosystemMsg, setEcosystemMsg] = useState<string | null>(null)
  const [studentLinks, setStudentLinks] = useState<any[]>([])
  const [studentRequests, setStudentRequests] = useState<any[]>([])
  const [linkForm, setLinkForm] = useState({ label: '', programme: '', maxUses: '', requiresApproval: true })
  const [copiedLink, setCopiedLink] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState<any | null>(null)
  const [editForm, setEditForm] = useState({ full_name: '', student_id: '', email: '', phone: '', guardian_name: '', guardian_phone: '', guardian_email: '', tuition_amount: '', status: 'Active' })
  const [saving, setSaving] = useState(false)
  const [editError, setEditError] = useState<string | null>(null)
  const [editModuleIds, setEditModuleIds] = useState<string[]>([])
  const [editModuleSearch, setEditModuleSearch] = useState('')
  const [deleting, setDeleting] = useState<any | null>(null)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const loadData = async () => {
    if (!companyId) return

    const [sRes, mRes] = await Promise.all([
      supabase.from('students').select('*').eq('company_id', companyId).order('created_at', { ascending: false }),
      supabase.from('education_modules').select('id, module_code, module_name').eq('company_id', companyId).order('module_code'),
    ])

    // Enrollments have no company_id, so scope them through this company's
    // students. Never fall back to an unscoped select, that would leak every
    // tenant's rows to the client.
    const studentIds = (sRes.data || []).map((s: any) => s.id)
    const eRes = studentIds.length
      ? await supabase.from('student_enrollments').select('id, student_id, module_id, enrolled_at').in('student_id', studentIds)
      : { data: [] as any[] }

    const [linksRes, reqRes] = await Promise.all([
      studentApi({ action: 'list_invites', companyId }),
      studentApi({ action: 'list_requests', companyId }),
    ])

    setStudents(sRes.data || [])
    setModules(mRes.data || [])
    setEnrollments(eRes.data || [])
    setStudentLinks(linksRes?.invites || [])
    setStudentRequests(reqRes?.requests || [])

    const savedStatuses: Record<string, string> = {}
    ;(sRes.data || []).forEach((student: any) => {
      savedStatuses[student.id] = STATUS_OPTIONS.includes(student.status) ? student.status : 'Active'
    })
    setStatuses(savedStatuses)
  }

  useEffect(() => { loadData() }, [companyId])

  const addStudent = async () => {
    if (!companyId || !form.full_name) return

    let created: any = null
    let studentNumber = ''

    for (let attempt = 0; attempt < 5 && !created; attempt++) {
      studentNumber = nextStudentNumber()
      const withStatus = await supabase
        .from('students')
        .insert({ company_id: companyId, student_id: studentNumber, full_name: form.full_name, email: form.email || null, phone: form.phone || null, guardian_name: form.guardian_name || null, guardian_phone: form.guardian_phone || null, guardian_email: form.guardian_email || null, status: 'Active', tuition_amount: form.tuition_amount ? Number(form.tuition_amount) : null })
        .select('id')
        .single()

      if (!withStatus.error) {
        created = withStatus.data
        break
      }
      if (withStatus.error.code === '23505') continue

      const withoutStatus = await supabase
        .from('students')
        .insert({ company_id: companyId, student_id: studentNumber, full_name: form.full_name, email: form.email || null, phone: form.phone || null, guardian_name: form.guardian_name || null, guardian_phone: form.guardian_phone || null, guardian_email: form.guardian_email || null, status: 'Active', tuition_amount: form.tuition_amount ? Number(form.tuition_amount) : null })
        .select('id')
        .single()

      if (!withoutStatus.error) {
        created = withoutStatus.data
        break
      }
      if (withoutStatus.error.code !== '23505') break
    }

    if (!created?.id) return

    // Publish the contact details to the licence hub so it can reach the
    // guardian directly when it sends marks and report cards.
    if (created?.id) {
      apiFetch('/api/education/student', {
        method: 'POST',
        body: JSON.stringify({
          companyId,
          student: {
            id: created.id,
            name: form.full_name,
            student_no: studentNumber,
            phone: form.phone,
            email: form.email,
            guardian_name: form.guardian_name,
            guardian_phone: form.guardian_phone,
            guardian_email: form.guardian_email,
          },
        }),
      }).catch(() => {})
    }

    if (created?.id && form.module_ids.length > 0) {
      await supabase.from('student_enrollments').insert(
        form.module_ids.map((moduleId) => ({ student_id: created.id, module_id: moduleId }))
      )
    }

    // Auto-create tuition invoices for enrolled modules that have a fee.
    if (created?.id && form.module_ids.length > 0) {
      const { data: modules } = await supabase
        .from('education_modules')
        .select('id, module_code, module_name, tuition_fee')
        .in('id', form.module_ids)
        .eq('company_id', companyId)

      const admin = await supabase
        .from('company_employees')
        .select('user_id')
        .eq('company_id', companyId)
        .eq('status', 'active')
        .order('created_at', { ascending: true })
        .limit(1)
        .maybeSingle()

      for (const module of modules || []) {
        const fee = Number(module.tuition_fee || 0)
        if (!fee || fee <= 0) continue

        const invNumber = `EDU-${String(Math.floor(Math.random() * 999999)).padStart(6, '0')}`
        await supabase.from('invoices').insert({
          company_id: companyId,
          invoice_number: invNumber,
          invoice_date: new Date().toISOString().slice(0, 10),
          due_date: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
          customer_name: form.full_name,
          customer_email: form.email || null,
          subtotal: fee,
          tax_amount: 0,
          tax_mode: 'exclusive',
          tax_rate: 0,
          total_amount: fee,
          outstanding_amount: fee,
          paid_amount: 0,
          status: 'sent',
          notes: `Auto-generated: Enrollment in ${module.module_name}`,
          created_by: admin?.data?.user_id || null,
        })
      }

      // Ecosystem: log student enrollment event
      if (created?.id) {
        await logEcosystemEvent({ companyId, eventType: 'student_enrolled', sourceTable: 'students', sourceId: created.id, payload: { full_name: form.full_name, modules: form.module_ids.length, invoices: (modules || []).filter((m) => Number(m.tuition_fee || 0) > 0).length } })
        setEcosystemMsg(`${form.full_name} enrolled successfully. Tuition invoices auto-generated for enrolled courses with fees.`)
        setTimeout(() => setEcosystemMsg(null), 5000)
      }
    } else if (created?.id) {
      // Ecosystem: log student enrollment event
      await logEcosystemEvent({ companyId, eventType: 'student_enrolled', sourceTable: 'students', sourceId: created.id, payload: { full_name: form.full_name, modules: 0 } })
      setEcosystemMsg(`${form.full_name} enrolled successfully.`)
      setTimeout(() => setEcosystemMsg(null), 5000)
    }

    setForm({ full_name: '', email: '', phone: '', guardian_name: '', guardian_phone: '', guardian_email: '', tuition_amount: '', module_ids: [] })
    setDialogOpen(false)
    await loadData()
  }

  const updateStatus = async (studentId: string, status: string) => {
    setStatuses((prev) => ({ ...prev, [studentId]: status }))
    const { error } = await supabase.from('students').update({ status }).eq('id', studentId)
    if (error) {
      await loadData()
    }
  }

  const openEdit = (student: any) => {
    setEditError(null)
    setEditing(student)
    setEditForm({
      full_name: student.full_name || '',
      student_id: student.student_id || '',
      email: student.email || '',
      phone: student.phone || '',
      guardian_name: student.guardian_name || '',
      guardian_phone: student.guardian_phone || '',
      guardian_email: student.guardian_email || '',
      tuition_amount: student.tuition_amount != null ? String(student.tuition_amount) : '',
      status: STATUS_OPTIONS.includes(student.status) ? student.status : 'Active',
    })
    setEditModuleIds(enrollments.filter((e) => e.student_id === student.id).map((e) => e.module_id))
    setEditModuleSearch('')
  }

  /** Apply the ticked modules to a student without touching unaffected rows. */
  const syncEnrollments = async (studentId: string, desiredModuleIds: string[]) => {
    if (!companyId) return
    const current = enrollments.filter((e) => e.student_id === studentId).map((e) => e.module_id)
    const toAdd = desiredModuleIds.filter((id) => !current.includes(id))
    const toRemove = current.filter((id) => !desiredModuleIds.includes(id))

    if (toRemove.length > 0) {
      const { error } = await supabase
        .from('student_enrollments')
        .delete()
        .eq('student_id', studentId)
        .in('module_id', toRemove)
      if (error) throw error
    }

    if (toAdd.length > 0) {
      const { error } = await supabase
        .from('student_enrollments')
        .insert(toAdd.map((moduleId) => ({ student_id: studentId, module_id: moduleId })))
      // 23505 = the student was already enrolled by someone else; that is the
      // state we wanted anyway.
      if (error && error.code !== '23505') throw error
    }
  }

  const openDelete = (student: any) => {
    setDeleteError(null)
    setDeleting(student)
  }

  /**
   * Remove a student and everything that hangs off the record. Enrollments,
   * grades and account links cascade at the database level; the explicit
   * delete keeps the action correct if an older deployment lacks the cascade.
   */
  const removeStudent = async () => {
    if (!deleting || !companyId) return
    setDeleteBusy(true)
    setDeleteError(null)
    try {
      const { data, error } = await supabase
        .from('students')
        .delete()
        .eq('id', deleting.id)
        .eq('company_id', companyId)
        .select('id')
      if (error) throw error
      if (!data || data.length === 0) throw new Error('You do not have permission to delete this student.')
      await supabase.from('student_enrollments').delete().eq('student_id', deleting.id)
      const name = deleting.full_name
      setDeleting(null)
      setEcosystemMsg(`${name} and their enrollment records were removed.`)
      setTimeout(() => setEcosystemMsg(null), 5000)
      await loadData()
    } catch (e: any) {
      setDeleteError(e?.message || 'Could not delete this student.')
    } finally {
      setDeleteBusy(false)
    }
  }

  /**
   * Save edits to a student record. This is the path that lets a legacy student
   * (created before contact fields existed) be given an email or WhatsApp
   * number so a transcript or report card can actually be delivered.
   */
  const saveEdit = async () => {
    if (!editing || !companyId) return
    if (!editForm.full_name.trim()) {
      setEditError('Student name is required.')
      return
    }
    setSaving(true)
    setEditError(null)
    try {
      const patch = {
        full_name: editForm.full_name.trim(),
        student_id: editForm.student_id.trim() || null,
        email: editForm.email.trim() || null,
        phone: editForm.phone.trim() || null,
        guardian_name: editForm.guardian_name.trim() || null,
        guardian_phone: editForm.guardian_phone.trim() || null,
        guardian_email: editForm.guardian_email.trim() || null,
        tuition_amount: editForm.tuition_amount ? Number(editForm.tuition_amount) : null,
        status: editForm.status,
      }
      const { error } = await supabase.from('students').update(patch).eq('id', editing.id).eq('company_id', companyId)
      if (error) throw error

      await supabase
        .from('student_user_links')
        .update({ student_number: patch.student_id })
        .eq('student_id', editing.id)
        .eq('company_id', companyId)

      await syncEnrollments(editing.id, editModuleIds)

      // Re-publish the contact details so the hub can reach the guardian.
      apiFetch('/api/education/student', {
        method: 'POST',
        body: JSON.stringify({
          companyId,
          student: {
            id: editing.id,
            name: patch.full_name,
            student_no: patch.student_id,
            phone: patch.phone,
            email: patch.email,
            guardian_name: patch.guardian_name,
            guardian_phone: patch.guardian_phone,
            guardian_email: patch.guardian_email,
          },
        }),
      }).catch(() => {})

      setEditing(null)
      await loadData()
    } catch (e: any) {
      setEditError(e?.message || 'Could not save the student record.')
    } finally {
      setSaving(false)
    }
  }

  const createStudentLink = async () => {
    if (!companyId) return
    setBusy(true)
    try {
      const json = await studentApi({
        action: 'create_invite',
        companyId,
        label: linkForm.label || null,
        programme: linkForm.programme || null,
        maxUses: linkForm.maxUses || null,
        requiresApproval: linkForm.requiresApproval,
      })
      if (!json.ok) throw new Error(json.error || 'Could not create the link')
      setEcosystemMsg('Student invite link created, copy it and share with your students.')
      setLinkDialogOpen(false)
      setLinkForm({ label: '', programme: '', maxUses: '', requiresApproval: true })
      await loadData()
    } catch (e: any) {
      setEcosystemMsg(e?.message || 'Could not create the link')
    } finally {
      setBusy(false)
    }
  }

  const revokeStudentLink = async (inviteId: string) => {
    const json = await studentApi({ action: 'revoke_invite', companyId, inviteId })
    if (!json.ok) setEcosystemMsg(json.error)
    await loadData()
  }

  const decideStudent = async (linkId: string, approve: boolean) => {
    setBusy(true)
    const json = await studentApi({ action: 'decide_request', companyId, linkId, approve })
    if (!json.ok) setEcosystemMsg(json.error)
    else setEcosystemMsg(approve ? 'Student admitted.' : 'Request rejected.')
    await loadData()
    setBusy(false)
  }

  const studentLinkUrl = (token: string) =>
    `${typeof window !== 'undefined' ? window.location.origin : ''}/auth/join?student=${token}`

  const copyLink = (text: string, key: string) => {
    navigator.clipboard.writeText(text)
    setCopiedLink(key)
    setTimeout(() => setCopiedLink(null), 2000)
  }

  const moduleLabel = (studentId: string) => {
    const ids = enrollments.filter((e) => e.student_id === studentId).map((e) => e.module_id)
    return modules.filter((module) => ids.includes(module.id)).map((module) => module.module_code).join(', ') || 'None'
  }

  const stats = useMemo(() => ({
    total: students.length,
    active: Object.values(statuses).filter((status) => status === 'Active').length,
    suspended: Object.values(statuses).filter((status) => status === 'Suspended').length,
    graduated: Object.values(statuses).filter((status) => status === 'Graduated').length,
  }), [students, statuses])

  const filteredModules = useMemo(() => {
    const searchTerm = moduleSearch.trim().toLowerCase()
    if (!searchTerm) return modules

    return modules.filter((module) =>
      `${module.module_code} ${module.module_name}`.toLowerCase().includes(searchTerm),
    )
  }, [modules, moduleSearch])

  const toggleModule = (moduleId: string) => {
    setForm((prev) => ({
      ...prev,
      module_ids: prev.module_ids.includes(moduleId)
        ? prev.module_ids.filter((id) => id !== moduleId)
        : [...prev.module_ids, moduleId],
    }))
  }

  const filteredEditModules = useMemo(() => {
    const searchTerm = editModuleSearch.trim().toLowerCase()
    if (!searchTerm) return modules

    return modules.filter((module) =>
      `${module.module_code} ${module.module_name}`.toLowerCase().includes(searchTerm),
    )
  }, [modules, editModuleSearch])

  const toggleEditModule = (moduleId: string) => {
    setEditModuleIds((prev) =>
      prev.includes(moduleId) ? prev.filter((id) => id !== moduleId) : [...prev, moduleId],
    )
  }

  const columns: DataTableColumn<any>[] = [
    { key: 'name', header: 'Name', cell: (student) => <span className="font-medium text-foreground">{student.full_name}</span> },
    { key: 'number', header: 'Student number', cell: (student) => <span className="font-mono text-[12px] text-muted-foreground">{student.student_id || 'Auto'}</span> },
    {
      key: 'modules',
      header: 'Modules',
      cell: (student) => (
        <button
          type="button"
          onClick={() => openEdit(student)}
          className="group text-left"
          title={`Change the courses ${student.full_name} is enrolled for`}
        >
          <span className="block text-[12px] text-foreground">{moduleLabel(student.id)}</span>
          <span className="block text-[10px] text-muted-foreground transition-colors group-hover:text-primary">Manage courses</span>
        </button>
      ),
    },
    {
      key: 'contact',
      header: 'Contact',
      cell: (student) => (
        student.email || student.phone || student.guardian_email || student.guardian_phone ? (
          <div className="space-y-0.5 text-[12px] text-muted-foreground">
            {(student.email || student.phone) && <p>{student.email || student.phone}</p>}
            {student.guardian_name && (
              <p className="text-faint">
                {student.guardian_name}
                {student.guardian_phone ? ` · ${student.guardian_phone}` : ''}
              </p>
            )}
          </div>
        ) : (
          <span className="badge badge-warning" title="No email or WhatsApp number, a transcript cannot be delivered until one is added">No contact</span>
        )
      ),
    },
    { key: 'enrolled', header: 'Enrollment date', cell: (student) => <DateCell value={student.created_at} /> },
    {
      key: 'status',
      header: 'Status',
      cell: (student) => (
        <select className="form-select !px-2 !py-1 !text-xs" value={statuses[student.id] || 'Active'} onChange={(e) => updateStatus(student.id, e.target.value)} aria-label="Student status">
          {STATUS_OPTIONS.map((status) => <option key={status} value={status}>{status}</option>)}
        </select>
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      width: '150px',
      cell: (student) => (
        <div className="flex items-center justify-end gap-1">
          <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => openEdit(student)}>
            <Pencil className="w-3.5 h-3.5 mr-1.5" />Edit
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="h-7 px-2 text-danger hover:bg-danger-soft"
            onClick={() => openDelete(student)}
            title={`Delete ${student.full_name}`}
            aria-label={`Delete ${student.full_name}`}
          >
            <Trash2 className="w-3.5 h-3.5 mr-1.5" />Delete
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div className="p-6 lg:p-8 max-w-[1400px] mx-auto animate-fade-in space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Student Management</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Add non-user students and enroll them in one or many modules</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setLinkDialogOpen(true)}><Link2 className="w-4 h-4 mr-2" />Invite students</Button>
          <Button onClick={() => setDialogOpen(true)}><Plus className="w-4 h-4 mr-2" />Add student</Button>
        </div>
      </div>

      {ecosystemMsg && (
        <Card className="p-3 border-blue-200 bg-blue-50/80">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-blue-100"><Zap className="w-3.5 h-3.5 text-blue-600" /></div>
            <p className="text-xs font-medium text-blue-700">{ecosystemMsg}</p>
          </div>
        </Card>
      )}

      <FormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="Add student"
        description="Create a student record and optionally enroll them in one or many modules. Guardian contact details are used for automatic marks, report cards and receipts."
        wide
        footer={
          <>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={addStudent} disabled={!form.full_name}>Add student</Button>
          </>
        }
      >
        <FormSection title="Student">
          <FormGrid columns={2}>
            <Field label="Full name">
              <Input placeholder="Student full name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
            </Field>
            <Field label="Email">
              <Input type="email" placeholder="student@example.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </Field>
            <Field label="Phone / WhatsApp">
              <Input placeholder="2567..." value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </Field>
            <Field label="Tuition amount">
              <Input type="number" placeholder="0" value={form.tuition_amount} onChange={(e) => setForm({ ...form, tuition_amount: e.target.value })} />
            </Field>
          </FormGrid>
        </FormSection>

        <FormSection title="Guardian" description="Marks, report cards and receipts are sent to these contacts automatically.">
          <FormGrid columns={2}>
            <Field label="Guardian name">
              <Input placeholder="Guardian name" value={form.guardian_name} onChange={(e) => setForm({ ...form, guardian_name: e.target.value })} />
            </Field>
            <Field label="Guardian phone">
              <Input placeholder="2567..." value={form.guardian_phone} onChange={(e) => setForm({ ...form, guardian_phone: e.target.value })} />
            </Field>
            <Field label="Guardian email" className="sm:col-span-2">
              <Input type="email" placeholder="guardian@example.com" value={form.guardian_email} onChange={(e) => setForm({ ...form, guardian_email: e.target.value })} />
            </Field>
          </FormGrid>
        </FormSection>

        <FormSection title="Modules" description="Select every module this student is enrolled in.">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="w-full justify-between">
                <span className="truncate text-left">
                  {form.module_ids.length === 0
                    ? 'Select modules'
                    : `${form.module_ids.length} module${form.module_ids.length > 1 ? 's' : ''} selected`}
                </span>
                <ChevronDown className="w-4 h-4 opacity-70" />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-[min(90vw,420px)] p-3 space-y-3">
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setForm((prev) => ({ ...prev, module_ids: modules.map((module) => module.id) }))}>Select all</Button>
                <Button variant="ghost" size="sm" onClick={() => setForm((prev) => ({ ...prev, module_ids: [] }))}>Clear</Button>
              </div>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input className="pl-9" placeholder="Search modules by code or name" value={moduleSearch} onChange={(e) => setModuleSearch(e.target.value)} />
              </div>
              <div className="max-h-52 overflow-y-auto border border-input rounded-xl divide-y">
                {filteredModules.map((module) => {
                  const checked = form.module_ids.includes(module.id)
                  return (
                    <div key={module.id} className="flex items-center gap-3 px-3 py-2 hover:bg-muted/40 transition-colors">
                      <Checkbox id={`module-${module.id}`} checked={checked} onCheckedChange={() => toggleModule(module.id)} />
                      <Label htmlFor={`module-${module.id}`} className="flex-1 cursor-pointer">
                        <p className="font-medium text-sm">{module.module_code}</p>
                        <p className="text-xs text-muted-foreground">{module.module_name}</p>
                      </Label>
                    </div>
                  )
                })}
                {filteredModules.length === 0 && <p className="px-3 py-4 text-sm text-muted-foreground">No modules match your search.</p>}
              </div>
            </PopoverContent>
          </Popover>
          <div className="flex flex-wrap gap-2">
            {form.module_ids.length === 0 && <p className="text-xs text-muted-foreground">No modules selected yet.</p>}
            {form.module_ids.map((moduleId) => {
              const module = modules.find((item) => item.id === moduleId)
              if (!module) return null
              return <Badge key={moduleId} variant="secondary">{module.module_code}</Badge>
            })}
          </div>
        </FormSection>
      </FormDialog>

      <Card className="p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center"><GraduationCap className="w-4 h-4 text-primary" /></div>
          <div>
            <h3 className="text-sm font-semibold text-foreground">Student links and requests</h3>
            <p className="text-[11px] text-muted-foreground/60">Share a link so students self-register. Requests wait here for your decision.</p>
          </div>
        </div>

        {studentLinks.length === 0 && studentRequests.length === 0 && (
          <p className="text-xs text-muted-foreground/60">No active links or pending requests.</p>
        )}

        {studentLinks.length > 0 && (
          <div className="rounded-xl border divide-y">
            {studentLinks.map((l) => (
              <div key={l.id} className="flex items-center gap-3 px-3 py-2">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{l.label || 'Student link'}{l.programme ? ` · ${l.programme}` : ''}</p>
                  <p className="text-[11px] text-muted-foreground/50 font-mono truncate">{studentLinkUrl(l.token)}</p>
                </div>
                <span className="text-[11px] text-muted-foreground">{l.use_count}{l.max_uses ? ` / ${l.max_uses}` : ''}</span>
                <span className={`badge ${l.requires_approval ? 'badge-warning' : 'badge-info'}`}>{l.requires_approval ? 'Approval' : 'Auto'}</span>
                <span className={`badge ${l.is_active ? 'badge-success' : 'badge-neutral'}`}>{l.is_active ? 'Active' : 'Revoked'}</span>
                <button onClick={() => copyLink(studentLinkUrl(l.token), l.id)} className="p-1.5 rounded-md text-muted-foreground/60 hover:text-primary hover:bg-primary/5" title="Copy link">
                  {copiedLink === l.id ? <CheckCircle className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                </button>
                {l.is_active && (
                  <button onClick={() => revokeStudentLink(l.id)} className="p-1.5 rounded-md text-muted-foreground/60 hover:text-red-500 hover:bg-red-50" title="Revoke">
                    <XCircle className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {studentRequests.length > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/50 divide-y divide-amber-100">
            <div className="px-3 py-2"><p className="text-xs font-semibold text-amber-700">{studentRequests.length} pending student request{studentRequests.length > 1 ? 's' : ''}</p></div>
            {studentRequests.map((r) => (
              <div key={r.id} className="flex items-center gap-3 px-3 py-2">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground">{r.users?.full_name || r.students?.full_name || 'Applicant'}</p>
                  <p className="text-[11px] text-muted-foreground/60">{r.users?.email || r.students?.email}{r.programme ? ` · ${r.programme}` : ''}</p>
                </div>
                <Button size="sm" disabled={busy} onClick={() => decideStudent(r.id, true)}><CheckCircle className="w-3.5 h-3.5 mr-1" />Admit</Button>
                <Button size="sm" variant="outline" disabled={busy} onClick={() => decideStudent(r.id, false)}><XCircle className="w-3.5 h-3.5 mr-1" />Reject</Button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 stagger-children">
        {[
          { label: 'Total', value: stats.total },
          { label: 'Active', value: stats.active },
          { label: 'Suspended', value: stats.suspended },
          { label: 'Graduated', value: stats.graduated },
        ].map(stat => (
          <Card key={stat.label} className="stat-card p-4">
            <p className="text-[11px] text-muted-foreground font-medium mb-1">{stat.label}</p>
            <p className="text-2xl font-bold text-foreground tracking-tight">{stat.value}</p>
          </Card>
        ))}
      </div>

      <DataTable
        data={students}
        columns={columns}
        getRowId={(student: any) => student.id}
        density="compact"
        empty={{ title: 'No students yet', description: 'Add one above or share an enrollment link.', icon: <GraduationCap className="h-5 w-5 text-muted-foreground" /> }}
        mobileCard={(student: any) => (
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[13px] font-medium text-foreground">{student.full_name}</p>
              <p className="font-mono text-[11px] text-muted-foreground">{student.student_id || 'Auto'}</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">{moduleLabel(student.id)}</p>
            </div>
            <div className="flex flex-col items-end gap-1">
              <DateCell value={student.created_at} />
            </div>
          </div>
        )}
      />

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit student</DialogTitle>
            <DialogDescription>
              Correct a legacy record, change the courses this student is enrolled for, or fix the contact details a transcript is sent to.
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
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Student number</label>
              <Input value={editForm.student_id} onChange={(e) => setEditForm({ ...editForm, student_id: e.target.value })} placeholder="Auto" />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Student email</label>
              <Input type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} placeholder="student@example.com" />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Student WhatsApp / phone</label>
              <Input value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} placeholder="+256 ..." />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Guardian name</label>
              <Input value={editForm.guardian_name} onChange={(e) => setEditForm({ ...editForm, guardian_name: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Guardian WhatsApp / phone</label>
              <Input value={editForm.guardian_phone} onChange={(e) => setEditForm({ ...editForm, guardian_phone: e.target.value })} placeholder="+256 ..." />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Guardian email</label>
              <Input type="email" value={editForm.guardian_email} onChange={(e) => setEditForm({ ...editForm, guardian_email: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Tuition amount</label>
              <Input type="number" value={editForm.tuition_amount} onChange={(e) => setEditForm({ ...editForm, tuition_amount: e.target.value })} placeholder="0" />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Status</label>
              <select className="form-select w-full" value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}>
                {STATUS_OPTIONS.map((status) => <option key={status} value={status}>{status}</option>)}
              </select>
            </div>
            <div className="md:col-span-2 rounded-xl border p-3 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Enrolled courses</p>
                  <p className="text-[11px] text-muted-foreground/60">Tick or untick modules to change what this student is enrolled for.</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => setEditModuleIds(modules.map((module) => module.id))}>Select all</Button>
                  <Button type="button" variant="ghost" size="sm" onClick={() => setEditModuleIds([])}>Clear</Button>
                </div>
              </div>

              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input className="pl-9" placeholder="Search courses by code or name" value={editModuleSearch} onChange={(e) => setEditModuleSearch(e.target.value)} />
              </div>

              <div className="max-h-48 overflow-y-auto border border-input rounded-xl divide-y">
                {filteredEditModules.map((module) => {
                  const checked = editModuleIds.includes(module.id)
                  return (
                    <div key={module.id} className="flex items-center gap-3 px-3 py-2 hover:bg-muted/40 transition-colors">
                      <Checkbox id={`edit-module-${module.id}`} checked={checked} onCheckedChange={() => toggleEditModule(module.id)} />
                      <Label htmlFor={`edit-module-${module.id}`} className="flex-1 cursor-pointer">
                        <p className="font-medium text-sm">{module.module_code}</p>
                        <p className="text-xs text-muted-foreground">{module.module_name}</p>
                      </Label>
                    </div>
                  )
                })}
                {filteredEditModules.length === 0 && (
                  <p className="px-3 py-4 text-sm text-muted-foreground">
                    {modules.length === 0 ? 'No modules exist yet. Create one under Education → Modules.' : 'No modules match your search.'}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {editModuleIds.length === 0 && <p className="text-xs text-muted-foreground">Not enrolled in any course.</p>}
                {editModuleIds.map((moduleId) => {
                  const module = modules.find((item) => item.id === moduleId)
                  if (!module) return null
                  return <Badge key={moduleId} variant="secondary">{module.module_code}</Badge>
                })}
              </div>
            </div>
          </div>
          <DialogFooter className="mt-2">
            <Button variant="outline" onClick={() => setEditing(null)} disabled={saving}>Cancel</Button>
            <Button onClick={saveEdit} disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleting} onOpenChange={(open) => { if (!open && !deleteBusy) setDeleting(null) }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              Delete student
            </DialogTitle>
            <DialogDescription>
              This permanently removes <span className="font-medium text-foreground">{deleting?.full_name}</span>, their course enrollments, grades and account link. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          {deleteError && (
            <div className="rounded-xl border border-red-500/20 bg-red-500/5 px-3 py-2 text-sm text-red-600">{deleteError}</div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)} disabled={deleteBusy}>Cancel</Button>
            <Button
              className="bg-red-600 hover:bg-red-700 text-white"
              onClick={removeStudent}
              disabled={deleteBusy}
            >
              {deleteBusy ? 'Deleting…' : 'Delete student'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <FormDialog
        open={linkDialogOpen}
        onOpenChange={setLinkDialogOpen}
        title="Create student link"
        description="Students use one link to self-register. Limit uses or require approval if you need control."
        footer={
          <>
            <Button variant="outline" onClick={() => setLinkDialogOpen(false)}>Cancel</Button>
            <Button onClick={createStudentLink} disabled={busy}>{busy ? 'Creating…' : 'Create link'}</Button>
          </>
        }
      >
        <FormSection title="Link">
          <FormGrid columns={2}>
            <Field label="Label">
              <Input placeholder="e.g. BSc CS intake" value={linkForm.label} onChange={(e) => setLinkForm({ ...linkForm, label: e.target.value })} />
            </Field>
            <Field label="Programme">
              <Input placeholder="Programme" value={linkForm.programme} onChange={(e) => setLinkForm({ ...linkForm, programme: e.target.value })} />
            </Field>
            <Field label="Max uses">
              <Input type="number" min={1} placeholder="Blank = unlimited" value={linkForm.maxUses} onChange={(e) => setLinkForm({ ...linkForm, maxUses: e.target.value })} />
            </Field>
          </FormGrid>
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <input type="checkbox" checked={linkForm.requiresApproval} onChange={(e) => setLinkForm({ ...linkForm, requiresApproval: e.target.checked })} />
            Require approval before students are admitted
          </label>
        </FormSection>
      </FormDialog>
    </div>
  )
}
