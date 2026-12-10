import type { DiscountType, TaxMode } from './types'

export const VAT_RATE = 18

export interface LineLike {
  quantity: string | number
  unit_price: string | number
}

export interface ChargeLike {
  amount: string | number
}

export interface TotalsInput {
  lines: LineLike[]
  charges?: ChargeLike[]
  taxMode: TaxMode
  taxRate?: number
  discountType: DiscountType
  discountValue?: number
}

export interface Totals {
  linesTotal: number
  chargesTotal: number
  gross: number
  discount: number
  subtotal: number
  tax: number
  total: number
}

const round = (n: number) => Math.round(n * 100) / 100
const num = (v: string | number | null | undefined) => {
  const n = typeof v === 'number' ? v : Number(String(v ?? '').replace(/[^\d.-]/g, ''))
  return Number.isFinite(n) ? n : 0
}

/**
 * Money for a document. Exclusive tax is added on top of the lines; inclusive
 * tax is already inside them, so the total stays put and the tax portion is
 * reported for the ledger only. A discount always reduces the taxable base.
 */
export function computeTotals(input: TotalsInput): Totals {
  const linesTotal = round(input.lines.reduce((sum, line) => sum + num(line.quantity) * num(line.unit_price), 0))
  const chargesTotal = round((input.charges || []).reduce((sum, charge) => sum + num(charge.amount), 0))
  const gross = round(linesTotal + chargesTotal)

  let discount = 0
  const value = num(input.discountValue)
  if (input.discountType === 'percent') discount = (gross * value) / 100
  else if (input.discountType === 'amount' || input.discountType === 'code') discount = value
  discount = round(Math.min(Math.max(discount, 0), gross))

  const net = round(gross - discount)
  const rate = input.taxRate ?? VAT_RATE

  if (input.taxMode === 'inclusive') {
    const tax = round((net * rate) / (100 + rate))
    return { linesTotal, chargesTotal, gross, discount, subtotal: round(net - tax), tax, total: net }
  }

  const tax = round((net * rate) / 100)
  return { linesTotal, chargesTotal, gross, discount, subtotal: net, tax, total: round(net + tax) }
}

export function formatMoney(value: number | string | null | undefined, currency = 'UGX'): string {
  const n = num(value)
  return `${currency} ${n.toLocaleString('en-US', { maximumFractionDigits: 0 })}`
}

export function lineAmount(line: LineLike): number {
  return round(num(line.quantity) * num(line.unit_price))
}

export interface ReceiptSettlementInput {
  parentTotal: number
  otherCollected: number
  amount: number
  action: 'issue' | 'resend' | 'cancel'
}

export interface ReceiptSettlement {
  collected: number
  balance: number
}

/**
 * Where a receipt leaves its parent document. A receipt counts from the moment
 * it is issued, so the balance printed on it already nets the receipt itself.
 * A cancelled receipt stops counting, so its own copy shows the reopened
 * balance.
 */
export function receiptSettlement(input: ReceiptSettlementInput): ReceiptSettlement {
  const counted = input.action === 'cancel' ? input.otherCollected : round(input.otherCollected + input.amount)
  return {
    collected: counted,
    balance: round(Math.max(input.parentTotal - counted, 0)),
  }
}
