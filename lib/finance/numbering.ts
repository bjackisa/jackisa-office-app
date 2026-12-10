import { supabase } from '@/lib/supabase'
import type { FinanceKind } from './types'

type NumberedKind = FinanceKind | 'receipt'

const REGISTER: Record<NumberedKind, { table: string; column: string }> = {
  invoice: { table: 'invoices', column: 'invoice_number' },
  expense: { table: 'expenses', column: 'expense_number' },
  credit_note: { table: 'credit_notes', column: 'credit_note_number' },
  debit_note: { table: 'debit_notes', column: 'debit_note_number' },
  receipt: { table: 'credit_notes', column: 'receipt_number' },
}

/** Nine digits with no leading zero, so a number reads as an id, not a count. */
export function randomDocumentNumber(): string {
  return String(100000000 + Math.floor(Math.random() * 900000000))
}

/**
 * Allocate a document number for a workspace. The number is random and the
 * register is checked first, so two people saving at once almost never meet.
 * The unique index on each register is the final guard.
 */
export async function nextDocumentNumber(companyId: string, kind: NumberedKind): Promise<string> {
  const register = REGISTER[kind]
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const candidate = randomDocumentNumber()
    const { count, error } = await supabase
      .from(register.table)
      .select('id', { count: 'exact', head: true })
      .eq('company_id', companyId)
      .eq(register.column, candidate)
    if (error) throw new Error(error.message)
    if (!count) return candidate
  }
  throw new Error('Could not allocate a document number')
}
