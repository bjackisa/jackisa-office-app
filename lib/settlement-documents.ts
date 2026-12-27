/**
 * Commission settlement → office documents.
 *
 * For every commission earned on the licence hub, create in the platform
 * company (Jackisa Technologies, the merchants' service provider):
 *   * a client record for the merchant/owner (if missing),
 *   * an invoice billed to that client for the commission (net + VAT),
 *   * a credit note that pays the invoice off.
 *
 * Idempotent per settlement: an invoice whose note carries the settlement
 * reference is never created twice.
 */

import { adminClient } from '@/lib/lic/peer'
import { lic } from '@/lib/lic/client'

function ymd(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

async function nextNumber(db: any, companyId: string, table: string, column: string): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const candidate = String(100000000 + Math.floor(Math.random() * 900000000))
    const { count } = await db.from(table).select('id', { count: 'exact', head: true }).eq('company_id', companyId).eq(column, candidate)
    if (!count) return candidate
  }
  throw new Error('Could not allocate a document number')
}

async function resolvePlatformCompany(db: any): Promise<{ id: string; userId: string | null } | null> {
  const { data } = await db
    .from('companies')
    .select('id, created_by, owner_user_id')
    .ilike('name', '%jackisa technologies%')
    .limit(1)
    .maybeSingle()
  if (!data) return null
  return { id: (data as any).id, userId: (data as any).owner_user_id || (data as any).created_by || null }
}

/** Ensure the merchant/owner exists as a client of the platform company. */
async function upsertClient(db: any, companyId: string, merchant: any, userId: string | null): Promise<{ id: string; name: string } | null> {
  if (!merchant) return null
  const peer = String(merchant.peer || '')
  const name = String(merchant.payout_name || merchant.display_name || peer || 'Client')
  const companyName = String(merchant.display_name || name)

  if (peer) {
    const { data: existing } = await db.from('customers').select('id, name').eq('company_id', companyId).contains('metadata', { peer }).limit(1)
    if (existing && existing.length) return { id: existing[0].id, name: existing[0].name || name }
  }
  // Reuse an existing client with the same name (the owner may already be a
  // client under a slightly different company name).
  const { data: byName } = await db.from('customers').select('id, name').eq('company_id', companyId).ilike('name', name).limit(1)
  if (byName && byName.length) return { id: byName[0].id, name: byName[0].name || name }

  const { data: created, error } = await db
    .from('customers')
    .insert({
      company_id: companyId,
      name,
      role: 'customer',
      is_company: true,
      company_name: companyName,
      email: merchant.payout_wallet_email || null,
      phone: merchant.payout_msisdn || null,
      created_by: userId,
      metadata: { peer, merchant_id: merchant.id || null, source: 'commission_settlement' },
    })
    .select('id, name')
    .single()
  if (error || !created) {
    console.error('[settlement-docs] client insert failed', error?.message)
    return null
  }
  return { id: created.id, name: created.name || name }
}

export interface SettlementRow {
  id?: string
  settlement_ref?: string
  peer?: string
  display_name?: string
  commission_amount?: number
  commission_net?: number
  commission_vat?: number
  status?: string
}

export async function recordCommissionDocuments(
  companyId: string,
  settlements: SettlementRow[],
  userId: string | null,
  merchantByPeer: Record<string, any> = {}
) {
  const db = adminClient()
  let created = 0
  let skipped = 0
  const today = ymd(new Date())

  for (const s of settlements || []) {
    const gross = Number(s.commission_amount || 0)
    if (!(gross > 0)) continue
    const vat = Math.max(0, Number(s.commission_vat || 0))
    const net = Math.max(0, Number(s.commission_net ?? (gross - vat)))
    const amount = gross
    const ref = String(s.settlement_ref || s.id || '')
    if (!ref) continue
    const peer = String(s.peer || 'merchant')
    const merchant = merchantByPeer[peer] || null
    const client = await upsertClient(db, companyId, merchant, userId)
    const customer = String(client?.name || merchant?.display_name || s.display_name || s.peer || 'Merchant')
    const note = `Commission — ${peer} — ${ref}`

    const { data: existing } = await db
      .from('invoices')
      .select('id')
      .eq('company_id', companyId)
      .eq('notes', note)
      .limit(1)
    if (existing && existing.length) {
      skipped += 1
      continue
    }

    const invoiceNumber = await nextNumber(db, companyId, 'invoices', 'invoice_number')
    const { data: invoice, error: invErr } = await db
      .from('invoices')
      .insert({
        company_id: companyId,
        invoice_number: invoiceNumber,
        invoice_date: today,
        due_date: today,
        customer_id: client?.id || null,
        customer_name: customer,
        subtotal: net || amount,
        tax_amount: vat,
        total_amount: amount,
        paid_amount: 0,
        outstanding_amount: amount,
        status: 'approved',
        notes: note,
        created_by: userId,
        tax_mode: 'exclusive',
        tax_rate: 0,
        others: [],
        others_total: 0,
        discount_type: 'none',
        discount_value: 0,
        discount_amount: 0,
        discount_code: null,
        currency: 'UGX',
        approved_at: new Date().toISOString(),
        approved_by: userId,
      })
      .select('id')
      .single()

    if (invErr || !invoice) {
      console.error('[settlement-docs] invoice insert failed', invErr?.message)
      continue
    }

    await db.from('invoice_items').insert({
      invoice_id: invoice.id,
      description: note,
      quantity: 1,
      unit_price: net || amount,
      amount: net || amount,
      name: 'Commission',
      position: 0,
    })

    const cnNumber = await nextNumber(db, companyId, 'credit_notes', 'credit_note_number')
    const { error: cnErr } = await db.from('credit_notes').insert({
      company_id: companyId,
      credit_note_number: cnNumber,
      receipt_number: cnNumber,
      credit_date: today,
      invoice_id: invoice.id,
      amount,
      reason: `Commission received — ${peer}`,
      created_by: userId,
      status: 'approved',
      currency: 'UGX',
      payment_method: 'internal_transfer',
      balance_after: 0,
      customer_id: client?.id || null,
      customer_name: customer,
      invoice_number: invoiceNumber,
      metadata: { source: 'commission_settlement', settlement_ref: ref, peer, net: s.commission_net ?? null, vat: s.commission_vat ?? null },
    })
    if (cnErr) {
      console.error('[settlement-docs] credit note insert failed', cnErr.message)
      continue
    }
    created += 1
  }

  return { created, skipped }
}

/** Pull settlements + merchants from the hub and record their commission documents. */
export async function syncCommissionDocuments(): Promise<{ ok: boolean; companyId?: string; created?: number; skipped?: number; error?: string }> {
  const db = adminClient()
  const company = await resolvePlatformCompany(db)
  if (!company) return { ok: false, error: 'Platform company not found' }

  const res = await lic.adminSettlements('summary', {})
  if (res.api_status !== '200') {
    return { ok: false, error: res.errors?.error_text || 'Hub did not return settlements' }
  }
  const settlements: SettlementRow[] = (res.data as any)?.settlements || []

  const merchantByPeer: Record<string, any> = {}
  try {
    const mres = await lic.adminCall('/api/v1/admin/merchants', { action: 'list' })
    for (const m of ((mres.data as any)?.merchants || [])) {
      if (m?.peer) merchantByPeer[String(m.peer)] = m
    }
  } catch (e) {
    console.error('[settlement-docs] merchant list failed', e)
  }

  const result = await recordCommissionDocuments(company.id, settlements, company.userId, merchantByPeer)
  return { ok: true, companyId: company.id, ...result }
}
