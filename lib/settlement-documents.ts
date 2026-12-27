/**
 * Commission settlement → office documents.
 *
 * For every commission earned on the licence hub, create an invoice (the
 * commission billed to the merchant) and a credit note that pays that invoice
 * off, in the platform company, for accountability. The individual merchant
 * systems may also raise documents on the hub; this is the office's own record.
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

/** The platform company that earns the commission (Jackisa Technologies). */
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

/**
 * Create an invoice + paying credit note for each settlement commission, in the
 * given company. Returns how many were created vs. skipped.
 */
export async function recordCommissionDocuments(companyId: string, settlements: SettlementRow[], userId: string | null) {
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
    const customer = String(s.display_name || s.peer || 'Merchant')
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

/** Pull settlements from the hub and record their commission documents. */
export async function syncCommissionDocuments(): Promise<{ ok: boolean; companyId?: string; created?: number; skipped?: number; error?: string }> {
  const db = adminClient()
  const company = await resolvePlatformCompany(db)
  if (!company) return { ok: false, error: 'Platform company not found' }

  const res = await lic.adminSettlements('summary', {})
  if (res.api_status !== '200') {
    return { ok: false, error: res.errors?.error_text || 'Hub did not return settlements' }
  }
  const settlements: SettlementRow[] = (res.data as any)?.settlements || []
  const result = await recordCommissionDocuments(company.id, settlements, company.userId)
  return { ok: true, companyId: company.id, ...result }
}
