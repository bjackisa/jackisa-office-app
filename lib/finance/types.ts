export type FinanceKind = 'invoice' | 'credit_note' | 'expense' | 'debit_note'

export type DocumentStatus = 'draft' | 'approved' | 'partially_paid' | 'paid' | 'overdue' | 'cancelled'

export type TaxMode = 'exclusive' | 'inclusive'

export type DiscountType = 'none' | 'percent' | 'amount' | 'code'

export interface Customer {
  id: string
  company_id: string
  name: string
  role: 'customer' | 'vendor' | 'both'
  is_company: boolean
  company_name: string | null
  attention: string | null
  email: string | null
  phone: string | null
  address: string | null
  city: string | null
  tin: string | null
  registration_number: string | null
  notes: string | null
}

export interface CatalogItem {
  id: string
  company_id: string
  name: string
  description: string | null
  unit: string | null
  unit_price: number
  is_service: boolean
  is_active: boolean
}

export interface DiscountCode {
  id: string
  company_id: string
  code: string
  kind: 'percent' | 'amount'
  value: number
  max_uses: number | null
  uses: number
  expires_at: string | null
  is_active: boolean
}

export interface LineDraft {
  key: string
  item_id: string | null
  name: string
  description: string
  quantity: string
  unit_price: string
}

export interface ChargeDraft {
  key: string
  title: string
  amount: string
}

export interface FinanceDocumentRow {
  id: string
  company_id: string
  status: DocumentStatus
  currency: string
  subtotal: number
  tax_amount: number
  total_amount: number
  paid_amount: number
  outstanding_amount: number
  tax_mode: TaxMode
  tax_rate: number
  others_total: number
  discount_amount: number
  discount_type: DiscountType
  discount_value: number
  discount_code: string | null
  document_url: string | null
  [key: string]: unknown
}
