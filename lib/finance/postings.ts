import type { SupabaseClient } from '@supabase/supabase-js'

export interface LedgerLine {
  account_code: string
  debit?: number
  credit?: number
  memo?: string
}

export interface PostingContext {
  companyId: string
  userId: string
  entryDate: string
  reference: string
  memo: string
  sourceModule: string
  sourceId: string
}

const round = (n: number) => Math.round(n * 100) / 100

/** Post a balanced entry through the ledger function. Best effort, never throws. */
export async function postLines(db: SupabaseClient, ctx: PostingContext, lines: LedgerLine[]): Promise<string | null> {
  try {
    await db.rpc('jo_ensure_chart_of_accounts', { p_company_id: ctx.companyId })

    const codes = Array.from(new Set(lines.map((line) => line.account_code)))
    const { data: accounts } = await db
      .from('ledger_accounts')
      .select('id, code')
      .eq('company_id', ctx.companyId)
      .in('code', codes)

    const byCode = new Map<string, string>((accounts || []).map((a: any) => [String(a.code), String(a.id)]))

    const payload = lines
      .filter((line) => byCode.has(line.account_code))
      .map((line) => ({
        account_id: byCode.get(line.account_code),
        debit: round(line.debit || 0),
        credit: round(line.credit || 0),
        memo: line.memo || null,
      }))
      .filter((line) => line.debit !== 0 || line.credit !== 0)

    if (payload.length < 2) return null

    const debit = round(payload.reduce((sum, line) => sum + line.debit, 0))
    const credit = round(payload.reduce((sum, line) => sum + line.credit, 0))
    if (debit !== credit) return null

    const { data, error } = await db.rpc('jo_post_ledger_entry', {
      p_company_id: ctx.companyId,
      p_entry_date: ctx.entryDate,
      p_memo: ctx.memo,
      p_reference: ctx.reference,
      p_source_module: ctx.sourceModule,
      p_source_id: ctx.sourceId,
      p_lines: payload,
      p_created_by: ctx.userId,
    })
    if (error) {
      console.error('[finance] ledger post failed', error.message)
      return null
    }
    return (data as string) || null
  } catch (error) {
    console.error('[finance] ledger post error', error)
    return null
  }
}

/** Post the exact opposite of every entry a document has already posted. */
export async function reversePostings(db: SupabaseClient, ctx: PostingContext): Promise<void> {
  try {
    const { data: entries } = await db
      .from('ledger_entries')
      .select('id')
      .eq('company_id', ctx.companyId)
      .eq('source_id', ctx.sourceId)
      .eq('source_module', ctx.sourceModule)

    if (!entries?.length) return

    const ids = entries.map((entry: any) => entry.id)
    const { data: lines } = await db.from('ledger_lines').select('account_id, debit, credit, memo').in('entry_id', ids)
    if (!lines?.length) return

    const { data: accounts } = await db.from('ledger_accounts').select('id, code').eq('company_id', ctx.companyId)
    const codeById = new Map<string, string>((accounts || []).map((a: any) => [String(a.id), String(a.code)]))

    const reversed: LedgerLine[] = lines
      .map((line: any) => ({
        account_code: codeById.get(String(line.account_id)) || '',
        debit: Number(line.credit || 0),
        credit: Number(line.debit || 0),
        memo: line.memo || undefined,
      }))
      .filter((line) => line.account_code !== '')

    if (reversed.length < 2) return
    await postLines(db, { ...ctx, sourceModule: `${ctx.sourceModule}_reversal`, memo: `${ctx.memo} (reversal)` }, reversed)
  } catch (error) {
    console.error('[finance] ledger reversal failed', error)
  }
}
