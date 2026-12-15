'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { BlurDialog, Field, SectionTitle } from './primitives'
import { WizardSteps } from './wizard'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Customer, PartyRole } from '@/lib/finance/types'

export type PartyKind = 'client' | 'supplier'

interface PartyDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  kind: PartyKind
  companyId: string
  userId: string
  party?: Customer | null
  onSaved: () => void
}

interface PartyForm {
  name: string
  code: string
  is_company: boolean
  company_name: string
  attention: string
  email: string
  phone: string
  tin: string
  registration_number: string
  address: string
  city: string
  payment_terms_days: string
  credit_limit: string
  status: string
  supplier_category: string
  notes: string
}

const emptyForm = (): PartyForm => ({
  name: '',
  code: '',
  is_company: false,
  company_name: '',
  attention: '',
  email: '',
  phone: '',
  tin: '',
  registration_number: '',
  address: '',
  city: '',
  payment_terms_days: '0',
  credit_limit: '0',
  status: 'active',
  supplier_category: '',
  notes: '',
})

export default function PartyDialog({
  open,
  onOpenChange,
  kind,
  companyId,
  userId,
  party,
  onSaved,
}: PartyDialogProps) {
  const [form, setForm] = useState<PartyForm>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [step, setStep] = useState(0)

  useEffect(() => {
    if (!open) return
    setError(null)
    setSaving(false)
    setStep(0)
    if (party) {
      setForm({
        name: party.name || '',
        code: party.code || '',
        is_company: Boolean(party.is_company),
        company_name: party.company_name || '',
        attention: party.attention || '',
        email: party.email || '',
        phone: party.phone || '',
        tin: party.tin || '',
        registration_number: party.registration_number || '',
        address: party.address || '',
        city: party.city || '',
        payment_terms_days: String(party.payment_terms_days ?? 0),
        credit_limit: String(party.credit_limit ?? 0),
        status: party.status || 'active',
        supplier_category: party.supplier_category || '',
        notes: party.notes || '',
      })
    } else {
      setForm(emptyForm())
    }
  }, [open, party])

  const set = (patch: Partial<PartyForm>) => setForm((current) => ({ ...current, ...patch }))

  const STEPS = ['Identity', 'Account']

  const nextStep = () => {
    setError(null)
    if (!form.name.trim()) {
      setError('Add a name')
      return
    }
    setStep(1)
  }

  const submit = async () => {
    if (!form.name.trim()) {
      setError('Add a name')
      return
    }
    setSaving(true)
    setError(null)

    const role: PartyRole =
      party?.role === 'both' ? 'both' : kind === 'client' ? 'customer' : 'vendor'

    const payload = {
      company_id: companyId,
      name: form.name.trim(),
      code: form.code.trim() || null,
      role,
      is_company: form.is_company,
      company_name: form.company_name.trim() || null,
      attention: form.attention.trim() || null,
      email: form.email.trim() || null,
      phone: form.phone.trim() || null,
      tin: form.tin.trim() || null,
      registration_number: form.registration_number.trim() || null,
      address: form.address.trim() || null,
      city: form.city.trim() || null,
      payment_terms_days: Number(form.payment_terms_days || 0),
      credit_limit: Number(form.credit_limit || 0),
      status: form.status,
      supplier_category: form.supplier_category.trim() || null,
      notes: form.notes.trim() || null,
      updated_at: new Date().toISOString(),
    }

    const query = party
      ? supabase.from('customers').update(payload).eq('id', party.id)
      : supabase.from('customers').insert({ ...payload, created_by: userId })

    const { data, error: saveError } = await query.select('id').maybeSingle()
    if (saveError) {
      setSaving(false)
      setError(saveError.message)
      return
    }

    const supplierId = data?.id || party?.id
    if (kind === 'supplier' && supplierId) {
      await supabase.from('supplier_accounts').upsert(
        {
          company_id: companyId,
          supplier_id: supplierId,
          account_code: form.code.trim().toUpperCase() || form.name.trim().slice(0, 8).toUpperCase(),
          payment_terms_days: Number(form.payment_terms_days || 0),
          credit_limit: Number(form.credit_limit || 0),
          created_by: userId,
        },
        { onConflict: 'company_id,supplier_id' }
      )
    }

    setSaving(false)
    onSaved()
    onOpenChange(false)
  }

  return (
    <BlurDialog
      open={open}
      onOpenChange={onOpenChange}
      title={`${party ? `Edit ${kind}` : `New ${kind}`} · ${STEPS[step]}`}
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2">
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
            <Button size="sm" onClick={submit} disabled={saving}>
              {saving ? 'Saving' : 'Save'}
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-5">
        <WizardSteps steps={STEPS} current={step} />

        {step === 0 ? (
          <section className="rounded-xl border border-border/50 bg-card/40 p-4">
            <SectionTitle>Identity</SectionTitle>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Name" className="sm:col-span-2">
                <Input value={form.name} onChange={(event) => set({ name: event.target.value })} />
              </Field>
              <Field label="Code">
                <Input value={form.code} onChange={(event) => set({ code: event.target.value })} />
              </Field>
              <Field label="Company name" className="sm:col-span-2">
                <Input
                  value={form.company_name}
                  onChange={(event) => set({ company_name: event.target.value })}
                  onFocus={() => !form.is_company && set({ is_company: true })}
                />
              </Field>
              <Field label="Attention">
                <Input value={form.attention} onChange={(event) => set({ attention: event.target.value })} />
              </Field>
              <Field label="Email">
                <Input type="email" value={form.email} onChange={(event) => set({ email: event.target.value })} />
              </Field>
              <Field label="Phone">
                <Input type="tel" value={form.phone} onChange={(event) => set({ phone: event.target.value })} />
              </Field>
              <Field label="City">
                <Input value={form.city} onChange={(event) => set({ city: event.target.value })} />
              </Field>
              <Field label="Address" className="sm:col-span-2">
                <Input value={form.address} onChange={(event) => set({ address: event.target.value })} />
              </Field>
              <Field label="TIN">
                <Input value={form.tin} onChange={(event) => set({ tin: event.target.value })} />
              </Field>
              <Field label="Registration no.">
                <Input
                  value={form.registration_number}
                  onChange={(event) => set({ registration_number: event.target.value })}
                />
              </Field>
              <label className="flex items-end gap-2 pb-2 text-sm">
                <Checkbox checked={form.is_company} onCheckedChange={(checked) => set({ is_company: Boolean(checked) })} />
                Company
              </label>
            </div>
          </section>
        ) : (
          <section className="rounded-xl border border-border/50 bg-card/40 p-4">
            <SectionTitle>Account</SectionTitle>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Status">
                <select className="form-select" value={form.status} onChange={(event) => set({ status: event.target.value })}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="blocked">Blocked</option>
                </select>
              </Field>
              <Field label="Payment terms (days)">
                <Input
                  inputMode="numeric"
                  value={form.payment_terms_days}
                  onChange={(event) => set({ payment_terms_days: event.target.value })}
                />
              </Field>
              <Field label="Credit limit">
                <Input
                  inputMode="decimal"
                  value={form.credit_limit}
                  onChange={(event) => set({ credit_limit: event.target.value })}
                />
              </Field>
              {kind === 'supplier' ? (
                <Field label="Category">
                  <Input
                    value={form.supplier_category}
                    onChange={(event) => set({ supplier_category: event.target.value })}
                    placeholder="Domains, Hosting, Logistics"
                  />
                </Field>
              ) : null}
              <Field label="Notes" className="sm:col-span-2">
                <Input value={form.notes} onChange={(event) => set({ notes: event.target.value })} />
              </Field>
            </div>
          </section>
        )}

        {error ? <p className="text-xs text-red-600">{error}</p> : null}
      </div>
    </BlurDialog>
  )
}
