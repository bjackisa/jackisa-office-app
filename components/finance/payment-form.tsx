'use client'

import { useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { apiJson } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { BlurDialog, Field, SectionTitle } from './primitives'
import { WizardSteps } from './wizard'
import { PriceSelect } from './price-select'
import { formatMoney } from '@/lib/finance/money'
import { nextDocumentNumber } from '@/lib/finance/numbering'

export interface OpenDocument {
  id: string
  number: string
  party: string
  partyId?: string | null
  partyEmail?: string | null
  partyPhone?: string | null
  partyCompany?: string | null
  attention?: string | null
  total: number
  paid: number
  balance: number
  currency?: string
}

const METHODS = ['Cash', 'Bank transfer', 'Mobile money', 'Cheque']

export interface PaymentFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: 'credit_note' | 'debit_note'
  companyId: string
  userId: string
  currency: string
  documents: OpenDocument[]
  preselectedId?: string | null
  onSaved: () => void
}

export default function PaymentForm({
  open,
  onOpenChange,
  mode,
  companyId,
  userId,
  currency,
  documents,
  preselectedId,
  onSaved,
}: PaymentFormProps) {
  const isReceipt = mode === 'credit_note'
  const [documentId, setDocumentId] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [method, setMethod] = useState(METHODS[0])
  const [reference, setReference] = useState('')
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [step, setStep] = useState(0)

  useEffect(() => {
    if (!open) return
    setError(null)
    setSaving(false)
    setStep(0)
    setDocumentId(preselectedId || '')
    setAmount('')
    setDate(new Date().toISOString().slice(0, 10))
    setMethod(METHODS[0])
    setReference('')
    setReason('')
  }, [open, preselectedId])

  const selected = useMemo(() => documents.find((doc) => doc.id === documentId) || null, [documents, documentId])
  const paid = Number(amount || 0)
  const balanceAfter = selected ? Math.max(selected.balance - paid, 0) : 0

  const STEPS = ['Document & amount', 'Payment details']

  const nextStep = () => {
    setError(null)
    if (!selected) return setError(isReceipt ? 'Choose the invoice' : 'Choose the expense')
    if (!(paid > 0)) return setError('Add the amount')
    if (paid > selected.balance) return setError(`Amount is above the balance of ${formatMoney(selected.balance, currency)}`)
    setStep(1)
  }

  const submit = async (issue: boolean) => {
    setError(null)
    if (!selected) return setError(isReceipt ? 'Choose the invoice' : 'Choose the expense')
    if (!(paid > 0)) return setError('Add the amount')
    if (paid > selected.balance) return setError(`Amount is above the balance of ${formatMoney(selected.balance, currency)}`)

    setSaving(true)
    try {
      const number = await nextDocumentNumber(companyId, mode)
      const receipt = await nextDocumentNumber(companyId, 'receipt')
      const common = {
        company_id: companyId,
        receipt_number: receipt,
        amount: paid,
        reason: reason.trim() || (isReceipt ? 'Invoice settlement' : 'Expense settlement'),
        created_by: userId,
        status: 'draft',
        currency,
        payment_method: method,
        balance_after: balanceAfter,
        metadata: { reference: reference.trim() || null },
      }

      let insertedId: string | null = null

      if (isReceipt) {
        const { data, error: insertError } = await supabase
          .from('credit_notes')
          .insert({
            ...common,
            credit_note_number: number,
            credit_date: date,
            invoice_id: selected.id,
            customer_id: selected.partyId || null,
            customer_name: selected.partyCompany || selected.party,
            invoice_number: selected.number,
          })
          .select('id')
          .single()
        if (insertError) throw new Error(insertError.message)
        insertedId = data.id
      } else {
        const { data, error: insertError } = await supabase
          .from('debit_notes')
          .insert({
            ...common,
            debit_note_number: number,
            debit_date: date,
            expense_id: selected.id,
            vendor_id: selected.partyId || null,
            payee_name: selected.party,
            payee_email: selected.partyEmail || null,
            payee_phone: selected.partyPhone || null,
            expense_number: selected.number,
          })
          .select('id')
          .single()
        if (insertError) throw new Error(insertError.message)
        insertedId = data.id
      }

      if (issue && insertedId) {
        const result = await apiJson<{ ok: boolean; error?: string }>('/api/finance/send', {
          method: 'POST',
          body: JSON.stringify({ companyId, kind: mode, id: insertedId, action: 'issue' }),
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
      setError(err?.message || 'Could not save this receipt')
    } finally {
      setSaving(false)
    }
  }

  return (
    <BlurDialog
      open={open}
      onOpenChange={onOpenChange}
      title={`${isReceipt ? 'New receipt' : 'New payment voucher'} · ${STEPS[step]}`}
      footer={
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm text-muted-foreground">
            Balance after
            <span className="ml-2 font-semibold tabular-nums text-foreground">{formatMoney(balanceAfter, currency)}</span>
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
            {step === 0 ? (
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
          <div className="space-y-4">
            <section className="rounded-xl border border-border/50 bg-card/40 p-4">
              <SectionTitle>{isReceipt ? 'Invoice' : 'Expense'}</SectionTitle>
              <Field label={isReceipt ? 'Invoice' : 'Expense'}>
                <PriceSelect
                  value={documentId}
                  onChange={setDocumentId}
                  placeholder="Select"
                  currency={currency}
                  options={documents.map((doc) => ({
                    value: doc.id,
                    label: `${doc.number} · ${doc.party}`,
                    price: doc.balance,
                  }))}
                />
              </Field>

              {selected ? (
                <div className="mt-4 grid grid-cols-3 gap-3 rounded-xl border border-border/50 bg-muted/20 px-4 py-3 text-sm">
                  <div>
                    <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Total</p>
                    <p className="font-medium tabular-nums">{formatMoney(selected.total, currency)}</p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Paid</p>
                    <p className="font-medium tabular-nums">{formatMoney(selected.paid, currency)}</p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Balance</p>
                    <p className="font-semibold tabular-nums">{formatMoney(selected.balance, currency)}</p>
                  </div>
                </div>
              ) : null}
            </section>

            <section className="rounded-xl border border-border/50 bg-card/40 p-4">
              <SectionTitle>Amount</SectionTitle>
              <Field label="Amount">
                <Input inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} />
              </Field>
            </section>
          </div>
        ) : (
          <div className="space-y-4">
            <section className="rounded-xl border border-border/50 bg-card/40 p-4">
              <SectionTitle>Payment details</SectionTitle>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Date">
                  <Input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
                </Field>
                <Field label="Method">
                  <select className="form-select" value={method} onChange={(event) => setMethod(event.target.value)}>
                    {METHODS.map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Reference">
                  <Input value={reference} onChange={(event) => setReference(event.target.value)} />
                </Field>
                <Field label="Reason">
                  <Input value={reason} onChange={(event) => setReason(event.target.value)} />
                </Field>
              </div>
            </section>

            {selected ? (
              <section className="rounded-xl border border-border/50 bg-muted/20 px-4 py-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Document</span>
                  <span className="font-medium">
                    {selected.number} / {selected.party}
                  </span>
                </div>
                <div className="mt-1 flex justify-between">
                  <span className="text-muted-foreground">Balance before</span>
                  <span className="tabular-nums">{formatMoney(selected.balance, currency)}</span>
                </div>
                <div className="mt-1 flex justify-between">
                  <span className="text-muted-foreground">Amount</span>
                  <span className="tabular-nums">{formatMoney(paid, currency)}</span>
                </div>
                <div className="mt-1 flex justify-between border-t border-border/40 pt-2 font-semibold">
                  <span>Balance after</span>
                  <span className="tabular-nums">{formatMoney(balanceAfter, currency)}</span>
                </div>
              </section>
            ) : null}
          </div>
        )}

        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
    </BlurDialog>
  )
}
