import { NextRequest, NextResponse } from 'next/server'
import { lic } from '@/lib/lic/client'
import { requireSuperAdmin } from '@/lib/lic/serverAuth'

export const dynamic = 'force-dynamic'

/**
 * POST /api/admin/settlements
 * Body: { action: 'summary' | 'sync', merchant_id?, from?, to?, payment_id? }
 *
 * The hub owns the commission ledger and the JPesa payouts. This route only
 * forwards a super-admin query; the office never stores or edits money.
 */
export async function POST(req: NextRequest) {
  const gate = await requireSuperAdmin(req)
  if ('error' in gate) return NextResponse.json({ ok: false, error: gate.error }, { status: gate.status })

  const body = await req.json().catch(() => ({}))
  const action = String(body?.action || 'summary')
  if (action !== 'summary' && action !== 'sync' && action !== 'release') {
    return NextResponse.json({ ok: false, error: 'Unknown action' }, { status: 400 })
  }

  const res = await lic.adminSettlements(action, {
    merchant_id: body?.merchant_id || undefined,
    from: body?.from || undefined,
    to: body?.to || undefined,
    payment_id: body?.payment_id || undefined,
    settlement_id: body?.settlement_id || undefined,
  })
  if (res.api_status !== '200') {
    return NextResponse.json(
      { ok: false, error: res.errors?.error_text || 'The licence hub did not return settlements' },
      { status: Number(res.api_status) >= 400 ? Number(res.api_status) : 502 }
    )
  }
  return NextResponse.json({ ok: true, ...(res.data || {}) })
}
