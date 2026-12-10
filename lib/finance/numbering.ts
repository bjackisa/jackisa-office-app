import { supabase } from '@/lib/supabase'
import type { FinanceKind } from './types'

/**
 * Allocate the next document number for a workspace. The sequence lives in the
 * database so two people saving at once never share a number. The number is
 * rendered on its own, without a type prefix.
 */
export async function nextDocumentNumber(companyId: string, kind: FinanceKind | 'receipt'): Promise<string> {
  const { data, error } = await supabase.rpc('jo_finance_next_number', {
    p_company_id: companyId,
    p_kind: kind,
  })
  if (error || !data) throw new Error(error?.message || 'Could not allocate a document number')
  return String(data)
}
