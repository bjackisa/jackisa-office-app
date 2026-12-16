'use client'

import { useEffect, useMemo, useState } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Users, Calendar, Plus } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { useCompanyScope } from '@/components/company-scope'
import { supabase } from '@/lib/supabase'
import { calculateEightWorkingWeekEndDate } from '@/lib/education'
import { nextModuleCode } from '@/lib/education/codes'
import { FormDialog, FormGrid, FormSection } from '@/components/product/form-dialog'
import { Field } from '@/components/finance/primitives'

export default function ModulesPage() {
  const { companyId, userId } = useCompanyScope()
  const [modules, setModules] = useState<any[]>([])
  const [employees, setEmployees] = useState<any[]>([])
  const [enrollments, setEnrollments] = useState<any[]>([])
  const [schedules, setSchedules] = useState<any[]>([])
  const [form, setForm] = useState({ module_name: '', instructor_id: '', opening_date: '' })
  const [dialogOpen, setDialogOpen] = useState(false)

  const loadData = async () => {
    if (!companyId || !userId) return

    const [mRes, eRes, enRes, schRes] = await Promise.all([
      supabase.from('education_modules').select('*').eq('company_id', companyId).order('created_at', { ascending: false }),
      supabase.from('company_employees').select('id, users(full_name)').eq('company_id', companyId).eq('status', 'active'),
      supabase.from('student_enrollments').select('id, student_id, module_id'),
      supabase.from('lecture_schedules').select('id, module_id, instructor_id, company_employees(users(full_name))').eq('company_id', companyId),
    ])

    const moduleIds = new Set((mRes.data || []).map((module: any) => module.id))
    setModules(mRes.data || [])
    setEmployees(eRes.data || [])
    setEnrollments((enRes.data || []).filter((row: any) => moduleIds.has(row.module_id)))
    setSchedules(schRes.data || [])
  }

  useEffect(() => { loadData() }, [companyId, userId])

  const createModule = async () => {
    if (!companyId || !userId || !form.module_name || !form.opening_date) return
    const openingDate = new Date(`${form.opening_date}T00:00:00`)
    const classLabel = openingDate.toLocaleString(undefined, { month: 'short', year: 'numeric' })
    const endDate = calculateEightWorkingWeekEndDate(form.opening_date)
    let created: any = null

    for (let attempt = 0; attempt < 5 && !created; attempt++) {
      const moduleCode = await nextModuleCode(supabase, companyId, openingDate.getFullYear())
      const { data, error } = await supabase
        .from('education_modules')
        .insert({
          company_id: companyId,
          module_code: moduleCode,
          module_name: form.module_name,
          created_by: userId,
          description: `Class of ${classLabel} | Runs ${form.opening_date} to ${endDate}`,
        })
        .select('id')
        .single()

      if (!error) created = data
      else if (error.code !== '23505') break
    }

    if (created?.id && form.instructor_id) {
      await supabase.from('lecture_schedules').insert({
        company_id: companyId,
        module_id: created.id,
        instructor_id: form.instructor_id,
        day_name: 'Monday',
        start_time: '09:00',
        end_time: '11:00',
        room_location: 'TBD',
      })
    }

    setForm({ module_name: '', instructor_id: '', opening_date: '' })
    setDialogOpen(false)
    await loadData()
  }

  const studentCount = (moduleId: string) => enrollments.filter((e) => e.module_id === moduleId).length
  const instructorName = (moduleId: string) => schedules.find((s) => s.module_id === moduleId)?.company_employees?.users?.full_name || 'Unassigned'

  const totalStudents = useMemo(() => modules.reduce((sum, module) => sum + studentCount(module.id), 0), [modules, enrollments])

  return (
    <div className="p-6 lg:p-8 max-w-[1400px] mx-auto animate-fade-in space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Module Management</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Add modules, auto-generate codes, assign instructors, and track student load</p>
        </div>
        <Button onClick={() => setDialogOpen(true)}><Plus className="w-4 h-4 mr-2" />New module</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 stagger-children">
        {[
          { label: 'Total Modules', value: modules.length },
          { label: 'Students Enrolled', value: totalStudents },
          { label: 'Credit Units', value: 'N/A' },
        ].map(stat => (
          <Card key={stat.label} className="stat-card p-4">
            <p className="text-[11px] text-muted-foreground font-medium mb-1">{stat.label}</p>
            <p className="text-2xl font-bold text-foreground tracking-tight">{stat.value}</p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {modules.map((module) => {
          const run = module.description?.match(/Runs\s(\d{4}-\d{2}-\d{2})\sto\s(\d{4}-\d{2}-\d{2})/)
          return (
            <Card key={module.id} className="p-5">
              <p className="text-sm font-mono text-muted-foreground mb-1">{module.module_code}</p>
              <h3 className="text-lg font-semibold text-foreground">{module.module_name}</h3>
              <div className="space-y-2 mt-4 text-sm text-muted-foreground">
                <p><span className="font-medium text-foreground">Instructor:</span> {instructorName(module.id)}</p>
                <p className="flex items-center gap-2"><Users className="w-4 h-4" /> {studentCount(module.id)} Students</p>
                {run && <p className="flex items-center gap-2"><Calendar className="w-4 h-4" /> {run[1]} - {run[2]} (8 working weeks)</p>}
              </div>
            </Card>
          )
        })}
      </div>

      <FormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="Create module"
        description="Modules get a generated code and an eight-working-week run. You can assign an instructor now or later."
        footer={
          <>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={createModule} disabled={!form.module_name || !form.opening_date}>Create module</Button>
          </>
        }
      >
        <FormSection title="Module details">
          <FormGrid columns={2}>
            <Field label="Module name">
              <Input placeholder="e.g. Financial Accounting" value={form.module_name} onChange={(e) => setForm({ ...form, module_name: e.target.value })} />
            </Field>
            <Field label="Opening date">
              <Input type="date" value={form.opening_date} onChange={(e) => setForm({ ...form, opening_date: e.target.value })} />
            </Field>
            <Field label="Instructor" className="sm:col-span-2">
              <select className="form-select" value={form.instructor_id} onChange={(e) => setForm({ ...form, instructor_id: e.target.value })}>
                <option value="">Unassigned</option>
                {employees.map((employee: any) => <option key={employee.id} value={employee.id}>{employee.users?.full_name}</option>)}
              </select>
            </Field>
          </FormGrid>
        </FormSection>
      </FormDialog>
    </div>
  )
}
