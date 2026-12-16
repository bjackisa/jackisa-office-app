'use client'

import { useEffect, useMemo, useState } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { getSessionContext } from '@/lib/company-context'
import { supabase } from '@/lib/supabase'
import { notifyStudent } from '@/lib/education/notify-client'
import { examAndRetake, examAttempts, gradeFor, totalFor } from '@/lib/education/standings'

const STATUS_OPTIONS = ['Pending', 'Active', 'Failed', 'Suspended', 'Deceased', 'Graduated']

export default function GradesPage() {
  const [rows, setRows] = useState<any[]>([])
  const [companyId, setCompanyId] = useState<string | null>(null)
  const [sending, setSending] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const load = async () => {
    const ctx = await getSessionContext()
    if (!ctx?.companyId) return
    setCompanyId(ctx.companyId)

    const [studentsRes, modulesRes] = await Promise.all([
      supabase.from('students').select('id, student_id, full_name').eq('company_id', ctx.companyId),
      supabase.from('education_modules').select('id, module_code, module_name').eq('company_id', ctx.companyId).order('module_code'),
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
  }, [])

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

  return (
    <div className="p-6 lg:p-8 max-w-[1400px] mx-auto animate-fade-in space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground tracking-tight">Grades</h1>
        <p className="text-sm text-muted-foreground mt-0.5">50% coursework + 50% exam, when a student retakes, the retake replaces the exam</p>
      </div>

      {message && <div className="rounded-xl p-4 text-sm bg-primary/[0.06] border border-primary/15 text-foreground">{message}</div>}

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
        <table className="premium-table">
          <thead>
            <tr>
              <th>Module</th>
              <th>Student</th>
              <th>Student Number</th>
              <th className="text-center">Coursework Raw</th>
              <th className="text-center">Coursework (50%)</th>
              <th className="text-center">Exam (50%)</th>
              <th className="text-center">Retake (50%)</th>
              <th className="text-center">Overall Grade</th>
              <th className="text-center">Grade</th>
              <th>Status</th>
              <th className="text-right">Report Card</th>
            </tr>
          </thead>
          <tbody>
            {sortedRows.map((row) => (
              <tr key={`${row.studentPk}-${row.moduleId}`} >
                <td>
                  <div className="font-medium">{row.moduleCode}</div>
                  <div className="text-xs text-muted-foreground">{row.moduleTitle}</div>
                </td>
                <td>{row.studentName}</td>
                <td className="font-mono text-xs text-muted-foreground">{row.studentID}</td>
                <td className="text-center tabular-nums">{row.courseworkMax > 0 ? `${row.courseworkTotalRaw} / ${row.courseworkMax}` : '-'}</td>
                <td className="text-center tabular-nums">{row.coursework50 === null ? '-' : row.coursework50.toFixed(1)}</td>
                <td className={`text-center tabular-nums ${row.retake50 !== null ? 'text-muted-foreground line-through decoration-muted-foreground/50' : ''}`} title={row.retake50 !== null ? 'Superseded by the retake' : undefined}>{row.exam50 === null ? '-' : row.exam50.toFixed(1)}</td>
                <td className="text-center tabular-nums">
                  {row.retake50 === null ? '-' : (
                    <span className="inline-flex items-center gap-1.5">
                      {row.retake50.toFixed(1)}
                      <span className="rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-400 px-1.5 py-0.5 text-[10px] font-semibold">{row.retakes > 1 ? `R${row.retakes}` : 'R'}</span>
                    </span>
                  )}
                </td>
                <td className="text-center font-bold tabular-nums">{row.total === null ? '- / 100' : `${row.total.toFixed(1)} / 100`}</td>
                <td className="text-center font-semibold">{row.grade}</td>
                <td>
                  <select className="form-select !py-1 !px-2 !text-xs" value={row.status} onChange={(e) => updateStatus(row.studentPk, e.target.value)}>
                    {STATUS_OPTIONS.map((status) => <option key={status} value={status}>{status}</option>)}
                  </select>
                </td>
                <td className="text-right">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={sending === row.studentPk}
                    onClick={() => releaseReportCard(row.studentPk, row.studentName)}
                  >
                    {sending === row.studentPk ? 'Sending…' : 'Send'}
                  </Button>
                </td>
              </tr>
            ))}
            {sortedRows.length === 0 && <tr><td className="!py-12 text-center text-muted-foreground/60" colSpan={11}>No enrolled students found.</td></tr>}
          </tbody>
        </table>
        </div>
      </Card>
    </div>
  )
}
