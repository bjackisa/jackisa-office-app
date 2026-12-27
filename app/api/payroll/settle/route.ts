import { NextRequest, NextResponse } from 'next/server'
import { requireMember } from '@/lib/lic/serverAuth'
import { adminAvailable } from '@/lib/lic/peer'
import { settlePayrollPayment } from '@/lib/payroll-server'

export const dynamic = 'force-dynamic'

/**
 * POST /api/payroll/settle
 *
 * Called by the payroll page once a salary disbursement succeeds. Books the
 * Paid debit-note voucher against the employee's current-period salary expense
 * (part or full), marks the payslip settled, and notifies the employee with the
 * debit voucher PDF. Idempotent per payment id.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const companyId = String(body?.companyId || '')
    const employeeId = String(body?.employeeId || '')
    if (!companyId || !employeeId) {
      return NextResponse.json({ ok: false, error: 'companyId and employeeId are required' }, { status: 400 })
    }
    if (!adminAvailable()) {
      return NextResponse.json({ ok: false, error: 'Not configured' }, { status: 500 })
    }
    const guard = await requireMember(req, companyId)
    if ('error' in guard) {
      return NextResponse.json({ ok: false, error: guard.error }, { status: guard.status })
    }

    const result = await settlePayrollPayment({
      companyId,
      employeeId,
      paymentId: body?.paymentId ? String(body.paymentId) : null,
      amountPaid: Number(body?.amountPaid || 0),
      userId: guard.caller.id,
    })
    return NextResponse.json(result, { status: result.ok ? 200 : 400 })
  } catch (err: any) {
    console.error('[payroll/settle] error', err)
    return NextResponse.json({ ok: false, error: err?.message || 'Settlement failed' }, { status: 500 })
  }
}
