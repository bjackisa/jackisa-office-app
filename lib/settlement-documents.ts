/**
 * Commission settlement → office documents (with hub PDFs).
 *
 * For every commission earned on the licence hub, create in the platform
 * company (Jackisa Technologies, the merchants' service provider):
 *   * a client record for the merchant/owner (if missing),
 *   * an invoice billed to that client for the commission (net + VAT),
 *   * a credit note that pays the invoice off,
 *   * a rendered PDF for each on the licence hub, stored in document_url.
 *
 * Idempotent per settlement: an invoice whose note carries the settlement
 * reference is never created twice.
 */

import { adminClient } from '@/lib/lic/peer'
import { lic } from '@/lib/lic/client'
import { buildFinanceDocument, type FinanceDocInput } from '@/lib/finance/documents'
import { emailShell } from '@/lib/lic/messages'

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

interface PlatformCompany {
  id: string
  userId: string | null
  name: string
  address: string | null
  city: string | null
  phone: string | null
  email: string | null
  tin: string | null
  tenantId: string
}

async function resolvePlatformCompany(db: any): Promise<PlatformCompany | null> {
  const { data } = await db
    .from('companies')
    .select('id, name, address, city, phone, email, tin, lic_tenant_id, created_by, owner_user_id')
    .ilike('name', '%jackisa technologies%')
    .limit(1)
    .maybeSingle()
  if (!data) return null
  const c = data as any
  return {
    id: c.id,
    userId: c.owner_user_id || c.created_by || null,
    name: c.name || 'Jackisa Technologies',
    address: c.address || null,
    city: c.city || null,
    phone: c.phone || null,
    email: c.email || null,
    tin: c.tin || null,
    tenantId: c.lic_tenant_id || c.id,
  }
}

/** Render a document spec on the hub (no delivery) and return its stored URL. */
async function renderPdf(company: PlatformCompany, input: FinanceDocInput, event: string, subject: string, subjectType: string, subjectId: string): Promise<string | null> {
  try {
    const document = buildFinanceDocument(input)
    const res = await lic.notify({
      tenant_id: company.tenantId,
      company_name: company.name,
      event,
      dedupe_key: `${event}:${input.number}`,
      subject,
      html: emailShell(subject, `<p>${subject}</p>`),
      text: subject,
      emails: [],
      whatsapp: [],
      subject_type: subjectType,
      subject_id: subjectId,
      document,
    })
    if (res.api_status !== '200') return null
    return (res.data as any)?.document?.url || null
  } catch (e) {
    console.error('[settlement-docs] pdf render failed', e)
    return null
  }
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
  company: PlatformCompany,
  settlements: SettlementRow[],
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
    const ref = String(s.settlement_ref || s.id || '')
    if (!ref) continue
    const peer = String(s.peer || 'merchant')
    const merchant = merchantByPeer[peer] || null
    const client = await upsertClient(db, company.id, merchant, company.userId)
    const customer = String(client?.name || merchant?.display_name || s.display_name || s.peer || 'Merchant')
    const note = `Commission — ${peer} — ${ref}`

    const { data: existing } = await db.from('invoices').select('id').eq('company_id', company.id).eq('notes', note).limit(1)
    if (existing && existing.length) {
      skipped += 1
      continue
    }

    const party = {
      name: customer,
      company: merchant?.display_name || customer,
      email: merchant?.payout_wallet_email || null,
      phone: merchant?.payout_msisdn || null,
    }
    const docCompany = { name: company.name, address: company.address, city: company.city, phone: company.phone, email: company.email, tin: company.tin }
    const lines = [{ name: 'Commission', description: note, quantity: 1, unit_price: net || gross, amount: net || gross }]

    const invoiceNumber = await nextNumber(db, company.id, 'invoices', 'invoice_number')
    const { data: invoice, error: invErr } = await db
      .from('invoices')
      .insert({
        company_id: company.id,
        invoice_number: invoiceNumber,
        invoice_date: today,
        due_date: today,
        customer_id: client?.id || null,
        customer_name: customer,
        subtotal: net || gross,
        tax_amount: vat,
        total_amount: gross,
        paid_amount: 0,
        outstanding_amount: gross,
        status: 'approved',
        notes: note,
        created_by: company.userId,
        tax_mode: 'exclusive',
        tax_rate: 18,
        others: [],
        others_total: 0,
        discount_type: 'none',
        discount_value: 0,
        discount_amount: 0,
        discount_code: null,
        currency: 'UGX',
        approved_at: new Date().toISOString(),
        approved_by: company.userId,
      })
      .select('id')
      .single()
    if (invErr || !invoice) {
      console.error('[settlement-docs] invoice insert failed', invErr?.message)
      continue
    }

    await db.from('invoice_items').insert({ invoice_id: invoice.id, description: note, quantity: 1, unit_price: net || gross, amount: net || gross, name: 'Commission', position: 0 })

    const invoiceUrl = await renderPdf(company, {
      kind: 'invoice', action: 'issue', company: docCompany, party, number: invoiceNumber, date: today, currency: 'UGX',
      lines, charges: [],
      totals: { subtotal: net || gross, tax: vat, taxRate: 18, taxMode: 'exclusive', chargesTotal: 0, discount: 0, total: gross, paid: 0, balance: gross },
      status: 'approved',
    }, 'invoice.created', `Invoice ${invoiceNumber}`, 'invoice', invoice.id)
    if (invoiceUrl) await db.from('invoices').update({ document_url: invoiceUrl }).eq('id', invoice.id)

    const cnNumber = await nextNumber(db, company.id, 'credit_notes', 'credit_note_number')
    const { data: cn, error: cnErr } = await db.from('credit_notes').insert({
      company_id: company.id,
      credit_note_number: cnNumber,
      receipt_number: cnNumber,
      credit_date: today,
      invoice_id: invoice.id,
      amount: gross,
      reason: `Commission received — ${peer}`,
      created_by: company.userId,
      status: 'approved',
      currency: 'UGX',
      payment_method: 'internal_transfer',
      balance_after: 0,
      customer_id: client?.id || null,
      customer_name: customer,
      invoice_number: invoiceNumber,
      metadata: { source: 'commission_settlement', settlement_ref: ref, peer, net: s.commission_net ?? null, vat: s.commission_vat ?? null },
    }).select('id').single()
    if (cnErr || !cn) {
      console.error('[settlement-docs] credit note insert failed', cnErr?.message)
      continue
    }

    const cnUrl = await renderPdf(company, {
      kind: 'credit_note', action: 'issue', company: docCompany, party, number: cnNumber, date: today, currency: 'UGX',
      reference: invoiceNumber, reason: `Commission received — ${peer}`,
      lines, charges: [],
      totals: { subtotal: net || gross, tax: vat, taxRate: 18, taxMode: 'exclusive', chargesTotal: 0, discount: 0, total: gross, paid: gross, balance: 0, parentTotal: gross },
      status: 'paid',
    }, 'credit_note.issued', `Receipt ${cnNumber}`, 'credit_note', cn.id)
    if (cnUrl) await db.from('credit_notes').update({ document_url: cnUrl }).eq('id', cn.id)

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

  const result = await recordCommissionDocuments(company, settlements, merchantByPeer)
  return { ok: true, companyId: company.id, ...result }
}
