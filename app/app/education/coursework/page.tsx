'use client'

import { useEffect, useMemo, useState } from 'react'
import { useCompanyScope } from '@/components/company-scope'
import { supabase } from '@/lib/supabase'
import { notifyStudent } from '@/lib/education/notify-client'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { User, BookOpen } from 'lucide-react'
import { PageHeader } from '@/components/product/page-header'
import { DataTable, type DataTableColumn } from '@/components/product/data-table'
import { FormDialog, FormGrid, FormSection } from '@/components/product/form-dialog'
import { Field } from '@/components/finance/primitives'

export default function CourseworkPage() {
  const { companyId } = useCompanyScope()
  const [modules, setModules] = useState<any[]>([])
  const [students, setStudents] = useState<any[]>([])
  const [days, setDays] = useState<any[]>([])
  const [grades, setGrades] = useState<any[]>([])
  const [enrollments, setEnrollments] = useState<any[]>([])
  const [form, setForm] = useState({ module_id: '', student_id: '', day_number: '', marks_obtained: '' })
  const [dialogOpen, setDialogOpen] = useState(false)

  const loadData = async () => {
    if (!companyId) return
    const [mRes, dRes, sRes, gRes, eRes] = await Promise.all([
      supabase.from('education_modules').select('id, module_code, module_name').eq('company_id', companyId).order('module_code'),
      supabase.from('coursework_days').select('id, module_id, day_number, title, max_marks, education_modules(module_name)').order('day_number'),
      supabase.from('students').select('id, full_name, student_id').eq('company_id', companyId),
      supabase.from('student_grades_coursework').select('id, student_id, coursework_day_id, marks_obtained, created_at').order('created_at', { ascending: false }),
      supabase.from('student_enrollments').select('*'),
    ])
    const moduleIds = new Set((mRes.data || []).map((module: any) => module.id))
    const studentIds = new Set((sRes.data || []).map((student: any) => student.id))
    setModules(mRes.data || [])
    setDays((dRes.data || []).filter((day: any) => moduleIds.has(day.module_id)))
    setStudents(sRes.data || [])
    setGrades((gRes.data || []).filter((grade: any) => studentIds.has(grade.student_id)))
    setEnrollments((eRes.data || []).filter((row: any) => studentIds.has(row.student_id) && moduleIds.has(row.module_id)))
  }

  useEffect(() => { loadData() }, [companyId])

  const saveCoursework = async () => {
    const { data: sessionData } = await supabase.auth.getSession()
    const userId = sessionData.session?.user.id
    if (!userId || !form.module_id || !form.student_id || !form.day_number || form.marks_obtained === '') return

    const dayNumber = Number(form.day_number)
    const marks = Number(form.marks_obtained)
    if (marks < 0 || marks > 20) return

    let courseworkDayId: string | null = null
    const existingDay = days.find((day) => day.module_id === form.module_id && Number(day.day_number) === dayNumber)

    if (existingDay) {
      courseworkDayId = existingDay.id
    } else {
      const { data: createdDay } = await supabase.from('coursework_days').insert({
        module_id: form.module_id,
        day_number: dayNumber,
        title: `Day ${dayNumber}`,
        max_marks: 20,
      }).select('id').single()
      courseworkDayId = createdDay?.id || null
    }

    if (!courseworkDayId) return

    await supabase.from('student_grades_coursework').upsert({
      student_id: form.student_id,
      coursework_day_id: courseworkDayId,
      marks_obtained: marks,
      recorded_by: userId,
    })

    // Fire-and-forget: let the hub compute the standing and send the guardian a
    // PDF over WhatsApp/email. A failure here must never block recording marks.
    if (companyId) {
      const mod = modules.find((m) => m.id === form.module_id)
      const day = days.find((d) => d.id === courseworkDayId)
      notifyStudent({
        companyId,
        studentId: form.student_id,
        kind: 'marks',
        module: { code: mod?.module_code, name: mod?.module_name },
        assessment: {
          kind: 'coursework',
          day_number: dayNumber,
          title: day?.title || `Day ${dayNumber}`,
          marks_obtained: marks,
          max_marks: Number(day?.max_marks || 20),
        },
      })
    }

    setForm({ module_id: '', student_id: '', day_number: '', marks_obtained: '' })
    setDialogOpen(false)
    await loadData()
  }

  const qualifiedStudents = useMemo(() => {
    return students.filter((student) => {
      const myEnrollments = enrollments.filter((e) => e.student_id === student.id)
      let missedDays = 0
      myEnrollments.forEach((enrollment) => {
        const moduleDays = days.filter((day) => day.module_id === enrollment.module_id)
        moduleDays.forEach((day) => {
          const grade = grades.find((g) => g.student_id === student.id && g.coursework_day_id === day.id)
          if (!grade || Number(grade.marks_obtained) <= 0) missedDays += 1
        })
      })
      return missedDays < 3
    })
  }, [students, enrollments, days, grades])

  const courseworkRows = useMemo(() => grades.map((grade) => {
    const student = students.find((s) => s.id === grade.student_id)
    const day = days.find((d) => d.id === grade.coursework_day_id)
    const module = modules.find((m) => m.id === day?.module_id)
    return {
      id: grade.id,
      studentName: student?.full_name || 'Unknown',
      studentId: student?.student_id || '-',
      courseworkName: day?.title || `Day ${day?.day_number || '-'}`,
      moduleName: module?.module_name || day?.education_modules?.module_name || '-',
      marks: Number(grade.marks_obtained),
    }
  }), [grades, students, days, modules])

  const columns: DataTableColumn<any>[] = [
    { key: 'student', header: 'Student', cell: (row) => <span className="font-medium text-foreground">{row.studentName}</span> },
    { key: 'studentId', header: 'Student number', cell: (row) => <span className="font-mono text-[11px] text-muted-foreground">{row.studentId}</span> },
    { key: 'coursework', header: 'Coursework', cell: (row) => <span className="text-[12px] text-foreground">{row.courseworkName}</span> },
    { key: 'module', header: 'Module', cell: (row) => <span className="text-[12px] text-muted-foreground">{row.moduleName}</span> },
    { key: 'marks', header: 'Marks (20)', align: 'center', cell: (row) => <span className="font-semibold tabular-nums">{row.marks}</span> },
  ]

  return (
    <div className="mx-auto max-w-[1200px] p-5 sm:p-6 lg:p-8">
      <PageHeader
        eyebrow="Education"
        title="Coursework"
        meta={<><span>{courseworkRows.length} marks</span></>}
        actions={<Button size="sm" className="h-9" onClick={() => setDialogOpen(true)}>Add mark</Button>}
      />

      <Tabs defaultValue="coursework" className="space-y-4">
        <TabsList>
          <TabsTrigger value="coursework">Coursework table</TabsTrigger>
          <TabsTrigger value="qualified">Qualified students</TabsTrigger>
        </TabsList>

        <TabsContent value="coursework">
          <DataTable
            data={courseworkRows}
            columns={columns}
            getRowId={(row: any) => row.id}
            density="compact"
            empty={{ title: 'No coursework recorded', description: 'Add a mark to get started.', icon: <BookOpen className="h-5 w-5 text-muted-foreground" />, action: <Button size="sm" onClick={() => setDialogOpen(true)}>Add mark</Button> }}
            mobileCard={(row: any) => (
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-foreground">{row.studentName}</p>
                  <p className="text-[11px] text-muted-foreground">{row.courseworkName} · {row.moduleName}</p>
                </div>
                <span className="font-semibold tabular-nums">{row.marks}</span>
              </div>
            )}
          />
        </TabsContent>

        <TabsContent value="qualified">
          <Card className="space-y-3 p-4">
            {qualifiedStudents.length === 0 && <p className="text-sm text-muted-foreground">No qualified students yet.</p>}
            {qualifiedStudents.map((student: any) => (
              <div key={student.id} className="flex items-center gap-3 rounded-lg border px-3 py-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="font-medium">{student.full_name}</p>
                  <p className="font-mono text-xs text-muted-foreground">{student.student_id}</p>
                </div>
              </div>
            ))}
          </Card>
        </TabsContent>
      </Tabs>

      <FormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="Add coursework mark"
        footer={
          <>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={saveCoursework} disabled={!form.module_id || !form.student_id || !form.day_number || form.marks_obtained === ''}>Save mark</Button>
          </>
        }
      >
        <FormSection title="Mark details">
          <FormGrid columns={2}>
            <Field label="Module">
              <select className="form-select" value={form.module_id} onChange={e => setForm({ ...form, module_id: e.target.value })}>
                <option value="">Select module</option>
                {modules.map((module: any) => <option key={module.id} value={module.id}>{module.module_code} - {module.module_name}</option>)}
              </select>
            </Field>
            <Field label="Student">
              <select className="form-select" value={form.student_id} onChange={e => setForm({ ...form, student_id: e.target.value })}>
                <option value="">Select student</option>
                {students.map((student: any) => <option key={student.id} value={student.id}>{student.student_id} - {student.full_name}</option>)}
              </select>
            </Field>
            <Field label="Coursework day">
              <Input type="number" min={1} placeholder="e.g. 1" value={form.day_number} onChange={e => setForm({ ...form, day_number: e.target.value })} />
            </Field>
            <Field label="Marks (out of 20)">
              <Input type="number" min={0} max={20} placeholder="0" value={form.marks_obtained} onChange={e => setForm({ ...form, marks_obtained: e.target.value })} />
            </Field>
          </FormGrid>
        </FormSection>
      </FormDialog>
    </div>
  )
}
