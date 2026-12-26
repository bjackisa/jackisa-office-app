import { NextRequest, NextResponse } from 'next/server'
import { verifyLicSignature } from '@/lib/lic/peer'
import { adminClient, adminAvailable } from '@/lib/lic/peer'
import { createSalaryExpense } from '@/lib/payroll'

export const dynamic = 'force-dynamic'

/**
 * POST /api/cron/payroll-monthly
 *
 * Start-of-month cron: turns every paid/partial payslip from the previous
 * month into a salary expense (with full earnings/deductions breakdown) so it
 * can later be settled by a debit-note voucher when the salary is paid.
 *
 * Called by Vercel Cron (or the licence hub's /api/v1/cron/run). Auth via
 * CRON_SECRET or a hub-signed request.
 */
async function handle(req: NextRequest) {
  const raw = await req.text().catch(() => '')
  const secret = process.env.CRON_SECRET
  const auth = req.headers.get('authorization') || ''
  const hubSigned = verifyLicSignature(raw, req.headers.get('x-lic-signature'), 'office')

  if (secret && auth !== `Bearer ${secret}` && !hubSigned) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 })
  }

  if (!adminAvailable()) {
    return NextResponse.json({ ok: false, error: 'Not configured' }, { status: 500 })
  }

  // Determine the previous calendar month.
  const now = new Date()
  const prevMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const prevMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0)
  const periodStart = prevMonthStart.toISOString().slice(0, 10)
  const periodEnd = prevMonthEnd.toISOString().slice(0, 10)

  const db = adminClient()

  const { data: companiesList = [] } = await db.from('companies').select('id')

  let created = 0
  let skipped = 0
  const errors: string[] = []

  // Process companies sequentially to avoid overwhelming the hub with
  // notifications.
  for (const company of companiesList) {
    const companyId = (company as any).id

    const { data: records, error: recErr } = await db
      .from('payroll_records')
      .select('id, employee_id, company_id, gross_salary, nssf_contribution, taxable_amount, paye_tax, net_salary, status')
      .eq('company_id', companyId)
      .eq('payroll_period_start', periodStart)
      .eq('payroll_period_end', periodEnd)
      .in('status', ['paid', 'partial'])

    if (recErr) {
      errors.push(`${companyId}: ${recErr.message}`)
      continue
    }

    for (const rec of records || []) {
      try {
        const result = await createSalaryExpense({
          companyId,
          employeeId: (rec as any).employee_id,
          periodStart,
          periodEnd,
          userId: (company as any).created_by || '',
        })
        if (result.created) created += 1
        else skipped += 1
      } catch (err: any) {
        errors.push(`${companyId}/${(rec as any).employee_id}: ${err?.message || err}`)
      }
    }
  }

  return NextResponse.json({
    ok: true,
    period: { start: periodStart, end: periodEnd },
    created,
    skipped,
    errors,
  })
}

export async function POST(req: NextRequest) {
  return handle(req)
}

export async function GET(req: NextRequest) {
  return handle(req)
}
