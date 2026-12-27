'use client'

import { useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { useCompanyScope } from '@/components/company-scope'
import { supabase } from '@/lib/supabase'
import { notifyStudent } from '@/lib/education/notify-client'
import { examAndRetake, examAttempts, gradeFor, totalFor } from '@/lib/education/standings'
import { PageHeader } from '@/components/product/page-header'
import { DataTable, type DataTableColumn } from '@/components/product/data-table'
import { GraduationCap } from 'lucide-react'

const STATUS_OPTIONS = ['Pending', 'Active', 'Failed', 'Suspended', 'Deceased', 'Graduated']

export default function GradesPage() {
  const [rows, setRows] = useState<any[]>([])
  const { companyId } = useCompanyScope()
  const [sending, setSending] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const load = async () => {
    if (!companyId) return

    const [studentsRes, modulesRes] = await Promise.all([
      supabase.from('students').select('id, student_id, full_name').eq('company_id', companyId),
      supabase.from('education_modules').select('id, module_code, module_name').eq('company_id', companyId).order('module_code'),
    ])

    const students = studentsRes.data || []
    const modules = modulesRes.data || []
    const studentIds = students.map((student) => student.id)
    const moduleIds = modules.map((module) => module.id)

    const [daysRes, cwGradesRes, examsRes, examGradesRes, enrollmentsRes] = await Promise.all([
      moduleIds.length
        ? supabase.from('coursework_days').select('id, module_id, max_marks').in('module_id', moduleIds)
        : Promise.resolve({ data: [] as any[] }),
      studentIds.length
        ? supabase.from('student_grades_coursework').select('student_id, coursework_day_id, marks_obtained').in('student_id', studentIds)
        : Promise.resolve({ data: [] as any[] }),
      moduleIds.length
        ? supabase.from('final_exams').select('id, module_id, exam_date, max_marks').in('module_id', moduleIds).order('exam_date', { ascending: false })
        : Promise.resolve({ data: [] as any[] }),
      studentIds.length
        ? supabase.from('student_grades_final_exam').select('student_id, final_exam_id, marks_obtained, created_at').in('student_id', studentIds)
        : Promise.resolve({ data: [] as any[] }),
      studentIds.length
        ? supabase.from('student_enrollments').select('student_id, module_id').in('student_id', studentIds)
        : Promise.resolve({ data: [] as any[] }),
    ])

    const days = daysRes.data || []
    const cwGrades = cwGradesRes.data || []
    const exams = examsRes.data || []
    const examGrades = examGradesRes.data || []
    const enrollments = (enrollmentsRes.data || []).filter((enrollment: any) => moduleIds.includes(enrollment.module_id))

    const report: any[] = []

    enrollments.forEach((enrollment) => {
      const student = students.find((item) => item.id === enrollment.student_id)
      const module = modules.find((item) => item.id === enrollment.module_id)
      if (!student || !module) return

      const moduleDays = days.filter((day) => day.module_id === module.id)
      const moduleDaysById = new Map(moduleDays.map((day) => [day.id, day]))
      const courseworkRows = cwGrades.filter(
        (grade) => grade.student_id === student.id && moduleDaysById.has(grade.coursework_day_id),
      )
      const courseworkTotalRaw = courseworkRows.reduce((sum, row) => sum + Number(row.marks_obtained || 0), 0)
      const courseworkMax = courseworkRows.reduce((sum, row) => {
        const day = moduleDaysById.get(row.coursework_day_id)
        return sum + Number(day?.max_marks || 20)
      }, 0)

      const coursework50 = courseworkMax > 0 ? Math.round(Math.min((courseworkTotalRaw / courseworkMax) * 50, 50) * 10) / 10 : null

      // First sitting = Exam, any later entry = Retake; a retake replaces the exam in the total.
      const attempts = examAttempts(exams, examGrades, student.id, module.id)
      const { exam: exam50, retake: retake50, retakes } = examAndRetake(attempts)
      const examMarks = attempts.length ? Number(attempts[0].grade.marks_obtained) : null
      const total = totalFor(coursework50, retake50 ?? exam50)

      report.push({
        studentPk: student.id,
        studentName: student.full_name,
        studentID: student.student_id,
        moduleId: module.id,
        moduleCode: module.module_code,
        moduleTitle: module.module_name,
        courseworkTotalRaw,
        courseworkMax,
        coursework50,
        examMarks,
        exam50,
        retake50,
        retakes,
        total,
        grade: gradeFor(total),
        status: 'Active',
      })
    })

    setRows(report)
  }

  useEffect(() => {
    load()
  }, [companyId])

  const updateStatus = async (studentId: string, status: string) => {
    await supabase.from('students').update({ status }).eq('id', studentId).eq('company_id', companyId)
    setRows((prev) => prev.map((row) => row.studentPk === studentId ? { ...row, status } : row))
  }

  const releaseReportCard = async (studentId: string, studentName: string) => {
    if (!companyId) return
    setSending(studentId)
    setMessage(null)
    try {
      const res = await notifyStudent({ companyId, studentId, kind: 'transcript' })
      setMessage(
        res.ok
          ? `Report card sent to ${studentName}'s guardians.${res.documentUrl ? ' Document stored.' : ''}${res.note ? ' ' + res.note + '.' : ''}`
          : res.error || 'Could not send the report card.'
      )
    } finally {
      setSending(null)
    }
  }

  const sortedRows = useMemo(() => {
    return [...rows].sort((a, b) => {
      if (a.moduleCode === b.moduleCode) {
        return a.studentName.localeCompare(b.studentName)
      }

      return a.moduleCode.localeCompare(b.moduleCode)
    })
  }, [rows])

  const columns: DataTableColumn<any>[] = [
    {
      key: 'module',
      header: 'Module',
      cell: (row) => (
        <div>
          <p className="font-medium text-foreground">{row.moduleCode}</p>
          <p className="text-[11px] text-muted-foreground">{row.moduleTitle}</p>
        </div>
      ),
    },
    { key: 'student', header: 'Student', cell: (row) => <span className="text-[12px] text-foreground">{row.studentName}</span> },
    { key: 'studentId', header: 'Student number', cell: (row) => <span className="font-mono text-[11px] text-muted-foreground">{row.studentID}</span> },
    { key: 'cwRaw', header: 'Coursework raw', align: 'center', cell: (row) => <span className="tabular-nums">{row.courseworkMax > 0 ? `${row.courseworkTotalRaw} / ${row.courseworkMax}` : '-'}</span> },
    { key: 'cw50', header: 'Coursework (50%)', align: 'center', cell: (row) => <span className="tabular-nums">{row.coursework50 === null ? '-' : row.coursework50.toFixed(1)}</span> },
    {
      key: 'exam50',
      header: 'Exam (50%)',
      align: 'center',
      cell: (row) => (
        <span className={`tabular-nums ${row.retake50 !== null ? 'text-muted-foreground line-through decoration-muted-foreground/50' : ''}`} title={row.retake50 !== null ? 'Superseded by the retake' : undefined}>
          {row.exam50 === null ? '-' : row.exam50.toFixed(1)}
        </span>
      ),
    },
    {
      key: 'retake50',
      header: 'Retake (50%)',
      align: 'center',
      cell: (row) => row.retake50 === null ? <span className="tabular-nums">-</span> : (
        <span className="inline-flex items-center gap-1.5 tabular-nums">
          {row.retake50.toFixed(1)}
          <span className="rounded-full bg-warning-soft px-1.5 py-0.5 text-[10px] font-semibold text-warning">{row.retakes > 1 ? `R${row.retakes}` : 'R'}</span>
        </span>
      ),
    },
    { key: 'total', header: 'Overall grade', align: 'center', cell: (row) => <span className="font-semibold tabular-nums">{row.total === null ? '- / 100' : `${row.total.toFixed(1)} / 100`}</span> },
    { key: 'grade', header: 'Grade', align: 'center', cell: (row) => <span className="font-semibold">{row.grade}</span> },
    {
      key: 'status',
      header: 'Status',
      cell: (row) => (
        <select className="form-select !px-2 !py-1 !text-xs" value={row.status} onChange={(e) => updateStatus(row.studentPk, e.target.value)} aria-label="Student status">
          {STATUS_OPTIONS.map((status) => <option key={status} value={status}>{status}</option>)}
        </select>
      ),
    },
    {
      key: 'report',
      header: '',
      align: 'right',
      width: '90px',
      cell: (row) => (
        <Button
          size="sm"
          variant="outline"
          disabled={sending === row.studentPk}
          onClick={() => releaseReportCard(row.studentPk, row.studentName)}
        >
          {sending === row.studentPk ? 'Sending…' : 'Send'}
        </Button>
      ),
    },
  ]

  return (
    <div className="mx-auto max-w-[1400px] p-5 sm:p-6 lg:p-8">
      <PageHeader
        eyebrow="Education"
        title="Grades"
        meta={<><span>{sortedRows.length} records</span></>}
      />

      {message && <div className="mb-4 rounded-xl border border-primary/15 bg-primary/[0.06] p-4 text-sm text-foreground">{message}</div>}

      <DataTable
        data={sortedRows}
        columns={columns}
        getRowId={(row: any) => `${row.studentPk}-${row.moduleId}`}
        density="compact"
        empty={{ title: 'No enrolled students', description: 'Enroll students in modules to see grades.', icon: <GraduationCap className="h-5 w-5 text-muted-foreground" /> }}
        mobileCard={(row: any) => (
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-medium text-foreground">{row.moduleCode}</p>
              <p className="text-[11px] text-muted-foreground">{row.studentName}</p>
            </div>
            <span className="font-semibold tabular-nums">{row.total === null ? '- / 100' : `${row.total.toFixed(1)} / 100`}</span>
          </div>
        )}
      />
    </div>
  )
}
