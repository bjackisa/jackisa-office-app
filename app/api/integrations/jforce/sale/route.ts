import { NextRequest, NextResponse } from 'next/server'
import { adminClient, adminAvailable, verifyLicSignature } from '@/lib/lic/peer'

export const dynamic = 'force-dynamic'

/**
 * /api/integrations/jforce/sale
 *
 * Receives a paid Jumia Force order from the licence hub (signed as the
 * `office` peer) and books it as a confirmed sale for the Jackisa Technologies
 * company. Idempotent: the Jackisa order number is the natural key, so a hub
 * retry never doubles a sale.
 *
 * The sale is inserted as a draft and then confirmed, because the
 * `trg_sale_confirmed` trigger only fires on UPDATE. Confirming it is what
 * writes the ecosystem event and allocates the profit to the investment fund.
 */
export async function POST(req: NextRequest) {
  if (!adminAvailable()) {
    return NextResponse.json({ ok: false, error: 'Not configured' }, { status: 500 })
  }

  const raw = await req.text()
  if (!verifyLicSignature(raw, req.headers.get('x-lic-signature'), 'office')) {
    return NextResponse.json({ ok: false, error: 'Invalid signature' }, { status: 401 })
  }

  let body: any
  try {
    body = JSON.parse(raw)
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON' }, { status: 400 })
  }

  const sale = body?.sale
  if (!sale || typeof sale !== 'object') {
    return NextResponse.json({ ok: false, error: 'sale is required' }, { status: 422 })
  }

  const orderNumber = String(sale.order_number || '').trim()
  if (!orderNumber) {
    return NextResponse.json({ ok: false, error: 'order_number is required' }, { status: 422 })
  }

  const db = adminClient()
  const companyName = String(process.env.JFORCE_COMPANY_NAME || sale.company_name || 'Jackisa Technologies').trim()

  // 1. Resolve the company. An explicit id wins; otherwise match the name.
  let company: { id: string; name: string; currency: string | null } | null = null
  const companyId = String(process.env.JFORCE_COMPANY_ID || '').trim()
  if (companyId) {
    const { data } = await db.from('companies').select('id, name, currency').eq('id', companyId).maybeSingle()
    company = data as any
  }
  if (!company) {
    const { data } = await db.from('companies').select('id, name, currency').ilike('name', companyName).limit(1).maybeSingle()
    company = data as any
  }
  if (!company) {
    const { data } = await db.from('companies').select('id, name, currency').ilike('name', '%jackisa%').limit(1).maybeSingle()
    company = data as any
  }
  if (!company) {
    return NextResponse.json(
      { ok: false, error: `No office company named ${companyName}. Set JFORCE_COMPANY_ID.` },
      { status: 422 },
    )
  }

  // 2. Idempotency: one sale per Jackisa order number per company.
  const { data: existing } = await db
    .from('sales_orders')
    .select('id, order_number, total_amount, status')
    .eq('company_id', company.id)
    .eq('order_number', orderNumber)
    .maybeSingle()
  if (existing) {
    return NextResponse.json({
      ok: true,
      data: { office_ref: existing.id, order_id: existing.id, company_id: company.id, duplicate: true },
    })
  }

  // 3. Attribute the sale to a real member of the company.
  const createdBy = await resolveCreatedBy(db, company.id)
  if (!createdBy) {
    return NextResponse.json(
      { ok: false, error: `Company ${company.name} has no member to attribute the sale to` },
      { status: 422 },
    )
  }

  const amount = round2(Number(sale.amount ?? sale.margin ?? 0))
  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ ok: false, error: 'amount must be greater than zero' }, { status: 422 })
  }

  const orderDate = normaliseDate(sale.order_date)
  const customerName = String(sale.customer_name || 'Jackisa customer').slice(0, 255)
  const items: any[] = Array.isArray(sale.items) ? sale.items : []

  const notes = [
    `Jumia Force order ${orderNumber}`,
    `Customer paid ${money(sale.sale_total)} ${sale.currency || 'UGX'}`,
    `Jumia cost ${money(sale.cost_total)}`,
    `Margin ${money(sale.margin)}`,
    `J-Force commission ${money(sale.commission_expected)} at ${bps(sale.commission_bps)}`,
    sale.jumia_order_ref ? `Jumia order ${sale.jumia_order_ref}` : 'Jumia order not yet placed',
    items.length
      ? 'Items: ' + items.map((it) => `${it.qty || 1} x ${it.title || it.sku || 'item'}`).join('; ')
      : '',
    'Booked automatically by the Jumia Force bridge. The amount is Jackisa earnings (margin plus J-Force commission).',
  ]
    .filter(Boolean)
    .join('\n')

  const { data: created, error } = await db
    .from('sales_orders')
    .insert({
      company_id: company.id,
      order_number: orderNumber,
      customer_name: customerName,
      customer_email: String(sale.customer_email || '') || null,
      customer_phone: String(sale.customer_phone || '') || null,
      order_date: orderDate,
      subtotal: amount,
      tax_amount: 0,
      total_amount: amount,
      status: 'draft',
      notes,
      created_by: createdBy,
    })
    .select('id')
    .single()

  if (error || !created?.id) {
    return NextResponse.json({ ok: false, error: error?.message || 'Could not create the sale' }, { status: 500 })
  }

  // Confirming fires trg_sale_confirmed, which writes the ecosystem event and
  // allocates the profit share to the investment fund.
  const { error: confirmError } = await db
    .from('sales_orders')
    .update({ status: 'confirmed', updated_at: new Date().toISOString() })
    .eq('id', created.id)
    .eq('company_id', company.id)

  if (confirmError) {
    return NextResponse.json({ ok: false, error: confirmError.message, data: { order_id: created.id } }, { status: 500 })
  }

  if (items.length) {
    const rows = items.slice(0, 50).map((it) => {
      const qty = Math.max(1, Number(it.qty || 1))
      const unit = round2(Number(it.unit_price || 0))
      return {
        sales_order_id: created.id,
        description: String(it.title || it.sku || 'Item').slice(0, 255),
        quantity: qty,
        unit_price: unit,
        amount: round2(unit * qty),
      }
    })
    try {
      await db.from('sales_order_items').insert(rows)
    } catch {
      // Item detail is informational; the sale itself is already booked.
    }
  }

  await ensureEcosystemEvent(db, company.id, created.id, orderNumber, amount)

  return NextResponse.json({
    ok: true,
    data: {
      office_ref: created.id,
      order_id: created.id,
      company_id: company.id,
      company: company.name,
      amount,
      duplicate: false,
    },
  })
}

export async function GET() {
  return NextResponse.json({ ok: false, error: 'POST only' }, { status: 405 })
}

async function resolveCreatedBy(db: any, companyId: string): Promise<string | null> {
  const { data: employee } = await db
    .from('company_employees')
    .select('user_id, status, created_at')
    .eq('company_id', companyId)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle()
  if (employee?.user_id) return String(employee.user_id)

  const { data: company } = await db.from('companies').select('email').eq('id', companyId).maybeSingle()
  if (company?.email) {
    const { data: user } = await db.from('users').select('id').eq('email', company.email).limit(1).maybeSingle()
    if (user?.id) return String(user.id)
  }
  return null
}

/**
 * The confirm trigger normally writes the event. If it is not installed on this
 * database, record the same event here so downstream reporting still sees it.
 */
async function ensureEcosystemEvent(db: any, companyId: string, saleId: string, orderNumber: string, amount: number) {
  try {
    const { data } = await db
      .from('ecosystem_events')
      .select('id')
      .eq('company_id', companyId)
      .eq('event_type', 'sale_confirmed')
      .eq('source_record_id', saleId)
      .limit(1)
      .maybeSingle()
    if (data?.id) return
    await db.from('ecosystem_events').insert({
      company_id: companyId,
      event_type: 'sale_confirmed',
      source_module: 'sales',
      source_table: 'sales_orders',
      source_record_id: saleId,
      target_module: 'investment',
      payload: { order: orderNumber, total: amount, source: 'jumia_force' },
      processed: true,
      processed_at: new Date().toISOString(),
    })
  } catch {
    // Never fail a booked sale because an audit row could not be written.
  }
}

function round2(value: number): number {
  return Math.round((Number.isFinite(value) ? value : 0) * 100) / 100
}

function money(value: unknown): string {
  return new Intl.NumberFormat('en-UG', { maximumFractionDigits: 0 }).format(Number(value || 0))
}

function bps(value: unknown): string {
  const n = Number(value || 0) / 100
  return `${n.toFixed(2)}%`
}

function normaliseDate(value: unknown): string {
  const text = String(value || '')
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text
  const parsed = new Date(text)
  if (!Number.isNaN(parsed.getTime())) return parsed.toISOString().slice(0, 10)
  return new Date().toISOString().slice(0, 10)
}
