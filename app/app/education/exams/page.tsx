'use client'

import { useEffect, useMemo, useState } from 'react'
import { useCompanyScope } from '@/components/company-scope'
import { supabase } from '@/lib/supabase'
import { notifyStudent } from '@/lib/education/notify-client'
import { examAttempts } from '@/lib/education/standings'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { GraduationCap } from 'lucide-react'
import { PageHeader } from '@/components/product/page-header'
import { DataTable, type DataTableColumn } from '@/components/product/data-table'
import { DateCell } from '@/components/product/cells'
import { FormDialog, FormGrid, FormSection } from '@/components/product/form-dialog'
import { Field } from '@/components/finance/primitives'

export default function ExamsPage() {
  const { companyId } = useCompanyScope()
  const [modules, setModules] = useState<any[]>([])
  const [students, setStudents] = useState<any[]>([])
  const [exams, setExams] = useState<any[]>([])
  const [examGrades, setExamGrades] = useState<any[]>([])
  const [courseworkMarks, setCourseworkMarks] = useState<any[]>([])
  const [form, setForm] = useState({ module_id: '', student_id: '', exam_date: '', marks_obtained: '' })
  const [dialogOpen, setDialogOpen] = useState(false)

  const loadData = async () => {
    if (!companyId) return
    const [mRes, eRes, sRes , cwRes, egRes] = await Promise.all([
      supabase.from('education_modules').select('id, module_code, module_name').eq('company_id', companyId).order('module_code'),
      supabase.from('final_exams').select('id, module_id, exam_date, max_marks').order('exam_date', { ascending: false }),
      supabase.from('students').select('id, student_id, full_name').eq('company_id', companyId),
      supabase.from('student_grades_coursework').select('student_id, coursework_day_id, marks_obtained'),
      supabase.from('student_grades_final_exam').select('id, student_id, final_exam_id, marks_obtained, created_at').order('created_at', { ascending: false }),
    ])
    const moduleIds = new Set((mRes.data || []).map((module: any) => module.id))
    const studentIds = new Set((sRes.data || []).map((student: any) => student.id))
    setModules(mRes.data || [])
    setExams((eRes.data || []).filter((exam: any) => moduleIds.has(exam.module_id)))
    setStudents(sRes.data || [])
    setCourseworkMarks((cwRes.data || []).filter((row: any) => studentIds.has(row.student_id)))
    setExamGrades((egRes.data || []).filter((row: any) => studentIds.has(row.student_id)))
  }

  useEffect(() => { loadData() }, [companyId])

  const qualifiedStudents = useMemo(() => students.filter((student) => {
    const studentGrades = courseworkMarks.filter((row) => row.student_id === student.id)
    const misses = studentGrades.filter((row) => Number(row.marks_obtained) <= 0).length
    return misses < 3
  }), [students, courseworkMarks])

  // A student who already has an exam mark on this module is sitting a retake.
  const priorAttempts = useMemo(
    () => (form.student_id && form.module_id ? examAttempts(exams, examGrades, form.student_id, form.module_id) : []),
    [form.student_id, form.module_id, exams, examGrades],
  )
  const isRetake = priorAttempts.length > 0

  const addExamResult = async () => {
    const { data: sessionData } = await supabase.auth.getSession()
    const userId = sessionData.session?.user.id
    if (!userId || !form.module_id || !form.student_id || !form.exam_date || form.marks_obtained === '') return

    // Reuse the module's paper for this date, but never one this student already
    // has a mark on, a retake is always its own sitting and never overwrites the exam.
    const satExamIds = new Set(priorAttempts.map((a) => a.grade.final_exam_id))
    let finalExamId: string | null = exams.find(
      (exam) => exam.module_id === form.module_id && exam.exam_date === form.exam_date && !satExamIds.has(exam.id),
    )?.id || null
    if (!finalExamId) {
      const { data: createdExam } = await supabase.from('final_exams').insert({ module_id: form.module_id, exam_date: form.exam_date, max_marks: 100 }).select('id').single()
      finalExamId = createdExam?.id || null
    }
    if (!finalExamId) return

    await supabase.from('student_grades_final_exam').insert({
      student_id: form.student_id,
      final_exam_id: finalExamId,
      marks_obtained: Number(form.marks_obtained),
      recorded_by: userId,
    })

    if (companyId) {
      const mod = modules.find((m) => m.id === form.module_id)
      notifyStudent({
        companyId,
        studentId: form.student_id,
        kind: 'marks',
        module: { code: mod?.module_code, name: mod?.module_name },
        assessment: {
          kind: isRetake ? 'retake' : 'exam',
          title: isRetake ? 'Retake exam' : 'Final exam',
          marks_obtained: Number(form.marks_obtained),
          max_marks: 100,
        },
      })
    }

    setForm({ module_id: '', student_id: '', exam_date: '', marks_obtained: '' })
    setDialogOpen(false)
    await loadData()
  }

  const examRows = useMemo(() => examGrades.map((row) => {
    const student = students.find((s) => s.id === row.student_id)
    const exam = exams.find((e) => e.id === row.final_exam_id)
    const module = modules.find((m) => m.id === exam?.module_id)
    const attempt = exam ? examAttempts(exams, examGrades, row.student_id, exam.module_id).findIndex((a) => a.grade.id === row.id) : 0
    return {
      attempt: Math.max(0, attempt),
      id: row.id,
      studentName: student?.full_name || 'Unknown',
      studentNumber: student?.student_id || '-',
      moduleName: module?.module_name || '-',
      examDate: exam?.exam_date || '-',
      marks: Number(row.marks_obtained),
    }
  }), [examGrades, students, exams, modules])

  const columns: DataTableColumn<any>[] = [
    { key: 'student', header: 'Student', cell: (row) => <span className="font-medium text-foreground">{row.studentName}</span> },
    { key: 'studentNumber', header: 'Student number', cell: (row) => <span className="font-mono text-[11px] text-muted-foreground">{row.studentNumber}</span> },
    { key: 'module', header: 'Module', cell: (row) => <span className="text-[12px] text-muted-foreground">{row.moduleName}</span> },
    { key: 'date', header: 'Date', cell: (row) => <DateCell value={row.examDate === '-' ? null : row.examDate} /> },
    {
      key: 'sitting',
      header: 'Sitting',
      cell: (row) => row.attempt === 0
        ? <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">Exam</span>
        : <span className="rounded-full bg-warning-soft px-2 py-0.5 text-[11px] font-semibold text-warning">Retake{row.attempt > 1 ? ` ${row.attempt}` : ''}</span>,
    },
    { key: 'marks', header: 'Marks (100%)', align: 'center', cell: (row) => <span className="font-semibold tabular-nums">{row.marks}%</span> },
  ]

  return (
    <div className="mx-auto max-w-[1200px] p-5 sm:p-6 lg:p-8">
      <PageHeader
        eyebrow="Education"
        title="Exams"
        meta={<><span>{examRows.length} results</span></>}
        actions={<Button size="sm" className="h-9" onClick={() => setDialogOpen(true)}>Add result</Button>}
      />

      <DataTable
        data={examRows}
        columns={columns}
        getRowId={(row: any) => row.id}
        density="compact"
        empty={{ title: 'No exam results', description: 'Record a final exam result to get started.', icon: <GraduationCap className="h-5 w-5 text-muted-foreground" />, action: <Button size="sm" onClick={() => setDialogOpen(true)}>Add result</Button> }}
        mobileCard={(row: any) => (
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-medium text-foreground">{row.studentName}</p>
              <p className="text-[11px] text-muted-foreground">{row.moduleName}</p>
            </div>
            <span className="font-semibold tabular-nums">{row.marks}%</span>
          </div>
        )}
      />

      <FormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="Add exam result"
        footer={
          <>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={addExamResult} disabled={!form.student_id || !form.module_id || !form.exam_date || form.marks_obtained === ''}>
              {isRetake ? 'Save retake result' : 'Save exam result'}
            </Button>
          </>
        }
      >
        <FormSection title="Result">
          <FormGrid columns={2}>
            <Field label="Student">
              <select className="form-select" value={form.student_id} onChange={e => setForm({ ...form, student_id: e.target.value })}>
                <option value="">Select qualified student</option>
                {qualifiedStudents.map((student: any) => <option key={student.id} value={student.id}>{student.student_id} - {student.full_name}</option>)}
              </select>
            </Field>
            <Field label="Module">
              <select className="form-select" value={form.module_id} onChange={e => setForm({ ...form, module_id: e.target.value })}>
                <option value="">Select module</option>
                {modules.map((module: any) => <option key={module.id} value={module.id}>{module.module_name}</option>)}
              </select>
            </Field>
            <Field label="Exam date">
              <Input type="date" value={form.exam_date} onChange={e => setForm({ ...form, exam_date: e.target.value })} />
            </Field>
            <Field label="Marks (out of 100)">
              <Input type="number" min={0} max={100} placeholder="0" value={form.marks_obtained} onChange={e => setForm({ ...form, marks_obtained: e.target.value })} />
            </Field>
          </FormGrid>
        </FormSection>

        {isRetake && (
          <div className="rounded-xl border border-warning/25 bg-warning-soft px-4 py-3 text-xs text-warning">
            <b>This will be recorded as a retake.</b> This student already has an exam mark of{' '}
            <b>{Number(priorAttempts[0].grade.marks_obtained)}%</b> on this module. The original exam stays on the transcript, and the module
            total becomes 50% coursework + 50% of this retake.
          </div>
        )}
      </FormDialog>
    </div>
  )
}
