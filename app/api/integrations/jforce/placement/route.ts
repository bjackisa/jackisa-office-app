import crypto from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { getCaller } from '@/lib/lic/serverAuth'

export const dynamic = 'force-dynamic'

/**
 * /api/integrations/jforce/placement
 *
 * The Jumia Force placement queue lives on jackisa.com (the store owns the
 * orders). This route is the office-side door to it, signed with the same
 * HMAC the licence hub uses, so the office can list what still has to be
 * bought on Jumia and report the Jumia order number back.
 *
 * GET  -> the queue
 * POST -> { action: 'placed' | 'delivered', order_id, ref? }
 */

const BRIDGE_URL = process.env.JACKISA_BRIDGE_URL || 'https://jackisa.com/office_bridge.php'
const BRIDGE_SECRET = process.env.JACKISA_BRIDGE_SECRET || ''

type BridgeResult = { status: number; body: any }

async function callBridge(payload: Record<string, unknown>): Promise<BridgeResult> {
  const raw = JSON.stringify(payload)
  const signature = 'sha256=' + crypto.createHmac('sha256', BRIDGE_SECRET).update(raw).digest('hex')
  const res = await fetch(BRIDGE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Lic-Signature': signature },
    body: raw,
    cache: 'no-store',
  })
  const text = await res.text()
  try {
    return { status: res.status, body: JSON.parse(text) }
  } catch {
    return { status: res.status, body: { ok: false, error: text.slice(0, 200) || 'Bridge returned no JSON' } }
  }
}

function guard() {
  if (!BRIDGE_SECRET) {
    return NextResponse.json({ ok: false, error: 'JACKISA_BRIDGE_SECRET is not configured' }, { status: 500 })
  }
  return null
}

export async function GET(req: NextRequest) {
  const missing = guard()
  if (missing) return missing

  const caller = await getCaller(req)
  if (!caller) return NextResponse.json({ ok: false, error: 'Not signed in' }, { status: 401 })

  const { status, body } = await callBridge({ action: 'jforce_queue', limit: 25 })
  return NextResponse.json(body, { status: status === 200 ? 200 : status })
}

export async function POST(req: NextRequest) {
  const missing = guard()
  if (missing) return missing

  const caller = await getCaller(req)
  if (!caller) return NextResponse.json({ ok: false, error: 'Not signed in' }, { status: 401 })

  const body = await req.json().catch(() => ({}))
  const orderId = Number(body?.order_id || 0)
  if (!Number.isInteger(orderId) || orderId <= 0) {
    return NextResponse.json({ ok: false, error: 'order_id is required' }, { status: 422 })
  }

  const action = body?.action === 'delivered' ? 'jforce_delivered' : 'jforce_placed'
  const payload: Record<string, unknown> = { action, order_id: orderId }
  if (action === 'jforce_placed') {
    const ref = String(body?.ref || '').trim()
    if (!ref) return NextResponse.json({ ok: false, error: 'Enter the Jumia order number' }, { status: 422 })
    payload.ref = ref.slice(0, 80)
  }

  const { status, body: result } = await callBridge(payload)
  return NextResponse.json(result, { status: status === 200 ? 200 : status })
}
