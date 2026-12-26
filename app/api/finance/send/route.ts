import { NextRequest, NextResponse } from 'next/server'
import { adminAvailable, adminClient } from '@/lib/lic/peer'
import { getCaller, getMembership } from '@/lib/lic/serverAuth'
import { hit } from '@/lib/security/rate-limit'
import { notifyEvent, type NotifyEvent } from '@/lib/notify/events'
import { buildFinanceDocument, buildFinanceMessage, type FinanceDocInput, type DocLine } from '@/lib/finance/documents'
import { receiptSettlement } from '@/lib/finance/money'
import { postLines, reversePostings } from '@/lib/finance/postings'

export const dynamic = 'force-dynamic'

type Kind = 'invoice' | 'credit_note' | 'expense' | 'debit_note'
type Action = 'issue' | 'resend' | 'cancel'

const KINDS: Kind[] = ['invoice', 'credit_note', 'expense', 'debit_note']
const ACTIONS: Action[] = ['issue', 'resend', 'cancel']

const EVENT: Record<Kind, NotifyEvent> = {
  invoice: 'invoice.created',
  credit_note: 'credit_note.issued',
  expense: 'expense.created',
  debit_note: 'debit_note.issued',
}

const TABLE: Record<Kind, string> = {
  invoice: 'invoices',
  credit_note: 'credit_notes',
  expense: 'expenses',
  debit_note: 'debit_notes',
}

const NUMBER_FIELD: Record<Kind, string> = {
  invoice: 'invoice_number',
  credit_note: 'receipt_number',
  expense: 'expense_number',
  debit_note: 'receipt_number',
}

const num = (value: unknown): number => {
  const parsed = Number(value ?? 0)
  return Number.isFinite(parsed) ? parsed : 0
}

const isoDate = (value: unknown): string => String(value || new Date().toISOString().slice(0, 10)).slice(0, 10)

interface Loaded {
  input: FinanceDocInput
  status: string
  total: number
  paid: number
  balance?: number
  email: string | null
  phone: string | null
  category?: string | null
  parentId?: string | null
  ledger: 'invoice' | 'receipt' | 'expense' | 'payment' | null
}

async function loadCompany(db: any, companyId: string) {
  const { data } = await db
    .from('companies')
    .select('name, address, city, phone, email, tin, logo_url')
    .eq('id', companyId)
    .maybeSingle()
  return {
    name: String(data?.name || 'Jackisa Office'),
    address: data?.address || null,
    city: data?.city || null,
    phone: data?.phone || null,
    email: data?.email || null,
    tin: data?.tin || data?.tax_id || null,
  }
}

async function loadInvoice(db: any, id: string, action: Action): Promise<Loaded | null> {
  const { data: invoice } = await db.from('invoices').select('*').eq('id', id).maybeSingle()
  if (!invoice) return null

  const [{ data: items }, { data: customer }] = await Promise.all([
    db.from('invoice_items').select('*').eq('invoice_id', id).order('position', { ascending: true }),
    invoice.customer_id
      ? db.from('customers').select('*').eq('id', invoice.customer_id).maybeSingle()
      : Promise.resolve({ data: null }),
  ])

  const company = await loadCompany(db, invoice.company_id)

  const lines: DocLine[] = (items || []).map((item: any) => ({
    name: String(item.name || item.description || ''),
    description: item.name ? item.description : null,
    quantity: num(item.quantity),
    unit_price: num(item.unit_price),
    amount: num(item.amount),
  }))

  const total = num(invoice.total_amount)
  const paid = num(invoice.paid_amount)

  return {
    status: String(invoice.status || 'draft'),
    total,
    paid,
    email: customer?.email || invoice.customer_email || null,
    phone: customer?.phone || null,
    ledger: 'invoice',
    input: {
      kind: 'invoice',
      action,
      company,
      party: {
        name: customer?.name || invoice.customer_name || 'Client',
        company: customer?.company_name || null,
        attention: customer?.attention || invoice.attention || null,
        email: customer?.email || invoice.customer_email || null,
        phone: customer?.phone || null,
        address: customer?.address || null,
        city: customer?.city || null,
        tin: customer?.tin || null,
      },
      number: String(invoice.invoice_number),
      date: isoDate(invoice.invoice_date),
      validUntil: invoice.due_date ? isoDate(invoice.due_date) : null,
      currency: String(invoice.currency || 'UGX'),
      lines,
      charges: Array.isArray(invoice.others) ? invoice.others : [],
      totals: {
        subtotal: num(invoice.subtotal),
        tax: num(invoice.tax_amount),
        taxRate: num(invoice.tax_rate) || 18,
        taxMode: String(invoice.tax_mode || 'exclusive'),
        chargesTotal: num(invoice.others_total),
        discount: num(invoice.discount_amount),
        discountCode: invoice.discount_code || null,
        total,
        paid,
        balance: Math.max(total - paid, 0),
      },
      notes: invoice.notes || null,
      status: String(invoice.status || 'draft') as FinanceDocInput['status'],
    },
  }
}

async function loadExpense(db: any, id: string, action: Action): Promise<Loaded | null> {
  const { data: expense } = await db.from('expenses').select('*').eq('id', id).maybeSingle()
  if (!expense) return null

  const { data: vendor } = expense.vendor_id
    ? await db.from('customers').select('*').eq('id', expense.vendor_id).maybeSingle()
    : { data: null }

  const company = await loadCompany(db, expense.company_id)

  const stored: any[] = Array.isArray(expense.items) ? expense.items : []
  const lines: DocLine[] = stored.length
    ? stored.map((item: any) => ({
        name: String(item.name || item.description || ''),
        description: item.name ? item.description : null,
        quantity: num(item.quantity),
        unit_price: num(item.unit_price),
        amount: num(item.amount),
      }))
    : [
        {
          name: String(expense.description || 'Expense'),
          quantity: 1,
          unit_price: num(expense.amount),
          amount: num(expense.amount),
        },
      ]

  const total = num(expense.amount)
  const paid = num(expense.paid_amount)

  return {
    status: String(expense.status || 'draft'),
    total,
    paid,
    category: expense.category || 'other',
    email: vendor?.email || expense.payee_email || null,
    phone: vendor?.phone || expense.payee_phone || null,
    ledger: 'expense',
    input: {
      kind: 'expense',
      action,
      company,
      party: {
        name: vendor?.name || expense.payee_name || expense.description || 'Payee',
        company: vendor?.company_name || null,
        attention: vendor?.attention || expense.attention || null,
        email: vendor?.email || expense.payee_email || null,
        phone: vendor?.phone || expense.payee_phone || null,
        address: vendor?.address || null,
        city: vendor?.city || null,
        tin: vendor?.tin || null,
      },
      number: String(expense.expense_number || ''),
      date: isoDate(expense.expense_date),
      validUntil: null,
      currency: String(expense.currency || 'UGX'),
      lines,
      charges: Array.isArray(expense.others) ? expense.others : [],
      totals: {
        subtotal: num(expense.subtotal || expense.amount),
        tax: num(expense.tax_amount),
        taxRate: num(expense.tax_rate) || 18,
        taxMode: String(expense.tax_mode || 'exclusive'),
        chargesTotal: num(expense.others_total),
        discount: num(expense.discount_amount),
        discountCode: expense.discount_code || null,
        total,
        paid,
        balance: Math.max(total - paid, 0),
      },
      notes: expense.notes || null,
      status: String(expense.status || 'draft') as FinanceDocInput['status'],
    },
  }
}

async function loadCreditNote(db: any, id: string, action: Action): Promise<Loaded | null> {
  const { data: note } = await db.from('credit_notes').select('*').eq('id', id).maybeSingle()
  if (!note) return null

  const { data: invoice } = note.invoice_id
    ? await db.from('invoices').select('*').eq('id', note.invoice_id).maybeSingle()
    : { data: null }
  const { data: customer } = invoice?.customer_id
    ? await db.from('customers').select('*').eq('id', invoice.customer_id).maybeSingle()
    : { data: null }

  const company = await loadCompany(db, note.company_id)
  const amount = num(note.amount)
  const invoiceNumber = invoice?.invoice_number || note.invoice_number || null
  const parentTotal = invoice ? num(invoice.total_amount) : null

  // The invoice is only re-synced after delivery, so its paid amount is one
  // receipt behind here. Count the approved receipts directly instead.
  const { data: siblings } = note.invoice_id
    ? await db.from('credit_notes').select('id, amount, status').eq('invoice_id', note.invoice_id)
    : { data: [] }
  const otherCollected = ((siblings || []) as any[])
    .filter((row) => row.id !== note.id && row.status === 'approved')
    .reduce((sum, row) => sum + num(row.amount), 0)
  const balance =
    parentTotal === null
      ? num(note.balance_after)
      : receiptSettlement({ parentTotal, otherCollected, amount, action }).balance

  return {
    status: String(note.status || 'approved'),
    total: amount,
    paid: amount,
    balance,
    email: customer?.email || invoice?.customer_email || null,
    phone: customer?.phone || null,
    parentId: note.invoice_id || null,
    ledger: 'receipt',
    input: {
      kind: 'credit_note',
      action,
      company,
      party: {
        name: customer?.name || note.customer_name || invoice?.customer_name || 'Client',
        company: customer?.company_name || null,
        attention: customer?.attention || invoice?.attention || null,
        email: customer?.email || invoice?.customer_email || null,
        phone: customer?.phone || null,
        address: customer?.address || null,
        city: customer?.city || null,
        tin: customer?.tin || null,
      },
      number: String(note.receipt_number || note.credit_note_number),
      date: isoDate(note.credit_date),
      reference: invoiceNumber,
      currency: String(note.currency || invoice?.currency || 'UGX'),
      lines: [
        {
          name: `Payment against invoice ${invoiceNumber || ''}`.trim(),
          quantity: 1,
          unit_price: amount,
          amount,
        },
      ],
      charges: [],
      totals: {
        subtotal: amount,
        tax: 0,
        taxRate: 18,
        taxMode: 'exclusive',
        chargesTotal: 0,
        discount: 0,
        total: amount,
        paid: amount,
        balance,
        parentTotal,
      },
      notes: note.reason || null,
      status: String(note.status || 'approved') as FinanceDocInput['status'],
    },
  }
}

async function loadDebitNote(db: any, id: string, action: Action): Promise<Loaded | null> {
  const { data: note } = await db.from('debit_notes').select('*').eq('id', id).maybeSingle()
  if (!note) return null

  const { data: expense } = note.expense_id
    ? await db.from('expenses').select('*').eq('id', note.expense_id).maybeSingle()
    : { data: null }
  const { data: vendor } = expense?.vendor_id
    ? await db.from('customers').select('*').eq('id', expense.vendor_id).maybeSingle()
    : { data: null }

  const company = await loadCompany(db, note.company_id)
  const amount = num(note.amount)
  const expenseNumber = expense?.expense_number || note.expense_number || null
  const parentTotal = expense ? num(expense.amount) : null

  const { data: siblings } = note.expense_id
    ? await db.from('debit_notes').select('id, amount, status').eq('expense_id', note.expense_id)
    : { data: [] }
  const otherCollected = ((siblings || []) as any[])
    .filter((row) => row.id !== note.id && row.status === 'approved')
    .reduce((sum, row) => sum + num(row.amount), 0)
  const balance =
    parentTotal === null
      ? num(note.balance_after)
      : receiptSettlement({ parentTotal, otherCollected, amount, action }).balance

  return {
    status: String(note.status || 'approved'),
    total: amount,
    paid: amount,
    balance,
    email: vendor?.email || expense?.payee_email || note.payee_email || null,
    phone: vendor?.phone || expense?.payee_phone || note.payee_phone || null,
    parentId: note.expense_id || null,
    category: expense?.category || null,
    ledger: 'payment',
    input: {
      kind: 'debit_note',
      action,
      company,
      party: {
        name: vendor?.name || note.payee_name || expense?.payee_name || expense?.description || 'Payee',
        company: vendor?.company_name || null,
        attention: vendor?.attention || expense?.attention || null,
        email: vendor?.email || expense?.payee_email || note.payee_email || null,
        phone: vendor?.phone || expense?.payee_phone || note.payee_phone || null,
        address: vendor?.address || null,
        city: vendor?.city || null,
        tin: vendor?.tin || null,
      },
      number: String(note.receipt_number || note.debit_note_number),
      date: isoDate(note.debit_date),
      reference: expenseNumber,
      currency: String(note.currency || expense?.currency || 'UGX'),
      lines: [
        {
          name: `Payment against expense ${expenseNumber || ''}`.trim(),
          quantity: 1,
          unit_price: amount,
          amount,
        },
      ],
      charges: [],
      totals: {
        subtotal: amount,
        tax: 0,
        taxRate: 18,
        taxMode: 'exclusive',
        chargesTotal: 0,
        discount: 0,
        total: amount,
        paid: amount,
        balance,
        parentTotal,
      },
      notes: note.reason || null,
      status: String(note.status || 'approved') as FinanceDocInput['status'],
    },
  }
}

/**
 * POST /api/finance/send
 *
 * Issues, resends or cancels a financial document. The record is read from the
 * database here, so the PDF and the email always carry the stored figures, not
 * whatever the browser sent. The hub renders the PDF and delivers email plus
 * WhatsApp in one pass.
 */
export async function POST(req: NextRequest) {
  if (!adminAvailable()) return NextResponse.json({ ok: false, error: 'Not configured' }, { status: 500 })

  const caller = await getCaller(req)
  if (!caller) return NextResponse.json({ ok: false, error: 'Not signed in' }, { status: 401 })

  const limit = hit(`finance-send:${caller.id}`, { windowSeconds: 60, max: 60 })
  if (!limit.ok) return NextResponse.json({ ok: false, error: 'Too many requests, slow down' }, { status: 429 })

  const body = await req.json().catch(() => ({}))
  const companyId = String(body?.companyId || '')
  const kind = String(body?.kind || '') as Kind
  const action = String(body?.action || 'issue') as Action
  const id = String(body?.id || '')
  const reason = body?.reason ? String(body.reason) : null

  if (!companyId || !id || !KINDS.includes(kind) || !ACTIONS.includes(action)) {
    return NextResponse.json({ ok: false, error: 'companyId, kind, id and action are required' }, { status: 400 })
  }

  const membership = await getMembership(caller.id, companyId)
  if (!membership) return NextResponse.json({ ok: false, error: 'Not a member of this company' }, { status: 403 })

  const db = adminClient()

  const loaded =
    kind === 'invoice'
      ? await loadInvoice(db, id, action)
      : kind === 'expense'
        ? await loadExpense(db, id, action)
        : kind === 'credit_note'
          ? await loadCreditNote(db, id, action)
          : await loadDebitNote(db, id, action)

  if (!loaded) return NextResponse.json({ ok: false, error: 'Document not found' }, { status: 404 })

  const { data: owner } = await db.from(TABLE[kind]).select('company_id').eq('id', id).maybeSingle()
  if (!owner || owner.company_id !== companyId) {
    return NextResponse.json({ ok: false, error: 'Document not found' }, { status: 404 })
  }

  if (action !== 'cancel' && loaded.status === 'cancelled') {
    return NextResponse.json({ ok: false, error: 'This document is cancelled' }, { status: 409 })
  }

  if (action === 'cancel') {
    if (loaded.status === 'cancelled') {
      return NextResponse.json({ ok: false, error: 'This document is already cancelled' }, { status: 409 })
    }
    if (loaded.status === 'draft') {
      return NextResponse.json({ ok: false, error: 'Draft documents are deleted, not cancelled' }, { status: 409 })
    }
    if (kind === 'invoice' && loaded.paid > 0) {
      return NextResponse.json({ ok: false, error: 'Cancel the receipts against this invoice first' }, { status: 409 })
    }
    if (kind === 'expense' && loaded.paid > 0) {
      return NextResponse.json({ ok: false, error: 'Cancel the payments against this expense first' }, { status: 409 })
    }
  }

  if (!loaded.email && !loaded.phone) {
    return NextResponse.json({ ok: false, error: 'Add an email or WhatsApp number for this contact' }, { status: 422 })
  }

  const document = buildFinanceDocument(loaded.input)
  const message = buildFinanceMessage(loaded.input)

  const outcome = await notifyEvent({
    event: EVENT[kind],
    companyId,
    dedupeKey:
      action === 'resend'
        ? `finance:${kind}:${id}:resend:${Date.now()}`
        : `finance:${kind}:${id}:${action}`,
    subject: message.subject,
    html: message.html,
    text: message.text,
    template: `finance_${kind}`,
    emails: loaded.email ? [loaded.email] : [],
    whatsapp: loaded.phone ? [loaded.phone] : [],
    notifyCompanyAdmins: action === 'cancel',
    document,
    subjectType: kind,
    subjectId: id,
  })

  if (!outcome.ok) {
    return NextResponse.json(
      { ok: false, error: outcome.error === 'no_recipients' ? 'No reachable recipient for this document' : outcome.error || 'Delivery failed' },
      { status: 502 }
    )
  }

  const now = new Date().toISOString()
  const patch: Record<string, unknown> = { document_url: outcome.documentUrl || null }

  if (action === 'issue' && loaded.status === 'draft') {
    patch.status = 'approved'
    patch.approved_at = now
    if (kind === 'invoice' || kind === 'expense') patch.approved_by = caller.id
  }
  if (action === 'cancel') {
    patch.status = 'cancelled'
    patch.cancelled_at = now
    patch.cancel_reason = reason
  }
  if (kind === 'invoice' || kind === 'expense') patch.updated_by = caller.id
  if (loaded.balance !== undefined) patch.balance_after = loaded.balance

  const { error: updateError } = await db.from(TABLE[kind]).update(patch).eq('id', id)
  if (updateError) {
    console.error('[finance] status update failed', updateError.message)
  }

  // Auto-create/update VAT record from issued invoices (output VAT from tax).
  if (kind === 'invoice' && action === 'issue' && loaded.status === 'draft' && loaded.input.totals.tax > 0) {
    const invoiceDate = loaded.input.date
    const periodStart = new Date(invoiceDate)
    periodStart.setDate(1)
    const periodEnd = new Date(periodStart.getFullYear(), periodStart.getMonth() + 1, 0)

    const periodStartStr = periodStart.toISOString().slice(0, 10)
    const periodEndStr = periodEnd.toISOString().slice(0, 10)

    const { data: existing } = await db
      .from('vat_records')
      .select('id, output_vat, input_vat, total_sales')
      .eq('company_id', companyId)
      .eq('period_start', periodStartStr)
      .eq('period_end', periodEndStr)
      .maybeSingle()

    const outputVat = Number(loaded.input.totals.tax || 0)
    const totalSales = Number(loaded.total || 0)

    if (existing) {
      await db
        .from('vat_records')
        .update({
          output_vat: Number(existing.output_vat || 0) + outputVat,
          total_sales: Number(existing.total_sales || 0) + totalSales,
          net_vat_payable: (Number(existing.output_vat || 0) + outputVat) - (Number(existing.input_vat || 0)),
          updated_at: new Date().toISOString(),
        })
        .eq('id', existing.id)
    } else {
      await db.from('vat_records').insert({
        company_id: companyId,
        period_start: periodStartStr,
        period_end: periodEndStr,
        total_sales: totalSales,
        total_purchases: 0,
        output_vat: outputVat,
        input_vat: 0,
        net_vat_payable: outputVat,
        status: 'draft',
        created_by: caller.id,
      })
    }
  }

  if (kind === 'credit_note' && loaded.parentId) {
    await db.rpc('sync_invoice_financials', { p_invoice_id: loaded.parentId })
  }
  if (kind === 'debit_note' && loaded.parentId) {
    await db.rpc('sync_expense_financials', { p_expense_id: loaded.parentId })
  }

  const ctx = {
    companyId,
    userId: caller.id,
    entryDate: loaded.input.date,
    reference: loaded.input.number,
    memo: `${document.title} ${loaded.input.number} / ${loaded.input.party.name}`,
    sourceModule: kind,
    sourceId: id,
  }

  if (action === 'cancel') {
    if (loaded.status !== 'draft') await reversePostings(db, ctx)
  } else if (action === 'issue' && loaded.status === 'draft') {
    const { data: posted } = await db
      .from('ledger_entries')
      .select('id')
      .eq('company_id', companyId)
      .eq('source_id', id)
      .eq('source_module', kind)
      .maybeSingle()

    if (!posted) {
      const tax = num(loaded.input.totals.tax)
      if (kind === 'invoice') {
        await postLines(db, ctx, [
          { account_code: '1200', debit: loaded.total, memo: 'Accounts receivable' },
          { account_code: '4000', credit: Math.max(loaded.total - tax, 0), memo: 'Sales revenue' },
          ...(tax > 0 ? [{ account_code: '2100', credit: tax, memo: 'Output VAT' }] : []),
        ])
      } else if (kind === 'expense') {
        const codes: Record<string, string> = { salaries: '6000', rent: '6100', utilities: '6200', marketing: '6300' }
        await postLines(db, ctx, [
          { account_code: codes[String(loaded.category || 'other')] || '6900', debit: loaded.total, memo: loaded.input.party.name },
          { account_code: '2000', credit: loaded.total, memo: 'Accounts payable' },
        ])
      } else if (kind === 'credit_note') {
        await postLines(db, ctx, [
          { account_code: '1000', debit: loaded.total, memo: 'Cash received' },
          { account_code: '1200', credit: loaded.total, memo: 'Receivable cleared' },
        ])
      } else {
        await postLines(db, ctx, [
          { account_code: '2000', debit: loaded.total, memo: 'Payable settled' },
          { account_code: '1000', credit: loaded.total, memo: 'Cash paid' },
        ])
      }
    }
  }

  return NextResponse.json({
    ok: true,
    documentUrl: outcome.documentUrl || null,
    emails: outcome.emails,
    whatsapp: outcome.whatsapp,
    status: patch.status || loaded.status,
  })
}
