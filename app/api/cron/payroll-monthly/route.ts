import { NextRequest, NextResponse } from 'next/server'
import { verifyLicSignature, adminClient, adminAvailable } from '@/lib/lic/peer'
import { createSalaryExpense, monthBounds } from '@/lib/payroll-server'

export const dynamic = 'force-dynamic'

/**
 * POST/GET /api/cron/payroll-monthly
 *
 * Start-of-month cron. For every active employee with a salary structure, it
 * creates the current month's salary expense in Approved status (full earnings
 * and deductions breakdown) and notifies the company's admins. Paying the
 * employee later settles that expense with a Paid debit-note voucher.
 *
 * Scheduled `0 0 1 * *` in vercel.json and also callable from the licence hub's
 * /api/v1/cron/run. Auth via CRON_SECRET or a hub-signed request.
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

  const { start: periodStart, end: periodEnd } = monthBounds(0)
  const db = adminClient()

  const { data: companies } = await db.from('companies').select('id, created_by, owner_user_id')
  const companiesList = companies ?? []

  let created = 0
  let skipped = 0
  const errors: string[] = []

  for (const company of companiesList) {
    const companyId = (company as any).id
    const userId = (company as any).owner_user_id || (company as any).created_by
    if (!userId) {
      errors.push(`${companyId}: no owner user to attribute the expense to`)
      continue
    }

    const { data: employees, error: empErr } = await db
      .from('company_employees')
      .select('id')
      .eq('company_id', companyId)
      .eq('status', 'active')
    if (empErr) {
      errors.push(`${companyId}: ${empErr.message}`)
      continue
    }

    for (const emp of employees || []) {
      try {
        const result = await createSalaryExpense({
          companyId,
          employeeId: (emp as any).id,
          periodStart,
          periodEnd,
          userId,
        })
        if (result.created) created += 1
        else skipped += 1
      } catch (err: any) {
        errors.push(`${companyId}/${(emp as any).id}: ${err?.message || err}`)
      }
    }
  }

  return NextResponse.json({ ok: true, period: { start: periodStart, end: periodEnd }, created, skipped, errors })
}

export async function POST(req: NextRequest) {
  return handle(req)
}

export async function GET(req: NextRequest) {
  return handle(req)
}
