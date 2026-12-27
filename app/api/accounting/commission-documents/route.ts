import { NextRequest, NextResponse } from 'next/server'
import { requireSuperAdmin } from '@/lib/lic/serverAuth'
import { syncCommissionDocuments } from '@/lib/settlement-documents'

export const dynamic = 'force-dynamic'

/**
 * POST /api/accounting/commission-documents
 *
 * Records every commission earned on the hub as an invoice plus a paying credit
 * note in the platform company (idempotent per settlement).
 */
export async function POST(req: NextRequest) {
  const gate = await requireSuperAdmin(req)
  if ('error' in gate) return NextResponse.json({ ok: false, error: gate.error }, { status: gate.status })
  const result = await syncCommissionDocuments()
  return NextResponse.json(result, { status: result.ok ? 200 : 500 })
}
