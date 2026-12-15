export type FinanceKind = 'invoice' | 'credit_note' | 'expense' | 'debit_note'

export type DocumentStatus = 'draft' | 'approved' | 'partially_paid' | 'paid' | 'overdue' | 'cancelled'

export type TaxMode = 'exclusive' | 'inclusive'

export type DiscountType = 'none' | 'percent' | 'amount' | 'code'

export type PartyRole = 'customer' | 'vendor' | 'both'
export type PartyStatus = 'active' | 'inactive' | 'blocked'

export interface Customer {
  id: string
  company_id: string
  name: string
  role: PartyRole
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
  code: string | null
  status: PartyStatus
  currency: string
  payment_terms_days: number
  credit_limit: number
  tax_exempt: boolean
  supplier_category: string | null
  metadata?: Record<string, unknown>
}

export type CatalogKind = 'product' | 'service'

export interface CatalogItem {
  id: string
  company_id: string
  name: string
  description: string | null
  unit: string | null
  unit_price: number
  is_service: boolean
  is_active: boolean
  category: string | null
  kind: CatalogKind
  tax_inclusive: boolean
  cost_price: number
  cost_currency: string
  markup_percent: number
  sku: string | null
  sort_order: number
  metadata?: Record<string, unknown>
}

export interface CatalogVariant {
  id: string
  company_id: string
  item_id: string
  name: string
  sku: string | null
  unit_price: number
  cost_price: number
  cost_currency: string
  markup_percent: number
  duration_months: number | null
  is_default: boolean
  is_active: boolean
  sort_order: number
  metadata?: Record<string, unknown>
}

export interface CatalogPreset {
  id: string
  key: string
  name: string
  industry: string | null
  icon: string | null
  description: string | null
  items: PresetItem[]
  is_system: boolean
  sort_order: number
}

export interface PresetVariant {
  name: string
  unit_price: number
  cost_price?: number
  markup_percent?: number
  duration_months?: number | null
}

export interface PresetItem {
  name: string
  category?: string
  kind?: CatalogKind
  unit?: string
  unit_price?: number
  cost_price?: number
  markup_percent?: number
  tax_inclusive?: boolean
  description?: string
  variants?: PresetVariant[]
}

export interface SupplierAccountSummary {
  company_id: string
  supplier_id: string
  supplier_name: string
  supplier_category: string | null
  email: string | null
  phone: string | null
  city: string | null
  status: PartyStatus
  opening_balance: number
  total_billed: number
  total_paid: number
  total_adjustments: number
  balance: number
  bill_count: number
  last_activity: string | null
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
  variant_id: string | null
  variant_name: string
  domain: string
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
