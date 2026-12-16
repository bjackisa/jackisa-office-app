'use client'

import { useEffect, useMemo, useState } from 'react'
import { getSessionContext } from '@/lib/company-context'
import { supabase } from '@/lib/supabase'
import { notifyStudent } from '@/lib/education/notify-client'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { User } from 'lucide-react'
import { FormDialog, FormGrid, FormSection } from '@/components/product/form-dialog'
import { Field } from '@/components/finance/primitives'

export default function CourseworkPage() {
  const [modules, setModules] = useState<any[]>([])
  const [students, setStudents] = useState<any[]>([])
  const [days, setDays] = useState<any[]>([])
  const [grades, setGrades] = useState<any[]>([])
  const [enrollments, setEnrollments] = useState<any[]>([])
  const [form, setForm] = useState({ module_id: '', student_id: '', day_number: '', marks_obtained: '' })
  const [dialogOpen, setDialogOpen] = useState(false)

  const loadData = async () => {
    const ctx = await getSessionContext()
    if (!ctx?.companyId) return
    const [mRes, dRes, sRes, gRes, eRes] = await Promise.all([
      supabase.from('education_modules').select('id, module_code, module_name').eq('company_id', ctx.companyId).order('module_code'),
      supabase.from('coursework_days').select('id, module_id, day_number, title, max_marks, education_modules(module_name)').order('day_number'),
      supabase.from('students').select('id, full_name, student_id').eq('company_id', ctx.companyId),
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

  useEffect(() => { loadData() }, [])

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
    const ctx = await getSessionContext()
    if (ctx?.companyId) {
      const mod = modules.find((m) => m.id === form.module_id)
      const day = days.find((d) => d.id === courseworkDayId)
      notifyStudent({
        companyId: ctx.companyId,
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

  return (
    <div className="p-6 lg:p-8 max-w-[1200px] mx-auto animate-fade-in space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Coursework</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Record and manage coursework marks</p>
        </div>
        <Button onClick={() => setDialogOpen(true)}>Add mark</Button>
      </div>

      <Tabs defaultValue="coursework" className="space-y-4">
        <TabsList>
          <TabsTrigger value="coursework">Coursework table</TabsTrigger>
          <TabsTrigger value="qualified">Qualified students</TabsTrigger>
        </TabsList>

        <TabsContent value="coursework">
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
            <table className="premium-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Student Number</th>
                  <th>Coursework</th>
                  <th>Module</th>
                  <th className="text-center">Marks (20)</th>
                </tr>
              </thead>
              <tbody>
                {courseworkRows.map((row) => (
                  <tr key={row.id} >
                    <td>{row.studentName}</td>
                    <td className="font-mono text-xs text-muted-foreground">{row.studentId}</td>
                    <td>{row.courseworkName}</td>
                    <td>{row.moduleName}</td>
                    <td className="text-center font-bold tabular-nums">{row.marks}</td>
                  </tr>
                ))}
                {courseworkRows.length === 0 && <tr><td className="!py-12 text-center text-muted-foreground/60" colSpan={5}>No coursework recorded yet.</td></tr>}
              </tbody>
            </table>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="qualified">
          <Card className="p-4 space-y-3">
            {qualifiedStudents.length === 0 && <p className="text-sm text-muted-foreground">No qualified students yet.</p>}
            {qualifiedStudents.map((student: any) => (
              <div key={student.id} className="flex items-center gap-3 border rounded-lg px-3 py-2">
                <User className="w-4 h-4 text-muted-foreground" />
                <div>
                  <p className="font-medium">{student.full_name}</p>
                  <p className="text-xs text-muted-foreground font-mono">{student.student_id}</p>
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
        description="Marks are out of 20. Re-saving the same module and day updates the existing mark."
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
