import type { DocumentSpec } from '@/lib/notify/events'
import { formatMoney } from './money'
import type { DocumentStatus, FinanceKind } from './types'

export type FinanceAction = 'issue' | 'resend' | 'cancel'

export interface DocParty {
  name: string
  company?: string | null
  attention?: string | null
  email?: string | null
  phone?: string | null
  address?: string | null
  city?: string | null
  tin?: string | null
}

export interface DocCompany {
  name: string
  address?: string | null
  city?: string | null
  phone?: string | null
  email?: string | null
  tin?: string | null
}

export interface DocLine {
  name: string
  description?: string | null
  quantity: number
  unit_price: number
  amount: number
}

export interface DocCharge {
  title: string
  amount: number
}

export interface DocTotals {
  subtotal: number
  tax: number
  taxRate: number
  taxMode: string
  chargesTotal: number
  discount: number
  discountCode?: string | null
  total: number
  paid?: number
  balance?: number
  parentTotal?: number | null
}

export interface FinanceDocInput {
  kind: FinanceKind
  action: FinanceAction
  company: DocCompany
  party: DocParty
  number: string
  date: string
  validUntil?: string | null
  reference?: string | null
  currency: string
  lines: DocLine[]
  charges: DocCharge[]
  totals: DocTotals
  notes?: string | null
  reason?: string | null
  status?: DocumentStatus
}

const esc = (value: unknown): string =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

const dateLabel = (value?: string | null): string => {
  if (!value) return ''
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return String(value)
  return parsed.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

const companyLines = (company: DocCompany): string[] =>
  [company.name, company.address, company.city, company.tin ? `TIN ${company.tin}` : '', company.phone, company.email].filter(
    (line): line is string => Boolean(line && String(line).trim())
  )

const partyLines = (party: DocParty): string[] =>
  [
    party.company || party.name,
    party.company && party.company !== party.name ? party.name : '',
    party.attention ? `Attention ${party.attention}` : '',
    party.address,
    party.city,
    party.tin ? `TIN ${party.tin}` : '',
    party.phone,
    party.email,
  ].filter((line): line is string => Boolean(line && String(line).trim()))

interface Copy {
  eyebrow: string
  title: string
  filename: string
  partyLabels: [string, string]
  statusLabel: string
  statusTone: string
}

function copyFor(input: FinanceDocInput): Copy {
  const cancelled = input.action === 'cancel'
  const issued = input.action === 'issue' && input.status === 'draft'
  const status = issued ? 'approved' : input.status || 'draft'
  const paid = status === 'paid' || (input.totals.paid || 0) >= (input.totals.total || 0)

  const statusLabel = cancelled
    ? 'Cancelled'
    : status === 'partially_paid'
      ? 'Part paid'
      : paid && input.kind !== 'invoice' && input.kind !== 'expense'
        ? 'Received'
        : status === 'paid'
          ? 'Paid'
          : status === 'overdue'
            ? 'Overdue'
            : status === 'draft'
              ? 'Draft'
              : 'Approved'

  const statusTone = cancelled ? 'fail' : status === 'overdue' ? 'due' : paid ? 'pass' : 'neutral'

  switch (input.kind) {
    case 'credit_note':
      return {
        eyebrow: 'Accounts receivable',
        title: 'Payment Receipt',
        filename: `receipt-${input.number}.pdf`,
        partyLabels: ['Received by', 'Received from'],
        statusLabel: cancelled ? 'Cancelled' : 'Received',
        statusTone: cancelled ? 'fail' : 'pass',
      }
    case 'expense':
      return {
        eyebrow: 'Accounts payable',
        title: 'Expense',
        filename: `expense-${input.number}.pdf`,
        partyLabels: ['Paid by', 'Paid to'],
        statusLabel,
        statusTone,
      }
    case 'debit_note':
      return {
        eyebrow: 'Accounts payable',
        title: 'Payment Voucher',
        filename: `voucher-${input.number}.pdf`,
        partyLabels: ['Paid by', 'Paid to'],
        statusLabel: cancelled ? 'Cancelled' : 'Paid',
        statusTone: cancelled ? 'fail' : 'pass',
      }
    default:
      return {
        eyebrow: 'Accounts receivable',
        title: 'Tax Invoice',
        filename: `invoice-${input.number}.pdf`,
        partyLabels: ['Issued by', 'Bill to'],
        statusLabel,
        statusTone,
      }
  }
}

const money = (value: number | undefined | null, currency: string) => formatMoney(value ?? 0, currency)

function itemRows(input: FinanceDocInput): Array<Array<string | number>> {
  return input.lines.map((line) => [
    line.description ? `${line.name} (${line.description})` : line.name,
    String(line.quantity),
    money(line.unit_price, input.currency),
    money(line.amount, input.currency),
  ])
}

function chargeRows(input: FinanceDocInput): Array<Array<string | number>> {
  return input.charges.map((charge) => [charge.title, money(charge.amount, input.currency)])
}

const isReceipt = (kind: FinanceKind) => kind === 'credit_note' || kind === 'debit_note'

interface SummaryRow {
  label: string
  value: string
  strong?: boolean
}

/**
 * A receipt settles part of one document, so its summary leads with what the
 * document was worth, what this receipt moved, and what is left.
 */
function settlementRows(input: FinanceDocInput): SummaryRow[] {
  const t = input.totals
  const rows: SummaryRow[] = []
  if (t.parentTotal) {
    rows.push({
      label: input.kind === 'credit_note' ? 'Invoice total' : 'Expense total',
      value: money(t.parentTotal, input.currency),
    })
  }
  rows.push({
    label: input.kind === 'credit_note' ? 'Amount received' : 'Amount paid',
    value: money(t.total, input.currency),
    strong: true,
  })
  rows.push({ label: 'Balance', value: money(t.balance ?? 0, input.currency) })
  return rows
}

function totalsRows(input: FinanceDocInput): DocumentSpec['totals'] {
  if (isReceipt(input.kind)) return settlementRows(input)

  const t = input.totals
  const rows: NonNullable<DocumentSpec['totals']> = [
    { label: 'Subtotal', value: money(t.subtotal, input.currency) },
  ]

  if (t.tax > 0) {
    rows.push({
      label: `VAT ${t.taxRate}% ${t.taxMode === 'inclusive' ? 'included' : 'added'}`,
      value: money(t.tax, input.currency),
    })
  }
  if (t.chargesTotal > 0) rows.push({ label: 'Additional charges', value: money(t.chargesTotal, input.currency) })
  if (t.discount > 0) {
    rows.push({
      label: t.discountCode ? `Discount ${t.discountCode}` : 'Discount',
      value: `-${money(t.discount, input.currency)}`,
    })
  }

  rows.push({ label: 'Total', value: money(t.total, input.currency), strong: true })
  if ((t.paid || 0) > 0) rows.push({ label: 'Paid', value: money(t.paid, input.currency) })
  if ((t.balance || 0) > 0) rows.push({ label: 'Balance due', value: money(t.balance, input.currency) })
  return rows
}

/** The PDF specification handed to the licence hub for rendering. */
export function buildFinanceDocument(input: FinanceDocInput): DocumentSpec {
  const copy = copyFor(input)
  const partyBlock = [
    { label: copy.partyLabels[0], lines: companyLines(input.company) },
    { label: copy.partyLabels[1], lines: partyLines(input.party) },
  ]

  const meta: Array<[string, string]> = []
  if (input.kind === 'credit_note' || input.kind === 'debit_note') {
    meta.push(['Receipt no.', input.number])
    meta.push(['Date', dateLabel(input.date)])
    if (input.reference) {
      meta.push([input.kind === 'credit_note' ? 'Invoice no.' : 'Expense no.', input.reference])
    }
  } else {
    meta.push(['Document no.', input.number])
    meta.push(['Issued', dateLabel(input.date)])
    if (input.validUntil) meta.push(['Valid till', dateLabel(input.validUntil)])
    if (input.party.attention) meta.push(['Attention', input.party.attention])
    if (input.reference) meta.push(['Reference', input.reference])
  }

  const tables: NonNullable<DocumentSpec['tables']> = []
  if (input.lines.length) {
    tables.push({
      title: input.kind === 'credit_note' || input.kind === 'debit_note' ? 'Settlement' : 'Items',
      columns: [{ label: 'Description' }, { label: 'Qty', align: 'right' }, { label: 'Rate', align: 'right' }, { label: 'Amount', align: 'right' }],
      rows: itemRows(input),
    })
  }
  if (input.charges.length) {
    tables.push({
      title: 'Additional charges',
      columns: [{ label: 'Item' }, { label: 'Amount', align: 'right' }],
      rows: chargeRows(input),
    })
  }

  const note = input.action === 'cancel'
    ? `Cancelled ${dateLabel(new Date().toISOString())}${input.reason ? `: ${input.reason}` : ''}`
    : input.notes || undefined

  return {
    kind: input.kind,
    eyebrow: copy.eyebrow,
    title: copy.title,
    subtitle: `${input.number} / ${input.company.name}`,
    status: copy.statusLabel,
    status_tone: copy.statusTone,
    filename: copy.filename,
    parties: partyBlock,
    meta,
    tables,
    totals: totalsRows(input),
    note,
  }
}

function summaryTable(input: FinanceDocInput): string {
  const t = input.totals
  const rows: SummaryRow[] = isReceipt(input.kind)
    ? settlementRows(input)
    : [
        { label: 'Total', value: money(t.total, input.currency), strong: true },
        ...((t.paid || 0) > 0 ? [{ label: 'Paid', value: money(t.paid, input.currency) }] : []),
        ...((t.balance || 0) > 0 ? [{ label: 'Balance', value: money(t.balance, input.currency) }] : []),
      ]
  const html = rows
    .map(
      (row) =>
        `<tr><td style="padding:6px 0;color:#94a3b8;font-size:13px">${esc(row.label)}</td><td style="padding:6px 0;text-align:right;font-size:13px">${
          row.strong ? `<strong>${esc(row.value)}</strong>` : esc(row.value)
        }</td></tr>`
    )
    .join('')
  return `<table style="width:100%;border-collapse:collapse;margin:12px 0">${html}</table>`
}

/** Email and WhatsApp copy that travels with the PDF. */
export function buildFinanceMessage(input: FinanceDocInput): { subject: string; html: string; text: string } {
  const p = (body: string) => `<p style="margin:0 0 10px;color:#475569;font-size:14px">${body}</p>`
  const who = esc(input.party.attention || input.party.name)
  const company = esc(input.company.name)
  const amount = esc(money(input.totals.total, input.currency))
  const balance = esc(money(input.totals.balance ?? 0, input.currency))

  if (input.action === 'cancel') {
    const label = input.kind === 'invoice' ? 'Invoice' : input.kind === 'expense' ? 'Expense' : 'Receipt'
    const subject = `${label} ${input.number} cancelled`
    const html =
      p(`Dear ${who},`) +
      p(`${label} <strong>${esc(input.number)}</strong> from <strong>${company}</strong> has been cancelled.`) +
      (input.reason ? p(`Reason: ${esc(input.reason)}`) : '')
    return { subject, html, text: `${label} ${input.number} from ${input.company.name} has been cancelled.${input.reason ? ` Reason: ${input.reason}` : ''}` }
  }

  if (input.kind === 'credit_note' || input.kind === 'debit_note') {
    const subject = `Payment receipt ${input.number} from ${input.company.name}`
    const html =
      p(`Dear ${who},`) +
      p(
        `We have received <strong>${amount}</strong> against ${
          input.reference
            ? `${input.kind === 'credit_note' ? 'invoice' : 'expense'} <strong>${esc(input.reference)}</strong>`
            : 'your account'
        }.`
      ) +
      summaryTable(input) +
      p('The receipt is attached as a PDF.')
    return {
      subject,
      html,
      text: `Receipt ${input.number} from ${input.company.name}: ${money(input.totals.total, input.currency)} received against ${
        input.reference ? `${input.kind === 'credit_note' ? 'invoice' : 'expense'} ${input.reference}` : 'your account'
      }. Balance ${money(input.totals.balance ?? 0, input.currency)}.`,
    }
  }

  const label = input.kind === 'expense' ? 'Expense' : 'Invoice'
  const subject = `${label} ${input.number} from ${input.company.name}`
  const html =
    p(`Dear ${who},`) +
    p(
      `${label} <strong>${esc(input.number)}</strong> from <strong>${company}</strong> for <strong>${amount}</strong>${
        input.validUntil ? ` is valid till <strong>${esc(dateLabel(input.validUntil))}</strong>` : ''
      }.`
    ) +
    summaryTable(input) +
    p(`The ${label.toLowerCase()} is attached as a PDF.`)
  return {
    subject,
    html,
    text: `${label} ${input.number} from ${input.company.name}: ${money(input.totals.total, input.currency)}${
      input.validUntil ? `, valid till ${dateLabel(input.validUntil)}` : ''
    }. Balance ${balance}. The PDF is attached.`,
  }
}
