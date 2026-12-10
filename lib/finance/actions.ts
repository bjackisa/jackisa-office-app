import { apiJson } from '@/lib/api'
import type { FinanceKind } from './types'

export type DocumentAction = 'issue' | 'resend' | 'cancel'

export interface SendResult {
  ok: boolean
  error?: string
  documentUrl?: string | null
  emails?: number
  whatsapp?: number
}

/** Issue, resend or cancel a document. The server rebuilds the PDF from the row. */
export async function sendDocument(
  companyId: string,
  kind: FinanceKind,
  id: string,
  action: DocumentAction,
  reason?: string
): Promise<SendResult> {
  return apiJson<SendResult>('/api/finance/send', {
    method: 'POST',
    body: JSON.stringify({ companyId, kind, id, action, reason }),
  })
}
