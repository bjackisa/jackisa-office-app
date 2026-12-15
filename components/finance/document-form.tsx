'use client'

import { useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { apiJson } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react'
import { BlurDialog, Field, SectionTitle } from './primitives'
import DomainCheck from './domain-check'
import { WizardSteps } from './wizard'
import { PriceSelect } from './price-select'
import { computeTotals, formatMoney } from '@/lib/finance/money'
import { nextDocumentNumber } from '@/lib/finance/numbering'
import type { CatalogItem, CatalogVariant, ChargeDraft, Customer, DiscountCode, DiscountType, LineDraft, TaxMode } from '@/lib/finance/types'

const EXPENSE_CATEGORIES = ['utilities', 'salaries', 'rent', 'equipment', 'travel', 'supplies', 'marketing', 'maintenance', 'other']

const blankLine = (): LineDraft => ({
  key: Math.random().toString(36).slice(2),
  item_id: null,
  variant_id: null,
  variant_name: '',
  domain: '',
  name: '',
  description: '',
  quantity: '1',
  unit_price: '',
})

const blankCharge = (): ChargeDraft => ({ key: Math.random().toString(36).slice(2), title: '', amount: '' })

const today = () => new Date().toISOString().slice(0, 10)
const inDays = (days: number) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10)

export interface CompanyProfile {
  name: string
  address: string | null
  city: string | null
  phone: string | null
  email: string | null
  tin: string | null
  currency: string
}

export interface DocumentFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: 'invoice' | 'expense'
  companyId: string
  userId: string
  company: CompanyProfile
  contacts: Customer[]
  catalog: CatalogItem[]
  variants: CatalogVariant[]
  discounts: DiscountCode[]
  editing?: { row: any; items: any[] } | null
  onSaved: () => void
}

interface PartyState {
  id: string
  name: string
  is_company: boolean
  company_name: string
  attention: string
  email: string
  phone: string
  address: string
  city: string
  tin: string
}

const emptyParty = (): PartyState => ({
  id: '',
  name: '',
  is_company: false,
  company_name: '',
  attention: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  tin: '',
})

export default function DocumentForm({
  open,
  onOpenChange,
  mode,
  companyId,
  userId,
  company,
  contacts,
  catalog,
  variants,
  discounts,
  editing,
  onSaved,
}: DocumentFormProps) {
  const isInvoice = mode === 'invoice'
  const [party, setParty] = useState<PartyState>(emptyParty)
  const [lines, setLines] = useState<LineDraft[]>([blankLine()])
  const [charges, setCharges] = useState<ChargeDraft[]>([])
  const [taxInclusive, setTaxInclusive] = useState(true)
  const [discountType, setDiscountType] = useState<DiscountType>('none')
  const [discountValue, setDiscountValue] = useState('')
  const [discountCode, setDiscountCode] = useState('')
  const [codeKind, setCodeKind] = useState<'percent' | 'amount'>('amount')
  const [date, setDate] = useState(today())
  const [validUntil, setValidUntil] = useState(inDays(14))
  const [category, setCategory] = useState('other')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [step, setStep] = useState(0)

  useEffect(() => {
    if (!open) return
    setError(null)
    setSaving(false)
    setStep(0)

    if (editing) {
      const row = editing.row
      setParty({
        id: row.customer_id || row.vendor_id || '',
        name: row.customer_name || row.payee_name || '',
        is_company: Boolean(row.customer_company || row.payee_company),
        company_name: row.customer_company || row.payee_company || '',
        attention: row.attention || '',
        email: row.customer_email || row.payee_email || '',
        phone: row.customer_phone || row.payee_phone || '',
        address: '',
        city: '',
        tin: '',
      })
      setLines(
        (editing.items || []).map((item: any) => ({
          key: Math.random().toString(36).slice(2),
          item_id: item.item_id || null,
          variant_id: item.variant_id || null,
          variant_name: item.variant_name || '',
          domain: item.domain || '',
          name: item.name || item.description || '',
          description: item.name ? item.description || '' : '',
          quantity: String(item.quantity ?? 1),
          unit_price: String(item.unit_price ?? item.amount ?? ''),
        }))
      )
      setCharges(
        (Array.isArray(row.others) ? row.others : []).map((charge: any) => ({
          key: Math.random().toString(36).slice(2),
          title: String(charge.title || ''),
          amount: String(charge.amount ?? ''),
        }))
      )
      setTaxInclusive(String(row.tax_mode || 'inclusive') !== 'exclusive')
      setDiscountType((row.discount_type || 'none') as DiscountType)
      setDiscountValue(row.discount_value ? String(row.discount_value) : '')
      setDiscountCode(row.discount_code || '')
      setDate(isInvoice ? String(row.invoice_date || today()) : String(row.expense_date || today()))
      setValidUntil(String(row.due_date || inDays(14)))
      setCategory(String(row.category || 'other'))
      setNotes(String(row.notes || ''))
      return
    }

    setParty(emptyParty())
    setLines([blankLine()])
    setCharges([])
    setTaxInclusive(true)
    setDiscountType('none')
    setDiscountValue('')
    setDiscountCode('')
    setCodeKind('amount')
    setDate(today())
    setValidUntil(inDays(14))
    setCategory('other')
    setNotes('')
  }, [open, editing, isInvoice])

  const taxMode: TaxMode = taxInclusive ? 'inclusive' : 'exclusive'
  const appliedDiscount: DiscountType =
    discountType === 'code' ? codeKind : discountType
  const totals = useMemo(
    () =>
      computeTotals({
        lines,
        charges,
        taxMode,
        discountType: appliedDiscount,
        discountValue: discountType === 'none' ? 0 : Number(discountValue || 0),
      }),
    [lines, charges, taxMode, appliedDiscount, discountType, discountValue]
  )

  const updateLine = (key: string, patch: Partial<LineDraft>) =>
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)))

  const itemVariants = (itemId: string | null) =>
    itemId ? variants.filter((variant) => variant.item_id === itemId) : []

  const lineIsDomain = (line: LineDraft) => {
    const item = line.item_id ? catalog.find((row) => row.id === line.item_id) : null
    return `${item?.category || ''} ${item?.name || line.name}`.toLowerCase().includes('domain')
  }

  const pickCatalogItem = (key: string, itemId: string) => {
    const item = catalog.find((row) => row.id === itemId)
    if (!item) {
      updateLine(key, {
        item_id: null,
        variant_id: null,
        variant_name: '',
        name: '',
        description: '',
        unit_price: '',
      })
      return
    }
    const options = itemVariants(item.id)
    const preferred = options.find((variant) => variant.is_default) || options[0]
    updateLine(key, {
      item_id: item.id,
      name: item.name,
      description: item.description || '',
      variant_id: preferred?.id || null,
      variant_name: preferred?.name || '',
      unit_price: String(preferred ? preferred.unit_price : item.unit_price ?? ''),
    })
  }

  const pickVariant = (key: string, variantId: string) => {
    const variant = variants.find((row) => row.id === variantId)
    updateLine(key, {
      variant_id: variant?.id || null,
      variant_name: variant?.name || '',
      unit_price: variant ? String(variant.unit_price) : '',
    })
  }

  const pickContact = (id: string) => {
    if (!id) {
      setParty(emptyParty())
      return
    }
    const contact = contacts.find((c) => c.id === id)
    if (!contact) return
    setParty({
      id: contact.id,
      name: contact.name,
      is_company: contact.is_company,
      company_name: contact.company_name || '',
      attention: contact.attention || '',
      email: contact.email || '',
      phone: contact.phone || '',
      address: contact.address || '',
      city: contact.city || '',
      tin: contact.tin || '',
    })
  }

  const autofillContact = () => {
    if (party.id || !party.name.trim()) return
    const match = contacts.find((c) => c.name.toLowerCase() === party.name.trim().toLowerCase())
    if (match) pickContact(match.id)
  }

  const pickDiscountCode = (code: string) => {
    setDiscountCode(code)
    const match = discounts.find((d) => d.code.toLowerCase() === code.trim().toLowerCase())
    if (match) {
      setDiscountValue(String(match.value))
      setCodeKind(match.kind === 'percent' ? 'percent' : 'amount')
      setDiscountType('code')
    }
  }

  const ensureContact = async (): Promise<string | null> => {
    if (party.id) return party.id
    const name = party.name.trim()
    if (!name) return null

    const existing = contacts.find((c) => c.name.toLowerCase() === name.toLowerCase())
    if (existing) return existing.id

    const { data, error: insertError } = await supabase
      .from('customers')
      .insert({
        company_id: companyId,
        name,
        role: isInvoice ? 'customer' : 'vendor',
        is_company: party.is_company,
        company_name: party.company_name || null,
        attention: party.attention || null,
        email: party.email || null,
        phone: party.phone || null,
        address: party.address || null,
        city: party.city || null,
        tin: party.tin || null,
        created_by: userId,
      })
      .select('id')
      .single()

    if (insertError) {
      const { data: fallback } = await supabase
        .from('customers')
        .select('id')
        .eq('company_id', companyId)
        .ilike('name', name)
        .maybeSingle()
      if (fallback?.id) return fallback.id
      throw new Error(insertError.message)
    }
    return data?.id || null
  }

  const ensureCatalogIds = async (): Promise<Map<string, string>> => {
    const names = Array.from(new Set(lines.map((line) => line.name.trim()).filter(Boolean)))
    const map = new Map<string, string>()
    if (!names.length) return map

    const { data: existing } = await supabase
      .from('catalog_items')
      .select('id, name')
      .eq('company_id', companyId)

    for (const row of existing || []) map.set(String(row.name).toLowerCase(), String(row.id))

    const missing = names.filter((name) => !map.has(name.toLowerCase()))
    if (missing.length) {
      const payload = missing.map((name) => {
        const line = lines.find((l) => l.name.trim().toLowerCase() === name.toLowerCase())
        return {
          company_id: companyId,
          name,
          description: line?.description || null,
          unit: 'unit',
          unit_price: Number(line?.unit_price || 0),
          created_by: userId,
        }
      })
      const { data: inserted } = await supabase.from('catalog_items').insert(payload).select('id, name')
      for (const row of inserted || []) map.set(String(row.name).toLowerCase(), String(row.id))
    }
    return map
  }

  const lineLabel = (line: LineDraft) =>
    line.variant_name ? `${line.name.trim()} (${line.variant_name})` : line.name.trim()

  const STEPS = isInvoice
    ? ['Client & dates', 'Items & VAT', 'Review']
    : ['Payee & dates', 'Items & VAT', 'Review']

  const nextStep = () => {
    setError(null)
    if (step === 0) {
      if (!party.name.trim()) {
        setError(isInvoice ? 'Add the client name' : 'Add the payee name')
        return
      }
      if (isInvoice && !validUntil) {
        setError('Add the valid till date')
        return
      }
      setStep(1)
      return
    }
    if (step === 1) {
      const filled = lines.filter((line) => line.name.trim() && Number(line.quantity) > 0)
      if (!filled.length) {
        setError('Add at least one item')
        return
      }
      setStep(2)
    }
  }

  const submit = async (issue: boolean) => {
    setError(null)
    if (!party.name.trim()) return setError('Add the client name')
    const filled = lines.filter((line) => line.name.trim() && Number(line.quantity) > 0)
    if (!filled.length) return setError('Add at least one item')
    if (isInvoice && !validUntil) return setError('Add the valid till date')

    setSaving(true)
    try {
      const contactId = await ensureContact()
      const catalogIds = await ensureCatalogIds()

      const others = charges
        .filter((charge) => charge.title.trim() && Number(charge.amount) > 0)
        .map((charge) => ({ title: charge.title.trim(), amount: Number(charge.amount) }))

      const number = editing?.row
        ? String(editing.row.invoice_number || editing.row.expense_number || '')
        : await nextDocumentNumber(companyId, mode)

      const partyName = party.company_name || party.name
      const shared = {
        company_id: companyId,
        subtotal: totals.subtotal,
        tax_amount: totals.tax,
        tax_mode: taxMode,
        tax_rate: 18,
        others,
        others_total: totals.chargesTotal,
        discount_type: appliedDiscount,
        discount_value: Number(discountValue || 0),
        discount_amount: totals.discount,
        discount_code: discountType === 'code' ? discountCode.trim().toUpperCase() || null : null,
        notes: notes.trim() || null,
        currency: company.currency || 'UGX',
        updated_by: userId,
      }

      let documentId = editing?.row?.id as string | undefined

      if (isInvoice) {
        const invoicePayload = {
          ...shared,
          invoice_number: number,
          invoice_date: date,
          due_date: validUntil,
          customer_id: contactId,
          customer_name: partyName,
          customer_email: party.email || null,
          attention: party.attention || null,
          total_amount: totals.total,
          outstanding_amount: totals.total,
          status: 'draft',
          created_by: userId,
        }

        if (documentId) {
          const { error: updateError } = await supabase.from('invoices').update(invoicePayload).eq('id', documentId)
          if (updateError) throw new Error(updateError.message)
          await supabase.from('invoice_items').delete().eq('invoice_id', documentId)
        } else {
          const { data, error: insertError } = await supabase.from('invoices').insert(invoicePayload).select('id').single()
          if (insertError) throw new Error(insertError.message)
          documentId = data.id
        }

        const rows = filled.map((line, index) => ({
          invoice_id: documentId,
          item_id: line.item_id || catalogIds.get(line.name.trim().toLowerCase()) || null,
          variant_id: line.variant_id || null,
          variant_name: line.variant_name || null,
          name: lineLabel(line),
          description: line.description.trim() || lineLabel(line),
          unit: 'unit',
          quantity: Number(line.quantity),
          unit_price: Number(line.unit_price || 0),
          amount: Number(line.quantity) * Number(line.unit_price || 0),
          position: index,
        }))
        const { error: itemsError } = await supabase.from('invoice_items').insert(rows)
        if (itemsError) throw new Error(itemsError.message)
      } else {
        const expensePayload = {
          ...shared,
          expense_number: number,
          expense_date: date,
          category,
          description: filled[0].name.trim(),
          amount: totals.total,
          items: filled.map((line) => ({
            item_id: line.item_id || catalogIds.get(line.name.trim().toLowerCase()) || null,
            variant_id: line.variant_id || null,
            variant_name: line.variant_name || null,
            name: lineLabel(line),
            description: line.description.trim() || null,
            quantity: Number(line.quantity),
            unit_price: Number(line.unit_price || 0),
            amount: Number(line.quantity) * Number(line.unit_price || 0),
          })),
          vendor_id: contactId,
          payee_name: partyName,
          payee_email: party.email || null,
          payee_phone: party.phone || null,
          attention: party.attention || null,
          status: 'draft',
          submitted_by: userId,
        }

        if (documentId) {
          const { error: updateError } = await supabase.from('expenses').update(expensePayload).eq('id', documentId)
          if (updateError) throw new Error(updateError.message)
        } else {
          const { data, error: insertError } = await supabase.from('expenses').insert(expensePayload).select('id').single()
          if (insertError) throw new Error(insertError.message)
          documentId = data.id
        }
      }

      const domainLines = filled.filter((line) => line.domain.trim())
      if (domainLines.length && documentId) {
        const expiry = new Date(date)
        expiry.setFullYear(expiry.getFullYear() + 1)
        await supabase.from('company_domains').upsert(
          domainLines.map((line) => ({
            company_id: companyId,
            domain: line.domain.trim().toLowerCase(),
            customer_id: contactId,
            invoice_id: isInvoice ? documentId : null,
            catalog_variant_id: line.variant_id || null,
            status: 'registered',
            expires_at: expiry.toISOString().slice(0, 10),
            price: Number(line.unit_price || 0),
            currency: company.currency || 'UGX',
            created_by: userId,
            metadata: {
              item: line.name,
              variant: line.variant_name,
              source: isInvoice ? 'invoice' : 'expense',
            },
          })),
          { onConflict: 'company_id,domain' }
        )
      }

      if (discountType === 'code' && discountCode.trim()) {
        const code = discountCode.trim().toUpperCase()
        const known = discounts.some((row) => row.code.toUpperCase() === code)
        const value = Number(discountValue || 0)
        if (!known && value > 0) {
          await supabase
            .from('finance_discounts')
            .insert({ company_id: companyId, code, kind: codeKind, value, created_by: userId })
        }
      }

      if (issue && documentId) {
        const result = await apiJson<{ ok: boolean; error?: string }>('/api/finance/send', {
          method: 'POST',
          body: JSON.stringify({ companyId, kind: mode, id: documentId, action: 'issue' }),
        })
        onSaved()
        if (!result.ok) {
          setError(result.error || 'Saved as draft. Delivery failed.')
          setSaving(false)
          return
        }
      }

      onSaved()
      onOpenChange(false)
    } catch (err: any) {
      setError(err?.message || 'Could not save this document')
    } finally {
      setSaving(false)
    }
  }

  const title = editing
    ? isInvoice
      ? 'Edit invoice'
      : 'Edit expense'
    : isInvoice
      ? 'New invoice'
      : 'New expense'

  return (
    <BlurDialog
      open={open}
      onOpenChange={onOpenChange}
      title={`${title} · ${STEPS[step]}`}
      wide
      footer={
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">
              Step {step + 1} of {STEPS.length}
            </span>
            <span className="text-muted-foreground/40">/</span>
            <span className="text-muted-foreground">{taxInclusive ? 'VAT included' : 'VAT added'}</span>
            <span className="font-semibold tabular-nums">{formatMoney(totals.total, company.currency)}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancel
            </Button>
            {step > 0 ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setError(null)
                  setStep(step - 1)
                }}
                disabled={saving}
              >
                <ChevronLeft className="mr-1 h-3.5 w-3.5" />
                Back
              </Button>
            ) : null}
            {step < STEPS.length - 1 ? (
              <Button size="sm" onClick={nextStep} disabled={saving}>
                Next
                <ChevronRight className="ml-1 h-3.5 w-3.5" />
              </Button>
            ) : (
              <>
                <Button variant="outline" size="sm" onClick={() => submit(false)} disabled={saving}>
                  Save draft
                </Button>
                <Button size="sm" onClick={() => submit(true)} disabled={saving}>
                  Approve and send
                </Button>
              </>
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        <WizardSteps steps={STEPS} current={step} />

        {step === 0 ? (
          <div className="space-y-5">
            <section className="rounded-xl border border-border/50 bg-card/40 p-4">
              <SectionTitle>{isInvoice ? 'Client' : 'Payee'}</SectionTitle>
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label={isInvoice ? 'Saved client' : 'Saved payee'} className="sm:col-span-3">
                  <select className="form-select" value={party.id} onChange={(event) => pickContact(event.target.value)}>
                    <option value="">New</option>
                    {contacts.map((contact) => (
                      <option key={contact.id} value={contact.id}>
                        {contact.name}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Name" className="sm:col-span-2">
                  <Input
                    value={party.name}
                    onChange={(event) => setParty({ ...party, name: event.target.value })}
                    onBlur={autofillContact}
                  />
                </Field>
                <Field label="Email">
                  <Input type="email" value={party.email} onChange={(event) => setParty({ ...party, email: event.target.value })} />
                </Field>
                <Field label="WhatsApp">
                  <Input type="tel" value={party.phone} onChange={(event) => setParty({ ...party, phone: event.target.value })} />
                </Field>
                <Field label="Company name">
                  <Input
                    value={party.company_name}
                    onChange={(event) => setParty({ ...party, company_name: event.target.value })}
                    onFocus={() => !party.is_company && setParty((current) => ({ ...current, is_company: true }))}
                  />
                </Field>
                <Field label="Attention">
                  <Input value={party.attention} onChange={(event) => setParty({ ...party, attention: event.target.value })} />
                </Field>
                <Field label="TIN">
                  <Input value={party.tin} onChange={(event) => setParty({ ...party, tin: event.target.value })} />
                </Field>
                <Field label="Address" className="sm:col-span-2">
                  <Input value={party.address} onChange={(event) => setParty({ ...party, address: event.target.value })} />
                </Field>
                <Field label="City">
                  <Input value={party.city} onChange={(event) => setParty({ ...party, city: event.target.value })} />
                </Field>
              </div>
            </section>

            <section className="rounded-xl border border-border/50 bg-card/40 p-4">
              <SectionTitle>Dates & notes</SectionTitle>
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label={isInvoice ? 'Invoice date' : 'Expense date'}>
                  <Input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
                </Field>
                {isInvoice ? (
                  <Field label="Valid till">
                    <Input type="date" value={validUntil} onChange={(event) => setValidUntil(event.target.value)} />
                  </Field>
                ) : (
                  <Field label="Category">
                    <select className="form-select" value={category} onChange={(event) => setCategory(event.target.value)}>
                      {EXPENSE_CATEGORIES.map((value) => (
                        <option key={value} value={value}>
                          {value.charAt(0).toUpperCase() + value.slice(1)}
                        </option>
                      ))}
                    </select>
                  </Field>
                )}
                <Field label="Notes">
                  <Input value={notes} onChange={(event) => setNotes(event.target.value)} />
                </Field>
              </div>
            </section>
          </div>
        ) : null}

        {step === 1 ? (
          <div className="space-y-5">
            <section className="rounded-xl border border-border/50 bg-card/40 p-4">
              <SectionTitle
                action={
                  <Button variant="ghost" size="sm" onClick={() => setLines((current) => [...current, blankLine()])}>
                    <Plus className="mr-1 h-3.5 w-3.5" />
                    Item
                  </Button>
                }
              >
                Items
              </SectionTitle>
              <div className="space-y-3">
                {lines.map((line) => (
                  <div key={line.key} className="space-y-3 rounded-xl border border-border/50 bg-background/60 p-3">
                    <div className="grid gap-3 sm:grid-cols-12">
                      <Field label="Item" className="sm:col-span-5">
                        <PriceSelect
                          value={line.item_id || (line.name ? '__custom__' : '')}
                          onChange={(value) => {
                            if (value === '__custom__') {
                              updateLine(line.key, { item_id: null, variant_id: null, variant_name: '' })
                            } else {
                              pickCatalogItem(line.key, value)
                            }
                          }}
                          placeholder="Select item"
                          currency={company.currency}
                          options={[
                            ...catalog.map((item) => ({
                              value: item.id,
                              label: item.name,
                              price: Number(item.unit_price),
                            })),
                            { value: '__custom__', label: 'Custom line' },
                          ]}
                        />
                        {!line.item_id ? (
                          <Input
                            className="mt-2 text-xs"
                            placeholder="Item name"
                            value={line.name}
                            onChange={(event) => updateLine(line.key, { name: event.target.value })}
                          />
                        ) : null}
                      </Field>
                      <Field label="Qty" className="sm:col-span-2">
                        <Input
                          className="text-right"
                          inputMode="decimal"
                          value={line.quantity}
                          onChange={(event) => updateLine(line.key, { quantity: event.target.value })}
                        />
                      </Field>
                      <Field label="Rate" className="sm:col-span-2">
                        <Input
                          className="text-right"
                          inputMode="decimal"
                          value={line.unit_price}
                          onChange={(event) => updateLine(line.key, { unit_price: event.target.value })}
                        />
                      </Field>
                      <div className="sm:col-span-2">
                        <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                          Amount
                        </span>
                        <div className="flex h-10 items-center justify-end text-sm font-semibold tabular-nums">
                          {formatMoney(Number(line.quantity || 0) * Number(line.unit_price || 0), company.currency)}
                        </div>
                      </div>
                      <div className="flex items-end sm:col-span-1">
                        <button
                          type="button"
                          className="flex h-10 w-full items-center justify-center rounded-lg text-muted-foreground/50 transition-colors hover:bg-red-50 hover:text-red-500"
                          onClick={() =>
                            setLines((current) =>
                              current.length === 1 ? [blankLine()] : current.filter((row) => row.key !== line.key)
                            )
                          }
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {line.item_id && itemVariants(line.item_id).length > 0 ? (
                      <Field label="Option">
                        <PriceSelect
                          value={line.variant_id || ''}
                          onChange={(value) => pickVariant(line.key, value)}
                          placeholder="Choose option"
                          currency={company.currency}
                          options={itemVariants(line.item_id).map((variant) => ({
                            value: variant.id,
                            label: variant.name,
                            price: Number(variant.unit_price),
                          }))}
                        />
                      </Field>
                    ) : null}

                    {lineIsDomain(line) ? (
                      <div className="rounded-lg border border-border/40 bg-muted/20 p-3">
                        <span className="mb-2 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                          Domain
                        </span>
                        <DomainCheck
                          companyId={companyId}
                          currency={company.currency}
                          domain={line.domain}
                          onChange={(value) => updateLine(line.key, { domain: value })}
                          onPickPrice={(price, tld) => {
                            const match = variants.find(
                              (variant) =>
                                variant.item_id === line.item_id &&
                                variant.name.trim().toLowerCase() === `.${tld}`
                            )
                            updateLine(line.key, {
                              unit_price: String(price),
                              variant_id: match?.id || null,
                              variant_name: match?.name || '',
                            })
                          }}
                        />
                      </div>
                    ) : null}

                    <Field label="Description">
                      <Input
                        className="text-xs"
                        placeholder="Description"
                        value={line.description}
                        onChange={(event) => updateLine(line.key, { description: event.target.value })}
                      />
                    </Field>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-xl border border-border/50 bg-card/40 p-4">
              <SectionTitle
                action={
                  <Button variant="ghost" size="sm" onClick={() => setCharges((current) => [...current, blankCharge()])}>
                    <Plus className="mr-1 h-3.5 w-3.5" />
                    Charge
                  </Button>
                }
              >
                Others
              </SectionTitle>
              {charges.length > 0 ? (
                <div className="space-y-2">
                  <datalist id="finance-charges">
                    <option value="Delivery" />
                    <option value="Convenience Fees" />
                    <option value="Service Charge" />
                  </datalist>
                  {charges.map((charge) => (
                    <div key={charge.key} className="grid gap-3 sm:grid-cols-12">
                      <Field label="Title" className="sm:col-span-7">
                        <Input
                          list="finance-charges"
                          value={charge.title}
                          onChange={(event) =>
                            setCharges((current) =>
                              current.map((row) => (row.key === charge.key ? { ...row, title: event.target.value } : row))
                            )
                          }
                        />
                      </Field>
                      <Field label="Amount" className="sm:col-span-3">
                        <Input
                          className="text-right"
                          inputMode="decimal"
                          value={charge.amount}
                          onChange={(event) =>
                            setCharges((current) =>
                              current.map((row) => (row.key === charge.key ? { ...row, amount: event.target.value } : row))
                            )
                          }
                        />
                      </Field>
                      <div className="flex items-end sm:col-span-2">
                        <button
                          type="button"
                          className="flex h-10 w-full items-center justify-center rounded-lg text-muted-foreground/50 transition-colors hover:bg-red-50 hover:text-red-500"
                          onClick={() => setCharges((current) => current.filter((row) => row.key !== charge.key))}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No extra charges.</p>
              )}
            </section>

            <section className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-3 rounded-xl border border-border/50 bg-card/40 p-4">
                <SectionTitle>Discount</SectionTitle>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    className="form-select"
                    value={discountType}
                    onChange={(event) => {
                      const next = event.target.value as DiscountType
                      setDiscountType(next)
                      if (next === 'none') {
                        setDiscountValue('')
                        setDiscountCode('')
                      }
                    }}
                  >
                    <option value="none">None</option>
                    <option value="percent">Percent</option>
                    <option value="amount">Amount</option>
                    <option value="code">Code</option>
                  </select>
                  {discountType === 'code' ? (
                    <Input list="finance-discounts" value={discountCode} onChange={(event) => pickDiscountCode(event.target.value)} />
                  ) : (
                    <Input
                      inputMode="decimal"
                      value={discountValue}
                      onChange={(event) => setDiscountValue(event.target.value)}
                      disabled={discountType === 'none'}
                    />
                  )}
                </div>
                {discountType === 'code' ? (
                  <div className="grid grid-cols-2 gap-2">
                    <Input inputMode="decimal" value={discountValue} onChange={(event) => setDiscountValue(event.target.value)} />
                    <select
                      className="form-select"
                      value={codeKind}
                      onChange={(event) => setCodeKind(event.target.value as 'percent' | 'amount')}
                    >
                      <option value="percent">Percent</option>
                      <option value="amount">Amount</option>
                    </select>
                  </div>
                ) : null}
                <datalist id="finance-discounts">
                  {discounts.map((discount) => (
                    <option key={discount.id} value={discount.code} />
                  ))}
                </datalist>
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox checked={taxInclusive} onCheckedChange={(checked) => setTaxInclusive(Boolean(checked))} />
                  Prices include VAT
                </label>
              </div>

              <div className="space-y-1 rounded-xl border border-border/50 bg-muted/20 px-4 py-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="tabular-nums">{formatMoney(totals.subtotal, company.currency)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">VAT 18% {taxInclusive ? 'included' : ''}</span>
                  <span className="tabular-nums">{formatMoney(totals.tax, company.currency)}</span>
                </div>
                {totals.chargesTotal > 0 ? (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Others</span>
                    <span className="tabular-nums">{formatMoney(totals.chargesTotal, company.currency)}</span>
                  </div>
                ) : null}
                {totals.discount > 0 ? (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Discount</span>
                    <span className="tabular-nums">-{formatMoney(totals.discount, company.currency)}</span>
                  </div>
                ) : null}
                <div className="mt-1 flex justify-between border-t border-border/40 pt-2 font-semibold">
                  <span>Total{taxInclusive ? ' (VAT included)' : ''}</span>
                  <span className="tabular-nums">{formatMoney(totals.total, company.currency)}</span>
                </div>
              </div>
            </section>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-5">
            <section className="rounded-xl border border-border/50 bg-card/40 p-4">
              <SectionTitle>{isInvoice ? 'Client' : 'Payee'}</SectionTitle>
              <div className="grid gap-3 sm:grid-cols-2">
                <Summary label="Name" value={party.name} />
                <Summary label="Company" value={party.company_name} />
                <Summary label="Email" value={party.email} />
                <Summary label="Phone" value={party.phone} />
                <Summary label="Address" value={party.address} />
                <Summary label="TIN" value={party.tin} />
              </div>
            </section>

            <section className="rounded-xl border border-border/50 bg-card/40 p-4">
              <SectionTitle>Items</SectionTitle>
              <div className="space-y-2 text-sm">
                {lines
                  .filter((line) => line.name.trim())
                  .map((line) => (
                    <div
                      key={line.key}
                      className="flex items-start justify-between gap-3 border-b border-border/40 pb-2 last:border-0 last:pb-0"
                    >
                      <div>
                        <p className="font-medium">{lineLabel(line)}</p>
                        <p className="text-xs text-muted-foreground">
                          {line.quantity} × {formatMoney(line.unit_price, company.currency)}
                        </p>
                      </div>
                      <span className="tabular-nums">
                        {formatMoney(Number(line.quantity || 0) * Number(line.unit_price || 0), company.currency)}
                      </span>
                    </div>
                  ))}
              </div>
            </section>

            <section className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-border/50 bg-card/40 p-4 text-sm">
                <SectionTitle>Document</SectionTitle>
                <div className="space-y-1 text-muted-foreground">
                  <p>
                    {isInvoice ? 'Invoice date' : 'Expense date'}: <span className="text-foreground">{date}</span>
                  </p>
                  {isInvoice ? (
                    <p>
                      Valid till: <span className="text-foreground">{validUntil}</span>
                    </p>
                  ) : (
                    <p>
                      Category: <span className="text-foreground">{category}</span>
                    </p>
                  )}
                  <p>
                    Notes: <span className="text-foreground">{notes || '-'}</span>
                  </p>
                </div>
              </div>

              <div className="space-y-1 rounded-xl border border-border/50 bg-muted/20 px-4 py-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="tabular-nums">{formatMoney(totals.subtotal, company.currency)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">VAT 18% {taxInclusive ? 'included' : ''}</span>
                  <span className="tabular-nums">{formatMoney(totals.tax, company.currency)}</span>
                </div>
                {totals.chargesTotal > 0 ? (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Others</span>
                    <span className="tabular-nums">{formatMoney(totals.chargesTotal, company.currency)}</span>
                  </div>
                ) : null}
                {totals.discount > 0 ? (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Discount</span>
                    <span className="tabular-nums">-{formatMoney(totals.discount, company.currency)}</span>
                  </div>
                ) : null}
                <div className="mt-1 flex justify-between border-t border-border/40 pt-2 font-semibold">
                  <span>Total{taxInclusive ? ' (VAT included)' : ''}</span>
                  <span className="tabular-nums">{formatMoney(totals.total, company.currency)}</span>
                </div>
              </div>
            </section>
          </div>
        ) : null}

        {error ? <p className="text-xs text-red-600">{error}</p> : null}
      </div>
    </BlurDialog>
  )
}

function Summary({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="text-sm">{value || '-'}</p>
    </div>
  )
}
